import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Binary, ObjectId } from 'mongodb';

const m = vi.hoisted(() => ({
  collection: vi.fn(), findOne: vi.fn(), updateOne: vi.fn(), insertOne: vi.fn(),
  permission: vi.fn(), druckdaten: vi.fn(), pdf: vi.fn(), withSession: vi.fn(), withTransaction: vi.fn()
}));
vi.mock('../../src/lib/server/mongodb', () => ({ db: { collection: m.collection }, client: { withSession: m.withSession } }));
vi.mock('../../src/lib/server/berechtigungen', () => ({ pruefeBerechtigung: m.permission }));
vi.mock('../../src/lib/server/kleiderbestellformular-druckdaten', () => ({ ladeDruckdaten: m.druckdaten }));
vi.mock('../../src/lib/server/kleiderbestellformular-pdf', () => ({ erstelleBestellformularPdf: m.pdf }));

import { POST } from '../../src/routes/api/vereinskleider/bestellformulare/[id]/pdf/+server';

const id = new ObjectId();
const vereinId = String(new ObjectId());
const session = { withTransaction: m.withTransaction };
const event = (body: unknown = { revision: 1 }) => ({
  locals: { benutzer: { id: 'test', vereinId, rolle: 'admin' } },
  params: { id: String(id) },
  request: new Request('http://localhost/', { method: 'POST', body: JSON.stringify(body) })
}) as unknown as Parameters<typeof POST>[0];

beforeEach(() => {
  vi.resetAllMocks();
  m.permission.mockReturnValue(null);
  m.collection.mockImplementation((name: string) => name === 'vereinskleider_bestellformulare'
    ? { findOne: m.findOne, updateOne: m.updateOne } : { insertOne: m.insertOne });
  m.findOne.mockResolvedValue({ revision: 1, archiviert: false });
  m.druckdaten.mockResolvedValue({});
  m.pdf.mockResolvedValue(new Uint8Array([1, 2, 3]));
  m.withSession.mockImplementation(async (fn: (s: typeof session) => Promise<unknown>) => fn(session));
  m.withTransaction.mockImplementation(async (fn: () => Promise<unknown>) => fn());
  m.updateOne.mockResolvedValue({ matchedCount: 1 });
  m.insertOne.mockResolvedValue({});
});

describe('Formularstand-Transaktion', () => {
  it('prüft Berechtigung und Revision vor der PDF-Aufbereitung', async () => {
    m.permission.mockReturnValueOnce(new Response(null, { status: 403 }));
    expect((await POST(event())).status).toBe(403);
    expect(m.collection).not.toHaveBeenCalled();
    await expect(POST(event({ revision: 2 }))).rejects.toMatchObject({ status: 409 });
    expect(m.pdf).not.toHaveBeenCalled();
    expect(m.withSession).not.toHaveBeenCalled();
  });

  it('schreibt interne Standmarkierung und PDF in derselben Sitzung', async () => {
    const response = await POST(event());
    expect(response.status).toBe(201);
    const stand = await response.json();
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    expect(m.updateOne).toHaveBeenCalledWith(
      { _id: id, vereinId, revision: 1, archiviert: { $ne: true } },
      { $set: { letzterFormularstandId: stand.id } }, { session }
    );
    expect(m.insertOne).toHaveBeenCalledWith(expect.objectContaining({
      _id: new ObjectId(stand.id), vereinId, vorlageId: String(id), revision: 1, pdf: expect.any(Binary), erstelltVon: 'test'
    }), { session });
    expect(m.withTransaction).toHaveBeenCalledOnce();
    expect(m.updateOne.mock.invocationCallOrder[0]).toBeLessThan(m.insertOne.mock.invocationCallOrder[0]);
  });

  it('verwirft veraltete Vorlagen nach der PDF-Aufbereitung ohne Insert', async () => {
    m.updateOne.mockResolvedValueOnce({ matchedCount: 0 });
    await expect(POST(event())).rejects.toMatchObject({ status: 409 });
    expect(m.pdf).toHaveBeenCalledOnce();
    expect(m.insertOne).not.toHaveBeenCalled();
  });

  it('meldet Transaktionsfehler generisch und nicht als Erfolg', async () => {
    m.insertOne.mockRejectedValueOnce(new Error('interne Datenbankdetails'));
    await expect(POST(event())).rejects.toMatchObject({ status: 500, body: { message: 'Formularstand konnte nicht gespeichert werden.' } });
    expect(m.updateOne).toHaveBeenCalledOnce();
  });

  it('beginnt keine Transaktion für zu grosse PDF-Dateien', async () => {
    m.pdf.mockResolvedValueOnce(new Uint8Array(10 * 1024 * 1024 + 1));
    await expect(POST(event())).rejects.toMatchObject({ status: 413 });
    expect(m.withSession).not.toHaveBeenCalled();
  });
});
