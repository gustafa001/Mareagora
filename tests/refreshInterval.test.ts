import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PORTS } from '../lib/ports';
import { DEFAULT_REFRESH_S, POPULAR_REFRESH_S, refreshIntervalFor } from '../lib/refreshInterval';

test('as 20 páginas mais acessadas existem e atualizam a cada 6 h', () => {
  assert.equal(PORTS.filter(p => refreshIntervalFor(p.slug) === POPULAR_REFRESH_S).length, 20);
});

test('o revalidate literal da página é o intervalo padrão', () => {
  const src = readFileSync(new URL('../app/mare/(seo)/[slug]/[cidade]/page.tsx', import.meta.url), 'utf-8');
  assert.match(src, new RegExp(`export const revalidate = ${DEFAULT_REFRESH_S};`));
});
