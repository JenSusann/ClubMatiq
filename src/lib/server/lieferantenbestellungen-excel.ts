import ExcelJS from 'exceljs';

export type ExcelBestellung = {
  _id: { toString(): string };
  lieferantName?: string | null;
  status: string;
  erstelltAm: Date;
  bestelltAm?: Date | null;
  positionen: {
    artikelname: string;
    groesseId: string | null;
    menge: number;
    geliefertMenge?: number;
    einzelpreis?: number | null;
  }[];
};

export async function erstelleBestellExcel(bestellungen: ExcelBestellung[], groessen: ReadonlyMap<string, string>) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'ClubMatiq';
  const sheet = workbook.addWorksheet('Lieferantenbestellungen', { views: [{ state: 'frozen', ySplit: 1 }] });
  sheet.columns = [
    { header: 'Lieferant', width: 30 }, { header: 'Bestellnummer', width: 27 },
    { header: 'Erstellt am', width: 16 }, { header: 'Bestellt am', width: 16 },
    { header: 'Status', width: 16 }, { header: 'Artikel', width: 36 },
    { header: 'Grösse', width: 18 }, { header: 'Bestellmenge', width: 16 },
    { header: 'Geliefert', width: 14 }, { header: 'Offen', width: 14 },
    { header: 'Einzelpreis', width: 18 }, { header: 'Gesamtbetrag', width: 18 }
  ];
  const datum = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Zurich', year: 'numeric', month: '2-digit', day: '2-digit' });
  for (const b of bestellungen) {
    for (const p of b.positionen) {
      const preis = typeof p.einzelpreis === 'number' && Number.isFinite(p.einzelpreis) && p.einzelpreis >= 0 ? p.einzelpreis : null;
      const geliefert = p.geliefertMenge ?? 0;
      sheet.addRow([
        b.lieferantName ?? 'Unbekannter Lieferant', b._id.toString(), datum.format(new Date(b.erstelltAm)),
        b.bestelltAm ? datum.format(new Date(b.bestelltAm)) : null,
        b.status === 'entwurf' ? 'Entwurf' : b.status === 'bestellt' ? 'Bestellt' : 'Geliefert',
        p.artikelname, p.groesseId === null ? 'Ohne Grösse' : groessen.get(p.groesseId) ?? 'Unbekannte Grösse',
        p.menge, geliefert, Math.max(0, p.menge - geliefert), preis,
        preis === null ? null : Math.round(preis * p.menge * 100) / 100
      ]);
    }
  }
  sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF243B53' } };
  sheet.autoFilter = { from: 'A1', to: 'L1' };
  for (const col of [11, 12]) sheet.getColumn(col).numFmt = '"CHF" #,##0.00';
  return workbook.xlsx.writeBuffer();
}
