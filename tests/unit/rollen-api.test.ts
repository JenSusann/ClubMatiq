import { describe,it,expect,vi,beforeEach } from 'vitest';
import { GET,POST,PATCH,DELETE } from '../../src/routes/api/rollen/+server';
const m=vi.hoisted(()=>({findOne:vi.fn(),liste:vi.fn(),speichern:vi.fn(),loeschen:vi.fn()}));
vi.mock('../../src/lib/server/mongodb',()=>({db:{collection:()=>({findOne:m.findOne})},client:{}}));
vi.mock('../../src/lib/server/rollenpersistenz',()=>({rollenListe:m.liste}));
vi.mock('../../src/lib/server/rollenverwaltung',()=>({speichereRolle:m.speichern,loescheRolle:m.loeschen}));
const id='123456789012345678901234';
const profil={name:'Team',beschreibung:'',berechtigungen:['inventar:lesen']};
function event(daten:unknown=null,rolle:string|null='admin') {
  return {locals:{benutzer:rolle?{id,vereinId:id,rolle}:null},request:new Request('http://localhost/api/rollen',{method:'POST',body:JSON.stringify(daten)})} as unknown as Parameters<typeof GET>[0];
}
beforeEach(()=>{
  vi.resetAllMocks();
  m.findOne.mockResolvedValue({eigeneRollenAktiv:true});
  m.liste.mockResolvedValue([]);
  m.speichern.mockResolvedValue(profil);
  m.loeschen.mockResolvedValue(true);
});
describe('Rollen API',()=>{
  it.each([GET,POST,PATCH,DELETE])('verweigert anonyme Zugriffe',async handler=>expect((await handler(event(null,null))).status).toBe(401));
  it.each([GET,POST,PATCH,DELETE])('verweigert Fachrollen',async handler=>expect((await handler(event(null,'mitglied'))).status).toBe(403));
  it.each([GET,POST,PATCH,DELETE])('verweigert deaktivierte Funktion',async handler=>{
    m.findOne.mockResolvedValue({});
    expect((await handler(event())).status).toBe(403);
  });
  it.each([GET,POST,PATCH,DELETE])('verweigert ungültigen Vereinskontext vor Datenbankzugriff',async handler=>{
    const e=event(profil);
    e.locals.benutzer!.vereinId='kein-object-id';
    expect((await handler(e)).status).toBe(403);
    expect(m.findOne).not.toHaveBeenCalled();
    expect(m.speichern).not.toHaveBeenCalled();
    expect(m.loeschen).not.toHaveBeenCalled();
  });
  it('listet Rollen',async()=>expect(await (await GET(event())).json()).toMatchObject({rollen:[],berechtigungen:expect.any(Array)}));
  it.each([null, {}, {rollenSessionsFreigegeben:false}, {rollenSessionsFreigegeben:true}])('meldet Zuweisungsfreigabe %j',async freigabe=>{
    m.findOne.mockResolvedValueOnce({eigeneRollenAktiv:true}).mockResolvedValueOnce(freigabe);
    const r=await GET(event());
    expect(r.status).toBe(200);
    expect((await r.json()).zuweisungFreigegeben).toBe(freigabe?.rollenSessionsFreigegeben===true);
  });
  it('erstellt Profil',async()=>expect((await POST(event(profil))).status).toBe(201));
  it('kopiert Standardrolle',async()=>{
    expect((await POST(event({standardrolle:'admin',name:'Team',beschreibung:''}))).status).toBe(201);
    expect(m.speichern.mock.calls[0][4].berechtigungen).not.toContain('verein:verwalten');
  });
  it.each([null,{}, {standardrolle:'unbekannt'}, {...profil,berechtigungen:['verein:verwalten']}])('verweigert ungültige Profile',async daten=>expect((await POST(event(daten))).status).toBe(400));
  it('dupliziert eigenes Profil',async()=>{
    m.liste.mockResolvedValue([{_id:id,berechtigungen:['inventar:lesen']}]);
    expect((await POST(event({quellrolleId:id,name:'Kopie',beschreibung:''}))).status).toBe(201);
    expect(m.speichern.mock.calls[0][4]).toEqual({name:'Kopie',beschreibung:'',berechtigungen:['inventar:lesen']});
    expect(m.liste).toHaveBeenCalledWith(expect.anything(),id);
  });
  it.each(['x',null,id])('verweigert unbekannte oder ungültige Quellrolle',async quellrolleId=>{
    expect((await POST(event({quellrolleId,name:'Kopie',beschreibung:''}))).status).toBe(400);
    expect(m.speichern).not.toHaveBeenCalled();
  });
  it('bearbeitet Profil',async()=>expect((await PATCH(event({id,revision:1,profil}))).status).toBe(200));
  it('löscht Profil',async()=>expect((await DELETE(event({id,revision:1}))).status).toBe(200));
  it.each([null,{}, {id:'x',revision:1},{id,revision:0},{id,revision:1.5}])('verweigert ungültige Referenzen',async daten=>{
    expect((await PATCH(event(daten))).status).toBe(400);
    expect((await DELETE(event(daten))).status).toBe(400);
  });
  it('verweigert ungültiges Update',async()=>expect((await PATCH(event({id,revision:1,profil:null}))).status).toBe(400));
  it.each([[{code:11000},409],[new Error('ROLLEN_KONFLIKT'),409],[new Error('ROLLEN_REFERENZIERT'),409],[new Error('ROLLEN_DEAKTIVIERT'),403],[new Error('ROLLEN_ADMIN_ERFORDERLICH'),403],[new Error('DB'),500],[null,500]])('behandelt Fehler',async(error,status)=>{
    m.speichern.mockRejectedValue(error);
    expect((await POST(event(profil))).status).toBe(status);
  });
  it('behandelt Lesefehler',async()=>{m.liste.mockRejectedValue(new Error('DB'));expect((await GET(event())).status).toBe(500)});
  it('behandelt Updatefehler',async()=>{m.speichern.mockRejectedValue(new Error('ROLLEN_KONFLIKT'));expect((await PATCH(event({id,revision:1,profil}))).status).toBe(409)});
  it('behandelt Löschfehler',async()=>{m.loeschen.mockRejectedValue(new Error('ROLLEN_REFERENZIERT'));expect((await DELETE(event({id,revision:1}))).status).toBe(409)});
});

it('meldet abgelehnte Altberechtigung als 400',async()=>{
  m.speichern.mockRejectedValue(new Error('ROLLEN_ALTBERECHTIGUNG'));
  expect((await POST(event(profil))).status).toBe(400);
  expect((await PATCH(event({id,revision:1,profil}))).status).toBe(400);
});
it('dupliziert Altprofil mit Einzelrechten',async()=>{
  m.liste.mockResolvedValue([{_id:id,berechtigungen:['mail:verwalten']}]);
  expect((await POST(event({quellrolleId:id,name:'Kopie',beschreibung:''}))).status).toBe(201);
  expect(m.speichern.mock.calls[0][4].berechtigungen.sort()).toEqual(['mail:lesen','mail:testen']);
});
it.each(['einzelrechte_materialisieren','sammelrechte_abloesen'])('migriert mit Aktion %s',async aktion=>{
  m.liste.mockResolvedValue([{_id:id,revision:1,name:'Team',beschreibung:'',berechtigungen:['mail:verwalten']}]);
  expect((await PATCH(event({id,revision:1,aktion}))).status).toBe(200);
  expect(m.speichern.mock.calls[0][4].berechtigungen).toContain('mail:testen');
});
it('verweigert Migration bei veralteter Revision',async()=>{
  m.liste.mockResolvedValue([{_id:id,revision:2}]);
  expect((await PATCH(event({id,revision:1,aktion:'sammelrechte_abloesen'}))).status).toBe(409);
  expect(m.speichern).not.toHaveBeenCalled();
});

it('liefert migrierte Profilvorlagen ohne Änderung der Originalrolle',async()=>{
  const alt={_id:id,berechtigungen:['mail:verwalten']};
  m.liste.mockResolvedValue([alt]);
  const d=await (await GET(event())).json();
  expect(d.profilvorlagen[id].sort()).toEqual(['mail:lesen','mail:testen']);
  expect(d.rollen[0].berechtigungen).toEqual(['mail:verwalten']);
});
it('markiert nicht migrierbare Profilvorlagen',async()=>{
  m.liste.mockResolvedValue([{_id:id,berechtigungen:['unbekannt']}]);
  expect((await (await GET(event())).json()).profilvorlagen[id]).toBeNull();
});

it('blockiert nicht migrierbare Altprofile vor dem Duplizieren',async()=>{
 m.liste.mockResolvedValue([{_id:id,berechtigungen:['stammdaten:verwalten']}]);
 expect((await (await GET(event())).json()).profilvorlagen[id]).toBeNull();
 expect((await POST(event({quellrolleId:id,name:'Kopie',beschreibung:''}))).status).toBe(400);
 expect(m.speichern).not.toHaveBeenCalled();
});

it('verhindert Zwischenspeicherung von Rollenprofilen',async()=>{
  for (const response of [await GET(event()),await POST(event(profil)),await PATCH(event({id,revision:1,profil}))]) {
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
  }
});
