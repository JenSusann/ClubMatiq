import { db } from './mongodb';
import { ObjectId } from 'mongodb';

// Atomic reservation across server instances, scoped to the authenticated club.
export async function reserviereMailtest(vereinId: string): Promise<boolean> {
  const jetzt = new Date();
  const ergebnis = await db.collection('vereine').updateOne({
    _id: new ObjectId(vereinId),
    $or: [{ mailtestNaechsterVersuch: { $exists: false } }, { mailtestNaechsterVersuch: { $lte: jetzt } }]
  }, { $set: { mailtestNaechsterVersuch: new Date(jetzt.getTime() + 60000) } });
  return ergebnis.matchedCount === 1;
}
