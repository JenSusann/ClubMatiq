import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';

const m = vi.hoisted(() => ({
  verkauf: null as Record<string, unknown> | null,
  belege: [] as Record<string, unknown>[],
  updates: [] as { collection: string; update: unknown }[],
  gutschriften: [] as unknown[],
  bisherigeGutschriften: [] as Record<string, unknown>[],
  fehlerUpdate: false
}));
vi.mock('../../../../src/lib/server/mongodb', () => ({
  db: { collection: (name: string) => ({
    findOne: async () => name === 'vereinskleider_rechnungen' ? m.belege[0] ?? null : m.verkauf,
    find: () => ({ toArray: async () => name === 'vereinskleider_gutschriften' ? m.bisherigeGutschriften : m.belege }),
    updateOne: async (_filter: unknown, update: unknown) => {
      m.updates.push({ collection: name, update });
      return { modifiedCount: m.fehlerUpdate ? 0 : 1 };
    },
    insertOne: async (dokument: unknown) => { m.gutschriften.push(dokument); return { acknowledged: true }; }
  }) },
  client: { startSession: () => ({
    withTransaction: async (callback: () => Promise<unknown>) => callback(),
    endSession: async () => undefined
  }) }
}));
vi.mock('../../../../src/lib/server/berechtigungen', () => ({
  pruefeBerechtigung: () => null
}));
import { POST } from '../../../../src/routes/api/vereinskleider/stornierungen/+server';

const id = () => new ObjectId().toString();
const vereinId = id();
const verkaufId = id();
const artikelId = id();
const rechnungId = id();
const pos = () => ({
  artikelId, groesseId: null, artikelname: 'Tasche',
  verkaufsart: 'bestellung', menge: 2, einzelpreis: 50, positionsbetrag: 100,
  uebergebenMenge: 0, reserviertMenge: 1, storniertMenge: 0
});
const sale = () => ({
  _id: new ObjectId(verkaufId), vereinId, status: 'offen',
  positionen: [pos()], rabattTotal: 0, endbetrag: 100, zwischentotal: 100,
  trancheRechnungIds: [rechnungId]
});
const invoice = () => ({
  _id: new ObjectId(rechnungId), vereinId, verkaufId,
  rechnungstranche: true, rechnungsnummer: '2026-00002',
  gesamtbetrag: 100, bezahltBetrag: 70, status: 'teilweise_bezahlt',
  positionen: [{ ...pos(), positionsIndex: 0 }]
});
const send = (menge = 1) => POST({
  locals: { benutzer: { id: id(), vereinId, rolle: 'admin' } },
  request: new Request('http://localhost/api/vereinskleider/stornierungen', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ verkaufId, positionsIndex: 0, menge, grund: 'Nicht benötigt' })
  })
} as never);

beforeEach(() => {
  m.verkauf = sale();
  m.belege = [invoice()];
  m.updates = [];
  m.gutschriften = [];
  m.fehlerUpdate = false;
  m.bisherigeGutschriften = [];
});
describe('Issue #68 – positionsgenaue Teilrechnungs-Gutschriften', () => {
  it('korrigiert nur die passende Teilrechnung und merkt Überzahlung vor', async () => {
    const response = await send();
    expect(response.status).toBe(200);
    expect((await response.json()).stornierung).toMatchObject({
      gutschriftBetrag: 50, rueckerstattungOffen: 20, freigegebeneReserve: 1
    });
    expect(m.updates).toHaveLength(2);
    expect(m.updates[0].collection).toBe('vereinskleider_rechnungen');
    expect(m.updates[0].update).toMatchObject({
      $set: { gutgeschriebenBetrag: 50, rueckerstattungOffen: 20 }
    });
    expect(m.gutschriften).toHaveLength(1);
    expect(m.gutschriften[0]).toMatchObject({
      rechnungId, positionsIndex: 0, menge: 1, betrag: 50
    });
  });
  it('blockiert übergebene Mengen', async () => {
    m.verkauf = { ...sale(), positionen: [{ ...pos(), uebergebenMenge: 2 }] };
    expect((await send()).status).toBe(409);
    expect(m.gutschriften).toHaveLength(0);
  });
  it('blockiert Positionen auf mehreren Teilrechnungen', async () => {
    const weitereId = id();
    m.verkauf = { ...sale(), trancheRechnungIds: [rechnungId, weitereId] };
    m.belege = [invoice(), { ...invoice(), _id: new ObjectId(weitereId) }];
    expect((await send()).status).toBe(409);
    expect(m.gutschriften).toHaveLength(0);
  });
  it('blockiert Stornierung über die verbleibende Rechnungsmenge', async () => {
    m.verkauf = { ...sale(), stornierungen: [{ positionsIndex: 0, menge: 1 }] };
    expect((await send(2)).status).toBe(409);
  });
  it('blockiert konkurrierende Rechnungsänderungen', async () => {
    m.fehlerUpdate = true;
    expect((await send()).status).toBe(409);
    expect(m.gutschriften).toHaveLength(0);
  });
});


describe('Teilrechnungen – Validierung und Zahlungsstände', () => {
  it.each([
    {positionen:null}, {positionen:[]},
    ...[{verkaufsart:'direkt'},{preisOffen:true},{menge:1.5},{menge:0},
      {einzelpreis:-1},{positionsbetrag:-1},{uebergebenMenge:.5},{uebergebenMenge:-1},
      {uebergebenMenge:3},{reserviertMenge:.5},{reserviertMenge:-1},{reserviertMenge:3}]
      .map(change=>({positionen:[{...pos(),...change}]})),
    {rabatte:[{betrag:1}]},{zusaetzlicherRabatt:1},{rabattTotal:1},{rechnungId},
    {trancheRechnungIds:[id()]},{endbetrag:49},{zwischentotal:49}
  ])('blockiert inkonsistenten Verkauf %j', async change=>{
    m.verkauf={...sale(),...change};
    expect((await send()).status).toBe(409);
    expect(m.updates).toHaveLength(0);
    expect(m.gutschriften).toHaveLength(0);
  });
  it.each([
    {positionen:[]},{positionen:[{...pos(),positionsIndex:1}]},
    {positionen:[{...pos(),positionsIndex:0},{...pos(),positionsIndex:0}]},
    {status:'storniert'},{gesamtbetrag:-1},{bezahltBetrag:-1},{gutgeschriebenBetrag:.001},
    {bezahltBetrag:101},{gutgeschriebenBetrag:101},{gutgeschriebenBetrag:51},
    ...[{artikelId:id()},{groesseId:id()},{einzelpreis:51},{menge:1.5},{menge:0}]
      .map(change=>({positionen:[{...pos(),positionsIndex:0,...change}]}))
  ])('blockiert inkonsistenten Beleg %j', async change=>{
    m.belege=[{...invoice(),...change}];
    expect((await send()).status).toBe(409);
    expect(m.updates).toHaveLength(0);
    expect(m.gutschriften).toHaveLength(0);
  });
  it('blockiert fehlenden Teilbeleg',async()=>{
    m.belege=[];
    expect((await send()).status).toBe(409);
    expect(m.updates).toHaveLength(0);
  });
  it('blockiert inkonsistenten Positionsbetrag',async()=>{
    m.verkauf={...sale(),positionen:[{...pos(),positionsbetrag:99}]};
    expect((await send()).status).toBe(409);
    expect(m.updates).toHaveLength(0);
  });
  it.each([[0,'offen',0],[20,'teilweise_bezahlt',0],[50,'bezahlt',0],[100,'bezahlt',50]] as const)(
    'korrigiert Zahlungsstand %s',async(bezahltBetrag,status,rueckerstattungOffen)=>{
      m.belege=[{...invoice(),bezahltBetrag}];
      expect((await send()).status).toBe(200);
      expect(m.updates[0].update).toMatchObject({$set:{status,rueckerstattungOffen,gutgeschriebenBetrag:50}});
    });
  it('storniert vollständig',async()=>{
    const res=await send(2);
    expect(res.status).toBe(200);
    expect((await res.json()).stornierung).toMatchObject({status:'storniert',gutschriftBetrag:100});
  });
  it('schliesst Bestellung nach Stornierung der letzten offenen Menge ab',async()=>{
    m.verkauf={...sale(),positionen:[{...pos(),uebergebenMenge:1}]};
    const res=await send();
    expect(res.status).toBe(200);
    expect((await res.json()).stornierung.status).toBe('abgeschlossen');
  });
});

describe('Teilrechnungen – wiederholte Gutschriften',()=>{
  it.each([0,20,50])('berücksichtigt bereits erstattete CHF %s',async erstattet=>{
    m.verkauf={...sale(),endbetrag:50,zwischentotal:50,
      positionen:[{...pos(),menge:1,positionsbetrag:50,storniertMenge:1}],
      stornierungen:[{positionsIndex:0,menge:1}]};
    m.belege=[{...invoice(),bezahltBetrag:100,gutgeschriebenBetrag:50}];
    m.bisherigeGutschriften=[{betrag:50,rueckerstattetBetrag:erstattet}];
    const res=await send();
    expect(res.status).toBe(200);
    expect((await res.json()).stornierung).toMatchObject({gutschriftBetrag:50,rueckerstattungOffen:100-erstattet});
  });
  it.each([{betrag:-1},{betrag:50,rueckerstattetBetrag:-1},{betrag:50,rueckerstattetBetrag:51},{betrag:49}])(
    'blockiert inkonsistente Gutschrift %j',async g=>{
      m.belege=[{...invoice(),gutgeschriebenBetrag:50}];
      m.bisherigeGutschriften=[g];
      expect((await send()).status).toBe(409);
      expect(m.updates).toHaveLength(0);
    });
});


describe('Issue #159 – manuell rabattierte Teilrechnungen',()=>{
  const setup=()=>{
    const z={bruttoRappen:10000,regelRabattRappen:0,manuellerRabattRappen:2000};
    m.verkauf={...sale(),endbetrag:80,rabattTotal:20,zusaetzlicherRabatt:20,positionsRabatte:[{...z}]};
    m.belege=[{...invoice(),gesamtbetrag:80,bezahltBetrag:80,rabattTotal:20,
      zusaetzlicherRabatt:20,positionsRabatte:[{...z}]}];
  };
  it.each([1,2])('korrigiert %s rabattierte Stücke',async menge=>{
    setup();
    const res=await send(menge);
    expect(res.status).toBe(200);
    expect((await res.json()).stornierung).toMatchObject({gutschriftBetrag:40*menge,rueckerstattungOffen:40*menge});
    expect(m.gutschriften[0]).toMatchObject({betrag:40*menge,rabattBetrag:10*menge});
    expect(m.updates[1].update).toMatchObject({$set:{
      endbetrag:80-40*menge,zwischentotal:100-50*menge,rabattTotal:20-10*menge,
      positionsRabatte:[{bruttoRappen:10000-5000*menge,manuellerRabattRappen:2000-1000*menge}]
    }});
  });
  it.each(['fehlend','regel','brutto','manuell','retoure','beleg-basis','beleg-rabatt','beleg-menge','beleg-ohne-rabatt'])(
    'blockiert inkonsistente Rabattzuordnung %s',async fall=>{
      setup();
      const v=m.verkauf as any,r=m.belege[0] as any;
      switch(fall){
        case 'fehlend':v.positionsRabatte=[];break;
        case 'regel':v.positionsRabatte[0].regelRabattRappen=1;break;
        case 'brutto':v.positionsRabatte[0].bruttoRappen=9999;break;
        case 'manuell':v.positionsRabatte[0].manuellerRabattRappen=1999;break;
        case 'retoure':v.retouren=[{menge:1}];break;
        case 'beleg-basis':delete r.positionsRabatte;break;
        case 'beleg-rabatt':r.rabattTotal=19;break;
        case 'beleg-menge':r.positionen[0].menge=3;break;
        case 'beleg-ohne-rabatt':r.rabattTotal=0;r.zusaetzlicherRabatt=0;break;
      }
      expect((await send()).status).toBe(409);
      expect(m.updates).toHaveLength(0);
      expect(m.gutschriften).toHaveLength(0);
    });
  it('korrigiert eine später bepreiste Position ohne Rabattabzug',async()=>{
    setup();
    const v=m.verkauf as any;
    v.positionen.push({...pos(),artikelId:id(),menge:1,positionsbetrag:50,reserviertMenge:0});
    v.positionsRabatte=[{bruttoRappen:null,regelRabattRappen:0,manuellerRabattRappen:0},
      {bruttoRappen:5000,regelRabattRappen:0,manuellerRabattRappen:2000}];
    v.endbetrag=130;v.zwischentotal=150;
    m.belege=[{...invoice(),bezahltBetrag:100}];
    const res=await send();
    expect(res.status).toBe(200);
    expect((await res.json()).stornierung.gutschriftBetrag).toBe(50);
    expect(m.updates[1].update).toMatchObject({$set:{rabattTotal:20,endbetrag:80}});
  });
});


describe('Issue #159 – vollständig rabattierte Teilpositionen', () => {
  const setup = () => {
    const z = { bruttoRappen: 10000, regelRabattRappen: 0, manuellerRabattRappen: 10000 };
    m.verkauf = { ...sale(), endbetrag: 0, rabattTotal: 100, zusaetzlicherRabatt: 100, positionsRabatte: [{ ...z }] };
    m.belege = [{ ...invoice(), gesamtbetrag: 0, bezahltBetrag: 0, status: 'bezahlt',
      rabattTotal: 100, zusaetzlicherRabatt: 100, positionsRabatte: [{ ...z }] }];
  };
  it.each([1, 2])('storniert %s kostenlose Stücke ohne Gutschrift', async menge => {
    setup();
    const res = await send(menge);
    expect(res.status).toBe(200);
    expect((await res.json()).stornierung).toMatchObject({
      gutschriftId: null, gutschriftBetrag: 0, rueckerstattungOffen: 0, freigegebeneReserve: 1
    });
    expect(m.gutschriften).toHaveLength(0);
    expect(m.updates).toHaveLength(1);
    expect(m.updates[0]).toMatchObject({ collection: 'vereinskleider_verkaeufe', update: { $set: {
      endbetrag: 0, zwischentotal: 100 - 50 * menge, rabattTotal: 100 - 50 * menge,
      positionen: [{ menge: 2 - menge, reserviertMenge: 0, storniertMenge: menge }],
      stornierungen: [{ rechnungId, rabattKorrektur: 50 * menge }]
    } } });
  });
  it('erlaubt kostenlose Restposition nach vollständiger finanzieller Gutschrift', async () => {
    setup();
    const r = m.belege[0] as any;
    r.positionen.push({ ...pos(), positionsIndex: 1 });
    r.positionsRabatte.push({ bruttoRappen: 10000, regelRabattRappen: 0, manuellerRabattRappen: 0 });
    r.gesamtbetrag = 100;
    r.bezahltBetrag = 100;
    r.gutgeschriebenBetrag = 100;
    r.status = 'storniert';
    const v = m.verkauf as any;
    v.positionen.push({ ...pos(), menge: 0, positionsbetrag: 0, reserviertMenge: 0, storniertMenge: 2 });
    v.positionsRabatte.push({ bruttoRappen: 0, regelRabattRappen: 0, manuellerRabattRappen: 0 });
    v.stornierungen = [{ positionsIndex: 1, menge: 2, rechnungId }];
    m.bisherigeGutschriften = [{ betrag: 100, rueckerstattetBetrag: 100 }];
    expect((await send()).status).toBe(200);
    expect(m.updates).toHaveLength(1);
    expect(m.gutschriften).toHaveLength(0);
  });
  it('blockiert konkurrierende Änderung auch ohne Gutschrift', async () => {
    setup();
    m.fehlerUpdate = true;
    expect((await send()).status).toBe(409);
    expect(m.gutschriften).toHaveLength(0);
  });
});


describe('Issue #159 – kombinierte Rabatte und separate Teilbelege', () => {
  const setup = () => {
    const z = {bruttoRappen:2800,regelRabattRappen:560,manuellerRabattRappen:200,
      regelDetails:[{rabattId:'riege',rabattRappen:560}]};
    const p = {...pos(),menge:1,einzelpreis:28,positionsbetrag:28};
    const jacke = {...pos(),artikelId:id(),menge:1,positionsbetrag:50};
    const j = {bruttoRappen:null,regelRabattRappen:0,manuellerRabattRappen:0,regelDetails:[]};
    const zweite = id();
    const regeln = [{rabattId:'riege',betrag:5.6}];
    m.verkauf = {...sale(),positionen:[p,jacke],zwischentotal:78,endbetrag:70.4,
      rabattTotal:7.6,zusaetzlicherRabatt:2,rabatte:structuredClone(regeln),
      positionsRabatte:[structuredClone(z),j],trancheRechnungIds:[rechnungId,zweite],
      rabattAbschnitte:[{positionsIndex:0,abStueck:0,menge:1,rabattRappen:560,regelId:'riege'}]};
    m.belege = [{...invoice(),positionen:[{...p,positionsIndex:0}],gesamtbetrag:20.4,bezahltBetrag:20.4,
      rabattTotal:7.6,zusaetzlicherRabatt:2,rabatte:structuredClone(regeln),positionsRabatte:[structuredClone(z)]},
      {...invoice(),_id:new ObjectId(zweite),positionen:[{...jacke,positionsIndex:1}],gesamtbetrag:50,bezahltBetrag:50}];
  };
  it('korrigiert Riegenrabatt und manuellen Rabatt getrennt',async()=>{
    setup();
    const res=await send();
    expect(res.status).toBe(200);
    expect((await res.json()).stornierung).toMatchObject({gutschriftBetrag:20.4,rueckerstattungOffen:20.4});
    expect(m.updates[1].update).toMatchObject({$set:{endbetrag:50,rabattTotal:0,zusaetzlicherRabatt:0,rabatte:[],rabattAbschnitte:[]}});
  });
  it('storniert die separat verrechnete Jacke ohne Rabattkorrektur',async()=>{
    setup();
    const res=await POST({locals:{benutzer:{id:id(),vereinId,rolle:'admin'}},
      request:new Request('http://localhost/api/vereinskleider/stornierungen',{method:'POST',
        headers:{'Content-Type':'application/json'},body:JSON.stringify({verkaufId,positionsIndex:1,menge:1,grund:'Nicht benötigt'})})} as never);
    expect(res.status).toBe(200);
    expect((await res.json()).stornierung).toMatchObject({gutschriftBetrag:50,rueckerstattungOffen:50});
    expect(m.updates[1].update).toMatchObject({$set:{endbetrag:20.4}});
  });
  it.each(['beleg-fehlt','brutto','regel','manuell','details','regelbetrag','regel-id','abschnitt','gesamt','zusatz','erstbezug','retoure'])(
    'blockiert inkonsistente kombinierte Rabattbasis: %s',async fall=>{
      setup();
      const v=m.verkauf as any,r=m.belege[0] as any;
      switch(fall){
        case 'beleg-fehlt':delete r.positionsRabatte;break;
        case 'brutto':r.positionsRabatte[0].bruttoRappen=2700;break;
        case 'regel':r.positionsRabatte[0].regelRabattRappen=500;break;
        case 'manuell':r.positionsRabatte[0].manuellerRabattRappen=100;break;
        case 'details':delete r.positionsRabatte[0].regelDetails;break;
        case 'regelbetrag':v.rabatte[0].betrag=1;break;
        case 'regel-id':v.rabatte[0].rabattId='fremd';break;
        case 'abschnitt':v.rabattAbschnitte[0].rabattRappen=500;break;
        case 'gesamt':v.rabattTotal=1;break;
        case 'zusatz':v.zusaetzlicherRabatt=1;break;
        case 'erstbezug':v.erstbezugsIds=[id()];break;
        case 'retoure':v.retouren=[{menge:1}];break;
      }
      expect((await send()).status).toBe(409);
      expect(m.updates).toHaveLength(0);
      expect(m.gutschriften).toHaveLength(0);
    });
});

describe('Issue #159 – kombinierte Teilmengenstornierung',()=>{
  const setup=()=>{
    const p={...pos(),menge:3,einzelpreis:20,positionsbetrag:60};
    const z={bruttoRappen:6000,regelRabattRappen:600,manuellerRabattRappen:901,
      regelDetails:[{rabattId:'riege',rabattRappen:600}]};
    const regeln=[{rabattId:'riege',betrag:6}];
    m.verkauf={...sale(),positionen:[p],zwischentotal:60,endbetrag:44.99,
      rabattTotal:15.01,zusaetzlicherRabatt:9.01,rabatte:structuredClone(regeln),
      positionsRabatte:[structuredClone(z)],rabattAbschnitte:[{positionsIndex:0,abStueck:0,menge:1,rabattRappen:600,regelId:'riege'}]};
    m.belege=[{...invoice(),positionen:[{...p,positionsIndex:0}],gesamtbetrag:44.99,bezahltBetrag:44.99,
      rabattTotal:15.01,zusaetzlicherRabatt:9.01,rabatte:structuredClone(regeln),positionsRabatte:[structuredClone(z)]}];
  };
  it.each([[1,17,600,601],[2,33.99,600,300],[3,44.99,0,0]])('storniert %s Stücke',async(menge,netto,regel,manuell)=>{
    setup();
    const res=await send(menge);
    expect(res.status).toBe(200);
    expect((await res.json()).stornierung.gutschriftBetrag).toBe(netto);
    expect(m.updates[1].update).toMatchObject({$set:{positionsRabatte:[{regelRabattRappen:regel,manuellerRabattRappen:manuell}]}});
  });
  it('korrigiert nach einer früheren Teilstornierung erneut centgenau',async()=>{
    setup();
    const v=m.verkauf as any,r=m.belege[0] as any;
    v.positionen[0]={...v.positionen[0],menge:2,positionsbetrag:40,storniertMenge:1,reserviertMenge:0};
    v.positionsRabatte[0]={...v.positionsRabatte[0],bruttoRappen:4000,manuellerRabattRappen:601};
    v.stornierungen=[{positionsIndex:0,menge:1,rechnungId}];
    v.zwischentotal=40;v.endbetrag=27.99;v.rabattTotal=12.01;v.zusaetzlicherRabatt=6.01;
    r.gutgeschriebenBetrag=17;
    m.bisherigeGutschriften=[{betrag:17,rueckerstattetBetrag:0}];
    const res=await send();
    expect(res.status).toBe(200);
    expect((await res.json()).stornierung.gutschriftBetrag).toBe(16.99);
  });
  it.each(['abschnitte-fehlen','stornomenge','brutto','manuell','regel-detail','abschnitt-menge','abschnitt-regel','netto','regelrest'])('blockiert inkonsistente Teilmengenbasis %s',async fall=>{
    setup();
    const v=m.verkauf as any,r=m.belege[0] as any;
    switch(fall){
      case 'abschnitte-fehlen':delete v.rabattAbschnitte;break;
      case 'stornomenge':v.positionen[0].storniertMenge=1;break;
      case 'brutto':v.positionsRabatte[0].bruttoRappen=5999;break;
      case 'manuell':v.positionsRabatte[0].manuellerRabattRappen=900;break;
      case 'regel-detail':v.rabattAbschnitte[0].regelId='fremd';break;
      case 'abschnitt-menge':v.rabattAbschnitte[0].menge=4;break;
      case 'abschnitt-regel':v.rabattAbschnitte[0].rabattRappen=599;break;
      case 'netto':
        v.positionsRabatte[0].regelRabattRappen=1900;r.positionsRabatte[0].regelRabattRappen=1900;
        for(const x of [v,r]){x.positionsRabatte[0].regelDetails[0].rabattRappen=1900;x.rabatte[0].betrag=19;x.rabattTotal=28.01;}
        v.endbetrag=31.99;r.gesamtbetrag=31.99;r.bezahltBetrag=31.99;
        v.rabattAbschnitte[0]={...v.rabattAbschnitte[0],abStueck:2,rabattRappen:1900};break;
      case 'regelrest':v.positionsRabatte[0].regelDetails[0].rabattRappen=599;break;
    }
    expect((await send()).status).toBe(409);
    expect(m.updates).toHaveLength(0);
    expect(m.gutschriften).toHaveLength(0);
  });
});

describe('Issue #159 – zusätzliche Grenzfälle kombinierter Rabatte',()=>{
  const setup=()=>{
    const p={...pos(),menge:1,einzelpreis:20,positionsbetrag:20};
    const z={bruttoRappen:2000,regelRabattRappen:400,manuellerRabattRappen:100,
      regelDetails:[{rabattId:'riege',rabattRappen:400}]};
    m.verkauf={...sale(),positionen:[p],zwischentotal:20,endbetrag:15,
      rabattTotal:5,zusaetzlicherRabatt:1,rabatte:[{rabattId:'riege',betrag:4}],positionsRabatte:[structuredClone(z)]};
    m.belege=[{...invoice(),positionen:[{...p,positionsIndex:0}],gesamtbetrag:15,bezahltBetrag:15,
      rabattTotal:5,zusaetzlicherRabatt:1,rabatte:[{rabattId:'riege',betrag:4}],positionsRabatte:[structuredClone(z)]}];
  };
  it('erlaubt eindeutige historische Einzelposition ohne Rabattabschnitte',async()=>{
    setup();
    const res=await send();
    expect(res.status).toBe(200);
    expect((await res.json()).stornierung.gutschriftBetrag).toBe(15);
  });
  it.each(['regel-id-fehlt','regelbetrag-ungueltig','gesamt-ungueltig','zusatz-ungueltig','beleg-gesamt','beleg-menge','verkauf-brutto','regel-detail-abweichung','regel-fehlt'])('weist %s zurück',async fall=>{
    setup();
    const v=m.verkauf as any,r=m.belege[0] as any;
    switch(fall){
      case 'regel-id-fehlt':delete v.rabatte[0].rabattId;break;
      case 'regelbetrag-ungueltig':v.rabatte[0].betrag=-1;break;
      case 'gesamt-ungueltig':v.rabattTotal=-1;break;
      case 'zusatz-ungueltig':v.zusaetzlicherRabatt=-1;break;
      case 'beleg-gesamt':r.gesamtbetrag=14;break;
      case 'beleg-menge':r.positionen[0].menge=2;break;
      case 'verkauf-brutto':v.positionsRabatte[0].bruttoRappen=1999;break;
      case 'regel-detail-abweichung':v.rabattAbschnitte=[{positionsIndex:0,abStueck:0,menge:1,rabattRappen:400,regelId:'fremd'}];break;
      case 'regel-fehlt':v.rabatte=[];break;
    }
    expect((await send()).status).toBe(409);
    expect(m.updates).toHaveLength(0);
    expect(m.gutschriften).toHaveLength(0);
  });
});

describe('Issue #159 – Regression Rechnung 2026-00017 ohne Rabattabschnitte',()=>{
  const setup=()=>{
    const p={...pos(),menge:3,einzelpreis:28,positionsbetrag:84};
    const z={bruttoRappen:8400,regelRabattRappen:1680,manuellerRabattRappen:1000,
      regelDetails:[{rabattId:'riege',rabattRappen:1680}]};
    const regeln=[{rabattId:'riege',name:'Riegenrabatt 20 %',betrag:16.8}];
    m.verkauf={...sale(),positionen:[p],zwischentotal:84,endbetrag:57.2,
      rabattTotal:26.8,zusaetzlicherRabatt:10,rabatte:structuredClone(regeln),positionsRabatte:[structuredClone(z)]};
    m.belege=[{...invoice(),rechnungsnummer:'2026-00017',positionen:[{...p,positionsIndex:0}],
      gesamtbetrag:57.2,bezahltBetrag:57.2,status:'bezahlt',rabattTotal:26.8,zusaetzlicherRabatt:10,
      rabatte:structuredClone(regeln),positionsRabatte:[structuredClone(z)]}];
  };
  it.each([[1,19.07],[2,38.13],[3,57.2]])('storniert %s Stücke mit historischem Prozent-Rabatt',async(menge,netto)=>{
    setup();
    const res=await send(menge);
    expect(res.status).toBe(200);
    expect((await res.json()).stornierung).toMatchObject({gutschriftBetrag:netto,rueckerstattungOffen:netto});
  });
  it.each(['Riegenrabatt 20,0 %','Riegenrabatt 20.0%'])('akzeptiert dezimale Prozentangabe %s',async name=>{
    setup();
    (m.belege[0] as any).rabatte[0].name=name;
    const res=await send(2);
    expect(res.status).toBe(200);
    expect((await res.json()).stornierung.gutschriftBetrag).toBe(38.13);
  });
  it('blockiert fehlende historische Regel trotz vorhandenem Positionsrabatt',async()=>{
    setup();
    (m.belege[0] as any).rabatte=[];
    expect((await send(2)).status).toBe(409);
    expect(m.updates).toHaveLength(0);
  });
  it('blockiert abweichenden historischen Rabattbetrag nach einer Teilstornierung',async()=>{
    setup();
    const v=m.verkauf as any,r=m.belege[0] as any;
    v.positionen[0]={...v.positionen[0],menge:2,positionsbetrag:56,storniertMenge:1,reserviertMenge:0};
    v.positionsRabatte[0]={bruttoRappen:5600,regelRabattRappen:1120,manuellerRabattRappen:666,
      regelDetails:[{rabattId:'riege',rabattRappen:1120}]};
    v.stornierungen=[{positionsIndex:0,menge:1,rechnungId}];
    v.zwischentotal=56;v.endbetrag=38.14;v.rabattTotal=17.86;v.zusaetzlicherRabatt=6.66;v.rabatte[0].betrag=11.2;
    r.gutgeschriebenBetrag=19.07;
    m.bisherigeGutschriften=[{betrag:19.07,rueckerstattetBetrag:0}];
    expect((await send()).status).toBe(409);
    expect(m.updates).toHaveLength(0);
  });
  it('blockiert abweichenden Regelrest bei korrektem manuellem Rest',async()=>{
    setup();
    const v=m.verkauf as any,r=m.belege[0] as any;
    v.positionen[0]={...v.positionen[0],menge:2,positionsbetrag:56,storniertMenge:1,reserviertMenge:0};
    v.positionsRabatte[0]={bruttoRappen:5600,regelRabattRappen:1119,manuellerRabattRappen:667,
      regelDetails:[{rabattId:'riege',rabattRappen:1119}]};
    v.stornierungen=[{positionsIndex:0,menge:1,rechnungId}];
    v.zwischentotal=56;v.endbetrag=38.14;v.rabattTotal=17.86;v.zusaetzlicherRabatt=6.67;v.rabatte[0].betrag=11.19;
    r.gutgeschriebenBetrag=19.07;
    m.bisherigeGutschriften=[{betrag:19.07,rueckerstattetBetrag:0}];
    expect((await send()).status).toBe(409);
    expect(m.updates).toHaveLength(0);
  });
  it('storniert die Restmenge nach zwei bereits stornierten Stücken',async()=>{
    setup();
    const v=m.verkauf as any,r=m.belege[0] as any;
    v.positionen[0]={...v.positionen[0],menge:1,positionsbetrag:28,storniertMenge:2,reserviertMenge:0};
    v.positionsRabatte[0]={bruttoRappen:2800,regelRabattRappen:560,manuellerRabattRappen:333,
      regelDetails:[{rabattId:'riege',rabattRappen:560}]};
    v.stornierungen=[{positionsIndex:0,menge:2,rechnungId}];
    v.zwischentotal=28;v.endbetrag=19.07;v.rabattTotal=8.93;v.zusaetzlicherRabatt=3.33;v.rabatte[0].betrag=5.6;
    r.gutgeschriebenBetrag=38.13;
    m.bisherigeGutschriften=[{betrag:38.13,rueckerstattetBetrag:0}];
    const res=await send();
    expect(res.status).toBe(200);
    expect((await res.json()).stornierung.gutschriftBetrag).toBe(19.07);
  });
  it.each(['name-fehlt','name-ohne-prozent','falscher-prozentwert','null-prozent','zu-hoher-prozentwert','nicht-ganze-rappen','regel-id','mehrere-details','abweichender-rest'])('blockiert nicht eindeutige historische Rabattbasis %s',async fall=>{
    setup();
    const v=m.verkauf as any,r=m.belege[0] as any;
    switch(fall){
      case 'name-fehlt':delete r.rabatte[0].name;break;
      case 'name-ohne-prozent':r.rabatte[0].name='Riegenrabatt';break;
      case 'falscher-prozentwert':r.rabatte[0].name='Riegenrabatt 10 %';break;
      case 'null-prozent':r.rabatte[0].name='Riegenrabatt 0 %';break;
      case 'zu-hoher-prozentwert':r.rabatte[0].name='Riegenrabatt 120 %';break;
      case 'nicht-ganze-rappen':r.rabatte[0].name='Riegenrabatt 20.01 %';break;
      case 'regel-id':r.rabatte[0].rabattId='fremd';break;
      case 'mehrere-details':for(const x of [v,r]){x.positionsRabatte[0].regelDetails=[{rabattId:'riege',rabattRappen:840},{rabattId:'zweite',rabattRappen:840}];x.rabatte=[{rabattId:'riege',betrag:8.4},{rabattId:'zweite',betrag:8.4}];}break;
      case 'abweichender-rest':v.positionen[0]={...v.positionen[0],menge:2,positionsbetrag:56,storniertMenge:1};v.stornierungen=[{positionsIndex:0,menge:1,rechnungId}];v.positionsRabatte[0]={bruttoRappen:5600,regelRabattRappen:1119,manuellerRabattRappen:667,regelDetails:[{rabattId:'riege',rabattRappen:1119}]};break;
    }
    expect((await send()).status).toBe(409);
    expect(m.updates).toHaveLength(0);
    expect(m.gutschriften).toHaveLength(0);
  });
});

describe('Issue #159 – historische kostenlose Einzelbestellung', () => {
  const gratis = () => ({...sale(), trancheRechnungIds: [], endbetrag: 0, rabattTotal: 100, zusaetzlicherRabatt: 100});
  const nullbeleg = () => ({...invoice(), gesamtbetrag: 0, bezahltBetrag: 0, positionen: [pos()]});
  it.each([false,true])('storniert ohne Gutschrift, Beleg=%s', async mitBeleg => {
    m.verkauf = {...gratis(), ...(mitBeleg ? {rechnungId} : {})};
    m.belege = [nullbeleg()];
    const res = await send(2);
    expect(res.status).toBe(200);
    expect((await res.json()).stornierung).toMatchObject({status:'storniert',gutschriftId:null,gutschriftBetrag:0,freigegebeneReserve:1});
    expect(m.updates).toHaveLength(1);
    expect(m.updates[0].update).toMatchObject({$set:{rabattTotal:0,zusaetzlicherRabatt:0,bestellMenge:0,positionen:[{menge:0,storniertMenge:2,reserviertMenge:0}]}});
    expect(m.gutschriften).toHaveLength(0);
  });
  it.each([
    {rabattUrsprungsbasis:[]},{rabatte:[{betrag:1}]},{erstbezugsIds:[id()]},
    {retouren:[{}]},{stornierungen:[{}]},{bezahltBetrag:1},{zahlungen:[{betrag:1}]},
    {endbetrag:1},{zwischentotal:99},{zusaetzlicherRabatt:99},{rabattTotal:99},
    ...[{uebergebenMenge:1},{storniertMenge:1},{preisOffen:true},{einzelpreis:-1},
      {positionsbetrag:-1},{positionsbetrag:0},{einzelpreis:49},{reserviertMenge:-1},
      {reserviertMenge:3},{reserviertMenge:0.5}].map(p=>({positionen:[{...pos(),...p}]}))
  ])('blockiert unsichere historische Daten %j', async change=>{
    m.verkauf={...gratis(),...change};
    expect((await send(2)).status).toBe(409);
    expect(m.updates).toHaveLength(0);
  });
  it.each([
    {gesamtbetrag:1},{bezahltBetrag:1},{gutgeschriebenBetrag:1},{positionen:[]},
    ...[{artikelId:id()},{groesseId:id()},{menge:1},{einzelpreis:49},{positionsbetrag:99}]
      .map(p=>({positionen:[{...pos(),...p}]}))
  ])('blockiert inkonsistenten Nullbeleg %j',async change=>{
    m.verkauf={...gratis(),rechnungId};
    m.belege=[{...nullbeleg(),...change}];
    expect((await send(2)).status).toBe(409);
    expect(m.updates).toHaveLength(0);
  });
  it('blockiert fehlenden Nullbeleg',async()=>{
    m.verkauf={...gratis(),rechnungId};m.belege=[];
    expect((await send(2)).status).toBe(409);
  });
  it('blockiert ungültige Belegreferenz',async()=>{
    m.verkauf={...gratis(),rechnungId:'invalid'};
    expect((await send(2)).status).toBe(409);
  });
  it('blockiert konkurrierende Änderung',async()=>{
    m.verkauf=gratis();m.fehlerUpdate=true;
    expect((await send(2)).status).toBe(409);
    expect(m.gutschriften).toHaveLength(0);
  });
});
