import { getPortBySlug } from '@/lib/ports';
import { getStateSlug } from '@/lib/states';

// Primeiro as cidades que mais trazem tráfego (Porto Seguro, São Luís, Guarujá, Salvador);
// depois as com mais impressões no Google e CTR baixo (Search Console, 19/11 a 16/12/2026). Ordem = prioridade.
// `label` é o texto da âncora (mesmo termo que as pessoas pesquisam).
const TOP_CITY_DEFS = [
  { slug: 'porto-seguro', label: 'Porto Seguro' },
  { slug: 'sao-luis', label: 'São Luís' },
  { slug: 'guaruja', label: 'Guarujá' },
  { slug: 'porto-de-salvador', label: 'Salvador' },
  { slug: 'capitania-dos-portos-de-sergipe', label: 'Aracaju' },
  { slug: 'porto-de-maceio', label: 'Maceió' },
  { slug: 'porto-de-santana', label: 'Macapá (Santana)' },
  { slug: 'porto-de-galinhas', label: 'Porto de Galinhas' },
  { slug: 'praia-do-forte', label: 'Praia do Forte' },
  { slug: 'pipa', label: 'Pipa' },
  { slug: 'ilha-do-mosqueiro', label: 'Mosqueiro' },
  { slug: 'terminal-de-barra-do-riacho', label: 'Barra do Riacho' },
  { slug: 'porto-de-santos', label: 'Santos' },
] as const;

export interface TopCity {
  slug: string;
  label: string;
  href: string;
}

/** Só devolve cidades que existem em PORTS, com a URL canônica /mare/<estado>/<slug>. */
export function getTopCities(): TopCity[] {
  return TOP_CITY_DEFS.flatMap(c => {
    const port = getPortBySlug(c.slug);
    if (!port) return [];
    return [{ slug: c.slug, label: c.label, href: `/mare/${getStateSlug(port.state)}/${port.slug}` }];
  });
}
