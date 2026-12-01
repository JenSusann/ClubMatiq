/**
 * Berechnet die kumulative Korrektur eines gleichmässig verteilten Rabatts.
 * Mengenbegrenzte Regeln und Erstbezugsansprüche benötigen separate Stückzuordnungen.
 */
export function berechneAnteiligStorno(
  einzelpreisRappen: number,
  ursprungsMenge: number,
  ursprungsRabattRappen: number,
  bisherStorniert: number,
  menge: number
) {
  const werte = [einzelpreisRappen, ursprungsMenge, ursprungsRabattRappen, bisherStorniert, menge];
  if (!werte.every(w => Number.isSafeInteger(w) && w >= 0) ||
      ursprungsMenge < 1 || menge < 1 || menge > ursprungsMenge - bisherStorniert) {
    throw new Error('Ungültige Stornierungswerte.');
  }
  const brutto = einzelpreisRappen * ursprungsMenge;
  if (!Number.isSafeInteger(brutto) || ursprungsRabattRappen > brutto) {
    throw new Error('Ungültiger ursprünglicher Rabatt.');
  }
  const anteil = (m: number) => Number(
    (2n * BigInt(ursprungsRabattRappen) * BigInt(m) + BigInt(ursprungsMenge)) /
    (2n * BigInt(ursprungsMenge))
  );
  const rabattKorrekturRappen = anteil(bisherStorniert + menge) - anteil(bisherStorniert);
  const bruttoKorrekturRappen = einzelpreisRappen * menge;
  return {
    bruttoKorrekturRappen,
    rabattKorrekturRappen,
    nettoKorrekturRappen: bruttoKorrekturRappen - rabattKorrekturRappen,
    restRabattRappen: ursprungsRabattRappen - anteil(bisherStorniert + menge)
  };
}
