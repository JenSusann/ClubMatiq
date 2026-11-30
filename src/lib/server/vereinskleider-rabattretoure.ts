import { berechneAnteiligStorno } from '../rabattkorrektur';

type Beleg = {
  positionen?: { menge?: number; einzelpreis?: number | null; positionsbetrag?: number }[];
  positionsRabatte?: { bruttoRappen: number | null; regelRabattRappen: number; manuellerRabattRappen: number }[];
  rabattTotal?: number;
  zusaetzlicherRabatt?: number;
  rabatte?: unknown[];
  gesamtbetrag?: number;
};

export function berechneRabattretoure(beleg: Beleg, index: number, bisher: number, menge: number) {
  const rappen = (wert: unknown) => {
    if (typeof wert !== 'number' || !Number.isSafeInteger(Math.round(wert * 100)) ||
        wert < 0 || Math.abs(wert * 100 - Math.round(wert * 100)) > 0.000001) {
      throw new Error('Ungültiger Rechnungsbetrag.');
    }
    return Math.round(wert * 100);
  };
  if (!Array.isArray(beleg.positionen) || !Array.isArray(beleg.positionsRabatte) ||
      beleg.positionen.length !== beleg.positionsRabatte.length || (beleg.rabatte?.length ?? 0) > 0) {
    throw new Error('Keine eindeutige manuelle Rabattbasis auf der Rechnung.');
  }
  let brutto = 0, rabatt = 0;
  for (const [i, p] of beleg.positionen.entries()) {
    const z = beleg.positionsRabatte[i];
    const basis = rappen(p.positionsbetrag);
    if (!z || !Number.isSafeInteger(p.menge) || p.menge! < 0 ||
        (p.menge === 0 ? basis !== 0 : rappen(p.einzelpreis) * p.menge! !== basis) ||
        (z.bruttoRappen !== null && z.bruttoRappen !== basis) ||
        z.regelRabattRappen !== 0 || !Number.isSafeInteger(z.manuellerRabattRappen) ||
        z.manuellerRabattRappen < 0 || z.manuellerRabattRappen > (z.bruttoRappen ?? 0)) {
      throw new Error('Ungültige Rabattposition auf der Rechnung.');
    }
    brutto += basis;
    rabatt += z.manuellerRabattRappen;
  }
  if (!Number.isSafeInteger(brutto) || !Number.isSafeInteger(rabatt) ||
      rabatt !== rappen(beleg.rabattTotal) || rabatt !== rappen(beleg.zusaetzlicherRabatt) ||
      brutto - rabatt !== rappen(beleg.gesamtbetrag)) {
    throw new Error('Rabattbasis stimmt nicht mit der Rechnung überein.');
  }
  const p = beleg.positionen[index];
  if (!p) throw new Error('Rechnungsposition fehlt.');
  return berechneAnteiligStorno(rappen(p.einzelpreis), p.menge!,
    beleg.positionsRabatte[index].manuellerRabattRappen, bisher, menge);
}
