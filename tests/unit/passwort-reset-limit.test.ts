import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MongoServerError } from 'mongodb';
const { updateOne, createIndex, collection } = vi.hoisted(() => {
  const updateOne = vi.fn();
  const createIndex = vi.fn();
  return { updateOne, createIndex, collection: vi.fn(() => ({ updateOne, createIndex })) };
});
vi.mock('../../src/lib/server/mongodb', () => ({ db: { collection } }));
import { resetLimitErlaubt, erstelleResetLimitIndizes } from '../../src/lib/server/passwort-reset-limit';

describe('Passwort-Reset Rate-Limit', () => {
  const jetzt = new Date('2026-01-01T00:00:00Z');
  beforeEach(() => {
    vi.clearAllMocks();
    updateOne.mockReset().mockResolvedValue({ modifiedCount: 1, upsertedCount: 0 });
  });

  it('erlaubt die erste Anfrage und setzt das Ablaufdatum', async () => {
    updateOne.mockResolvedValueOnce({ modifiedCount: 0, upsertedCount: 1 });
    expect(await resetLimitErlaubt('anfrage', 'ip:test', 3, 60000, jetzt)).toBe(true);
    expect(collection).toHaveBeenCalledWith('passwort_reset_limits');
    expect(updateOne).toHaveBeenCalledWith(
      { _id: expect.stringMatching(/^[a-f0-9]{64}$/), anzahl: { $lt: 3 } },
      { $inc: { anzahl: 1 }, $setOnInsert: { ablaufdatum: new Date(jetzt.getTime() + 60000) } },
      { upsert: true }
    );
  });

  it('verwendet denselben Schlüssel im selben Zeitfenster', async () => {
    await resetLimitErlaubt('anfrage', 'ip:test', 3, 60000, jetzt);
    await resetLimitErlaubt('anfrage', 'ip:test', 3, 60000, new Date(jetzt.getTime() + 1000));
    expect(updateOne.mock.calls[0][0]._id).toBe(updateOne.mock.calls[1][0]._id);
  });

  it('trennt Zeitfenster, Zwecke und Anfragende', async () => {
    await resetLimitErlaubt('anfrage', 'ip:test', 3, 60000, jetzt);
    await resetLimitErlaubt('anfrage', 'ip:test', 3, 60000, new Date(jetzt.getTime() + 60000));
    await resetLimitErlaubt('einloesen', 'ip:test', 3, 60000, jetzt);
    await resetLimitErlaubt('anfrage', 'ip:other', 3, 60000, jetzt);
    expect(new Set(updateOne.mock.calls.map(call => call[0]._id)).size).toBe(4);
  });

  it('verweigert Anfragen bei erreichtem Limit', async () => {
    updateOne.mockRejectedValueOnce(new MongoServerError({ message: 'duplicate key', code: 11000 })).mockResolvedValueOnce({ modifiedCount: 0 });
    expect(await resetLimitErlaubt('anfrage', 'ip:test', 3, 60000, jetzt)).toBe(false);
  });

  it('wiederholt konkurrierenden Erstantrag ohne Upsert und wahrt das Limit', async () => {
    updateOne.mockRejectedValueOnce(new MongoServerError({ message: 'duplicate key', code: 11000 })).mockResolvedValueOnce({ modifiedCount: 1 });
    expect(await resetLimitErlaubt('anmeldung', 'ip:test', 3, 60000, jetzt)).toBe(true);
    expect(updateOne).toHaveBeenNthCalledWith(2, { _id: expect.any(String), anzahl: { $lt: 3 } }, { $inc: { anzahl: 1 } });
  });

  it('verweigert nicht aktualisierte Anfragen', async () => {
    updateOne.mockResolvedValueOnce({ modifiedCount: 0, upsertedCount: 0 });
    expect(await resetLimitErlaubt('anfrage', 'ip:test', 3, 60000, jetzt)).toBe(false);
  });

  it('reicht unerwartete Datenbankfehler weiter', async () => {
    updateOne.mockRejectedValueOnce(new Error('database unavailable'));
    await expect(resetLimitErlaubt('anfrage', 'ip:test', 3, 60000, jetzt)).rejects.toThrow('database unavailable');
  });

  it.each([[0, 60000], [-1, 60000], [1.5, 60000], [3, 0], [3, Infinity]])('verweigert ungültige Konfiguration %s / %s', async (maximum, fensterMs) => {
    expect(await resetLimitErlaubt('anfrage', 'ip:test', maximum, fensterMs, jetzt)).toBe(false);
    expect(updateOne).not.toHaveBeenCalled();
  });

  it('erstellt einen TTL-Index zur automatischen Bereinigung', async () => {
    await erstelleResetLimitIndizes();
    expect(createIndex).toHaveBeenCalledWith({ ablaufdatum: 1 }, { expireAfterSeconds: 0 });
  });
});
