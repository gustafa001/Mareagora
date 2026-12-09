/**
 * Importa as tábuas da Marinha (DHN) para data/mare/*.json.
 *
 *   node scripts/download-mare.mjs           ano atual; de outubro em diante, também o próximo
 *   node scripts/download-mare.mjs 2027      só os anos informados
 *
 * Os anos são JUNTADOS ao que já existe: só os eventos do ano baixado são
 * trocados. Nada é gravado para uma estação se a tábua vier incompleta.
 * Sai com código 1 se alguma estação usada pelo site ficar sem o ano pedido.
 */
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const DHN_BASE = 'https://pam.dhn.mar.mil.br/tabuamares/out_json';
const OUTPUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'mare');
const delay = ms => new Promise(r => setTimeout(r, ms));

/** Devolve o motivo de a tábua não servir, ou null se estiver completa. */
export function problemaNaTabua(data, ano) {
  if (!data?.metadata || !Array.isArray(data.events)) return 'formato inesperado';
  const doAno = data.events.filter(e => typeof e?.dt === 'string' && e.dt.startsWith(`${ano}-`));
  if (doAno.some(e => !/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(e.dt) || !Number.isFinite(e.height_m))) {
    return 'evento com data ou altura inválida';
  }
  const dias = new Set(doAno.map(e => e.dt.slice(0, 10))).size;
  const esperado = new Date(Date.UTC(ano, 1, 29)).getUTCMonth() === 1 ? 366 : 365;
  return dias === esperado ? null : `${dias} de ${esperado} dias`;
}

/**
 * Troca os eventos de `ano` e mantém os outros anos. Descarta o que é mais
 * antigo que dezembro do ano anterior a `anoAtual` (a virada ainda precisa dele).
 */
export function juntarAno(existente, novo, ano, anoAtual) {
  const corte = `${anoAtual - 1}-12-01`;
  const outros = (existente?.events ?? []).filter(e => !e.dt.startsWith(`${ano}-`) && e.dt >= corte);
  const events = [...outros, ...novo.events.filter(e => e.dt.startsWith(`${ano}-`))]
    .sort((a, b) => a.dt.localeCompare(b.dt));
  return { ...novo, events };
}

async function lerJson(file) {
  try {
    return JSON.parse(await fs.readFile(file, 'utf-8'));
  } catch (e) {
    if (e.code === 'ENOENT') return null;
    throw e;
  }
}

async function baixar(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function main() {
  // O servidor da DHN usa certificado que o Node não reconhece; vale só para este script.
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

  const hoje = new Date();
  const anoAtual = hoje.getFullYear();
  const args = process.argv.slice(2).map(Number);
  if (args.some(a => !Number.isInteger(a) || a < 2020 || a > 2100)) throw new Error('Ano inválido');
  const anos = args.length ? args : hoje.getMonth() >= 9 ? [anoAtual, anoAtual + 1] : [anoAtual];

  // As estações já usadas pelo site são as que não podem faltar.
  const usadas = (await fs.readdir(OUTPUT)).filter(f => /^\d+\.json$/.test(f)).map(f => f.replace('.json', ''));
  let falhou = false;

  for (const ano of anos) {
    console.log(`\n🌊 Baixando dados DHN ${ano}...`);
    const ok = new Set();
    for (const id of usadas) {
      try {
        const data = await baixar(`${DHN_BASE}/${ano}/${id}.json`);
        const problema = problemaNaTabua(data, ano);
        if (problema) throw new Error(problema);
        const file = path.join(OUTPUT, `${id}.json`);
        const final = juntarAno(await lerJson(file), data, ano, anoAtual);
        final.metadata = { ...final.metadata, imported_at: hoje.toISOString().slice(0, 10) };
        await fs.writeFile(file, JSON.stringify(final, null, 2));
        ok.add(id);
      } catch (e) {
        console.error(`❌ [${id}] ${e.message}`);
      }
      await delay(300);
    }
    const faltando = usadas.filter(id => !ok.has(id));
    console.log(`✅ ${ano}: ${ok.size} de ${usadas.length} estações`);
    if (faltando.length) {
      falhou = true;
      console.error(`⚠️  Sem ${ano}: ${faltando.join(', ')}`);
    }
  }
  if (falhou) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(e => { console.error(e); process.exitCode = 1; });
}
