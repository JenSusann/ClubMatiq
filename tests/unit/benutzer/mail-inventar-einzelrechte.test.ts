import { describe,it,expect,vi,beforeEach } from 'vitest';
const m=vi.hoisted(()=>({findOne:vi.fn(),collection:vi.fn()}));
vi.mock('../../../src/lib/server/mongodb',()=>({db:{collection:m.collection}}));
import { GET,PUT } from '../../../src/routes/api/mail-einstellungen/+server';
import { rechteEnthalten } from '../../../src/lib/server/berechtigungen';
import { validiereRollenrechte } from '../../../src/lib/server/rollenprofile';
import { profilSeitenzugriff } from '../../../src/lib/server/rollenseiten';
const vereinId='111111111111111111111111';
const event=(rechte:string[]|null)=>({locals:{benutzer:rechte===null?null:{vereinId,rolle:'mitglied',profilrechte:rechte}},request:new Request('https://example.org',{method:'PUT',body:JSON.stringify({methode:'resend'})})}) as never;
beforeEach(()=>{vi.resetAllMocks();m.collection.mockReturnValue({findOne:m.findOne});});
describe('Mail und Inventar Einzelrechte',()=>{
 it('verweigert Mailzugriff ohne Recht',async()=>{expect((await GET(event(null))).status).toBe(401);expect((await GET(event([]))).status).toBe(403);expect(m.collection).not.toHaveBeenCalled();});
 it.each(['smtp','microsoft365','resend'])('liefert nur Versandstatus %s',async methode=>{m.findOne.mockResolvedValue({mailEinstellungen:{methode,smtp:{geheimnis:'secret'},microsoft365:{privaterSchluessel:'secret'}}});const r=await GET(event(['mail:verwalten']));expect(await r.json()).toEqual({methode,konfigurationGeschuetzt:true,smtp:null,microsoft365:null});expect(r.headers.get('Cache-Control')).toBe('no-store');expect(String(m.findOne.mock.calls[0][0]._id)).toBe(vereinId);});
 it('verbietet Konfigurationsänderungen',async()=>{expect((await PUT(event(['mail:verwalten']))).status).toBe(403);expect(m.collection).not.toHaveBeenCalled();});
 it('isoliert Mailseiten',()=>{expect(profilSeitenzugriff('/mail-einstellungen',['mail:verwalten'])).toBe(true);expect(profilSeitenzugriff('/administration',['mail:verwalten'])).toBe(true);expect(profilSeitenzugriff('/benutzer',['mail:verwalten'])).toBe(false);});
 it.each(['inventar:erstellen','inventar:archivieren','qr:erstellen'] as const)('isoliert %s',recht=>{expect(rechteEnthalten('mitglied',recht,['inventar:lesen','inventar:bearbeiten'])).toBe(false);expect(rechteEnthalten('mitglied',recht,['inventar:lesen',recht])).toBe(true);expect(rechteEnthalten('admin',recht)).toBe(true);expect(()=>validiereRollenrechte([recht])).toThrow();});
 it('trennt Erstellungsseite und QR-Seite',()=>{expect(profilSeitenzugriff('/inventar/neu',['inventar:lesen','inventar:erstellen'])).toBe(true);expect(profilSeitenzugriff('/inventar/neu',['inventar:lesen','inventar:bearbeiten'])).toBe(false);expect(profilSeitenzugriff('/qr-code',['inventar:lesen','qr:erstellen'])).toBe(true);expect(profilSeitenzugriff('/qr-code',['inventar:lesen','inventar:bearbeiten'])).toBe(false);});
 it('trennt Löschen von Bearbeiten und erhält Standardrollen',()=>{expect(rechteEnthalten('mitglied','inventar:loeschen',['inventar:lesen','inventar:bearbeiten'])).toBe(false);expect(rechteEnthalten('mitglied','inventar:loeschen',['inventar:lesen','inventar:loeschen'])).toBe(true);expect(rechteEnthalten('admin','inventar:loeschen')).toBe(true);expect(rechteEnthalten('mitglied','inventar:loeschen')).toBe(false);expect(()=>validiereRollenrechte(['inventar:loeschen'])).toThrow();});
});
