import { error, type RequestHandler } from '@sveltejs/kit';
import { Binary, ObjectId } from 'mongodb';
import { db } from '../../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../../lib/server/berechtigungen';
import type { FormularVorlage } from '../../../../../../lib/server/kleiderbestellformular';
import { ladeDruckdaten } from '../../../../../../lib/server/kleiderbestellformular-druckdaten';
import { erstelleBestellformularPdf } from '../../../../../../lib/server/kleiderbestellformular-pdf';

export const GET: RequestHandler = async ({ locals, params, url }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'verkauf:verwalten');
  if (zugriff) return zugriff;
  if (!params.id || !ObjectId.isValid(params.id)) error(400, 'Ungültige Vorlagen-ID.');
  const vereinId = locals.benutzer!.vereinId;
  const vorlage = await db.collection<FormularVorlage & { vereinId: string; revision: number; archiviert: boolean }>('vereinskleider_bestellformulare').findOne({ _id: new ObjectId(params.id), vereinId });
  if (!vorlage) error(404, 'Vorlage nicht gefunden.');
  const mitgliedId = url.searchParams.get('mitgliedId') ?? undefined;
  if (mitgliedId && !/^[a-f0-9]{24}$/i.test(mitgliedId)) error(400, 'Ungültige Mitglieder-ID.');
  const snapshots = db.collection<{vereinId:string;vorlageId:string;revision:number;mitgliedId:string;pdf:Binary;erstelltAm:Date;erstelltVon:string}>('vereinskleider_bestellformular_staende');
  const snapshotId = url.searchParams.get('stand');
  const antwort = (bytes: Uint8Array) => new Response(new Uint8Array(bytes), { headers: {
    'Content-Type': 'application/pdf',
    'Content-Disposition': (url.searchParams.get('download') === '1' ? 'attachment' : 'inline') + '; filename="kleiderbestellung-' + params.id + '.pdf"',
    'Cache-Control': 'private, no-store'
  } });
  if (snapshotId) {
    if (!/^[a-f0-9]{24}$/i.test(snapshotId)) error(400,'Ungültiger Formularstand.');
    const stand = await snapshots.findOne({_id:new ObjectId(snapshotId),vereinId,vorlageId:params.id});
    if (!stand) error(404,'Formularstand nicht gefunden.');
    return antwort(stand.pdf.buffer);
  }
  if (vorlage.archiviert) error(409, 'Archivierte Vorlage zuerst reaktivieren.');
  let daten;
  try { daten = await ladeDruckdaten(vereinId, vorlage, vorlage.revision, mitgliedId); }
  catch { error(409, 'Formulardaten nicht verfügbar. Bitte Vorlage und Stammdaten prüfen.'); }
  const bytes = await erstelleBestellformularPdf(daten);
  return new Response(new Uint8Array(bytes), { headers: {
    'Content-Type': 'application/pdf',
    'Content-Disposition': (url.searchParams.get('download') === '1' ? 'attachment' : 'inline') + '; filename="kleiderbestellung-' + params.id + '.pdf"',
    'Cache-Control': 'private, no-store'
  } });
};
