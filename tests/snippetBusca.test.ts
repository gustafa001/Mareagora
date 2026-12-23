import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import path from 'node:path';

// lib/mare.ts usa require dinâmico (webpack no build); aqui o Node roda como ESM.
(globalThis as { require?: unknown }).require = createRequire(path.resolve('lib/mare.ts'));

const DIA = '2026-12-23';

test('resumo de toda página de maré abre com data e horários, dentro do corte do Google', async () => {
  const { PORTS } = await import('../lib/ports');
  const { getEventosDia } = await import('../lib/mare');
  const { resumoHorarios } = await import('../lib/seo/content-generator');
  const { portosConfig } = await import('../data/porto-seo-config');
  for (const port of PORTS) {
    const nome = portosConfig[port.slug]?.seoName ?? port.cityName;
    const text = resumoHorarios(nome, DIA, getEventosDia(port, DIA));
    assert.ok(text.startsWith(`Tábua de maré ${nome} hoje (23/12): `), `${port.slug}: ${text.slice(0, 90)}`);
    const primeiroHorario = text.search(/\d{2}:\d{2}/);
    assert.ok(primeiroHorario > 0 && primeiroHorario < 90, `${port.slug}: horário só no caractere ${primeiroHorario}`);
    const baixa = text.indexOf('baixa às');
    assert.ok(baixa > 0 && baixa + 14 <= 155, `${port.slug}: maré baixa ficaria cortada (${baixa})`);
  }
});

test('home não destaca artigo que disputa a busca com a página de maré', async () => {
  const { PORTS } = await import('../lib/ports');
  const { getHomePostCards } = await import('../lib/blog');
  const slugs = new Set(PORTS.map((p) => p.slug));
  const posts = getHomePostCards(3);
  assert.equal(posts.length, 3);
  for (const p of posts) assert.ok(!slugs.has(p.slug) && !p.slug.startsWith('en-'), p.slug);
});
