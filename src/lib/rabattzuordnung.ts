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
export type PositionsRabatt = {
  bruttoRappen: number | null;
  regelRabattRappen: number;
  manuellerRabattRappen: number;
};

/** Bereits zugeordnete Regelrabatte haben Vorrang vor manuellen Rabatten. */
export function erstellePositionsRabatte(
  brutto: readonly (number | null)[],
  regelRabatte: readonly number[],
  manuellerRabatt: number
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
  const manuell = verteileManuellenRabatt(rest, manuellerRabatt);
  return brutto.map((betrag, i) => ({
    bruttoRappen: betrag,
    regelRabattRappen: regelRabatte[i],
    manuellerRabattRappen: manuell[i]
  }));
}
