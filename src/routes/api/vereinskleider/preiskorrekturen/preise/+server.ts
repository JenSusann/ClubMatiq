import { json } from '@sveltejs/kit';
import { db } from '../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../lib/server/berechtigungen';
import type { RequestHandler } from './$types';
export const GET: RequestHandler = async ({ locals }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'preiskorrekturen:lesen');
  if (zugriff) return zugriff;
  try {
    const daten = await db.collection('vereinskleider_preise').find({ vereinId: locals.benutzer!.vereinId }).project({ artikelId: 1, groesseId: 1, preistyp: 1, verkaufspreis: 1, preisOffen: 1 }).toArray();
    return json(daten.map(d => ({ _id: d._id.toString(), artikelId: d.artikelId, groesseId: d.groesseId, preistyp: d.preistyp, verkaufspreis: d.verkaufspreis, preisOffen: d.preisOffen })), { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    console.error('Preiskorrektur-Auswahldaten konnten nicht geladen werden.');
    return json({ fehler: 'Preiskorrektur-Auswahldaten konnten nicht geladen werden.' }, { status: 500 });
  }
};
