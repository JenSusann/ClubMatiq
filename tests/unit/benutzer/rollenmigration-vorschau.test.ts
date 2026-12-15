import { describe, expect, it } from 'vitest';
import { vorschauRollenmigration, materialisiereRollenrechte, loeseFreigegebeneSammelrechteAb } from '../../../src/lib/server/rollenprofile';
describe('Rollenmigration Vorschau', () => {
  it('zeigt implizite Einzelrechte ohne Eingabe zu verändern', () => {
    const rechte = ['mail:verwalten'];
    const v = vorschauRollenmigration(rechte);
    expect(v.sammelrechte).toEqual(rechte);
    expect(v.hinzu).toEqual(expect.arrayContaining(['mail:lesen','mail:testen']));
    expect(v.automatischAnwendbar).toBe(false);
    expect(rechte).toEqual(['mail:verwalten']);
  });
  it('erweitert reine Leserechte nicht', () => {
    expect(vorschauRollenmigration(['inventar:lesen']).hinzu).toEqual([]);
  });
  it('lehnt geschützte Rechte ab', () => {
    expect(() => vorschauRollenmigration(['benutzer:verwalten'])).toThrow();
  });
});

it('materialisiert wirksame Mailrechte idempotent und behält Altberechtigung', () => {
  const r = materialisiereRollenrechte(['mail:verwalten']);
  expect(r).toEqual(expect.arrayContaining(['mail:verwalten','mail:lesen','mail:testen']));
  expect(materialisiereRollenrechte(r)).toEqual(r);
});
it('materialisiert keine zusätzlichen Rechte für reine Inventarleser', () => {
  expect(materialisiereRollenrechte(['inventar:lesen'])).toEqual(['inventar:lesen']);
});

it('ersetzt Mail-Sammelrecht ohne weitere Rechte zu vergeben', () => {
  expect(loeseFreigegebeneSammelrechteAb(['mail:verwalten']).sort()).toEqual(['mail:lesen','mail:testen']);
});

it('ersetzt Mitglieder-Sammelrecht durch die sechs Fachrechte', () => {
  expect(loeseFreigegebeneSammelrechteAb(['mitglieder:verwalten']).sort()).toEqual(['mitglieder:lesen','mitglieder:erstellen','mitglieder:bearbeiten','mitglieder:status','mitglieder:importieren','mitglieder:erstbezug'].sort());
});
it('ersetzt Rabatt-Sammelrecht durch die drei Fachrechte', () => {
  expect(loeseFreigegebeneSammelrechteAb(['rabatte:verwalten']).sort()).toEqual(['rabatte:lesen','rabatte:erstellen','rabatte:bearbeiten'].sort());
});
it('entfernt Stammdaten-Sammelrecht noch nicht', () => {
  expect(vorschauRollenmigration(['stammdaten:verwalten']).abloesbar).toEqual([]);
});

it.each(['kleiderformulare','kleiderretouren','kleiderbestellungen','kleiderlieferantenbestellungen'])('ersetzt das Sammelrecht %s durch wirksame Einzelrechte', gruppe => {
  const alt = gruppe + ':verwalten';
  const neu = loeseFreigegebeneSammelrechteAb([alt]);
  expect(neu).not.toContain(alt);
  expect(neu).toContain(gruppe + ':lesen');
  expect(neu.every(r => r.startsWith(gruppe + ':'))).toBe(true);
  expect(loeseFreigegebeneSammelrechteAb(neu)).toEqual(neu);
});

import { pruefeNeueAltberechtigungen } from '../../../src/lib/server/rollenprofile';
it('blockiert neue Altberechtigungen und erlaubt bestehende unverändert', () => {
  expect(() => pruefeNeueAltberechtigungen(['mail:verwalten'])).toThrow('ROLLEN_ALTBERECHTIGUNG');
  expect(() => pruefeNeueAltberechtigungen(['mail:verwalten'], ['mail:verwalten'])).not.toThrow();
  expect(() => pruefeNeueAltberechtigungen(['mail:lesen','mail:testen'], ['mail:verwalten'])).not.toThrow();
});

it('zeigt fehlende Inventarbearbeitung bei Preiskorrekturen explizit an', () => {
  const v = vorschauRollenmigration(['preiskorrekturen:verwalten']);
  expect(v.voraussetzungen).toContainEqual({recht:'preiskorrekturen:zukunftspreise',fehlt:'inventar:bearbeiten'});
  expect(v.hinzu).not.toContain('inventar:bearbeiten');
});
it('meldet keine fehlende Inventarbearbeitung wenn bereits vorhanden', () => {
  const v = vorschauRollenmigration(['preiskorrekturen:verwalten','inventar:lesen','inventar:bearbeiten']);
  expect(v.voraussetzungen).not.toContainEqual({recht:'preiskorrekturen:zukunftspreise',fehlt:'inventar:bearbeiten'});
});

it('löst Preiskorrektur-Sammelrecht ohne zusätzliche Inventarrechte ab', () => {
  const neu = loeseFreigegebeneSammelrechteAb(['preiskorrekturen:verwalten']);
  expect(neu.sort()).toEqual(['preiskorrekturen:lesen','preiskorrekturen:vorbereiten','preiskorrekturen:buchen','preiskorrekturen:loeschen'].sort());
});
it('erhält Zukunftspreisrecht bei vorhandener Inventarbearbeitung', () => {
  const neu = loeseFreigegebeneSammelrechteAb(['preiskorrekturen:verwalten','inventar:lesen','inventar:bearbeiten']);
  expect(neu).toContain('preiskorrekturen:zukunftspreise');
  expect(neu).not.toContain('preiskorrekturen:verwalten');
});

it('materialisiert kein isoliertes Einkaufspreisrecht ohne Bestandszugriff', () => {
  const rechte = ['inventar:lesen','inventar:bearbeiten'];
  const v = vorschauRollenmigration(rechte);
  expect(v.hinzu).not.toContain('kleiderbestand:einkaufspreise_lesen');
  expect(v.voraussetzungen).toContainEqual({recht:'kleiderbestand:einkaufspreise_lesen',fehlt:'kleiderbestand:lesen'});
  expect(materialisiereRollenrechte(rechte)).not.toContain('kleiderbestand:lesen');
});
it('materialisiert Einkaufspreisrecht bei vorhandenem Bestandszugriff', () => {
  expect(materialisiereRollenrechte(['inventar:lesen','inventar:bearbeiten','kleiderbestand:lesen'])).toContain('kleiderbestand:einkaufspreise_lesen');
});

it('belässt Profile ohne ablösbare Sammelrechte unverändert', () => {
  expect(loeseFreigegebeneSammelrechteAb(['finanzen:lesen'])).toEqual(['finanzen:lesen']);
  const rechte = ['inventar:lesen','inventar:bearbeiten','kleiderbestand:lesen'];
  expect(loeseFreigegebeneSammelrechteAb(rechte)).toEqual(rechte);
});
it('materialisiert bei Ablösung keine unabhängigen impliziten Rechte', () => {
  const neu = loeseFreigegebeneSammelrechteAb(['mail:verwalten','inventar:lesen','inventar:bearbeiten','kleiderbestand:lesen']);
  expect(neu.sort()).toEqual(['mail:lesen','mail:testen','inventar:lesen','inventar:bearbeiten','kleiderbestand:lesen'].sort());
});

import { kopiereStandardrollenrechte } from '../../../src/lib/server/rollenprofile';
it.each(['admin','materialverantwortlich','leiter','mitglied','kassier'])('verwendet explizite Stammdaten- und Ausleihrechte in Vorlage %s', rolle => {
  const rechte = kopiereStandardrollenrechte(rolle);
  expect(rechte).not.toContain('stammdaten:verwalten');
  expect(rechte).not.toContain('ausleihen:verwalten');
  expect(rechte.includes('kategorien:erstellen')).toBe(['admin','materialverantwortlich'].includes(rolle));
  expect(rechte.includes('ausleihen:erfassen')).toBe(['admin','materialverantwortlich','leiter'].includes(rolle));
});
it('erweitert bestehende Stammdaten- und Ausleihsammelrechte nicht', () => {
  const rechte = ['stammdaten:verwalten','ausleihen:lesen','ausleihen:verwalten'];
  expect(loeseFreigegebeneSammelrechteAb(rechte)).toEqual(rechte);
});

it.each(['admin','materialverantwortlich','leiter','mitglied','kassier'])('verwendet einzelne Verkaufs- und Finanzrechte in Vorlage %s', rolle => {
  const rechte = kopiereStandardrollenrechte(rolle);
  expect(rechte).not.toContain('verkauf:verwalten');
  expect(rechte).not.toContain('finanzen:verwalten');
  expect(rechte.includes('kleiderverkauf:erfassen')).toBe(['admin','materialverantwortlich'].includes(rolle));
  expect(rechte.includes('finanzen:rechnung_erstellen')).toBe(['admin','materialverantwortlich','kassier'].includes(rolle));
  expect(rechte.includes('finanzen:rabatt_korrigieren')).toBe(['admin','materialverantwortlich'].includes(rolle));
});

it.each(['stammdaten:verwalten','ausleihen:verwalten','verkauf:verwalten','finanzen:verwalten'])('verhindert neue Zuweisung des Sammelrechts %s', recht => {
  const rechte = recht === 'ausleihen:verwalten' ? ['ausleihen:lesen',recht] : recht === 'finanzen:verwalten' ? ['finanzen:lesen',recht] : [recht];
  expect(() => pruefeNeueAltberechtigungen(rechte)).toThrow('ROLLEN_ALTBERECHTIGUNG');
  expect(() => pruefeNeueAltberechtigungen(rechte,rechte as import('../../../src/lib/server/berechtigungen').Berechtigung[])).not.toThrow();
});


it('erhält Entwurfsrechte beim Ablösen des Lieferantenbestellungs-Sammelrechts', () => {
  const neu = loeseFreigegebeneSammelrechteAb(['kleiderlieferantenbestellungen:verwalten']);
  expect(neu.sort()).toEqual(['lesen','erstellen','bearbeiten','loeschen','bestellen','wareneingang','exportieren'].map(r => 'kleiderlieferantenbestellungen:' + r).sort());
});

it.each(['admin','materialverantwortlich','leiter','mitglied','kassier'])('übernimmt Entwurfsrechte in Standardvorlage %s ohne Rechteausweitung', rolle => {
  const rechte = kopiereStandardrollenrechte(rolle);
  for (const recht of ['kleiderlieferantenbestellungen:bearbeiten','kleiderlieferantenbestellungen:loeschen'] as const) {
    expect(rechte.includes(recht)).toBe(['admin','materialverantwortlich'].includes(rolle));
  }
});
