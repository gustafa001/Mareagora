import type { MouseEventHandler } from 'react';

interface AvisoProximoAnoProps {
  ano: number;
  href: string;
  acao: string;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
}

/**
 * "As marés de 2027 já estão aqui". Só é renderizado quando a tábua já tem o ano
 * seguinte (ver proximoAnoDisponivel): some sozinho na virada do ano e volta
 * quando a tábua seguinte for importada.
 */
export default function AvisoProximoAno({ ano, href, acao, onClick }: AvisoProximoAnoProps) {
  return (
    <a
      href={href}
      onClick={onClick}
      className="group inline-flex max-w-full items-center gap-3 rounded-2xl border border-emerald-400/40 bg-emerald-500/10 px-4 py-2.5 text-left text-sm text-white transition-colors hover:border-emerald-300 hover:bg-emerald-500/20"
    >
      <span className="shrink-0 rounded-md bg-emerald-400 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-slate-950">Novo</span>
      <span className="leading-snug">
        <b className="font-bold">Marés de {ano} já disponíveis.</b>{' '}
        <span className="whitespace-nowrap font-semibold text-emerald-300 group-hover:underline">{acao} →</span>
      </span>
    </a>
  );
}
