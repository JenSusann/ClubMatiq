import { describe, it, expect } from 'vitest';
import { rechteEnthalten } from '../../src/lib/server/berechtigungen';

describe('Explizite Profilrechte', () => {
  it('behält Standardrechte ohne Profil', () => {
    expect(rechteEnthalten('admin', 'benutzer:verwalten')).toBe(true);
    expect(rechteEnthalten('mitglied', 'inventar:bearbeiten')).toBe(false);
  });
  it('ersetzt statt ergänzt Standardrechte', () => {
    expect(rechteEnthalten('admin', 'inventar:bearbeiten', ['inventar:lesen'])).toBe(false);
    expect(rechteEnthalten('mitglied', 'inventar:bearbeiten', ['inventar:lesen', 'inventar:bearbeiten'])).toBe(true);
  });
  it('gewährt bei leerem Profil keine Standardrechte', () => {
    expect(rechteEnthalten('admin', 'inventar:lesen', [])).toBe(false);
  });
  it('verweigert geschützte Rechte auch bei fehlerhaftem Profil', () => {
    expect(rechteEnthalten('admin', 'benutzer:verwalten', ['benutzer:verwalten'])).toBe(false);
    expect(rechteEnthalten('admin', 'verein:verwalten', ['verein:verwalten'])).toBe(false);
  });
});
