import { afterEach, describe, expect, it, vi } from 'vitest';
import { Collection, ObjectId } from 'mongodb';
import { PDFDocument } from 'pdf-lib';
import { db } from '../../src/lib/server/mongodb';
import { validiereFormularVorlage } from '../../src/lib/server/kleiderbestellformular';
import { ladeDruckdaten, druckpreis } from '../../src/lib/server/kleiderbestellformular-druckdaten';
import { erstelleBestellformularPdf } from '../../src/lib/server/kleiderbestellformular-pdf';
import * as pdfModul from '../../src/lib/server/kleiderbestellformular-pdf';
import { PATCH } from '../../src/routes/api/vereinskleider/bestellformulare/+server';
import { GET, POST } from '../../src/routes/api/vereinskleider/bestellformulare/[id]/pdf/+server';
const ids: string[] = [];
afterEach(async () => {
  if (db.databaseName !== 'clubmatiq_test') throw new Error('Nur Testdatenbank erlaubt');
  for (const vereinId of ids.splice(0)) {
    for (const c of ['artikel','artikelvarianten','groessen','riegen','vereinskleider_preise','vereinskleider_bestellformulare','vereinskleider_bestellformular_staende','clubdesk_mitglieder','rabattregeln','clubdesk_gruppenzuordnungen']) await db.collection(c).deleteMany({ vereinId });
    await db.collection('vereine').deleteOne({ _id: new ObjectId(vereinId) });
  }
});
async function fixture() {
  if (db.databaseName !== 'clubmatiq_test') throw new Error('Nur Testdatenbank erlaubt');
  const vereinId = String(new ObjectId()), fremd = String(new ObjectId());
  ids.push(vereinId,fremd);
  const a = new ObjectId(), b = new ObjectId(), g = new ObjectId(), v = new ObjectId();
  await db.collection('vereine').insertOne({ _id: new ObjectId(vereinId), name: 'Testverein' });
  await db.collection('artikel').insertMany([{ _id:a, vereinId,name:'Shirt',istVereinskleidung:true,hatGroessen:true },{ _id:b,vereinId,name:'Tasche',istVereinskleidung:true,hatGroessen:false }]);
  await db.collection('groessen').insertOne({ _id:g,vereinId,bezeichnung:'M' });
  await db.collection('artikelvarianten').insertOne({ _id:v,vereinId,artikelId:String(a),groesseId:String(g) });
  await db.collection('vereinskleider_preise').insertOne({ vereinId,artikelId:String(a),groesseId:String(g),verkaufspreis:25 });
  const vorlage=validiereFormularVorlage({ titel:'Bestellung',aktion:'2027',hinweise:'Hinweis',bestellfrist:'31.12.',zahlungshinweise:'Zahlung',felder:{datum:true,unterschrift:true,bemerkungen:true,gesamtbetrag:true,erstbezug:true},abschnitte:[{titel:'Aktive',artikel:[{artikelId:String(a),variantenIds:[String(v)],preisart:'aktuell',hinweis:'Pflicht',obligatorisch:true},{artikelId:String(b),preisart:'offen'}]}] });
  const { insertedId }=await db.collection('vereinskleider_bestellformulare').insertOne({...vorlage,vereinId,revision:1,archiviert:false});
  const call=(query='',rolle='admin',verein=vereinId,id=String(insertedId))=>GET({locals:{benutzer:{id:'test',rolle,vereinId:verein}},params:{id},url:new URL('http://localhost/?'+query)} as never);
  return {vereinId,fremd,a,b,g,v,vorlage,insertedId,call};
}
function speichere(f: Awaited<ReturnType<typeof fixture>>, revision = 1) {
  return POST({ locals: { benutzer: { id: 'test', rolle: 'admin', vereinId: f.vereinId } }, params: { id: String(f.insertedId) }, request: new Request('http://localhost/', { method: 'POST', body: JSON.stringify({ revision }) }) } as never);
}
function aendere(f: Awaited<ReturnType<typeof fixture>>, aktion: string, revision: number, extra = {}) {
  return PATCH({ locals: { benutzer: { id: 'test', rolle: 'admin', vereinId: f.vereinId } }, request: new Request('http://localhost/', { method: 'PATCH', body: JSON.stringify({ id: String(f.insertedId), aktion, revision, ...extra }) }) } as never);
}
describe('Bestellformular PDF',()=>{
  it('löst Preise und Grössen auf und liefert Vorschau sowie Download',async()=>{
    const f=await fixture();
    const d=await ladeDruckdaten(f.vereinId,f.vorlage,1);
    expect(d.abschnitte[0].positionen.map(p=>p.groessen)).toEqual([[{name:'M',preis:'CHF 25.00'}],[{name:'Standard',preis:'Preis offen'}]]);
    const r=await f.call();
    expect(r.headers.get('Content-Type')).toBe('application/pdf');
    expect(r.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(r.headers.get('Cache-Control')).toBe('private, no-store');
    expect(r.headers.get('Content-Disposition')).toContain('inline');
    expect((await PDFDocument.load(await r.arrayBuffer())).getPageCount()).toBeGreaterThan(0);
    expect((await f.call('download=1')).headers.get('Content-Disposition')).toContain('attachment');
    expect((await f.call('','mitglied')).status).toBe(403);
    await expect(f.call('','admin',f.fremd)).rejects.toMatchObject({status:404});
    await expect(f.call('','admin',f.vereinId,'x')).rejects.toMatchObject({status:400});
    await db.collection('vereinskleider_bestellformulare').updateOne({_id:f.insertedId},{$set:{archiviert:true}});
    await expect(f.call()).rejects.toMatchObject({status:409});
  });
  it('bricht lange Inhalte um und nummeriert mehrere Seiten',async()=>{
    const f=await fixture();
    const d=await ladeDruckdaten(f.vereinId,f.vorlage,1);
    d.mitglied='Testperson';
    d.vorlage.hinweise='Lang '.repeat(700)+'X'.repeat(300);
    d.abschnitte[0].positionen[0].groessen=Array.from({length:100},(_,i)=>({name:'Grösse '+i+'X'.repeat(80),preis:'CHF 25.00'}));
    expect((await PDFDocument.load(await erstelleBestellformularPdf(d))).getPageCount()).toBeGreaterThan(1);
    d.vorlage.felder={datum:false,unterschrift:false,bemerkungen:false,gesamtbetrag:false,erstbezug:false};
    d.vorlage.aktion='';d.vorlage.hinweise='';d.vorlage.bestellfrist='';d.vorlage.zahlungshinweise='';
    d.abschnitte[0].positionen[0].hinweis='';
    expect((await PDFDocument.load(await erstelleBestellformularPdf(d))).getPageCount()).toBeGreaterThan(0);
  });
  it('personalisiert nur für aktive Mitglieder des eigenen Vereins und filtert Riegen',async()=>{
    const f=await fixture();
    const m=new ObjectId(), r=new ObjectId(), andere=new ObjectId();
    await db.collection('riegen').insertMany([{_id:r,vereinId:f.vereinId,name:'TI',aktiv:true},{_id:andere,vereinId:f.vereinId,name:'TU',aktiv:true}]);
    await db.collection('clubdesk_mitglieder').insertOne({_id:m,vereinId:f.vereinId,aktiv:true,vorname:'Anna',nachname:'Test',riegen:['TI']});
    const abschnitt=f.vorlage.abschnitte[0];
    f.vorlage.abschnitte=[{...abschnitt,riegenIds:[String(r)]},{...abschnitt,titel:'Andere',riegenIds:[String(andere)]}];
    await db.collection('vereinskleider_bestellformulare').updateOne({_id:f.insertedId},{$set:{abschnitte:f.vorlage.abschnitte}});
    const d=await ladeDruckdaten(f.vereinId,f.vorlage,1,String(m));
    expect(d.mitglied).toBe('Anna Test');
    expect(d.riegen).toBe('TI');
    expect(d.abschnitte).toHaveLength(1);
    expect((await f.call('mitgliedId='+m)).status).toBe(200);
    expect((await f.call('mitgliedId='+String(m).toUpperCase()+'&riegenId='+String(r).toUpperCase())).status).toBe(200);
    await expect(f.call('mitgliedId=x')).rejects.toMatchObject({status:400});
    await expect(f.call('mitgliedId='+new ObjectId())).rejects.toMatchObject({status:409});
    await db.collection('clubdesk_mitglieder').updateOne({_id:m},{$set:{vereinId:f.fremd}});
    await expect(f.call('mitgliedId='+m)).rejects.toMatchObject({status:409});
  });
  it('zeigt gemeinsame Erstbezugsansprüche ohne automatische Beanspruchung',async()=>{
    const f=await fixture();
    const m=new ObjectId(), r=new ObjectId(), regel=new ObjectId();
    await db.collection('riegen').insertOne({_id:r,vereinId:f.vereinId,name:'TI',aktiv:true});
    await db.collection('clubdesk_mitglieder').insertOne({_id:m,vereinId:f.vereinId,aktiv:true,vorname:'Anna',nachname:'Test',riegen:['TI']});
    await db.collection('rabattregeln').insertOne({_id:regel,vereinId:f.vereinId,name:'Erstbezug',anspruchsgruppe:'Start',einmaligProMitglied:true,aktiv:true,rabattart:'fixpreis',wert:0,maximaleMenge:1,geltungsbereich:'artikel',artikelIds:[String(f.a),String(f.b)],riegen:['TI']});
    const d=await ladeDruckdaten(f.vereinId,f.vorlage,1,String(m));
    expect(d.erstbezug).toContain('verfügbar');
    for(const p of d.abschnitte[0].positionen) {
      expect(p.hinweis).toContain('CHF 0.00');
      expect(p.hinweis).toContain('1 Stück insgesamt innerhalb der Anspruchsgruppe Start');
    }
    expect((await f.call('mitgliedId='+m)).status).toBe(200);
    expect((await db.collection('clubdesk_mitglieder').findOne({_id:m}))?.erstbezugsRabattIds).toBeUndefined();
    await db.collection('clubdesk_mitglieder').updateOne({_id:m},{$set:{erstbezugsRabattIds:[String(regel)]}});
    const bezogen=await ladeDruckdaten(f.vereinId,f.vorlage,1,String(m));
    expect(bezogen.erstbezug).toContain('bereits bezogen');
    expect(bezogen.abschnitte[0].positionen[0].hinweis).not.toContain('CHF 0.00');
    const allgemein=await ladeDruckdaten(f.vereinId,f.vorlage,1);
    expect(allgemein.erstbezug).toBeUndefined();
    expect(allgemein.abschnitte[0].positionen[0].hinweis).not.toContain('CHF 0.00');
  });
  it('validiert und druckt strukturierte Zahlungsinformationen',async()=>{
    const f=await fixture();
    const vorlage=validiereFormularVorlage({...f.vorlage,zahlung:{empfaenger:'Testverein',iban:'ch93 0076 2011 6238 5295 7',zweck:'Kleider 2027',frist:'31.12.2027'}});
    expect(vorlage.zahlung).toEqual({empfaenger:'Testverein',iban:'CH9300762011623852957',zweck:'Kleider 2027',frist:'31.12.2027'});
    expect(()=>validiereFormularVorlage({...f.vorlage,zahlung:{iban:'ungültig'}})).toThrow('Ungültiges IBAN-Format.');
    expect(()=>validiereFormularVorlage({...f.vorlage,zahlung:null})).toThrow();
    const d=await ladeDruckdaten(f.vereinId,vorlage,1);
    expect((await PDFDocument.load(await erstelleBestellformularPdf(d))).getPageCount()).toBeGreaterThan(0);
    d.vorlage.zahlung={empfaenger:'',iban:'',zweck:'',frist:'31.12.'};
    expect((await PDFDocument.load(await erstelleBestellformularPdf(d))).getPageCount()).toBeGreaterThan(0);
    d.vorlage.zahlung={empfaenger:'',iban:'',zweck:'',frist:''};
    expect((await PDFDocument.load(await erstelleBestellformularPdf(d))).getPageCount()).toBeGreaterThan(0);
  });
  it('speichert unveränderliche Formularstände und schützt den Zugriff',async()=>{
    const f=await fixture();
    const save=(body:unknown,rolle='admin',vereinId=f.vereinId,id=String(f.insertedId))=>POST({locals:{benutzer:{id:'test',rolle,vereinId}},params:{id},request:new Request('http://localhost/',{method:'POST',body:JSON.stringify(body)})} as never);
    expect((await save({revision:1},'mitglied')).status).toBe(403);
    await expect(save({revision:1},'admin',f.vereinId,'x')).rejects.toMatchObject({status:400});
    for(const body of [null,{}, {revision:0},{revision:1,mitgliedId:42},{revision:1,mitgliedId:'x'}]) await expect(save(body)).rejects.toMatchObject({status:400});
    await expect(save({revision:1},'admin',f.fremd)).rejects.toMatchObject({status:404});
    expect(await (await f.call('historie=1')).json()).toEqual([]);
    await expect(save({revision:2})).rejects.toMatchObject({status:409});
    await expect(save({revision:1,mitgliedId:String(new ObjectId())})).rejects.toMatchObject({status:409});
    const response=await save({revision:1});
    expect(response.status).toBe(201);
    const {id,revision}=await response.json();
    expect(revision).toBe(1);
    await db.collection('vereinskleider_bestellformular_staende').updateOne({ _id: new ObjectId(id) }, { $set: { intern: 'vertraulich' } });
    const historieResponse = await f.call('historie=1');
    expect(historieResponse.headers.get('Cache-Control')).toBe('private, no-store');
    const historie=await historieResponse.json();
    expect(historie).toHaveLength(1);
    expect(historie[0]).toMatchObject({_id:id,revision:1,mitgliedId:'',erstelltVon:'test'});
    expect(historie[0]).not.toHaveProperty('pdf');
    expect(historie[0]).not.toHaveProperty('intern');
    expect((await f.call('historie=1','mitglied')).status).toBe(403);
    await expect(f.call('historie=1','admin',f.fremd)).rejects.toMatchObject({status:404});
    const original=await (await f.call('stand='+id)).arrayBuffer();
    expect((await PDFDocument.load(original)).getPageCount()).toBeGreaterThan(0);
    await db.collection('vereinskleider_preise').updateOne({vereinId:f.vereinId},{$set:{verkaufspreis:99}});
    await db.collection('vereinskleider_bestellformulare').updateOne({_id:f.insertedId},{$set:{archiviert:true,revision:2}});
    expect(await (await f.call('stand='+id+'&download=1')).arrayBuffer()).toEqual(original);
    expect(await (await f.call('historie=1')).json()).toEqual(historie);
    await expect(save({revision:2})).rejects.toMatchObject({status:409});
    await expect(f.call('stand=x')).rejects.toMatchObject({status:400});
    await expect(f.call('stand='+new ObjectId())).rejects.toMatchObject({status:404});
    await expect(f.call('stand='+id,'admin',f.fremd)).rejects.toMatchObject({status:404});
    expect((await f.call('stand='+id,'mitglied')).status).toBe(403);
  });
  it.each(['bearbeiten', 'archivieren', 'loeschen'])('speichert keinen veralteten Stand nach zwischenzeitlicher Aktion %s', async aktion => {
    const f = await fixture();
    const pdfOriginal = erstelleBestellformularPdf;
    // Die Vorlage wurde bereits gelesen, die PDF-Daten sind fertig. Die
    // konkurrierende Mutation geschieht gezielt vor der Snapshot-Transaktion.
    const spy = vi.spyOn(pdfModul, 'erstelleBestellformularPdf').mockImplementationOnce(async daten => {
      const bytes = await pdfOriginal(daten);
      if (aktion === 'loeschen') {
        expect((await aendere(f, 'archivieren', 1)).status).toBe(200);
        expect((await aendere(f, 'loeschen', 2)).status).toBe(200);
      } else {
        expect((await aendere(f, aktion, 1, { vorlage: { ...f.vorlage, titel: 'Neu' } })).status).toBe(200);
      }
      return bytes;
    });
    try {
      await expect(speichere(f)).rejects.toMatchObject({ status: 409 });
      expect(spy).toHaveBeenCalledOnce();
      expect(await db.collection('vereinskleider_bestellformular_staende').countDocuments({ vereinId: f.vereinId })).toBe(0);
      const vorlage = await db.collection('vereinskleider_bestellformulare').findOne({ _id: f.insertedId });
      if (aktion === 'loeschen') expect(vorlage).toBeNull();
      else {
        expect(vorlage).toMatchObject({ revision: 2, archiviert: aktion === 'archivieren' });
        expect(vorlage).not.toHaveProperty('letzterFormularstandId');
      }
    } finally { spy.mockRestore(); }
  });
  it('serialisiert parallele Snapshot-Speicherungen ohne Änderung der fachlichen Revision', async () => {
    const f = await fixture();
    const antworten = await Promise.all([speichere(f), speichere(f)]);
    expect(antworten.map(r => r.status)).toEqual([201, 201]);
    const staende = await Promise.all(antworten.map(r => r.json()));
    expect(new Set(staende.map(r => r.id)).size).toBe(2);
    expect(await db.collection('vereinskleider_bestellformular_staende').countDocuments({ vereinId: f.vereinId, vorlageId: String(f.insertedId), revision: 1 })).toBe(2);
    const vorlage = await db.collection('vereinskleider_bestellformulare').findOne({ _id: f.insertedId });
    expect(vorlage).toMatchObject({ revision: 1, archiviert: false });
    expect(staende.map(s => s.id)).toContain(vorlage?.letzterFormularstandId);
    expect((await aendere(f, 'archivieren', 1)).status).toBe(200);
    expect((await aendere(f, 'loeschen', 2)).status).toBe(409);
    expect(await db.collection('vereinskleider_bestellformulare').findOne({ _id: f.insertedId })).toMatchObject({ revision: 2, archiviert: true });
    for (const stand of staende) expect((await f.call('stand=' + stand.id)).status).toBe(200);
  });
  it('nimmt die interne Standmarkierung bei fehlgeschlagenem Snapshot-Insert zurück', async () => {
    const f = await fixture();
    const spy = vi.spyOn(Collection.prototype, 'insertOne').mockRejectedValueOnce(new Error('interner Testfehler'));
    try {
      await expect(speichere(f)).rejects.toMatchObject({ status: 500, body: { message: 'Formularstand konnte nicht gespeichert werden.' } });
      expect(spy).toHaveBeenCalledOnce();
    } finally { spy.mockRestore(); }
    expect(await db.collection('vereinskleider_bestellformular_staende').countDocuments({ vereinId: f.vereinId })).toBe(0);
    expect(await db.collection('vereinskleider_bestellformulare').findOne({ _id: f.insertedId })).not.toHaveProperty('letzterFormularstandId');
    expect((await speichere(f)).status).toBe(201);
  });
  it('speichert kanonische Mitglieder- und Riegen-IDs im Formularstand', async () => {
    const f = await fixture();
    const m = new ObjectId(), r = new ObjectId();
    await db.collection('riegen').insertOne({ _id: r, vereinId: f.vereinId, name: 'TI', aktiv: true });
    await db.collection('clubdesk_mitglieder').insertOne({ _id: m, vereinId: f.vereinId, aktiv: true, vorname: 'Anna', nachname: 'Test', riegen: ['TI'] });
    const response = await POST({ locals: { benutzer: { id: 'test', rolle: 'admin', vereinId: f.vereinId } }, params: { id: String(f.insertedId) }, request: new Request('http://localhost/', { method: 'POST', body: JSON.stringify({ revision: 1, mitgliedId: String(m).toUpperCase(), riegenId: String(r).toUpperCase() }) }) } as never);
    expect(response.status).toBe(201);
    const { id } = await response.json();
    expect(await db.collection('vereinskleider_bestellformular_staende').findOne({ _id: new ObjectId(id) })).toMatchObject({ mitgliedId: String(m), riegenId: String(r) });
    expect(await (await f.call('historie=1')).json()).toMatchObject([{ _id: id, mitgliedId: String(m), riegenId: String(r) }]);
  });
  it('validiert und bettet ein bereitgestelltes PNG ein',async()=>{
    const f=await fixture();
    const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=';
    const vorlage=validiereFormularVorlage({...f.vorlage,twintQr:png});
    expect(vorlage.twintQr).toBe(png);
    for(const twintQr of ['https://example.org/qr.png','data:image/png;base64,AAAA','data:image/jpeg;base64,AAAA']) expect(()=>validiereFormularVorlage({...f.vorlage,twintQr})).toThrow();
    const d=await ladeDruckdaten(f.vereinId,vorlage,1);
    expect((await PDFDocument.load(await erstelleBestellformularPdf(d))).getPageCount()).toBeGreaterThan(0);
  });
  it('kennzeichnet Grössenkategorien und weist Druckkosten separat aus',async()=>{
    const f=await fixture();
    const p=f.vorlage.abschnitte[0].artikel[0];
    for(const k of ['Kinder','Damen','Herren','Unisex','',undefined]) {
      const v=validiereFormularVorlage({...f.vorlage,abschnitte:[{...f.vorlage.abschnitte[0],artikel:[{...p,groessenkategorie:k}]}]});
      expect(v.abschnitte[0].artikel[0].groessenkategorie).toBe(k || undefined);
    }
    expect(()=>validiereFormularVorlage({...f.vorlage,abschnitte:[{titel:'Test',artikel:[{...p,groessenkategorie:'falsch'}]}]})).toThrow('Ungültige Grössenkategorie.');
    p.groessenkategorie='Kinder';
    await db.collection('vereinskleider_preise').updateOne({vereinId:f.vereinId},{$set:{druckkosten:5}});
    await db.collection('vereinskleider_preise').insertOne({vereinId:f.vereinId,artikelId:String(f.b),groesseId:null,druckkosten:3,preisOffen:true});
    const d=await ladeDruckdaten(f.vereinId,f.vorlage,1);
    expect(d.abschnitte[0].positionen[0].name).toBe('Shirt – Kinder');
    expect(d.abschnitte[0].positionen[0].hinweis).toContain('M: Druckkosten CHF 5.00');
    expect(d.abschnitte[0].positionen[0].groessen[0].preis).toBe('CHF 25.00');
    expect(d.abschnitte[0].positionen[1].hinweis).toContain('Standard: Druckkosten CHF 3.00');
    expect(d.abschnitte[0].positionen[1].groessen[0].preis).toBe('Preis offen');
    await db.collection('vereinskleider_preise').updateMany({vereinId:f.vereinId},{$set:{druckkosten:0}});
    expect((await ladeDruckdaten(f.vereinId,f.vorlage,1)).abschnitte[0].positionen[0].hinweis).not.toContain('Druckkosten');
  });
  it('unterscheidet alle Preisarten und ungültige Preise',async()=>{
    const f=await fixture();const p=f.vorlage.abschnitte[0].artikel[0];
    expect(druckpreis({...p,preisart:'fix',preis:0})).toBe('CHF 0.00');
    expect(druckpreis({...p,preisart:'richtpreis',preis:12})).toBe('ca. CHF 12.00');
    for(const preis of [undefined,{preisOffen:true,verkaufspreis:12},{verkaufspreis:null},{verkaufspreis:NaN},{verkaufspreis:-1}]) expect(druckpreis(p,preis)).toBe('Preis offen');
    await db.collection('groessen').updateOne({_id:f.g},{$set:{aktiv:false}});
    await expect(f.call()).rejects.toMatchObject({status:409});
    await db.collection('artikel').updateOne({_id:f.a},{$set:{archiviert:true}});
    await expect(ladeDruckdaten(f.vereinId,f.vorlage,1)).rejects.toThrow();
  });
});
