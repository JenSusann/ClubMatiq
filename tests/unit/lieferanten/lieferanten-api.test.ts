import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ collections: {} as Record<string, any>, permission: vi.fn() }));
vi.mock('../../../src/lib/server/mongodb', () => ({ db: { collection: (name: string) => mocks.collections[name] } }));
vi.mock('../../../src/lib/server/berechtigungen', () => ({ pruefeBerechtigung: (...args: unknown[]) => mocks.permission(...args) }));
import { GET, POST, PATCH, DELETE } from '../../../src/routes/api/lieferanten/+server';
const ID = '507f1f77bcf86cd799439011';
const benutzer = { vereinId: 'verein-a' };
const lieferanten = { find: vi.fn(), findOne: vi.fn(), insertOne: vi.fn(), updateOne: vi.fn(), deleteOne: vi.fn() };
const artikel = { findOne: vi.fn() };
const sammel = { findOne: vi.fn() };
const toArray = vi.fn();
const sort = vi.fn(() => ({ toArray }));
const daten = { name: ' Muster AG ', kontaktperson: ' Test ', email: ' info@test.ch ', telefon: ' 123 ', bemerkung: ' Notiz ' };
function event(body: unknown = daten) { return { locals: { benutzer }, request: { json: vi.fn().mockResolvedValue(body) } } as any; }
function invoke(method: 'GET'|'POST'|'PATCH'|'DELETE', body: unknown = daten): Promise<Response> {
 return ({ GET, POST, PATCH, DELETE }[method] as any)(event(body));
}
beforeEach(() => {
 vi.clearAllMocks(); mocks.permission.mockReturnValue(null);
 mocks.collections = { lieferanten, artikel, vereinskleider_sammelbestellungen: sammel };
 lieferanten.find.mockReturnValue({ sort }); toArray.mockResolvedValue([]);
 lieferanten.findOne.mockResolvedValue(null); lieferanten.insertOne.mockResolvedValue({ insertedId: { toString: () => ID } });
 lieferanten.updateOne.mockResolvedValue({ matchedCount: 1 }); lieferanten.deleteOne.mockResolvedValue({ deletedCount: 1 });
 artikel.findOne.mockResolvedValue(null); sammel.findOne.mockResolvedValue(null);
 vi.spyOn(console, 'error').mockImplementation(() => {});
});
describe('Lieferanten Berechtigungen', () => {
 it.each(['GET','POST','PATCH','DELETE'] as const)('%s benötigt das jeweilige Einzelrecht', async (method) => {
  mocks.permission.mockReturnValue(new Response('verboten',{status:403}));
  expect((await invoke(method)).status).toBe(403);
  expect(lieferanten.find).not.toHaveBeenCalled();
  expect(lieferanten.insertOne).not.toHaveBeenCalled();
  expect(lieferanten.updateOne).not.toHaveBeenCalled();
  expect(lieferanten.deleteOne).not.toHaveBeenCalled();
  expect(mocks.permission).toHaveBeenCalledWith(benutzer, { GET: 'lieferanten:lesen', POST: 'lieferanten:erstellen', PATCH: 'lieferanten:bearbeiten', DELETE: 'lieferanten:loeschen' }[method]);
 });
});
describe('GET Lieferanten', () => {
 it('liest nur den eigenen Verein und sortiert', async () => {
  toArray.mockResolvedValue([{ _id: { toString: () => ID }, name:'Muster AG' }]);
  const r=await invoke('GET'); expect(r.status).toBe(200);
  expect(await r.json()).toEqual([{_id:ID,name:'Muster AG'}]);
  expect(lieferanten.find).toHaveBeenCalledWith({ vereinId:'verein-a' }, { projection: { _id: 1, name: 1, vereinId: 1, kontaktperson: 1, email: 1, telefon: 1, bemerkung: 1, erstelltAm: 1, aktualisiertAm: 1 } }); expect(sort).toHaveBeenCalledWith({ name:1 });
 });
 it('gibt auch mit vollständigem Leserecht keine unbekannten internen Felder aus', async () => {
  toArray.mockResolvedValue([{ _id: { toString: () => ID }, name: 'Muster AG', vereinId: 'verein-a', kontaktperson: 'Test', email: 'info@test.ch', intern: 'nicht ausgeben' }]);
  const r = await invoke('GET');
  expect(r.headers.get('Cache-Control')).toBe('private, no-store');
  expect(await r.json()).toEqual([{ _id: ID, name: 'Muster AG', vereinId: 'verein-a', kontaktperson: 'Test', email: 'info@test.ch' }]);
 });
 it('behandelt Datenbankfehler ohne interne Logdetails', async () => {
  toArray.mockRejectedValueOnce(new Error('interne personenbezogene Details'));
  const r = await invoke('GET');
  expect(r.status).toBe(500);
  expect(await r.json()).toEqual({ fehler: 'Lieferanten konnten nicht geladen werden.' });
  expect(console.error).toHaveBeenCalledWith('Lieferanten laden fehlgeschlagen.');
 });
});
describe('POST Lieferanten', () => {
 it.each([null, 4, [], 'text'])('verweigert Eingabestruktur %s', async (body) => { expect((await invoke('POST',body)).status).toBe(400); });
 it.each(['name','kontaktperson','email','telefon','bemerkung'] as const)('verweigert nichttextuelles Feld %s', async (field) => {
  expect((await invoke('POST',{...daten,[field]:123})).status).toBe(400);
 });
 it.each([{name:''},{name:'x'.repeat(151)},{kontaktperson:'x'.repeat(151)},{email:'x'.repeat(255)},{telefon:'x'.repeat(61)},{bemerkung:'x'.repeat(2001)},{email:'ungültig'}])('verweigert ungültige Eingaben %s', async (values) => {
  expect((await invoke('POST',{...daten,...values})).status).toBe(400);
 });
 it('trimmt Felder, maskiert Regex und speichert vereinsgebunden', async () => {
  const r=await invoke('POST',{...daten,name:' Muster.* '}); expect(r.status).toBe(201);
  expect(lieferanten.findOne.mock.calls[0][0].name.$regex).toContain('\\.\\*');
  expect(lieferanten.insertOne).toHaveBeenCalledWith(expect.objectContaining({vereinId:'verein-a',name:'Muster.*',email:'info@test.ch',erstelltAm:expect.any(Date)}));
 });
 it('verhindert Dubletten', async () => { lieferanten.findOne.mockResolvedValueOnce({name:'Muster AG'}); expect((await invoke('POST')).status).toBe(409); });
 it('behandelt Datenbankfehler', async () => { lieferanten.insertOne.mockRejectedValueOnce(new Error('db')); expect((await invoke('POST')).status).toBe(500); });
});
describe('PATCH Lieferanten', () => {
 it.each([null,[],4])('verweigert Eingabestruktur %s',async body => { expect((await invoke('PATCH',body)).status).toBe(400); });
 it.each(['falsch',null,undefined,42])('verweigert ID %s',async id => { expect((await invoke('PATCH',{...daten,id})).status).toBe(400); });
 it('verweigert ungültige Felder',async () => { expect((await invoke('PATCH',{...daten,id:ID,email:'falsch'})).status).toBe(400); });
 it('aktualisiert den Lieferanten vereinsgebunden',async () => {
  expect((await invoke('PATCH',{...daten,id:ID})).status).toBe(200);
  expect(lieferanten.updateOne).toHaveBeenCalledWith(expect.objectContaining({vereinId:'verein-a'}),{$set:expect.objectContaining({name:'Muster AG',aktualisiertAm:expect.any(Date)})});
 });
 it('meldet fehlenden Lieferanten',async () => { lieferanten.updateOne.mockResolvedValueOnce({matchedCount:0}); expect((await invoke('PATCH',{...daten,id:ID})).status).toBe(404); });
 it('behandelt Datenbankfehler',async () => { lieferanten.updateOne.mockRejectedValueOnce(new Error('db')); expect((await invoke('PATCH',{...daten,id:ID})).status).toBe(500); });
});
describe('DELETE Lieferanten', () => {
 it.each([null,[],3])('verweigert Eingabestruktur %s',async body => { expect((await invoke('DELETE',body)).status).toBe(400); });
 it.each(['x',null,undefined,5])('verweigert ID %s',async id => { expect((await invoke('DELETE',{id})).status).toBe(400); });
 it('verweigert Löschen bei Artikelreferenz',async () => { artikel.findOne.mockResolvedValueOnce({_id:ID}); expect((await invoke('DELETE',{id:ID})).status).toBe(409); expect(lieferanten.deleteOne).not.toHaveBeenCalled(); });
 it('verweigert Löschen bei Sammelbestellungsreferenz',async () => { sammel.findOne.mockResolvedValueOnce({_id:ID}); expect((await invoke('DELETE',{id:ID})).status).toBe(409); });
 it('löscht unbenutzten Lieferanten im eigenen Verein',async () => {
  expect((await invoke('DELETE',{id:ID})).status).toBe(200);
  expect(lieferanten.deleteOne).toHaveBeenCalledWith(expect.objectContaining({vereinId:'verein-a'}));
  expect(artikel.findOne).toHaveBeenCalledWith(expect.objectContaining({vereinId:'verein-a'}));
 });
 it('meldet fehlenden Lieferanten',async () => { lieferanten.deleteOne.mockResolvedValueOnce({deletedCount:0}); expect((await invoke('DELETE',{id:ID})).status).toBe(404); });
 it('behandelt Datenbankfehler',async () => { artikel.findOne.mockRejectedValueOnce(new Error('db')); expect((await invoke('DELETE',{id:ID})).status).toBe(500); });
});

// Zusätzliche Grenzfälle nutzen dieselben Datenbank-Mocks und dieselbe Testvorbereitung.
const eventEdge = (body: unknown, broken = false) => ({
  locals: { benutzer },
  request: { json: broken ? vi.fn().mockRejectedValue(new SyntaxError('JSON')) : vi.fn().mockResolvedValue(body) }
}) as never;

describe('Paket 17 – Lieferanten: bisher fehlende Eingabe-Verzweigungen', () => {
  it('POST akzeptiert fehlende optionale Felder und setzt leere Strings ein', async () => {
    const res = await POST(eventEdge({ name: 'Ohne Kontakt' }));
    expect(res.status).toBe(201);
    expect(lieferanten.insertOne).toHaveBeenCalledWith(expect.objectContaining({
      name: 'Ohne Kontakt', kontaktperson: '', email: '', telefon: '', bemerkung: ''
    }));
  });

  it.each(['kontaktperson', 'email', 'telefon', 'bemerkung'] as const)(
    'POST akzeptiert fehlendes optionales Feld %s', async (feld) => {
      const eingabe: Record<string, string> = { name: 'Test', kontaktperson: 'Kontakt', email: 'test@example.ch', telefon: '123', bemerkung: 'Text' };
      delete eingabe[feld];
      const res = await POST(eventEdge(eingabe));
      expect(res.status).toBe(201);
      expect(lieferanten.insertOne).toHaveBeenCalledWith(expect.objectContaining({ [feld]: '' }));
    }
  );

  it.each(['name', 'kontaktperson', 'email', 'telefon', 'bemerkung'] as const)(
    'POST akzeptiert explizit undefined für %s', async (feld) => {
      const eingabe = { name: 'Test', kontaktperson: 'Kontakt', email: 'test@example.ch', telefon: '123', bemerkung: 'Text', [feld]: undefined };
      const res = await POST(eventEdge(eingabe));
      expect(res.status).toBe(feld === 'name' ? 400 : 201);
    }
  );

  it('POST akzeptiert einen Namen mit genau 150 Zeichen', async () => {
    expect((await POST(eventEdge({ name: 'a'.repeat(150) }))).status).toBe(201);
  });

  it('POST akzeptiert optionale Felder an der Längengrenze', async () => {
    const res = await POST(eventEdge({ name: 'Test', kontaktperson: 'x'.repeat(150), telefon: '1'.repeat(60), bemerkung: 'z'.repeat(2000) }));
    expect(res.status).toBe(201);
  });

  it('POST fängt ungültiges JSON ab', async () => {
    expect((await POST(eventEdge(null, true))).status).toBe(400);
  });

  it('PATCH fängt ungültiges JSON ab', async () => {
    expect((await PATCH(eventEdge(null, true))).status).toBe(400);
  });

  it('DELETE fängt ungültiges JSON ab', async () => {
    expect((await DELETE(eventEdge(null, true))).status).toBe(400);
  });

  it('PATCH akzeptiert die ID in Grossbuchstaben und fehlende optionale Felder', async () => {
    const res = await PATCH(eventEdge({ id: ID.toUpperCase(), name: 'Test' }));
    expect(res.status).toBe(200);
    expect(lieferanten.updateOne).toHaveBeenCalled();
  });

  it('DELETE akzeptiert die ID in Grossbuchstaben', async () => {
    expect((await DELETE(eventEdge({ id: ID.toUpperCase() }))).status).toBe(200);
  });

  it('POST maskiert alle Sonderzeichen im Lieferantennamen', async () => {
    const name = 'A.+*?^${}()|[]\\ B';
    expect((await POST(eventEdge({ name }))).status).toBe(201);
    expect(lieferanten.findOne).toHaveBeenCalledWith(expect.objectContaining({ name: expect.objectContaining({ $options: 'i' }) }));
  });
});
