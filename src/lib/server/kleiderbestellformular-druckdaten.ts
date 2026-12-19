import { ObjectId } from 'mongodb';
import { db } from './mongodb';
import type { FormularVorlage, FormularArtikel } from './kleiderbestellformular';
import type { DruckFormular } from './kleiderbestellformular-pdf';
import { erstelleAusstellerdaten } from './vereinseinstellungen';
import { pruefeFormularReferenzen } from './kleiderbestellformular-referenzen';

import { erstbezugsstatus, type Anspruchsregel, type Anspruchsartikel } from './erstbezugsstatus';
import { ermittleRiegen, type Riegenregel, type Zuordnungsriege } from './riegenzuordnung';

export function druckpreis(position: FormularArtikel, preis?: { verkaufspreis?: number | null; preisOffen?: boolean }): string {
  if (position.preisart === 'offen') return 'Preis offen';
  if (position.preisart === 'fix' || position.preisart === 'richtpreis') return (position.preisart === 'richtpreis' ? 'ca. ' : '') + 'CHF ' + position.preis!.toFixed(2);
  if (!preis || preis.preisOffen || typeof preis.verkaufspreis !== 'number' || !Number.isFinite(preis.verkaufspreis) || preis.verkaufspreis < 0) return 'Preis offen';
  return 'CHF ' + preis.verkaufspreis.toFixed(2);
}
export async function ladeDruckdaten(vereinId: string, vorlage: FormularVorlage, revision: number, mitgliedId?: string, riegenId?: string): Promise<DruckFormular> {
  if (!await pruefeFormularReferenzen(vereinId, vorlage)) throw new Error('Vorlage enthält ungültige Referenzen.');
  const ids = [...new Set(vorlage.abschnitte.flatMap(a => a.artikel.map(p => p.artikelId)))];
  const [artikel, varianten, groessen, preise, verein] = await Promise.all([
    db.collection('artikel').find({ vereinId, _id: { $in: ids.map(id => new ObjectId(id)) }, istVereinskleidung: true, archiviert: { $ne: true } }, { projection: { _id: 1, name: 1, hatGroessen: 1, kategorieId: 1 } }).toArray(),
    db.collection('artikelvarianten').find({ vereinId, artikelId: { $in: ids }, aktiv: { $ne: false } }, { projection: { _id: 1, artikelId: 1, groesseId: 1 } }).toArray(),
    db.collection('groessen').find({ vereinId, aktiv: { $ne: false } }, { projection: { _id: 1, bezeichnung: 1 } }).sort({ sortierung: 1, bezeichnung: 1 }).toArray(),
    db.collection('vereinskleider_preise').find({ vereinId, artikelId: { $in: ids } }, { projection: { artikelId: 1, groesseId: 1, verkaufspreis: 1, preisOffen: 1, druckkosten: 1 } }).toArray(),
    db.collection('vereine').findOne({ _id: new ObjectId(vereinId) }, { projection: { name: 1, kuerzel: 1, 'adresse.strasse': 1, 'adresse.plz': 1, 'adresse.ort': 1, 'kontakt.email': 1, 'kontakt.telefon': 1, 'kontakt.website': 1, 'logo.url': 1, 'logo.publicId': 1 } })
  ]);
  const aktiveRiegen = await db.collection('riegen').find({vereinId,aktiv:{$ne:false}}, { projection: { _id: 1, name: 1 } }).sort({name:1}).toArray();
  const gewaehlteRiege = riegenId ? aktiveRiegen.find(r=>String(r._id)===riegenId) : undefined;
  if(riegenId && !gewaehlteRiege) throw new Error('Riege nicht verfügbar.');
  let person: { mitglied: string; riegen: string; erstbezug: string; riegenIds: string[]; erstpreis: Map<string,string[]> } | undefined;
  if (mitgliedId) {
    const m = await db.collection<{vereinId:string; aktiv:boolean; vorname:string; nachname:string; herkunft?:'manuell' | 'clubdesk'; riegen?:string[]; clubdeskGruppen?:string[]; clubdeskHauptgruppe?:string; clubdeskGruppendetails?:{gruppe:string;funktion:string|null}[]; erstbezugsRabattIds?:string[]}>('clubdesk_mitglieder').findOne({ _id: new ObjectId(mitgliedId), vereinId, aktiv:true }, { projection: { aktiv: 1, vorname: 1, nachname: 1, herkunft: 1, riegen: 1, clubdeskGruppen: 1, clubdeskHauptgruppe: 1, 'clubdeskGruppendetails.gruppe': 1, 'clubdeskGruppendetails.funktion': 1, erstbezugsRabattIds: 1 } });
    if (!m) throw new Error('Mitglied nicht verfügbar.');
    const [riegen, zuordnungen, regeln, anspruchsartikel] = await Promise.all([
      db.collection<Zuordnungsriege & {vereinId:string}>('riegen').find({vereinId,aktiv:true}, { projection: { _id: 1, name: 1, aktiv: 1 } }).toArray(),
      db.collection<Riegenregel & {vereinId:string}>('clubdesk_gruppenzuordnungen').find({vereinId}, { projection: { gruppe: 1, funktion: 1, riegeId: 1 } }).toArray(),
      db.collection<Anspruchsregel & {vereinId:string;wert:number}>('rabattregeln').find({vereinId,einmaligProMitglied:true}, { projection: { _id: 1, name: 1, anspruchsgruppe: 1, artikelIds: 1, kategorieIds: 1, riegen: 1, aktiv: 1, gueltigAb: 1, gueltigBis: 1, rabattart: 1, geltungsbereich: 1, maximaleMenge: 1, wert: 1 } }).toArray(),
      db.collection<Anspruchsartikel & {vereinId:string}>('artikel').find({vereinId}, { projection: { _id: 1, kategorieId: 1 } }).toArray()
    ]);
    const namen = m.herkunft === 'manuell' || m.clubdeskGruppen !== undefined || m.clubdeskHauptgruppe !== undefined || m.clubdeskGruppendetails !== undefined ? ermittleRiegen(m,zuordnungen,riegen) : m.riegen ?? [];
    const ansprueche = erstbezugsstatus({...m,riegen:namen},regeln,anspruchsartikel,new Date().toISOString().slice(0,10));
    const erstpreis = new Map<string,string[]>();
    const heute = new Date().toISOString().slice(0,10);
    for (const regel of regeln) {
      const id = regel.anspruchsgruppe ? 'gruppe:'+regel.anspruchsgruppe : String(regel._id);
      if (!ansprueche.some(a=>a.id===id && a.status==='verfuegbar') || regel.aktiv===false || regel.rabattart!=='fixpreis' || regel.maximaleMenge!==1 || (regel.gueltigAb && heute<regel.gueltigAb) || (regel.gueltigBis && heute>regel.gueltigBis) || (regel.riegen?.length && !regel.riegen.some(n=>namen.includes(n))) || !Number.isFinite(regel.wert) || regel.wert<0) continue;
      for (const a of artikel) {
        const aid=String(a._id);
        if (!(regel.geltungsbereich==='artikel' && regel.artikelIds?.includes(aid) || regel.geltungsbereich==='kategorie' && regel.kategorieIds?.includes(String(a.kategorieId)))) continue;
        const hinweis=regel.name+': CHF '+regel.wert.toFixed(2)+(regel.anspruchsgruppe ? ' (1 Stück insgesamt innerhalb der Anspruchsgruppe '+regel.anspruchsgruppe+')' : ' (einmalig 1 Stück)');
        erstpreis.set(aid,[...(erstpreis.get(aid) ?? []),hinweis]);
      }
    }
    person = {erstpreis,mitglied: (m.vorname+' '+m.nachname).trim(), riegen:namen.join(', '), riegenIds:riegen.filter(r=>namen.includes(r.name)).map(r=>String(r._id)), erstbezug:ansprueche.map(a=>a.name+': '+(a.status==='verfuegbar'?'verfügbar':a.status==='beansprucht'?'bereits bezogen':'nicht berechtigt')).join('; ') || 'Kein Erstbezugsanspruch hinterlegt.'};
  }
  const abschnitte = vorlage.abschnitte.filter(a=>!a.riegenIds.length || (riegenId ? a.riegenIds.includes(riegenId) : !person || a.riegenIds.some(id=>person!.riegenIds.includes(id)))).map(abschnitt => ({
    titel: abschnitt.titel,
    auswahloptionen: abschnitt.auswahloptionen,
    positionen: abschnitt.artikel.map(p => {
      const a = artikel.find(a => String(a._id) === p.artikelId);
      if (!a) throw new Error('Artikel nicht mehr verfügbar.');
      const druckhinweise = new Map<number,string[]>();
      const preis = (groesseId: string | null) => {
        const eintrag = preise.find(v => v.artikelId === p.artikelId && (v.groesseId ?? null) === groesseId);
        if (eintrag && typeof eintrag.druckkosten === 'number' && Number.isFinite(eintrag.druckkosten) && eintrag.druckkosten > 0) {
          const label = groesseId ? String(groessen.find(g=>String(g._id)===groesseId)?.bezeichnung ?? '') : 'Standard';
          druckhinweise.set(eintrag.druckkosten,[...(druckhinweise.get(eintrag.druckkosten) ?? []),label]);
        }
        return druckpreis(p, eintrag ? { verkaufspreis: eintrag.verkaufspreis, preisOffen: eintrag.preisOffen } : undefined);
      };
      const auswahl = a.hatGroessen ? groessen.filter(g => varianten.some(v => v.artikelId === p.artikelId && String(v.groesseId) === String(g._id) && (!p.variantenIds.length || p.variantenIds.includes(String(v._id))))).map(g => ({ name: String(g.bezeichnung), preis: preis(String(g._id)) })) : [{ name: 'Standard', preis: preis(null) }];
      if (!auswahl.length) throw new Error('Keine aktiven Grössen verfügbar.');
      return { name: String(a.name)+(p.groessenkategorie ? ' – '+p.groessenkategorie : ''), hinweis: [p.hinweis,...Array.from(druckhinweise,([betrag,labels])=>labels.join(', ')+': Druckkosten CHF '+betrag.toFixed(2)+' (separat ausgewiesen)'),...(vorlage.felder.erstbezug ? person?.erstpreis.get(p.artikelId) ?? [] : [])].filter(Boolean).join(' | '), obligatorisch: p.obligatorisch, groessen: auswahl };
    })
  }));
  return { vorlage, revision, riegenOptionen: gewaehlteRiege ? [String(gewaehlteRiege.name)] : aktiveRiegen.map(r=>String(r.name)), aussteller: erstelleAusstellerdaten(verein ?? {}), abschnitte, ...(person ? {mitglied:person.mitglied, riegen:person.riegen, erstbezug:person.erstbezug} : {}) };
}
