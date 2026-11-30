/**
 * Verteilt einen manuellen Rabatt proportional auf die verbleibenden
 * rabattfähigen Beträge. Alle Geldwerte sind ganzzahlige Rappen.
 * Offene Preise werden durch null repräsentiert.
 */
export function verteileManuellenRabatt(
  restbetraege: readonly (number | null)[],
  rabattRappen: number
): number[] {
  if (!Number.isSafeInteger(rabattRappen) || rabattRappen < 0 ||
      restbetraege.some(b => b !== null && (!Number.isSafeInteger(b) || b < 0))) {
    throw new Error('Ungültiger Rabattbetrag.');
  }
  const total = restbetraege.reduce<number>((summe, b) => summe + (b ?? 0), 0);
  if (!Number.isSafeInteger(total) || rabattRappen > total) {
    throw new Error('Der Rabatt übersteigt den rabattfähigen Betrag.');
  }
  if (total === 0) return restbetraege.map(() => 0);
  // Ganzzahlige kumulative Rundung verhindert Rundungsdifferenzen.
  const basis = BigInt(total);
  let kumuliert = 0n;
  let verteilt = 0n;
  return restbetraege.map(b => {
    kumuliert += BigInt(b ?? 0);
    const ziel = (2n * BigInt(rabattRappen) * kumuliert + basis) / (2n * basis);
    const anteil = ziel - verteilt;
    verteilt = ziel;
    return Number(anteil);
  });
}

/** Unveränderliche Rabattbasis je Position zum Zeitpunkt des Verkaufs. */
export type PositionsRegelRabatt = { rabattId: string; rabattRappen: number };

export type PositionsRabatt = {
  bruttoRappen: number | null;
  regelRabattRappen: number;
  manuellerRabattRappen: number;
  regelDetails?: PositionsRegelRabatt[];
};

/** Bereits zugeordnete Regelrabatte haben Vorrang vor manuellen Rabatten. */
export function erstellePositionsRabatte(
  brutto: readonly (number | null)[],
  regelRabatte: readonly number[],
  manuellerRabatt: number,
  regelDetails?: readonly (readonly PositionsRegelRabatt[])[]
): PositionsRabatt[] {
  if (brutto.length !== regelRabatte.length) throw new Error('Ungültige Rabattzuordnung.');
  const rest = brutto.map((betrag, i) => {
    const regel = regelRabatte[i];
    if (!Number.isSafeInteger(regel) || regel < 0 ||
        (betrag === null ? regel !== 0 : !Number.isSafeInteger(betrag) || betrag < regel)) {
      throw new Error('Ungültiger Regelrabatt.');
    }
    return betrag === null ? null : betrag - regel;
  });
  if (regelDetails !== undefined) {
    if (regelDetails.length !== brutto.length) throw new Error('Ungültige Regelrabattdetails.');
    for (const [i, details] of regelDetails.entries()) {
      const ids = new Set<string>();
      let summe = 0;
      for (const detail of details) {
        if (typeof detail.rabattId !== 'string' || !detail.rabattId.trim() ||
            ids.has(detail.rabattId) || !Number.isSafeInteger(detail.rabattRappen) || detail.rabattRappen < 0) {
          throw new Error('Ungültige Regelrabattdetails.');
        }
        ids.add(detail.rabattId);
        summe += detail.rabattRappen;
      }
      if (!Number.isSafeInteger(summe) || summe !== regelRabatte[i]) throw new Error('Regelrabattdetails stimmen nicht mit der Positionssumme überein.');
    }
  }
  const manuell = verteileManuellenRabatt(rest, manuellerRabatt);
  return brutto.map((betrag, i) => ({
    bruttoRappen: betrag,
    regelRabattRappen: regelRabatte[i],
    manuellerRabattRappen: manuell[i],
    ...(regelDetails !== undefined ? { regelDetails: regelDetails[i].map(d => ({ ...d })) } : {})
  }));
}

/** Verteilt einen bereits berechneten Regelrabatt nur auf berechtigte Restbeträge.
 * Die bisherige Gesamtrabattberechnung bleibt unverändert; nicht eindeutig
 * zuordenbare Kombinationen werden abgewiesen statt auf fremde Artikel verteilt.
 */
export function verteileRegelRabatt(
  brutto: readonly (number | null)[],
  bisher: readonly number[],
  berechtigteBasis: readonly number[],
  rabattRappen: number
): number[] {
  if (brutto.length !== bisher.length || brutto.length !== berechtigteBasis.length) {
    throw new Error('Ungültige Regelrabattbasis.');
  }
  const rest = brutto.map((b, i) => {
    const alt = bisher[i], basis = berechtigteBasis[i];
    if (!Number.isSafeInteger(alt) || alt < 0 || !Number.isSafeInteger(basis) || basis < 0 ||
        (b === null ? alt !== 0 || basis !== 0 : !Number.isSafeInteger(b) || b < alt || b < basis)) {
      throw new Error('Ungültige Regelrabattbasis.');
    }
    return b === null ? null : Math.min(b - alt, basis);
  });
  const anteile = verteileManuellenRabatt(rest, rabattRappen);
  return bisher.map((b, i) => b + anteile[i]);
}
