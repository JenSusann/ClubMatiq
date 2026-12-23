import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';
const m=vi.hoisted(()=>({collection:vi.fn(),findOne:vi.fn(),find:vi.fn(),sort:vi.fn(),toArray:vi.fn(),speichern:vi.fn()}));
vi.mock('../../../src/lib/server/mongodb',()=>({db:{collection:m.collection}}));
vi.mock('../../../src/lib/server/inventarbewertung',()=>({bewertungSpeichern:m.speichern}));
import { GET as liste, POST } from '../../../src/routes/api/inventarbewertung/stichtage/+server';
import { GET } from '../../../src/routes/api/inventarbewertung/stichtage/[id]/+server';
const id=new ObjectId().toString();
const locals={benutzer:{id:'admin-a',vereinId:'verein-a',rolle:'admin'}};
const event=(format='json')=>({locals,params:{id},url:new URL('http://localhost/?format='+format)} as never);
beforeEach(()=>{vi.resetAllMocks();m.collection.mockReturnValue(m);m.find.mockReturnValue(m);m.sort.mockReturnValue(m);vi.spyOn(console,'error').mockImplementation(()=>{});});
afterEach(()=>vi.restoreAllMocks());
describe('Inventarbewertung – Fehlerpfade',()=>{
 it('liefert bei Listenfehlern eine generische Antwort',async()=>{
  m.toArray.mockRejectedValue(new Error('interne DB-Information'));
  const res=await liste(event());
  expect(res.status).toBe(500);
  expect(await res.json()).toEqual({fehler:'Bewertungsaufnahmen konnten nicht geladen werden.'});
 });
 it('lädt und liefert nur freigegebene Metadaten',async()=>{
  const zeit=new Date('2026-12-17T12:00:00Z');
  m.toArray.mockResolvedValue([{_id:new ObjectId(id),aufgenommenAm:zeit,vereinId:'verein-a',aufgenommenVon:'u',intern:'privat',zeilen:[]}]);
  const res=await liste(event());
  expect(res.status).toBe(200);
  expect(res.headers.get('Cache-Control')).toBe('private, no-store');
  expect(await res.json()).toEqual([{_id:id,aufgenommenAm:zeit.toISOString()}]);
  expect(m.find).toHaveBeenCalledWith({vereinId:'verein-a'},{projection:{_id:1,aufgenommenAm:1,automatischDatum:1}});
 });
 it('liefert nur freigegebene historische Felder, auch in Zeilen',async()=>{
  const zeit=new Date('2026-12-17T12:00:00Z');
  const z={artikelId:id,artikel:'Ball',kategorie:'Sport',lagerort:'Halle',groesse:'',menge:2,einzelwert:3,gesamtwert:6};
  m.findOne.mockResolvedValue({_id:new ObjectId(id),aufgenommenAm:zeit,vereinId:'verein-a',aufgenommenVon:'u',intern:'privat',zeilen:[{...z,intern:'privat'}]});
  const res=await GET(event());
  expect(res.status).toBe(200);
  expect(res.headers.get('Cache-Control')).toBe('private, no-store');
  expect(await res.json()).toEqual({_id:id,aufgenommenAm:zeit.toISOString(),zeilen:[z]});
 });
 it('meldet fehlgeschlagene Speicherung ohne interne Fehlerdetails',async()=>{
  m.speichern.mockRejectedValue(new Error('interner Datenbankfehler'));
  const res=await POST(event());
  expect(res.status).toBe(500);
  expect(await res.json()).toEqual({fehler:'Bewertungsaufnahme konnte nicht gespeichert werden.'});
  expect(m.speichern).toHaveBeenCalledWith('verein-a','admin-a');
 });
 it('meldet fehlgeschlagenen historischen Abruf',async()=>{
  m.findOne.mockRejectedValue(new Error('interner Datenbankfehler'));
  const res=await GET(event());
  expect(res.status).toBe(500);
  expect(await res.json()).toEqual({fehler:'Bewertungsaufnahme konnte nicht geladen werden.'});
  expect(m.findOne).toHaveBeenCalledWith({_id:new ObjectId(id),vereinId:'verein-a'},{projection:expect.objectContaining({'zeilen.artikelId':1,'zeilen.gesamtwert':1})});
 });
 it('meldet beschädigte historische Daten beim CSV-Export',async()=>{
  m.findOne.mockResolvedValue({aufgenommenAm:'ungueltig',zeilen:[]});
  expect((await GET(event('csv'))).status).toBe(500);
 });
 it('maskiert Formeln und Anführungszeichen und kennzeichnet fehlende Preise',async()=>{
  m.findOne.mockResolvedValue({aufgenommenAm:new Date('2026-11-27T23:30:00Z'),zeilen:[{artikel:'=1+1',kategorie:'A"B',lagerort:'Lager',groesse:'',menge:2,einzelwert:null,gesamtwert:null}]});
  const res=await GET(event('csv'));
  expect(res.status).toBe(200);
  const csv=await res.text();
  expect(csv).toContain('"\'=1+1";"A""B";"Lager";"";"2";"";"";"Ja";"2026-11-28"');
  expect(res.headers.get('cache-control')).toBe('no-store');
 });
});
