import { setTimeout as warten } from 'node:timers/promises';
import { performance } from 'node:perf_hooks';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { resetAnfrageSpeichern } from '../../../lib/server/passwort-reset-warteschlange';
import { resetLimitErlaubt } from '../../../lib/server/passwort-reset-limit';
import { resetLink } from '../../../lib/server/passwort-reset-url';

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
  const start = performance.now();
  const antwort = async () => {
    // Account lookup and mail delivery happen only in the scheduled worker.
    await warten(Math.max(0, 1500 - (performance.now() - start)));
    return json({ meldung: 'Falls eine Zurücksetzung möglich ist, erhältst du eine E-Mail. Andernfalls kontaktiere deine Vereinsadministration.' }, { headers: { 'Cache-Control': 'no-store' } });
  };
  try {
    const daten = await request.json().catch(() => null);
    const email = typeof daten?.email === 'string' ? daten.email.trim().toLowerCase() : '';
    if (!await resetLimitErlaubt('anfrage', 'ip:' + getClientAddress(), 10, 900000)) return antwort();
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return antwort();
    if (!await resetLimitErlaubt('anfrage', 'email:' + email, 3, 1800000)) return antwort();
    if (process.env.MONGODB_DB_NAME === 'clubmatiq_demo' || !resetLink('a'.repeat(64))) return antwort();
    const vereinId = typeof daten?.vereinId === 'string' ? daten.vereinId.trim() : '';
    if (vereinId.length > 128) return antwort();
    await resetAnfrageSpeichern(email, vereinId);
  } catch {
    // Never expose account state or provider errors.
  }
  return antwort();
};
