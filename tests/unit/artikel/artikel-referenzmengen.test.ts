import { describe, expect, it } from 'vitest';
import { offeneOderInkonsistenteAusleihe, offeneOderInkonsistenteKundenposition } from '../../../src/lib/server/artikel-referenzmengen';

describe('Historische Artikelreferenzmengen', () => {
  it.each([
    [{ menge: 2, rueckgaben: [{ menge: 2 }] }, false],
    [{ menge: 2, rueckgaben: [{ menge: 1 }, { menge: 1 }] }, false],
    [{ menge: 2 }, true], [{ menge: 2, rueckgaben: [{ menge: 1 }] }, true],
    [{ menge: '2', rueckgaben: [{ menge: 2 }] }, true],
    [{ menge: 2, rueckgaben: [{ menge: '2' }] }, true],
    [{ menge: 2, rueckgaben: [{ menge: 3 }] }, true],
    [{ menge: 2, rueckgaben: [{ menge: -1 }, { menge: 3 }] }, true],
    [{ menge: 2, rueckgaben: {} }, true], [{ menge: 2, rueckgaben: [null] }, true],
    [{ menge: 0 }, true], [{}, true], [{ menge: Number.MAX_SAFE_INTEGER + 1 }, true]
  ])('prüft Ausleihe %#', (a, erwartet) => {
    expect(offeneOderInkonsistenteAusleihe(a as Record<string, unknown>)).toBe(erwartet);
  });
  it.each([
    [{ verkaufsart: 'direkt', menge: 2 }, false],
    [{ verkaufsart: 'bestellung', menge: 2, uebergebenMenge: 2 }, false],
    [{ verkaufsart: 'bestellung', menge: 0, uebergebenMenge: 0, reserviertMenge: 0 }, false],
    [{ verkaufsart: 'bestellung', menge: 2 }, true],
    [{ verkaufsart: 'bestellung', menge: '2', uebergebenMenge: 2 }, true],
    [{ verkaufsart: 'bestellung', menge: 2, uebergebenMenge: '2' }, true],
    [{ verkaufsart: 'bestellung', menge: 2, uebergebenMenge: 3 }, true],
    [{ verkaufsart: 'bestellung', menge: 2, uebergebenMenge: 2, reserviertMenge: 1 }, true],
    [{ verkaufsart: 'bestellung', menge: -1 }, true],
    [{ verkaufsart: 'unbekannt', menge: 1 }, true], [{ verkaufsart: 'bestellung' }, true]
  ])('prüft Kundenposition %#', (p, erwartet) => {
    expect(offeneOderInkonsistenteKundenposition(p as Record<string, unknown>)).toBe(erwartet);
  });
});
