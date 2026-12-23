import { describe, it, expect, vi } from 'vitest';
import { ObjectId, type Db, type ClientSession } from 'mongodb';
import { pruefeProfilzuweisung, profilZuweisungsfelder, protokolliereZuweisung } from '../../../src/lib/server/rollenzuweisung';
const id = '507f1f77bcf86cd799439012';
const vereinId = '507f1f77bcf86cd799439011';
const session = {} as ClientSession;
function setup(profil: unknown) {
  const findOne = vi.fn().mockResolvedValue(profil);
  const insertOne = vi.fn().mockResolvedValue({});
  const collection = vi.fn().mockReturnValue({ findOne, insertOne });
  return { db: { collection } as unknown as Db, findOne, insertOne, collection };
}
describe('Transaktionale Profilzuweisung', () => {
  it.each([null, undefined, [], {}, 42, 'bad', id.toUpperCase()])('verwirft ungültige Referenz %j', async wert => {
    const m = setup(null);
    await expect(pruefeProfilzuweisung(m.db, session, vereinId, wert)).rejects.toThrow('ROLLEN_REFERENZ_UNGUELTIG');
    expect(m.collection).not.toHaveBeenCalled();
  });
  it('verweigert fehlende oder vereinsfremde Profile', async () => {
    const m = setup(null);
    await expect(pruefeProfilzuweisung(m.db, session, vereinId, id)).rejects.toThrow('ROLLEN_REFERENZ_UNGUELTIG');
    expect(m.findOne).toHaveBeenCalledWith({ _id: new ObjectId(id), vereinId }, { session });
  });
  it.each([{ berechtigungen: [] }, { berechtigungen: ['inventar:lesen'] }])('akzeptiert gültige Fachrechte %j', async ({ berechtigungen }) => {
    const m = setup({ berechtigungen });
    expect(await pruefeProfilzuweisung(m.db, session, vereinId, id)).toBe(id);
    expect(profilZuweisungsfelder(id)).toEqual({ rolle: 'mitglied', rollenprofilId: id });
  });
  it.each([{ berechtigungen: ['verein:verwalten'] }, { berechtigungen: ['inventar:bearbeiten'] }, { berechtigungen: ['unbekannt'] }])('verwirft ungültige gespeicherte Rechte %j', async ({ berechtigungen }) => {
    const m = setup({ berechtigungen });
    await expect(pruefeProfilzuweisung(m.db, session, vereinId, id)).rejects.toThrow();
  });
  it('protokolliert alte und neue Zuweisung in derselben Transaktion', async () => {
    const m = setup(null);
    await protokolliereZuweisung(m.db, session, vereinId, 'admin', 'ziel', { rolle: 'leiter' }, profilZuweisungsfelder(id));
    expect(m.insertOne).toHaveBeenCalledWith({ vereinId, akteur: 'admin', zielId: 'ziel', aktion: 'zuweisung', vorher: { rolle: 'leiter' }, nachher: profilZuweisungsfelder(id), zeitpunkt: expect.any(Date) }, { session });
  });
});

import { weiseBenutzerProfilZu, weiseStandardrolleZu, erstelleProfilBenutzer } from '../../../src/lib/server/rollenzuweisung';
import type { MongoClient } from 'mongodb';
describe('Bestehende Benutzer – interne Profilzuweisung', () => {
  const akteur = '507f1f77bcf86cd799439013';
  const ziel = '507f1f77bcf86cd799439014';
  function fixture(person: unknown, matchedCount = 1, freigabe = true) {
    const updateOne = vi.fn().mockResolvedValue({ matchedCount });
    const deleteMany = vi.fn().mockResolvedValue({});
    const insertOne = vi.fn().mockResolvedValue({});
    const db = { collection: (name: string) => ({
      findOneAndUpdate: async () => ({}),
      findOne: async (filter: { _id: ObjectId }) => name === 'vereine' ? (freigabe ? {} : null) : name === 'rollenprofile' ? { berechtigungen: [] } : filter._id.toString() === akteur ? { rolle: 'admin' } : person,
      updateOne, deleteMany, insertOne
    }) } as unknown as Db;
    const client = { withSession: async (fn: (s: unknown) => unknown) => fn({ withTransaction: async (cb: () => unknown) => cb() }) } as unknown as MongoClient;
    return { db, client, updateOne, deleteMany, insertOne };
  }
  it.each(['bad', akteur])('verweigert unzulässiges Ziel %s', async zielId => {
    const m = fixture(null);
    await expect(weiseBenutzerProfilZu(m.client, m.db, vereinId, akteur, zielId, id)).rejects.toThrow('ROLLEN_ZIEL_UNGUELTIG');
    expect(m.updateOne).not.toHaveBeenCalled();
  });
  it.each([{ person: null }, { person: { rolle: 'admin' } }, { person: { rolle: 'mitglied', rollenprofilIds: [] } }])('schützt unzulässige Konten %j', async ({ person }) => {
    const m = fixture(person);
    await expect(weiseBenutzerProfilZu(m.client, m.db, vereinId, akteur, ziel, id)).rejects.toThrow('ROLLEN_ZIEL_UNGUELTIG');
    expect(m.updateOne).not.toHaveBeenCalled();
  });
  it('verweigert Zuweisung ohne transaktionale Freigabe', async () => {
    const m = fixture({ rolle: 'leiter' }, 1, false);
    await expect(weiseBenutzerProfilZu(m.client, m.db, vereinId, akteur, ziel, id)).rejects.toThrow('ROLLEN_DEAKTIVIERT');
    expect(m.updateOne).not.toHaveBeenCalled();
  });
  it('widerruft Sessions und protokolliert Zuweisung', async () => {
    const m = fixture({ rolle: 'leiter' });
    expect(await weiseBenutzerProfilZu(m.client, m.db, vereinId, akteur, ziel, id)).toEqual(profilZuweisungsfelder(id));
    expect(m.deleteMany).toHaveBeenCalledWith({ vereinId, benutzerId: ziel }, expect.any(Object));
    expect(m.insertOne).toHaveBeenCalledWith(expect.objectContaining({ vorher: { rolle: 'leiter', rollenprofilId: null }, nachher: profilZuweisungsfelder(id) }), expect.any(Object));
  });
  it('bricht bei verschwundenem Ziel ab', async () => {
    const m = fixture({ rolle: 'mitglied' }, 0);
    await expect(weiseBenutzerProfilZu(m.client, m.db, vereinId, akteur, ziel, id)).rejects.toThrow('ROLLEN_ZIEL_UNGUELTIG');
    expect(m.deleteMany).not.toHaveBeenCalled();
  });
  it.each(['bad', akteur])('verweigert Rückwechsel für Ziel %s', async zielId => {
    const m = fixture(null);
    await expect(weiseStandardrolleZu(m.client, m.db, vereinId, akteur, zielId, 'leiter')).rejects.toThrow('ROLLEN_ZIEL_UNGUELTIG');
  });
  it.each([null, 'superadmin'])('verwirft ungültige Standardrolle %j', async rolle => {
    const m = fixture(null);
    await expect(weiseStandardrolleZu(m.client, m.db, vereinId, akteur, ziel, rolle)).rejects.toThrow('ROLLEN_REFERENZ_UNGUELTIG');
  });
  it.each([{ person: null }, { person: { rolle: 'admin' } }, { person: { rolle: 'mitglied' } }, { person: { rolle: 'mitglied', rollenprofilId: id, rollenprofilIds: [] } }])('verweigert Rückwechsel für %j', async ({ person }) => {
    const m = fixture(person);
    await expect(weiseStandardrolleZu(m.client, m.db, vereinId, akteur, ziel, 'leiter')).rejects.toThrow('ROLLEN_ZIEL_UNGUELTIG');
    expect(m.updateOne).not.toHaveBeenCalled();
  });
  it('entfernt Profilreferenz atomar und widerruft Sessions', async () => {
    const m = fixture({ rolle: 'mitglied', rollenprofilId: id });
    expect(await weiseStandardrolleZu(m.client, m.db, vereinId, akteur, ziel, 'leiter')).toEqual({ rolle: 'leiter', rollenprofilId: null });
    expect(m.updateOne).toHaveBeenCalledWith({ _id: new ObjectId(ziel), vereinId }, { $set: { rolle: 'leiter' }, $unset: { rollenprofilId: '' } }, expect.any(Object));
    expect(m.deleteMany).toHaveBeenCalled();
    expect(m.insertOne).toHaveBeenCalledWith(expect.objectContaining({ vorher: { rolle: 'mitglied', rollenprofilId: id }, nachher: { rolle: 'leiter', rollenprofilId: null } }), expect.any(Object));
  });
  it('bricht Rückwechsel bei fehlendem Ziel ab', async () => {
    const m = fixture({ rolle: 'mitglied', rollenprofilId: id }, 0);
    await expect(weiseStandardrolleZu(m.client, m.db, vereinId, akteur, ziel, 'leiter')).rejects.toThrow('ROLLEN_ZIEL_UNGUELTIG');
    expect(m.deleteMany).not.toHaveBeenCalled();
  });
});

describe('Profilkonto anlegen', () => {
  const akteur = '507f1f77bcf86cd799439013';
  const dokument = { email: 'test@example.org', vorname: 'Test', nachname: 'Person', passwortHash: 'hash', erstelltAm: new Date() };
  function fixture(freigabe: boolean) {
    const insertOne = vi.fn().mockResolvedValue({ insertedId: new ObjectId(id) });
    const db = { collection: (name: string) => ({ findOneAndUpdate: async () => ({}), findOne: async () => name === 'vereine' ? (freigabe ? {} : null) : name === 'rollenprofile' ? { berechtigungen: [] } : { rolle: 'admin' }, insertOne }) } as unknown as Db;
    const client = { withSession: async (fn: (s: unknown) => unknown) => fn({ withTransaction: async (cb: () => unknown) => cb() }) } as unknown as MongoClient;
    return { db, client, insertOne };
  }
  it('verweigert Anlage ohne Freigabe', async () => {
    const m = fixture(false);
    await expect(erstelleProfilBenutzer(m.client, m.db, vereinId, akteur, id, dokument)).rejects.toThrow('ROLLEN_DEAKTIVIERT');
    expect(m.insertOne).not.toHaveBeenCalled();
  });
  it('erstellt Konto und Audit ohne Passwort im Audit', async () => {
    const m = fixture(true);
    await erstelleProfilBenutzer(m.client, m.db, vereinId, akteur, id, dokument);
    expect(m.insertOne).toHaveBeenNthCalledWith(1, expect.objectContaining({ ...dokument, vereinId, rolle: 'mitglied', rollenprofilId: id, aktiv: true, passwortwechselErforderlich: true }), expect.any(Object));
    expect(m.insertOne).toHaveBeenNthCalledWith(2, expect.objectContaining({ vorher: null, nachher: profilZuweisungsfelder(id) }), expect.any(Object));
  });
});
