import { json } from '@sveltejs/kit';
import { ObjectId } from 'mongodb';
import { client, db } from '../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../lib/server/berechtigungen';
import { berechneZahlungsstand } from '../../../../lib/server/vereinskleider-teilzahlungen';
import type { RequestHandler } from './$types';

const idGueltig = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{24}$/i.test(v);
const betragGueltig = (v: unknown): v is number => typeof v === 'number' &&
  Number.isFinite(v) && v >= 0 && Number.isSafeInteger(Math.round(v * 100)) && Math.abs(v * 100 - Math.round(v * 100)) < 0.000001;

class Preisfehler extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

// Nur bekannte Fachfehler der Zahlungsberechnung sind für die API bestimmt.
function pruefeZahlungsstand(...args: Parameters<typeof berechneZahlungsstand>) {
  try {
    return berechneZahlungsstand(...args);
  } catch (error) {
    if (error instanceof Error && [
      'Ungültiger Geldbetrag.',
      'Ungültige Menge.',
      'Ungültiger Geldbetrag für Rabatt.',
      'Offene Preise dürfen keinen Rabatt enthalten.',
      'Offene Preise dürfen keinen Betrag enthalten.',
      'Ein fälliger Preis fehlt.',
      'Betrag ausserhalb des zulässigen Bereichs.',
      'Ungültiger Geldbetrag für Rabatt oder Preis.',
      'Zahlungen übersteigen fällige Beträge.'
    ].includes(error.message)) {
      throw new Preisfehler(error.message);
    }
    throw error;
  }
}

type Position = {
  artikelId: string;
  groesseId: string | null;
  menge: number;
  einzelpreis: number | null;
  positionsbetrag: number;
  preisOffen?: boolean;
  verkaufsart: 'direkt' | 'bestellung';
  storniertMenge?: number;
  uebergebenMenge?: number;
};
type Zahlung = { betrag: number; datum: Date; zahlungsart: string };

export const POST: RequestHandler = async ({ locals, request }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'kleiderbestellungen:preisfestlegung');
  if (zugriff) return zugriff;
  const eingabe = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!eingabe || Array.isArray(eingabe) || !idGueltig(eingabe.verkaufId) ||
      !Number.isSafeInteger(eingabe.positionsIndex) || (eingabe.positionsIndex as number) < 0 ||
      !betragGueltig(eingabe.einzelpreis) ||
      (eingabe.zahlung !== undefined && (
        !eingabe.zahlung || typeof eingabe.zahlung !== 'object' ||
        Array.isArray(eingabe.zahlung) ||
        !betragGueltig((eingabe.zahlung as Record<string, unknown>).betrag) ||
        !['twint', 'bar'].includes((eingabe.zahlung as Record<string, unknown>).zahlungsart as string)
      ))) {
    return json({ fehler: 'Ungültige Preisfestlegung oder Zahlung.' }, { status: 400 });
  }
  if (eingabe.zahlung !== undefined) {
    const zahlungszugriff = pruefeBerechtigung(locals.benutzer, 'finanzen:zahlung_erfassen');
    if (zahlungszugriff) return zahlungszugriff;
  }
  const verkaufId = eingabe.verkaufId as string;
  const index = eingabe.positionsIndex as number;
  const einzelpreis = eingabe.einzelpreis as number;
  const neueZahlung = eingabe.zahlung as { betrag: number; zahlungsart: 'twint' | 'bar' } | undefined;
  if (neueZahlung && Math.round(neueZahlung.betrag * 100) <= 0) {
    return json({ fehler: 'Die Zahlung muss grösser als CHF 0 sein.' }, { status: 400 });
  }

  const vereinId = locals.benutzer!.vereinId;
  const session = client.startSession();
  try {
    const ergebnis = await session.withTransaction(async () => {
      const collection = db.collection('vereinskleider_verkaeufe');
      const _id = new ObjectId(verkaufId);
      const verkauf = await collection.findOne({ _id, vereinId }, { session });
      if (!verkauf) throw new Preisfehler('Bestellung nicht gefunden.', 404);
      if (verkauf.rechnungId) {
        throw new Preisfehler('Für diese Bestellung existiert bereits eine vollständige Rechnung.', 409);
      }
      // Teilrechnungen betreffen nur bereits bepreiste Positionen. Eine später
      // bepreiste Position darf ergänzt werden, ohne alte Rechnungen zu ändern.
      // Neue Zahlungseingänge nach einer Teilrechnung müssen dagegen über die
      // Rechnungsverwaltung zugeordnet werden.
      if (Array.isArray(verkauf.trancheRechnungIds) && verkauf.trancheRechnungIds.length > 0 && neueZahlung) {
        throw new Preisfehler('Bei bestehenden Teilrechnungen bitte den Preis ohne gleichzeitige Zahlung festlegen. Zahlungseingänge müssen einer Rechnung zugeordnet werden.', 409);
      }
      if (!Array.isArray(verkauf.positionen) || index >= verkauf.positionen.length) {
        throw new Preisfehler('Bestellposition nicht gefunden.', 404);
      }
      if (verkauf.status === 'storniert') throw new Preisfehler('Stornierte Bestellungen können nicht geändert werden.', 409);
      const positionen = verkauf.positionen.map((p) => ({ ...p })) as Position[];
      const ziel = positionen[index];
      if (ziel.verkaufsart !== 'bestellung' || ziel.preisOffen !== true || ziel.einzelpreis !== null ||
          !Number.isSafeInteger(ziel.menge) || ziel.menge <= 0) {
        throw new Preisfehler('Diese Position hat keinen offenen Preis mehr.', 409);
      }
      const basis = verkauf.rabattUrsprungsbasis;
      const z = verkauf.positionsRabatte?.[index];
      const b = Array.isArray(basis) ? basis[index] : undefined;
      const teilStornoErlaubt = b?.bruttoRappen === null && z?.bruttoRappen === null &&
        b.manuellerRabattRappen === 0 && b.regelRabattRappen === 0 &&
        z.manuellerRabattRappen === 0 && z.regelRabattRappen === 0 &&
        Number.isSafeInteger(ziel.storniertMenge ?? 0) && (ziel.storniertMenge ?? 0) >= 0 &&
        b.ursprungsMenge === ziel.menge + (ziel.storniertMenge ?? 0);
      if ((ziel.storniertMenge && !teilStornoErlaubt) || ziel.uebergebenMenge) {
        throw new Preisfehler('Bereits stornierte oder übergebene Positionen können nicht nachträglich bepreist werden.', 409);
      }
      const positionsbetragRappen = Math.round(einzelpreis * 100) * ziel.menge;
      if (!Number.isSafeInteger(positionsbetragRappen)) {
        throw new Preisfehler('Betrag ausserhalb des zulässigen Bereichs.', 409);
      }
      ziel.einzelpreis = einzelpreis;
      ziel.preisOffen = false;
      ziel.positionsbetrag = positionsbetragRappen / 100;

      const bisherigeZahlungen = (verkauf.zahlungen ?? []) as Zahlung[];
      if (!Array.isArray(bisherigeZahlungen) || !bisherigeZahlungen.every((z) =>
        z && betragGueltig(z.betrag) && z.betrag > 0 && ['twint', 'bar', 'rechnung'].includes(z.zahlungsart))) {
        throw new Preisfehler('Die bisherigen Zahlungen sind ungültig.', 409);
      }
      const jetzt = new Date();
      const zahlungen = neueZahlung
        ? [...bisherigeZahlungen, { betrag: neueZahlung.betrag, zahlungsart: neueZahlung.zahlungsart, datum: jetzt }]
        : bisherigeZahlungen;
      const rabattTotal = Number(verkauf.rabattTotal ?? 0);
      const zuordnung = verkauf.positionsRabatte;
      const rabattRappen = positionen.map(() => 0);
      if (rabattTotal !== 0) {
        if (!Array.isArray(zuordnung) || zuordnung.length !== positionen.length ||
            !Number.isSafeInteger(Math.round(rabattTotal * 100)) || rabattTotal < 0) {
          throw new Preisfehler('Preisfestlegung bei rabattierten Bestellungen ohne gültige Rabattzuordnung ist nicht möglich.', 409);
        }
        for (const [i, p] of positionen.entries()) {
          const z = zuordnung[i];
          if (!z || !Number.isSafeInteger(z.regelRabattRappen) || z.regelRabattRappen < 0 ||
              !Number.isSafeInteger(z.manuellerRabattRappen) || z.manuellerRabattRappen < 0 ||
              (z.bruttoRappen !== null && z.bruttoRappen !== Math.round(p.positionsbetrag * 100))) {
            throw new Preisfehler('Ungültige Rabattzuordnung.', 409);
          }
          const rabatt = z.regelRabattRappen + z.manuellerRabattRappen;
          if (!Number.isSafeInteger(rabatt) || rabatt > (z.bruttoRappen ?? 0) ||
              (z.bruttoRappen !== null && (p.preisOffen || i === index))) {
            throw new Preisfehler('Ungültige Rabattzuordnung.', 409);
          }
          rabattRappen[i] = rabatt;
        }
        if (rabattRappen.reduce((s, n) => s + n, 0) !== Math.round(rabattTotal * 100)) {
          throw new Preisfehler('Rabattzuordnung stimmt nicht mit dem Gesamtrabatt überein.', 409);
        }
      }
      const zahlungsPositionen = positionen.map((p, i) => ({
        rabattRappen: rabattRappen[i], artikelId: p.artikelId, groesseId: p.groesseId, menge: p.menge,
        einzelpreis: p.einzelpreis, preisOffen: p.preisOffen === true
      }));
      if (Array.isArray(basis)) {
        for (const [i, p] of positionen.entries()) {
          if (p.menge === 0 && (!Number.isSafeInteger(p.storniertMenge) ||
              (p.storniertMenge ?? 0) <= 0 || p.positionsbetrag !== 0 || rabattRappen[i] !== 0)) {
            throw new Preisfehler('Ungültige stornierte Position.', 409);
          }
        }
      }
      const stand = pruefeZahlungsstand(Array.isArray(basis)
        ? zahlungsPositionen.filter(p => p.menge !== 0)
        : zahlungsPositionen, zahlungen);

      const zwischentotalRappen = Math.round(stand.faellig * 100) + Math.round(rabattTotal * 100);
      if (!Number.isSafeInteger(zwischentotalRappen)) {
        throw new Preisfehler('Betrag ausserhalb des zulässigen Bereichs.', 409);
      }
      const offen = stand.offenePreispositionen > 0;
      const zahlungsstatus = offen
        ? stand.bezahlt > 0 ? 'teilweise_bezahlt' : 'preis_offen'
        : stand.status;
      const aktualisiert = await collection.updateOne(
        { _id, vereinId, rechnungId: { $exists: false },
          [`positionen.${index}.preisOffen`]: true,
          [`positionen.${index}.einzelpreis`]: null,
          aktualisiertAm: verkauf.aktualisiertAm },
        { $set: {
          positionen, zwischentotal: zwischentotalRappen / 100, endbetrag: stand.faellig,
          bezahltBetrag: stand.bezahlt, zahlungen, zahlungsstatus,
          preisOffen: offen, offenePreispositionen: stand.offenePreispositionen,
          restbetragBekannt: stand.restbetrag, aktualisiertAm: jetzt
        } }, { session }
      );
      if (aktualisiert.modifiedCount !== 1) {
        throw new Preisfehler('Diese Position wurde zwischenzeitlich geändert. Bitte neu laden.', 409);
      }
      return { verkaufId, positionsIndex: index, einzelpreis, ...stand, zahlungsstatus };
    });
    return json({ erfolg: true, ergebnis });
  } catch (error) {
    if (error instanceof Preisfehler) return json({ fehler: error.message }, { status: error.status });
    console.error('Preisfestlegung fehlgeschlagen.');
    return json({ fehler: 'Preisfestlegung konnte nicht gespeichert werden.' }, { status: 500 });
  } finally {
    await session.endSession();
  }
};
