import { describe, it, expect } from 'vitest';
import { rechteEnthalten } from '../../../src/lib/server/berechtigungen';
import { validiereRollenrechte } from '../../../src/lib/server/rollenprofile';
describe('Preiskorrektur-Einzelrecht', () => {
  it('ist separat delegierbar ohne allgemeine Finanzrechte', () => {
    const rechte = ['preiskorrekturen:verwalten'] as const;
    expect(validiereRollenrechte([...rechte])).toEqual([...rechte]);
    expect(rechteEnthalten('mitglied', 'preiskorrekturen:verwalten', rechte)).toBe(true);
    expect(rechteEnthalten('mitglied', 'finanzen:verwalten', rechte)).toBe(false);
    expect(rechteEnthalten('mitglied', 'finanzen:lesen', rechte)).toBe(false);
    expect(rechteEnthalten('mitglied', 'inventar:bearbeiten', rechte)).toBe(false);
    expect(rechteEnthalten('mitglied', 'verkauf:verwalten', rechte)).toBe(false);
  });
  it('erhält bisherige Finanzrechte und verweigert unberechtigte Profile', () => {
    expect(rechteEnthalten('kassier', 'preiskorrekturen:verwalten')).toBe(true);
    expect(rechteEnthalten('mitglied', 'preiskorrekturen:verwalten', ['finanzen:verwalten'])).toBe(true);
    expect(rechteEnthalten('mitglied', 'preiskorrekturen:verwalten', ['finanzen:lesen'])).toBe(false);
    expect(rechteEnthalten('admin', 'preiskorrekturen:verwalten', [])).toBe(false);
  });
});
