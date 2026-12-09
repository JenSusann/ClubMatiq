import { describe, expect, it } from 'vitest';
import { validiereFormularVorlage as validiere } from '../../src/lib/server/kleiderbestellformular';
const artikel = { artikelId: 'a', preisart: 'aktuell' };
const vorlage = (p: unknown = artikel) => ({ titel: ' Bestellung ', abschnitte: [{ titel: 'Jugend', artikel: [p] }] });
describe('Bestellformularvalidierung', () => {
  it('normalisiert minimale Vorlage', () => {
    expect(validiere(vorlage())).toMatchObject({ titel: 'Bestellung', aktion: '', abschnitte: [{ riegenIds: [], artikel: [{ artikelId: 'a', variantenIds: [], preisart: 'aktuell', obligatorisch: false }] }], felder: { datum: false } });
  });
  it('übernimmt optionale Felder und entfernt doppelte IDs', () => {
    expect(validiere({ ...vorlage(), aktion: '2027', hinweise: 'Info', bestellfrist: 'Mai', zahlungshinweise: 'Bar', felder: { datum: true, unterschrift: true, bemerkungen: true, gesamtbetrag: true, erstbezug: true }, abschnitte: [{ titel: 'Aktive', riegenIds: ['r','r'], artikel: [{ ...artikel, variantenIds: ['v','v'], hinweis: 'Text', obligatorisch: true }] }] })).toMatchObject({ aktion: '2027', abschnitte: [{ riegenIds: ['r'], artikel: [{ variantenIds: ['v'], obligatorisch: true }] }], felder: { datum: true } });
  });
  it.each(['fix','richtpreis'])('übernimmt Preisart %s', preisart => {
    expect(validiere(vorlage({ ...artikel, preisart, preis: 12.5 })).abschnitte[0].artikel[0].preis).toBe(12.5);
  });
  it.each(['aktuell','offen'])('ignoriert Preis bei %s', preisart => {
    expect(validiere(vorlage({ ...artikel, preisart, preis: 0 })).abschnitte[0].artikel[0]).not.toHaveProperty('preis');
  });
  it.each([undefined, null, [], 1, 'x'])('weist ungültige Struktur ab', wert => {
    expect(() => validiere(wert)).toThrow();
  });
  it.each([undefined, '', ' ', 5, 'x'.repeat(151)])('weist ungültigen Titel ab', titel => {
    expect(() => validiere({ ...vorlage(), titel })).toThrow();
  });
  it.each([undefined, '12', -1, Infinity, NaN, 1000001])('weist ungültigen Fixpreis ab', preis => {
    expect(() => validiere(vorlage({ ...artikel, preisart: 'fix', preis }))).toThrow();
  });
  it('weist unbekannte Preisart ab', () => {
    expect(() => validiere(vorlage({ ...artikel, preisart: 'gratis' }))).toThrow();
  });
  it('weist ungültige Listen und IDs ab', () => {
    for (const variantenIds of [null, 'v', [''], Array(101).fill('v')]) {
      if (variantenIds === null) continue;
      expect(() => validiere(vorlage({ ...artikel, variantenIds }))).toThrow();
    }
    expect(() => validiere({ ...vorlage(), abschnitte: Array(51).fill({ titel: 'x', artikel: [] }) })).toThrow();
  });
  it('weist ungültige Auswahlfelder ab', () => {
    expect(() => validiere(vorlage({ ...artikel, obligatorisch: 'true' }))).toThrow();
    expect(() => validiere({ ...vorlage(), felder: { datum: 1 } })).toThrow();
  });
  it('begrenzt die Gesamtzahl der Positionen', () => {
    expect(() => validiere({ titel: 'x', abschnitte: Array.from({ length: 3 }, () => ({ titel: 'x', artikel: Array(170).fill(artikel) })) })).toThrow('Zu viele Artikelpositionen.');
  });
});
