import { describe, expect, it } from 'vitest';
import { berechneAnteiligStorno } from '../../../src/lib/rabattkorrektur';
import { korrigiereRabattAbschnitte } from '../../../src/lib/rabattstornierung';

describe('Issue #159 – kombinierte Rabattkorrektur bei Teilmengen', () => {
  it('erhält den mengenbegrenzten Regelrabatt bis zur Stornierung des rabattierten Stücks', () => {
    const abschnitte = [{ positionsIndex: 0, abStueck: 0, menge: 1, rabattRappen: 600, regelId: 'regel' }] as Parameters<typeof korrigiereRabattAbschnitte>[0];
    let rest = abschnitte;
    const netto: number[] = [];
    for (let bisher = 0; bisher < 3; bisher++) {
      const regel = korrigiereRabattAbschnitte(rest, 0, 3 - bisher, 1);
      const manuell = berechneAnteiligStorno(2000, 3, 901, bisher, 1);
      netto.push(manuell.nettoKorrekturRappen - regel.rabattKorrektur);
      rest = regel.abschnitte;
    }
    expect(netto).toEqual([1700, 1699, 1100]);
    expect(netto.reduce((s,n)=>s+n,0)).toBe(4499);
    expect(rest).toEqual([]);
  });
  it('korrigiert den manuellen Rabatt unabhängig von der Aufteilung vollständig', () => {
    for (let menge = 1; menge <= 10; menge++) {
      for (let rabatt = 0; rabatt <= menge * 100; rabatt++) {
        let summe = 0;
        for (let bisher = 0; bisher < menge; bisher++) {
          summe += berechneAnteiligStorno(100, menge, rabatt, bisher, 1).rabattKorrekturRappen;
        }
        expect(summe).toBe(rabatt);
      }
    }
  });
});
