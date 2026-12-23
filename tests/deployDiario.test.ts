import test from 'node:test';
import assert from 'node:assert/strict';
import { dispararDeploy, jaTemDeploy, meiaNoiteBR } from '../cloudflare/deploy-diario/worker';

const AGORA = Date.parse('2026-12-24T03:05:00Z'); // 00:05 de Brasília
const env = { GITHUB_TOKEN: 'token-de-teste' };

function simular(runs: unknown[], statusLista = 200, statusDisparo = 204) {
  const chamadas: { url: string; method: string; body?: string }[] = [];
  const original = globalThis.fetch;
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET';
    chamadas.push({ url, method, body: init?.body as string | undefined });
    return method === 'POST'
      ? new Response(null, { status: statusDisparo })
      : new Response(JSON.stringify({ workflow_runs: runs }), { status: statusLista });
  }) as typeof fetch;
  return { chamadas, restaurar: () => { globalThis.fetch = original; } };
}

test('meia-noite de Brasília, inclusive na virada do ano', () => {
  assert.equal(meiaNoiteBR(AGORA), '2026-12-24T03:00:00Z');
  assert.equal(meiaNoiteBR(Date.parse('2027-01-01T03:05:00Z')), '2027-01-01T03:00:00Z');
});

test('deploy com falha não conta; pronto ou em andamento conta', () => {
  assert.equal(jaTemDeploy([]), false);
  assert.equal(jaTemDeploy([{ status: 'completed', conclusion: 'failure' }]), false);
  assert.equal(jaTemDeploy([{ status: 'queued', conclusion: null }]), true);
  assert.equal(jaTemDeploy([{ status: 'completed', conclusion: 'success' }]), true);
});

test('dispara na main quando ainda não houve deploy hoje', async () => {
  const s = simular([]);
  try {
    assert.equal(await dispararDeploy(AGORA, env), 'disparado');
    assert.match(decodeURIComponent(s.chamadas[0].url), /created=>=2026-12-24T03:00:00Z/);
    assert.match(s.chamadas[1].url, /deploy-cloudflare\.yml\/dispatches$/);
    assert.deepEqual(JSON.parse(s.chamadas[1].body!), { ref: 'main' });
  } finally { s.restaurar(); }
});

test('não repete se já houve deploy hoje', async () => {
  const s = simular([{ status: 'completed', conclusion: 'success' }]);
  try {
    assert.equal(await dispararDeploy(AGORA, env), 'ja-feito');
    assert.equal(s.chamadas.length, 1);
  } finally { s.restaurar(); }
});

test('token ausente ou recusado vira erro visível', async () => {
  await assert.rejects(dispararDeploy(AGORA, {}), /GITHUB_TOKEN/);
  const s = simular([], 200, 403);
  try { await assert.rejects(dispararDeploy(AGORA, env), /403/); } finally { s.restaurar(); }
});
