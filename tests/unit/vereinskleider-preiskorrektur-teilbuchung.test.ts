import { describe, it, expect } from 'vitest';
import { erstelleTeilPreisKorrektur } from '../../src/lib/server/vereinskleider-preiskorrektur-teilbuchung';
import { erstellePreisBuchungsplan, gruppierePreisBuchungsplan } from '../../src/lib/server/vereinskleider-preiskorrektur-buchungsplan';
import { rekonstruierePreisTeilSaldo } from '../../src/lib/server/vereinskleider-preiskorrektur-teilsaldo';

const beleg = { belegId: 'r', verkaufId: 'v', gesamtRappen: 8500, bezahltRappen: 0,
  gutgeschriebenRappen: 0, rueckerstattetRappen: 0 };
const gruppe = gruppierePreisBuchungsplan(erstellePreisBuchungsplan([{
  verkaufId: 'v', positionsIndex: 0, nettoDifferenzRappen: 2000, belegZuordnungStatus: 'zugeordnet',
  belegAufteilung: [null, 'r'].map(belegId => ({ belegId, bisherNettoRappen: 8500,
    neuNettoRappen: 7500, nettoDifferenzRappen: 1000 }))
}], [beleg], []))[0];
const saldo = rekonstruierePreisTeilSaldo({ verkaufId: 'v', gesamtRappen: 17000,
  bezahltRappen: 0, belege: [beleg], gruppe });
const verkauf = { _id: 'v', trancheRechnungIds: ['r'], endbetrag: 170, restbetragBekannt: 170,
  zahlungsstatus: 'offen', positionen: [{ einzelpreis: 85, menge: 2, positionsbetrag: 170 }] };
const jetzt = new Date('2026-12-09T12:00:00Z');
const erstellen = (v = verkauf, g = gruppe, id = 'a', user = 'u', grund = 'Korrektur') =>
  erstelleTeilPreisKorrektur(v, g, saldo, id, user, grund, jetzt);

describe('Teilpreisbuchung', () => {
  it('erstellt einen Auditdatensatz ohne Änderung historischer Preise', () => {
    const vorher = structuredClone(verkauf);
    expect(erstellen()).toMatchObject({ auftragId: 'a', benutzerId: 'u', grund: 'Korrektur',
      erstelltAm: jetzt, offenKorrekturRappen: 1000, gutschriftRappen: 1000,
      positionen: gruppe.protokoll, saldo: { restbetragRappen: 15000 },
      vorher: { endbetrag: 170, positionen: verkauf.positionen } });
    expect(verkauf).toEqual(vorher);
  });
  it.each([{ _id: 'fremd' }, { trancheRechnungIds: [] }, { rechnungId: 'r' },
    { preiskorrekturen: [{ auftragId: 'a' }] }])('verwirft uneindeutige Verkäufe: %j', patch => {
    expect(() => erstellen({ ...verkauf, ...patch })).toThrow('Teilbuchung nicht eindeutig.');
  });
  it('verwirft eine nicht gemischte Gruppe', () => {
    expect(() => erstellen(verkauf, { ...gruppe, teilweiseVerrechnet: false })).toThrow('Teilbuchung nicht eindeutig.');
  });
  it.each([['', 'u', 'Grund'], ['a', '', 'Grund'], ['a', 'u', ' ']])('verlangt vollständige Auditdaten', (id, user, grund) => {
    expect(() => erstellen(verkauf, gruppe, id, user, grund)).toThrow('Teilbuchung nicht eindeutig.');
  });
  it.each([{ preisOffen: true }, { status: 'storniert' }, { retouren: [{}] }, { stornierungen: [{}] },
    { rabatte: [{}] }, { rabattTotal: 5 }, { zusaetzlicherRabatt: 5 }, { erstbezugsIds: ['e'] }])
    ('blockiert noch nicht unterstützte Historien: %j', patch => {
      expect(() => erstellen({ ...verkauf, ...patch })).toThrow('Teilbuchung benötigt weitere Prüfung.');
    });
  it('verwirft fehlende Positionen', () => {
    expect(() => erstellen({ ...verkauf, positionen: [] })).toThrow('Inkonsistente Teilbuchungspositionen.');
  });
  it('verwirft abweichende Korrektursummen', () => {
    expect(() => erstellen(verkauf, { ...gruppe, offenRappen: 999 })).toThrow('Inkonsistente Teilbuchungspositionen.');
  });
  it('verwirft eine Korrektur über dem Verkaufsbetrag', () => {
    expect(() => erstellen({ ...verkauf, endbetrag: 19 })).toThrow('Inkonsistente Teilbuchungspositionen.');
  });
});


import { offeneTeilPreisKorrekturRappen } from '../../src/lib/server/vereinskleider-preiskorrektur-teilbuchung';

describe('Offene Teilpreiskorrekturen (#206)', () => {
  it('liefert ohne Korrekturen null Rappen', () => {
    expect(offeneTeilPreisKorrekturRappen()).toBe(0);
  });
  it('ignoriert historische Einträge ohne offene Teilkorrektur', () => {
    expect(offeneTeilPreisKorrekturRappen([{ auftragId: 'alt' }])).toBe(0);
  });
  it('summiert nur offene Beträge und keine Rechnungsgutschriften', () => {
    const historie = [
      { auftragId: 'a', offenKorrekturRappen: 1000, gutschriftRappen: 2000 },
      { auftragId: 'b', offenKorrekturRappen: 500, gutschriftRappen: 700 },
      { auftragId: 'c', gutschriftRappen: 300 }
    ];
    expect(offeneTeilPreisKorrekturRappen(historie)).toBe(1500);
  });
  it('verwirft doppelte Aufträge', () => {
    expect(() => offeneTeilPreisKorrekturRappen([
      { auftragId: 'a', offenKorrekturRappen: 100 },
      { auftragId: 'a', offenKorrekturRappen: 100 }
    ])).toThrow('Inkonsistente offene Teilpreiskorrektur.');
  });
  it.each([-1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])('verwirft ungültige Rappenbeträge %s', betrag => {
    expect(() => offeneTeilPreisKorrekturRappen([{ auftragId: 'a', offenKorrekturRappen: betrag }]))
      .toThrow('Inkonsistente offene Teilpreiskorrektur.');
  });
  it('verwirft fehlende Auftrags-ID', () => {
    expect(() => offeneTeilPreisKorrekturRappen([{ auftragId: '', offenKorrekturRappen: 100 }]))
      .toThrow('Inkonsistente offene Teilpreiskorrektur.');
  });
  it('verwirft Überlauf der Summe', () => {
    expect(() => offeneTeilPreisKorrekturRappen([
      { auftragId: 'a', offenKorrekturRappen: Number.MAX_SAFE_INTEGER },
      { auftragId: 'b', offenKorrekturRappen: 1 }
    ])).toThrow('Offene Teilpreiskorrektur zu gross.');
  });
});


import { aktuellerTeilVerkaufsSaldo } from '../../src/lib/server/vereinskleider-preiskorrektur-teilbuchung';

describe('Aktueller Verkaufssaldo mit Rechnungszuordnung (#206)', () => {
  const v = { _id: 'v', trancheRechnungIds: ['r'], endbetrag: 170, bezahltBetrag: 0,
    preiskorrekturen: [{ auftragId: 'a', offenKorrekturRappen: 1000, gutschriftRappen: 1000 }] };
  const r = { belegId: 'r', verkaufId: 'v', gesamtRappen: 8500, bezahltRappen: 0,
    gutgeschriebenRappen: 1000, rueckerstattetRappen: 0 };
  it('berechnet den aktuellen Saldo aus der gespeicherten Historie', () => {
    expect(aktuellerTeilVerkaufsSaldo(v, [r])).toMatchObject({ offenRestRappen: 7500,
      belegRestRappen: 7500, restbetragRappen: 15000 });
  });
  it('verwirft fremde Verkäufe und falsche Rechnungsreferenzen', () => {
    expect(() => aktuellerTeilVerkaufsSaldo(v, [{ ...r, verkaufId: 'fremd' }])).toThrow();
    expect(() => aktuellerTeilVerkaufsSaldo(v, [{ ...r, belegId: 'fremd' }])).toThrow();
  });
  it('verwirft fehlende und zusätzliche Rechnungen', () => {
    expect(() => aktuellerTeilVerkaufsSaldo(v, [])).toThrow();
    expect(() => aktuellerTeilVerkaufsSaldo(v, [r, { ...r, belegId: 's' }])).toThrow();
  });
  it('verwirft doppelte Referenzen und doppelte Belege', () => {
    expect(() => aktuellerTeilVerkaufsSaldo({ ...v, trancheRechnungIds: ['r', 'r'] }, [r, r])).toThrow();
    expect(() => aktuellerTeilVerkaufsSaldo({ ...v, trancheRechnungIds: ['r', 's'] }, [r, r])).toThrow();
  });
  it('verwirft widersprüchliche Gesamt- und Teilrechnungen', () => {
    expect(() => aktuellerTeilVerkaufsSaldo({ ...v, rechnungId: 'gesamt' }, [r])).toThrow();
  });
  it('verwirft ungültige Referenzlisten', () => {
    for (const ids of [null, 'r', [], [''], [1]]) {
      expect(() => aktuellerTeilVerkaufsSaldo({ ...v, trancheRechnungIds: ids }, [r])).toThrow();
    }
  });
});


describe('Zahlungsquellen bei Teilpreiskorrekturen (#206)', () => {
  const v = { _id: 'v', trancheRechnungIds: ['r'], endbetrag: 170, bezahltBetrag: 0,
    preiskorrekturen: [{ auftragId: 'a', offenKorrekturRappen: 1000 }] };
  const r = { belegId: 'r', verkaufId: 'v', gesamtRappen: 8500, bezahltRappen: 7500,
    gutgeschriebenRappen: 1000, rueckerstattetRappen: 0 };
  it('berücksichtigt direkte Rechnungseingänge ohne Verkaufseingang', () => {
    expect(aktuellerTeilVerkaufsSaldo(v, [{ ...r, verkaufszahlungRappen: 0 }]))
      .toMatchObject({ offenRestRappen: 7500, belegRestRappen: 0, restbetragRappen: 7500 });
  });
  it('zieht zugeordnete Verkaufszahlungen nur einmal ab', () => {
    expect(aktuellerTeilVerkaufsSaldo({ ...v, bezahltBetrag: 100 },
      [{ ...r, verkaufszahlungRappen: 7500 }]))
      .toMatchObject({ offenRestRappen: 5000, belegRestRappen: 0, restbetragRappen: 5000 });
  });
  it('trennt gemischte Zahlungseingänge', () => {
    expect(aktuellerTeilVerkaufsSaldo({ ...v, bezahltBetrag: 50 },
      [{ ...r, verkaufszahlungRappen: 2500 }]))
      .toMatchObject({ offenRestRappen: 5000, belegRestRappen: 0, restbetragRappen: 5000 });
  });
  it('verwirft unzulässige Zahlungszuordnungen', () => {
    for (const wert of [-1, 7501, 0.5, NaN]) {
      expect(() => aktuellerTeilVerkaufsSaldo(v, [{ ...r, verkaufszahlungRappen: wert }])).toThrow();
    }
  });
});
