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
  const collection = db.collection<Document & { preiskorrekturen?: ReturnType<typeof erstelleTeilPreisKorrektur>[] }>('vereinskleider_verkaeufe');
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
  return buchePreisGutschriften(db, session, vereinId, auftragId, benutzerId, grund, {
    totalRappen: gruppe.gutschriftRappen, offen: [], gutschriften: gruppe.gutschriften,
    protokoll: gruppe.protokoll.filter(p => p.belegId !== null)
  });
}
