/**
 * Issue #68: Rechenbasis für mehrere Rechnungen derselben Bestellung.
 * Jede Rechnungsposition verweist auf ihren ursprünglichen Positionsindex.
 * Bereits abgerechnete Mengen dürfen nicht erneut in Rechnung gestellt werden.
 */
export type TranchePosition = {
  positionsIndex: number;
  menge: number;
  einzelpreis: number | null;
  preisOffen?: boolean;
  storniertMenge?: number;
  rabattRappen?: number;
  /** Menge und Rabatt wurden bereits durch eine Stornierung korrigiert. */
  mengeBereitsKorrigiert?: boolean;
};
export type AbgerechnetePosition = { positionsIndex: number; menge: number };
export type Rechnungstranche = {
  positionen: { positionsIndex: number; menge: number; einzelpreis: number; betrag: number; rabattRappen?: number }[];
  gesamtbetrag: number;
  offenePreispositionen: number;
};

const rappen = (betrag: number): number => {
  const wert = Math.round(betrag * 100);
  if (!Number.isFinite(betrag) || betrag < 0 || !Number.isSafeInteger(wert) ||
      Math.abs(betrag * 100 - wert) > 0.000001) {
    throw new Error('Ungültiger Rechnungsbetrag.');
  }
  return wert;
};

export function berechneNaechsteRechnungstranche(
  positionen: TranchePosition[],
  bereitsAbgerechnet: AbgerechnetePosition[]
): Rechnungstranche {
  const abgerechnet = new Map<number, number>();
  for (const eintrag of bereitsAbgerechnet) {
    if (!Number.isSafeInteger(eintrag.positionsIndex) || eintrag.positionsIndex < 0 ||
        !Number.isSafeInteger(eintrag.menge) || eintrag.menge <= 0) {
      throw new Error('Ungültige bereits abgerechnete Menge.');
    }
    abgerechnet.set(eintrag.positionsIndex,
      (abgerechnet.get(eintrag.positionsIndex) ?? 0) + eintrag.menge);
  }
  const indices = new Set<number>();
  const tranche: Rechnungstranche['positionen'] = [];
  let total = 0;
  let offenePreispositionen = 0;
  for (const p of positionen) {
    if (!Number.isSafeInteger(p.positionsIndex) || p.positionsIndex < 0 ||
        indices.has(p.positionsIndex) || !Number.isSafeInteger(p.menge) || p.menge < (p.mengeBereitsKorrigiert ? 0 : 1) ||
        !Number.isSafeInteger(p.storniertMenge ?? 0) || (p.storniertMenge ?? 0) < 0 ||
        (!p.mengeBereitsKorrigiert && (p.storniertMenge ?? 0) > p.menge)) {
      throw new Error('Ungültige Bestellposition.');
    }
    indices.add(p.positionsIndex);
    const nochVerrechenbar = p.menge - (p.mengeBereitsKorrigiert ? 0 : (p.storniertMenge ?? 0));
    const schon = abgerechnet.get(p.positionsIndex) ?? 0;
    if (schon > nochVerrechenbar) throw new Error('Bereits abgerechnete Menge übersteigt die Bestellmenge.');
    const rabatt = p.rabattRappen ?? 0;
    if (!Number.isSafeInteger(rabatt) || rabatt < 0 || (rabatt > 0 && (p.preisOffen || p.einzelpreis === null || (!p.mengeBereitsKorrigiert && p.storniertMenge) || (schon > 0 && schon !== p.menge)))) {
      throw new Error('Ungültige oder nicht eindeutig verrechenbare Rabattposition.');
    }
    const menge = nochVerrechenbar - schon;
    if (menge === 0) {
      if (p.mengeBereitsKorrigiert && p.menge === 0 && rabatt !== 0) throw new Error('Stornierte Position enthält einen Rabatt.');
      continue;
    }
    if (p.preisOffen === true || p.einzelpreis === null) {
      if (p.preisOffen !== true || p.einzelpreis !== null) throw new Error('Widersprüchlicher Preisstatus.');
      offenePreispositionen++;
      continue;
    }
    const einzelpreis = rappen(p.einzelpreis);
    const betrag = einzelpreis * menge;
    if (!Number.isSafeInteger(betrag)) throw new Error('Rechnungsbetrag zu gross.');
    if (rabatt > betrag) throw new Error('Rabatt übersteigt Rechnungsbetrag.');
    total += betrag - rabatt;
    if (!Number.isSafeInteger(total)) throw new Error('Rechnungsbetrag zu gross.');
    tranche.push({ positionsIndex: p.positionsIndex, menge, einzelpreis: einzelpreis / 100, betrag: betrag / 100, ...(rabatt > 0 ? { rabattRappen: rabatt } : {}) });
  }
  for (const index of abgerechnet.keys()) {
    if (!indices.has(index)) throw new Error('Abgerechnete Position existiert nicht.');
  }
  return { positionen: tranche, gesamtbetrag: total / 100, offenePreispositionen };
}


/** Überträgt ausschliesslich noch nicht verrechnete Preiskorrekturen auf eine neue Tranche. */
export function korrigiereRechnungstranche(
  tranche: Rechnungstranche,
  korrekturen: readonly { positionsIndex: number; korrekturRappen: number }[]
): Rechnungstranche {
  const summen = new Map<number, number>();
  for (const k of korrekturen) {
    if (!Number.isSafeInteger(k.positionsIndex) || k.positionsIndex < 0 ||
        !Number.isSafeInteger(k.korrekturRappen) || k.korrekturRappen <= 0)
      throw new Error('Ungültige offene Preiskorrektur.');
    const summe = (summen.get(k.positionsIndex) ?? 0) + k.korrekturRappen;
    if (!Number.isSafeInteger(summe)) throw new Error('Preiskorrektur zu gross.');
    summen.set(k.positionsIndex, summe);
  }
  let total = 0;
  const positionen = tranche.positionen.map(p => {
    const korrektur = summen.get(p.positionsIndex) ?? 0;
    summen.delete(p.positionsIndex);
    if (!korrektur) return { ...p };
    if (p.rabattRappen || !Number.isSafeInteger(p.menge) || p.menge <= 0 ||
        korrektur % p.menge !== 0 || korrektur > rappen(p.betrag) ||
        rappen(p.einzelpreis) * p.menge !== rappen(p.betrag))
      throw new Error('Preiskorrektur nicht eindeutig auf Rechnungsposition übertragbar.');
    total += korrektur;
    return { ...p, einzelpreis: (rappen(p.einzelpreis) - korrektur / p.menge) / 100,
      betrag: (rappen(p.betrag) - korrektur) / 100 };
  });
  if (summen.size || !Number.isSafeInteger(total) || total > rappen(tranche.gesamtbetrag))
    throw new Error('Offene Preiskorrektur nicht vollständig verrechenbar.');
  return { ...tranche, positionen, gesamtbetrag: (rappen(tranche.gesamtbetrag) - total) / 100 };
}


/** Audit entries remain part of the original sale balance after transfer. */
export function offeneTranchePreiskorrekturen(historie: readonly {
  auftragId: string; offenKorrekturRappen?: number; trancheRechnungId?: string;
  positionen?: readonly { positionsIndex: number; belegId: string | null; nettoDifferenzRappen: number }[];
}[], belegIds: readonly string[]) {
  const ids = new Set<string>();
  const positionen: { positionsIndex: number; korrekturRappen: number }[] = [];
  const auftragIds: string[] = [];
  for (const k of historie) {
    if (k.offenKorrekturRappen === undefined) continue;
    if (!k.auftragId || ids.has(k.auftragId) || !Number.isSafeInteger(k.offenKorrekturRappen) || k.offenKorrekturRappen < 0)
      throw new Error('Ungültige Preiskorrekturhistorie.');
    ids.add(k.auftragId);
    if (k.trancheRechnungId !== undefined) {
      if (!belegIds.includes(k.trancheRechnungId)) throw new Error('Preiskorrekturbeleg fehlt.');
      continue;
    }
    if (!k.offenKorrekturRappen) continue;
    const offen = k.positionen?.filter(p => p.belegId === null && p.nettoDifferenzRappen > 0) ?? [];
    if (offen.reduce((s,p) => s + p.nettoDifferenzRappen, 0) !== k.offenKorrekturRappen)
      throw new Error('Preiskorrekturpositionen stimmen nicht mit der Historie überein.');
    positionen.push(...offen.map(p => ({ positionsIndex: p.positionsIndex, korrekturRappen: p.nettoDifferenzRappen })));
    auftragIds.push(k.auftragId);
  }
  return { positionen, auftragIds };
}
