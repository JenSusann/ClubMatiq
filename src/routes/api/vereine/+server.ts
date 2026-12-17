
import { json } from '@sveltejs/kit';
import { ObjectId } from 'mongodb';
import { validiereRollenrechte } from '../../../lib/server/rollenprofile';
import { ROLLEN_COLLECTION } from '../../../lib/server/rollenpersistenz';
import { db, client } from '../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../lib/server/berechtigungen';
import { erstelleAusstellerdaten, validiereVereinseinstellungen } from '../../../lib/server/vereinseinstellungen';
import type { RequestHandler } from './$types';

// ========================================
// GET: Eigenen Verein laden
// ========================================

export const GET: RequestHandler = async ({ locals }) => {
  // Anmeldung überprüfen
  if (!locals.benutzer) {
    return json(
      { fehler: 'Nicht angemeldet.' },
      { status: 401 }
    );
  }

  const vereinId = locals.benutzer.vereinId;

  if (!ObjectId.isValid(vereinId)) {
    return json(
      { fehler: 'Ungültige Vereins-ID.' },
      { status: 400 }
    );
  }

  try {
    // Nur den eigenen Verein aus MongoDB laden
    const verein = await db
      .collection('vereine')
      .findOne({
        _id: new ObjectId(vereinId)
      }, { projection: {
        _id: 1, name: 1, kuerzel: 1, erstelltAm: 1,
        'adresse.strasse': 1, 'adresse.plz': 1, 'adresse.ort': 1,
        'kontakt.email': 1, 'kontakt.telefon': 1, 'kontakt.website': 1, 'logo.url': 1
      } });

    if (!verein) {
      return json(
        { fehler: 'Verein nicht gefunden.' },
        { status: 404 }
      );
    }

    // Array beibehalten, damit bestehende
    // Frontend-Aufrufe kompatibel bleiben
    return json([
      {
        _id: verein._id.toString(),
        name: verein.name,
        kuerzel: verein.kuerzel ?? '',
        erstelltAm: verein.erstelltAm,
        adresse: {
          strasse: verein.adresse?.strasse ?? '',
          plz: verein.adresse?.plz ?? '',
          ort: verein.adresse?.ort ?? ''
        },
        kontakt: {
          email: verein.kontakt?.email ?? '',
          telefon: verein.kontakt?.telefon ?? '',
          website: verein.kontakt?.website ?? ''
        },
        logo: typeof verein.logo?.url === 'string'
          ? { url: verein.logo.url }
          : null
      }
    ], { headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    console.error('Verein laden fehlgeschlagen.');

    return json(
      { fehler: 'Verein konnte nicht geladen werden.' },
      { status: 500 }
    );
  }
};

// ========================================
// POST: Vereinserstellung deaktiviert
// ========================================

export const POST: RequestHandler = async ({ locals }) => {
  if (!locals.benutzer) {
    return json(
      { fehler: 'Nicht angemeldet.' },
      { status: 401 }
    );
  }

  // Neue Vereine werden ausschliesslich
  // über die Registrierung angelegt.
  return json(
    {
      fehler:
        'Neue Vereine können nur über die Registrierung erstellt werden.'
    },
    { status: 403 }
  );
};

/** Speichert ausschliesslich freigegebene Profilfelder des eigenen Vereins. */
export const PATCH: RequestHandler = async ({ locals, request }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'verein:verwalten');
  const delegiert = zugriff !== null;
  if (delegiert && pruefeBerechtigung(locals.benutzer,'verein:bearbeiten')) return zugriff;
  const vereinId = locals.benutzer!.vereinId;
  if (!ObjectId.isValid(vereinId)) return json({ fehler: 'Ungültige Vereins-ID.' }, { status: 400 });
  let eingabe: unknown;
  try { eingabe = await request.json(); }
  catch { return json({ fehler: 'Ungültige JSON-Daten.' }, { status: 400 }); }
  const ergebnis = validiereVereinseinstellungen(eingabe);
  if (!ergebnis.erfolg) return json({ fehler: ergebnis.fehler }, { status: 400 });
  try {
    if (delegiert) return await client.withSession(session=>session.withTransaction(async()=>{
      const b=locals.benutzer!;
      const _id=new ObjectId(vereinId);
      const vereine=db.collection('vereine');
      const verein=await vereine.findOne({_id,eigeneRollenAktiv:true,rollenSessionsFreigegeben:true},{session});
      if (!verein) return json({fehler:'Keine Berechtigung.'},{status:403});
      const akteur=await db.collection('benutzer').findOne({_id:new ObjectId(b.id),vereinId,aktiv:true,rolle:'mitglied',rollenprofilIds:null},{session});
      if (!akteur || typeof akteur.rollenprofilId!=='string' || !/^[a-f0-9]{24}$/.test(akteur.rollenprofilId)) return json({fehler:'Keine Berechtigung.'},{status:403});
      const profil=await db.collection(ROLLEN_COLLECTION).findOne({_id:new ObjectId(akteur.rollenprofilId),vereinId},{session});
      let rechte; try { rechte=validiereRollenrechte(profil?.berechtigungen); } catch { return json({fehler:'Keine Berechtigung.'},{status:403}); }
      if (!rechte.includes('verein:bearbeiten')) return json({fehler:'Keine Berechtigung.'},{status:403});
      const aktualisiert=await vereine.updateOne({_id,eigeneRollenAktiv:true,rollenSessionsFreigegeben:true,profilRevision:verein.profilRevision===undefined?{$exists:false}:verein.profilRevision},{$set:{...ergebnis.daten,ausstellerVorErsterAenderung:verein.ausstellerVorErsterAenderung??erstelleAusstellerdaten(verein),profilAktualisiertAm:new Date(),profilAktualisiertVon:b.id},$inc:{profilRevision:1,rollenRevision:1}},{session});
      if(aktualisiert.matchedCount!==1) return json({fehler:'Verein wurde zwischenzeitlich geändert. Bitte neu laden.'},{status:409});
      await db.collection('rollenhistorie').insertOne({vereinId,akteur:b.id,aktion:'vereinsstammdaten_bearbeitet',zeitpunkt:new Date()},{session});
      return json({erfolg:true});
    }));
    const vereine = db.collection('vereine');
    const _id = new ObjectId(vereinId);
    const verein = await vereine.findOne({ _id });
    if (!verein) return json({ fehler: 'Verein nicht gefunden.' }, { status: 404 });
    // Compare-and-set verhindert, dass parallele Profiländerungen den
    // ursprünglichen Aussteller überschreiben.
    const update = await vereine.updateOne({
      _id,
      profilRevision: verein.profilRevision === undefined ? { $exists: false } : verein.profilRevision
    }, {
      $set: {
        ...ergebnis.daten,
        ausstellerVorErsterAenderung: verein.ausstellerVorErsterAenderung ?? erstelleAusstellerdaten(verein),
        profilAktualisiertAm: new Date(),
        profilAktualisiertVon: locals.benutzer!.id
      },
      $inc: { profilRevision: 1 }
    });
    if (update.matchedCount !== 1) return json({ fehler: 'Verein wurde zwischenzeitlich geändert. Bitte neu laden.' }, { status: 409 });
    return json({ erfolg: true });
  } catch {
    console.error('Verein aktualisieren fehlgeschlagen.');
    return json({ fehler: 'Verein konnte nicht gespeichert werden.' }, { status: 500 });
  }
};
