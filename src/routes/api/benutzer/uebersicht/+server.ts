import { json } from '@sveltejs/kit';
import { db } from '../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../lib/server/berechtigungen';
import type { RequestHandler } from './$types';
export const GET: RequestHandler = async ({locals}) => {
  const zugriff = pruefeBerechtigung(locals.benutzer,'benutzer:lesen');
  if (zugriff) return zugriff;
  const personen = await db.collection('benutzer').find({vereinId:locals.benutzer!.vereinId}).project({vorname:1,nachname:1,email:1,aktiv:1}).sort({nachname:1,vorname:1}).toArray();
  return json(personen.map(p=>({id:p._id.toString(),vorname:p.vorname,nachname:p.nachname,email:p.email,aktiv:p.aktiv})),{headers:{'Cache-Control':'no-store'}});
};
