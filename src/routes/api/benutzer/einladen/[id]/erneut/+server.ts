import { json } from '@sveltejs/kit';
import { ObjectId } from 'mongodb';
import { randomUUID } from 'node:crypto';
import 'dotenv/config';
import { db, client } from '../../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../../lib/server/berechtigungen';
import { mitRollenTransaktion } from '../../../../../../lib/server/rollentransaktion';
import { erstelleEinladungstoken, berechneAblaufdatum, type Einladung } from '../../../../../../lib/server/einladungen';
import { versendeEinladung } from '../../../../../../lib/server/email';
import { einladungsVersandErlaubt } from '../../../../../../lib/server/auth-limit';
import { einladungsUrl } from '../../../../../../lib/server/einladungs-url';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ locals, params, request }) => {
  const fehler = pruefeBerechtigung(locals.benutzer, 'benutzer:verwalten');
  if (fehler) return fehler;
  if (!/^[a-f0-9]{24}$/i.test(params.id)) return json({ fehler: 'Ungültige Einladung.' }, { status: 400 });
  const vereinId = locals.benutzer!.vereinId;
  if (!/^[a-f0-9]{24}$/i.test(vereinId)) return json({ fehler: 'Ungültiger Vereinskontext.' }, { status: 403 });
  const _id = new ObjectId(params.id);
  const einladungen = db.collection<Einladung>('einladungen');
  try {
    const einladung = await einladungen.findOne({ _id, vereinId, status: 'offen' });
    if (!einladung) return json({ fehler: 'Offene Einladung nicht gefunden.' }, { status: 404 });
    if (einladung.versendetAm && Date.now() - einladung.versendetAm.getTime() < 60_000) {
      return json({ fehler: 'Bitte warte eine Minute vor dem erneuten Versand.' }, { status: 429 });
    }
    const { token, tokenHash } = erstelleEinladungstoken();
    const ablaufdatum = berechneAblaufdatum();
    const link = einladungsUrl(token, request.url);
    if (!link) return json({ fehler: 'Die öffentliche Anwendungs-URL ist nicht korrekt konfiguriert.' }, { status: 503 });
    if (!await einladungsVersandErlaubt(vereinId, einladung.email)) return json({ fehler: 'Zu viele Einladungen. Bitte versuche es später erneut.' }, { status: 429, headers: { 'Retry-After': '900' } });
    const versandReservierungId = randomUUID();
    const reservierung = await mitRollenTransaktion(client, db, vereinId, locals.benutzer!.id, async session => {
      const jetzt = new Date();
      const versandReserviertBis = new Date(jetzt.getTime() + 60000);
      // Aktuelle Adminrolle und Reservierung gehören zur selben Transaktion.
      return einladungen.updateOne({
        _id, vereinId, status: 'offen', tokenHash: einladung.tokenHash,
        $and: [
          { $or: [{ versendetAm: { $exists: false } }, { versendetAm: { $lte: new Date(jetzt.getTime() - 60000) } }] },
          { $or: [{ versandReserviertBis: { $exists: false } }, { versandReserviertBis: { $lte: jetzt } }] }
        ]
      }, { $set: { versandReserviertBis, versandReservierungId } }, { session });
    }, false);
    if (reservierung.matchedCount !== 1) return json({ fehler: 'Bitte warte eine Minute vor dem erneuten Versand.' }, { status: 429 });
    const verein = await db.collection('vereine').findOne({ _id: new ObjectId(vereinId) });
    const versand = await versendeEinladung({
      email: einladung.email, vorname: einladung.vorname,
      verein: typeof verein?.name === 'string' ? verein.name : 'deinem Verein',
      link,
      ablaufdatum, vereinId
    });
    // Nur der Besitzer der Reservierung darf den Token ersetzen.
    const aktualisiert = await einladungen.updateOne({ _id, vereinId, status: 'offen', tokenHash: einladung.tokenHash, versandReservierungId }, {
      $set: { tokenHash, ablaufdatum, versendetAm: new Date(), resendId: versand.id }
    });
    if (aktualisiert.matchedCount !== 1) return json({ fehler: 'Die Einladung wurde zwischenzeitlich geändert. Bitte prüfe ihren Status.' }, { status: 409 });
    return json({ erfolg: true, nachricht: 'Einladung erneut versendet.' }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    if (error instanceof Error && ['ROLLEN_DEAKTIVIERT', 'ROLLEN_ADMIN_ERFORDERLICH'].includes(error.message)) return json({ fehler: 'Keine Berechtigung.' }, { status: 403 });
    console.error('Einladung erneut versenden fehlgeschlagen.');
    return json({ fehler: 'E-Mail konnte nicht versendet werden.' }, { status: 502 });
  }
};
