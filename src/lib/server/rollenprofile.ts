import { rechteEnthalten, standardrollenRechte, type Berechtigung } from './berechtigungen';

const geschuetzt = new Set<Berechtigung>(['benutzer:verwalten', 'verein:verwalten']);
const erlaubt = new Set(standardrollenRechte('admin').filter(r => !geschuetzt.has(r)));
for (const recht of ['kategorien:lesen','kategorien:erstellen','kategorien:bearbeiten','kategorien:loeschen'] as const) erlaubt.add(recht);
erlaubt.add('kleiderformulare:verwalten');
erlaubt.add('kleiderformulare:lesen');
erlaubt.add('kleiderformulare:erstellen');
erlaubt.add('kleiderformulare:bearbeiten');
erlaubt.add('kleiderformulare:loeschen');
erlaubt.add('kleiderformulare:pdf');
erlaubt.add('kleiderformulare:stand_speichern');
erlaubt.add('kleiderlieferantenbestellungen:verwalten');
erlaubt.add('kleiderlieferantenbestellungen:lesen');
erlaubt.add('kleiderlieferantenbestellungen:erstellen');
erlaubt.add('kleiderlieferantenbestellungen:bearbeiten');
erlaubt.add('kleiderlieferantenbestellungen:loeschen');
erlaubt.add('kleiderlieferantenbestellungen:bestellen');
erlaubt.add('kleiderlieferantenbestellungen:wareneingang');
erlaubt.add('kleiderlieferantenbestellungen:exportieren');
erlaubt.add('kleiderbestellbedarf:lesen');
erlaubt.add('preiskorrekturen:verwalten');
erlaubt.add('preiskorrekturen:lesen');
erlaubt.add('preiskorrekturen:vorbereiten');
erlaubt.add('preiskorrekturen:buchen');
erlaubt.add('preiskorrekturen:loeschen');
erlaubt.add('preiskorrekturen:zukunftspreise');
erlaubt.add('kleiderbestand:lesen');
erlaubt.add('kleiderbestand:einkaufspreise_lesen');
erlaubt.add('kleiderretouren:verwalten');
erlaubt.add('kleiderretouren:lesen');
erlaubt.add('kleiderretouren:erfassen');
erlaubt.add('kleiderhistorie:lesen');
erlaubt.add('kleiderverkauf:erfassen');
erlaubt.add('kleiderbestellungen:verwalten');
erlaubt.add('kleiderbestellungen:lesen');
erlaubt.add('kleiderbestellungen:uebergabe');
erlaubt.add('kleiderbestellungen:preisfestlegung');
erlaubt.add('kleiderbestellungen:stornieren');
erlaubt.add('kleiderbestellungen:exportieren');
erlaubt.add('benutzer:lesen');
erlaubt.add('benutzer:bearbeiten');
erlaubt.add('benutzer:einladen');
erlaubt.add('verein:bearbeiten');
erlaubt.add('mail:verwalten');
erlaubt.add('mail:lesen');
erlaubt.add('mail:testen');
erlaubt.add('inventar:loeschen');
erlaubt.add('inventar:exportieren');
erlaubt.add('inventar:erstellen');
erlaubt.add('inventar:archivieren');
erlaubt.add('qr:erstellen');
erlaubt.add('ausleihen:erfassen');
erlaubt.add('ausleihen:rueckgabe');
erlaubt.add('inventur:loeschen');
for (const recht of ['meldungen:lesen','meldungen:erfassen','meldungen:alle_lesen','meldungen:bearbeiten'] as const) erlaubt.add(recht);
erlaubt.add('inventur:korrigieren');
erlaubt.add('inventur:stornieren');
erlaubt.add('inventarbewertung:lesen');
erlaubt.add('inventarbewertung:speichern');
erlaubt.add('inventarbewertung:exportieren');
for (const recht of ['lagerorte:lesen','lagerorte:erstellen','lagerorte:bearbeiten','lagerorte:loeschen','groessen:lesen','groessen:erstellen','groessen:bearbeiten','groessen:loeschen'] as const) erlaubt.add(recht);
for (const recht of ["lieferanten:lesen","lieferanten:erstellen","lieferanten:bearbeiten","lieferanten:loeschen","riegen:lesen","riegen:erstellen","riegen:bearbeiten","riegen:zuordnen","riegen:zuordnung_entfernen"] as const) erlaubt.add(recht);
for (const recht of ["mitglieder:lesen","mitglieder:erstellen","mitglieder:bearbeiten","mitglieder:status","mitglieder:importieren","mitglieder:erstbezug","rabatte:lesen","rabatte:erstellen","rabatte:bearbeiten"] as const) erlaubt.add(recht);
erlaubt.add('finanzen:rechnung_erstellen');
erlaubt.add('finanzen:zahlung_erfassen');
erlaubt.add('finanzen:zahlung_korrigieren');
erlaubt.add('finanzen:gutschrift_bearbeiten');
erlaubt.add('finanzen:rabatt_korrigieren');
erlaubt.add('kleiderverkauf:rabatt');
erlaubt.add('kleiderbestand:preise_bearbeiten');
erlaubt.add('kleiderbestellbedarf:exportieren');
erlaubt.add('kleiderhistorie:exportieren');
erlaubt.add('kleiderhistorie:pdf');
const abhaengigkeiten: Partial<Record<Berechtigung, Berechtigung>> = {
  'kleiderbestand:einkaufspreise_lesen': 'kleiderbestand:lesen',
  'kleiderbestand:preise_bearbeiten': 'kleiderbestand:lesen',
  'kleiderbestellbedarf:exportieren': 'kleiderbestellbedarf:lesen',
  'kleiderhistorie:exportieren': 'kleiderhistorie:lesen',
  'kleiderhistorie:pdf': 'kleiderhistorie:lesen',
  'finanzen:rechnung_erstellen': 'finanzen:lesen',
  'finanzen:zahlung_erfassen': 'finanzen:lesen',
  'finanzen:zahlung_korrigieren': 'finanzen:lesen',
  'finanzen:gutschrift_bearbeiten': 'finanzen:lesen',
  'finanzen:rabatt_korrigieren': 'finanzen:lesen',
  'kleiderverkauf:rabatt': 'kleiderverkauf:erfassen',
  'kleiderlieferantenbestellungen:erstellen': 'kleiderlieferantenbestellungen:lesen',
  'kleiderlieferantenbestellungen:bearbeiten': 'kleiderlieferantenbestellungen:lesen',
  'kleiderlieferantenbestellungen:loeschen': 'kleiderlieferantenbestellungen:lesen',
  'kleiderlieferantenbestellungen:bestellen': 'kleiderlieferantenbestellungen:lesen',
  'kleiderlieferantenbestellungen:wareneingang': 'kleiderlieferantenbestellungen:lesen',
  'kleiderlieferantenbestellungen:exportieren': 'kleiderlieferantenbestellungen:lesen',
  'kleiderbestellungen:uebergabe': 'kleiderbestellungen:lesen',
  'kleiderbestellungen:preisfestlegung': 'kleiderbestellungen:lesen',
  'kleiderbestellungen:stornieren': 'kleiderbestellungen:lesen',
  'kleiderbestellungen:exportieren': 'kleiderbestellungen:lesen',
  'preiskorrekturen:vorbereiten': 'preiskorrekturen:lesen',
  'preiskorrekturen:buchen': 'preiskorrekturen:lesen',
  'preiskorrekturen:loeschen': 'preiskorrekturen:lesen',
  'preiskorrekturen:zukunftspreise': 'preiskorrekturen:lesen',
  'kleiderretouren:erfassen': 'kleiderretouren:lesen',
  'kleiderformulare:erstellen': 'kleiderformulare:lesen',
  'kleiderformulare:bearbeiten': 'kleiderformulare:lesen',
  'kleiderformulare:loeschen': 'kleiderformulare:lesen',
  'kleiderformulare:pdf': 'kleiderformulare:lesen',
  'kleiderformulare:stand_speichern': 'kleiderformulare:lesen',
  'lagerorte:erstellen':'lagerorte:lesen',
  'lagerorte:bearbeiten':'lagerorte:lesen',
  'lagerorte:loeschen':'lagerorte:lesen',
  'groessen:erstellen':'groessen:lesen',
  'groessen:bearbeiten':'groessen:lesen',
  'groessen:loeschen':'groessen:lesen',
  'lieferanten:erstellen':'lieferanten:lesen',
  'lieferanten:bearbeiten':'lieferanten:lesen',
  'lieferanten:loeschen':'lieferanten:lesen',
  'riegen:erstellen':'riegen:lesen',
  'riegen:bearbeiten':'riegen:lesen',
  'riegen:zuordnen':'riegen:lesen',
  'riegen:zuordnung_entfernen':'riegen:lesen',
  'mitglieder:erstellen':'mitglieder:lesen',
  'mitglieder:bearbeiten':'mitglieder:lesen',
  'mitglieder:status':'mitglieder:lesen',
  'mitglieder:importieren':'mitglieder:lesen',
  'mitglieder:erstbezug':'mitglieder:lesen',
  'rabatte:erstellen':'rabatte:lesen',
  'rabatte:bearbeiten':'rabatte:lesen',
  'kategorien:erstellen':'kategorien:lesen',
  'kategorien:bearbeiten':'kategorien:lesen',
  'kategorien:loeschen':'kategorien:lesen',
  'mail:testen': 'mail:lesen',
  'rollen:erstellen': 'rollen:lesen',
  'rollen:bearbeiten': 'rollen:lesen',
  'rollen:loeschen': 'rollen:lesen',
  'benutzer:bearbeiten': 'benutzer:lesen',
  'benutzer:einladen': 'benutzer:lesen',
  'inventar:erstellen': 'inventar:lesen',
  'inventar:archivieren': 'inventar:lesen',
  'qr:erstellen': 'inventar:lesen',
  'inventar:exportieren': 'inventar:lesen',
  'inventar:loeschen': 'inventar:lesen',
  'inventar:bearbeiten': 'inventar:lesen',
  'ausleihen:erfassen': 'ausleihen:lesen',
  'ausleihen:rueckgabe': 'ausleihen:lesen',
  'ausleihen:verwalten': 'ausleihen:lesen',
  'inventur:korrigieren': 'inventur:lesen',
  'inventur:stornieren': 'inventur:lesen',
  'meldungen:erfassen': 'meldungen:lesen',
  'meldungen:alle_lesen': 'meldungen:lesen',
  'meldungen:bearbeiten': 'meldungen:alle_lesen',
  'inventur:loeschen': 'inventur:lesen',
  'inventarbewertung:exportieren': 'inventarbewertung:lesen',
  'inventarbewertung:speichern': 'inventarbewertung:lesen',
  'inventur:erstellen': 'inventur:lesen',
  'inventur:zaehlen': 'inventur:lesen',
  'inventur:abschliessen': 'inventur:lesen',
  'finanzen:verwalten': 'finanzen:lesen',
  'buchhaltungsabgleich:verwalten': 'finanzen:lesen'
};

const abloesbareSammelrechte = new Set<Berechtigung>(['mail:verwalten','mitglieder:verwalten','rabatte:verwalten','kleiderformulare:verwalten','kleiderretouren:verwalten','kleiderbestellungen:verwalten','kleiderlieferantenbestellungen:verwalten','preiskorrekturen:verwalten']);

const altberechtigungen = new Set<Berechtigung>([...abloesbareSammelrechte,'stammdaten:verwalten','ausleihen:verwalten','verkauf:verwalten','finanzen:verwalten']);
export function freigegebeneAltberechtigungen(): Berechtigung[] { return [...altberechtigungen]; }

export function delegierbareRechte(): Berechtigung[] {
  return [...erlaubt];
}

export function validiereRollenrechte(wert: unknown): Berechtigung[] {
  if (!Array.isArray(wert) || wert.length > erlaubt.size) throw new Error('Ungültige Berechtigungsliste.');
  const rechte = new Set<Berechtigung>();
  for (const recht of wert) {
    if (typeof recht !== 'string' || !erlaubt.has(recht as Berechtigung)) throw new Error('Nicht delegierbare oder unbekannte Berechtigung.');
    if (rechte.has(recht as Berechtigung)) throw new Error('Doppelte Berechtigung.');
    rechte.add(recht as Berechtigung);
  }
  for (const recht of rechte) {
    if (recht === 'preiskorrekturen:zukunftspreise' && !rechte.has('inventar:bearbeiten')) throw new Error('Fehlende Voraussetzung: inventar:bearbeiten');
    if (recht === 'ausleihen:erfassen' && !rechte.has('inventar:lesen')) throw new Error('Fehlende Voraussetzung: inventar:lesen');
    if (recht === 'meldungen:erfassen' && !rechte.has('inventar:lesen')) throw new Error('Fehlende Voraussetzung: inventar:lesen');
    const voraussetzung = abhaengigkeiten[recht];
    if (voraussetzung && !rechte.has(voraussetzung)) throw new Error('Fehlende Voraussetzung: ' + voraussetzung);
  }
  return [...rechte];
}

export function kopiereStandardrollenrechte(rolle: string): Berechtigung[] {
  // New templates use explicit master-data, loan, sales and finance grants; legacy profiles are not expanded.
  return validiereRollenrechte([...erlaubt].filter(r => !altberechtigungen.has(r) && !r.startsWith('rollen:') && rechteEnthalten(rolle, r)));
}

/** Read-only migration proposal. Never persist or grant prerequisite rights implicitly. */
export function vorschauRollenmigration(wert: unknown) {
  const bisher = validiereRollenrechte(wert);
  const sammelrechte = bisher.filter(r => r.endsWith(':verwalten') && r !== 'buchhaltungsabgleich:verwalten');
  const einzeln = [...erlaubt].filter(r => !r.endsWith(':verwalten') && rechteEnthalten('mitglied', r, bisher));
  const hinzu = einzeln.filter(r => !bisher.includes(r) && (r !== 'preiskorrekturen:zukunftspreise' || bisher.includes('inventar:bearbeiten')) && (r !== 'kleiderbestand:einkaufspreise_lesen' || einzeln.includes('kleiderbestand:lesen')));
  const zielrechte = new Set([...bisher, ...einzeln]);
  const voraussetzungen = einzeln.flatMap(recht => {
    const benoetigt: Berechtigung[] = [];
    const basis = abhaengigkeiten[recht];
    if (basis) benoetigt.push(basis);
    if (recht === 'preiskorrekturen:zukunftspreise') benoetigt.push('inventar:bearbeiten');
    if (recht === 'ausleihen:erfassen' || recht === 'meldungen:erfassen') benoetigt.push('inventar:lesen');
    return benoetigt.filter(fehlt => !zielrechte.has(fehlt)).map(fehlt => ({recht, fehlt}));
  });
  const abloesbar: Berechtigung[] = sammelrechte.filter(r => abloesbareSammelrechte.has(r));
  return { bisher, sammelrechte, hinzu, voraussetzungen, abloesbar, automatischAnwendbar: false };
}

/** Explicitly materialise already effective rights, retaining legacy keys until their consumers are migrated. */
export function materialisiereRollenrechte(wert: unknown): Berechtigung[] {
  const v = vorschauRollenmigration(wert);
  return validiereRollenrechte([...v.bisher, ...v.hinzu]);
}

export function loeseFreigegebeneSammelrechteAb(wert: unknown): Berechtigung[] {
  const v = vorschauRollenmigration(wert);
  if (v.abloesbar.length === 0) return v.bisher;
  const verbleibend = v.bisher.filter(r => !v.abloesbar.includes(r));
  const verloren = v.hinzu.filter(r => !rechteEnthalten('mitglied', r, verbleibend));
  const neu = validiereRollenrechte([...verbleibend, ...verloren]);
  for (const recht of erlaubt) {
    if (v.abloesbar.includes(recht)) continue;
    const wirksam = (rechte: Berechtigung[]) => rechteEnthalten('mitglied', recht, rechte) && (recht !== 'preiskorrekturen:zukunftspreise' || rechte.includes('inventar:bearbeiten'));
    if (wirksam(v.bisher) !== wirksam(neu)) throw new Error('Berechtigungsumfang verändert.');
  }
  return neu;
}

/** Legacy permissions may be retained, but never newly assigned. */
export function pruefeNeueAltberechtigungen(neu: unknown, bisher: readonly Berechtigung[] = []): void {
  for (const recht of validiereRollenrechte(neu)) {
    if (altberechtigungen.has(recht) && !bisher.includes(recht)) throw new Error('ROLLEN_ALTBERECHTIGUNG');
  }
}
