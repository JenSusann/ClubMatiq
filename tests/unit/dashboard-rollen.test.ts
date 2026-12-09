import { beforeEach, describe, expect, it, vi } from 'vitest';
const m = vi.hoisted(() => ({ collection: vi.fn(), find: vi.fn(), count: vi.fn(), toArray: vi.fn() }));
vi.mock('../../src/lib/server/mongodb', () => ({ db: { collection: m.collection } }));
import { load } from '../../src/routes/dashboard/+page.server';
const event = (rolle?: string) => ({ locals: { benutzer: rolle ? { rolle, vereinId: 'verein-a', id: 'u-a' } : null }, depends: vi.fn() }) as unknown as Parameters<typeof load>[0];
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
