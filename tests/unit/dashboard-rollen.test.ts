import { beforeEach, describe, expect, it, vi } from 'vitest';
const m = vi.hoisted(() => ({ collection: vi.fn(), find: vi.fn(), count: vi.fn(), toArray: vi.fn() }));
vi.mock('../../src/lib/server/mongodb', () => ({ db: { collection: m.collection } }));
import { load } from '../../src/routes/dashboard/+page.server';
const event = (rolle?: string, vorschau?: string) => ({ url: new URL('https://clubmatiq.test/dashboard' + (vorschau ? '?rolle=' + vorschau : '')), locals: { benutzer: rolle ? { rolle, vereinId: 'verein-a', id: 'u-a' } : null }, depends: vi.fn() }) as unknown as Parameters<typeof load>[0];
beforeEach(() => {
  vi.resetAllMocks();
  m.collection.mockReturnValue({ find: m.find, countDocuments: m.count });
  m.find.mockReturnValue({ toArray: m.toArray });
  m.toArray.mockResolvedValue([]);
  m.count.mockResolvedValue(2);
});
describe('Dashboard Rollen', () => {
  it('fragt ohne Anmeldung keine Daten ab', async () => {
    expect(await load(event())).toMatchObject({ kennzahlen: null });
    expect(m.collection).not.toHaveBeenCalled();
  });
  it('liefert Mitgliedern nur eigene Meldungen', async () => {
    expect(await load(event('mitglied'))).toMatchObject({ kennzahlen: { artikel: null, bestand: null, ausleihen: null, meldungen: 2, unterMindestbestand: null, bestellungen: null, offeneRechnungen: null, inventuren: null } });
    expect(m.collection.mock.calls).toEqual([['schadensmeldungen']]);
    expect(m.count).toHaveBeenCalledWith({ vereinId: 'verein-a', gemeldetVonId: 'u-a', status: { $in: ['offen','in_bearbeitung'] } });
  });
  it('liefert Leitenden Bestand und Ausleihen ohne administrative Zahlen', async () => {
    expect(await load(event('leiter'))).toMatchObject({ kennzahlen: { artikel: null, bestand: 0, ausleihen: 0, meldungen: 2, unterMindestbestand: null, bestellungen: null, offeneRechnungen: null, inventuren: null } });
    expect(m.collection).not.toHaveBeenCalledWith('vereinskleider_rechnungen');
  });
  it('fragt für Kassier nur Finanzdaten ab', async () => {
    expect(await load(event('kassier'))).toMatchObject({ kennzahlen: { artikel: null, bestand: null, ausleihen: null, meldungen: null, offeneRechnungen: 2, bezahlteRechnungen: 2, gutschriften: 2, inventuren: null } });
    expect(m.collection.mock.calls).toEqual([['vereinskleider_rechnungen'],['vereinskleider_rechnungen'],['vereinskleider_gutschriften']]);
  });
  it.each(['admin','materialverantwortlich'])('liefert Verwaltungskennzahlen für %s', async rolle => {
    expect(await load(event(rolle))).toMatchObject({ kennzahlen: { artikel: 0, bestand: 0, ausleihen: 0, meldungen: 2, unterMindestbestand: 0, bestellungen: 0, inventuren: 2, eigeneMeldungen: rolle === 'admin' ? 2 : null } });
    for (const [filter] of [...m.find.mock.calls, ...m.count.mock.calls]) expect(filter.vereinId).toBe('verein-a');
  });
  it('liefert Fehlerzustand bei Datenbankfehler', async () => {
    m.count.mockRejectedValue(new Error('test'));
    expect(await load(event('mitglied'))).toMatchObject({ kennzahlen: null, kennzahlenFehler: 'Kennzahlen konnten nicht geladen werden.' });
  });
});

describe('Dashboard Kennzahlenberechnung', () => {
  it('summiert aktive Varianten und normale Artikel und zählt Warnungen', async () => {
    m.toArray.mockResolvedValueOnce([
      { _id: 'a', menge: 3, mindestbestand: 5 },
      { _id: 'b', hatGroessen: true, menge: 999 }
    ]).mockResolvedValueOnce([
      { artikelId: 'b', menge: 4, mindestbestand: 5 },
      { artikelId: 'b', menge: 2 },
      { artikelId: 'b', menge: 100, aktiv: false }
    ]).mockResolvedValueOnce([{ _id: 'loan' }]).mockResolvedValueOnce([
      { positionen: [
        { verkaufsart: 'bestellung', menge: 3, uebergebenMenge: 1 },
        { verkaufsart: 'bestellung', menge: 1, uebergebenMenge: 1 },
        { verkaufsart: 'direkt', menge: 2 },
        { verkaufsart: 'bestellung', menge: 2, reserviertMenge: 3 }
      ] },
      { positionen: null }
    ]);
    expect(await load(event('admin'))).toMatchObject({ kennzahlen: { artikel: 2, bestand: 9, unterMindestbestand: 2, ausleihen: 1, bestellungen: 1 } });
  });
});

describe('Serverseitige Admin-Vorschau', () => {
  it('lädt in Mitgliedervorschau ausschliesslich eigene Meldungen', async () => {
    expect(await load(event('admin', 'mitglied'))).toMatchObject({ rolle: 'admin', vorschauRolle: 'mitglied', kennzahlen: { artikel: null, bestand: null, meldungen: 2, offeneRechnungen: null, eigeneMeldungen: null } });
    expect(m.collection.mock.calls).toEqual([['schadensmeldungen']]);
    expect(m.count).toHaveBeenCalledWith({ vereinId: 'verein-a', gemeldetVonId: 'u-a', status: { $in: ['offen','in_bearbeitung'] } });
  });
  it('lädt in Kassiervorschau ausschliesslich Finanzdaten', async () => {
    expect(await load(event('admin', 'kassier'))).toMatchObject({ rolle: 'admin', vorschauRolle: 'kassier', kennzahlen: { bestand: null, meldungen: null, offeneRechnungen: 2 } });
    expect(m.collection.mock.calls).toEqual([['vereinskleider_rechnungen'],['vereinskleider_rechnungen'],['vereinskleider_gutschriften']]);
  });
  it.each(['leiter','materialverantwortlich'])('filtert Vorschau %s', async rolle => {
    expect(await load(event('admin', rolle))).toMatchObject({ rolle: 'admin', vorschauRolle: rolle, kennzahlen: { offeneRechnungen: null, bestand: 0, eigeneMeldungen: null } });
    expect(m.collection).not.toHaveBeenCalledWith('vereinskleider_rechnungen');
  });
  it.each(['admin','kassier','materialverantwortlich'])('ignoriert fremde Vorschau %s für Mitglieder', async rolle => {
    expect(await load(event('mitglied', rolle))).toMatchObject({ rolle: 'mitglied', vorschauRolle: 'mitglied' });
    expect(m.collection.mock.calls).toEqual([['schadensmeldungen']]);
  });
  it('ignoriert ungültige Vorschaurollen', async () => {
    expect(await load(event('admin', 'ungueltig'))).toMatchObject({ rolle: 'admin', vorschauRolle: 'admin' });
  });
});
