import { json } from '@sveltejs/kit';
import { ObjectId } from 'mongodb';
import { db, client } from '../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../lib/server/berechtigungen';
import { validiereRollenrechte } from '../../../../../lib/server/rollenprofile';
import { ROLLEN_COLLECTION } from '../../../../../lib/server/rollenpersistenz';
import type { RequestHandler } from './$types';
export const PATCH: RequestHandler = async ({locals,params,request}) => {
  const zugriff = pruefeBerechtigung(locals.benutzer,'benutzer:bearbeiten');
  if (zugriff) return zugriff;
  const b = locals.benutzer!;
  if (![params.id,b.id,b.vereinId].every(id=>/^[a-f0-9]{24}$/.test(id))) return json({fehler:'Ungültige ID.'},{status:400});
  const d: unknown = await request.json().catch(()=>null);
  if (!d || typeof d !== 'object' || Array.isArray(d)) return json({fehler:'Ungültige Daten.'},{status:400});
  const daten = d as Record<string,unknown>;
  if (Object.keys(daten).length !== 2 || typeof daten.vorname !== 'string' || typeof daten.nachname !== 'string') return json({fehler:'Nur Vorname und Nachname sind änderbar.'},{status:400});
  const vorname = daten.vorname.trim(), nachname = daten.nachname.trim();
  if (!vorname || !nachname || vorname.length>100 || nachname.length>100) return json({fehler:'Ungültiger Name.'},{status:400});
  try {
    return await client.withSession(session=>session.withTransaction(async()=>{
      const verein = await db.collection('vereine').findOne({_id:new ObjectId(b.vereinId),eigeneRollenAktiv:true,rollenSessionsFreigegeben:true},{session});
      if (!verein) return json({fehler:'Keine Berechtigung.'},{status:403});
      const col = db.collection('benutzer');
      const akteur = await col.findOne({_id:new ObjectId(b.id),vereinId:b.vereinId,aktiv:true,rolle:'mitglied',rollenprofilIds:null},{session});
      if (!akteur || typeof akteur.rollenprofilId !== 'string' || !/^[a-f0-9]{24}$/.test(akteur.rollenprofilId)) return json({fehler:'Keine Berechtigung.'},{status:403});
      const profil = await db.collection(ROLLEN_COLLECTION).findOne({_id:new ObjectId(akteur.rollenprofilId),vereinId:b.vereinId},{session});
      let rechte;
      try { rechte = validiereRollenrechte(profil?.berechtigungen); } catch { return json({fehler:'Keine Berechtigung.'},{status:403}); }
      if (!rechte.includes('benutzer:bearbeiten')) return json({fehler:'Keine Berechtigung.'},{status:403});
      const filter = {_id:new ObjectId(params.id),vereinId:b.vereinId,rolle:'mitglied',rollenprofilId:null,rollenprofilIds:null};
      const ziel = await col.findOne(filter,{session});
      if (!ziel) return json({fehler:'Benutzer nicht gefunden oder geschützt.'},{status:404});
      const aktualisiert = await col.updateOne(filter,{$set:{vorname,nachname}},{session});
      if (aktualisiert.matchedCount !== 1) return json({fehler:'Benutzer wurde zwischenzeitlich geändert.'},{status:409});
      const revision = await db.collection('vereine').updateOne({_id:new ObjectId(b.vereinId),eigeneRollenAktiv:true,rollenSessionsFreigegeben:true},{$inc:{rollenRevision:1}},{session});
      if (revision.matchedCount !== 1) throw new Error('VEREIN_KONFLIKT');
      await db.collection('rollenhistorie').insertOne({vereinId:b.vereinId,akteur:b.id,aktion:'benutzerstammdaten_bearbeitet',benutzerId:params.id,vorher:{vorname:ziel.vorname,nachname:ziel.nachname},nachher:{vorname,nachname},zeitpunkt:new Date()},{session});
      return json({erfolg:true});
    }));
  } catch (e) {
    if (e instanceof Error && e.message === 'VEREIN_KONFLIKT') return json({fehler:'Verein wurde zwischenzeitlich geändert. Bitte neu laden.'},{status:409});
    return json({fehler:'Benutzer konnte nicht geändert werden.'},{status:500});
  }
};
