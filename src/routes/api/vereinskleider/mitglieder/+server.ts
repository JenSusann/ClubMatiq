import { json } from '@sveltejs/kit';
import { db } from '../../../../lib/server/mongodb';
import { pruefeBerechtigung, rechteEnthalten } from '../../../../lib/server/berechtigungen';
import { ermittleRiegen, type Gruppenmitglied, type Riegenregel, type Zuordnungsriege } from '../../../../lib/server/riegenzuordnung';
import type { RequestHandler } from './$types';

type Mitglied = Gruppenmitglied & { vereinId: string; aktiv: boolean; clubdeskId?: string; vorname: string; nachname: string; status?: string; erstbezugsRabattIds?: string[] };

export const GET: RequestHandler = async ({ locals, url }) => {
  const profil = (locals.standardrollenSession ? undefined : locals.effektiveBerechtigungen);
  const zugriff = profil === undefined || !locals.benutzer
    ? pruefeBerechtigung(locals.benutzer, 'finanzen:lesen')
    : rechteEnthalten(locals.benutzer.rolle, 'finanzen:lesen', profil) ? null : json({ fehler: 'Keine Berechtigung für diese Aktion.' }, { status: 403 });
  if (zugriff && (!locals.benutzer || !rechteEnthalten(locals.benutzer.rolle, 'kleiderverkauf:erfassen', profil))) return zugriff;
  const vereinId = locals.benutzer!.vereinId;
  const suche = (url.searchParams.get('suche') ?? '').trim().toLocaleLowerCase('de-CH');
  if (suche.length < 2) return json([], { headers: { 'Cache-Control': 'no-store' } });
  if (suche.length > 120) return json({ fehler: 'Suchbegriff zu lang.' }, { status: 400 });
  const details = profil === undefined ? locals.benutzer!.rolle !== 'kassier' : rechteEnthalten(locals.benutzer!.rolle, 'kleiderverkauf:erfassen', profil) || profil.includes('mitglieder:verwalten');
  try {
    const [mitglieder, regeln, riegen] = await Promise.all([
      db.collection<Mitglied>('clubdesk_mitglieder').find({ vereinId, aktiv: true }, { projection: {
        _id: 1, clubdeskId: 1, vorname: 1, nachname: 1, status: 1,
        ...(details ? { erstbezugsRabattIds: 1, herkunft: 1, riegen: 1, clubdeskHauptgruppe: 1,
          clubdeskGruppen: 1, 'clubdeskGruppendetails.gruppe': 1, 'clubdeskGruppendetails.funktion': 1 } : {})
      } }).sort({ nachname: 1, vorname: 1 }).toArray(),
      details ? db.collection<Riegenregel & { vereinId: string }>('clubdesk_gruppenzuordnungen').find({ vereinId }, { projection: { gruppe: 1, funktion: 1, riegeId: 1 } }).toArray() : Promise.resolve([]),
      details ? db.collection<Zuordnungsriege & { vereinId: string }>('riegen').find({ vereinId, aktiv: true }, { projection: { _id: 1, name: 1, aktiv: 1 } }).toArray() : Promise.resolve([])
    ]);
    return json(mitglieder.filter(m => [m.vorname + ' ' + m.nachname, m.nachname + ' ' + m.vorname, m.clubdeskId ?? ''].some(s => s.toLocaleLowerCase('de-CH').includes(suche))).slice(0, 50).map(m => ({
      _id: String(m._id), clubdeskId: m.clubdeskId ?? '', vorname: m.vorname, nachname: m.nachname,
      anzeigename: (m.vorname + ' ' + m.nachname).trim(), status: m.status ?? '',
      ...(details ? { erstbezugsRabattIds: m.erstbezugsRabattIds ?? [], riegen: ermittleRiegen(m, regeln, riegen) } : {})
    })), { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    console.error('Mitgliedersuche konnte nicht geladen werden.');
    return json({ fehler: 'Mitgliedersuche konnte nicht geladen werden.' }, { status: 500 });
  }
};
