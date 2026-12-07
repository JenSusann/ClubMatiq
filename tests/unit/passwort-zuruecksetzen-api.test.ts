import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({
  resetEinloesen: vi.fn(), resetLimitErlaubt: vi.fn(), versendePasswortResetMail: vi.fn(), deleteCookie: vi.fn()
}));
vi.mock('../../src/lib/server/passwort-reset', () => ({ resetEinloesen: mocks.resetEinloesen }));
vi.mock('../../src/lib/server/passwort-reset-limit', () => ({ resetLimitErlaubt: mocks.resetLimitErlaubt }));
vi.mock('../../src/lib/server/email', () => ({ versendePasswortResetMail: mocks.versendePasswortResetMail }));
import { POST } from '../../src/routes/api/passwort-zuruecksetzen/+server';

const konto = { benutzerId: 'test-id', vereinId: 'verein-a', email: 'test@example.org' };
const token = 'a'.repeat(64);
const neu = 'Testpasswort-123!';
const gueltig = { token, neu, wiederholung: neu };

async function anfrage(daten: unknown = gueltig, raw = false) {
  const response = await POST({
    request: new Request('https://club.example/api/passwort-zuruecksetzen', {
      method: 'POST', body: raw ? String(daten) : JSON.stringify(daten)
    }),
    cookies: { delete: mocks.deleteCookie },
    getClientAddress: () => '192.0.2.1'
  } as unknown as Parameters<typeof POST>[0]);
  expect(response.headers.get('Cache-Control')).toBe('no-store');
  expect(response.headers.get('Referrer-Policy')).toBe('no-referrer');
  return { status: response.status, body: await response.json() };
}

describe('POST Passwort zurücksetzen', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.resetEinloesen.mockReset().mockResolvedValue(konto);
    mocks.resetLimitErlaubt.mockReset().mockResolvedValue(true);
    mocks.versendePasswortResetMail.mockReset().mockResolvedValue(undefined);
  });

  it('ändert das Passwort, entfernt das Sitzungscookie und benachrichtigt das Konto', async () => {
    expect(await anfrage()).toEqual({ status: 200, body: { erfolg: true } });
    expect(mocks.resetLimitErlaubt).toHaveBeenCalledWith('einloesen', '192.0.2.1', 20, 900000);
    expect(mocks.resetEinloesen).toHaveBeenCalledWith(token, neu, neu);
    expect(mocks.deleteCookie).toHaveBeenCalledWith('clubmatiq_session', { path: '/' });
    expect(mocks.versendePasswortResetMail).toHaveBeenCalledWith({ vereinId: konto.vereinId, email: konto.email });
  });

  it.each([
    { ...gueltig, neu: 'kurz', wiederholung: 'kurz' },
    { ...gueltig, neu: 'a'.repeat(1025), wiederholung: 'a'.repeat(1025) },
    { ...gueltig, wiederholung: 'abweichend' },
    { ...gueltig, neu: 123 },
    null,
    {}
  ])('weist ungültige Passwortdaten ab %#', async (daten) => {
    expect((await anfrage(daten)).status).toBe(400);
    expect(mocks.resetEinloesen).not.toHaveBeenCalled();
    expect(mocks.deleteCookie).not.toHaveBeenCalled();
    expect(mocks.versendePasswortResetMail).not.toHaveBeenCalled();
  });

  it('weist fehlerhaftes JSON ab', async () => {
    expect((await anfrage('{', true)).status).toBe(400);
    expect(mocks.resetEinloesen).not.toHaveBeenCalled();
  });

  it.each(['ungültig', 'b'.repeat(64), 'c'.repeat(64)])('behandelt nicht einlösbare Tokens einheitlich %#', async (ungueltigerToken) => {
    mocks.resetEinloesen.mockResolvedValue(null);
    expect(await anfrage({ ...gueltig, token: ungueltigerToken })).toEqual({
      status: 400, body: { fehler: 'Der Link ist ungültig oder abgelaufen oder das neue Passwort entspricht dem bisherigen. Wähle ein anderes Passwort oder fordere einen neuen Link an.' }
    });
    expect(mocks.deleteCookie).not.toHaveBeenCalled();
    expect(mocks.versendePasswortResetMail).not.toHaveBeenCalled();
  });

  it('blockiert Anfragen bei erreichtem Rate-Limit', async () => {
    mocks.resetLimitErlaubt.mockResolvedValue(false);
    expect((await anfrage()).status).toBe(429);
    expect(mocks.resetEinloesen).not.toHaveBeenCalled();
  });

  it('behält die erfolgreiche Änderung bei Mailversandfehler bei', async () => {
    mocks.versendePasswortResetMail.mockRejectedValue(new Error('provider unavailable'));
    expect(await anfrage()).toEqual({ status: 200, body: { erfolg: true } });
    expect(mocks.deleteCookie).toHaveBeenCalledOnce();
  });

  it('gibt bei Datenbankfehler keine internen Details preis', async () => {
    mocks.resetEinloesen.mockRejectedValue(new Error('private database detail'));
    expect(await anfrage()).toEqual({ status: 503, body: { fehler: 'Zurücksetzung derzeit nicht möglich.' } });
    expect(mocks.deleteCookie).not.toHaveBeenCalled();
    expect(mocks.versendePasswortResetMail).not.toHaveBeenCalled();
  });

  it('behandelt Rate-Limit-Datenbankfehler sicher', async () => {
    mocks.resetLimitErlaubt.mockRejectedValue(new Error('private database detail'));
    expect((await anfrage()).status).toBe(503);
    expect(mocks.resetEinloesen).not.toHaveBeenCalled();
  });
});
