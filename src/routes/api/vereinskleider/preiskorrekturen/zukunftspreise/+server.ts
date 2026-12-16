import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { client, db } from '../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../lib/server/berechtigungen';
import { aktualisiereZukunftspreise, validiereZukunftspreis } from '../../../../../lib/server/vereinskleider-preiskorrektur-zukunft';

export const POST: RequestHandler = async ({ request, locals }) => {
  const fehler = pruefeBerechtigung(locals.benutzer, 'preiskorrekturen:zukunftspreise') ?? pruefeBerechtigung(locals.benutzer, 'inventar:bearbeiten');
  if (fehler) return fehler;
  const benutzer = locals.benutzer!;
  let d: ReturnType<typeof validiereZukunftspreis>;
  try { d = validiereZukunftspreis(await request.json()); }
  catch { return json({ fehler: 'Ausdrückliche Bestätigung und gültige Preisbasis erforderlich.' }, { status: 400 }); }
  const session = client.startSession();
  try {
    const result = await session.withTransaction(() => aktualisiereZukunftspreise(db, session, benutzer.vereinId, benutzer.id, d));
    return json(result);
  } catch (e) {
    if (e instanceof Error && e.message === 'Gebuchter Auftrag fehlt.') return json({ fehler: e.message }, { status: 404 });
    if (e instanceof Error && ['Preisgrundlage wurde geändert.', 'Preisartikel fehlt.', 'Preisvariante fehlt.', 'Preisvariante ungültig.', 'Zukunftspreise bereits bestätigt.'].includes(e.message))
      return json({ fehler: e.message }, { status: 409 });
    return json({ fehler: 'Zukunftspreise konnten nicht gespeichert werden.' }, { status: 500 });
  } finally { await session.endSession(); }
};
