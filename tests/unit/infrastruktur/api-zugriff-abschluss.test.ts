/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  collection: vi.fn(() => { throw new Error('Unerwarteter Datenbankzugriff in der Zugriffsprüfung'); }),
  command: vi.fn(() => { throw new Error('Unerwartetes Datenbankkommando'); }),
  startSession: vi.fn(() => { throw new Error('Unerwartete Transaktion'); }),
  withSession: vi.fn(() => { throw new Error('Unerwartete Transaktion'); }),
  fetch: vi.fn(() => { throw new Error('Unerwartete externe Anfrage'); })
}));
vi.mock('../../../src/lib/server/mongodb', () => ({
  db: { collection: m.collection, command: m.command },
  client: { startSession: m.startSession, withSession: m.withSession }
}));
import { handle } from '../../../src/hooks.server';

const dateien = import.meta.glob('../../../src/routes/api/**/+server.ts');
const methoden = new Set(['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'HEAD', 'OPTIONS']);
const oeffentlicheRouten = new Set([
  '/api/anmelden', '/api/registrieren', '/api/einladung',
  '/api/passwort-vergessen', '/api/passwort-zuruecksetzen'
]);
// Diese Handler gehören zu einer eigenen Sitzung bzw. liefern ein
// minimiertes Profil des eigenen Vereins. Keine fachliche Rollenfreigabe nötig.
const eigeneSitzungOderProfil = new Set([
  'POST /api/abmelden', 'GET /api/session', 'POST /api/session/aktivitaet',
  'POST /api/passwort-aendern', 'GET /api/vereine'
]);
const vereinsId = '507f1f77bcf86cd799439013';
const benutzerId = '507f1f77bcf86cd799439014';
const dokumentId = '507f1f77bcf86cd799439015';

const pfadVon = (datei: string) => datei.replace('../../../src/routes', '').replace('/+server.ts', '');
function event(pfad: string, methode: string, angemeldet = false) {
  const url = new URL('https://clubmatiq.example.test' + pfad.replaceAll('[id]', dokumentId).replaceAll('[index]', '0'));
  return {
    url, params: { id: dokumentId, index: '0' },
    locals: {
      benutzer: angemeldet ? { id: benutzerId, vereinId: vereinsId, rolle: 'mitglied', profilrechte: [] } : null,
      sessionId: null, standardrollenSession: undefined, effektiveBerechtigungen: angemeldet ? [] : undefined
    },
    cookies: { get: () => undefined, delete: vi.fn(), set: vi.fn() },
    request: new Request(url, { method: methode, ...(['GET', 'HEAD'].includes(methode) ? {} :
      { headers: { 'Content-Type': 'application/json' }, body: '{}' }) }),
    getClientAddress: () => '192.0.2.1', fetch: m.fetch
  };
}
function keinZugriffAufDaten(kennung: string) {
  expect(m.collection, kennung).not.toHaveBeenCalled();
  expect(m.command, kennung).not.toHaveBeenCalled();
  expect(m.startSession, kennung).not.toHaveBeenCalled();
  expect(m.withSession, kennung).not.toHaveBeenCalled();
  expect(m.fetch, kennung).not.toHaveBeenCalled();
}
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv('MONGODB_DB_NAME', 'clubmatiq_test');
  vi.stubGlobal('fetch', m.fetch);
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe('Abschlussprüfung #41 – zentrale API-Anmeldung', () => {
  it.each(Object.keys(dateien).sort())('%s', async datei => {
    const pfad = pfadVon(datei);
    const modul = await dateien[datei]() as Record<string, unknown>;
    const exportierteMethoden = Object.keys(modul).filter(methode => methoden.has(methode));
    expect(exportierteMethoden.length, pfad).toBeGreaterThan(0);
    for (const methode of exportierteMethoden) {
      const resolve = vi.fn(async () => new Response(null, { status: 204 }));
      const antwort = await handle({ event: event(pfad, methode) as never, resolve });
      const kennung = methode + ' ' + pfad;
      if (oeffentlicheRouten.has(pfad)) {
        expect(antwort.status, kennung).toBe(204);
        expect(resolve, kennung).toHaveBeenCalledOnce();
      } else {
        expect(antwort.status, kennung).toBe(401);
        expect(resolve, kennung).not.toHaveBeenCalled();
      }
      keinZugriffAufDaten(kennung);
    }
  });
});

describe('Abschlussprüfung #41 – Berechtigung vor Datenzugriff im API-Handler', () => {
  it.each(Object.keys(dateien).filter(d => !oeffentlicheRouten.has(pfadVon(d))).sort())('%s', async datei => {
    const pfad = pfadVon(datei);
    const modul = await dateien[datei]() as Record<string, unknown>;
    for (const methode of Object.keys(modul).filter(methode => methoden.has(methode))) {
      const kennung = methode + ' ' + pfad;
      const handler = modul[methode] as (e: ReturnType<typeof event>) => Promise<Response>;
      // Logout wird durch den zentralen Hook geschützt; der Handler selbst
      // arbeitet ausschliesslich mit dem eigenen (hier nicht gesetzten) Cookie.
      if (kennung !== 'POST /api/abmelden') {
        const anonym = await handler(event(pfad, methode));
        expect([401, 403], kennung + ' ohne Anmeldung').toContain(anonym.status);
        keinZugriffAufDaten(kennung);
      }
      if (eigeneSitzungOderProfil.has(kennung)) continue;
      const ohneRechte = await handler(event(pfad, methode, true));
      expect(ohneRechte.status, kennung + ' ohne Profilrechte').toBe(403);
      keinZugriffAufDaten(kennung);
    }
  });
});
