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
