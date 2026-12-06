import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('node:timers/promises', () => ({ setTimeout: vi.fn().mockResolvedValue(undefined) }));
const m = vi.hoisted(() => ({ speichern: vi.fn(), limit: vi.fn(), link: vi.fn() }));
vi.mock('../../src/lib/server/passwort-reset-warteschlange', () => ({ resetAnfrageSpeichern: m.speichern }));
vi.mock('../../src/lib/server/passwort-reset-limit', () => ({ resetLimitErlaubt: m.limit }));
vi.mock('../../src/lib/server/passwort-reset-url', () => ({ resetLink: m.link }));
import { POST } from '../../src/routes/api/passwort-vergessen/+server';
async function anfrage(email: unknown = 'test@example.org', vereinId?: unknown) {
  const r = await POST({ request: new Request('https://club.example/api/passwort-vergessen', { method: 'POST', body: JSON.stringify({ email, vereinId }) }), getClientAddress: () => '192.0.2.1' } as Parameters<typeof POST>[0]);
  expect(r.status).toBe(200);
  expect(r.headers.get('Cache-Control')).toBe('no-store');
  expect(await r.json()).toEqual({ meldung: 'Falls eine Zurücksetzung möglich ist, erhältst du eine E-Mail. Andernfalls kontaktiere deine Vereinsadministration.' });
}
describe('POST Passwort vergessen', () => {
  beforeEach(() => { vi.resetAllMocks(); m.limit.mockResolvedValue(true); m.link.mockReturnValue('https://club.example/reset'); m.speichern.mockResolvedValue(undefined); });
  it.each([' TEST@EXAMPLE.ORG ', 'unbekannt@example.org'])('speichert jede gültige Adresse unabhängig vom Kontostatus: %s', async email => {
    await anfrage(email);
    expect(m.speichern).toHaveBeenCalledWith(email.trim().toLowerCase(), '');
  });
  it('speichert optionale Vereins-ID', async () => { await anfrage('test@example.org', ' verein-a '); expect(m.speichern).toHaveBeenCalledWith('test@example.org', 'verein-a'); });
  it.each(['invalid', '', null, 123])('verwirft ungültige E-Mail: %j', async email => { await anfrage(email); expect(m.speichern).not.toHaveBeenCalled(); });
  it('verwirft zu lange Vereins-ID', async () => { await anfrage('test@example.org', 'a'.repeat(129)); expect(m.speichern).not.toHaveBeenCalled(); });
  it('beachtet IP-Limit', async () => { m.limit.mockResolvedValueOnce(false); await anfrage(); expect(m.speichern).not.toHaveBeenCalled(); });
  it('beachtet E-Mail-Limit', async () => { m.limit.mockResolvedValueOnce(true).mockResolvedValueOnce(false); await anfrage(); expect(m.speichern).not.toHaveBeenCalled(); });
  it('blockiert fehlende Reset-URL', async () => { m.link.mockReturnValue(null); await anfrage(); expect(m.speichern).not.toHaveBeenCalled(); });
  it('antwortet neutral bei Speicherfehler', async () => { m.speichern.mockRejectedValue(new Error('db')); await anfrage(); });
  it('blockiert Demo', async () => { vi.stubEnv('MONGODB_DB_NAME', 'clubmatiq_demo'); try { await anfrage(); expect(m.speichern).not.toHaveBeenCalled(); } finally { vi.unstubAllEnvs(); } });
});
