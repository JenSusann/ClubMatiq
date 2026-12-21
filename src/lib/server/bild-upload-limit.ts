import { resetLimitErlaubt } from './passwort-reset-limit';

const limits = {
  foto: { zweck: 'bild-upload', benutzer: 20, verein: 100 },
  logo: { zweck: 'logo-upload', benutzer: 5, verein: 10 }
} as const;

export const BILD_UPLOAD_FENSTER_MS = 15 * 60 * 1000;

export async function reserviereBildUpload(
  art: keyof typeof limits,
  vereinId: string,
  benutzerId: string,
  jetzt = new Date()
): Promise<boolean> {
  if (!vereinId || !benutzerId) return false;
  const regel = limits[art];
  // Benutzer zuerst prüfen: Ein bereits gedrosselter Benutzer verbraucht
  // dadurch nicht weiter das gemeinsame Vereinskontingent.
  return await resetLimitErlaubt(regel.zweck, JSON.stringify(['benutzer', vereinId, benutzerId]), regel.benutzer, BILD_UPLOAD_FENSTER_MS, jetzt) &&
    await resetLimitErlaubt(regel.zweck, JSON.stringify(['verein', vereinId]), regel.verein, BILD_UPLOAD_FENSTER_MS, jetzt);
}
