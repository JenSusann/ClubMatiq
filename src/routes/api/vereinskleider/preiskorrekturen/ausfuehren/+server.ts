import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { client, db } from '../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../lib/server/berechtigungen';
import { bucheVorbereitetenPreisAuftrag } from '../../../../../lib/server/vereinskleider-preiskorrektur-auftrag';

export const POST: RequestHandler = async ({ request, locals }) => {
  const fehler = pruefeBerechtigung(locals.benutzer, 'preiskorrekturen:verwalten');
  if (fehler) return fehler;
  const benutzer = locals.benutzer!;
  let auftragId: string;
  try {
    const body = await request.json();
    if (typeof body?.auftragId !== 'string' || !body.auftragId.trim() ||
        body.auftragId.length > 128 || body.bestaetigt !== true)
      throw new Error('Ungültige Bestätigung.');
    auftragId = body.auftragId;
  } catch {
    return json({ fehler: 'Auftrags-ID und ausdrückliche Bestätigung erforderlich.' }, { status: 400 });
  }
  const session = client.startSession();
  try {
    const result = await session.withTransaction(() =>
      bucheVorbereitetenPreisAuftrag(db, session, benutzer.vereinId, auftragId, benutzer.id, true),
      { readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' } });
    return json({ auftragId, status: 'gebucht', ...result });
  } catch (e) {
    if (e instanceof Error && e.message === 'Auftrag fehlt.')
      return json({ fehler: 'Auftrag fehlt.' }, { status: 404 });
    if (e instanceof Error && ['Vorschau ist veraltet.', 'Auftrag noch nicht buchbar.',
      'Auftrag wurde geändert.', 'Verkauf wurde geändert.', 'Teilweise verrechneter Verkauf benötigt weitere Prüfung.', 'Wiederholte Teilpreiskorrektur benötigt weitere Prüfung.', 'Teilbuchung benötigt weitere Prüfung.', 'Teilbuchung nicht eindeutig.'].includes(e.message))
      return json({ fehler: e.message }, { status: 409 });
    return json({ fehler: 'Auftrag konnte nicht gebucht werden.' }, { status: 500 });
  } finally {
    await session.endSession();
  }
};
