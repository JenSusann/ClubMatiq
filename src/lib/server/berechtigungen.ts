
export type Benutzerrolle = App.Benutzerrolle;

export type Berechtigung =
  | 'inventar:lesen'
  | 'inventar:bearbeiten'
  | 'inventar:loeschen'
  | 'inventar:exportieren'
  | 'inventar:erstellen'
  | 'inventar:archivieren'
  | 'qr:erstellen'
  | 'ausleihen:lesen'
  | 'ausleihen:verwalten'
  | 'ausleihen:erfassen'
  | 'ausleihen:rueckgabe'
  | 'stammdaten:verwalten'
  | 'lagerorte:lesen'
  | 'lagerorte:erstellen'
  | 'lagerorte:bearbeiten'
  | 'lagerorte:loeschen'
  | 'groessen:lesen'
  | 'groessen:erstellen'
  | 'groessen:bearbeiten'
  | 'groessen:loeschen'
  | 'lieferanten:lesen'
  | 'lieferanten:erstellen'
  | 'lieferanten:bearbeiten'
  | 'lieferanten:loeschen'
  | 'riegen:lesen'
  | 'riegen:erstellen'
  | 'riegen:bearbeiten'
  | 'riegen:zuordnen'
  | 'riegen:zuordnung_entfernen'
  | 'mitglieder:lesen'
  | 'mitglieder:erstellen'
  | 'mitglieder:bearbeiten'
  | 'mitglieder:status'
  | 'mitglieder:importieren'
  | 'mitglieder:erstbezug'
  | 'rabatte:lesen'
  | 'rabatte:erstellen'
  | 'rabatte:bearbeiten'
  | 'kategorien:lesen'
  | 'kategorien:erstellen'
  | 'kategorien:bearbeiten'
  | 'kategorien:loeschen'
  | 'rollen:lesen'
  | 'rollen:erstellen'
  | 'rollen:bearbeiten'
  | 'rollen:loeschen'
  | 'benutzer:verwalten'
  | 'benutzer:lesen'
  | 'benutzer:bearbeiten'
  | 'benutzer:einladen'
  | 'verein:verwalten'
  | 'verein:bearbeiten'
  | 'mail:verwalten'
  | 'mail:lesen'
  | 'mail:testen'
  | 'inventur:lesen'
  | 'inventur:erstellen'
  | 'meldungen:lesen'
  | 'meldungen:erfassen'
  | 'meldungen:alle_lesen'
  | 'meldungen:bearbeiten'
  | 'inventur:loeschen'
  | 'inventur:korrigieren'
  | 'inventur:stornieren'
  | 'inventarbewertung:lesen'
  | 'inventarbewertung:speichern'
  | 'inventarbewertung:exportieren'
  | 'inventur:zaehlen'
  | 'rabatte:verwalten'
  | 'verkauf:verwalten'
  | 'kleiderformulare:verwalten'
  | 'kleiderformulare:lesen'
  | 'kleiderformulare:erstellen'
  | 'kleiderformulare:bearbeiten'
  | 'kleiderformulare:loeschen'
  | 'kleiderformulare:pdf'
  | 'kleiderformulare:stand_speichern'
  | 'preiskorrekturen:verwalten'
  | 'preiskorrekturen:lesen'
  | 'preiskorrekturen:vorbereiten'
  | 'preiskorrekturen:buchen'
  | 'preiskorrekturen:loeschen'
  | 'preiskorrekturen:zukunftspreise'
  | 'kleiderverkauf:erfassen'
  | 'kleiderbestellungen:verwalten'
  | 'kleiderbestellungen:lesen'
  | 'kleiderbestellungen:uebergabe'
  | 'kleiderbestellungen:preisfestlegung'
  | 'kleiderbestellungen:stornieren'
  | 'kleiderbestellungen:exportieren'
  | 'kleiderretouren:verwalten'
  | 'kleiderretouren:lesen'
  | 'kleiderretouren:erfassen'
  | 'kleiderbestand:lesen'
  | 'kleiderbestand:einkaufspreise_lesen'
  | 'kleiderbestand:preise_bearbeiten'
  | 'kleiderbestellbedarf:exportieren'
  | 'kleiderhistorie:exportieren'
  | 'kleiderhistorie:pdf'
  | 'kleiderbestellbedarf:lesen'
  | 'kleiderlieferantenbestellungen:verwalten'
  | 'kleiderlieferantenbestellungen:lesen'
  | 'kleiderlieferantenbestellungen:erstellen'
  | 'kleiderlieferantenbestellungen:bearbeiten'
  | 'kleiderlieferantenbestellungen:loeschen'
  | 'kleiderlieferantenbestellungen:bestellen'
  | 'kleiderlieferantenbestellungen:wareneingang'
  | 'kleiderlieferantenbestellungen:exportieren'
  | 'kleiderhistorie:lesen'
  | 'mitglieder:verwalten'
  | 'inventur:abschliessen'
  | 'finanzen:lesen'
  | 'finanzen:rechnung_erstellen'
  | 'finanzen:zahlung_erfassen'
  | 'finanzen:zahlung_korrigieren'
  | 'finanzen:gutschrift_bearbeiten'
  | 'finanzen:rabatt_korrigieren'
  | 'kleiderverkauf:rabatt'
  | 'finanzen:verwalten'
  | 'buchhaltungsabgleich:verwalten';

const rollenBerechtigungen: Record<
  Benutzerrolle,
  readonly Berechtigung[]
> = {
  admin: [
    'inventar:lesen',
    'inventar:bearbeiten',
    'ausleihen:lesen',
    'ausleihen:verwalten',
    'stammdaten:verwalten',
    'benutzer:verwalten',
    'rollen:lesen',
    'rollen:erstellen',
    'rollen:bearbeiten',
    'rollen:loeschen',
    'verein:verwalten',
    'inventur:lesen',
    'inventur:erstellen',
    'inventur:zaehlen',
    'inventur:abschliessen',
    'rabatte:verwalten',
    'mitglieder:verwalten',
    'verkauf:verwalten',
    'finanzen:lesen',
    'finanzen:verwalten',
    'buchhaltungsabgleich:verwalten',
  ],

  materialverantwortlich: [
    'inventar:lesen',
    'inventar:bearbeiten',
    'ausleihen:lesen',
    'ausleihen:verwalten',
    'stammdaten:verwalten',
    'inventur:lesen',
    'inventur:erstellen',
    'inventur:zaehlen',
    'inventur:abschliessen',
    'rabatte:verwalten',
    'verkauf:verwalten',
    'finanzen:lesen',
    'finanzen:verwalten',
    'buchhaltungsabgleich:verwalten',
  ],

  kassier: [
    'inventar:lesen',
    'inventur:lesen',
    'finanzen:lesen',
    'finanzen:verwalten',
    'buchhaltungsabgleich:verwalten'
  ],

  leiter: [
    'inventar:lesen',
    'ausleihen:lesen',
    'ausleihen:verwalten',
    'inventur:lesen',
    'inventur:zaehlen'
  ],

  mitglied: [
    'inventar:lesen'
  ]
};

/** Geschützte Standardrollen bleiben die einzige Quelle der bisherigen Rechte. */
export function standardrollenRechte(rolle: string): readonly Berechtigung[] {
  if (!Object.prototype.hasOwnProperty.call(rollenBerechtigungen, rolle)) return [];
  return [...rollenBerechtigungen[rolle as Benutzerrolle]];
}

/** Server-intern: explizite Profilrechte ersetzen Standardrechte vollständig. */
export function rechteEnthalten(rolle: string, berechtigung: Berechtigung, profilrechte?: readonly Berechtigung[]): boolean {
  if (berechtigung === 'inventar:exportieren') return profilrechte === undefined ? standardrollenRechte(rolle).includes('finanzen:lesen') : profilrechte.includes(berechtigung);
  if (berechtigung === 'kleiderbestand:einkaufspreise_lesen') return profilrechte === undefined ? standardrollenRechte(rolle).includes('verkauf:verwalten') : profilrechte.includes(berechtigung) || profilrechte.includes('inventar:bearbeiten') || profilrechte.includes('finanzen:lesen');
  if (berechtigung === 'kleiderbestand:preise_bearbeiten') return profilrechte === undefined ? standardrollenRechte(rolle).includes('inventar:bearbeiten') : profilrechte.includes(berechtigung);
  if (berechtigung === 'kleiderbestellbedarf:exportieren') return profilrechte === undefined ? standardrollenRechte(rolle).includes('verkauf:verwalten') : profilrechte.includes(berechtigung) || profilrechte.includes('verkauf:verwalten');
  if (berechtigung === 'kleiderhistorie:exportieren' || berechtigung === 'kleiderhistorie:pdf') return profilrechte === undefined ? standardrollenRechte(rolle).includes('finanzen:lesen') : profilrechte.includes(berechtigung);
  if (berechtigung === 'kleiderverkauf:rabatt') return profilrechte === undefined ? standardrollenRechte(rolle).includes('verkauf:verwalten') : profilrechte.includes(berechtigung) || profilrechte.includes('verkauf:verwalten');
  if (berechtigung === 'finanzen:rabatt_korrigieren') return profilrechte === undefined ? standardrollenRechte(rolle).includes('finanzen:verwalten') && standardrollenRechte(rolle).includes('verkauf:verwalten') : profilrechte.includes(berechtigung) || (profilrechte.includes('finanzen:verwalten') && profilrechte.includes('verkauf:verwalten'));
  if ((['finanzen:rechnung_erstellen','finanzen:zahlung_erfassen','finanzen:zahlung_korrigieren','finanzen:gutschrift_bearbeiten'] as Berechtigung[]).includes(berechtigung)) return profilrechte === undefined ? standardrollenRechte(rolle).includes('finanzen:verwalten') : profilrechte.includes(berechtigung) || profilrechte.includes('finanzen:verwalten');
  if (berechtigung.startsWith('kleiderlieferantenbestellungen:') && berechtigung !== 'kleiderlieferantenbestellungen:verwalten') return profilrechte === undefined ? standardrollenRechte(rolle).includes('verkauf:verwalten') : profilrechte.includes(berechtigung) || profilrechte.includes('kleiderlieferantenbestellungen:verwalten') || profilrechte.includes('verkauf:verwalten');
  if (berechtigung.startsWith('kleiderbestellungen:') && berechtigung !== 'kleiderbestellungen:verwalten') return profilrechte === undefined ? standardrollenRechte(rolle).includes('verkauf:verwalten') || ((berechtigung === 'kleiderbestellungen:lesen' || berechtigung === 'kleiderbestellungen:exportieren') && standardrollenRechte(rolle).includes('finanzen:lesen')) : profilrechte.includes(berechtigung) || profilrechte.includes('kleiderbestellungen:verwalten') || profilrechte.includes('verkauf:verwalten') || ((berechtigung === 'kleiderbestellungen:lesen' || berechtigung === 'kleiderbestellungen:exportieren') && profilrechte.includes('finanzen:lesen'));
  if (berechtigung.startsWith('preiskorrekturen:') && berechtigung !== 'preiskorrekturen:verwalten') return profilrechte === undefined ? standardrollenRechte(rolle).includes('finanzen:verwalten') && (berechtigung !== 'preiskorrekturen:zukunftspreise' || standardrollenRechte(rolle).includes('inventar:bearbeiten')) : profilrechte.includes(berechtigung) || profilrechte.includes('preiskorrekturen:verwalten') || profilrechte.includes('finanzen:verwalten');
  if (berechtigung === 'kleiderretouren:lesen' || berechtigung === 'kleiderretouren:erfassen') return profilrechte === undefined ? standardrollenRechte(rolle).includes('verkauf:verwalten') : profilrechte.includes(berechtigung) || profilrechte.includes('kleiderretouren:verwalten') || profilrechte.includes('verkauf:verwalten');
  if (berechtigung.startsWith('kleiderformulare:') && berechtigung !== 'kleiderformulare:verwalten') return profilrechte === undefined ? standardrollenRechte(rolle).includes('verkauf:verwalten') : profilrechte.includes(berechtigung) || profilrechte.includes('kleiderformulare:verwalten') || profilrechte.includes('verkauf:verwalten');
  if ((["mitglieder:lesen","mitglieder:erstellen","mitglieder:bearbeiten","mitglieder:status","mitglieder:importieren","mitglieder:erstbezug","rabatte:lesen","rabatte:erstellen","rabatte:bearbeiten"] as string[]).includes(berechtigung)) { const alt = berechtigung.startsWith('mitglieder:') ? 'mitglieder:verwalten' : 'rabatte:verwalten'; return profilrechte === undefined ? standardrollenRechte(rolle).includes(alt) : profilrechte.includes(berechtigung) || profilrechte.includes(alt); }
  if (['kategorien:','lagerorte:','groessen:','lieferanten:','riegen:'].some(p=>berechtigung.startsWith(p))) return profilrechte === undefined ? standardrollenRechte(rolle).includes('stammdaten:verwalten') : profilrechte.includes(berechtigung);
  if (berechtigung === 'meldungen:lesen' || berechtigung === 'meldungen:erfassen' || berechtigung === 'meldungen:alle_lesen' || berechtigung === 'meldungen:bearbeiten') return profilrechte === undefined ? standardrollenRechte(rolle).includes(berechtigung === 'meldungen:lesen' || berechtigung === 'meldungen:erfassen' ? 'inventar:lesen' : 'inventar:bearbeiten') : profilrechte.includes(berechtigung);
  if (berechtigung === 'inventur:korrigieren' || berechtigung === 'inventur:stornieren') return profilrechte === undefined ? standardrollenRechte(rolle).includes('inventur:abschliessen') : profilrechte.includes(berechtigung);
  if (berechtigung.startsWith('inventarbewertung:')) return profilrechte === undefined ? rolle === 'admin' || rolle === 'kassier' : profilrechte.includes(berechtigung);
  if (berechtigung === 'inventur:loeschen') return profilrechte === undefined ? standardrollenRechte(rolle).includes('inventur:erstellen') : profilrechte.includes(berechtigung);
  if (berechtigung === 'ausleihen:erfassen' || berechtigung === 'ausleihen:rueckgabe') return profilrechte === undefined ? standardrollenRechte(rolle).includes('ausleihen:verwalten') : profilrechte.includes(berechtigung);
  if (berechtigung === 'inventar:loeschen' || berechtigung === 'inventar:erstellen' || berechtigung === 'inventar:archivieren' || berechtigung === 'qr:erstellen') return profilrechte === undefined ? standardrollenRechte(rolle).includes('inventar:bearbeiten') : profilrechte.includes(berechtigung);
  if (berechtigung === 'mail:lesen' || berechtigung === 'mail:testen') return profilrechte === undefined ? standardrollenRechte(rolle).includes('benutzer:verwalten') : profilrechte.includes(berechtigung) || profilrechte.includes('mail:verwalten');
  if (profilrechte === undefined && (berechtigung === 'benutzer:bearbeiten' || berechtigung === 'benutzer:einladen' || berechtigung === 'mail:verwalten')) return standardrollenRechte(rolle).includes('benutzer:verwalten');
  if (profilrechte === undefined && berechtigung === 'verein:bearbeiten') return standardrollenRechte(rolle).includes('verein:verwalten');
  if (berechtigung === 'benutzer:lesen' && profilrechte === undefined) return standardrollenRechte(rolle).includes('benutzer:verwalten');
  if (profilrechte !== undefined) {
    if (berechtigung === 'benutzer:verwalten' || berechtigung === 'verein:verwalten') return false;
    if (berechtigung === 'kleiderhistorie:lesen') return profilrechte.includes(berechtigung) || profilrechte.includes('finanzen:lesen');
    if (berechtigung === 'preiskorrekturen:verwalten') return profilrechte.includes(berechtigung) || profilrechte.includes('finanzen:verwalten');
    return profilrechte.includes(berechtigung) || ((['kleiderformulare:verwalten', 'kleiderlieferantenbestellungen:verwalten', 'kleiderbestellbedarf:lesen', 'kleiderbestand:lesen', 'kleiderretouren:verwalten', 'kleiderverkauf:erfassen', 'kleiderbestellungen:verwalten'] as Berechtigung[]).includes(berechtigung) && profilrechte.includes('verkauf:verwalten'));
  }
  if (berechtigung === 'kleiderhistorie:lesen') return standardrollenRechte(rolle).includes('finanzen:lesen');
  if (berechtigung === 'preiskorrekturen:verwalten') return standardrollenRechte(rolle).includes('finanzen:verwalten');
  return standardrollenRechte(rolle).includes((['kleiderformulare:verwalten', 'kleiderlieferantenbestellungen:verwalten', 'kleiderbestellbedarf:lesen', 'kleiderbestand:lesen', 'kleiderretouren:verwalten', 'kleiderverkauf:erfassen', 'kleiderbestellungen:verwalten'] as Berechtigung[]).includes(berechtigung) ? 'verkauf:verwalten' : berechtigung);
}

export function hatBerechtigung(
  benutzer: App.Locals['benutzer'],
  berechtigung: Berechtigung
): boolean {
  if (!benutzer) {
    return false;
  }

  return rechteEnthalten(benutzer.rolle, berechtigung, benutzer.profilrechte);
}

export function pruefeBerechtigung(
  benutzer: App.Locals['benutzer'],
  berechtigung: Berechtigung
): Response | null {
  if (!benutzer) {
    return Response.json(
      {
        fehler: 'Nicht angemeldet.',
        code: 'NICHT_ANGEMELDET'
      },
      { status: 401 }
    );
  }

  if (!hatBerechtigung(benutzer, berechtigung)) {
    return Response.json(
      {
        fehler: 'Keine Berechtigung für diese Aktion.',
        code: 'KEINE_BERECHTIGUNG'
      },
      { status: 403 }
    );
  }

  return null;
}
