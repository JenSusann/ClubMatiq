import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { hatRollenzugriff } from '../../../lib/server/rollendelegation';
export const load: PageServerLoad = ({ locals }) => {
  if (!locals.benutzer) redirect(303, '/anmelden');
  if (!hatRollenzugriff(locals.benutzer, 'rollen:lesen')) error(403, 'Keine Berechtigung für die Rollenverwaltung.');
  return {};
};
