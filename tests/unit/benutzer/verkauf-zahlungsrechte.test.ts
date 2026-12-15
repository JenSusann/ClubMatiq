import { beforeEach, expect, it, vi } from 'vitest';
const m = vi.hoisted(() => ({ startSession: vi.fn(), collection: vi.fn() }));
vi.mock('../../../src/lib/server/mongodb', () => ({ client: { startSession: m.startSession }, db: { collection: m.collection } }));
import { POST } from '../../../src/routes/api/vereinskleider/+server';
beforeEach(() => vi.clearAllMocks());
it.each(['bar','twint'])('verweigert unmittelbare Zahlung per %s ohne Finanzrecht', async zahlungsart => {
 const daten = { verkaufsart:'direkt', kaeufer:'Test', zahlungsart, zahlungErhalten:true, riegen:['TI'], positionen:[{artikelId:'123456789012345678901234',groesseId:null,menge:1}] };
 const r = await POST({locals:{benutzer:{rolle:'mitglied',vereinId:'verein-a',profilrechte:['kleiderverkauf:erfassen']}},request:new Request('http://localhost/api/vereinskleider',{method:'POST',body:JSON.stringify(daten)})} as never);
 expect(r.status).toBe(403);
 expect(m.startSession).not.toHaveBeenCalled();
 expect(m.collection).not.toHaveBeenCalled();
});
