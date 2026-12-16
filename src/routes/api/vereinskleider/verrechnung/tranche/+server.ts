import { json } from '@sveltejs/kit';
import { ObjectId, type Document } from 'mongodb';
import { client, db } from '../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../lib/server/berechtigungen';
import { berechneNaechsteRechnungstranche, korrigiereRechnungstranche, offeneTranchePreiskorrekturen } from '../../../../../lib/server/vereinskleider-rechnungstranchen';
import { erstelleAusstellerdaten } from '../../../../../lib/server/vereinseinstellungen';
import { ladeAktuellenTeilVerkaufsSaldo } from '../../../../../lib/server/vereinskleider-preiskorrektur-teilbuchung';
import { zahlungsstandNachTeilPreiskorrektur } from '../../../../../lib/server/vereinskleider-teilzahlungen';
import type { RequestHandler } from './$types';

class TrancheFehler extends Error {
  constructor(message: string, readonly status = 409) { super(message); }
}
const idGueltig = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{24}$/i.test(v);
const rappen = (v: unknown): number => {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 ||
      !Number.isSafeInteger(Math.round(v * 100)) ||
      Math.abs(v * 100 - Math.round(v * 100)) > 0.000001) throw new TrancheFehler('Ungültiger Betrag.');
  return Math.round(v * 100);
};

/**
 * Erstellt eine weitere Rechnung derselben Bestellung nur für bislang nicht
 * abgerechnete, bereits bepreiste Positionen. Die alte 1:1-Rechnungslogik
 * bleibt für Bestellungen ohne Rechnungstranchen bestehen.
 */
export const POST: RequestHandler = async ({ locals, request }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'finanzen:rechnung_erstellen');
  if (zugriff) return zugriff;
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!body || Array.isArray(body) || !idGueltig(body.verkaufId)) {
    return json({ fehler: 'Ungültige Bestell-ID.' }, { status: 400 });
  }
  const vereinId = locals.benutzer!.vereinId;
  const verkaufId = body.verkaufId as string;
  const session = client.startSession();
  try {
    const rechnung = await session.withTransaction(async () => {
      const verkaeufe = db.collection('vereinskleider_verkaeufe');
      const rechnungen = db.collection('vereinskleider_rechnungen');
      const _id = new ObjectId(verkaufId);
      const verkauf = await verkaeufe.findOne({ _id, vereinId }, { session });
      if (!verkauf) throw new TrancheFehler('Bestellung nicht gefunden.', 404);
      if (verkauf.status === 'storniert') throw new TrancheFehler('Dieser Verkauf wurde vollständig storniert.');
      if (verkauf.rechnungId) throw new TrancheFehler('Für diese Bestellung existiert bereits ein vollständiger Beleg.');
      if (!Array.isArray(verkauf.positionen) || !verkauf.positionen.length) {
        throw new TrancheFehler('Ungültige Bestellpositionen.');
      }
      const rabattTotal = rappen(verkauf.rabattTotal ?? 0);
      const rabattRappen = verkauf.positionen.map(() => 0);
      if (rabattTotal !== 0 || (verkauf.rabatte ?? []).length > 0 || rappen(verkauf.zusaetzlicherRabatt ?? 0) !== 0) {
        const zuordnung = verkauf.positionsRabatte;
        if (!Array.isArray(zuordnung) || zuordnung.length !== verkauf.positionen.length ||
            !Array.isArray(verkauf.rabatte ?? [])) {
          throw new TrancheFehler('Rechnungstranchen sind nur für Bestellungen ohne Rabatte oder mit eindeutiger Rabattzuordnung möglich.');
        }
        for (const [i, p] of verkauf.positionen.entries()) {
          const z = zuordnung[i];
          if (!z || !Number.isSafeInteger(z.regelRabattRappen) || z.regelRabattRappen < 0 || !Number.isSafeInteger(z.manuellerRabattRappen) ||
              z.manuellerRabattRappen < 0 || !Number.isSafeInteger(z.manuellerRabattRappen + z.regelRabattRappen) || z.manuellerRabattRappen + z.regelRabattRappen > (z.bruttoRappen ?? 0) ||
              (z.bruttoRappen !== null && (p.preisOffen || p.einzelpreis === null ||
                z.bruttoRappen !== rappen(p.einzelpreis) * p.menge))) {
            throw new TrancheFehler('Ungültige Rabattzuordnung.');
          }
          rabattRappen[i] = z.manuellerRabattRappen + z.regelRabattRappen;
        }
        if (rabattRappen.reduce((s, n) => s + n, 0) !== rabattTotal ||
            zuordnung.reduce((s, z) => s + z.manuellerRabattRappen, 0) !== rappen(verkauf.zusaetzlicherRabatt ?? 0) ||
            zuordnung.reduce((s, z) => s + z.regelRabattRappen, 0) !== (verkauf.rabatte ?? []).reduce((s: number, z: { betrag: number }) => s + rappen(z.betrag), 0)) {
          throw new TrancheFehler('Ungültiger Gesamtrabatt.');
        }
      }
      const vorherige = await rechnungen.find({ vereinId, verkaufId, rechnungstranche: true }, { session }).toArray();
      if (vorherige.some((r) => !Array.isArray(r.positionen))) {
        throw new TrancheFehler('Bereits erstellte Rechnungen müssen zuerst geklärt werden.');
      }
      const historischAbgerechnet = vorherige.flatMap((r) =>
        (r.positionen as { positionsIndex: number; menge: number }[]).map((p) => ({
          positionsIndex: p.positionsIndex, menge: p.menge
        }))
      );
      // Rechnungen bleiben unverändert; belegbezogene Stornos reduzieren nur
      // die für weitere Tranchen anzurechnende historische Menge.
      const abgerechnet = historischAbgerechnet.map(a => ({...a}));
      const korrigierteMengen = verkauf.positionen.map((p, i) => {
        const basis = verkauf.rabattUrsprungsbasis?.[i];
        const storniert = p.storniertMenge ?? 0;
        if (!(storniert > 0 && Number.isSafeInteger(storniert) &&
          Number.isSafeInteger(p.menge) && basis?.ursprungsMenge === p.menge + storniert)) return false;
        const historie = (verkauf.stornierungen ?? []).filter((s: { positionsIndex: number }) => s.positionsIndex === i);
        const belegStornos = historie.filter((s: { rechnungId?: string }) => s.rechnungId);
        for (const s of belegStornos) {
          const beleg = vorherige.find(r => r._id.toString() === s.rechnungId);
          if (!beleg || !Number.isSafeInteger(s.menge) || s.menge <= 0 ||
              !beleg.positionen.some((bp: { positionsIndex: number }) => bp.positionsIndex === i)) {
            throw new TrancheFehler('Stornierung ist keiner Teilrechnung eindeutig zugeordnet.');
          }
        }
        const abzug = belegStornos.reduce((sum: number, s: { menge: number }) => sum + s.menge, 0);
        const eintraege = abgerechnet.filter(a => a.positionsIndex === i);
        const schon = eintraege.reduce((sum, a) => sum + a.menge, 0);
        if (abzug > storniert || abzug > schon || schon - abzug > p.menge) {
          throw new TrancheFehler('Stornierte Rechnungsmenge ist inkonsistent.');
        }
        let rest = abzug;
        for (const a of eintraege) {
          const teil = Math.min(rest, a.menge);
          a.menge -= teil;
          rest -= teil;
        }
        return true;
      });
      if (vorherige.some(r => r.status === 'storniert' &&
          r.positionen.some((p: { positionsIndex: number }) => !korrigierteMengen[p.positionsIndex]))) {
        throw new TrancheFehler('Bereits erstellte Rechnungen müssen zuerst geklärt werden.');
      }
      let tranche;
      let transfer: ReturnType<typeof offeneTranchePreiskorrekturen>;
      try {
        tranche = berechneNaechsteRechnungstranche(
          verkauf.positionen.map((p, positionsIndex) => ({
            positionsIndex, rabattRappen: rabattRappen[positionsIndex], menge: p.menge as number, einzelpreis: p.einzelpreis as number | null,
            preisOffen: p.preisOffen === true, storniertMenge: p.storniertMenge as number | undefined,
            mengeBereitsKorrigiert: korrigierteMengen[positionsIndex]
          })), abgerechnet.filter(a => a.menge > 0)
        );
        transfer = offeneTranchePreiskorrekturen(verkauf.preiskorrekturen ?? [], vorherige.map(r => r._id?.toString()).filter((id): id is string => typeof id === 'string'));
        if (transfer.positionen.length) tranche = korrigiereRechnungstranche(tranche, transfer.positionen);
      } catch (e) {
        throw new TrancheFehler(e instanceof Error ? e.message : 'Ungültige Bestellpositionen.');
      }
      if (!tranche.positionen.length || (tranche.gesamtbetrag <= 0 && !transfer.positionen.length && !tranche.positionen.some((p) => (p.rabattRappen ?? 0) > 0))) {
        throw new TrancheFehler('Es gibt keine weiteren verrechenbaren Positionen.');
      }
      const bisherVerrechnet = vorherige.reduce((sum, r) => sum + rappen(r.gesamtbetrag), 0);
      // Nur Zahlungen aus dem ursprünglichen Verkauf verbrauchen dessen Guthaben.
      // Spätere direkte Rechnungseingänge dürfen nicht nochmals vom Verkauf abgezogen werden.
      const bisherZugeordnet = vorherige.reduce((sum, r) => {
        const eintraege = r.zahlungen as { betrag: number; quelle?: string; korrigiert?: boolean }[] | undefined;
        return sum + (Array.isArray(eintraege) && eintraege.length
          ? eintraege.filter((z) => z.quelle === 'verkauf' && z.korrigiert !== true).reduce((teil, z) => teil + rappen(z.betrag), 0)
          : rappen(r.bezahltBetrag));
      }, 0);
      const bezahltGesamt = rappen(verkauf.bezahltBetrag ?? 0);
      const zahlungen = verkauf.zahlungen ?? [];
      if (!Array.isArray(zahlungen) || zahlungen.some((z) => rappen(z.betrag) <= 0) ||
          zahlungen.reduce((sum, z) => sum + rappen(z.betrag), 0) !== bezahltGesamt ||
          bisherZugeordnet > bezahltGesamt || bisherZugeordnet > bisherVerrechnet ||
          bezahltGesamt > rappen(verkauf.endbetrag)) {
        throw new TrancheFehler('Die Zahlungshistorie ist nicht konsistent.');
      }
      const gesamtRappen = rappen(tranche.gesamtbetrag);
      const neuBezahlt = Math.min(gesamtRappen, bezahltGesamt - bisherZugeordnet);
      // Zahlungen chronologisch und centgenau der neuen Rechnung zuordnen.
      // Es wird kein zweiter Zahlungseingang gebucht, sondern die bestehende
      // Verkaufshistorie als Rechnungsnachweis übernommen.
      let ueberspringen = bisherZugeordnet;
      let zuordnen = neuBezahlt;
      const zugeordneteZahlungen: { betrag: number; datum: Date; zahlungsart: string; quelle: 'verkauf' }[] = [];
      for (const z of zahlungen) {
        const wert = rappen(z.betrag);
        const skip = Math.min(wert, ueberspringen);
        ueberspringen -= skip;
        const anteil = Math.min(wert - skip, zuordnen);
        if (anteil > 0) {
          const datum = new Date(z.datum);
          if (Number.isNaN(datum.getTime()) || !['bar', 'twint', 'rechnung'].includes(z.zahlungsart)) {
            throw new TrancheFehler('Ungültige Zahlungshistorie.');
          }
          zugeordneteZahlungen.push({ betrag: anteil / 100, datum, zahlungsart: z.zahlungsart, quelle: 'verkauf' });
          zuordnen -= anteil;
        }
      }
      if (zuordnen !== 0) throw new TrancheFehler('Zahlungszuordnung unvollständig.');
      const jetzt = new Date();
      const jahr = jetzt.getFullYear();
      const zaehler = await db.collection<Document & { _id: string; nummer: number }>('vereinskleider_rechnungsnummern').findOneAndUpdate(
        { _id: `${vereinId}:${jahr}` },
        { $inc: { nummer: 1 }, $setOnInsert: { vereinId, jahr } },
        { upsert: true, returnDocument: 'after', session }
      );
      if (!zaehler || typeof zaehler.nummer !== 'number') throw new TrancheFehler('Rechnungsnummer konnte nicht erstellt werden.', 500);
      const rechnungsnummer = `${jahr}-${String(zaehler.nummer).padStart(5, '0')}`;
      const rechnungId = new ObjectId();
      const positionen = tranche.positionen.map((p) => ({
        ...verkauf.positionen[p.positionsIndex], positionsIndex: p.positionsIndex,
        menge: p.menge, einzelpreis: p.einzelpreis, positionsbetrag: p.betrag, preisOffen: false
      }));
      const trancheRabatt = tranche.positionen.reduce((sum, p) => sum + (p.rabattRappen ?? 0), 0) / 100;
      const regelSummen = new Map<string, number>();
      let manuellRappen = 0;
      for (const p of tranche.positionen) {
        const z = verkauf.positionsRabatte?.[p.positionsIndex];
        if (!(p.rabattRappen ?? 0)) continue;
        if (!z || (z.regelRabattRappen > 0 && !Array.isArray(z.regelDetails))) {
          throw new TrancheFehler('Einzelne Rabattregeln sind nicht eindeutig zugeordnet.');
        }
        let summe = 0;
        const ids = new Set<string>();
        for (const d of z.regelDetails ?? []) {
          if (typeof d.rabattId !== 'string' || ids.has(d.rabattId) ||
              !Number.isSafeInteger(d.rabattRappen) || d.rabattRappen < 0 ||
              !(verkauf.rabatte ?? []).some((regel: { rabattId: string }) => regel.rabattId === d.rabattId)) {
            throw new TrancheFehler('Ungültige Rabattregelzuordnung.');
          }
          ids.add(d.rabattId);
          summe += d.rabattRappen;
          regelSummen.set(d.rabattId, (regelSummen.get(d.rabattId) ?? 0) + d.rabattRappen);
        }
        if (summe !== z.regelRabattRappen || summe + z.manuellerRabattRappen !== p.rabattRappen) {
          throw new TrancheFehler('Rabattdetails stimmen nicht mit der Positionssumme überein.');
        }
        manuellRappen += z.manuellerRabattRappen;
      }
      const trancheRegeln = (verkauf.rabatte ?? []).filter((r: { rabattId: string }) => regelSummen.has(r.rabattId))
        .map((r: { rabattId: string; betrag: number }) => {
          const betrag = regelSummen.get(r.rabattId)!;
          if (betrag > rappen(r.betrag)) throw new TrancheFehler('Regelrabatt übersteigt ursprünglichen Rabatt.');
          return { ...r, betrag: betrag / 100 };
        });
      const status = neuBezahlt === gesamtRappen ? 'bezahlt' :
        neuBezahlt > 0 ? 'teilweise_bezahlt' : 'offen';
      const verein = ObjectId.isValid(vereinId)
        ? await db.collection('vereine').findOne({ _id: new ObjectId(vereinId) }, { session })
        : null;
      const dokument = {
        aussteller: erstelleAusstellerdaten(verein),
        _id: rechnungId, vereinId, verkaufId, rechnungstranche: true,
        rechnungsnummer, empfaenger: verkauf.kaeufer, riegen: verkauf.riegen ?? [],
        zahlungsart: verkauf.zahlungsart, bemerkung: verkauf.bemerkung ?? '',
        positionen, rabatte: trancheRegeln, zusaetzlicherRabatt: manuellRappen / 100,
        ...(trancheRabatt > 0 ? { positionsRabatte: tranche.positionen.map(p => ({
          bruttoRappen: rappen(p.betrag),
          regelRabattRappen: verkauf.positionsRabatte?.[p.positionsIndex]?.regelRabattRappen ?? 0,
          manuellerRabattRappen: verkauf.positionsRabatte?.[p.positionsIndex]?.manuellerRabattRappen ?? 0,
          regelDetails: verkauf.positionsRabatte?.[p.positionsIndex]?.regelDetails ?? []
        })) } : {}),
        zwischentotal: (gesamtRappen + rappen(trancheRabatt)) / 100, rabattTotal: trancheRabatt,
        gesamtbetrag: tranche.gesamtbetrag, bezahltBetrag: neuBezahlt / 100,
        // Bereits gebuchte Verkaufseingänge als Nachweis übernehmen, ohne
        // einen neuen Zahlungseingang zu erzeugen.
        zahlungen: zugeordneteZahlungen,
        ...(transfer.auftragIds.length ? { preiskorrekturAuftragIds: transfer.auftragIds } : {}),
        status, erstelltAm: jetzt, aktualisiertAm: jetzt,
        clubdeskExportStatus: 'nicht_exportiert' as const
      };
      const beansprucht = await verkaeufe.updateOne(
        { _id, vereinId, status: { $ne: 'storniert' }, rechnungId: { $exists: false }, aktualisiertAm: verkauf.aktualisiertAm },
        { $addToSet: { trancheRechnungIds: rechnungId.toString() },
          $set: { aktualisiertAm: jetzt,
            ...(transfer.auftragIds.length ? { preiskorrekturen: (verkauf.preiskorrekturen as Document[]).map(k =>
              transfer.auftragIds.includes(k.auftragId) ? { ...k, trancheRechnungId: rechnungId.toString() } : k) } : {})
          } }, { session }
      );
      if (beansprucht.modifiedCount !== 1) throw new TrancheFehler('Bestellung wurde zwischenzeitlich geändert.');
      await rechnungen.insertOne(dokument, { session });
      if ((verkauf.preiskorrekturen ?? []).some((k: { offenKorrekturRappen?: number }) => k.offenKorrekturRappen !== undefined)) {
        const saldo = await ladeAktuellenTeilVerkaufsSaldo(db, session, vereinId, verkaufId);
        const stand = zahlungsstandNachTeilPreiskorrektur(saldo, bezahltGesamt + vorherige.reduce((s,r) => s + rappen(r.bezahltBetrag ?? 0), 0));
        const update = await verkaeufe.updateOne({ _id, vereinId }, { $set: stand }, { session });
        if (update.matchedCount !== 1) throw new TrancheFehler('Bestellung wurde geändert.');
      }
      return { _id: rechnungId.toString(), rechnungsnummer, gesamtbetrag: tranche.gesamtbetrag,
        offenePreispositionen: tranche.offenePreispositionen };
    });
    return json({ erfolg: true, rechnung }, { status: 201 });
  } catch (e) {
    if (e instanceof TrancheFehler) return json({ fehler: e.message }, { status: e.status });
    console.error('Rechnungstranche:', e);
    return json({ fehler: 'Rechnungstranche konnte nicht erstellt werden.' }, { status: 500 });
  } finally {
    await session.endSession();
  }
};
