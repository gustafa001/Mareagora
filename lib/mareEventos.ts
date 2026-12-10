/**
 * Regras puras sobre uma lista de eventos de maré (sem ler data/mare/*.json).
 *
 * Seguro para importar em componentes client. Quem lê os arquivos é
 * lib/mare.ts, que é SÓ do servidor: importá-lo num componente 'use client'
 * coloca as tábuas das 56 estações no JavaScript baixado pelo visitante.
 *
 * O servidor manda para o navegador só os eventos daquele porto, compactados
 * por packEventos(); o cliente abre com unpackEventos().
 */

export interface RawEvento {
  dt: string;         // "2026-04-03T03:40" (horário ingênuo, sem fuso)
  height_m: number;
}

export interface MareEvento {
  hora: string;       // "03:40"
  altura_m: number;   // 1.25
  tipo: 'high' | 'low';
  dt_iso: string;     // "2026-04-03T03:40"
}

export interface MareDia {
  data: string;       // "2026-04-03"
  eventos: MareEvento[];
  mares: MareEvento[]; // alias para compatibilidade
}

function inferTipo(eventos: RawEvento[]): MareEvento[] {
  return eventos.map((ev, i) => {
    const prev = eventos[i - 1]?.height_m ?? ev.height_m;
    const next = eventos[i + 1]?.height_m ?? ev.height_m;
    const tipo: 'high' | 'low' =
      ev.height_m >= prev && ev.height_m >= next ? 'high' : 'low';
    return {
      hora: ev.dt.slice(11, 16),
      altura_m: ev.height_m,
      tipo,
      dt_iso: ev.dt,
    };
  });
}

function agruparPorDia(eventos: RawEvento[]): MareDia[] {
  const porDia: Record<string, RawEvento[]> = {};
  for (const ev of eventos) (porDia[ev.dt.slice(0, 10)] ??= []).push(ev);
  return Object.entries(porDia).map(([data, evs]) => {
    const mares = inferTipo(evs);
    return { data, eventos: mares, mares };
  });
}

/**
 * Desloca o horário de um evento (dt no formato "YYYY-MM-DDTHH:MM") por N minutos.
 * Usado para aplicar a defasagem (offsetMinutes) de praias-satélite em relação
 * ao porto de referência (ex.: Bertioga = Santos + 15min, Peruíbe = Santos + 20min).
 * Conta feita em UTC: o horário é ingênuo e não pode sofrer conversão de fuso.
 */
function shiftDt(dt: string, offsetMinutes: number): string {
  if (!offsetMinutes) return dt;
  return minToDt(dtToMin(dt) + offsetMinutes);
}

export function deslocarEventos(eventos: RawEvento[], offsetMinutes = 0): RawEvento[] {
  if (!offsetMinutes) return eventos; // maioria dos portos: evita copiar o ano inteiro
  return eventos.map(ev => ({ ...ev, dt: shiftDt(ev.dt, offsetMinutes) }));
}

export function eventosDoDia(eventos: RawEvento[], data: string): MareEvento[] {
  return inferTipo(eventos.filter(ev => ev.dt.startsWith(data)));
}

export function eventosDoRange(eventos: RawEvento[], dataInicio: string, dias: number): MareDia[] {
  const inicio = dtToMin(`${dataInicio}T00:00`);
  const fim = inicio + dias * 1440;
  return agruparPorDia(eventos.filter(ev => {
    const t = dtToMin(ev.dt);
    return t >= inicio && t < fim;
  }));
}

export function eventosDoAno(eventos: RawEvento[], ano: number): MareDia[] {
  return agruparPorDia(eventos.filter(ev => ev.dt.startsWith(String(ano))));
}

/**
 * Anos presentes na tábua. Passe os eventos SEM defasagem: numa praia com +15 min,
 * a última maré de 31/12 criaria um ano a mais com uma única maré.
 */
export function anosDaTabua(eventos: RawEvento[]): number[] {
  return Array.from(new Set(eventos.map(ev => Number(ev.dt.slice(0, 4))))).sort((a, b) => a - b);
}

/** Ano seguinte ao de `hoje` (AAAA-MM-DD), se a tábua dele já foi importada. */
export function proximoAnoDisponivel(anos: number[], hoje: string): number | null {
  const proximo = Number(hoje.slice(0, 4)) + 1;
  return anos.includes(proximo) ? proximo : null;
}

// ───────────────────────── Formato compacto servidor → cliente ─────────────

function dtToMin(dt: string): number {
  return Date.parse(`${dt.slice(0, 16)}:00Z`) / 60_000;
}

function minToDt(min: number): string {
  return new Date(min * 60_000).toISOString().slice(0, 16);
}

/**
 * "minutosDesdeOAnterior,alturaCm;..." em base 36. Um ano de um porto ocupa
 * ~9 kB (o JSON original tem ~100 kB), o que importa para HTML e ISR.
 */
export function packEventos(eventos: RawEvento[]): string {
  let prev = 0;
  return eventos.map(ev => {
    const t = dtToMin(ev.dt);
    const delta = t - prev;
    prev = t;
    return `${delta.toString(36)},${Math.round(ev.height_m * 100).toString(36)}`;
  }).join(';');
}

export function unpackEventos(packed: string): RawEvento[] {
  if (!packed) return [];
  let t = 0;
  return packed.split(';').map(item => {
    const [delta, cm] = item.split(',');
    t += parseInt(delta, 36);
    return { dt: minToDt(t), height_m: parseInt(cm, 36) / 100 };
  });
}
