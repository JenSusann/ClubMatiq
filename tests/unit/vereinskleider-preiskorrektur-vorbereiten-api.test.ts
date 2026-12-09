import { beforeEach, describe, expect, it, vi } from 'vitest';
const m = vi.hoisted(() => ({ permission: vi.fn(), validate: vi.fn(), prepare: vi.fn(), start: vi.fn(), transaction: vi.fn(), end: vi.fn() }));
vi.mock('../../src/lib/server/berechtigungen', () => ({ pruefeBerechtigung: m.permission }));
vi.mock('../../src/lib/server/mongodb', () => ({ db: {}, client: { startSession: m.start } }));
vi.mock('../../src/lib/server/vereinskleider-preiskorrektur', () => ({ validierePreisAusfuehrung: m.validate }));
vi.mock('../../src/lib/server/vereinskleider-preiskorrektur-auftrag', () => ({ vorbereitePreisAuftrag: m.prepare }));
import { POST } from '../../src/routes/api/vereinskleider/preiskorrekturen/vorbereiten/+server';
const session = { withTransaction: m.transaction, endSession: m.end };
const input = { auftragId: 'a' };
const event = () => ({
  locals: { benutzer: { vereinId: 'verein-a', id: 'admin' } },
  request: new Request('http://localhost', { method: 'POST', body: JSON.stringify(input) })
}) as unknown as Parameters<typeof POST>[0];
const plan = { totalRappen: 900, offen: [{ verkaufId: 'v' }], gutschriften: [] as { verkaufId: string }[] };
beforeEach(() => {
  vi.resetAllMocks();
  m.permission.mockReturnValue(null);
  m.validate.mockReturnValue(input);
  m.start.mockReturnValue(session);
  m.transaction.mockImplementation(async (fn: () => Promise<unknown>) => fn());
  m.prepare.mockResolvedValue({ wiederholung: false, auftrag: { status: 'vorbereitet', plan } });
});
describe('Preisauftrag vorbereiten API', () => {
  it('verweigert fehlende Berechtigung', async () => {
    m.permission.mockReturnValue(new Response(null, { status: 403 }));
    expect((await POST(event())).status).toBe(403);
    expect(m.start).not.toHaveBeenCalled();
  });
  it('verwirft ungültige Eingaben', async () => {
    m.validate.mockImplementation(() => { throw new Error('ungültig'); });
    expect((await POST(event())).status).toBe(400);
    expect(m.start).not.toHaveBeenCalled();
  });
  it('liefert neuen buchbaren Plan und verwendet Sitzungsverein', async () => {
    const r = await POST(event());
    expect(r.status).toBe(201);
    expect(await r.json()).toMatchObject({ ausfuehrbar: true, teilweiseVerrechnet: false, totalRappen: 900 });
    expect(m.validate).toHaveBeenCalledWith('verein-a', input);
    expect(m.prepare).toHaveBeenCalledWith(expect.anything(), session, 'verein-a', input);
    expect(m.end).toHaveBeenCalledOnce();
  });
  it.each([
    { status: 'gebucht', plan },
    { status: 'vorbereitet', plan: undefined },
    { status: 'vorbereitet', plan: { ...plan, offen: [] } }
  ])('sperrt nicht buchbaren Auftrag %j', async auftrag => {
    m.prepare.mockResolvedValue({ wiederholung: true, auftrag });
    const r = await POST(event());
    expect(r.status).toBe(200);
    expect(await r.json()).toMatchObject({ ausfuehrbar: false, wiederholung: true });
  });
  it('erlaubt vorbereitete gemischte Buchungen', async () => {
    m.prepare.mockResolvedValue({ wiederholung: true, auftrag: { status: 'vorbereitet',
      plan: { ...plan, gutschriften: [{ verkaufId: 'v' }] } } });
    expect(await (await POST(event())).json()).toMatchObject({ ausfuehrbar: true, teilweiseVerrechnet: true });
  });
  it('erlaubt getrennte offene und verrechnete Verkäufe', async () => {
    m.prepare.mockResolvedValue({ wiederholung: true, auftrag: { status: 'vorbereitet',
      plan: { ...plan, gutschriften: [{ verkaufId: 'anderer' }] } } });
    expect(await (await POST(event())).json()).toMatchObject({ ausfuehrbar: true, teilweiseVerrechnet: false });
  });
  it.each(['Vorschau ist veraltet.', 'Auftrags-ID bereits anderweitig verwendet.', 'Zu viele Verkäufe.'])
    ('meldet Konflikt %s', async message => {
      m.prepare.mockRejectedValue(new Error(message));
      expect((await POST(event())).status).toBe(409);
      expect(m.end).toHaveBeenCalledOnce();
    });
  it('meldet konkurrierenden Auftrag', async () => {
    m.prepare.mockRejectedValue({ code: 11000 });
    expect((await POST(event())).status).toBe(409);
  });
  it.each([new Error('intern'), null, { code: 1 }])('verbirgt interne Fehler %j', async error => {
    m.prepare.mockRejectedValue(error);
    expect((await POST(event())).status).toBe(500);
    expect(m.end).toHaveBeenCalledOnce();
  });
});
