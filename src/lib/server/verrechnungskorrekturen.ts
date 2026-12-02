// Geldbeträge intern ausschliesslich in ganzzahligen Rappen verarbeiten.
export function korrekturRappen(wert: unknown): number {
  if (typeof wert !== 'number' || !Number.isFinite(wert) || wert < 0) {
    throw new Error('Ungültiger Geldbetrag.');
  }
  const rappen = Math.round(wert * 100);
  if (!Number.isSafeInteger(rappen) || Math.abs(wert * 100 - rappen) >= 0.000001) {
    throw new Error('Geldbeträge müssen auf Rappen genau sein.');
  }
  return rappen;
}

export function korrekturSaldo(gesamt: number, gutschriften: number, bezahlt: number, rueckerstattet = 0) {
  const brutto = korrekturRappen(gesamt);
  const kredit = korrekturRappen(gutschriften);
  const zahlungen = korrekturRappen(bezahlt);
  const auszahlungen = korrekturRappen(rueckerstattet);
  if (kredit > brutto || auszahlungen > zahlungen) throw new Error('Inkonsistente Rechnungsbeträge.');
  const netto = brutto - kredit;
  const effektiv = zahlungen - auszahlungen;
  const status = effektiv >= netto ? 'bezahlt' : effektiv > 0 ? 'teilweise_bezahlt' : 'offen';
  return {
    nettoBetrag: netto / 100,
    offenerBetrag: Math.max(0, netto - effektiv) / 100,
    rueckerstattungOffen: Math.max(0, effektiv - netto) / 100,
    status
  };
}

export function korrekturGrund(wert: unknown): string {
  if (typeof wert !== 'string' || !wert.trim() || wert.trim().length > 1000) {
    throw new Error('Bitte eine Begründung mit höchstens 1000 Zeichen eingeben.');
  }
  return wert.trim();
}

/** Verteilt einen zusätzlichen Rabatt proportional auf verbleibende Positionswerte.
 * Rest-Rappen werden deterministisch nach grösstem Rest und Positionsindex vergeben.
 */
export function verteileKorrekturrabatt(betrag: number, restwerte: readonly number[]): number[] {
  if (!Number.isSafeInteger(betrag) || betrag <= 0 ||
      !restwerte.every(n => Number.isSafeInteger(n) && n >= 0)) {
    throw new Error('Ungültige Rabattbasis.');
  }
  const total = restwerte.reduce((s, n) => s + n, 0);
  if (!Number.isSafeInteger(total) || betrag > total) throw new Error('Rabatt übersteigt die berechtigten Positionen.');
  const basis = BigInt(total);
  const teile = restwerte.map((wert, index) => {
    const produkt = BigInt(wert) * BigInt(betrag);
    return { index, anteil: Number(produkt / basis), rest: produkt % basis };
  });
  const offen = betrag - teile.reduce((s, t) => s + t.anteil, 0);
  const sortiert = [...teile].sort((a, b) => a.rest === b.rest ? a.index - b.index : a.rest > b.rest ? -1 : 1);
  for (let i = 0; i < offen; i++) sortiert[i].anteil++;
  return teile.map(t => t.anteil);
}

/** Kumulativer Anteil einer Korrektur auf zurückgegebene Stücke.
 * Die Basis ist die zum Korrekturzeitpunkt noch vorhandene Menge.
 */
export function korrekturrabattRetoure(rabatt: number, basisMenge: number, bisher: number, menge: number): number {
  if (![rabatt, basisMenge, bisher, menge].every(n => Number.isSafeInteger(n) && n >= 0) ||
      basisMenge === 0 || menge === 0 || bisher + menge > basisMenge) {
    throw new Error('Ungültige Rabatt-Retourenbasis.');
  }
  const anteil = (m: number) => Number((2n * BigInt(rabatt) * BigInt(m) + BigInt(basisMenge)) / (2n * BigInt(basisMenge)));
  return anteil(bisher + menge) - anteil(bisher);
}

/** Berechnet den zusätzlichen Rabattanteil einer Warenkorrektur.
 * Jede Rabattbuchung besitzt ihre eigene Mengenbasis; frühere Warenkorrekturen
 * dürfen bei später gewährten Rabatten nicht erneut berücksichtigt werden.
 */
export function nachtraeglicherRetourenrabatt(
  gutschriften: readonly { typ?: unknown; positionsKorrekturen?: unknown; bereitsKorrigierteMengen?: unknown }[],
  index: number, ursprungsMenge: number, bisher: number, menge: number
): number {
  let summe = 0;
  for (const g of gutschriften) {
    if (g.typ !== 'rabattkorrektur') continue;
    if (!Array.isArray(g.positionsKorrekturen) || !Array.isArray(g.bereitsKorrigierteMengen))
      throw new Error('Rabattkorrektur ohne eindeutige Mengenbasis.');
    const rabatt = g.positionsKorrekturen[index];
    const vorher = g.bereitsKorrigierteMengen[index];
    if (!Number.isSafeInteger(rabatt) || rabatt < 0 || !Number.isSafeInteger(vorher) || vorher < 0 || vorher > bisher)
      throw new Error('Inkonsistente Rabattkorrektur.');
    if (rabatt === 0) continue;
    summe += korrekturrabattRetoure(rabatt, ursprungsMenge - vorher, bisher - vorher, menge);
  }
  if (!Number.isSafeInteger(summe)) throw new Error('Ungültiger Gesamtrabatt.');
  return summe;
}
