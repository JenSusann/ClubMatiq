import { db } from './mongodb';
import { resetAusstellen } from './passwort-reset';
import { resetLink } from './passwort-reset-url';
import { versendePasswortResetMail } from './email';

export async function resetAnfrageSpeichern(email: string, vereinId: string) {
  const jetzt = new Date();
  await db.collection('passwort_reset_anfragen').insertOne({
    email, vereinId, erstelltAm: jetzt,
    ablaufdatum: new Date(jetzt.getTime() + 10 * 60 * 1000),
    status: 'offen'
  });
}

// Atomically claim a request; never issue a token for an expired request.
export async function resetAnfrageVerarbeiten(): Promise<boolean> {
  const collection = db.collection('passwort_reset_anfragen');
  const anfrage = await collection.findOneAndUpdate(
    { status: 'offen', ablaufdatum: { $gt: new Date() } },
    { $set: { status: 'verarbeitung' } },
    { sort: { erstelltAm: 1 }, returnDocument: 'after' }
  );
  if (!anfrage) return false;
  try {
    if (process.env.MONGODB_DB_NAME === 'clubmatiq_demo' || !resetLink('a'.repeat(64))) return true;
    const { email, vereinId } = anfrage;
    const konten = await db.collection('benutzer').find(vereinId ? { email, vereinId } : { email }).limit(2).toArray();
    const konto = konten[0];
    if (konten.length !== 1 || konto.aktiv !== true || typeof konto.vereinId !== 'string') return true;
    const token = await resetAusstellen(konto._id, konto.vereinId);
    const link = token && resetLink(token);
    if (link) await versendePasswortResetMail({ vereinId: konto.vereinId, email, link });
  } finally {
    await collection.deleteOne({ _id: anfrage._id });
  }
  return true;
}
