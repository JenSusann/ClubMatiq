import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../lib/server/berechtigungen';
export const GET: RequestHandler = async ({ locals }) => {
  const fehler = pruefeBerechtigung(locals.benutzer, 'mitglieder:lesen');
  if (fehler) return fehler;
  const riegen = await db.collection('riegen').find({ vereinId: locals.benutzer!.vereinId }).project({ name: 1, aktiv: 1 }).sort({ name: 1 }).toArray();
  return json(riegen.map(r => ({ name: r.name, aktiv: r.aktiv })), { headers: { 'Cache-Control': 'no-store' } });
};
