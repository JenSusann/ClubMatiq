import { afterEach, describe, expect, it } from 'vitest';
import { ObjectId } from 'mongodb';
import { db } from '../../../src/lib/server/mongodb';
import { POST as kundenBestellen } from '../../../src/routes/api/vereinskleider/+server';
import { POST as lieferantenBestellen } from '../../../src/routes/api/vereinskleider/sammelbestellungen/+server';
import { PATCH as archivieren } from '../../../src/routes/api/artikel/[id]/archiv/+server';
import { PATCH as bearbeiten, DELETE as loeschen } from '../../../src/routes/api/artikel/[id]/+server';

const vereine: ObjectId[] = [];
const collections = ['artikel', 'artikelvarianten', 'lieferanten', 'vereinskleider_preise',
  'vereinskleider_verkaeufe', 'vereinskleider_sammelbestellungen', 'lagerbewegungen', 'ausleihen', 'kategorien', 'lagerorte', 'groessen'];

async function fixture(mitGroessen = false) {
  if (db.databaseName !== 'clubmatiq_test') throw new Error('Nur Testdatenbank erlaubt');
  const verein = new ObjectId(), artikel = new ObjectId(), lieferant = new ObjectId();
  vereine.push(verein);
  const vereinId = verein.toHexString(), artikelId = artikel.toHexString();
  const benutzer = { id: new ObjectId().toHexString(), vereinId, rolle: 'admin' };
  const kategorie = new ObjectId(), lagerort = new ObjectId(), g1 = new ObjectId(), g2 = new ObjectId();
  const kategorieId = kategorie.toHexString(), lagerortId = lagerort.toHexString();
  const groesseId = g1.toHexString(), behalten = g2.toHexString();
  await db.collection('kategorien').insertOne({ _id: kategorie, vereinId, name: 'Paralleltest' });
  await db.collection('lagerorte').insertOne({ _id: lagerort, vereinId, name: 'Paralleltest' });
  await db.collection('vereine').insertOne({ _id: verein, name: 'Paralleltest' });
  await db.collection('lieferanten').insertOne({ _id: lieferant, vereinId, name: 'Testlieferant' });
  await db.collection('artikel').insertOne({
    _id: artikel, vereinId, name: 'Testshirt', hatGroessen: mitGroessen, istVereinskleidung: true,
    kategorieId, lagerortId, menge: 5, einzelwert: 0, mindestbestand: 0, lieferantId: lieferant.toHexString()
  });
  await db.collection('vereinskleider_preise').insertOne({
    vereinId, artikelId, groesseId: mitGroessen ? groesseId : null, preistyp: 'fix', verkaufspreis: 20
  });
  if (mitGroessen) {
    await db.collection('groessen').insertMany([{ _id: g1, vereinId, name: 'S' }, { _id: g2, vereinId, name: 'M' }]);
    await db.collection('artikelvarianten').insertMany([{ vereinId, artikelId, groesseId, menge: 0, aktiv: true },
      { vereinId, artikelId, groesseId: behalten, menge: 5, aktiv: true }]);
  }
  const ctx = (method: string, data?: unknown) => ({
    params: { id: artikelId }, locals: { benutzer },
    request: new Request('http://localhost/api/test', {
      method, ...(data === undefined ? {} : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) })
    })
  }) as never;
  const aenderung = (menge = 5, entfernen = true) => ({
    name: 'Testshirt', kategorieId, lagerortId, hatGroessen: mitGroessen, menge, einzelwert: 0, mindestbestand: 0,
    ...(mitGroessen ? { varianten: [
      ...(!entfernen ? [{ groesseId, menge: 0, einzelwert: 0, mindestbestand: 0 }] : []),
      { groesseId: behalten, menge, einzelwert: 0, mindestbestand: 0 }
    ] } : {})
  });
  return { vereinId, artikel, artikelId, ctx, groesseId, behalten, aenderung };
}

afterEach(async () => {
  for (const verein of vereine.splice(0)) {
    for (const name of collections) await db.collection(name).deleteMany({ vereinId: verein.toHexString() });
    await db.collection('vereine').deleteOne({ _id: verein });
  }
});

describe('Artikelreferenzen mit echten MongoDB-Transaktionen', () => {
  it.each([
    ['kunde', 'archivieren'], ['kunde', 'loeschen'],
    ['lieferant', 'archivieren'], ['lieferant', 'loeschen']
  ])('%s-Bestellung konkurriert mit Artikelaktion %s', async (typ, aktion) => {
    const { vereinId, artikel, artikelId, ctx } = await fixture();
    const positionen = [{ artikelId, groesseId: null, menge: 2 }];
    const [bestellung, artikelaktion] = await Promise.all([
      typ === 'kunde'
        ? kundenBestellen(ctx('POST', { verkaufsart: 'bestellung', kaeufer: 'Testperson',
          zahlungsart: 'rechnung', zahlungErhalten: false, riegen: ['Aktive'], positionen }))
        : lieferantenBestellen(ctx('POST', { positionen })),
      aktion === 'archivieren' ? archivieren(ctx('PATCH', { archiviert: true })) : loeschen(ctx('DELETE'))
    ]);
    const sammlung = typ === 'kunde' ? 'vereinskleider_verkaeufe' : 'vereinskleider_sammelbestellungen';
    const anzahl = await db.collection(sammlung).countDocuments({ vereinId, 'positionen.artikelId': artikelId });
    const aktuell = await db.collection('artikel').findOne({ _id: artikel, vereinId });
    expect([bestellung.status === 201, artikelaktion.status === 200].filter(Boolean)).toHaveLength(1);
    if (bestellung.status === 201) {
      expect(artikelaktion.status).toBe(409);
      expect(anzahl).toBe(1);
      expect(aktuell?.archiviert).not.toBe(true);
      expect(aktuell?.menge).toBe(5);
    } else {
      expect([404, 409]).toContain(bestellung.status);
      expect(anzahl).toBe(0);
      if (aktion === 'archivieren') {
        expect(aktuell?.archiviert).toBe(true);
        expect(aktuell?.menge).toBe(5);
      } else {
        expect(aktuell).toBeNull();
      }
    }
    expect(await db.collection('lagerbewegungen').countDocuments({ vereinId, art: 'verkauf' })).toBe(0);
  }, 30000);
});

describe('Variantenreferenzen und reservierte Bestände', () => {
  it.each(['kunde', 'lieferant', 'ausleihe'])('offene %s-Referenz verhindert Variantenentfernung, erledigte Referenz erlaubt sie', async typ => {
    const { vereinId, artikelId, groesseId, ctx, aenderung } = await fixture(true);
    // Historische Schreibweise muss ebenfalls gesperrt werden.
    const position = { artikelId: artikelId.toUpperCase(), groesseId: groesseId.toUpperCase(), menge: 2 };
    const sammlung = typ === 'kunde' ? 'vereinskleider_verkaeufe' : typ === 'lieferant' ? 'vereinskleider_sammelbestellungen' : 'ausleihen';
    const ref = await db.collection(sammlung).insertOne(typ === 'kunde'
      ? { vereinId, positionen: [{ ...position, verkaufsart: 'bestellung', uebergebenMenge: 0 }] }
      : typ === 'lieferant' ? { vereinId, status: 'entwurf', positionen: [position] }
      : { vereinId, ...position, rueckgaben: [] });
    const variante = () => db.collection('artikelvarianten').findOne({ vereinId, artikelId, groesseId });
    expect((await bearbeiten(ctx('PATCH', aenderung()))).status).toBe(409);
    expect((await variante())?.aktiv).toBe(true);
    expect(await db.collection('lagerbewegungen').countDocuments({ vereinId })).toBe(0);
    await db.collection(sammlung).updateOne({ _id: ref.insertedId, vereinId }, { $set: typ === 'kunde'
      ? { 'positionen.0.uebergebenMenge': 2 } : typ === 'lieferant' ? { status: 'geliefert' } : { rueckgaben: [{ menge: 2 }] } });
    expect((await bearbeiten(ctx('PATCH', aenderung()))).status).toBe(200);
    expect((await variante())?.aktiv).toBe(false);
  }, 30000);

  it.each(['kunde', 'lieferant'])('%s-Bestellung und Variantenentfernung können nicht beide erfolgreich sein', async typ => {
    const { vereinId, artikelId, groesseId, ctx, aenderung } = await fixture(true);
    const positionen = [{ artikelId, groesseId, menge: 1 }];
    const [bestellung, bearbeitung] = await Promise.all([
      typ === 'kunde'
        ? kundenBestellen(ctx('POST', { verkaufsart: 'bestellung', kaeufer: 'Testperson',
          zahlungsart: 'rechnung', zahlungErhalten: false, riegen: ['Aktive'], positionen }))
        : lieferantenBestellen(ctx('POST', { positionen })),
      bearbeiten(ctx('PATCH', aenderung()))
    ]);
    expect([bestellung.status === 201, bearbeitung.status === 200].filter(Boolean)).toHaveLength(1);
    const variante = await db.collection('artikelvarianten').findOne({ vereinId, artikelId, groesseId });
    if (bestellung.status === 201) {
      expect(bearbeitung.status).toBe(409);
      expect(variante?.aktiv).toBe(true);
    } else {
      expect([400, 409]).toContain(bestellung.status);
      expect(variante?.aktiv).toBe(false);
    }
  }, 30000);

  it.each([false, true])('Bestandskorrektur respektiert summierte Reservierungen (Varianten: %s)', async mitGroessen => {
    const { vereinId, artikel, artikelId, behalten, ctx, aenderung } = await fixture(mitGroessen);
    const groesseId = mitGroessen ? behalten : null;
    const position = { artikelId, groesseId, verkaufsart: 'bestellung', menge: 3, uebergebenMenge: 0, reserviertMenge: 2 };
    await db.collection('vereinskleider_verkaeufe').insertMany([
      { vereinId, positionen: [position] }, { vereinId, positionen: [position] }
    ]);
    const fremderVerein = new ObjectId();
    vereine.push(fremderVerein);
    const fremd = fremderVerein.toHexString();
    await db.collection('vereinskleider_verkaeufe').insertOne({ vereinId: fremd, positionen: [position] });
    expect((await bearbeiten(ctx('PATCH', aenderung(3, false)))).status).toBe(409);
    expect((await db.collection('artikel').findOne({ _id: artikel, vereinId }))?.menge).toBe(5);
    expect(await db.collection('lagerbewegungen').countDocuments({ vereinId })).toBe(0);
    // Die physischen Reservierungen, nicht fremde Bestellungen, bilden die Untergrenze.
    expect((await bearbeiten(ctx('PATCH', aenderung(4, false)))).status).toBe(200);
    expect((await db.collection('artikel').findOne({ _id: artikel, vereinId }))?.menge).toBe(4);
    expect(await db.collection('lagerbewegungen').countDocuments({ vereinId, mengeDelta: -1 })).toBe(1);
  }, 30000);
});
