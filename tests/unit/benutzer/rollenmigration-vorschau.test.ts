import { describe, expect, it } from 'vitest';
import { vorschauRollenmigration, materialisiereRollenrechte, loeseFreigegebeneSammelrechteAb } from '../../../src/lib/server/rollenprofile';
describe('Rollenmigration Vorschau', () => {
  it('zeigt implizite Einzelrechte ohne Eingabe zu verändern', () => {
    const rechte = ['mail:verwalten'];
    const v = vorschauRollenmigration(rechte);
    expect(v.sammelrechte).toEqual(rechte);
    expect(v.hinzu).toEqual(expect.arrayContaining(['mail:lesen','mail:testen']));
    expect(v.automatischAnwendbar).toBe(false);
    expect(rechte).toEqual(['mail:verwalten']);
  });
  it('erweitert reine Leserechte nicht', () => {
    expect(vorschauRollenmigration(['inventar:lesen']).hinzu).toEqual([]);
  });
  it('lehnt geschützte Rechte ab', () => {
    expect(() => vorschauRollenmigration(['benutzer:verwalten'])).toThrow();
  });
});

it('materialisiert wirksame Mailrechte idempotent und behält Altberechtigung', () => {
  const r = materialisiereRollenrechte(['mail:verwalten']);
  expect(r).toEqual(expect.arrayContaining(['mail:verwalten','mail:lesen','mail:testen']));
  expect(materialisiereRollenrechte(r)).toEqual(r);
});
it('materialisiert keine zusätzlichen Rechte für reine Inventarleser', () => {
  expect(materialisiereRollenrechte(['inventar:lesen'])).toEqual(['inventar:lesen']);
});

it('ersetzt Mail-Sammelrecht ohne weitere Rechte zu vergeben', () => {
  expect(loeseFreigegebeneSammelrechteAb(['mail:verwalten']).sort()).toEqual(['mail:lesen','mail:testen']);
});
