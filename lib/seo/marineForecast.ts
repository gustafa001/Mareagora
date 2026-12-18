/**
 * Previsão de ondas e vento para as subpáginas /mare/[estado]/[porto]/ondas e /vento.
 *
 * Usa os MESMOS dados que a página da tábua já busca no build (getSeaConditionsSummary,
 * Open-Meteo, 7 dias, hora de São Paulo). Como o fetch é `force-cache`, o build faz uma
 * única requisição por porto para as três páginas. Nada aqui roda por visita: o site é
 * estático e é refeito pelo deploy diário.
 */
import { degToCompass } from '@/lib/tideUtils';
import type { MarineHourly, WindHourly } from '@/lib/seo/sea-conditions';

export interface DayForecast {
  date: string; // YYYY-MM-DD
  waveMin: number | null;
  waveMax: number | null;
  wavePeriod: number | null;
  waveDir: string | null;
  windAvg: number | null;
  windMax: number | null;
  gustMax: number | null;
  windDir: string | null;
}

export interface HourForecast {
  hora: string; // HH:mm
  wave: number | null;
  period: number | null;
  waveDir: string | null;
  wind: number | null;
  gust: number | null;
  windDir: string | null;
}

const nums = (arr: (number | null | undefined)[]) =>
  arr.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
const round1 = (n: number) => Math.round(n * 10) / 10;

/** Média circular (direções em graus): 350° e 10° dão 0°, não 180°. */
function avgDir(degs: number[]): string | null {
  if (!degs.length) return null;
  let x = 0;
  let y = 0;
  for (const d of degs) {
    x += Math.cos((d * Math.PI) / 180);
    y += Math.sin((d * Math.PI) / 180);
  }
  const deg = (Math.atan2(y, x) * 180) / Math.PI;
  return degToCompass((deg + 360) % 360);
}

function indicesPorDia(times: string[]): Map<string, number[]> {
  const map = new Map<string, number[]>();
  times.forEach((t, i) => {
    const d = t.slice(0, 10);
    if (!map.has(d)) map.set(d, []);
    map.get(d)!.push(i);
  });
  return map;
}

export function buildDailyForecast(marine: MarineHourly, wind: WindHourly): DayForecast[] {
  const mDias = indicesPorDia(marine.time ?? []);
  const wDias = indicesPorDia(wind.time ?? []);
  const datas = Array.from(new Set(Array.from(mDias.keys()).concat(Array.from(wDias.keys())))).sort();

  return datas.map((date) => {
    const mi = mDias.get(date) ?? [];
    const wi = wDias.get(date) ?? [];
    const waves = nums(mi.map((i) => marine.wave_height?.[i]));
    const periods = nums(mi.map((i) => marine.wave_period?.[i]));
    const wdirs = nums(mi.map((i) => marine.wave_direction?.[i]));
    const winds = nums(wi.map((i) => wind.windspeed_10m?.[i]));
    const gusts = nums(wi.map((i) => wind.windgusts_10m?.[i]));
    const vdirs = nums(wi.map((i) => wind.winddirection_10m?.[i]));
    return {
      date,
      waveMin: waves.length ? round1(Math.min(...waves)) : null,
      waveMax: waves.length ? round1(Math.max(...waves)) : null,
      wavePeriod: periods.length ? Math.round(periods.reduce((a, b) => a + b, 0) / periods.length) : null,
      waveDir: avgDir(wdirs),
      windAvg: winds.length ? Math.round(winds.reduce((a, b) => a + b, 0) / winds.length) : null,
      windMax: winds.length ? Math.round(Math.max(...winds)) : null,
      gustMax: gusts.length ? Math.round(Math.max(...gusts)) : null,
      windDir: avgDir(vdirs),
    };
  });
}

/** Horas de um dia, de `step` em `step` horas (padrão 3 h: 00, 03, ..., 21). */
export function buildHourlyForDate(marine: MarineHourly, wind: WindHourly, date: string, step = 3): HourForecast[] {
  const out: HourForecast[] = [];
  for (let h = 0; h < 24; h += step) {
    const key = `${date}T${String(h).padStart(2, '0')}:00`;
    const mi = (marine.time ?? []).indexOf(key);
    const wi = (wind.time ?? []).indexOf(key);
    if (mi < 0 && wi < 0) continue;
    const wave = mi >= 0 ? marine.wave_height?.[mi] : null;
    const period = mi >= 0 ? marine.wave_period?.[mi] : null;
    const wdir = mi >= 0 ? marine.wave_direction?.[mi] : null;
    const ws = wi >= 0 ? wind.windspeed_10m?.[wi] : null;
    const gu = wi >= 0 ? wind.windgusts_10m?.[wi] : null;
    const vdir = wi >= 0 ? wind.winddirection_10m?.[wi] : null;
    out.push({
      hora: `${String(h).padStart(2, '0')}:00`,
      wave: typeof wave === 'number' ? round1(wave) : null,
      period: typeof period === 'number' ? Math.round(period) : null,
      waveDir: typeof wdir === 'number' ? degToCompass(wdir) : null,
      wind: typeof ws === 'number' ? Math.round(ws) : null,
      gust: typeof gu === 'number' ? Math.round(gu) : null,
      windDir: typeof vdir === 'number' ? degToCompass(vdir) : null,
    });
  }
  return out;
}

/** O modelo de ondas não cobre alguns estuários/rios: a série vem toda null. */
export function hasWaveData(days: DayForecast[]): boolean {
  return days.some((d) => d.waveMax !== null);
}

export function hasWindData(days: DayForecast[]): boolean {
  return days.some((d) => d.windMax !== null);
}

const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

/** "sex, 19/12" */
export function diaCurto(date: string): string {
  const d = new Date(`${date}T12:00:00Z`);
  return `${DIAS[d.getUTCDay()].slice(0, 3)}, ${date.slice(8, 10)}/${date.slice(5, 7)}`;
}

/** "sexta-feira (19/12)" */
export function diaLongo(date: string): string {
  const d = new Date(`${date}T12:00:00Z`);
  const nome = DIAS[d.getUTCDay()];
  const sufixo = d.getUTCDay() === 0 || d.getUTCDay() === 6 ? '' : '-feira';
  return `${nome}${sufixo} (${date.slice(8, 10)}/${date.slice(5, 7)})`;
}

/** "na sexta-feira (19/12)" / "no sábado (20/12)" */
export function noDia(date: string): string {
  const dow = new Date(`${date}T12:00:00Z`).getUTCDay();
  return `${dow === 0 || dow === 6 ? 'no' : 'na'} ${diaLongo(date)}`;
}

export const fmtM = (n: number | null) => (n === null ? '—' : `${n.toFixed(1).replace('.', ',')} m`);
export const kmhToKnots = (n: number) => Math.round(n / 1.852);

/** Classificação simples para o leitor leigo (não é previsão de surf oficial). */
export function classeOnda(max: number | null): string {
  if (max === null) return 'sem dados';
  if (max < 0.5) return 'mar calmo';
  if (max < 1) return 'ondas pequenas';
  if (max < 1.5) return 'ondas médias';
  if (max < 2.5) return 'ondas grandes';
  return 'mar agitado';
}

/** Escala de Beaufort resumida, em km/h. */
export function classeVento(kmh: number | null): string {
  if (kmh === null) return 'sem dados';
  if (kmh < 6) return 'calmaria';
  if (kmh < 12) return 'brisa leve';
  if (kmh < 20) return 'brisa fraca';
  if (kmh < 29) return 'brisa moderada';
  if (kmh < 39) return 'vento fresco';
  if (kmh < 50) return 'vento forte';
  return 'vento muito forte';
}
