import { json } from '@sveltejs/kit';
import { db } from '../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../lib/server/berechtigungen';
import type { RequestHandler } from './$types';
export const GET: RequestHandler = async ({ locals, url }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'kleiderretouren:lesen');
  if (zugriff) return zugriff;
  const seite = Number(url.searchParams.get('seite') ?? '1');
  if (!Number.isSafeInteger(seite) || seite < 1 || seite > 10000) return json({ fehler: 'Ungültige Seitennummer.' }, { status: 400 });
  const filter = { vereinId: locals.benutzer!.vereinId };
  try {
    const collection = db.collection('vereinskleider_verkaeufe');
    const [daten, total] = await Promise.all([
      collection.find(filter).project({ kaeufer: 1, erstelltAm: 1, 'positionen.verkaufsart': 1, 'positionen.menge': 1, 'positionen.artikelname': 1, 'positionen.groesseId': 1, 'uebergaben.positionsIndex': 1, 'uebergaben.menge': 1, 'retouren.positionsIndex': 1, 'retouren.menge': 1 }).sort({ erstelltAm: -1, _id: -1 }).skip((seite - 1) * 100).limit(100).toArray(),
      collection.countDocuments(filter)
    ]);
    return json({ verkaeufe: daten.map(d => ({
      _id: d._id.toString(), kaeufer: d.kaeufer, erstelltAm: d.erstelltAm,
      positionen: Array.isArray(d.positionen) ? d.positionen.map(p => ({
        verkaufsart: p?.verkaufsart, menge: p?.menge, artikelname: p?.artikelname, groesseId: p?.groesseId
      })) : undefined,
      uebergaben: Array.isArray(d.uebergaben) ? d.uebergaben.map(p => ({ positionsIndex: p?.positionsIndex, menge: p?.menge })) : undefined,
      retouren: Array.isArray(d.retouren) ? d.retouren.map(p => ({ positionsIndex: p?.positionsIndex, menge: p?.menge })) : undefined
    })), seiten: Math.max(1, Math.ceil(total / 100)) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    console.error('Retouren-Verkaufsdaten konnten nicht geladen werden.');
    return json({ fehler: 'Retouren-Verkaufsdaten konnten nicht geladen werden.' }, { status: 500 });
  }
};
