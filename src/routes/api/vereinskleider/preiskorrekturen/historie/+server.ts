import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../lib/server/berechtigungen';

export const GET: RequestHandler = async ({ url, locals }) => {
  const fehler = pruefeBerechtigung(locals.benutzer, 'preiskorrekturen:verwalten');
  if (fehler) return fehler;
  const vereinId = locals.benutzer!.vereinId;
  const headers = { 'Cache-Control': 'no-store' };
  const seite = Number(url.searchParams.get('seite') ?? '1');
  if (!Number.isSafeInteger(seite) || seite < 1 || seite > 10000)
    return json({ fehler: 'Ungültige Seite.' }, { status: 400, headers });
  try {
    const docs = await db.collection('vereinskleider_preiskorrekturauftraege')
      .find({ vereinId }, { projection: { auftragId: 1, status: 1, erstelltAm: 1, gebuchtAm: 1, 'auftrag.suche': 1, 'plan.totalRappen': 1, gutschriftIds: 1, gebuchtVon: 1 } })
      .sort({ erstelltAm: -1, _id: -1 }).skip((seite - 1) * 25).limit(26).toArray();
    return json({ weitere: docs.length > 25, auftraege: docs.slice(0,25).map(d => ({
      auftragId: d.auftragId, status: d.status, erstelltAm: d.erstelltAm, gebuchtAm: d.gebuchtAm ?? null,
      gebuchtVon: d.gebuchtVon ?? null, suche: d.auftrag.suche, totalRappen: d.plan?.totalRappen ?? null,
      gutschriftenAnzahl: d.gutschriftIds?.length ?? 0
    })) }, { headers });
  } catch {
    return json({ fehler: 'Preiskorrekturhistorie konnte nicht geladen werden.' }, { status: 500, headers });
  }
};
