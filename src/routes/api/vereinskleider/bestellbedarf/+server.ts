import { json } from '@sveltejs/kit';
import { db } from '../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../lib/server/berechtigungen';
import { ladeUebersicht } from '../../../../lib/server/bestellbedarf-uebersicht';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'kleiderbestellbedarf:lesen');
  if (zugriff) return zugriff;
  const vereinId = locals.benutzer!.vereinId;
  try {
    const [{ bedarf }, groessen, kategorien] = await Promise.all([
      ladeUebersicht(vereinId),
      db.collection('groessen').find({ vereinId }).project({ bezeichnung: 1 }).toArray(),
      db.collection('kategorien').find({ vereinId }).project({ name: 1 }).toArray()
    ]);
    return json({ bedarf, groessen: groessen.map(g => ({ _id: g._id.toString(), bezeichnung: g.bezeichnung })), kategorien: kategorien.map(k => ({ _id: k._id.toString(), name: k.name })) }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    console.error('Bestellbedarf konnte nicht geladen werden.');
    return json({ fehler: 'Bestellbedarf konnte nicht geladen werden.' }, { status: 500 });
  }
};
