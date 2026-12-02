import { beforeEach, describe, expect, it, vi } from 'vitest';
const m = vi.hoisted(() => ({
  permission: vi.fn(), findOne: vi.fn(), updateOne: vi.fn(), saleUpdate: vi.fn(),
  credits: vi.fn(), insert: vi.fn(), end: vi.fn()
}));
vi.mock('../../src/lib/server/berechtigungen', () => ({ pruefeBerechtigung: m.permission }));
vi.mock('../../src/lib/server/mongodb', () => ({
  client: { startSession: () => ({ withTransaction: (fn: () => unknown) => fn(), endSession: m.end }) },
  db: { collection: (name: string) => name === 'vereinskleider_rechnungen'
    ? { findOne: m.findOne, updateOne: m.updateOne }
    : name === 'vereinskleider_verkaeufe' ? { updateOne: m.saleUpdate }
    : { find: () => ({ toArray: m.credits }), insertOne: m.insert } }
}));
import { POST as rabattHandler } from '../../src/routes/api/vereinskleider/verrechnung/[id]/rabattkorrektur/+server';
import { POST as zahlungHandler } from '../../src/routes/api/vereinskleider/verrechnung/[id]/zahlungskorrektur/+server';
const id = '123456789012345678901234';
const uuid = '12345678-1234-1234-1234-123456789012';
const original = { betrag: 226, zahlungsart: 'twint', datum: '2026-12-01T12:00:00Z' };
const basis = { betrag: 136, grund: 'Pilotkorrektur', korrekturId: uuid };
const ersatz = { ...basis, betrag: 90, index: 0, original, datum: '2026-12-01', zahlungsart: 'twint' };
const event = (body: unknown, rechnungId = id) => ({
  locals: { benutzer: { vereinId: 'verein', id: 'admin' } }, params: { id: rechnungId },
  request: new Request('http://localhost', { method: 'POST', body: JSON.stringify(body) })
}) as unknown as Parameters<typeof rabattHandler>[0];
const rabatt = (e: ReturnType<typeof event>) => rabattHandler(e);
const zahlung = (e: ReturnType<typeof event>) => zahlungHandler({
  ...e, route: { id: '/api/vereinskleider/verrechnung/[id]/zahlungskorrektur' }
});
const rechnung = () => ({ verkaufId: id, rechnungsnummer: '2026-1', status: 'bezahlt',
  gesamtbetrag: 226, bezahltBetrag: 226, positionen: [{ positionsbetrag: 226 }], zahlungen: [original] });
beforeEach(() => {
  vi.resetAllMocks(); m.permission.mockReturnValue(null); m.findOne.mockResolvedValue(rechnung());
  m.updateOne.mockResolvedValue({ modifiedCount: 1 }); m.saleUpdate.mockResolvedValue({ matchedCount: 1 });
  m.credits.mockResolvedValue([]); m.insert.mockResolvedValue({});
});
describe('Korrektur-API', () => {
  it.each([rabatt, zahlung])('verweigert fehlende Berechtigung', async handler => {
    m.permission.mockReturnValue(new Response(null, { status: 403 }));
    expect((await handler(event(basis))).status).toBe(403);
  });
  it.each([rabatt, zahlung])('verwirft ungültige ID', async handler => {
    expect((await handler(event(basis, 'falsch'))).status).toBe(400);
  });
  it.each([rabatt, zahlung])('verwirft ungültigen Betrag', async handler => {
    expect((await handler(event({ ...ersatz, betrag: -1 }))).status).toBe(400);
  });
  it('erstellt Rabattkorrektur ohne Änderung des Originalbetrags', async () => {
    const response = await rabatt(event(basis));
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ nettoBetrag: 90, rueckerstattungOffen: 136 });
    expect(m.insert).toHaveBeenCalledWith(expect.objectContaining({ typ: 'rabattkorrektur', betrag: 136, positionsKorrekturen: [13600] }), expect.anything());
    expect(m.updateOne.mock.calls[0][1].$set).not.toHaveProperty('gesamtbetrag');
  });
  it('korrigiert Zahlung nach Rabatt', async () => {
    m.findOne.mockResolvedValue({ ...rechnung(), gutgeschriebenBetrag: 136 });
    m.credits.mockResolvedValue([{ betrag: 136 }]);
    const response = await zahlung(event(ersatz));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ bezahltBetrag: 90, offenerBetrag: 0, rueckerstattungOffen: 0 });
    expect(m.updateOne.mock.calls[0][1].$set.zahlungen).toEqual([expect.objectContaining({ betrag: 226, korrigiert: true }), expect.objectContaining({ betrag: 90 })]);
  });
  it.each([rabatt, zahlung])('verwirft fehlende Rechnung', async handler => {
    m.findOne.mockResolvedValue(null);
    expect((await handler(event(ersatz))).status).toBe(404);
  });
  it.each([rabatt, zahlung])('verwirft stornierte Rechnung', async handler => {
    m.findOne.mockResolvedValue({ ...rechnung(), status: 'storniert' });
    expect((await handler(event(ersatz))).status).toBe(409);
  });
  it('verwirft überhöhten Rabatt', async () => expect((await rabatt(event({ ...basis, betrag: 227 }))).status).toBe(409));
  it('verwirft überhöhte Zahlung', async () => expect((await zahlung(event({ ...ersatz, betrag: 227 }))).status).toBe(409));
  it('verwirft bereits korrigierte Zahlung', async () => {
    m.findOne.mockResolvedValue({ ...rechnung(), zahlungen: [{ ...original, korrigiert: true }] });
    expect((await zahlung(event(ersatz))).status).toBe(409);
  });
  it('verwirft doppelte Rabattkorrektur', async () => {
    m.credits.mockResolvedValue([{ korrekturId: uuid }]);
    expect((await rabatt(event(basis))).status).toBe(409);
  });
  it('verwirft doppelte Zahlungskorrektur', async () => {
    m.findOne.mockResolvedValue({ ...rechnung(), zahlungskorrekturen: [{ korrekturId: uuid }] });
    expect((await zahlung(event(ersatz))).status).toBe(409);
  });
});

describe('Korrektur-API Grenzfälle', () => {
  it.each([{ betrag: 0 }, { korrekturId: 'falsch' }, { grund: '' }])('Rabatt: ungültige Eingabe %j', async patch => {
    expect((await rabatt(event({ ...basis, ...patch }))).status).toBe(400);
  });
  it.each([{ index: -1 }, { korrekturId: 'falsch' }, { original: null }, { zahlungsart: 'unbekannt' }, { datum: 'falsch' }, { datum: '2026-02-30' }])('Zahlung: ungültige Eingabe %j', async patch => {
    expect((await zahlung(event({ ...ersatz, ...patch }))).status).toBe(400);
  });
  it.each([{ verkaufId: null }, { positionen: [] }, { rabattTotal: 10 }, { positionen: [{ positionsbetrag: 225 }] },
    { positionsRabatte: [{ regelRabattRappen: -1, manuellerRabattRappen: 0 }] },
    { gutgeschriebenBetrag: 1 }, { bezahltBetrag: 227 }])('Rabatt: inkonsistente Rechnung %j', async patch => {
    m.findOne.mockResolvedValue({ ...rechnung(), ...patch });
    expect((await rabatt(event(basis))).status).toBe(409);
  });
  it('Rabatt: fehlender Verkauf', async () => {
    m.saleUpdate.mockResolvedValue({ matchedCount: 0 });
    expect((await rabatt(event(basis))).status).toBe(409);
  });
  it('Rabatt: zweite Korrektur', async () => {
    m.findOne.mockResolvedValue({ ...rechnung(), gutgeschriebenBetrag: 10 });
    m.credits.mockResolvedValue([{ typ: 'rabattkorrektur', betrag: 10, positionsKorrekturen: [1000] }]);
    expect((await rabatt(event(basis))).status).toBe(201);
    expect(m.insert).toHaveBeenCalledWith(expect.objectContaining({ nettoVorher: 216, nettoNachher: 80 }), expect.anything());
  });
  it.each([{ typ: 'retoure' }, { typ: 'rabattkorrektur', positionsKorrekturen: [999] },
    { typ: 'rabattkorrektur', positionsKorrekturen: [-1] }])('Rabatt: unklare Gutschrift %j', async patch => {
    m.findOne.mockResolvedValue({ ...rechnung(), gutgeschriebenBetrag: 10 });
    m.credits.mockResolvedValue([{ betrag: 10, ...patch }]);
    expect((await rabatt(event(basis))).status).toBe(409);
  });
  it.each([{ zahlungskorrekturen: {} }, { zahlungen: null }, { bezahltBetrag: 225 },
    { zahlungen: [{ ...original, betrag: 0 }] }])('Zahlung: inkonsistente Historie %j', async patch => {
    m.findOne.mockResolvedValue({ ...rechnung(), ...patch });
    expect((await zahlung(event(ersatz))).status).toBe(409);
  });
  it.each([{ betrag: 225 }, { zahlungsart: 'bar' }, { zahlungId: 'abweichend' }, { datum: '2026-11-30' }])('Zahlung: veraltete Referenz %j', async patch => {
    expect((await zahlung(event({ ...ersatz, original: { ...original, ...patch } }))).status).toBe(409);
  });
  it('Zahlung: reine Gegenbuchung', async () => {
    const response = await zahlung(event({ ...ersatz, betrag: 0 }));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ bezahltBetrag: 0, offenerBetrag: 226 });
  });
  it('Zahlung: bereits ausgezahlte Rückerstattung schützen', async () => {
    m.findOne.mockResolvedValue({ ...rechnung(), gutgeschriebenBetrag: 136 });
    m.credits.mockResolvedValue([{ betrag: 136, rueckerstattetBetrag: 10 }]);
    expect((await zahlung(event(ersatz))).status).toBe(409);
  });
  it.each([rabatt, zahlung])('Schreibkonflikt', async handler => {
    m.updateOne.mockResolvedValue({ modifiedCount: 0 });
    expect((await handler(event(ersatz))).status).toBe(409);
  });
  it.each([rabatt, zahlung])('Datenbankfehler', async handler => {
    m.findOne.mockRejectedValue(new Error('DB'));
    expect((await handler(event(ersatz))).status).toBe(500);
    expect(m.end).toHaveBeenCalled();
  });
  it.each([rabatt, zahlung])('Ungültiges JSON', async handler => {
    const e = { ...event(basis), request: new Request('http://localhost', { method: 'POST', body: '{' }) };
    expect((await handler(e)).status).toBe(400);
  });
});

describe('Rabatt nach bestehender Warenkorrektur', () => {
  const artikelId = '123456789012345678901235';
  const positionen = [{ positionsIndex: 4, artikelId, groesseId: 'M', menge: 3, positionsbetrag: 226 }];
  const gutschrift = { positionsIndex: 4, artikelId, groesseId: 'M', menge: 1, betrag: 36 };
  beforeEach(() => {
    m.findOne.mockResolvedValue({ ...rechnung(), positionen, gutgeschriebenBetrag: 36 });
    m.credits.mockResolvedValue([gutschrift]);
  });
  it('berücksichtigt bestehende Retoure auf Teilrechnung', async () => {
    expect((await rabatt(event(basis))).status).toBe(201);
    expect(m.insert).toHaveBeenCalledWith(expect.objectContaining({ nettoVorher: 190, nettoNachher: 54, positionsKorrekturen: [13600] }), expect.anything());
  });
  it.each([{ positionsIndex: 0 }, { artikelId: 'anderer' }, { groesseId: 'L' }, { positionsIndex: undefined }])('verwirft unpassende Referenz %j', async patch => {
    m.credits.mockResolvedValue([{ ...gutschrift, ...patch }]);
    expect((await rabatt(event(basis))).status).toBe(409);
  });
  it.each([undefined, 0, -1, 1.5, 4])('verwirft ungültige Warenkorrekturmenge %s', async menge => {
    m.credits.mockResolvedValue([{ ...gutschrift, menge }]);
    expect((await rabatt(event(basis))).status).toBe(409);
    expect(m.insert).not.toHaveBeenCalled();
  });
  it('verwirft mehrdeutige Zuordnung', async () => {
    m.findOne.mockResolvedValue({ ...rechnung(), gutgeschriebenBetrag: 36, positionen: [{ ...positionen[0], positionsbetrag: 113 }, { ...positionen[0], positionsbetrag: 113 }] });
    expect((await rabatt(event(basis))).status).toBe(409);
  });
});
