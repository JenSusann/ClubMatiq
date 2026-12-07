import { beforeEach, describe, expect, it, vi } from 'vitest';
const m = vi.hoisted(() => ({ insertOne: vi.fn(), findOneAndUpdate: vi.fn(), deleteOne: vi.fn(), find: vi.fn(), limit: vi.fn(), toArray: vi.fn(), reset: vi.fn(), link: vi.fn(), mail: vi.fn() }));
vi.mock('../../src/lib/server/mongodb', () => ({ db: { collection: () => m } }));
vi.mock('../../src/lib/server/passwort-reset', () => ({ resetAusstellen: m.reset }));
vi.mock('../../src/lib/server/passwort-reset-url', () => ({ resetLink: m.link }));
vi.mock('../../src/lib/server/email', () => ({ versendePasswortResetMail: m.mail }));
import { resetAnfrageSpeichern, resetAnfrageVerarbeiten } from '../../src/lib/server/passwort-reset-warteschlange';
const anfrage = { _id: 'request', email: 'test@example.org', vereinId: 'verein-a' };
const konto = { _id: 'user', vereinId: 'verein-a', aktiv: true };
beforeEach(() => {
  vi.resetAllMocks();
  m.findOneAndUpdate.mockResolvedValue(anfrage);
  m.find.mockReturnValue({ limit: m.limit });
  m.limit.mockReturnValue({ toArray: m.toArray });
  m.toArray.mockResolvedValue([konto]);
  m.reset.mockResolvedValue('token');
  m.link.mockReturnValue('https://example.org/reset#token');
});
describe('Reset-Warteschlange', () => {
  it('speichert Anfragen ohne Kontosuche mit zehn Minuten Lebensdauer', async () => {
    await resetAnfrageSpeichern(anfrage.email, anfrage.vereinId);
    const doc = m.insertOne.mock.calls[0][0];
    expect(doc).toEqual(expect.objectContaining({ email: anfrage.email, vereinId: anfrage.vereinId, status: 'offen' }));
    expect(doc.ablaufdatum.getTime() - doc.erstelltAm.getTime()).toBe(600000);
    expect(m.find).not.toHaveBeenCalled();
  });
  it('übernimmt nur offene, nicht abgelaufene Anfragen atomar', async () => {
    expect(await resetAnfrageVerarbeiten()).toBe(true);
    expect(m.findOneAndUpdate).toHaveBeenCalledWith({ status: 'offen', ablaufdatum: { $gt: expect.any(Date) } }, { $set: { status: 'verarbeitung' } }, { sort: { erstelltAm: 1 }, returnDocument: 'after' });
    expect(m.find).toHaveBeenCalledWith({ email: anfrage.email, vereinId: anfrage.vereinId });
    expect(m.reset).toHaveBeenCalledWith(konto._id, konto.vereinId);
    expect(m.mail).toHaveBeenCalledWith({ vereinId: konto.vereinId, email: anfrage.email, link: 'https://example.org/reset#token' });
    expect(m.deleteOne).toHaveBeenCalledWith({ _id: anfrage._id });
  });
  it('beendet leere Warteschlange', async () => {
    m.findOneAndUpdate.mockResolvedValue(null);
    expect(await resetAnfrageVerarbeiten()).toBe(false);
    expect(m.find).not.toHaveBeenCalled();
    expect(m.deleteOne).not.toHaveBeenCalled();
  });
  it.each([[], [{ ...konto, aktiv: false }], [konto, konto], [{ ...konto, vereinId: null }]].map(konten => ({ konten })))('verwirft nicht berechtigte Konten %#', async ({ konten }) => {
    m.toArray.mockResolvedValue(konten);
    expect(await resetAnfrageVerarbeiten()).toBe(true);
    expect(m.reset).not.toHaveBeenCalled();
    expect(m.mail).not.toHaveBeenCalled();
    expect(m.deleteOne).toHaveBeenCalledWith({ _id: anfrage._id });
  });
  it('sucht ohne Vereins-ID nur nach E-Mail', async () => {
    m.findOneAndUpdate.mockResolvedValue({ ...anfrage, vereinId: '' });
    await resetAnfrageVerarbeiten();
    expect(m.find).toHaveBeenCalledWith({ email: anfrage.email });
  });
  it('versendet nichts bei zwischenzeitlicher Deaktivierung', async () => {
    m.reset.mockResolvedValue(null);
    await resetAnfrageVerarbeiten();
    expect(m.mail).not.toHaveBeenCalled();
    expect(m.deleteOne).toHaveBeenCalled();
  });
  it('bereinigt Anfrage auch bei Providerfehler', async () => {
    m.mail.mockRejectedValue(new Error('provider'));
    await expect(resetAnfrageVerarbeiten()).rejects.toThrow('provider');
    expect(m.deleteOne).toHaveBeenCalledWith({ _id: anfrage._id });
  });
  it('blockiert Demo-Verarbeitung', async () => {
    vi.stubEnv('MONGODB_DB_NAME', 'clubmatiq_demo');
    try { await resetAnfrageVerarbeiten(); expect(m.find).not.toHaveBeenCalled(); expect(m.mail).not.toHaveBeenCalled(); expect(m.deleteOne).toHaveBeenCalled(); }
    finally { vi.unstubAllEnvs(); }
  });
  it('blockiert Versand ohne gültige Reset-Origin', async () => {
    m.link.mockReturnValue(null);
    await resetAnfrageVerarbeiten();
    expect(m.find).not.toHaveBeenCalled();
    expect(m.mail).not.toHaveBeenCalled();
    expect(m.deleteOne).toHaveBeenCalled();
  });
});
