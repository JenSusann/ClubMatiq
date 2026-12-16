import { json } from '@sveltejs/kit';
import { db } from '../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../lib/server/berechtigungen';
import type { RequestHandler } from './$types';
export const GET: RequestHandler = async ({ locals }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'kleiderbestellbedarf:lesen');
  if (zugriff && pruefeBerechtigung(locals.benutzer, 'kleiderlieferantenbestellungen:erstellen')) return zugriff;
  const daten = await db.collection('lieferanten').find({ vereinId: locals.benutzer!.vereinId }).project({ name: 1 }).sort({ name: 1 }).toArray();
  return json(daten.map(l => ({ _id: l._id.toString(), name: l.name })));
};
