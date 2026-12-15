import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../lib/server/berechtigungen';
export const GET: RequestHandler = async ({ locals, url }) => {
  const fehler = pruefeBerechtigung(locals.benutzer, 'rabatte:lesen');
  if (fehler) return fehler;
  const typ = url.searchParams.get('typ');
  if (typ !== 'artikel' && typ !== 'kategorien' && typ !== 'riegen') return json({ fehler: 'Ungültiger Auswahltyp.' }, { status: 400 });
  const daten = await db.collection(typ).find({ vereinId: locals.benutzer!.vereinId }).project({ name: 1, ...(typ === 'riegen' ? { aktiv: 1 } : {}) }).sort({ name: 1 }).toArray();
  return json(daten.map(d => ({ _id: String(d._id), name: d.name, ...(typ === 'riegen' ? { aktiv: d.aktiv } : {}) })), { headers: { 'Cache-Control': 'no-store' } });
};
