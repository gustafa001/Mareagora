import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import MarineForecastPage from '@/components/MarineForecastPage';
import { forecastMetadata, forecastStaticParams, loadForecast } from '@/lib/seo/forecastPage';

// Página estática: refeita pelo deploy diário (sem ISR, ver open-next.config.ts).
export function generateStaticParams() {
  return forecastStaticParams();
}

type Params = { params: { slug: string; cidade: string } };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  return forecastMetadata('ondas', await loadForecast('ondas', params.slug, params.cidade));
}

export default async function Page({ params }: Params) {
  const data = await loadForecast('ondas', params.slug, params.cidade);
  if (!data) notFound();
  return (
    <MarineForecastPage
      kind="ondas"
      port={data.port}
      seoName={data.seoName}
      days={data.days}
      hoursToday={data.hoursToday}
      geradoEm={data.geradoEm}
      available={data.available}
    />
  );
}
