interface RetryOptions {
  attempts?: number;
  timeoutMs?: number;
  delayMs?: number;
}

/**
 * Roda uma busca com tempo limite por tentativa e tenta de novo se falhar ou
 * demorar. `signal` cancela tudo (ex.: o visitante saiu da página).
 */
export async function fetchWithRetry<T>(
  run: (signal: AbortSignal) => Promise<T>,
  signal: AbortSignal,
  { attempts = 2, timeoutMs = 15_000, delayMs = 2_000 }: RetryOptions = {}
): Promise<T> {
  let lastError: unknown = new Error('Busca cancelada');
  for (let i = 0; i < attempts && !signal.aborted; i++) {
    if (i > 0) await new Promise((resolve) => setTimeout(resolve, delayMs));
    if (signal.aborted) break;

    const controller = new AbortController();
    const cancel = () => controller.abort();
    signal.addEventListener('abort', cancel);
    const timer = setTimeout(cancel, timeoutMs);
    try {
      return await run(controller.signal);
    } catch (e) {
      lastError = e;
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort', cancel);
    }
  }
  throw lastError;
}
