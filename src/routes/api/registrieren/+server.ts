
import { json } from '@sveltejs/kit';
import { hash, argon2id } from 'argon2';
import { oeffentlicheAnfrageErlaubt } from '../../../lib/server/auth-limit';
import { randomBytes, createHash } from 'node:crypto';
import { client, db } from '../../../lib/server/mongodb';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({
  request,
  cookies,
  getClientAddress
}) => {
  try {
    const daten: unknown = await request.json().catch(() => null);
    if (!daten || typeof daten !== 'object' || Array.isArray(daten)) {
      return json({ fehler: 'Bitte alle Pflichtfelder ausfüllen.' }, { status: 400 });
    }
    const eingabe = daten as Record<string, unknown>;
    const text = (wert: unknown) => typeof wert === 'string' ? wert.trim() : '';
    const vereinsname = text(eingabe.vereinsname);
    const vereinskuerzel = text(eingabe.vereinskuerzel);
    const vorname = text(eingabe.vorname);
    const nachname = text(eingabe.nachname);
    const email = text(eingabe.email).toLowerCase();
    const passwort = typeof eingabe.passwort === 'string' ? eingabe.passwort : '';

    // ========================================
    // Eingaben überprüfen
    // ========================================

    if (
      !vereinsname ||
      !vorname ||
      !nachname ||
      !email ||
      !passwort
    ) {
      return json(
        { fehler: 'Bitte alle Pflichtfelder ausfüllen.' },
        { status: 400 }
      );
    }

    if (vereinsname.length > 200 || vereinskuerzel.length > 30 || vorname.length > 100 || nachname.length > 100 || email.length > 254 || passwort.length > 1024) {
      return json({ fehler: 'Mindestens eine Eingabe ist zu lang.' }, { status: 400 });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json(
        { fehler: 'Bitte eine gültige E-Mail-Adresse angeben.' },
        { status: 400 }
      );
    }

    if (passwort.length < 12) {
      return json(
        {
          fehler:
            'Das Passwort muss mindestens 12 Zeichen haben.'
        },
        { status: 400 }
      );
    }

    if (!await oeffentlicheAnfrageErlaubt('registrierung', getClientAddress, email)) {
      return json({ fehler: 'Zu viele Registrierungsversuche. Bitte versuche es später erneut.' }, { status: 429, headers: { 'Retry-After': '900', 'Cache-Control': 'no-store' } });
    }
    const benutzerCollection = db.collection('benutzer');

    // Der eindeutige Index verhindert auch parallele Doppelregistrierungen.
    await benutzerCollection.createIndex({ email: 1 }, { unique: true });

    const vorhandenerBenutzer = await benutzerCollection.findOne({ email });
    if (vorhandenerBenutzer) {
      return json({ fehler: 'Diese E-Mail-Adresse ist bereits registriert.' }, { status: 409 });
    }

    // Bei erfolgreicher Registrierung die bisherige Browser-Sitzung ersetzen.
    const alterToken = cookies.get?.('clubmatiq_session');
    const alterTokenHash = alterToken && /^[a-f0-9]{64}$/.test(alterToken)
      ? createHash('sha256').update(alterToken).digest('hex') : null;
    const passwortHash = await hash(passwort, { type: argon2id });
    const jetzt = new Date();
    const token = randomBytes(32).toString('hex');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const ablaufdatum = new Date(Date.now() + 2 * 60 * 60 * 1000);

    const session = client.startSession();
    let vereinId = '';
    let benutzerId = '';

    try {
      // Verein, Benutzer und Anmeldung werden gemeinsam gespeichert oder verworfen.
      await session.withTransaction(async () => {
        const vereinErgebnis = await db.collection('vereine').insertOne({
          name: vereinsname,
          kuerzel: vereinskuerzel,
          erstelltAm: jetzt,
          integrationen: { clubdesk: { aktiviert: false, status: 'nicht_verbunden' } }
        }, { session });
        vereinId = vereinErgebnis.insertedId.toString();

        const benutzerErgebnis = await benutzerCollection.insertOne({
          vereinId,
          vorname,
          nachname,
          email,
          passwortHash,
          rolle: 'admin',
          aktiv: true,
          erstelltAm: jetzt
        }, { session });
        benutzerId = benutzerErgebnis.insertedId.toString();

        await db.collection('sessions').insertOne({
          tokenHash,
          benutzerId,
          vereinId,
          erstelltAm: jetzt,
          letzteAktivitaet: jetzt,
          ablaufdatum
        }, { session });
        if (alterTokenHash) await db.collection('sessions').deleteOne({ tokenHash: alterTokenHash }, { session });
      });
    } finally {
      await session.endSession();
    }

    cookies.set('clubmatiq_session', token, {
      path: '/',
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production' || new URL(request.url).protocol === 'https:',
      sameSite: 'lax',
      expires: ablaufdatum
    });

    return json({
      erfolg: true,
      nachricht: 'Verein erstellt und automatisch angemeldet.',
      vereinId,
      benutzerId
    }, { status: 201, headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 11000) {
      return json({ fehler: 'Diese E-Mail-Adresse ist bereits registriert.' }, { status: 409 });
    }
    console.error('Registrierungsfehler.');

    return json(
      {
        fehler:
          'Die Registrierung konnte nicht abgeschlossen werden.'
      },
      { status: 500 }
    );
  }
};
