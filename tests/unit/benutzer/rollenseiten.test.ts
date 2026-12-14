import { describe, expect, it } from 'vitest';
import { profilSeitenzugriff, profilSeiteGesperrt } from '../../../src/lib/server/rollenseiten';
describe('Direkte Profilseiten', () => {
  it.each(['/dashboard','/','/anmelden','/passwort-aendern','/passwort-vergessen','/passwort-zuruecksetzen','/docs','/docs/hilfe'])('erlaubt Basiszugriff %s', p => expect(profilSeitenzugriff(p, [])).toBe(true));
  it.each(['/administration','/benutzer','/mail-einstellungen','/vereinseinstellungen','/unbekannt','/inventar/abc/unbekannt'])('sperrt %s auch mit Administrationsrechten', p => expect(profilSeitenzugriff(p, ['verein:verwalten','benutzer:verwalten'])).toBe(false));
  it.each([
    ['/inventar/neu','inventar:erstellen'], ['/inventar/abc/bearbeiten','inventar:bearbeiten'], ['/inventar/','inventar:lesen'], ['/materialsuche','inventar:lesen'], ['/inventar/abc','inventar:lesen'], ['/qr-code','qr:erstellen'], ['/ausleihen','ausleihen:lesen'], ['/meldungen','meldungen:lesen'], ['/inventur','inventur:lesen'], ['/inventur/abc','inventur:lesen'], ['/inventarbewertung','inventarbewertung:lesen'], ['/vereinskleider/verrechnung','finanzen:lesen'], ['/stammdaten/mitglieder','mitglieder:verwalten'], ['/stammdaten/rabatte','rabatte:verwalten'], ['/stammdaten/kategorien','kategorien:lesen'], ['/vereinskleider/verkauf','verkauf:verwalten'], ['/vereinskleider/preiskorrekturen/historie','finanzen:verwalten']
  ] as const)('prüft %s anhand %s', (p, recht) => {
    expect(profilSeitenzugriff(p, [recht])).toBe(true);
    expect(profilSeitenzugriff(p, [])).toBe(false);
  });
});

describe('Hook-Entscheidung für Profilseiten', () => {
  const user = { id: 'u', vereinId: 'v', vorname: 'A', nachname: 'B', email: 'a@example.ch', rolle: 'mitglied' as const };
  it('trennt anonyme, API- und Standardsitzungen von Profilen', () => {
    expect(profilSeiteGesperrt('/inventar', null, undefined, [])).toBe(false);
    expect(profilSeiteGesperrt('/api/artikel', user, undefined, [])).toBe(false);
    expect(profilSeiteGesperrt('/inventar', user, true, [])).toBe(false);
    expect(profilSeiteGesperrt('/inventar', user, undefined, undefined)).toBe(true);
    expect(profilSeiteGesperrt('/administration/rollen', user, undefined, undefined)).toBe(true);
    expect(profilSeiteGesperrt('/dashboard', user, undefined, undefined)).toBe(false);
    expect(profilSeiteGesperrt('/inventar', user, undefined, [])).toBe(true);
    expect(profilSeiteGesperrt('/inventar', user, undefined, ['inventar:lesen'])).toBe(false);
    expect(profilSeitenzugriff('', [])).toBe(true);
  });
});
