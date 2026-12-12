import { beforeEach, expect, it, vi } from 'vitest';
const m=vi.hoisted(()=>({findOne:vi.fn(),updateOne:vi.fn()}));
vi.mock('../../../src/lib/server/mongodb',()=>({db:{collection:()=>({findOne:m.findOne,updateOne:m.updateOne})}}));
vi.mock('../../../src/lib/server/mail-einstellungen',()=>({verschluesseln:vi.fn()}));
import { GET,PUT } from '../../../src/routes/api/mail-einstellungen/+server';
const id='123456789012345678901234';
const event=(rechte:string[])=>({locals:{benutzer:{rolle:'mitglied',vereinId:id,profilrechte:rechte}},request:new Request('http://localhost/api/mail-einstellungen',{method:'PUT',body:JSON.stringify({methode:'resend'})})}) as never;
beforeEach(()=>{vi.resetAllMocks();m.findOne.mockResolvedValue({mailEinstellungen:{methode:'smtp',smtp:{host:'internal.example',geheimnis:'secret',benutzername:'private'},microsoft365:{privaterSchluessel:'secret'}}});});
it('delegierter Lesezugriff liefert keine Konfigurationsdetails',async()=>{
 const r=await GET(event(['mail:lesen']));
 expect(await r.json()).toEqual({methode:'smtp',konfigurationGeschuetzt:true,microsoft365:null,smtp:null});
 expect(r.headers.get('Cache-Control')).toBe('private, no-store');
 expect(m.findOne.mock.calls[0][0]._id.toString()).toBe(id);
});
it.each([['mail:lesen'],['mail:lesen','mail:testen'],['mail:verwalten']])('delegierte Rechte erlauben keine Konfigurationsänderung %j',async(...rechte)=>{
 const r=await PUT(event(rechte));
 expect(r.status).toBe(403);
 expect(m.updateOne).not.toHaveBeenCalled();
});
it('fachfremder Zugriff liest keine Mailkonfiguration',async()=>{
 expect((await GET(event(['inventar:lesen']))).status).toBe(403);
 expect(m.findOne).not.toHaveBeenCalled();
});
