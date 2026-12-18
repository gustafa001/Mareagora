import { NextResponse } from 'next/server';

const VALID_PORT_ID = /^\d{4,6}$/;

/**
 * Compatibilidade: os dados agora são arquivos estáticos em /dados/mare/[id].json
 * (no Cloudflare Workers não há fs para ler data/mare). Quem ainda chama a rota
 * antiga (cache do service worker, widgets externos) é redirecionado.
 */
export function GET(request: Request, { params }: { params: { portId: string } }) {
  const { portId } = params;
  if (!VALID_PORT_ID.test(portId)) {
    return NextResponse.json({ error: 'ID de porto inválido' }, { status: 400 });
  }
  return NextResponse.redirect(new URL(`/dados/mare/${portId}.json`, request.url), {
    status: 308,
    headers: { 'Cache-Control': 'public, max-age=86400' },
  });
}
