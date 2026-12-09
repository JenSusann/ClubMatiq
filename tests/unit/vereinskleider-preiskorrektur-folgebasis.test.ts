import { describe, it, expect } from 'vitest';
import { effektivePreisBasis, effektiveBelegPositionsBasis } from '../../src/lib/server/vereinskleider-preiskorrektur';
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

describe('Gespeicherte Gutschriften (#206)', () => {
  const credit = (k: typeof a) => ({ rechnungId: 'r', verkaufId: 'v', typ: 'preiskorrektur', preiskorrekturAuftragId: k.auftragId, positionsKorrekturen: [{ ...k, belegId: 'r', verkaufId: 'v', positionsIndex: 0 }] });
  it('rekonstruiert zwei gespeicherte Korrekturen', () => expect(effektiveBelegPositionsBasis(8500,'r','v',0,[credit(a),credit(b)])).toEqual({ aktuellRappen:7000,korrigiertRappen:1500 }));
  it('ignoriert andere Rechnungen', () => expect(effektiveBelegPositionsBasis(8500,'r','v',0,[{...credit(a),rechnungId:'andere'}]).aktuellRappen).toBe(8500));
  it('ignoriert andere Positionen', () => expect(effektiveBelegPositionsBasis(8500,'r','v',1,[credit(a)]).aktuellRappen).toBe(8500));
  it('verwirft fremde Verkaufszuordnung', () => expect(() => effektiveBelegPositionsBasis(8500,'r','v',0,[{...credit(a),verkaufId:'fremd'}])).toThrow());
  it('verwirft fehlende Auftragsreferenz', () => expect(() => effektiveBelegPositionsBasis(8500,'r','v',0,[{...credit(a),preiskorrekturAuftragId:undefined}])).toThrow());
  it('verwirft falsche Positionsreferenz', () => expect(() => effektiveBelegPositionsBasis(8500,'r','v',0,[{...credit(a),positionsKorrekturen:[{...credit(a).positionsKorrekturen[0],belegId:'fremd'}]}])).toThrow());
  it('rekonstruiert unsortierte Gutschriften', () => expect(effektiveBelegPositionsBasis(8500,'r','v',0,[credit(b),credit(a)])).toEqual({ aktuellRappen:7000,korrigiertRappen:1500 }));
  it('verwirft konkurrierende Korrekturen derselben Basis', () => expect(() => effektiveBelegPositionsBasis(8500,'r','v',0,[credit(a),credit({...a,auftragId:'c'})])).toThrow());
  it('verwirft eine fehlende erste Gutschrift', () => expect(() => effektiveBelegPositionsBasis(8500,'r','v',0,[credit(b)])).toThrow());
  it('verwirft Korrekturen ohne Senkung', () => expect(() => effektiveBelegPositionsBasis(8500,'r','v',0,[credit({...a,neuNettoRappen:8500,nettoDifferenzRappen:0})])).toThrow());
});
