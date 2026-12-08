import { describe, it, expect, afterEach } from 'vitest';
import { ObjectId } from 'mongodb';
import { client, db } from '../../src/lib/server/mongodb';
import { erstellePreisBuchungsplan } from '../../src/lib/server/vereinskleider-preiskorrektur-buchungsplan';
import { buchePreisGutschriften } from '../../src/lib/server/vereinskleider-preiskorrektur-buchung';

import { bucheOffenePreisPositionen } from '../../src/lib/server/vereinskleider-preiskorrektur-offen';

const verkaeufe = db.collection('vereinskleider_verkaeufe');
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
    await verkaeufe.deleteMany({ vereinId });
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

describe('Offene kombinierte Preisbuchung in MongoDB', () => {
  async function offenFixture() {
    if (db.databaseName !== 'clubmatiq_test') throw new Error('Nur Testdatenbank erlaubt');
    const vereinId = new ObjectId().toHexString(), _id = new ObjectId();
    vereine.push(vereinId);
    const basis = { bruttoRappen: 17000, regelRabattRappen: 9350, manuellerRabattRappen: 0 };
    const original = { _id, vereinId, zusaetzlicherRabatt: 0, zwischentotal: 170, rabattTotal: 93.5,
      endbetrag: 76.5, bezahltBetrag: 50, restbetragBekannt: 26.5,
      positionen: [{ artikelId: 'a', einzelpreis: 85, menge: 2, positionsbetrag: 170 }],
      positionsRabatte: [basis], rabattUrsprungsbasis: [{ ...basis, ursprungsMenge: 2, einzelpreisRappen: 8500 }],
      rabatte: [{ rabattId: 'e', betrag: 85 }, { rabattId: 'p', betrag: 8.5 }],
      rabattRegelSnapshot: [{ rabattId: 'e', rabattart: 'fixpreis', wert: 0, einmaligProMitglied: true },
        { rabattId: 'p', rabattart: 'prozent', wert: 10, einmaligProMitglied: false }],
      rabattAbschnitte: [{ positionsIndex: 0, abStueck: 0, menge: 1, regelId: 'e', rabattRappen: 8500 },
        { positionsIndex: 0, abStueck: 1, menge: 1, regelId: 'p', rabattRappen: 850 }],
      erstbezugsIds: ['anspruch-e'], erstbezugsPositionen: [{ anspruch: 'anspruch-e', rabattId: 'e', positionsIndex: 0, rabattBetrag: 85 }] };
    await verkaeufe.insertOne(original);
    const plan = erstellePreisBuchungsplan([{ verkaufId: _id.toHexString(), positionsIndex: 0, nettoDifferenzRappen: 900,
      belegZuordnungStatus: 'zugeordnet', belegAufteilung: [{ belegId: null, bisherNettoRappen: 7650, neuNettoRappen: 6750, nettoDifferenzRappen: 900 }] }], [], []);
    const buchen = async (rollback = false) => {
      const session = client.startSession();
      try {
        await session.withTransaction(async () => {
          await bucheOffenePreisPositionen(db, session, vereinId, 'auftrag', 'test', 'Falscher Preis', plan, 75, { artikelId: 'a', bisher: 85 });
          if (rollback) throw new Error('Testrollback');
        });
      } finally { await session.endSession(); }
    };
    return { original, buchen };
  }
  it('erhält Anspruch und Audit und verhindert Doppelbuchung', async () => {
    const f = await offenFixture();
    await f.buchen();
    expect(await verkaeufe.findOne({ _id: f.original._id })).toMatchObject({
      endbetrag: 67.5, restbetragBekannt: 17.5, erstbezugsIds: ['anspruch-e'],
      erstbezugsPositionen: [{ rabattBetrag: 75 }],
      preiskorrekturen: [{ auftragId: 'auftrag', vorher: { endbetrag: 76.5, erstbezugsPositionen: [{ rabattBetrag: 85 }] } }]
    });
    await expect(f.buchen()).rejects.toThrow('bereits korrigiert');
  });
  it('rollt die gesamte offene Preisbuchung zurück', async () => {
    const f = await offenFixture();
    await expect(f.buchen(true)).rejects.toThrow('Testrollback');
    expect(await verkaeufe.findOne({ _id: f.original._id })).toEqual(f.original);
  });
});
