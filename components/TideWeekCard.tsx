'use client';

import { useState, useEffect } from 'react';
import type { MareDia } from '@/lib/mare';
import { formatCountdown, type TideNow } from '@/lib/tideNow';
import { useT } from '@/lib/tideI18n';
import OpsCard from './port-operations/OpsCard';

import TideChart7Days from './TideChart7Days';

interface TideWeekCardProps {
  /** 7 dias de eventos de maré, começando por hoje */
  days: MareDia[];
  /** Maré agora, calculada com ontem+hoje+amanhã (null antes de montar). */
  tideNow: TideNow | null;
}

export default function TideWeekCard({ days, tideNow }: TideWeekCardProps) {
  const { s } = useT();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <OpsCard title={s.tideSituation} icon="🌊">
        <div className="h-[300px] bg-white/5 rounded-2xl animate-pulse" />
      </OpsCard>
    );
  }

  const currentHeight = tideNow?.height ?? null;
  const rising = tideNow?.rising ?? null;
  const nextHigh = tideNow?.nextHigh ?? null;
  const nextLow = tideNow?.nextLow ?? null;

  return (
    <OpsCard title={s.tideSituation} icon="🌊" className="max-w-full overflow-hidden">
      <div className="grid sm:grid-cols-[minmax(0,1fr)_auto] gap-6 items-start">
        <div className="min-w-0">
          {days.length > 0 ? (
            <TideChart7Days days={days} now={tideNow} />
          ) : (
            <p className="text-slate-400 text-sm break-words">{s.noTideData}</p>
          )}
        </div>

        <div className="flex sm:flex-col gap-4 sm:gap-3 sm:w-44 flex-wrap min-w-0">
          <Metric label={s.now} value={currentHeight !== null ? `${currentHeight.toFixed(2)}m` : '--'} accent="text-cyan-300" />
          <Metric label={s.trend} value={rising === null ? '--' : rising ? s.rising : s.falling} accent={rising ? 'text-emerald-400' : 'text-orange-400'} />
          <Metric
            label={s.nextHighShort}
            value={nextHigh ? `${nextHigh.hora} · ${nextHigh.altura_m.toFixed(2)}m` : '--'}
            sub={nextHigh ? formatCountdown(nextHigh.minutesFromNow) : undefined}
            accent="text-cyan-300"
          />
          <Metric
            label={s.nextLowShort}
            value={nextLow ? `${nextLow.hora} · ${nextLow.altura_m.toFixed(2)}m` : '--'}
            sub={nextLow ? formatCountdown(nextLow.minutesFromNow) : undefined}
            accent="text-orange-300"
          />
        </div>
      </div>
    </OpsCard>
  );
}

function Metric({ label, value, accent, sub }: { label: string; value: string; accent: string; sub?: string }) {
  return (
    <div className="flex-1 min-w-[7rem] max-w-full break-words" suppressHydrationWarning>
      <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold break-words">{label}</p>
      <p className={`text-base font-black font-syne break-words ${accent}`} suppressHydrationWarning>{value}</p>
      {sub && <p className="text-[10px] font-semibold text-slate-400 break-words" suppressHydrationWarning>{sub}</p>}
    </div>
  );
}
