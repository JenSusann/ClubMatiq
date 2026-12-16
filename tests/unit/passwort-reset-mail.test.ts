import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
vi.mock('node:dns/promises', () => ({ lookup: vi.fn(async () => [{ address: '93.184.216.34', family: 4 }]) }));
const m = vi.hoisted(() => ({ lade: vi.fn(), findOne: vi.fn(), graph: vi.fn(), send: vi.fn(), close: vi.fn(), transport: vi.fn(), decrypt: vi.fn() }));
vi.mock('../../src/lib/server/mongodb', () => ({ db: { collection: () => ({ findOne: m.findOne }) } }));
vi.mock('../../src/lib/server/mail-einstellungen', () => ({ ladeMailKonfiguration: m.lade, entschluesseln: m.decrypt }));
vi.mock('../../src/lib/server/microsoft365', () => ({ versendeMicrosoft365Mail: m.graph }));
vi.mock('nodemailer', () => ({ default: { createTransport: m.transport } }));
import { versendePasswortResetMail } from '../../src/lib/server/email';
const daten = { vereinId: '507f1f77bcf86cd799439011', email: 'test@example.org', link: 'https://example.org/passwort-zuruecksetzen#token' };
const fetchMock = vi.fn();
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv('MONGODB_DB_NAME', 'clubmatiq_test');
  vi.stubEnv('RESEND_API_KEY', 'test-key');
  vi.stubEnv('RESEND_FROM_EMAIL', 'sender@example.org');
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockResolvedValue({ ok: true });
  m.transport.mockReturnValue({ sendMail: m.send, close: m.close });
  m.decrypt.mockReturnValue('secret');
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
describe('Passwort-Reset-Mail', () => {
  it('verwendet Microsoft 365 des Vereins', async () => {
    const microsoft365 = { tenantId: 'tenant', clientId: 'client', absender: 'club@example.org' };
    m.lade.mockResolvedValue({ methode: 'microsoft365', microsoft365 });
    await versendePasswortResetMail(daten);
    expect(m.lade).toHaveBeenCalledWith(daten.vereinId);
    expect(m.graph).toHaveBeenCalledWith(microsoft365, expect.objectContaining({ an: daten.email, text: expect.stringContaining(daten.link) }));
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('verwendet SMTP des Vereins mit TLS', async () => {
    m.lade.mockResolvedValue({ methode: 'smtp', smtp: { host: 'smtp.example.org', port: 587, secure: false, benutzername: 'club', absender: 'club@example.org', geheimnis: 'encrypted' } });
    await versendePasswortResetMail(daten);
    expect(m.transport).toHaveBeenCalledWith(expect.objectContaining({ requireTLS: true, auth: { user: 'club', pass: 'secret' } }));
    expect(m.send).toHaveBeenCalledWith(expect.objectContaining({ to: daten.email, from: 'club@example.org' }));
    expect(m.close).toHaveBeenCalledTimes(1);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('schliesst SMTP bei einem Versandfehler', async () => {
    m.lade.mockResolvedValue({ methode: 'smtp', smtp: { host: 'smtp.example.org', port: 587, secure: false, benutzername: 'club', absender: 'club@example.org', geheimnis: 'encrypted' } });
    m.send.mockRejectedValueOnce(new Error('Versandfehler'));
    await expect(versendePasswortResetMail(daten)).rejects.toThrow('Versandfehler');
    expect(m.close).toHaveBeenCalledTimes(1);
  });
  it('verwendet explizit gewähltes Resend', async () => {
    m.lade.mockResolvedValue({ methode: 'resend' });
    m.findOne.mockResolvedValue({ mailEinstellungen: { methode: 'resend' } });
    await versendePasswortResetMail(daten);
    expect(fetchMock).toHaveBeenCalledWith('https://api.resend.com/emails', expect.objectContaining({ method: 'POST', redirect: 'error', body: expect.stringContaining(daten.link) }));
  });
  it.each([null, {}, { mailEinstellungen: {} }])('verweigert impliziten Resend-Fallback: %j', async verein => {
    m.lade.mockResolvedValue({ methode: 'resend' });
    m.findOne.mockResolvedValue(verein);
    await expect(versendePasswortResetMail(daten)).rejects.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('verweigert Versand ohne Resend-Zugangsdaten', async () => {
    m.lade.mockResolvedValue({ methode: 'resend' });
    m.findOne.mockResolvedValue({ mailEinstellungen: { methode: 'resend' } });
    vi.stubEnv('RESEND_API_KEY', '');
    await expect(versendePasswortResetMail(daten)).rejects.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('meldet Providerfehler ohne Fallback', async () => {
    m.lade.mockResolvedValue({ methode: 'resend' });
    m.findOne.mockResolvedValue({ mailEinstellungen: { methode: 'resend' } });
    fetchMock.mockResolvedValue({ ok: false });
    await expect(versendePasswortResetMail(daten)).rejects.toThrow();
    expect(m.graph).not.toHaveBeenCalled();
    expect(m.send).not.toHaveBeenCalled();
  });
  it('blockiert Demo-Versand', async () => {
    vi.stubEnv('MONGODB_DB_NAME', 'clubmatiq_demo');
    await expect(versendePasswortResetMail(daten)).rejects.toThrow();
    expect(m.lade).not.toHaveBeenCalled();
  });
  it('versendet Sicherheitsbenachrichtigung ohne Reset-Link', async () => {
    m.lade.mockResolvedValue({ methode: 'microsoft365', microsoft365: {} });
    await versendePasswortResetMail({ vereinId: daten.vereinId, email: daten.email });
    expect(m.graph).toHaveBeenCalledWith({}, expect.objectContaining({ betreff: 'ClubMatiq – Passwort geändert', text: expect.not.stringContaining(daten.link) }));
  });
});
