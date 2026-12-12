import { describe, it, expect } from 'vitest';
import { profilSeiteSichtbar, kleiderKachelRechte } from '../../../src/lib/rollenSichtbarkeit';
import { profilSeitenzugriff } from '../../../src/lib/server/rollenseiten';
describe('Kleider-Kachelrechte', () => {
  it.each(Object.entries(kleiderKachelRechte))('prüft %s konsistent', (pfad, recht) => {
    expect(profilSeiteSichtbar(pfad, [recht])).toBe(true);
    expect(profilSeitenzugriff(pfad, [recht])).toBe(true);
    expect(profilSeiteSichtbar(pfad, [])).toBe(false);
    expect(profilSeitenzugriff(pfad, [])).toBe(false);
  });
  it('isoliert Bestellformulare von anderen Verkaufsfunktionen', () => {
    expect(profilSeitenzugriff('/vereinskleider/bestellformulare', ['kleiderformulare:verwalten'])).toBe(true);
    expect(profilSeitenzugriff('/vereinskleider/verkauf', ['kleiderformulare:verwalten'])).toBe(false);
    expect(profilSeitenzugriff('/vereinskleider/bestellformulare', ['verkauf:verwalten'])).toBe(true);
  });
  it('isoliert Lieferantenbestellungen', () => {
    expect(profilSeitenzugriff('/vereinskleider/sammelbestellungen', ['kleiderlieferantenbestellungen:verwalten'])).toBe(true);
    expect(profilSeitenzugriff('/vereinskleider/verkauf', ['kleiderlieferantenbestellungen:verwalten'])).toBe(false);
    expect(profilSeitenzugriff('/vereinskleider/sammelbestellungen', ['verkauf:verwalten'])).toBe(true);
  });
  it('trennt Bestellbedarf von Bestellverwaltung', () => {
    expect(profilSeitenzugriff('/vereinskleider/bestellbedarf', ['kleiderbestellbedarf:lesen'])).toBe(true);
    expect(profilSeitenzugriff('/vereinskleider/sammelbestellungen', ['kleiderbestellbedarf:lesen'])).toBe(false);
  });
  it('isoliert Preiskorrekturen von der Verrechnung', () => {
    expect(profilSeitenzugriff('/vereinskleider/preiskorrekturen', ['preiskorrekturen:verwalten'])).toBe(true);
    expect(profilSeitenzugriff('/vereinskleider/preiskorrekturen/historie', ['preiskorrekturen:verwalten'])).toBe(true);
    expect(profilSeitenzugriff('/vereinskleider/verrechnung', ['preiskorrekturen:verwalten'])).toBe(false);
  });
  it('isoliert Kleiderbestand von Inventar und Verkauf', () => {
    expect(profilSeitenzugriff('/vereinskleider/bestand', ['kleiderbestand:lesen'])).toBe(true);
    expect(profilSeitenzugriff('/inventar', ['kleiderbestand:lesen'])).toBe(false);
    expect(profilSeitenzugriff('/vereinskleider/verkauf', ['kleiderbestand:lesen'])).toBe(false);
  });
  it('isoliert Retouren von Verkauf und Verrechnung', () => {
    expect(profilSeitenzugriff('/vereinskleider/retouren', ['kleiderretouren:verwalten'])).toBe(true);
    expect(profilSeitenzugriff('/vereinskleider/verkauf', ['kleiderretouren:verwalten'])).toBe(false);
    expect(profilSeitenzugriff('/vereinskleider/verrechnung', ['kleiderretouren:verwalten'])).toBe(false);
  });
  it('isoliert Verkaufshistorie von Verrechnung und Verkauf', () => {
    expect(profilSeitenzugriff('/vereinskleider/historie', ['kleiderhistorie:lesen'])).toBe(true);
    expect(profilSeitenzugriff('/vereinskleider/verrechnung', ['kleiderhistorie:lesen'])).toBe(false);
    expect(profilSeitenzugriff('/vereinskleider/verkauf', ['kleiderhistorie:lesen'])).toBe(false);
  });
  it('öffnet das Menü auch für reine Finanzprofile', () => {
    expect(profilSeitenzugriff('/vereinskleider', ['finanzen:lesen'])).toBe(true);
    expect(profilSeitenzugriff('/vereinskleider/verkauf', ['finanzen:lesen'])).toBe(false);
  });
});

import { rechteEnthalten, type Berechtigung } from '../../../src/lib/server/berechtigungen';
describe('Stammdaten Einzelrechte und Kompatibilität', () => {
  it.each(['mitglieder:lesen','mitglieder:erstellen','mitglieder:bearbeiten','mitglieder:status','mitglieder:importieren','mitglieder:erstbezug','rabatte:lesen','rabatte:erstellen','rabatte:bearbeiten'] as Berechtigung[])('isoliert %s', recht => {
    const alt = recht.startsWith('mitglieder:') ? 'mitglieder:verwalten' : 'rabatte:verwalten';
    expect(rechteEnthalten('admin', recht)).toBe(true);
    expect(rechteEnthalten('mitglied', recht)).toBe(false);
    expect(rechteEnthalten('mitglied', recht, [])).toBe(false);
    expect(rechteEnthalten('mitglied', recht, [recht])).toBe(true);
    expect(rechteEnthalten('mitglied', recht, [alt])).toBe(true);
    expect(rechteEnthalten('mitglied', recht, [alt === 'mitglieder:verwalten' ? 'rabatte:verwalten' : 'mitglieder:verwalten'])).toBe(false);
  });
  it.each(['kategorien:lesen','lagerorte:lesen','groessen:lesen','lieferanten:lesen','riegen:lesen'] as Berechtigung[])('prüft %s unabhängig', recht => {
    expect(rechteEnthalten('admin', recht)).toBe(true);
    expect(rechteEnthalten('mitglied', recht)).toBe(false);
    expect(rechteEnthalten('mitglied', recht, [recht])).toBe(true);
    expect(rechteEnthalten('mitglied', recht, [])).toBe(false);
  });
});

import { kopiereStandardrollenrechte, validiereRollenrechte } from '../../../src/lib/server/rollenprofile';
describe('Stammdaten Navigation und Voraussetzungen', () => {
  it.each(['kategorien','lagerorte','groessen','lieferanten','riegen','mitglieder','rabatte'])('isoliert Navigation und Schreibrecht für %s', bereich => {
    const lesen = (bereich + ':lesen') as Berechtigung;
    const schreiben = (bereich + ':erstellen') as Berechtigung;
    const pfad = '/stammdaten/' + bereich;
    expect(profilSeiteSichtbar(pfad, [lesen])).toBe(true);
    expect(profilSeitenzugriff(pfad, [lesen])).toBe(true);
    expect(profilSeiteSichtbar('/stammdaten', [lesen])).toBe(true);
    expect(profilSeiteSichtbar(pfad, [])).toBe(false);
    expect(profilSeitenzugriff(pfad, [])).toBe(false);
    expect(() => validiereRollenrechte([schreiben])).toThrow('Fehlende Voraussetzung');
    expect(validiereRollenrechte([lesen, schreiben])).toEqual([lesen, schreiben]);
  });
  it.each(['mitglieder','rabatte'])('erhält bestehendes Sammelrecht für %s', bereich => {
    const recht = (bereich + ':verwalten') as Berechtigung;
    expect(profilSeiteSichtbar('/stammdaten/' + bereich, [recht])).toBe(true);
    expect(profilSeitenzugriff('/stammdaten/' + bereich, [recht])).toBe(true);
  });
});

describe('Standardrollenvorlagen mit Einzelrechten', () => {
  it.each(['admin','materialverantwortlich','kassier','leiter','mitglied'])('kopiert delegierbare effektive Rechte für %s', rolle => {
    const rechte = kopiereStandardrollenrechte(rolle);
    expect(validiereRollenrechte(rechte)).toEqual(rechte);
    expect(rechte).not.toContain('benutzer:verwalten');
    expect(rechte).not.toContain('verein:verwalten');
    expect(rechte.every(r => rechteEnthalten(rolle, r))).toBe(true);
    expect(rechte).toContain('meldungen:lesen');
    expect(rechte.includes('kategorien:erstellen')).toBe(rolle === 'admin' || rolle === 'materialverantwortlich');
    expect(rechte.includes('mitglieder:importieren')).toBe(rolle === 'admin');
  });
  it('unbekannte Rollen erhalten keine Vorlage mit Rechten', () => {
    expect(kopiereStandardrollenrechte('unbekannt')).toEqual([]);
  });
});

describe('Bestellformular Einzelrechte', () => {
  it.each(['erstellen','bearbeiten','loeschen','pdf','stand_speichern'])('trennt %s vom Leserecht', aktion => {
    const recht = ('kleiderformulare:' + aktion) as Berechtigung;
    const lesen = 'kleiderformulare:lesen';
    expect(rechteEnthalten('mitglied', recht, [lesen])).toBe(false);
    expect(rechteEnthalten('mitglied', recht, [lesen, recht])).toBe(true);
    expect(rechteEnthalten('mitglied', recht, ['kleiderformulare:verwalten'])).toBe(true);
    expect(rechteEnthalten('mitglied', recht, ['verkauf:verwalten'])).toBe(true);
    expect(rechteEnthalten('mitglied', recht, ['finanzen:verwalten'])).toBe(false);
    expect(() => validiereRollenrechte([recht])).toThrow('Fehlende Voraussetzung');
    expect(validiereRollenrechte([lesen, recht])).toEqual([lesen, recht]);
  });
  it('Leser sehen ausschliesslich die Formularkachel', () => {
    expect(profilSeitenzugriff('/vereinskleider', ['kleiderformulare:lesen'])).toBe(true);
    expect(profilSeitenzugriff('/vereinskleider/bestellformulare', ['kleiderformulare:lesen'])).toBe(true);
    expect(profilSeitenzugriff('/vereinskleider/verkauf', ['kleiderformulare:lesen'])).toBe(false);
  });
});

describe('Retouren Einzelrechte', () => {
  it('trennt lesenden Zugriff von finanziell wirksamer Erfassung', () => {
    expect(profilSeitenzugriff('/vereinskleider/retouren', ['kleiderretouren:lesen'])).toBe(true);
    expect(rechteEnthalten('mitglied', 'kleiderretouren:erfassen', ['kleiderretouren:lesen'])).toBe(false);
    expect(rechteEnthalten('mitglied', 'kleiderretouren:erfassen', ['kleiderretouren:verwalten'])).toBe(true);
    expect(rechteEnthalten('mitglied', 'kleiderretouren:erfassen', ['verkauf:verwalten'])).toBe(true);
    expect(rechteEnthalten('mitglied', 'kleiderretouren:erfassen', ['finanzen:verwalten'])).toBe(false);
    expect(() => validiereRollenrechte(['kleiderretouren:erfassen'])).toThrow('Fehlende Voraussetzung');
    expect(validiereRollenrechte(['kleiderretouren:lesen','kleiderretouren:erfassen'])).toHaveLength(2);
  });
});

describe('Preiskorrektur Einzelrechte', () => {
  it.each(['vorbereiten','buchen','loeschen','zukunftspreise'])('trennt %s vom Leserecht', aktion => {
    const recht = ('preiskorrekturen:' + aktion) as Berechtigung;
    expect(rechteEnthalten('mitglied', recht, ['preiskorrekturen:lesen'])).toBe(false);
    expect(rechteEnthalten('mitglied', recht, [recht])).toBe(true);
    expect(rechteEnthalten('mitglied', recht, ['preiskorrekturen:verwalten'])).toBe(true);
    expect(rechteEnthalten('mitglied', recht, ['verkauf:verwalten'])).toBe(false);
    expect(() => validiereRollenrechte([recht])).toThrow('Fehlende Voraussetzung');
  });
});

describe('Bestellverwaltung Einzelrechte', () => {
  it.each(['uebergabe','preisfestlegung','stornieren','exportieren'])('isoliert %s', aktion => {
    const recht = ('kleiderbestellungen:' + aktion) as Berechtigung;
    expect(rechteEnthalten('mitglied', recht, ['kleiderbestellungen:lesen'])).toBe(false);
    expect(rechteEnthalten('mitglied', recht, [recht])).toBe(true);
    expect(rechteEnthalten('mitglied', recht, ['kleiderbestellungen:verwalten'])).toBe(true);
    expect(() => validiereRollenrechte([recht])).toThrow('Fehlende Voraussetzung');
    expect(validiereRollenrechte(['kleiderbestellungen:lesen', recht])).toHaveLength(2);
  });
});

describe('Inventarbewertung getrennt von Vereinskleiderfinanzen', () => {
  it.each(['lesen','speichern','exportieren'])('Materialverantwortliche haben kein Recht %s', aktion => {
    const recht = ('inventarbewertung:' + aktion) as Berechtigung;
    expect(rechteEnthalten('materialverantwortlich', recht)).toBe(false);
    expect(rechteEnthalten('admin', recht)).toBe(true);
    expect(rechteEnthalten('kassier', recht)).toBe(true);
    expect(rechteEnthalten('mitglied', recht, ['finanzen:lesen'])).toBe(false);
  });
  it('erhält Vereinskleiderfinanzen und trennt die Seiten', () => {
    expect(rechteEnthalten('materialverantwortlich', 'finanzen:lesen')).toBe(true);
    expect(rechteEnthalten('materialverantwortlich', 'finanzen:verwalten')).toBe(true);
    expect(profilSeitenzugriff('/inventarbewertung', ['finanzen:lesen'])).toBe(false);
    expect(profilSeitenzugriff('/inventarbewertung', ['inventarbewertung:lesen'])).toBe(true);
  });
});

describe('Lieferantenbestellungen Einzelrechte', () => {
  it.each(['erstellen','bestellen','wareneingang','exportieren'])('isoliert %s', aktion => {
    const recht = ('kleiderlieferantenbestellungen:' + aktion) as Berechtigung;
    expect(rechteEnthalten('mitglied', recht, ['kleiderlieferantenbestellungen:lesen'])).toBe(false);
    expect(rechteEnthalten('mitglied', recht, [recht])).toBe(true);
    expect(rechteEnthalten('mitglied', recht, ['kleiderlieferantenbestellungen:verwalten'])).toBe(true);
    expect(() => validiereRollenrechte([recht])).toThrow('Fehlende Voraussetzung');
    expect(validiereRollenrechte(['kleiderlieferantenbestellungen:lesen', recht])).toHaveLength(2);
  });
});

describe('Finanzaktionen und manueller Verkaufsrabatt', () => {
  it.each(['rechnung_erstellen','zahlung_erfassen','zahlung_korrigieren','gutschrift_bearbeiten','rabatt_korrigieren'])('trennt %s vom Lesen', aktion => {
    const recht = ('finanzen:' + aktion) as Berechtigung;
    expect(rechteEnthalten('mitglied', recht, ['finanzen:lesen'])).toBe(false);
    expect(rechteEnthalten('mitglied', recht, [recht])).toBe(true);
    expect(validiereRollenrechte(['finanzen:lesen', recht])).toHaveLength(2);
  });
  it('trennt manuelle Rabatte vom Verkauf', () => {
    expect(rechteEnthalten('mitglied', 'kleiderverkauf:rabatt', ['kleiderverkauf:erfassen'])).toBe(false);
    expect(rechteEnthalten('mitglied', 'kleiderverkauf:rabatt', ['verkauf:verwalten'])).toBe(true);
  });
});

describe('Bestand Bedarf und Historie Einzelrechte', () => {
  it.each(["kleiderbestand:preise_bearbeiten","kleiderbestellbedarf:exportieren","kleiderhistorie:exportieren","kleiderhistorie:pdf"])('trennt %s vom Leserecht', wert => {
    const recht = wert as Berechtigung;
    const lesen = (wert.split(':')[0] + ':lesen') as Berechtigung;
    expect(rechteEnthalten('mitglied', recht, [lesen])).toBe(false);
    expect(rechteEnthalten('mitglied', recht, [recht])).toBe(true);
    expect(validiereRollenrechte([lesen, recht])).toHaveLength(2);
  });
});

describe('Delegierte Administration', () => {
  it('trennt Mailstatus und Testversand', () => {
    expect(rechteEnthalten('mitglied', 'mail:testen', ['mail:lesen'])).toBe(false);
    expect(rechteEnthalten('mitglied', 'mail:testen', ['mail:verwalten'])).toBe(true);
    expect(profilSeitenzugriff('/mail-einstellungen', ['mail:lesen'])).toBe(true);
    expect(validiereRollenrechte(['mail:lesen','mail:testen'])).toHaveLength(2);
  });
  it('enthält delegierbare Adminrechte ohne geschützte Rechte in der Vorlage', () => {
    const rechte = kopiereStandardrollenrechte('admin');
    expect(rechte).toEqual(expect.arrayContaining(['benutzer:lesen','benutzer:bearbeiten','benutzer:einladen','verein:bearbeiten','mail:lesen','mail:testen']));
    expect(rechte).not.toContain('benutzer:verwalten');
    expect(rechte).not.toContain('verein:verwalten');
  });
});

it('trennt Einkaufspreise vom Kleiderbestandsleserecht', () => {
  expect(rechteEnthalten('mitglied', 'kleiderbestand:einkaufspreise_lesen', ['kleiderbestand:lesen'])).toBe(false);
  expect(rechteEnthalten('mitglied', 'kleiderbestand:einkaufspreise_lesen', ['kleiderbestand:einkaufspreise_lesen'])).toBe(true);
  expect(validiereRollenrechte(['kleiderbestand:lesen','kleiderbestand:einkaufspreise_lesen'])).toHaveLength(2);
});

it('trennt Inventarexport und Schadensmeldung von Leserechten', () => {
  expect(rechteEnthalten('mitglied', 'inventar:exportieren', ['inventar:lesen','finanzen:lesen'])).toBe(false);
  expect(rechteEnthalten('mitglied', 'inventar:exportieren', ['inventar:exportieren'])).toBe(true);
  expect(rechteEnthalten('mitglied', 'meldungen:erfassen', ['inventar:lesen'])).toBe(false);
  expect(validiereRollenrechte(['inventar:lesen','inventar:exportieren'])).toHaveLength(2);
});
