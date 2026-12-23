import { PORTS } from '@/lib/ports';
import { getStateSlug } from '@/lib/states';

/** start_url do app instalado (public/manifest.json). Só ele abre direto na praia favorita. */
export const APP_START_PARAM = 'app';

/**
 * Script inline da home, executado antes da primeira pintura:
 * 1. app instalado (/?app=1) com favorito -> troca a home pela página da praia, sem piscar;
 * 2. visita comum com favorito ou praia já vista -> reserva o espaço do cartão "retomar",
 *    para o resto da home não pular quando ele aparecer.
 * Sem favorito nem histórico (inclusive o Googlebot) não faz nada.
 */
export function scriptRetomar(): string {
  const porEstado: Record<string, string[]> = {};
  for (const p of PORTS) (porEstado[getStateSlug(p.state)] ??= []).push(p.slug);
  return `(function(){try{
var M=${JSON.stringify(porEstado)};
function ler(k){try{var v=JSON.parse(localStorage.getItem(k)||'[]');return Array.isArray(v)?v:[]}catch(e){return []}}
function url(l){for(var i=0;i<l.length;i++)for(var uf in M)if(M[uf].indexOf(l[i])>-1)return '/mare/'+uf+'/'+l[i];return null}
var fav=url(ler('mareagora_favorite_ports'));
if(fav&&new URLSearchParams(location.search).get('${APP_START_PARAM}')==='1'){location.replace(fav);return}
if(fav||url(ler('mareagora_recent_ports')))document.documentElement.setAttribute('data-retomar','1');
}catch(e){}})()`;
}
