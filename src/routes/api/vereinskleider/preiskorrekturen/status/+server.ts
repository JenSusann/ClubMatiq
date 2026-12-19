import { ObjectId } from 'mongodb';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../lib/server/berechtigungen';

export const GET: RequestHandler = async ({ url, locals }) => {
  const fehler = pruefeBerechtigung(locals.benutzer, 'preiskorrekturen:lesen');
  if (fehler) return fehler;
  const vereinId = locals.benutzer!.vereinId;
  const auftragId = url.searchParams.get('auftragId');
  const headers = { 'Cache-Control': 'no-store' };
  if (!auftragId || !auftragId.trim() || auftragId.length > 128)
    return json({ fehler: 'Ungültige Auftrags-ID.' }, { status: 400, headers });
  try {
    const auftrag = await db.collection<{ _id: string; vereinId: string; status: string;
      erstelltAm: Date; gebuchtAm?: Date; gutschriftIds?: string[]; teilsaldi?: { verkaufId: string }[];
      plan?: { totalRappen: number; offen: { verkaufId: string }[]; gutschriften: { verkaufId: string }[] } }>('vereinskleider_preiskorrekturauftraege')
      .findOne({ _id: JSON.stringify([vereinId, auftragId]), vereinId });
    if (!auftrag) return json({ fehler: 'Auftrag fehlt.' }, { status: 404, headers });
    const plan = auftrag.plan;
    const verrechnet = new Set(plan?.gutschriften.map(g => g.verkaufId) ?? []);
    const gemischt = !!auftrag.teilsaldi?.length || (plan?.offen.some(p => verrechnet.has(p.verkaufId)) ?? false);
    const ids = auftrag.gutschriftIds ?? [];
    if (!Array.isArray(ids) || ids.length > 5000 || ids.some(id => typeof id !== 'string' || !/^[a-f0-9]{24}$/i.test(id)))
      return json({ fehler: 'Ungültige Gutschriftenreferenzen im Auftrag.' }, { status: 409, headers });
    const gutschriften = ids.length ? await db.collection('vereinskleider_gutschriften').find({
      vereinId, preiskorrekturAuftragId: auftragId, _id: { $in: ids.map(id => new ObjectId(id)) }
    }).toArray() : [];
    return json({ gutschriften: gutschriften.map(g => ({ id: g._id.toString(), rechnungId: g.rechnungId, rechnungsnummer: g.rechnungsnummer, gutschriftnummer: g.gutschriftnummer, betrag: g.betrag })), auftragId, status: auftrag.status, erstelltAm: auftrag.erstelltAm,
      gebuchtAm: auftrag.gebuchtAm ?? null, gutschriftIds: auftrag.gutschriftIds ?? [],
      totalRappen: plan?.totalRappen ?? null,
      buchungsplanVorhanden: !!plan && !!(plan.offen.length || plan.gutschriften.length),
      teilweiseVerrechnet: gemischt }, { headers });
  } catch {
    return json({ fehler: 'Auftragsstatus konnte nicht geladen werden.' }, { status: 500, headers });
  }
};

export const DELETE: RequestHandler = async ({ url, locals }) => {
  const fehler = pruefeBerechtigung(locals.benutzer, 'preiskorrekturen:loeschen');
  if (fehler) return fehler;
  const vereinId = locals.benutzer!.vereinId;
  const auftragId = url.searchParams.get('auftragId');
  const headers = { 'Cache-Control': 'no-store' };
  if (!auftragId || !auftragId.trim() || auftragId.length > 128)
    return json({ fehler: 'Ungültige Auftrags-ID.' }, { status: 400, headers });
  try {
    const result = await db.collection<{ _id: string; vereinId: string; status: string }>('vereinskleider_preiskorrekturauftraege')
      .deleteOne({ _id: JSON.stringify([vereinId, auftragId]), vereinId, status: 'vorbereitet' });
    if (!result.deletedCount)
      return json({ fehler: 'Nur vorbereitete Aufträge können gelöscht werden.' }, { status: 409, headers });
    return json({ geloescht: true }, { headers });
  } catch {
    return json({ fehler: 'Auftrag konnte nicht gelöscht werden.' }, { status: 500, headers });
  }
};
