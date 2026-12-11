import { json } from '@sveltejs/kit';
import { ObjectId } from 'mongodb';
import { client, db } from '../../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../../lib/server/berechtigungen';
import { korrekturRappen, korrekturSaldo, korrekturGrund } from '../../../../../../lib/server/verrechnungskorrekturen';
import { ladeAktuellenTeilVerkaufsSaldo } from '../../../../../../lib/server/vereinskleider-preiskorrektur-teilbuchung';
import { zahlungsstandNachTeilPreiskorrektur } from '../../../../../../lib/server/vereinskleider-teilzahlungen';
import type { RequestHandler } from './$types';

class Korrekturfehler extends Error {
  constructor(message: string, readonly status = 409) { super(message); }
}

export const POST: RequestHandler = async ({ locals, params, request }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'finanzen:zahlung_korrigieren');
  if (zugriff) return zugriff;
  if (!/^[a-f0-9]{24}$/i.test(params.id)) return json({ fehler: 'Ungültige Rechnungs-ID.' }, { status: 400 });
  const body = await request.json().catch(() => null);
  let betrag: number, grund: string;
  try {
    betrag = korrekturRappen(body?.betrag);
    grund = korrekturGrund(body?.grund);
  } catch (e) {
    return json({ fehler: e instanceof Error ? e.message : 'Ungültige Eingabe.' }, { status: 400 });
  }
  if (!Number.isSafeInteger(body?.index) || body.index < 0 ||
      typeof body?.korrekturId !== 'string' || !/^[a-f0-9-]{36}$/i.test(body.korrekturId) ||
      typeof body?.original !== 'object' || !body.original ||
      !['bank', 'twint', 'bar'].includes(body.zahlungsart) ||
      typeof body.datum !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(body.datum)) {
    return json({ fehler: 'Ungültige Zahlungsreferenz oder Ersatzbuchung.' }, { status: 400 });
  }
  const datum = new Date(body.datum + 'T12:00:00Z');
  if (Number.isNaN(datum.getTime()) || datum.toISOString().slice(0, 10) !== body.datum) {
    return json({ fehler: 'Ungültiges Zahlungsdatum.' }, { status: 400 });
  }
  const vereinId = locals.benutzer!.vereinId;
  const filter = { _id: new ObjectId(params.id), vereinId };
  const session = client.startSession();
  try {
    const ergebnis = await session.withTransaction(async () => {
      const rechnungen = db.collection('vereinskleider_rechnungen');
      const r = await rechnungen.findOne(filter, { session });
      if (!r) throw new Korrekturfehler('Rechnung nicht gefunden.', 404);
      if (r.status === 'storniert') throw new Korrekturfehler('Stornierte Rechnung.');
      const historie = r.zahlungskorrekturen ?? [];
      if (!Array.isArray(historie) || !Array.isArray(r.zahlungen)) throw new Korrekturfehler('Ungültige Zahlungshistorie.');
      if (historie.some(k => k.korrekturId === body.korrekturId)) throw new Korrekturfehler('Korrektur wurde bereits erfasst.');
      const original = r.zahlungen[body.index];
      if (!original || original.korrigiert === true ||
          original.betrag !== body.original.betrag ||
          original.zahlungsart !== body.original.zahlungsart ||
          (original.zahlungId ?? null) !== (body.original.zahlungId ?? null) ||
          new Date(original.datum).getTime() !== new Date(body.original.datum).getTime()) {
        throw new Korrekturfehler('Zahlung wurde zwischenzeitlich geändert. Bitte neu laden.');
      }
      const verkaeufe = db.collection('vereinskleider_verkaeufe');
      const verkaufFilter = { _id: ObjectId.isValid(r.verkaufId) ? new ObjectId(r.verkaufId) : new ObjectId(), vereinId };
      const verkauf = r.rechnungstranche === true && ObjectId.isValid(r.verkaufId)
        ? await verkaeufe.findOne(verkaufFilter, { session }) : null;
      const teilKorrigiert = verkauf?.preiskorrekturen?.some((k: { offenKorrekturRappen?: number }) => k.offenKorrekturRappen !== undefined);
      if (teilKorrigiert && original.quelle === 'verkauf')
        throw new Korrekturfehler('Zugeordnete Verkaufszahlungen müssen zuerst im ursprünglichen Verkauf korrigiert werden.');
      const alt = korrekturRappen(original.betrag);
      if (alt <= 0) throw new Korrekturfehler('Ungültige Originalzahlung.');
      const summe = r.zahlungen.reduce((s, z) => s + (z.korrigiert === true ? 0 : korrekturRappen(z.betrag)), 0);
      if (summe !== korrekturRappen(r.bezahltBetrag)) throw new Korrekturfehler('Zahlungssumme ist inkonsistent.');
      const neu = summe - alt + betrag;
      const gesamt = korrekturRappen(r.gesamtbetrag);
      if (!Number.isSafeInteger(neu) || neu > gesamt) throw new Korrekturfehler('Korrigierte Zahlung übersteigt den Originalbetrag.');
      const gutschriften = await db.collection('vereinskleider_gutschriften').find({ vereinId, rechnungId: params.id }, { session }).toArray();
      const ausbezahlt = gutschriften.reduce((s, g) => s + korrekturRappen(g.rueckerstattetBetrag ?? 0), 0);
      const kredit = korrekturRappen(r.gutgeschriebenBetrag ?? 0);
      if (ausbezahlt > Math.max(0, neu - (gesamt - kredit))) throw new Korrekturfehler('Korrektur widerspricht bereits erfolgten Rückerstattungen.');
      const saldo = korrekturSaldo(r.gesamtbetrag, kredit / 100, neu / 100, ausbezahlt / 100);
      const jetzt = new Date();
      const ersatz = betrag > 0 ? { zahlungId: body.korrekturId, betrag: betrag / 100, datum, zahlungsart: body.zahlungsart } : null;
      const zahlungen = r.zahlungen.map((z, i) => i === body.index ? { ...z, korrigiert: true, korrekturId: body.korrekturId } : z);
      if (ersatz) zahlungen.push(ersatz);
      const eintrag = { korrekturId: body.korrekturId, index: body.index, original, gegenbuchung: -alt / 100, ersatz, grund, erstelltAm: jetzt, erstelltVon: locals.benutzer!.id };
      const update = await rechnungen.updateOne(filter, { $set: {
        zahlungen, zahlungskorrekturen: [...historie, eintrag], bezahltBetrag: neu / 100,
        status: saldo.status, rueckerstattungOffen: saldo.rueckerstattungOffen, aktualisiertAm: jetzt
      } }, { session });
      if (update.modifiedCount !== 1) throw new Korrekturfehler('Rechnung wurde zwischenzeitlich geändert.');
      if (teilKorrigiert && verkauf) {
        const aktuell = await ladeAktuellenTeilVerkaufsSaldo(db, session, vereinId, r.verkaufId);
        const belege = await rechnungen.find({ vereinId, verkaufId: r.verkaufId }, { session }).toArray();
        const bezahlt = korrekturRappen(verkauf.bezahltBetrag ?? 0) +
          belege.reduce((s, b) => s + korrekturRappen(b.bezahltBetrag ?? 0), 0);
        const stand = zahlungsstandNachTeilPreiskorrektur(aktuell, bezahlt);
        const result = await verkaeufe.updateOne(verkaufFilter, { $set: { ...stand, aktualisiertAm: jetzt } }, { session });
        if (result.matchedCount !== 1) throw new Korrekturfehler('Verkauf wurde geändert.');
      }
      return { bezahltBetrag: neu / 100, ...saldo };
    });
    return json({ erfolg: true, ...ergebnis });
  } catch (e) {
    if (e instanceof Korrekturfehler) return json({ fehler: e.message }, { status: e.status });
    console.error('Zahlungskorrektur:', e);
    return json({ fehler: 'Zahlungskorrektur konnte nicht gespeichert werden.' }, { status: 500 });
  } finally { await session.endSession(); }
};
