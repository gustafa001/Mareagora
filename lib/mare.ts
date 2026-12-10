/**
 * Leitura das tábuas em data/mare/*.json — SÓ NO SERVIDOR.
 *
 * Não importe valores daqui em componentes 'use client' (tipos podem): o
 * require dinâmico abaixo leva as 56 estações para o bundle do navegador.
 * No cliente use lib/mareEventos.ts. tests/mareEventos.test.ts vigia isso.
 */
import type { Port } from './ports';
import {
  deslocarEventos,
  anosDaTabua,
  eventosDoAno,
  eventosDoDia,
  eventosDoRange,
  packEventos,
  type MareDia,
  type MareEvento,
  type RawEvento,
} from './mareEventos';

export type { MareDia, MareEvento } from './mareEventos';

function loadShiftedEvents(port: Port): RawEvento[] {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const raw = require(`../data/mare/${port.dhnId}.json`);
  return deslocarEventos(raw.events as RawEvento[], port.offsetMinutes ?? 0);
}

export function getEventosDia(port: Port, data: string): MareEvento[] {
  try {
    return eventosDoDia(loadShiftedEvents(port), data);
  } catch {
    return [];
  }
}

export function getEventosRange(port: Port, dataInicio: string, dias: number): MareDia[] {
  try {
    return eventosDoRange(loadShiftedEvents(port), dataInicio, dias);
  } catch {
    return [];
  }
}

export function getEventosAno(port: Port, ano: number): MareDia[] {
  try {
    return eventosDoAno(loadShiftedEvents(port), ano);
  } catch {
    return [];
  }
}

/** Anos com tábua na estação do porto. */
export function getAnosDisponiveis(port: Port): number[] {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const raw = require(`../data/mare/${port.dhnId}.json`);
    return anosDaTabua(raw.events as RawEvento[]);
  } catch {
    return [];
  }
}

/**
 * Eventos do porto entre duas datas (inclusive), compactados para passar como
 * prop a um componente client. A folga depois de "hoje" cobre páginas em cache
 * (ISR/PWA offline) abertas dias depois de geradas.
 */
export function getEventosPacked(port: Port, de: string, ate: string): string {
  try {
    return packEventos(loadShiftedEvents(port).filter(ev => {
      const dia = ev.dt.slice(0, 10);
      return dia >= de && dia <= ate;
    }));
  } catch {
    return '';
  }
}

export function getMetadata(port: Port): {
  station_id?: string;
  station_name?: string;
  nivel_medio_m?: number;
  imported_at?: string;
} | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const raw = require(`../data/mare/${port.dhnId}.json`);
    return raw.metadata ?? null;
  } catch {
    return null;
  }
}
