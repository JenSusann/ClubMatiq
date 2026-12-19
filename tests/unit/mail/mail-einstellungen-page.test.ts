import { afterEach, describe, expect, it, vi } from 'vitest';
import { load } from '../../../src/routes/mail-einstellungen/+page.server';

const benutzer = { id: '1', vereinId: '507f1f77bcf86cd799439011', rolle: 'admin', email: 'admin@verein.ch' };
const kontext = (rolle?: string) => ({
  locals: { benutzer: rolle ? { ...benutzer, rolle } : null }
}) as never;

describe('E-Mail-Einstellungen: serverseitiger Seitenzugriff (Unit)', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('liefert ausserhalb der Demo keine Beispieldaten', () => {
    vi.stubEnv('MONGODB_DB_NAME', 'clubmatiq_dev');
    expect(load(kontext('admin'))).toEqual({});
  });

  it('liefert dem Demo-Admin ausschliesslich feste fiktive Daten für die Vorschau', () => {
    vi.stubEnv('MONGODB_DB_NAME', 'clubmatiq_demo');
    expect(load(kontext('admin'))).toEqual({
      demoMailKonfiguration: {
        methode: 'resend',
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
    });
  });

  it.each(['mitglied', 'leiter', 'materialverantwortlich', 'kassier'])('verweigert %s auch in der Demo den Direktzugriff', (rolle) => {
    vi.stubEnv('MONGODB_DB_NAME', 'clubmatiq_demo');
    expect(() => load(kontext(rolle))).toThrowError(expect.objectContaining({ status: 403 }));
  });

  it('verweigert unangemeldeten Benutzern die Demo-Vorschau', () => {
    vi.stubEnv('MONGODB_DB_NAME', 'clubmatiq_demo');
    expect(() => load(kontext())).toThrowError(expect.objectContaining({ status: 303, location: '/anmelden' }));
  });

  it('lässt Administratoren auf die Einstellungsseite', () => {
    vi.stubEnv('MONGODB_DB_NAME', 'clubmatiq_test');
    expect(load(kontext('admin'))).toEqual({});
  });

  it.each(['mitglied', 'leiter', 'materialverantwortlich'])('verweigert %s den Direktzugriff mit HTTP 403', (rolle) => {
    expect(() => load(kontext(rolle))).toThrowError(expect.objectContaining({ status: 403 }));
  });

  it('leitet nicht angemeldete Benutzer zur Anmeldung weiter', () => {
    expect(() => load(kontext())).toThrowError(expect.objectContaining({ status: 303, location: '/anmelden' }));
  });
});
