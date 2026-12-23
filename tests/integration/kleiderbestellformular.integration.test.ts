import { afterEach, describe, expect, it } from 'vitest';
import { ObjectId } from 'mongodb';
import { db } from '../../src/lib/server/mongodb';
import { GET, POST, PATCH } from '../../src/routes/api/vereinskleider/bestellformulare/+server';
import { load } from '../../src/routes/vereinskleider/bestellformulare/+page.server';
const vereine: string[] = [];
const collections = ['artikel','artikelvarianten','groessen','riegen','vereinskleider_bestellformulare','vereinskleider_bestellformular_staende'];
afterEach(async () => {
  if (db.databaseName !== 'clubmatiq_test') throw new Error('Nur Testdatenbank erlaubt');
  for (const vereinId of vereine.splice(0)) for (const name of collections) await db.collection(name).deleteMany({ vereinId });
});
async function fixture() {
  if (db.databaseName !== 'clubmatiq_test') throw new Error('Nur Testdatenbank erlaubt');
  const vereinId = String(new ObjectId()), fremd = String(new ObjectId());
  vereine.push(vereinId, fremd);
  const a = new ObjectId(), v = new ObjectId(), g = new ObjectId(), r = new ObjectId(), b = new ObjectId();
  await db.collection('artikel').insertMany([{ _id: a, vereinId, name: 'Shirt', istVereinskleidung: true, hatGroessen: true }, { _id: b, vereinId: fremd, name: 'Fremd', istVereinskleidung: true }]);
  await db.collection('artikelvarianten').insertOne({ _id: v, vereinId, artikelId: String(a), groesseId: String(g) });
  await db.collection('groessen').insertOne({ _id: g, vereinId, bezeichnung: 'M' });
  await db.collection('riegen').insertOne({ _id: r, vereinId, name: 'TI', aktiv: true });
  const vorlage = { titel: 'Test', abschnitte: [{ titel: 'Aktive', riegenIds: [String(r)], artikel: [{ artikelId: String(a), variantenIds: [String(v)], preisart: 'aktuell' }] }] };
  const event = (body: unknown = {}, verein = vereinId, rolle = 'admin') => ({ locals: { benutzer: { id: 'test', vereinId: verein, rolle } }, request: new Request('http://localhost', { method: 'POST', body: JSON.stringify(body) }) }) as never;
  return { vereinId, fremd, a, b, v, r, vorlage, event };
}
describe('Bestellformulare MongoDB', () => {
  it('erstellt, bearbeitet, dupliziert und archiviert Vorlagen', async () => {
    const f = await fixture();
    const created = await POST(f.event(f.vorlage));
    expect(created.status).toBe(201);
    const { _id: id } = await created.json();
    const patch = (aktion: string, revision: number, extra = {}) => PATCH(f.event({ id, revision, aktion, ...extra }));
    expect((await patch('bearbeiten', 1, { vorlage: { ...f.vorlage, titel: 'Neu' } })).status).toBe(200);
    expect((await patch('duplizieren', 2)).status).toBe(201);
    expect((await patch('archivieren', 2)).status).toBe(200);
    expect((await patch('reaktivieren', 3)).status).toBe(200);
    const liste = await (await GET(f.event())).json();
    expect(liste).toHaveLength(2);
    expect(liste.find((x: { _id: string }) => x._id === id)).toMatchObject({ titel: 'Neu', revision: 4, archiviert: false });
    expect(await (await GET(f.event({}, f.fremd))).json()).toEqual([]);
    expect((await PATCH(f.event({ id, revision: 4, aktion: 'archivieren' }, f.fremd))).status).toBe(404);
  });
  it('blendet zusätzliche Daten aus und übernimmt sie nicht beim Duplizieren', async () => {
    const f = await fixture();
    const { _id: id } = await (await POST(f.event(f.vorlage))).json();
    await db.collection('vereinskleider_bestellformulare').updateOne({ _id: new ObjectId(id) }, { $set: {
      intern: 'vertraulich', 'abschnitte.0.intern': 'vertraulich', 'abschnitte.0.artikel.0.intern': 'vertraulich',
      'felder.intern': 'vertraulich', zahlung: { empfaenger: 'Verein', iban: '', zweck: '', frist: '', intern: 'vertraulich' }
    } });
    const liste = await GET(f.event());
    expect(liste.headers.get('Cache-Control')).toBe('private, no-store');
    const daten = await liste.json();
    expect(daten[0]).toMatchObject({ titel: 'Test', zahlung: { empfaenger: 'Verein' } });
    expect(JSON.stringify(daten)).not.toContain('vertraulich');
    const kopie = await PATCH(f.event({ id, revision: 1, aktion: 'duplizieren' }));
    expect(kopie.status).toBe(201);
    const neueId = (await kopie.json())._id;
    const dokument = await db.collection('vereinskleider_bestellformulare').findOne({ _id: new ObjectId(neueId) });
    expect(dokument).toMatchObject({ vereinId: f.vereinId, titel: 'Test (Kopie)' });
    expect(JSON.stringify(dokument)).not.toContain('vertraulich');
    await db.collection('artikel').updateOne({ _id: f.a }, { $set: { archiviert: true } });
    expect((await PATCH(f.event({ id, revision: 1, aktion: 'duplizieren' }))).status).toBe(400);
  });
  it('verweigert fremde Referenzen und fehlende Rechte', async () => {
    const f = await fixture();
    expect((await POST(f.event(f.vorlage, f.fremd))).status).toBe(400);
    expect((await POST(f.event(f.vorlage, f.vereinId, 'mitglied'))).status).toBe(403);
    await db.collection('artikelvarianten').updateOne({ _id: f.v }, { $set: { artikelId: String(f.b) } });
    expect((await POST(f.event(f.vorlage))).status).toBe(400);
  });
  it('verhindert konkurrierende Änderungen', async () => {
    const f = await fixture();
    const { _id: id } = await (await POST(f.event(f.vorlage))).json();
    const call = () => PATCH(f.event({ id, revision: 1, aktion: 'archivieren' }));
    const result = await Promise.all([call(), call()]);
    expect(result.map(r => r.status).sort()).toEqual([200,409]);
  });
  it('löscht nur archivierte Vorlagen ohne eigene Formularstände', async () => {
    const f = await fixture();
    const { _id: id } = await (await POST(f.event(f.vorlage))).json();
    const patch = (aktion: string, revision: number, verein = f.vereinId) => PATCH(f.event({ id, revision, aktion }, verein));
    expect((await patch('loeschen', 1)).status).toBe(409);
    expect((await patch('archivieren', 1)).status).toBe(200);
    expect((await patch('loeschen', 1)).status).toBe(409);
    expect((await patch('loeschen', 2, f.fremd)).status).toBe(404);
    await db.collection('vereinskleider_bestellformular_staende').insertOne({ vereinId: f.vereinId, vorlageId: id, revision: 1 });
    expect((await patch('loeschen', 2)).status).toBe(409);
    expect(await db.collection('vereinskleider_bestellformulare').findOne({ _id: new ObjectId(id) })).not.toBeNull();
    // Ein fremdmandantiger Eintrag darf die eigene Löschung nicht blockieren.
    await db.collection('vereinskleider_bestellformular_staende').updateOne({ vereinId: f.vereinId, vorlageId: id }, { $set: { vereinId: f.fremd } });
    const antworten = await Promise.all([patch('loeschen', 2), patch('loeschen', 2)]);
    expect(antworten.filter(r => r.status === 200)).toHaveLength(1);
    expect(antworten.every(r => [200, 404, 409].includes(r.status))).toBe(true);
    expect(await db.collection('vereinskleider_bestellformulare').findOne({ _id: new ObjectId(id) })).toBeNull();
    expect(await db.collection('vereinskleider_bestellformular_staende').countDocuments({ vereinId: f.fremd, vorlageId: id })).toBe(1);
  });
  it('lädt nur eigenen Katalog mit Grössenbezeichnung', async () => {
    const f = await fixture();
    expect(await load(f.event())).toMatchObject({ artikel: [{ id: String(f.a), name: 'Shirt' }], varianten: [{ id: String(f.v), name: 'M' }], riegen: [{ id: String(f.r), name: 'TI' }] });
    await expect(load(f.event({}, f.vereinId, 'mitglied'))).rejects.toMatchObject({ status: 403 });
    await expect(load({ locals: {} } as never)).rejects.toMatchObject({ status: 401 });
  });
});
