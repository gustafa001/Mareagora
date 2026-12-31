'use client';

import { useEffect } from 'react';

const ERRO_DE_CHUNK =
  /reading 'call'|ChunkLoadError|Loading (CSS )?chunk|dynamically imported module/i;
const CHAVE_RECARGA = 'mareagora:recarga-erro';
const INTERVALO_RECARGA_MS = 60_000;

export default function Error({
  error,
}: {
  error: Error & { digest?: string };
}) {
  useEffect(() => {
    console.error('[PageError]', error);

    if (!ERRO_DE_CHUNK.test(`${error.name} ${error.message}`)) return;
    try {
      const ultima = Number(sessionStorage.getItem(CHAVE_RECARGA)) || 0;
      if (Date.now() - ultima < INTERVALO_RECARGA_MS) return;
      sessionStorage.setItem(CHAVE_RECARGA, String(Date.now()));
    } catch {
      // Sem sessionStorage não dá para limitar as recargas: não recarrega.
      return;
    }
    window.location.reload();
  }, [error]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-6">
      <div className="text-center max-w-md bg-[#0f172a] rounded-2xl px-6 py-10">
        <div className="text-6xl mb-4">⚠️</div>
        <h2 className="text-2xl font-bold mb-3 font-syne text-white">
          Erro ao carregar
        </h2>
        <p className="text-gray-300 mb-6">
          Não conseguimos abrir esta página. Toque no botão para carregar de novo.
        </p>
        <button
          onClick={() => window.location.reload()}
          className="bg-cyan-500 hover:bg-cyan-400 text-[#0f172a] font-semibold px-6 py-3 rounded-lg transition-colors"
        >
          Tentar novamente
        </button>
      </div>
    </div>
  );
}
