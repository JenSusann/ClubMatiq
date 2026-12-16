import { json, error } from '@sveltejs/kit';
import { ObjectId, type Collection, type WithId } from 'mongodb';
import { db } from '../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../lib/server/berechtigungen';
import { ermittleRiegen, type Riegenregel, type Zuordnungsriege } from '../../../lib/server/riegenzuordnung';
import { validiereManuellesMitglied } from '../../../lib/server/manuelle-mitglieder';
import { erstbezugsstatus, type Anspruchsregel, type Anspruchsartikel } from '../../../lib/server/erstbezugsstatus';
import type { RequestHandler } from './$types';
import { leseBegrenztesFormular } from '../../../lib/server/multipart-formular';

const MAX_CSV_BYTES = 5_000_000;
const MAX_CSV_FORMULAR_BYTES = MAX_CSV_BYTES + 128 * 1024;
class CsvFormularZuGross extends Error {}

type Mitglied = {
  vereinId: string;
  clubdeskId?: string;
  herkunft?: 'manuell' | 'clubdesk';
  anrede: string;
  nachname: string;
  vorname: string;
  adresse: string;
  ort: string;
  plz: string;
  status: string;
  aktiv: boolean;
  importiertAm: Date;
  erstbezugsRabattIds?: string[];
  erstbezugsAenderungen?: { anspruch: string; beansprucht: boolean; datum: Date; benutzer: string }[];
  riegen?: string[];
  clubdeskGruppen?: string[];
  clubdeskHauptgruppe?: string;
  clubdeskGruppendetails?: { gruppe: string; funktion: string | null }[];
};

function gruppendetails(gruppen: string): { gruppe: string; funktion: string | null }[] {
  return [...new Set(gruppen.split(',').map(g => g.trim().replace(/\s+/g, ' ')).filter(Boolean))].map(g => {
    const treffer = /^(.+?) \((.*)\)$/.exec(g);
    return treffer ? { gruppe: treffer[1].trim(), funktion: treffer[2].trim() } : { gruppe: g, funktion: null };
  });
}

function csvLesen(text: string): string[][] {
  const zeilen: string[][] = [];
  let zeile: string[] = [];
  let feld = '';
  let zitat = false;
  const eingabe = text.replace(/^\uFEFF/, '');

  for (let i = 0; i < eingabe.length; i++) {
    const c = eingabe[i];
    if (c === '"') {
      if (zitat && eingabe[i + 1] === '"') {
        feld += '"';
        i++;
      } else {
        zitat = !zitat;
      }
    } else if (c === ';' && !zitat) {
      zeile.push(feld);
      feld = '';
    } else if ((c === '\n' || c === '\r') && !zitat) {
      if (c === '\r' && eingabe[i + 1] === '\n') i++;
      zeile.push(feld);
      if (zeile.some((v) => v.trim())) zeilen.push(zeile);
      zeile = [];
      feld = '';
    } else {
      feld += c;
    }
  }

  if (zitat) throw error(400, 'Die CSV enthält ein nicht geschlossenes Anführungszeichen.');
  zeile.push(feld);
  if (zeile.some((v) => v.trim())) zeilen.push(zeile);
  return zeilen;
}

// Mitglieder anzeigen: ausschliesslich Administratoren.
export const GET: RequestHandler = async ({ locals, url }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'mitglieder:lesen');
  if (zugriff) return zugriff;

  const vereinId = locals.benutzer!.vereinId;
  const suche = (url.searchParams.get('suche') ?? '').trim().toLocaleLowerCase('de-CH');
  if (suche.length > 120) return json({ fehler: 'Suchbegriff zu lang.' }, { status: 400 });
  const sammlung: Collection<Mitglied> = db.collection<Mitglied>('clubdesk_mitglieder');
  const eintraege: WithId<Mitglied>[] = await sammlung
    .find({ vereinId, ...(url.searchParams.get('aktiv') === 'alle' ? {} : { aktiv: url.searchParams.get('aktiv') !== 'false' }) })
    .sort({ nachname: 1, vorname: 1 })
    .limit(3000)
    .toArray();

  const riegeFilter = url.searchParams.get('riege') ?? '';
  const bereichFilter = url.searchParams.get('bereich') ?? '';
  const erweitert = url.searchParams.get('details') === '1';
  const riegen = erweitert ? await db.collection<{ vereinId: string; _id: ObjectId; name: string; bereich: string; aktiv: boolean }>('riegen').find({ vereinId, aktiv: true }).toArray() : [];
  const regeln = erweitert ? await db.collection<Riegenregel & { vereinId: string }>('clubdesk_gruppenzuordnungen').find({ vereinId }).toArray() : [];
  const aktuelle = eintraege.map(m => erweitert && (m.herkunft === 'manuell' || m.clubdeskGruppen !== undefined || m.clubdeskHauptgruppe !== undefined || m.clubdeskGruppendetails !== undefined) ? { ...m, riegen: ermittleRiegen(m, regeln, riegen) } : m);
  const bereiche = (m: Mitglied) => [...new Set(riegen.filter(r => m.riegen?.includes(r.name)).map(r => r.bereich))];
  const herkunftFilter = url.searchParams.get('herkunft') ?? '';
  const anspruchFilter = url.searchParams.get('erstbezugsstatus') ?? '';
  const mitAnspruch = url.searchParams.get('erstbezug') === '1';
  const [anspruchsregeln, anspruchsartikel] = mitAnspruch ? await Promise.all([
    db.collection<Anspruchsregel & { vereinId: string }>('rabattregeln').find({ vereinId, einmaligProMitglied: true }).toArray(),
    db.collection<Anspruchsartikel & { vereinId: string }>('artikel').find({ vereinId }).toArray()
  ]) : [[], []];
  const heute = new Date().toISOString().slice(0, 10);
  const ansprueche = (m: Mitglied) => erstbezugsstatus(m, anspruchsregeln, anspruchsartikel, heute);
  const ergebnis = aktuelle.filter(m => !herkunftFilter || (m.herkunft ?? 'clubdesk') === herkunftFilter).filter(m => (!riegeFilter || (riegeFilter === '__ohne' ? !m.riegen?.length : m.riegen?.includes(riegeFilter))) && (!bereichFilter || bereiche(m).includes(bereichFilter))).filter((mitglied: WithId<Mitglied>) =>
    !suche || `${mitglied.vorname} ${mitglied.nachname} ${mitglied.nachname} ${mitglied.vorname} ${mitglied.clubdeskId ?? ''}`
      .toLocaleLowerCase('de-CH').includes(suche)
  ).filter(m => !mitAnspruch || !anspruchFilter || ansprueche(m).some(a => a.status === anspruchFilter)).slice(0, 50);

  const bezuege = mitAnspruch && ergebnis.length ? await db.collection<{
    vereinId: string; mitgliedId: string; erstbezugsIds?: string[]; erstelltAm?: Date; status?: string;
  }>('vereinskleider_verkaeufe').find({
    vereinId, mitgliedId: { $in: ergebnis.map(m => String(m._id)) },
    status: { $ne: 'storniert' }, erstbezugsIds: { $exists: true }
  }).sort({ erstelltAm: -1 }).toArray() : [];

  return json(ergebnis.map((mitglied: WithId<Mitglied>) => ({
    _id: String(mitglied._id),
    clubdeskId: mitglied.clubdeskId ?? '',
    herkunft: mitglied.herkunft ?? 'clubdesk',
    anrede: mitglied.anrede,
    nachname: mitglied.nachname,
    vorname: mitglied.vorname,
    anzeigename: `${mitglied.vorname} ${mitglied.nachname}`.trim(),
    adresse: mitglied.adresse,
    ort: mitglied.ort,
    plz: mitglied.plz,
    status: mitglied.status,
    erstbezugsRabattIds: mitglied.erstbezugsRabattIds ?? [],
    ...(mitglied.riegen !== undefined ? { riegen: mitglied.riegen } : {}),
    ...(mitglied.clubdeskGruppen !== undefined ? { clubdeskGruppen: mitglied.clubdeskGruppen } : {}),
    ...(mitglied.clubdeskHauptgruppe !== undefined ? { clubdeskHauptgruppe: mitglied.clubdeskHauptgruppe } : {}),
    ...(mitglied.clubdeskGruppendetails !== undefined ? { clubdeskGruppendetails: mitglied.clubdeskGruppendetails.map(({ gruppe, funktion }) => ({ gruppe, funktion })) } : {}),
    ...(erweitert ? { bereiche: bereiche(mitglied) } : {}),
    ...(mitAnspruch ? { erstbezugsstatus: ansprueche(mitglied).map(({ nachweisIds, ...a }) => {
      const bezug = a.status === 'beansprucht' ? bezuege.find(v =>
        v.mitgliedId === String(mitglied._id) && v.erstbezugsIds?.some(id => nachweisIds.includes(id))
      ) : undefined;
      const manuell = mitglied.erstbezugsAenderungen?.findLast(e => e.anspruch === a.id);
      return { ...a, bezugsdatum: bezug?.erstelltAm ?? (a.status === 'beansprucht' && manuell?.beansprucht ? manuell.datum : null), verkaufsId: bezug ? String(bezug._id) : null };
    }) } : {}),
    aktiv: mitglied.aktiv
  })), { headers: { 'Cache-Control': 'no-store' } });
};

// ClubDesk-CSV importieren: ausschliesslich Administratoren.
export const POST: RequestHandler = async ({ request, locals }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, (request.headers.get('content-type') ?? '').includes('application/json') ? 'mitglieder:erstellen' : 'mitglieder:importieren');
  if (zugriff) return zugriff;

  const vereinId = locals.benutzer!.vereinId;
  if ((request.headers.get('content-type') ?? '').includes('application/json')) {
    let daten;
    let bestaetigt = false;
    try {
      const roh = await request.json();
      bestaetigt = roh?.dublettenBestaetigt === true;
      daten = validiereManuellesMitglied(roh);
    } catch {
      throw error(400, 'Ungültige Mitgliederdaten.');
    }
    const riegen = await db.collection<{ vereinId: string; name: string; aktiv: boolean }>('riegen')
      .find({ vereinId, aktiv: true }).toArray();
    if (daten.riegen.some(name => !riegen.some(r => r.name === name))) {
      throw error(400, 'Ungültige Riegenzuordnung.');
    }
    const sammlung = db.collection<Mitglied>('clubdesk_mitglieder');
    const dubletten = await sammlung.find({ vereinId, vorname: daten.vorname, nachname: daten.nachname }).limit(10).toArray();
    if (dubletten.length && !bestaetigt) return json({ fehler: 'Ein Mitglied mit diesem Namen existiert bereits.', dubletten: dubletten.map(m => String(m._id)) }, { status: 409, headers: { 'Cache-Control': 'no-store' } });
    const ergebnis = await sammlung.insertOne({
      ...daten, vereinId, herkunft: 'manuell', status: '', aktiv: true, importiertAm: new Date()
    });
    return json({ _id: String(ergebnis.insertedId), dubletten: dubletten.map(m => String(m._id)) }, { status: 201, headers: { 'Cache-Control': 'no-store' } });
  }
  if (!(request.headers.get('content-type') ?? '').includes('multipart/form-data')) {
    throw error(400, 'Bitte eine CSV-Datei hochladen.');
  }

  let formular: FormData;
  try {
    formular = await leseBegrenztesFormular(request, MAX_CSV_FORMULAR_BYTES, new CsvFormularZuGross());
  } catch (e) {
    if (e instanceof CsvFormularZuGross) throw error(413, 'Das CSV-Formular darf höchstens 5 MB plus Formular-Overhead gross sein.');
    throw error(400, 'Ungültiges CSV-Formular.');
  }
  const datei = formular.get('datei');
  if (!(datei instanceof File)) throw error(400, 'Keine CSV-Datei übermittelt (Feld: datei).');
  if (datei.size > MAX_CSV_BYTES) throw error(413, 'Die CSV-Datei darf höchstens 5 MB gross sein.');

  const roh = new Uint8Array(await datei.arrayBuffer());
  let inhalt: string;
  try {
    inhalt = new TextDecoder('utf-8', { fatal: true }).decode(roh);
  } catch {
    inhalt = new TextDecoder('windows-1252').decode(roh);
  }

  const zeilen = csvLesen(inhalt);
  if (zeilen.length < 2) throw error(400, 'Die CSV enthält keine Mitglieder.');
  const kopf = zeilen[0].map((v) => v.trim());
  const index = (name: string): number => {
    const direkt = kopf.indexOf(name);
    return direkt >= 0 ? direkt : kopf.indexOf(`[${name}]`);
  };

  for (const pflicht of ['[Id]', 'Vorname', 'Nachname']) {
    if (index(pflicht) < 0) throw error(400, `Pflichtspalte fehlt: ${pflicht}`);
  }

  const mitglieder = new Map<string, Mitglied>();
  for (let i = 1; i < zeilen.length; i++) {
    const werte = zeilen[i];
    const wert = (name: string): string => index(name) < 0 ? '' : (werte[index(name)] ?? '').trim();
    const clubdeskId = wert('[Id]');
    const vorname = wert('Vorname');
    const nachname = wert('Nachname');

    if (!clubdeskId || (!vorname && !nachname)) {
      throw error(400, `Ungültiger Mitgliedereintrag in CSV-Zeile ${i + 1}.`);
    }
    const bisher = mitglieder.get(clubdeskId);
    if (bisher && (bisher.vorname !== vorname || bisher.nachname !== nachname)) {
      throw error(400, `Widersprüchliche Namen zur gleichen ClubDesk-ID in CSV-Zeile ${i + 1}.`);
    }

    const eintrag: Mitglied = {
      vereinId,
      clubdeskId,
      herkunft: 'clubdesk',
      anrede: wert('Anrede'),
      nachname,
      vorname,
      adresse: wert('Adresse'),
      ort: wert('Ort'),
      plz: wert('PLZ'),
      status: wert('Status'),
      ...(index('Gruppe') >= 0 ? { clubdeskHauptgruppe: wert('Gruppe') } : {}),
      ...(index('Gruppen') >= 0 ? { clubdeskGruppendetails: gruppendetails(wert('Gruppen')) } : {}),
      ...(index('Gruppen') >= 0 ? { clubdeskGruppen: [...new Set(wert('Gruppen').split(',').map(g => g.trim().replace(/\s+/g, ' ')).filter(Boolean))] } : {}),
      ...(index('Riegen') >= 0 ? { riegen: [...new Set(wert('Riegen').split('|').map(r => r.trim()).filter(Boolean))] } : {}),
      aktiv: true,
      importiertAm: new Date()
    };
    if (bisher) {
      if (eintrag.clubdeskGruppen !== undefined) eintrag.clubdeskGruppen = [...new Set([...(bisher.clubdeskGruppen ?? []), ...eintrag.clubdeskGruppen, ...[bisher.clubdeskHauptgruppe, eintrag.clubdeskHauptgruppe].filter((g): g is string => !!g)])];
      if (eintrag.clubdeskGruppen !== undefined) eintrag.clubdeskGruppendetails = gruppendetails(eintrag.clubdeskGruppen.join(','));
      if (eintrag.riegen !== undefined) eintrag.riegen = [...new Set([...(bisher.riegen ?? []), ...eintrag.riegen])];
    }
    mitglieder.set(clubdeskId, eintrag);
  }

  const sammlung: Collection<Mitglied> = db.collection<Mitglied>('clubdesk_mitglieder');
  await sammlung.createIndex({ vereinId: 1, clubdeskId: 1 }, {
    name: 'vereinId_clubdeskId_import_unique',
    unique: true,
    partialFilterExpression: { clubdeskId: { $type: 'string' } }
  });
  if ((index('Gruppen') >= 0 || index('Gruppe') >= 0) && (index('Riegen') < 0 || (index('Gruppen') >= 0 && index('Gruppe') >= 0))) {
    const [regeln, riegen] = await Promise.all([
      db.collection<Riegenregel & { vereinId: string }>('clubdesk_gruppenzuordnungen').find({ vereinId }).toArray(),
      db.collection<Zuordnungsriege & { vereinId: string }>('riegen').find({ vereinId, aktiv: true }).toArray()
    ]);
    for (const mitglied of mitglieder.values()) {
      mitglied.riegen = ermittleRiegen(mitglied, regeln, riegen);
    }
  }

  const operationen = [...mitglieder.values()].map((mitglied) => ({
    updateOne: {
      filter: { vereinId, clubdeskId: mitglied.clubdeskId },
      update: { $set: mitglied },
      upsert: true
    }
  }));

  const ergebnis = await sammlung.bulkWrite(operationen, { ordered: true });
  return json({
    erfolg: true,
    eingelesen: mitglieder.size,
    neu: ergebnis.upsertedCount,
    aktualisiert: ergebnis.modifiedCount,
    unveraendert: ergebnis.matchedCount - ergebnis.modifiedCount,
    hinweis: 'Nicht enthaltene Mitglieder bleiben erhalten. Das Feld aktiv wird beim Import auf true gesetzt.'
  });
};

export const PATCH: RequestHandler = async ({ request, locals }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'mitglieder:lesen');
  if (zugriff) return zugriff;
  const vereinId = locals.benutzer!.vereinId;
  const eingabe = await request.json().catch(() => null);
  if (!eingabe || typeof eingabe.id !== 'string' || !/^[a-f0-9]{24}$/i.test(eingabe.id)) {
    throw error(400, 'Ungültige Mitglieder-ID.');
  }
  for (const [feld, recht] of [['erstbezug','mitglieder:erstbezug'],['aktiv','mitglieder:status'],['daten','mitglieder:bearbeiten']] as const) {
    if (feld in eingabe) { const verweigert = pruefeBerechtigung(locals.benutzer, recht); if (verweigert) return verweigert; }
  }
  const sammlung = db.collection<Mitglied>('clubdesk_mitglieder');
  if ('erstbezug' in eingabe) {
    const a = eingabe.erstbezug;
    if (!a || typeof a.id !== 'string' || typeof a.beansprucht !== 'boolean' || 'daten' in eingabe || 'aktiv' in eingabe) {
      throw error(400, 'Ungültige Erstbezugsänderung.');
    }
    const filter = { _id: new ObjectId(eingabe.id), vereinId };
    const mitglied = await sammlung.findOne(filter);
    if (!mitglied) throw error(404, 'Mitglied nicht gefunden.');
    const [regeln, artikel, zuordnungen, riegen] = await Promise.all([
      db.collection<Anspruchsregel & { vereinId: string }>('rabattregeln').find({ vereinId, einmaligProMitglied: true }).toArray(),
      db.collection<Anspruchsartikel & { vereinId: string }>('artikel').find({ vereinId }).toArray(),
      db.collection<Riegenregel & { vereinId: string }>('clubdesk_gruppenzuordnungen').find({ vereinId }).toArray(),
      db.collection<Zuordnungsriege & { vereinId: string }>('riegen').find({ vereinId, aktiv: true }).toArray()
    ]);
    const anspruch = erstbezugsstatus({ ...mitglied, riegen: mitglied.herkunft === 'manuell' || mitglied.clubdeskGruppen !== undefined || mitglied.clubdeskHauptgruppe !== undefined || mitglied.clubdeskGruppendetails !== undefined ? ermittleRiegen(mitglied, zuordnungen, riegen) : mitglied.riegen }, regeln, artikel, new Date().toISOString().slice(0, 10)).find(x => x.id === a.id);
    if (!anspruch) throw error(400, 'Unbekannter Erstbezugsanspruch.');
    if (a.beansprucht && anspruch.status !== 'verfuegbar') throw error(409, 'Anspruch ist nicht verfügbar.');
    if (!a.beansprucht && anspruch.status !== 'beansprucht') throw error(409, 'Anspruch wurde nicht beansprucht.');
    if (!a.beansprucht) {
      const verkauf = await db.collection('vereinskleider_verkaeufe').findOne({
        vereinId, mitgliedId: filter._id.toHexString(), status: { $ne: 'storniert' },
        erstbezugsIds: { $in: anspruch.nachweisIds }
      });
      if (verkauf) throw error(409, 'Anspruch ist mit einem Verkauf verbunden. Bitte zuerst den Verkauf korrigieren.');
    }
    const bisher = mitglied.erstbezugsRabattIds;
    const ids = bisher ?? [];
    const neu = a.beansprucht ? [...new Set([...ids, anspruch.id])] : ids.filter(id => !anspruch.nachweisIds.includes(id));
    const ergebnis = await sammlung.updateOne(
      { ...filter, erstbezugsRabattIds: bisher === undefined ? { $exists: false } : bisher },
      { $set: { erstbezugsRabattIds: neu }, $push: { erstbezugsAenderungen: { anspruch: anspruch.id, beansprucht: a.beansprucht, datum: new Date(), benutzer: locals.benutzer!.id } } }
    );
    if (!ergebnis.matchedCount) throw error(409, 'Anspruch wurde zwischenzeitlich geändert. Bitte neu laden.');
    return json({ erfolg: true });
  }
  const filter = { _id: new ObjectId(eingabe.id), vereinId, herkunft: 'manuell' as const };
  const aenderung: Partial<Mitglied> = {};
  if ('aktiv' in eingabe) {
    if (typeof eingabe.aktiv !== 'boolean') throw error(400, 'Ungültiger Status.');
    aenderung.aktiv = eingabe.aktiv;
  }
  if ('daten' in eingabe) {
    let daten;
    try {
      daten = validiereManuellesMitglied(eingabe.daten);
    } catch {
      throw error(400, 'Ungültige Mitgliederdaten.');
    }
    const riegen = await db.collection<{ vereinId: string; name: string; aktiv: boolean }>('riegen')
      .find({ vereinId, aktiv: true }).toArray();
    if (daten.riegen.some(name => !riegen.some(r => r.name === name))) {
      throw error(400, 'Ungültige Riegenzuordnung.');
    }
    Object.assign(aenderung, daten);
  }
  if (!Object.keys(aenderung).length) throw error(400, 'Keine Änderungen übermittelt.');
  const ergebnis = await sammlung.updateOne(filter, { $set: aenderung });
  if (!ergebnis.matchedCount) throw error(404, 'Manuelles Mitglied nicht gefunden.');
  return json({ erfolg: true });
};
