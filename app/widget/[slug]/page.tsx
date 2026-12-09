export const runtime = 'nodejs';

import { notFound } from 'next/navigation';
import { getGlobalPlace } from '@/lib/globalPlaces';
import { getTideForLocation } from '@/lib/tideRouter';
import { getPortBySlug } from '@/lib/ports';
import { getStateSlug } from '@/lib/states';
import { getEventosDia } from '@/lib/mare';
import { BRT_OFFSET_MIN, addDays, localNow } from '@/lib/tideNow';

interface Props {
  params: { slug: string };
  searchParams: { cc?: string; lang?: string };
}

// Altura só decide quando o tipo não veio: em São Luís uma baixa passa de 0,8 m.
function isHighTide(t: { altura_m: number; tipo?: string }): boolean {
  return t.tipo ? t.tipo === 'high' : t.altura_m > 0.8;
}

export default async function TideWidget({ params, searchParams }: Props) {
  const { slug } = params;
  const cc = searchParams.cc;
  const lang = searchParams.lang ?? 'pt';

  let name = '';
  let todayTides: { hora: string; altura_m: number; tipo?: string }[] = [];
  let tomorrowTides: typeof todayTides = [];
  let lat = 0;
  let lon = 0;
  // Offset do local em minutos (Brasília = -180). Usar o relógio do servidor
  // (UTC) fazia a "próxima maré" desalinhar perto da meia-noite local.
  let tzOffsetMin = BRT_OFFSET_MIN;
  let brPageUrl = '';

  // Data de hoje no fuso local (lugar global: utcOffsetMin; porto BR: Brasília),
  // em vez de UTC — senão perto da meia-noite mostra o dia seguinte.
  if (cc) {
    const place = getGlobalPlace(cc, slug);
    if (!place) notFound();
    tzOffsetMin = place.utcOffsetMin ?? 0;
    const hoje = new Date(Date.now() + tzOffsetMin * 60000).toISOString().slice(0, 10);
    name = place.name;
    lat = place.lat;
    lon = place.lon;
    const { dias } = await getTideForLocation({ lat, lon }, hoje, 2);
    todayTides = dias[0]?.mares ?? [];
    tomorrowTides = dias[1]?.mares ?? [];
  } else {
    // Try BR port
    const port = getPortBySlug(slug);
    if (!port) notFound();
    brPageUrl = `https://mareagora.com.br/mare/${getStateSlug(port.state)}/${slug}`;
    tzOffsetMin = port.utcOffsetMin ?? BRT_OFFSET_MIN;
    const hoje = localNow(new Date(), tzOffsetMin).dateStr;
    name = port.cityName || port.name;
    lat = port.lat;
    lon = port.lon;
    todayTides = getEventosDia(port, hoje);
    tomorrowTides = getEventosDia(port, addDays(hoje, 1));
  }

  const nowLocal = new Date(Date.now() + tzOffsetMin * 60000);
  const nowMin = nowLocal.getUTCHours() * 60 + nowLocal.getUTCMinutes();
  const nextTide = todayTides.find(t => {
    const [h, m] = t.hora.split(':').map(Number);
    return h * 60 + m > nowMin;
  }) ?? tomorrowTides[0];

  const isHigh = nextTide && isHighTide(nextTide);
  const tideLabel = lang === 'en'
    ? (isHigh ? 'High tide' : 'Low tide')
    : (isHigh ? 'Maré Alta' : 'Maré Baixa');
  const inLabel = lang === 'en' ? 'at' : 'às';
  const poweredBy = lang === 'en' ? 'Powered by' : 'Dados via';
  const pageUrl = cc
    ? `https://mareagora.com.br/tide/${cc}/${slug}`
    : brPageUrl;

  return (
    <>
      {/* O <html> e o <body> são os do layout raiz; repeti-los aqui quebrava a hidratação. */}
      <style dangerouslySetInnerHTML={{ __html: `
          html, body { background: transparent !important; }
          #site-shell { min-height: 0 !important; }
          .mw, .mw * { box-sizing: border-box; margin: 0; padding: 0; }
          .mw {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            background: linear-gradient(135deg, #0d1b2e 0%, #0a2440 100%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .mw .card {
            width: 100%;
            max-width: 320px;
            padding: 20px;
            border-radius: 16px;
            background: rgba(255,255,255,0.05);
            border: 1px solid rgba(255,255,255,0.1);
            color: white;
            text-align: center;
          }
          .mw .location {
            font-size: 13px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.1em;
            color: #64b5f6;
            margin-bottom: 8px;
          }
          .mw .tide-label {
            font-size: 11px;
            text-transform: uppercase;
            letter-spacing: 0.12em;
            color: rgba(255,255,255,0.5);
            margin-bottom: 4px;
          }
          .mw .tide-icon { font-size: 40px; margin: 8px 0; }
          .mw .tide-time {
            font-size: 28px;
            font-weight: 800;
            color: ${isHigh ? '#38bdf8' : '#34d399'};
          }
          .mw .tide-height {
            font-size: 14px;
            color: rgba(255,255,255,0.6);
            margin-top: 4px;
          }
          .mw .divider {
            height: 1px;
            background: rgba(255,255,255,0.08);
            margin: 14px 0;
          }
          .mw .tides-row {
            display: flex;
            justify-content: space-around;
            gap: 8px;
          }
          .mw .tide-item {
            flex: 1;
            background: rgba(255,255,255,0.04);
            border-radius: 10px;
            padding: 8px 6px;
          }
          .mw .tide-item-label {
            font-size: 9px;
            text-transform: uppercase;
            letter-spacing: 0.1em;
            color: rgba(255,255,255,0.4);
          }
          .mw .tide-item-time {
            font-size: 14px;
            font-weight: 700;
            margin: 2px 0;
          }
          .mw .tide-item-h {
            font-size: 10px;
            color: rgba(255,255,255,0.5);
          }
          .mw .powered {
            margin-top: 14px;
            font-size: 10px;
            color: rgba(255,255,255,0.3);
          }
          .mw .powered a {
            color: #38bdf8;
            text-decoration: none;
            font-weight: 600;
          }
          .mw .powered a:hover { text-decoration: underline; }
        ` }} />
      <main className="mw" lang={lang}>
        <div className="card">
          <div className="location">{name}</div>

          {nextTide ? (
            <>
              <div className="tide-label">{lang === 'en' ? 'Next tide' : 'Próxima maré'}</div>
              <div className="tide-icon">{isHigh ? '🌊' : '🏖️'}</div>
              <div className="tide-time">
                {tideLabel} {inLabel} {nextTide.hora}
              </div>
              <div className="tide-height">{nextTide.altura_m.toFixed(2)} m</div>
            </>
          ) : (
            <div className="tide-label">{lang === 'en' ? 'No data available' : 'Sem dados disponíveis'}</div>
          )}

          <div className="divider" />

          <div className="tides-row">
            {todayTides.slice(0, 4).map((t, i) => {
              const tHigh = isHighTide(t);
              return (
                <div key={i} className="tide-item">
                  <div className="tide-item-label">{tHigh ? (lang === 'en' ? 'High' : 'Alta') : (lang === 'en' ? 'Low' : 'Baixa')}</div>
                  <div className="tide-item-time" style={{ color: tHigh ? '#38bdf8' : '#34d399' }}>{t.hora}</div>
                  <div className="tide-item-h">{t.altura_m.toFixed(1)}m</div>
                </div>
              );
            })}
          </div>

          <div className="powered">
            {poweredBy} <a href={pageUrl} target="_blank" rel="noopener">MaréAgora.com.br</a>
          </div>
        </div>
      </main>
    </>
  );
}
