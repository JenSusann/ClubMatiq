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
  it('zieht bereits ausgezahlte Rückerstattungen ab', () => {
    expect(berechneBelegkorrektur(11000, 11000, 3667, 3666, 3667).rueckerstattungOffenRappen).toBe(3666);
  });
  it('berücksichtigt teilweise ausgeführte Rückerstattungen', () => {
    expect(berechneBelegkorrektur(11000, 11000, 3667, 3666, 2000).rueckerstattungOffenRappen).toBe(5333);
  });
  it('weist vollständig ausgezahlte Gutschriften nicht erneut aus', () => {
    expect(berechneBelegkorrektur(11000, 11000, 3667, 0, 3667).rueckerstattungOffenRappen).toBe(0);
  });
  it('berücksichtigt eine Rückerstattung bei vollständiger Stornierung', () => {
    expect(berechneBelegkorrektur(11000, 11000, 3667, 7333, 3667).rueckerstattungOffenRappen).toBe(7333);
  });
  it('verwirft Rückerstattungen oberhalb der bisherigen Überzahlung', () => {
    expect(() => berechneBelegkorrektur(11000, 11000, 3667, 3666, 3668)).toThrow();
  });
  it('verwirft Rückerstattungen ohne bisherige Überzahlung', () => {
    expect(() => berechneBelegkorrektur(11000, 5000, 3667, 1000, 1)).toThrow();
  });
  it.each([-1, 0.5, NaN, Infinity])('verwirft ungültige Rückerstattung %s', n => {
    expect(() => berechneBelegkorrektur(11000, 11000, 3667, 0, n)).toThrow();
  });
});
