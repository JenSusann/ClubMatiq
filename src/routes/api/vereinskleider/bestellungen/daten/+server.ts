import { json } from '@sveltejs/kit';
import { db } from '../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../lib/server/berechtigungen';
import type { RequestHandler } from './$types';
export const GET: RequestHandler = async ({locals,url}) => {
  const zugriff = pruefeBerechtigung(locals.benutzer,'kleiderbestellungen:lesen');
  if (zugriff && pruefeBerechtigung(locals.benutzer,'finanzen:lesen')) return zugriff;
  const vereinId = locals.benutzer!.vereinId;
  const headers = {'Cache-Control':'no-store'};
  try {
    if (url.searchParams.get('typ') === 'groessen') {
      const groessen = await db.collection('groessen').find({vereinId}).project({bezeichnung:1,sortierung:1}).sort({sortierung:1}).toArray();
      return json(groessen.map(g => ({ _id: g._id.toString(), bezeichnung: g.bezeichnung, sortierung: g.sortierung })), { headers });
    }
    if (url.searchParams.get('typ') !== 'artikel') return json({fehler:'Ungültiger Datentyp.'},{status:400});
    const artikel = await db.collection('artikel').find({vereinId,istVereinskleidung:true}).project({menge:1,hatGroessen:1}).toArray();
    const varianten = await db.collection('artikelvarianten').find({vereinId,artikelId:{$in:artikel.map(a=>a._id.toString())}}).project({artikelId:1,groesseId:1,menge:1,aktiv:1}).toArray();
    return json(artikel.map(a => ({
      _id: a._id.toString(), menge: a.menge, hatGroessen: a.hatGroessen,
      varianten: varianten.filter(v => v.artikelId === a._id.toString()).map(v => ({
        _id: v._id, artikelId: v.artikelId, groesseId: v.groesseId, menge: v.menge, aktiv: v.aktiv
      }))
    })), { headers });
  } catch {
    console.error('Bestellungsdaten konnten nicht geladen werden.');
    return json({ fehler: 'Bestellungsdaten konnten nicht geladen werden.' }, { status: 500 });
  }
};
