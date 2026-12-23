import { pathToFileURL } from 'node:url';

const FREMDE_HERKUNFT = 'https://clubmatiq-audit.example.invalid';
const pruefungen = [
  { pfad: '/anmelden', status: 200, typ: 'text/html' },
  { pfad: '/api/session', status: 401, typ: 'application/json' },
  { pfad: '/api/artikel', status: 401, typ: 'application/json' },
  { pfad: '/api/vereine', status: 401, typ: 'application/json' },
  { pfad: '/api/export/lagerbewegungen', status: 401, typ: 'application/json' },
  { pfad: '/api/meldungen/000000000000000000000000/fotos/0', status: 401, typ: 'application/json' },
  { pfad: '/api/session', status: 401, typ: 'application/json', fremd: true }
];

/** @param {string | undefined} adresse @param {string | undefined} umgebung */
export function pruefeZiel(adresse, umgebung) {
  if (typeof umgebung !== 'string' || !['dev', 'demo'].includes(umgebung)) throw new Error('Nur DEV oder DEMO sind zulässig.');
  if (typeof adresse !== 'string') throw new Error('Ungültige Basis-URL.');
  let url;
  try { url = new URL(adresse); } catch { throw new Error('Ungültige Basis-URL.'); }
  const lokal = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if ((url.protocol !== 'https:' && !(lokal && url.protocol === 'http:')) ||
      url.username || url.password || url.pathname !== '/' || url.search || url.hash ||
      url.hostname === 'clubmatiq.netlify.app') {
    throw new Error('Nur eine HTTPS-DEV-/DEMO-Basis-URL oder lokales HTTP ohne Zugangsdaten, Pfad und Query ist zulässig.');
  }
  return url;
}

/** Erwartete minimale ClubMatiq-Skriptpolicy. Keine Headerwerte protokollieren.
 * @param {string | null | undefined} header
 */
export function pruefeCspHeader(header) {
  if (!header) return false;
  /** @type {Map<string, string[]>} */
  const direktiven = new Map();
  for (const teil of header.split(';')) {
    const [name, ...werte] = teil.trim().split(/\s+/);
    if (!name) continue;
    if (direktiven.has(name)) return false;
    direktiven.set(name, werte);
  }
  const script = direktiven.get('script-src') ?? [];
  return !direktiven.has('script-src-elem') && !direktiven.has('script-src-attr') &&
    script.includes("'self'") &&
    script.some(w => /^'(nonce-[A-Za-z0-9+/=]+|sha(256|384|512)-[A-Za-z0-9+/=]+)'$/.test(w)) &&
    script.every(w => w === "'self'" || /^'(nonce-[A-Za-z0-9+/=]+|sha(256|384|512)-[A-Za-z0-9+/=]+)'$/.test(w)) &&
    ['base-uri','form-action','frame-ancestors'].every(name => direktiven.get(name)?.join(' ') === "'self'") &&
    direktiven.get('object-src')?.join(' ') === "'none'";
}

/** Ausschliesslich anonyme GET-Requests. Keine Cookies, keine Schreibanfragen,
 * keine Redirects, keine Antwortinhalte oder Headerwerte in der Ausgabe.
 * @param {string | undefined} adresse
 * @param {string | undefined} umgebung
 * @param {(url: URL, init: RequestInit) => Promise<Response>} [fetchFn]
 * @param {boolean} [requireCsp]
 */
export async function pruefeHttpSicherheit(adresse, umgebung, fetchFn = fetch, requireCsp = false) {
  const basis = pruefeZiel(adresse, umgebung);
  const ergebnisse = [];
  for (const pruefung of pruefungen) {
    const fehler = [], hinweise = [];
    let antwort;
    try {
      antwort = await fetchFn(new URL(pruefung.pfad, basis), {
        method: 'GET', credentials: 'omit', redirect: 'manual',
        headers: pruefung.fremd ? { Origin: FREMDE_HERKUNFT, 'Sec-Fetch-Site': 'cross-site' } : {},
        signal: AbortSignal.timeout(10000)
      });
      const headers = antwort.headers;
      if (antwort.status !== pruefung.status) fehler.push('Unerwarteter HTTP-Status');
      if (headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== pruefung.typ) fehler.push('Content-Type');
      const cache = (headers.get('cache-control') ?? '').toLowerCase().split(',').map(x => x.trim());
      if (!cache.includes('private') || !cache.includes('no-store')) fehler.push('Cache-Control');
      if (headers.get('x-content-type-options')?.toLowerCase() !== 'nosniff') fehler.push('X-Content-Type-Options');
      if (headers.get('x-frame-options')?.toUpperCase() !== 'SAMEORIGIN') fehler.push('X-Frame-Options');
      if (headers.get('referrer-policy')?.toLowerCase() !== 'no-referrer') fehler.push('Referrer-Policy');
      if (headers.has('set-cookie')) fehler.push('Unerwartetes Cookie bei anonymem GET');
      if (pruefung.fremd && headers.has('access-control-allow-origin')) fehler.push('Fremde CORS-Freigabe');
      if (basis.protocol === 'https:' && !headers.has('strict-transport-security')) hinweise.push('HSTS nicht beobachtet');
      if (pruefung.typ === 'text/html') {
        if (requireCsp && !pruefeCspHeader(headers.get('content-security-policy'))) fehler.push('CSP fehlt oder entspricht nicht der erwarteten Skriptpolicy');
        else if (!headers.has('content-security-policy')) hinweise.push('CSP-Header nicht beobachtet (Meta/Hosting separat prüfen)');
      }
    } catch {
      fehler.push('HTTP-Anfrage fehlgeschlagen');
    } finally {
      try { await antwort?.body?.cancel(); } catch { /* Keine Antwortinhalte protokollieren. */ }
    }
    ergebnisse.push({ pfad: pruefung.pfad, fremd: !!pruefung.fremd, erfolgreich: fehler.length === 0, fehler, hinweise });
  }
  return ergebnisse;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const args = process.argv.slice(2);
    const requireCsp = args.includes('--require-csp');
    const basisArgs = args.filter(s => s !== '--require-csp');
    if (args.length !== (requireCsp ? 3 : 2) || basisArgs.length !== 2 ||
        basisArgs.filter(s => s.startsWith('--url=')).length !== 1 ||
        basisArgs.filter(s => s.startsWith('--environment=')).length !== 1) {
      throw new Error('Aufruf: node scripts/audit-http-sicherheit.mjs --environment=demo --url=https://clubmatiq-demo.netlify.app [--require-csp]');
    }
    const url = args.find(s => s.startsWith('--url='))?.slice(6);
    const umgebung = args.find(s => s.startsWith('--environment='))?.slice(14);
    const ergebnisse = await pruefeHttpSicherheit(url, umgebung, fetch, requireCsp);
    for (const ergebnis of ergebnisse) {
      console.log(ergebnis.erfolgreich ? 'OK' : 'FEHLER', ergebnis.pfad, ergebnis.fremd ? '(fremde Origin)' : '', ...ergebnis.fehler);
      for (const hinweis of ergebnis.hinweise) console.log('  Hinweis:', hinweis);
    }
    if (ergebnisse.some(e => !e.erfolgreich)) process.exitCode = 1;
  } catch (error) {
    // Fehlermeldungen in diesem Block stammen ausschliesslich aus der
    // Aufrufvalidierung; keine URL oder externe Fehlermeldung ausgeben.
    console.error(error instanceof Error ? error.message : 'HTTP-Audit konnte nicht gestartet werden.');
    process.exitCode = 1;
  }
}
