import { json } from '@sveltejs/kit';
import { db } from '../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../lib/server/berechtigungen';
import type { RequestHandler } from './$types';
export const GET: RequestHandler = async ({ locals, url }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'kleiderretouren:verwalten');
  if (zugriff) return zugriff;
  const seite = Number(url.searchParams.get('seite') ?? '1');
  if (!Number.isSafeInteger(seite) || seite < 1 || seite > 10000) return json({ fehler: 'Ungültige Seitennummer.' }, { status: 400 });
  const filter = { vereinId: locals.benutzer!.vereinId };
  const collection = db.collection('vereinskleider_verkaeufe');
  const [daten, total] = await Promise.all([
    collection.find(filter).project({ kaeufer: 1, erstelltAm: 1, 'positionen.verkaufsart': 1, 'positionen.menge': 1, 'positionen.artikelname': 1, 'positionen.groesseId': 1, 'uebergaben.positionsIndex': 1, 'uebergaben.menge': 1, 'retouren.positionsIndex': 1, 'retouren.menge': 1 }).sort({ erstelltAm: -1, _id: -1 }).skip((seite - 1) * 100).limit(100).toArray(),
    collection.countDocuments(filter)
  ]);
  return json({ verkaeufe: daten.map(d => ({ ...d, _id: d._id.toString() })), seiten: Math.max(1, Math.ceil(total / 100)) }, { headers: { 'Cache-Control': 'no-store' } });
};
