/** URL pública do JSON de uma estação da Marinha (arquivo estático gerado no build). */
export const tideDataUrl = (estacaoId: string) => `/dados/mare/${encodeURIComponent(estacaoId)}.json`;
