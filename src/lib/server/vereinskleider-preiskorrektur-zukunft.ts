import { ObjectId, type Db, type ClientSession } from 'mongodb';

export function validiereZukunftspreis(d: unknown) {
  const x = d as Record<string, unknown> | null;
  const geld = (n: unknown): n is number => typeof n === 'number' && n >= 0 && Number.isSafeInteger(Math.round(n * 100)) && Math.abs(n * 100 - Math.round(n * 100)) < 0.000001;
  if (!x || x.bestaetigt !== true || typeof x.auftragId !== 'string' || !x.auftragId.trim() || x.auftragId.length > 128 ||
      !Array.isArray(x.preise) || !x.preise.length || x.preise.length > 500) throw new Error('Ungültige Preisbestätigung.');
  const preise = x.preise.map(p => {
    if (!p || typeof p.preisId !== 'string' || !ObjectId.isValid(p.preisId) || !geld(p.bisher)) throw new Error('Ungültige Preisbasis.');
    return { preisId: new ObjectId(p.preisId).toHexString(), bisher: p.bisher as number };
  });
  if (new Set(preise.map(p => p.preisId)).size !== preise.length) throw new Error('Doppelte Preis-ID.');
  return { auftragId: x.auftragId, preise };
}

export async function aktualisiereZukunftspreise(db: Db, session: ClientSession, vereinId: string, benutzerId: string, d: ReturnType<typeof validiereZukunftspreis>) {
  if (!session.inTransaction() || !vereinId || !benutzerId) throw new Error('Ungültiger Buchungskontext.');
  const auftraege = db.collection<{ _id: string; vereinId: string; status: string; auftrag: { suche: { artikelId: string; groesseId?: string | null; neu: number; grund: string } }; zukunftspreise?: { preise: typeof d.preise; benutzerId: string; erstelltAm: Date; neu: number } }>('vereinskleider_preiskorrekturauftraege');
  const filter = { _id: JSON.stringify([vereinId, d.auftragId]), vereinId, status: 'gebucht' };
  const a = await auftraege.findOne(filter, { session });
  if (!a) throw new Error('Gebuchter Auftrag fehlt.');
  if (a.zukunftspreise) {
    if (JSON.stringify(a.zukunftspreise.preise) !== JSON.stringify(d.preise)) throw new Error('Zukunftspreise bereits bestätigt.');
    return { wiederholung: true, anzahl: d.preise.length };
  }
  const { artikelId, groesseId, neu } = a.auftrag.suche;
  const artikel = await db.collection('artikel').findOne({ _id: new ObjectId(artikelId), vereinId, istVereinskleidung: true, archiviert: { $ne: true } }, { session });
  if (!artikel) throw new Error('Preisartikel fehlt.');
  const collection = db.collection('vereinskleider_preise');
  const jetzt = new Date();
  for (const p of d.preise) {
    const basis = { _id: new ObjectId(p.preisId), vereinId, artikelId, verkaufspreis: p.bisher, preisOffen: { $ne: true } };
    const preis = await collection.findOne(basis, { session });
    if (!preis || (groesseId != null && preis.groesseId !== groesseId) || !['fix','variabel'].includes(preis.preistyp)) throw new Error('Preisgrundlage wurde geändert.');
    if (artikel.hatGroessen) {
      if (!preis.groesseId || !await db.collection('artikelvarianten').findOne({ vereinId, artikelId, groesseId: preis.groesseId, aktiv: { $ne: false } }, { session })) throw new Error('Preisvariante fehlt.');
    } else if (preis.groesseId != null) throw new Error('Preisvariante ungültig.');
    const result = await collection.updateOne(basis, { $set: { verkaufspreis: neu, aktualisiertAm: jetzt } }, { session });
    if (result.matchedCount !== 1) throw new Error('Preisgrundlage wurde geändert.');
  }
  const result = await auftraege.updateOne({ ...filter, zukunftspreise: { $exists: false } }, { $set: { zukunftspreise: { preise: d.preise, benutzerId, erstelltAm: jetzt, neu } } }, { session });
  if (result.modifiedCount !== 1) throw new Error('Zukunftspreise bereits bestätigt.');
  return { wiederholung: false, anzahl: d.preise.length };
}
