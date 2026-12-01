import { describe, expect, it } from 'vitest';
import { berechneBestellbedarf } from '../../src/lib/server/bestellbedarf';

const basis = { offen: 5, ausgebuchtReserviert: 0, bestand: 0, ausstehend: 0, entwurf: 0 };
describe('Bestellbedarf', () => {
  it.each([
    [6, 0, 0], [3, 2, 3], [1, 0, 5], [0, 0, 5]
  ])('berechnet Lagerdeckung bei Bestand %i', (bestand, _ungenutzt, erwartet) => {
    expect(berechneBestellbedarf({ ...basis, bestand }).nachbestellen).toBe(erwartet);
  });
  it('berücksichtigt bereits ausgebuchte Reservierungen einmal', () => {
    expect(berechneBestellbedarf({ ...basis, bestand: 3, ausgebuchtReserviert: 2 }).nachbestellen).toBe(1);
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
  it.each([{ offen: -1 }, { bestand: 1.5 }, { ausgebuchtReserviert: 6 }, { ausstehend: NaN }])('weist ungültige Mengen ab', (daten) => {
    expect(() => berechneBestellbedarf({ ...basis, ...daten })).toThrow(RangeError);
  });
});
