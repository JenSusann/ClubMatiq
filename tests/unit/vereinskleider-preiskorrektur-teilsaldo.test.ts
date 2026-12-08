import { describe, it, expect } from 'vitest';
import { berechnePreisTeilSaldo } from '../../src/lib/server/vereinskleider-preiskorrektur-teilsaldo';

const beleg = { gesamtRappen: 20000, bezahltRappen: 15000, gutgeschriebenRappen: 0,
  korrekturRappen: 3000, rueckerstattetRappen: 0 };
const basis = { offenBisherRappen: 10000, offenKorrekturRappen: 2000, offenBezahltRappen: 0, belege: [beleg] };

describe('Teilrechnungssaldo bei Preiskorrektur', () => {
  it('trennt offene Beträge und Teilrechnungen', () => {
    expect(berechnePreisTeilSaldo(basis)).toEqual({ offenNeuRappen: 8000, offenRestRappen: 8000,
      offenUeberzahlungRappen: 0, belegRestRappen: 2000, belegRueckerstattungRappen: 0,
      restbetragRappen: 10000, rueckerstattungOffenRappen: 0 });
  });
  it('verrechnet Überzahlungen nicht automatisch mit anderen offenen Beträgen', () => {
    expect(berechnePreisTeilSaldo({ ...basis, offenBezahltRappen: 9000 })).toMatchObject({
      offenRestRappen: 0, offenUeberzahlungRappen: 1000, restbetragRappen: 2000, rueckerstattungOffenRappen: 1000 });
  });
  it('berücksichtigt frühere Gutschriften und bereits erfolgte Rückerstattungen', () => {
    expect(berechnePreisTeilSaldo({ ...basis, belege: [{ ...beleg, bezahltRappen: 20000,
      gutgeschriebenRappen: 2000, rueckerstattetRappen: 1000 }] })).toMatchObject({
      belegRestRappen: 0, belegRueckerstattungRappen: 4000, restbetragRappen: 8000, rueckerstattungOffenRappen: 4000 });
  });
  it('summiert mehrere Belege ohne doppelte Anrechnung', () => {
    expect(berechnePreisTeilSaldo({ ...basis, belege: [beleg, { ...beleg, bezahltRappen: 20000 }] }))
      .toMatchObject({ belegRestRappen: 2000, belegRueckerstattungRappen: 3000, restbetragRappen: 10000 });
  });
  it('unterstützt einen vollständig ausgeglichenen Saldo', () => {
    expect(berechnePreisTeilSaldo({ ...basis, offenBezahltRappen: 8000, belege: [{ ...beleg, bezahltRappen: 17000 }] }))
      .toMatchObject({ restbetragRappen: 0, rueckerstattungOffenRappen: 0 });
  });
  it.each([{ offenBisherRappen: -1 }, { offenKorrekturRappen: 10001 }, { offenBezahltRappen: 10001 },
    { offenKorrekturRappen: 0.5 }])('verwirft ungültige offene Beträge: %j', patch => {
    expect(() => berechnePreisTeilSaldo({ ...basis, ...patch })).toThrow('Ungültiger offener Verkaufssaldo.');
  });
  it.each([{ gesamtRappen: -1 }, { korrekturRappen: 20001 }, { bezahltRappen: 20001 },
    { rueckerstattetRappen: 1 }, { gutgeschriebenRappen: 0.5 }])('verwirft ungültige Belegbeträge: %j', patch => {
    expect(() => berechnePreisTeilSaldo({ ...basis, belege: [{ ...beleg, ...patch }] })).toThrow('Ungültiger Teilrechnungssaldo.');
  });
  it('verwirft nicht sicher darstellbare Gesamtsummen', () => {
    expect(() => berechnePreisTeilSaldo({ ...basis, belege: [{ ...beleg, gesamtRappen: Number.MAX_SAFE_INTEGER,
      bezahltRappen: 0, korrekturRappen: 0 }] })).toThrow('Teilrechnungssaldo zu gross.');
  });
});
