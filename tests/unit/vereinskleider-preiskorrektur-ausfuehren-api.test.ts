import { beforeEach, describe, expect, it, vi } from 'vitest';
const m = vi.hoisted(() => ({ permission: vi.fn(), buchen: vi.fn(), start: vi.fn(), transaction: vi.fn(), end: vi.fn() }));
vi.mock('../../src/lib/server/berechtigungen', () => ({ pruefeBerechtigung: m.permission }));
vi.mock('../../src/lib/server/mongodb', () => ({ db: {}, client: { startSession: m.start } }));
vi.mock('../../src/lib/server/vereinskleider-preiskorrektur-auftrag', () => ({ bucheVorbereitetenPreisAuftrag: m.buchen }));
import { POST } from '../../src/routes/api/vereinskleider/preiskorrekturen/ausfuehren/+server';
const session = { withTransaction: m.transaction, endSession: m.end };
const event = (body: unknown) => ({
  locals: { benutzer: { vereinId: 'verein-a', id: 'admin' } },
  request: new Request('http://localhost', { method: 'POST', body: JSON.stringify(body) })
}) as unknown as Parameters<typeof POST>[0];
const body = { auftragId: 'auftrag-a', bestaetigt: true };
beforeEach(() => {
  vi.resetAllMocks();
  m.permission.mockReturnValue(null);
  m.start.mockReturnValue(session);
  m.transaction.mockImplementation(async (fn: () => Promise<unknown>) => fn());
  m.buchen.mockResolvedValue({ wiederholung: false, gutschriftIds: ['gs-a'] });
});
describe('Definitive Preisbuchungs-API', () => {
  it('verweigert fehlende Berechtigung vor Transaktionsbeginn', async () => {
    m.permission.mockReturnValue(new Response(null, { status: 403 }));
    expect((await POST(event(body))).status).toBe(403);
    expect(m.start).not.toHaveBeenCalled();
  });
  it.each([null, {}, { ...body, auftragId: 1 }, { ...body, auftragId: ' ' },
    { ...body, auftragId: 'a'.repeat(129) }, { ...body, bestaetigt: false }, { ...body, bestaetigt: 'true' }])
    ('verweigert ungültige Bestätigung %j', async input => {
      expect((await POST(event(input))).status).toBe(400);
      expect(m.start).not.toHaveBeenCalled();
    });
  it('bucht ausschliesslich für den angemeldeten Verein und Benutzer', async () => {
    const response = await POST(event({ ...body, vereinId: 'fremd', benutzerId: 'fremd' }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ auftragId: 'auftrag-a', status: 'gebucht', wiederholung: false, gutschriftIds: ['gs-a'] });
    expect(m.permission).toHaveBeenCalledWith(expect.anything(), 'preiskorrekturen:verwalten');
    expect(m.buchen).toHaveBeenCalledWith(expect.anything(), session, 'verein-a', 'auftrag-a', 'admin', true);
    expect(m.transaction).toHaveBeenCalledWith(expect.any(Function), { readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' } });
    expect(m.end).toHaveBeenCalledOnce();
  });
  it('liefert bei Wiederholung dieselben Gutschriften', async () => {
    m.buchen.mockResolvedValue({ wiederholung: true, gutschriftIds: ['gs-a'] });
    expect(await (await POST(event(body))).json()).toMatchObject({ wiederholung: true, gutschriftIds: ['gs-a'] });
  });
  it.each(['Vorschau ist veraltet.', 'Auftrag noch nicht buchbar.', 'Auftrag wurde geändert.',
    'Verkauf wurde geändert.', 'Teilweise verrechneter Verkauf benötigt weitere Prüfung.'])
    ('meldet Buchungskonflikt %s', async message => {
      m.buchen.mockRejectedValue(new Error(message));
      const response = await POST(event(body));
      expect(response.status).toBe(409);
      expect(await response.json()).toEqual({ fehler: message });
      expect(m.end).toHaveBeenCalledOnce();
    });
  it('meldet fehlenden Auftrag', async () => {
    m.buchen.mockRejectedValue(new Error('Auftrag fehlt.'));
    expect((await POST(event(body))).status).toBe(404);
    expect(m.end).toHaveBeenCalledOnce();
  });
  it.each([new Error('intern'), 'intern'])('verbirgt interne Fehler', async error => {
    m.buchen.mockRejectedValue(error);
    const response = await POST(event(body));
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ fehler: 'Auftrag konnte nicht gebucht werden.' });
    expect(m.end).toHaveBeenCalledOnce();
  });
});
