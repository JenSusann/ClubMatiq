import { describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';
import ExcelJS from 'exceljs';
import { db, client } from '../../src/lib/server/mongodb';
vi.mock('../../src/lib/server/berechtigungen', () => ({ pruefeBerechtigung: () => undefined }));
import { POST } from '../../src/routes/api/vereinskleider/bestellungen/excel/+server';

describe('Vereinskleider Excel MongoDB', () => {
  it('exportiert ausschliesslich Daten des eigenen Vereins und verändert keine Verkaufsdaten', async () => {
    if (db.databaseName !== 'clubmatiq_test') throw new Error('Integrationstest nur in clubmatiq_test erlaubt.');
    const vereinId = new ObjectId().toString();
    const fremd = new ObjectId().toString();
    const id = new ObjectId(), fremdId = new ObjectId(), groesseId = new ObjectId();
    const collections = ['vereinskleider_verkaeufe','groessen','vereinskleider_rechnungen','vereinskleider_gutschriften'];
    const verkauf = {
      _id:id, vereinId, erstelltAm:new Date(), kaeufer:'Excel Test', riegen:['TI'],
      positionen:[{artikelname:'Shirt',groesseId:groesseId.toString(),menge:2,einzelpreis:25,positionsbetrag:50,verkaufsart:'bestellung'}],
      rabattTotal:0,endbetrag:50,bezahltBetrag:10,zahlungsstatus:'offen'
    };
    const anfrage = (vorgangId: string) => POST({
      request:new Request('http://localhost/api/vereinskleider/bestellungen/excel',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({positionen:[{vorgangId,positionsIndex:0}]})
      }),locals:{benutzer:{vereinId}}
    } as Parameters<typeof POST>[0]);
    try {
      await db.collection(collections[0]).insertMany([verkauf,{...verkauf,_id:fremdId,vereinId:fremd,kaeufer:'Fremd'}]);
      await db.collection(collections[1]).insertOne({_id:groesseId,vereinId:fremd,bezeichnung:'Fremde Grösse'});
      await db.collection(collections[2]).insertMany([
        {vereinId,verkaufId:id.toString(),rechnungsnummer:'TEST-'+vereinId,gesamtbetrag:50,bezahltBetrag:10},
        {vereinId:fremd,verkaufId:id.toString(),rechnungsnummer:'FREMD-'+fremd,gesamtbetrag:999}
      ]);
      await db.collection(collections[3]).insertMany([
        {vereinId,verkaufId:id.toString(),gutschriftnummer:'GS-'+vereinId,betrag:5},
        {vereinId:fremd,verkaufId:id.toString(),gutschriftnummer:'GS-'+fremd,betrag:999}
      ]);
      const vorher = await db.collection(collections[0]).findOne({_id:id,vereinId});
      const antwort = await anfrage(id.toString());
      expect(antwort.status).toBe(200);
      const w = new ExcelJS.Workbook();
      await w.xlsx.load(Buffer.from(await antwort.arrayBuffer()));
      expect(w.getWorksheet('Bestellpositionen')!.getCell('G2').value).toBe('Unbekannte Grösse');
      expect(w.getWorksheet('Bestellpositionen')!.getCell('Q2').value).toBe(50);
      expect(w.getWorksheet('Rechnungen')!.rowCount).toBe(2);
      expect(w.getWorksheet('Rechnungen')!.getCell('F2').value).toBe(50);
      expect(w.getWorksheet('Gutschriften')!.rowCount).toBe(2);
      expect(w.getWorksheet('Gutschriften')!.getCell('H2').value).toBe(5);
      expect((await anfrage(fremdId.toString())).status).toBe(404);
      expect(await db.collection(collections[0]).findOne({_id:id,vereinId})).toEqual(vorher);
    } finally {
      try {
        for (const name of collections) await db.collection(name).deleteMany({vereinId:{$in:[vereinId,fremd]}});
      } finally { await client.close(); }
    }
  });
});
