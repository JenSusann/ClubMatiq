import { ObjectId } from 'mongodb';
import { hash, verify, argon2id } from 'argon2';
import { client, db } from './mongodb';
import { erstelleResetToken, resetTokenHash } from './passwort-reset-token';

// Store only the latest reset on the account, so concurrent issuance cannot
// leave multiple valid tokens. Expiry is checked explicitly on consumption.
export async function resetAusstellen(benutzerId: ObjectId, vereinId: string) {
  await entferneAbgelaufeneResetTokens();
  const reset = erstelleResetToken();
  const result = await db.collection('benutzer').updateOne(
    { _id: benutzerId, vereinId, aktiv: true },
    { $set: { passwortReset: { tokenHash: reset.tokenHash, ablaufdatum: reset.ablaufdatum, zweck: 'passwort-reset' } } }
  );
  return result.matchedCount === 1 ? reset.token : null;
}

export async function resetEinloesen(token: string, neu: string, wiederholung: string) {
  const tokenHash = resetTokenHash(token);
  if (!tokenHash || neu.length < 12 || neu.length > 1024 || neu !== wiederholung) return null;
  const collection = db.collection('benutzer');
  const filter = { aktiv: true, 'passwortReset.tokenHash': tokenHash, 'passwortReset.zweck': 'passwort-reset' };
  const konto = await collection.findOne({ ...filter, 'passwortReset.ablaufdatum': { $gt: new Date() } });
  if (!konto || typeof konto.passwortHash !== 'string') return null;
  if (await verify(konto.passwortHash, neu)) return null;
  const passwortHash = await hash(neu, { type: argon2id });
  return client.withSession(async (session) => session.withTransaction(async () => {
    const result = await collection.updateOne(
      { ...filter, _id: konto._id, vereinId: konto.vereinId, passwortHash: konto.passwortHash, 'passwortReset.ablaufdatum': { $gt: new Date() } },
      { $set: { passwortHash, passwortwechselErforderlich: false, passwortGeaendertAm: new Date() }, $unset: { passwortReset: '' } },
      { session }
    );
    if (result.matchedCount !== 1) return null;
    await db.collection('sessions').deleteMany({ benutzerId: konto._id.toString() }, { session });
    return { benutzerId: konto._id.toString(), vereinId: konto.vereinId, email: konto.email };
  }));
}

// Never use a TTL index on embedded reset data: MongoDB would delete the account.
export async function entferneAbgelaufeneResetTokens(jetzt = new Date()) {
  const result = await db.collection('benutzer').updateMany(
    { 'passwortReset.ablaufdatum': { $lte: jetzt } },
    { $unset: { passwortReset: '' } }
  );
  return result.modifiedCount;
}
