import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../lib/server/berechtigungen';
import { normalisierePreisVorschau, preisVorschauFingerabdruck, historischerPreisFilter } from '../../../../../lib/server/vereinskleider-preiskorrektur';
import { berechnePreisVorschau } from '../../../../../lib/server/vereinskleider-preiskorrektur-vorschau';

export const POST: RequestHandler = async ({ request, locals }) => {
  const fehler = pruefeBerechtigung(locals.benutzer, 'preiskorrekturen:verwalten');
  if (fehler) return fehler;
  const vereinId = locals.benutzer!.vereinId;
  const eingabe = await request.json().catch(() => null);
  let d: ReturnType<typeof normalisierePreisVorschau>;
  let filter: ReturnType<typeof historischerPreisFilter>;
  try {
    d = normalisierePreisVorschau(vereinId, eingabe);
    filter = historischerPreisFilter(vereinId, d);
  } catch {
    return json({ fehler: 'Ungültige Suchparameter, Preise oder Begründung.' }, { status: 400 });
  }
  try {
    const verkaeufe = await db.collection('vereinskleider_verkaeufe').find(filter).sort({ erstelltAm: 1, _id: 1 }).limit(501).toArray();
    if (verkaeufe.length > 500) return json({ fehler: 'Bitte den Zeitraum eingrenzen (maximal 500 Verkäufe).' }, { status: 422 });
    const ids = verkaeufe.map(v => v._id.toString());
    const belege = await db.collection('vereinskleider_rechnungen').find({ vereinId, verkaufId: { $in: ids } }).toArray();
    const gutschriften = await db.collection('vereinskleider_gutschriften').find({
      vereinId, $or: [{ verkaufId: { $in: ids } }, { rechnungId: { $in: belege.map(b => b._id.toString()) } }]
    }).toArray();
    const { positionen: mitBelegAufteilung, differenzRappen } = berechnePreisVorschau(vereinId, d, verkaeufe, belege, gutschriften);
    if (!Number.isSafeInteger(differenzRappen)) return json({ fehler: 'Gesamtsumme zu gross.' }, { status: 422 });
    const fingerabdruck = preisVorschauFingerabdruck(vereinId, d, verkaeufe, belege, gutschriften);
    return json({ fingerabdruck, positionen: mitBelegAufteilung, belegReferenzen: belege.map(b => ({ id: b._id.toString(), nummer: b.rechnungsnummer ?? '' })), anzahlVerkaeufe: verkaeufe.length, differenzRappen, ausfuehrbar: false }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return json({ fehler: 'Vorschau konnte nicht erstellt werden.' }, { status: 500 });
  }
};
