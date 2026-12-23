/**
 * Reservierungen bleiben bis zur Übergabe im physischen Lagerbestand.
 * Sie decken offene Kundenbestellungen und werden beim freien Bestand abgezogen.
 */
export function berechneBestellbedarf(daten: {
  offen: number;
  reserviert: number;
  bestand: number | null;
  ausstehend: number;
  entwurf: number;
}) {
  const { offen, reserviert, bestand, ausstehend, entwurf } = daten;
  for (const menge of [offen, reserviert, ausstehend, entwurf, ...(bestand === null ? [] : [bestand])]) {
    if (!Number.isSafeInteger(menge) || menge < 0) throw new RangeError('Ungültige Bedarfsmenge.');
  }
  if (!Number.isSafeInteger(ausstehend + entwurf)) throw new RangeError('Ungültige Bedarfsmenge.');
  if (reserviert > offen) throw new RangeError('Reservierung übersteigt offene Menge.');
  const verfuegbar = bestand === null ? 0 : Math.max(0, bestand - 1 - reserviert);
  const fehlmenge = Math.max(0, offen - Math.min(reserviert, Math.max(0, (bestand ?? 0) - 1)) - verfuegbar);
  return {
    ...daten,
    verfuegbar,
    fehlmenge,
    nachbestellen: Math.max(0, fehlmenge - ausstehend - entwurf),
    bestandUnbekannt: bestand === null
  };
}
