import { error } from '@sveltejs/kit';
import { db } from '../../../lib/server/mongodb';
import { hatBerechtigung } from '../../../lib/server/berechtigungen';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  if (!locals.benutzer) error(401, 'Nicht angemeldet.');
  if (!hatBerechtigung(locals.benutzer, 'kleiderformulare:lesen')) error(403, 'Keine Berechtigung.');
  const vereinId = locals.benutzer.vereinId;
  const [artikel, varianten, groessen, riegen, mitglieder] = await Promise.all([
    db.collection('artikel').find({ vereinId, istVereinskleidung: true, archiviert: { $ne: true } }, { projection: { _id: 1, name: 1, hatGroessen: 1 } }).sort({ name: 1 }).toArray(),
    db.collection('artikelvarianten').find({ vereinId, aktiv: { $ne: false } }, { projection: { _id: 1, artikelId: 1, groesseId: 1 } }).toArray(),
    db.collection('groessen').find({ vereinId }, { projection: { _id: 1, bezeichnung: 1 } }).toArray(),
    db.collection('riegen').find({ vereinId, aktiv: { $ne: false } }, { projection: { _id: 1, name: 1 } }).sort({ name: 1 }).toArray(),
    db.collection('clubdesk_mitglieder').find({vereinId,aktiv:true}).project({vorname:1,nachname:1}).sort({nachname:1,vorname:1}).toArray()
  ]);
  return {
    mitglieder: mitglieder.map(m=>({id:String(m._id),name:(String(m.vorname ?? '')+' '+String(m.nachname ?? '')).trim()})),
    artikel: artikel.map(a => ({ id: String(a._id), name: String(a.name), hatGroessen: a.hatGroessen === true })),
    varianten: varianten.map(v => ({ id: String(v._id), artikelId: String(v.artikelId), name: String(groessen.find(g => String(g._id) === String(v.groesseId))?.bezeichnung ?? v.groesseId) })),
    riegen: riegen.map(r => ({ id: String(r._id), name: String(r.name) }))
  };
};
