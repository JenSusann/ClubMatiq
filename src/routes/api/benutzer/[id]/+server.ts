import { json } from '@sveltejs/kit';
import { ObjectId } from 'mongodb';
import type { RequestHandler } from './$types';
import { client, db } from '../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../lib/server/berechtigungen';

export const PATCH: RequestHandler = async ({ params, request, locals }) => {
  const fehler = pruefeBerechtigung(locals.benutzer, 'benutzer:verwalten');
  if (fehler) return fehler;
  if (!ObjectId.isValid(params.id)) return json({ fehler: 'Ungültige Benutzer-ID.' }, { status: 400 });

  let eingabe: unknown;
  try { eingabe = await request.json(); }
  catch { return json({ fehler: 'Ungültige JSON-Daten.' }, { status: 400 }); }
  if (!eingabe || typeof eingabe !== 'object' || Array.isArray(eingabe)) {
    return json({ fehler: 'Ungültige Benutzerdaten.' }, { status: 400 });
  }

  const daten = eingabe as Record<string, unknown>;
  const erlaubt = ['vorname', 'nachname', 'email', 'rolle', 'aktiv'];
  const felder = Object.keys(daten);
  if (!felder.length || felder.some((feld) => !erlaubt.includes(feld))) {
    return json({ fehler: 'Unbekannte oder fehlende Änderungsfelder.' }, { status: 400 });
  }

  const aenderungen: Record<string, string | boolean> = {};
  for (const feld of ['vorname', 'nachname'] as const) {
    if (!(feld in daten)) continue;
    if (typeof daten[feld] !== 'string' || !daten[feld].trim() || daten[feld].trim().length > 100) {
      return json({ fehler: `Ungültiger Wert für ${feld}.` }, { status: 400 });
    }
    aenderungen[feld] = daten[feld].trim();
  }
  if ('email' in daten) {
    if (typeof daten.email !== 'string' || daten.email.trim().length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(daten.email.trim())) {
      return json({ fehler: 'Ungültige E-Mail-Adresse.' }, { status: 400 });
    }
    aenderungen.email = daten.email.trim().toLowerCase();
  }
  if ('rolle' in daten) {
    if (typeof daten.rolle !== 'string' || !['admin', 'materialverantwortlich', 'leiter', 'mitglied', 'kassier'].includes(daten.rolle)) {
      return json({ fehler: 'Ungültige Benutzerrolle.' }, { status: 400 });
    }
    aenderungen.rolle = daten.rolle as string;
  }
  if ('aktiv' in daten) {
    if (typeof daten.aktiv !== 'boolean') {
      return json({ fehler: 'Der Status muss aktiv oder inaktiv sein.' }, { status: 400 });
    }
    aenderungen.aktiv = daten.aktiv;
  }

  const vereinId = locals.benutzer!.vereinId;
  const benutzerId = new ObjectId(params.id);
  const kanonischeId = benutzerId.toHexString();
  try {
    const collection = db.collection('benutzer');
    return await client.withSession(session => session.withTransaction(async () => {
    const akteur = await collection.findOne({ _id: new ObjectId(locals.benutzer!.id), vereinId, rolle: 'admin', aktiv: true }, { session });
    if (!akteur || akteur.rollenprofilId != null || akteur.rollenprofilIds != null) return json({ fehler: 'Administrator erforderlich.' }, { status: 403 });
    const ziel = await collection.findOne({ _id: benutzerId, vereinId }, { session });
    if (!ziel) return json({ fehler: 'Benutzer nicht gefunden.' }, { status: 404 });

    if (aenderungen.rolle !== undefined && (ziel.rollenprofilId != null || ziel.rollenprofilIds != null)) {
      return json({ fehler: 'Profilrollen müssen über die Rollenzuweisung geändert werden.' }, { status: 409 });
    }
    if (aenderungen.aktiv === false && kanonischeId === locals.benutzer!.id) {
      return json({ fehler: 'Du kannst dich nicht selbst deaktivieren.' }, { status: 409 });
    }
    if (aenderungen.rolle && aenderungen.rolle !== 'admin' && kanonischeId === locals.benutzer!.id && ziel.rolle === 'admin') {
      return json({ fehler: 'Du kannst deine eigene Administratorrolle nicht entfernen.' }, { status: 409 });
    }
    const adminEntzug = ziel.rolle === 'admin' && ziel.aktiv !== false &&
      (aenderungen.aktiv === false || (aenderungen.rolle !== undefined && aenderungen.rolle !== 'admin'));
    if (adminEntzug) {
      const andereAdmins = await collection.countDocuments({
        vereinId, rolle: 'admin', aktiv: true, rollenprofilId: null, rollenprofilIds: null, _id: { $ne: benutzerId }
      }, { session });
      if (andereAdmins === 0) {
        return json({ fehler: 'Der letzte aktive Administrator muss erhalten bleiben.' }, { status: 409 });
      }
    }

    const ergebnis = await collection.updateOne({ _id: benutzerId, vereinId }, { $set: aenderungen }, { session });
    if (!ergebnis.matchedCount) return json({ fehler: 'Benutzer wurde zwischenzeitlich entfernt.' }, { status: 409 });
    const revision = await db.collection('vereine').updateOne({ _id: new ObjectId(vereinId) }, { $inc: { rollenRevision: 1 } }, { session });
    if (revision.matchedCount !== 1) throw new Error('VEREIN_KONFLIKT');
    if (aenderungen.aktiv === false || (aenderungen.rolle !== undefined && aenderungen.rolle !== ziel.rolle)) {
      await db.collection('sessions').deleteMany({ benutzerId: kanonischeId, vereinId }, { session });
    }
    return json({ erfolg: true, ...aenderungen }, { headers: { 'Cache-Control': 'private, no-store' } });
    }));
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 11000) {
      return json({ fehler: 'Diese E-Mail-Adresse ist bereits registriert.' }, { status: 409 });
    }
    console.error('Fehler beim Ändern des Benutzers.');
    return json({ fehler: 'Benutzer konnte nicht geändert werden.' }, { status: 500 });
  }
};

/**
 * Prüft sämtliche vereinsbezogenen Dokumente auf Referenzen auf eine Benutzer-ID.
 * Unbekannte Collections werden nicht stillschweigend übergangen. Bei zu grossen
 * Datenbeständen wird sicherheitshalber keine physische Löschung erlaubt.
 */
async function hatFachlicheReferenzen(vereinId: string, benutzerId: string): Promise<boolean> {
  const collections = await db.listCollections({}, { nameOnly: true }).toArray();
  const id = new ObjectId(benutzerId);
  let gepruefteDokumente = 0;
  const enthaeltReferenz = (wert: unknown): boolean => {
    if (typeof wert === 'string') return wert.toLowerCase() === benutzerId;
    if (wert instanceof ObjectId) return wert.equals(id);
    if (Array.isArray(wert)) return wert.some(enthaeltReferenz);
    if (wert && typeof wert === 'object' && !(wert instanceof Date)) {
      return Object.values(wert).some(enthaeltReferenz);
    }
    return false;
  };

  for (const { name } of collections) {
    if (['benutzer', 'sessions', 'einladungen'].includes(name) || name.startsWith('system.')) continue;
    const cursor = db.collection(name).find({ vereinId });
    for await (const dokument of cursor) {
      if (++gepruefteDokumente > 10000) throw new Error('Referenzprüfung zu umfangreich.');
      if (enthaeltReferenz(dokument)) return true;
    }
  }
  return false;
}

export const DELETE: RequestHandler = async ({ params, locals }) => {
  const fehler = pruefeBerechtigung(locals.benutzer, 'benutzer:verwalten');
  if (fehler) return fehler;
  if (!ObjectId.isValid(params.id)) return json({ fehler: 'Ungültige Benutzer-ID.' }, { status: 400 });
  const _id = new ObjectId(params.id);
  const kanonischeId = _id.toHexString();
  if (kanonischeId === locals.benutzer!.id) {
    return json({ fehler: 'Du kannst dein eigenes Benutzerkonto nicht löschen.' }, { status: 409 });
  }

  const vereinId = locals.benutzer!.vereinId;
  try {
    const collection = db.collection('benutzer');
    const ziel = await collection.findOne({ _id, vereinId });
    if (!ziel) return json({ fehler: 'Benutzer nicht gefunden.' }, { status: 404 });
    if (ziel.rolle === 'admin' && ziel.aktiv !== false) {
      const andereAdmins = await collection.countDocuments({
        vereinId, rolle: 'admin', aktiv: true, rollenprofilId: null, rollenprofilIds: null, _id: { $ne: _id }
      });
      if (andereAdmins === 0) {
        return json({ fehler: 'Der letzte aktive Administrator kann nicht gelöscht werden.' }, { status: 409 });
      }
    }

    if (await hatFachlicheReferenzen(vereinId, kanonischeId)) {
      return json({
        fehler: 'Dieser Benutzer ist bereits in Vereinsdaten hinterlegt und kann nicht gelöscht werden. Bitte stattdessen deaktivieren.'
      }, { status: 409 });
    }

    await client.withSession(async (session) => {
      await session.withTransaction(async () => {
        await db.collection('vereine').updateOne({ _id: new ObjectId(vereinId) }, { $inc: { rollenRevision: 1 } }, { session });
        const akteur = await collection.findOne({ _id: new ObjectId(locals.benutzer!.id), vereinId, rolle: 'admin', aktiv: true }, { session });
        if (!akteur || akteur.rollenprofilId != null || akteur.rollenprofilIds != null) throw new Error('BENUTZER_KONFLIKT');
        if (ziel.rolle === 'admin' && ziel.aktiv !== false) {
          const andereAdmins = await collection.countDocuments({ vereinId, rolle: 'admin', aktiv: true, rollenprofilId: null, rollenprofilIds: null, _id: { $ne: _id } }, { session });
          if (!andereAdmins) throw new Error('BENUTZER_KONFLIKT');
        }
        const ergebnis = await collection.deleteOne({ _id, vereinId, rolle: ziel.rolle, aktiv: ziel.aktiv }, { session });
        if (!ergebnis.deletedCount) throw new Error('BENUTZER_KONFLIKT');
        await db.collection('sessions').deleteMany({ vereinId, benutzerId: kanonischeId }, { session });
      });
    });
    return json({ erfolg: true, nachricht: 'Benutzer endgültig gelöscht.' });
  } catch (error) {
    if (error instanceof Error && error.message === 'BENUTZER_KONFLIKT') return json({ fehler: 'Benutzer wurde zwischenzeitlich geändert.' }, { status: 409 });
    console.error('Benutzer löschen fehlgeschlagen:', error instanceof Error ? error.name : 'Unbekannter Fehler');
    return json({
      fehler: 'Benutzer konnte nicht sicher gelöscht werden. Bitte stattdessen deaktivieren.'
    }, { status: 500 });
  }
};
