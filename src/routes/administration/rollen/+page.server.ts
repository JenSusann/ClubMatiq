import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
export const load: PageServerLoad = ({ locals }) => {
  if (!locals.benutzer) redirect(303, '/anmelden');
  if (locals.benutzer.rolle !== 'admin' || locals.benutzer.profilrechte !== undefined) error(403, 'Nur geschützte Administratoren können Rollen verwalten.');
  return {};
};
