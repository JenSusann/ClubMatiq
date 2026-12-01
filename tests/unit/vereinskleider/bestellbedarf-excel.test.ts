import { beforeEach, describe, expect, it, vi } from 'vitest';
import ExcelJS from 'exceljs';
const m = vi.hoisted(() => ({ permission: vi.fn(), overview: vi.fn(), find: vi.fn(), collection: vi.fn() }));
vi.mock('../../../src/lib/server/berechtigungen', () => ({ pruefeBerechtigung: m.permission }));
vi.mock('../../../src/lib/server/bestellbedarf-uebersicht', () => ({ ladeUebersicht: m.overview }));
vi.mock('../../../src/lib/server/mongodb', () => ({ db: { collection: m.collection } }));
import { GET } from '../../../src/routes/api/vereinskleider/bestellbedarf/excel/+server';
const base = { artikelname:'Shirt', groesseId:'g1', kategorieId:'k1', lieferantId:'l1', lieferantName:'A', offen:5, bestand:3, reserviert:1, verfuegbar:1, ausstehend:1, entwurf:0, nachbestellen:2 };
const rows = [base, {...base, artikelname:'Hose', groesseId:'g2', kategorieId:'k2', lieferantId:'l2', nachbestellen:0}, {...base, artikelname:'Jacke', groesseId:null,kategorieId:null,lieferantId:null,lieferantName:null,bestand:null}, {...base,artikelname:'Alt',offen:0}, {...base,artikelname:'Cap',groesseId:'g3',kategorieId:'k3'}, {...base,artikelname:'Top',groesseId:'g4',kategorieId:'k4'}];
const call = (query='') => GET({locals:{benutzer:{vereinId:'v1'}},url:new URL('http://localhost/?'+query)} as never);
async function read(query='') {
 const r=await call(query); expect(r.status).toBe(200);
 expect(r.headers.get('cache-control')).toBe('private, no-store');
 const w=new ExcelJS.Workbook(); await w.xlsx.load(await r.arrayBuffer());
 return w.getWorksheet('Bestellbedarf')!;
}
beforeEach(()=>{
 vi.resetAllMocks(); m.permission.mockReturnValue(null); m.overview.mockResolvedValue({bedarf:rows});
 m.collection.mockImplementation((name:string)=>({find:(filter:unknown)=>{m.find(name,filter);return {toArray:async()=>name==='groessen'?[{_id:'g1',bezeichnung:'M'},{_id:'g2',name:'L'},{_id:'g4'}]:[{_id:'k1',name:'Kleider'},{_id:'k2',bezeichnung:'Hosen'},{_id:'k4'}]};}}));
});
describe('Bestellbedarf Excel',()=>{
 it('exportiert offene Mengen und echte numerische Zellen mit Stammdaten',async()=>{
  const s=await read();expect(s.rowCount).toBe(6);expect(s.getRow(2).values).toEqual([, 'Shirt','M','Kleider','A',5,3,1,1,1,0,2]);
  expect(s.getCell('B3').value).toBe('L');expect(s.getCell('C3').value).toBe('Hosen');
  expect(s.getCell('B4').value).toBe('–');expect(s.getCell('F4').value).toBe('Unbekannt');
  expect(s.getCell('B5').value).toBe('g3');expect(s.getCell('C5').value).toBe('k3');
  expect(s.getCell('B6').value).toBe('g4');expect(s.getCell('C6').value).toBe('k4');
  expect(m.overview).toHaveBeenCalledWith('v1');expect(m.find).toHaveBeenCalledWith('groessen',{vereinId:'v1'});expect(m.find).toHaveBeenCalledWith('kategorien',{vereinId:'v1'});
 });
 it.each([['suche=%20SHIRT%20',1],['kategorie=k2',1],['groesse=g1',1],['lieferant=l2',1],['nurFehlmengen=true',4],['groesse=-&lieferant=-',1],['suche=unbekannt',0],['kategorie=k1&groesse=g1&lieferant=l1&nurFehlmengen=true',1]])('filtert %s',async(q,n)=>{expect((await read(q)).rowCount).toBe(n+1);});
 it('verweigert Zugriff vor Datenbankzugriff',async()=>{m.permission.mockReturnValue(new Response(null,{status:403}));expect((await call()).status).toBe(403);expect(m.overview).not.toHaveBeenCalled();});
 it('meldet Datenbankfehler',async()=>{m.overview.mockRejectedValue(new Error('DB'));expect((await call()).status).toBe(500);});
});
