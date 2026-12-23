import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { resetEinloesen } from '../../../lib/server/passwort-reset';
import { resetLimitErlaubt } from '../../../lib/server/passwort-reset-limit';
import { versendePasswortResetMail } from '../../../lib/server/email';

export const POST: RequestHandler = async ({ request, cookies, getClientAddress }) => {
  const headers = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' };
  try {
    if (process.env.MONGODB_DB_NAME === 'clubmatiq_demo' || !await resetLimitErlaubt('einloesen', getClientAddress(), 20, 900000)) {
      return json({ fehler: 'Zurücksetzung derzeit nicht möglich. Bitte versuche es später.' }, { status: 429, headers });
    }
    const daten = await request.json().catch(() => null);
    const token = typeof daten?.token === 'string' ? daten.token : '';
    const neu = typeof daten?.neu === 'string' ? daten.neu : '';
    const wiederholung = typeof daten?.wiederholung === 'string' ? daten.wiederholung : '';
    if (neu.length < 12 || neu.length > 1024 || neu !== wiederholung) return json({ fehler: 'Das Passwort muss 12 bis 1024 Zeichen haben und die Wiederholung muss übereinstimmen.' }, { status: 400, headers });
    const konto = await resetEinloesen(token, neu, wiederholung);
    if (!konto) return json({ fehler: 'Der Link ist ungültig oder abgelaufen oder das neue Passwort entspricht dem bisherigen. Wähle ein anderes Passwort oder fordere einen neuen Link an.' }, { status: 400, headers });
    cookies.delete('clubmatiq_session', { path: '/' });
    try { await versendePasswortResetMail({ vereinId: konto.vereinId, email: konto.email }); } catch { /* Password change remains valid. */ }
    return json({ erfolg: true }, { headers });
  } catch {
    return json({ fehler: 'Zurücksetzung derzeit nicht möglich.' }, { status: 503, headers });
  }
};
