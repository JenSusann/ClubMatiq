import { describe, expect, it } from 'vitest';
// @ts-ignore JavaScript-Auditskript ohne Deklarationsdatei
import { pruefeCspHeader, pruefeHttpSicherheit } from '../../../scripts/audit-http-sicherheit.mjs';

const policy = "object-src 'none'; script-src 'self' 'nonce-abc123=='; base-uri 'self'; form-action 'self'; frame-ancestors 'self'";
const response = (csp: string | null) => async (url: URL) => {
  const login = url.pathname === '/anmelden';
  const headers = new Headers({
    'content-type':login ? 'text/html' : 'application/json',
    'cache-control':'private, no-store',
    'x-content-type-options':'nosniff',
    'x-frame-options':'SAMEORIGIN',
    'referrer-policy':'no-referrer',
    'strict-transport-security':'max-age=31536000'
  });
  if (login && csp) headers.set('content-security-policy',csp);
  return new Response(null,{status:login ? 200 : 401,headers});
};
describe('CSP-HTTP-Abnahme', () => {
  it('akzeptiert Nonce- oder Hash-Policy', () => {
    expect(pruefeCspHeader(policy)).toBe(true);
    expect(pruefeCspHeader(policy.replace('nonce-abc123==','sha256-abcdef=='))).toBe(true);
  });
  it.each([null, "script-src 'self'",policy.replace("'self' 'nonce-abc123=='","'self' 'unsafe-inline' 'nonce-abc123=='"),policy.replace("'self' 'nonce-abc123=='","* 'nonce-abc123=='"),policy+"; script-src-elem *",policy.replace("object-src 'none'","object-src *")])('verweigert fehlende oder gelockerte CSP', header => {
    expect(pruefeCspHeader(header)).toBe(false);
  });
  it('strikter Audit schlägt bei fehlender CSP fehl; Standardaufruf bleibt kompatibel', async () => {
    const fehlend = await pruefeHttpSicherheit('http://localhost:5173','dev',response(null),true);
    expect(fehlend[0].erfolgreich).toBe(false);
    const bisher = await pruefeHttpSicherheit('http://localhost:5173','dev',response(null));
    expect(bisher[0].erfolgreich).toBe(true);
    expect(bisher[0].hinweise).toHaveLength(1);
    const ok = await pruefeHttpSicherheit('https://clubmatiq-demo.netlify.app','demo',response(policy),true);
    expect(ok).toHaveLength(7);
    expect(ok.every((e:{erfolgreich:boolean})=>e.erfolgreich)).toBe(true);
  });
});
