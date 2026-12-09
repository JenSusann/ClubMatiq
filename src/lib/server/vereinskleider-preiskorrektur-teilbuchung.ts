import { zahlungsstandNachTeilPreiskorrektur } from './vereinskleider-teilzahlungen';
import { berechneAktuellenTeilPreisSaldo } from './vereinskleider-preiskorrektur-teilsaldo';
import { ObjectId, type Document, type Db, type ClientSession } from 'mongodb';
import { korrekturRappen } from './verrechnungskorrekturen';
import type { gruppierePreisBuchungsplan } from './vereinskleider-preiskorrektur-buchungsplan';
import type { rekonstruierePreisTeilSaldo } from './vereinskleider-preiskorrektur-teilsaldo';

type Gruppe = ReturnType<typeof gruppierePreisBuchungsplan>[number];
type Saldo = ReturnType<typeof rekonstruierePreisTeilSaldo>;

/** Keep original unit prices and invoice allocations intact; record the open adjustment separately. */
export function erstelleTeilPreisKorrektur(v: Document, gruppe: Gruppe, saldo: Saldo,
  auftragId: string, benutzerId: string, grund: string, jetzt: Date) {
  if (!gruppe.teilweiseVerrechnet || v._id.toString() !== gruppe.verkaufId ||
      !auftragId || !benutzerId || !grund.trim() || !v.trancheRechnungIds?.length || v.rechnungId ||
      v.preiskorrekturen?.some((k: Document) => k.auftragId === auftragId))
    throw new Error('Teilbuchung nicht eindeutig.');
  if (v.preiskorrekturen?.some((k: Document) => k.trancheRechnungId !== undefined && !v.trancheRechnungIds.includes(k.trancheRechnungId)))
    throw new Error('Übertragene Teilpreiskorrektur ohne Rechnungsreferenz.');
  if (v.preisOffen || v.status === 'storniert' || v.retouren?.length || v.stornierungen?.length ||
      v.rabatte?.length || v.rabattTotal || v.zusaetzlicherRabatt || v.erstbezugsIds?.length)
    throw new Error('Teilbuchung benötigt weitere Prüfung.');
  const offen = gruppe.protokoll.filter(p => p.belegId === null && p.nettoDifferenzRappen > 0);
  if (offen.some(p => !v.positionen?.[p.positionsIndex]) ||
      offen.reduce((s,p) => s+p.nettoDifferenzRappen,0) !== gruppe.offenRappen ||
      korrekturRappen(v.endbetrag) < gruppe.totalRappen)
    throw new Error('Inkonsistente Teilbuchungspositionen.');
  return {
    auftragId, benutzerId, grund, erstelltAm: jetzt,
    positionen: gruppe.protokoll, offenKorrekturRappen: gruppe.offenRappen,
    gutschriftRappen: gruppe.gutschriftRappen, saldo,
    vorher: { endbetrag: v.endbetrag, restbetragBekannt: v.restbetragBekannt,
      zahlungsstatus: v.zahlungsstatus, positionen: v.positionen }
  };
}


/** Internal transaction-only persistence. Does not modify original invoice or sale positions. */
export async function speichereTeilPreisKorrektur(db: Db, session: ClientSession, vereinId: string,
  gruppe: Gruppe, saldo: Saldo, auftragId: string, benutzerId: string, grund: string) {
  if (!session.inTransaction() || !vereinId) throw new Error('Ungültiger Buchungskontext.');
  const collection = db.collection<{ _id: ObjectId; vereinId: string; preiskorrekturen?: ReturnType<typeof erstelleTeilPreisKorrektur>[]; aktualisiertAm?: Date; letztePreiskorrekturAuftragId?: string }>('vereinskleider_verkaeufe');
  const filter = { _id: new ObjectId(gruppe.verkaufId), vereinId };
  const v = await collection.findOne(filter, { session });
  if (!v) throw new Error('Verkauf fehlt.');
  const jetzt = new Date();
  const korrektur = erstelleTeilPreisKorrektur(v, gruppe, saldo, auftragId, benutzerId, grund, jetzt);
  const result = await collection.updateOne({ ...filter, 'preiskorrekturen.auftragId': { $ne: auftragId } },
    { $push: { preiskorrekturen: korrektur }, $set: { aktualisiertAm: jetzt,
      letztePreiskorrekturAuftragId: auftragId } }, { session });
  if (result.modifiedCount !== 1) throw new Error('Verkauf wurde geändert.');
  return korrektur;
}


/** Internal combined write; caller must have revalidated the complete order and its balances.
 * Public execution stays blocked until all downstream consumers honour open adjustments.
 */
export async function bucheTeilPreisKorrektur(db: Db, session: ClientSession, vereinId: string,
  gruppe: Gruppe, saldo: Saldo, auftragId: string, benutzerId: string, grund: string) {
  const { buchePreisGutschriften } = await import('./vereinskleider-preiskorrektur-buchung');
  await speichereTeilPreisKorrektur(db, session, vereinId, gruppe, saldo, auftragId, benutzerId, grund);
  const ids = await buchePreisGutschriften(db, session, vereinId, auftragId, benutzerId, grund, {
    totalRappen: gruppe.gutschriftRappen, offen: [], gutschriften: gruppe.gutschriften,
    protokoll: gruppe.protokoll.filter(p => p.belegId !== null)
  });
  const aktuell = await ladeAktuellenTeilVerkaufsSaldo(db, session, vereinId, gruppe.verkaufId);
  if (Object.keys(saldo).some(k => saldo[k as keyof Saldo] !== aktuell[k as keyof Saldo]))
    throw new Error('Gebuchter Teilrechnungssaldo weicht von der Vorschau ab.');
  const collection = db.collection('vereinskleider_verkaeufe');
  const filter = { _id: new ObjectId(gruppe.verkaufId), vereinId, letztePreiskorrekturAuftragId: auftragId };
  const verkauf = await collection.findOne(filter, { session });
  if (!verkauf) throw new Error('Verkauf wurde geändert.');
  const zahlungsstand = zahlungsstandNachTeilPreiskorrektur(aktuell, korrekturRappen(verkauf.bezahltBetrag ?? 0));
  const update = await collection.updateOne(filter, { $set: zahlungsstand }, { session });
  if (update.matchedCount !== 1) throw new Error('Verkauf wurde geändert.');
  return ids;
}


/** Only open adjustments reduce the unbilled principal; invoice credits belong to invoice balances. */
export function offeneTeilPreisKorrekturRappen(historie: readonly {
  auftragId: string; offenKorrekturRappen?: number
}[] = []) {
  const ids = new Set<string>();
  let summe = 0;
  for (const k of historie) {
    if (k.offenKorrekturRappen === undefined) continue;
    if (!k.auftragId || ids.has(k.auftragId) ||
        !Number.isSafeInteger(k.offenKorrekturRappen) || k.offenKorrekturRappen < 0)
      throw new Error('Inkonsistente offene Teilpreiskorrektur.');
    ids.add(k.auftragId);
    summe += k.offenKorrekturRappen;
    if (!Number.isSafeInteger(summe)) throw new Error('Offene Teilpreiskorrektur zu gross.');
  }
  return summe;
}


/** Read model for a mixed sale before any further invoice allocation.
 * Historical invoice credits are supplied separately from open correction history.
 */
export function aktuellerTeilVerkaufsSaldo(v: Document, belege: readonly {
  belegId: string; verkaufId: string; gesamtRappen: number; bezahltRappen: number; verkaufszahlungRappen?: number; gutgeschriebenRappen: number; rueckerstattetRappen: number
}[]) {
  const ids = v.trancheRechnungIds;
  if (!Array.isArray(ids) || !ids.length || v.rechnungId || !v._id ||
      ids.some(id => typeof id !== 'string' || !id) || new Set(ids).size !== ids.length ||
      ids.length !== belege.length || new Set(belege.map(b => b.belegId)).size !== belege.length ||
      belege.some(b => b.verkaufId !== v._id.toString() || !ids.includes(b.belegId)))
    throw new Error('Teilrechnungen nicht eindeutig zugeordnet.');
  return berechneAktuellenTeilPreisSaldo({
    gesamtRappen: korrekturRappen(v.endbetrag),
    bezahltRappen: korrekturRappen(v.bezahltBetrag ?? 0) + belege.reduce((sum, b) => {
      const zugeordnet = b.verkaufszahlungRappen ?? b.bezahltRappen;
      if (!Number.isSafeInteger(zugeordnet) || zugeordnet < 0 || zugeordnet > b.bezahltRappen)
        throw new Error('Ungültige Zahlungszuordnung.');
      return sum + b.bezahltRappen - zugeordnet;
    }, 0),
    offeneKorrekturenRappen: offeneTeilPreisKorrekturRappen(v.preiskorrekturen),
    belege
  });
}


/** Re-read persisted invoice and credit balances within the booking transaction. */
export async function ladeAktuellenTeilVerkaufsSaldo(db: Db, session: ClientSession, vereinId: string, verkaufId: string) {
  if (!session.inTransaction() || !vereinId || !ObjectId.isValid(verkaufId))
    throw new Error('Ungültiger Buchungskontext.');
  const v = await db.collection('vereinskleider_verkaeufe').findOne({ _id: new ObjectId(verkaufId), vereinId }, { session });
  if (!v) throw new Error('Verkauf fehlt.');
  const belege = await db.collection('vereinskleider_rechnungen').find({ vereinId, verkaufId }, { session }).toArray();
  const credits = await db.collection('vereinskleider_gutschriften').find({
    vereinId, rechnungId: { $in: belege.map(b => b._id.toString()) }
  }, { session }).toArray();
  return aktuellerTeilVerkaufsSaldo(v, belege.map(b => {
    const belegId = b._id.toString();
    const zugeordnet = credits.filter(g => g.rechnungId === belegId);
    if (zugeordnet.some(g => g.verkaufId !== verkaufId)) throw new Error('Gutschrift nicht eindeutig zugeordnet.');
    return { belegId, verkaufId: b.verkaufId,
      gesamtRappen: korrekturRappen(b.gesamtbetrag), bezahltRappen: korrekturRappen(b.bezahltBetrag ?? 0),
      verkaufszahlungRappen: Array.isArray(b.zahlungen) && b.zahlungen.length
        ? b.zahlungen.filter(z => z.quelle === 'verkauf' && z.korrigiert !== true).reduce((s,z) => s + korrekturRappen(z.betrag), 0)
        : korrekturRappen(b.bezahltBetrag ?? 0),
      gutgeschriebenRappen: zugeordnet.reduce((s,g) => s + korrekturRappen(g.betrag), 0),
      rueckerstattetRappen: zugeordnet.reduce((s,g) => s + korrekturRappen(g.rueckerstattetBetrag ?? 0), 0) };
  }));
}
