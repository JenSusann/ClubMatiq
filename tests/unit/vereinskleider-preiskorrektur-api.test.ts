import { beforeEach, describe, expect, it, vi } from 'vitest';
const m = vi.hoisted(() => ({ permission: vi.fn(), find: vi.fn(), sales: vi.fn(), bills: vi.fn(), credits: vi.fn() }));
vi.mock('../../src/lib/server/berechtigungen', () => ({ pruefeBerechtigung: m.permission }));
vi.mock('../../src/lib/server/mongodb', () => ({
  db: { collection: (name: string) => ({ find: (filter: unknown) => {
    m.find(name, filter);
    return name === 'vereinskleider_verkaeufe'
      ? { sort: () => ({ limit: () => ({ toArray: m.sales }) }) }
      : { toArray: name === 'vereinskleider_rechnungen' ? m.bills : m.credits };
  } }) }
}));
import { POST } from '../../src/routes/api/vereinskleider/preiskorrekturen/vorschau/+server';
const artikelId = 'a'.repeat(24);
const eingabe = { artikelId, bisher: 85, neu: 75, grund: 'Falscher Preis' };
const event = (body: unknown) => ({
  locals: { benutzer: { vereinId: 'verein-a', id: 'admin' } },
  request: new Request('http://localhost', { method: 'POST', body: JSON.stringify(body) })
}) as unknown as Parameters<typeof POST>[0];
const verkauf = (menge = 2) => ({
  _id: 'b'.repeat(24), vereinId: 'verein-a', kaeufer: 'Test', status: 'abgeschlossen',
  zahlungsstatus: 'bezahlt', rabattTotal: 0, zusaetzlicherRabatt: 0, rabatte: [],
  positionen: [{ artikelId, groesseId: null, einzelpreis: 85, menge }]
});
beforeEach(() => {
  vi.resetAllMocks(); m.permission.mockReturnValue(null);
  m.sales.mockResolvedValue([verkauf()]); m.bills.mockResolvedValue([]); m.credits.mockResolvedValue([]);
});
describe('Preisvorschau API', () => {
  it('verweigert unberechtigte Anfragen vor Datenbankzugriff', async () => {
    m.permission.mockReturnValue(new Response(null, { status: 403 }));
    expect((await POST(event(eingabe))).status).toBe(403);
    expect(m.find).not.toHaveBeenCalled();
  });
  it.each([{ grund: '' }, { neu: -1 }, { artikelId: 'x' }, { von: '2026-02-30' }])('verwirft ungültige Eingabe %j', async patch => {
    expect((await POST(event({ ...eingabe, ...patch }))).status).toBe(400);
    expect(m.find).not.toHaveBeenCalled();
  });
  it('berechnet die Vorschau ohne Ausführungsfreigabe', async () => {
    const response = await POST(event(eingabe));
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toMatchObject({ differenzRappen: 2000, anzahlVerkaeufe: 1, ausfuehrbar: false });
    expect(m.permission).toHaveBeenCalledWith(expect.anything(), 'finanzen:verwalten');
  });
  it('verwendet ausschliesslich den Verein aus der Sitzung', async () => {
    expect((await POST(event({ ...eingabe, vereinId: 'verein-b' }))).status).toBe(200);
    expect(m.find).toHaveBeenCalledTimes(3);
    for (const [, filter] of m.find.mock.calls) expect(filter).toMatchObject({ vereinId: 'verein-a' });
  });
  it('sperrt Verkäufe mit bestehenden Gutschriften', async () => {
    m.credits.mockResolvedValue([{ verkaufId: verkauf()._id }]);
    expect(await (await POST(event(eingabe))).json()).toMatchObject({ differenzRappen: 0, positionen: [{ nettoDifferenzRappen: null }] });
  });
  it('begrenzt die Anzahl Verkäufe', async () => {
    m.sales.mockResolvedValue(Array.from({ length: 501 }, () => verkauf()));
    expect((await POST(event(eingabe))).status).toBe(422);
    expect(m.find).toHaveBeenCalledTimes(1);
  });
  it('behandelt Datenbankfehler ohne interne Details', async () => {
    m.sales.mockRejectedValue(new Error('intern'));
    const response = await POST(event(eingabe));
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ fehler: 'Vorschau konnte nicht erstellt werden.' });
  });
});
