import { afterEach, describe, expect, it } from 'vitest';
import { ObjectId } from 'mongodb';
import { db } from '../../src/lib/server/mongodb';
import { POST } from '../../src/routes/api/vereinskleider/preiskorrekturen/vorschau/+server';

const vereine: string[] = [];
const names = ['vereinskleider_verkaeufe', 'vereinskleider_rechnungen', 'vereinskleider_gutschriften'];
async function fixture() {
  if (db.databaseName !== 'clubmatiq_test') throw new Error('Nur Testdatenbank erlaubt');
  const vereinId = new ObjectId().toHexString(), fremd = new ObjectId().toHexString();
  vereine.push(vereinId, fremd);
  const artikelId = new ObjectId().toHexString(), groesseId = new ObjectId().toHexString();
  const position = { artikelId, groesseId, einzelpreis: 85, menge: 1 };
  const sale = (v: string, menge: number) => ({
    _id: new ObjectId(), vereinId: v, kaeufer: 'Test', status: 'abgeschlossen',
    zahlungsstatus: 'offen', rabattTotal: 0, zusaetzlicherRabatt: 0, rabatte: [],
    erstelltAm: new Date('2026-12-01T12:00:00Z'), positionen: [{ ...position, menge }]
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
