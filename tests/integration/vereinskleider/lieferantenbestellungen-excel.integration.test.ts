import { expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';
import ExcelJS from 'exceljs';
import { client, db } from '../../../src/lib/server/mongodb';
import { POST } from '../../../src/routes/api/vereinskleider/sammelbestellungen/excel/+server';

vi.mock('../../../src/lib/server/berechtigungen', () => ({ pruefeBerechtigung: () => null }));

it('exportiert nur eigene Bestellungen und eigene Grössen, ohne Daten zu verändern', async () => {
  if (db.databaseName !== 'clubmatiq_test') throw new Error('Nur clubmatiq_test ist zulässig.');
  const vereinId = new ObjectId().toString();
  const fremd = new ObjectId().toString();
  const eigenId = new ObjectId();
  const fremdId = new ObjectId();
  const groesseId = new ObjectId();
  const fremdeGroesse = new ObjectId();
  const bestellungen = db.collection('vereinskleider_sammelbestellungen');
  const groessen = db.collection('groessen');
  const filter = { vereinId: { $in: [vereinId, fremd] } };
  const exportieren = (ids: ObjectId[]) => POST({
    locals: { benutzer: { vereinId } },
    request: new Request('http://localhost/excel', { method: 'POST', body: JSON.stringify({ bestellungIds: ids.map(id => id.toString()) }) })
  } as Parameters<typeof POST>[0]);
  try {
    await groessen.insertMany([
      { _id: groesseId, vereinId, bezeichnung: 'M' },
      { _id: fremdeGroesse, vereinId: fremd, bezeichnung: 'Fremde Grösse' }
    ]);
    const basis = { status: 'bestellt', erstelltAm: new Date(), aktualisiertAm: new Date(), bemerkung: '', lieferantName: 'Testlieferant' };
    await bestellungen.insertMany([
      { ...basis, _id: eigenId, vereinId, positionen: [
        { artikelId: new ObjectId().toString(), artikelname: 'Eigenes Shirt', groesseId: groesseId.toString(), menge: 3 },
        { artikelId: new ObjectId().toString(), artikelname: 'Eigene Jacke', groesseId: fremdeGroesse.toString(), menge: 1 }
      ] },
      { ...basis, _id: fremdId, vereinId: fremd, positionen: [{ artikelId: new ObjectId().toString(), artikelname: 'Fremder Artikel', groesseId: null, menge: 1 }] }
    ]);
    const vorher = await bestellungen.find(filter).sort({ _id: 1 }).toArray();
    const res = await exportieren([eigenId]);
    expect(res.status).toBe(200);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(await res.arrayBuffer());
    const sheet = workbook.getWorksheet('Lieferantenbestellungen')!;
    expect(sheet.rowCount).toBe(3);
    expect(sheet.getCell('G2').value).toBe('M');
    expect(sheet.getCell('G3').value).toBe('Unbekannte Grösse');
    expect((await exportieren([fremdId])).status).toBe(404);
    expect((await exportieren([eigenId, fremdId])).status).toBe(404);
    expect(await bestellungen.find(filter).sort({ _id: 1 }).toArray()).toEqual(vorher);
  } finally {
    try {
      await bestellungen.deleteMany(filter);
      await groessen.deleteMany(filter);
    } finally { await client.close(); }
  }
}, 60000);
