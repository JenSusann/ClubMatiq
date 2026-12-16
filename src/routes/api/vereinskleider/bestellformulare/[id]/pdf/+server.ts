import { error, json, type RequestHandler } from '@sveltejs/kit';
import { Binary, ObjectId } from 'mongodb';
import { db } from '../../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../../lib/server/berechtigungen';
import type { FormularVorlage } from '../../../../../../lib/server/kleiderbestellformular';
import { ladeDruckdaten } from '../../../../../../lib/server/kleiderbestellformular-druckdaten';
import { erstelleBestellformularPdf } from '../../../../../../lib/server/kleiderbestellformular-pdf';

export const GET: RequestHandler = async ({ locals, params, url }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, url.searchParams.get('historie') === '1' ? 'kleiderformulare:lesen' : 'kleiderformulare:pdf');
  if (zugriff) return zugriff;
  if (!params.id || !ObjectId.isValid(params.id)) error(400, 'Ungültige Vorlagen-ID.');
  const vereinId = locals.benutzer!.vereinId;
  const vorlage = await db.collection<FormularVorlage & { vereinId: string; revision: number; archiviert: boolean }>('vereinskleider_bestellformulare').findOne({ _id: new ObjectId(params.id), vereinId });
  if (!vorlage) error(404, 'Vorlage nicht gefunden.');
  const riegenId = url.searchParams.get('riegenId') ?? undefined;
  if(riegenId && !/^[a-f0-9]{24}$/i.test(riegenId)) error(400,'Ungültige Riegen-ID.');
  const mitgliedId = url.searchParams.get('mitgliedId') ?? undefined;
  if (mitgliedId && !/^[a-f0-9]{24}$/i.test(mitgliedId)) error(400, 'Ungültige Mitglieder-ID.');
  const snapshots = db.collection<{vereinId:string;vorlageId:string;revision:number;mitgliedId:string;pdf:Binary;erstelltAm:Date;erstelltVon:string}>('vereinskleider_bestellformular_staende');
  if (url.searchParams.get('historie') === '1') {
    const staende = await snapshots.find({vereinId,vorlageId:new ObjectId(params.id).toHexString()}).sort({erstelltAm:-1,_id:-1}).limit(100).project({_id:1,revision:1,mitgliedId:1,riegenId:1,erstelltAm:1,erstelltVon:1}).toArray();
    return json(staende,{headers:{'Cache-Control':'private, no-store'}});
  }
  const snapshotId = url.searchParams.get('stand');
  const antwort = (bytes: Uint8Array) => new Response(new Uint8Array(bytes), { headers: {
    'Content-Type': 'application/pdf',
    'Content-Disposition': (url.searchParams.get('download') === '1' ? 'attachment' : 'inline') + '; filename="kleiderbestellung-' + params.id + '.pdf"',
    'Cache-Control': 'private, no-store'
  } });
  if (snapshotId) {
    if (!/^[a-f0-9]{24}$/i.test(snapshotId)) error(400,'Ungültiger Formularstand.');
    const stand = await snapshots.findOne({_id:new ObjectId(snapshotId),vereinId,vorlageId:new ObjectId(params.id).toHexString()});
    if (!stand) error(404,'Formularstand nicht gefunden.');
    return antwort(stand.pdf.buffer);
  }
  if (vorlage.archiviert) error(409, 'Archivierte Vorlage zuerst reaktivieren.');
  let daten;
  try { daten = await ladeDruckdaten(vereinId, vorlage, vorlage.revision, mitgliedId, riegenId); }
  catch { error(409, 'Formulardaten nicht verfügbar. Bitte Vorlage und Stammdaten prüfen.'); }
  const bytes = await erstelleBestellformularPdf(daten);
  return new Response(new Uint8Array(bytes), { headers: {
    'Content-Type': 'application/pdf',
    'Content-Disposition': (url.searchParams.get('download') === '1' ? 'attachment' : 'inline') + '; filename="kleiderbestellung-' + params.id + '.pdf"',
    'Cache-Control': 'private, no-store'
  } });
};

export const POST: RequestHandler = async ({locals,params,request}) => {
  const zugriff=pruefeBerechtigung(locals.benutzer,'kleiderformulare:stand_speichern');
  if(zugriff) return zugriff;
  if(!params.id || !ObjectId.isValid(params.id)) error(400,'Ungültige Vorlagen-ID.');
  const benutzer=locals.benutzer!;
  const roh=await request.json().catch(()=>null);
  if(!roh || !Number.isSafeInteger(roh.revision) || roh.revision<1 || (roh.mitgliedId != null && (typeof roh.mitgliedId!=='string' || !/^[a-f0-9]{24}$/i.test(roh.mitgliedId)))) error(400,'Ungültige Formulardaten.');
  if(roh.riegenId != null && (typeof roh.riegenId !== 'string' || !/^[a-f0-9]{24}$/i.test(roh.riegenId))) error(400,'Ungültige Riegen-ID.');
  const vorlage=await db.collection<FormularVorlage & {vereinId:string;revision:number;archiviert:boolean}>('vereinskleider_bestellformulare').findOne({_id:new ObjectId(params.id),vereinId:benutzer.vereinId});
  if(!vorlage) error(404,'Vorlage nicht gefunden.');
  if(vorlage.archiviert || vorlage.revision!==roh.revision) error(409,'Vorlage wurde geändert oder archiviert.');
  let daten;
  try { daten=await ladeDruckdaten(benutzer.vereinId,vorlage,vorlage.revision,roh.mitgliedId ?? undefined,roh.riegenId ?? undefined); }
  catch { error(409,'Formulardaten nicht verfügbar.'); }
  const bytes=await erstelleBestellformularPdf(daten);
  if(bytes.byteLength>10*1024*1024) error(413,'Formularstand zu gross.');
  const result=await db.collection('vereinskleider_bestellformular_staende').insertOne({vereinId:benutzer.vereinId,vorlageId:new ObjectId(params.id).toHexString(),revision:vorlage.revision,mitgliedId:roh.mitgliedId ?? '',riegenId:roh.riegenId ?? '',pdf:new Binary(bytes),erstelltAm:new Date(),erstelltVon:benutzer.id});
  return json({id:String(result.insertedId),revision:vorlage.revision},{status:201,headers:{'Cache-Control':'private, no-store'}});
};
