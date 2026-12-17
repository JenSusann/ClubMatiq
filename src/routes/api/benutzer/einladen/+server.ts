
import { json } from '@sveltejs/kit';
import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { versendeEinladung } from '../../../../lib/server/email';
import { einladungsVersandErlaubt } from '../../../../lib/server/auth-limit';
import { einladungsUrl } from '../../../../lib/server/einladungs-url';
import type { RequestHandler } from './$types';
import { db, client } from '../../../../lib/server/mongodb';
import { validiereRollenrechte } from '../../../../lib/server/rollenprofile';
import { ROLLEN_COLLECTION } from '../../../../lib/server/rollenpersistenz';
import { pruefeBerechtigung } from '../../../../lib/server/berechtigungen';
import {
  erstelleEinladungstoken,
  berechneAblaufdatum,
  type Einladung
} from '../../../../lib/server/einladungen';

import { mitRollenTransaktion } from '../../../../lib/server/rollentransaktion';
import { pruefeProfilzuweisung } from '../../../../lib/server/rollenzuweisung';
import { ObjectId } from 'mongodb';

const erlaubteRollen: App.Benutzerrolle[] = [
  'admin',
  'materialverantwortlich',
  'leiter',
  'mitglied',
  'kassier'
];

export const POST: RequestHandler = async ({ request, locals }) => {
  const fehler = pruefeBerechtigung(
    locals.benutzer,
    'benutzer:verwalten'
  );

  const delegiert = fehler !== null;
  if (delegiert && pruefeBerechtigung(locals.benutzer, 'benutzer:einladen')) return fehler;

  let daten: unknown;

  try {
    daten = await request.json();
  } catch {
    return json(
      { fehler: 'Ungültige JSON-Daten.' },
      { status: 400 }
    );
  }

  if (
    !daten ||
    typeof daten !== 'object' ||
    Array.isArray(daten)
  ) {
    return json(
      { fehler: 'Ungültige Eingabedaten.' },
      { status: 400 }
    );
  }

  const eingabe = daten as Record<string, unknown>;
  if (delegiert && (eingabe.rolle !== 'mitglied' || Object.keys(eingabe).some(k=>!['vorname','nachname','email','rolle'].includes(k)))) return json({fehler:'Nur gewöhnliche Mitglieder dürfen eingeladen werden.'},{status:403});

  const vorname =
    typeof eingabe.vorname === 'string'
      ? eingabe.vorname.trim()
      : '';

  const nachname =
    typeof eingabe.nachname === 'string'
      ? eingabe.nachname.trim()
      : '';

  const email =
    typeof eingabe.email === 'string'
      ? eingabe.email.trim().toLowerCase()
      : '';

  // Profilzuweisungen erst nach vollständiger Session-Integration freigeben.
  if ('rollenprofilIds' in eingabe || ('rollenprofilId' in eingabe && (eingabe.rolle !== 'mitglied' || typeof eingabe.rollenprofilId !== 'string' || !/^[a-f0-9]{24}$/.test(eingabe.rollenprofilId)))) return json({ fehler: 'Profilzuweisungen sind noch nicht verfügbar.' }, { status: 400 });
  const rolle = eingabe.rolle;

  if (
    !vorname ||
    !nachname ||
    !email ||
    typeof rolle !== 'string'
  ) {
    return json(
      { fehler: 'Bitte alle Pflichtfelder ausfüllen.' },
      { status: 400 }
    );
  }

  if (
    vorname.length > 100 ||
    nachname.length > 100 ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return json(
      { fehler: 'Ungültige Namen oder E-Mail-Adresse.' },
      { status: 400 }
    );
  }

  if (
    !erlaubteRollen.includes(
      rolle as App.Benutzerrolle
    )
  ) {
    return json(
      { fehler: 'Ungültige Benutzerrolle.' },
      { status: 400 }
    );
  }

  const vereinId = locals.benutzer!.vereinId;
  if (typeof vereinId !== 'string' || !/^[a-f0-9]{24}$/i.test(vereinId)) {
    return json({ fehler: 'Ungültiger Vereinskontext.' }, { status: 403 });
  }

  try {
    const bestehenderBenutzer = await db
      .collection('benutzer')
      .findOne({
        vereinId,
        email
      });

    if (bestehenderBenutzer) {
      return json(
        {
          fehler:
            'Diese E-Mail-Adresse ist in deinem Verein bereits registriert.'
        },
        { status: 409 }
      );
    }

    const einladungen = db.collection<Einladung>(
      'einladungen'
    );

    const bestehendeEinladung =
      await einladungen.findOne({
        vereinId,
        email,
        status: 'offen',
        $or: [{ ablaufdatum: { $gt: new Date() } }, { versandReserviertBis: { $gt: new Date() } }]
      });

    if (bestehendeEinladung) {
      return json(
        {
          fehler:
            'Für diese E-Mail-Adresse besteht bereits eine gültige Einladung.'
        },
        { status: 409 }
      );
    }

    const { token, tokenHash } = erstelleEinladungstoken();

    const einladung: Einladung = {
      vereinId,
      email,
      vorname,
      nachname,
      rolle: rolle as App.Benutzerrolle,
      tokenHash,
      erstelltAm: new Date(),
      ablaufdatum: berechneAblaufdatum(),
      status: 'offen',
      versandReserviertBis: new Date(Date.now() + 60000),
      versandReservierungId: randomUUID()
    };

    const einladungsLink = einladungsUrl(token, request.url);
    if (!einladungsLink) return json({ fehler: 'Die öffentliche Anwendungs-URL ist nicht korrekt konfiguriert.' }, { status: 503 });
    if (!await einladungsVersandErlaubt(vereinId, email)) return json({ fehler: 'Zu viele Einladungen. Bitte versuche es später erneut.' }, { status: 429, headers: { 'Retry-After': '900' } });
    const verein = await db.collection('vereine').findOne({
      _id: new (await import('mongodb')).ObjectId(vereinId)
    });
    const vereinsname = typeof verein?.name === 'string' ? verein.name : 'deinem Verein';

    const ergebnis = delegiert ? await client.withSession(session=>session.withTransaction(async()=>{
        const b = locals.benutzer!;
        const freigabe = await db.collection('vereine').findOne({_id:new ObjectId(vereinId),eigeneRollenAktiv:true,rollenSessionsFreigegeben:true},{session});
        if (!freigabe) throw new Error('EINLADUNG_RECHT_ENTZOGEN');
        const akteur = await db.collection('benutzer').findOne({_id:new ObjectId(b.id),vereinId,aktiv:true,rolle:'mitglied',rollenprofilIds:null},{session});
        if (!akteur || typeof akteur.rollenprofilId !== 'string' || !/^[a-f0-9]{24}$/.test(akteur.rollenprofilId)) throw new Error('EINLADUNG_RECHT_ENTZOGEN');
        const profil = await db.collection(ROLLEN_COLLECTION).findOne({_id:new ObjectId(akteur.rollenprofilId),vereinId},{session});
        let rechte;
        try { rechte = validiereRollenrechte(profil?.berechtigungen); } catch { throw new Error('EINLADUNG_RECHT_ENTZOGEN'); }
        if (!rechte.includes('benutzer:einladen')) throw new Error('EINLADUNG_RECHT_ENTZOGEN');
        if (await db.collection('benutzer').findOne({vereinId,email},{session}) || await einladungen.findOne({vereinId,email,status:'offen',$or:[{ablaufdatum:{$gt:new Date()}},{versandReserviertBis:{$gt:new Date()}}]},{session})) throw new Error('EINLADUNG_KONFLIKT');
        const result = await einladungen.insertOne(einladung,{session});
        const revision = await db.collection('vereine').updateOne({_id:new ObjectId(vereinId),eigeneRollenAktiv:true,rollenSessionsFreigegeben:true},{$inc:{rollenRevision:1}},{session});
        if (revision.matchedCount !== 1) throw new Error('EINLADUNG_VEREIN_KONFLIKT');
        await db.collection('rollenhistorie').insertOne({vereinId,akteur:b.id,aktion:'mitglied_eingeladen',einladungId:result.insertedId.toString(),zeitpunkt:new Date()},{session});
        return result;
      })) : 'rollenprofilId' in eingabe
      ? await mitRollenTransaktion(client, db, vereinId, locals.benutzer!.id, async session => {
        const freigabe = await db.collection('vereine').findOne({ _id: new ObjectId(vereinId), eigeneRollenAktiv: true, rollenSessionsFreigegeben: true }, { session });
        if (!freigabe) throw new Error('ROLLEN_DEAKTIVIERT');
        if (await db.collection('benutzer').findOne({ vereinId, email }, { session })) throw new Error('EINLADUNG_KONFLIKT');
        if (await einladungen.findOne({ vereinId, email, status: 'offen', $or: [{ ablaufdatum: { $gt: new Date() } }, { versandReserviertBis: { $gt: new Date() } }] }, { session })) throw new Error('EINLADUNG_KONFLIKT');
        const rollenprofilId = await pruefeProfilzuweisung(db, session, vereinId, eingabe.rollenprofilId);
        return einladungen.insertOne({ ...einladung, rollenprofilId }, { session });
      })
      : await mitRollenTransaktion(client, db, vereinId, locals.benutzer!.id, async session => {
        // Dieselbe Vereinsrevision serialisiert auch parallelen Rechteentzug.
        if (await db.collection('benutzer').findOne({ vereinId, email }, { session }) ||
            await einladungen.findOne({ vereinId, email, status: 'offen', $or: [{ ablaufdatum: { $gt: new Date() } }, { versandReserviertBis: { $gt: new Date() } }] }, { session })) throw new Error('EINLADUNG_KONFLIKT');
        return einladungen.insertOne(einladung, { session });
      }, false);
    let versendet = false;
    let versandFehler = false;
    let versandKonflikt = false;
    try {
      const versand = await versendeEinladung({
        email, vorname, verein: vereinsname, link: einladungsLink,
        ablaufdatum: einladung.ablaufdatum, vereinId
      });
      // Ein später abgeschlossener Erstversand darf keinen neueren Versand überschreiben.
      const aktualisiert = await einladungen.updateOne(
        { _id: ergebnis.insertedId, vereinId, tokenHash, status: { $in: ['offen', 'angenommen'] },
          versandReservierungId: einladung.versandReservierungId },
        { $set: { versendetAm: new Date(), resendId: versand.id } }
      );
      versendet = aktualisiert.modifiedCount === 1;
      versandFehler = !versendet;
      versandKonflikt = !versendet;
    } catch {
      versandFehler = true;
      console.error('Einladungs-E-Mail fehlgeschlagen.');
    }

    // Auch der fehlgeschlagene Erstversand gibt nur seine eigene offene Reservierung frei.
    if (versandFehler) {
      try {
        await einladungen.updateOne(
          { _id: ergebnis.insertedId, vereinId, status: 'offen', tokenHash, versandReservierungId: einladung.versandReservierungId },
          { $unset: { versandReserviertBis: '', versandReservierungId: '' } }
        );
      } catch {
        // Die Einladung bleibt gespeichert; bei DB-Ausfall läuft die Reservierung von selbst ab.
        console.error('Versandreservierung konnte nicht freigegeben werden.');
      }
    }

    return json(
      {
        erfolg: true,
        nachricht:
          versendet ? 'Die Einladung wurde per E-Mail versendet.' : versandKonflikt ? 'Der Versandstatus der Einladung wurde zwischenzeitlich geändert. Bitte prüfe die Einladungsübersicht.' : 'Die Einladung wurde gespeichert, aber die E-Mail konnte nicht versendet werden.',
        einladung: {
          id: ergebnis.insertedId.toString(),
          email,
          rolle,
          status: 'offen',
          versendet
        },
        versandFehler
      },
      { status: 201, headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (error) {
    if (!('rollenprofilId' in eingabe) && error instanceof Error && ['ROLLEN_DEAKTIVIERT', 'ROLLEN_ADMIN_ERFORDERLICH'].includes(error.message)) return json({ fehler: 'Keine Berechtigung.' }, { status: 403 });
    if (error instanceof Error && ['ROLLEN_DEAKTIVIERT', 'ROLLEN_ADMIN_ERFORDERLICH', 'ROLLEN_REFERENZ_UNGUELTIG'].includes(error.message)) return json({ fehler: 'Rollenprofil nicht verfügbar.' }, { status: 400 });
    if (error instanceof Error && error.message === 'EINLADUNG_VEREIN_KONFLIKT') return json({fehler:'Verein wurde zwischenzeitlich geändert. Bitte erneut versuchen.'},{status:409});
    if (error instanceof Error && error.message === 'EINLADUNG_RECHT_ENTZOGEN') return json({fehler:'Keine Berechtigung.'},{status:403});
    if (error instanceof Error && error.message === 'EINLADUNG_KONFLIKT') return json({ fehler: 'Benutzer oder gültige Einladung bereits vorhanden.' }, { status: 409 });
    console.error('Fehler beim Erstellen der Einladung.');

    return json(
      {
        fehler:
          'Die Einladung konnte nicht erstellt werden.'
      },
      { status: 500 }
    );
  }
};


export const GET: RequestHandler = async ({ locals }) => {
  const fehler = pruefeBerechtigung(
    locals.benutzer,
    'benutzer:verwalten'
  );

  if (fehler) {
    return fehler;
  }

  const vereinId = locals.benutzer!.vereinId;

  try {
    const einladungen = await db
      .collection<Einladung>('einladungen')
      .find({ vereinId }, { projection: { vorname: 1, nachname: 1, email: 1, rolle: 1, rollenprofilId: 1, status: 1, erstelltAm: 1, ablaufdatum: 1, versendetAm: 1 } })
      .sort({ erstelltAm: -1 })
      .toArray();

    const jetzt = new Date();

    const ergebnis = einladungen.map((einladung) => ({
      id: einladung._id.toString(),
      vorname: einladung.vorname,
      nachname: einladung.nachname,
      email: einladung.email,
      rolle: einladung.rolle,
      ...(einladung.rollenprofilId ? { rollenprofilId: einladung.rollenprofilId } : {}),
      status:
        einladung.status === 'offen' &&
        einladung.ablaufdatum <= jetzt
          ? 'abgelaufen'
          : einladung.status,
      erstelltAm: einladung.erstelltAm,
      ablaufdatum: einladung.ablaufdatum,
      versendet: Boolean(einladung.versendetAm),
      versendetAm: einladung.versendetAm ?? null
    }));

    return json(ergebnis, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    console.error('Fehler beim Laden der Einladungen.');

    return json(
      {
        fehler: 'Einladungen konnten nicht geladen werden.'
      },
      { status: 500 }
    );
  }
};
