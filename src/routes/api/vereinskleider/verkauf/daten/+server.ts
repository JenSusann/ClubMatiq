import { json } from '@sveltejs/kit';
import { db } from '../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../lib/server/berechtigungen';
import type { RequestHandler } from './$types';
export const GET: RequestHandler = async ({ locals }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'kleiderverkauf:erfassen');
  if (zugriff) return zugriff;
  const vereinId = locals.benutzer!.vereinId;
  const artikel = await db.collection('artikel').find({ vereinId, istVereinskleidung: true, archiviert: { $ne: true } }).project({ name: 1, kategorieId: 1, menge: 1, hatGroessen: 1 }).sort({ name: 1 }).toArray();
  const ids = artikel.map(a => a._id.toString());
  const [varianten, groessen, preise, rabatte, riegen] = await Promise.all([
    db.collection('artikelvarianten').find({ vereinId, artikelId: { $in: ids }, aktiv: { $ne: false } }).project({ artikelId: 1, groesseId: 1, menge: 1, aktiv: 1 }).toArray(),
    db.collection('groessen').find({ vereinId }).project({ bezeichnung: 1, sortierung: 1 }).sort({ sortierung: 1, bezeichnung: 1 }).toArray(),
    db.collection('vereinskleider_preise').find({ vereinId, artikelId: { $in: ids } }).project({ artikelId: 1, groesseId: 1, preistyp: 1, verkaufspreis: 1, preisOffen: 1 }).toArray(),
    db.collection('rabattregeln').find({ vereinId, aktiv: true }).project({ name: 1, rabattart: 1, wert: 1, geltungsbereich: 1, artikelIds: 1, kategorieIds: 1, riegen: 1, maximaleMenge: 1, gueltigAb: 1, gueltigBis: 1, einmaligProMitglied: 1, anspruchsgruppe: 1, kombinierbar: 1, aktiv: 1 }).toArray(),
    db.collection('riegen').find({ vereinId, aktiv: true }).project({ name: 1 }).sort({ name: 1 }).toArray()
  ]);
  return json({ artikel: artikel.map(a => ({ ...a, _id: a._id.toString(), varianten: varianten.filter(v => v.artikelId === a._id.toString()).map(v => ({ ...v, _id: v._id.toString() })) })), groessen: groessen.map(g => ({ ...g, _id: g._id.toString() })), preise: preise.map(p => ({ ...p, groesseId: p.groesseId ?? null, verkaufspreis: p.verkaufspreis ?? null, preisOffen: p.preistyp === 'variabel' && p.verkaufspreis == null })), rabatte: rabatte.map(r => ({ ...r, _id: r._id.toString(), artikelIds: r.artikelIds ?? [], kategorieIds: r.kategorieIds ?? [], riegen: r.riegen ?? [] })), riegen }, { headers: { 'Cache-Control': 'no-store' } });
};
