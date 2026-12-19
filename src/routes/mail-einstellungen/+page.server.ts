import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
  if (!locals.benutzer) redirect(303, '/anmelden');
  if (locals.benutzer.rolle !== 'admin') error(403, 'Nur Administratoren können die E-Mail-Einstellungen öffnen.');
  // Die Demo-Vorschau benötigt keine Datenbankabfrage und keine Zugangsdaten.
  // Die Mail-API bleibt in der Demo vollständig gesperrt.
  if (process.env.MONGODB_DB_NAME === 'clubmatiq_demo') {
    return {
      demoMailKonfiguration: {
        methode: 'resend' as const,
        konfigurationGeschuetzt: false,
        smtp: {
          host: 'smtp.example.invalid', port: 587, secure: false,
          benutzername: 'demo@example.invalid', absender: 'demo@example.invalid',
          passwortHinterlegt: false
        },
        microsoft365: {
          tenantId: '00000000-0000-0000-0000-000000000001',
          clientId: '00000000-0000-0000-0000-000000000002',
          absender: 'demo@example.invalid', zertifikatServerseitig: false
        }
      }
    };
  }
  return {};
};
