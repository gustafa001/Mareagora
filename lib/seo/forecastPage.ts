/**
 * Dados e metadados compartilhados pelas subpáginas /ondas e /vento de cada local.
 */
import type { Metadata } from 'next';
import { getPortBySlug, PORTS, type Port } from '@/lib/ports';
import { getStateSlug } from '@/lib/states';
import { portosConfig } from '@/data/porto-seo-config';
import { getSeaConditionsSummary } from '@/lib/seo/sea-conditions';
import { refreshIntervalFor } from '@/lib/refreshInterval';
import {
  buildDailyForecast,
  buildHourlyForDate,
  hasWaveData,
  hasWindData,
  type DayForecast,
  type HourForecast,
} from '@/lib/seo/marineForecast';
import { forecastSummary, forecastUrl, type ForecastKind } from '@/components/MarineForecastPage';

/** Mesmo nome usado na página da tábua (seoName do config, nome do porto ou da cidade). */
export function seoNameFor(port: Port): string {
  const config = portosConfig[port.slug];
  const isCommercial =
    !port.referencePortSlug &&
    (port.name.toLowerCase().includes('porto') ||
      port.name.toLowerCase().includes('terminal') ||
      config?.category === 'industrial');
  return config?.seoName ?? (isCommercial ? port.name : port.cityName);
}

export function forecastStaticParams() {
  return PORTS.map((p) => ({ slug: getStateSlug(p.state), cidade: p.slug }));
}

export interface ForecastData {
  port: Port;
  seoName: string;
  days: DayForecast[];
  hoursToday: HourForecast[];
  geradoEm: string;
  available: boolean;
}

export async function loadForecast(kind: ForecastKind, estado: string, cidade: string): Promise<ForecastData | null> {
  const port = getPortBySlug(cidade);
  if (!port || getStateSlug(port.state) !== estado) return null;

  // Mesma chamada (e mesmo cache do build) que a página da tábua já faz.
  const sea = await getSeaConditionsSummary(port.lat, port.lon, refreshIntervalFor(port.slug));
  const days = sea ? buildDailyForecast(sea.marineHourly, sea.windHourly).slice(0, 7) : [];
  const hoursToday = sea && days[0] ? buildHourlyForDate(sea.marineHourly, sea.windHourly, days[0].date) : [];
  const available = kind === 'ondas' ? hasWaveData(days) : hasWindData(days);

  const geradoEm = new Date().toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

  return { port, seoName: seoNameFor(port), days, hoursToday, geradoEm, available };
}

function cut(text: string, max: number) {
  if (text.length <= max) return text;
  const c = text.slice(0, max);
  const i = c.lastIndexOf(' ');
  return (i > 60 ? c.slice(0, i) : c).replace(/[,;:\s—-]+$/, '') + '…';
}

export function forecastMetadata(kind: ForecastKind, data: ForecastData | null): Metadata {
  if (!data) return { title: 'Local não encontrado' };
  const { port, seoName, days, available } = data;
  const label = kind === 'ondas' ? 'Ondas' : 'Vento';
  const url = forecastUrl(port, kind);
  const title = `Previsão de ${label} ${seoName} Hoje e 7 Dias`;
  const { text } = forecastSummary(kind, seoName, days);
  const description = cut(
    text || `Previsão de ${label.toLowerCase()} para ${seoName} (${port.state}) nos próximos 7 dias.`,
    160
  );
  return {
    title,
    description,
    alternates: { canonical: url },
    // Sem dado de onda (estuários/rios), a página existe mas não deve ir para o índice.
    robots: available ? undefined : { index: false, follow: true },
    openGraph: {
      title,
      description,
      url,
      type: 'website',
      locale: 'pt_BR',
      siteName: 'MaréAgora',
      images: [{ url: 'https://mareagora.com.br/opengraph-image.png', width: 1200, height: 630 }],
    },
  };
}
