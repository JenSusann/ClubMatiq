import type { ClientSession } from 'mongodb';
import { db } from './mongodb';

type Position = {
  artikelId?: string;
  groesseId?: string | null;
  verkaufsart?: string;
  menge?: number;
  uebergebenMenge?: number;
  reserviertMenge?: number;
};
export class Reservierungsfehler extends Error {}
export function reservierungsschluessel(artikelId: string, groesseId: string | null) {
  return `${artikelId.toLowerCase()}:${groesseId?.toLowerCase() ?? ''}`;
}

/** Reservierungen im selben Transaktions-Snapshot wie die Lagerbuchung lesen. */
export async function ladeKleiderreservierungen(
  vereinId: string, session: ClientSession, schluessel: ReadonlySet<string>
): Promise<Map<string, number>> {
  const summen = new Map<string, number>();
  if (!schluessel.size) return summen;
  const vorgaenge = await db.collection<{ positionen?: Position[] }>('vereinskleider_verkaeufe').find(
    { vereinId, 'positionen.verkaufsart': 'bestellung' },
    { session, projection: { _id: 0, 'positionen.artikelId': 1, 'positionen.groesseId': 1,
      'positionen.verkaufsart': 1, 'positionen.menge': 1,
      'positionen.uebergebenMenge': 1, 'positionen.reserviertMenge': 1 } }
  ).toArray();
  for (const vorgang of vorgaenge) {
    if (!Array.isArray(vorgang.positionen)) throw new Reservierungsfehler('Bestehende Reservierungen sind inkonsistent.');
    for (const p of vorgang.positionen) {
      if (!p || p.verkaufsart !== 'bestellung' || typeof p.artikelId !== 'string' ||
          (p.groesseId != null && typeof p.groesseId !== 'string')) continue;
      const key = reservierungsschluessel(p.artikelId, p.groesseId ?? null);
      if (!schluessel.has(key)) continue;
      const menge = p.menge;
      const uebergeben = p.uebergebenMenge ?? 0;
      const reserviert = p.reserviertMenge ?? 0;
      if (menge === 0 && uebergeben === 0 && reserviert === 0) continue;
      if (typeof menge !== 'number' || !Number.isSafeInteger(menge) || menge < 1 ||
          !Number.isSafeInteger(uebergeben) || uebergeben < 0 || uebergeben > menge ||
          !Number.isSafeInteger(reserviert) || reserviert < 0 || reserviert > menge - uebergeben) {
        throw new Reservierungsfehler('Bestehende Reservierungen sind inkonsistent.');
      }
      const summe = (summen.get(key) ?? 0) + reserviert;
      if (!Number.isSafeInteger(summe)) throw new Reservierungsfehler('Reservierungssumme ist ungültig.');
      summen.set(key, summe);
    }
  }
  return summen;
}
