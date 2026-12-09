import { describe, it, expect, vi } from 'vitest';
import type { Db, ClientSession } from 'mongodb';
import { validierePreisAusfuehrung } from '../../src/lib/server/vereinskleider-preiskorrektur';
import { preisAuftragIdentitaet, reservierePreisAuftrag } from '../../src/lib/server/vereinskleider-preiskorrektur-auftrag';

const auftrag = validierePreisAusfuehrung('a', { artikelId: 'a'.repeat(24), bisher: 85, neu: 75,
  grund: 'Preis', fingerabdruck: 'a'.repeat(64), auftragId: '12345678-1234-4123-8123-123456789abc', ausgeschlossen: [] });
const setup = () => {
  const findOne = vi.fn().mockResolvedValue(null), insertOne = vi.fn().mockResolvedValue({});
  const db = { collection: vi.fn().mockReturnValue({ findOne, insertOne }) } as unknown as Db;
  const session = {} as ClientSession;
  return { db, session, findOne, insertOne };
};
describe('Persistente Korrekturaufträge', () => {
  it('trennt Vereine und bindet die Anfrage an die ID', () => {
    expect(preisAuftragIdentitaet('a', auftrag)._id).not.toBe(preisAuftragIdentitaet('b', auftrag)._id);
    expect(preisAuftragIdentitaet('a', auftrag).anfrageHash).not.toBe(
      preisAuftragIdentitaet('a', { ...auftrag, ausgeschlossen: ['b'.repeat(24)] }).anfrageHash);
    expect(() => preisAuftragIdentitaet('', auftrag)).toThrow();
  });
  it('reserviert mit derselben Transaktionssession', async () => {
    const s = setup();
    const r = await reservierePreisAuftrag(s.db, s.session, 'a', auftrag, auftrag.fingerabdruck);
    expect(r.wiederholung).toBe(false);
    expect(s.insertOne).toHaveBeenCalledWith(expect.objectContaining({ status: 'vorbereitet', vereinId: 'a' }), { session: s.session });
    expect(s.findOne).toHaveBeenCalledWith(expect.objectContaining({ vereinId: 'a' }), { session: s.session });
  });
  it('verwirft eine veraltete Vorschau ohne Schreibzugriff', async () => {
    const s = setup();
    await expect(reservierePreisAuftrag(s.db, s.session, 'a', auftrag, 'b'.repeat(64))).rejects.toThrow('veraltet');
    expect(s.insertOne).not.toHaveBeenCalled();
  });
  it('liefert bei Wiederholung den vorhandenen Auftrag', async () => {
    const s = setup();
    const vorhanden = { ...preisAuftragIdentitaet('a', auftrag), status: 'vorbereitet' };
    s.findOne.mockResolvedValue(vorhanden);
    expect(await reservierePreisAuftrag(s.db, s.session, 'a', auftrag, 'b'.repeat(64)))
      .toEqual({ wiederholung: true, auftrag: vorhanden });
    expect(s.insertOne).not.toHaveBeenCalled();
  });
  it('verwirft eine anderweitig verwendete ID', async () => {
    const s = setup();
    s.findOne.mockResolvedValue({ anfrageHash: 'anders' });
    await expect(reservierePreisAuftrag(s.db, s.session, 'a', auftrag, auftrag.fingerabdruck)).rejects.toThrow('anderweitig');
    expect(s.insertOne).not.toHaveBeenCalled();
  });
  it('propagiert konkurrierende Insert-Konflikte statt Erfolg vorzutäuschen', async () => {
    const s = setup();
    s.insertOne.mockRejectedValue(new Error('duplicate key'));
    await expect(reservierePreisAuftrag(s.db, s.session, 'a', auftrag, auftrag.fingerabdruck)).rejects.toThrow('duplicate key');
  });
});
