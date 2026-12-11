import { describe, it, expect } from 'vitest';
import { profilSeiteSichtbar, kleiderKachelRechte } from '../../../src/lib/rollenSichtbarkeit';
import { profilSeitenzugriff } from '../../../src/lib/server/rollenseiten';
describe('Kleider-Kachelrechte', () => {
  it.each(Object.entries(kleiderKachelRechte))('prüft %s konsistent', (pfad, recht) => {
    expect(profilSeiteSichtbar(pfad, [recht])).toBe(true);
    expect(profilSeitenzugriff(pfad, [recht])).toBe(true);
    expect(profilSeiteSichtbar(pfad, [])).toBe(false);
    expect(profilSeitenzugriff(pfad, [])).toBe(false);
  });
  it('isoliert Bestellformulare von anderen Verkaufsfunktionen', () => {
    expect(profilSeitenzugriff('/vereinskleider/bestellformulare', ['kleiderformulare:verwalten'])).toBe(true);
    expect(profilSeitenzugriff('/vereinskleider/verkauf', ['kleiderformulare:verwalten'])).toBe(false);
    expect(profilSeitenzugriff('/vereinskleider/bestellformulare', ['verkauf:verwalten'])).toBe(true);
  });
  it('isoliert Lieferantenbestellungen', () => {
    expect(profilSeitenzugriff('/vereinskleider/sammelbestellungen', ['kleiderlieferantenbestellungen:verwalten'])).toBe(true);
    expect(profilSeitenzugriff('/vereinskleider/verkauf', ['kleiderlieferantenbestellungen:verwalten'])).toBe(false);
    expect(profilSeitenzugriff('/vereinskleider/sammelbestellungen', ['verkauf:verwalten'])).toBe(true);
  });
  it('trennt Bestellbedarf von Bestellverwaltung', () => {
    expect(profilSeitenzugriff('/vereinskleider/bestellbedarf', ['kleiderbestellbedarf:lesen'])).toBe(true);
    expect(profilSeitenzugriff('/vereinskleider/sammelbestellungen', ['kleiderbestellbedarf:lesen'])).toBe(false);
  });
  it('isoliert Preiskorrekturen von der Verrechnung', () => {
    expect(profilSeitenzugriff('/vereinskleider/preiskorrekturen', ['preiskorrekturen:verwalten'])).toBe(true);
    expect(profilSeitenzugriff('/vereinskleider/preiskorrekturen/historie', ['preiskorrekturen:verwalten'])).toBe(true);
    expect(profilSeitenzugriff('/vereinskleider/verrechnung', ['preiskorrekturen:verwalten'])).toBe(false);
  });
  it('isoliert Kleiderbestand von Inventar und Verkauf', () => {
    expect(profilSeitenzugriff('/vereinskleider/bestand', ['kleiderbestand:lesen'])).toBe(true);
    expect(profilSeitenzugriff('/inventar', ['kleiderbestand:lesen'])).toBe(false);
    expect(profilSeitenzugriff('/vereinskleider/verkauf', ['kleiderbestand:lesen'])).toBe(false);
  });
  it('isoliert Retouren von Verkauf und Verrechnung', () => {
    expect(profilSeitenzugriff('/vereinskleider/retouren', ['kleiderretouren:verwalten'])).toBe(true);
    expect(profilSeitenzugriff('/vereinskleider/verkauf', ['kleiderretouren:verwalten'])).toBe(false);
    expect(profilSeitenzugriff('/vereinskleider/verrechnung', ['kleiderretouren:verwalten'])).toBe(false);
  });
  it('isoliert Verkaufshistorie von Verrechnung und Verkauf', () => {
    expect(profilSeitenzugriff('/vereinskleider/historie', ['kleiderhistorie:lesen'])).toBe(true);
    expect(profilSeitenzugriff('/vereinskleider/verrechnung', ['kleiderhistorie:lesen'])).toBe(false);
    expect(profilSeitenzugriff('/vereinskleider/verkauf', ['kleiderhistorie:lesen'])).toBe(false);
  });
  it('öffnet das Menü auch für reine Finanzprofile', () => {
    expect(profilSeitenzugriff('/vereinskleider', ['finanzen:lesen'])).toBe(true);
    expect(profilSeitenzugriff('/vereinskleider/verkauf', ['finanzen:lesen'])).toBe(false);
  });
});

import { rechteEnthalten, type Berechtigung } from '../../../src/lib/server/berechtigungen';
describe('Stammdaten Einzelrechte und Kompatibilität', () => {
  it.each(['mitglieder:lesen','mitglieder:erstellen','mitglieder:bearbeiten','mitglieder:status','mitglieder:importieren','mitglieder:erstbezug','rabatte:lesen','rabatte:erstellen','rabatte:bearbeiten'] as Berechtigung[])('isoliert %s', recht => {
    const alt = recht.startsWith('mitglieder:') ? 'mitglieder:verwalten' : 'rabatte:verwalten';
    expect(rechteEnthalten('admin', recht)).toBe(true);
    expect(rechteEnthalten('mitglied', recht)).toBe(false);
    expect(rechteEnthalten('mitglied', recht, [])).toBe(false);
    expect(rechteEnthalten('mitglied', recht, [recht])).toBe(true);
    expect(rechteEnthalten('mitglied', recht, [alt])).toBe(true);
    expect(rechteEnthalten('mitglied', recht, [alt === 'mitglieder:verwalten' ? 'rabatte:verwalten' : 'mitglieder:verwalten'])).toBe(false);
  });
  it.each(['kategorien:lesen','lagerorte:lesen','groessen:lesen','lieferanten:lesen','riegen:lesen'] as Berechtigung[])('prüft %s unabhängig', recht => {
    expect(rechteEnthalten('admin', recht)).toBe(true);
    expect(rechteEnthalten('mitglied', recht)).toBe(false);
    expect(rechteEnthalten('mitglied', recht, [recht])).toBe(true);
    expect(rechteEnthalten('mitglied', recht, [])).toBe(false);
  });
});
