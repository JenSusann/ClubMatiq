import { describe, it, expect } from 'vitest';
import { berechnePreisTeilSaldo, rekonstruierePreisTeilSaldo } from '../../src/lib/server/vereinskleider-preiskorrektur-teilsaldo';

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


import { erstellePreisBuchungsplan, gruppierePreisBuchungsplan } from '../../src/lib/server/vereinskleider-preiskorrektur-buchungsplan';

describe('Historische Teilrechnungssaldi', () => {
  const rechnung = { belegId: 'r', verkaufId: 'v', gesamtRappen: 20000, bezahltRappen: 15000,
    gutgeschriebenRappen: 0, rueckerstattetRappen: 0 };
  const plan = erstellePreisBuchungsplan([{ verkaufId: 'v', positionsIndex: 0,
    nettoDifferenzRappen: 5000, belegZuordnungStatus: 'zugeordnet', belegAufteilung: [
      { belegId: 'r', bisherNettoRappen: 20000, neuNettoRappen: 17000, nettoDifferenzRappen: 3000 },
      { belegId: null, bisherNettoRappen: 10000, neuNettoRappen: 8000, nettoDifferenzRappen: 2000 }
    ] }], [rechnung], []);
  const gruppe = gruppierePreisBuchungsplan(plan)[0];
  const eingabe = { verkaufId: 'v', gesamtRappen: 30000, bezahltRappen: 15000, belege: [rechnung], gruppe };
  it('rekonstruiert den offenen Rest aus Verkauf und Teilrechnung', () => {
    expect(rekonstruierePreisTeilSaldo(eingabe)).toMatchObject({ offenNeuRappen: 8000,
      belegRestRappen: 2000, restbetragRappen: 10000 });
  });
  it('berücksichtigt Zahlungen auf unverrechnete Positionen', () => {
    expect(rekonstruierePreisTeilSaldo({ ...eingabe, bezahltRappen: 18000 }))
      .toMatchObject({ offenRestRappen: 5000, restbetragRappen: 7000 });
  });
  it.each([
    { verkaufId: '' }, { verkaufId: 'fremd' }, { belege: [rechnung, rechnung] },
    { belege: [{ ...rechnung, verkaufId: 'fremd' }] }, { belege: [{ ...rechnung, belegId: '' }] },
    { belege: [] }, { belege: [{ ...rechnung, belegId: 'andere' }] }
  ])('verwirft uneindeutige Zuordnungen: %j', patch => {
    expect(() => rekonstruierePreisTeilSaldo({ ...eingabe, ...patch })).toThrow('Teilrechnungen nicht eindeutig zugeordnet.');
  });
  it.each([{ gesamtRappen: -1 }, { bezahltRappen: 0.5 }])('verwirft ungültige Verkaufssummen: %j', patch => {
    expect(() => rekonstruierePreisTeilSaldo({ ...eingabe, ...patch })).toThrow('Ungültiger historischer Verkaufssaldo.');
  });
  it('verwirft eine zu kleine offene Positionsbasis', () => {
    expect(() => rekonstruierePreisTeilSaldo({ ...eingabe, gesamtRappen: 29999 }))
      .toThrow('Offene Positionsbasis übersteigt Verkaufssaldo.');
  });
  it('verwirft Zahlungen, die nicht mit den Teilrechnungen vereinbar sind', () => {
    expect(() => rekonstruierePreisTeilSaldo({ ...eingabe, bezahltRappen: 14999 }))
      .toThrow('Ungültiger offener Verkaufssaldo.');
  });
  it('verwirft eine Gutschrift ohne zugehörigen Beleg', () => {
    const falsch = { ...gruppe, gutschriften: [{ ...gruppe.gutschriften[0], belegId: 'fehlt' }] };
    expect(() => rekonstruierePreisTeilSaldo({ ...eingabe, gruppe: falsch }))
      .toThrow('Teilrechnungen nicht eindeutig zugeordnet.');
  });
});


import { berechneAktuellenTeilPreisSaldo } from '../../src/lib/server/vereinskleider-preiskorrektur-teilsaldo';

describe('Aktuelle Teilpreissaldi (#206)', () => {
  const basis = { gesamtRappen: 17000, bezahltRappen: 0, offeneKorrekturenRappen: 1000,
    belege: [{ gesamtRappen: 8500, bezahltRappen: 0, gutgeschriebenRappen: 1000, rueckerstattetRappen: 0 }] };
  it('zieht offene Korrektur und bestehende Gutschrift jeweils genau einmal ab', () => {
    expect(berechneAktuellenTeilPreisSaldo(basis)).toMatchObject({
      offenNeuRappen: 7500, offenRestRappen: 7500, belegRestRappen: 7500, restbetragRappen: 15000 });
  });
  it('berücksichtigt bereits bezahlte Rechnungen und Rückerstattungen', () => {
    expect(berechneAktuellenTeilPreisSaldo({ ...basis, bezahltRappen: 8500,
      belege: [{ ...basis.belege[0], bezahltRappen: 8500, rueckerstattetRappen: 400 }] }))
      .toMatchObject({ restbetragRappen: 7500, belegRueckerstattungRappen: 600 });
  });
  it('berücksichtigt offene Zahlungen getrennt von Rechnungszahlungen', () => {
    expect(berechneAktuellenTeilPreisSaldo({ ...basis, bezahltRappen: 8000 }))
      .toMatchObject({ offenRestRappen: 0, offenUeberzahlungRappen: 500, restbetragRappen: 7500 });
  });
  it('verwirft Korrekturen über dem offenen Ausgangsbetrag', () => {
    expect(() => berechneAktuellenTeilPreisSaldo({ ...basis, offeneKorrekturenRappen: 8501 })).toThrow();
  });
  it('verwirft Rechnungszahlungen über der gesamten Verkaufszahlung', () => {
    expect(() => berechneAktuellenTeilPreisSaldo({ ...basis,
      belege: [{ ...basis.belege[0], bezahltRappen: 1 }] })).toThrow();
  });
  it('verwirft ungültige historische Gesamtbeträge', () => {
    expect(() => berechneAktuellenTeilPreisSaldo({ ...basis, gesamtRappen: NaN })).toThrow();
  });
  it('berechnet mehrere Rechnungen unabhängig voneinander', () => {
    expect(berechneAktuellenTeilPreisSaldo({ ...basis, gesamtRappen: 25500,
      belege: [...basis.belege, { ...basis.belege[0], gutgeschriebenRappen: 500 }] }))
      .toMatchObject({ offenRestRappen: 7500, belegRestRappen: 15500, restbetragRappen: 23000 });
  });
});


import { zahlungsstandNachTeilPreiskorrektur } from '../../src/lib/server/vereinskleider-teilzahlungen';

describe('Zahlungsstatus nach Teilpreiskorrektur (#206)', () => {
  const saldo = berechneAktuellenTeilPreisSaldo({
    gesamtRappen: 17000, bezahltRappen: 0, offeneKorrekturenRappen: 1000,
    belege: [{ gesamtRappen: 8500, bezahltRappen: 0, gutgeschriebenRappen: 1000, rueckerstattetRappen: 0 }]
  });
  it('weist unbezahlte Forderungen in Franken aus', () => {
    expect(zahlungsstandNachTeilPreiskorrektur(saldo, 0)).toEqual({
      restbetragBekannt: 150, rueckerstattungOffen: 0, zahlungsstatus: 'offen'
    });
  });
  it('weist Teilzahlungen aus', () => {
    expect(zahlungsstandNachTeilPreiskorrektur({ ...saldo, restbetragRappen: 7500 }, 7500))
      .toMatchObject({ restbetragBekannt: 75, zahlungsstatus: 'teilweise_bezahlt' });
  });
  it('trennt Rückerstattungen von vollständig beglichenen Forderungen', () => {
    expect(zahlungsstandNachTeilPreiskorrektur({ ...saldo, restbetragRappen: 0,
      rueckerstattungOffenRappen: 2000 }, 17000)).toEqual({
      restbetragBekannt: 0, rueckerstattungOffen: 20, zahlungsstatus: 'bezahlt'
    });
  });
  it('verwirft ungültige Zahlungs- und Saldobeträge', () => {
    expect(() => zahlungsstandNachTeilPreiskorrektur(saldo, -1)).toThrow();
    expect(() => zahlungsstandNachTeilPreiskorrektur({ ...saldo, restbetragRappen: NaN }, 0)).toThrow();
    expect(() => zahlungsstandNachTeilPreiskorrektur({ ...saldo, rueckerstattungOffenRappen: 0.5 }, 0)).toThrow();
  });
});
