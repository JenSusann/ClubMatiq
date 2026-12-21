import { describe, expect, it } from 'vitest';
import { hatRollenzugriff, darfRollenrechteVerwalten, pruefeDelegierteRollenAenderung, type RollenSchreibrecht } from '../../src/lib/server/rollendelegation';
import { delegierbareRechte, kopiereStandardrollenrechte, validiereRollenrechte } from '../../src/lib/server/rollenprofile';
import { profilSeiteSichtbar } from '../../src/lib/rollenSichtbarkeit';
import { profilSeitenzugriff } from '../../src/lib/server/rollenseiten';
import { rechteEnthalten, type Berechtigung } from '../../src/lib/server/berechtigungen';

const user = (profilrechte?: Berechtigung[], rolle: App.Benutzerrolle = 'mitglied') => ({ id:'123', vereinId:'456', vorname:'Test', nachname:'Beispiel', email:'test@example.invalid', rolle, ...(profilrechte === undefined ? {} : { profilrechte }) });
const lesen = 'rollen:lesen' as const;
const schreiben: RollenSchreibrecht[] = ['rollen:erstellen','rollen:bearbeiten','rollen:loeschen'];

describe('Granulare Rollenverwaltung', () => {
  it('geschützte Administratoren behalten alle Rechte; Mitglieder erhalten keine automatisch', () => {
    for (const recht of [lesen,...schreiben]) {
      expect(hatRollenzugriff(user(undefined,'admin'),recht)).toBe(true);
      expect(hatRollenzugriff(user(),recht)).toBe(false);
      expect(hatRollenzugriff(user([], 'admin'),recht)).toBe(false);
      expect(hatRollenzugriff(null,recht)).toBe(false);
      expect(rechteEnthalten('mitglied',recht,['benutzer:lesen','benutzer:bearbeiten'])).toBe(false);
      expect(delegierbareRechte()).toContain(recht);
      expect(kopiereStandardrollenrechte('admin')).not.toContain(recht);
    }
  });

  it.each(schreiben)('erzwingt Lesen und trennt %s von anderen Aktionen', recht => {
    expect(() => validiereRollenrechte([recht])).toThrow('Fehlende Voraussetzung');
    expect(validiereRollenrechte([lesen,recht])).toEqual([lesen,recht]);
    expect(hatRollenzugriff(user([recht]),recht)).toBe(false);
    expect(hatRollenzugriff(user([lesen]),recht)).toBe(false);
    expect(hatRollenzugriff(user([lesen,recht]),recht)).toBe(true);
    for (const andere of schreiben.filter(r => r !== recht)) expect(hatRollenzugriff(user([lesen,recht]),andere)).toBe(false);
  });

  it('ermöglicht Administration/Rollen, aber keine Benutzerverwaltung durch Rollen-Leserecht', () => {
    for (const pfad of ['/administration','/administration/rollen']) {
      expect(profilSeiteSichtbar(pfad,[lesen])).toBe(true);
      expect(profilSeitenzugriff(pfad,[lesen])).toBe(true);
      expect(profilSeitenzugriff(pfad,[])).toBe(false);
    }
    expect(profilSeitenzugriff('/benutzer',[lesen])).toBe(false);
    expect(profilSeitenzugriff('/administration/benutzeruebersicht',[lesen])).toBe(false);
    expect(profilSeitenzugriff('/administration/rollen',['benutzer:lesen'])).toBe(false);
  });

  it('erlaubt nur explizite Teilmengen; keine administrative Delegationskette', () => {
    const rechte: Berechtigung[] = [lesen,'rollen:bearbeiten','inventar:lesen'];
    expect(darfRollenrechteVerwalten(rechte,[])).toBe(true);
    expect(darfRollenrechteVerwalten(rechte,['inventar:lesen'])).toBe(true);
    expect(darfRollenrechteVerwalten(rechte,['inventar:lesen','inventar:bearbeiten'])).toBe(false);
    expect(darfRollenrechteVerwalten(rechte,[lesen])).toBe(false);
    expect(darfRollenrechteVerwalten(undefined,[lesen])).toBe(true);
    const d = {profilId:'eigene',rechte};
    expect(() => pruefeDelegierteRollenAenderung(d, 'andere', ['inventar:lesen'], [])).not.toThrow();
    expect(() => pruefeDelegierteRollenAenderung(d, undefined, [], ['inventar:lesen'])).not.toThrow();
    expect(() => pruefeDelegierteRollenAenderung(d, 'eigene', [], [])).toThrow('ROLLEN_RECHTEGRENZE');
    expect(() => pruefeDelegierteRollenAenderung(d, 'andere', ['inventar:bearbeiten'], [])).toThrow('ROLLEN_RECHTEGRENZE');
    expect(() => pruefeDelegierteRollenAenderung(d, 'andere', [], ['inventar:bearbeiten'])).toThrow('ROLLEN_RECHTEGRENZE');
    expect(() => pruefeDelegierteRollenAenderung(d, 'andere', [lesen], [])).toThrow('ROLLEN_RECHTEGRENZE');
    expect(() => pruefeDelegierteRollenAenderung(undefined, 'eigene', [lesen], [lesen])).not.toThrow();
  });
});
