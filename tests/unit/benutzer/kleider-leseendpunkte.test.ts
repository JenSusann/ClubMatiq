import { describe, it, expect, vi, beforeEach } from 'vitest';
const mocks = vi.hoisted(() => ({
  collection: vi.fn(), find: vi.fn(), project: vi.fn(), sort: vi.fn(), toArray: vi.fn(), uebersicht: vi.fn()
}));
vi.mock('../../../src/lib/server/mongodb', () => ({ db: { collection: mocks.collection } }));
vi.mock('../../../src/lib/server/bestellbedarf-uebersicht', () => ({ ladeUebersicht: mocks.uebersicht }));
import { GET as artikel } from '../../../src/routes/api/vereinskleider/preiskorrekturen/artikel/+server';
import { GET as groessen } from '../../../src/routes/api/vereinskleider/preiskorrekturen/groessen/+server';
import { GET as preise } from '../../../src/routes/api/vereinskleider/preiskorrekturen/preise/+server';
import { GET as bedarf } from '../../../src/routes/api/vereinskleider/bestellbedarf/+server';
import { GET as lieferanten } from '../../../src/routes/api/vereinskleider/bestellbedarf/lieferanten/+server';
import type { Berechtigung } from '../../../src/lib/server/berechtigungen';
const event = (rechte?: Berechtigung[]) => ({ locals: { benutzer: rechte === undefined ? null : { rolle: 'mitglied', vereinId: 'verein-a', profilrechte: rechte } } });
beforeEach(() => {
  vi.resetAllMocks();
  mocks.collection.mockReturnValue({ find: mocks.find });
  mocks.find.mockReturnValue({ project: mocks.project });
  mocks.project.mockReturnValue({ toArray: mocks.toArray, sort: mocks.sort });
  mocks.sort.mockReturnValue({ toArray: mocks.toArray });
  mocks.toArray.mockResolvedValue([{ _id: 'id-a', name: 'Test', bezeichnung: 'M', intern: 'geheim', einzelwert: 42, druckkosten: 12 }]);
  mocks.uebersicht.mockResolvedValue({ bedarf: [{ offen: 2 }], sammelbestellungen: [{ geheim: true }] });
});
describe('Granulare Vereinskleider-Leseendpunkte', () => {
  for (const [handler, collection, projection] of [
    [artikel, 'artikel', { name: 1, hatGroessen: 1, istVereinskleidung: 1 }],
    [groessen, 'groessen', { bezeichnung: 1 }],
    [preise, 'vereinskleider_preise', { artikelId: 1, groesseId: 1, preistyp: 1, verkaufspreis: 1, preisOffen: 1 }]
  ] as const) {
    it(collection + ': verweigert anonymen und fachfremden Zugriff', async () => {
      expect((await handler(event() as never)).status).toBe(401);
      expect((await handler(event(['kleiderbestellbedarf:lesen']) as never)).status).toBe(403);
      expect(mocks.collection).not.toHaveBeenCalled();
    });
    it(collection + ': liest nur projizierte Daten des Sitzungsvereins', async () => {
      const r = await handler(event(['preiskorrekturen:verwalten']) as never);
      expect(r.status).toBe(200);
      expect(mocks.collection).toHaveBeenCalledWith(collection);
      expect(mocks.find).toHaveBeenCalledWith(collection === 'artikel' ? { vereinId: 'verein-a', istVereinskleidung: true } : { vereinId: 'verein-a' });
      expect(mocks.project).toHaveBeenCalledWith(projection);
      expect(r.headers.get('Cache-Control')).toBe('no-store');
      const [d] = await r.json();
      expect(d).not.toHaveProperty('intern');
      expect(d).not.toHaveProperty('einzelwert');
      expect(d).not.toHaveProperty('druckkosten');
    });
    it(collection + ': verbirgt interne Fehler', async () => {
      const log=vi.spyOn(console,'error').mockImplementation(()=>{});
      try {
        mocks.toArray.mockRejectedValueOnce(new Error('interne DB-Information'));
        const r=await handler(event(['preiskorrekturen:verwalten']) as never);
        expect(r.status).toBe(500);
        expect(await r.text()).not.toContain('interne DB-Information');
        expect(log.mock.calls[0]).toHaveLength(1);
      } finally { log.mockRestore(); }
    });
  }
  it('Bestellbedarf: verweigert fremde Rechte und liefert keine Bestelldokumente', async () => {
    expect((await bedarf(event() as never)).status).toBe(401);
    expect((await bedarf(event(['preiskorrekturen:verwalten']) as never)).status).toBe(403);
    expect(mocks.uebersicht).not.toHaveBeenCalled();
    const r = await bedarf(event(['kleiderbestellbedarf:lesen']) as never);
    expect(await r.json()).toEqual({ bedarf: [{ offen: 2 }], groessen: [{ _id: 'id-a', bezeichnung: 'M' }], kategorien: [{ _id: 'id-a', name: 'Test' }] });
    expect(mocks.uebersicht).toHaveBeenCalledWith('verein-a');
    expect(mocks.find).toHaveBeenCalledWith({ vereinId: 'verein-a' });
  });
  it('Lieferantenauswahl verlangt beide Rechte und liefert nur Namen', async () => {
    expect((await lieferanten(event() as never)).status).toBe(401);
    expect((await lieferanten(event(['kleiderbestellbedarf:lesen']) as never)).status).toBe(403);
    expect((await lieferanten(event(['kleiderlieferantenbestellungen:verwalten']) as never)).status).toBe(403);
    expect(mocks.collection).not.toHaveBeenCalled();
    const r = await lieferanten(event(['kleiderbestellbedarf:lesen','kleiderlieferantenbestellungen:verwalten']) as never);
    expect(await r.json()).toEqual([{ _id: 'id-a', name: 'Test' }]);
    expect(mocks.find).toHaveBeenCalledWith({ vereinId: 'verein-a' });
    expect(mocks.project).toHaveBeenCalledWith({ name: 1 });
    expect(r.headers.get('Cache-Control')).toBe('private, no-store');
  });
  it('verbirgt Fehler in Bedarf und Lieferantenauswahl', async () => {
    const log=vi.spyOn(console,'error').mockImplementation(()=>{});
    try {
      mocks.uebersicht.mockRejectedValueOnce(new Error('interne Information'));
      const b=await bedarf(event(['kleiderbestellbedarf:lesen']) as never);
      expect(b.status).toBe(500); expect(await b.text()).not.toContain('interne Information');
      mocks.toArray.mockRejectedValueOnce(new Error('interne Information'));
      const l=await lieferanten(event(['kleiderbestellbedarf:lesen','kleiderlieferantenbestellungen:verwalten']) as never);
      expect(l.status).toBe(500); expect(await l.text()).not.toContain('interne Information');
    } finally { log.mockRestore(); }
  });
});

import { GET as mitgliederRiegen } from '../../../src/routes/api/mitglieder/riegen/+server';
import { GET as rabattAuswahl } from '../../../src/routes/api/rabatte/auswahl/+server';
describe('Stammdaten Auswahlschnittstellen', () => {
  it('Mitglieder-Riegen: Authentifizierung und isoliertes Leserecht', async () => {
    expect((await mitgliederRiegen(event() as never)).status).toBe(401);
    expect((await mitgliederRiegen(event(['rabatte:lesen']) as never)).status).toBe(403);
    expect(mocks.collection).not.toHaveBeenCalled();
  });
  it('Mitglieder-Riegen: nur Name und Aktivstatus des eigenen Vereins', async () => {
    mocks.toArray.mockResolvedValue([{ _id: 'r1', name: 'TI', aktiv: true, intern: 'geheim' }]);
    const r = await mitgliederRiegen(event(['mitglieder:lesen']) as never);
    expect(await r.json()).toEqual([{ name: 'TI', aktiv: true }]);
    expect(mocks.collection).toHaveBeenCalledWith('riegen');
    expect(mocks.find).toHaveBeenCalledWith({ vereinId: 'verein-a' });
    expect(mocks.project).toHaveBeenCalledWith({ name: 1, aktiv: 1 });
    expect(r.headers.get('Cache-Control')).toBe('no-store');
  });
  const auswahlEvent = (typ: string, rechte?: Berechtigung[]) => ({ ...event(rechte), url: new URL('https://example.test/?typ=' + encodeURIComponent(typ)) });
  it('Rabattauswahl: verweigert anonymen und fachfremden Zugriff', async () => {
    expect((await rabattAuswahl(auswahlEvent('artikel') as never)).status).toBe(401);
    expect((await rabattAuswahl(auswahlEvent('artikel', ['mitglieder:lesen']) as never)).status).toBe(403);
    expect(mocks.collection).not.toHaveBeenCalled();
  });
  it.each(['', 'benutzer', 'vereine', 'artikelvarianten'])('verweigert unerlaubten Auswahltyp %s', async typ => {
    expect((await rabattAuswahl(auswahlEvent(typ, ['rabatte:lesen']) as never)).status).toBe(400);
    expect(mocks.collection).not.toHaveBeenCalled();
  });
  it.each(['artikel', 'kategorien', 'riegen'])('liefert minimale Auswahldaten für %s', async typ => {
    mocks.toArray.mockResolvedValue([{ _id: 'a1', name: 'Test', aktiv: true, einzelwert: 100, intern: 'geheim' }]);
    const r = await rabattAuswahl(auswahlEvent(typ, ['rabatte:lesen']) as never);
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual([{ _id: 'a1', name: 'Test', ...(typ === 'riegen' ? { aktiv: true } : {}) }]);
    expect(mocks.collection).toHaveBeenCalledWith(typ);
    expect(mocks.find).toHaveBeenCalledWith({ vereinId: 'verein-a' });
    expect(mocks.project).toHaveBeenCalledWith({ name: 1, ...(typ === 'riegen' ? { aktiv: 1 } : {}) });
    expect(r.headers.get('Cache-Control')).toBe('no-store');
  });
});
