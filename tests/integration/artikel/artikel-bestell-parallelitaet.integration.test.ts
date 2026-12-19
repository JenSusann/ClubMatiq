import { afterEach, describe, expect, it } from 'vitest';
import { ObjectId } from 'mongodb';
import { db } from '../../../src/lib/server/mongodb';
import { POST as kundenBestellen } from '../../../src/routes/api/vereinskleider/+server';
import { POST as lieferantenBestellen } from '../../../src/routes/api/vereinskleider/sammelbestellungen/+server';
import { PATCH as archivieren } from '../../../src/routes/api/artikel/[id]/archiv/+server';
import { DELETE as loeschen } from '../../../src/routes/api/artikel/[id]/+server';

const vereine: ObjectId[] = [];
const collections = ['artikel', 'artikelvarianten', 'lieferanten', 'vereinskleider_preise',
  'vereinskleider_verkaeufe', 'vereinskleider_sammelbestellungen', 'lagerbewegungen'];

async function fixture() {
  if (db.databaseName !== 'clubmatiq_test') throw new Error('Nur Testdatenbank erlaubt');
  const verein = new ObjectId(), artikel = new ObjectId(), lieferant = new ObjectId();
  vereine.push(verein);
  const vereinId = verein.toHexString(), artikelId = artikel.toHexString();
  const benutzer = { id: new ObjectId().toHexString(), vereinId, rolle: 'admin' };
  await db.collection('vereine').insertOne({ _id: verein, name: 'Paralleltest' });
  await db.collection('lieferanten').insertOne({ _id: lieferant, vereinId, name: 'Testlieferant' });
  await db.collection('artikel').insertOne({
    _id: artikel, vereinId, name: 'Testshirt', hatGroessen: false, istVereinskleidung: true,
    menge: 5, einzelwert: 0, mindestbestand: 0, lieferantId: lieferant.toHexString()
  });
  await db.collection('vereinskleider_preise').insertOne({
    vereinId, artikelId, groesseId: null, preistyp: 'fix', verkaufspreis: 20
  });
  const ctx = (method: string, data?: unknown) => ({
    params: { id: artikelId }, locals: { benutzer },
    request: new Request('http://localhost/api/test', {
      method, ...(data === undefined ? {} : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) })
    })
  }) as never;
  return { vereinId, artikel, artikelId, ctx };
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
