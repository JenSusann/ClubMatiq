import { json } from '@sveltejs/kit';
import { ObjectId } from 'mongodb';
import { db } from '../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../lib/server/berechtigungen';
import { validiereFormularVorlage, type FormularVorlage } from '../../../../lib/server/kleiderbestellformular';
import { pruefeFormularReferenzen } from '../../../../lib/server/kleiderbestellformular-referenzen';
import type { RequestHandler } from './$types';

type Vorlage = FormularVorlage & { vereinId: string; archiviert: boolean; revision: number; erstelltAm: Date; aktualisiertAm: Date; erstelltVon: string };
const sammlung = () => db.collection<Vorlage>('vereinskleider_bestellformulare');
const fehler = (text: string, status = 400) => json({ fehler: text }, { status });
export const GET: RequestHandler = async ({ locals }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'kleiderformulare:lesen');
  if (zugriff) return zugriff;
  return json(await sammlung().find({ vereinId: locals.benutzer!.vereinId }).sort({ aktualisiertAm: -1 }).limit(500).toArray());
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
  return json({ ...dokument, _id: result.insertedId }, { status: 201 });
};
export const PATCH: RequestHandler = async ({ locals, request }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'kleiderformulare:lesen');
  if (zugriff) return zugriff;
  const benutzer = locals.benutzer!;
  const roh = await request.json().catch(() => null);
  if (!roh || typeof roh.id !== 'string' || !ObjectId.isValid(roh.id) || !Number.isSafeInteger(roh.revision) || roh.revision < 1) return fehler('Ungültige ID oder Revision.');
  const aktionsrecht = roh.aktion === 'loeschen' ? 'kleiderformulare:loeschen' : roh.aktion === 'duplizieren' ? 'kleiderformulare:erstellen' : 'kleiderformulare:bearbeiten';
  const aktionsfehler = pruefeBerechtigung(locals.benutzer, aktionsrecht);
  if (aktionsfehler) return aktionsfehler;
  const filter = { _id: new ObjectId(roh.id), vereinId: benutzer.vereinId };
  const alt = await sammlung().findOne(filter);
  if (!alt) return fehler('Vorlage nicht gefunden.', 404);
  if (alt.revision !== roh.revision) return fehler('Vorlage wurde zwischenzeitlich geändert.', 409);
  if (roh.aktion === 'loeschen') {
    const stand = await db.collection('vereinskleider_bestellformular_staende').findOne({vereinId:benutzer.vereinId,vorlageId:String(alt._id)});
    if (stand) return fehler('Vorlagen mit gespeicherten Formularständen können nur archiviert werden.',409);
    const result = await sammlung().deleteOne({...filter,revision:alt.revision,archiviert:true});
    if (!result.deletedCount) return fehler('Vorlage zuerst archivieren oder aktualisieren.',409);
    return json({erfolg:true});
  }
  const jetzt = new Date();
  if (roh.aktion === 'duplizieren') {
    const { _id, ...kopie } = alt;
    const dokument = { ...kopie, titel: (kopie.titel.slice(0, 142) + ' (Kopie)'), archiviert: false, revision: 1, erstelltAm: jetzt, aktualisiertAm: jetzt, erstelltVon: benutzer.id };
    const result = await sammlung().insertOne(dokument);
    return json({ ...dokument, _id: result.insertedId }, { status: 201 });
  }
  let aenderung: Partial<Vorlage>;
  if (roh.aktion === 'archivieren' || roh.aktion === 'reaktivieren') {
    aenderung = { archiviert: roh.aktion === 'archivieren' };
  } else if (roh.aktion === 'bearbeiten') {
    if (alt.archiviert) return fehler('Archivierte Vorlage zuerst reaktivieren.', 409);
    try { aenderung = validiereFormularVorlage(roh.vorlage); }
    catch (e) { return fehler(e instanceof Error ? e.message : 'Ungültige Formularvorlage.'); }
    if (!await pruefeFormularReferenzen(benutzer.vereinId, aenderung as FormularVorlage)) return fehler('Ungültige Artikel-, Varianten- oder Riegenzuordnung.');
  } else return fehler('Ungültige Aktion.');
  const result = await sammlung().updateOne({ ...filter, revision: alt.revision }, { $set: { ...aenderung, aktualisiertAm: jetzt }, $inc: { revision: 1 } });
  if (!result.matchedCount) return fehler('Vorlage wurde zwischenzeitlich geändert.', 409);
  return json({ erfolg: true, revision: alt.revision + 1 });
};
