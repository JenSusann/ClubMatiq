import { ObjectId, type Db, type ClientSession, type Document } from 'mongodb';
import { korrekturRappen } from './verrechnungskorrekturen';
import type { erstellePreisBuchungsplan } from './vereinskleider-preiskorrektur-buchungsplan';

type Plan = ReturnType<typeof erstellePreisBuchungsplan>;

export function korrigiereOffenenVerkauf(v: Document, teile: Plan['offen'], neu: number) {
  const rabatt = korrekturRappen(v.rabattTotal);
  const manuell = korrekturRappen(v.zusaetzlicherRabatt);
  if (rabatt !== manuell) throw new Error('Regelrabatt benötigt weitere Prüfung.');
  const basis = v.rabattUrsprungsbasis?.[0];
  const zuordnung = v.positionsRabatte?.[0];
  if (rabatt > 0 && (v.positionen.length !== 1 || v.positionsRabatte?.length !== 1 ||
      v.rabattUrsprungsbasis?.length !== 1 || !basis || !zuordnung ||
      [basis, zuordnung].some(b => b.regelRabattRappen !== 0 || b.manuellerRabattRappen !== rabatt ||
        b.bruttoRappen !== korrekturRappen(v.positionen[0].positionsbetrag)) ||
      basis.ursprungsMenge !== v.positionen[0].menge ||
      basis.einzelpreisRappen !== korrekturRappen(v.positionen[0].einzelpreis)))
    throw new Error('Historischer manueller Rabatt nicht eindeutig.');
  if (v.rechnungId || v.trancheRechnungIds?.length || v.preisOffen || v.status === 'storniert' ||
      v.retouren?.length || v.stornierungen?.length || v.rabatte?.length || v.rabattAbschnitte?.length ||
      v.erstbezugsPositionen?.length || v.erstbezugsIds?.length || v.rabattRegelSnapshot?.length ||
      (rabatt === 0 && (v.positionsRabatte?.length || v.rabattUrsprungsbasis?.length)))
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
  if (!Number.isSafeInteger(alt) || alt - rabatt !== korrekturRappen(v.endbetrag) || alt !== korrekturRappen(v.zwischentotal) ||
      bezahlt > alt - rabatt || korrekturRappen(v.restbetragBekannt) !== alt - rabatt - bezahlt)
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
  if (!teile.length || bezahlt > total - rabatt || total < rabatt || !Number.isSafeInteger(total))
    throw new Error('Überzahlung ohne Rechnung benötigt weitere Prüfung.');
  return { positionen, zwischentotal: total / 100, endbetrag: (total - rabatt) / 100,
    ...(rabatt > 0 ? { positionsRabatte: [{ ...zuordnung, bruttoRappen: total }],
      rabattUrsprungsbasis: [{ ...basis, bruttoRappen: total, einzelpreisRappen: preis }] } : {}),
    restbetragBekannt: (total - rabatt - bezahlt) / 100,
    zahlungsstatus: bezahlt === total - rabatt ? 'bezahlt' : bezahlt > 0 ? 'teilweise_bezahlt' : 'offen' };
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
          positionsRabatte: v.positionsRabatte ?? null, rabattUrsprungsbasis: v.rabattUrsprungsbasis ?? null,
          endbetrag: v.endbetrag, zwischentotal: v.zwischentotal, restbetragBekannt: v.restbetragBekannt, zahlungsstatus: v.zahlungsstatus } }] } }, { session });
    if (update.modifiedCount !== 1) throw new Error('Verkauf wurde geändert.');
  }
}
