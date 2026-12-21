import { createHash } from 'node:crypto';
import type { Document } from 'mongodb';

/** Bindet eine Bestandsansicht an Mandant, Artikel und sämtliche Varianten. */
export function artikelBestandsSnapshot(
  vereinId: string, artikelId: string, artikel: Document, varianten: readonly Document[]
): string {
  // Auch inaktive Varianten berücksichtigen; Reihenfolge der DB-Abfrage ist irrelevant.
  const variantenzustand = varianten.map(v =>
    JSON.stringify([String(v.groesseId), v.menge ?? 0, v.aktiv !== false])
  ).sort();

  return createHash('sha256').update(JSON.stringify([
    vereinId, artikelId, artikel.hatGroessen === true, artikel.istVereinskleidung === true,
    artikel.archiviert === true, artikel.menge ?? 0, artikel.aktualisiertAm ?? null, variantenzustand
  ])).digest('hex');
}

export function gespeicherterBestand(wert: unknown): number | null {
  // Bei Altdaten ohne Mengenfeld gilt weiterhin der bisherige Nullbestand.
  if (wert == null) return 0;
  return typeof wert === 'number' && Number.isSafeInteger(wert) && wert >= 0 ? wert : null;
}
