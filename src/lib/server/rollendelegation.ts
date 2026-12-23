import { hatBerechtigung, type Berechtigung } from './berechtigungen';

export type RollenSchreibrecht = 'rollen:erstellen' | 'rollen:bearbeiten' | 'rollen:loeschen';
export type RollenZugriff = 'rollen:lesen' | RollenSchreibrecht;

export function geschuetzterRollenadmin(b: App.Locals['benutzer']): boolean {
  return !!b && b.rolle === 'admin' && b.profilrechte === undefined;
}

/** Schreibrechte setzen Lesen voraus, auch bei fehlerhaften Profilkontexten. */
export function hatRollenzugriff(b: App.Locals['benutzer'], recht: RollenZugriff): boolean {
  return geschuetzterRollenadmin(b) || (!!b && b.rolle === 'mitglied' && b.profilrechte !== undefined &&
    hatBerechtigung(b, 'rollen:lesen') && hatBerechtigung(b, recht));
}

/** Delegation bleibt eine explizite Teilmenge. Rollenverwaltungsrechte werden nur durch Admins vergeben. */
export function darfRollenrechteVerwalten(eigeneRechte: readonly Berechtigung[] | undefined, zielrechte: readonly Berechtigung[]): boolean {
  return eigeneRechte === undefined || zielrechte.every(r => !r.startsWith('rollen:') && eigeneRechte.includes(r));
}

/** Aufruf innerhalb der serialisierten Transaktion, anhand der aktuellen DB-Rolle. */
export function pruefeDelegierteRollenAenderung(
  delegiert: { profilId: string; rechte: readonly Berechtigung[] } | undefined,
  zielId: string | undefined,
  vorher: readonly Berechtigung[],
  nachher: readonly Berechtigung[]
): void {
  if (delegiert && (zielId === delegiert.profilId ||
      !darfRollenrechteVerwalten(delegiert.rechte, vorher) ||
      !darfRollenrechteVerwalten(delegiert.rechte, nachher))) throw new Error('ROLLEN_RECHTEGRENZE');
}
