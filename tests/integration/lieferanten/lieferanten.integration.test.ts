import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';
const m = vi.hoisted(() => ({ collection: vi.fn(), findOne: vi.fn(), find: vi.fn(), sort: vi.fn(), toArray: vi.fn(), countDocuments: vi.fn(), updateOne: vi.fn(), insertOne: vi.fn(), insertMany: vi.fn(), deleteOne: vi.fn(), deleteMany: vi.fn(), withTransaction: vi.fn(), endSession: vi.fn(), startSession: vi.fn() }));
vi.mock('../../../src/lib/server/mongodb', () => ({ db: { collection: m.collection }, client: { startSession: m.startSession } }));
const id = new ObjectId().toHexString();
const id2 = new ObjectId().toHexString();
const vereinId = new ObjectId().toHexString();
const benutzer = { id: new ObjectId().toHexString(), vereinId, rolle: 'admin' };
const ctx = (method: string, data?: unknown, itemId=id) => ({ params: { id: itemId }, locals: { benutzer }, request: new Request('http://localhost/api/test', { method, ...(method !== 'GET' && method !== 'DELETE' ? { headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) } : {}) }) }) as never;
beforeEach(() => {
 vi.resetAllMocks(); vi.spyOn(console, 'error').mockImplementation(() => {});
 m.collection.mockReturnValue(m); m.find.mockReturnValue(m); m.sort.mockReturnValue(m); m.toArray.mockResolvedValue([]);
 m.findOne.mockResolvedValue(null); m.countDocuments.mockResolvedValue(0); m.updateOne.mockResolvedValue({ matchedCount: 1, modifiedCount: 1 });
 m.insertOne.mockResolvedValue({ insertedId: new ObjectId() }); m.insertMany.mockResolvedValue({ insertedCount: 1 });
 m.deleteOne.mockResolvedValue({ deletedCount: 1 }); m.deleteMany.mockResolvedValue({ deletedCount: 1 });
 m.withTransaction.mockImplementation(async (cb: () => Promise<void>) => { await cb(); });
 m.startSession.mockReturnValue({ withTransaction: m.withTransaction, endSession: m.endSession });
});
import { GET, POST, PATCH, DELETE } from '../../../src/routes/api/lieferanten/+server';
const req = (method: 'POST'|'PATCH'|'DELETE', d: unknown) => ({ ...(ctx('GET') as object), request: new Request('http://localhost/api/lieferanten', {method,headers:{'content-type':'application/json'},body:JSON.stringify(d)}) }) as never;
const good = { name:'Testlieferant', kontaktperson:'', email:'', telefon:'', bemerkung:'' };
describe('Lieferanten zusätzliche Fälle', () => {
 it.each([null,[],4,'x'])('POST ungültiges Objekt %j',async d=>{expect((await POST(req('POST',d))).status).toBe(400)});
 it.each(['name','kontaktperson','email','telefon','bemerkung'])('POST ungültiger Feldtyp %s',async feld=>{expect((await POST(req('POST',{...good,[feld]:123}))).status).toBe(400)});
 it.each([{name:'x'.repeat(151)},{kontaktperson:'x'.repeat(151)},{email:'x'.repeat(255)},{telefon:'x'.repeat(61)},{bemerkung:'x'.repeat(2001)},{email:'invalid'}])('POST ungültige Feldlänge/Email %j',async d=>{expect((await POST(req('POST',{...good,...d}))).status).toBe(400)});
 it('POST maskiert Regex-Zeichen',async()=>{const r=await POST(req('POST',{...good,name:' A (B)+ '}));expect(r.status).toBe(201);expect(m.findOne).toHaveBeenCalledWith(expect.objectContaining({name:expect.objectContaining({$regex: '^A \\(B\\)\\+$'})}));});
 it('POST Duplikat',async()=>{m.findOne.mockResolvedValueOnce({_id:new ObjectId()});expect((await POST(req('POST',good))).status).toBe(409)});
 it('POST DB Fehler',async()=>{m.findOne.mockRejectedValueOnce(new Error('DB'));expect((await POST(req('POST',good))).status).toBe(500)});
 it('GET DB Fehler',async()=>{m.toArray.mockRejectedValueOnce(new Error('DB'));expect((await GET(ctx('GET'))).status).toBe(500)});
 it.each([null,[],4])('PATCH ungültiges Objekt %j',async d=>{expect((await PATCH(req('PATCH',d))).status).toBe(400)});
 it.each(['falsch',123,null])('PATCH ungültige ID %j',async id=>{expect((await PATCH(req('PATCH',{...good,id}))).status).toBe(400)});
 it('PATCH kein Treffer',async()=>{m.updateOne.mockResolvedValueOnce({matchedCount:0});expect((await PATCH(req('PATCH',{...good,id}))).status).toBe(404)});
 it('PATCH Datenbankfehler',async()=>{m.updateOne.mockRejectedValueOnce(new Error('DB'));expect((await PATCH(req('PATCH',{...good,id}))).status).toBe(500)});
 it('PATCH erfolgreich',async()=>{expect((await PATCH(req('PATCH',{...good,id}))).status).toBe(200)});
 it.each([null,[],4,{id:'falsch'}])('DELETE ungültige Eingabe %j',async d=>{expect((await DELETE(req('DELETE',d))).status).toBe(400)});
 it('DELETE in Sammelbestellung referenziert',async()=>{m.findOne.mockResolvedValueOnce(null).mockResolvedValueOnce({_id:new ObjectId()});expect((await DELETE(req('DELETE',{id}))).status).toBe(409)});
 it('DELETE kein Treffer',async()=>{m.deleteOne.mockResolvedValueOnce({deletedCount:0});expect((await DELETE(req('DELETE',{id}))).status).toBe(404)});
 it('DELETE Datenbankfehler',async()=>{m.findOne.mockRejectedValueOnce(new Error('DB'));expect((await DELETE(req('DELETE',{id}))).status).toBe(500)});
 it('DELETE erfolgreich',async()=>{expect((await DELETE(req('DELETE',{id}))).status).toBe(200)});
});

describe('Kassier – eingeschränkte Lieferantensicht (#79)', () => {
 const kassier = (method: 'GET'|'POST'|'PATCH'|'DELETE') => ({
   ...(method === 'GET' ? ctx('GET') as object : req(method, {...good,id}) as object),
   locals: { benutzer: {...benutzer, rolle: 'kassier'} }
 }) as never;
 it('liefert ausschliesslich ID und Name des eigenen Vereins', async () => {
   m.toArray.mockResolvedValueOnce([{_id:new ObjectId(id), vereinId, name:'Testlieferant', kontaktperson:'Privat', email:'test@example.invalid', telefon:'123', bemerkung:'Intern'}]);
   const response = await GET(kassier('GET'));
   expect(response.status).toBe(200);
   expect(await response.json()).toEqual([{_id:id,name:'Testlieferant'}]);
   expect(m.find).toHaveBeenCalledWith({vereinId}, { projection: { _id: 1, name: 1 } });
 });
 it.each([['POST',POST],['PATCH',PATCH],['DELETE',DELETE]] as const)('verweigert %s vor Datenbankzugriff', async (method, handler) => {
   expect((await handler(kassier(method))).status).toBe(403);
   expect(m.collection).not.toHaveBeenCalled();
 });
});
