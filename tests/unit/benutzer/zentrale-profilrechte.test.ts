import { describe, it, expect } from 'vitest';
import { hatBerechtigung, pruefeBerechtigung } from '../../../src/lib/server/berechtigungen';
const admin = { id: 'u', vereinId: 'v', vorname: 'A', nachname: 'B', email: 'a@example.ch', rolle: 'admin' as const };
describe('Zentrale Prüfung expliziter Profilrechte', () => {
  it('behält Standardrechte ohne Profil bei', () => {
    expect(hatBerechtigung(admin, 'verein:verwalten')).toBe(true);
    expect(pruefeBerechtigung(admin, 'inventar:lesen')).toBeNull();
  });
  it('verweigert Standardrechte bei leerem Profil', () => {
    const user = { ...admin, profilrechte: [] };
    expect(hatBerechtigung(user, 'inventar:lesen')).toBe(false);
    expect(pruefeBerechtigung(user, 'inventar:lesen')?.status).toBe(403);
  });
  it('erlaubt nur explizite delegierbare Rechte', () => {
    const user = { ...admin, profilrechte: ['inventar:lesen', 'verein:verwalten', 'benutzer:verwalten'] as const };
    expect(pruefeBerechtigung(user, 'inventar:lesen')).toBeNull();
    for (const recht of ['inventar:bearbeiten', 'verein:verwalten', 'benutzer:verwalten'] as const) expect(pruefeBerechtigung(user, recht)?.status).toBe(403);
    expect(pruefeBerechtigung(null, 'inventar:lesen')?.status).toBe(401);
  });
});
