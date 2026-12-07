import { randomBytes, createHash } from 'node:crypto';

export const RESET_GUELTIGKEIT_MS = 30 * 60 * 1000;

export function resetTokenHash(token: string): string | null {
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  return createHash('sha256').update('clubmatiq:passwort-reset:v1:').update(token).digest('hex');
}

export function erstelleResetToken(jetzt = new Date()) {
  const token = randomBytes(32).toString('hex');
  return { token, tokenHash: resetTokenHash(token)!, ablaufdatum: new Date(jetzt.getTime() + RESET_GUELTIGKEIT_MS) };
}
