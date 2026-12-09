import { notFound } from 'next/navigation';
import { getPortBySlug } from '@/lib/ports';
import { getStateSlug } from '@/lib/states';
import { getEventosPacked } from '@/lib/mare';
import { unpackEventos } from '@/lib/mareEventos';
import { addDays, brtNow, getTideNow } from '@/lib/tideNow';
import WidgetCard from '@/components/WidgetCard';

export const runtime = 'nodejs';
export const revalidate = 1800; // 30 min
export const metadata = {
  robots: { index: false, follow: false },
};

export default async function WidgetPortoPage({ params }: { params: { porto: string } }) {
  const port = getPortBySlug(params.porto);
  if (!port) notFound();

  const now = new Date();
  const hoje = brtNow(now).dateStr;
  // Inclui amanhã: depois da última maré do dia a próxima é a do dia seguinte.
  const eventos = unpackEventos(getEventosPacked(port, addDays(hoje, -1), addDays(hoje, 2)));
  const { nextHigh, nextLow } = getTideNow(eventos, now);

  const updatedAt = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });

  return (
    <WidgetCard
      cityName={port.cityName}
      state={port.state}
      nextHigh={nextHigh}
      nextLow={nextLow}
      updatedAt={updatedAt}
      pageUrl={`https://mareagora.com.br/mare/${getStateSlug(port.state)}/${port.slug}`}
    />
  );
}
