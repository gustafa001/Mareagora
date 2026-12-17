import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

// O site roda 100% estático na Cloudflare (OpenNext sem fila de revalidação).
// Qualquer ISR — `export const revalidate` numa página ou `next: { revalidate }`
// num fetch do servidor — faz a página responder 500 quando fica "velha".
// O "hoje" é atualizado pelo deploy diário (.github/workflows/deploy-cloudflare.yml).

function arquivos(dir: string): string[] {
  return readdirSync(dir).flatMap((nome) => {
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) return arquivos(caminho);
    return /\.(ts|tsx)$/.test(nome) ? [caminho] : [];
  });
}

const raiz = new URL('..', import.meta.url).pathname;

test('nenhuma página ou layout exporta revalidate', () => {
  const comIsr = arquivos(join(raiz, 'app'))
    .filter((f) => /(page|layout)\.tsx?$/.test(f))
    .filter((f) => /^export const revalidate\s*=/m.test(readFileSync(f, 'utf-8')));
  assert.deepEqual(comIsr, []);
});

test('nenhum fetch do servidor usa next.revalidate', () => {
  const comIsr = ['app', 'lib', 'components']
    .flatMap((d) => arquivos(join(raiz, d)))
    .filter((f) => /next:\s*\{\s*revalidate/.test(readFileSync(f, 'utf-8')));
  assert.deepEqual(comIsr, []);
});
