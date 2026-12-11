import { describe, it, expect } from 'vitest';
import { rechteEnthalten } from '../../../src/lib/server/berechtigungen';
import { validiereRollenrechte } from '../../../src/lib/server/rollenprofile';
describe('Kleider-Einzelrechte', () => {
  it.each(['kleiderformulare:verwalten', 'kleiderlieferantenbestellungen:verwalten'] as const)('isoliert %s', recht => {
    expect(validiereRollenrechte([recht])).toEqual([recht]);
    expect(rechteEnthalten('mitglied', recht, [recht])).toBe(true);
    expect(rechteEnthalten('mitglied', 'verkauf:verwalten', [recht])).toBe(false);
    expect(rechteEnthalten('mitglied', 'finanzen:lesen', [recht])).toBe(false);
    expect(rechteEnthalten('admin', recht)).toBe(true);
    expect(rechteEnthalten('materialverantwortlich', recht)).toBe(true);
    expect(rechteEnthalten('mitglied', recht)).toBe(false);
    expect(rechteEnthalten('mitglied', recht, ['verkauf:verwalten'])).toBe(true);
    expect(rechteEnthalten('admin', recht, [])).toBe(false);
    expect(rechteEnthalten('mitglied', recht, ['finanzen:verwalten'])).toBe(false);
    const anderes = recht === 'kleiderformulare:verwalten' ? 'kleiderlieferantenbestellungen:verwalten' : 'kleiderformulare:verwalten';
    expect(rechteEnthalten('mitglied', anderes, [recht])).toBe(false);
  });
});
