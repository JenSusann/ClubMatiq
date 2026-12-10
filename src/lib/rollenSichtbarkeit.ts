import type { Berechtigung } from './server/berechtigungen';

const seitenrechte: Record<string, Berechtigung> = {
  '/inventar': 'inventar:lesen',
  '/qr-code': 'inventar:bearbeiten',
  '/ausleihen': 'ausleihen:lesen',
  '/vereinskleider': 'verkauf:verwalten',
  '/inventur': 'inventur:lesen',
  '/inventarbewertung': 'finanzen:lesen',
  '/meldungen': 'inventar:lesen',
  '/vereinskleider/verrechnung': 'finanzen:lesen',
  '/stammdaten': 'stammdaten:verwalten'
};

/** Nur UI-Sichtbarkeit; serverseitige Autorisierung bleibt separat. */
export function profilSeiteSichtbar(pfad: string, rechte: readonly Berechtigung[]): boolean {
  if (pfad === '/dashboard') return true;
  const recht = seitenrechte[pfad];
  return !!recht && rechte.includes(recht);
}

export function profilKennzahlen(rechte: readonly Berechtigung[]) {
  const hat = (recht: Berechtigung) => rechte.includes(recht);
  return {
    inventar: hat('inventar:lesen') && hat('inventar:bearbeiten'),
    bestand: hat('inventar:lesen'),
    ausleihen: hat('ausleihen:lesen'),
    meldungen: hat('inventar:lesen'),
    bestellungen: hat('verkauf:verwalten'),
    inventuren: hat('inventur:lesen'),
    finanzen: hat('finanzen:lesen')
  };
}
