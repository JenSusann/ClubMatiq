import ExcelJS from 'exceljs';

export type ExportPosition = {
  artikelname: string;
  groesseId: string | null;
  menge: number;
  einzelpreis: number | null;
  positionsbetrag?: number;
  preisOffen?: boolean;
  verkaufsart: string;
  uebergebenMenge?: number;
  storniertMenge?: number;
  reserviertMenge?: number;
};
export type ExportVerkauf = {
  _id: { toString(): string };
  erstelltAm: Date | string;
  kaeufer?: string;
  bemerkung?: string;
  riegen?: string[];
  positionen: ExportPosition[];
  positionsRabatte?: { bruttoRappen: number | null; regelRabattRappen: number; manuellerRabattRappen: number }[];
  erstbezugsPositionen?: { positionsIndex: number; anspruch: string }[];
  stornierungen?: { positionsIndex: number; menge: number; grund?: string; storniertAm?: Date | string; rabattKorrektur?: number; rechnungId?: string }[];
  retouren?: { positionsIndex: number; menge: number; grund?: string; datum?: Date | string; betrag?: number; wiederverkaufbar?: boolean; rechnungId?: string }[];
  rabattTotal?: number;
  endbetrag?: number;
  bezahltBetrag?: number;
  zahlungsstatus?: string;
};
export type ExportRechnung = {
  _id: { toString(): string }; verkaufId: string; rechnungsnummer?: string;
  erstelltAm?: Date | string; gesamtbetrag?: number; bezahltBetrag?: number;
  status?: string; rechnungstranche?: boolean; rueckerstattungOffen?: number;
};
export type ExportGutschrift = {
  _id: { toString(): string }; verkaufId: string; rechnungId?: string;
  gutschriftnummer?: string; erstelltAm?: Date | string; positionsIndex?: number;
  menge?: number; betrag?: number; rueckerstattetBetrag?: number; status?: string; grund?: string;
};
export type ExportAuswahl = { vorgangId: string; positionsIndex: number };

const geld = (n: unknown): number | null => typeof n === 'number' && Number.isFinite(n) ? n : null;
const datum = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Zurich', year: 'numeric', month: '2-digit', day: '2-digit' });

export async function erstelleVereinskleiderExcel(verkaeufe: ExportVerkauf[], auswahl: ExportAuswahl[], groessen: ReadonlyMap<string, string>, rechnungen: ExportRechnung[] = [], gutschriften: ExportGutschrift[] = []) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'ClubMatiq';
  function tabelle(name: string, headers: string[], geldspalten: number[]) {
    const sheet = workbook.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }] });
    sheet.columns = headers.map(header => ({ header, width: Math.max(18, header.length + 4) }));
    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF243B53' } };
    sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: headers.length } };
    for (const i of geldspalten) sheet.getColumn(i).numFmt = '"CHF" #,##0.00';
    return sheet;
  }
  const positionen = tabelle('Bestellpositionen', ['Vorgang-ID', 'Position', 'Datum', 'Mitglied', 'Riegen', 'Artikel', 'Grösse', 'Verkaufsart', 'Aktive Menge', 'Storniert', 'Übergeben', 'Reserviert', 'Offen', 'Einzelpreis', 'Brutto', 'Positionsrabatt', 'Netto vor Retouren', 'Erstbezugszuordnung', 'Preisstatus', 'Bemerkung'], [14,15,16,17]);
  const vorgaenge = tabelle('Verkaufsvorgänge', ['Vorgang-ID', 'Datum', 'Mitglied', 'Riegen', 'Ausgewählte Positionen', 'Alle Positionen', 'Rabatt gesamt', 'Bekannter Endbetrag', 'Bezahlt', 'Zahlungsstatus', 'Umfang', 'Bemerkung'], [7,8,9]);
  positionen.getColumn(20).width = 45;
  positionen.getColumn(20).alignment = { wrapText: true, vertical: 'top' };
  vorgaenge.getColumn(12).width = 45;
  vorgaenge.getColumn(12).alignment = { wrapText: true, vertical: 'top' };
  const rechnungSheet = tabelle('Rechnungen', ['Vorgang-ID','Rechnung-ID','Rechnungsnummer','Datum','Teilrechnung','Gesamtbetrag','Bezahlt','Rückerstattung offen','Status'], [6,7,8]);
  const stornoSheet = tabelle('Stornierungen', ['Vorgang-ID','Position','Datum','Menge','Grund','Rabattkorrektur','Rechnung-ID'], [6]);
  const retourenSheet = tabelle('Retouren', ['Vorgang-ID','Position','Datum','Menge','Grund','Wiederverkaufbar','Betrag','Rechnung-ID'], [7]);
  const gutschriftSheet = tabelle('Gutschriften', ['Vorgang-ID','Gutschrift-ID','Gutschriftnummer','Rechnung-ID','Position','Datum','Menge','Betrag','Rückerstattet','Status','Grund'], [8,9]);
  const tagOderLeer = (wert?: Date | string) => {
    if (!wert) return null;
    const d = new Date(wert);
    return Number.isNaN(d.getTime()) ? null : datum.format(d);
  };
  const ids = new Map<string, Set<number>>();
  for (const a of auswahl) {
    if (!ids.has(a.vorgangId)) ids.set(a.vorgangId, new Set());
    ids.get(a.vorgangId)!.add(a.positionsIndex);
  }
  for (const v of verkaeufe) {
    const id = v._id.toString();
    const indices = ids.get(id);
    if (!indices?.size) continue;
    const tag = tagOderLeer(v.erstelltAm);
    for (const [i,p] of v.positionen.entries()) {
      if (!indices.has(i)) continue;
      const preis = p.preisOffen ? null : geld(p.einzelpreis);
      const brutto = preis === null ? null : geld(p.positionsbetrag);
      const z = v.positionsRabatte?.[i];
      const rabatt = brutto === null ? null : z && z.bruttoRappen === Math.round(brutto * 100) &&
        Number.isSafeInteger(z.regelRabattRappen) && z.regelRabattRappen >= 0 &&
        Number.isSafeInteger(z.manuellerRabattRappen) && z.manuellerRabattRappen >= 0 &&
        z.regelRabattRappen + z.manuellerRabattRappen <= z.bruttoRappen
        ? (z.regelRabattRappen + z.manuellerRabattRappen) / 100 : v.rabattTotal === 0 ? 0 : null;
      const uebergeben = p.uebergebenMenge ?? (p.verkaufsart === 'direkt' ? p.menge : 0);
      positionen.addRow([id,i+1,tag,v.kaeufer ?? '',(v.riegen ?? []).join(', '),p.artikelname,
        p.groesseId === null ? 'Ohne Grösse' : groessen.get(p.groesseId) ?? 'Unbekannte Grösse',
        p.verkaufsart,p.menge,p.storniertMenge ?? 0,uebergeben,p.reserviertMenge ?? 0,
        Math.max(0,p.menge-uebergeben),preis,brutto,rabatt,
        brutto === null || rabatt === null ? null : Math.round((brutto-rabatt)*100)/100,
        (v.erstbezugsPositionen ?? []).filter(a=>a.positionsIndex===i).map(a=>a.anspruch).join(', '),
        preis === null ? 'Offen' : rabatt === null ? 'Rabatt nicht zugeordnet' : 'Bekannt', v.bemerkung ?? '']);
    }
    for (const a of v.stornierungen ?? []) {
      if (indices.has(a.positionsIndex)) stornoSheet.addRow([id,a.positionsIndex+1,tagOderLeer(a.storniertAm),a.menge,a.grund ?? '',geld(a.rabattKorrektur),a.rechnungId ?? '']);
    }
    for (const a of v.retouren ?? []) {
      if (indices.has(a.positionsIndex)) retourenSheet.addRow([id,a.positionsIndex+1,tagOderLeer(a.datum),a.menge,a.grund ?? '',a.wiederverkaufbar === undefined ? null : a.wiederverkaufbar ? 'Ja' : 'Nein',geld(a.betrag),a.rechnungId ?? '']);
    }
    vorgaenge.addRow([id,tag,v.kaeufer ?? '',(v.riegen ?? []).join(', '),indices.size,v.positionen.length,
      geld(v.rabattTotal),geld(v.endbetrag),geld(v.bezahltBetrag),v.zahlungsstatus ?? 'Unbekannt',
      'Gesamter Verkauf, unabhängig vom Positionsfilter', v.bemerkung ?? '']);
  }
  const enthalten = new Set(verkaeufe.filter(v => ids.has(v._id.toString())).map(v => v._id.toString()));
  const gesehen = new Set<string>();
  for (const r of rechnungen) {
    const id = r._id.toString();
    if (!enthalten.has(r.verkaufId) || gesehen.has(id)) continue;
    gesehen.add(id);
    rechnungSheet.addRow([r.verkaufId,id,r.rechnungsnummer ?? '',tagOderLeer(r.erstelltAm),r.rechnungstranche === true ? 'Ja' : 'Nein',geld(r.gesamtbetrag),geld(r.bezahltBetrag),geld(r.rueckerstattungOffen),r.status ?? 'Unbekannt']);
  }
  gesehen.clear();
  for (const g of gutschriften) {
    const id = g._id.toString();
    if (!enthalten.has(g.verkaufId) || gesehen.has(id)) continue;
    gesehen.add(id);
    gutschriftSheet.addRow([g.verkaufId,id,g.gutschriftnummer ?? '',g.rechnungId ?? '',g.positionsIndex === undefined ? null : g.positionsIndex+1,tagOderLeer(g.erstelltAm),geld(g.menge),geld(g.betrag),geld(g.rueckerstattetBetrag),g.status ?? 'Unbekannt',g.grund ?? '']);
  }
  return workbook.xlsx.writeBuffer();
}
