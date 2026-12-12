import { describe, it, expect } from 'vitest';
import { profilSeiteSichtbar, profilKennzahlen } from '../../../src/lib/rollenSichtbarkeit';
describe('Profilnavigation', () => {
  it('zeigt ohne Rechte nur das Dashboard', () => {
    expect(profilSeiteSichtbar('/dashboard', [])).toBe(true);
    for (const pfad of ['/inventar', '/ausleihen', '/administration', '/benutzer', '/unbekannt']) expect(profilSeiteSichtbar(pfad, [])).toBe(false);
  });
  it('trennt Finanz- und Verkaufsrechte', () => {
    expect(profilSeiteSichtbar('/vereinskleider/verrechnung', ['finanzen:lesen'])).toBe(true);
    expect(profilSeiteSichtbar('/vereinskleider', ['finanzen:lesen'])).toBe(true);
    expect(profilSeiteSichtbar('/vereinskleider/verkauf', ['finanzen:lesen'])).toBe(false);
    expect(profilKennzahlen(['finanzen:lesen'])).toEqual({ inventar: false, bestand: false, ausleihen: false, meldungen: false, bestellungen: false, inventuren: false, finanzen: true });
  });
  it('erlaubt keine Administration selbst mit geschützten Rechten', () => {
    expect(profilSeiteSichtbar('/administration', ['verein:verwalten', 'benutzer:verwalten'])).toBe(false);
  });
});

describe('Profilrechte – positive und negative Grenzfälle', () => {
  it('zeigt alle delegierbaren Seiten mit den passenden Rechten', () => {
    const rechte = ['inventar:lesen', 'inventar:bearbeiten', 'qr:erstellen', 'meldungen:lesen', 'ausleihen:lesen', 'verkauf:verwalten', 'inventur:lesen', 'finanzen:lesen', 'inventarbewertung:lesen', 'stammdaten:verwalten'] as const;
    for (const pfad of ['/inventar', '/qr-code', '/ausleihen', '/vereinskleider', '/inventur', '/inventarbewertung', '/meldungen', '/vereinskleider/verrechnung', '/stammdaten']) {
      expect(profilSeiteSichtbar(pfad, rechte)).toBe(true);
      expect(profilSeiteSichtbar(pfad, [])).toBe(false);
    }
    expect(profilKennzahlen(rechte)).toEqual({ inventar: true, bestand: true, ausleihen: true, meldungen: true, bestellungen: true, inventuren: true, finanzen: true });
  });
  it('trennt Inventarlesen und Inventarbearbeitung', () => {
    expect(profilKennzahlen(['inventar:lesen'])).toMatchObject({ inventar: false, bestand: true, meldungen: false });
    expect(profilKennzahlen(['inventar:bearbeiten'])).toMatchObject({ inventar: false, bestand: false, meldungen: false });
    expect(profilSeiteSichtbar('/qr-code', ['inventar:lesen'])).toBe(false);
  });
});
