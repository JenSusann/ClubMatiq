import { json, type RequestHandler } from '@sveltejs/kit';
import ExcelJS from 'exceljs';
import { db } from '../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../lib/server/berechtigungen';
import { ladeUebersicht } from '../../../../../lib/server/bestellbedarf-uebersicht';

export const GET: RequestHandler = async ({ locals, url }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'kleiderbestellbedarf:exportieren');
  if (zugriff) return zugriff;
  const vereinId = locals.benutzer!.vereinId;
  const suche = (url.searchParams.get('suche') ?? '').trim().toLocaleLowerCase('de-CH');
  const kategorie = url.searchParams.get('kategorie') ?? '';
  const groesse = url.searchParams.get('groesse') ?? '';
  const lieferant = url.searchParams.get('lieferant') ?? '';
  const nurFehlmengen = url.searchParams.get('nurFehlmengen') === 'true';
  try {
    const [{ bedarf }, groessen, kategorien] = await Promise.all([
      ladeUebersicht(vereinId),
      db.collection('groessen').find({ vereinId }).toArray(),
      db.collection('kategorien').find({ vereinId }).toArray()
    ]);
    const g = new Map(groessen.map(p => [p._id.toString(), String(p.bezeichnung ?? p.name ?? p._id)]));
    const k = new Map(kategorien.map(p => [p._id.toString(), String(p.bezeichnung ?? p.name ?? p._id)]));
    const sichtbar = bedarf.filter(p => p.offen > 0 &&
      p.artikelname.toLocaleLowerCase('de-CH').includes(suche) &&
      (!kategorie || p.kategorieId === kategorie) &&
      (!groesse || (p.groesseId ?? '-') === groesse) &&
      (!lieferant || (p.lieferantId ?? '-') === lieferant) &&
      (!nurFehlmengen || p.nachbestellen > 0));
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'ClubMatiq';
    const sheet = workbook.addWorksheet('Bestellbedarf', { views: [{ state: 'frozen', ySplit: 1 }] });
    sheet.columns = ['Artikel','Grösse','Kategorie','Lieferant','Offen','Bestand','Reserviert','Frei','Bestellt','Entwurf','Nachbestellen'].map((header,i) => ({ header, width: i === 0 ? 36 : i < 4 ? 25 : 18 }));
    for (const p of sichtbar) sheet.addRow([
      p.artikelname, p.groesseId ? g.get(p.groesseId) ?? p.groesseId : '–',
      p.kategorieId ? k.get(p.kategorieId) ?? p.kategorieId : '–', p.lieferantName ?? '–',
      p.offen, p.bestand ?? 'Unbekannt', p.reserviert, p.verfuegbar, p.ausstehend, p.entwurf, p.nachbestellen
    ]);
    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF243B53' } };
    sheet.autoFilter = { from: 'A1', to: 'K1' };
    return new Response(new Uint8Array(await workbook.xlsx.writeBuffer()), { headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="ClubMatiq_Bestellbedarf.xlsx"',
      'Cache-Control': 'private, no-store'
    } });
  } catch (e) {
    console.error('Bestellbedarf Excel:', e);
    return json({ fehler: 'Excel-Export fehlgeschlagen.' }, { status: 500 });
  }
};
