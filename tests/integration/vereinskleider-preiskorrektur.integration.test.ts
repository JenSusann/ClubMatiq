import { afterEach, describe, expect, it } from 'vitest';
import { ObjectId } from 'mongodb';
import { db } from '../../src/lib/server/mongodb';
import { POST } from '../../src/routes/api/vereinskleider/preiskorrekturen/vorschau/+server';

const vereine: string[] = [];
const names = ['vereinskleider_verkaeufe', 'vereinskleider_rechnungen', 'vereinskleider_gutschriften', 'vereinskleider_preiskorrekturauftraege'];
async function fixture() {
  if (db.databaseName !== 'clubmatiq_test') throw new Error('Nur Testdatenbank erlaubt');
  const vereinId = new ObjectId().toHexString(), fremd = new ObjectId().toHexString();
  vereine.push(vereinId, fremd);
  const artikelId = new ObjectId().toHexString(), groesseId = new ObjectId().toHexString();
  const position = { artikelId, groesseId, einzelpreis: 85, menge: 1 };
  const sale = (v: string, menge: number) => ({
    _id: new ObjectId(), vereinId: v, kaeufer: 'Test', status: 'abgeschlossen',
    zahlungsstatus: 'offen', rabattTotal: 0, zusaetzlicherRabatt: 0, rabatte: [],
    erstelltAm: new Date('2026-12-01T12:00:00Z'),
    zwischentotal: 85 * menge, endbetrag: 85 * menge, bezahltBetrag: 0, restbetragBekannt: 85 * menge,
    positionen: [{ ...position, menge, positionsbetrag: 85 * menge }]
  });
  const eigene = [2, 1, 3, 1].map(m => sale(vereinId, m));
  await db.collection(names[0]).insertMany([...eigene, sale(fremd, 99), {
    ...sale(vereinId, 1), positionen: [{ ...position, einzelpreis: 75 }, { ...position, artikelId: new ObjectId().toHexString() }]
  }]);
  const body = { artikelId, groesseId, bisher: 85, neu: 75, grund: 'Testkorrektur', von: '2026-12-01', bis: '2026-12-01' };
  const ctx = (patch = {}, rolle = 'admin') => ({
    locals: { benutzer: { id: new ObjectId().toHexString(), vereinId, rolle } },
    request: new Request('http://localhost/api/test', { method: 'POST', body: JSON.stringify({ ...body, ...patch }) })
  }) as never;
  return { vereinId, fremd, eigene, ctx };
}
afterEach(async () => {
  if (db.databaseName !== 'clubmatiq_test') throw new Error('Nur Testdatenbank erlaubt');
  for (const vereinId of vereine.splice(0)) for (const name of names) await db.collection(name).deleteMany({ vereinId });
});
describe('Preisvorschau mit MongoDB (#206)', () => {
  it('findet sieben Einheiten in vier Verkäufen ohne fremde oder falsch kombinierte Positionen', async () => {
    const f = await fixture();
    const vorher = await db.collection(names[0]).find({ vereinId: f.vereinId }).sort({ _id: 1 }).toArray();
    const response = await POST(f.ctx({ vereinId: f.fremd }));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ anzahlVerkaeufe: 4, differenzRappen: 7000, ausfuehrbar: false });
    expect(await db.collection(names[0]).find({ vereinId: f.vereinId }).sort({ _id: 1 }).toArray()).toEqual(vorher);
    expect(await db.collection(names[2]).countDocuments({ vereinId: f.vereinId })).toBe(0);
  });
  it('beachtet Zeitraum und Grösse', async () => {
    const f = await fixture();
    for (const patch of [{ von: '2026-12-02', bis: '2026-12-03' }, { groesseId: new ObjectId().toHexString() }]) {
      expect(await (await POST(f.ctx(patch))).json()).toMatchObject({ anzahlVerkaeufe: 0, differenzRappen: 0 });
    }
  });
  it('verweigert Mitgliedern die Finanzvorschau', async () => {
    const f = await fixture();
    expect((await POST(f.ctx({}, 'mitglied'))).status).toBe(403);
  });
});


import { POST as vorbereiten } from '../../src/routes/api/vereinskleider/preiskorrekturen/vorbereiten/+server';
import { randomUUID } from 'node:crypto';

async function auftragFixture() {
  const f = await fixture();
  const { fingerabdruck } = await (await POST(f.ctx())).json();
  return { ...f, auftrag: { fingerabdruck, auftragId: randomUUID(), ausgeschlossen: [] } };
}
describe('Korrekturaufträge mit MongoDB (#206)', () => {
  it('reserviert einmal und wiederholt ohne neue Buchung', async () => {
    const f = await auftragFixture();
    expect((await vorbereiten(f.ctx(f.auftrag))).status).toBe(201);
    const erneut = await vorbereiten(f.ctx(f.auftrag));
    expect(erneut.status).toBe(200);
    expect(await erneut.json()).toMatchObject({ wiederholung: true, ausfuehrbar: true });
    expect(await db.collection(names[3]).countDocuments({ vereinId: f.vereinId })).toBe(1);
    expect(await db.collection(names[2]).countDocuments({ vereinId: f.vereinId })).toBe(0);
  });
  it('verwirft veränderte Verkäufe', async () => {
    const f = await auftragFixture();
    await db.collection(names[0]).updateOne({ _id: f.eigene[0]._id, vereinId: f.vereinId }, { $set: { zahlungsstatus: 'bezahlt' } });
    expect((await vorbereiten(f.ctx(f.auftrag))).status).toBe(409);
    expect(await db.collection(names[3]).countDocuments({ vereinId: f.vereinId })).toBe(0);
  });
  it('reserviert parallele identische Anfragen höchstens einmal', async () => {
    const f = await auftragFixture();
    const responses = await Promise.all([vorbereiten(f.ctx(f.auftrag)), vorbereiten(f.ctx(f.auftrag))]);
    expect(responses.map(r => r.status)).toContain(201);
    expect(responses.every(r => [200, 201, 409].includes(r.status))).toBe(true);
    expect(await db.collection(names[3]).countDocuments({ vereinId: f.vereinId })).toBe(1);
  });
  it('verweigert Mitgliedern die Reservierung', async () => {
    const f = await auftragFixture();
    expect((await vorbereiten(f.ctx(f.auftrag, 'mitglied'))).status).toBe(403);
    expect(await db.collection(names[3]).countDocuments({ vereinId: f.vereinId })).toBe(0);
  });
  it('verwirft dieselbe ID mit geänderter Anfrage', async () => {
    const f = await auftragFixture();
    expect((await vorbereiten(f.ctx(f.auftrag))).status).toBe(201);
    expect((await vorbereiten(f.ctx({ ...f.auftrag, grund: 'Anderer Grund' }))).status).toBe(409);
  });
});


import { client } from '../../src/lib/server/mongodb';
import { bucheVorbereitetenPreisAuftrag } from '../../src/lib/server/vereinskleider-preiskorrektur-auftrag';

describe('Transaktionale Auftragsausführung (#206)', () => {
  async function belegFixture() {
    const f = await fixture();
    for (const v of f.eigene) {
      const id = new ObjectId();
      await db.collection(names[1]).insertOne({ _id: id, vereinId: f.vereinId,
        verkaufId: v._id.toHexString(), rechnungsnummer: id.toHexString(),
        gesamtbetrag: v.positionen[0].menge * 85, bezahltBetrag: 0, positionen: v.positionen });
      await db.collection(names[0]).updateOne({ _id: v._id, vereinId: f.vereinId }, { $set: { rechnungId: id.toHexString() } });
    }
    const { fingerabdruck } = await (await POST(f.ctx())).json();
    const auftrag = { fingerabdruck, auftragId: randomUUID(), ausgeschlossen: [] };
    const buchen = async (id = auftrag.auftragId) => {
      const session = client.startSession();
      try {
        return await session.withTransaction(() => bucheVorbereitetenPreisAuftrag(db, session, f.vereinId, id, 'test'));
      } finally { await session.endSession(); }
    };
    return { ...f, auftrag, buchen };
  }
  it('bucht vier Gutschriften und liefert bei Wiederholung dieselben IDs', async () => {
    const f = await belegFixture();
    expect((await vorbereiten(f.ctx(f.auftrag))).status).toBe(201);
    const result = await f.buchen();
    expect(result.gutschriftIds).toHaveLength(4);
    expect(await f.buchen()).toEqual({ wiederholung: true, gutschriftIds: result.gutschriftIds });
    const credits = await db.collection(names[2]).find({ vereinId: f.vereinId }).toArray();
    expect(credits.reduce((sum, g) => sum + g.betrag, 0)).toBe(70);
  });
  it('bucht eine weitere Senkung nur auf der verbleibenden Preisbasis', async () => {
    const f = await belegFixture();
    const vorher = await db.collection(names[1]).find({ vereinId: f.vereinId }).toArray();
    expect((await vorbereiten(f.ctx(f.auftrag))).status).toBe(201);
    await f.buchen();
    const vorschau = await (await POST(f.ctx({ neu: 70 }))).json();
    expect(vorschau.differenzRappen).toBe(3500);
    const folge = { fingerabdruck: vorschau.fingerabdruck, auftragId: randomUUID(), ausgeschlossen: [], neu: 70 };
    expect((await vorbereiten(f.ctx(folge))).status).toBe(201);
    expect((await f.buchen(folge.auftragId)).gutschriftIds).toHaveLength(4);
    const credits = await db.collection(names[2]).find({ vereinId: f.vereinId }).toArray();
    expect(credits.reduce((sum, g) => sum + g.betrag, 0)).toBe(105);
    for (const alt of vorher) {
      expect(await db.collection(names[1]).findOne({ _id: alt._id })).toMatchObject({ positionen: alt.positionen, gesamtbetrag: alt.gesamtbetrag });
    }
    const erneut = await (await POST(f.ctx({ neu: 70 }))).json();
    expect(erneut.positionen.every((p: { belegZuordnungStatus: string }) => p.belegZuordnungStatus !== 'zugeordnet')).toBe(true);
  });
  it('verwirft einen zweiten überlappenden Auftrag nach erster Buchung', async () => {
    const f = await belegFixture();
    const zweiter = { ...f.auftrag, auftragId: randomUUID() };
    expect((await vorbereiten(f.ctx(f.auftrag))).status).toBe(201);
    expect((await vorbereiten(f.ctx(zweiter))).status).toBe(201);
    await f.buchen();
    await expect(f.buchen(zweiter.auftragId)).rejects.toThrow('veraltet');
    expect(await db.collection(names[2]).countDocuments({ vereinId: f.vereinId })).toBe(4);
  });
});


describe('Teilrechnungssaldi mit MongoDB (#206)', () => {
  async function teilFixture() {
    const f = await fixture();
    const v = f.eigene[0], id = new ObjectId();
    await db.collection(names[1]).insertOne({ _id: id, vereinId: f.vereinId,
      verkaufId: v._id.toHexString(), rechnungsnummer: id.toHexString(), rechnungstranche: true,
      gesamtbetrag: 85, bezahltBetrag: 0,
      positionen: [{ ...v.positionen[0], positionsIndex: 0, menge: 1, positionsbetrag: 85 }] });
    await db.collection(names[0]).updateOne({ _id: v._id, vereinId: f.vereinId },
      { $set: { trancheRechnungIds: [id.toHexString()] } });
    const { fingerabdruck } = await (await POST(f.ctx())).json();
    const auftrag = { fingerabdruck, auftragId: randomUUID(), ausgeschlossen: f.eigene.slice(1).map(s => s._id.toHexString()) };
    const filter = { vereinId: f.vereinId, auftragId: auftrag.auftragId };
    const buchen = async (intern = false) => {
      const session = client.startSession();
      try {
        return await session.withTransaction(() => bucheVorbereitetenPreisAuftrag(db, session, f.vereinId, auftrag.auftragId, 'test', intern));
      } finally { await session.endSession(); }
    };
    return { ...f, v, id, auftrag, filter, buchen };
  }
  it('korrigiert ausschliesslich offene Positionen eines Teilverkaufs', async () => {
    const f = await teilFixture();
    const andereArtikelId = new ObjectId().toHexString();
    const offen = { ...f.v.positionen[0], menge: 1, positionsbetrag: 85 };
    const verrechnet = { ...offen, artikelId: andereArtikelId };
    await db.collection(names[0]).updateOne({ _id: f.v._id }, { $set: { positionen: [verrechnet, offen] } });
    await db.collection(names[1]).updateOne({ _id: f.id }, { $set: { positionen: [{ ...verrechnet, positionsIndex: 0 }] } });
    const { fingerabdruck } = await (await POST(f.ctx())).json();
    expect((await vorbereiten(f.ctx({ ...f.auftrag, fingerabdruck }))).status).toBe(201);
    const result = await f.buchen(true);
    expect(result.gutschriftIds).toEqual([]);
    expect(await db.collection(names[0]).findOne({ _id: f.v._id })).toMatchObject({
      endbetrag: 170, restbetragBekannt: 160, positionen: [verrechnet, offen],
      preiskorrekturen: [{ offenKorrekturRappen: 1000, gutschriftRappen: 0 }]
    });
    expect(await db.collection(names[2]).countDocuments({ vereinId: f.vereinId })).toBe(0);
  });
  it('bucht wiederholte Teilpreissenkungen auf der verbleibenden Basis', async () => {
    const f = await teilFixture();
    expect((await vorbereiten(f.ctx(f.auftrag))).status).toBe(201);
    await f.buchen(true);
    const preview = await (await POST(f.ctx({ neu: 70 }))).json();
    const auftragId = randomUUID();
    expect((await vorbereiten(f.ctx({ ...f.auftrag, neu: 70, auftragId, fingerabdruck: preview.fingerabdruck }))).status).toBe(201);
    const session = client.startSession();
    try {
      await session.withTransaction(() => bucheVorbereitetenPreisAuftrag(db, session, f.vereinId, auftragId, 'test', true));
    } finally { await session.endSession(); }
    expect(await db.collection(names[0]).findOne({ _id: f.v._id })).toMatchObject({
      endbetrag: 170, restbetragBekannt: 140,
      preiskorrekturen: [{ offenKorrekturRappen: 1000 }, { offenKorrekturRappen: 500 }]
    });
    const credits = await db.collection(names[2]).find({ vereinId: f.vereinId }).toArray();
    expect(credits.map(g => g.betrag).sort((a,b) => a-b)).toEqual([5,10]);
    expect(await db.collection(names[1]).findOne({ _id: f.id })).toMatchObject({ gesamtbetrag: 85 });
  });
  it('korrigiert beide Teilrechnungen nach Übertragung der offenen Preiskorrektur', async () => {
    const f = await teilFixture();
    try {
      expect((await vorbereiten(f.ctx(f.auftrag))).status).toBe(201);
      await f.buchen(true);
      const verkaufId = f.v._id.toHexString();
      const response = await trancheErstellen(f.ctx({ verkaufId }));
      expect(response.status).toBe(201);
      const { rechnung } = await response.json();
      expect(rechnung.gesamtbetrag).toBe(75);
      const preview = await (await POST(f.ctx({ neu: 70 }))).json();
      const auftragId = randomUUID();
      expect((await vorbereiten(f.ctx({ ...f.auftrag, neu: 70, auftragId, fingerabdruck: preview.fingerabdruck }))).status).toBe(201);
      const session = client.startSession();
      try {
        const result = await session.withTransaction(() => bucheVorbereitetenPreisAuftrag(db, session, f.vereinId, auftragId, 'test', true));
        expect(result.gutschriftIds).toHaveLength(2);
      } finally { await session.endSession(); }
      const credits = await db.collection(names[2]).find({ vereinId: f.vereinId }).toArray();
      expect(credits.map(g => g.betrag).sort((a,b) => a-b)).toEqual([5,5,10]);
      expect(await db.collection(names[0]).findOne({ _id: f.v._id })).toMatchObject({ endbetrag: 170, restbetragBekannt: 140, positionen: f.v.positionen });
      expect(await db.collection(names[1]).findOne({ _id: f.id })).toMatchObject({ gesamtbetrag: 85 });
      expect(await db.collection(names[1]).findOne({ _id: new ObjectId(rechnung._id) })).toMatchObject({ gesamtbetrag: 75 });
    } finally {
      await db.collection('vereinskleider_rechnungsnummern').deleteMany({ vereinId: f.vereinId });
    }
  });
  it('speichert getrennte Saldi ohne finanzielle Buchung', async () => {
    const f = await teilFixture();
    const response = await vorbereiten(f.ctx(f.auftrag));
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ ausfuehrbar: true, teilweiseVerrechnet: true });
    expect(await db.collection(names[3]).findOne(f.filter)).toMatchObject({
      status: 'vorbereitet', teilsaldi: [{ verkaufId: f.v._id.toHexString(),
        saldo: { offenNeuRappen: 7500, belegRestRappen: 7500, restbetragRappen: 15000 } }]
    });
    expect(await db.collection(names[2]).countDocuments({ vereinId: f.vereinId })).toBe(0);
  });
  it('rollt die Auftragssperre bei noch gesperrter Teilbuchung zurück', async () => {
    const f = await teilFixture();
    expect((await vorbereiten(f.ctx(f.auftrag))).status).toBe(201);
    await expect(f.buchen()).rejects.toThrow('Teilweise verrechneter Verkauf benötigt weitere Prüfung.');
    expect(await db.collection(names[3]).findOne(f.filter)).toMatchObject({ status: 'vorbereitet' });
    expect(await db.collection(names[2]).countDocuments({ vereinId: f.vereinId })).toBe(0);
  });
  it('bucht gemischte Aufträge über die bestätigte API genau einmal', async () => {
    const { POST: ausfuehren } = await import('../../src/routes/api/vereinskleider/preiskorrekturen/ausfuehren/+server');
    const f = await teilFixture();
    expect((await vorbereiten(f.ctx(f.auftrag))).status).toBe(201);
    const call = (bestaetigt: boolean, rolle = 'admin') => ausfuehren(f.ctx({ auftragId: f.auftrag.auftragId, bestaetigt }, rolle));
    expect((await call(false)).status).toBe(400);
    expect((await call(true, 'mitglied')).status).toBe(403);
    const response = await call(true);
    expect(response.status).toBe(200);
    const result = await response.json();
    expect(result.gutschriftIds).toHaveLength(1);
    expect(await (await call(true)).json()).toMatchObject({ wiederholung: true, gutschriftIds: result.gutschriftIds });
    expect(await db.collection(names[2]).countDocuments({ vereinId: f.vereinId })).toBe(1);
    expect(await db.collection(names[0]).findOne({ _id: f.v._id })).toMatchObject({ restbetragBekannt: 150 });
  });
  it('bucht gemischte Aufträge intern genau einmal', async () => {
    const f = await teilFixture();
    expect((await vorbereiten(f.ctx(f.auftrag))).status).toBe(201);
    const result = await f.buchen(true);
    expect(result.gutschriftIds).toHaveLength(1);
    expect(await f.buchen(true)).toEqual({ wiederholung: true, gutschriftIds: result.gutschriftIds });
    expect(await db.collection(names[0]).findOne({ _id: f.v._id })).toMatchObject({
      endbetrag: 170, restbetragBekannt: 150, positionen: f.v.positionen,
      preiskorrekturen: [{ auftragId: f.auftrag.auftragId, offenKorrekturRappen: 1000 }]
    });
    expect(await db.collection(names[2]).countDocuments({ vereinId: f.vereinId })).toBe(1);
    expect(await db.collection(names[1]).findOne({ _id: f.id })).toMatchObject({ gesamtbetrag: 85, gutgeschriebenBetrag: 10 });
    expect(await db.collection(names[3]).findOne(f.filter)).toMatchObject({ status: 'gebucht' });
  });
  it('verwirft manipulierte gespeicherte Saldi und rollt zurück', async () => {
    const f = await teilFixture();
    expect((await vorbereiten(f.ctx(f.auftrag))).status).toBe(201);
    await db.collection(names[3]).updateOne(f.filter, { $set: { 'teilsaldi.0.saldo.restbetragRappen': 1 } });
    await expect(f.buchen()).rejects.toThrow('Vorschau ist veraltet.');
    expect(await db.collection(names[3]).findOne(f.filter)).toMatchObject({ status: 'vorbereitet' });
    expect(await db.collection(names[2]).countDocuments({ vereinId: f.vereinId })).toBe(0);
  });
});


import { speichereTeilPreisKorrektur, bucheTeilPreisKorrektur } from '../../src/lib/server/vereinskleider-preiskorrektur-teilbuchung';
import { erstellePreisBuchungsplan, gruppierePreisBuchungsplan } from '../../src/lib/server/vereinskleider-preiskorrektur-buchungsplan';
import { rekonstruierePreisTeilSaldo } from '../../src/lib/server/vereinskleider-preiskorrektur-teilsaldo';

describe('Transaktionale Speicherung der Teilpreiskorrektur (#206)', () => {
  async function speicherFixture() {
    const f = await fixture();
    const v = f.eigene[0], verkaufId = v._id.toHexString(), belegId = new ObjectId().toHexString();
    await db.collection(names[0]).updateOne({ _id: v._id, vereinId: f.vereinId },
      { $set: { trancheRechnungIds: [belegId] } });
    const beleg = { belegId, verkaufId, gesamtRappen: 8500, bezahltRappen: 0,
      gutgeschriebenRappen: 0, rueckerstattetRappen: 0 };
    const gruppe = gruppierePreisBuchungsplan(erstellePreisBuchungsplan([{
      verkaufId, positionsIndex: 0, nettoDifferenzRappen: 2000, belegZuordnungStatus: 'zugeordnet',
      belegAufteilung: [null, belegId].map(id => ({ belegId: id, bisherNettoRappen: 8500,
        neuNettoRappen: 7500, nettoDifferenzRappen: 1000 }))
    }], [beleg], []))[0];
    const saldo = rekonstruierePreisTeilSaldo({ verkaufId, gesamtRappen: 17000, bezahltRappen: 0, belege: [beleg], gruppe });
    const auftragId = randomUUID();
    const speichern = (session: ReturnType<typeof client.startSession>, vereinId = f.vereinId) =>
      speichereTeilPreisKorrektur(db, session, vereinId, gruppe, saldo, auftragId, 'test', 'Korrektur');
    const buchen = (session: ReturnType<typeof client.startSession>) =>
      bucheTeilPreisKorrektur(db, session, f.vereinId, gruppe, saldo, auftragId, 'test', 'Korrektur');
    return { ...f, v, auftragId, speichern, buchen, belegId };
  }
  it('speichert die Historie genau einmal und bewahrt die ursprünglichen Positionen', async () => {
    const f = await speicherFixture(), session = client.startSession();
    try {
      await session.withTransaction(() => f.speichern(session));
      await expect(session.withTransaction(() => f.speichern(session))).rejects.toThrow('Teilbuchung nicht eindeutig.');
      expect(await db.collection(names[0]).findOne({ _id: f.v._id })).toMatchObject({
        positionen: f.v.positionen, endbetrag: 170, letztePreiskorrekturAuftragId: f.auftragId,
        preiskorrekturen: [{ auftragId: f.auftragId, offenKorrekturRappen: 1000, gutschriftRappen: 1000 }]
      });
    } finally { await session.endSession(); }
  });
  it('rollt die Speicherung bei einem späteren Buchungsfehler zurück', async () => {
    const f = await speicherFixture(), session = client.startSession();
    try {
      await expect(session.withTransaction(async () => {
        await f.speichern(session);
        throw new Error('Testabbruch');
      })).rejects.toThrow('Testabbruch');
      expect((await db.collection(names[0]).findOne({ _id: f.v._id }))?.preiskorrekturen).toBeUndefined();
    } finally { await session.endSession(); }
  });
  it('verweigert fremde Vereine und Aufrufe ohne Transaktion', async () => {
    const f = await speicherFixture(), session = client.startSession();
    try {
      await expect(f.speichern(session)).rejects.toThrow('Ungültiger Buchungskontext.');
      await expect(session.withTransaction(() => f.speichern(session, f.fremd))).rejects.toThrow('Verkauf fehlt.');
      expect((await db.collection(names[0]).findOne({ _id: f.v._id }))?.preiskorrekturen).toBeUndefined();
    } finally { await session.endSession(); }
  });
  it('bucht Historie und Gutschrift gemeinsam ohne Änderung des Rechnungsbetrags', async () => {
    const f = await speicherFixture(), session = client.startSession();
    try {
      await db.collection(names[1]).insertOne({ _id: new ObjectId(f.belegId), vereinId: f.vereinId,
        verkaufId: f.v._id.toHexString(), rechnungsnummer: 'TEST', gesamtbetrag: 85, bezahltBetrag: 0 });
      const ids = await session.withTransaction(() => f.buchen(session));
      expect(ids).toHaveLength(1);
      expect(await db.collection(names[2]).findOne({ vereinId: f.vereinId })).toMatchObject({
        betrag: 10, rechnungId: f.belegId, preiskorrekturAuftragId: f.auftragId });
      expect(await db.collection(names[1]).findOne({ _id: new ObjectId(f.belegId) })).toMatchObject({
        gesamtbetrag: 85, gutgeschriebenBetrag: 10 });
      expect(await db.collection(names[0]).findOne({ _id: f.v._id })).toMatchObject({
        positionen: f.v.positionen, endbetrag: 170, restbetragBekannt: 150,
        rueckerstattungOffen: 0, zahlungsstatus: 'offen',
        preiskorrekturen: [{ auftragId: f.auftragId, offenKorrekturRappen: 1000 }] });
    } finally { await session.endSession(); }
  });
  it('rollt die offene Korrektur zurück, wenn die Rechnung fehlt', async () => {
    const f = await speicherFixture(), session = client.startSession();
    try {
      await expect(session.withTransaction(() => f.buchen(session))).rejects.toThrow('Rechnung fehlt.');
      expect((await db.collection(names[0]).findOne({ _id: f.v._id }))?.preiskorrekturen).toBeUndefined();
      expect(await db.collection(names[2]).countDocuments({ vereinId: f.vereinId })).toBe(0);
    } finally { await session.endSession(); }
  });
});


import { GET as verkaufshistorie } from '../../src/routes/api/vereinskleider/+server';

describe('Zahlungsfilter bei korrigierten Teilverkäufen (#206)', () => {
  it('zeigt bezahlte Teilrechnungen mit verbleibender offener Forderung weiterhin als offen', async () => {
    const f = await fixture(), v = f.eigene[0], id = new ObjectId();
    await db.collection(names[1]).insertOne({ _id: id, vereinId: f.vereinId,
      verkaufId: v._id.toHexString(), gesamtbetrag: 85, bezahltBetrag: 75, gutgeschriebenBetrag: 10 });
    await db.collection(names[0]).updateOne({ _id: v._id }, { $set: {
      trancheRechnungIds: [id.toHexString()], bezahltBetrag: 75,
      preiskorrekturen: [{ auftragId: randomUUID(), offenKorrekturRappen: 1000 }]
    } });
    const laden = async (zahlung: string) => {
      const response = await verkaufshistorie({ locals: { benutzer: { id: new ObjectId().toHexString(), vereinId: f.vereinId, rolle: 'admin' } },
        url: new URL('http://localhost/api/vereinskleider?zahlung=' + zahlung + '&suche=' + v._id.toHexString())
      } as never);
      expect(response.status).toBe(200);
      return (await response.json()).verkaeufe;
    };
    expect(await laden('offen')).toHaveLength(1);
    expect(await laden('bezahlt')).toHaveLength(0);
    expect(await laden('gutschrift')).toHaveLength(1);
    await db.collection(names[0]).updateOne({ _id: v._id }, { $set: { bezahltBetrag: 150 } });
    expect(await laden('offen')).toHaveLength(0);
    expect(await laden('bezahlt')).toHaveLength(1);
  });
});


import { PATCH as rechnungszahlung } from '../../src/routes/api/vereinskleider/verrechnung/[id]/+server';

describe('Rechnungseingang nach Teilpreiskorrektur (#206)', () => {
  it('aktualisiert die Verkaufsforderung und verhindert doppelte Zahlungseingänge', async () => {
    const f = await fixture(), v = f.eigene[0], id = new ObjectId();
    const verkaufId = v._id.toHexString(), rechnungId = id.toHexString();
    await db.collection(names[1]).insertOne({ _id: id, vereinId: f.vereinId, verkaufId,
      rechnungstranche: true, gesamtbetrag: 85, bezahltBetrag: 0, gutgeschriebenBetrag: 10,
      status: 'offen', zahlungen: [] });
    await db.collection(names[2]).insertOne({ vereinId: f.vereinId, verkaufId, rechnungId, betrag: 10 });
    await db.collection(names[0]).updateOne({ _id: v._id, vereinId: f.vereinId }, { $set: {
      trancheRechnungIds: [rechnungId], restbetragBekannt: 150,
      preiskorrekturen: [{ auftragId: randomUUID(), offenKorrekturRappen: 1000 }]
    } });
    const body = { betrag: 75, datum: '2026-12-09', zahlungsart: 'bank', zahlungId: randomUUID() };
    const zahlen = (patch = {}) => rechnungszahlung({
      locals: { benutzer: { id: new ObjectId().toHexString(), vereinId: f.vereinId, rolle: 'admin' } },
      params: { id: rechnungId },
      request: new Request('http://localhost/api/test', { method: 'PATCH', body: JSON.stringify({ ...body, ...patch }) })
    } as never);
    expect((await zahlen()).status).toBe(200);
    expect(await db.collection(names[0]).findOne({ _id: v._id })).toMatchObject({
      endbetrag: 170, bezahltBetrag: 0, restbetragBekannt: 75, rueckerstattungOffen: 0,
      zahlungsstatus: 'teilweise_bezahlt', positionen: v.positionen
    });
    expect(await (await zahlen()).json()).toMatchObject({ bereitsErfasst: true });
    expect((await zahlen({ betrag: 1, zahlungId: randomUUID() })).status).toBe(409);
    expect(await db.collection(names[1]).findOne({ _id: id })).toMatchObject({ bezahltBetrag: 75, status: 'bezahlt' });
    expect(await db.collection(names[0]).findOne({ _id: v._id })).toMatchObject({ restbetragBekannt: 75 });
  });
});


import { PATCH as gutschriftStatus } from '../../src/routes/api/vereinskleider/gutschriften/status/+server';
import { POST as zahlungskorrektur } from '../../src/routes/api/vereinskleider/verrechnung/[id]/zahlungskorrektur/+server';

describe('Folgebuchungen nach Teilpreiskorrektur (#206)', () => {
  async function folgeFixture(bezahlt: number) {
    const f = await fixture(), v = f.eigene[0], id = new ObjectId(), credit = new ObjectId();
    const verkaufId = v._id.toHexString(), rechnungId = id.toHexString();
    const original = { zahlungId: randomUUID(), betrag: bezahlt, datum: new Date('2026-12-09T12:00:00Z'), zahlungsart: 'bank' };
    await db.collection(names[1]).insertOne({ _id: id, vereinId: f.vereinId, verkaufId,
      rechnungstranche: true, gesamtbetrag: 85, bezahltBetrag: bezahlt, gutgeschriebenBetrag: 10,
      status: 'bezahlt', zahlungen: [original] });
    await db.collection(names[2]).insertOne({ _id: credit, vereinId: f.vereinId, verkaufId, rechnungId, betrag: 10 });
    await db.collection(names[0]).updateOne({ _id: v._id, vereinId: f.vereinId }, { $set: {
      trancheRechnungIds: [rechnungId], restbetragBekannt: 75,
      preiskorrekturen: [{ auftragId: randomUUID(), offenKorrekturRappen: 1000 }]
    } });
    const ctx = (body: object, method: string) => ({
      locals: { benutzer: { id: new ObjectId().toHexString(), vereinId: f.vereinId, rolle: 'admin' } },
      params: { id: rechnungId },
      request: new Request('http://localhost/api/test', { method, body: JSON.stringify(body) })
    }) as never;
    return { ...f, v, id, credit, original, ctx };
  }
  it('reduziert die offene Rückerstattung ohne Änderung der Restforderung', async () => {
    const f = await folgeFixture(85);
    const body = { gutschriftId: f.credit.toHexString(), aktion: 'rueckerstattet',
      betrag: 4, datum: '2026-12-09', zahlungsart: 'bank', bemerkung: 'Test' };
    expect((await gutschriftStatus(f.ctx(body, 'PATCH'))).status).toBe(200);
    expect(await db.collection(names[0]).findOne({ _id: f.v._id })).toMatchObject({
      restbetragBekannt: 75, rueckerstattungOffen: 6, zahlungsstatus: 'teilweise_bezahlt'
    });
    expect((await gutschriftStatus(f.ctx({ ...body, betrag: 7 }, 'PATCH'))).status).toBe(409);
    expect(await db.collection(names[2]).findOne({ _id: f.credit })).toMatchObject({ rueckerstattetBetrag: 4 });
  });
  it('erhöht die Restforderung nach Reduktion eines direkten Rechnungseingangs', async () => {
    const f = await folgeFixture(75);
    const body = { index: 0, korrekturId: randomUUID(), original: f.original,
      betrag: 50, datum: '2026-12-09', zahlungsart: 'bank', grund: 'Falscher Zahlungseingang' };
    expect((await zahlungskorrektur(f.ctx(body, 'POST'))).status).toBe(200);
    expect(await db.collection(names[0]).findOne({ _id: f.v._id })).toMatchObject({
      restbetragBekannt: 100, rueckerstattungOffen: 0, zahlungsstatus: 'teilweise_bezahlt'
    });
    expect((await zahlungskorrektur(f.ctx(body, 'POST'))).status).toBe(409);
    expect(await db.collection(names[1]).findOne({ _id: f.id })).toMatchObject({ bezahltBetrag: 50 });
  });
});


import { POST as trancheErstellen } from '../../src/routes/api/vereinskleider/verrechnung/tranche/+server';
describe('Weitere Rechnung nach Teilpreiskorrektur (#206)', () => {
  it('überträgt die offene Korrektur einmalig und erhält die ursprüngliche Forderungshistorie', async () => {
    const f = await fixture(), v = f.eigene[0], id = new ObjectId(), auftragId = randomUUID();
    const verkaufId = v._id.toHexString(), rechnungId = id.toHexString();
    try {
      await db.collection(names[1]).insertOne({ _id: id, vereinId: f.vereinId, verkaufId,
        rechnungstranche: true, gesamtbetrag: 85, bezahltBetrag: 0, status: 'offen',
        positionen: [{ ...v.positionen[0], positionsIndex: 0, menge: 1, positionsbetrag: 85 }] });
      await db.collection(names[2]).insertOne({ vereinId: f.vereinId, verkaufId, rechnungId, betrag: 10 });
      await db.collection(names[0]).updateOne({ _id: v._id }, { $set: {
        trancheRechnungIds: [rechnungId], aktualisiertAm: new Date(), restbetragBekannt: 150,
        preiskorrekturen: [{ auftragId, offenKorrekturRappen: 1000,
          positionen: [{ positionsIndex: 0, belegId: null, nettoDifferenzRappen: 1000 }] }]
      } });
      const call = () => trancheErstellen({ locals: { benutzer: { id: new ObjectId().toHexString(), vereinId: f.vereinId, rolle: 'admin' } },
        request: new Request('http://localhost/api/test', { method: 'POST', body: JSON.stringify({ verkaufId }) }) } as never);
      const response = await call();
      expect(response.status).toBe(201);
      const { rechnung } = await response.json();
      expect(rechnung.gesamtbetrag).toBe(75);
      expect(await db.collection(names[1]).findOne({ _id: new ObjectId(rechnung._id) })).toMatchObject({
        gesamtbetrag: 75, preiskorrekturAuftragIds: [auftragId], positionen: [{ einzelpreis: 75, menge: 1, positionsbetrag: 75 }]
      });
      expect(await db.collection(names[0]).findOne({ _id: v._id })).toMatchObject({
        endbetrag: 170, restbetragBekannt: 150, positionen: v.positionen,
        preiskorrekturen: [{ auftragId, trancheRechnungId: rechnung._id }]
      });
      expect((await call()).status).toBe(409);
      expect(await db.collection(names[1]).countDocuments({ vereinId: f.vereinId })).toBe(2);
      expect(await db.collection(names[1]).findOne({ _id: id })).toMatchObject({ gesamtbetrag: 85 });
    } finally {
      await db.collection('vereinskleider_rechnungsnummern').deleteMany({ vereinId: f.vereinId });
    }
  });
});

describe('Wiederholte offene Preiskorrekturen (#206)', () => {
  it('korrigiert offene Verkäufe zweimal ohne Gutschrift oder Doppelbuchung', async () => {
    const f = await fixture();
    // Remove the unrelated historical price fixture to isolate the same seven units.
    await db.collection(names[0]).deleteMany({ vereinId: f.vereinId, _id: { $nin: f.eigene.map(v => v._id) } });
    for (const [bisher, neu, differenzRappen] of [[85,75,7000],[75,70,3500]]) {
      const suche = { bisher, neu };
      const preview = await (await POST(f.ctx(suche))).json();
      expect(preview.differenzRappen).toBe(differenzRappen);
      const auftragId = randomUUID();
      expect((await vorbereiten(f.ctx({ ...suche, auftragId, fingerabdruck: preview.fingerabdruck, ausgeschlossen: [] }))).status).toBe(201);
      const session = client.startSession();
      try {
        const result = await session.withTransaction(() => bucheVorbereitetenPreisAuftrag(db, session, f.vereinId, auftragId, 'test'));
        expect(result.gutschriftIds).toEqual([]);
      } finally { await session.endSession(); }
    }
    const sales = await db.collection(names[0]).find({ vereinId: f.vereinId }).toArray();
    expect(sales.reduce((sum, v) => sum + v.endbetrag, 0)).toBe(490);
    expect(sales.every(v => v.positionen[0].einzelpreis === 70 && v.preiskorrekturen.length === 2)).toBe(true);
    expect(await db.collection(names[2]).countDocuments({ vereinId: f.vereinId })).toBe(0);
  });
});

describe('Wiederholte Rabattkorrekturen (#206)', () => {
  it('berücksichtigt einen historischen Prozent- und Zusatzrabatt bei zwei Gutschriften', async () => {
    const f = await fixture();
    const v = f.eigene[1], id = new ObjectId();
    const positionen = [v.positionen[0], { artikelId: new ObjectId().toHexString(), groesseId: v.positionen[0].groesseId, einzelpreis: 40, menge: 1, positionsbetrag: 40 }];
    await db.collection(names[0]).deleteMany({ vereinId: f.vereinId, _id: { $ne: v._id } });
    await db.collection(names[0]).updateOne({ _id: v._id, vereinId: f.vereinId }, { $set: {
      positionen, rechnungId: id.toHexString(), zwischentotal: 125, endbetrag: 98, restbetragBekannt: 98,
      rabattTotal: 27, zusaetzlicherRabatt: 10, rabatte: [{ rabattId: 'regel', betrag: 17 }],
      rabattRegelSnapshot: [{ rabattId: 'regel', rabattart: 'prozent', wert: 20, geltungsbereich: 'artikel', einmaligProMitglied: false }],
      rabattAbschnitte: [{ positionsIndex: 0, abStueck: 0, menge: 1, rabattRappen: 1700, regelId: 'regel' }],
      rabattUrsprungsbasis: [
        { bruttoRappen: 8500, einzelpreisRappen: 8500, ursprungsMenge: 1, regelRabattRappen: 1700, manuellerRabattRappen: 630 },
        { bruttoRappen: 4000, einzelpreisRappen: 4000, ursprungsMenge: 1, regelRabattRappen: 0, manuellerRabattRappen: 370 }
      ]
    } });
    await db.collection(names[1]).insertOne({ _id: id, vereinId: f.vereinId, verkaufId: v._id.toHexString(), rechnungsnummer: id.toHexString(), gesamtbetrag: 98, bezahltBetrag: 0, positionen });
    for (const [neu, differenzRappen] of [[75,800],[70,400]]) {
      const preview = await (await POST(f.ctx({ neu }))).json();
      expect(preview.differenzRappen).toBe(differenzRappen);
      const auftragId = randomUUID();
      expect((await vorbereiten(f.ctx({ neu, auftragId, fingerabdruck: preview.fingerabdruck, ausgeschlossen: [] }))).status).toBe(201);
      const session = client.startSession();
      try { await session.withTransaction(() => bucheVorbereitetenPreisAuftrag(db, session, f.vereinId, auftragId, 'test')); }
      finally { await session.endSession(); }
    }
    const credits = await db.collection(names[2]).find({ vereinId: f.vereinId }).toArray();
    expect(credits.map(g => g.betrag).sort((a,b) => a-b)).toEqual([4,8]);
    expect(await db.collection(names[1]).findOne({ _id: id })).toMatchObject({ gesamtbetrag: 98, positionen });
  });
});
