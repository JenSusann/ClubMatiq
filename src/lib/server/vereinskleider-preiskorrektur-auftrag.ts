import type { Db, ClientSession } from 'mongodb';
import { historischerPreisFilter, preisVorschauFingerabdruck, validierePreisAusfuehrung } from './vereinskleider-preiskorrektur';

import { berechnePreisVorschau } from './vereinskleider-preiskorrektur-vorschau';
import { erstellePreisBuchungsplan } from './vereinskleider-preiskorrektur-buchungsplan';
import { korrekturRappen } from './verrechnungskorrekturen';

type Auftrag = ReturnType<typeof validierePreisAusfuehrung>;
type AuftragDokument = {
  _id: string; vereinId: string; auftragId: string; anfrageHash: string;
  status: 'vorbereitet'; auftrag: Auftrag; erstelltAm: Date;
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


export async function vorbereitePreisAuftrag(db: Db, session: ClientSession, vereinId: string, auftrag: Auftrag) {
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
  const result = await reservierePreisAuftrag(db, session, vereinId, auftrag, hash);
  if (!result.wiederholung) {
    const vorschau = berechnePreisVorschau(vereinId, auftrag.suche, verkaeufe, belege, gutschriften);
    const plan = erstellePreisBuchungsplan(vorschau.positionen, belege.map(b => {
      const id = b._id.toString();
      const credits = gutschriften.filter(g => g.rechnungId === id);
      return { belegId: id, verkaufId: b.verkaufId,
        gesamtRappen: korrekturRappen(b.gesamtbetrag), bezahltRappen: korrekturRappen(b.bezahltBetrag ?? 0),
        gutgeschriebenRappen: credits.reduce((sum, g) => sum + korrekturRappen(g.betrag), 0),
        rueckerstattetRappen: credits.reduce((sum, g) => sum + korrekturRappen(g.rueckerstattetBetrag ?? 0), 0) };
    }), auftrag.ausgeschlossen);
    await db.collection<AuftragDokument & { plan?: typeof plan }>('vereinskleider_preiskorrekturauftraege')
      .updateOne({ _id: result.auftrag._id, vereinId }, { $set: { plan } }, { session });
  }
  return result;
}
