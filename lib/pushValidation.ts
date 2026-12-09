import { PORTS } from '@/lib/ports';

/**
 * Serviços de push dos navegadores. O servidor faz um POST para o endpoint que
 * recebe, então aceitar qualquer URL permitiria apontá-lo para onde quiser.
 */
const PUSH_HOSTS = [
  'fcm.googleapis.com',           // Chrome, Samsung Internet, Opera, Brave
  'jmt17.google.com',             // Chrome (canais de teste)
  'push.services.mozilla.com',    // Firefox
  'push.apple.com',               // Safari / iOS
  'notify.windows.com',           // Edge
];

const MAX_ENDPOINT = 1024;

export function isPushEndpoint(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > MAX_ENDPOINT) return false;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  return url.protocol === 'https:' && url.port === '' && !url.username && !url.password
    && PUSH_HOSTS.some(h => url.hostname === h || url.hostname.endsWith(`.${h}`));
}

/** Chave base64url com exatamente `bytes` bytes. */
function isKey(value: unknown, bytes: number): value is string {
  return typeof value === 'string'
    && /^[A-Za-z0-9_-]+={0,2}$/.test(value)
    && value.length <= bytes * 2
    && Buffer.from(value, 'base64url').length === bytes;
}

export interface ValidSubscription {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  portSlug: string;
}

/** Corpo do POST /api/push/subscribe já conferido, ou null se algo não servir. */
export function parseSubscription(body: unknown): ValidSubscription | null {
  const { subscription, portSlug } = (body ?? {}) as {
    subscription?: { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
    portSlug?: unknown;
  };
  const endpoint = subscription?.endpoint;
  const p256dh = subscription?.keys?.p256dh;
  const auth = subscription?.keys?.auth;
  if (!isPushEndpoint(endpoint) || !isKey(p256dh, 65) || !isKey(auth, 16)) return null;
  if (typeof portSlug !== 'string' || !PORTS.some(p => p.slug === portSlug)) return null;
  return { endpoint, keys: { p256dh, auth }, portSlug };
}
