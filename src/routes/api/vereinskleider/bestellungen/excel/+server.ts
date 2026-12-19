import { json, type RequestHandler } from '@sveltejs/kit';
import { ObjectId } from 'mongodb';
import { db } from '../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../lib/server/berechtigungen';
import { erstelleVereinskleiderExcel, type ExportAuswahl, type ExportVerkauf, type ExportRechnung, type ExportGutschrift } from '../../../../../lib/server/vereinskleider-excel';

function gueltigeId(wert: unknown): wert is string {
  return typeof wert === 'string' && /^[a-f0-9]{24}$/i.test(wert);
}

export const POST: RequestHandler = async ({ request, locals }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'kleiderhistorie:exportieren');
  if (zugriff && pruefeBerechtigung(locals.benutzer, 'kleiderbestellungen:exportieren')) return zugriff;
  // Dieser Export enthält Rechnungen, Gutschriften, Zahlungen und Rabatte.
  // Ein reines Bestellexportrecht darf keine Finanzdaten freigeben.
  const finanzzugriff = pruefeBerechtigung(locals.benutzer, 'finanzen:lesen');
  if (finanzzugriff) return finanzzugriff;
  const daten = await request.json().catch(() => null);
  const auswahl: unknown = daten?.positionen;
  if (!Array.isArray(auswahl) || auswahl.length < 1 || auswahl.length > 5000)
    return json({ fehler: 'Bitte 1 bis 5000 Positionen auswählen.' }, { status: 400 });
  const positionen: ExportAuswahl[] = [];
  const schluessel = new Set<string>();
  for (const p of auswahl) {
    if (!p || !gueltigeId(p.vorgangId) || !Number.isSafeInteger(p.positionsIndex) || p.positionsIndex < 0)
      return json({ fehler: 'Ungültige Positionsauswahl.' }, { status: 400 });
    const vorgangId = p.vorgangId.toLowerCase();
    const key = vorgangId + ':' + p.positionsIndex;
    if (schluessel.has(key)) return json({ fehler: 'Doppelte Positionsauswahl.' }, { status: 400 });
    schluessel.add(key);
    positionen.push({ vorgangId, positionsIndex: p.positionsIndex });
  }
  const ids = [...new Set(positionen.map(p => p.vorgangId))];
  const vereinId = locals.benutzer!.vereinId;
  try {
    const verkaeufe = await db.collection<Omit<ExportVerkauf, '_id'> & { vereinId: string }>('vereinskleider_verkaeufe')
      .find({ vereinId, _id: { $in: ids.map(id => new ObjectId(id)) } }).sort({ erstelltAm: -1 }).toArray();
    const nachId = new Map(verkaeufe.map(v => [v._id.toString(), v]));
    if (verkaeufe.length !== ids.length || positionen.some(p => !Array.isArray(nachId.get(p.vorgangId)?.positionen) ||
      !nachId.get(p.vorgangId)?.positionen[p.positionsIndex]))
      return json({ fehler: 'Mindestens eine Position wurde nicht gefunden.' }, { status: 404 });
    if (positionen.some(p => {
      const z = nachId.get(p.vorgangId)!.positionen[p.positionsIndex];
      return !Number.isSafeInteger(z.menge) || z.menge < 0 ||
        !['direkt', 'bestellung'].includes(z.verkaufsart);
    })) return json({ fehler: 'Eine Position enthält ungültige Verkaufsdaten.' }, { status: 409 });
    const groesseIds = [...new Set(positionen.map(p => nachId.get(p.vorgangId)!.positionen[p.positionsIndex].groesseId).filter(gueltigeId))];
    const [groessen, rechnungen, gutschriften] = await Promise.all([
      db.collection('groessen').find({ vereinId, _id: { $in: groesseIds.map(id => new ObjectId(id)) } }).project({ bezeichnung: 1 }).toArray(),
      db.collection<Omit<ExportRechnung, '_id'> & { vereinId: string }>('vereinskleider_rechnungen').find({ vereinId, verkaufId: { $in: ids } }).toArray(),
      db.collection<Omit<ExportGutschrift, '_id'> & { vereinId: string }>('vereinskleider_gutschriften').find({ vereinId, verkaufId: { $in: ids } }).toArray()
    ]);
    const bytes = await erstelleVereinskleiderExcel(verkaeufe, positionen,
      new Map(groessen.map(g => [g._id.toString(), String(g.bezeichnung)])), rechnungen, gutschriften);
    return new Response(new Uint8Array(bytes), { headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="vereinskleiderbestellungen.xlsx"',
      'Cache-Control': 'private, no-store'
    } });
  } catch (fehler) {
    console.error('Vereinskleider Excel:', fehler);
    return json({ fehler: 'Excel-Export fehlgeschlagen.' }, { status: 500 });
  }
};
