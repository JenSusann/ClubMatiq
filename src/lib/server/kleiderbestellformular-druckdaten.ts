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
export async function ladeDruckdaten(vereinId: string, vorlage: FormularVorlage, revision: number, mitgliedId?: string): Promise<DruckFormular> {
  if (!await pruefeFormularReferenzen(vereinId, vorlage)) throw new Error('Vorlage enthält ungültige Referenzen.');
  const ids = [...new Set(vorlage.abschnitte.flatMap(a => a.artikel.map(p => p.artikelId)))];
  const [artikel, varianten, groessen, preise, verein] = await Promise.all([
    db.collection('artikel').find({ vereinId, _id: { $in: ids.map(id => new ObjectId(id)) }, istVereinskleidung: true, archiviert: { $ne: true } }).toArray(),
    db.collection('artikelvarianten').find({ vereinId, artikelId: { $in: ids }, aktiv: { $ne: false } }).toArray(),
    db.collection('groessen').find({ vereinId, aktiv: { $ne: false } }).sort({ sortierung: 1, bezeichnung: 1 }).toArray(),
    db.collection('vereinskleider_preise').find({ vereinId, artikelId: { $in: ids } }).toArray(),
    db.collection('vereine').findOne({ _id: new ObjectId(vereinId) })
  ]);
  let person: { mitglied: string; riegen: string; erstbezug: string; riegenIds: string[] } | undefined;
  if (mitgliedId) {
    const m = await db.collection<{vereinId:string; aktiv:boolean; vorname:string; nachname:string; herkunft?:'manuell' | 'clubdesk'; riegen?:string[]; clubdeskGruppen?:string[]; clubdeskHauptgruppe?:string; clubdeskGruppendetails?:{gruppe:string;funktion:string|null}[]; erstbezugsRabattIds?:string[]}>('clubdesk_mitglieder').findOne({ _id: new ObjectId(mitgliedId), vereinId, aktiv:true });
    if (!m) throw new Error('Mitglied nicht verfügbar.');
    const [riegen, zuordnungen, regeln, anspruchsartikel] = await Promise.all([
      db.collection<Zuordnungsriege & {vereinId:string}>('riegen').find({vereinId,aktiv:true}).toArray(),
      db.collection<Riegenregel & {vereinId:string}>('clubdesk_gruppenzuordnungen').find({vereinId}).toArray(),
      db.collection<Anspruchsregel & {vereinId:string}>('rabattregeln').find({vereinId,einmaligProMitglied:true}).toArray(),
      db.collection<Anspruchsartikel & {vereinId:string}>('artikel').find({vereinId}).toArray()
    ]);
    const namen = m.herkunft === 'manuell' || m.clubdeskGruppen !== undefined || m.clubdeskHauptgruppe !== undefined || m.clubdeskGruppendetails !== undefined ? ermittleRiegen(m,zuordnungen,riegen) : m.riegen ?? [];
    const ansprueche = erstbezugsstatus({...m,riegen:namen},regeln,anspruchsartikel,new Date().toISOString().slice(0,10));
    person = {mitglied: (m.vorname+' '+m.nachname).trim(), riegen:namen.join(', '), riegenIds:riegen.filter(r=>namen.includes(r.name)).map(r=>String(r._id)), erstbezug:ansprueche.map(a=>a.name+': '+(a.status==='verfuegbar'?'verfügbar':a.status==='beansprucht'?'bereits bezogen':'nicht berechtigt')).join('; ') || 'Kein Erstbezugsanspruch hinterlegt.'};
  }
  const abschnitte = vorlage.abschnitte.filter(a=>!person || !a.riegenIds.length || a.riegenIds.some(id=>person!.riegenIds.includes(id))).map(abschnitt => ({
    titel: abschnitt.titel,
    positionen: abschnitt.artikel.map(p => {
      const a = artikel.find(a => String(a._id) === p.artikelId);
      if (!a) throw new Error('Artikel nicht mehr verfügbar.');
      const preis = (groesseId: string | null) => {
        const eintrag = preise.find(v => v.artikelId === p.artikelId && (v.groesseId ?? null) === groesseId);
        return druckpreis(p, eintrag ? { verkaufspreis: eintrag.verkaufspreis, preisOffen: eintrag.preisOffen } : undefined);
      };
      const auswahl = a.hatGroessen ? groessen.filter(g => varianten.some(v => v.artikelId === p.artikelId && String(v.groesseId) === String(g._id) && (!p.variantenIds.length || p.variantenIds.includes(String(v._id))))).map(g => ({ name: String(g.bezeichnung), preis: preis(String(g._id)) })) : [{ name: 'Standard', preis: preis(null) }];
      if (!auswahl.length) throw new Error('Keine aktiven Grössen verfügbar.');
      return { name: String(a.name), hinweis: p.hinweis, obligatorisch: p.obligatorisch, groessen: auswahl };
    })
  }));
  return { vorlage, revision, aussteller: erstelleAusstellerdaten(verein ?? {}), abschnitte, ...(person ? {mitglied:person.mitglied, riegen:person.riegen, erstbezug:person.erstbezug} : {}) };
}
