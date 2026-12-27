import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchWithRetry } from '../lib/fetchWithRetry';
import { parseSwellSnapshot, type SwellSnapshot } from '../lib/seaConditions';

const never = (s: AbortSignal) =>
  new Promise<string>((_, reject) => s.addEventListener('abort', () => reject(new Error('timeout'))));

test('busca lenta: estoura o tempo, tenta de novo e devolve o resultado', async () => {
  let n = 0;
  const r = await fetchWithRetry((s) => (++n === 1 ? never(s) : Promise.resolve('ok')), new AbortController().signal, { timeoutMs: 20, delayMs: 1 });
  assert.equal(r, 'ok');
  assert.equal(n, 2);
});

test('tempo esgotado em todas as tentativas vira erro (não fica em silêncio)', async () => {
  await assert.rejects(fetchWithRetry(never, new AbortController().signal, { timeoutMs: 10, delayMs: 1 }), /timeout/);
});

test('sair da página cancela sem nova tentativa', async () => {
  const c = new AbortController();
  let n = 0;
  const p = fetchWithRetry((s) => { n++; return never(s); }, c.signal, { timeoutMs: 1000, delayMs: 1 });
  c.abort();
  await assert.rejects(p);
  assert.equal(n, 1);
});

function snapshotFrom(start: Date): SwellSnapshot {
  const day = (i: number) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i).toLocaleDateString('en-CA');
  const time = [0, 1].flatMap((d) => Array.from({ length: 24 }, (_, h) => `${day(d)}T${String(h).padStart(2, '0')}:00`));
  const v = time.map((_, i) => i / 10);
  return {
    hourly: { time, wave_height: v, swell_wave_height: v, swell_wave_period: v, swell_wave_direction: v },
    daily: { time: [0, 1, 2].map(day), swell_wave_height_max: [1, 2, 3], swell_wave_period_max: [8, 8, 8] },
  };
}
const daysAgo = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return d; };

test('previsão salva hoje preenche o card', () => {
  const r = parseSwellSnapshot(snapshotFrom(daysAgo(0)));
  assert.equal(r?.hourlyToday.length, 24);
  assert.equal(r?.forecast.length, 3);
});

test('previsão de ontem: o primeiro dia passa a ser hoje', () => {
  const r = parseSwellSnapshot(snapshotFrom(daysAgo(1)));
  assert.equal(r?.forecast[0].date, new Date().toLocaleDateString('en-CA'));
  assert.equal(r?.forecast[0].swellHeightMax, 2);
});

test('previsão velha demais não é mostrada como se fosse de hoje', () => {
  assert.equal(parseSwellSnapshot(snapshotFrom(daysAgo(3))), null);
  assert.equal(parseSwellSnapshot(null), null);
});
