import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { client, db } from '../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../lib/server/berechtigungen';
import { validierePreisAusfuehrung } from '../../../../../lib/server/vereinskleider-preiskorrektur';
import { vorbereitePreisAuftrag } from '../../../../../lib/server/vereinskleider-preiskorrektur-auftrag';

export const POST: RequestHandler = async ({ request, locals }) => {
  const fehler = pruefeBerechtigung(locals.benutzer, 'preiskorrekturen:vorbereiten');
  if (fehler) return fehler;
  const vereinId = locals.benutzer!.vereinId;
  let auftrag: ReturnType<typeof validierePreisAusfuehrung>;
  try {
    auftrag = validierePreisAusfuehrung(vereinId, await request.json());
  } catch {
    return json({ fehler: 'Ungültiger Korrekturauftrag.' }, { status: 400 });
  }
  const session = client.startSession();
  try {
    const result = await session.withTransaction(() => vorbereitePreisAuftrag(db, session, vereinId, auftrag),
      { readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' } });
    const plan = result.auftrag.plan;
    const verrechnet = new Set(plan?.gutschriften.map(g => g.verkaufId) ?? []);
    const teilweiseVerrechnet = !!result.auftrag.teilsaldi?.length || (plan?.offen.some(p => verrechnet.has(p.verkaufId)) ?? false);
    const ausfuehrbar = result.auftrag.status === 'vorbereitet' && !!plan &&
      !!(plan.offen.length || plan.gutschriften.length);
    return json({ auftragId: auftrag.auftragId, status: result.auftrag.status,
      wiederholung: result.wiederholung, ausfuehrbar, teilweiseVerrechnet, totalRappen: plan?.totalRappen ?? null }, { status: result.wiederholung ? 200 : 201 });
  } catch (e) {
    if (e instanceof Error && ['Vorschau ist veraltet.', 'Auftrags-ID bereits anderweitig verwendet.', 'Zu viele Verkäufe.', 'Wiederholte Teilpreiskorrektur benötigt weitere Prüfung.', 'Teilbuchung benötigt weitere Prüfung.', 'Teilbuchung nicht eindeutig.'].includes(e.message))
      return json({ fehler: e.message }, { status: 409 });
    if (typeof e === 'object' && e !== null && 'code' in e && e.code === 11000)
      return json({ fehler: 'Auftrag wird bereits verarbeitet. Bitte erneut versuchen.' }, { status: 409 });
    return json({ fehler: 'Auftrag konnte nicht vorbereitet werden.' }, { status: 500 });
  } finally {
    await session.endSession();
  }
};
