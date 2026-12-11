import { describe, it, expect } from 'vitest';
import { inventarWerteSichtbar } from '../../../src/lib/server/inventarwert-sichtbarkeit';
describe('Inventarwerte', () => {
  it('verweigert anonyme Nutzer', () => expect(inventarWerteSichtbar(null)).toBe(false));
  it.each([{ rechte: undefined, sichtbar: true }, { rechte: [], sichtbar: false }, { rechte: ['inventar:lesen'], sichtbar: false }, { rechte: ['inventar:lesen','finanzen:lesen'], sichtbar: true }, { rechte: ['inventar:lesen','inventar:bearbeiten'], sichtbar: true }])('prüft %j', ({ rechte, sichtbar }) => {
    expect(inventarWerteSichtbar({ rolle: 'mitglied', profilrechte: rechte } as App.Locals['benutzer'])).toBe(sichtbar);
  });
});
