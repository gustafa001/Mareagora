import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PORTS } from '../lib/ports';
import { deslocarEventos, packEventos, unpackEventos, type RawEvento } from '../lib/mareEventos';
import { addDays, computeTideNow, heightAt, timelineFor } from '../lib/tideNow';
import { juntarAno, problemaNaTabua } from '../scripts/download-mare.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const estacao = (id: string) =>
  JSON.parse(readFileSync(path.join(ROOT, 'data', 'mare', `${id}.json`), 'utf-8')) as { metadata: object; events: RawEvento[] };

test('compactar e abrir devolve as mesmas marés em todos os locais', () => {
  for (const p of PORTS) {
    const evs = deslocarEventos(estacao(p.dhnId).events, p.offsetMinutes ?? 0);
    assert.deepEqual(
      unpackEventos(packEventos(evs)),
      evs.map(e => ({ dt: e.dt.slice(0, 16), height_m: e.height_m })),
      p.slug,
    );
  }
});

test('altura entre a última maré de hoje e a primeira de amanhã é interpolada', () => {
  const dia = '2026-12-09';
  const evs: RawEvento[] = [
    { dt: '2026-12-08T21:30', height_m: 0.3 },
    { dt: '2026-12-09T03:49', height_m: 2.12 },
    { dt: '2026-12-09T09:57', height_m: 0.46 },
    { dt: '2026-12-09T16:02', height_m: 2.25 },
    { dt: '2026-12-09T22:21', height_m: 0.35 },
    { dt: '2026-12-10T04:27', height_m: 2.11 },
    { dt: '2026-12-10T10:32', height_m: 0.46 },
  ];
  const tl = timelineFor(evs, dia);
  const h23 = heightAt(tl, 23 * 60);
  assert.ok(h23 !== null && h23 < 0.6, `23h logo após a baixa de 0,35 m, veio ${h23}`);
  const agora = computeTideNow(tl, 23 * 60);
  assert.equal(agora.nextHigh?.hora, '04:27');
  assert.equal(agora.nextLow?.hora, '10:32');
  assert.equal(agora.rising, true);
  assert.equal(heightAt(timelineFor(evs, addDays(dia, 30)), 600), null);
});

test('juntar 2027 não apaga 2026, e reimportar não duplica', () => {
  const atual = estacao('50228');
  const de2026 = atual.events.filter(e => e.dt.startsWith('2026'));
  const novo = { metadata: {}, events: de2026.map(e => ({ ...e, dt: e.dt.replace('2026', '2027') })) };
  assert.equal(problemaNaTabua(novo, 2027), null);
  const junto = juntarAno({ ...atual, events: de2026 }, novo, 2027, 2026);
  assert.equal(junto.events.length, de2026.length * 2);
  assert.equal(juntarAno(junto, novo, 2027, 2026).events.length, de2026.length * 2);
  assert.match(problemaNaTabua({ ...novo, events: novo.events.slice(50) }, 2027) ?? '', /dias/);
});

test('nenhum componente client carrega lib/mare (tábuas inteiras no navegador)', () => {
  const resolver = (de: string, spec: string) => {
    const base = spec.startsWith('@/') ? path.join(ROOT, spec.slice(2))
      : spec.startsWith('.') ? path.join(path.dirname(de), spec) : null;
    return base && ['.tsx', '.ts', '/index.ts'].map(x => base + x).find(existsSync);
  };
  const imports = (file: string) =>
    Array.from(readFileSync(file, 'utf-8').matchAll(/^(?:import|export)\s+(?!type\b)[^;]*?from\s+['"]([^'"]+)['"]/gm))
      .map(m => resolver(file, m[1])).filter((f): f is string => !!f);
  const proibido = path.join(ROOT, 'lib', 'mare.ts');
  for (const dir of ['app', 'components', 'hooks']) {
    for (const rel of readdirSync(path.join(ROOT, dir), { recursive: true }) as string[]) {
      const entrada = path.join(ROOT, dir, rel);
      if (!/\.tsx?$/.test(rel) || !/^\s*['"]use client['"]/.test(readFileSync(entrada, 'utf-8'))) continue;
      const vistos = new Set<string>([entrada]);
      vistos.forEach(f => imports(f).forEach(i => vistos.add(i)));
      assert.ok(!vistos.has(proibido), `${path.join(dir, rel)} importa lib/mare.ts`);
    }
  }
});
