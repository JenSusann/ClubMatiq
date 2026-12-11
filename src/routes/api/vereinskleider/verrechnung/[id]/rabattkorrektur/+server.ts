import { json } from '@sveltejs/kit';
import { ObjectId } from 'mongodb';
import { client, db } from '../../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../../lib/server/berechtigungen';
import { korrekturRappen, korrekturSaldo, korrekturGrund, verteileKorrekturrabatt } from '../../../../../../lib/server/verrechnungskorrekturen';
import type { RequestHandler } from './$types';

class Rabattfehler extends Error {
  constructor(message: string, readonly status = 409) { super(message); }
}

export const POST: RequestHandler = async ({ locals, params, request }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'verkauf:verwalten');
  if (zugriff) return zugriff;
  const finanzzugriff = pruefeBerechtigung(locals.benutzer, 'finanzen:verwalten');
  if (finanzzugriff) return finanzzugriff;
  if (!/^[a-f0-9]{24}$/i.test(params.id)) return json({ fehler: 'Ungültige Rechnungs-ID.' }, { status: 400 });
  const body = await request.json().catch(() => null);
  let betrag: number, grund: string;
  try {
    betrag = korrekturRappen(body?.betrag);
    grund = korrekturGrund(body?.grund);
    if (betrag === 0) throw new Error('Rabatt muss positiv sein.');
    if (typeof body?.korrekturId !== 'string' || !/^[a-f0-9-]{36}$/i.test(body.korrekturId)) throw new Error('Korrektur-ID fehlt.');
  } catch (e) {
    return json({ fehler: e instanceof Error ? e.message : 'Ungültige Eingabe.' }, { status: 400 });
  }
  const vereinId = locals.benutzer!.vereinId;
  const filter = { _id: new ObjectId(params.id), vereinId };
  const session = client.startSession();
  try {
    const ergebnis = await session.withTransaction(async () => {
      const rechnungen = db.collection('vereinskleider_rechnungen');
      const gutschriften = db.collection('vereinskleider_gutschriften');
      const r = await rechnungen.findOne(filter, { session });
      if (!r) throw new Rabattfehler('Rechnung nicht gefunden.', 404);
      if (r.status === 'storniert') throw new Rabattfehler('Stornierte Rechnung.');
      // Gemeinsamer Schreibkonflikt mit Retouren und Stornierungen.
      if (typeof r.verkaufId !== 'string' || !/^[a-f0-9]{24}$/i.test(r.verkaufId)) throw new Rabattfehler('Verkaufsreferenz fehlt.');
      const verkauf = await db.collection('vereinskleider_verkaeufe').updateOne(
        { _id: new ObjectId(r.verkaufId), vereinId },
        { $set: { hatNachtraeglicheRabattkorrektur: true }, $inc: { rabattkorrekturVersion: 1 } }, { session });
      if (verkauf.matchedCount !== 1) throw new Rabattfehler('Verkauf nicht gefunden.');
      const alle = await gutschriften.find({ vereinId, rechnungId: params.id }, { session }).toArray();
      if (alle.some(g => g.korrekturId === body.korrekturId)) throw new Rabattfehler('Korrektur wurde bereits erfasst.');
      const gesamt = korrekturRappen(r.gesamtbetrag);
      const kredit = korrekturRappen(r.gutgeschriebenBetrag ?? 0);
      const bezahlt = korrekturRappen(r.bezahltBetrag);
      const summe = alle.reduce((s, g) => s + korrekturRappen(g.betrag), 0);
      const ausbezahlt = alle.reduce((s, g) => s + korrekturRappen(g.rueckerstattetBetrag ?? 0), 0);
      if (summe !== kredit || kredit > gesamt || bezahlt > gesamt ||
          ausbezahlt > Math.max(0, bezahlt - (gesamt - kredit))) throw new Rabattfehler('Inkonsistente Rechnungsbeträge.');
      if (betrag > gesamt - kredit) throw new Rabattfehler('Rabatt übersteigt die verbleibende Forderung.');
      // Nur eindeutig rekonstruierbare Positionswerte zulassen. Retouren mit
      // unklarer Zuordnung dürfen nicht zu einer doppelten Gutschrift führen.
      if (!Array.isArray(r.positionen) || !r.positionen.length) throw new Rabattfehler('Rechnungspositionen fehlen.');
      const basis: number[] = r.positionen.map((p: { positionsbetrag: number }, i: number) => {
        const brutto = korrekturRappen(p.positionsbetrag);
        const z = r.positionsRabatte?.[i];
        if (!z && (r.rabattTotal ?? 0) !== 0) throw new Rabattfehler('Keine eindeutige Rabattbasis.');
        const rabatt = z ? z.regelRabattRappen + z.manuellerRabattRappen : 0;
        if (!Number.isSafeInteger(rabatt) || rabatt < 0 || rabatt > brutto) throw new Rabattfehler('Ungültige Rabattbasis.');
        return brutto - rabatt;
      });
      if (basis.reduce((s, n) => s + n, 0) !== gesamt) throw new Rabattfehler('Positionswerte stimmen nicht mit dem Beleg überein.');
      const bereitsKorrigierteMengen: number[] = basis.map(() => 0);
      for (const g of alle) {
        if (g.typ !== 'rabattkorrektur') {
          // Historische Warenkorrekturen referenzieren den Verkaufsindex.
          // Bei Teilrechnungen ist der lokale Belegindex nicht zwingend identisch.
          const kandidaten: { p: { positionsIndex?: number; artikelId?: string; groesseId?: string }; i: number }[] = r.positionen.map((p: { positionsIndex?: number; artikelId?: string; groesseId?: string }, i: number) => ({ p, i }))
            .filter(({ p, i }: { p: { positionsIndex?: number; artikelId?: string; groesseId?: string }; i: number }) =>
              (p.positionsIndex ?? i) === g.positionsIndex &&
              p.artikelId === g.artikelId && (p.groesseId ?? null) === (g.groesseId ?? null));
          if (!Number.isSafeInteger(g.positionsIndex) || !g.artikelId || kandidaten.length !== 1)
            throw new Rabattfehler('Bestehende Gutschrift kann noch nicht eindeutig auf Positionen verteilt werden.');
          basis[kandidaten[0].i] -= korrekturRappen(g.betrag);
          if (!Number.isSafeInteger(g.menge) || g.menge <= 0) throw new Rabattfehler('Bestehende Warenkorrektur hat keine gültige Mengenbasis.');
          const index = kandidaten[0].i;
          bereitsKorrigierteMengen[index] += g.menge;
          if (!Number.isSafeInteger(r.positionen[index].menge) || bereitsKorrigierteMengen[index] > r.positionen[index].menge) throw new Rabattfehler('Warenkorrekturen übersteigen die Belegmenge.');
          continue;
        }
        if (g.typ !== 'rabattkorrektur' || !Array.isArray(g.positionsKorrekturen) || g.positionsKorrekturen.length !== basis.length ||
            g.positionsKorrekturen.some((n: unknown) => typeof n !== 'number' || !Number.isSafeInteger(n) || n < 0) ||
            g.positionsKorrekturen.reduce((s: number, n: number) => s + n, 0) !== korrekturRappen(g.betrag)) {
          throw new Rabattfehler('Bestehende Gutschrift kann noch nicht eindeutig auf Positionen verteilt werden.');
        }
        for (let i = 0; i < basis.length; i++) basis[i] -= g.positionsKorrekturen[i];
      }
      if (basis.some(n => n < 0) || basis.reduce((s, n) => s + n, 0) !== gesamt - kredit) throw new Rabattfehler('Inkonsistente Positionsrestwerte.');
      const positionsKorrekturen = verteileKorrekturrabatt(betrag, basis);
      const saldo = korrekturSaldo(r.gesamtbetrag, (kredit + betrag) / 100, r.bezahltBetrag, ausbezahlt / 100);
      const jetzt = new Date();
      const id = new ObjectId();
      const nummer = 'RK-' + id.toHexString().toUpperCase();
      const update = await rechnungen.updateOne(filter, { $set: {
        gutgeschriebenBetrag: (kredit + betrag) / 100, status: saldo.status,
        rueckerstattungOffen: saldo.rueckerstattungOffen, aktualisiertAm: jetzt
      } }, { session });
      if (update.modifiedCount !== 1) throw new Rabattfehler('Rechnung wurde zwischenzeitlich geändert.');
      await gutschriften.insertOne({
        _id: id, vereinId, rechnungId: params.id, verkaufId: r.verkaufId,
        rechnungsnummer: r.rechnungsnummer, gutschriftnummer: nummer,
        typ: 'rabattkorrektur', korrekturId: body.korrekturId, positionsKorrekturen,
        bereitsKorrigierteMengen,
        artikelname: 'Nachträglicher Rabatt', menge: 1, einzelpreis: betrag / 100,
        betrag: betrag / 100, grund, erstelltAm: jetzt, erstelltVon: locals.benutzer!.id,
        nettoVorher: (gesamt - kredit) / 100, nettoNachher: saldo.nettoBetrag
      }, { session });
      return { gutschriftId: id.toHexString(), gutschriftnummer: nummer, ...saldo };
    });
    return json({ erfolg: true, ...ergebnis }, { status: 201 });
  } catch (e) {
    if (e instanceof Rabattfehler) return json({ fehler: e.message }, { status: e.status });
    console.error('Rabattkorrektur:', e);
    return json({ fehler: 'Rabattkorrektur konnte nicht gespeichert werden.' }, { status: 500 });
  } finally { await session.endSession(); }
};
