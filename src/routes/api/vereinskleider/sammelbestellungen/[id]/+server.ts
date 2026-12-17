import { json } from '@sveltejs/kit';
import { ObjectId, type ClientSession } from 'mongodb';
import { client, db } from '../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../lib/server/berechtigungen';
import { protokolliereLagerbewegung } from '../../../../../lib/server/lagerbewegungen';
import { ladeUebersicht } from '../../../../../lib/server/bestellbedarf-uebersicht';
import type { RequestHandler } from './$types';

type Position = {
  artikelId: string;
  groesseId: string | null;
  artikelname: string;
  menge: number;
  geliefertMenge?: number;
  kundenbedarfMenge?: number;
  lagerreserveMenge?: number;
};
type Sammelbestellung = {
  vereinId: string;
  lieferantId?: string | null;
  status: 'entwurf' | 'bestellt' | 'geliefert';
  positionen: Position[];
  bemerkung?: string;
  bestelltAm?: Date;
  geliefertAm?: Date;
  aktualisiertAm: Date;
};
type Kundenposition = {
  artikelId: string;
  groesseId: string | null;
  menge: number;
  verkaufsart: 'direkt' | 'bestellung';
  uebergebenMenge?: number;
  reserviertMenge?: number;
};
type Kundenbestellung = {
  vereinId: string;
  erstelltAm?: Date;
  positionen?: Kundenposition[];
};
type WareneingangsPosition = { artikelId: string; groesseId: string | null; menge: number };
type Zuordnung = { vorgangId: string; positionsIndex: number; artikelId: string; groesseId: string | null; menge: number };

class Fachfehler extends Error {
  constructor(message: string, readonly statusCode = 409) { super(message); }
}
const gueltigeId = (wert: unknown): wert is string => typeof wert === 'string' && /^[0-9a-fA-F]{24}$/.test(wert);
const schluessel = (artikelId: string, groesseId: string | null): string => `${artikelId.toLowerCase()}:${groesseId?.toLowerCase() ?? ''}`;

// Die Obergrenze und ganzzahlige Bestandsprüfung sind Teil des atomaren Updates.
// $cond schützt die numerische Operation auch bei beschädigten historischen Feldern.
function buchbarerBestand(zugang: number) {
  return {
    menge: { $gte: 0, $lte: Number.MAX_SAFE_INTEGER - zugang },
    $expr: { $cond: [
      { $in: [{ $type: '$menge' }, ['int', 'long', 'double']] },
      { $eq: ['$menge', { $trunc: '$menge' }] }, false
    ] }
  };
}

function kundenSchluessel(p: Kundenposition): string | null {
  if (!gueltigeId(p.artikelId) || (p.groesseId != null && !gueltigeId(p.groesseId))) return null;
  return schluessel(p.artikelId, p.groesseId);
}

async function lagerZubuchen(vereinId: string, position: WareneingangsPosition, session: ClientSession): Promise<void> {
  if (position.groesseId === null) {
    const ergebnis = await db.collection('artikel').updateOne(
      { _id: new ObjectId(position.artikelId), vereinId, hatGroessen: false, ...buchbarerBestand(position.menge) },
      { $inc: { menge: position.menge } }, { session }
    );
    if (ergebnis.matchedCount !== 1) throw new Fachfehler('Artikel ohne Grösse nicht gefunden, inzwischen geändert oder Lagerbestand ungültig.');
    return;
  }
  const variante = await db.collection('artikelvarianten').updateOne(
    { vereinId, artikelId: position.artikelId, groesseId: position.groesseId, aktiv: { $ne: false }, ...buchbarerBestand(position.menge) },
    { $inc: { menge: position.menge } }, { session }
  );
  if (variante.matchedCount !== 1) throw new Fachfehler('Artikelvariante nicht gefunden, nicht mehr aktiv oder Lagerbestand ungültig.');
  const artikel = await db.collection('artikel').updateOne(
    { _id: new ObjectId(position.artikelId), vereinId, hatGroessen: true, ...buchbarerBestand(position.menge) },
    { $inc: { menge: position.menge } }, { session }
  );
  if (artikel.matchedCount !== 1) throw new Fachfehler('Zugehöriger Artikel nicht gefunden, inzwischen geändert oder Lagerbestand ungültig.');
}

async function reservierungenZuteilen(
  vereinId: string, lieferung: WareneingangsPosition[], session: ClientSession
): Promise<Zuordnung[]> {
  const verkaeufe = db.collection<Kundenbestellung>('vereinskleider_verkaeufe');
  // Alle Vorgänge laden, nicht nur die ersten 1000: auch ältere Reservierungen schützen.
  const vorgaenge = await verkaeufe.find(
    { vereinId, 'positionen.verkaufsart': 'bestellung' }, { session, projection: {
      _id: 1, 'positionen.artikelId': 1, 'positionen.groesseId': 1, 'positionen.verkaufsart': 1,
      'positionen.menge': 1, 'positionen.uebergebenMenge': 1, 'positionen.reserviertMenge': 1
    } }
  ).sort({ erstelltAm: 1, _id: 1 }).toArray();
  const lieferSchluessel = new Set(lieferung.map(p => schluessel(p.artikelId, p.groesseId)));
  const reserviertGesamt = new Map<string, number>();
  for (const vorgang of vorgaenge) {
    for (const p of vorgang.positionen ?? []) {
      if (p.verkaufsart !== 'bestellung') continue;
      const key = kundenSchluessel(p);
      if (key === null || !lieferSchluessel.has(key)) continue;
      const uebergeben = p.uebergebenMenge ?? 0;
      const reserviert = p.reserviertMenge ?? 0;
      // Vollständig stornierte Positionen (alle drei Mengen 0) sind gültig.
      if (!Number.isSafeInteger(p.menge) || p.menge < 0 ||
          !Number.isSafeInteger(uebergeben) || uebergeben < 0 || uebergeben > p.menge ||
          !Number.isSafeInteger(reserviert) || reserviert < 0 || reserviert > p.menge - uebergeben) {
        throw new Fachfehler('Kundenbestellmengen oder Reservierungen sind inkonsistent.');
      }
      const gesamt = (reserviertGesamt.get(key) ?? 0) + reserviert;
      if (!Number.isSafeInteger(gesamt)) throw new Fachfehler('Kundenreservierungen überschreiten den gültigen Mengenbereich.');
      reserviertGesamt.set(key, gesamt);
    }
  }

  const zuordnungen: Zuordnung[] = [];
  for (const geliefert of lieferung) {
    const key = schluessel(geliefert.artikelId, geliefert.groesseId);
    // Nur die neu gelieferte Menge reservieren. Andere Lagerware bleibt unberührt.
    const bestandDokument = geliefert.groesseId === null
      ? await db.collection('artikel').findOne(
          { _id: new ObjectId(geliefert.artikelId), vereinId, hatGroessen: false },
          { session, projection: { menge: 1 } }
        )
      : await db.collection('artikelvarianten').findOne(
          { vereinId, artikelId: geliefert.artikelId, groesseId: geliefert.groesseId, aktiv: { $ne: false } },
          { session, projection: { menge: 1 } }
        );
    const bestand = bestandDokument?.menge;
    if (typeof bestand !== 'number' || !Number.isSafeInteger(bestand) || bestand < 0) throw new Fachfehler('Lagerbestand ist ungültig.');
    const frei = Math.max(0, Math.max(0, bestand - 1) - (reserviertGesamt.get(key) ?? 0));
    let verbleibend = Math.min(geliefert.menge, frei);
    for (const vorgang of vorgaenge) {
      if (verbleibend === 0) break;
      for (const [index, p] of (vorgang.positionen ?? []).entries()) {
        if (verbleibend === 0) break;
        if (p.verkaufsart !== 'bestellung' || kundenSchluessel(p) !== key) continue;
        const nochNichtReserviert = p.menge - (p.uebergebenMenge ?? 0) - (p.reserviertMenge ?? 0);
        if (nochNichtReserviert <= 0) continue;
        const menge = Math.min(verbleibend, nochNichtReserviert);

        const neueReserve = (p.reserviertMenge ?? 0) + menge;
        const ergebnis = await verkaeufe.updateOne(
          { _id: vorgang._id, vereinId },
          { $set: { [`positionen.${index}.reserviertMenge`]: neueReserve } },
          { session }
        );
        if (ergebnis.modifiedCount !== 1) throw new Fachfehler('Kundenreservierung konnte nicht gespeichert werden.');
        p.reserviertMenge = neueReserve;
        verbleibend -= menge;
        zuordnungen.push({ vorgangId: vorgang._id.toString(), positionsIndex: index,
          artikelId: geliefert.artikelId, groesseId: geliefert.groesseId, menge });
      }
    }
    reserviertGesamt.set(key, (reserviertGesamt.get(key) ?? 0) + (Math.min(geliefert.menge, frei) - verbleibend));
  }
  return zuordnungen;
}

export const PATCH: RequestHandler = async ({ params, request, locals }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'kleiderlieferantenbestellungen:lesen');
  if (zugriff) return zugriff;
  if (!gueltigeId(params.id)) return json({ fehler: 'Ungültige Sammelbestellungs-ID.' }, { status: 400 });
  const eingabe: unknown = await request.json().catch(() => null);
  if (!eingabe || typeof eingabe !== 'object' || Array.isArray(eingabe))
    return json({ fehler: 'Ungültige Eingabe.' }, { status: 400 });
  const daten = eingabe as Record<string, unknown>;
  if (daten.aktion !== 'bestellen' && daten.aktion !== 'wareneingang')
    return json({ fehler: 'Aktion muss "bestellen" oder "wareneingang" sein.' }, { status: 400 });

  const aktionszugriff = pruefeBerechtigung(locals.benutzer, daten.aktion === 'bestellen' ? 'kleiderlieferantenbestellungen:bestellen' : 'kleiderlieferantenbestellungen:wareneingang');
  if (aktionszugriff) return aktionszugriff;
  const lieferung: WareneingangsPosition[] = [];
  if (daten.aktion === 'wareneingang') {
    if (!Array.isArray(daten.positionen) || daten.positionen.length < 1 || daten.positionen.length > 100)
      return json({ fehler: 'Bitte 1 bis 100 gelieferte Positionen angeben.' }, { status: 400 });
    const gesehen = new Set<string>();
    for (const roh of daten.positionen) {
      if (!roh || typeof roh !== 'object' || Array.isArray(roh))
        return json({ fehler: 'Ungültige Wareneingangsposition.' }, { status: 400 });
      const p = roh as Record<string, unknown>;
      if (!gueltigeId(p.artikelId) || !(p.groesseId === null || gueltigeId(p.groesseId)) ||
          !Number.isSafeInteger(p.menge) || (p.menge as number) < 1 || (p.menge as number) > 10000)
        return json({ fehler: 'Artikel, Grösse oder gelieferte Menge ungültig.' }, { status: 400 });
      const key = schluessel(p.artikelId, p.groesseId as string | null);
      if (gesehen.has(key)) return json({ fehler: 'Doppelte Wareneingangsposition.' }, { status: 400 });
      gesehen.add(key);
      lieferung.push({ artikelId: p.artikelId.toLowerCase(), groesseId: p.groesseId === null ? null : (p.groesseId as string).toLowerCase(), menge: p.menge as number });
    }
  }

  const vereinId = locals.benutzer!.vereinId;
  const bestellId = new ObjectId(params.id);
  const session = client.startSession();
  try {
    let rueckgabe: { erfolg: true; status: string; vollstaendig?: boolean; zuordnungen?: Zuordnung[] } =
      { erfolg: true, status: 'bestellt' };
    await session.withTransaction(async () => {
      const sammlung = db.collection<Sammelbestellung>('vereinskleider_sammelbestellungen');
      const bestellung = await sammlung.findOne({ _id: bestellId, vereinId }, { session });
      if (!bestellung) throw new Fachfehler('Lieferantenbestellung nicht gefunden.', 404);
      const jetzt = new Date();
      if (daten.aktion === 'bestellen') {
        if (bestellung.status !== 'entwurf') throw new Fachfehler('Nur Entwürfe können als bestellt markiert werden.');
        const ergebnis = await sammlung.updateOne(
          { _id: bestellId, vereinId, status: 'entwurf' },
          { $set: { status: 'bestellt', bestelltAm: jetzt, aktualisiertAm: jetzt } }, { session }
        );
        if (ergebnis.modifiedCount !== 1) throw new Fachfehler('Bestellstatus konnte nicht aktualisiert werden.');
        rueckgabe = { erfolg: true, status: 'bestellt' };
        return;
      }
      if (bestellung.status !== 'bestellt')
        throw new Fachfehler('Wareneingänge sind nur für bestellte, noch nicht abgeschlossene Bestellungen möglich.');
      if (!Array.isArray(bestellung.positionen) || bestellung.positionen.length === 0)
        throw new Fachfehler('Bestellung enthält keine gültigen Positionen.');
      const positionen = bestellung.positionen.map((p) => ({ ...p }));
      const positionsMap = new Map<string, Position>();
      for (const p of positionen) {
        const bisher = p.geliefertMenge ?? 0;
        if (!gueltigeId(p.artikelId) || !(p.groesseId === null || gueltigeId(p.groesseId)) ||
            !Number.isSafeInteger(p.menge) || p.menge < 1 || !Number.isSafeInteger(bisher) || bisher < 0 || bisher > p.menge)
          throw new Fachfehler('Bestellmenge oder bisher gelieferte Menge ist ungültig oder überschreitet die Bestellmenge.');
        const key = schluessel(p.artikelId, p.groesseId);
        if (positionsMap.has(key)) throw new Fachfehler('Bestellung enthält doppelte Positionen.');
        positionsMap.set(key, p);
      }
      for (const geliefert of lieferung) {
        const position = positionsMap.get(schluessel(geliefert.artikelId, geliefert.groesseId));
        if (!position) throw new Fachfehler('Eine gelieferte Position gehört nicht zu dieser Bestellung.');
        const bisher = position.geliefertMenge ?? 0;
        if (geliefert.menge > position.menge - bisher)
          throw new Fachfehler(`Gelieferte Menge für "${position.artikelname}" überschreitet die offene Bestellmenge.`);
        position.geliefertMenge = bisher + geliefert.menge;
      }
      for (const geliefert of lieferung) {
        await lagerZubuchen(vereinId, geliefert, session);
        await protokolliereLagerbewegung({
          vereinId, artikelId: geliefert.artikelId, groesseId: geliefert.groesseId,
          art: 'wareneingang', mengeDelta: geliefert.menge,
          benutzerId: locals.benutzer!.id, referenzId: bestellId.toHexString(),
          referenzTyp: 'sammelbestellung'
        }, session);
      }
      const zuordnungen = await reservierungenZuteilen(vereinId, lieferung, session);
      const vollstaendig = positionen.every((p) => (p.geliefertMenge ?? 0) === p.menge);
      const status = vollstaendig ? 'geliefert' : 'bestellt';
      const aenderungen: Record<string, unknown> = { positionen, status, aktualisiertAm: jetzt };
      if (vollstaendig) aenderungen.geliefertAm = jetzt;
      const ergebnis = await sammlung.updateOne(
        { _id: bestellId, vereinId, status: 'bestellt' }, { $set: aenderungen }, { session }
      );
      if (ergebnis.modifiedCount !== 1) throw new Fachfehler('Wareneingang konnte nicht abgeschlossen werden.');
      rueckgabe = { erfolg: true, status, vollstaendig, zuordnungen };
    });
    return json(rueckgabe);
  } catch (fehler) {
    if (fehler instanceof Fachfehler) return json({ fehler: fehler.message }, { status: fehler.statusCode });
    console.error('Lieferantenbestellung konnte nicht aktualisiert werden.');
    return json({ fehler: 'Änderung konnte nicht gespeichert werden.' }, { status: 500 });
  } finally { await session.endSession(); }
};

export const DELETE: RequestHandler = async ({ params, locals }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'kleiderlieferantenbestellungen:loeschen');
  if (zugriff) return zugriff;
  if (!gueltigeId(params.id)) return json({ fehler: 'Ungültige Sammelbestellungs-ID.' }, { status: 400 });
  const vereinId = locals.benutzer!.vereinId;
  const session = client.startSession();
  try {
    return await session.withTransaction(async () => {
      const sperre = await db.collection('vereine').updateOne(
        { _id: new ObjectId(vereinId) }, { $inc: { bestellbedarfRevision: 1 } }, { session });
      if (sperre.matchedCount !== 1) throw new Fachfehler('Verein nicht gefunden.');
      const sammlung = db.collection<Sammelbestellung>('vereinskleider_sammelbestellungen');
      const filter = { _id: new ObjectId(params.id), vereinId };
      const bestellung = await sammlung.findOne(filter, { session });
      if (!bestellung) throw new Fachfehler('Lieferantenbestellung nicht gefunden.', 404);
      if (bestellung.status !== 'entwurf') throw new Fachfehler('Nur Entwürfe können gelöscht werden.');
      const ergebnis = await sammlung.deleteOne({ ...filter, status: 'entwurf' }, { session });
      if (ergebnis.deletedCount !== 1) throw new Fachfehler('Entwurf konnte nicht gelöscht werden.');
      return json({ erfolg: true });
    });
  } catch (fehler) {
    if (fehler instanceof Fachfehler) return json({ fehler: fehler.message }, { status: fehler.statusCode });
    console.error('Lieferantenbestellung konnte nicht gelöscht werden.');
    return json({ fehler: 'Entwurf konnte nicht gelöscht werden.' }, { status: 500 });
  } finally { await session.endSession(); }
};

export const PUT: RequestHandler = async ({ params, request, locals }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'kleiderlieferantenbestellungen:bearbeiten');
  if (zugriff) return zugriff;
  if (!gueltigeId(params.id)) return json({ fehler: 'Ungültige Sammelbestellungs-ID.' }, { status: 400 });
  const daten = await request.json().catch(() => null);
  if (!daten || !Array.isArray(daten.positionen) || daten.positionen.length < 1 || daten.positionen.length > 100 ||
      typeof daten.bemerkung !== 'string' || daten.bemerkung.length > 2000)
    return json({ fehler: 'Ungültige Entwurfsdaten.' }, { status: 400 });
  const mengen = new Map<string, number>();
  for (const p of daten.positionen) {
    if (!p || !gueltigeId(p.artikelId) || !(p.groesseId === null || gueltigeId(p.groesseId)) ||
        !Number.isSafeInteger(p.menge) || p.menge < 1 || p.menge > 10000)
      return json({ fehler: 'Ungültige Bestellposition.' }, { status: 400 });
    const key = schluessel(p.artikelId, p.groesseId);
    if (mengen.has(key)) return json({ fehler: 'Doppelte Bestellposition.' }, { status: 400 });
    mengen.set(key, p.menge);
  }
  const vereinId = locals.benutzer!.vereinId;
  const session = client.startSession();
  try {
    return await session.withTransaction(async () => {
      const sperre = await db.collection('vereine').updateOne(
        { _id: new ObjectId(vereinId) }, { $inc: { bestellbedarfRevision: 1 } }, { session });
      if (sperre.matchedCount !== 1) throw new Fachfehler('Verein nicht gefunden.');
      const sammlung = db.collection<Sammelbestellung>('vereinskleider_sammelbestellungen');
      const filter = { _id: new ObjectId(params.id), vereinId };
      const alt = await sammlung.findOne(filter, { session });
      if (!alt) throw new Fachfehler('Lieferantenbestellung nicht gefunden.', 404);
      if (alt.status !== 'entwurf') throw new Fachfehler('Nur Entwürfe können bearbeitet werden.');
      const { bedarf } = await ladeUebersicht(vereinId, session);
      const positionen: Position[] = [];
      for (const [key, menge] of mengen) {
        const vorher = alt.positionen.find(p => schluessel(p.artikelId, p.groesseId) === key);
        const b = bedarf.find(p => schluessel(p.artikelId, p.groesseId) === key);
        if (!vorher || !b || b.bestand === null || !b.lieferantId)
          throw new Fachfehler('Position ist nicht mehr bestellbar oder gehört nicht zum Entwurf.');
        const kundenbedarfMenge = Math.min(menge, Math.max(0, b.fehlmenge - b.ausstehend - Math.max(0, b.entwurf - vorher.menge)));
        positionen.push({ artikelId: b.artikelId, groesseId: b.groesseId, artikelname: b.artikelname, menge,
          kundenbedarfMenge, lagerreserveMenge: menge - kundenbedarfMenge });
      }
      const ergebnis = await sammlung.updateOne({ ...filter, status: 'entwurf' },
        { $set: { positionen, bemerkung: daten.bemerkung.trim(), aktualisiertAm: new Date() } }, { session });
      if (ergebnis.matchedCount !== 1) throw new Fachfehler('Entwurf konnte nicht aktualisiert werden.');
      return json({ erfolg: true, status: 'entwurf' });
    });
  } catch (fehler) {
    if (fehler instanceof Fachfehler) return json({ fehler: fehler.message }, { status: fehler.statusCode });
    console.error('Entwurf konnte nicht bearbeitet werden.');
    return json({ fehler: 'Entwurf konnte nicht gespeichert werden.' }, { status: 500 });
  } finally { await session.endSession(); }
};
