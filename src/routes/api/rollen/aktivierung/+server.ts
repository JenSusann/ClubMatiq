import { json } from '@sveltejs/kit';
import { ObjectId } from 'mongodb';
import type { RequestHandler } from './$types';
import { db, client } from '../../../../lib/server/mongodb';
import { setzeRollenaktivierung } from '../../../../lib/server/rollenaktivierung';

function erlaubt(b: App.Locals['benutzer']) {
  return b && b.rolle === 'admin' && b.profilrechte === undefined && /^[a-f0-9]{24}$/.test(b.vereinId);
}
export const GET: RequestHandler = async ({ locals }) => {
  if (!erlaubt(locals.benutzer)) return json({ fehler: 'Administrator erforderlich.' }, { status: 403 });
  try {
    const v = await db.collection('vereine').findOne({ _id: new ObjectId(locals.benutzer!.vereinId) });
    if (!v) return json({ fehler: 'Verein nicht gefunden.' }, { status: 404 });
    return json({ aktiv: v.eigeneRollenAktiv === true, freigegeben: v.rollenSessionsFreigegeben === true }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch { return json({ fehler: 'Rollenstatus konnte nicht geladen werden.' }, { status: 500 }); }
};
export const PATCH: RequestHandler = async ({ locals, request }) => {
  if (!erlaubt(locals.benutzer)) return json({ fehler: 'Administrator erforderlich.' }, { status: 403 });
  const d = await request.json().catch(() => null);
  if (!d || typeof d !== 'object' || Array.isArray(d) || Object.keys(d).length !== 1 || typeof d.aktiv !== 'boolean') return json({ fehler: 'Ungültiger Rollenstatus.' }, { status: 400 });
  const b = locals.benutzer!;
  try {
    await setzeRollenaktivierung(client, db, b.vereinId, b.id, d.aktiv);
    return json({ aktiv: d.aktiv }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (e) {
    const code = e instanceof Error ? e.message : '';
    if (code === 'ROLLEN_REFERENZIERT') return json({ fehler: 'Eigene Rollen sind noch Benutzern oder Einladungen zugewiesen.' }, { status: 409 });
    if (code === 'ROLLEN_ADMIN_ERFORDERLICH') return json({ fehler: 'Administrator erforderlich.' }, { status: 403 });
    if (code === 'ROLLEN_VEREIN_FEHLT') return json({ fehler: 'Verein nicht gefunden.' }, { status: 404 });
    return json({ fehler: 'Rollenstatus konnte nicht geändert werden.' }, { status: 500 });
  }
};
