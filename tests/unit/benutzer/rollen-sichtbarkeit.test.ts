import { describe, it, expect } from 'vitest';
import { profilSeiteSichtbar, profilKennzahlen } from '../../../src/lib/rollenSichtbarkeit';
describe('Profilnavigation', () => {
  it('zeigt ohne Rechte nur das Dashboard', () => {
    expect(profilSeiteSichtbar('/dashboard', [])).toBe(true);
    for (const pfad of ['/inventar', '/ausleihen', '/administration', '/benutzer', '/unbekannt']) expect(profilSeiteSichtbar(pfad, [])).toBe(false);
  });
  it('trennt Finanz- und Verkaufsrechte', () => {
    expect(profilSeiteSichtbar('/vereinskleider/verrechnung', ['finanzen:lesen'])).toBe(true);
    expect(profilSeiteSichtbar('/vereinskleider', ['finanzen:lesen'])).toBe(false);
    expect(profilKennzahlen(['finanzen:lesen'])).toEqual({ inventar: false, bestand: false, ausleihen: false, meldungen: false, bestellungen: false, inventuren: false, finanzen: true });
  });
  it('erlaubt keine Administration selbst mit geschützten Rechten', () => {
    expect(profilSeiteSichtbar('/administration', ['verein:verwalten', 'benutzer:verwalten'])).toBe(false);
  });
});
