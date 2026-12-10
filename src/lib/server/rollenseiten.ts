import type { Berechtigung } from './berechtigungen';

/** Explicit allowlist for custom profiles; unknown and administrative pages fail closed. */
export function profilSeitenzugriff(pfad: string, rechte: readonly Berechtigung[]): boolean {
  const p = pfad.replace(/\/+$/, '') || '/';
  const hat = (recht: Berechtigung) => rechte.includes(recht);
  if (['/', '/dashboard', '/anmelden', '/passwort-aendern', '/passwort-vergessen', '/passwort-zuruecksetzen', '/docs'].includes(p) || p.startsWith('/docs/')) return true;
  if (p === '/inventar/neu' || /^\/inventar\/[^/]+\/bearbeiten$/.test(p)) return hat('inventar:bearbeiten');
  if (p === '/inventar' || p === '/materialsuche' || /^\/inventar\/[^/]+$/.test(p)) return hat('inventar:lesen');
  if (p === '/qr-code') return hat('inventar:bearbeiten');
  if (p === '/ausleihen') return hat('ausleihen:lesen');
  if (p === '/meldungen') return hat('inventar:lesen');
  if (p === '/inventur' || /^\/inventur\/[^/]+$/.test(p)) return hat('inventur:lesen');
  if (p === '/inventarbewertung' || p === '/vereinskleider/verrechnung') return hat('finanzen:lesen');
  if (p === '/stammdaten/mitglieder') return hat('mitglieder:verwalten');
  if (p === '/stammdaten/rabatte') return hat('rabatte:verwalten');
  if (['/stammdaten', '/stammdaten/groessen', '/stammdaten/kategorien', '/stammdaten/lagerorte', '/stammdaten/lieferanten', '/stammdaten/riegen'].includes(p)) return hat('stammdaten:verwalten');
  if (['/vereinskleider', '/vereinskleider/bestand', '/vereinskleider/bestellbedarf', '/vereinskleider/bestellformulare', '/vereinskleider/bestellungen', '/vereinskleider/historie', '/vereinskleider/retouren', '/vereinskleider/sammelbestellungen', '/vereinskleider/verkauf'].includes(p)) return hat('verkauf:verwalten');
  if (['/vereinskleider/preiskorrekturen', '/vereinskleider/preiskorrekturen/historie'].includes(p)) return hat('finanzen:verwalten');
  return false;
}

/** Standard sessions and API requests retain their separate authorization paths. */
export function profilSeiteGesperrt(pfad: string, benutzer: App.Locals['benutzer'], standard: true | undefined, rechte: readonly Berechtigung[] | undefined): boolean {
  return !!benutzer && !pfad.startsWith('/api/') && !standard && rechte !== undefined && !profilSeitenzugriff(pfad, rechte);
}
