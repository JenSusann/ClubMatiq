import { ObjectId, type Db, type ClientSession, type MongoClient } from 'mongodb';
import { ROLLEN_COLLECTION } from './rollenpersistenz';
import { validiereRollenrechte } from './rollenprofile';

/** Innerhalb der gemeinsamen Rollen-Transaktion aufrufen. Kein Standardrollen-Fallback. */
export async function pruefeProfilzuweisung(db: Db, session: ClientSession, vereinId: string, id: unknown): Promise<string> {
  if (typeof id !== 'string' || !/^[a-f0-9]{24}$/.test(id)) throw new Error('ROLLEN_REFERENZ_UNGUELTIG');
  const profil = await db.collection(ROLLEN_COLLECTION).findOne({ _id: new ObjectId(id), vereinId }, { session });
  if (!profil) throw new Error('ROLLEN_REFERENZ_UNGUELTIG');
  validiereRollenrechte(profil.berechtigungen);
  return id;
}

/** Eine eigene Rolle ersetzt die Standardrolle vollständig. Mitglied ist die sichere Basisrolle. */
export function profilZuweisungsfelder(id: string) {
  return { rolle: 'mitglied' as const, rollenprofilId: id };
}

export async function protokolliereZuweisung(db: Db, session: ClientSession, vereinId: string, akteur: string, zielId: string, vorher: unknown, nachher: unknown) {
  await db.collection('rollenhistorie').insertOne({ vereinId, akteur, zielId, aktion: 'zuweisung', vorher, nachher, zeitpunkt: new Date() }, { session });
}

import { mitRollenTransaktion } from './rollentransaktion';

/** Interner Dienst; erst nach Session-Freigabe an die API anschliessen. */
export async function weiseBenutzerProfilZu(client: MongoClient, db: Db, vereinId: string, akteur: string, zielId: string, profilId: unknown) {
  if (!/^[a-f0-9]{24}$/.test(zielId) || zielId === akteur) throw new Error('ROLLEN_ZIEL_UNGUELTIG');
  return mitRollenTransaktion(client, db, vereinId, akteur, async session => {
    const freigabe = await db.collection('vereine').findOne({ _id: new ObjectId(vereinId), eigeneRollenAktiv: true, rollenSessionsFreigegeben: true }, { session });
    if (!freigabe) throw new Error('ROLLEN_DEAKTIVIERT');
    const id = await pruefeProfilzuweisung(db, session, vereinId, profilId);
    const benutzer = db.collection('benutzer');
    const filter = { _id: new ObjectId(zielId), vereinId };
    const ziel = await benutzer.findOne(filter, { session });
    if (!ziel || ziel.rolle === 'admin' || ziel.rollenprofilIds != null) throw new Error('ROLLEN_ZIEL_UNGUELTIG');
    const nachher = profilZuweisungsfelder(id);
    const result = await benutzer.updateOne(filter, { $set: nachher }, { session });
    if (!result.matchedCount) throw new Error('ROLLEN_ZIEL_UNGUELTIG');
    await db.collection('sessions').deleteMany({ vereinId, benutzerId: zielId }, { session });
    await protokolliereZuweisung(db, session, vereinId, akteur, zielId, { rolle: ziel.rolle, rollenprofilId: ziel.rollenprofilId ?? null }, nachher);
    return nachher;
  });
}

/** Rückwechsel eines Profilkontos auf eine explizit gewählte Standardrolle. */
export async function weiseStandardrolleZu(client: MongoClient, db: Db, vereinId: string, akteur: string, zielId: string, rolle: unknown) {
  if (!/^[a-f0-9]{24}$/.test(zielId) || zielId === akteur) throw new Error('ROLLEN_ZIEL_UNGUELTIG');
  if (typeof rolle !== 'string' || !['mitglied', 'leiter', 'materialverantwortlich', 'kassier', 'admin'].includes(rolle)) throw new Error('ROLLEN_REFERENZ_UNGUELTIG');
  return mitRollenTransaktion(client, db, vereinId, akteur, async session => {
    const benutzer = db.collection('benutzer');
    const filter = { _id: new ObjectId(zielId), vereinId };
    const ziel = await benutzer.findOne(filter, { session });
    if (!ziel || ziel.rolle === 'admin' || ziel.rollenprofilId == null || ziel.rollenprofilIds != null) throw new Error('ROLLEN_ZIEL_UNGUELTIG');
    const result = await benutzer.updateOne(filter, { $set: { rolle }, $unset: { rollenprofilId: '' } }, { session });
    if (!result.matchedCount) throw new Error('ROLLEN_ZIEL_UNGUELTIG');
    await db.collection('sessions').deleteMany({ vereinId, benutzerId: zielId }, { session });
    const nachher = { rolle, rollenprofilId: null };
    await protokolliereZuweisung(db, session, vereinId, akteur, zielId, { rolle: ziel.rolle, rollenprofilId: ziel.rollenprofilId }, nachher);
    return nachher;
  }, false);
}

/** Profilkonto und Audit gemeinsam anlegen; keine Freigabe durch den Client. */
export async function erstelleProfilBenutzer(client: MongoClient, db: Db, vereinId: string, akteur: string, profilId: unknown, dokument: { email: string; vorname: string; nachname: string; passwortHash: string; erstelltAm: Date }) {
  return mitRollenTransaktion(client, db, vereinId, akteur, async session => {
    const verein = await db.collection('vereine').findOne({ _id: new ObjectId(vereinId), eigeneRollenAktiv: true, rollenSessionsFreigegeben: true }, { session });
    if (!verein) throw new Error('ROLLEN_DEAKTIVIERT');
    const id = await pruefeProfilzuweisung(db, session, vereinId, profilId);
    const nachher = profilZuweisungsfelder(id);
    const ergebnis = await db.collection('benutzer').insertOne({ ...dokument, vereinId, ...nachher, aktiv: true, passwortwechselErforderlich: true }, { session });
    await protokolliereZuweisung(db, session, vereinId, akteur, ergebnis.insertedId.toString(), null, nachher);
    return ergebnis;
  });
}
