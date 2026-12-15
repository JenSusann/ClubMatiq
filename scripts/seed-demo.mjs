import { parse } from 'dotenv';
import { readFile } from 'node:fs/promises';
import { MongoClient, ObjectId } from 'mongodb';
import { hash, argon2id } from 'argon2';
import { createHash } from 'node:crypto';

const args = process.argv.slice(2);
const reset = args.includes('--reset');
if (new Set(args).size !== args.length || args.some(a => !['--apply','--reset','--confirm=clubmatiq_demo'].includes(a)) || (args.includes('--confirm=clubmatiq_demo') !== (reset && args.includes('--apply')))) throw new Error('Reset erfordert --reset --apply --confirm=clubmatiq_demo.');
const apply = args.includes('--apply');
const config = parse(await readFile('.env.demo.local'));
const name = 'clubmatiq_demo';
if (config.MONGODB_DB_NAME !== name || !config.MONGODB_URI ||
    !/^mongodb(?:\+srv)?:\/\/clubmatiq_demo_user:/.test(config.MONGODB_URI)) {
  throw new Error('Ausschliesslich Demo-Datenbank mit separatem Demo-Benutzer erlaubt.');
}
const id = key => new ObjectId(createHash('sha256').update('clubmatiq-demo-v1:' + key).digest('hex').slice(0, 24));
const clubId = id('verein');
const vereinId = clubId.toHexString();
const now = new Date();
const roles = ['admin', 'materialverantwortlich', 'leiter', 'mitglied', 'kassier'];
const plan = [];
function add(collection, key, data) {
  plan.push({ collection, document: { _id: id(collection + ':' + key), vereinId, ...data } });
}
plan.push({ collection: 'vereine', document: { _id: clubId, name: 'Turnverein Musterhausen', kuerzel: 'TVM', adresse:{strasse:'Musterweg 1',plz:'8000',ort:'Musterhausen'},kontakt:{email:'kontakt@musterhausen.example',telefon:'',website:'https://musterhausen.example'}, erstelltAm: now, integrationen: { clubdesk: { aktiviert: false, status: 'nicht_verbunden' } } } });
for (const rolle of roles) add('benutzer', rolle, { vorname: 'Demo', nachname: rolle, email: rolle + '@clubmatiq.example', rolle, aktiv: true, erstelltAm: now });
for (const name of ['Turngeräte','Kleingeräte','Bälle','Wettkampfmaterial','Trainingshilfen','Vereinskleider','Veranstaltungsmaterial','Sonstiges']) add('kategorien', name, { name });
for (const name of ['Geräteraum','Materialschrank','Vereinslager','Kleiderlager','Wettkampflager']) add('lagerorte', name, { name });
for (const [sortierung, bezeichnung] of ['104','116','128','140','152','164','XS','S','M','L','XL','XXL'].entries()) add('groessen', bezeichnung, { bezeichnung, sortierung });
for (const name of ['ELKI','KITU','JUKO','TI','TU','TV']) add('riegen', name, { name, namensschluessel: name.toLocaleLowerCase('de-CH'), bereich: ['ELKI','KITU','JUKO'].includes(name) ? 'juko' : 'aktive', aktiv: true, erstelltAm: now, aktualisiertAm: now });


const ref = (collection, key) => id(collection + ':' + key).toHexString();
// #99: unassigned sample profiles; technical session gate stays disabled.
for (const [key, name, berechtigungen] of [
  ['inventar-leser', 'Inventar Leseteam', ['inventar:lesen']],
  ['ausleihen-leser', 'Ausleih Leseteam', ['ausleihen:lesen']],
  ['ohne-rechte', 'Ohne Fachrechte', []]
]) add('rollenprofile', key, { name, namensschluessel: name.toLocaleLowerCase('de-CH'), beschreibung: 'Fiktives Rollenprofil für Abnahmetests', berechtigungen, revision: 1, erstelltAm: now, geaendertAm: now, erstelltVon: ref('benutzer','admin'), geaendertVon: ref('benutzer','admin') });
for (const name of ['Demo Sportbedarf','Demo Textilwerk','Demo Eventmaterial']) add('lieferanten', name, {name, kontaktperson:'Demo Kontakt', email:'kontakt@lieferant.example', telefon:'', bemerkung:'Fiktiver Lieferant', erstelltAm:now, aktualisiertAm:now});
const material = [
 ['Gymnastikmatte','Turngeräte',24,45],['Sprungbrett','Turngeräte',2,350],['Turnbank','Turngeräte',4,280],['Kasten','Turngeräte',3,650],
 ['Springseil','Kleingeräte',30,8],['Gymnastikreifen','Kleingeräte',20,12],['Keule','Kleingeräte',16,15],['Balancekissen','Trainingshilfen',10,25],
 ['Fussball','Bälle',12,30],['Volleyball','Bälle',10,45],['Handball','Bälle',8,35],['Softball','Bälle',15,12],
 ['Markierungshütchen','Trainingshilfen',40,3],['Koordinationsleiter','Trainingshilfen',4,30],['Theraband','Trainingshilfen',2,12],['Stoppuhr','Wettkampfmaterial',6,25],
 ['Startnummernset','Wettkampfmaterial',3,60],['Staffelstab','Wettkampfmaterial',8,10],['Massband','Wettkampfmaterial',2,20],['Pavillon','Veranstaltungsmaterial',2,250],
 ['Festbank','Veranstaltungsmaterial',10,80],['Materialkiste','Sonstiges',0,25]
];
const clothing = [['T-Shirt',18],['Trainerjacke',55],['Trainerhose',40],['Hoodie',45],['Shorts',25],['Polo',30],['Wettkampfshirt',35],['Regenjacke',65]];
function movement(name, size, menge) {
  if (!menge) return;
  const artikelId = ref('artikel',name);
  add('lagerbewegungen',name+':'+(size??'standard'),{artikelId, groesseId:size?ref('groessen',size):null, art:'anlage', mengeDelta:menge, zeitpunkt:now, artikelName:name, ...(size?{groesseName:size}:{}), benutzerName:'Demo admin', benutzerId:ref('benutzer','admin'), referenzId:artikelId, referenzTyp:'artikel'});
}
for (const [name,category,menge,einzelwert] of material) {
  add('artikel',name,{name,kategorieId:ref('kategorien',category),lagerortId:ref('lagerorte',category==='Veranstaltungsmaterial'?'Vereinslager':category==='Wettkampfmaterial'?'Wettkampflager':category==='Turngeräte'?'Geräteraum':'Materialschrank'),lieferantId:ref('lieferanten',category==='Veranstaltungsmaterial'?'Demo Eventmaterial':'Demo Sportbedarf'),menge,einzelwert,mindestbestand:3,beschreibung:'Fiktiver Demo-Artikel',hatGroessen:false,istVereinskleidung:false,erstelltAm:now});
  movement(name,null,menge);
}
for (const [name,einzelwert] of clothing) {
  const sizes=['128','140','152','164','XS','S','M','L','XL','XXL'];
  const quantities=sizes.map((_,i)=>name==='Shorts'&&sizes[i]==='140'?2:i===0?0:i===1?1:5);
  add('artikel',name,{name,kategorieId:ref('kategorien','Vereinskleider'),lagerortId:ref('lagerorte','Kleiderlager'),lieferantId:ref('lieferanten','Demo Textilwerk'),menge:quantities.reduce((a,b)=>a+b,0),einzelwert:0,mindestbestand:0,beschreibung:'Fiktive Vereinskleidung',hatGroessen:true,istVereinskleidung:true,erstelltAm:now});
  for (const [i,size] of sizes.entries()) {
    add('artikelvarianten',name+':'+size,{artikelId:ref('artikel',name),groesseId:ref('groessen',size),menge:quantities[i],einzelwert,mindestbestand:2});
    movement(name,size,quantities[i]);
  }
}
add('vereinskleider_bestellformulare','beispiel',{titel:'Kleiderbestellung – Beispiel',aktion:'2027',hinweise:'Fiktive Testvorlage. Preise vor Ausgabe prüfen.',abschnitte:[{titel:'Jugend',riegenIds:[ref('riegen','JUKO')],artikel:[{artikelId:ref('artikel','T-Shirt'),variantenIds:['128','140','152','164'].map(s=>ref('artikelvarianten','T-Shirt:'+s)),preisart:'aktuell',hinweis:'Erstbezug gemäss Anspruch prüfen',obligatorisch:true}]},{titel:'Aktive',riegenIds:[ref('riegen','TI'),ref('riegen','TU'),ref('riegen','TV')],artikel:[{artikelId:ref('artikel','Hoodie'),variantenIds:[],preisart:'richtpreis',preis:55,hinweis:'Definitiver Preis folgt',obligatorisch:false},{artikelId:ref('artikel','Trainerjacke'),variantenIds:[],preisart:'offen',hinweis:'Preis auf Anfrage',obligatorisch:false}]}],felder:{datum:true,unterschrift:true,bemerkungen:true,gesamtbetrag:true,erstbezug:true},bestellfrist:'',zahlungshinweise:'Zahlungsinformationen folgen.',archiviert:false,revision:1,erstelltAm:now,aktualisiertAm:now,erstelltVon:ref('benutzer','admin')});
const first=['Alex','Robin','Kim','Noah','Mia','Lina','Lea','Jan','Sam','Nina'];
const last=['Muster','Beispiel','Testperson','Demoperson'];
const groups=['ELKI','KITU','JUKO','TI','TU','TV'];
// ClubDesk-Testgruppen mit getrennten Funktionen und bestehenden Riegenzuordnungen (#126).
for (const gruppe of groups) {
  add('clubdesk_gruppenzuordnungen', gruppe+':mitglied', {gruppe,funktion:null,riegeId:id('riegen:'+gruppe),erstelltAm:now});
  add('clubdesk_gruppenzuordnungen', gruppe+':leitung', {gruppe,funktion:'Leitung',riegeId:id('riegen:'+gruppe),erstelltAm:now});
}
for(let i=0;i<40;i++) {
  const key='DEMO-'+String(i+1).padStart(3,'0');
  add('clubdesk_mitglieder',key,{clubdeskId:key,herkunft:'clubdesk',clubdeskHauptgruppe:groups[i%6],clubdeskGruppen:i%7===0?[groups[i%6],groups[(i+1)%6]+' (Leitung)']:[groups[i%6]],clubdeskGruppendetails:i%7===0?[{gruppe:groups[i%6],funktion:null},{gruppe:groups[(i+1)%6],funktion:'Leitung'},{gruppe:groups[i%6],funktion:'Leitung'}]:[{gruppe:groups[i%6],funktion:null},{gruppe:groups[i%6],funktion:'Mitglied'}],anrede:'',vorname:first[i%10],nachname:last[Math.floor(i/10)],adresse:'',ort:'Musterhausen',plz:'',status:'Aktiv',aktiv:true,importiertAm:now,erstbezugsRabattIds:[],riegen:i%7===0?[groups[i%6],groups[(i+1)%6]]:[groups[i%6]]});
}
// Deterministische Testmitglieder für manuelle Mitgliederverwaltung (#72).
for (const [key, vorname, riegen, aktiv, beansprucht] of [
  ['manuell-verfuegbar','Erstbezug Verfügbar',['TI'],true,false],
  ['manuell-beansprucht','Erstbezug Beansprucht',['TU'],true,true],
  ['manuell-ohne-anspruch','Erstbezug Ohne Anspruch',['ELKI'],true,false],
  ['manuell-inaktiv','Erstbezug Inaktiv',['TV'],false,false]
]) {
  const anspruch = 'gruppe:demo-erstbezug';
  add('clubdesk_mitglieder',key,{
    herkunft:'manuell',anrede:'',vorname,nachname:'Testmitglied',adresse:'',ort:'Musterhausen',plz:'',
    status:'',aktiv,importiertAm:now,riegen,erstbezugsRabattIds:beansprucht?[anspruch]:[],
    erstbezugsAenderungen:beansprucht?[{anspruch,beansprucht:true,datum:now,benutzer:ref('benutzer','admin')}]:[]
  });
}
const rabattBasis={geltungsbereich:'artikel',artikelIds:[ref('artikel','T-Shirt')],kategorieIds:[],gueltigAb:null,gueltigBis:null,kombinierbar:false,aktiv:true,erstelltAm:now,aktualisiertAm:now};
add('rabattregeln','erstbezug',{...rabattBasis,name:'Erstbezug T-Shirt',rabattart:'fixpreis',wert:0,riegen:['TI','TU','TV'],maximaleMenge:1,einmaligProMitglied:true,anspruchsgruppe:'demo-erstbezug'});
add('rabattregeln','riegenrabatt',{...rabattBasis,name:'Riegenrabatt 20 %',rabattart:'prozent',wert:20,riegen:['TI','TU','TV'],maximaleMenge:null,einmaligProMitglied:false});

for (const [name,einzelwert] of clothing) {
  for (const size of ['128','140','152','164','XS','S','M','L','XL','XXL']) {
    const offen = name === 'Regenjacke';
    add('vereinskleider_preise',name+':'+size,{artikelId:ref('artikel',name),groesseId:ref('groessen',size),preistyp:offen?'variabel':'fix',druckkosten:5,verkaufspreis:offen?null:einzelwert+10,preisOffen:offen,erstelltAm:now,aktualisiertAm:now});
  }
}
const loans = [
  {key:'offen',name:'Gymnastikmatte',person:'Alex Muster',menge:4,returned:0,due:7},
  {key:'teilweise',name:'Volleyball',person:'Robin Muster',menge:5,returned:2,due:3},
  {key:'abgeschlossen',name:'Staffelstab',person:'Kim Muster',menge:4,returned:4,due:-1},
  {key:'ueberfaellig',name:'Springseil',person:'Noah Muster',menge:6,returned:0,due:-2}
];
const day = offset => new Date(now.getTime()+offset*86400000);
const date = offset => day(offset).toISOString().slice(0,10);

const sales = [
 {key:'preis206-1',name:'Hoodie',size:'M',menge:2,direct:0,price:55,paid:true,payment:'twint',buyer:'Luca Beispiel'},
 {key:'preis206-2',name:'Hoodie',size:'M',menge:1,direct:0,price:55,paid:false,payment:'rechnung',buyer:'Nina Beispiel'},
 {key:'preis206-3',name:'Hoodie',size:'M',menge:3,direct:0,price:55,paid:false,payment:'rechnung',buyer:'Sam Beispiel',ohneBeleg:true},
 {key:'preis206-4',name:'Hoodie',size:'M',menge:1,direct:0,price:55,paid:false,payment:'rechnung',buyer:'Lea Beispiel',ohneBeleg:true},
 {key:'erstbezug',name:'T-Shirt',size:'S',menge:1,direct:1,price:28,paid:true,payment:'bar',buyer:'Noah Muster',member:4,discount:'erstbezug'},
 {key:'riegenrabatt',name:'T-Shirt',size:'XL',menge:1,direct:1,price:28,paid:true,payment:'twint',buyer:'Mia Muster',member:5,discount:'riegenrabatt'},
 {key:'regulaer',name:'T-Shirt',size:'XXL',menge:1,direct:1,price:28,paid:true,payment:'bar',buyer:'Lina Muster',member:6},
 {key:'twint',name:'T-Shirt',size:'M',menge:2,direct:2,price:28,paid:true,payment:'twint',buyer:'Alex Muster'},
 {key:'bar',name:'Hoodie',size:'L',menge:1,direct:1,price:55,paid:true,payment:'bar',buyer:'Robin Muster'},
 {key:'bestellung',name:'Trainerjacke',size:'128',menge:2,direct:0,price:65,paid:false,partial:30,payment:'rechnung',buyer:'Kim Muster'},
 {key:'gemischt',name:'Shorts',size:'140',menge:3,direct:1,price:35,paid:false,payment:'rechnung',buyer:'Noah Muster'},
 {key:'preis-offen',name:'Regenjacke',size:'S',menge:1,direct:0,price:null,paid:false,payment:'rechnung',buyer:'Mia Muster'},
 {key:'storno-ohne-beleg',name:'Polo',size:'128',menge:2,direct:0,price:40,paid:false,payment:'rechnung',buyer:'Lea Muster',ohneBeleg:true,storno:2},
 {key:'storno-mit-beleg',name:'Trainerhose',size:'128',menge:2,direct:0,price:50,paid:false,partial:30,payment:'rechnung',buyer:'Jan Muster',storno:2},
 {key:'teil-storno',name:'Wettkampfshirt',size:'128',menge:3,direct:0,price:45,paid:false,payment:'rechnung',buyer:'Sam Muster',storno:1}
];
add('vereinskleider_sammelbestellungen','demo-reserve',{lieferantId:ref('lieferanten','Demo Textilwerk'),lieferantName:'Demo Textilwerk',status:'entwurf',positionen:[{artikelId:ref('artikel','Polo'),groesseId:ref('groessen','M'),artikelname:'Polo',menge:4,geliefertMenge:0,kundenbedarfMenge:0,lagerreserveMenge:4}],bemerkung:'Demo: Lagerreserve',erstelltAm:now,aktualisiertAm:now});
add('vereinskleider_sammelbestellungen','demo-kundenbedarf',{lieferantId:ref('lieferanten','Demo Textilwerk'),lieferantName:'Demo Textilwerk',status:'bestellt',positionen:[{artikelId:ref('artikel','Trainerjacke'),groesseId:ref('groessen','128'),artikelname:'Trainerjacke',menge:3,geliefertMenge:0,kundenbedarfMenge:2,lagerreserveMenge:1},{artikelId:ref('artikel','Shorts'),groesseId:ref('groessen','140'),artikelname:'Shorts',menge:3,geliefertMenge:0,kundenbedarfMenge:2,lagerreserveMenge:1}],bemerkung:'Demo: Kundenbedarf und Lagerreserve',bestelltAm:now,erstelltAm:now,aktualisiertAm:now});
for(const [artikelName,rolle,beschreibung,status,notiz] of [
 ['Gymnastikmatte','mitglied','Naht am Rand aufgegangen.','offen',''],
 ['Sprungbrett','leiter','Rutschfester Belag löst sich.','in_bearbeitung','Materialverantwortliche prüfen eine Reparatur.'],
 ['Volleyball','leiter','Ball verliert Luft am Ventil.','erledigt','Ventil geprüft und repariert.']
]) {
  const bearbeitet=status!=='offen';
  const erstelltAm=new Date(now.getTime()-86400000);
  const bearbeiter={bearbeitetVonId:ref('benutzer','materialverantwortlich'),bearbeitetVonName:'Demo materialverantwortlich'};
  add('schadensmeldungen',artikelName,{artikelId:ref('artikel',artikelName),artikelName,beschreibung,fotos:[],gemeldetVonId:ref('benutzer',rolle),gemeldetVonName:'Demo '+rolle,status,bearbeitungsnotiz:notiz,erstelltAm,aktualisiertAm:bearbeitet?now:erstelltAm,...(bearbeitet?{...bearbeiter,bearbeitungsverlauf:[{datum:now,alterStatus:'offen',alteNotiz:'',neuerStatus:status,notiz,...bearbeiter}]}:{})});
}
const client = new MongoClient(config.MONGODB_URI);
try {
  await client.connect();
  const db = client.db(name);
  const status = await db.command({ connectionStatus: 1 });
  const auth = status.authInfo;
  if (auth.authenticatedUsers.length !== 1 || auth.authenticatedUsers[0].user !== 'clubmatiq_demo_user' ||
      auth.authenticatedUserRoles.length !== 1 || auth.authenticatedUserRoles[0].role !== 'readWrite' ||
      auth.authenticatedUserRoles[0].db !== name) throw new Error('Demo-Rollenprüfung fehlgeschlagen.');
  console.log('Zieldatenbank:', name);
  for (const collection of new Set(plan.map(p => p.collection))) {
    console.log(collection + ': ' + plan.filter(p => p.collection === collection).length + ' vorgesehene Datensätze');
  }
  console.log('ausleihen: ' + loans.length + ' vorgesehene Geschäftsvorfälle');
  console.log('vereinskleider_verkaeufe: '+sales.length+' vorgesehene Geschäftsvorfälle');
  console.log('vereinskleider_rechnungen: '+sales.filter(s=>s.price!==null&&!s.ohneBeleg).length+' vorgesehene Rechnungen');
  console.log('inventuren: 4 vorgesehene Inventuren (offen, abgeschlossen, storniert)');
  const resetCollections = ['rollenprofile','rollenhistorie','vereinskleider_bestellformulare','vereinskleider_bestellformular_staende','passwort_reset_limits','passwort_reset_anfragen','clubdesk_mitglieder','lieferanten','riegen','ausleihen','vereine','schadensmeldungen','lagerbewegungen','kategorien','inventarbewertung_aufnahmen','artikelvarianten','rabattregeln','vereinskleider_preise','vereinskleider_rechnungen','benutzer','vereinskleider_gutschriften','vereinskleider_verkaeufe','artikel','clubdesk_gruppenzuordnungen','inventuren','einladungen','vereinskleider_sammelbestellungen','sessions','lagerorte','inventurpositionen','bildUploads','inventurprotokoll','vereinskleider_rechnungsnummern','vereinskleider_preiskorrekturauftraege','groessen'];
  if(reset) {
    const actual=(await db.listCollections({}, {nameOnly:true}).toArray()).map(c=>c.name);
    if(actual.some(c=>!resetCollections.includes(c))) throw new Error('Unbekannte Collection: Reset abgebrochen.');
    for(const c of actual) console.log('Reset '+c+': '+await db.collection(c).countDocuments({})+' Dokumente');
  }
  if (apply && !reset) throw new Error('Erweiterter Usability-Seed erfordert einen bestätigten Demo-Reset; bestehende Daten werden nicht migriert.');
  if (!apply) {
    console.log('Vorschau: keine Änderungen.');
  } else {
    const passwords = roles.map(r => config['DEMO_PASSWORD_' + r.toUpperCase()]);
    if (passwords.some(p => !p || p.length < 16) || new Set(passwords).size !== roles.length) throw new Error('Fünf unterschiedliche Demo-Passwörter mit mindestens 16 Zeichen in .env.demo.local erforderlich.');
    for (const p of plan.filter(p => p.collection === 'benutzer')) {
      p.document.passwortHash = await hash(passwords[roles.indexOf(p.document.rolle)], { type: argon2id });
    }
    const session = client.startSession();
    try {
      await session.withTransaction(async () => {
        if(reset) {
          for(const c of resetCollections) await db.collection(c).deleteMany({}, {session});
        }
        for (const {collection, document} of plan) {
          const existing = await db.collection(collection).findOne({_id: document._id}, {session});
          if (existing && (collection === 'vereine' ? existing.name !== document.name : existing.vereinId !== vereinId)) throw new Error('ID-Konflikt: ' + collection);
          if (collection === 'benutzer') {
            const other = await db.collection(collection).findOne({email: document.email, _id: {$ne: document._id}}, {session});
            if (other) throw new Error('Demo-E-Mail bereits vergeben.');
          }
          const {_id, ...fields} = document;
          await db.collection(collection).updateOne({_id}, {$setOnInsert: fields}, {upsert: true, session});
        }
        for (const loan of loans) {
          const _id = id('ausleihen:'+loan.key);
          const existing = await db.collection('ausleihen').findOne({_id},{session});
          if (existing) {
            if (existing.vereinId !== vereinId) throw new Error('Ausleih-ID-Konflikt.');
            continue;
          }
          const artikelId = ref('artikel',loan.name);
          const result = await db.collection('artikel').updateOne({_id:new ObjectId(artikelId),vereinId,hatGroessen:false,archiviert:{$ne:true},menge:{$gte:loan.menge}},{$inc:{menge:loan.returned-loan.menge}},{session});
          if (result.matchedCount !== 1) throw new Error('Demo-Ausleihe: Bestand fehlt.');
          const status = loan.returned===loan.menge?'abgeschlossen':loan.returned?'teilweise':'offen';
          await db.collection('ausleihen').insertOne({_id,vereinId,artikelId,groesseId:null,person:loan.person,menge:loan.menge,ausleihdatum:date(-5),rueckgabedatum:date(loan.due),bemerkung:'Fiktive Demo-Ausleihe',status,zurueckgegeben:loan.returned,erstelltAm:now,...(loan.returned?{rueckgaben:[{menge:loan.returned,datum:now}],letzteRueckgabeAm:now}:{}),...(status==='abgeschlossen'?{abgeschlossenAm:now}:{})},{session});
          for (const [art,mengeDelta] of [['ausleihe',-loan.menge],['rueckgabe',loan.returned]]) {
            if (!mengeDelta) continue;
            await db.collection('lagerbewegungen').insertOne({_id:id('loan-movement:'+loan.key+':'+art),vereinId,artikelId,groesseId:null,art,mengeDelta,zeitpunkt:now,artikelName:loan.name,benutzerName:'Demo admin',benutzerId:ref('benutzer','admin'),referenzId:_id.toHexString(),referenzTyp:'ausleihe'},{session});
          }
        }
        for (const sale of sales) {
          const _id = id('demo-sale:'+sale.key);
          const existing = await db.collection('vereinskleider_verkaeufe').findOne({_id},{session});
          if (existing) {
            if (existing.vereinId !== vereinId) throw new Error('Verkaufs-ID-Konflikt.');
            continue;
          }
          const artikelId=ref('artikel',sale.name), groesseId=ref('groessen',sale.size);
          const artikel=await db.collection('artikel').findOne({_id:new ObjectId(artikelId),vereinId,istVereinskleidung:true,archiviert:{$ne:true}},{session});
          const variante=await db.collection('artikelvarianten').findOne({artikelId,groesseId,vereinId,aktiv:{$ne:false}},{session});
          const preis=await db.collection('vereinskleider_preise').findOne({artikelId,groesseId,vereinId},{session});
          if (!artikel || !variante || !preis || preis.verkaufspreis!==sale.price || (preis.preisOffen===true)!==(sale.price===null)) throw new Error('Demo-Verkauf: Artikel oder Preis abweichend.');
          if(sale.direct) {
            if(variante.menge-sale.direct<1) throw new Error('Demo-Verkauf: Anprobierreserve unterschritten.');
            for(const [collection,filter] of [['artikel',{_id:new ObjectId(artikelId),vereinId}],['artikelvarianten',{_id:variante._id,vereinId}]]) {
              const result=await db.collection(collection).updateOne({...filter,menge:{$gte:sale.direct}},{$inc:{menge:-sale.direct}},{session});
              if(result.modifiedCount!==1) throw new Error('Demo-Verkauf: Bestand fehlt.');
            }
          }
          const bestellMenge=sale.menge-sale.direct;
          const positionen=[];
          for(const [verkaufsart,menge] of [['direkt',sale.direct],['bestellung',bestellMenge]]) {
            if(menge) positionen.push({artikelId,groesseId,artikelname:sale.name,menge,einzelpreis:sale.price,...(sale.price===null?{preisOffen:true}:{}),positionsbetrag:menge*(sale.price??0),verkaufsart});
          }
          const zwischentotal=sale.menge*(sale.price??0);
          const rabattTotal=sale.discount==='erstbezug'?28:sale.discount==='riegenrabatt'?5.6:0;
          const endbetrag=(Math.round(zwischentotal*100)-Math.round(rabattTotal*100))/100;
          const mitglied=sale.member?plan.find(p=>p.collection==='clubdesk_mitglieder'&&p.document.clubdeskId?.endsWith('-'+String(sale.member).padStart(3,'0')))?.document:null;
          if(sale.member&&!mitglied) throw new Error('Demo-Mitglied fehlt.');
          const regel=sale.discount?plan.find(p=>p.collection==='rabattregeln'&&String(p.document._id)===ref('rabattregeln',sale.discount))?.document:null;
          if(sale.discount&&!regel) throw new Error('Demo-Rabatt fehlt.');
          if(regel&&!mitglied.riegen.some(r=>regel.riegen.includes(r))) throw new Error('Demo-Rabatt: Mitglied nicht anspruchsberechtigt.');
          const rabatte=regel?[{rabattId:String(regel._id),name:regel.name,betrag:rabattTotal,...(regel.einmaligProMitglied?{einmaligProMitglied:true}:{})}]:[];
          const anspruch=regel?.einmaligProMitglied?'gruppe:'+regel.anspruchsgruppe:null;
          if(anspruch) {
            const result=await db.collection('clubdesk_mitglieder').updateOne({_id:mitglied._id,vereinId,erstbezugsRabattIds:{$ne:anspruch}},{$addToSet:{erstbezugsRabattIds:anspruch}},{session});
            if(result.modifiedCount!==1) throw new Error('Demo-Erstbezug bereits beansprucht.');
          }
          const bezahltBetrag=sale.paid?endbetrag:(sale.partial??0);
          await db.collection('vereinskleider_verkaeufe').insertOne({_id,vereinId,verkaufsart:bestellMenge?(sale.direct?'gemischt':'bestellung'):'direkt',status:bestellMenge?'offen':'abgeschlossen',preisOffen:sale.price===null,offenePreispositionen:sale.price===null?1:0,direktMenge:sale.direct,bestellMenge,kaeufer:mitglied?mitglied.vorname+' '+mitglied.nachname:sale.buyer,...(mitglied?{mitgliedId:String(mitglied._id),clubdeskId:mitglied.clubdeskId}:{}),riegen:mitglied?mitglied.riegen:['TI'],zahlungsart:sale.payment,zahlungsstatus:sale.price===null?'preis_offen':sale.paid?'bezahlt':bezahltBetrag>0?'teilweise_bezahlt':'offen',bezahltBetrag,zahlungen:bezahltBetrag>0?[{betrag:bezahltBetrag,datum:now,zahlungsart:sale.paid?sale.payment:'bar'}]:[],bemerkung:'Fiktiver Demo-Verkauf',positionen,rabatte,...(anspruch?{erstbezugsIds:[anspruch],erstbezugsPositionen:[{anspruch,rabattId:String(regel._id),positionsIndex:0,rabattBetrag:rabattTotal}]}:{}),zusaetzlicherRabatt:0,zwischentotal,rabattTotal,endbetrag,restbetragBekannt:endbetrag-bezahltBetrag,erstelltAm:now,aktualisiertAm:now},{session});
          if(sale.direct) await db.collection('lagerbewegungen').insertOne({_id:id('sale-movement:'+sale.key),vereinId,artikelId,groesseId,art:'verkauf',mengeDelta:-sale.direct,zeitpunkt:now,artikelName:sale.name,groesseName:sale.size,benutzerName:'Demo admin',benutzerId:ref('benutzer','admin'),referenzId:_id.toHexString(),referenzTyp:'verkauf'},{session});
        }
        for (const {key} of sales.filter(s=>s.price!==null&&!s.ohneBeleg)) {
          const _id=id('demo-invoice:'+key);
          const invoices=db.collection('vereinskleider_rechnungen');
          const existing=await invoices.findOne({_id},{session});
          if(existing) {
            if(existing.vereinId!==vereinId) throw new Error('Rechnungs-ID-Konflikt.');
            continue;
          }
          const verkaufId=id('demo-sale:'+key).toHexString();
          const verkaeufe=db.collection('vereinskleider_verkaeufe');
          const v=await verkaeufe.findOne({_id:new ObjectId(verkaufId),vereinId},{session});
          if(!v || v.status==='storniert' || v.preisOffen || v.rechnungId || v.trancheRechnungIds?.length) throw new Error('Demo-Rechnung: Verkauf nicht verrechenbar.');
          const cents=x=>Math.round(x*100);
          if(!Number.isFinite(v.endbetrag)||!Number.isFinite(v.bezahltBetrag)||v.bezahltBetrag<0||v.bezahltBetrag>v.endbetrag||v.zahlungen.reduce((sum,z)=>sum+cents(z.betrag),0)!==cents(v.bezahltBetrag)) throw new Error('Demo-Rechnung: Zahlungsstand ungültig.');
          const jahr=now.getFullYear();
          const counter=await db.collection('vereinskleider_rechnungsnummern').findOneAndUpdate({_id:vereinId+':'+jahr},{$inc:{nummer:1},$setOnInsert:{vereinId,jahr}},{upsert:true,returnDocument:'after',session});
          if(!counter||!Number.isSafeInteger(counter.nummer)) throw new Error('Rechnungsnummer fehlt.');
          const status=v.bezahltBetrag===v.endbetrag?'bezahlt':v.bezahltBetrag>0?'teilweise_bezahlt':'offen';
          const verein=await db.collection('vereine').findOne({_id:clubId},{session});
          const aussteller={name:verein.name,kuerzel:verein.kuerzel,adresse:verein.adresse??{strasse:'',plz:'',ort:''},kontakt:verein.kontakt??{email:'',telefon:'',website:''},logo:null};
          await invoices.insertOne({_id,vereinId,verkaufId,aussteller,rechnungsnummer:jahr+'-'+String(counter.nummer).padStart(5,'0'),empfaenger:v.kaeufer,riegen:v.riegen,zahlungsart:v.zahlungsart,bemerkung:v.bemerkung,positionen:v.positionen,rabatte:v.rabatte,zusaetzlicherRabatt:v.zusaetzlicherRabatt,zwischentotal:v.zwischentotal,rabattTotal:v.rabattTotal,gesamtbetrag:v.endbetrag,bezahltBetrag:v.bezahltBetrag,zahlungen:v.zahlungen,status,erstelltAm:now,aktualisiertAm:now,clubdeskExportStatus:'nicht_exportiert'},{session});
          const result=await verkaeufe.updateOne({_id:v._id,vereinId,rechnungId:{$exists:false},trancheRechnungIds:{$exists:false}},{$set:{rechnungId:_id.toHexString(),aktualisiertAm:now}},{session});
          if(result.modifiedCount!==1) throw new Error('Demo-Rechnung: Verkaufsreferenz konnte nicht gespeichert werden.');
        }
        // Fiktive Retouren gemäss Retouren-API: Originalverkauf und Zahlung
        // bleiben erhalten; Gutschrift und Rückerstattung werden separat geführt.
        for (const scenario of (reset ? [
          {key:'bar',menge:1,erstattet:false},
          {key:'twint',menge:1,erstattet:true}
        ] : [])) {
          const verkaufId=id('demo-sale:'+scenario.key);
          const rechnungId=id('demo-invoice:'+scenario.key);
          const retourId=id('demo-retoure:'+scenario.key);
          const gutschriftId=id('demo-gutschrift:'+scenario.key);
          const verkaeufe=db.collection('vereinskleider_verkaeufe');
          const rechnungen=db.collection('vereinskleider_rechnungen');
          const gutschriften=db.collection('vereinskleider_gutschriften');
          const v=await verkaeufe.findOne({_id:verkaufId,vereinId},{session});
          const r=await rechnungen.findOne({_id:rechnungId,vereinId,verkaufId:String(verkaufId)},{session});
          const p=v?.positionen?.[0];
          if(!p || !r || v.rechnungId!==String(rechnungId) || p.verkaufsart!=='direkt' ||
             p.menge<scenario.menge || v.rabattTotal!==0 || v.rabatte?.length ||
             v.retouren?.length || r.gutgeschriebenBetrag || r.bezahltBetrag!==r.gesamtbetrag ||
             r.positionen?.length!==1 || r.positionen[0].artikelId!==p.artikelId ||
             r.positionen[0].groesseId!==p.groesseId || r.positionen[0].einzelpreis!==p.einzelpreis ||
             r.positionen[0].menge!==p.menge || !Number.isSafeInteger(Math.round(p.einzelpreis*100)) ||
             !(p.einzelpreis>0)) throw new Error('Demo-Retoure: inkonsistenter Ausgangsbeleg.');
          const betrag=Math.round(p.einzelpreis*100)*scenario.menge/100;
          const netto=(Math.round(r.gesamtbetrag*100)-Math.round(betrag*100))/100;
          if(netto<0) throw new Error('Demo-Retoure: Betrag zu hoch.');
          const benutzerId=ref('benutzer','admin');
          const retoure={_id:String(retourId),positionsIndex:0,artikelId:p.artikelId,groesseId:p.groesseId,menge:scenario.menge,betrag,grund:'falsche_groesse',wiederverkaufbar:true,bemerkung:'Fiktive Demo-Retoure',datum:now,erfasstAm:now,erfasstVon:benutzerId,rechnungId:String(rechnungId)};
          for(const [collection,filter] of [
            ['artikel',{_id:new ObjectId(p.artikelId),vereinId}],
            ['artikelvarianten',{artikelId:p.artikelId,groesseId:p.groesseId,vereinId,aktiv:{$ne:false}}]
          ]) {
            const result=await db.collection(collection).updateOne(filter,{$inc:{menge:scenario.menge}},{session});
            if(result.modifiedCount!==1) throw new Error('Demo-Retoure: Bestandskorrektur fehlgeschlagen.');
          }
          const vUpdate=await verkaeufe.updateOne({_id:verkaufId,vereinId,retouren:{$exists:false}},{$set:{retouren:[retoure],aktualisiertAm:now}},{session});
          const rUpdate=await rechnungen.updateOne({_id:rechnungId,vereinId,gutgeschriebenBetrag:{$exists:false}},{$set:{gutgeschriebenBetrag:betrag,rueckerstattungOffen:scenario.erstattet?0:betrag,status:netto===0?'storniert':'bezahlt',aktualisiertAm:now}},{session});
          if(vUpdate.modifiedCount!==1 || rUpdate.modifiedCount!==1) throw new Error('Demo-Retoure: Belegkorrektur fehlgeschlagen.');
          await gutschriften.insertOne({_id:gutschriftId,vereinId,verkaufId:String(verkaufId),rechnungId:String(rechnungId),rechnungsnummer:r.rechnungsnummer,gutschriftnummer:'GS-'+String(gutschriftId).slice(-12).toUpperCase(),aussteller:r.aussteller,positionsIndex:0,artikelId:p.artikelId,groesseId:p.groesseId,artikelname:p.artikelname,menge:scenario.menge,einzelpreis:p.einzelpreis,betrag,grund:'Retoure: falsche_groesse',retourId:String(retourId),erstelltAm:now,status:'erstellt',pdfStatus:'ausstehend',clubdeskExportStatus:'nicht_exportiert',...(scenario.erstattet?{bearbeitungsstatus:'rueckerstattet',rueckerstattetBetrag:betrag,rueckerstattungen:[{betrag,datum:now,zahlungsart:'twint',bemerkung:'Fiktive Demo-Rückerstattung (keine Zahlung)',erfasstAm:now,erfasstVon:benutzerId}],abgeschlossenAm:now,abgeschlossenVon:benutzerId}:{})},{session});
          const groesse=await db.collection('groessen').findOne({_id:new ObjectId(p.groesseId),vereinId},{session});
          await db.collection('lagerbewegungen').insertOne({_id:id('demo-retourenbewegung:'+scenario.key),vereinId,artikelId:p.artikelId,groesseId:p.groesseId,art:'rueckgabe',mengeDelta:scenario.menge,zeitpunkt:now,artikelName:p.artikelname,groesseName:groesse?.bezeichnung,benutzerName:'Demo admin',benutzerId,referenzId:String(retourId),referenzTyp:'vereinskleider-retoure'},{session});
        }
        // Stornierungen nicht übergebener Bestellungen gemäss Stornierungs-API.
        // Keine physische Bestandsbewegung; Originalrechnungen bleiben erhalten.
        for (const sale of sales.filter(s=>reset&&s.storno)) {
          const verkaufId=id('demo-sale:'+sale.key);
          const verkaeufe=db.collection('vereinskleider_verkaeufe');
          const rechnungen=db.collection('vereinskleider_rechnungen');
          const v=await verkaeufe.findOne({_id:verkaufId,vereinId},{session});
          const p=v?.positionen?.[0];
          if(!p || v.positionen.length!==1 || p.verkaufsart!=='bestellung' ||
             p.menge!==sale.menge || p.einzelpreis!==sale.price || p.preisOffen ||
             (p.uebergebenMenge??0)!==0 || (p.reserviertMenge??0)!==0 ||
             v.rabattTotal!==0 || v.stornierungen?.length ||
             !Number.isSafeInteger(sale.storno) || sale.storno<1 || sale.storno>p.menge ||
             p.positionsbetrag!==p.menge*p.einzelpreis || v.endbetrag!==p.positionsbetrag ||
             v.zwischentotal!==p.positionsbetrag) throw new Error('Demo-Storno: Ausgangsposition inkonsistent.');
          const menge=sale.storno, betrag=Math.round(p.einzelpreis*100)*menge/100;
          const restMenge=p.menge-menge, netto=v.endbetrag-betrag;
          const grund='Fiktive Demo-Bestellstornierung';
          if(sale.ohneBeleg) {
            if(v.rechnungId || v.bezahltBetrag!==0 || v.zahlungen?.length) throw new Error('Demo-Storno: unerwarteter Beleg oder Zahlung.');
          } else {
            const rechnungId=id('demo-invoice:'+sale.key);
            const r=await rechnungen.findOne({_id:rechnungId,vereinId,verkaufId:String(verkaufId)},{session});
            const bp=r?.positionen?.[0];
            if(!r || v.rechnungId!==String(rechnungId) || r.status==='storniert' ||
               r.gutgeschriebenBetrag || r.gesamtbetrag!==v.endbetrag ||
               r.bezahltBetrag!==v.bezahltBetrag || r.bezahltBetrag<0 || r.bezahltBetrag>r.gesamtbetrag ||
               r.positionen.length!==1 || !bp || bp.artikelId!==p.artikelId ||
               bp.groesseId!==p.groesseId || bp.menge!==p.menge || bp.einzelpreis!==p.einzelpreis ||
               bp.verkaufsart!=='bestellung') throw new Error('Demo-Storno: Rechnung inkonsistent.');
            const status=netto===0?'storniert':r.bezahltBetrag>=netto?'bezahlt':r.bezahltBetrag>0?'teilweise_bezahlt':'offen';
            const result=await rechnungen.updateOne({_id:rechnungId,vereinId,gutgeschriebenBetrag:{$exists:false}},{$set:{gutgeschriebenBetrag:betrag,rueckerstattungOffen:Math.max(0,r.bezahltBetrag-netto),status,aktualisiertAm:now}},{session});
            if(result.modifiedCount!==1) throw new Error('Demo-Storno: Rechnungskorrektur fehlgeschlagen.');
            const gs=id('demo-storno-gutschrift:'+sale.key);
            await db.collection('vereinskleider_gutschriften').insertOne({_id:gs,vereinId,verkaufId:String(verkaufId),rechnungId:String(rechnungId),rechnungsnummer:r.rechnungsnummer,gutschriftnummer:'GS-'+String(gs).slice(-12).toUpperCase(),aussteller:r.aussteller,positionsIndex:0,artikelId:p.artikelId,groesseId:p.groesseId,artikelname:p.artikelname,menge,einzelpreis:p.einzelpreis,betrag,grund,erstelltAm:now,status:'erstellt',pdfStatus:'ausstehend',clubdeskExportStatus:'nicht_exportiert'},{session});
          }
          const result=await verkaeufe.updateOne({_id:verkaufId,vereinId,stornierungen:{$exists:false}},{$set:{
            positionen:[{...p,menge:restMenge,positionsbetrag:netto,reserviertMenge:0,storniertMenge:menge}],
            zwischentotal:netto,endbetrag:netto,bestellMenge:restMenge,status:restMenge?'offen':'storniert',aktualisiertAm:now,
            stornierungen:[{positionsIndex:0,menge,grund,storniertAm:now,storniertVon:ref('benutzer','admin'),storniertVonName:'Demo admin'}]
          }},{session});
          if(result.modifiedCount!==1) throw new Error('Demo-Storno: Verkaufskorrektur fehlgeschlagen.');
        }
        // Teil- und Komplettlieferung mit Kundenreservierung und Anprobierreserve.
        for (const lieferung of (reset ? [
          {key:'teilgeliefert',name:'Wettkampfshirt',size:'128',bestellt:3,geliefert:2,kundenbedarf:2,sale:'teil-storno'},
          {key:'vollgeliefert',name:'Regenjacke',size:'S',bestellt:2,geliefert:2,kundenbedarf:1,sale:'preis-offen'}
        ] : [])) {
          const bestellId=id('vereinskleider_sammelbestellungen:demo-'+lieferung.key);
          const artikelId=ref('artikel',lieferung.name),groesseId=ref('groessen',lieferung.size);
          const verkaeufe=db.collection('vereinskleider_verkaeufe');
          const v=await verkaeufe.findOne({_id:id('demo-sale:'+lieferung.sale),vereinId},{session});
          const p=v?.positionen?.[0];
          if(!p || v.status!=='offen' || p.verkaufsart!=='bestellung' ||
             p.artikelId!==artikelId || p.groesseId!==groesseId ||
             p.menge!==lieferung.kundenbedarf || (p.uebergebenMenge??0)!==0 ||
             (p.reserviertMenge??0)!==0) throw new Error('Demo-Wareneingang: Kundenbedarf inkonsistent.');
          const variante=await db.collection('artikelvarianten').findOne({vereinId,artikelId,groesseId,aktiv:{$ne:false}},{session});
          if(!variante || !Number.isSafeInteger(variante.menge) || variante.menge<0 ||
             lieferung.geliefert>lieferung.bestellt) throw new Error('Demo-Wareneingang: ungültiger Bestand.');
          const reserviert=Math.min(lieferung.geliefert,Math.max(0,variante.menge+lieferung.geliefert-1),p.menge);
          const a=await db.collection('artikel').updateOne({_id:new ObjectId(artikelId),vereinId,hatGroessen:true},{$inc:{menge:lieferung.geliefert}},{session});
          const b=await db.collection('artikelvarianten').updateOne({_id:variante._id,vereinId,menge:variante.menge},{$inc:{menge:lieferung.geliefert}},{session});
          if(a.modifiedCount!==1 || b.modifiedCount!==1) throw new Error('Demo-Wareneingang: Bestandsbuchung fehlgeschlagen.');
          if(reserviert) {
            const result=await verkaeufe.updateOne({_id:v._id,vereinId},{$set:{'positionen.0.reserviertMenge':reserviert}},{session});
            if(result.modifiedCount!==1) throw new Error('Demo-Wareneingang: Reservierung fehlgeschlagen.');
          }
          const voll=lieferung.bestellt===lieferung.geliefert;
          const bestelltAm=new Date(now.getTime()-86400000);
          await db.collection('vereinskleider_sammelbestellungen').insertOne({_id:bestellId,vereinId,lieferantId:ref('lieferanten','Demo Textilwerk'),lieferantName:'Demo Textilwerk',status:voll?'geliefert':'bestellt',positionen:[{artikelId,groesseId,artikelname:lieferung.name,menge:lieferung.bestellt,geliefertMenge:lieferung.geliefert,kundenbedarfMenge:lieferung.kundenbedarf,lagerreserveMenge:lieferung.bestellt-lieferung.kundenbedarf}],bemerkung:'Fiktiver Demo-Wareneingang',erstelltAm:bestelltAm,bestelltAm,aktualisiertAm:now,...(voll?{geliefertAm:now}:{})},{session});
          await db.collection('lagerbewegungen').insertOne({_id:id('demo-wareneingang:'+lieferung.key),vereinId,artikelId,groesseId,art:'wareneingang',mengeDelta:lieferung.geliefert,zeitpunkt:now,artikelName:lieferung.name,groesseName:lieferung.size,benutzerId:ref('benutzer','admin'),benutzerName:'Demo admin',referenzId:String(bestellId),referenzTyp:'sammelbestellung'},{session});
        }
        const inventurId=id('demo-inventur:geraeteraum');
        const inventuren=db.collection('inventuren');
        const vorhandeneInventur=await inventuren.findOne({_id:inventurId},{session});
        if(vorhandeneInventur && vorhandeneInventur.vereinId!==vereinId) throw new Error('Inventur-ID-Konflikt.');
        if(!vorhandeneInventur) {
          const lagerortId=ref('lagerorte','Geräteraum');
          const lagerort=await db.collection('lagerorte').findOne({_id:new ObjectId(lagerortId),vereinId},{session});
          if(!lagerort) throw new Error('Demo-Inventur: Lagerort fehlt.');
          const artikel=await db.collection('artikel').find({vereinId,lagerortId},{session}).sort({name:1}).toArray();
          if(!artikel.length || artikel.some(a=>a.hatGroessen)) throw new Error('Demo-Inventur: unerwarteter Artikelbestand.');
          const positionen=artikel.map((a,i)=>({_id:id('demo-inventur-position:'+a._id.toHexString()),vereinId,inventurId:inventurId.toHexString(),artikelId:a._id.toHexString(),artikelName:a.name,lagerortId,groesseId:null,sollBestand:a.menge,istBestand:i===0?a.menge:null,einzelwert:a.einzelwert??0,bemerkung:'',kontrolliertAm:i===0?now:null}));
          await inventuren.insertOne({_id:inventurId,vereinId,name:'Demo-Inventur Geräteraum',typ:'lagerort',lagerortId,lagerortName:lagerort.name,status:'offen',anzahlArtikel:artikel.length,anzahlPositionen:positionen.length,erstelltAm:now,erstelltVon:ref('benutzer','admin')},{session});
          await db.collection('inventurpositionen').insertMany(positionen,{session});
        }
        // Historische Inventuren auf getrennten Lagerorten; offene Inventur bleibt unverändert.
        const vereinInventur=await db.collection('vereine').findOne({_id:new ObjectId(vereinId)},{session});
        if(!vereinInventur) throw new Error('Demo-Inventur: Verein fehlt.');
        const ausstellerInventur={name:vereinInventur.name,kuerzel:vereinInventur.kuerzel,adresse:vereinInventur.adresse??{strasse:'',plz:'',ort:''},kontakt:vereinInventur.kontakt??{email:'',telefon:'',website:''},logo:null};
        for(const fall of [
          {key:'ohne-differenz',lager:'Wettkampflager',status:'abgeschlossen'},
          {key:'mit-differenz',lager:'Materialschrank',status:'abgeschlossen'},
          {key:'storniert',lager:'Vereinslager',status:'storniert'}
        ]) {
          const invId=id('demo-inventur:'+fall.key), lagerortId=ref('lagerorte',fall.lager);
          const artikel=await db.collection('artikel').find({vereinId,lagerortId},{session}).sort({name:1}).toArray();
          if(artikel.length<2 || artikel.some(a=>a.hatGroessen || !Number.isSafeInteger(a.menge) || a.menge<0)) throw new Error('Demo-Inventur: ungültige Artikel.');
          const admin=ref('benutzer','admin'), erstelltAm=new Date(now.getTime()-3600000);
          const minusIndex=artikel.findIndex((a,i)=>i>0&&a.menge>0);
          if(fall.key==='mit-differenz'&&minusIndex<0) throw new Error('Demo-Inventur: negative Korrektur nicht möglich.');
          const positionen=artikel.map((a,i)=>{
            const delta=fall.key==='mit-differenz'?(i===0?2:i===minusIndex?-1:0):0;
            const istBestand=fall.status==='storniert'?(i===0?a.menge+1:null):a.menge+delta;
            return {_id:id('demo-inventur-position:'+fall.key+':'+String(a._id)),vereinId,inventurId:String(invId),artikelId:String(a._id),artikelName:a.name,lagerortId,groesseId:null,sollBestand:a.menge,istBestand,einzelwert:a.einzelwert??0,bemerkung:'',kontrolliertAm:istBestand===null?null:now};
          });
          const abgeschlossen=fall.status==='abgeschlossen';
          const korrekturen=abgeschlossen?positionen.filter(p=>p.istBestand!==p.sollBestand):[];
          const grund='Fiktive Demo-Inventur abgebrochen';
          for(const p of korrekturen) {
            const result=await db.collection('artikel').updateOne({_id:new ObjectId(p.artikelId),vereinId,hatGroessen:false,menge:p.sollBestand},{$set:{menge:p.istBestand}},{session});
            if(result.modifiedCount!==1) throw new Error('Demo-Inventur: Bestandskorrektur fehlgeschlagen.');
            await db.collection('lagerbewegungen').insertOne({_id:id('demo-inventur-bewegung:'+fall.key+':'+p.artikelId),vereinId,artikelId:p.artikelId,groesseId:null,art:'inventur',mengeDelta:p.istBestand-p.sollBestand,zeitpunkt:now,artikelName:p.artikelName,benutzerId:admin,benutzerName:'Demo admin',referenzId:String(invId),referenzTyp:'inventur'},{session});
          }
          await inventuren.insertOne({_id:invId,vereinId,name:'Demo-Inventur '+fall.lager+' – '+fall.key,typ:'lagerort',lagerortId,lagerortName:fall.lager,status:fall.status,anzahlArtikel:artikel.length,anzahlPositionen:positionen.length,erstelltAm,erstelltVon:admin,zuletztBearbeitetAm:now,version:1,...(abgeschlossen?{aussteller:ausstellerInventur,abgeschlossenAm:now,abgeschlossenVon:admin,anzahlKorrekturen:korrekturen.length}:{storniertAm:now,storniertVon:admin,stornierungsgrund:grund})},{session});
          await db.collection('inventurpositionen').insertMany(positionen,{session});
          await db.collection('inventurprotokoll').insertOne({_id:id('demo-inventurprotokoll:'+fall.key),vereinId,inventurId:String(invId),aktion:fall.status,ausgefuehrtAm:now,ausgefuehrtVon:admin,versionVorher:0,versionNachher:1,...(abgeschlossen?{aussteller:ausstellerInventur,anzahlPositionen:positionen.length,anzahlKorrekturen:korrekturen.length,positionen:positionen.map(p=>({positionId:String(p._id),artikelId:p.artikelId,artikelName:p.artikelName,groesseId:null,sollBestand:p.sollBestand,istBestand:p.istBestand,differenz:p.istBestand-p.sollBestand}))}:{statusVorher:'offen',begruendung:grund,anzahlRueckbuchungen:0})},{session});
        }
        // Konsistenzprüfung vor Commit: Fehler rollen den gesamten Seed zurück.
        const daten={};
        for(const collection of ['artikel','artikelvarianten','lagerbewegungen','benutzer','groessen','kategorien','lagerorte','lieferanten','ausleihen','vereinskleider_verkaeufe','vereinskleider_rechnungen','vereinskleider_gutschriften','vereinskleider_sammelbestellungen','inventuren','inventurpositionen','inventurprotokoll','clubdesk_mitglieder','rabattregeln']) {
          daten[collection]=await db.collection(collection).find({vereinId},{session}).toArray();
        }
        const mapsDev=Object.fromEntries(Object.entries(daten).map(([k,rows])=>[k,new Map(rows.map(d=>[String(d._id),d]))]));
        const pruefe=(ok,msg)=>{if(!ok) throw new Error('Demo-Konsistenz: '+msg);};
        const verweist=(collection,key)=>pruefe(mapsDev[collection].has(String(key)),'fehlende Mandantenreferenz '+collection);
        const cent=n=>Math.round(n*100);
        const bestand=new Map(), reservierungen=new Map();
        const schluessel=(a,g)=>JSON.stringify([String(a),g==null?null:String(g)]);
        for(const m of daten.lagerbewegungen) {
          verweist('artikel',m.artikelId); verweist('benutzer',m.benutzerId);
          if(m.groesseId) verweist('groessen',m.groesseId);
          pruefe(Number.isSafeInteger(m.mengeDelta),'ungültige Lagerbewegung');
          const key=schluessel(m.artikelId,m.groesseId);
          bestand.set(key,(bestand.get(key)??0)+m.mengeDelta);
        }
        for(const a of daten.artikel) {
          verweist('kategorien',a.kategorieId); verweist('lagerorte',a.lagerortId); verweist('lieferanten',a.lieferantId);
          const varianten=daten.artikelvarianten.filter(v=>v.artikelId===String(a._id));
          pruefe(Number.isSafeInteger(a.menge)&&a.menge>=0,'Artikelbestand');
          pruefe(a.hatGroessen?varianten.reduce((s,v)=>s+v.menge,0)===a.menge:(bestand.get(schluessel(a._id,null))??0)===a.menge,'Artikel-/Journalbestand');
        }
        for(const v of daten.artikelvarianten) {
          verweist('artikel',v.artikelId); verweist('groessen',v.groesseId);
          pruefe(Number.isSafeInteger(v.menge)&&v.menge>=0&&(bestand.get(schluessel(v.artikelId,v.groesseId))??0)===v.menge,'Varianten-/Journalbestand');
        }
        for(const v of daten.vereinskleider_verkaeufe) {
          if(v.mitgliedId) verweist('clubdesk_mitglieder',v.mitgliedId);
          if(v.rechnungId) verweist('vereinskleider_rechnungen',v.rechnungId);
          for(const p of v.positionen) {
            verweist('artikel',p.artikelId); verweist('groessen',p.groesseId);
            const reserviert=p.reserviertMenge??0;
            pruefe(Number.isSafeInteger(reserviert)&&reserviert>=0&&reserviert<=p.menge-(p.uebergebenMenge??0),'Positionsreservierung');
            const key=schluessel(p.artikelId,p.groesseId);
            reservierungen.set(key,(reservierungen.get(key)??0)+reserviert);
          }
        }
        for(const v of daten.artikelvarianten) pruefe((reservierungen.get(schluessel(v.artikelId,v.groesseId))??0)<=Math.max(0,v.menge-1),'Anprobierreserve');
        for(const r of daten.vereinskleider_rechnungen) {
          verweist('vereinskleider_verkaeufe',r.verkaufId);
          const gs=daten.vereinskleider_gutschriften.filter(g=>g.rechnungId===String(r._id));
          pruefe(gs.reduce((s,g)=>s+cent(g.betrag),0)===cent(r.gutgeschriebenBetrag??0),'Gutschriftensumme');
          pruefe((r.zahlungen??[]).reduce((s,z)=>s+cent(z.betrag),0)===cent(r.bezahltBetrag),'Zahlungssumme');
        }
        for(const g of daten.vereinskleider_gutschriften) {
          verweist('vereinskleider_rechnungen',g.rechnungId); verweist('vereinskleider_verkaeufe',g.verkaufId);
          pruefe(mapsDev.vereinskleider_rechnungen.get(g.rechnungId).verkaufId===g.verkaufId,'Gutschriftenzuordnung');
        }
        for(const p of daten.inventurpositionen) {verweist('inventuren',p.inventurId); verweist('artikel',p.artikelId);}
        for(const i of daten.inventuren) {
          const ps=daten.inventurpositionen.filter(p=>p.inventurId===String(i._id));
          pruefe(ps.length===i.anzahlPositionen,'Inventurpositionen');
          if(i.status!=='offen') pruefe(daten.inventurprotokoll.some(p=>p.inventurId===String(i._id)&&p.aktion===i.status),'Inventurprotokoll');
        }
        console.log('Demo-Konsistenzprüfung erfolgreich: '+vereinId);
        const aufnahmen=db.collection('inventarbewertung_aufnahmen');
        const bewertungId=id('demo-bewertung:historisch');
        const vorhandeneBewertung=await aufnahmen.findOne({_id:bewertungId},{session});
        if(vorhandeneBewertung && vorhandeneBewertung.vereinId!==vereinId) throw new Error('Bewertungs-ID-Konflikt.');
        if(!vorhandeneBewertung) {
          const artikel=await db.collection('artikel').find({vereinId},{session}).sort({name:1}).toArray();
          const varianten=await db.collection('artikelvarianten').find({vereinId},{session}).toArray();
          const maps={};
          for(const c of ['kategorien','lagerorte','groessen']) maps[c]=new Map((await db.collection(c).find({vereinId},{session}).toArray()).map(d=>[String(d._id),String(c==='groessen'?d.bezeichnung:d.name)]));
          const zeilen=[];
          for(const a of artikel) {
            for(const p of a.hatGroessen?varianten.filter(v=>String(v.artikelId)===String(a._id)):[a]) {
              const menge=p.menge??0;
              if(!Number.isSafeInteger(menge)||menge<0) throw new Error('Demo-Bewertung: ungültiger Bestand.');
              if(a.hatGroessen&&menge===0) continue;
              const einzelwert=typeof p.einzelwert==='number'&&Number.isFinite(p.einzelwert)&&p.einzelwert>=0?p.einzelwert:null;
              zeilen.push({artikelId:String(a._id),artikel:String(a.name),kategorie:maps.kategorien.get(String(a.kategorieId))??'Unbekannt',lagerort:maps.lagerorte.get(String(a.lagerortId))??'Unbekannt',groesse:a.hatGroessen?maps.groessen.get(String(p.groesseId))??'Unbekannt':'',menge,einzelwert,gesamtwert:einzelwert===null?null:menge*einzelwert});
            }
          }
          await aufnahmen.insertOne({_id:bewertungId,vereinId,aufgenommenAm:now,aufgenommenVon:ref('benutzer','admin'),zeilen},{session});
        }
      });
    } finally { await session.endSession(); }
    console.log(reset?'Demo-Daten atomar zurückgesetzt und neu erstellt.':'Demo-Grundstruktur sichergestellt. Bestehende Datensätze unverändert.');
  }
} finally { await client.close(); }
