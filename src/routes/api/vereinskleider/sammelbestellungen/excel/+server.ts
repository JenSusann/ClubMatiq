import { json, type RequestHandler } from '@sveltejs/kit';
import { ObjectId } from 'mongodb';
import { db } from '../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../lib/server/berechtigungen';
import { erstelleBestellExcel, type ExcelBestellung } from '../../../../../lib/server/lieferantenbestellungen-excel';

function gueltigeId(wert: unknown): wert is string {
  return typeof wert === 'string' && /^[a-f0-9]{24}$/i.test(wert);
}

export const POST: RequestHandler = async ({ request, locals }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'kleiderlieferantenbestellungen:exportieren');
  if (zugriff) return zugriff;
  const daten = await request.json().catch(() => null);
  const ids: unknown = daten?.bestellungIds;
  if (!Array.isArray(ids) || ids.length < 1 || ids.length > 500 || !ids.every(gueltigeId))
    return json({ fehler: 'Bitte 1 bis 500 gültige Bestellungen auswählen.' }, { status: 400 });
  const eindeutig = [...new Set(ids.map(id => id.toLowerCase()))];
  if (eindeutig.length !== ids.length)
    return json({ fehler: 'Bestellungen dürfen nicht doppelt ausgewählt werden.' }, { status: 400 });
  const vereinId = locals.benutzer!.vereinId;
  try {
    const bestellungen = await db.collection<Omit<ExcelBestellung, '_id'> & { vereinId: string }>('vereinskleider_sammelbestellungen')
      .find({ vereinId, _id: { $in: eindeutig.map(id => new ObjectId(id)) } }).sort({ erstelltAm: -1 }).toArray();
    if (bestellungen.length !== eindeutig.length)
      return json({ fehler: 'Mindestens eine Bestellung wurde nicht gefunden.' }, { status: 404 });
    if (bestellungen.some(b => !Array.isArray(b.positionen) || !b.positionen.length ||
      b.positionen.some(p => !Number.isSafeInteger(p.menge) || p.menge < 1)))
      return json({ fehler: 'Eine Bestellung enthält ungültige Positionen.' }, { status: 409 });
    const groesseIds = [...new Set(bestellungen.flatMap(b => b.positionen.map(p => p.groesseId)).filter(gueltigeId))];
    const groessen = await db.collection('groessen').find({ vereinId, _id: { $in: groesseIds.map(id => new ObjectId(id)) } })
      .project({ bezeichnung: 1 }).toArray();
    const bytes = await erstelleBestellExcel(bestellungen, new Map(groessen.map(g => [g._id.toString(), String(g.bezeichnung)])));
    return new Response(new Uint8Array(bytes), { headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="lieferantenbestellungen.xlsx"',
      'Cache-Control': 'private, no-store'
    } });
  } catch (fehler) {
    console.error('Lieferantenbestellungen Excel:', fehler);
    return json({ fehler: 'Excel-Export fehlgeschlagen.' }, { status: 500 });
  }
};
