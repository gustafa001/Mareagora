/**
 * Relatório do Google Search Console (somente leitura).
 *
 * Usa a mesma conta de serviço do envio de sitemaps (secret GOOGLE_SERVICE_ACCOUNT_JSON),
 * com escopo de leitura. Não altera nada no Search Console.
 *
 * Variáveis (vêm dos inputs do workflow .github/workflows/gsc-report.yml):
 *   GSC_DIAS        período do desempenho, em dias (padrão 28)
 *   GSC_FILTRO      trecho de URL para filtrar páginas (ex.: "/ondas"); vazio = todas
 *   GSC_INSPECIONAR sitemap cujas URLs serão inspecionadas (ex.: "previsao"); "nenhum" pula
 *   GSC_LIMITE      máximo de URLs inspecionadas (padrão 50; a cota do Google é 2.000/dia)
 *
 * Saída: texto no log, resumo em $GITHUB_STEP_SUMMARY e JSON completo em gsc-report.json.
 */
import crypto from 'node:crypto';
import { appendFileSync, writeFileSync } from 'node:fs';

const SITE = 'sc-domain:mareagora.com.br';
const BASE = 'https://mareagora.com.br';
const DIAS = Number(process.env.GSC_DIAS || 28);
const FILTRO = (process.env.GSC_FILTRO || '').trim();
const INSPECIONAR = (process.env.GSC_INSPECIONAR || 'nenhum').trim();
const LIMITE = Math.min(Number(process.env.GSC_LIMITE || 50), 500);

const md = [];
const out = (line = '') => {
  console.log(line);
  md.push(line);
};

function b64url(buf) {
  return Buffer.from(buf).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

async function token() {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!raw) throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON não configurado');
  const cred = JSON.parse(raw);
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64url(
    JSON.stringify({
      iss: cred.client_email,
      scope: 'https://www.googleapis.com/auth/webmasters.readonly',
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    })
  );
  const sig = b64url(crypto.createSign('RSA-SHA256').update(`${head}.${claim}`).sign(cred.private_key));
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${head}.${claim}.${sig}`,
    }),
  });
  const body = await res.json();
  if (!res.ok || !body.access_token) throw new Error(`Token: ${body.error_description || body.error || res.status}`);
  return { access: body.access_token, email: cred.client_email };
}

async function api(access, url, body) {
  const res = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${access}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${res.status} ${json?.error?.message || ''}`.trim());
  return json;
}

const ymd = (d) => d.toISOString().slice(0, 10);
const curta = (u) => u.replace(BASE, '') || '/';
const pct = (n) => `${(n * 100).toFixed(1)}%`;
const pos = (n) => n.toFixed(1);

async function desempenho(access) {
  // Os dados do Search Console chegam com ~2 dias de atraso.
  const fim = new Date(Date.now() - 2 * 864e5);
  const ini = new Date(fim.getTime() - (DIAS - 1) * 864e5);
  const url = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(SITE)}/searchAnalytics/query`;
  const filtros = FILTRO
    ? [{ filters: [{ dimension: 'page', operator: 'contains', expression: FILTRO }] }]
    : undefined;
  const base = { startDate: ymd(ini), endDate: ymd(fim), dimensionFilterGroups: filtros, dataState: 'all' };

  const total = await api(access, url, { ...base });
  const t = total.rows?.[0];
  out(`## Desempenho ${ymd(ini)} a ${ymd(fim)}${FILTRO ? ` (páginas com "${FILTRO}")` : ''}`);
  out('');
  if (!t) {
    out('Sem dados no período.');
    return { periodo: [ymd(ini), ymd(fim)], total: null };
  }
  out(`Cliques: **${t.clicks}** · Impressões: **${t.impressions}** · CTR: ${pct(t.ctr)} · Posição média: ${pos(t.position)}`);

  const paginas = await api(access, url, { ...base, dimensions: ['page'], rowLimit: 30 });
  out('');
  out('### Páginas com mais cliques');
  out('| Página | Cliques | Impressões | CTR | Posição |');
  out('|---|---:|---:|---:|---:|');
  for (const r of paginas.rows ?? []) {
    out(`| ${curta(r.keys[0])} | ${r.clicks} | ${r.impressions} | ${pct(r.ctr)} | ${pos(r.position)} |`);
  }

  const buscas = await api(access, url, { ...base, dimensions: ['query'], rowLimit: 30 });
  out('');
  out('### Buscas com mais cliques');
  out('| Busca | Cliques | Impressões | CTR | Posição |');
  out('|---|---:|---:|---:|---:|');
  for (const r of buscas.rows ?? []) {
    out(`| ${r.keys[0]} | ${r.clicks} | ${r.impressions} | ${pct(r.ctr)} | ${pos(r.position)} |`);
  }

  // Oportunidades: muitas impressões, posição 5–20 (página 1 de baixo ou página 2).
  const opp = await api(access, url, { ...base, dimensions: ['query', 'page'], rowLimit: 500 });
  const oport = (opp.rows ?? [])
    .filter((r) => r.position >= 5 && r.position <= 20 && r.impressions >= 20)
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, 20);
  out('');
  out('### Oportunidades (posição 5–20, muitas impressões)');
  out('| Busca | Página | Impressões | Posição |');
  out('|---|---|---:|---:|');
  for (const r of oport) out(`| ${r.keys[0]} | ${curta(r.keys[1])} | ${r.impressions} | ${pos(r.position)} |`);

  return { periodo: [ymd(ini), ymd(fim)], total: t, paginas: paginas.rows, buscas: buscas.rows, oportunidades: oport };
}

async function urlsDoSitemap(nome) {
  const res = await fetch(`${BASE}/sitemap/${nome}.xml`);
  if (!res.ok) throw new Error(`sitemap ${nome}: HTTP ${res.status}`);
  const xml = await res.text();
  return Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), (m) => m[1]);
}

async function indexacao(access) {
  let urls = await urlsDoSitemap(INSPECIONAR);
  if (FILTRO) urls = urls.filter((u) => u.includes(FILTRO));
  urls = urls.slice(0, LIMITE);
  out('');
  out(`## Indexação — ${urls.length} URLs do sitemap "${INSPECIONAR}"`);
  const res = [];
  for (const u of urls) {
    try {
      const r = await api(access, 'https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', {
        inspectionUrl: u,
        siteUrl: SITE,
        languageCode: 'pt-BR',
      });
      const i = r.inspectionResult?.indexStatusResult ?? {};
      res.push({ url: u, veredito: i.verdict, estado: i.coverageState, rastreio: i.lastCrawlTime ?? null });
    } catch (e) {
      res.push({ url: u, veredito: 'ERRO', estado: e.message, rastreio: null });
    }
  }
  const porEstado = {};
  for (const r of res) porEstado[r.estado] = (porEstado[r.estado] || 0) + 1;
  out('');
  out('| Situação | URLs |');
  out('|---|---:|');
  for (const [k, v] of Object.entries(porEstado).sort((a, b) => b[1] - a[1])) out(`| ${k} | ${v} |`);
  out('');
  out('| URL | Situação | Último rastreio |');
  out('|---|---|---|');
  for (const r of res) out(`| ${curta(r.url)} | ${r.estado} | ${r.rastreio ? r.rastreio.slice(0, 10) : '—'} |`);
  return res;
}

const relatorio = { geradoEm: new Date().toISOString() };
try {
  const { access, email } = await token();
  console.log(`Conta de serviço: ${email}\nPropriedade: ${SITE}\n`);
  try {
    relatorio.desempenho = await desempenho(access);
  } catch (e) {
    out(`❌ Desempenho: ${e.message}`);
    relatorio.erroDesempenho = e.message;
  }
  if (INSPECIONAR !== 'nenhum') {
    try {
      relatorio.indexacao = await indexacao(access);
    } catch (e) {
      out(`❌ Indexação: ${e.message}`);
      relatorio.erroIndexacao = e.message;
    }
  }
} catch (e) {
  out(`❌ ${e.message}`);
  process.exitCode = 1;
}

writeFileSync('gsc-report.json', JSON.stringify(relatorio, null, 2));
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md.join('\n') + '\n');
