import { hatBerechtigung } from './berechtigungen';

/** Standardrollen behalten bestehende Rechte; reine Profil-Leserechte zeigen keine Werte. */
export function inventarWerteSichtbar(benutzer: App.Locals['benutzer']): boolean {
  if (!benutzer) return false;
  return benutzer.profilrechte === undefined || hatBerechtigung(benutzer, 'finanzen:lesen') || hatBerechtigung(benutzer, 'inventar:bearbeiten');
}
