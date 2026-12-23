import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('node:dns/promises', () => ({ lookup: vi.fn(async () => [{ address: '93.184.216.34', family: 4 }]) }));

const mocks = vi.hoisted(() => ({
  reservieren: vi.fn(),
  berechtigung: vi.fn(),
  laden: vi.fn(),
  entschluesseln: vi.fn(),
  createTransport: vi.fn(),
  verify: vi.fn(),
  sendMail: vi.fn(),
  close: vi.fn(),
  versendeMicrosoft365Mail: vi.fn()
}));

vi.mock('../../../src/lib/server/mailtest-limit', () => ({ reserviereMailtest: mocks.reservieren }));
vi.mock('../../../src/lib/server/berechtigungen', () => ({ pruefeBerechtigung: mocks.berechtigung }));
vi.mock('../../../src/lib/server/mail-einstellungen', () => ({
  ladeMailKonfiguration: mocks.laden,
  entschluesseln: mocks.entschluesseln
}));
vi.mock('../../../src/lib/server/microsoft365', () => ({ versendeMicrosoft365Mail: mocks.versendeMicrosoft365Mail }));
vi.mock('nodemailer', () => ({
  default: { createTransport: mocks.createTransport }
}));

import { POST } from '../../../src/routes/api/mail-einstellungen/test/+server';

const admin = { id: 'a', vereinId: '507f1f77bcf86cd799439011', email: 'admin@verein.ch', rolle: 'admin' };
const kontext = (benutzer: unknown = admin) => ({ locals: { benutzer }, request: new Request('http://localhost/api/mail-einstellungen/test', { method: 'POST' }) }) as never;

describe('SMTP-Testversand: Berechtigungen, Isolation und Versand', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.reservieren.mockResolvedValue(true);
    mocks.berechtigung.mockReturnValue(null);
    mocks.laden.mockResolvedValue({
      methode: 'smtp', smtp: {
        host: 'smtp.verein.ch', port: 587, secure: false, benutzername: 'konto@verein.ch',
        absender: 'konto@verein.ch', geheimnis: 'verschluesselt'
      }
    });
    mocks.entschluesseln.mockReturnValue('geheim');
    mocks.createTransport.mockReturnValue({
      verify: mocks.verify, sendMail: mocks.sendMail, close: mocks.close
    });
    mocks.verify.mockResolvedValue(true);
    mocks.sendMail.mockResolvedValue({ messageId: 'test' });
  });

  it('verweigert nicht berechtigten Benutzern den Zugriff ohne Datenbankzugriff', async () => {
    mocks.berechtigung.mockReturnValue(new Response('Keine Berechtigung', { status: 403 }));
    const antwort = await POST(kontext({ ...admin, rolle: 'mitglied' }));
    expect(antwort.status).toBe(403);
    expect(mocks.laden).not.toHaveBeenCalled();
    expect(mocks.reservieren).not.toHaveBeenCalled();
  });

  it('blockiert wiederholte Testversuche vor dem Laden der Konfiguration', async () => {
    mocks.reservieren.mockResolvedValue(false);
    const r = await POST(kontext());
    expect(r.status).toBe(429);
    expect(r.headers.get('Retry-After')).toBe('60');
    expect(mocks.reservieren).toHaveBeenCalledWith(admin.vereinId);
    expect(mocks.laden).not.toHaveBeenCalled();
    expect(mocks.createTransport).not.toHaveBeenCalled();
    expect(mocks.versendeMicrosoft365Mail).not.toHaveBeenCalled();
  });
  it('verweigert Versand wenn die Reservierung fehlschlägt', async () => {
    mocks.reservieren.mockRejectedValue(new Error('database unavailable'));
    expect((await POST(kontext())).status).toBe(502);
    expect(mocks.laden).not.toHaveBeenCalled();
  });
  it('verwendet nur die Konfiguration des angemeldeten Vereins und die Admin-Adresse', async () => {
    const antwort = await POST(kontext());
    expect(antwort.status).toBe(200);
    expect(mocks.laden).toHaveBeenCalledWith(admin.vereinId);
    expect(mocks.createTransport).toHaveBeenCalledWith(expect.objectContaining({
      host: '93.184.216.34', tls: { servername: 'smtp.verein.ch', rejectUnauthorized: true }, requireTLS: true,
      auth: { user: 'konto@verein.ch', pass: 'geheim' }
    }));
    expect(mocks.sendMail).toHaveBeenCalledWith(expect.objectContaining({ to: admin.email }));
    expect(mocks.close).toHaveBeenCalledOnce();
  });


  it('sendet Microsoft-365-Testmail nur an die angemeldete Admin-Adresse', async () => {
    const microsoft365 = { tenantId: 'tenant', clientId: 'client', absender: 'clubmatiq@tvweiningen.ch' };
    mocks.laden.mockResolvedValue({ methode: 'microsoft365', microsoft365 });
    mocks.versendeMicrosoft365Mail.mockResolvedValue(undefined);
    const antwort = await POST(kontext());
    expect(antwort.status).toBe(200);
    expect(mocks.laden).toHaveBeenCalledWith(admin.vereinId);
    expect(mocks.versendeMicrosoft365Mail).toHaveBeenCalledWith(microsoft365, {
      an: admin.email,
      betreff: 'ClubMatiq – Microsoft-365-Testversand',
      text: expect.any(String)
    });
    expect(mocks.createTransport).not.toHaveBeenCalled();
  });

  it('verweigert Microsoft-365-Testmail ohne gespeicherte Konfiguration', async () => {
    mocks.laden.mockResolvedValue({ methode: 'microsoft365' });
    const antwort = await POST(kontext());
    expect(antwort.status).toBe(400);
    expect(mocks.versendeMicrosoft365Mail).not.toHaveBeenCalled();
  });

  it('gibt bei Microsoft-365-Fehlern keine Geheimnisse preis', async () => {
    mocks.laden.mockResolvedValue({ methode: 'microsoft365', microsoft365: {
      tenantId: 'tenant', clientId: 'client', absender: 'clubmatiq@tvweiningen.ch'
    } });
    mocks.versendeMicrosoft365Mail.mockRejectedValue(new Error('sensitive-token'));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const antwort = await POST(kontext());
      expect(antwort.status).toBe(502);
      expect(JSON.stringify(await antwort.json())).not.toContain('sensitive-token');
      expect(JSON.stringify(log.mock.calls)).not.toContain('sensitive-token');
    } finally {
      log.mockRestore();
    }
  });

  it('verhindert Versand ohne gespeicherte SMTP-Konfiguration', async () => {
    mocks.laden.mockResolvedValue({ methode: 'resend' });
    const antwort = await POST(kontext());
    expect(antwort.status).toBe(400);
    expect(mocks.createTransport).not.toHaveBeenCalled();
  });

  it('gibt bei SMTP-Fehlern keine Zugangsdaten preis und schliesst die Verbindung', async () => {
    mocks.verify.mockRejectedValue(new Error('secret geheim'));
    const antwort = await POST(kontext());
    expect(antwort.status).toBe(502);
    expect(JSON.stringify(await antwort.json())).not.toContain('geheim');
    expect(mocks.close).toHaveBeenCalledOnce();
    expect(mocks.sendMail).not.toHaveBeenCalled();
  });

  it.each([undefined,{}, {geheimnis:''}])('verweigert unvollständige SMTP-Konfiguration', async smtp => {
    mocks.laden.mockResolvedValue({methode:'smtp',smtp});
    expect((await POST(kontext())).status).toBe(400);
    expect(mocks.createTransport).not.toHaveBeenCalled();
  });
  it('verwendet implizites TLS bei Port 465', async () => {
    mocks.laden.mockResolvedValue({methode:'smtp',smtp:{host:'smtp.example.ch',port:465,secure:true,benutzername:'test',absender:'test@example.ch',geheimnis:'encrypted'}});
    expect((await POST(kontext())).status).toBe(200);
    expect(mocks.createTransport).toHaveBeenCalledWith(expect.objectContaining({port:465,secure:true,requireTLS:false}));
  });
  it('schliesst Verbindung auch bei Sendefehler', async () => {
    mocks.sendMail.mockRejectedValue(new Error('send'));
    expect((await POST(kontext())).status).toBe(502); expect(mocks.close).toHaveBeenCalledOnce();
  });
  it('verweigert Versand bei Entschlüsselungsfehler', async () => {
    mocks.entschluesseln.mockImplementation(()=>{throw new Error('secret');});
    expect((await POST(kontext())).status).toBe(502); expect(mocks.createTransport).not.toHaveBeenCalled();
  });
  it('meldet Microsoft-365-Fehler ohne Error-Objekt', async () => {
    mocks.laden.mockResolvedValue({methode:'microsoft365',microsoft365:{}});
    mocks.versendeMicrosoft365Mail.mockRejectedValue('secret');
    const r=await POST(kontext()); expect(r.status).toBe(502); expect(JSON.stringify(await r.json())).not.toContain('secret');
  });
});


describe('SMTP-Netzwerkprüfung', () => {
  it('öffnet bei nicht öffentlicher Namensauflösung keinen SMTP-Transport', async () => {
    const { lookup } = await import('node:dns/promises');
    vi.mocked(lookup).mockResolvedValueOnce([{address:'127.0.0.1',family:4}] as never);
    vi.clearAllMocks();
    mocks.reservieren.mockResolvedValue(true);
    mocks.berechtigung.mockReturnValue(null);
    mocks.laden.mockResolvedValue({methode:'smtp',smtp:{host:'smtp.example.ch',port:587,secure:false,benutzername:'konto',absender:'konto@example.ch',geheimnis:'encrypted'}});
    const response = await POST(kontext());
    expect(response.status).toBe(502);
    expect(mocks.createTransport).not.toHaveBeenCalled();
    expect(mocks.entschluesseln).not.toHaveBeenCalled();
  });
});
