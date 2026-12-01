/**
 * Bestand ist der noch nicht ausgebuchte Lagerbestand.
 * Reservierte, bereits ausgebuchte Stücke decken offene Kundenbestellungen,
 * dürfen aber nicht nochmals vom Lagerbestand abgezogen werden.
 */
export function berechneBestellbedarf(daten: {
  offen: number;
  ausgebuchtReserviert: number;
  bestand: number | null;
  ausstehend: number;
  entwurf: number;
}) {
  const { offen, ausgebuchtReserviert, bestand, ausstehend, entwurf } = daten;
  for (const menge of [offen, ausgebuchtReserviert, ausstehend, entwurf, ...(bestand === null ? [] : [bestand])]) {
    if (!Number.isSafeInteger(menge) || menge < 0) throw new RangeError('Ungültige Bedarfsmenge.');
  }
  if (ausgebuchtReserviert > offen) throw new RangeError('Reservierung übersteigt offene Menge.');
  const verfuegbar = bestand === null ? 0 : Math.max(0, bestand - 1);
  const fehlmenge = Math.max(0, offen - ausgebuchtReserviert - verfuegbar);
  return {
    ...daten,
    verfuegbar,
    fehlmenge,
    nachbestellen: Math.max(0, fehlmenge - ausstehend - entwurf),
    bestandUnbekannt: bestand === null
  };
}
