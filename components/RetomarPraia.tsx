'use client';

import Link from 'next/link';
import type { Port } from '@/lib/ports';
import type { RawEvento } from '@/lib/mareEventos';
import { getStateSlug } from '@/lib/states';
import { getTideNow, formatEventTime } from '@/lib/tideNow';
import { scriptRetomar } from '@/lib/retomarPraia';

const SCRIPT = scriptRetomar();

interface Props {
  /** Primeira praia favorita ou, sem favoritos, a última vista. Null até montar no cliente. */
  port: Port | null;
  favorito: boolean;
  eventos?: RawEvento[];
  agora: Date | null;
}

/** Cartão no topo da home para quem já usa o site: próxima maré da praia dele, a um toque. */
export default function RetomarPraia({ port, favorito, eventos, agora }: Props) {
  const mare = port && eventos && agora ? getTideNow(eventos, agora, port.utcOffsetMin) : null;
  const next = mare?.next ?? null;

  return (
    <>
      {/* Vem antes do cartão: marca <html data-retomar> e o espaço já nasce reservado. */}
      <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
      <div id="retomar-praia" className="[[data-retomar]_&]:min-h-[104px]">
        {port && (
          <Link
            href={`/mare/${getStateSlug(port.state)}/${port.slug}`}
            className="mb-6 flex min-h-[80px] items-center justify-between gap-3 rounded-2xl border border-cyan-400/40 bg-cyan-500/10 px-5 py-3 text-white transition-colors hover:bg-cyan-500/20"
          >
            <span className="min-w-0">
              <span className="block truncate font-syne text-base font-bold">
                {favorito && <span className="mr-1.5 text-amber-300" aria-label="Favorito">★</span>}
                {port.cityName || port.name}
              </span>
              <span className="block text-sm text-blue-200/80">
                {next
                  ? `Próxima ${next.tipo === 'high' ? 'alta' : 'baixa'} às ${formatEventTime(next)} · ${next.altura_m.toFixed(2).replace('.', ',')} m`
                  : 'Continuar de onde você parou'}
              </span>
            </span>
            <span className="shrink-0 text-sm font-semibold text-cyan-300">Ver tábua →</span>
          </Link>
        )}
      </div>
    </>
  );
}
