import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Berechtigung } from '../../src/lib/server/berechtigungen';

const m = vi.hoisted(() => ({
  findOne: vi.fn(), rollen: vi.fn(), speichern: vi.fn(), loeschen: vi.fn()
}));
vi.mock('../../src/lib/server/mongodb', () => ({db:{collection:()=>({findOne:m.findOne})},client:{}}));
vi.mock('../../src/lib/server/rollenpersistenz', () => ({rollenListe:m.rollen}));
vi.mock('../../src/lib/server/rollenverwaltung', () => ({speichereRolle:m.speichern,loescheRolle:m.loeschen}));
import { GET, POST, PATCH, DELETE } from '../../src/routes/api/rollen/+server';

const vereinId = '111111111111111111111111', id = '222222222222222222222222';
const profil = {name:'Material',beschreibung:'',berechtigungen:['inventar:lesen']};
const benutzer = (rechte?: Berechtigung[], rolle: App.Benutzerrolle = 'mitglied') => ({id,vereinId,vorname:'Test',nachname:'Beispiel',email:'test@example.invalid',rolle,...(rechte === undefined ? {} : {profilrechte:rechte})});
function event(b: App.Locals['benutzer'], method = 'GET', body?: unknown, query = '') {
  return { locals:{benutzer:b}, url:new URL('http://localhost/api/rollen'+query), request:new Request('http://localhost/api/rollen'+query,{method,...(body === undefined ? {} : {body:JSON.stringify(body),headers:{'content-type':'application/json'}})}) } as never;
}
beforeEach(() => {
  vi.clearAllMocks();
  m.findOne.mockResolvedValue({eigeneRollenAktiv:true,rollenSessionsFreigegeben:true});
  m.rollen.mockResolvedValue([{_id:id,revision:1,...profil}]);
  m.speichern.mockResolvedValue({revision:1});
  m.loeschen.mockResolvedValue(true);
});
describe('Rollen-API: Berechtigungsgrenzen', () => {
  it('blockiert anonym und Benutzerverwaltung ohne Rollenrecht vor DB-Zugriff', async () => {
    expect((await GET(event(null))).status).toBe(401);
    expect((await GET(event(benutzer(['benutzer:lesen'])))).status).toBe(403);
    expect(m.findOne).not.toHaveBeenCalled();
  });
  it('Leseprofil erhält Rollen, aber keine Schreibaktionen, Migration oder Zuweisungsfreigabe', async () => {
    const b = benutzer(['rollen:lesen']);
    const res = await GET(event(b));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({berechtigungen:[],verwaltbareRollenIds:[],zuweisungFreigegeben:false});
    expect((await GET(event(b,'GET',undefined,'?migration=vorschau'))).status).toBe(403);
    expect((await POST(event(b,'POST',profil))).status).toBe(403);
    expect((await PATCH(event(b,'PATCH',{id,revision:1,profil}))).status).toBe(403);
    expect((await DELETE(event(b,'DELETE',{id,revision:1}))).status).toBe(403);
    expect(m.speichern).not.toHaveBeenCalled(); expect(m.loeschen).not.toHaveBeenCalled();
  });
  it('Erstellen, Bearbeiten und Löschen prüfen jeweils ihr Recht', async () => {
    expect((await POST(event(benutzer(['rollen:lesen','rollen:erstellen']),'POST',profil))).status).toBe(201);
    expect((await PATCH(event(benutzer(['rollen:lesen','rollen:bearbeiten']),'PATCH',{id,revision:1,profil}))).status).toBe(200);
    expect((await DELETE(event(benutzer(['rollen:lesen','rollen:loeschen']),'DELETE',{id,revision:1}))).status).toBe(200);
    expect(m.speichern).toHaveBeenCalledTimes(2); expect(m.loeschen).toHaveBeenCalledTimes(1);
    expect((await PATCH(event(benutzer(['rollen:lesen','rollen:erstellen']),'PATCH',{id,revision:1,profil}))).status).toBe(403);
    expect((await PATCH(event(benutzer(['rollen:lesen','rollen:bearbeiten']),'PATCH',{id,revision:1,aktion:'einzelrechte_materialisieren'}))).status).toBe(403);
  });
  it('übersetzt transaktionale Grenzverletzung zu 403, Admin behält vollständigen Zugang', async () => {
    m.speichern.mockRejectedValueOnce(new Error('ROLLEN_RECHTEGRENZE'));
    expect((await POST(event(benutzer(['rollen:lesen','rollen:erstellen']),'POST',profil))).status).toBe(403);
    const res = await GET(event(benutzer(undefined,'admin')));
    expect(res.status).toBe(200);
    const daten = await res.json();
    expect(daten.berechtigungen).toContain('rollen:loeschen');
    expect(daten.verwaltbareRollenIds).toContain(id);
    expect(daten.zuweisungFreigegeben).toBe(true);
  });
});
