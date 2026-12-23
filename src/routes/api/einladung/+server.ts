import { ObjectId } from 'mongodb';
import { pruefeProfilzuweisung, profilZuweisungsfelder, protokolliereZuweisung } from '../../../lib/server/rollenzuweisung';
import { json } from '@sveltejs/kit';
import { oeffentlicheAnfrageErlaubt } from '../../../lib/server/auth-limit';
import { createHash } from 'node:crypto';
import { hash, argon2id } from 'argon2';
import { db, client } from '../../../lib/server/mongodb';
import type { RequestHandler } from './$types';
import type { Einladung } from '../../../lib/server/einladungen';

export const GET: RequestHandler = async ({ url, getClientAddress }) => {
  const token = url.searchParams.get('token') ?? '';
  if (!/^[a-f0-9]{64}$/.test(token)) return json({ fehler: 'Ungültige Einladung.' }, { status: 400, headers: { 'Cache-Control': 'private, no-store' } });
  const tokenHash = createHash('sha256').update(token).digest('hex');
  if (!await oeffentlicheAnfrageErlaubt('einladung-lesen', getClientAddress, tokenHash)) return json({ fehler: 'Zu viele Anfragen. Bitte versuche es später erneut.' }, { status: 429, headers: { 'Retry-After': '900', 'Cache-Control': 'no-store' } });
  const einladung = await db.collection<Einladung>('einladungen').findOne({
    tokenHash, status: 'offen', ablaufdatum: { $gt: new Date() }
  });
  if (!einladung || typeof einladung.vereinId !== 'string' || !/^[a-f0-9]{24}$/.test(einladung.vereinId) ||
      !await db.collection('vereine').findOne({ _id: new ObjectId(einladung.vereinId) }, { projection: { _id: 1 } })) {
    return json({ fehler: 'Einladung ungültig oder abgelaufen.' }, { status: 404, headers: { 'Cache-Control': 'private, no-store' } });
  }
  return json({ vorname: einladung.vorname, nachname: einladung.nachname, email: einladung.email }, { headers: { 'Cache-Control': 'private, no-store' } });
};

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
  const daten: unknown = await request.json().catch(() => null);
  if (!daten || typeof daten !== 'object' || Array.isArray(daten)) return json({ fehler: 'Ungültige Eingabe.' }, { status: 400 });
  const eingabe = daten as Record<string, unknown>;
  const token = typeof eingabe.token === 'string' ? eingabe.token : '';
  const passwort = typeof eingabe.passwort === 'string' ? eingabe.passwort : '';
  if (!/^[a-f0-9]{64}$/.test(token) || passwort.length < 12 || passwort.length > 1024) {
    return json({ fehler: 'Ungültiger Einladungslink oder Passwort zu kurz (mindestens 12 Zeichen).' }, { status: 400 });
  }
  const tokenHash = createHash('sha256').update(token).digest('hex');
  if (!await oeffentlicheAnfrageErlaubt('einladung-annehmen', getClientAddress, tokenHash)) return json({ fehler: 'Zu viele Anfragen. Bitte versuche es später erneut.' }, { status: 429, headers: { 'Retry-After': '900', 'Cache-Control': 'no-store' } });
  const session = client.startSession();
  try {
    await session.withTransaction(async () => {
      const einladungen = db.collection<Einladung>('einladungen');
      const einladung = await einladungen.findOne({
        tokenHash, status: 'offen', ablaufdatum: { $gt: new Date() }
      }, { session });
      if (!einladung || ('rollenprofilIds' in einladung && einladung.rollenprofilIds != null)) throw new Error('EINLADUNG_UNGUELTIG');
      if (!['admin', 'materialverantwortlich', 'leiter', 'mitglied', 'kassier'].includes(einladung.rolle)) throw new Error('EINLADUNG_UNGUELTIG');
      if (typeof einladung.vereinId !== 'string' || !/^[a-f0-9]{24}$/.test(einladung.vereinId)) throw new Error('EINLADUNG_UNGUELTIG');
      let profilfelder = {};
      if (einladung.rollenprofilId != null) {
        if (einladung.rolle !== 'mitglied') throw new Error('EINLADUNG_UNGUELTIG');
        const guard = await db.collection('vereine').updateOne({ _id: new ObjectId(einladung.vereinId), eigeneRollenAktiv: true, rollenSessionsFreigegeben: true }, { $inc: { rollenRevision: 1 } }, { session });
        if (!guard.matchedCount) throw new Error('EINLADUNG_UNGUELTIG');
        try { profilfelder = profilZuweisungsfelder(await pruefeProfilzuweisung(db, session, einladung.vereinId, einladung.rollenprofilId)); }
        catch { throw new Error('EINLADUNG_UNGUELTIG'); }
      } else if (!await db.collection('vereine').findOne({ _id: new ObjectId(einladung.vereinId) }, { session, projection: { _id: 1 } })) {
        throw new Error('EINLADUNG_UNGUELTIG');
      }
      const vorhanden = await db.collection('benutzer').findOne({ email: einladung.email }, { session });
      if (vorhanden) throw new Error('EMAIL_BEREITS_REGISTRIERT');
      // Teure Passwortberechnung erst nach der gültigen Einladung.
      const passwortHash = await hash(passwort, { type: argon2id });
      const aktualisiert = await einladungen.updateOne({
        _id: einladung._id, status: 'offen', ablaufdatum: { $gt: new Date() }
      }, { $set: { status: 'angenommen', angenommenAm: new Date() } }, { session });
      if (aktualisiert.modifiedCount !== 1) throw new Error('EINLADUNG_UNGUELTIG');
      const konto = await db.collection('benutzer').insertOne({
        vereinId: einladung.vereinId,
        vorname: einladung.vorname,
        nachname: einladung.nachname,
        email: einladung.email,
        rolle: einladung.rolle,
        ...profilfelder,
        passwortHash,
        aktiv: true,
        erstelltAm: new Date()
      }, { session });
      if (einladung.rollenprofilId != null) {
        await protokolliereZuweisung(db, session, einladung.vereinId, konto.insertedId.toString(), konto.insertedId.toString(), null, profilfelder);
      }
    });
    return json({ erfolg: true, nachricht: 'Dein Konto wurde erstellt. Du kannst dich jetzt anmelden.' }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    if (error instanceof Error && error.message === 'EMAIL_BEREITS_REGISTRIERT') {
      return json({ fehler: 'Diese E-Mail-Adresse ist bereits registriert.' }, { status: 409 });
    }
    if (error instanceof Error && error.message === 'EINLADUNG_UNGUELTIG') {
      return json({ fehler: 'Einladung ungültig oder abgelaufen.' }, { status: 410 });
    }
    if (error && typeof error === 'object' && 'code' in error && error.code === 11000) return json({ fehler: 'Diese E-Mail-Adresse ist bereits registriert.' }, { status: 409 });
    console.error('Einladung annehmen fehlgeschlagen.');
    return json({ fehler: 'Das Konto konnte nicht erstellt werden.' }, { status: 500 });
  } finally {
    await session.endSession();
  }
};
