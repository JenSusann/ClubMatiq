import { json } from '@sveltejs/kit';
import { ObjectId } from 'mongodb';
import type { RequestHandler } from './$types';
import { db, client } from '../../../lib/server/mongodb';
import { rollenListe } from '../../../lib/server/rollenpersistenz';
import { eigeneRollenAktiv, validiereRollenprofil } from '../../../lib/server/rollenmodell';
import { speichereRolle, loescheRolle } from '../../../lib/server/rollenverwaltung';
import { kopiereStandardrollenrechte, delegierbareRechte, freigegebeneAltberechtigungen, pruefeNeueAltberechtigungen, vorschauRollenmigration, materialisiereRollenrechte, loeseFreigegebeneSammelrechteAb } from '../../../lib/server/rollenprofile';

import { darfRollenrechteVerwalten, geschuetzterRollenadmin, hatRollenzugriff, type RollenZugriff } from '../../../lib/server/rollendelegation';

async function zugang(benutzer: App.Locals['benutzer'], recht: RollenZugriff) {
  if (!benutzer) return json({fehler:'Nicht angemeldet.'},{status:401});
  if (!hatRollenzugriff(benutzer, recht)) return json({fehler:'Keine Berechtigung für diese Aktion.'},{status:403});
  if (typeof benutzer.vereinId !== 'string' || !/^[a-f0-9]{24}$/i.test(benutzer.vereinId)) return json({fehler:'Ungültiger Vereinskontext.'},{status:403});
  const verein = await db.collection('vereine').findOne({_id:new ObjectId(benutzer.vereinId)});
  if (!eigeneRollenAktiv(verein)) return json({fehler:'Eigene Rollen sind deaktiviert.'},{status:403});
  return null;
}

function fehlerAntwort(error: unknown) {
  if (error && typeof error === 'object' && 'code' in error && error.code === 11000) return json({fehler:'Rollenname bereits vorhanden.'},{status:409});
  const code = error instanceof Error ? error.message : '';
  if (code === 'ROLLEN_ALTBERECHTIGUNG') return json({fehler:'Altberechtigungen dürfen nicht neu vergeben werden. Bitte Einzelrechte verwenden.'},{status:400});
  if (code === 'ROLLEN_KONFLIKT' || code === 'ROLLEN_REFERENZIERT') return json({fehler:code},{status:409});
  if (code === 'ROLLEN_DEAKTIVIERT' || code === 'ROLLEN_ADMIN_ERFORDERLICH' || code === 'ROLLEN_RECHTEGRENZE') return json({fehler:code},{status:403});
  console.error('Rollenverwaltung fehlgeschlagen:');
  return json({fehler:'Rollenverwaltung fehlgeschlagen.'},{status:500});
}

export const GET: RequestHandler = async ({locals, url}) => {
  try {
    const fehler = await zugang(locals.benutzer, 'rollen:lesen');
    if (fehler) return fehler;
    const vereinId = locals.benutzer!.vereinId;
    const b = locals.benutzer!;
    const admin = geschuetzterRollenadmin(b);
    const eigeneRechte = admin ? undefined : b.profilrechte ?? [];
    if (url?.searchParams.get('migration') === 'vorschau') {
      if (!admin) return json({fehler:'Administrator erforderlich.'},{status:403});
      const rollen = await rollenListe(db,vereinId);
      return json({rollen:rollen.map(r => ({id:r._id.toString(), name:r.name, revision:r.revision, ...vorschauRollenmigration(r.berechtigungen)}))},{headers:{'Cache-Control':'private, no-store'}});
    }
    const freigabe = await db.collection('vereine').findOne({_id:new ObjectId(vereinId),eigeneRollenAktiv:true,rollenSessionsFreigegeben:true});
    const rollen = await rollenListe(db,vereinId);
    const profilvorlagen = Object.fromEntries(rollen.map(r => { try { const rechte = loeseFreigegebeneSammelrechteAb(r.berechtigungen); pruefeNeueAltberechtigungen(rechte); return [r._id.toString(),darfRollenrechteVerwalten(eigeneRechte, rechte) ? rechte : null]; } catch { return [r._id.toString(),null]; } }));
    return json({rollen,profilvorlagen,verwaltbareRollenIds:rollen.filter(r => darfRollenrechteVerwalten(eigeneRechte, r.berechtigungen)).map(r=>r._id.toString()),berechtigungen:delegierbareRechte().filter(r => darfRollenrechteVerwalten(eigeneRechte, [r])),altberechtigungen:freigegebeneAltberechtigungen(),standardvorlagen:Object.fromEntries(['admin','materialverantwortlich','leiter','mitglied','kassier'].map(rolle => [rolle,kopiereStandardrollenrechte(rolle)] as const).filter(([, rechte]) => darfRollenrechteVerwalten(eigeneRechte, rechte))),zuweisungFreigegeben:admin && freigabe !== null && freigabe?.rollenSessionsFreigegeben === true},{headers:{'Cache-Control':'private, no-store'}});
  } catch (error) { return fehlerAntwort(error); }
};

export const POST: RequestHandler = async ({locals,request}) => {
  try {
    const fehler = await zugang(locals.benutzer, 'rollen:erstellen');
    if (fehler) return fehler;
    const daten = await request.json().catch(()=>null);
    let profil;
    try {
      if (daten && typeof daten === 'object' && 'standardrolle' in daten) {
        const rechte = kopiereStandardrollenrechte(daten.standardrolle);
        if (!rechte.length) throw new Error('Unbekannte Standardrolle.');
        profil = {name:daten.name,beschreibung:daten.beschreibung,berechtigungen:rechte};
       } else if (daten && typeof daten === 'object' && 'quellrolleId' in daten) {
        if (typeof daten.quellrolleId !== 'string' || !/^[a-f0-9]{24}$/.test(daten.quellrolleId)) throw new Error('Ungültige Quellrolle.');
        const quelle = (await rollenListe(db,locals.benutzer!.vereinId)).find(r => r._id.toString() === daten.quellrolleId);
        if (!quelle) throw new Error('Unbekannte Quellrolle.');
        profil = {name:daten.name,beschreibung:daten.beschreibung,berechtigungen:loeseFreigegebeneSammelrechteAb(quelle.berechtigungen)};
      } else profil = daten;
      pruefeNeueAltberechtigungen(validiereRollenprofil(profil).berechtigungen);
    } catch { return json({fehler:'Ungültiges Rollenprofil.'},{status:400}); }
    const b = locals.benutzer!;
    return json(await speichereRolle(client,db,b.vereinId,b.id,profil),{status:201,headers:{'Cache-Control':'private, no-store'}});
  } catch (error) { return fehlerAntwort(error); }
};

export const PATCH: RequestHandler = async ({locals,request}) => {
  try {
    const fehler = await zugang(locals.benutzer, 'rollen:bearbeiten');
    if (fehler) return fehler;
    const daten = await request.json().catch(()=>null);
    if (!daten || typeof daten.id !== 'string' || !/^[a-f0-9]{24}$/.test(daten.id) || !Number.isSafeInteger(daten.revision) || daten.revision < 1) return json({fehler:'Ungültige Rollenreferenz.'},{status:400});
    let profil = daten.profil;
    if (daten.aktion === 'einzelrechte_materialisieren' || daten.aktion === 'sammelrechte_abloesen') {
      if (!geschuetzterRollenadmin(locals.benutzer)) return json({fehler:'Administrator erforderlich.'},{status:403});
      const quelle = (await rollenListe(db,locals.benutzer!.vereinId)).find(r => r._id.toString() === daten.id && r.revision === daten.revision);
      if (!quelle) return json({fehler:'ROLLEN_KONFLIKT'},{status:409});
      try {
        profil = {name:quelle.name,beschreibung:quelle.beschreibung,berechtigungen:daten.aktion === 'sammelrechte_abloesen' ? loeseFreigegebeneSammelrechteAb(quelle.berechtigungen) : materialisiereRollenrechte(quelle.berechtigungen)};
      } catch { return json({fehler:'Fehlende Berechtigungsvoraussetzungen. Rolle manuell prüfen.'},{status:400}); }
    }
    try { validiereRollenprofil(profil); } catch { return json({fehler:'Ungültiges Rollenprofil.'},{status:400}); }
    const b = locals.benutzer!;
    return json(await speichereRolle(client,db,b.vereinId,b.id,profil,{id:daten.id,revision:daten.revision}),{headers:{'Cache-Control':'private, no-store'}});
  } catch (error) { return fehlerAntwort(error); }
};

export const DELETE: RequestHandler = async ({locals,request}) => {
  try {
    const fehler = await zugang(locals.benutzer, 'rollen:loeschen');
    if (fehler) return fehler;
    const daten = await request.json().catch(()=>null);
    if (!daten || typeof daten.id !== 'string' || !/^[a-f0-9]{24}$/.test(daten.id) || !Number.isSafeInteger(daten.revision) || daten.revision < 1) return json({fehler:'Ungültige Rollenreferenz.'},{status:400});
    const b = locals.benutzer!;
    await loescheRolle(client,db,b.vereinId,b.id,daten.id,daten.revision);
    return json({erfolg:true});
  } catch (error) { return fehlerAntwort(error); }
};
