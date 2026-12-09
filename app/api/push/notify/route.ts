import { NextRequest, NextResponse } from 'next/server';
import webpush from 'web-push';
import { VAPID_EMAIL, getVapidPrivateKey, getVapidPublicKey } from '@/lib/vapid';
import {
  getAllSubscriptions,
  getSubscriptionsByPort,
  markNotified,
  removeSubscription,
} from '@/lib/pushStorage';
import { PUSH_ENABLED } from '@/lib/pushEnabled';
import { PORTS } from '@/lib/ports';
import { findIncomingLowTide, formatLead } from '@/lib/pushLowTide';
import { getStateSlug } from '@/lib/states';

/** Quantos envios em paralelo por vez (evita estourar o tempo da função). */
const BATCH_SIZE = 25;

/**
 * GET /api/push/notify — chamado a cada 10 min pelo GitHub Actions
 *   (.github/workflows/push-notify.yml) e pelo Cron diário da Vercel.
 * POST /api/push/notify — para uso manual
 * Body: { portSlug?: string }  — se omitido, notifica todos os portos
 *
 * Para cada porto com inscritos, procura a próxima maré baixa dentro da janela
 * (LEAD_MINUTES, em lib/pushLowTide.ts) e dispara o push. Cada inscrição recebe
 * o aviso de uma maré UMA vez só (lastNotifiedKey), então rodar com frequência
 * não gera notificações repetidas.
 *
 * Proteção: exige CRON_SECRET (ou NOTIFY_SECRET) no ambiente (HTTP 500 se
 * ausente) e valida `Authorization: Bearer <segredo>` (HTTP 401). O Cron da
 * Vercel envia esse header automaticamente.
 * As chaves VAPID são resolvidas em runtime (não no import) para não derrubar
 * o build quando as variáveis não existirem no ambiente de compilação.
 */
async function handleNotify(req: NextRequest) {
  if (!PUSH_ENABLED) {
    return NextResponse.json({ ok: true, sent: 0, message: 'Push alerts are paused' });
  }
  try {
    const notifySecret = process.env.CRON_SECRET || process.env.NOTIFY_SECRET;
    if (!notifySecret) {
      return NextResponse.json(
        { error: 'CRON_SECRET not configured' },
        { status: 500 },
      );
    }

    const auth = req.headers.get('authorization');
    const xNotifySecret = req.headers.get('x-notify-secret');
    if (auth !== `Bearer ${notifySecret}` && xNotifySecret !== notifySecret) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    webpush.setVapidDetails(VAPID_EMAIL, getVapidPublicKey(), getVapidPrivateKey());

    const body = await req.json().catch(() => ({}));
    const { portSlug } = body as { portSlug?: string };

    const subs = portSlug
      ? await getSubscriptionsByPort(portSlug)
      : await getAllSubscriptions();

    if (subs.length === 0) {
      return NextResponse.json({ ok: true, sent: 0, message: 'No subscriptions' });
    }

    // Modo teste: ?test=1 (exige o mesmo segredo). Manda uma notificação de teste
    // agora para as inscrições, sem depender da maré e sem marcar como avisado.
    if (req.nextUrl.searchParams.get('test') === '1') {
      const payload = JSON.stringify({
        title: '🌊 Teste de alerta · MaréAgora',
        body: 'Se você está vendo isso, as notificações estão funcionando.',
        icon: '/icons/icon-192x192.png',
        tag: 'mareagora-test',
        url: '/',
      });
      let sent = 0;
      const errors: { endpoint: string; status?: number; message?: string }[] = [];
      let removed = 0;
      await Promise.all(
        subs.map(async (sub) => {
          try {
            await webpush.sendNotification(
              { endpoint: sub.endpoint, keys: sub.keys },
              payload,
              { urgency: 'high', TTL: 300 },
            );
            sent++;
          } catch (err: unknown) {
            const status = (err as { statusCode?: number }).statusCode;
            if (status === 410 || status === 404) {
              removed++;
              await removeSubscription(sub.endpoint).catch(() => {});
            }
            errors.push({
              endpoint: sub.endpoint.slice(0, 40),
              status,
              message: (err as { message?: string }).message?.slice(0, 120),
            });
          }
        }),
      );
      return NextResponse.json({
        ok: true,
        test: true,
        subscriptions: subs.length,
        ports: Array.from(new Set(subs.map((s) => s.portSlug))),
        sent,
        removed,
        errors,
      });
    }

    let totalSent = 0;
    let skipped = 0;
    const failed: string[] = [];

    // Agrupa por porto para calcular a maré uma vez por porto
    const byPort = subs.reduce<Record<string, typeof subs>>((acc, s) => {
      (acc[s.portSlug] ??= []).push(s);
      return acc;
    }, {});

    for (const [slug, portSubs] of Object.entries(byPort)) {
      const port = PORTS.find((p) => p.slug === slug);
      if (!port) continue;

      const incoming = findIncomingLowTide(port);
      if (!incoming) continue; // Nenhuma maré baixa se aproximando neste porto

      const pending = portSubs.filter((s) => s.lastNotifiedKey !== incoming.key);
      skipped += portSubs.length - pending.length;

      const local = port.cityName || port.name;
      const altura = incoming.altura_m.toFixed(2).replace('.', ',');
      const detalhe = [
        `${formatLead(incoming.minutesAhead)} · ${altura} m${incoming.lowestOfDay ? ' (a menor do dia)' : ''}`,
        incoming.nextHigh ? `Depois a maré sobe: alta às ${incoming.nextHigh.hora}.` : '',
      ].filter(Boolean).join('\n');

      const payload = JSON.stringify({
        title: `🌊 Maré baixa às ${incoming.hora} · ${local} (${port.state})`,
        body: detalhe,
        icon: '/icons/icon-192x192.png',
        // tag: um aviso por maré; se reenviado, substitui em vez de empilhar
        tag: incoming.key,
        url: `/mare/${getStateSlug(port.state)}/${slug}`,
      });

      for (let i = 0; i < pending.length; i += BATCH_SIZE) {
        const batch = pending.slice(i, i + BATCH_SIZE);
        await Promise.all(
          batch.map(async (sub) => {
            try {
              await webpush.sendNotification(
                { endpoint: sub.endpoint, keys: sub.keys },
                payload,
                // urgency alta: o Android não segura o aviso em economia de bateria/Doze.
                // TTL: descarta se não entregar até a maré passar (aviso velho não serve).
                { urgency: 'high', TTL: Math.max(60, incoming.minutesAhead * 60) },
              );
              totalSent++;
            } catch (err: unknown) {
              const status = (err as { statusCode?: number }).statusCode;
              // 410 Gone / 404 = inscrição expirada, remove
              if (status === 410 || status === 404) {
                await removeSubscription(sub.endpoint).catch(() => {});
              } else {
                failed.push(sub.endpoint.slice(0, 40));
                console.error('[push/notify] send error', err);
              }
              return;
            }
            // Enviado: registra a maré avisada. Falha aqui não é falha de envio.
            await markNotified(sub.endpoint, incoming.key).catch((err) =>
              console.error('[push/notify] markNotified error', err),
            );
          }),
        );
      }
    }

    return NextResponse.json({ ok: true, sent: totalSent, skipped, failed });
  } catch (err) {
    console.error('[push/notify]', err);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}

export const GET = handleNotify;
export const POST = handleNotify;
