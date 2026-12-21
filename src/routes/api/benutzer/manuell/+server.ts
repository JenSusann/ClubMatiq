import { json } from '@sveltejs/kit';
import { hash, argon2id } from 'argon2';
import type { RequestHandler } from './$types';
import { db, client } from '../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../lib/server/berechtigungen';

import { erstelleProfilBenutzer } from '../../../../lib/server/rollenzuweisung';
import { mitRollenTransaktion } from '../../../../lib/server/rollentransaktion';

const rollen: App.Benutzerrolle[] = ['admin', 'materialverantwortlich', 'leiter', 'mitglied', 'kassier'];

export const POST: RequestHandler = async ({ request, locals }) => {
  const fehler = pruefeBerechtigung(locals.benutzer, 'benutzer:verwalten');
  if (fehler) return fehler;
  const daten: unknown = await request.json().catch(() => null);
  if (!daten || typeof daten !== 'object' || Array.isArray(daten)) {
    return json({ fehler: 'Ungültige Eingabedaten.' }, { status: 400 });
  }
  const eingabe = daten as Record<string, unknown>;
  const vorname = typeof eingabe.vorname === 'string' ? eingabe.vorname.trim() : '';
  const nachname = typeof eingabe.nachname === 'string' ? eingabe.nachname.trim() : '';
  const email = typeof eingabe.email === 'string' ? eingabe.email.trim().toLowerCase() : '';
  const passwort = typeof eingabe.passwort === 'string' ? eingabe.passwort : '';
  // Profilzuweisungen erst nach vollständiger Session-Integration freigeben.
  if ('rollenprofilIds' in eingabe || ('rollenprofilId' in eingabe && (eingabe.rolle !== 'mitglied' || typeof eingabe.rollenprofilId !== 'string' || !/^[a-f0-9]{24}$/.test(eingabe.rollenprofilId)))) return json({ fehler: 'Profilzuweisungen sind noch nicht verfügbar.' }, { status: 400 });
  const rolle = eingabe.rolle;
  if (!vorname || !nachname || vorname.length > 100 || nachname.length > 100 ||
      email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      passwort.length < 12 || passwort.length > 1024 ||
      typeof rolle !== 'string' || !rollen.includes(rolle as App.Benutzerrolle)) {
    return json({ fehler: 'Bitte gültige Angaben und ein Startpasswort mit mindestens 12 Zeichen eingeben.' }, { status: 400 });
  }
  try {
    const benutzer = db.collection('benutzer');
    // Das bestehende Login identifiziert Konten global anhand ihrer E-Mail-Adresse.
    if (await benutzer.findOne({ email })) {
      return json({ fehler: 'Diese E-Mail-Adresse ist bereits registriert.' }, { status: 409 });
    }
    const passwortHash = await hash(passwort, { type: argon2id });
    const dokument = {
      vereinId: locals.benutzer!.vereinId,
      vorname, nachname, email, rolle, passwortHash,
      passwortwechselErforderlich: true,
      aktiv: true, erstelltAm: new Date()
    };
    const ergebnis = 'rollenprofilId' in eingabe
      ? await erstelleProfilBenutzer(client, db, locals.benutzer!.vereinId, locals.benutzer!.id, eingabe.rollenprofilId, dokument)
      : await mitRollenTransaktion(client, db, locals.benutzer!.vereinId, locals.benutzer!.id, async session => {
        if (await benutzer.findOne({ email }, { session })) throw new Error('EMAIL_BEREITS_REGISTRIERT');
        return benutzer.insertOne(dokument, { session });
      }, false);
    return json({ erfolg: true, id: ergebnis.insertedId.toString(),
      nachricht: 'Benutzer erstellt. Beim ersten Login ist ein Passwortwechsel erforderlich.' }, { status: 201, headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    if (error instanceof Error && error.message === 'EMAIL_BEREITS_REGISTRIERT') return json({ fehler: 'Diese E-Mail-Adresse ist bereits registriert.' }, { status: 409 });
    if (!('rollenprofilId' in eingabe) && error instanceof Error && ['ROLLEN_DEAKTIVIERT', 'ROLLEN_ADMIN_ERFORDERLICH'].includes(error.message)) return json({ fehler: 'Keine Berechtigung.' }, { status: 403 });
    if (error instanceof Error && ['ROLLEN_DEAKTIVIERT', 'ROLLEN_ADMIN_ERFORDERLICH', 'ROLLEN_REFERENZ_UNGUELTIG'].includes(error.message)) return json({ fehler: 'Rollenprofil nicht verfügbar.' }, { status: 400 });
    if (error && typeof error === 'object' && 'code' in error && error.code === 11000) {
      return json({ fehler: 'Diese E-Mail-Adresse ist bereits registriert.' }, { status: 409 });
    }
    console.error('Manuelle Benutzeranlage fehlgeschlagen.');
    return json({ fehler: 'Benutzer konnte nicht erstellt werden.' }, { status: 500 });
  }
};
