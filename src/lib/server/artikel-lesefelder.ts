import type { Document } from 'mongodb';

// Gemeinsame Allowlist für die Artikel-Lese-APIs. Keine unbekannten DB-Felder übertragen.
export function artikelLesefelder(werteSichtbar: boolean) {
  return {
    _id: 1, vereinId: 1, name: 1, kategorieId: 1, lagerortId: 1, lieferantId: 1,
    menge: 1, mindestbestand: 1, beschreibung: 1, hatGroessen: 1, istVereinskleidung: 1,
    erstelltAm: 1, aktualisiertAm: 1, archiviert: 1, archiviertAm: 1,
    archiviertVon: 1, archiviertVonName: 1,
    ...(werteSichtbar ? { einzelwert: 1 } : {})
  };
}

export function artikelLeseantwort(artikel: Document, werteSichtbar: boolean) {
  return {
    ...Object.fromEntries(Object.keys(artikelLesefelder(werteSichtbar))
      .map(feld => [feld, artikel[feld]])),
    _id: String(artikel._id)
  };
}
