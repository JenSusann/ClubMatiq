import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import { erstelleVereinskleiderExcel, type ExportVerkauf, type ExportAuswahl, type ExportRechnung, type ExportGutschrift } from '../../src/lib/server/vereinskleider-excel';

const id = '123456789012345678901234';
function verkauf(): ExportVerkauf {
  return {
    _id: id, erstelltAm: '2026-11-30T23:30:00Z', kaeufer: 'Testmitglied', riegen: ['TI','TU'],
    positionen: [
      { artikelname: 'Shirt', groesseId: 'm', menge: 1, einzelpreis: 30, positionsbetrag: 30, verkaufsart: 'bestellung' },
      { artikelname: 'Hose', groesseId: null, menge: 2, einzelpreis: null, preisOffen: true, positionsbetrag: 0, verkaufsart: 'bestellung' }
    ],
    positionsRabatte: [
      { bruttoRappen: 3000, regelRabattRappen: 3000, manuellerRabattRappen: 0 },
      { bruttoRappen: null, regelRabattRappen: 0, manuellerRabattRappen: 0 }
    ],
    erstbezugsPositionen: [{ positionsIndex: 0, anspruch: 'gruppe:ti' }],
    rabattTotal: 30, endbetrag: 0, bezahltBetrag: 0, zahlungsstatus: 'offen'
  };
}
async function lesen(v = verkauf(), auswahl: ExportAuswahl[] = [{vorgangId:id,positionsIndex:0},{vorgangId:id,positionsIndex:1}], rechnungen: ExportRechnung[] = [], gutschriften: ExportGutschrift[] = []) {
  const bytes = await erstelleVereinskleiderExcel([v], auswahl, new Map([['m','M']]), rechnungen, gutschriften);
  const w = new ExcelJS.Workbook();
  await w.xlsx.load(bytes);
  return w;
}
describe('Vereinskleider Excel', () => {
  it('erstellt sechs lesbare Tabellenblätter', async () => {
    const w = await lesen();
    expect(w.worksheets.map(s=>s.name)).toEqual(['Bestellpositionen','Verkaufsvorgänge','Rechnungen','Stornierungen','Retouren','Gutschriften']);
  });
  it('exportiert mehrzeilige Bemerkungen als Text in beiden Tabellen', async () => {
    const v = verkauf();
    v.bemerkung = '=Namensdruck\nSeparat verpacken';
    const w = await lesen(v);
    const p = w.getWorksheet('Bestellpositionen')!;
    const s = w.getWorksheet('Verkaufsvorgänge')!;
    expect(p.getCell('T1').value).toBe('Bemerkung');
    expect(s.getCell('L1').value).toBe('Bemerkung');
    expect(p.getCell('T2').value).toBe(v.bemerkung);
    expect(p.getCell('T3').value).toBe(v.bemerkung);
    expect(s.getCell('L2').value).toBe(v.bemerkung);
    expect(p.getCell('T2').alignment.wrapText).toBe(true);
  });
  it('exportiert kostenlose Erstbezüge numerisch', async () => {
    const s = (await lesen()).getWorksheet('Bestellpositionen')!;
    expect(s.getCell('N2').value).toBe(30);
    expect(s.getCell('P2').value).toBe(30);
    expect(s.getCell('Q2').value).toBe(0);
    expect(s.getCell('R2').value).toBe('gruppe:ti');
    expect(s.getCell('Q2').numFmt).toContain('CHF');
  });
  it('lässt offene Preise und Beträge leer', async () => {
    const s = (await lesen()).getWorksheet('Bestellpositionen')!;
    for (const c of ['N3','O3','P3','Q3']) expect(s.getCell(c).value).toBeNull();
    expect(s.getCell('S3').value).toBe('Offen');
  });
  it('erfindet keine historischen Positionsrabatte', async () => {
    const v = verkauf(); delete v.positionsRabatte;
    const w = await lesen(v);
    expect(w.getWorksheet('Bestellpositionen')!.getCell('P2').value).toBeNull();
    expect(w.getWorksheet('Verkaufsvorgänge')!.getCell('G2').value).toBe(30);
  });
  it('summiert Regel- und manuelle Positionsrabatte', async () => {
    const v = verkauf(); v.positionsRabatte![0] = {bruttoRappen:3000,regelRabattRappen:500,manuellerRabattRappen:250};
    const s = (await lesen(v)).getWorksheet('Bestellpositionen')!;
    expect(s.getCell('P2').value).toBe(7.5);
    expect(s.getCell('Q2').value).toBe(22.5);
  });
  it('exportiert nur gewählte Positionen und Verkaufssumme einmal', async () => {
    const w = await lesen(verkauf(),[{vorgangId:id,positionsIndex:1}]);
    expect(w.getWorksheet('Bestellpositionen')!.rowCount).toBe(2);
    expect(w.getWorksheet('Bestellpositionen')!.getCell('F2').value).toBe('Hose');
    expect(w.getWorksheet('Verkaufsvorgänge')!.rowCount).toBe(2);
    expect(w.getWorksheet('Verkaufsvorgänge')!.getCell('E2').value).toBe(1);
    expect(w.getWorksheet('Verkaufsvorgänge')!.getCell('F2').value).toBe(2);
  });
  it('verwendet Schweizer Datum und Grössenbezeichnung', async () => {
    const s = (await lesen()).getWorksheet('Bestellpositionen')!;
    expect(s.getCell('C2').value).toBe('2026-12-01');
    expect(s.getCell('G2').value).toBe('M');
    expect(s.getCell('G3').value).toBe('Ohne Grösse');
  });
  it('exportiert Teilrechnungen und Gutschriften ohne Duplikate oder fremde Vorgänge', async () => {
    const r: ExportRechnung = {_id:'r1',verkaufId:id,rechnungstranche:true,gesamtbetrag:20,bezahltBetrag:10};
    const g: ExportGutschrift = {_id:'g1',verkaufId:id,rechnungId:'r1',betrag:5,rueckerstattetBetrag:2};
    const w = await lesen(verkauf(),undefined,[r,r,{...r,_id:'r2',gesamtbetrag:10},{...r,_id:'fremd',verkaufId:'fremd'}],[g,g,{...g,_id:'fremd',verkaufId:'fremd'}]);
    expect(w.getWorksheet('Rechnungen')!.rowCount).toBe(3);
    expect(w.getWorksheet('Rechnungen')!.getCell('E2').value).toBe('Ja');
    expect(w.getWorksheet('Gutschriften')!.rowCount).toBe(2);
    expect(w.getWorksheet('Gutschriften')!.getCell('I2').value).toBe(2);
  });
  it('exportiert Stornierungen und Retouren nur für ausgewählte Positionen', async () => {
    const v = verkauf();
    v.stornierungen = [{positionsIndex:0,menge:1,grund:'Test',rabattKorrektur:30},{positionsIndex:1,menge:1}];
    v.retouren = [{positionsIndex:0,menge:1,betrag:0,wiederverkaufbar:true},{positionsIndex:1,menge:1}];
    const w = await lesen(v,[{vorgangId:id,positionsIndex:0}]);
    expect(w.getWorksheet('Stornierungen')!.rowCount).toBe(2);
    expect(w.getWorksheet('Stornierungen')!.getCell('F2').value).toBe(30);
    expect(w.getWorksheet('Retouren')!.rowCount).toBe(2);
    expect(w.getWorksheet('Retouren')!.getCell('G2').value).toBe(0);
  });
});
