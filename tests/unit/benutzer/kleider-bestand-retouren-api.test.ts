import { describe, it, expect, vi, beforeEach } from 'vitest';
const mocks = vi.hoisted(() => ({ collection: vi.fn(), find: vi.fn(), project: vi.fn(), sort: vi.fn(), skip: vi.fn(), limit: vi.fn(), toArray: vi.fn(), countDocuments: vi.fn() }));
vi.mock('../../../src/lib/server/mongodb', () => ({ db: { collection: mocks.collection } }));
import { GET as benutzeruebersicht } from '../../../src/routes/api/benutzer/uebersicht/+server';
import { profilSeitenzugriff } from '../../../src/lib/server/rollenseiten';
import { profilSeiteSichtbar } from '../../../src/lib/rollenSichtbarkeit';
import { GET as verkaufsdaten } from '../../../src/routes/api/vereinskleider/verkauf/daten/+server';
import { GET as bestellungsdaten } from '../../../src/routes/api/vereinskleider/bestellungen/daten/+server';
import { GET as bestand } from '../../../src/routes/api/vereinskleider/bestand/+server';
import { GET as verkaeufe } from '../../../src/routes/api/vereinskleider/retouren/verkaeufe/+server';
import { GET as groessen } from '../../../src/routes/api/vereinskleider/retouren/groessen/+server';
import { rechteEnthalten, type Berechtigung } from '../../../src/lib/server/berechtigungen';
const event = (rechte?: Berechtigung[], query = '') => ({ url: new URL('http://localhost/?' + query), locals: { benutzer: rechte === undefined ? null : { rolle: 'mitglied', vereinId: 'verein-a', profilrechte: rechte } } }) as never;
beforeEach(() => {
  vi.resetAllMocks();
  const cursor = { project: mocks.project, sort: mocks.sort, skip: mocks.skip, limit: mocks.limit, toArray: mocks.toArray };
  mocks.collection.mockReturnValue({ find: mocks.find, countDocuments: mocks.countDocuments });
  for (const fn of [mocks.find, mocks.project, mocks.sort, mocks.skip, mocks.limit]) fn.mockReturnValue(cursor);
  mocks.toArray.mockResolvedValue([]);
  mocks.countDocuments.mockResolvedValue(0);
});
describe('Kleiderbestand und Retouren: isolierte APIs', () => {
  for (const [handler, recht] of [[bestand, 'kleiderbestand:lesen'], [verkaeufe, 'kleiderretouren:verwalten'], [groessen, 'kleiderretouren:verwalten']] as const) {
    it(recht + ': verweigert Zugriff vor Datenbankabfrage', async () => {
      expect((await handler(event())).status).toBe(401);
      expect((await handler(event(['finanzen:lesen']))).status).toBe(403);
      expect(mocks.collection).not.toHaveBeenCalled();
    });
  }
  it('Bestand: beschränkt alle Abfragen auf Verein und Kleidungsartikel', async () => {
    mocks.toArray.mockResolvedValueOnce([{ _id: 'a', name: 'Shirt', intern: 'geheim', einzelwert: 42 }])
      .mockResolvedValueOnce([{ _id: 'v', artikelId: 'a', menge: 2, einzelwert: 40, intern: 'geheim' }, { _id: 'f', artikelId: 'b' }])
      .mockResolvedValueOnce([{ _id: 'g', bezeichnung: 'M' }])
      .mockResolvedValueOnce([{ _id: 'p', artikelId: 'a', druckkosten: 12, intern: 'geheim' }, { _id: 'p2', artikelId: 'a', groesseId: 'g', verkaufspreis: 12 }]);
    const r = await bestand(event(['kleiderbestand:lesen']));
    const d = await r.json();
    expect(d.artikel[0].varianten).toEqual([{ _id: 'v', artikelId: 'a', menge: 2 }]);
    expect(d.preise[0]).toMatchObject({ groesseId: null, verkaufspreis: null });
    expect(d.artikel[0]).not.toHaveProperty('einzelwert');
    expect(d.preise[0]).not.toHaveProperty('druckkosten');
    expect(JSON.stringify(d)).not.toContain('geheim');
    expect(d.preise[1]).toMatchObject({ groesseId: 'g', verkaufspreis: 12 });
    expect(mocks.find).toHaveBeenCalledWith({ vereinId: 'verein-a', istVereinskleidung: true });
    expect(mocks.find).toHaveBeenCalledTimes(4);
    expect(mocks.find.mock.calls.every(([f]) => f.vereinId === 'verein-a')).toBe(true);
    expect(mocks.find).toHaveBeenCalledWith({ vereinId: 'verein-a', artikelId: { $in: ['a'] } });
    expect(r.headers.get('Cache-Control')).toBe('no-store');
  });
  it('Retouren: validiert Seitengrenzen vor Datenbankzugriff', async () => {
    for (const s of ['0','-1','1.5','10001','abc']) expect((await verkaeufe(event(['kleiderretouren:verwalten'], 'seite=' + s))).status).toBe(400);
    expect(mocks.collection).not.toHaveBeenCalled();
  });
  it('Retouren: paginiert projizierte Verkaufsdaten des eigenen Vereins', async () => {
    mocks.toArray.mockResolvedValue([{ _id: 'a', kaeufer: 'Test' }]);
    mocks.countDocuments.mockResolvedValue(101);
    const r = await verkaeufe(event(['kleiderretouren:verwalten'], 'seite=2'));
    expect(await r.json()).toEqual({ verkaeufe: [{ _id: 'a', kaeufer: 'Test' }], seiten: 2 });
    expect(mocks.find).toHaveBeenCalledWith({ vereinId: 'verein-a' });
    expect(mocks.countDocuments).toHaveBeenCalledWith({ vereinId: 'verein-a' });
    expect(mocks.skip).toHaveBeenCalledWith(100);
    expect(mocks.limit).toHaveBeenCalledWith(100);
    expect(mocks.project.mock.calls[0][0]).not.toHaveProperty('rechnungen');
    expect(r.headers.get('Cache-Control')).toBe('no-store');
  });
  it('Retouren: erlaubt nur benötigte Felder auch in geschachtelten Positionen', async () => {
    mocks.toArray.mockResolvedValue([{ _id: 'a', kaeufer: 'Test', endbetrag: 99, intern: 'geheim',
      positionen: [{ artikelname: 'Shirt', menge: 2, verkaufsart: 'bestellung', groesseId: 'g', einzelpreis: 49.5, intern: 'geheim' }],
      uebergaben: [{ positionsIndex: 0, menge: 1, benutzerId: 'intern' }],
      retouren: [{ positionsIndex: 0, menge: 1, gutschriftId: 'intern' }] }]);
    const r = await verkaeufe(event(['kleiderretouren:verwalten']));
    expect(await r.json()).toEqual({ verkaeufe: [{ _id: 'a', kaeufer: 'Test',
      positionen: [{ artikelname: 'Shirt', menge: 2, verkaufsart: 'bestellung', groesseId: 'g' }],
      uebergaben: [{ positionsIndex: 0, menge: 1 }], retouren: [{ positionsIndex: 0, menge: 1 }] }], seiten: 1 });
  });
  it('Retouren: Standardseite und leeres Ergebnis', async () => {
    expect(await (await verkaeufe(event(['kleiderretouren:verwalten']))).json()).toEqual({ verkaeufe: [], seiten: 1 });
    expect(mocks.skip).toHaveBeenCalledWith(0);
  });
  it('Retouren: Grössen ohne weitere Stammdaten', async () => {
    mocks.toArray.mockResolvedValue([{ _id: 'g', bezeichnung: 'M', intern: true }]);
    expect(await (await groessen(event(['kleiderretouren:verwalten']))).json()).toEqual([{ _id: 'g', bezeichnung: 'M' }]);
    expect(mocks.find).toHaveBeenCalledWith({ vereinId: 'verein-a' });
    expect(mocks.project).toHaveBeenCalledWith({ bezeichnung: 1 });
  });
  it('Einzelrechte erlauben weder Inventarbearbeitung noch allgemeine Finanzverwaltung', () => {
    for (const recht of ['kleiderbestand:lesen','kleiderretouren:verwalten'] as const) {
      expect(rechteEnthalten('mitglied', recht, [recht])).toBe(true);
      for (const fremd of ['inventar:bearbeiten','finanzen:lesen','finanzen:verwalten','verkauf:verwalten'] as const) expect(rechteEnthalten('mitglied', fremd, [recht])).toBe(false);
      expect(rechteEnthalten('admin', recht)).toBe(true);
      expect(rechteEnthalten('mitglied', recht)).toBe(false);
    }
  });
});

describe('Verkaufsdaten und Historienrechte', () => {
  it('verweigert Verkaufsdaten ohne Verkaufsrecht vor DB-Zugriff', async () => {
    expect((await verkaufsdaten(event())).status).toBe(401);
    expect((await verkaufsdaten(event(['kleiderhistorie:lesen']))).status).toBe(403);
    expect(mocks.collection).not.toHaveBeenCalled();
  });
  it('liefert ausschliesslich mandantenbezogene Verkaufsdaten mit normalisierten Preisen und Rabatten', async () => {
    mocks.toArray.mockResolvedValueOnce([{_id:'a', name:'Shirt', einzelwert:42, intern:'geheim'}])
      .mockResolvedValueOnce([{_id:'v',artikelId:'a',menge:2,einzelwert:40,intern:'geheim'},{_id:'x',artikelId:'b'}])
      .mockResolvedValueOnce([{_id:'g',bezeichnung:'M',intern:'geheim'}])
      .mockResolvedValueOnce([{artikelId:'a',preistyp:'variabel',druckkosten:13,intern:'geheim'},{artikelId:'a',groesseId:'g',preistyp:'fix',verkaufspreis:20},{artikelId:'a',preistyp:'variabel',verkaufspreis:15},{artikelId:'a',preistyp:'fix',verkaufspreis:null,preisOffen:true}])
      .mockResolvedValueOnce([{_id:'r',intern:'geheim'},{_id:'r2',artikelIds:['a'],kategorieIds:['k'],riegen:['TI']}])
      .mockResolvedValueOnce([{name:'TI',intern:'geheim'}]);
    const r = await verkaufsdaten(event(['kleiderverkauf:erfassen']));
    expect(r.status).toBe(200);
    const d = await r.json();
    expect(d.artikel[0].varianten).toEqual([{_id:'v',artikelId:'a',menge:2}]);
    expect(d.preise.map((p: {preisOffen:boolean})=>p.preisOffen)).toEqual([true,false,false,true]);
    expect(JSON.stringify(d)).not.toContain('geheim');
    expect(JSON.stringify(d)).not.toContain('einzelwert');
    expect(JSON.stringify(d)).not.toContain('druckkosten');
    expect(d.preise[0]).toMatchObject({groesseId:null,verkaufspreis:null});
    expect(d.rabatte[0]).toMatchObject({artikelIds:[],kategorieIds:[],riegen:[]});
    expect(d.rabatte[1]).toMatchObject({artikelIds:['a'],kategorieIds:['k'],riegen:['TI']});
    expect(mocks.find).toHaveBeenCalledTimes(6);
    expect(mocks.find.mock.calls.every(([f])=>f.vereinId==='verein-a')).toBe(true);
    expect(mocks.project.mock.calls.every(([p])=>!('einzelwert' in p)&&!('druckkosten' in p))).toBe(true);
    expect(r.headers.get('Cache-Control')).toBe('no-store');
  });
  it('trennt Historie und Verkauf von allgemeinen Verwaltungsrechten', () => {
    for (const recht of ['kleiderhistorie:lesen','kleiderverkauf:erfassen'] as const) {
      expect(rechteEnthalten('mitglied',recht,[recht])).toBe(true);
      expect(rechteEnthalten('admin',recht,[])).toBe(false);
      expect(rechteEnthalten('admin',recht)).toBe(true);
      expect(rechteEnthalten('mitglied',recht)).toBe(false);
      for (const fremd of ['finanzen:lesen','finanzen:verwalten','verkauf:verwalten','stammdaten:verwalten','inventar:bearbeiten'] as const) expect(rechteEnthalten('mitglied',fremd,[recht])).toBe(false);
    }
    expect(rechteEnthalten('mitglied','kleiderhistorie:lesen',['finanzen:lesen'])).toBe(true);
    expect(rechteEnthalten('mitglied','kleiderverkauf:erfassen',['verkauf:verwalten'])).toBe(true);
    expect(rechteEnthalten('mitglied','kleiderhistorie:lesen',['kleiderverkauf:erfassen'])).toBe(false);
  });
});

describe('Bestellungs-Auswahldaten', () => {
  it('verweigert anonyme und fachfremde Zugriffe sowie ungültige Auswahltypen', async () => {
    expect((await bestellungsdaten(event(undefined, 'typ=artikel'))).status).toBe(401);
    expect((await bestellungsdaten(event(['inventar:lesen'], 'typ=artikel'))).status).toBe(403);
    expect((await bestellungsdaten(event(['kleiderbestellungen:lesen'], 'typ=benutzer'))).status).toBe(400);
    expect(mocks.collection).not.toHaveBeenCalled();
  });
  it('liefert nur benötigte Artikel- und Variantenfelder', async () => {
    mocks.toArray.mockResolvedValueOnce([{ _id:'a', menge:2, hatGroessen:true, einzelwert:42, intern:'geheim' }])
      .mockResolvedValueOnce([{ _id:'v', artikelId:'a', groesseId:'g', menge:2, einzelwert:42, intern:'geheim' }]);
    const r = await bestellungsdaten(event(['kleiderbestellungen:lesen'], 'typ=artikel'));
    expect(await r.json()).toEqual([{ _id:'a', menge:2, hatGroessen:true, varianten:[{ _id:'v', artikelId:'a', groesseId:'g', menge:2 }] }]);
    expect(r.headers.get('Cache-Control')).toBe('no-store');
    expect(mocks.find).toHaveBeenCalledWith({ vereinId:'verein-a', istVereinskleidung:true });
    expect(mocks.find).toHaveBeenCalledWith({ vereinId:'verein-a', artikelId:{$in:['a']} });
  });
  it('erhält den Finanzlesezugriff und liefert nur Grössenfelder', async () => {
    mocks.toArray.mockResolvedValue([{_id:'g',bezeichnung:'M',sortierung:2,intern:'geheim'}]);
    const r = await bestellungsdaten(event(['finanzen:lesen'], 'typ=groessen'));
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual([{_id:'g',bezeichnung:'M',sortierung:2}]);
  });
  it.each([
    ['bestand', bestand, ['kleiderbestand:lesen'], ''],
    ['verkauf', verkaufsdaten, ['kleiderverkauf:erfassen'], ''],
    ['bestellungen', bestellungsdaten, ['kleiderbestellungen:lesen'], 'typ=artikel'],
    ['retouren', verkaeufe, ['kleiderretouren:verwalten'], ''],
    ['retourengroessen', groessen, ['kleiderretouren:verwalten'], '']
  ] as const)('verbirgt interne Fehler in %s', async (_name, handler, rechte, query) => {
    const log=vi.spyOn(console,'error').mockImplementation(()=>{});
    try {
      mocks.toArray.mockRejectedValueOnce(new Error('interne Datenbankinformation'));
      const r=await handler(event([...rechte],query));
      expect(r.status).toBe(500);
      expect(await r.text()).not.toContain('interne Datenbankinformation');
      expect(log.mock.calls[0]).toHaveLength(1);
    } finally { log.mockRestore(); }
  });
});

describe('Delegierte Benutzerübersicht', () => {
  it('verweigert anonymen und fachfremden Zugriff vor DB-Abfrage', async () => {
    expect((await benutzeruebersicht(event())).status).toBe(401);
    expect((await benutzeruebersicht(event(['finanzen:lesen']))).status).toBe(403);
    expect(mocks.collection).not.toHaveBeenCalled();
  });
  it('liefert nur freigegebene Felder des eigenen Vereins', async () => {
    mocks.toArray.mockResolvedValue([{_id:'u',vorname:'A',nachname:'B',email:'a@example.org',aktiv:true,passwortHash:'secret',rolle:'admin',rollenprofilId:'p',session:'secret'}]);
    const r = await benutzeruebersicht(event(['benutzer:lesen']));
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual([{id:'u',vorname:'A',nachname:'B',email:'a@example.org',aktiv:true,bearbeitbar:false}]);
    expect(mocks.find).toHaveBeenCalledWith({vereinId:'verein-a'});
    expect(mocks.project).toHaveBeenCalledWith({vorname:1,nachname:1,email:1,aktiv:1,rolle:1,rollenprofilId:1,rollenprofilIds:1});
    expect(r.headers.get('Cache-Control')).toBe('no-store');
  });
  it('trennt Leserecht von geschützter Administration', () => {
    expect(rechteEnthalten('admin','benutzer:lesen')).toBe(true);
    expect(rechteEnthalten('mitglied','benutzer:lesen')).toBe(false);
    expect(rechteEnthalten('mitglied','benutzer:lesen',['benutzer:lesen'])).toBe(true);
    expect(rechteEnthalten('admin','benutzer:lesen',[])).toBe(false);
    for (const recht of ['benutzer:verwalten','verein:verwalten'] as const) expect(rechteEnthalten('mitglied',recht,['benutzer:lesen'])).toBe(false);
    for (const p of ['/administration','/administration/benutzeruebersicht']) {
      expect(profilSeitenzugriff(p,['benutzer:lesen'])).toBe(true);
      expect(profilSeitenzugriff(p,[])).toBe(false);
      expect(profilSeiteSichtbar(p,['benutzer:lesen'])).toBe(true);
    }
    for (const p of ['/benutzer','/administration/rollen','/mail-einstellungen','/vereinseinstellungen']) expect(profilSeitenzugriff(p,['benutzer:lesen'])).toBe(false);
  });
});
