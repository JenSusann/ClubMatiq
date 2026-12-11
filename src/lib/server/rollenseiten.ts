import { profilSeiteSichtbar, kleiderKachelRechte } from '../rollenSichtbarkeit';
import type { Berechtigung } from './berechtigungen';

/** Explicit allowlist for custom profiles; unknown and administrative pages fail closed. */
export function profilSeitenzugriff(pfad: string, rechte: readonly Berechtigung[]): boolean {
  const p = pfad.replace(/\/+$/, '') || '/';
  const hat = (recht: Berechtigung) => rechte.includes(recht);
  if (['/', '/dashboard', '/anmelden', '/passwort-aendern', '/passwort-vergessen', '/passwort-zuruecksetzen', '/docs'].includes(p) || p.startsWith('/docs/')) return true;
  if (p === '/administration' || p === '/vereinseinstellungen' || p === '/mail-einstellungen' || p === '/administration/benutzeruebersicht') return profilSeiteSichtbar(p,rechte);
  if (p === '/inventar/neu') return hat('inventar:erstellen');
  if ( /^\/inventar\/[^/]+\/bearbeiten$/.test(p)) return hat('inventar:bearbeiten');
  if (p === '/inventar' || p === '/materialsuche' || /^\/inventar\/[^/]+$/.test(p)) return hat('inventar:lesen');
  if (p === '/qr-code') return hat('qr:erstellen');
  if (p === '/ausleihen') return hat('ausleihen:lesen');
  if (p === '/meldungen') return hat('meldungen:lesen');
  if (p === '/inventur' || /^\/inventur\/[^/]+$/.test(p)) return hat('inventur:lesen');
  if (p === '/vereinskleider' || Object.prototype.hasOwnProperty.call(kleiderKachelRechte, p)) return profilSeiteSichtbar(p, rechte);
  if (p === '/inventarbewertung') return hat('finanzen:lesen');
  if (p === '/stammdaten' || p === '/stammdaten/kategorien' || p === '/stammdaten/lagerorte' || p === '/stammdaten/groessen' || p === '/stammdaten/lieferanten' || p === '/stammdaten/riegen') return profilSeiteSichtbar(p,rechte);
  if (p === '/stammdaten/mitglieder') return hat('mitglieder:lesen') || hat('mitglieder:verwalten');
  if (p === '/stammdaten/rabatte') return hat('rabatte:lesen') || hat('rabatte:verwalten');
  if (['/stammdaten', '/stammdaten/groessen', '/stammdaten/kategorien', '/stammdaten/lagerorte', '/stammdaten/lieferanten', '/stammdaten/riegen'].includes(p)) return hat('stammdaten:verwalten');
  if (['/vereinskleider/preiskorrekturen', '/vereinskleider/preiskorrekturen/historie'].includes(p)) return profilSeiteSichtbar('/vereinskleider/preiskorrekturen', rechte);
  return false;
}

/** Standard sessions and API requests retain their separate authorization paths. */
export function profilSeiteGesperrt(pfad: string, benutzer: App.Locals['benutzer'], standard: true | undefined, rechte: readonly Berechtigung[] | undefined): boolean {
  return !!benutzer && !pfad.startsWith('/api/') && !standard && rechte !== undefined && !profilSeitenzugriff(pfad, rechte);
}
