import { ObjectId, type Db, type MongoClient, type ClientSession } from 'mongodb';

export async function mitRollenTransaktion<T>(client: MongoClient, db: Db, vereinId: string, akteur: string, aktion: (session: ClientSession) => Promise<T>, aktivErforderlich = true): Promise<T> {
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
    if (!admin || admin.rollenprofilId != null || admin.rollenprofilIds != null) throw new Error('ROLLEN_ADMIN_ERFORDERLICH');
    return aktion(session);
  }));
}

export async function protokolliereRollenAenderung(db: Db, session: ClientSession, vereinId: string, akteur: string, rollenId: string, aktion: 'erstellt' | 'bearbeitet' | 'geloescht', vorher: unknown, nachher: unknown): Promise<void> {
  await db.collection('rollenhistorie').insertOne({ vereinId, akteur, rollenId, aktion, vorher, nachher, zeitpunkt: new Date() }, { session });
}
