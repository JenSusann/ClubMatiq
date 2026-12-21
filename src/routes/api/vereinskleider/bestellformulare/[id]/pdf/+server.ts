import { error, json, type RequestHandler } from '@sveltejs/kit';
import { Binary, ObjectId } from 'mongodb';
import { client, db } from '../../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../../lib/server/berechtigungen';
import { formularProjektion, type FormularVorlage } from '../../../../../../lib/server/kleiderbestellformular';
import { ladeDruckdaten } from '../../../../../../lib/server/kleiderbestellformular-druckdaten';
import { erstelleBestellformularPdf } from '../../../../../../lib/server/kleiderbestellformular-pdf';

export const GET: RequestHandler = async ({ locals, params, url }) => {
  const historie = url.searchParams.get('historie') === '1';
  const snapshotId = url.searchParams.get('stand');
  const zugriff = pruefeBerechtigung(locals.benutzer, historie ? 'kleiderformulare:lesen' : 'kleiderformulare:pdf');
  if (zugriff) return zugriff;
  if (!params.id || !ObjectId.isValid(params.id)) error(400, 'Ungültige Vorlagen-ID.');
  const vereinId = locals.benutzer!.vereinId;
  const vorlage = await db.collection<FormularVorlage & { vereinId: string; revision: number; archiviert: boolean }>('vereinskleider_bestellformulare').findOne({ _id: new ObjectId(params.id), vereinId }, { projection: historie || snapshotId ? { _id: 1 } : { ...formularProjektion, revision: 1, archiviert: 1 } });
  if (!vorlage) error(404, 'Vorlage nicht gefunden.');
  const riegenId = url.searchParams.get('riegenId')?.toLowerCase();
  if(riegenId && !/^[a-f0-9]{24}$/i.test(riegenId)) error(400,'Ungültige Riegen-ID.');
  const mitgliedId = url.searchParams.get('mitgliedId')?.toLowerCase();
  if (mitgliedId && !/^[a-f0-9]{24}$/i.test(mitgliedId)) error(400, 'Ungültige Mitglieder-ID.');
  const snapshots = db.collection<{vereinId:string;vorlageId:string;revision:number;mitgliedId:string;riegenId?:string;pdf:Binary;erstelltAm:Date;erstelltVon:string}>('vereinskleider_bestellformular_staende');
  if (historie) {
    const staende = await snapshots.find({vereinId,vorlageId:new ObjectId(params.id).toHexString()}).sort({erstelltAm:-1,_id:-1}).limit(100).project({_id:1,revision:1,mitgliedId:1,riegenId:1,erstelltAm:1,erstelltVon:1}).toArray();
    return json(staende.map(s => ({ _id: s._id, revision: s.revision, mitgliedId: s.mitgliedId, riegenId: s.riegenId, erstelltAm: s.erstelltAm, erstelltVon: s.erstelltVon })),{headers:{'Cache-Control':'private, no-store'}});
  }
  const antwort = (bytes: Uint8Array) => new Response(new Uint8Array(bytes), { headers: {
    'Content-Type': 'application/pdf',
    'X-Content-Type-Options': 'nosniff',
    'Content-Disposition': (url.searchParams.get('download') === '1' ? 'attachment' : 'inline') + '; filename="kleiderbestellung-' + params.id + '.pdf"',
    'Cache-Control': 'private, no-store'
  } });
  if (snapshotId) {
    if (!/^[a-f0-9]{24}$/i.test(snapshotId)) error(400,'Ungültiger Formularstand.');
    const stand = await snapshots.findOne({_id:new ObjectId(snapshotId),vereinId,vorlageId:new ObjectId(params.id).toHexString()}, { projection: { pdf: 1 } });
    if (!stand) error(404,'Formularstand nicht gefunden.');
    return antwort(stand.pdf.buffer);
  }
  if (vorlage.archiviert) error(409, 'Archivierte Vorlage zuerst reaktivieren.');
  let daten;
  try { daten = await ladeDruckdaten(vereinId, vorlage, vorlage.revision, mitgliedId, riegenId); }
  catch { error(409, 'Formulardaten nicht verfügbar. Bitte Vorlage und Stammdaten prüfen.'); }
  const bytes = await erstelleBestellformularPdf(daten);
  return antwort(bytes);
};

export const POST: RequestHandler = async ({locals,params,request}) => {
  const zugriff=pruefeBerechtigung(locals.benutzer,'kleiderformulare:stand_speichern');
  if(zugriff) return zugriff;
  if(!params.id || !ObjectId.isValid(params.id)) error(400,'Ungültige Vorlagen-ID.');
  const benutzer=locals.benutzer!;
  const roh=await request.json().catch(()=>null);
  if(!roh || !Number.isSafeInteger(roh.revision) || roh.revision<1 || (roh.mitgliedId != null && (typeof roh.mitgliedId!=='string' || !/^[a-f0-9]{24}$/i.test(roh.mitgliedId)))) error(400,'Ungültige Formulardaten.');
  if(roh.riegenId != null && (typeof roh.riegenId !== 'string' || !/^[a-f0-9]{24}$/i.test(roh.riegenId))) error(400,'Ungültige Riegen-ID.');
  const vorlage=await db.collection<FormularVorlage & {vereinId:string;revision:number;archiviert:boolean}>('vereinskleider_bestellformulare').findOne({_id:new ObjectId(params.id),vereinId:benutzer.vereinId}, { projection: { ...formularProjektion, revision: 1, archiviert: 1 } });
  if(!vorlage) error(404,'Vorlage nicht gefunden.');
  if(vorlage.archiviert || vorlage.revision!==roh.revision) error(409,'Vorlage wurde geändert oder archiviert.');
  const mitgliedId = roh.mitgliedId?.toLowerCase();
  const riegenId = roh.riegenId?.toLowerCase();
  let daten;
  try { daten=await ladeDruckdaten(benutzer.vereinId,vorlage,vorlage.revision,mitgliedId,riegenId); }
  catch { error(409,'Formulardaten nicht verfügbar.'); }
  const bytes=await erstelleBestellformularPdf(daten);
  if(bytes.byteLength>10*1024*1024) error(413,'Formularstand zu gross.');
  // PDF-Erstellung ausserhalb der Transaktion halten. Unmittelbar vor dem Insert
  // muss die gelesene Revision noch aktiv sein. Der Schreibkonfliktpunkt liegt
  // auf der Vorlage selbst und wird zusammen mit dem unveränderlichen Stand committed.
  const vorlageId = new ObjectId(params.id);
  const standId = new ObjectId();
  const stand = { _id: standId, vereinId: benutzer.vereinId, vorlageId: vorlageId.toHexString(), revision: vorlage.revision, mitgliedId: mitgliedId ?? '', riegenId: riegenId ?? '', pdf: new Binary(bytes), erstelltAm: new Date(), erstelltVon: benutzer.id };
  let gespeichert: boolean;
  try {
    gespeichert = await client.withSession(session => session.withTransaction(async () => {
      const result = await db.collection('vereinskleider_bestellformulare').updateOne(
        { _id: vorlageId, vereinId: benutzer.vereinId, revision: vorlage.revision, archiviert: { $ne: true } },
        { $set: { letzterFormularstandId: standId.toHexString() } },
        { session }
      );
      if (!result.matchedCount) return false;
      await db.collection('vereinskleider_bestellformular_staende').insertOne(stand, { session });
      return true;
    }));
  } catch {
    error(500, 'Formularstand konnte nicht gespeichert werden.');
  }
  if (!gespeichert) error(409, 'Vorlage wurde zwischenzeitlich geändert, archiviert oder gelöscht.');
  return json({ id: standId.toHexString(), revision: vorlage.revision }, { status: 201, headers: { 'Cache-Control': 'private, no-store' } });
};
