import { describe, expect, it } from 'vitest';
import { berechneBestellbedarf } from '../../src/lib/server/bestellbedarf';

const basis = { offen: 5, reserviert: 0, bestand: 0, ausstehend: 0, entwurf: 0 };
describe('Bestellbedarf', () => {
  it.each([
    [6, 0], [3, 3], [1, 5], [0, 5]
  ])('berechnet Lagerdeckung bei Bestand %i', (bestand, erwartet) => {
    expect(berechneBestellbedarf({ ...basis, bestand }).nachbestellen).toBe(erwartet);
  });
  it('berücksichtigt im Lager enthaltene Reservierungen einmal', () => {
    expect(berechneBestellbedarf({ ...basis, bestand: 3, reserviert: 2 }).nachbestellen).toBe(3);
  });
  it('zählt Reservierungen ohne ausreichenden physischen Bestand nicht als Deckung', () => {
    expect(berechneBestellbedarf({ ...basis, bestand: 1, reserviert: 2 }).nachbestellen).toBe(5);
  });
  it('zieht ausstehende Lieferungen und Entwürfe getrennt ab', () => {
    expect(berechneBestellbedarf({ ...basis, ausstehend: 2, entwurf: 1 }).nachbestellen).toBe(2);
  });
  it('verhindert negative Nachbestellmengen', () => {
    expect(berechneBestellbedarf({ ...basis, ausstehend: 10 }).nachbestellen).toBe(0);
  });
  it('kennzeichnet unbekannten Bestand', () => {
    expect(berechneBestellbedarf({ ...basis, bestand: null }).bestandUnbekannt).toBe(true);
  });
  it.each([{ offen: -1 }, { bestand: 1.5 }, { reserviert: 6 }, { ausstehend: NaN }, { ausstehend: Number.MAX_SAFE_INTEGER, entwurf: 1 }])('weist ungültige Mengen ab', (daten) => {
    expect(() => berechneBestellbedarf({ ...basis, ...daten })).toThrow(RangeError);
  });
});
