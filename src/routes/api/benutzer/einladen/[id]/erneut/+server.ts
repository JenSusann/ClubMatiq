import { json } from '@sveltejs/kit';
import { ObjectId } from 'mongodb';
import 'dotenv/config';
import { db } from '../../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../../lib/server/berechtigungen';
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
  const einladungen = db.collection<Einladung>('einladungen');
  const einladung = await einladungen.findOne({ _id: new ObjectId(params.id), vereinId, status: 'offen' });
  if (!einladung) return json({ fehler: 'Offene Einladung nicht gefunden.' }, { status: 404 });
  if (einladung.versendetAm && Date.now() - einladung.versendetAm.getTime() < 60_000) {
    return json({ fehler: 'Bitte warte eine Minute vor dem erneuten Versand.' }, { status: 429 });
  }
  const { token, tokenHash } = erstelleEinladungstoken();
  const ablaufdatum = berechneAblaufdatum();
  const link = einladungsUrl(token, request.url);
  if (!link) return json({ fehler: 'Die öffentliche Anwendungs-URL ist nicht korrekt konfiguriert.' }, { status: 503 });
  try {
    if (!await einladungsVersandErlaubt(vereinId, einladung.email)) return json({ fehler: 'Zu viele Einladungen. Bitte versuche es später erneut.' }, { status: 429, headers: { 'Retry-After': '900' } });
    const jetzt = new Date();
    const versandReserviertBis = new Date(jetzt.getTime() + 60000);
    const reservierung = await einladungen.updateOne({
      _id: einladung._id, vereinId, status: 'offen',
      $and: [
        { $or: [{ versendetAm: { $exists: false } }, { versendetAm: { $lte: new Date(jetzt.getTime() - 60000) } }] },
        { $or: [{ versandReserviertBis: { $exists: false } }, { versandReserviertBis: { $lte: jetzt } }] }
      ]
    }, { $set: { versandReserviertBis } });
    if (reservierung.matchedCount !== 1) return json({ fehler: 'Bitte warte eine Minute vor dem erneuten Versand.' }, { status: 429 });
    const verein = await db.collection('vereine').findOne({ _id: new ObjectId(vereinId) });
    const versand = await versendeEinladung({
      email: einladung.email, vorname: einladung.vorname,
      verein: typeof verein?.name === 'string' ? verein.name : 'deinem Verein',
      link,
      ablaufdatum, vereinId
    });
    const aktualisiert = await einladungen.updateOne({ _id: einladung._id, vereinId, status: 'offen', versandReserviertBis }, {
      $set: { tokenHash, ablaufdatum, versendetAm: new Date(), resendId: versand.id }
    });
    if (aktualisiert.matchedCount !== 1) return json({ fehler: 'Die Einladung wurde zwischenzeitlich geändert. Bitte prüfe ihren Status.' }, { status: 409 });
    return json({ erfolg: true, nachricht: 'Einladung erneut versendet.' });
  } catch {
    console.error('Einladung erneut versenden fehlgeschlagen.');
    return json({ fehler: 'E-Mail konnte nicht versendet werden.' }, { status: 502 });
  }
};
