'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  fetchSwellConditions,
  fetchCurrentWind,
  parseSwellSnapshot,
  type RessacaForecastDay,
  type HourlySwellEntry,
  type SeaConditionsData,
  type SwellSnapshot,
} from '@/lib/seaConditions';
import { fetchWithRetry } from '@/lib/fetchWithRetry';

export type { RessacaForecastDay, HourlySwellEntry };

const NO_FORECAST: RessacaForecastDay[] = [];
const NO_HOURLY: HourlySwellEntry[] = [];

/**
 * Condições do mar no navegador. Com `snapshot` (dados do build diário), o
 * card já abre preenchido e só troca quando a Open-Meteo responde; se ela
 * falhar, a previsão salva continua na tela (`stale`).
 */
export function useSeaConditions(lat: number, lon: number, snapshot?: SwellSnapshot | null) {
  const [sea, setSea] = useState<SeaConditionsData | null>(null);
  const [windSpeed, setWindSpeed] = useState<number | null>(null);
  const [stale, setStale] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    // Lido aqui (e não no 1º render) porque depende da hora da visita: no
    // render inicial daria diferença entre servidor e navegador (hidratação).
    const saved = parseSwellSnapshot(snapshot);
    setSea(saved);
    setStale(saved !== null);
    setLoading(saved === null);
    setError(null);
    setWindSpeed(null);

    fetchWithRetry((s) => fetchSwellConditions(lat, lon, s), signal)
      .then((data) => {
        if (signal.aborted) return;
        // Resposta sem swell não apaga uma previsão salva que tem swell.
        if (data.swellHeight === null && saved) return;
        setSea(data);
        setStale(false);
      })
      .catch((e) => {
        if (signal.aborted) return; // saiu da página
        console.error('Erro ao buscar condições do mar:', e);
        setError('Não foi possível carregar as condições do mar agora.');
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false);
      });

    // Vento à parte: se atrasar ou falhar, não segura nem derruba o card.
    fetchWithRetry((s) => fetchCurrentWind(lat, lon, s), signal)
      .then((v) => {
        if (!signal.aborted) setWindSpeed(v);
      })
      .catch(() => {});

    return () => controller.abort();
  }, [lat, lon, snapshot, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  return {
    waveHeight: sea?.waveHeight ?? null,
    windSpeed,
    swellHeight: sea?.swellHeight ?? null,
    swellPeriod: sea?.swellPeriod ?? null,
    swellDirection: sea?.swellDirection ?? null,
    forecast: sea?.forecast ?? NO_FORECAST,
    hourlyToday: sea?.hourlyToday ?? NO_HOURLY,
    loading,
    error,
    stale,
    retry,
  };
}
