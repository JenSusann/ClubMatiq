import { ObjectId, type Db, type ClientSession } from 'mongodb';
import { validiereRollenprofil, type Rollenprofil } from './rollenmodell';

export const ROLLEN_COLLECTION = 'rollenprofile';

export async function erstelleRollenindizes(db: Db): Promise<void> {
  await db.collection(ROLLEN_COLLECTION).createIndex({ vereinId: 1, namensschluessel: 1 }, { unique: true });
}

export function rollenListe(db: Db, vereinId: string) {
  return db.collection<Rollenprofil>(ROLLEN_COLLECTION).find({ vereinId }).sort({ namensschluessel: 1 }).toArray();
}

export function rollenFilter(vereinId: string, id: string, revision?: number) {
  if (!/^[a-f0-9]{24}$/.test(id)) throw new Error('Ungültige Rollen-ID.');
  if (revision !== undefined && (!Number.isSafeInteger(revision) || revision < 1)) throw new Error('Ungültige Revision.');
  return { vereinId, _id: new ObjectId(id), ...(revision === undefined ? {} : { revision }) };
}

/** Nur innerhalb einer autorisierten, vereinsbezogen serialisierten Transaktion aufrufen. */
export async function rolleErstellen(db: Db, session: ClientSession, vereinId: string, akteur: string, eingabe: unknown) {
  const daten = validiereRollenprofil(eingabe);
  const jetzt = new Date();
  const profil: Rollenprofil = { ...daten, vereinId, revision: 1, erstelltAm: jetzt, erstelltVon: akteur, geaendertAm: jetzt, geaendertVon: akteur };
  const result = await db.collection<Rollenprofil>(ROLLEN_COLLECTION).insertOne(profil, { session });
  return { ...profil, _id: result.insertedId };
}

/** Optimistische Revision verhindert verlorene Änderungen. */
export async function rolleBearbeiten(db: Db, session: ClientSession, vereinId: string, akteur: string, id: string, revision: number, eingabe: unknown) {
  const daten = validiereRollenprofil(eingabe);
  return db.collection<Rollenprofil>(ROLLEN_COLLECTION).findOneAndUpdate(
    rollenFilter(vereinId, id, revision),
    { $set: { ...daten, geaendertAm: new Date(), geaendertVon: akteur }, $inc: { revision: 1 } },
    { session, returnDocument: 'after' }
  );
}
