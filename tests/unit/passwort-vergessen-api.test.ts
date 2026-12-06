import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('node:timers/promises', () => ({ setTimeout: vi.fn().mockResolvedValue(undefined) }));
const mocks = vi.hoisted(() => {
  const toArray = vi.fn();
  const limit = vi.fn(() => ({ toArray }));
  const find = vi.fn(() => ({ limit }));
  return { toArray, limit, find, collection: vi.fn(() => ({ find })), resetAusstellen: vi.fn(), resetLimitErlaubt: vi.fn(), resetLink: vi.fn(), versendePasswortResetMail: vi.fn() };
});
vi.mock('../../src/lib/server/mongodb', () => ({ db: { collection: mocks.collection } }));
vi.mock('../../src/lib/server/passwort-reset', () => ({ resetAusstellen: mocks.resetAusstellen }));
vi.mock('../../src/lib/server/passwort-reset-limit', () => ({ resetLimitErlaubt: mocks.resetLimitErlaubt }));
vi.mock('../../src/lib/server/passwort-reset-url', () => ({ resetLink: mocks.resetLink }));
vi.mock('../../src/lib/server/email', () => ({ versendePasswortResetMail: mocks.versendePasswortResetMail }));
import { POST } from '../../src/routes/api/passwort-vergessen/+server';

const konto = { _id: 'test-id', vereinId: 'verein-a', aktiv: true };
const meldung = 'Falls eine Zurücksetzung möglich ist, erhältst du eine E-Mail. Andernfalls kontaktiere deine Vereinsadministration.';
async function anfrage(email: unknown = 'test@example.org', vereinId?: unknown) {
  const response = await POST({
    request: new Request('https://club.example/api/passwort-vergessen', { method: 'POST', body: JSON.stringify({ email, vereinId }) }),
    getClientAddress: () => '192.0.2.1'
  } as Parameters<typeof POST>[0]);
  expect(response.status).toBe(200);
  expect(response.headers.get('Cache-Control')).toBe('no-store');
  expect(await response.json()).toEqual({ meldung });
}

describe('POST Passwort vergessen', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.toArray.mockReset().mockResolvedValue([konto]);
    mocks.resetAusstellen.mockReset().mockResolvedValue('a'.repeat(64));
    mocks.resetLimitErlaubt.mockReset().mockResolvedValue(true);
    mocks.resetLink.mockReset().mockReturnValue('https://club.example/passwort-zuruecksetzen#token');
    mocks.versendePasswortResetMail.mockReset().mockResolvedValue(undefined);
  });

  it('normalisiert die E-Mail und verwendet den zugehörigen Verein', async () => {
    await anfrage(' TEST@EXAMPLE.ORG ');
    expect(mocks.find).toHaveBeenCalledWith({ email: 'test@example.org' });
    expect(mocks.resetAusstellen).toHaveBeenCalledWith(konto._id, konto.vereinId);
    expect(mocks.versendePasswortResetMail).toHaveBeenCalledWith({ vereinId: konto.vereinId, email: 'test@example.org', link: 'https://club.example/passwort-zuruecksetzen#token' });
  });

  it.each([[], [{ ...konto, aktiv: false }], [konto, { ...konto, vereinId: 'verein-b' }], [{ ...konto, vereinId: null }]].map(konten => ({ konten })))('antwortet neutral bei nicht berechtigter Kontozuordnung %#', async ({ konten }) => {
    mocks.toArray.mockResolvedValue(konten);
    await anfrage();
    expect(mocks.resetAusstellen).not.toHaveBeenCalled();
    expect(mocks.versendePasswortResetMail).not.toHaveBeenCalled();
  });

  it.each(['invalid', '', null, 123])('antwortet neutral bei ungültiger E-Mail %#', async (email) => {
    await anfrage(email);
    expect(mocks.find).not.toHaveBeenCalled();
  });

  it('grenzt die Suche auf den angegebenen Verein ein', async () => {
    await anfrage('test@example.org', ' verein-a ');
    expect(mocks.find).toHaveBeenCalledWith({ email: 'test@example.org', vereinId: 'verein-a' });
    expect(mocks.resetAusstellen).toHaveBeenCalledWith(konto._id, 'verein-a');
  });

  it('antwortet neutral bei unbekanntem Verein', async () => {
    mocks.toArray.mockResolvedValue([]);
    await anfrage('test@example.org', 'unbekannt');
    expect(mocks.resetAusstellen).not.toHaveBeenCalled();
    expect(mocks.versendePasswortResetMail).not.toHaveBeenCalled();
  });

  it('verwirft zu lange Vereins-IDs', async () => {
    await anfrage('test@example.org', 'a'.repeat(129));
    expect(mocks.find).not.toHaveBeenCalled();
  });

  it('antwortet neutral bei IP-Limit', async () => {
    mocks.resetLimitErlaubt.mockResolvedValueOnce(false);
    await anfrage();
    expect(mocks.find).not.toHaveBeenCalled();
  });

  it('antwortet neutral bei E-Mail-Limit', async () => {
    mocks.resetLimitErlaubt.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    await anfrage();
    expect(mocks.find).not.toHaveBeenCalled();
  });

  it('antwortet neutral ohne konfigurierte Reset-URL', async () => {
    mocks.resetLink.mockReturnValue(null);
    await anfrage();
    expect(mocks.find).not.toHaveBeenCalled();
  });

  it('versendet keine Mail wenn das Konto zwischenzeitlich deaktiviert wurde', async () => {
    mocks.resetAusstellen.mockResolvedValue(null);
    await anfrage();
    expect(mocks.versendePasswortResetMail).not.toHaveBeenCalled();
  });

  it('antwortet neutral bei Mailversandfehler', async () => {
    mocks.versendePasswortResetMail.mockRejectedValue(new Error('provider unavailable'));
    await anfrage();
  });

  it('antwortet neutral bei Datenbankfehler', async () => {
    mocks.toArray.mockRejectedValue(new Error('database unavailable'));
    await anfrage();
    expect(mocks.versendePasswortResetMail).not.toHaveBeenCalled();
  });
});
