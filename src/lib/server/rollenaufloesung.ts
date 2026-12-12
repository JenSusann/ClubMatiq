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
  return (await gueltigeProfilrechte(db, benutzer)) ?? [];
}

/** Null bedeutet ungültige Zuweisung; ein leeres Array ist ein gültiges Profil ohne Rechte. */
export async function gueltigeProfilrechte(db: Db, benutzer: { vereinId: string; rolle: string; rollenprofilId?: unknown; rollenprofilIds?: unknown }): Promise<readonly Berechtigung[] | null> {
  if (benutzer.rolle !== 'mitglied' || benutzer.rollenprofilIds != null) return null;
  if (typeof benutzer.rollenprofilId !== 'string' || !/^[a-f0-9]{24}$/.test(benutzer.rollenprofilId) ||
      !/^[a-f0-9]{24}$/.test(benutzer.vereinId)) return null;
  const verein = await db.collection('vereine').findOne({ _id: new ObjectId(benutzer.vereinId), eigeneRollenAktiv: true });
  if (!verein) return null;
  const profil = await db.collection(ROLLEN_COLLECTION).findOne({ _id: new ObjectId(benutzer.rollenprofilId), vereinId: benutzer.vereinId });
  if (!profil) return null;
  try {
    return validiereRollenrechte(profil.berechtigungen);
  } catch {
    return null;
  }
}

/** Separate interne Freigabe: bestehende Vereinsflags allein aktivieren keine Profil-Sessions. */
export async function profilSessionRechte(db: Db, benutzer: { vereinId: string; rolle: string; rollenprofilId?: unknown; rollenprofilIds?: unknown }): Promise<readonly Berechtigung[] | null> {
  if (benutzer.rolle !== 'mitglied' || !/^[a-f0-9]{24}$/.test(benutzer.vereinId)) return null;
  const verein = await db.collection('vereine').findOne({ _id: new ObjectId(benutzer.vereinId), eigeneRollenAktiv: true, rollenSessionsFreigegeben: true });
  if (!verein) return null;
  return gueltigeProfilrechte(db, benutzer);
}
