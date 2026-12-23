import { json } from '@sveltejs/kit';
import { db } from '../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../lib/server/berechtigungen';
import type { RequestHandler } from './$types';
export const GET: RequestHandler = async ({ locals }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'preiskorrekturen:lesen');
  if (zugriff) return zugriff;
  try {
    const daten = await db.collection('groessen').find({ vereinId: locals.benutzer!.vereinId }).project({ bezeichnung: 1 }).toArray();
    return json(daten.map(d => ({ _id: d._id.toString(), bezeichnung: d.bezeichnung })), { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    console.error('Preiskorrektur-Auswahldaten konnten nicht geladen werden.');
    return json({ fehler: 'Preiskorrektur-Auswahldaten konnten nicht geladen werden.' }, { status: 500 });
  }
};
