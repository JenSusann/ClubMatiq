import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pruefeHttpSicherheit, pruefeZiel } from './audit-http-sicherheit.mjs';

const basis = 'https://test.example.invalid';
function antwort(url, aenderungen = {}) {
  const html = url.pathname === '/anmelden';
  return new Response(null, {
    status: aenderungen.status ?? (html ? 200 : 401),
    headers: {
      'content-type': html ? 'text/html; charset=utf-8' : 'application/json',
      'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff',
      'x-frame-options': 'SAMEORIGIN', 'referrer-policy': 'no-referrer',
      ...aenderungen.headers
    }
  });
}

test('nur DEV/DEMO und keine Produktions-URL, Zugangsdaten oder unsichere Remote-URL', () => {
  assert.equal(pruefeZiel('http://localhost:5173', 'dev').hostname, 'localhost');
  for (const [url, env] of [['https://clubmatiq.netlify.app','demo'],[basis,'prod'],['http://foo.example.invalid','dev'],
    ['https://user:pass@test.example.invalid','demo'],[basis+'/api','demo'],[basis+'?token=demo','demo']]) {
    assert.throws(() => pruefeZiel(url, env));
  }
});
test('prüft sieben anonyme Requests ohne Weiterleitung, Cookies oder Schreibzugriffe', async () => {
  const calls = [];
  const result = await pruefeHttpSicherheit(basis, 'demo', async (url, options) => {
    calls.push({url, options}); return antwort(url);
  });
  assert.equal(result.length, 7);
  assert.ok(result.every(r => r.erfolgreich));
  assert.ok(calls.every(c => c.options.method === 'GET' && c.options.credentials === 'omit' && c.options.redirect === 'manual' && !('Cookie' in c.options.headers)));
  assert.equal(calls.filter(c => c.options.headers.Origin).length, 1);
  assert.ok(result[0].hinweise.some(h => h.includes('CSP')));
});
test('fehlschlagende Sicherheitsheader, offene API, Cookies und fremde CORS-Origin', async () => {
  const result = await pruefeHttpSicherheit(basis,'dev',async (url, options) => antwort(url, {
    status: url.pathname === '/api/artikel' ? 200 : undefined,
    headers: { 'cache-control': 'public', 'x-frame-options': 'DENY',
      'set-cookie': 'synthetisch=1', ...(options.headers.Origin ? {'access-control-allow-origin': '*'} : {}) }
  }));
  assert.ok(result.every(r => !r.erfolgreich));
  assert.ok(result.find(r => r.pfad === '/api/artikel').fehler.includes('Unerwarteter HTTP-Status'));
  assert.ok(result.at(-1).fehler.includes('Fremde CORS-Freigabe'));
});
test('Netzwerkfehler ohne Offenlegung des Fehlermeldungsinhalts', async () => {
  const result = await pruefeHttpSicherheit(basis, 'demo', async () => { throw new Error('internes Detail'); });
  assert.ok(result.every(r => !r.erfolgreich && r.fehler.join() === 'HTTP-Anfrage fehlgeschlagen'));
});
