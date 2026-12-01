import { describe, it, expect } from 'vitest';
import { erstellePositionsRabatte } from '../../../src/lib/rabattzuordnung';

describe('Issue #159 – Regelrabattdetails', () => {
  const detail = { rabattId: 'regel-a', rabattRappen: 200 };
  it('speichert mehrere Regeln getrennt vom manuellen Rabatt', () => {
    expect(erstellePositionsRabatte([1000, null], [300, 0], 100, [[detail, { rabattId: 'regel-b', rabattRappen: 100 }], []])).toEqual([
      { bruttoRappen: 1000, regelRabattRappen: 300, manuellerRabattRappen: 100, regelDetails: [detail, { rabattId: 'regel-b', rabattRappen: 100 }] },
      { bruttoRappen: null, regelRabattRappen: 0, manuellerRabattRappen: 0, regelDetails: [] }
    ]);
  });
  it('kopiert die ursprünglichen Details', () => {
    const eingabe = { ...detail };
    const result = erstellePositionsRabatte([1000], [200], 0, [[eingabe]]);
    eingabe.rabattRappen = 300;
    expect(result[0].regelDetails?.[0].rabattRappen).toBe(200);
  });
  it('erhält das bisherige Format ohne Details', () => {
    expect(erstellePositionsRabatte([1000], [200], 0)[0]).not.toHaveProperty('regelDetails');
  });
  it('verwirft doppelte Regel-IDs', () => {
    expect(() => erstellePositionsRabatte([1000], [400], 0, [[detail, detail]])).toThrow();
  });
  it('verwirft abweichende Summen', () => {
    expect(() => erstellePositionsRabatte([1000], [300], 0, [[detail]])).toThrow();
  });
  it('verwirft abweichende Arraylängen', () => {
    expect(() => erstellePositionsRabatte([1000], [200], 0, [])).toThrow();
  });
  it('verwirft leere Regel-IDs', () => {
    expect(() => erstellePositionsRabatte([1000], [200], 0, [[{ ...detail, rabattId: ' ' }]])).toThrow();
  });
  it.each([-1, 0.5, NaN, Infinity])('verwirft ungültige Detailbeträge %s', rabattRappen => {
    expect(() => erstellePositionsRabatte([1000], [200], 0, [[{ ...detail, rabattRappen }]])).toThrow();
  });
  it('verwirft Regelrabatte auf offenen Preisen', () => {
    expect(() => erstellePositionsRabatte([null], [0], 0, [[detail]])).toThrow();
  });
});
