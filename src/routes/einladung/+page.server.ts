import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ setHeaders }) => {
  setHeaders({ 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-store' });
  return {};
};
