import { beforeEach, expect, it, vi } from 'vitest';
const m = vi.hoisted(() => ({ collection: vi.fn(), find: vi.fn(), project: vi.fn(), sort: vi.fn(), toArray: vi.fn() }));
vi.mock('../../../src/lib/server/mongodb', () => ({ db: { collection: m.collection } }));
import { GET } from '../../../src/routes/api/vereinskleider/bestand/+server';
beforeEach(() => {
 vi.resetAllMocks();
 m.collection.mockReturnValue({find:m.find});
 m.find.mockReturnValue({project:m.project});
 m.project.mockReturnValue({sort:m.sort,toArray:m.toArray});
 m.sort.mockReturnValue({toArray:m.toArray});
 m.toArray.mockResolvedValueOnce([{_id:'a',einzelwert:42}]).mockResolvedValueOnce([{_id:'v',artikelId:'a',einzelwert:43}]).mockResolvedValueOnce([]).mockResolvedValueOnce([]);
});
it.each([false,true])('Bestandsdaten: Einkaufspreise nur mit Kostenrecht (%s)',async kosten=>{
 const r=await GET({locals:{benutzer:{rolle:'mitglied',vereinId:'verein-a',profilrechte:['kleiderbestand:lesen',...(kosten?['kleiderbestand:einkaufspreise_lesen']:[])]}}} as never);
 expect(r.status).toBe(200);
 const d=await r.json();
 expect(d.artikel[0].einzelwert).toBe(kosten?42:undefined);
 expect(d.artikel[0].varianten[0].einzelwert).toBe(kosten?43:undefined);
 expect(m.find).toHaveBeenCalledWith({vereinId:'verein-a',istVereinskleidung:true});
 expect(m.find).toHaveBeenCalledWith({vereinId:'verein-a',artikelId:{$in:['a']}});
});
it('verweigert fachfremden Bestandszugriff vor Datenbankabfrage',async()=>{
 const r=await GET({locals:{benutzer:{rolle:'mitglied',vereinId:'verein-a',profilrechte:['inventar:lesen']}}} as never);
 expect(r.status).toBe(403);
 expect(m.collection).not.toHaveBeenCalled();
});
