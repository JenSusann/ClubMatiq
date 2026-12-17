import { sichererBestandsfilter } from '../../../../lib/server/lagerbestand';
import { json } from '@sveltejs/kit';
import { ObjectId } from 'mongodb';
import { db, client } from '../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../lib/server/berechtigungen';
import { protokolliereLagerbewegung } from '../../../../lib/server/lagerbewegungen';
import { pruefeRetourenmenge } from '../../../../lib/server/vereinskleider-retouren';
import { berechneRabattretoure } from '../../../../lib/server/vereinskleider-rabattretoure';
import { nachtraeglicherRetourenrabatt } from '../../../../lib/server/verrechnungskorrekturen';
import { berechneBelegkorrektur } from '../../../../lib/server/vereinskleider-belegkorrektur';
import type { RequestHandler } from './$types';

/** Retourenübersicht. Finanzielle Freigabe erfolgt erst im transaktionalen POST. */
export const GET: RequestHandler = async ({ locals, url }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'kleiderretouren:lesen');
  if (zugriff) return zugriff;
  const verkaufId = url.searchParams.get('verkaufId');
  if (!verkaufId || !/^[a-f0-9]{24}$/i.test(verkaufId)) {
    return json({ fehler: 'Ungültige Verkaufs-ID.' }, { status: 400 });
  }
  try {
    const verkauf = await db.collection('vereinskleider_verkaeufe').findOne({
      _id: new ObjectId(verkaufId), vereinId: locals.benutzer!.vereinId
    });
    if (!verkauf) return json({ fehler: 'Verkauf nicht gefunden.' }, { status: 404 });
    const positionen = (Array.isArray(verkauf.positionen) ? verkauf.positionen : []).map((p, i) => {
      const protokolliert = (Array.isArray(verkauf.uebergaben) ? verkauf.uebergaben : [])
        .filter((u: { positionsIndex?: number }) => u.positionsIndex === i)
        .reduce((summe: number, u: { menge?: number }) => summe + (u.menge ?? 0), 0);
      const uebergeben = p.verkaufsart === 'direkt' && protokolliert === 0 ? p.menge ?? 0 : protokolliert;
      const retourniert = (Array.isArray(verkauf.retouren) ? verkauf.retouren : [])
        .filter((r: { positionsIndex?: number }) => r.positionsIndex === i)
        .reduce((summe: number, r: { menge?: number }) => summe + (r.menge ?? 0), 0);
      const maximal = Math.max(0, uebergeben - retourniert);
      // Die Übersicht garantiert keine Finanzfreigabe; diese wird beim POST erneut geprüft.
      const freigegeben = false;
      let hinweis = '';
      if (maximal > 0) {
        try {
          pruefeRetourenmenge({
            positionen: Array.isArray(verkauf.positionen) ? verkauf.positionen : [],
            uebergaben: Array.isArray(verkauf.uebergaben) ? verkauf.uebergaben : [],
            retouren: Array.isArray(verkauf.retouren) ? verkauf.retouren : [],
            rabattTotal: verkauf.rabattTotal,
            rabatte: Array.isArray(verkauf.rabatte) ? verkauf.rabatte : [],
            zusaetzlicherRabatt: verkauf.zusaetzlicherRabatt
          }, i, 1);
          // Eine Menge ist nicht automatisch finanziell freigegeben.
          hinweis = 'Finanzielle Zuordnung und Gutschrift müssen vor einer Retoure geprüft werden.';
        } catch (e) {
          hinweis = e instanceof Error ? e.message : 'Retoure nicht möglich.';
        }
      }
      return {
        positionsIndex: i, artikelname: p.artikelname ?? '',
        groesseId: p.groesseId ?? null, uebergeben, retourniert,
        maximal, freigegeben, hinweis
      };
    });
    const retouren = Array.isArray(verkauf.retouren) ? verkauf.retouren : [];
    return json({ verkaufId, positionen, retouren });
  } catch (e) {
    console.error('Retourenübersicht:', e);
    return json({ fehler: 'Retourenübersicht konnte nicht geladen werden.' }, { status: 500 });
  }
};

class Retourenfehler extends Error {
  constructor(message: string, readonly status = 409) { super(message); }
}
const idGueltig = (wert: unknown): wert is string =>
  typeof wert === 'string' && /^[a-f0-9]{24}$/i.test(wert);
const rappen = (wert: unknown): number => {
  if (typeof wert !== 'number' || !Number.isFinite(wert) || wert < 0) return NaN;
  const betrag = Math.round(wert * 100);
  return Number.isSafeInteger(betrag) && Math.abs(wert * 100 - betrag) < 0.000001 ? betrag : NaN;
};

/** Retoure mit Bestandskorrektur und Gutschrift in einer Transaktion. */
export const POST: RequestHandler = async ({ locals, request }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'kleiderretouren:erfassen');
  if (zugriff) return zugriff;
  const eingabe = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!eingabe || Array.isArray(eingabe) || !idGueltig(eingabe.verkaufId) ||
      !Number.isSafeInteger(eingabe.positionsIndex) || (eingabe.positionsIndex as number) < 0 ||
      !Number.isSafeInteger(eingabe.menge) || (eingabe.menge as number) < 1 ||
      (eingabe.menge as number) > 10000 ||
      typeof eingabe.grund !== 'string' || !['falsche_groesse', 'gefaellt_nicht', 'defekt', 'sonstiges'].includes(eingabe.grund) ||
      typeof eingabe.wiederverkaufbar !== 'boolean' ||
      typeof eingabe.bemerkung !== 'string' || eingabe.bemerkung.length > 1000 ||
      typeof eingabe.datum !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(eingabe.datum)) {
    return json({ fehler: 'Ungültige Retourendaten.' }, { status: 400 });
  }
  const datum = new Date(eingabe.datum + 'T12:00:00Z');
  if (Number.isNaN(datum.getTime()) || datum.toISOString().slice(0, 10) !== eingabe.datum) {
    return json({ fehler: 'Ungültiges Retourendatum.' }, { status: 400 });
  }
  const vereinId = locals.benutzer!.vereinId;
  const grund = eingabe.grund as string;
  const wiederverkaufbar = eingabe.wiederverkaufbar as boolean;
  const bemerkung = (eingabe.bemerkung as string).trim();
  const verkaufId = new ObjectId(eingabe.verkaufId as string);
  const index = eingabe.positionsIndex as number;
  const menge = eingabe.menge as number;
  const session = client.startSession();
  try {
    const ergebnis = await session.withTransaction(async () => {
      const verkaeufe = db.collection('vereinskleider_verkaeufe');
      const rechnungen = db.collection('vereinskleider_rechnungen');
      const verkauf = await verkaeufe.findOne({ _id: verkaufId, vereinId }, { session });
      if (!verkauf) throw new Retourenfehler('Verkauf nicht gefunden.', 404);
      if (verkauf.status === 'storniert') throw new Retourenfehler('Dieser Verkauf wurde vollständig storniert.');
      const rabattiert = (verkauf.rabattTotal ?? 0) !== 0 || (verkauf.zusaetzlicherRabatt ?? 0) !== 0;
      // Andere Positionen dürfen retourniert werden, sofern sämtliche
      // Erstbezugsansprüche eindeutig einer anderen Position zugeordnet sind.
      const ansprueche = verkauf.erstbezugsIds ?? [];
      const zuordnungen = verkauf.erstbezugsPositionen;
      const erstbezugUnbetroffen = Array.isArray(ansprueche) && (
        ansprueche.length === 0 || (
          Array.isArray(zuordnungen) && zuordnungen.length === ansprueche.length &&
          new Set(ansprueche).size === ansprueche.length &&
          ansprueche.every((id: unknown) => typeof id === 'string' &&
            zuordnungen.filter(z => z?.anspruch === id).length === 1) &&
          zuordnungen.every(z => z && Number.isSafeInteger(z.positionsIndex) &&
            z.positionsIndex >= 0 && z.positionsIndex !== index &&
            (verkauf.positionen?.[z.positionsIndex]?.menge ?? 0) > 0 &&
            typeof z.rabattId === 'string' &&
            typeof z.rabattBetrag === 'number' && Number.isFinite(z.rabattBetrag) &&
            z.rabattBetrag > 0 &&
            verkauf.positionsRabatte?.[z.positionsIndex]?.regelDetails?.some(
              (d: { rabattId?: string; rabattRappen?: number }) =>
                d.rabattId === z.rabattId && d.rabattRappen === rappen(z.rabattBetrag)))
        ));
      const ziel = verkauf.positionen?.[index];
      const anspruch = Array.isArray(zuordnungen) && zuordnungen.length === 1 ? zuordnungen[0] : null;
      const kostenloserErstbezug = Boolean(wiederverkaufbar && menge === 1 &&
        ziel?.menge === 1 && !(ziel.storniertMenge ?? 0) &&
        idGueltig(verkauf.mitgliedId) && Array.isArray(ansprueche) && ansprueche.length === 1 &&
        anspruch && anspruch.anspruch === ansprueche[0] && typeof anspruch.anspruch === 'string' &&
        anspruch.positionsIndex === index && typeof anspruch.rabattId === 'string' &&
        anspruch.rabattBetrag === ziel.einzelpreis &&
        verkauf.positionsRabatte?.[index]?.regelRabattRappen === rappen(ziel.einzelpreis) &&
        verkauf.positionsRabatte?.[index]?.manuellerRabattRappen === 0 &&
        verkauf.positionsRabatte?.[index]?.regelDetails?.some(
          (d: { rabattId?: string; rabattRappen?: number }) =>
            d.rabattId === anspruch.rabattId && d.rabattRappen === rappen(ziel.einzelpreis)));
      const rabattZuordenbar = rabattiert && Array.isArray(verkauf.positionsRabatte) &&
        (erstbezugUnbetroffen || kostenloserErstbezug);
      let einzelpreisRappen: number;
      try {
        ({ einzelpreisRappen } = pruefeRetourenmenge({
          positionen: verkauf.positionen, uebergaben: verkauf.uebergaben,
          retouren: verkauf.retouren, rabatte: rabattZuordenbar ? [] : verkauf.rabatte,
          rabattTotal: rabattZuordenbar ? 0 : verkauf.rabattTotal,
          zusaetzlicherRabatt: rabattZuordenbar ? 0 : verkauf.zusaetzlicherRabatt
        }, index, menge));
      } catch (e) {
        throw new Retourenfehler(e instanceof Error ? e.message : 'Retourenmenge ungültig.');
      }
      const p = verkauf.positionen[index];
      if (!idGueltig(p.artikelId) || (p.groesseId !== null && !idGueltig(p.groesseId))) {
        throw new Retourenfehler('Artikel- oder Grössen-ID ungültig.');
      }
      let betrag = einzelpreisRappen * menge;
      if (betrag <= 0 || !Number.isSafeInteger(betrag)) {
        throw new Retourenfehler('Retourenbetrag muss positiv und eindeutig sein.');
      }
      // Bei mehreren Teilrechnungen muss die betroffene Position eindeutig
      // genau einer Tranche zugeordnet sein.
      const belege = await rechnungen.find({
        vereinId, verkaufId: verkaufId.toString()
      }, { session }).toArray();
      const trancheIds = Array.isArray(verkauf.trancheRechnungIds) ? verkauf.trancheRechnungIds : [];
      if (trancheIds.length > 0 && (belege.length !== trancheIds.length ||
          belege.some((b) => !trancheIds.includes(b._id.toString())) ||
          verkauf.rechnungId)) {
        throw new Retourenfehler('Teilrechnungen sind nicht vollständig oder nicht eindeutig zugeordnet.');
      }
      if (belege.length === 0) {
        throw new Retourenfehler('Keine Rechnung vorhanden. Beleglose Retouren benötigen eine separate Finanzkorrektur.');
      }
      const passende = belege.flatMap((beleg) => (Array.isArray(beleg.positionen) ? beleg.positionen : [])
        .filter((bp: { positionsIndex?: number; artikelId?: string; groesseId?: string | null }) =>
          trancheIds.length > 0 ? bp.positionsIndex === index :
          bp.positionsIndex === index ||
          (bp.artikelId === p.artikelId && bp.groesseId === p.groesseId))
        .map((bp: { positionsIndex?: number; artikelId?: string; groesseId?: string | null; menge?: number; einzelpreis?: number; storniertMenge?: number }) => ({ beleg, bp })));
      if (passende.length !== 1) {
        throw new Retourenfehler('Rechnungsposition ist nicht eindeutig zugeordnet.');
      }
      const { beleg: rechnung, bp } = passende[0];
      if (bp.artikelId !== p.artikelId || bp.groesseId !== p.groesseId ||
          (bp.positionsIndex !== undefined && bp.positionsIndex !== index)) {
        throw new Retourenfehler('Rechnungsposition stimmt nicht mit dem Artikel oder der Grösse überein.');
      }
      const bisherRetourniert = (Array.isArray(verkauf.retouren) ? verkauf.retouren : [])
        .filter((r: { positionsIndex?: number; rechnungId?: string }) =>
          r.positionsIndex === index && (!r.rechnungId || r.rechnungId === rechnung._id.toString()))
        .reduce((summe: number, r: { menge?: number }) => summe + (r.menge ?? 0), 0);
      if (typeof bp.menge !== 'number' || !Number.isSafeInteger(bp.menge) ||
          bp.menge < menge + bisherRetourniert ||
          typeof bp.einzelpreis !== 'number' || !Number.isFinite(bp.einzelpreis) ||
          rappen(bp.einzelpreis) !== einzelpreisRappen) {
        throw new Retourenfehler('Rechnungsmenge oder Preis stimmt nicht mit der Retoure überein.');
      }
      if ((rechnung.rabattTotal ?? 0) !== 0 ||
          (rechnung.zusaetzlicherRabatt ?? 0) !== 0 || (rechnung.rabatte ?? []).length > 0) {
        // Eine vor der Tranche erfolgte Stornierung ist bereits in deren
        // Menge und Rabatt enthalten. Nachträgliche Stornos bleiben gesperrt.
        const stornoVorVerrechnung = rechnung.rechnungstranche === true &&
          trancheIds.includes(rechnung._id.toString()) &&
          Number.isSafeInteger(p.storniertMenge ?? 0) &&
          (p.storniertMenge ?? 0) >= 0 &&
          (bp.storniertMenge ?? 0) === (p.storniertMenge ?? 0) &&
          bp.menge === p.menge &&
          verkauf.rabattUrsprungsbasis?.[index]?.ursprungsMenge === p.menge + (p.storniertMenge ?? 0);
        if (!rabattZuordenbar || (!stornoVorVerrechnung && (
            (p.storniertMenge ?? 0) !== 0 ||
            (rechnung.positionen ?? []).some((q: { storniertMenge?: number }) => (q.storniertMenge ?? 0) !== 0))) ||
            (verkauf.retouren ?? []).some((r: { positionsIndex?: number; rechnungId?: string }) =>
              r.positionsIndex === index && r.rechnungId !== rechnung._id.toString())) {
          throw new Retourenfehler('Rabattierte Retoure ist nicht eindeutig zuordenbar.');
        }
        try {
          const korrektur = berechneRabattretoure({
            positionen: rechnung.positionen,
            positionsRabatte: rechnung.positionsRabatte,
            rabattTotal: rechnung.rabattTotal,
            zusaetzlicherRabatt: rechnung.zusaetzlicherRabatt,
            rabatte: rechnung.rabatte,
            gesamtbetrag: rechnung.gesamtbetrag
          }, rechnung.positionen.indexOf(bp), bisherRetourniert, menge);
          betrag = korrektur.nettoKorrekturRappen;
        } catch (e) {
          throw new Retourenfehler(e instanceof Error ? e.message : 'Ungültige Rabattbasis.');
        }
        if (betrag < 0 || (betrag === 0 && !kostenloserErstbezug && !erstbezugUnbetroffen)) throw new Retourenfehler('Kostenlose Retoure ist nicht eindeutig zuordenbar.');
      }
      if (kostenloserErstbezug && betrag !== 0) throw new Retourenfehler('Erstbezugsrechnung ist nicht kostenlos.');
      const gesamt = rappen(rechnung.gesamtbetrag);
      const bezahlt = rappen(rechnung.bezahltBetrag ?? 0);
      const gutgeschrieben = rappen(rechnung.gutgeschriebenBetrag ?? 0);
      const gutschriften = db.collection('vereinskleider_gutschriften');
      const bestehendeGutschriften = await gutschriften.find({
        vereinId, rechnungId: rechnung._id.toString()
      }, { session }).toArray();
      if (bestehendeGutschriften.some(g => !Number.isSafeInteger(rappen(g.betrag)) ||
          rappen(g.betrag) < 0 || !Number.isSafeInteger(rappen(g.rueckerstattetBetrag ?? 0)) ||
          rappen(g.rueckerstattetBetrag ?? 0) < 0 || rappen(g.rueckerstattetBetrag ?? 0) > rappen(g.betrag))) {
        throw new Retourenfehler('Ungültige bestehende Gutschrift.');
      }
      if (verkauf.hatNachtraeglicheRabattkorrektur === true) {
        // Stornierungen verändern die Mengenbasis; diese Kombination bleibt
        // bis zur gemeinsamen Stornierungsintegration ausdrücklich gesperrt.
        if ((p.storniertMenge ?? 0) !== 0) throw new Retourenfehler('Retoure nach Rabattkorrektur und Stornierung benötigt eine eindeutige Mengenbasis.');
        try {
          const anteil = nachtraeglicherRetourenrabatt(
            bestehendeGutschriften.map(g => ({
              typ: g.typ, positionsKorrekturen: g.positionsKorrekturen,
              bereitsKorrigierteMengen: g.bereitsKorrigierteMengen
            })), rechnung.positionen.indexOf(bp), bp.menge, bisherRetourniert, menge);
          if (anteil > betrag) throw new Error('Rabatt übersteigt den Retourenwert.');
          betrag -= anteil;
        } catch (e) {
          throw new Retourenfehler(e instanceof Error ? e.message : 'Ungültiger nachträglicher Rabatt.');
        }
      }
      const belegGutschriften = bestehendeGutschriften.reduce(
        (summe, g) => summe + rappen(g.betrag), 0);
      const bereitsAusbezahlt = bestehendeGutschriften.reduce(
        (summe, g) => summe + rappen(g.rueckerstattetBetrag ?? 0), 0);
      if (![gesamt, bezahlt, gutgeschrieben, belegGutschriften, bereitsAusbezahlt]
          .every(Number.isSafeInteger) ||
          gesamt < 0 || bezahlt < 0 || bezahlt > gesamt ||
          gutgeschrieben < 0 || gutgeschrieben !== belegGutschriften ||
          bereitsAusbezahlt < 0 || bereitsAusbezahlt > bezahlt ||
          gutgeschrieben + betrag > gesamt ||
          rappen(rechnung.rueckerstattungOffen ?? 0) !==
            Math.max(0, bezahlt - (gesamt - gutgeschrieben) - bereitsAusbezahlt)) {
        throw new Retourenfehler('Rechnung, Gutschriften und Rückerstattungen sind nicht konsistent.');
      }
      const jetzt = new Date();
      if (betrag > 0) {
      let korrektur;
      try {
        korrektur = berechneBelegkorrektur(gesamt, bezahlt, gutgeschrieben, betrag, bereitsAusbezahlt);
      } catch {
        throw new Retourenfehler('Ungültige Belegkorrektur.');
      }
      const rechnungUpdate = await rechnungen.updateOne({
        _id: rechnung._id, vereinId,
        bezahltBetrag: rechnung.bezahltBetrag,
        gutgeschriebenBetrag: rechnung.gutgeschriebenBetrag === undefined
          ? { $exists: false } : rechnung.gutgeschriebenBetrag
      }, { $set: {
        gutgeschriebenBetrag: korrektur.gutgeschriebenRappen / 100,
        rueckerstattungOffen: korrektur.rueckerstattungOffenRappen / 100,
        status: korrektur.status, aktualisiertAm: jetzt
      } }, { session });
      if (rechnungUpdate.modifiedCount !== 1) throw new Retourenfehler('Rechnung wurde geändert.');
      }
      if (wiederverkaufbar) {
        const artikelUpdate = await db.collection('artikel').updateOne({
          _id: new ObjectId(p.artikelId), vereinId, ...sichererBestandsfilter(0, Number.MAX_SAFE_INTEGER - menge)
        }, { $inc: { menge }, $set: { aktualisiertAm: jetzt } }, { session });
        if (artikelUpdate.modifiedCount !== 1) throw new Retourenfehler('Artikelbestand konnte nicht erhöht werden.');
        if (p.groesseId !== null) {
          const varianteUpdate = await db.collection('artikelvarianten').updateOne({
            artikelId: p.artikelId, groesseId: p.groesseId, vereinId, aktiv: { $ne: false },
             ...sichererBestandsfilter(0, Number.MAX_SAFE_INTEGER - menge)
          }, { $inc: { menge } }, { session });
          if (varianteUpdate.modifiedCount !== 1) throw new Retourenfehler('Grössenbestand konnte nicht erhöht werden.');
        }
      }
      const retourId = new ObjectId();
      const retoure = {
        _id: retourId.toString(), positionsIndex: index, artikelId: p.artikelId,
        groesseId: p.groesseId, menge, betrag: betrag / 100,
        grund, wiederverkaufbar,
        bemerkung, datum, erfasstAm: jetzt,
        erfasstVon: locals.benutzer!.id,
        rechnungId: rechnung._id.toString(),
        ...(kostenloserErstbezug ? { erstbezugsFreigaben: [anspruch] } : {})
      };
      // Optimistischer Konkurrenzschutz: Der gesamte zuvor gelesene
      // Retourenstand muss unverändert sein. Ein zweiter gleichzeitiger
      // Vorgang darf nicht auf einer veralteten Menge aufbauen.
      const bisherigeRetouren = Array.isArray(verkauf.retouren) ? verkauf.retouren : [];
      const verkaufUpdate = await verkaeufe.updateOne({
        _id: verkaufId, vereinId, status: { $ne: 'storniert' },
        retouren: verkauf.retouren === undefined
          ? { $exists: false } : verkauf.retouren,
        aktualisiertAm: verkauf.aktualisiertAm === undefined
          ? { $exists: false } : verkauf.aktualisiertAm
      }, { $set: {
        retouren: [...bisherigeRetouren, retoure],
        aktualisiertAm: jetzt
      } }, { session });
      if (verkaufUpdate.modifiedCount !== 1) throw new Retourenfehler('Verkauf wurde zwischenzeitlich geändert.');
      if (kostenloserErstbezug) {
        const freigabe = await db.collection<{ vereinId: string; erstbezugsRabattIds?: string[] }>('clubdesk_mitglieder').updateOne(
          { _id: new ObjectId(verkauf.mitgliedId), vereinId, erstbezugsRabattIds: anspruch.anspruch },
          { $pullAll: { erstbezugsRabattIds: [anspruch.anspruch] } }, { session });
        if (freigabe.modifiedCount !== 1) throw new Retourenfehler('Erstbezugsanspruch konnte nicht freigegeben werden.');
      }
      const gutschriftId = betrag === 0 ? null : new ObjectId();
      if (gutschriftId) {
      await db.collection('vereinskleider_gutschriften').insertOne({
        ...(rechnung.aussteller ? { aussteller: rechnung.aussteller } : {}),
        _id: gutschriftId, vereinId, verkaufId: verkaufId.toString(),
        rechnungId: rechnung._id.toString(), rechnungsnummer: rechnung.rechnungsnummer,
        gutschriftnummer: `GS-${gutschriftId.toString().slice(-12).toUpperCase()}`,
        positionsIndex: index, artikelId: p.artikelId, groesseId: p.groesseId,
        artikelname: p.artikelname ?? '', menge, einzelpreis: p.einzelpreis,
        ...(einzelpreisRappen * menge !== betrag ? { rabattBetrag: (einzelpreisRappen * menge - betrag) / 100 } : {}),
        betrag: betrag / 100, grund: `Retoure: ${grund}`,
        retourId: retourId.toString(), erstelltAm: jetzt, status: 'erstellt',
        pdfStatus: 'ausstehend', clubdeskExportStatus: 'nicht_exportiert'
      }, { session });
      }
      if (eingabe.wiederverkaufbar) {
        await protokolliereLagerbewegung({
          vereinId, artikelId: p.artikelId, groesseId: p.groesseId,
          art: 'rueckgabe', mengeDelta: menge, benutzerId: locals.benutzer!.id,
          referenzId: retourId.toString(), referenzTyp: 'vereinskleider-retoure'
        }, session);
      }
      return { retourId: retourId.toString(), gutschriftId: gutschriftId?.toString() ?? null, betrag: betrag / 100 };
    });
    return json({ erfolg: true, ...ergebnis }, { status: 201 });
  } catch (e) {
    if (e instanceof Retourenfehler) return json({ fehler: e.message }, { status: e.status });
    console.error('Retoure erfassen:', e instanceof Error ? e.name : 'Unbekannter Fehler');
    return json({ fehler: 'Retoure konnte nicht gespeichert werden.' }, { status: 500 });
  } finally {
    await session.endSession();
  }
};
