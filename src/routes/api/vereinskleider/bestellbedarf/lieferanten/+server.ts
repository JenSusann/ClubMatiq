import { json } from '@sveltejs/kit';
import { db } from '../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../lib/server/berechtigungen';
import type { RequestHandler } from './$types';
export const GET: RequestHandler = async ({ locals }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'kleiderbestellbedarf:lesen') ?? pruefeBerechtigung(locals.benutzer, 'kleiderlieferantenbestellungen:erstellen');
  if (zugriff) return zugriff;
  try {
    const daten = await db.collection('lieferanten').find({ vereinId: locals.benutzer!.vereinId }).project({ name: 1 }).sort({ name: 1 }).toArray();
    return json(daten.map(l => ({ _id: l._id.toString(), name: l.name })), { headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    console.error('Lieferantenauswahl konnte nicht geladen werden.');
    return json({ fehler: 'Lieferantenauswahl konnte nicht geladen werden.' }, { status: 500 });
  }
};
