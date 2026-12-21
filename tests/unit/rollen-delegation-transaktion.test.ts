import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Db, MongoClient } from 'mongodb';
import { mitRollenTransaktion } from '../../src/lib/server/rollentransaktion';

const vereinId = '111111111111111111111111';
const akteur = '222222222222222222222222';
const profilId = '333333333333333333333333';
const session = { withTransaction: vi.fn(async (fn: () => Promise<unknown>) => fn()) };
const verein = vi.fn();
const benutzer = vi.fn();
const profil = vi.fn();
const db = { collection: vi.fn((name: string) => {
  if (name === 'vereine') return {findOneAndUpdate: verein};
  if (name === 'benutzer') return {findOne: benutzer};
  if (name === 'rollenprofile') return {findOne: profil};
  throw new Error(name);
}) } as unknown as Db;
const client = {withSession: vi.fn(async (fn: (session: unknown) => Promise<unknown>) => fn(session))} as unknown as MongoClient;
const aktion = vi.fn(async () => 'ok');

beforeEach(() => {
  vi.clearAllMocks();
  verein.mockResolvedValue({rollenSessionsFreigegeben:true});
  benutzer.mockImplementation(async (filter: {rolle?: string}) => filter.rolle === 'admin' ? null : {rollenprofilId:profilId});
  profil.mockResolvedValue({berechtigungen:['rollen:lesen','rollen:bearbeiten','inventar:lesen']});
});

describe('Transaktionale Rollen-Delegation', () => {
  it('liest aktuelle Rechte des aktiven Mitglieds im selben Verein und derselben Transaktion', async () => {
    await expect(mitRollenTransaktion(client,db,vereinId,akteur,aktion,true,'rollen:bearbeiten')).resolves.toBe('ok');
    expect(benutzer).toHaveBeenCalledWith(expect.objectContaining({vereinId,aktiv:true,rolle:'mitglied'}),{session});
    expect(profil).toHaveBeenCalledWith(expect.objectContaining({vereinId}),{session});
    expect(aktion).toHaveBeenCalledWith(session,{profilId,rechte:['rollen:lesen','rollen:bearbeiten','inventar:lesen']});
  });
  it('blockiert fehlendes Einzelrecht und bleibt für bisherige Admin-Aktionen geschlossen', async () => {
    await expect(mitRollenTransaktion(client,db,vereinId,akteur,aktion,true,'rollen:loeschen')).rejects.toThrow('ROLLEN_ADMIN_ERFORDERLICH');
    await expect(mitRollenTransaktion(client,db,vereinId,akteur,aktion)).rejects.toThrow('ROLLEN_ADMIN_ERFORDERLICH');
    expect(aktion).not.toHaveBeenCalled();
  });
  it('blockiert fehlende Vereinsfreigabe oder inzwischen entzogene Rechte', async () => {
    verein.mockResolvedValueOnce({rollenSessionsFreigegeben:false});
    await expect(mitRollenTransaktion(client,db,vereinId,akteur,aktion,true,'rollen:bearbeiten')).rejects.toThrow('ROLLEN_ADMIN_ERFORDERLICH');
    profil.mockResolvedValueOnce({berechtigungen:['rollen:lesen']});
    await expect(mitRollenTransaktion(client,db,vereinId,akteur,aktion,true,'rollen:bearbeiten')).rejects.toThrow('ROLLEN_ADMIN_ERFORDERLICH');
    profil.mockResolvedValueOnce(null);
    await expect(mitRollenTransaktion(client,db,vereinId,akteur,aktion,true,'rollen:bearbeiten')).rejects.toThrow('ROLLEN_ADMIN_ERFORDERLICH');
    expect(aktion).not.toHaveBeenCalled();
  });
  it('blockiert deaktivierten Verein und ungültigen Akteur', async () => {
    verein.mockResolvedValueOnce(null);
    await expect(mitRollenTransaktion(client,db,vereinId,akteur,aktion,true,'rollen:bearbeiten')).rejects.toThrow('ROLLEN_DEAKTIVIERT');
    benutzer.mockResolvedValueOnce(null).mockResolvedValueOnce({rollenprofilIds:[profilId],rollenprofilId:profilId});
    await expect(mitRollenTransaktion(client,db,vereinId,akteur,aktion,true,'rollen:bearbeiten')).rejects.toThrow('ROLLEN_ADMIN_ERFORDERLICH');
    expect(aktion).not.toHaveBeenCalled();
  });
  it('geschützter Admin bleibt für bisherige Aufrufer berechtigt', async () => {
    benutzer.mockResolvedValueOnce({rolle:'admin'});
    await expect(mitRollenTransaktion(client,db,vereinId,akteur,aktion)).resolves.toBe('ok');
    expect(aktion).toHaveBeenCalledWith(session);
    expect(profil).not.toHaveBeenCalled();
  });
});
