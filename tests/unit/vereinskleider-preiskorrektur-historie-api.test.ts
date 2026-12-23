import { beforeEach, describe, expect, it, vi } from 'vitest';
const m = vi.hoisted(() => ({ permission: vi.fn(), collection: vi.fn(), find: vi.fn(), sort: vi.fn(), skip: vi.fn(), limit: vi.fn(), toArray: vi.fn() }));
vi.mock('../../src/lib/server/berechtigungen', () => ({ pruefeBerechtigung: m.permission }));
vi.mock('../../src/lib/server/mongodb', () => ({ db: { collection: m.collection } }));
import { GET } from '../../src/routes/api/vereinskleider/preiskorrekturen/historie/+server';
const event = (seite?: string) => ({ locals: { benutzer: { vereinId: 'verein-a' } }, url: new URL('http://localhost/?vereinId=fremd' + (seite === undefined ? '' : '&seite=' + encodeURIComponent(seite))) }) as unknown as Parameters<typeof GET>[0];
beforeEach(() => {
  vi.resetAllMocks();
  m.permission.mockReturnValue(null);
  m.collection.mockReturnValue({ find: m.find });
  m.find.mockReturnValue({ sort: m.sort });
  m.sort.mockReturnValue({ skip: m.skip });
  m.skip.mockReturnValue({ limit: m.limit });
  m.limit.mockReturnValue({ toArray: m.toArray });
  m.toArray.mockResolvedValue([]);
});
describe('Preiskorrekturhistorie API', () => {
  it('verweigert fehlende Berechtigung', async () => {
    m.permission.mockReturnValue(new Response(null, { status: 403 }));
    expect((await GET(event())).status).toBe(403);
    expect(m.collection).not.toHaveBeenCalled();
  });
  it.each(['0','-1','1.5','NaN','10001'])('verwirft ungültige Seite %s', async seite => {
    expect((await GET(event(seite))).status).toBe(400);
    expect(m.collection).not.toHaveBeenCalled();
  });
  it('liefert leere Historie des Sitzungsvereins ohne Cache', async () => {
    const r = await GET(event());
    expect(r.headers.get('Cache-Control')).toBe('no-store');
    expect(await r.json()).toEqual({ weitere: false, auftraege: [] });
    expect(m.find).toHaveBeenCalledWith({ vereinId: 'verein-a' }, expect.anything());
    expect(m.sort).toHaveBeenCalledWith({ erstelltAm: -1, _id: -1 });
    expect(m.skip).toHaveBeenCalledWith(0);
    expect(m.limit).toHaveBeenCalledWith(26);
  });
  it('liefert höchstens 25 Einträge und erkennt weitere Seiten', async () => {
    const suche = { artikelId: 'a', bisher: 55, neu: 45 };
    m.toArray.mockResolvedValue(Array.from({ length: 26 }, (_, i) => ({ auftragId: String(i), status: 'gebucht', auftrag: { suche }, plan: { totalRappen: 1000 }, gebuchtVon: 'u', gebuchtAm: new Date(), gutschriftIds: ['g'] })));
    const d = await (await GET(event('2'))).json();
    expect(m.skip).toHaveBeenCalledWith(25);
    expect(d.weitere).toBe(true);
    expect(d.auftraege).toHaveLength(25);
    expect(d.auftraege[0]).toMatchObject({ suche, totalRappen: 1000, gebuchtVon: 'u', gutschriftenAnzahl: 1 });
  });
  it('liefert vorbereitete Aufträge ohne optionale Buchungsdaten', async () => {
    m.toArray.mockResolvedValue([{ auftragId: 'a', status: 'vorbereitet', auftrag: { suche: {} } }]);
    expect(await (await GET(event())).json()).toMatchObject({ weitere: false, auftraege: [{ gebuchtAm: null, gebuchtVon: null, totalRappen: null, gutschriftenAnzahl: 0 }] });
  });
  it('verbirgt Datenbankfehler', async () => {
    m.toArray.mockRejectedValue(new Error('intern'));
    expect((await GET(event())).status).toBe(500);
  });
});
