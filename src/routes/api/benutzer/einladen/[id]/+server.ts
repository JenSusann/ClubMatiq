import { json } from '@sveltejs/kit';
import { ObjectId } from 'mongodb';
import type { RequestHandler } from './$types';
import { db, client } from '../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../lib/server/berechtigungen';
import { mitRollenTransaktion } from '../../../../../lib/server/rollentransaktion';
import type { Einladung } from '../../../../../lib/server/einladungen';

export const DELETE: RequestHandler = async ({ params, locals }) => {
  const fehler = pruefeBerechtigung(locals.benutzer, 'benutzer:verwalten');
  if (fehler) return fehler;
  if (!/^[a-f0-9]{24}$/i.test(params.id)) return json({ fehler: 'Ungültige Einladung.' }, { status: 400 });

  const vereinId = locals.benutzer!.vereinId;
  if (!/^[a-f0-9]{24}$/i.test(vereinId)) return json({ fehler: 'Ungültiger Vereinskontext.' }, { status: 403 });
  const _id = new ObjectId(params.id);
  try {
    return await mitRollenTransaktion(client, db, vereinId, locals.benutzer!.id, async session => {
      const einladungen = db.collection<Einladung>('einladungen');
      const einladung = await einladungen.findOne({ _id, vereinId }, { session });
      if (!einladung) return json({ fehler: 'Einladung nicht gefunden.' }, { status: 404 });
      if (einladung.status === 'angenommen') {
        return json({ fehler: 'Angenommene Einladungen können nicht widerrufen werden.' }, { status: 409 });
      }
      if (einladung.status === 'widerrufen') {
        return json({ fehler: 'Diese Einladung wurde bereits widerrufen.' }, { status: 409 });
      }
      // Atomare Statusänderung verhindert Widerruf einer zwischenzeitlich angenommenen Einladung.
      const ergebnis = await einladungen.updateOne(
        { _id, vereinId, status: 'offen' },
        { $set: { status: 'widerrufen', widerrufenAm: new Date() }, $unset: { versandReservierungId: '', versandReserviertBis: '' } },
        { session }
      );
      if (!ergebnis.modifiedCount) {
        return json({ fehler: 'Einladung wurde zwischenzeitlich angenommen oder geändert.' }, { status: 409 });
      }
      return json({ erfolg: true, nachricht: 'Einladung widerrufen. Der Einladungslink ist nicht mehr gültig.' }, { headers: { 'Cache-Control': 'private, no-store' } });
    }, false);
  } catch (error) {
    if (error instanceof Error && ['ROLLEN_DEAKTIVIERT', 'ROLLEN_ADMIN_ERFORDERLICH'].includes(error.message)) return json({ fehler: 'Keine Berechtigung.' }, { status: 403 });
    console.error('Einladung widerrufen fehlgeschlagen.');
    return json({ fehler: 'Einladung konnte nicht widerrufen werden.' }, { status: 500 });
  }
};
