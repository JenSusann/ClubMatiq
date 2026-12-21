import { createHash } from 'node:crypto';
import { MongoServerError, type Db } from 'mongodb';
import { db } from './mongodb';

// Je Instanz eigener Client; Begrenzung bleibt gemeinsam in MongoDB.
export function erstelleResetLimiter(datenbank: Pick<Db, 'collection'>) {
  return async function resetLimitErlaubt(
    zweck: 'anfrage' | 'einloesen' | 'anmeldung' | 'registrierung' | 'einladung-lesen' | 'einladung-annehmen' | 'einladung-versand' | 'bild-upload' | 'logo-upload',
    schluessel: string,
    maximum: number,
    fensterMs: number,
    jetzt = new Date()
  ): Promise<boolean> {
    if (!Number.isSafeInteger(maximum) || maximum < 1 || !Number.isSafeInteger(fensterMs) || fensterMs < 1) return false;
    const fenster = Math.floor(jetzt.getTime() / fensterMs);
    const id = createHash('sha256').update(JSON.stringify([zweck, schluessel, fensterMs, fenster])).digest('hex');
    const collection = datenbank.collection<{ _id: string; anzahl: number; ablaufdatum: Date }>('passwort_reset_limits');
    try {
      const result = await collection.updateOne(
        { _id: id, anzahl: { $lt: maximum } },
        { $inc: { anzahl: 1 }, $setOnInsert: { ablaufdatum: new Date((fenster + 1) * fensterMs) } },
        { upsert: true }
      );
      return result.modifiedCount === 1 || result.upsertedCount === 1;
    } catch (error) {
      if (error instanceof MongoServerError && error.code === 11000) {
        // Die erste parallele Anfrage kann den Zähler bereits angelegt haben.
        // Ohne Upsert einmal atomar inkrementieren; bei vollem Limit bleibt er unverändert.
        const result = await collection.updateOne({ _id: id, anzahl: { $lt: maximum } }, { $inc: { anzahl: 1 } });
        return result.modifiedCount === 1;
      }
      throw error;
    }
  }
}

export const resetLimitErlaubt = erstelleResetLimiter(db);

export async function erstelleResetLimitIndizes(): Promise<void> {
  await db.collection('passwort_reset_limits').createIndex({ ablaufdatum: 1 }, { expireAfterSeconds: 0 });
}
