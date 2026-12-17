import { json } from '@sveltejs/kit';
import { db } from '../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../lib/server/berechtigungen';
import type { RequestHandler } from './$types';
export const GET: RequestHandler = async ({ locals }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'preiskorrekturen:lesen');
  if (zugriff) return zugriff;
  try {
    const daten = await db.collection('artikel').find({ vereinId: locals.benutzer!.vereinId, istVereinskleidung: true }).project({ name: 1, hatGroessen: 1, istVereinskleidung: 1 }).toArray();
    return json(daten.map(d => ({ _id: d._id.toString(), name: d.name, hatGroessen: d.hatGroessen, istVereinskleidung: d.istVereinskleidung })), { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    console.error('Preiskorrektur-Auswahldaten konnten nicht geladen werden.');
    return json({ fehler: 'Preiskorrektur-Auswahldaten konnten nicht geladen werden.' }, { status: 500 });
  }
};
