/**
 * De quanto em quanto tempo o HTML de /mare/[estado]/[porto] é refeito (ISR).
 *
 * As mais acessadas a cada 6 h; as demais a cada 12 h, para gastar menos CPU e
 * gravações de ISR na Vercel. A maré "agora" e o "hoje" não dependem disso: o
 * navegador os recalcula a cada visita.
 */
export const POPULAR_REFRESH_S = 6 * 60 * 60;
export const DEFAULT_REFRESH_S = 12 * 60 * 60;

/** 20 páginas com mais visitas (Vercel, 30/11 a 09/12/2026, sem robôs). */
const POPULAR_SLUGS = new Set([
  'porto-de-santos', 'praia-do-paiva', 'maracaipe', 'porto-de-maceio', 'praia-do-forte',
  'guaruja', 'sao-luis', 'ilha-do-mosqueiro', 'arquipelago-de-fernando-de-noronha', 'muro-alto',
  'porto-de-galinhas', 'porto-de-salvador', 'terminal-de-barra-do-riacho', 'cabo-frio',
  'capitania-dos-portos-de-sergipe', 'copacabana', 'porto-de-florianopolis', 'porto-de-santana',
  'porto-de-tutoia', 'porto-de-belem',
]);

export function refreshIntervalFor(slug: string): number {
  return POPULAR_SLUGS.has(slug) ? POPULAR_REFRESH_S : DEFAULT_REFRESH_S;
}
