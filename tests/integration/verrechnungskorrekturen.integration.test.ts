import { afterEach, describe, expect, it } from 'vitest';
import { ObjectId } from 'mongodb';
import { randomUUID } from 'node:crypto';
import { db } from '../../src/lib/server/mongodb';
import { POST as rabatt } from '../../src/routes/api/vereinskleider/verrechnung/[id]/rabattkorrektur/+server';
import { POST as zahlung } from '../../src/routes/api/vereinskleider/verrechnung/[id]/zahlungskorrektur/+server';

const vereine: string[] = [];
const names = ['vereinskleider_rechnungen', 'vereinskleider_verkaeufe', 'vereinskleider_gutschriften', 'artikel', 'lagerbewegungen'];
const rechnungen = db.collection(names[0]);
const verkaeufe = db.collection(names[1]);
const gutschriften = db.collection(names[2]);
const original = { betrag: 226, zahlungsart: 'twint', datum: new Date('2026-12-01T12:00:00Z') };

async function fixture() {
  if (db.databaseName !== 'clubmatiq_test') throw new Error('Nur Testdatenbank erlaubt');
  const vereinId = new ObjectId().toHexString();
  vereine.push(vereinId);
  const id = new ObjectId(), verkauf = new ObjectId(), artikel = new ObjectId();
  const benutzer = { id: new ObjectId().toHexString(), vereinId, rolle: 'admin' };
  const filter = { _id: id, vereinId };
  await verkaeufe.insertOne({ _id: verkauf, vereinId });
  await db.collection('artikel').insertOne({ _id: artikel, vereinId, name: 'Testshirt', menge: 5 });
  await rechnungen.insertOne({ ...filter, verkaufId: verkauf.toHexString(), rechnungsnummer: id.toHexString(),
    status: 'bezahlt', gesamtbetrag: 226, bezahltBetrag: 226, gutgeschriebenBetrag: 0,
    positionen: [{ artikelId: artikel.toHexString(), menge: 1, positionsbetrag: 226 }], zahlungen: [original] });
  const ctx = (body: unknown, user = benutzer) => ({
    locals: { benutzer: user }, params: { id: id.toHexString() },
    request: new Request('http://localhost/api/test', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  }) as never;
  const rb = { betrag: 136, grund: 'Pilotkorrektur', korrekturId: randomUUID() };
  const zb = { betrag: 90, grund: 'Tatsächlicher Eingang', korrekturId: randomUUID(), index: 0, original, datum: '2026-12-01', zahlungsart: 'twint' };
  return { vereinId, filter, verkauf, artikel, benutzer, ctx, rb, zb };
}
afterEach(async () => {
  for (const vereinId of vereine.splice(0)) {
    for (const name of names) await db.collection(name).deleteMany({ vereinId });
  }
});
describe('Verrechnungskorrekturen mit echter MongoDB (#165 #166)', () => {
  it.each([true, false])('Pilotfall in beiden Reihenfolgen (Rabatt zuerst: %s)', async rabattZuerst => {
    const f = await fixture();
    const vorher = await rechnungen.findOne(f.filter);
    const lager = await db.collection('artikel').findOne({ _id: f.artikel });
    if (rabattZuerst) {
      expect((await rabatt(f.ctx(f.rb))).status).toBe(201);
      expect((await zahlung(f.ctx(f.zb))).status).toBe(200);
    } else {
      expect((await zahlung(f.ctx(f.zb))).status).toBe(200);
      expect((await rabatt(f.ctx(f.rb))).status).toBe(201);
    }
    const r = await rechnungen.findOne(f.filter);
    expect(r).toMatchObject({ gesamtbetrag: 226, bezahltBetrag: 90, gutgeschriebenBetrag: 136, status: 'bezahlt', rueckerstattungOffen: 0 });
    expect(r?.positionen).toEqual(vorher?.positionen);
    expect(r?.zahlungen).toEqual([expect.objectContaining({ ...original, korrigiert: true }), expect.objectContaining({ betrag: 90 })]);
    expect(r?.zahlungskorrekturen).toEqual([expect.objectContaining({ original, gegenbuchung: -226, grund: f.zb.grund, erstelltVon: f.benutzer.id })]);
    const credits = await gutschriften.find({ vereinId: f.vereinId }).toArray();
    expect(credits).toEqual([expect.objectContaining({ typ: 'rabattkorrektur', betrag: 136, nettoNachher: 90, grund: f.rb.grund, erstelltVon: f.benutzer.id })]);
    expect(await db.collection('artikel').findOne({ _id: f.artikel })).toEqual(lager);
    expect(await db.collection('lagerbewegungen').countDocuments({ vereinId: f.vereinId })).toBe(0);
  });
  it('verhindert parallele doppelte Rabattkorrektur', async () => {
    const f = await fixture();
    const results = await Promise.all([rabatt(f.ctx(f.rb)), rabatt(f.ctx(f.rb))]);
    expect(results.map(r => r.status).sort()).toEqual([201, 409]);
    expect(await gutschriften.countDocuments({ vereinId: f.vereinId })).toBe(1);
    expect((await rechnungen.findOne(f.filter))?.gutgeschriebenBetrag).toBe(136);
    expect((await verkaeufe.findOne({ _id: f.verkauf }))?.rabattkorrekturVersion).toBe(1);
  });
  it('verhindert parallele Korrektur derselben Originalzahlung', async () => {
    const f = await fixture();
    const results = await Promise.all([zahlung(f.ctx(f.zb)), zahlung(f.ctx({ ...f.zb, korrekturId: randomUUID() }))]);
    expect(results.map(r => r.status).sort()).toEqual([200, 409]);
    const r = await rechnungen.findOne(f.filter);
    expect(r?.zahlungskorrekturen).toHaveLength(1);
    expect(r?.bezahltBetrag).toBe(90);
  });
  it('rollt Verkaufsänderung bei überhöhtem Rabatt zurück', async () => {
    const f = await fixture();
    const sale = await verkaeufe.findOne({ _id: f.verkauf });
    const invoice = await rechnungen.findOne(f.filter);
    expect((await rabatt(f.ctx({ ...f.rb, betrag: 227 }))).status).toBe(409);
    expect(await verkaeufe.findOne({ _id: f.verkauf })).toEqual(sale);
    expect(await rechnungen.findOne(f.filter)).toEqual(invoice);
    expect(await gutschriften.countDocuments({ vereinId: f.vereinId })).toBe(0);
  });
  it('verweigert fremde Mandanten und unberechtigte Benutzer', async () => {
    const f = await fixture();
    const vorher = await rechnungen.findOne(f.filter);
    const fremd = { ...f.benutzer, vereinId: new ObjectId().toHexString() };
    const mitglied = { ...f.benutzer, rolle: 'mitglied' };
    expect((await rabatt(f.ctx(f.rb, fremd))).status).toBe(404);
    expect((await zahlung(f.ctx(f.zb, fremd))).status).toBe(404);
    expect((await rabatt(f.ctx(f.rb, mitglied))).status).toBe(403);
    expect((await zahlung(f.ctx(f.zb, mitglied))).status).toBe(403);
    expect(await rechnungen.findOne(f.filter)).toEqual(vorher);
    expect(await gutschriften.countDocuments({ vereinId: f.vereinId })).toBe(0);
  });
});
