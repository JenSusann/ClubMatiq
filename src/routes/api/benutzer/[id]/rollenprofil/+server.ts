import { ObjectId } from 'mongodb';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { client, db } from '../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../lib/server/berechtigungen';
import { weiseBenutzerProfilZu, weiseStandardrolleZu } from '../../../../../lib/server/rollenzuweisung';

export const PATCH: RequestHandler = async ({ locals, params, request }) => {
  const fehler = pruefeBerechtigung(locals.benutzer, 'benutzer:verwalten');
  if (fehler) return fehler;
  const admin = locals.benutzer!;
  const daten = await request.json().catch(() => null);
  if (!daten || typeof daten !== 'object' || Array.isArray(daten) || Object.keys(daten).length !== 1) return json({ fehler: 'Genau eine Rolle auswählen.' }, { status: 400 });
  try {
    const verein = await db.collection('vereine').findOne({ _id: new ObjectId(admin.vereinId), eigeneRollenAktiv: true, rollenSessionsFreigegeben: true });
    if (!verein && 'rollenprofilId' in daten) return json({ fehler: 'Eigene Rollen sind noch nicht freigegeben.' }, { status: 403 });
    if ('rollenprofilId' in daten) return json(await weiseBenutzerProfilZu(client, db, admin.vereinId, admin.id, params.id, daten.rollenprofilId), { headers: { 'Cache-Control': 'private, no-store' } });
    if ('rolle' in daten) return json(await weiseStandardrolleZu(client, db, admin.vereinId, admin.id, params.id, daten.rolle), { headers: { 'Cache-Control': 'private, no-store' } });
    return json({ fehler: 'Ungültige Rollenangabe.' }, { status: 400 });
  } catch (error) {
    const code = error instanceof Error ? error.message : '';
    if (code === 'ROLLEN_DEAKTIVIERT' || code === 'ROLLEN_ADMIN_ERFORDERLICH') return json({ fehler: 'Zuweisung nicht erlaubt.' }, { status: 403 });
    if (code === 'ROLLEN_ZIEL_UNGUELTIG' || code === 'ROLLEN_REFERENZ_UNGUELTIG') return json({ fehler: 'Rolle oder Benutzer ungültig.' }, { status: 400 });
    return json({ fehler: 'Rollenzuweisung fehlgeschlagen.' }, { status: 500 });
  }
};
