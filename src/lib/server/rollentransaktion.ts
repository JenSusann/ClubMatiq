import { ObjectId, type Db, type MongoClient, type ClientSession } from 'mongodb';
import type { Berechtigung } from './berechtigungen';
import { validiereRollenrechte } from './rollenprofile';
import { ROLLEN_COLLECTION } from './rollenpersistenz';
import type { RollenSchreibrecht } from './rollendelegation';

type Delegation = { profilId: string; rechte: readonly Berechtigung[] };

export async function mitRollenTransaktion<T>(client: MongoClient, db: Db, vereinId: string, akteur: string, aktion: (session: ClientSession, delegiert?: Delegation) => Promise<T>, aktivErforderlich = true, rollenrecht?: RollenSchreibrecht): Promise<T> {
  return client.withSession(session => session.withTransaction(async () => {
    // Gemeinsamer Schreibkonfliktpunkt für alle künftigen Rollen- und Adminmutationen.
    const verein = await db.collection('vereine').findOneAndUpdate(
      { _id: new ObjectId(vereinId), ...(aktivErforderlich ? { eigeneRollenAktiv: true } : {}) },
      { $inc: { rollenRevision: 1 } },
      { session, returnDocument: 'after' }
    );
    if (!verein) throw new Error('ROLLEN_DEAKTIVIERT');
    const admin = await db.collection('benutzer').findOne(
      { _id: new ObjectId(akteur), vereinId, aktiv: true, rolle: 'admin' }, { session }
    );
    if (admin && admin.rollenprofilId == null && admin.rollenprofilIds == null) return aktion(session);
    // Nur Rollen-CRUD darf delegiert werden. Alle anderen Aufrufer bleiben Admin-exklusiv.
    if (!rollenrecht || verein.rollenSessionsFreigegeben !== true) throw new Error('ROLLEN_ADMIN_ERFORDERLICH');
    const akteurProfil = await db.collection('benutzer').findOne(
      { _id: new ObjectId(akteur), vereinId, aktiv: true, rolle: 'mitglied' }, { session }
    );
    if (!akteurProfil || akteurProfil.rollenprofilIds != null ||
        typeof akteurProfil.rollenprofilId !== 'string' || !/^[a-f0-9]{24}$/.test(akteurProfil.rollenprofilId)) throw new Error('ROLLEN_ADMIN_ERFORDERLICH');
    const profil = await db.collection(ROLLEN_COLLECTION).findOne(
      { _id: new ObjectId(akteurProfil.rollenprofilId), vereinId }, { session }
    );
    let rechte: Berechtigung[];
    try { rechte = validiereRollenrechte(profil?.berechtigungen); }
    catch { throw new Error('ROLLEN_ADMIN_ERFORDERLICH'); }
    if (!rechte.includes('rollen:lesen') || !rechte.includes(rollenrecht)) throw new Error('ROLLEN_ADMIN_ERFORDERLICH');
    return aktion(session, { profilId: akteurProfil.rollenprofilId, rechte });
  }));
}

export async function protokolliereRollenAenderung(db: Db, session: ClientSession, vereinId: string, akteur: string, rollenId: string, aktion: 'erstellt' | 'bearbeitet' | 'geloescht', vorher: unknown, nachher: unknown): Promise<void> {
  await db.collection('rollenhistorie').insertOne({ vereinId, akteur, rollenId, aktion, vorher, nachher, zeitpunkt: new Date() }, { session });
}
