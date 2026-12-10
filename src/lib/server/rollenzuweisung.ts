import { ObjectId, type Db, type ClientSession } from 'mongodb';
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
