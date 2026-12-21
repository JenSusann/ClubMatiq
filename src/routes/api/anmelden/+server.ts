
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { verify } from 'argon2';
import { oeffentlicheAnfrageErlaubt } from '../../../lib/server/auth-limit';

// Argon2id-Vergleichswert ohne zugehöriges Benutzerkonto, mit Standardkosten.
const DUMMY_HASH = '$argon2id$v=19$m=65536,t=3,p=4$ImspLR91omZijSgvMb5pSg$k4qV0RgYx9Jry52UKT+f+twlhQ9ehLL8A+ZvHtj1v1E';
import { randomBytes, createHash } from 'node:crypto';
import { ObjectId } from 'mongodb';
import { client, db } from '../../../lib/server/mongodb';
import { profilSessionRechte } from '../../../lib/server/rollenaufloesung';

export const POST: RequestHandler = async ({ request, cookies, getClientAddress }) => {
  try {
    const daten = await request.json().catch(() => null);
    if (!daten || typeof daten !== 'object' || Array.isArray(daten)) {
      return json({ fehler: 'Ungültige Anmeldedaten.' }, { status: 400 });
    }

    const email =
      typeof daten.email === 'string'
        ? daten.email.trim().toLowerCase()
        : '';

    const passwort =
      typeof daten.passwort === 'string'
        ? daten.passwort
        : '';

    // Eingaben prüfen
    if (!email || !passwort || email.length > 254 || passwort.length > 1024) {
      return json(
        { fehler: 'Bitte E-Mail-Adresse und Passwort eingeben.' },
        { status: 400 }
      );
    }

    if (!await oeffentlicheAnfrageErlaubt('anmeldung', getClientAddress, email)) {
      return json({ fehler: 'Zu viele Anmeldeversuche. Bitte versuche es später erneut.' }, { status: 429, headers: { 'Retry-After': '900', 'Cache-Control': 'no-store' } });
    }

    // Benutzer in MongoDB suchen
    const benutzer = await db.collection('benutzer').findOne({ email });

    // Keine Information preisgeben, ob die E-Mail existiert
    if (
      !benutzer ||
      typeof benutzer.passwortHash !== 'string'
    ) {
      await verify(DUMMY_HASH, passwort);
      return json(
        { fehler: 'E-Mail-Adresse oder Passwort ist falsch.' },
        { status: 401 }
      );
    }

    // Passwort mit Argon2 überprüfen
    const passwortKorrekt = await verify(
      benutzer.passwortHash,
      passwort
    );

    if (!passwortKorrekt) {
      return json(
        { fehler: 'E-Mail-Adresse oder Passwort ist falsch.' },
        { status: 401 }
      );
    }

    if (benutzer.aktiv !== true) {
      return json({
        fehler: 'Dein Benutzerkonto wurde deaktiviert. Falls du glaubst, dass dies ein Fehler ist, wende dich bitte an den Administrator deines Vereins.'
      }, { status: 403 });
    }

    if (!['admin', 'materialverantwortlich', 'leiter', 'mitglied', 'kassier'].includes(benutzer.rolle)) return json({ fehler: 'Deine Benutzerrolle ist nicht verfügbar.' }, { status: 403 });

    if (typeof benutzer.vereinId !== 'string' || !/^[a-f0-9]{24}$/.test(benutzer.vereinId)) {
      return json({ fehler: 'E-Mail-Adresse oder Passwort ist falsch.' }, { status: 401 });
    }
    const vereinId = new ObjectId(benutzer.vereinId);

    if (benutzer.rollenprofilId != null || benutzer.rollenprofilIds != null) {
      const rechte = await profilSessionRechte(db, { vereinId: benutzer.vereinId, rolle: benutzer.rolle, rollenprofilId: benutzer.rollenprofilId, rollenprofilIds: benutzer.rollenprofilIds });
      if (rechte === null) return json({ fehler: 'Dein Rollenprofil ist nicht verfügbar. Bitte wende dich an die Vereinsadministration.' }, { status: 403 });
    }

    // Nur die mitgebrachte Browser-Sitzung ersetzen, nie alle Kontositzungen.
    const alterToken = cookies.get?.('clubmatiq_session');
    const alterTokenHash = alterToken && /^[a-f0-9]{64}$/.test(alterToken)
      ? createHash('sha256').update(alterToken).digest('hex') : null;

    // Zufälligen Session-Token erstellen
    const sessionToken = randomBytes(32).toString('hex');

    // Nur den Hash in der Datenbank speichern
    const tokenHash = createHash('sha256')
      .update(sessionToken)
      .digest('hex');

    // Absolute Sitzungsdauer: zwei Stunden
    const ablaufdatum = new Date(
      Date.now() + 2 * 60 * 60 * 1000
    );

    // Session in MongoDB speichern
    const erstellt = await client.withSession(async (session) => session.withTransaction(async () => {
      // Eine gültige Vereinsreferenz allein genügt nicht: Der Verein muss existieren.
      const verein = await db.collection('vereine').findOne({ _id: vereinId }, { session, projection: { _id: 1 } });
      if (!verein) return false;
      // Serialize session issuance with password changes on the same account.
      const guard = await db.collection('benutzer').updateOne(
        { _id: benutzer._id, vereinId: benutzer.vereinId, aktiv: true, passwortHash: benutzer.passwortHash, rolle: benutzer.rolle, rollenprofilId: benutzer.rollenprofilId ?? null, rollenprofilIds: benutzer.rollenprofilIds ?? null },
        { $inc: { sessionVersion: 1 } }, { session }
      );
      if (guard.matchedCount !== 1) return false;
      await db.collection('sessions').insertOne({
      benutzerId: benutzer._id.toString(),
      vereinId: benutzer.vereinId,
      tokenHash,
      erstelltAm: new Date(),
      letzteAktivitaet: new Date(),
      ablaufdatum
      }, { session });
      if (alterTokenHash) await db.collection('sessions').deleteOne({ tokenHash: alterTokenHash }, { session });
      return true;
    }));
    if (!erstellt) return json({ fehler: 'E-Mail-Adresse oder Passwort ist falsch.' }, { status: 401 });

    // Sicheres Session-Cookie setzen
    cookies.set('clubmatiq_session', sessionToken, {
      path: '/',
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production' || new URL(request.url).protocol === 'https:',
      sameSite: 'lax',
      expires: ablaufdatum
    });

    return json({
      erfolg: true,
      meldung: 'Anmeldung erfolgreich.',
      passwortwechselErforderlich: benutzer.passwortwechselErforderlich === true,
      benutzer: {
        id: benutzer._id.toString(),
        vorname: benutzer.vorname,
        nachname: benutzer.nachname,
        email: benutzer.email,
        rolle: benutzer.rolle,
        vereinId: benutzer.vereinId
      }
    }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Fehler bei der Anmeldung:', error instanceof Error ? error.name : 'Unbekannter Fehler');

    return json(
      { fehler: 'Bei der Anmeldung ist ein Fehler aufgetreten.' },
      { status: 500 }
    );
  }
};
