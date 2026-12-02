import { describe, it, expect, vi, beforeEach } from 'vitest';
const m = vi.hoisted(() => ({
  findOne: vi.fn(), deleteOne: vi.fn(), deleteMany: vi.fn(),
  endSession: vi.fn(), withTransaction: vi.fn(), permission: vi.fn()
}));
vi.mock('../../src/lib/server/mongodb', () => ({
  db: { collection: () => ({ findOne: m.findOne, deleteOne: m.deleteOne, deleteMany: m.deleteMany }) },
  client: { startSession: () => ({ withTransaction: m.withTransaction, endSession: m.endSession }) }
}));
vi.mock('../../src/lib/server/berechtigungen', () => ({ pruefeBerechtigung: m.permission }));
import { DELETE } from '../../src/routes/api/inventuren/[id]/+server';
const id = '507f1f77bcf86cd799439011';
const aufruf = () => DELETE({ params: { id }, locals: { benutzer: { vereinId: 'verein-a' } } } as Parameters<typeof DELETE>[0]);
beforeEach(() => {
  vi.resetAllMocks();
  m.withTransaction.mockImplementation(async (fn) => fn());
  m.findOne.mockResolvedValueOnce({ status: 'offen' }).mockResolvedValueOnce(null);
  m.deleteOne.mockResolvedValue({ deletedCount: 1 });
  m.deleteMany.mockResolvedValue({ deletedCount: 2 });
});
describe('Inventur löschen #148', () => {
  it('löscht unbegonnene Inventur und Positionen mit Mandantenfilter', async () => {
    expect((await aufruf()).status).toBe(200);
    expect(m.deleteMany).toHaveBeenCalledWith({ inventurId: id, vereinId: 'verein-a' }, expect.objectContaining({ session: expect.anything() }));
    expect(m.endSession).toHaveBeenCalled();
  });
  it('verweigert gezählten Nullbestand', async () => {
    m.findOne.mockReset().mockResolvedValueOnce({ status: 'offen' }).mockResolvedValueOnce({ istBestand: 0 });
    expect((await aufruf()).status).toBe(409);
    expect(m.deleteMany).not.toHaveBeenCalled();
  });
  it.each(['abgeschlossen', 'storniert'])('verweigert Status %s', async (status) => {
    m.findOne.mockReset().mockResolvedValueOnce({ status });
    expect((await aufruf()).status).toBe(409);
    expect(m.deleteOne).not.toHaveBeenCalled();
  });
  it('verweigert zurückgesetzte Zählung', async () => {
    m.findOne.mockReset().mockResolvedValueOnce({ status: 'offen', zaehlungBegonnen: true });
    expect((await aufruf()).status).toBe(409);
    expect(m.deleteOne).not.toHaveBeenCalled();
  });
  it('verweigert fremde oder fehlende Inventur', async () => {
    m.findOne.mockReset().mockResolvedValue(null);
    expect((await aufruf()).status).toBe(404);
    expect(m.deleteOne).not.toHaveBeenCalled();
  });
  it('verweigert fehlende Berechtigung', async () => {
    m.permission.mockReturnValue(new Response(null, { status: 403 }));
    expect((await aufruf()).status).toBe(403);
    expect(m.withTransaction).not.toHaveBeenCalled();
  });
  it('meldet konkurrierende Änderung', async () => {
    m.deleteOne.mockResolvedValue({ deletedCount: 0 });
    expect((await aufruf()).status).toBe(409);
    expect(m.deleteMany).not.toHaveBeenCalled();
  });
  it('meldet Fehler beim Löschen der Positionen', async () => {
    m.deleteMany.mockRejectedValue(new Error('DB'));
    expect((await aufruf()).status).toBe(500);
    expect(m.endSession).toHaveBeenCalled();
  });
});
