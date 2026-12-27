import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getPortBySlug, getAllSlugs, getReferencePort, isEstimatedLocation, PORTS } from '@/lib/ports';
import { getStateSlug, getStateName } from '@/lib/states';
import type { Metadata } from 'next';
import PortPageContent from '@/components/PortPageContent';
import EstimateNotice from '@/components/EstimateNotice';
import PortoFAQ from '@/components/PortoFAQ';
import PortosProximos from '@/components/PortosProximos';
import ExploreCTA from '@/components/ExploreCTA';
import { portosConfig, categoryDefaults } from '@/data/porto-seo-config';
import { AD_SLOTS } from '@/lib/adConfig';
import AdSlot from '@/components/ads/AdSlot';
import { getPostsByPort } from '@/lib/blog';
import { getPortoDescription } from '@/lib/porto-descriptions';
import SchemaGenerator from '@/components/seo/SchemaGenerator';
import { generateSEOContent, getSolunarPeriodos } from '@/lib/seo/content-generator';
import { getSeaConditionsSummary } from '@/lib/seo/sea-conditions';
import { getEventosDia, getAnosDisponiveis, getEventosPacked } from '@/lib/mare';
import { proximoAnoDisponivel } from '@/lib/mareEventos';
import { anosPorExtenso, atualizarAnos, tideTitle } from '@/lib/seo/tideTitle';
import { addDaysBR } from '@/lib/dateBR';
import { refreshIntervalFor } from '@/lib/refreshInterval';
import { BRT_OFFSET_MIN, localNow } from '@/lib/tideNow';
import { calcFishingScore } from '@/lib/fishingScore';
import SeoOverviewTicker from '@/components/SeoOverviewTicker';
import TideHighlight from '@/components/TideHighlight';
import TideOutlook from '@/components/TideOutlook';

// Teto de 12 h (precisa ser literal). Nas páginas mais acessadas o fetch de ondas/vento
// pede 6 h, e o Next usa o menor dos dois: ver lib/refreshInterval.ts.

export async function generateStaticParams() {
  return PORTS.map(port => ({
    slug: getStateSlug(port.state),
    cidade: port.slug,
  }));
}

// Linha com as marés do dia (BRT) para abrir a meta description: dado concreto
// aumenta o CTR frente ao texto genérico dos concorrentes. Sem eventos -> null.
function buildTideSnippet(
  port: Parameters<typeof getEventosDia>[0],
  seoName: string,
  uf: string,
  highlight?: 'piscinas-naturais' | 'amplitude'
): string | null {
  try {
    const hoje = localNow(new Date(), port.utcOffsetMin).dateStr;
    const eventos = getEventosDia(port, hoje);
    if (!eventos || eventos.length === 0) return null;
    const dd = `${hoje.slice(8, 10)}/${hoje.slice(5, 7)}`;

    // Só horários nas descrições (alturas ficam na página): é o que a busca "tábua de maré <cidade>" quer.
    const altasH = eventos.filter(e => e.tipo === 'high').map(e => e.hora);
    const baixasH = eventos.filter(e => e.tipo === 'low').map(e => e.hora);
    const horarios = [
      altasH.length ? `alta ${altasH.join(', ')}` : '',
      baixasH.length ? `baixa ${baixasH.join(', ')}` : '',
    ].filter(Boolean).join('; ');

    if (highlight === 'piscinas-naturais') {
      if (baixasH.length === 0) return null;
      return `Maceió (${uf}) em ${dd}: ${horarios}. Melhor hora p/ piscinas naturais da Pajuçara: baixa-mar.`;
    }

    if (highlight === 'amplitude') {
      const alturas = eventos.map(e => e.altura_m);
      if (alturas.length < 2) return null;
      const amp = Math.max(...alturas) - Math.min(...alturas);
      return `São Luís (${uf}) em ${dd}: ${horarios}; amplitude ${amp.toFixed(1).replace('.', ',')} m.`;
    }

    if (altasH.length === 0 && baixasH.length === 0) return null;
    return `Maré em ${seoName} (${uf}) em ${dd}: ${horarios}.`;
  } catch {
    return null;
  }
}

function cutAtWord(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const i = cut.lastIndexOf(' ');
  return (i > 60 ? cut.slice(0, i) : cut).replace(/[,;:\s—-]+$/, '') + '…';
}

// Locais derivados (sem marégrafo próprio) não podem se apresentar como tábua oficial:
// troca o enquadramento e remove selos de fonte/dados oficiais herdados do texto configurado.
function toEstimatedWording(text: string): string {
  return text
    .replace(/\s*(?:Fonte oficial|Fonte):\s*Marinha do Brasil\.?/gi, '')
    .replace(/\s*Dados oficiais da Marinha do Brasil\.?/gi, '')
    .replace(/^Tábua de marés de /i, 'Previsão estimada de marés de ')
    .trim();
}

export async function generateMetadata({ params }: { params: { slug: string, cidade: string } }): Promise<Metadata> {
  const estado = params.slug;
  const slug = params.cidade;
  const port = getPortBySlug(slug);
  if (!port || getStateSlug(port.state) !== estado) return { title: 'Local não encontrado' };

  const config = portosConfig[slug];
  const hoje = localNow(new Date(), port.utcOffsetMin).dateStr;
  const ano = Number(hoje.slice(0, 4));
  const proximoAno = proximoAnoDisponivel(getAnosDisponiveis(port), hoje);
  const anos = anosPorExtenso(ano, proximoAno);
  const url = `https://mareagora.com.br/mare/${estado}/${slug}`;
  const ogImage = `https://mareagora.com.br/opengraph-image.png`;

  const isCommercial = !port.referencePortSlug && (port.name.toLowerCase().includes('porto') || port.name.toLowerCase().includes('terminal') || config?.category === 'industrial');

  // Portos/terminais comerciais usam o nome do terminal no título (bate com a busca do usuário);
  // praias continuam usando o nome da cidade.
  const seoName = config?.seoName ?? (isCommercial ? port.name : port.cityName);

  // "hoje" é a intenção dominante nas buscas reais (Search Console), então vira o padrão
  // de todas as páginas sem sufixo customizado.
  const defaultSuffix = 'Maré Alta e Baixa Hoje';

  const estimated = isEstimatedLocation(port);
  const estimatedRefName = estimated ? (getReferencePort(port)?.cityName ?? null) : null;

  const defaultDesc = isCommercial
    ? `Tábua de marés de ${seoName}, ${port.state} para ${anos}. Previsão de maré alta e baixa, horários e coeficientes oficiais com dados da Marinha do Brasil (CHM).`
    : estimated
      ? `Previsão estimada de marés de ${seoName}, ${port.state} para ${anos}${estimatedRefName ? `, a partir da estação de ${estimatedRefName}` : ''}. Horários de maré alta e baixa para surf, pesca e atividades na praia.`
      : `Tábua de marés de ${seoName}, ${port.state} para ${anos}. Horários de maré alta e baixa para surf, pesca e atividades na praia. Fonte: Marinha do Brasil.`;

  // Sufixo curto para o título caber em 60 caracteres junto com keyword + ano.
  // Remove "Oficiais" e ano repetido no sufixo, pois o base já injeta o ano.
  // Título sem o sufixo "| MaréAgora" (brand segue apenas em OG/siteName) para evitar truncamento pelo Google.
  const suffix = (config?.titleSuffix ?? defaultSuffix)
    .replace(/\s+Oficiais$/i, '')
    .replace(/\s{1,2}\d{4}$/i, '')
    .trim();

  // Escolhe o melhor sufixo que cabe em 60 caracteres e, quando a tábua do ano
  // seguinte já foi importada, inclui os dois anos (ver lib/seo/tideTitle.ts).
  const title = tideTitle(config?.titleName ?? seoName, ano, proximoAno, [suffix, suffix.split(' — ')[0].trim(), 'Horários de Hoje', 'Maré Hoje']);

  // Os textos de porto-seo-config.ts citam um ano fixo: troca pelo(s) ano(s) atuais.
  const configDescription = config?.description && atualizarAnos(config.description, ano, proximoAno);
  const baseDescription = configDescription
    ? (estimated ? toEstimatedWording(configDescription) : configDescription)
    : defaultDesc;
  const rawTideSnippet = buildTideSnippet(port, seoName, port.state, config?.highlight);
  const tideSnippet = rawTideSnippet && estimated
    // "Maré estimada" logo no começo do snippet derrubava o CTR (Porto de Galinhas: 0,2%).
    // Mantém a transparência citando a estação de referência; o aviso completo segue na página.
    ? (estimatedRefName
        ? rawTideSnippet.replace(/^Maré em (.+?) \(([A-Z]{2})\)/, `Maré em $1 ($2, ref. ${estimatedRefName})`)
        : rawTideSnippet.replace(/^Maré em /, 'Maré estimada em '))
    : rawTideSnippet;
  const description = tideSnippet
    ? cutAtWord(`${tideSnippet} ${baseDescription}`, 160)
    : cutAtWord(baseDescription, 160);

  const keywords = config?.keywords?.map(k => k.replace(/\b20\d{2}\b/, String(proximoAno ?? ano)))
    ?? [
      `maré ${seoName.toLowerCase()}`,
      `tabua maré ${seoName.toLowerCase()} ${ano}`,
      `tábua de maré ${seoName.toLowerCase()}`,
      ...(proximoAno ? [`tábua de maré ${seoName.toLowerCase()} ${proximoAno}`] : []),
    ];

  return {
    title,
    description,
    keywords,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: 'website',
      locale: 'pt_BR',
      siteName: 'MaréAgora',
      images: [{ url: ogImage, width: 1200, height: 630, alt: `Tábua de Maré ${seoName}` }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
  };
}

export default async function PortPage({ params }: { params: { slug: string, cidade: string } }) {
  const estado = params.slug;
  const slug = params.cidade;
  const port = getPortBySlug(slug);
  if (!port || getStateSlug(port.state) !== estado) notFound();

  const portDescription = getPortoDescription(slug);
  const ano = new Date().getFullYear();
  // Data de "hoje" no fuso do porto (Brasília, salvo ilhas), calculada uma única vez aqui no
  // servidor e repassada como prop (ver comentário em PortPageContent.tsx).
  const todayStr = localNow(new Date(), port.utcOffsetMin).dateStr;

  const config = portosConfig[slug];
  const categoria = config?.category ?? 'turismo';

  const { posts: blogPosts, strategy: blogStrategy } = getPostsByPort(port);

  const isCommercial = !port.referencePortSlug && (port.name.toLowerCase().includes('porto') || port.name.toLowerCase().includes('terminal') || config?.category === 'industrial');
  const seoName = config?.seoName ?? (isCommercial ? port.name : port.cityName);

  // Data de hoje no fuso de Brasília (para AI Overview, SEO) — mesma lógica
  // do todayStr acima, evitando que o dia UTC (à frente de -03:00) desloque a data.
  const dataHoje = todayStr;

  // NOVO: busca ondas/vento no servidor, com o mesmo revalidate da página,
  // para que o texto de SEO e o FAQ (JSON-LD) tragam números reais no HTML
  // já entregue a crawlers/bots de IA — sem depender de fetch client-side.
  // Em caso de falha (API fora do ar etc.), `sea` fica null e o gerador
  // cai para o texto genérico antigo, sem quebrar a página.
  const seaData = await getSeaConditionsSummary(port.lat, port.lon, refreshIntervalFor(slug));

  // Score de pesca "agora" calculado no SERVIDOR, com as mesmas regras do
  // DailyScoreCard (lib/fishingScore.ts) e os dados de ondas/vento da hora
  // atual já buscados acima. Assim o "Pesca X/10" entra no HTML pré-renderizado
  // (texto de SEO + FAQ JSON-LD) sem depender de JavaScript — elegível a AI
  // Overview. Se falta dado de mar/vento, fica null e o texto cai pro antigo.
  let fishing: { score: number; label: string } | null = null;
  if (seaData) {
    const brNow = new Date();
    const brHour = Number(brNow.toLocaleTimeString('en-GB', { timeZone: 'America/Sao_Paulo', hour: '2-digit' }));
    const wh = seaData.marineHourly.wave_height?.[brHour];
    const wp = seaData.marineHourly.wave_period?.[brHour];
    const ws = seaData.windHourly.windspeed_10m?.[brHour];
    if (typeof wh === 'number' && typeof ws === 'number') {
      const eventos = getEventosDia(port, dataHoje);
      // Mesmos períodos solunares do content-generator (fonte única) — o bônus
      // solunar do score passa a usar a Teoria Solunar real, como o DailyScoreCard.
      const periodos = getSolunarPeriodos(port, dataHoje);
      const pesca = calcFishingScore(
        eventos,
        { waveHeight: wh, wavePeriod: wp ?? 0, windSpeed: ws },
        port.utcOffsetMin ?? BRT_OFFSET_MIN,
        localNow(brNow, port.utcOffsetMin).minutes,
        undefined, // tradutor padrão (PT_REASONS)
        periodos
      );
      fishing = { score: pesca.score, label: pesca.label };
    }
  }

  const { text: seoText, faq: seoFaq } = generateSEOContent(port, dataHoje, seaData?.summary ?? null, fishing, seoName);

  const referencePort = port.referencePortSlug ? getPortBySlug(port.referencePortSlug) : null;
  const referencePortName = referencePort ? (referencePort.cityName || referencePort.name) : undefined;

  return (
    <>
      <SchemaGenerator
        port={port}
        type={categoria === 'industrial' || port.name.toLowerCase().includes('porto') ? 'Port' : 'Beach'}
        url={`https://mareagora.com.br/mare/${estado}/${slug}`}
        title={`Tábua de Maré ${seoName} ${ano}`}
        description={`Horários e alturas das marés em ${seoName} (${port.state}) para ${ano}.`}
        faq={seoFaq}
        referencePortName={referencePortName}
      />

      {/* Resumo Gerado (AI Overview Target) — exibido como slider, texto completo preservado no HTML */}
      <SeoOverviewTicker
        title="Visão Geral Hoje"
        dateStr={dataHoje}
        utcOffsetMin={port.utcOffsetMin}
        text={seoText}
      />
      {/* Aviso de previsão estimada (só locais sem marégrafo próprio). Fica fora de
          PortPageContent para não mexer na hidratação já corrigida. */}
      <EstimateNotice port={port} />
      <PortPageContent
        slug={slug}
        portDescription={portDescription}
        blogPosts={blogPosts}
        blogStrategy={blogStrategy}
        todayStr={todayStr}
        // Ano corrente (tabela mensal/estatísticas) + folga para a virada do ano.
        tideData={getEventosPacked(port, addDaysBR(`${todayStr.slice(0, 4)}-01-01`, -2), addDaysBR(`${todayStr.slice(0, 4)}-12-31`, 60))}
        anosDisponiveis={getAnosDisponiveis(port)}
        // NOVO: dados já buscados no servidor, repassados como estado inicial
        // para o WindWaveCharts/useSeaConditions não precisarem refazer o
        // fetch no primeiro render do cliente (ver PortPageContent.tsx).
        initialMarineHourly={seaData?.marineHourly ?? null}
        initialWindHourly={seaData?.windHourly ?? null}
        initialSwell={seaData?.swellSnapshot ?? null}
        highlight={config?.highlight ? (
          <TideHighlight
            port={port}
            todayStr={todayStr}
            type={config.highlight}
          />
        ) : undefined}
      />
      <div className="container pb-16">
        {config?.highlight && (
          <TideOutlook port={port} todayStr={todayStr} type={config.highlight} seoName={seoName} />
        )}
        {/* Subpáginas de previsão (ondas/vento), estáticas como esta. */}
        <nav aria-label={`Previsão do mar em ${seoName}`} className="mt-10 grid sm:grid-cols-2 gap-3">
          <Link href={`/mare/${estado}/${slug}/ondas`} className="classic-card block hover:border-blue-300">
            <span className="font-bold font-syne text-slate-800">Previsão de ondas em {seoName}</span>
            <span className="block text-sm text-slate-500 mt-1">Altura, período e direção, hoje e nos próximos 7 dias</span>
          </Link>
          <Link href={`/mare/${estado}/${slug}/vento`} className="classic-card block hover:border-blue-300">
            <span className="font-bold font-syne text-slate-800">Previsão de vento em {seoName}</span>
            <span className="block text-sm text-slate-500 mt-1">Velocidade, rajadas e direção, hora a hora</span>
          </Link>
        </nav>
        <PortoFAQ slug={slug} categoria={categoria} />
        <PortosProximos slug={slug} />
        <ExploreCTA />

        <div className="mt-8 text-center">
          <Link href={`/embed?porto=${port.slug}`} className="text-sm text-blue-600 hover:underline">
            Coloque a maré de {port.cityName} no seu site (widget grátis)
          </Link>
        </div>

        {/* AdSense Rodapé */}
        <div className="mt-12 flex justify-center">
          <AdSlot slotId={AD_SLOTS.PREFOOTER} format="horizontal" />
        </div>
      </div>
    </>
  );
}
