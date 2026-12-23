import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { hatBerechtigung } from '../../lib/server/berechtigungen';

export const load: PageServerLoad = ({ locals }) => {
  if (!locals.benutzer) error(401, 'Nicht angemeldet.');
  if (!hatBerechtigung(locals.benutzer, 'inventar:bearbeiten')) {
    error(403, 'Keine Berechtigung zur QR-Code-Erstellung.');
  }
  return {};
};
