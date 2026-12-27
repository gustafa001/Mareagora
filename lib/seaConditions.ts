/**
 * MaréAgora — Busca de condições do mar (Open-Meteo)
 * ---------------------------------------------------------------------------
 * Lógica de fetch/parse compartilhada entre:
 *  - hooks/useSeaConditions.ts   → uso em Client Components (fetch a cada visita)
 *  - getSeaConditionsCached()    → uso em Server Components (dados entram no
 *                                   build diário estático; sem ISR na Cloudflare)
 *
 * Extraído para cá para não duplicar a URL/parse em dois lugares.
 */

import { marineLatLon } from '@/lib/marineCoords';

export interface RessacaForecastDay {
  date: string; // "YYYY-MM-DD"
  swellHeightMax: number | null; // m
  swellPeriodMax: number | null; // s
  swellDirection: number | null; // graus
}

export interface HourlySwellEntry {
  hour: number; // 0–23
  timeLabel: string; // "HH:mm", útil para exibir o horário do pico
  swellHeight: number | null;
  swellPeriod: number | null;
  swellDirection: number | null;
}

export interface SeaConditionsData {
  waveHeight: number | null;
  windSpeed: number | null;
  swellHeight: number | null;
  swellPeriod: number | null;
  swellDirection: number | null;
  forecast: RessacaForecastDay[];
  hourlyToday: HourlySwellEntry[];
}

/** Recorte da resposta da Marine API salvo no build diário (reserva do card). */
export interface SwellSnapshot {
  hourly: {
    time: string[];
    wave_height: (number | null)[];
    swell_wave_height: (number | null)[];
    swell_wave_period: (number | null)[];
    swell_wave_direction: (number | null)[];
  };
  daily: {
    time: string[];
    swell_wave_height_max?: (number | null)[];
    swell_wave_period_max?: (number | null)[];
    swell_wave_direction_dominant?: (number | null)[];
  };
}

const EMPTY: SeaConditionsData = {
  waveHeight: null,
  windSpeed: null,
  swellHeight: null,
  swellPeriod: null,
  swellDirection: null,
  forecast: [],
  hourlyToday: [],
};

function buildUrls(lat: number, lon: number) {
  const marineUrl = `https://marine-api.open-meteo.com/v1/marine?${marineLatLon(lat, lon)}&hourly=wave_height,swell_wave_height,swell_wave_period,swell_wave_direction&daily=swell_wave_height_max,swell_wave_period_max,swell_wave_direction_dominant&timezone=America%2FSao_Paulo&forecast_days=10`;
  const windUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=wind_speed_10m&wind_speed_unit=kmh&timezone=America%2FSao_Paulo`;
  return { marineUrl, windUrl };
}

function parseResponses(jsonWave: any, jsonWind: any): SeaConditionsData {
  const h = jsonWave?.hourly;
  if (!h?.time?.length) return EMPTY;

  const now = new Date();
  const nowPad = now.getHours().toString().padStart(2, '0');
  const todayStr = now.toLocaleDateString('en-CA');

  const idx = h.time.findIndex((t: string) => t.startsWith(todayStr) && t.includes(`T${nowPad}:`));
  const i = idx >= 0 ? idx : 0;

  const hourlyToday: HourlySwellEntry[] = [];
  h.time.forEach((t: string, j: number) => {
    if (t.startsWith(todayStr)) {
      const timeLabel = t.slice(11, 16);
      hourlyToday.push({
        hour: parseInt(timeLabel.split(':')[0], 10),
        timeLabel,
        swellHeight: h.swell_wave_height?.[j] ?? null,
        swellPeriod: h.swell_wave_period?.[j] ?? null,
        swellDirection: h.swell_wave_direction?.[j] ?? null,
      });
    }
  });

  const d = jsonWave?.daily;
  const forecast: RessacaForecastDay[] = d?.time
    ? d.time.map((date: string, idx2: number) => ({
        date,
        swellHeightMax: d.swell_wave_height_max?.[idx2] ?? null,
        swellPeriodMax: d.swell_wave_period_max?.[idx2] ?? null,
        swellDirection: d.swell_wave_direction_dominant?.[idx2] ?? null,
      }))
    : [];

  return {
    waveHeight: h.wave_height?.[i] ?? null,
    swellHeight: h.swell_wave_height?.[i] ?? null,
    swellPeriod: h.swell_wave_period?.[i] ?? null,
    swellDirection: h.swell_wave_direction?.[i] ?? null,
    windSpeed: jsonWind?.current?.wind_speed_10m ?? null,
    forecast,
    hourlyToday,
  };
}

/**
 * Converte a reserva do build no formato do card, para o momento da visita.
 * Retorna null se ela não cobre o dia de hoje (deploy parado há dias): é
 * melhor não mostrar nada do que mostrar um dia antigo como se fosse hoje.
 */
export function parseSwellSnapshot(snapshot: SwellSnapshot | null | undefined): SeaConditionsData | null {
  if (!snapshot) return null;
  const data = parseResponses(snapshot, null);
  if (data.hourlyToday.length === 0) return null;
  const todayStr = new Date().toLocaleDateString('en-CA');
  return { ...data, forecast: data.forecast.filter((d) => d.date >= todayStr) };
}

/** Só ondas/swell (Marine API). Lança erro se a resposta não servir. */
export async function fetchSwellConditions(
  lat: number,
  lon: number,
  signal?: AbortSignal
): Promise<SeaConditionsData> {
  const res = await fetch(buildUrls(lat, lon).marineUrl, { signal });
  if (!res.ok) throw new Error(`Open-Meteo Marine API retornou ${res.status}`);
  const json = await res.json();
  if (!json?.hourly?.time?.length) throw new Error('Open-Meteo Marine API sem dados horários');
  return parseResponses(json, null);
}

/** Só o vento atual. */
export async function fetchCurrentWind(
  lat: number,
  lon: number,
  signal?: AbortSignal
): Promise<number | null> {
  const res = await fetch(buildUrls(lat, lon).windUrl, { signal });
  if (!res.ok) throw new Error(`Open-Meteo retornou ${res.status}`);
  return (await res.json())?.current?.wind_speed_10m ?? null;
}

/**
 * Busca as condições do mar. Funciona em client e em server.
 * Em Server Components, passe `revalidateSeconds` para buscar uma vez no
 * build (cache: 'force-cache'); o deploy diário atualiza os dados.
 * Em Client Components, deixe `revalidateSeconds` undefined e passe um
 * `signal` de AbortController se quiser timeout.
 */
export async function fetchSeaConditions(
  lat: number,
  lon: number,
  options?: { revalidateSeconds?: number; signal?: AbortSignal }
): Promise<SeaConditionsData> {
  const { marineUrl, windUrl } = buildUrls(lat, lon);
  // No servidor (revalidateSeconds informado) o resultado entra no build diário
  // estático; `next.revalidate` aqui transformaria a página em ISR de novo.
  const fetchInit: RequestInit = {
    signal: options?.signal,
    ...(options?.revalidateSeconds ? { cache: 'force-cache' as const } : {}),
  };

  const [resWave, resWind] = await Promise.all([
    fetch(marineUrl, fetchInit),
    fetch(windUrl, fetchInit),
  ]);

  if (!resWave.ok) {
    throw new Error(`Open-Meteo Marine API retornou ${resWave.status}`);
  }

  const [jsonWave, jsonWind] = await Promise.all([
    resWave.json(),
    resWind.ok ? resWind.json() : Promise.resolve(null),
  ]);

  return parseResponses(jsonWave, jsonWind);
}

/**
 * Atalho para Server Components: busca com cache de 1h.
 * Ex.: const dados = await getSeaConditionsCached(lat, lon);
 */
export function getSeaConditionsCached(lat: number, lon: number) {
  return fetchSeaConditions(lat, lon, { revalidateSeconds: 3600 });
}
