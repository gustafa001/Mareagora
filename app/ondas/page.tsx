import type { Metadata } from 'next';
import Link from 'next/link';
import NavBar from '@/components/NavBar';
import SchemaGenerator from '@/components/seo/SchemaGenerator';
import { PORTS } from '@/lib/ports';
import { getStateName, getStateSlug } from '@/lib/states';
import { seoNameFor } from '@/lib/seo/forecastPage';

const DESC =
  'Previsão de ondas e vento para praias e portos do litoral brasileiro: altura, período e direção da ondulação, hoje e nos próximos 7 dias.';

export const metadata: Metadata = {
  title: 'Previsão de Ondas e Vento no Litoral do Brasil',
  description: DESC,
  alternates: { canonical: 'https://mareagora.com.br/ondas' },
};

// Ordem do litoral, de norte a sul (mesma ordem de lib/ports.ts).
function porEstado() {
  const grupos = new Map<string, typeof PORTS>();
  for (const p of PORTS) {
    if (!grupos.has(p.state)) grupos.set(p.state, []);
    grupos.get(p.state)!.push(p);
  }
  return Array.from(grupos.entries());
}

export default function Page() {
  return (
    <main className="min-h-screen pb-20">
      <SchemaGenerator
        type="WebPage"
        url="https://mareagora.com.br/ondas"
        title="Previsão de Ondas e Vento no Litoral do Brasil"
        description={DESC}
      />
      <NavBar />
      <div className="container py-10">
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 font-syne mb-3">
          Previsão de Ondas e Vento
        </h1>
        <p className="text-slate-600 mb-8 max-w-3xl">{DESC} Escolha o local:</p>

        <div className="space-y-8">
          {porEstado().map(([uf, ports]) => (
            <section key={uf} className="classic-card">
              <h2 className="text-xl font-bold font-syne text-slate-800 mb-3">
                <Link href={`/estados/${getStateSlug(uf)}`} className="hover:text-blue-700">
                  {getStateName(uf)}
                </Link>
              </h2>
              <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 text-sm">
                {ports.map((p) => {
                  const base = `/mare/${getStateSlug(p.state)}/${p.slug}`;
                  const nome = seoNameFor(p);
                  return (
                    <li key={p.slug} className="rounded-lg border border-slate-200 px-3 py-2">
                      <span className="font-semibold text-slate-800">{nome}</span>
                      <span className="block mt-1">
                        <Link href={`${base}/ondas`} className="text-blue-600 hover:underline">Ondas</Link>
                        {' · '}
                        <Link href={`${base}/vento`} className="text-blue-600 hover:underline">Vento</Link>
                        {' · '}
                        <Link href={base} className="text-blue-600 hover:underline">Maré</Link>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
