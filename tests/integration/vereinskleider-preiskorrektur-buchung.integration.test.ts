import { describe, it, expect, afterEach } from 'vitest';
import { ObjectId } from 'mongodb';
import { client, db } from '../../src/lib/server/mongodb';
import { erstellePreisBuchungsplan } from '../../src/lib/server/vereinskleider-preiskorrektur-buchungsplan';
import { buchePreisGutschriften } from '../../src/lib/server/vereinskleider-preiskorrektur-buchung';

const vereine: string[] = [];
const rechnungen = db.collection('vereinskleider_rechnungen');
const credits = db.collection('vereinskleider_gutschriften');
async function fixture() {
  if (db.databaseName !== 'clubmatiq_test') throw new Error('Nur Testdatenbank erlaubt');
  const vereinId = new ObjectId().toHexString(), verkaufId = new ObjectId().toHexString(), id = new ObjectId();
  vereine.push(vereinId);
  const original = { _id: id, vereinId, verkaufId, rechnungsnummer: 'TEST', gesamtbetrag: 85, bezahltBetrag: 85,
    positionen: [{ einzelpreis: 85, menge: 1 }], status: 'bezahlt' };
  await rechnungen.insertOne(original);
  const belegId = id.toHexString();
  const plan = erstellePreisBuchungsplan([{ verkaufId, positionsIndex: 0, nettoDifferenzRappen: 1000,
    belegZuordnungStatus: 'zugeordnet', belegAufteilung: [{ belegId, bisherNettoRappen: 8500, neuNettoRappen: 7500, nettoDifferenzRappen: 1000 }] }],
    [{ belegId, verkaufId, gesamtRappen: 8500, bezahltRappen: 8500, gutgeschriebenRappen: 0, rueckerstattetRappen: 0 }], []);
  const buchen = async (rollback = false) => {
    const session = client.startSession();
    try {
      return await session.withTransaction(async () => {
        const result = await buchePreisGutschriften(db, session, vereinId, 'auftrag', 'test', 'Falscher Preis', plan);
        if (rollback) throw new Error('Testrollback');
        return result;
      });
    } finally { await session.endSession(); }
  };
  return { vereinId, original, buchen };
}
afterEach(async () => {
  if (db.databaseName !== 'clubmatiq_test') throw new Error('Nur Testdatenbank erlaubt');
  for (const vereinId of vereine.splice(0)) {
    await credits.deleteMany({ vereinId });
    await rechnungen.deleteMany({ vereinId });
  }
});
describe('Preisgutschrift in MongoDB', () => {
  it('bucht Gutschrift und Überzahlung ohne Originalbeträge zu ändern', async () => {
    const f = await fixture();
    expect(await f.buchen()).toHaveLength(1);
    expect(await rechnungen.findOne({ _id: f.original._id })).toMatchObject({
      gesamtbetrag: 85, bezahltBetrag: 85, positionen: f.original.positionen, gutgeschriebenBetrag: 10, rueckerstattungOffen: 10 });
    expect(await credits.findOne({ vereinId: f.vereinId })).toMatchObject({ typ: 'preiskorrektur', betrag: 10, preiskorrekturAuftragId: 'auftrag' });
    await expect(f.buchen()).rejects.toThrow('bereits gebucht');
    expect(await credits.countDocuments({ vereinId: f.vereinId })).toBe(1);
  });
  it('rollt Rechnung und Gutschrift gemeinsam zurück', async () => {
    const f = await fixture();
    await expect(f.buchen(true)).rejects.toThrow('Testrollback');
    expect(await rechnungen.findOne({ _id: f.original._id })).toEqual(f.original);
    expect(await credits.countDocuments({ vereinId: f.vereinId })).toBe(0);
  });
});
