'use client';

import { useEffect, useState } from 'react';
import type { Port } from '@/lib/ports';
import { deslocarEventos, type RawEvento } from '@/lib/mareEventos';
import { tideDataUrl } from '@/lib/tideDataUrl';

/**
 * Marés de uma lista curta de portos (ex.: favoritos), buscadas sob demanda em
 * /dados/mare/[id].json (arquivo estático na CDN e no service worker). Portos que
 * falharem simplesmente não aparecem no resultado.
 */
export function usePortsTideEvents(ports: Port[]): Record<string, RawEvento[]> {
  const [bySlug, setBySlug] = useState<Record<string, RawEvento[]>>({});
  const key = ports.map(p => p.slug).join(',');

  useEffect(() => {
    let cancelled = false;
    // Praias vizinhas dividem a mesma estação: uma requisição por estação.
    for (const id of Array.from(new Set(ports.map(p => p.dhnId)))) {
      fetch(tideDataUrl(id))
        .then(res => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        })
        .then((data: { events: RawEvento[] }) => {
          if (cancelled) return;
          const novos: Record<string, RawEvento[]> = {};
          for (const p of ports) {
            if (p.dhnId === id) novos[p.slug] = deslocarEventos(data.events, p.offsetMinutes ?? 0);
          }
          setBySlug(prev => ({ ...prev, ...novos }));
        })
        .catch(err => console.error(`[usePortsTideEvents] estação ${id}:`, err));
    }
    return () => { cancelled = true; };
    // `ports` é recriado a cada render; a lista de slugs é o que importa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return bySlug;
}
