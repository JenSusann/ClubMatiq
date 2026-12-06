import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/mongodb';
import { resetAusstellen } from '$lib/server/passwort-reset';
import { resetLimitErlaubt } from '$lib/server/passwort-reset-limit';
import { resetLink } from '$lib/server/passwort-reset-url';
import { versendePasswortResetMail } from '$lib/server/email';

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
  const antwort = () => json({ meldung: 'Falls eine Zurücksetzung möglich ist, erhältst du eine E-Mail. Andernfalls kontaktiere deine Vereinsadministration.' }, { headers: { 'Cache-Control': 'no-store' } });
  try {
    const daten = await request.json().catch(() => null);
    const email = typeof daten?.email === 'string' ? daten.email.trim().toLowerCase() : '';
    if (!await resetLimitErlaubt('anfrage', 'ip:' + getClientAddress(), 10, 900000)) return antwort();
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return antwort();
    if (!await resetLimitErlaubt('anfrage', 'email:' + email, 3, 1800000)) return antwort();
    if (process.env.MONGODB_DB_NAME === 'clubmatiq_demo' || !resetLink('a'.repeat(64))) return antwort();
    const konten = await db.collection('benutzer').find({ email }).limit(2).toArray();
    const konto = konten[0];
    if (konten.length !== 1 || konto.aktiv !== true || typeof konto.vereinId !== 'string') return antwort();
    const token = await resetAusstellen(konto._id, konto.vereinId);
    const link = token && resetLink(token);
    if (link) await versendePasswortResetMail({ vereinId: konto.vereinId, email, link });
  } catch {
    // Never expose account state or provider errors.
  }
  return antwort();
};
