import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';
const mocks = vi.hoisted(() => ({ collection: vi.fn(), zugriff: vi.fn(), excel: vi.fn() }));
vi.mock('../../src/lib/server/mongodb', () => ({ db: { collection: mocks.collection } }));
vi.mock('../../src/lib/server/berechtigungen', () => ({ pruefeBerechtigung: mocks.zugriff }));
vi.mock('../../src/lib/server/vereinskleider-excel', () => ({ erstelleVereinskleiderExcel: mocks.excel }));
import { POST } from '../../src/routes/api/vereinskleider/bestellungen/excel/+server';

const id = 'abcdef123456789012345678';
const groesseId = 'abcdef123456789012345679';
const position = { vorgangId: id, positionsIndex: 0 };
const verkauf = { _id: new ObjectId(id), positionen: [{ menge: 1, verkaufsart: 'bestellung', groesseId }] };
const abfragen: { name: string; filter: unknown }[] = [];
let verkaeufe: unknown[];
function anfrage(body: unknown) {
  return POST({ request: new Request('http://localhost/api/vereinskleider/bestellungen/excel', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  }), locals: { benutzer: { vereinId: 'verein-a' } } } as Parameters<typeof POST>[0]);
}
beforeEach(() => {
  vi.resetAllMocks();
  abfragen.length = 0;
  verkaeufe = [verkauf];
  mocks.excel.mockResolvedValue(new Uint8Array([80,75]));
  mocks.collection.mockImplementation((name: string) => ({
    find: (filter: unknown) => {
      abfragen.push({name,filter});
      const cursor = { sort: () => cursor, project: () => cursor, toArray: async () =>
        name === 'vereinskleider_verkaeufe' ? verkaeufe : name === 'groessen' ? [{_id:new ObjectId(groesseId),bezeichnung:'M'}] : [] };
      return cursor;
    }
  }));
});
describe('Vereinskleider Excel API', () => {
  it.each([401,403])('verweigert Zugriff mit %s vor Datenbankzugriff', async status => {
    mocks.zugriff.mockReturnValue(new Response(null,{status}));
    expect((await anfrage({positionen:[position]})).status).toBe(status);
    expect(mocks.zugriff).toHaveBeenCalledWith({vereinId:'verein-a'},'kleiderhistorie:exportieren');
    expect(mocks.collection).not.toHaveBeenCalled();
  });
  it('verweigert Export ohne Finanzleserecht vor jedem Datenbankzugriff', async () => {
    mocks.zugriff.mockImplementation((_benutzer: unknown, recht: string) =>
      recht === 'finanzen:lesen' ? new Response(null, { status: 403 }) : null);
    const response = await anfrage({ positionen: [position] });
    expect(response.status).toBe(403);
    expect(mocks.zugriff).toHaveBeenCalledWith({ vereinId: 'verein-a' }, 'finanzen:lesen');
    expect(mocks.collection).not.toHaveBeenCalled();
    expect(mocks.excel).not.toHaveBeenCalled();
  });
  it('prüft Finanzleserecht bei erlaubtem Export', async () => {
    expect((await anfrage({ positionen: [position] })).status).toBe(200);
    expect(mocks.zugriff).toHaveBeenCalledWith({ vereinId: 'verein-a' }, 'finanzen:lesen');
  });
  it.each([null, {}, {positionen:[]}, {positionen:[null]}, {positionen:[{...position,vorgangId:'falsch'}]}, {positionen:[{...position,positionsIndex:-1}]}, {positionen:[{...position,positionsIndex:0.5}]}, {positionen:[position,{...position,vorgangId:id.toUpperCase()}]}, {positionen:Array(5001).fill(position)}])('weist ungültige Auswahl zurück: %#', async body => {
    expect((await anfrage(body)).status).toBe(400);
    expect(mocks.collection).not.toHaveBeenCalled();
  });
  it('liefert 404 für fehlenden oder fremden Verkauf', async () => {
    verkaeufe = [];
    expect((await anfrage({positionen:[position]})).status).toBe(404);
    expect(mocks.excel).not.toHaveBeenCalled();
  });
  it('liefert 404 für fehlende Position', async () => {
    expect((await anfrage({positionen:[{...position,positionsIndex:1}]})).status).toBe(404);
  });
  it('liefert 409 für ungültige gespeicherte Menge', async () => {
    verkaeufe = [{...verkauf,positionen:[{...verkauf.positionen[0],menge:-1}]}];
    expect((await anfrage({positionen:[position]})).status).toBe(409);
  });
  it('lädt alle Daten vereinsgetrennt und liefert Excel ohne Cache', async () => {
    const r = await anfrage({positionen:[{...position,einzelpreis:999}]});
    expect(r.status).toBe(200);
    expect(r.headers.get('Content-Type')).toContain('spreadsheetml');
    expect(r.headers.get('Cache-Control')).toBe('private, no-store');
    expect(r.headers.get('Content-Disposition')).toContain('vereinskleiderbestellungen.xlsx');
    expect(abfragen).toHaveLength(4);
    for (const a of abfragen) expect(a.filter).toMatchObject({vereinId:'verein-a'});
    expect(abfragen.find(a=>a.name==='vereinskleider_verkaeufe')?.filter).toMatchObject({_id:{$in:[new ObjectId(id)]}});
    for (const name of ['vereinskleider_rechnungen','vereinskleider_gutschriften'])
      expect(abfragen.find(a=>a.name===name)?.filter).toMatchObject({verkaufId:{$in:[id]}});
    expect(mocks.excel).toHaveBeenCalledWith([verkauf],[position],new Map([[groesseId,'M']]),[],[]);
    expect(new Uint8Array(await r.arrayBuffer())).toEqual(new Uint8Array([80,75]));
  });
  it('liefert kontrollierten Fehler bei fehlgeschlagenem Export', async () => {
    mocks.excel.mockRejectedValue(new Error('intern'));
    expect((await anfrage({positionen:[position]})).status).toBe(500);
  });
});
