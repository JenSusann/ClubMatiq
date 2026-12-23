import { afterEach, describe, expect, it } from 'vitest';
import { ObjectId } from 'mongodb';
import { db } from '../../../../src/lib/server/mongodb';
import { PATCH } from '../../../../src/routes/api/vereinskleider/sammelbestellungen/[id]/+server';

const vereine: string[] = [];
const collections = ['artikel', 'artikelvarianten', 'vereinskleider_sammelbestellungen', 'vereinskleider_verkaeufe', 'lagerbewegungen'];
afterEach(async () => {
  if (db.databaseName !== 'clubmatiq_test') throw new Error('Nur Testdatenbank erlaubt');
  for (const vereinId of vereine.splice(0)) for (const c of collections) await db.collection(c).deleteMany({ vereinId });
});

async function fixture(bestand: unknown = 2, mitGroesse = false, variantenBestand: unknown = 2) {
  if (db.databaseName !== 'clubmatiq_test') throw new Error('Nur Testdatenbank erlaubt');
  const vereinId = new ObjectId().toHexString();
  vereine.push(vereinId);
  const artikelId = new ObjectId(), bestellId = new ObjectId(), varianteId = new ObjectId();
  const groesseId = mitGroesse ? new ObjectId().toHexString() : null;
  await db.collection('artikel').insertOne({ _id: artikelId, vereinId, name: 'Testshirt', hatGroessen: mitGroesse, menge: bestand });
  if (mitGroesse) await db.collection('artikelvarianten').insertOne({ _id: varianteId, vereinId, artikelId: String(artikelId), groesseId, aktiv: true, menge: variantenBestand });
  await db.collection('vereinskleider_sammelbestellungen').insertOne({
    _id: bestellId, vereinId, status: 'bestellt', positionen: [{ artikelId: String(artikelId), groesseId, artikelname: 'Testshirt', menge: 2, geliefertMenge: 0 }]
  });
  const empfangen = (menge = 2, uppercase = false) => {
    const id = (wert: string) => uppercase ? wert.toUpperCase() : wert;
    return PATCH({ params: { id: id(String(bestellId)) }, locals: { benutzer: { id: String(new ObjectId()), vereinId, rolle: 'admin' } },
      request: new Request('http://localhost/', { method: 'PATCH', body: JSON.stringify({ aktion: 'wareneingang', positionen: [{ artikelId: id(String(artikelId)), groesseId: groesseId === null ? null : id(groesseId), menge }] }) }) } as never);
  };
  const artikel = () => db.collection('artikel').findOne({ _id: artikelId, vereinId });
  const variante = () => db.collection('artikelvarianten').findOne({ _id: varianteId, vereinId });
  const bestellung = () => db.collection('vereinskleider_sammelbestellungen').findOne({ _id: bestellId, vereinId });
  const journal = () => db.collection('lagerbewegungen').find({ vereinId }).toArray();
  return { vereinId, artikelId, bestellId, groesseId, varianteId, empfangen, artikel, variante, bestellung, journal };
}

describe('Wareneingang und Datenintegrität mit MongoDB', () => {
  it.each([-1, 1.5, '5', null, [], Number.MAX_SAFE_INTEGER].map(wert => [wert] as const))('verweigert ungültigen bzw. überlaufenden Hauptbestand %j', async bestand => {
    const f = await fixture(bestand);
    expect((await f.empfangen()).status).toBe(409);
    expect((await f.artikel())?.menge).toEqual(bestand);
    expect(await f.bestellung()).toMatchObject({ status: 'bestellt', positionen: [{ geliefertMenge: 0 }] });
    expect(await f.journal()).toEqual([]);
  });

  it('erlaubt den sicheren Grenzbestand und kanonisiert die Journalreferenz', async () => {
    const f = await fixture(Number.MAX_SAFE_INTEGER - 2);
    expect((await f.empfangen(2, true)).status).toBe(200);
    expect((await f.artikel())?.menge).toBe(Number.MAX_SAFE_INTEGER);
    expect(await f.bestellung()).toMatchObject({ status: 'geliefert', positionen: [{ geliefertMenge: 2 }] });
    expect(await f.journal()).toMatchObject([{ artikelId: String(f.artikelId), referenzId: String(f.bestellId), mengeDelta: 2 }]);
  });

  it('rollt Variantenbuchung zurück, wenn der Gesamtbestand überläuft', async () => {
    const f = await fixture(Number.MAX_SAFE_INTEGER, true, 2);
    expect((await f.empfangen()).status).toBe(409);
    expect((await f.artikel())?.menge).toBe(Number.MAX_SAFE_INTEGER);
    expect((await f.variante())?.menge).toBe(2);
    expect(await f.bestellung()).toMatchObject({ status: 'bestellt', positionen: [{ geliefertMenge: 0 }] });
    expect(await f.journal()).toEqual([]);
  });

  it('verweigert Überlauf auch direkt in der Variante', async () => {
    const f = await fixture(2, true, Number.MAX_SAFE_INTEGER);
    expect((await f.empfangen()).status).toBe(409);
    expect((await f.artikel())?.menge).toBe(2);
    expect((await f.variante())?.menge).toBe(Number.MAX_SAFE_INTEGER);
    expect(await f.journal()).toEqual([]);
  });

  it('überspringt stornierte Positionen und reserviert nur neue Ware für offene Positionen', async () => {
    const f = await fixture(2, true, 2);
    const id = String(f.artikelId), groesseId = f.groesseId;
    const basis = { artikelId: id, groesseId, verkaufsart: 'bestellung' };
    const { insertedId } = await db.collection('vereinskleider_verkaeufe').insertOne({
      vereinId: f.vereinId, erstelltAm: new Date(),
      positionen: [
        { ...basis, menge: 0, uebergebenMenge: 0, reserviertMenge: 0 },
        { ...basis, artikelId: id.toUpperCase(), groesseId: groesseId!.toUpperCase(), menge: 5, reserviertMenge: null }
      ]
    });
    const response = await f.empfangen(2, true);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: 'geliefert', zuordnungen: [{ vorgangId: String(insertedId), positionsIndex: 1, artikelId: id, groesseId, menge: 2 }] });
    expect((await f.artikel())?.menge).toBe(4);
    expect((await f.variante())?.menge).toBe(4);
    expect(await db.collection('vereinskleider_verkaeufe').findOne({ _id: insertedId })).toMatchObject({ positionen: [{ reserviertMenge: 0 }, { reserviertMenge: 2 }] });
  });

  it('rollt Bestandsbuchung und Journal zurück, wenn die Reservierungssumme überläuft', async () => {
    const f = await fixture();
    const basis = { artikelId: String(f.artikelId), groesseId: null, verkaufsart: 'bestellung' };
    await db.collection('vereinskleider_verkaeufe').insertOne({
      vereinId: f.vereinId, positionen: [
        { ...basis, menge: Number.MAX_SAFE_INTEGER, reserviertMenge: Number.MAX_SAFE_INTEGER },
        { ...basis, menge: 1, reserviertMenge: 1 }
      ]
    });
    expect((await f.empfangen()).status).toBe(409);
    expect((await f.artikel())?.menge).toBe(2);
    expect(await f.bestellung()).toMatchObject({ status: 'bestellt', positionen: [{ geliefertMenge: 0 }] });
    expect(await f.journal()).toEqual([]);
  });

  it('verbucht zwei konkurrierende vollständige Lieferanfragen nur einmal', async () => {
    const f = await fixture();
    const antworten = await Promise.all([f.empfangen(), f.empfangen()]);
    expect(antworten.map(r => r.status).sort()).toEqual([200, 409]);
    expect((await f.artikel())?.menge).toBe(4);
    expect(await f.bestellung()).toMatchObject({ status: 'geliefert', positionen: [{ geliefertMenge: 2 }] });
    expect(await f.journal()).toHaveLength(1);
  });
});
