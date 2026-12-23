import { describe, it, expect } from 'vitest';
import { standardrollenRechte } from '../../src/lib/server/berechtigungen';
import { delegierbareRechte, validiereRollenrechte, kopiereStandardrollenrechte } from '../../src/lib/server/rollenprofile';

describe('Rollenprofile #99', () => {
  it.each(['admin','materialverantwortlich','kassier','leiter','mitglied'])('kopiert Standardrolle %s ohne Adminrechte', rolle => {
    const kopie = kopiereStandardrollenrechte(rolle);
    expect(validiereRollenrechte(kopie)).toEqual(kopie);
    expect(kopie).not.toContain('benutzer:verwalten');
    expect(kopie).not.toContain('verein:verwalten');
    expect(standardrollenRechte(rolle)).toContain('inventar:lesen');
  });
  it('schützt Standardrechte vor Mutation', () => {
    const kopie = standardrollenRechte('admin') as string[];
    kopie.length = 0;
    expect(standardrollenRechte('admin')).toContain('verein:verwalten');
  });
  it.each(['unbekannt','constructor','__proto__'])('verweigert unbekannte Rolle %s', rolle => {
    expect(standardrollenRechte(rolle)).toEqual([]);
    expect(kopiereStandardrollenrechte(rolle)).toEqual([]);
  });
  it.each([null, {}, ['unbekannt'], ['verein:verwalten'], ['benutzer:verwalten'], ['inventar:lesen','inventar:lesen'], [42], Array(30).fill('inventar:lesen')])('weist ungültige Rechte ab: %j', wert => {
    expect(() => validiereRollenrechte(wert)).toThrow();
  });
  it.each(['inventar:bearbeiten','ausleihen:verwalten','inventur:erstellen','inventur:zaehlen','inventur:abschliessen','finanzen:verwalten','buchhaltungsabgleich:verwalten'])('verlangt Leserecht für %s', recht => {
    expect(() => validiereRollenrechte([recht])).toThrow('Fehlende Voraussetzung');
  });
  it('akzeptiert leere Fachrechte und alle delegierbaren Rechte', () => {
    expect(validiereRollenrechte([])).toEqual([]);
    expect(validiereRollenrechte(delegierbareRechte())).toEqual(delegierbareRechte());
  });
});

 describe('Lieferantenbestellungsentwürfe – Rollenrechte', () => {
  it.each(['kleiderlieferantenbestellungen:bearbeiten', 'kleiderlieferantenbestellungen:loeschen'] as const)('erlaubt %s nur mit Leserecht', recht => {
    expect(delegierbareRechte()).toContain(recht);
    expect(() => validiereRollenrechte([recht])).toThrow('Fehlende Voraussetzung');
    expect(validiereRollenrechte(['kleiderlieferantenbestellungen:lesen', recht])).toEqual(['kleiderlieferantenbestellungen:lesen', recht]);
  });
});
