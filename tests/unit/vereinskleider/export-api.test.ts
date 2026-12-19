import { beforeEach, describe, expect, it, vi } from 'vitest';
import ExcelJS from 'exceljs';
import { erstelleVereinskleiderExcel, type ExportVerkauf } from '../../../src/lib/server/vereinskleider-excel';
const m = vi.hoisted(() => ({ permission: vi.fn(), fetch: vi.fn() }));
vi.mock('../../../src/lib/server/berechtigungen', () => ({ pruefeBerechtigung: m.permission }));
import { GET } from '../../../src/routes/api/vereinskleider/export/+server';
const id = '507f1f77bcf86cd799439011';
const sale = (extra: Partial<ExportVerkauf> = {}): ExportVerkauf => ({ _id: id, erstelltAm: '2026-11-10T12:00:00Z', kaeufer: 'Max', riegen: ['Aktive'], endbetrag: 40, rabattTotal: 0, bezahltBetrag: 20, positionen: [{ artikelname: 'Shirt', groesseId: 'g1', menge: 2, einzelpreis: 20, positionsbetrag: 40, verkaufsart: 'direkt' }], ...extra });
const response = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status });
const run = (query = '') => GET({ locals: { benutzer: { vereinId: id } }, url: new URL('http://localhost/api/vereinskleider/export'+query), fetch: m.fetch } as never);
const page = (sales: ExportVerkauf[], gesamt = sales.length, seiten = 1) => response({verkaeufe:sales,gesamt,seiten});
const mockPages = (pages: ExportVerkauf[][]) => {
 const all = pages.flat();
 m.fetch.mockImplementation(async (url: string, init?: RequestInit) => {
  if (url === '/api/vereinskleider/bestellungen/excel') {
   const buffer = await erstelleVereinskleiderExcel(all, JSON.parse(String(init?.body)).positionen, new Map([['g1','M']]));
   return new Response(new Uint8Array(buffer), {headers:{'content-type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}});
  }
  const i = Number(new URL('http://localhost'+url).searchParams.get('seite'))-1;
  return page(pages[i] ?? [],all.length,pages.length);
 });
};
beforeEach(() => {vi.resetAllMocks();m.permission.mockReturnValue(null);mockPages([[sale()]]);});
describe('Historienexport – gemeinsamer Excel-Generator', () => {
 it('verweigert fehlende Berechtigung',async()=>{m.permission.mockReturnValue(response({},403));expect((await run()).status).toBe(403);expect(m.fetch).not.toHaveBeenCalled();});
 it('verweigert fehlendes Finanzleserecht vor dem Abruf der Historie',async()=>{
  m.permission.mockImplementation((_benutzer, recht) => recht === 'finanzen:lesen' ? response({},403) : null);
  expect((await run()).status).toBe(403);
  expect(m.permission.mock.calls.map(([, recht]) => recht)).toEqual(['kleiderhistorie:exportieren','finanzen:lesen']);
  expect(m.fetch).not.toHaveBeenCalled();
 });
 it('verweigert nicht angemeldete Anfragen vor dem Abruf der Historie',async()=>{
  m.permission.mockReturnValue(response({},401));
  expect((await GET({locals:{benutzer:null},url:new URL('http://localhost/api/vereinskleider/export'),fetch:m.fetch} as never)).status).toBe(401);
  expect(m.fetch).not.toHaveBeenCalled();
 });
 it('erstellt sechs Blätter mit korrekten Positionen und Beträgen',async()=>{const r=await run();expect(r.status).toBe(200);expect(r.headers.get('content-type')).toContain('spreadsheetml');const w=new ExcelJS.Workbook();await w.xlsx.load(await r.arrayBuffer());expect(w.worksheets.map(s=>s.name)).toEqual(['Bestellpositionen','Verkaufsvorgänge','Rechnungen','Stornierungen','Retouren','Gutschriften']);expect(w.getWorksheet('Bestellpositionen')?.getCell('G2').value).toBe('M');expect(w.getWorksheet('Bestellpositionen')?.getCell('Q2').value).toBe(40);expect(w.getWorksheet('Verkaufsvorgänge')?.getCell('I2').value).toBe(20);});
 it('leitet alle sechs erlaubten Filter weiter',async()=>{await run('?suche=ball&art=direkt&zahlung=offen&riege=Aktive&von=2026-01-01&bis=2026-12-31&ignorieren=ja');const p=new URL('http://localhost'+m.fetch.mock.calls[0][0]).searchParams;expect(Object.fromEntries(p)).toEqual({suche:'ball',art:'direkt',zahlung:'offen',riege:'Aktive',von:'2026-01-01',bis:'2026-12-31',seite:'1'});});
 it('exportiert alle Seiten und Positionsindizes',async()=>{const second=sale({_id:'507f1f77bcf86cd799439012',positionen:[...sale().positionen,...sale().positionen]});mockPages([[sale()],[second]]);expect((await run('?art=direkt')).status).toBe(200);expect(m.fetch.mock.calls[1][0]).toContain('art=direkt');expect(m.fetch.mock.calls[1][0]).toContain('seite=2');expect(JSON.parse(m.fetch.mock.calls[2][1].body)).toEqual({positionen:[{vorgangId:id,positionsIndex:0},{vorgangId:second._id,positionsIndex:0},{vorgangId:second._id,positionsIndex:1}]});});
 it.each([403,500])('leitet Historienfehler %i weiter',async status=>{m.fetch.mockResolvedValue(response({fehler:'Fehler'},status));expect((await run()).status).toBe(status);});
 it('nutzt Standardmeldung bei fehlendem Fehlertext',async()=>{m.fetch.mockResolvedValue(response({},502));expect((await (await run()).json()).fehler).toContain('nicht geladen');});
 it('leitet Fehler der Folgeseite weiter',async()=>{m.fetch.mockResolvedValueOnce(page([sale()],2,2)).mockResolvedValueOnce(response({fehler:'Seite defekt'},503));expect((await run()).status).toBe(503);});
 it('nutzt Standardmeldung für Folgeseite',async()=>{m.fetch.mockResolvedValueOnce(page([sale()],2,2)).mockResolvedValueOnce(response({},502));expect((await (await run()).json()).fehler).toContain('Seite 2');});
 it('erkennt inkonsistente Gesamtzahl',async()=>{m.fetch.mockResolvedValue(page([sale()],2));expect((await run()).status).toBe(409);});
 it('erkennt doppelte Verkäufe über Seiten hinweg',async()=>{mockPages([[sale()],[sale()]]);expect((await run()).status).toBe(409);});
 it('verweigert mehr als 5000 Verkäufe',async()=>{m.fetch.mockResolvedValue(page([],5001));expect((await run()).status).toBe(400);});
 it('prüft Konsistenz bei exakt 5000 Verkäufen',async()=>{m.fetch.mockResolvedValue(page([],5000));expect((await run()).status).toBe(409);});
 it('verweigert mehr als 5000 Positionen',async()=>{m.fetch.mockResolvedValue(page([sale({positionen:Array(5001).fill(sale().positionen[0])})]));expect((await run()).status).toBe(400);});
 it.each([{}, {gesamt:0,seiten:1}, {gesamt:0,seiten:0,verkaeufe:[]}])('verweigert leere Historie %j',async data=>{m.fetch.mockResolvedValue(response(data));expect((await run()).status).toBe(400);});
 it('verweigert Verkauf ohne Positionen',async()=>{m.fetch.mockResolvedValue(page([sale({positionen:[]})]));expect((await run()).status).toBe(400);});
 it('behandelt fehlende Positionsliste',async()=>{m.fetch.mockResolvedValue(response({gesamt:1,seiten:1,verkaeufe:[{_id:id}]}));expect((await run()).status).toBe(400);});
 it('behandelt fehlende Liste auf Folgeseite',async()=>{m.fetch.mockResolvedValueOnce(page([],0,2)).mockResolvedValueOnce(response({}));expect((await run()).status).toBe(400);});
 it.each([400,403,404,409,500])('leitet Generatorstatus %i unverändert weiter',async status=>{m.fetch.mockResolvedValueOnce(page([sale()])).mockResolvedValueOnce(response({fehler:'Generator'},status));const r=await run();expect(r.status).toBe(status);expect((await r.json()).fehler).toBe('Generator');});
 it('meldet Netzwerkfehler als 500',async()=>{m.fetch.mockRejectedValue(new Error('network'));expect((await run()).status).toBe(500);});
});
