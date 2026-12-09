import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../lib/server/berechtigungen';

export const GET: RequestHandler = async ({ url, locals }) => {
  const fehler = pruefeBerechtigung(locals.benutzer, 'finanzen:verwalten');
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
    return json({ auftragId, status: auftrag.status, erstelltAm: auftrag.erstelltAm,
      gebuchtAm: auftrag.gebuchtAm ?? null, gutschriftIds: auftrag.gutschriftIds ?? [],
      totalRappen: plan?.totalRappen ?? null,
      buchungsplanVorhanden: !!plan && !!(plan.offen.length || plan.gutschriften.length),
      teilweiseVerrechnet: gemischt }, { headers });
  } catch {
    return json({ fehler: 'Auftragsstatus konnte nicht geladen werden.' }, { status: 500, headers });
  }
};
