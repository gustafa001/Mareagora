import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PORTS } from '../lib/ports';
import { buildMonthRows } from '../lib/monthlyTideCalc';
import { atualizarAnos, tideTitle } from '../lib/seo/tideTitle';
import { anosDaTabua, deslocarEventos, eventosDoAno, packEventos, proximoAnoDisponivel, unpackEventos, type RawEvento } from '../lib/mareEventos';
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

test('todo ano oferecido no seletor tem a tábua inteira, mesmo em praias com defasagem', () => {
  for (const p of PORTS) {
    const { events } = estacao(p.dhnId);
    const anos = anosDaTabua(events);
    assert.ok(anos.length > 0, p.slug);
    const locais = deslocarEventos(events, p.offsetMinutes ?? 0);
    for (const ano of anos) {
      const meses = new Set(eventosDoAno(locais, ano).map(d => d.data.slice(0, 7)));
      assert.equal(meses.size, 12, `${p.slug} ${ano}`);
    }
  }
});

test('tábua mensal mostra todas as marés do dia, não só 4', () => {
  // Santos, 1º/1/2027: 6 marés, e a mais alta (21:57) é a última.
  const dias = eventosDoAno(estacao('50228').events, 2027);
  const [dia1] = buildMonthRows(dias, 2027, 0, -23.96, -46.31, '');
  assert.deepEqual(dia1.mares.map(m => m.hora), ['03:32', '05:08', '06:47', '12:01', '16:08', '21:57']);
  assert.equal(dia1.mares[5].alta, true);

  for (const id of ['60380', '60245', '50145']) { // portos com até 8 marés por dia
    const ano = eventosDoAno(estacao(id).events, 2027);
    const linhas = Array.from({ length: 12 }, (_, m) => buildMonthRows(ano, 2027, m, -27, -48, '')).flat();
    assert.equal(linhas.length, 365);
    assert.equal(linhas.reduce((n, l) => n + l.mares.length, 0), ano.reduce((n, d) => n + d.mares.length, 0), id);
  }
});

test('aviso do ano seguinte aparece só enquanto ele é o próximo', () => {
  assert.equal(proximoAnoDisponivel([2026, 2027], '2026-12-31'), 2027);
  assert.equal(proximoAnoDisponivel([2026, 2027], '2027-01-01'), null);
  assert.equal(proximoAnoDisponivel([2026], '2026-12-10'), null);
});

test('título inclui o ano seguinte sem passar de 60 caracteres nem perder "Hoje"', () => {
  const op = ['Maré Alta e Baixa Hoje', 'Horários de Hoje', 'Maré Hoje'];
  assert.equal(tideTitle('Guarujá', 2026, 2027, op), 'Tábua de Maré Guarujá 2026 e 2027 — Maré Alta e Baixa Hoje');
  assert.equal(tideTitle('Guarujá', 2027, null, op), 'Tábua de Maré Guarujá 2027 — Maré Alta e Baixa Hoje');
  // Sufixo próprio do local vale mais que o ano seguinte.
  assert.equal(
    tideTitle('Maragogi', 2026, 2027, ['Horário das Piscinas Naturais', ...op]),
    'Tábua de Maré Maragogi 2026 — Horário das Piscinas Naturais',
  );
  for (const p of PORTS) {
    const antes = tideTitle(p.cityName, 2026, null, op);
    const depois = tideTitle(p.cityName, 2026, 2027, op);
    assert.ok(depois.length <= 60, depois);
    assert.equal(/Hoje/.test(depois), /Hoje/.test(antes), depois);
  }
});

test('descrições trocam o ano fixo pelos anos da tábua', () => {
  assert.equal(atualizarAnos('marés de Santos para hoje e 2026. Horários', 2026, 2027), 'marés de Santos para hoje, 2026 e 2027. Horários');
  assert.equal(atualizarAnos('marés de Santos para hoje e 2026.', 2027, null), 'marés de Santos para hoje e 2027.');
  assert.equal(atualizarAnos('São Luís (MA) em 2026: preamar', 2026, 2027), 'São Luís (MA) em 2026 e 2027: preamar');
});
