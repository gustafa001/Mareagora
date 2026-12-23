/**
 * Dispara o workflow "Deploy Cloudflare" logo depois da meia-noite de Brasília.
 *
 * O agendamento do GitHub Actions estava começando 6 a 9 horas atrasado, e até lá o HTML
 * continuava com a maré de ontem. Este worker é separado do site: se falhar, nada sai do ar
 * e os agendamentos do GitHub seguem como reserva.
 *
 * Secret: GITHUB_TOKEN (fine-grained, só este repositório, "Actions: Read and write").
 */
const WORKFLOW = 'https://api.github.com/repos/gustafa001/Mareagora/actions/workflows/deploy-cloudflare.yml';

interface Env {
  GITHUB_TOKEN?: string;
}

interface Run {
  status: string;
  conclusion: string | null;
}

/** 00:00 de Brasília (03:00 UTC) do dia em que o cron rodou. */
export function meiaNoiteBR(agoraMs: number): string {
  return `${new Date(agoraMs - 3 * 3600_000).toISOString().slice(0, 10)}T03:00:00Z`;
}

/** Já há deploy de hoje pronto ou em andamento? Os que falharam não contam. */
export function jaTemDeploy(runs: Run[]): boolean {
  return runs.some((r) => r.status !== 'completed' || r.conclusion === 'success');
}

export async function dispararDeploy(agoraMs: number, env: Env): Promise<'disparado' | 'ja-feito'> {
  if (!env.GITHUB_TOKEN) throw new Error('Falta o secret GITHUB_TOKEN');
  const headers = {
    Authorization: `Bearer ${env.GITHUB_TOKEN}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'mareagora-deploy-diario',
  };

  const desde = encodeURIComponent(`>=${meiaNoiteBR(agoraMs)}`);
  const lista = await fetch(`${WORKFLOW}/runs?branch=main&per_page=20&created=${desde}`, { headers });
  if (!lista.ok) throw new Error(`GitHub respondeu ${lista.status} ao listar os deploys`);
  const { workflow_runs } = (await lista.json()) as { workflow_runs: Run[] };
  if (jaTemDeploy(workflow_runs)) return 'ja-feito';

  const r = await fetch(`${WORKFLOW}/dispatches`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ ref: 'main' }),
  });
  if (!r.ok) throw new Error(`GitHub respondeu ${r.status} ao disparar o deploy`);
  return 'disparado';
}

const worker = {
  // Erro sobe de propósito: a execução aparece como falha no painel da Cloudflare.
  async scheduled(evento: { scheduledTime: number }, env: Env): Promise<void> {
    console.log('deploy diário:', await dispararDeploy(evento.scheduledTime, env));
  },
};

export default worker;
