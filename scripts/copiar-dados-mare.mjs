/**
 * Copia data/mare/*.json para public/dados/mare/ antes do build.
 *
 * No Cloudflare Workers não há sistema de arquivos: a rota /api/tide/[id], que lia
 * data/mare com fs.readFile, respondia 404 em produção. Como arquivo estático, o
 * Cloudflare entrega direto dos assets (sem CPU do Worker e sem limite de tamanho
 * do bundle). public/dados/ fica fora do git (é gerado).
 */
import { cpSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';

const origem = path.join(process.cwd(), 'data', 'mare');
const destino = path.join(process.cwd(), 'public', 'dados', 'mare');

rmSync(destino, { recursive: true, force: true });
mkdirSync(destino, { recursive: true });
const arquivos = readdirSync(origem).filter((f) => /^\d{4,6}\.json$/.test(f));
for (const f of arquivos) cpSync(path.join(origem, f), path.join(destino, f));
console.log(`[copiar-dados-mare] ${arquivos.length} estações copiadas para public/dados/mare`);
