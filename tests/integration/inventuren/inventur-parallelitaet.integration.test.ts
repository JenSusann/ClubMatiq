import { afterEach, describe, expect, it } from 'vitest';
import { ObjectId } from 'mongodb';
import { db } from '../../../src/lib/server/mongodb';
import { POST } from '../../../src/routes/api/inventuren/+server';
import { PATCH as zaehlen, DELETE as loeschen } from '../../../src/routes/api/inventuren/[id]/+server';
import { GET as artikelLesen, PATCH as artikelBearbeiten, DELETE as artikelLoeschen } from '../../../src/routes/api/artikel/[id]/+server';

import { POST as schadenMelden } from '../../../src/routes/api/meldungen/+server';

const vereine: string[] = [];
const collections = ['inventuren', 'inventurpositionen', 'artikel', 'artikelvarianten', 'kategorien', 'lagerorte', 'groessen', 'lagerbewegungen', 'schadensmeldungen', 'vereinskleider_sammelbestellungen', 'vereinskleider_verkaeufe', 'ausleihen'];
function fixture() {
  if (db.databaseName !== 'clubmatiq_test') throw new Error('Nur Testdatenbank erlaubt');
  const vereinId = new ObjectId().toHexString();
  vereine.push(vereinId);
  const benutzer = { id: new ObjectId().toHexString(), vereinId, rolle: 'admin' };
  const ctx = (method: string, id: string, data?: unknown) => ({
    params: { id }, locals: { benutzer },
    request: new Request('http://localhost/api/test', {
      method, ...(data === undefined ? {} : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) })
    })
  }) as never;
  return { vereinId, ctx };
}
afterEach(async () => {
  for (const vereinId of vereine.splice(0)) {
    for (const name of collections) await db.collection(name).deleteMany({ vereinId });
  }
});
async function inventur(vereinId: string, gezaehlt = false) {
  const id = new ObjectId(), position = new ObjectId();
  await db.collection('inventuren').insertOne({ _id: id, vereinId, status: 'offen', version: 0 });
  await db.collection('inventurpositionen').insertOne({
    _id: position, vereinId, inventurId: id.toHexString(), sollBestand: 0,
    istBestand: gezaehlt ? 0 : null, kontrolliertAm: gezaehlt ? new Date() : null
  });
  return { id, position };
}
describe('Inventurtransaktionen mit echter MongoDB', () => {
  it('Zählen und Löschen können nicht beide erfolgreich sein', async () => {
    const { vereinId, ctx } = fixture();
    for (let i = 0; i < 5; i++) {
      const { id, position } = await inventur(vereinId);
      const [a, b] = await Promise.all([
        zaehlen(ctx('PATCH', id.toHexString(), { positionId: position.toHexString(), istBestand: 0 })),
        loeschen(ctx('DELETE', id.toHexString()))
      ]);
      expect([a.status, b.status].filter(s => s === 200)).toHaveLength(1);
      const kopf = await db.collection('inventuren').findOne({ _id: id, vereinId });
      const pos = await db.collection('inventurpositionen').findOne({ _id: position, vereinId });
      if (a.status === 200) {
        expect(b.status).toBe(409);
        expect(kopf?.zaehlungBegonnen).toBe(true);
        expect(pos?.istBestand).toBe(0);
      } else {
        expect(a.status).toBe(409);
        expect(kopf).toBeNull();
        expect(pos).toBeNull();
      }
    }
  }, 30000);
  it('rollt bereits ausgeführte Kopflöschung bei gezählter Altposition zurück', async () => {
    const { vereinId, ctx } = fixture();
    const { id, position } = await inventur(vereinId, true);
    const vorher = await db.collection('inventuren').findOne({ _id: id, vereinId });
    const posVorher = await db.collection('inventurpositionen').findOne({ _id: position, vereinId });
    expect((await loeschen(ctx('DELETE', id.toHexString()))).status).toBe(409);
    expect(await db.collection('inventuren').findOne({ _id: id, vereinId })).toEqual(vorher);
    expect(await db.collection('inventurpositionen').findOne({ _id: position, vereinId })).toEqual(posVorher);
  });
  it('Inventurerstellung und Variantenentfernung hinterlassen keine inaktive Snapshotgrösse', async () => {
    const { vereinId, ctx } = fixture();
    const artikel = new ObjectId(), kategorie = new ObjectId(), lagerort = new ObjectId();
    const behalten = new ObjectId(), entfernen = new ObjectId();
    const artikelId = artikel.toHexString(), kategorieId = kategorie.toHexString(), lagerortId = lagerort.toHexString();
    await db.collection('kategorien').insertOne({ _id: kategorie, vereinId, name: 'Test' });
    await db.collection('lagerorte').insertOne({ _id: lagerort, vereinId, name: 'Test' });
    await db.collection('groessen').insertMany([behalten, entfernen].map(_id => ({ _id, vereinId, name: _id.toHexString() })));
    await db.collection('artikel').insertOne({ _id: artikel, vereinId, name: 'Testshirt', kategorieId, lagerortId, hatGroessen: true, menge: 0, einzelwert: 0, mindestbestand: 0 });
    await db.collection('artikelvarianten').insertMany([behalten, entfernen].map(g => ({
      vereinId, artikelId, groesseId: g.toHexString(), menge: 0, einzelwert: 0, mindestbestand: 0, aktiv: true
    })));
    const [a, b] = await Promise.all([
      POST(ctx('POST', '', { name: 'Paralleltest', typ: 'gesamt' })),
      artikelBearbeiten(ctx('PATCH', artikelId, { name: 'Testshirt', kategorieId, lagerortId, hatGroessen: true, einzelwert: 0, mindestbestand: 0, varianten: [{ groesseId: behalten.toHexString(), menge: 0, einzelwert: 0, mindestbestand: 0 }] }))
    ]);
    expect(a.status).toBe(201);
    expect([200, 409]).toContain(b.status);
    const { inventurId } = await a.json();
    const pos = await db.collection('inventurpositionen').find({ vereinId, inventurId }).toArray();
    const variante = await db.collection('artikelvarianten').findOne({ vereinId, artikelId, groesseId: entfernen.toHexString() });
    expect(pos.some(p => p.groesseId === behalten.toHexString())).toBe(true);
    expect(pos.some(p => p.groesseId === entfernen.toHexString())).toBe(b.status === 409);
    expect(variante?.aktiv).toBe(b.status === 409);
  }, 30000);
});

describe('Manuelle Bestandskorrektur mit echter MongoDB', () => {
  it.each([false, true])('schützt veralteten Formularstand (Varianten: %s)', async (hatGroessen) => {
    const { vereinId, ctx } = fixture();
    const artikel = new ObjectId(), kategorie = new ObjectId(), lagerort = new ObjectId();
    const g1 = new ObjectId(), g2 = new ObjectId();
    const artikelId = artikel.toHexString(), kategorieId = kategorie.toHexString(), lagerortId = lagerort.toHexString();
    await db.collection('kategorien').insertOne({ _id: kategorie, vereinId, name: 'Test' });
    await db.collection('lagerorte').insertOne({ _id: lagerort, vereinId, name: 'Test' });
    await db.collection('artikel').insertOne({ _id: artikel, vereinId, name: 'Test', kategorieId, lagerortId, hatGroessen, menge: 10, einzelwert: 0, mindestbestand: 0 });
    const varianten = [g1, g2].map(g => ({ groesseId: g.toHexString(), menge: 5, einzelwert: 0, mindestbestand: 0 }));
    if (hatGroessen) {
      await db.collection('groessen').insertMany([g1, g2].map(_id => ({ _id, vereinId, name: 'Test' })));
      await db.collection('artikelvarianten').insertMany(varianten.map(v => ({ ...v, vereinId, artikelId, aktiv: true })));
    }
    const lesen = async () => (await artikelLesen(ctx('GET', artikelId))).json();
    const alt = await lesen();
    // Simuliert eine bereits abgeschlossene Bestandsbuchung. Bei Varianten bleibt die Gesamtsumme bewusst gleich.
    if (hatGroessen) {
      await db.collection('artikelvarianten').updateOne({ vereinId, artikelId, groesseId: g1.toHexString() }, { $inc: { menge: -2 } });
      await db.collection('artikelvarianten').updateOne({ vereinId, artikelId, groesseId: g2.toHexString() }, { $inc: { menge: 2 } });
    } else {
      await db.collection('artikel').updateOne({ _id: artikel, vereinId }, { $inc: { menge: -2 } });
    }
    const aktuell = await lesen();
    const payload = { name: 'Test', kategorieId, lagerortId, hatGroessen, menge: 10, einzelwert: 0, mindestbestand: 0, varianten };
    expect((await artikelBearbeiten(ctx('PATCH', artikelId, { ...payload, bestandSnapshot: alt.bestandSnapshot }))).status).toBe(409);
    expect((await lesen()).bestandSnapshot).toBe(aktuell.bestandSnapshot);
    expect(await db.collection('lagerbewegungen').countDocuments({ vereinId })).toBe(0);

    const gespeichert = await artikelBearbeiten(ctx('PATCH', artikelId, { ...payload, bestandSnapshot: aktuell.bestandSnapshot }));
    expect(gespeichert.status).toBe(200);
    expect((await gespeichert.json()).bestandSnapshot).toBe((await lesen()).bestandSnapshot);
    expect(await db.collection('lagerbewegungen').countDocuments({ vereinId })).toBe(hatGroessen ? 2 : 1);
  }, 30000);
});

describe('Artikelreferenzen bei paralleler Löschung mit echter MongoDB', () => {
  it.each(['inventur', 'meldung'])('Löschung und neue %s können keine verwaiste Referenz erzeugen', async (typ) => {
    const { vereinId, ctx } = fixture();
    for (let i = 0; i < 3; i++) {
      const id = new ObjectId(), artikelId = id.toHexString();
      await db.collection('artikel').insertOne({ _id: id, vereinId, name: 'Test', hatGroessen: false, menge: 0 });
      const [a, b] = await Promise.all([
        artikelLoeschen(ctx('DELETE', artikelId)),
        typ === 'inventur'
          ? POST(ctx('POST', '', { name: 'Löschschutz', typ: 'gesamt' }))
          : schadenMelden(ctx('POST', '', { artikelId, beschreibung: 'Testschaden' }))
      ]);
      const referenz = await db.collection(typ === 'inventur' ? 'inventurpositionen' : 'schadensmeldungen').findOne({ vereinId, artikelId });
      const artikel = await db.collection('artikel').findOne({ vereinId, _id: id });
      if (b.status === 201) {
        expect(a.status).toBe(409);
        expect(referenz).not.toBeNull();
        expect(artikel).not.toBeNull();
      } else {
        expect([400, 404, 409]).toContain(b.status);
        expect(a.status).toBe(200);
        expect(referenz).toBeNull();
        expect(artikel).toBeNull();
      }
      // Jeder Durchlauf startet ohne Restartikel oder bereits erstellte Referenzen.
      for (const collection of ['inventurpositionen', 'inventuren', 'schadensmeldungen', 'artikel']) {
        await db.collection(collection).deleteMany({ vereinId });
      }
    }
  }, 30000);

  it.each(['inventurpositionen', 'vereinskleider_sammelbestellungen'])('schützt historische Referenz in %s nur im eigenen Mandanten', async (sammlung) => {
    const { vereinId, ctx } = fixture();
    const { vereinId: fremd } = fixture();
    const artikel = new ObjectId(), artikelId = artikel.toHexString();
    await db.collection('artikel').insertOne({ _id: artikel, vereinId, name: 'Test', hatGroessen: false, menge: 2 });
    const referenz = sammlung === 'inventurpositionen' ? { artikelId: artikelId.toUpperCase() } : { positionen: [{ artikelId: artikelId.toUpperCase() }] };
    await db.collection(sammlung).insertOne({ ...referenz, vereinId });
    expect((await artikelLoeschen(ctx('DELETE', artikelId))).status).toBe(409);
    expect(await db.collection('lagerbewegungen').countDocuments({ vereinId })).toBe(0);
    expect((await db.collection('artikel').findOne({ vereinId, _id: artikel }))?.menge).toBe(2);
    await db.collection(sammlung).updateOne({ vereinId }, { $set: { vereinId: fremd } });
    expect((await artikelLoeschen(ctx('DELETE', artikelId))).status).toBe(200);
    expect(await db.collection('lagerbewegungen').countDocuments({ vereinId })).toBe(1);
    expect(await db.collection(sammlung).countDocuments({ vereinId: fremd })).toBe(1);
  });
});
