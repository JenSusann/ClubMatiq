import { describe, expect, it } from 'vitest';
import { vorschauRollenmigration } from '../../../src/lib/server/rollenprofile';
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
