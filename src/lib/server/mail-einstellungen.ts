import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { ObjectId } from 'mongodb';
import { db } from './mongodb';

export type MailKonfiguration = {
  methode: 'resend' | 'smtp' | 'microsoft365';
  microsoft365?: { tenantId: string; clientId: string; absender: string };
  smtp?: { host: string; port: number; secure: boolean; benutzername: string; absender: string; geheimnis?: string };
};

function key(): Buffer {
  const wert = process.env.MAIL_ENCRYPTION_KEY ?? '';
  if (!/^[a-f0-9]{64}$/i.test(wert)) throw new Error('MAIL_ENCRYPTION_KEY muss 32 Byte hexadezimal enthalten.');
  return Buffer.from(wert, 'hex');
}

export function verschluesseln(klartext: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(), iv, { authTagLength: 16 });
  const inhalt = Buffer.concat([cipher.update(klartext, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), inhalt].map((teil) => teil.toString('base64url')).join('.');
}

export function entschluesseln(wert: string): string {
  const teile = wert.split('.');
  if (teile.length !== 3 || teile.some((teil) => !/^[A-Za-z0-9_-]+$/.test(teil))) {
    throw new Error('Ungültiges verschlüsseltes Mail-Geheimnis.');
  }
  const [iv, tag, inhalt] = teile.map((teil) => Buffer.from(teil, 'base64url'));
  if (iv.length !== 12 || tag.length !== 16 || !inhalt.length ||
      [iv, tag, inhalt].some((teil, index) => teil.toString('base64url') !== teile[index])) {
    throw new Error('Ungültiges verschlüsseltes Mail-Geheimnis.');
  }
  const decipher = createDecipheriv('aes-256-gcm', key(), iv, { authTagLength: 16 });
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(inhalt), decipher.final()]).toString('utf8');
}

export async function ladeMailKonfiguration(vereinId: string): Promise<MailKonfiguration> {
  const verein = await db.collection('vereine').findOne({ _id: new ObjectId(vereinId) });
  const mail = verein?.mailEinstellungen;
  if (mail?.methode === 'smtp') return { methode: 'smtp', smtp: mail.smtp };
  if (mail?.methode === 'microsoft365') return { methode: 'microsoft365', microsoft365: mail.microsoft365 };
  return { methode: 'resend' };
}
