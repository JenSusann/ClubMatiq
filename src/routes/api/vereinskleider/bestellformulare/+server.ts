import { json } from '@sveltejs/kit';
import { ObjectId } from 'mongodb';
import { client, db } from '../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../lib/server/berechtigungen';
import { formularLesedaten, formularProjektion, validiereFormularVorlage, type FormularVorlage } from '../../../../lib/server/kleiderbestellformular';
import { pruefeFormularReferenzen } from '../../../../lib/server/kleiderbestellformular-referenzen';
import type { RequestHandler } from './$types';

type Vorlage = FormularVorlage & { vereinId: string; archiviert: boolean; revision: number; erstelltAm: Date; aktualisiertAm: Date; erstelltVon: string };
const sammlung = () => db.collection<Vorlage>('vereinskleider_bestellformulare');
const headers = { 'Cache-Control': 'private, no-store' };
const fehler = (text: string, status = 400) => json({ fehler: text }, { status, headers });
const projektion = {
  _id: 1, vereinId: 1, archiviert: 1, revision: 1, erstelltAm: 1, aktualisiertAm: 1, erstelltVon: 1,
  ...formularProjektion
};
export const GET: RequestHandler = async ({ locals }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'kleiderformulare:lesen');
  if (zugriff) return zugriff;
  try {
    const vorlagen = await sammlung().find({ vereinId: locals.benutzer!.vereinId }, { projection: projektion }).sort({ aktualisiertAm: -1 }).limit(500).toArray();
    return json(vorlagen.map(v => ({
      ...formularLesedaten(v), _id: v._id, vereinId: v.vereinId,
      archiviert: v.archiviert, revision: v.revision, erstelltAm: v.erstelltAm,
      aktualisiertAm: v.aktualisiertAm, erstelltVon: v.erstelltVon
    })), { headers });
  } catch {
    return fehler('Vorlagen konnten nicht geladen werden.', 500);
  }
};
export const POST: RequestHandler = async ({ locals, request }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'kleiderformulare:erstellen');
  if (zugriff) return zugriff;
  const benutzer = locals.benutzer!;
  const roh = await request.json().catch(() => null);
  let vorlage: FormularVorlage;
  try { vorlage = validiereFormularVorlage(roh); }
  catch (e) { return fehler(e instanceof Error ? e.message : 'Ungültige Formularvorlage.'); }
  if (!await pruefeFormularReferenzen(benutzer.vereinId, vorlage)) return fehler('Ungültige Artikel-, Varianten- oder Riegenzuordnung.');
  const jetzt = new Date();
  const dokument = { ...vorlage, vereinId: benutzer.vereinId, archiviert: false, revision: 1, erstelltAm: jetzt, aktualisiertAm: jetzt, erstelltVon: benutzer.id };
  const result = await sammlung().insertOne(dokument);
  return json({ ...dokument, _id: result.insertedId }, { status: 201, headers });
};
export const PATCH: RequestHandler = async ({ locals, request }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'kleiderformulare:lesen');
  if (zugriff) return zugriff;
  const benutzer = locals.benutzer!;
  const roh = await request.json().catch(() => null);
  if (!roh || typeof roh.id !== 'string' || !ObjectId.isValid(roh.id) || !Number.isSafeInteger(roh.revision) || roh.revision < 1) return fehler('Ungültige ID oder Revision.');
  if (!['loeschen', 'duplizieren', 'archivieren', 'reaktivieren', 'bearbeiten'].includes(roh.aktion)) return fehler('Ungültige Aktion.');
  const aktionsrecht = roh.aktion === 'loeschen' ? 'kleiderformulare:loeschen' : roh.aktion === 'duplizieren' ? 'kleiderformulare:erstellen' : 'kleiderformulare:bearbeiten';
  const aktionsfehler = pruefeBerechtigung(locals.benutzer, aktionsrecht);
  if (aktionsfehler) return aktionsfehler;
  const filter = { _id: new ObjectId(roh.id), vereinId: benutzer.vereinId };
  const alt = await sammlung().findOne(filter, { projection: projektion });
  if (!alt) return fehler('Vorlage nicht gefunden.', 404);
  if (alt.revision !== roh.revision) return fehler('Vorlage wurde zwischenzeitlich geändert.', 409);
  if (roh.aktion === 'loeschen') {
    try {
      const zustand = await client.withSession(session => session.withTransaction(async () => {
        const stand = await db.collection('vereinskleider_bestellformular_staende').findOne(
          { vereinId: benutzer.vereinId, vorlageId: String(alt._id) }, { session, projection: { _id: 1 } }
        );
        if (stand) return 'stand';
        // Die Snapshot-Speicherung schreibt dieselbe Vorlage innerhalb ihrer Transaktion.
        // Bei einem konkurrierenden Snapshot wird dieser Löschversuch wiederholt bzw. abgebrochen.
        const result = await sammlung().deleteOne({ ...filter, revision: alt.revision, archiviert: true }, { session });
        return result.deletedCount === 1 ? 'geloescht' : 'konflikt';
      }));
      if (zustand === 'stand') return fehler('Vorlagen mit gespeicherten Formularständen können nur archiviert werden.', 409);
      if (zustand !== 'geloescht') return fehler('Vorlage zuerst archivieren oder aktualisieren.', 409);
      return json({ erfolg: true }, { headers });
    } catch {
      return fehler('Vorlage konnte nicht gelöscht werden.', 500);
    }
  }
  const jetzt = new Date();
  if (roh.aktion === 'duplizieren') {
    let kopie: FormularVorlage;
    try { kopie = validiereFormularVorlage(alt); }
    catch { return fehler('Vorlage enthält ungültige Formulardaten.', 409); }
    if (!await pruefeFormularReferenzen(benutzer.vereinId, kopie)) return fehler('Ungültige Artikel-, Varianten- oder Riegenzuordnung.');
    const dokument = { ...kopie, vereinId: benutzer.vereinId, titel: (kopie.titel.slice(0, 142) + ' (Kopie)'), archiviert: false, revision: 1, erstelltAm: jetzt, aktualisiertAm: jetzt, erstelltVon: benutzer.id };
    const result = await sammlung().insertOne(dokument);
    return json({ ...dokument, _id: result.insertedId }, { status: 201, headers });
  }
  let aenderung: Partial<Vorlage>;
  if (roh.aktion === 'archivieren' || roh.aktion === 'reaktivieren') {
    aenderung = { archiviert: roh.aktion === 'archivieren' };
  } else {
    if (alt.archiviert) return fehler('Archivierte Vorlage zuerst reaktivieren.', 409);
    try { aenderung = validiereFormularVorlage(roh.vorlage); }
    catch (e) { return fehler(e instanceof Error ? e.message : 'Ungültige Formularvorlage.'); }
    if (!await pruefeFormularReferenzen(benutzer.vereinId, aenderung as FormularVorlage)) return fehler('Ungültige Artikel-, Varianten- oder Riegenzuordnung.');
  }
  if (alt.revision === Number.MAX_SAFE_INTEGER) return fehler('Vorlagenrevision ausserhalb des gültigen Bereichs.', 409);
  const result = await sammlung().updateOne({ ...filter, revision: alt.revision }, { $set: { ...aenderung, aktualisiertAm: jetzt }, $inc: { revision: 1 } });
  if (!result.matchedCount) return fehler('Vorlage wurde zwischenzeitlich geändert.', 409);
  return json({ erfolg: true, revision: alt.revision + 1 }, { headers });
};
