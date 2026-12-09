import { describe, it, expect } from 'vitest';
import { effektivePreisBasis } from '../../src/lib/server/vereinskleider-preiskorrektur';
const a = { auftragId: 'a', bisherNettoRappen: 8500, neuNettoRappen: 7500, nettoDifferenzRappen: 1000 };
const b = { auftragId: 'b', bisherNettoRappen: 7500, neuNettoRappen: 7000, nettoDifferenzRappen: 500 };
describe('Historische Folgepreisbasis (#206)', () => {
  it('bewahrt den ursprünglichen Wert ohne Korrektur', () => expect(effektivePreisBasis(8500, [])).toEqual({ aktuellRappen: 8500, korrigiertRappen: 0 }));
  it('rekonstruiert mehrere Senkungen ohne Doppelgutschrift', () => expect(effektivePreisBasis(8500, [a,b])).toEqual({ aktuellRappen: 7000, korrigiertRappen: 1500 }));
  it('verwirft doppelte Aufträge', () => expect(() => effektivePreisBasis(8500, [a,{...b, auftragId:'a'}])).toThrow());
  it('verwirft veraltete Basis', () => expect(() => effektivePreisBasis(8500, [a,{...b,bisherNettoRappen:8500}])).toThrow());
  it('verwirft falsche Differenzen', () => expect(() => effektivePreisBasis(8500, [{...a,nettoDifferenzRappen:2000}])).toThrow());
  it('verwirft Erhöhungen', () => expect(() => effektivePreisBasis(8500, [{...a,neuNettoRappen:9000,nettoDifferenzRappen:-500}])).toThrow());
});
