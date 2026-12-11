import { json } from '@sveltejs/kit';
import { db } from '../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../lib/server/berechtigungen';
import type { RequestHandler } from './$types';
export const GET: RequestHandler = async ({locals,url}) => {
  const zugriff = pruefeBerechtigung(locals.benutzer,'kleiderbestellungen:verwalten');
  if (zugriff && pruefeBerechtigung(locals.benutzer,'finanzen:lesen')) return zugriff;
  const vereinId = locals.benutzer!.vereinId;
  const headers = {'Cache-Control':'no-store'};
  if (url.searchParams.get('typ') === 'groessen') {
    const groessen = await db.collection('groessen').find({vereinId}).project({bezeichnung:1,sortierung:1}).sort({sortierung:1}).toArray();
    return json(groessen.map(g=>({...g,_id:g._id.toString()})),{headers});
  }
  if (url.searchParams.get('typ') !== 'artikel') return json({fehler:'Ungültiger Datentyp.'},{status:400});
  const artikel = await db.collection('artikel').find({vereinId,istVereinskleidung:true}).project({menge:1,hatGroessen:1}).toArray();
  const varianten = await db.collection('artikelvarianten').find({vereinId,artikelId:{$in:artikel.map(a=>a._id.toString())}}).project({artikelId:1,groesseId:1,menge:1,aktiv:1}).toArray();
  return json(artikel.map(a=>({...a,_id:a._id.toString(),varianten:varianten.filter(v=>v.artikelId===a._id.toString())})),{headers});
};
