import { ObjectId, type Db, type MongoClient } from 'mongodb';

/** Internal service; activation must not be exposed until effective rights are integrated. */
export async function setzeRollenaktivierung(client: MongoClient, db: Db, vereinId: string, akteur: string, aktiv: boolean): Promise<void> {
  await client.withSession(session => session.withTransaction(async () => {
    const verein = await db.collection('vereine').findOneAndUpdate(
      { _id: new ObjectId(vereinId) }, { $inc: { rollenRevision: 1 } },
      { session, returnDocument: 'after' }
    );
    if (!verein) throw new Error('ROLLEN_VEREIN_FEHLT');
    const admin = await db.collection('benutzer').findOne(
      { _id: new ObjectId(akteur), vereinId, rolle: 'admin', aktiv: true }, { session }
    );
    if (!admin || admin.rollenprofilId != null || admin.rollenprofilIds != null) throw new Error('ROLLEN_ADMIN_ERFORDERLICH');
    if ((verein.eigeneRollenAktiv === true) === aktiv) return;
    if (!aktiv) {
      const filter = { vereinId, $or: [
        { rollenprofilId: { $exists: true, $ne: null } },
        { rollenprofilIds: { $exists: true, $ne: null } }
      ] };
      if (await db.collection('benutzer').findOne(filter, { session }) ||
          await db.collection('einladungen').findOne({ ...filter, status: 'offen' }, { session })) {
        throw new Error('ROLLEN_REFERENZIERT');
      }
    }
    await db.collection('vereine').updateOne({ _id: new ObjectId(vereinId) },
      { $set: { eigeneRollenAktiv: aktiv } }, { session });
    await db.collection('rollenhistorie').insertOne({
      vereinId, akteur, aktion: 'aktivierung', vorher: verein.eigeneRollenAktiv === true,
      nachher: aktiv, zeitpunkt: new Date()
    }, { session });
  }));
}
