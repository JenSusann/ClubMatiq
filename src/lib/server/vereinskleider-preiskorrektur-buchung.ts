import { ObjectId, type Db, type ClientSession } from 'mongodb';
import { korrekturRappen } from './verrechnungskorrekturen';
import { berechneBelegkorrektur } from './vereinskleider-belegkorrektur';
import type { erstellePreisBuchungsplan } from './vereinskleider-preiskorrektur-buchungsplan';

type Plan = ReturnType<typeof erstellePreisBuchungsplan>;

/** Interner Buchungsbaustein; erst nach erneuter Vorschauprüfung und Auftragssperre aufrufen. */
export async function buchePreisGutschriften(db: Db, session: ClientSession, vereinId: string,
  auftragId: string, benutzerId: string, grund: string, plan: Plan) {
  if (!session.inTransaction() || !vereinId || !auftragId || !benutzerId || !grund.trim())
    throw new Error('Ungültiger Buchungskontext.');
  if (plan.offen.length) throw new Error('Unverrechnete Positionen noch nicht unterstützt.');
  const rechnungen = db.collection('vereinskleider_rechnungen');
  const credits = db.collection('vereinskleider_gutschriften');
  const jetzt = new Date();
  const ergebnis: string[] = [];
  for (const g of plan.gutschriften) {
    const filter = { _id: new ObjectId(g.belegId), vereinId, verkaufId: g.verkaufId };
    const r = await rechnungen.findOne(filter, { session });
    if (!r) throw new Error('Rechnung fehlt.');
    const bisher = await credits.find({ vereinId, rechnungId: g.belegId }, { session }).toArray();
    if (bisher.some(b => b.preiskorrekturAuftragId === auftragId)) throw new Error('Auftrag bereits gebucht.');
    const gut = bisher.reduce((s, b) => s + korrekturRappen(b.betrag), 0);
    const rueck = bisher.reduce((s, b) => s + korrekturRappen(b.rueckerstattetBetrag ?? 0), 0);
    const gesamt = korrekturRappen(r.gesamtbetrag), bezahlt = korrekturRappen(r.bezahltBetrag ?? 0);
    if (gut !== korrekturRappen(r.gutgeschriebenBetrag ?? 0) ||
        korrekturRappen(r.rueckerstattungOffen ?? 0) !== Math.max(0, bezahlt - (gesamt - gut) - rueck))
      throw new Error('Inkonsistenter Rechnungssaldo.');
    const saldo = berechneBelegkorrektur(gesamt, bezahlt, gut, g.korrekturRappen, rueck);
    if (Object.keys(saldo).some(k => saldo[k as keyof typeof saldo] !== g.saldo[k as keyof typeof saldo]))
      throw new Error('Rechnungssaldo wurde geändert.');
    const positionen = plan.protokoll.filter(p => p.belegId === g.belegId && p.verkaufId === g.verkaufId && p.nettoDifferenzRappen > 0);
    if (positionen.reduce((s, p) => s + p.nettoDifferenzRappen, 0) !== g.korrekturRappen || g.korrekturRappen <= 0)
      throw new Error('Inkonsistente Gutschriftpositionen.');
    const update = await rechnungen.updateOne(filter, { $set: {
      gutgeschriebenBetrag: saldo.gutgeschriebenRappen / 100,
      rueckerstattungOffen: saldo.rueckerstattungOffenRappen / 100,
      status: saldo.status, aktualisiertAm: jetzt
    } }, { session });
    if (update.modifiedCount !== 1) throw new Error('Rechnung wurde geändert.');
    const id = new ObjectId();
    await credits.insertOne({
      _id: id, vereinId, verkaufId: g.verkaufId, rechnungId: g.belegId,
      rechnungsnummer: r.rechnungsnummer, ...(r.aussteller ? { aussteller: r.aussteller } : {}),
      gutschriftnummer: 'GS-' + id.toHexString().toUpperCase(),
      typ: 'preiskorrektur', preiskorrekturAuftragId: auftragId,
      positionsKorrekturen: positionen, betrag: g.korrekturRappen / 100, grund,
      erstelltAm: jetzt, erstelltVon: benutzerId, status: 'erstellt',
      pdfStatus: 'ausstehend', clubdeskExportStatus: 'nicht_exportiert'
    }, { session });
    ergebnis.push(id.toHexString());
  }
  return ergebnis;
}
