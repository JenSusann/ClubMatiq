import { afterEach, describe, expect, it } from 'vitest';
import { ObjectId } from 'mongodb';
import { db, client } from '../../src/lib/server/mongodb';
import { POST } from '../../src/routes/api/vereinskleider/preiskorrekturen/zukunftspreise/+server';
import { validiereZukunftspreis, aktualisiereZukunftspreise } from '../../src/lib/server/vereinskleider-preiskorrektur-zukunft';

const vereine: string[] = [];
const names = ['artikel','artikelvarianten','vereinskleider_preise','vereinskleider_preiskorrekturauftraege'];
afterEach(async () => {
  if (db.databaseName !== 'clubmatiq_test') throw new Error('Nur Testdatenbank erlaubt');
  for (const vereinId of vereine.splice(0)) for (const name of names) await db.collection(name).deleteMany({ vereinId });
});
async function fixture(hatGroessen = true) {
  if (db.databaseName !== 'clubmatiq_test') throw new Error('Nur Testdatenbank erlaubt');
  const vereinId = new ObjectId().toHexString(), fremd = new ObjectId().toHexString();
  vereine.push(vereinId, fremd);
  const artikel = new ObjectId(), artikelId = artikel.toHexString(), groesseId = hatGroessen ? new ObjectId().toHexString() : null;
  const preisId = new ObjectId(), auftragId = 'test';
  const auftragFilter = { _id: JSON.stringify([vereinId, auftragId]), vereinId };
  await db.collection('artikel').insertOne({ _id: artikel, vereinId, istVereinskleidung: true, hatGroessen, menge: 12, einzelwert: 30 });
  if (hatGroessen) await db.collection('artikelvarianten').insertOne({ vereinId, artikelId, groesseId, menge: 12 });
  await db.collection('vereinskleider_preise').insertOne({ _id: preisId, vereinId, artikelId, groesseId, preistyp: 'fix', druckkosten: 5, verkaufspreis: 85 });
  await db.collection<{_id:string; vereinId:string; status:string; auftrag:{suche:{artikelId:string; groesseId:string|null; neu:number; grund:string}}}>('vereinskleider_preiskorrekturauftraege').insertOne({ ...auftragFilter, status: 'gebucht', auftrag: { suche: { artikelId, groesseId, neu: 75, grund: 'Test' } } });
  const body = { auftragId, bestaetigt: true, preise: [{ preisId: preisId.toHexString(), bisher: 85 }] };
  const call = (patch = {}, rolle = 'admin', v = vereinId) => POST({ locals: { benutzer: { id: 'test', vereinId: v, rolle } }, request: new Request('http://localhost/api/test', { method: 'POST', body: JSON.stringify({ ...body, ...patch }) }) } as never);
  const preis = () => db.collection('vereinskleider_preise').findOne({ _id: preisId });
  return { vereinId, fremd, artikel, artikelId, groesseId, preisId, auftragFilter, body, call, preis };
}
describe('Zukunftspreise (#206)', () => {
  it.each([true,false])('ändert ausschliesslich bestätigte Verkaufspreise (Grössen: %s)', async hatGroessen => {
    const f = await fixture(hatGroessen);
    expect((await f.call()).status).toBe(200);
    expect(await f.preis()).toMatchObject({ verkaufspreis: 75, druckkosten: 5, preistyp: 'fix' });
    expect(await db.collection('artikel').findOne({ _id: f.artikel })).toMatchObject({ menge: 12, einzelwert: 30 });
    expect(await (await f.call()).json()).toMatchObject({ wiederholung: true, anzahl: 1 });
    expect((await f.call({ preise: [{ preisId: f.preisId.toHexString(), bisher: 75 }] })).status).toBe(409);
    expect(await db.collection<{_id:string; vereinId:string; status:string; auftrag:{suche:{artikelId:string; groesseId:string|null; neu:number; grund:string}}}>('vereinskleider_preiskorrekturauftraege').findOne(f.auftragFilter)).toMatchObject({ zukunftspreise: { neu: 75, benutzerId: 'test', preise: f.body.preise } });
  });
  it('verweigert fehlende Bestätigung, Rechte und fremde Aufträge', async () => {
    const f = await fixture();
    expect((await f.call({ bestaetigt: false })).status).toBe(400);
    expect((await f.call({}, 'mitglied')).status).toBe(403);
    expect((await f.call({}, 'admin', f.fremd)).status).toBe(404);
    expect((await f.call({ auftragId: 'fehlt' })).status).toBe(404);
    expect(await f.preis()).toMatchObject({ verkaufspreis: 85 });
  });
  it('rollt alle Änderungen bei einer ungültigen zweiten Preis-ID zurück', async () => {
    const f = await fixture();
    expect((await f.call({ preise: [...f.body.preise, { preisId: new ObjectId().toHexString(), bisher: 85 }] })).status).toBe(409);
    expect(await f.preis()).toMatchObject({ verkaufspreis: 85 });
  });
  it.each(['preis','offen','typ','groesse','variante','artikel'])('sperrt veränderte Grundlage: %s', async fall => {
    const f = await fixture();
    const filter = { _id: f.preisId };
    if (fall === 'preis') await db.collection('vereinskleider_preise').updateOne(filter, { $set: { verkaufspreis: 90 } });
    if (fall === 'offen') await db.collection('vereinskleider_preise').updateOne(filter, { $set: { preisOffen: true } });
    if (fall === 'typ') await db.collection('vereinskleider_preise').updateOne(filter, { $set: { preistyp: 'unbekannt' } });
    if (fall === 'groesse') await db.collection('vereinskleider_preise').updateOne(filter, { $set: { groesseId: null } });
    if (fall === 'variante') await db.collection('artikelvarianten').updateOne({ vereinId: f.vereinId }, { $set: { aktiv: false } });
    if (fall === 'artikel') await db.collection('artikel').updateOne({ _id: f.artikel }, { $set: { archiviert: true } });
    expect((await f.call()).status).toBe(409);
  });
  it('verweigert eine Grössenreferenz bei einem Artikel ohne Grössen', async () => {
    const f = await fixture(false);
    await db.collection('vereinskleider_preise').updateOne({ _id: f.preisId }, { $set: { groesseId: new ObjectId().toHexString() } });
    expect((await f.call()).status).toBe(409);
  });
  it('verweigert Buchung ohne Transaktion', async () => {
    const f = await fixture();
    const session = client.startSession();
    try { await expect(aktualisiereZukunftspreise(db, session, f.vereinId, 'test', validiereZukunftspreis(f.body))).rejects.toThrow('Ungültiger Buchungskontext.'); }
    finally { await session.endSession(); }
  });
  it('validiert Eingaben und doppelte IDs', () => {
    const p = { preisId: new ObjectId().toHexString(), bisher: 85 };
    const b = { auftragId: 'test', bestaetigt: true, preise: [p] };
    for (const d of [null, {}, {...b, auftragId: 1}, {...b, auftragId: ' '}, {...b, auftragId: 'x'.repeat(129)}, {...b, preise: null}, {...b, preise: []}, {...b, preise: Array(501).fill(p)}, {...b, preise: [null]}, {...b, preise: [{...p, preisId: 1}]}, {...b, preise: [{...p, preisId: 'x'}]}, {...b, preise: [p,p]}, ...[-1, 0.001, Infinity, '85'].map(bisher => ({...b, preise: [{...p,bisher}]}))]) expect(() => validiereZukunftspreis(d)).toThrow();
    expect(validiereZukunftspreis(b)).toMatchObject({ preise: [p] });
  });
});
