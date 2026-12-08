import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { client, db } from '../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../lib/server/berechtigungen';
import { validierePreisAusfuehrung } from '../../../../../lib/server/vereinskleider-preiskorrektur';
import { vorbereitePreisAuftrag } from '../../../../../lib/server/vereinskleider-preiskorrektur-auftrag';

export const POST: RequestHandler = async ({ request, locals }) => {
  const fehler = pruefeBerechtigung(locals.benutzer, 'finanzen:verwalten');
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
    return json({ auftragId: auftrag.auftragId, status: result.auftrag.status,
      wiederholung: result.wiederholung, ausfuehrbar: false }, { status: result.wiederholung ? 200 : 201 });
  } catch (e) {
    if (e instanceof Error && ['Vorschau ist veraltet.', 'Auftrags-ID bereits anderweitig verwendet.', 'Zu viele Verkäufe.'].includes(e.message))
      return json({ fehler: e.message }, { status: 409 });
    if (typeof e === 'object' && e !== null && 'code' in e && e.code === 11000)
      return json({ fehler: 'Auftrag wird bereits verarbeitet. Bitte erneut versuchen.' }, { status: 409 });
    return json({ fehler: 'Auftrag konnte nicht vorbereitet werden.' }, { status: 500 });
  } finally {
    await session.endSession();
  }
};
