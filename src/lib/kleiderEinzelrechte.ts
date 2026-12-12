import type { Berechtigung } from './server/berechtigungen';

// Vorbereitung der API-Migration. Noch nicht delegierbar.
export const kleiderEinzelrechte = {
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
} as const satisfies Record<string, Berechtigung>;
