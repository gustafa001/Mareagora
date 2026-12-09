import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PORTS } from '../lib/ports';
import { BRT_OFFSET_MIN, brtNow, getTideNow, localNow } from '../lib/tideNow';

test('fuso de cada local é o da tábua da estação', () => {
  for (const p of PORTS) {
    const { metadata } = JSON.parse(readFileSync(new URL(`../data/mare/${p.dhnId}.json`, import.meta.url), 'utf-8'));
    assert.equal(p.utcOffsetMin ?? BRT_OFFSET_MIN, metadata.tz_offset * 60, p.slug);
  }
});

test('sem fuso informado, localNow é igual ao relógio de Brasília', () => {
  for (let h = 0; h < 24 * 400; h += 7) {
    const d = new Date(Date.UTC(2026, 0, 1, h, 37));
    assert.deepEqual(localNow(d), brtNow(d));
  }
});

test('Noronha: às 23h30 de Brasília já é o dia seguinte e a contagem usa a hora local', () => {
  const agora = new Date('2026-12-10T02:30:00Z');
  assert.deepEqual(localNow(agora, -120), { dateStr: '2026-12-10', minutes: 30 });
  const eventos = [
    { dt: '2026-12-09T20:00', height_m: 0.2 },
    { dt: '2026-12-10T02:00', height_m: 2.0 },
    { dt: '2026-12-10T08:00', height_m: 0.3 },
  ];
  assert.equal(getTideNow(eventos, agora, -120).nextHigh?.minutesFromNow, 90);
});
