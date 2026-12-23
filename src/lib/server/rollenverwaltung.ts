import type { Db, MongoClient } from 'mongodb';
import { erstelleRollenindizes, rolleErstellen, rolleBearbeiten, rollenFilter, ROLLEN_COLLECTION } from './rollenpersistenz';
import { mitRollenTransaktion, protokolliereRollenAenderung } from './rollentransaktion';
import { validiereRollenprofil, type Rollenprofil } from './rollenmodell';
import { pruefeNeueAltberechtigungen } from './rollenprofile';
import { pruefeDelegierteRollenAenderung } from './rollendelegation';

export async function speichereRolle(client: MongoClient, db: Db, vereinId: string, akteur: string, eingabe: unknown, referenz?: { id: string; revision: number }) {
  await erstelleRollenindizes(db);
  return mitRollenTransaktion(client, db, vereinId, akteur, async (session, delegiert) => {
    const vorher = referenz ? await db.collection<Rollenprofil>(ROLLEN_COLLECTION).findOne(rollenFilter(vereinId, referenz.id, referenz.revision), { session }) : null;
    if (referenz && !vorher) throw new Error('ROLLEN_KONFLIKT');
    const neueRechte = validiereRollenprofil(eingabe).berechtigungen;
    pruefeDelegierteRollenAenderung(delegiert, referenz?.id, vorher?.berechtigungen ?? [], neueRechte);
    pruefeNeueAltberechtigungen(neueRechte, vorher?.berechtigungen ?? []);
    const nachher = referenz
      ? await rolleBearbeiten(db, session, vereinId, akteur, referenz.id, referenz.revision, eingabe)
      : await rolleErstellen(db, session, vereinId, akteur, eingabe);
    if (!nachher) throw new Error('ROLLEN_KONFLIKT');
    await protokolliereRollenAenderung(db, session, vereinId, akteur, nachher._id.toString(), referenz ? 'bearbeitet' : 'erstellt', vorher, nachher);
    return nachher;
  }, true, referenz ? 'rollen:bearbeiten' : 'rollen:erstellen');
}

export async function loescheRolle(client: MongoClient, db: Db, vereinId: string, akteur: string, id: string, revision: number) {
  return mitRollenTransaktion(client, db, vereinId, akteur, async (session, delegiert) => {
    const filter = rollenFilter(vereinId, id, revision);
    const vorher = await db.collection<Rollenprofil>(ROLLEN_COLLECTION).findOne(filter, { session });
    if (!vorher) throw new Error('ROLLEN_KONFLIKT');
    pruefeDelegierteRollenAenderung(delegiert, id, vorher.berechtigungen, []);
    // Rollenreferenzen werden als kanonische ObjectId-Strings gespeichert.
    const referenz = { vereinId, $or: [{ rollenprofilId: id }, { rollenprofilIds: id }] };
    if (await db.collection('benutzer').findOne(referenz, { session }) ||
        await db.collection('einladungen').findOne({ ...referenz, status: 'offen' }, { session })) throw new Error('ROLLEN_REFERENZIERT');
    const result = await db.collection(ROLLEN_COLLECTION).deleteOne(filter, { session });
    if (!result.deletedCount) throw new Error('ROLLEN_KONFLIKT');
    await protokolliereRollenAenderung(db, session, vereinId, akteur, id, 'geloescht', vorher, null);
    return true;
  }, true, 'rollen:loeschen');
}
