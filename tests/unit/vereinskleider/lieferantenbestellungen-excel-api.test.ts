import { beforeEach, describe, expect, it, vi } from 'vitest';
const m = vi.hoisted(() => ({ permission: vi.fn(), collection: vi.fn(), find: vi.fn(), sort: vi.fn(), project: vi.fn(), toArray: vi.fn() }));
vi.mock('../../../src/lib/server/mongodb', () => ({ db: { collection: m.collection } }));
vi.mock('../../../src/lib/server/berechtigungen', () => ({ pruefeBerechtigung: m.permission }));
import { POST } from '../../../src/routes/api/vereinskleider/sammelbestellungen/excel/+server';
const id = 'abcdefabcdefabcdefabcdef';
const bestellung = { _id: id, status: 'entwurf', erstelltAm: new Date(), positionen: [{ artikelname: 'Shirt', groesseId: null, menge: 2 }] };
function event(body: unknown) {
  return { request: new Request('http://localhost/excel', { method: 'POST', body: JSON.stringify(body) }), locals: { benutzer: { vereinId: 'verein-a' } } } as Parameters<typeof POST>[0];
}
beforeEach(() => {
  vi.resetAllMocks();
  m.collection.mockReturnValue({ find: m.find });
  m.find.mockReturnValue({ sort: m.sort, project: m.project });
  m.sort.mockReturnValue({ toArray: m.toArray });
  m.project.mockReturnValue({ toArray: m.toArray });
  m.toArray.mockResolvedValueOnce([bestellung]).mockResolvedValueOnce([]);
});
describe('Lieferantenbestellungen Excel API', () => {
  it('liefert eine XLSX-Datei und filtert alle Abfragen nach Verein', async () => {
    const res = await POST(event({ bestellungIds: [id] }));
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('spreadsheetml');
    expect(res.headers.get('Cache-Control')).toBe('private, no-store');
    expect(new Uint8Array(await res.arrayBuffer()).slice(0, 2)).toEqual(new Uint8Array([80, 75]));
    expect(m.find).toHaveBeenCalledTimes(2);
    for (const [filter] of m.find.mock.calls) expect(filter.vereinId).toBe('verein-a');
  });
  it.each([401, 403])('verweigert Zugriff mit %s ohne Datenbankabfrage', async status => {
    m.permission.mockReturnValue(new Response(null, { status }));
    expect((await POST(event({ bestellungIds: [id] }))).status).toBe(status);
    expect(m.collection).not.toHaveBeenCalled();
  });
  it.each([null, {}, { bestellungIds: [] }, { bestellungIds: ['ungültig'] }, { bestellungIds: [id, id.toUpperCase()] }, { bestellungIds: Array(501).fill(id) }])('weist ungültige Auswahl ab: %j', async body => {
    expect((await POST(event(body))).status).toBe(400);
    expect(m.collection).not.toHaveBeenCalled();
  });
  it('weist fehlende oder vereinsfremde Bestellungen ab', async () => {
    m.toArray.mockReset().mockResolvedValue([]);
    expect((await POST(event({ bestellungIds: [id] }))).status).toBe(404);
  });
  it.each([[], [{ menge: 0 }], [{ menge: 1.5 }], null])('weist ungültige Positionen ab: %j', async positionen => {
    m.toArray.mockReset().mockResolvedValue([{ ...bestellung, positionen }]);
    expect((await POST(event({ bestellungIds: [id] }))).status).toBe(409);
  });
  it('behandelt Datenbankfehler', async () => {
    m.toArray.mockReset().mockRejectedValue(new Error('DB'));
    expect((await POST(event({ bestellungIds: [id] }))).status).toBe(500);
  });
});
