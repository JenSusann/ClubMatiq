import { berechneAnteiligStorno } from '../rabattkorrektur';

type Beleg = {
  positionen?: { menge?: number; einzelpreis?: number | null; positionsbetrag?: number }[];
  positionsRabatte?: { bruttoRappen: number | null; regelRabattRappen: number; manuellerRabattRappen: number; regelDetails?: { rabattId: string; rabattRappen: number }[] }[];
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
      beleg.positionen.length !== beleg.positionsRabatte.length) {
    throw new Error('Keine eindeutige manuelle Rabattbasis auf der Rechnung.');
  }
  let brutto = 0, rabatt = 0, manuell = 0;
  const regeln = new Map<string, number>();
  const erwartet = new Map<string, number>();
  for (const eintrag of beleg.rabatte ?? []) {
    const r = eintrag as { rabattId?: string; betrag?: number } | null;
    if (!r || typeof r.rabattId !== 'string' || !r.rabattId || erwartet.has(r.rabattId)) throw new Error('Ungültige Rabattregel.');
    erwartet.set(r.rabattId, rappen(r.betrag));
  }
  for (const [i, p] of beleg.positionen.entries()) {
    const z = beleg.positionsRabatte[i];
    const basis = rappen(p.positionsbetrag);
    if (!z || !Number.isSafeInteger(p.menge) || p.menge! < 0 ||
        (p.menge === 0 ? basis !== 0 : rappen(p.einzelpreis) * p.menge! !== basis) ||
        (z.bruttoRappen !== null && z.bruttoRappen !== basis) ||
        !Number.isSafeInteger(z.regelRabattRappen) || z.regelRabattRappen < 0 || !Number.isSafeInteger(z.manuellerRabattRappen) ||
        z.manuellerRabattRappen < 0 || z.manuellerRabattRappen + z.regelRabattRappen > (z.bruttoRappen ?? 0)) {
      throw new Error('Ungültige Rabattposition auf der Rechnung.');
    }
    brutto += basis;
    let regelSumme = 0;
    const ids = new Set<string>();
    for (const d of z.regelDetails ?? []) {
      if (!erwartet.has(d.rabattId) || ids.has(d.rabattId) || !Number.isSafeInteger(d.rabattRappen) || d.rabattRappen < 0) throw new Error('Ungültige Rabattregelzuordnung.');
      ids.add(d.rabattId);
      regelSumme += d.rabattRappen;
      regeln.set(d.rabattId, (regeln.get(d.rabattId) ?? 0) + d.rabattRappen);
    }
    if (regelSumme !== z.regelRabattRappen) throw new Error('Ungültige Rabattregelsumme.');
    manuell += z.manuellerRabattRappen;
    rabatt += z.manuellerRabattRappen + z.regelRabattRappen;
  }
  if (!Number.isSafeInteger(brutto) || !Number.isSafeInteger(rabatt) ||
      rabatt !== rappen(beleg.rabattTotal) || manuell !== rappen(beleg.zusaetzlicherRabatt) ||
      [...erwartet].some(([id, wert]) => (regeln.get(id) ?? 0) !== wert) ||
      brutto - rabatt !== rappen(beleg.gesamtbetrag)) {
    throw new Error('Rabattbasis stimmt nicht mit der Rechnung überein.');
  }
  const p = beleg.positionen[index];
  if (!p) throw new Error('Rechnungsposition fehlt.');
  return berechneAnteiligStorno(rappen(p.einzelpreis), p.menge!,
    beleg.positionsRabatte[index].manuellerRabattRappen + beleg.positionsRabatte[index].regelRabattRappen, bisher, menge);
}
