import { expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';
import { client, db } from '../../../src/lib/server/mongodb';
import { POST } from '../../../src/routes/api/vereinskleider/retouren/+server';

vi.mock('../../../src/lib/server/berechtigungen', () => ({
  pruefeBerechtigung: () => null
}));

it('Issue #159: rollt Bestände und Retoure bei fehlender Anspruchsfreigabe tatsächlich zurück', async () => {
  if (db.databaseName !== 'clubmatiq_test') throw new Error('Nur clubmatiq_test ist zulässig.');
  const vereinId = new ObjectId().toString();
  const artikelId = new ObjectId();
  const groesseId = new ObjectId().toString();
  const mitgliedId = new ObjectId();
  const verkaufId = new ObjectId();
  const rechnungId = new ObjectId();
  const anspruch = new ObjectId().toString();
  const p = { artikelId: artikelId.toString(), groesseId, menge: 1,
    einzelpreis: 25, positionsbetrag: 25, verkaufsart: 'direkt' };
  const rabatte = [{ rabattId: anspruch, betrag: 25, einmaligProMitglied: true }];
  const positionsRabatte = [{ bruttoRappen: 2500, regelRabattRappen: 2500,
    manuellerRabattRappen: 0, regelDetails: [{ rabattId: anspruch, rabattRappen: 2500 }] }];
  const basis = { vereinId, rabatte, positionsRabatte, rabattTotal: 25, zusaetzlicherRabatt: 0 };
  const collections = ['artikel', 'artikelvarianten', 'clubdesk_mitglieder',
    'vereinskleider_verkaeufe', 'vereinskleider_rechnungen',
    'vereinskleider_gutschriften', 'lagerbewegungen'];
  const snapshot = async () => Promise.all(collections.map(name =>
    db.collection(name).find({ vereinId }).sort({ _id: 1 }).toArray()));
  const request = () => ({
    locals: { benutzer: { vereinId, id: 'rollback-test' } },
    request: new Request('http://localhost/api/vereinskleider/retouren', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ verkaufId: verkaufId.toString(), positionsIndex: 0,
        menge: 1, grund: 'falsche_groesse', wiederverkaufbar: true,
        bemerkung: '', datum: '2026-12-01' })
    })
  }) as never;
  try {
    await db.collection('artikel').insertOne({ _id: artikelId, vereinId, name: 'Rollback-Test', menge: 5 });
    await db.collection('artikelvarianten').insertOne({ vereinId, artikelId: p.artikelId, groesseId, menge: 5, aktiv: true });
    await db.collection('clubdesk_mitglieder').insertOne({ _id: mitgliedId, vereinId, erstbezugsRabattIds: [] });
    await db.collection('vereinskleider_verkaeufe').insertOne({ ...basis, _id: verkaufId,
      mitgliedId: mitgliedId.toString(), positionen: [p], retouren: [],
      erstbezugsIds: [anspruch], erstbezugsPositionen: [{ anspruch, rabattId: anspruch, positionsIndex: 0, rabattBetrag: 25 }] });
    await db.collection('vereinskleider_rechnungen').insertOne({ ...basis, _id: rechnungId,
      verkaufId: verkaufId.toString(), rechnungsnummer: vereinId,
      positionen: [{ ...p, positionsIndex: 0 }], gesamtbetrag: 0,
      bezahltBetrag: 0, gutgeschriebenBetrag: 0, rueckerstattungOffen: 0 });
    const vorher = await snapshot();
    const fehler = await POST(request());
    expect(fehler.status).toBe(409);
    expect(await fehler.json()).toMatchObject({ fehler: 'Erstbezugsanspruch konnte nicht freigegeben werden.' });
    expect(await snapshot()).toEqual(vorher);
    // Positivkontrolle: dieselben Daten funktionieren mit vorhandenem Anspruch.
    await db.collection('clubdesk_mitglieder').updateOne({ _id: mitgliedId, vereinId },
      { $set: { erstbezugsRabattIds: [anspruch] } });
    const erfolg = await POST(request());
    expect(erfolg.status).toBe(201);
    expect(await erfolg.json()).toMatchObject({ betrag: 0, gutschriftId: null });
    expect(await db.collection('artikel').findOne({ _id: artikelId, vereinId })).toMatchObject({ menge: 6 });
    expect(await db.collection('artikelvarianten').findOne({ vereinId, artikelId: p.artikelId })).toMatchObject({ menge: 6 });
    expect(await db.collection('clubdesk_mitglieder').findOne({ _id: mitgliedId, vereinId })).toMatchObject({ erstbezugsRabattIds: [] });
    expect(await db.collection('lagerbewegungen').countDocuments({ vereinId })).toBe(1);
    expect(await db.collection('vereinskleider_gutschriften').countDocuments({ vereinId })).toBe(0);
  } finally {
    try {
      for (const name of collections) await db.collection(name).deleteMany({ vereinId });
    } finally {
      await client.close();
    }
  }
}, 60000);
