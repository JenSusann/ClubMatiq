import type { Berechtigung } from './server/berechtigungen';

export const kleiderKachelRechte: Readonly<Record<string, Berechtigung>> = {
  '/vereinskleider/bestellformulare': 'kleiderformulare:verwalten',
  '/vereinskleider/preiskorrekturen': 'preiskorrekturen:verwalten',
  '/vereinskleider/verkauf': 'kleiderverkauf:erfassen',
  '/vereinskleider/bestellungen': 'kleiderbestellungen:verwalten',
  '/vereinskleider/retouren': 'kleiderretouren:verwalten',
  '/vereinskleider/verrechnung': 'finanzen:lesen',
  '/vereinskleider/bestand': 'kleiderbestand:lesen',
  '/vereinskleider/bestellbedarf': 'kleiderbestellbedarf:lesen',
  '/vereinskleider/sammelbestellungen': 'kleiderlieferantenbestellungen:verwalten',
  '/vereinskleider/historie': 'kleiderhistorie:lesen'
};
const seitenrechte: Record<string, Berechtigung> = {
  '/administration': 'benutzer:lesen',
  '/administration/rollen': 'rollen:lesen',
  '/administration/benutzeruebersicht': 'benutzer:lesen',
  '/inventar/neu': 'inventar:erstellen',
  '/inventar': 'inventar:lesen',
  '/qr-code': 'qr:erstellen',
  '/ausleihen': 'ausleihen:lesen',
  '/vereinskleider': 'verkauf:verwalten',
  '/inventur': 'inventur:lesen',
  '/inventarbewertung': 'inventarbewertung:lesen',
  '/meldungen': 'meldungen:lesen',
  '/vereinskleider/verrechnung': 'finanzen:lesen',
  '/stammdaten': 'stammdaten:verwalten'
};

/** Nur UI-Sichtbarkeit; serverseitige Autorisierung bleibt separat. */
export function profilSeiteSichtbar(pfad: string, rechte: readonly Berechtigung[]): boolean {
  if (pfad === '/stammdaten/mitglieder') return rechte.includes('mitglieder:lesen') || rechte.includes('mitglieder:verwalten');
  if (pfad === '/stammdaten/rabatte') return rechte.includes('rabatte:lesen') || rechte.includes('rabatte:verwalten');
  if (pfad === '/stammdaten/lagerorte') return rechte.includes('lagerorte:lesen');
  if (pfad === '/stammdaten/groessen') return rechte.includes('groessen:lesen');
  if (pfad === '/stammdaten/lieferanten') return rechte.includes('lieferanten:lesen');
  if (pfad === '/stammdaten/riegen') return rechte.includes('riegen:lesen');
  if (pfad === '/stammdaten/kategorien') return rechte.includes('kategorien:lesen');
  if (pfad === '/stammdaten') return rechte.some(r => ['lieferanten:lesen','riegen:lesen','lagerorte:lesen','groessen:lesen','kategorien:lesen','stammdaten:verwalten','inventar:erstellen','mitglieder:lesen','rabatte:lesen','mitglieder:verwalten','rabatte:verwalten'].includes(r));
  if (pfad === '/administration') return rechte.includes('rollen:lesen') || rechte.includes('benutzer:lesen') || rechte.includes('verein:bearbeiten') || (rechte.includes('mail:lesen') || rechte.includes('mail:verwalten'));
  if (pfad === '/mail-einstellungen') return (rechte.includes('mail:lesen') || rechte.includes('mail:verwalten'));
  if (pfad === '/vereinseinstellungen') return rechte.includes('verein:bearbeiten');
  if (pfad === '/vereinskleider/bestellformulare') return rechte.includes('kleiderformulare:lesen') || rechte.includes('kleiderformulare:verwalten') || rechte.includes('verkauf:verwalten');
  if (pfad === '/vereinskleider/retouren') return rechte.includes('kleiderretouren:lesen') || rechte.includes('kleiderretouren:verwalten') || rechte.includes('verkauf:verwalten');
  if (pfad === '/vereinskleider/preiskorrekturen') return rechte.includes('preiskorrekturen:lesen') || rechte.includes('preiskorrekturen:verwalten') || rechte.includes('finanzen:verwalten');
  if (pfad === '/vereinskleider/bestellungen') return rechte.includes('kleiderbestellungen:lesen') || rechte.includes('kleiderbestellungen:verwalten') || rechte.includes('verkauf:verwalten') || rechte.includes('finanzen:lesen');
  if (pfad === '/vereinskleider/sammelbestellungen') return rechte.includes('kleiderlieferantenbestellungen:lesen') || rechte.includes('kleiderlieferantenbestellungen:verwalten') || rechte.includes('verkauf:verwalten');
  if (pfad === '/dashboard') return true;
  if (pfad === '/vereinskleider') return Object.keys(kleiderKachelRechte).some(p => profilSeiteSichtbar(p, rechte));
  const recht = kleiderKachelRechte[pfad] ?? seitenrechte[pfad];
  return !!recht && ((recht === 'kleiderbestellungen:verwalten' && rechte.includes('finanzen:lesen')) || (recht === 'kleiderhistorie:lesen' && rechte.includes('finanzen:lesen')) || (recht === 'preiskorrekturen:verwalten' && rechte.includes('finanzen:verwalten')) || rechte.includes(recht) || ((['kleiderformulare:verwalten', 'kleiderlieferantenbestellungen:verwalten', 'kleiderbestellbedarf:lesen', 'kleiderbestand:lesen', 'kleiderretouren:verwalten', 'kleiderverkauf:erfassen', 'kleiderbestellungen:verwalten'] as Berechtigung[]).includes(recht) && rechte.includes('verkauf:verwalten')));
}

export function profilKennzahlen(rechte: readonly Berechtigung[]) {
  const hat = (recht: Berechtigung) => rechte.includes(recht);
  return {
    inventar: hat('inventar:lesen') && hat('inventar:bearbeiten'),
    bestand: hat('inventar:lesen'),
    ausleihen: hat('ausleihen:lesen'),
    meldungen: hat('meldungen:lesen'),
    bestellungen: hat('verkauf:verwalten'),
    inventuren: hat('inventur:lesen'),
    finanzen: hat('finanzen:lesen')
  };
}
