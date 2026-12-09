import test from 'node:test';
import assert from 'node:assert/strict';
import { isPushEndpoint, parseSubscription } from '../lib/pushValidation';

const keys = {
  p256dh: Buffer.alloc(65, 4).toString('base64url'),
  auth: Buffer.alloc(16, 1).toString('base64url'),
};
const ok = { subscription: { endpoint: 'https://fcm.googleapis.com/fcm/send/abc:123', keys }, portSlug: 'porto-de-santos' };

test('aceita os serviços de push dos navegadores', () => {
  for (const url of [
    'https://fcm.googleapis.com/fcm/send/abc:123',
    'https://updates.push.services.mozilla.com/wpush/v2/gAAAA',
    'https://web.push.apple.com/QGk',
    'https://wns2-bl2p.notify.windows.com/w/?token=abc',
  ]) assert.ok(isPushEndpoint(url), url);
  assert.deepEqual(parseSubscription(ok), { endpoint: ok.subscription.endpoint, keys, portSlug: ok.portSlug });
});

test('recusa endereços que não são de push', () => {
  for (const url of [
    'http://fcm.googleapis.com/x', 'https://evil.com/fcm.googleapis.com', 'https://fcm.googleapis.com.evil.com/x',
    'https://evilfcm.googleapis.com/x', 'https://fcm.googleapis.com@evil.com/x', 'https://fcm.googleapis.com:8443/x',
    'https://169.254.169.254/latest', `https://fcm.googleapis.com/${'a'.repeat(2000)}`, '', null, 42,
  ]) assert.equal(isPushEndpoint(url), false, String(url).slice(0, 60));
});

test('recusa porto inexistente, chave inválida e corpo vazio', () => {
  assert.equal(parseSubscription({ ...ok, portSlug: 'nao-existe' }), null);
  assert.equal(parseSubscription({ ...ok, subscription: { ...ok.subscription, keys: { ...keys, auth: 'x' } } }), null);
  assert.equal(parseSubscription({ ...ok, subscription: { endpoint: ok.subscription.endpoint } }), null);
  assert.equal(parseSubscription(null), null);
});
