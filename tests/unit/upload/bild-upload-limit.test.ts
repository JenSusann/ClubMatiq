import { beforeEach, describe, expect, it, vi } from 'vitest';
const { limit } = vi.hoisted(() => ({ limit: vi.fn() }));
vi.mock('../../../src/lib/server/passwort-reset-limit', () => ({ resetLimitErlaubt: limit }));
import { BILD_UPLOAD_FENSTER_MS, reserviereBildUpload } from '../../../src/lib/server/bild-upload-limit';

describe('Bild-Upload-Kontingente', () => {
  const jetzt = new Date('2026-12-01T10:00:00Z');
  beforeEach(() => { limit.mockReset().mockResolvedValue(true); });
  it.each([['foto', 'bild-upload', 20, 100], ['logo', 'logo-upload', 5, 10]] as const)('reserviert %s getrennt pro Benutzer und Verein', async (art, zweck, benutzer, verein) => {
    expect(await reserviereBildUpload(art, 'verein-a', 'user-a', jetzt)).toBe(true);
    expect(limit).toHaveBeenNthCalledWith(1, zweck, JSON.stringify(['benutzer', 'verein-a', 'user-a']), benutzer, BILD_UPLOAD_FENSTER_MS, jetzt);
    expect(limit).toHaveBeenNthCalledWith(2, zweck, JSON.stringify(['verein', 'verein-a']), verein, BILD_UPLOAD_FENSTER_MS, jetzt);
  });
  it('verbraucht das Vereinskontingent nicht bei bereits gedrosseltem Benutzer', async () => {
    limit.mockResolvedValueOnce(false);
    expect(await reserviereBildUpload('foto', 'v', 'u', jetzt)).toBe(false);
    expect(limit).toHaveBeenCalledTimes(1);
  });
  it('verweigert bei erreichtem Vereinskontingent', async () => {
    limit.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    expect(await reserviereBildUpload('logo', 'v', 'u', jetzt)).toBe(false);
    expect(limit).toHaveBeenCalledTimes(2);
  });
  it.each([['', 'u'], ['v', '']])('verweigert fehlende Identität', async (verein, benutzer) => {
    expect(await reserviereBildUpload('foto', verein, benutzer, jetzt)).toBe(false);
    expect(limit).not.toHaveBeenCalled();
  });
  it('reicht Datenbankfehler weiter', async () => {
    limit.mockRejectedValueOnce(new Error('DB'));
    await expect(reserviereBildUpload('foto', 'v', 'u', jetzt)).rejects.toThrow('DB');
  });
});
