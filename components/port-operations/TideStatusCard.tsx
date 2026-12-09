'use client';

import { useState, useEffect } from 'react';
import type { MareEvento } from '@/lib/mare';
import type { TideEvent } from '@/lib/tideUtils';
import { brtNow, computeTideNow, formatEventTime, type TimelineEvent } from '@/lib/tideNow';
import OpsCard from './OpsCard';
import TideChart from '@/components/TideChart';

interface TideStatusCardProps {
  todayTides: MareEvento[];
  /** Ontem + hoje + amanhã (timelineFor) */
  timeline: TimelineEvent[];
  onShowNextDays: () => void;
}

export default function TideStatusCard({ todayTides, timeline, onShowNextDays }: TideStatusCardProps) {
  const [mounted, setMounted] = useState(false);
  const [currentMinute, setCurrentMinute] = useState<number | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const update = () => {
      setCurrentMinute(brtNow(new Date()).minutes);
    };
    update();
    const interval = setInterval(update, 60000);
    return () => clearInterval(interval);
  }, []);

  if (!mounted) {
    return (
      <OpsCard title="Situação da Maré" icon="🌊">
        <div className="h-[250px] bg-white/5 rounded-2xl animate-pulse" />
      </OpsCard>
    );
  }

  const tideNow = currentMinute !== null ? computeTideNow(timeline, currentMinute) : null;
  const currentHeight = tideNow?.height ?? null;
  const rising = tideNow?.rising ?? null;
  const nextHigh = tideNow?.nextHigh ?? null;
  const nextLow = tideNow?.nextLow ?? null;

  return (
    <OpsCard title="Situação da Maré" icon="🌊" className="max-w-full overflow-hidden">
      <div className="grid sm:grid-cols-[minmax(0,1fr)_auto] gap-6 items-start">
        <div className="min-w-0">
          {todayTides.length > 0 ? (
            <TideChart tides={todayTides as unknown as TideEvent[]} />
          ) : (
            <p className="text-slate-400 text-sm break-words">Sem dados de maré para hoje.</p>
          )}
        </div>

        <div className="flex sm:flex-col gap-4 sm:gap-3 sm:w-44 flex-wrap min-w-0">
          <Metric label="Agora" value={currentHeight !== null ? `${currentHeight.toFixed(2)}m` : '--'} accent="text-cyan-300" />
          <Metric label="Tendência" value={rising === null ? '--' : rising ? '↑ Subindo' : '↓ Descendo'} accent={rising ? 'text-emerald-400' : 'text-orange-400'} />
          <Metric label="Próx. Alta" value={nextHigh ? `${formatEventTime(nextHigh)} · ${nextHigh.altura_m.toFixed(2)}m` : '--'} accent="text-cyan-300" />
          <Metric label="Próx. Baixa" value={nextLow ? `${formatEventTime(nextLow)} · ${nextLow.altura_m.toFixed(2)}m` : '--'} accent="text-orange-300" />
        </div>
      </div>

      <button
        onClick={onShowNextDays}
        className="mt-4 w-full sm:w-auto text-xs font-bold uppercase tracking-widest px-4 py-2 rounded-xl bg-blue-500/15 hover:bg-blue-500/25 border border-blue-400/30 text-blue-300 transition-all"
      >
        Ver próximos dias →
      </button>
    </OpsCard>
  );
}

function Metric({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div className="flex-1 min-w-[7rem] max-w-full break-words" suppressHydrationWarning>
      <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold break-words">{label}</p>
      <p className={`text-base font-black font-syne break-words ${accent}`} suppressHydrationWarning>{value}</p>
    </div>
  );
}
