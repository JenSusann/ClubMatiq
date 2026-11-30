import { describe, it, expect } from 'vitest';
import { berechneBelegkorrektur } from '../../../src/lib/server/vereinskleider-belegkorrektur';

describe('Issue #159 – Belegkorrektur', () => {
  it('berechnet den offenen Nettobetrag', () => {
    expect(berechneBelegkorrektur(11000, 0, 0, 3667)).toEqual({
      gutgeschriebenRappen: 3667, nettoRappen: 7333, restbetragRappen: 7333,
      rueckerstattungOffenRappen: 0, status: 'offen'
    });
  });
  it('berücksichtigt frühere Gutschriften', () => {
    expect(berechneBelegkorrektur(11000, 0, 3667, 3666).nettoRappen).toBe(3667);
  });
  it('ermittelt die Rückerstattung bei vollständiger Zahlung', () => {
    expect(berechneBelegkorrektur(11000, 11000, 0, 3667).rueckerstattungOffenRappen).toBe(3667);
  });
  it('erhält den Status teilweise bezahlt', () => {
    expect(berechneBelegkorrektur(11000, 2000, 0, 3667).status).toBe('teilweise_bezahlt');
  });
  it('erkennt eine vollständig gedeckte Restforderung', () => {
    expect(berechneBelegkorrektur(11000, 7333, 0, 3667).status).toBe('bezahlt');
  });
  it('erkennt vollständige Stornierung', () => {
    expect(berechneBelegkorrektur(11000, 5000, 3667, 7333).status).toBe('storniert');
  });
  it('erlaubt eine Korrektur von null', () => {
    expect(berechneBelegkorrektur(11000, 0, 0, 0).nettoRappen).toBe(11000);
  });
  it.each([-1, 0.5, NaN, Infinity])('verwirft ungültige Beträge %s', n => {
    expect(() => berechneBelegkorrektur(11000, 0, 0, n)).toThrow();
  });
  it('verhindert überhöhte Gutschriften', () => {
    expect(() => berechneBelegkorrektur(11000, 0, 10000, 1001)).toThrow();
  });
  it('verwirft inkonsistente Zahlungen', () => {
    expect(() => berechneBelegkorrektur(11000, 11001, 0, 0)).toThrow();
  });
});
