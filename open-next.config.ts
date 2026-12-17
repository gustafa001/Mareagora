import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// MaréAgora na Cloudflare (plano grátis: 10 ms de CPU por visita).
// Todas as páginas são estáticas: geradas no build e servidas direto dos assets.
// O "hoje" é atualizado pelo deploy diário (.github/workflows/deploy-cloudflare.yml, 00:05 BRT).
//
// NÃO use `export const revalidate` nem `fetch(..., { next: { revalidate } })`:
// sem fila de revalidação configurada, a fila "dummy" do OpenNext lança erro e a
// página responde 500 quando fica velha. Se um dia precisar de ISR, configure
// incrementalCache (R2/KV) + queue (doQueue) aqui e no wrangler.jsonc.
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
  enableCacheInterception: true,
});
