import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { scriptRetomar } from '../lib/retomarPraia';

function abrirHome(search: string, guardado: Record<string, string>) {
  const r = { destino: null as string | null, reservou: false };
  vm.runInNewContext(scriptRetomar(), {
    URLSearchParams,
    location: { search, replace: (u: string) => { r.destino = u; } },
    localStorage: { getItem: (k: string) => guardado[k] ?? null },
    document: { documentElement: { setAttribute: () => { r.reservou = true; } } },
  });
  return r;
}
const FAV = 'mareagora_favorite_ports';
const REC = 'mareagora_recent_ports';

test('app instalado abre na primeira praia favorita que existe', () => {
  assert.equal(abrirHome('?app=1', { [FAV]: '["guaruja","sao-luis"]' }).destino, '/mare/sao-paulo/guaruja');
  assert.equal(abrirHome('?app=1', { [FAV]: '["nao-existe","sao-luis"]' }).destino, '/mare/maranhao/sao-luis');
});

test('app sem favorito fica na home, mesmo com praia já vista', () => {
  assert.deepEqual(abrirHome('?app=1', { [REC]: '["guaruja"]' }), { destino: null, reservou: true });
});

test('site no navegador nunca redireciona', () => {
  assert.deepEqual(abrirHome('', { [FAV]: '["guaruja"]' }), { destino: null, reservou: true });
  assert.deepEqual(abrirHome('?utm_source=x', { [FAV]: '["guaruja"]' }), { destino: null, reservou: true });
});

test('primeira visita, Googlebot ou dado corrompido: nada muda', () => {
  assert.deepEqual(abrirHome('', {}), { destino: null, reservou: false });
  assert.deepEqual(abrirHome('?app=1', { [FAV]: '{quebrado' }), { destino: null, reservou: false });
});

test('manifesto abre em /?app=1 e mantém a identidade do app já instalado', () => {
  const m = JSON.parse(readFileSync('public/manifest.json', 'utf-8'));
  assert.equal(m.id, '/');
  assert.equal(m.start_url, '/?app=1');
});
