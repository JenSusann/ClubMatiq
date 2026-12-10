import { ObjectId, type Db } from 'mongodb';
import { standardrollenRechte, type Berechtigung } from './berechtigungen';
import { validiereRollenrechte } from './rollenprofile';
import { ROLLEN_COLLECTION } from './rollenpersistenz';

/** Internal resolver. A custom assignment replaces, never extends, standard rights. */
export async function effektiveRollenrechte(db: Db, benutzer: { vereinId: string; rolle: string; rollenprofilId?: unknown; rollenprofilIds?: unknown }): Promise<readonly Berechtigung[]> {
  // Mehrfachzuweisungen sind erst mit #101 zulässig; niemals auf Standardrechte zurückfallen.
  if (benutzer.rollenprofilIds != null) return [];
  if (benutzer.rollenprofilId === undefined || benutzer.rollenprofilId === null) {
    return standardrollenRechte(benutzer.rolle);
  }
  if (typeof benutzer.rollenprofilId !== 'string' || !/^[a-f0-9]{24}$/.test(benutzer.rollenprofilId) ||
      !/^[a-f0-9]{24}$/.test(benutzer.vereinId)) return [];
  const verein = await db.collection('vereine').findOne({ _id: new ObjectId(benutzer.vereinId), eigeneRollenAktiv: true });
  if (!verein) return [];
  const profil = await db.collection(ROLLEN_COLLECTION).findOne({ _id: new ObjectId(benutzer.rollenprofilId), vereinId: benutzer.vereinId });
  if (!profil) return [];
  try {
    return validiereRollenrechte(profil.berechtigungen);
  } catch {
    return [];
  }
}
