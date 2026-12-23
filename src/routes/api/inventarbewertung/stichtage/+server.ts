import { json } from '@sveltejs/kit';
import { db } from '../../../../lib/server/mongodb';
import { hatBerechtigung } from '../../../../lib/server/berechtigungen';
import type { RequestHandler } from './$types';

import { bewertungSpeichern, type Aufnahme } from '../../../../lib/server/inventarbewertung';

const zugriff = (benutzer: App.Locals['benutzer']) =>
  !benutzer ? json({ fehler: 'Nicht angemeldet.' }, { status: 401 }) :
  !hatBerechtigung(benutzer, 'inventarbewertung:lesen')
    ? json({ fehler: 'Keine Berechtigung für die Inventarbewertung.' }, { status: 403 }) : null;

export const GET: RequestHandler = async ({ locals }) => {
  const fehler = zugriff(locals.benutzer);
  if (fehler) return fehler;
  try {
    const daten = await db.collection<Aufnahme>('inventarbewertung_aufnahmen')
      .find({ vereinId: locals.benutzer!.vereinId }, { projection: { _id: 1, aufgenommenAm: 1, automatischDatum: 1 } })
      .sort({ aufgenommenAm: -1 }).toArray();
    return json(daten.map(a => ({
      _id: a._id.toString(), aufgenommenAm: a.aufgenommenAm, automatischDatum: a.automatischDatum
    })), { headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    console.error('Bewertungsaufnahmen konnten nicht geladen werden.');
    return json({ fehler: 'Bewertungsaufnahmen konnten nicht geladen werden.' }, { status: 500 });
  }
};

export const POST: RequestHandler = async ({ locals }) => {
  const fehler = zugriff(locals.benutzer);
  if (fehler) return fehler;
  if (!hatBerechtigung(locals.benutzer, 'inventarbewertung:speichern')) return json({fehler:'Keine Berechtigung zum Speichern einer Bewertungsaufnahme.'},{status:403});
  try {
    const ergebnis = await bewertungSpeichern(locals.benutzer!.vereinId, locals.benutzer!.id);
    return json(ergebnis, { status: 201, headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    console.error('Bewertungsaufnahme konnte nicht gespeichert werden.');
    return json({ fehler: 'Bewertungsaufnahme konnte nicht gespeichert werden.' }, { status: 500 });
  }
};
