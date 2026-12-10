import { describe, expect, it } from 'vitest';
import { profilSeitenzugriff } from '../../../src/lib/server/rollenseiten';
describe('Direkte Profilseiten', () => {
  it.each(['/dashboard','/','/anmelden','/passwort-aendern','/passwort-vergessen','/passwort-zuruecksetzen','/docs','/docs/hilfe'])('erlaubt Basiszugriff %s', p => expect(profilSeitenzugriff(p, [])).toBe(true));
  it.each(['/administration','/benutzer','/mail-einstellungen','/vereinseinstellungen','/unbekannt','/inventar/abc/unbekannt'])('sperrt %s auch mit Administrationsrechten', p => expect(profilSeitenzugriff(p, ['verein:verwalten','benutzer:verwalten'])).toBe(false));
  it.each([
    ['/inventar/neu','inventar:bearbeiten'], ['/inventar/abc/bearbeiten','inventar:bearbeiten'], ['/inventar/','inventar:lesen'], ['/materialsuche','inventar:lesen'], ['/inventar/abc','inventar:lesen'], ['/qr-code','inventar:bearbeiten'], ['/ausleihen','ausleihen:lesen'], ['/meldungen','inventar:lesen'], ['/inventur','inventur:lesen'], ['/inventur/abc','inventur:lesen'], ['/inventarbewertung','finanzen:lesen'], ['/vereinskleider/verrechnung','finanzen:lesen'], ['/stammdaten/mitglieder','mitglieder:verwalten'], ['/stammdaten/rabatte','rabatte:verwalten'], ['/stammdaten/kategorien','stammdaten:verwalten'], ['/vereinskleider/verkauf','verkauf:verwalten'], ['/vereinskleider/preiskorrekturen/historie','finanzen:verwalten']
  ] as const)('prüft %s anhand %s', (p, recht) => {
    expect(profilSeitenzugriff(p, [recht])).toBe(true);
    expect(profilSeitenzugriff(p, [])).toBe(false);
  });
});
