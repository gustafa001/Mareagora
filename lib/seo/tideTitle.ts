/** Limite prático antes de o Google cortar o título. */
export const TITLE_MAX = 60;
const SEP = ' — ';
const GENERICOS = ['Maré Alta e Baixa Hoje', 'Horários e Coeficientes', 'Horários de Hoje', 'Maré Hoje'];

/** "2026 e 2027" quando a tábua do ano seguinte já está no site; senão, só o ano. */
export function anosPorExtenso(ano: number, proximoAno: number | null): string {
  return proximoAno ? `${ano} e ${proximoAno}` : String(ano);
}

/** Troca o ano fixo dos textos de porto-seo-config.ts pelos atuais: "hoje e 2026" -> "hoje, 2026 e 2027". */
export function atualizarAnos(texto: string, ano: number, proximoAno: number | null): string {
  const anos = anosPorExtenso(ano, proximoAno);
  return texto.replace(/( e )?\b20\d{2}\b/g, (_, e) => (e ? (proximoAno ? `, ${anos}` : ` e ${anos}`) : anos));
}

/**
 * Título "Tábua de Maré <local> <ano> — <sufixo>" em até 60 caracteres, sem cortar palavras.
 *
 * `sufixos` vem do melhor para o mais curto. O ano seguinte só entra se der para manter o
 * sufixo atual (mesmo escrevendo "2026/2027") ou trocar um genérico por outro com "Hoje",
 * a intenção que domina as buscas. Sufixo próprio do local (piscinas naturais etc.) não sai.
 */
export function tideTitle(nome: string, ano: number, proximoAno: number | null, sufixos: string[]): string {
  const opcoes = Array.from(new Set(sufixos.filter(Boolean)));
  const base = `Tábua de Maré ${nome}`;
  if (`${base} ${ano}`.length > TITLE_MAX) return `${base} ${ano}`.slice(0, TITLE_MAX).trimEnd();

  const montar = (anos: string, sufixo: string) => {
    const t = `${base} ${anos}${SEP}${sufixo}`;
    return t.length <= TITLE_MAX ? t : null;
  };
  const atual = opcoes.find(s => montar(String(ano), s));

  if (proximoAno) {
    const doisAnos = [`${ano} e ${proximoAno}`, `${ano}/${proximoAno}`];
    const trocas = !atual || GENERICOS.includes(atual)
      ? opcoes.filter(s => GENERICOS.includes(s) && /hoje/i.test(s))
      : [];
    for (const s of atual ? [atual, ...trocas] : trocas) {
      for (const anos of doisAnos) {
        const t = montar(anos, s);
        if (t) return t;
      }
    }
  }
  return atual ? montar(String(ano), atual)! : `${base} ${ano}`;
}
