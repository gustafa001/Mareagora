import Link from 'next/link';
import NavBar from '@/components/NavBar';
import AdSlot from '@/components/ads/AdSlot';
import SchemaGenerator from '@/components/seo/SchemaGenerator';
import { AD_SLOTS } from '@/lib/adConfig';
import { getPortosProximos, type Port } from '@/lib/ports';
import { getStateName, getStateSlug } from '@/lib/states';
import {
  classeOnda,
  classeVento,
  diaCurto,
  diaLongo,
  fmtM,
  noDia,
  kmhToKnots,
  type DayForecast,
  type HourForecast,
} from '@/lib/seo/marineForecast';

export type ForecastKind = 'ondas' | 'vento';

interface Props {
  kind: ForecastKind;
  port: Port;
  seoName: string;
  days: DayForecast[];
  hoursToday: HourForecast[];
  /** Data/hora do build em Brasília, para o leitor saber de quando é o dado. */
  geradoEm: string;
  /** false quando o modelo não tem dado para o local (estuários/rios). */
  available?: boolean;
}

const LABEL: Record<ForecastKind, string> = { ondas: 'Ondas', vento: 'Vento' };

export function forecastUrl(port: Port, kind: ForecastKind) {
  return `https://mareagora.com.br/mare/${getStateSlug(port.state)}/${port.slug}/${kind}`;
}

/** Texto-resumo do dia + semana (vai no HTML e no FAQ, sem depender de JavaScript). */
export function forecastSummary(kind: ForecastKind, seoName: string, days: DayForecast[]) {
  const hoje = days[0];
  const resto = days.slice(1);
  if (!hoje) return { text: '', faq: [] as { question: string; answer: string }[] };
  // O dia de hoje vira "hoje" (e não "na quinta-feira (17/12)") quando é o extremo da semana.
  const em = (date: string) => (date === hoje.date ? 'hoje' : noDia(date));
  const dia = (date: string) => (date === hoje.date ? 'hoje' : diaLongo(date));

  if (kind === 'ondas') {
    const comDado = days.filter((d) => d.waveMax !== null);
    const maior = comDado.reduce<DayForecast | null>((a, d) => (!a || d.waveMax! > a.waveMax! ? d : a), null);
    const menor = comDado.reduce<DayForecast | null>((a, d) => (!a || d.waveMax! < a.waveMax! ? d : a), null);
    const textoHoje =
      hoje.waveMax !== null
        ? `Hoje, ${diaLongo(hoje.date)}, as ondas em ${seoName} ficam entre ${fmtM(hoje.waveMin)} e ${fmtM(hoje.waveMax)}` +
          `${hoje.wavePeriod ? `, com período médio de ${hoje.wavePeriod} s` : ''}` +
          `${hoje.waveDir ? ` e ondulação de ${hoje.waveDir}` : ''} (${classeOnda(hoje.waveMax)}).`
        : `A previsão de ondas de hoje para ${seoName} não está disponível.`;
    const textoSemana =
      maior && menor && maior.date !== menor.date && resto.length
        ? ` Na semana, o mar fica maior ${em(maior.date)}, com até ${fmtM(maior.waveMax)}, e mais calmo ${em(menor.date)}, com no máximo ${fmtM(menor.waveMax)}.`
        : '';
    const faq = [
      {
        question: `Qual o tamanho das ondas hoje em ${seoName}?`,
        answer: textoHoje,
      },
      ...(maior
        ? [{
            question: `Qual o melhor dia da semana para surfar em ${seoName}?`,
            answer: `Pela previsão, o maior swell da semana é ${em(maior.date)}, com ondas de até ${fmtM(maior.waveMax)}${maior.wavePeriod ? ` e período de ${maior.wavePeriod} s` : ''}. Confira também o vento: vento terral (da terra para o mar) deixa a onda mais lisa.`,
          }]
        : []),
      ...(menor && menor.date !== maior?.date
        ? [{
            question: `Quando o mar fica mais calmo em ${seoName}?`,
            answer: `O dia de mar mais calmo da semana deve ser ${dia(menor.date)}, com ondas de no máximo ${fmtM(menor.waveMax)}.`,
          }]
        : []),
    ];
    return { text: textoHoje + textoSemana, faq };
  }

  const comDado = days.filter((d) => d.windMax !== null);
  const maisForte = comDado.reduce<DayForecast | null>((a, d) => (!a || d.windMax! > a.windMax! ? d : a), null);
  const maisFraco = comDado.reduce<DayForecast | null>((a, d) => (!a || d.windMax! < a.windMax! ? d : a), null);
  const textoHoje =
    hoje.windMax !== null
      ? `Hoje, ${diaLongo(hoje.date)}, o vento em ${seoName} sopra em média ${hoje.windAvg} km/h` +
        `${hoje.windDir ? ` de ${hoje.windDir}` : ''}, chegando a ${hoje.windMax} km/h (${kmhToKnots(hoje.windMax)} nós)` +
        `${hoje.gustMax !== null ? ` com rajadas de até ${hoje.gustMax} km/h` : ''} (${classeVento(hoje.windMax)}).`
      : `A previsão de vento de hoje para ${seoName} não está disponível.`;
  const textoSemana =
    maisForte && maisFraco && maisForte.date !== maisFraco.date && resto.length
      ? ` Na semana, o dia mais ventoso deve ser ${dia(maisForte.date)} (até ${maisForte.windMax} km/h) e o mais calmo ${dia(maisFraco.date)} (até ${maisFraco.windMax} km/h).`
      : '';
  const faq = [
    { question: `Como está o vento hoje em ${seoName}?`, answer: textoHoje },
    ...(maisForte
      ? [{
          question: `Qual o melhor dia para kitesurf e vela em ${seoName}?`,
          answer: `O dia com mais vento na previsão é ${dia(maisForte.date)}, com média de ${maisForte.windAvg} km/h e máximo de ${maisForte.windMax} km/h (${kmhToKnots(maisForte.windMax!)} nós)${maisForte.windDir ? `, de ${maisForte.windDir}` : ''}.`,
        }]
      : []),
    ...(maisFraco && maisFraco.date !== maisForte?.date
      ? [{
          question: `Quando o vento fica mais fraco em ${seoName}?`,
          answer: `O dia mais calmo deve ser ${dia(maisFraco.date)}, com vento de no máximo ${maisFraco.windMax} km/h. Bom para pesca embarcada, stand up paddle e caiaque.`,
        }]
      : []),
  ];
  return { text: textoHoje + textoSemana, faq };
}

export default function MarineForecastPage({ kind, port, seoName, days, hoursToday, geradoEm, available = true }: Props) {
  const estado = getStateSlug(port.state);
  const base = `/mare/${estado}/${port.slug}`;
  const outro: ForecastKind = kind === 'ondas' ? 'vento' : 'ondas';
  const { text, faq } = forecastSummary(kind, seoName, days);
  const proximos = getPortosProximos(port.slug, 6);
  const titulo = `${LABEL[kind]} em ${seoName}`;

  return (
    <main className="min-h-screen pb-20">
      <SchemaGenerator
        type="WebPage"
        url={forecastUrl(port, kind)}
        title={`Previsão de ${LABEL[kind]} ${seoName}`}
        description={text}
        faq={faq}
      />
      <NavBar />

      <section className="relative overflow-hidden hero-section pt-10 pb-10 border-b border-white/5">
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/50 via-slate-950/70 to-slate-950" />
        <div className="container relative z-10 text-center">
          <nav aria-label="Navegação" className="text-xs text-slate-300/80 mb-4">
            <Link href="/" className="hover:text-white">Início</Link>
            {' › '}
            <Link href={`/estados/${estado}`} className="hover:text-white">{getStateName(port.state)}</Link>
            {' › '}
            <Link href={base} className="hover:text-white">{seoName}</Link>
            {' › '}
            <span className="text-white">{LABEL[kind]}</span>
          </nav>
          <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold font-syne leading-tight text-white drop-shadow-md">
            Previsão de {LABEL[kind]} {seoName} — próximos 7 dias
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-slate-300/85">
            {port.state} · Modelo Open-Meteo · Atualizado em {geradoEm}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2 text-sm font-semibold">
            <Link href={base} className="px-4 py-2 rounded-xl bg-white/10 text-white border border-white/15 hover:bg-white/20">
              Tábua de maré
            </Link>
            <span className="px-4 py-2 rounded-xl bg-blue-600 text-white">{LABEL[kind]}</span>
            <Link href={`${base}/${outro}`} className="px-4 py-2 rounded-xl bg-white/10 text-white border border-white/15 hover:bg-white/20">
              {LABEL[outro]}
            </Link>
          </div>
        </div>
      </section>

      <div className="container py-8 space-y-8">
        {!available && (
          <section className="classic-card">
            <p className="text-slate-700">
              O modelo de previsão não cobre {kind === 'ondas' ? 'ondas' : 'vento'} neste ponto (por exemplo, dentro de rios e baías fechadas).
              Veja a <Link href={base} className="text-blue-600 underline">tábua de maré de {seoName}</Link> ou os locais próximos abaixo.
            </p>
          </section>
        )}
        {available && (<>
        <section className="classic-card">
          <h2 className="text-xl font-bold font-syne text-slate-800 mb-3">{titulo} hoje</h2>
          <p className="text-slate-700 leading-relaxed">{text}</p>
        </section>

        <section className="classic-card overflow-x-auto">
          <h2 className="text-xl font-bold font-syne text-slate-800 mb-4">{titulo} dia a dia</h2>
          <table className="w-full text-sm text-left">
            <thead className="text-slate-500 border-b">
              {kind === 'ondas' ? (
                <tr>
                  <th className="py-2 pr-3">Dia</th>
                  <th className="py-2 pr-3">Altura</th>
                  <th className="py-2 pr-3">Período</th>
                  <th className="py-2 pr-3">Direção</th>
                  <th className="py-2 hidden sm:table-cell">Condição</th>
                </tr>
              ) : (
                <tr>
                  <th className="py-2 pr-3">Dia</th>
                  <th className="py-2 pr-3 hidden sm:table-cell">Média</th>
                  <th className="py-2 pr-3">Máximo</th>
                  <th className="py-2 pr-3">Rajada</th>
                  <th className="py-2 pr-3">Direção</th>
                  <th className="py-2 hidden sm:table-cell">Condição</th>
                </tr>
              )}
            </thead>
            <tbody>
              {days.map((d, i) => (
                <tr key={d.date} className={`border-b last:border-0 ${i === 0 ? 'bg-blue-50/60 font-semibold' : ''}`}>
                  <td className="py-2 pr-3 whitespace-nowrap">{i === 0 ? 'Hoje' : diaCurto(d.date)}</td>
                  {kind === 'ondas' ? (
                    <>
                      <td className="py-2 pr-3 whitespace-nowrap">
                        {d.waveMax === null ? '—' : `${fmtM(d.waveMin)} – ${fmtM(d.waveMax)}`}
                      </td>
                      <td className="py-2 pr-3">{d.wavePeriod ? `${d.wavePeriod} s` : '—'}</td>
                      <td className="py-2 pr-3">{d.waveDir ?? '—'}</td>
                      <td className="py-2 hidden sm:table-cell">{classeOnda(d.waveMax)}</td>
                    </>
                  ) : (
                    <>
                      <td className="py-2 pr-3 whitespace-nowrap hidden sm:table-cell">{d.windAvg ?? '—'} km/h</td>
                      <td className="py-2 pr-3 whitespace-nowrap">
                        {d.windMax === null ? '—' : <>{d.windMax} km/h <span className="text-slate-400 text-xs">({kmhToKnots(d.windMax)} nós)</span></>}
                      </td>
                      <td className="py-2 pr-3 whitespace-nowrap">{d.gustMax ?? '—'} km/h</td>
                      <td className="py-2 pr-3">{d.windDir ?? '—'}</td>
                      <td className="py-2 hidden sm:table-cell">{classeVento(d.windMax)}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <div className="flex justify-center">
          <AdSlot slotId={AD_SLOTS.INCONTENT_RECT} format="rectangle" />
        </div>

        {hoursToday.length > 0 && (
          <section className="classic-card overflow-x-auto">
            <h2 className="text-xl font-bold font-syne text-slate-800 mb-4">{titulo} hora a hora (hoje)</h2>
            <table className="w-full text-sm text-left">
              <thead className="text-slate-500 border-b">
                <tr>
                  <th className="py-2 pr-3">Hora</th>
                  {kind === 'ondas' ? (
                    <>
                      <th className="py-2 pr-3">Onda</th>
                      <th className="py-2 pr-3">Período</th>
                      <th className="py-2 pr-3">Direção</th>
                      <th className="py-2">Vento</th>
                    </>
                  ) : (
                    <>
                      <th className="py-2 pr-3">Vento</th>
                      <th className="py-2 pr-3">Rajada</th>
                      <th className="py-2 pr-3">Direção</th>
                      <th className="py-2">Onda</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {hoursToday.map((h) => (
                  <tr key={h.hora} className="border-b last:border-0">
                    <td className="py-2 pr-3">{h.hora}</td>
                    {kind === 'ondas' ? (
                      <>
                        <td className="py-2 pr-3">{fmtM(h.wave)}</td>
                        <td className="py-2 pr-3">{h.period ? `${h.period} s` : '—'}</td>
                        <td className="py-2 pr-3">{h.waveDir ?? '—'}</td>
                        <td className="py-2">{h.wind === null ? '—' : `${h.wind} km/h ${h.windDir ?? ''}`}</td>
                      </>
                    ) : (
                      <>
                        <td className="py-2 pr-3">{h.wind === null ? '—' : `${h.wind} km/h`}</td>
                        <td className="py-2 pr-3">{h.gust === null ? '—' : `${h.gust} km/h`}</td>
                        <td className="py-2 pr-3">{h.windDir ?? '—'}</td>
                        <td className="py-2">{fmtM(h.wave)}</td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {faq.length > 0 && (
          <section className="classic-card">
            <h2 className="text-xl font-bold font-syne text-slate-800 mb-4">Perguntas frequentes</h2>
            <div className="space-y-4">
              {faq.map((f) => (
                <div key={f.question}>
                  <h3 className="font-semibold text-slate-800">{f.question}</h3>
                  <p className="text-slate-700 mt-1">{f.answer}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        </>)}

        <p className="text-xs text-slate-500">
          {kind === 'ondas'
            ? 'Altura significativa de onda (média do terço maior das ondas) em mar aberto próximo à costa. Na arrebentação a onda pode ser maior ou menor conforme o fundo e a posição da praia.'
            : 'Vento a 10 m de altura. Direção indica de onde o vento vem (ex.: NE = vem do nordeste).'}
          {' '}Previsão numérica, sujeita a mudanças; use junto com avisos da Marinha.
        </p>

        {proximos.length > 0 && (
          <section className="classic-card">
            <h2 className="text-xl font-bold font-syne text-slate-800 mb-4">{LABEL[kind]} em locais próximos</h2>
            <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {proximos.map((p) => (
                <li key={p.slug}>
                  <Link
                    href={`/mare/${getStateSlug(p.estado)}/${p.slug}/${kind}`}
                    className="block rounded-lg border border-slate-200 px-3 py-2 hover:border-blue-300 hover:text-blue-700"
                  >
                    {LABEL[kind]} em {p.nome} <span className="text-slate-400">· {p.distanciaKm} km</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="flex justify-center">
          <AdSlot slotId={AD_SLOTS.PREFOOTER} format="horizontal" />
        </div>
      </div>
    </main>
  );
}
