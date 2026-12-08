import { ObjectId, type Db, type ClientSession, type Document } from 'mongodb';
import { korrekturRappen } from './verrechnungskorrekturen';
import type { erstellePreisBuchungsplan } from './vereinskleider-preiskorrektur-buchungsplan';

type Plan = ReturnType<typeof erstellePreisBuchungsplan>;

export function korrigiereOffenenVerkauf(v: Document, teile: Plan['offen'], neu: number) {
  if (v.rechnungId || v.trancheRechnungIds?.length || v.preisOffen || v.status === 'storniert' ||
      v.retouren?.length || v.stornierungen?.length || v.rabatte?.length || v.rabattAbschnitte?.length ||
      v.erstbezugsPositionen?.length || v.positionsRabatte?.length || v.rabattUrsprungsbasis?.length ||
      korrekturRappen(v.rabattTotal) !== 0 || korrekturRappen(v.zusaetzlicherRabatt) !== 0)
    throw new Error('Unverrechneter Verkauf benötigt weitere Prüfung.');
  const bezahlt = korrekturRappen(v.bezahltBetrag ?? 0);
  const preis = korrekturRappen(neu);
  const positionen: Document[] = v.positionen.map((p: Document) => ({ ...p }));
  const summe = () => positionen.reduce((s, p) => {
    const brutto = korrekturRappen(p.einzelpreis) * p.menge;
    if (!Number.isSafeInteger(p.menge) || p.menge <= 0 || !Number.isSafeInteger(brutto) ||
        p.preisOffen || p.storniertMenge || p.retourniertMenge || korrekturRappen(p.positionsbetrag) !== brutto)
      throw new Error('Inkonsistente Verkaufsposition.');
    return s + brutto;
  }, 0);
  const alt = summe();
  if (!Number.isSafeInteger(alt) || alt !== korrekturRappen(v.endbetrag) || alt !== korrekturRappen(v.zwischentotal) ||
      bezahlt > alt || korrekturRappen(v.restbetragBekannt) !== alt - bezahlt)
    throw new Error('Inkonsistenter Verkaufssaldo.');
  const indizes = new Set<number>();
  for (const t of teile) {
    const p = positionen[t.positionsIndex];
    if (t.verkaufId !== v._id.toString() || !p || indizes.has(t.positionsIndex) ||
        t.korrekturRappen <= 0 || (korrekturRappen(p.einzelpreis) - preis) * p.menge !== t.korrekturRappen)
      throw new Error('Inkonsistente Preiskorrektur.');
    indizes.add(t.positionsIndex);
    p.einzelpreis = neu;
    p.positionsbetrag = preis * p.menge / 100;
  }
  const total = summe();
  if (!teile.length || bezahlt > total || !Number.isSafeInteger(total))
    throw new Error('Überzahlung ohne Rechnung benötigt weitere Prüfung.');
  return { positionen, zwischentotal: total / 100, endbetrag: total / 100,
    restbetragBekannt: (total - bezahlt) / 100,
    zahlungsstatus: bezahlt === total ? 'bezahlt' : bezahlt > 0 ? 'teilweise_bezahlt' : 'offen' };
}

export async function bucheOffenePreisPositionen(db: Db, session: ClientSession, vereinId: string,
  auftragId: string, benutzerId: string, grund: string, plan: Plan, neu: number) {
  if (!session.inTransaction() || !vereinId || !auftragId || !benutzerId || !grund.trim()) throw new Error('Ungültiger Buchungskontext.');
  const collection = db.collection('vereinskleider_verkaeufe');
  for (const id of new Set(plan.offen.map(t => t.verkaufId))) {
    const filter = { _id: new ObjectId(id), vereinId };
    const v = await collection.findOne(filter, { session });
    if (!v || v.preiskorrekturen?.some((k: Document) => k.auftragId === auftragId)) throw new Error('Verkauf fehlt oder bereits korrigiert.');
    const teile = plan.offen.filter(t => t.verkaufId === id);
    const korrektur = korrigiereOffenenVerkauf(v, teile, neu);
    const jetzt = new Date();
    const update = await collection.updateOne(filter, { $set: { ...korrektur, aktualisiertAm: jetzt,
      preiskorrekturen: [...(v.preiskorrekturen ?? []), { auftragId, benutzerId, grund, erstelltAm: jetzt,
        positionen: plan.protokoll.filter(p => p.verkaufId === id), vorher: { positionen: v.positionen,
          endbetrag: v.endbetrag, zwischentotal: v.zwischentotal, restbetragBekannt: v.restbetragBekannt, zahlungsstatus: v.zahlungsstatus } }] } }, { session });
    if (update.modifiedCount !== 1) throw new Error('Verkauf wurde geändert.');
  }
}
