import type { Db, ClientSession } from 'mongodb';
import { historischerPreisFilter, preisVorschauFingerabdruck, validierePreisAusfuehrung } from './vereinskleider-preiskorrektur';

import { berechnePreisVorschau } from './vereinskleider-preiskorrektur-vorschau';
import { erstellePreisBuchungsplan, gruppierePreisBuchungsplan } from './vereinskleider-preiskorrektur-buchungsplan';
import { korrekturRappen } from './verrechnungskorrekturen';

import { bucheOffenePreisPositionen, korrigiereOffenenVerkauf } from './vereinskleider-preiskorrektur-offen';
import { buchePreisGutschriften } from './vereinskleider-preiskorrektur-buchung';

import { erstelleTeilPreisKorrektur, bucheTeilPreisKorrektur, offeneTeilPreisKorrekturRappen, ladeAktuellenTeilVerkaufsSaldo } from './vereinskleider-preiskorrektur-teilbuchung';
import { zahlungsstandNachTeilPreiskorrektur } from './vereinskleider-teilzahlungen';
import { rekonstruierePreisTeilSaldo } from './vereinskleider-preiskorrektur-teilsaldo';

type Auftrag = ReturnType<typeof validierePreisAusfuehrung>;
type AuftragDokument = {
  _id: string; vereinId: string; auftragId: string; anfrageHash: string;
  status: 'vorbereitet' | 'gebucht'; auftrag: Auftrag; erstelltAm: Date;
  teilsaldi?: { verkaufId: string; saldo: ReturnType<typeof rekonstruierePreisTeilSaldo> }[];
  plan?: ReturnType<typeof erstellePreisBuchungsplan>; gutschriftIds?: string[]; gebuchtAm?: Date; gebuchtVon?: string;
};

export function preisAuftragIdentitaet(vereinId: string, auftrag: Auftrag) {
  if (!vereinId) throw new Error('Verein fehlt.');
  return {
    _id: JSON.stringify([vereinId, auftrag.auftragId]),
    anfrageHash: preisVorschauFingerabdruck(vereinId, auftrag, [], [], [])
  };
}

/** Nur innerhalb einer Transaktion nach erneuter Prüfung der Vorschau aufrufen.
 * Die eindeutige MongoDB-ID verhindert konkurrierende Aufträge derselben ID.
 * Noch keine finanzielle Buchung. */
export async function reservierePreisAuftrag(db: Db, session: ClientSession, vereinId: string, auftrag: Auftrag, aktuellerFingerabdruck: string) {
  const { _id, anfrageHash } = preisAuftragIdentitaet(vereinId, auftrag);
  const collection = db.collection<AuftragDokument>('vereinskleider_preiskorrekturauftraege');
  const vorhanden = await collection.findOne({ _id, vereinId }, { session });
  if (vorhanden) {
    if (vorhanden.anfrageHash !== anfrageHash) throw new Error('Auftrags-ID bereits anderweitig verwendet.');
    return { wiederholung: true, auftrag: vorhanden };
  }
  if (auftrag.fingerabdruck !== aktuellerFingerabdruck) throw new Error('Vorschau ist veraltet.');
  const dokument: AuftragDokument = { _id, vereinId, auftragId: auftrag.auftragId,
    anfrageHash, status: 'vorbereitet', auftrag, erstelltAm: new Date() };
  await collection.insertOne(dokument, { session });
  return { wiederholung: false, auftrag: dokument };
}


async function ladeAuftragsdaten(db: Db, session: ClientSession, vereinId: string, auftrag: Auftrag) {
  if (!session.inTransaction()) throw new Error('Transaktion erforderlich.');
  const filter = historischerPreisFilter(vereinId, auftrag.suche);
  const verkaeufe = await db.collection('vereinskleider_verkaeufe').find(filter, { session }).sort({ erstelltAm: 1, _id: 1 }).limit(501).toArray();
  if (verkaeufe.length > 500) throw new Error('Zu viele Verkäufe.');
  const ids = verkaeufe.map(v => v._id.toString());
  const belege = await db.collection('vereinskleider_rechnungen').find({ vereinId, verkaufId: { $in: ids } }, { session }).toArray();
  const gutschriften = await db.collection('vereinskleider_gutschriften').find({
    vereinId, $or: [{ verkaufId: { $in: ids } }, { rechnungId: { $in: belege.map(b => b._id.toString()) } }]
  }, { session }).toArray();
  const hash = preisVorschauFingerabdruck(vereinId, auftrag.suche, verkaeufe, belege, gutschriften);
  return { verkaeufe, belege, gutschriften, hash };
}

function historischeBelegSaldi(belege: Awaited<ReturnType<typeof ladeAuftragsdaten>>['belege'],
  gutschriften: Awaited<ReturnType<typeof ladeAuftragsdaten>>['gutschriften']) {
  return belege.map(b => {
      const id = b._id.toString();
      const credits = gutschriften.filter(g => g.rechnungId === id);
      return { belegId: id, verkaufId: b.verkaufId,
        gesamtRappen: korrekturRappen(b.gesamtbetrag), bezahltRappen: korrekturRappen(b.bezahltBetrag ?? 0),
        verkaufszahlungRappen: Array.isArray(b.zahlungen) && b.zahlungen.length
          ? b.zahlungen.filter(z => z.quelle === 'verkauf' && z.korrigiert !== true).reduce((s,z) => s + korrekturRappen(z.betrag), 0)
          : korrekturRappen(b.bezahltBetrag ?? 0),
        gutgeschriebenRappen: credits.reduce((sum, g) => sum + korrekturRappen(g.betrag), 0),
        rueckerstattetRappen: credits.reduce((sum, g) => sum + korrekturRappen(g.rueckerstattetBetrag ?? 0), 0) };
    });
}

export async function vorbereitePreisAuftrag(db: Db, session: ClientSession, vereinId: string, auftrag: Auftrag) {
  const { verkaeufe, belege, gutschriften, hash } = await ladeAuftragsdaten(db, session, vereinId, auftrag);
  const result = await reservierePreisAuftrag(db, session, vereinId, auftrag, hash);
  if (!result.wiederholung) {
    const vorschau = berechnePreisVorschau(vereinId, auftrag.suche, verkaeufe, belege, gutschriften);
    const belegSaldi = historischeBelegSaldi(belege, gutschriften);
    const plan = erstellePreisBuchungsplan(vorschau.positionen, belegSaldi, auftrag.ausgeschlossen);
    const teilsaldi: NonNullable<AuftragDokument['teilsaldi']> = [];
    // Validate open sales against the same historical reconstruction used for booking.
    // Validate tranche accounting before preparation, including open-only affected positions.
    for (const gruppe of gruppierePreisBuchungsplan(plan)) {
      if (!gruppe.offen.length && !gruppe.teilweiseVerrechnet) continue;
      const verkauf = verkaeufe.find(v => v._id.toString() === gruppe.verkaufId);
      if (!verkauf) throw new Error('Verkauf fehlt.');
      if (gruppe.teilweiseVerrechnet || verkauf.trancheRechnungIds?.length) {
        const saldo = rekonstruierePreisTeilSaldo({ verkaufId: gruppe.verkaufId,
          gesamtRappen: korrekturRappen(verkauf.endbetrag),
          offeneKorrekturenRappen: offeneTeilPreisKorrekturRappen(verkauf.preiskorrekturen),
          bezahltRappen: korrekturRappen(verkauf.bezahltBetrag ?? 0) + belegSaldi.filter(b => b.verkaufId === gruppe.verkaufId)
            .reduce((s,b) => s + b.bezahltRappen - b.verkaufszahlungRappen, 0),
          belege: belegSaldi.filter(b => b.verkaufId === gruppe.verkaufId), gruppe });
        // Validate the exact booking prerequisites before advertising a prepared order.
        erstelleTeilPreisKorrektur(verkauf, { ...gruppe, teilweiseVerrechnet: true }, saldo, auftrag.auftragId, 'vorschau', auftrag.suche.grund, new Date());
        teilsaldi.push({ verkaufId: gruppe.verkaufId, saldo });
      } else {
        korrigiereOffenenVerkauf(verkauf, gruppe.offen, auftrag.suche.neu, auftrag.suche);
      }
    }
    result.auftrag.plan = plan;
    result.auftrag.teilsaldi = teilsaldi;
    await db.collection<AuftragDokument & { plan?: typeof plan }>('vereinskleider_preiskorrekturauftraege')
      .updateOne({ _id: result.auftrag._id, vereinId }, { $set: { plan, teilsaldi } }, { session });
  }
  return result;
}


/** Interne Ausführung für vollständig verrechnete und einfache unverrechnete Verkäufe. Keine öffentliche Freigabe. */
export async function bucheVorbereitetenPreisAuftrag(db: Db, session: ClientSession, vereinId: string, auftragId: string, benutzerId: string, interneTeilbuchung = false) {
  if (!session.inTransaction() || !vereinId || !benutzerId) throw new Error('Ungültiger Buchungskontext.');
  const collection = db.collection<AuftragDokument>('vereinskleider_preiskorrekturauftraege');
  const filter = { _id: JSON.stringify([vereinId, auftragId]), vereinId };
  const dokument = await collection.findOne(filter, { session });
  if (!dokument) throw new Error('Auftrag fehlt.');
  if (dokument.status === 'gebucht') return { wiederholung: true, gutschriftIds: dokument.gutschriftIds ?? [] };
  if (!dokument.plan || (!dokument.plan.offen.length && !dokument.plan.gutschriften.length))
    throw new Error('Auftrag noch nicht buchbar.');
  const { verkaeufe, belege, gutschriften, hash } = await ladeAuftragsdaten(db, session, vereinId, dokument.auftrag);
  if (hash !== dokument.auftrag.fingerabdruck) throw new Error('Vorschau ist veraltet.');
  const jetzt = new Date();
  const sperre = await collection.updateOne({ ...filter, status: 'vorbereitet' },
    { $set: { status: 'gebucht', gebuchtAm: jetzt, gebuchtVon: benutzerId } }, { session });
  if (sperre.modifiedCount !== 1) throw new Error('Auftrag wurde geändert.');
  const gruppen = gruppierePreisBuchungsplan(dokument.plan).map(g => ({ ...g,
    teilweiseVerrechnet: g.teilweiseVerrechnet || (g.offen.length > 0 && !!verkaeufe.find(v => v._id.toString() === g.verkaufId)?.trancheRechnungIds?.length)
  }));
  const betroffen = new Set(gruppen.filter(g => !g.teilweiseVerrechnet && g.gutschriften.length).map(g => g.verkaufId));
  const teilGutschriftIds: string[] = [];
  const gemischt = gruppen.filter(g => g.teilweiseVerrechnet);
  if (gemischt.length) {
    const belegSaldi = historischeBelegSaldi(belege, gutschriften);
    for (const gruppe of gemischt) {
      const verkauf = verkaeufe.find(v => v._id.toString() === gruppe.verkaufId);
      if (!verkauf) throw new Error('Verkauf fehlt.');
      const saldo = rekonstruierePreisTeilSaldo({ verkaufId: gruppe.verkaufId,
        gesamtRappen: korrekturRappen(verkauf.endbetrag),
          offeneKorrekturenRappen: offeneTeilPreisKorrekturRappen(verkauf.preiskorrekturen),
        bezahltRappen: korrekturRappen(verkauf.bezahltBetrag ?? 0) + belegSaldi.filter(b => b.verkaufId === gruppe.verkaufId)
          .reduce((s,b) => s + b.bezahltRappen - b.verkaufszahlungRappen, 0),
        belege: belegSaldi.filter(b => b.verkaufId === gruppe.verkaufId), gruppe });
      const gespeichert = dokument.teilsaldi?.find(t => t.verkaufId === gruppe.verkaufId)?.saldo;
      if (!gespeichert || Object.keys(saldo).some(k => saldo[k as keyof typeof saldo] !== gespeichert[k as keyof typeof saldo]))
        throw new Error('Vorschau ist veraltet.');
      if (interneTeilbuchung) {
        erstelleTeilPreisKorrektur(verkauf, gruppe, saldo, auftragId, benutzerId, dokument.auftrag.suche.grund, jetzt);
        teilGutschriftIds.push(...await bucheTeilPreisKorrektur(db, session, vereinId, gruppe, saldo, auftragId, benutzerId, dokument.auftrag.suche.grund));
      }
    }
    // Keep the public gate until the remaining downstream workflows are verified.
    if (!interneTeilbuchung) throw new Error('Teilweise verrechneter Verkauf benötigt weitere Prüfung.');
  }
  for (const v of verkaeufe.filter(v => betroffen.has(v._id.toString()))) {
    const update = await db.collection('vereinskleider_verkaeufe').updateOne({ _id: v._id, vereinId },
      { $set: { aktualisiertAm: jetzt, letztePreiskorrekturAuftragId: auftragId } }, { session });
    if (update.modifiedCount !== 1) throw new Error('Verkauf wurde geändert.');
    betroffen.delete(v._id.toString());
  }
  if (betroffen.size) throw new Error('Verkauf fehlt.');
  const gemischteIds = new Set(gemischt.map(g => g.verkaufId));
  const restplan = { ...dokument.plan,
    offen: dokument.plan.offen.filter(p => !gemischteIds.has(p.verkaufId)),
    gutschriften: dokument.plan.gutschriften.filter(p => !gemischteIds.has(p.verkaufId)),
    protokoll: dokument.plan.protokoll.filter(p => !gemischteIds.has(p.verkaufId)),
    totalRappen: dokument.plan.totalRappen - gemischt.reduce((s,g) => s + g.totalRappen, 0)
  };
  await bucheOffenePreisPositionen(db, session, vereinId, auftragId, benutzerId, dokument.auftrag.suche.grund, restplan, dokument.auftrag.suche.neu, dokument.auftrag.suche);
  const gutschriftIds = [...teilGutschriftIds, ...await buchePreisGutschriften(db, session, vereinId, auftragId, benutzerId, dokument.auftrag.suche.grund, { ...restplan, offen: [] })];
  // Credit-only corrections of tranche invoices must also refresh the aggregate sale balance.
  for (const v of verkaeufe.filter(v => v.trancheRechnungIds?.length && !gemischteIds.has(v._id.toString()) &&
      restplan.gutschriften.some(g => g.verkaufId === v._id.toString()))) {
    const saldo = await ladeAktuellenTeilVerkaufsSaldo(db, session, vereinId, v._id.toString());
    const update = await db.collection('vereinskleider_verkaeufe').updateOne(
      { _id: v._id, vereinId, letztePreiskorrekturAuftragId: auftragId },
      { $set: zahlungsstandNachTeilPreiskorrektur(saldo, korrekturRappen(v.bezahltBetrag ?? 0)) }, { session });
    if (update.matchedCount !== 1) throw new Error('Verkauf wurde geändert.');
  }
  await collection.updateOne(filter, { $set: { gutschriftIds } }, { session });
  return { wiederholung: false, gutschriftIds };
}
