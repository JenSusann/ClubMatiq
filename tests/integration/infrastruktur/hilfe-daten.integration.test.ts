import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { describe, expect, it } from 'vitest';
import { gruppiereHilfeArtikel, hilfeArtikel, hilfeGruppen } from '../../../src/lib/hilfe';

describe('Hilfebereich: Konsistenz der Inhalte', () => {
  it('enthält Hilfeartikel und definierte Gruppen', () => {
    expect(hilfeArtikel.length).toBeGreaterThan(0);
    expect(hilfeGruppen.length).toBeGreaterThan(0);
  });
  it('verwendet eindeutige, URL-taugliche Slugs', () => {
    const slugs = hilfeArtikel.map((a) => a.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  });
  it('enthält keine doppelten Gruppen', () => {
    expect(new Set(hilfeGruppen).size).toBe(hilfeGruppen.length);
  });
  it('ordnet jeden Artikel einer existierenden Gruppe zu', () => {
    for (const artikel of hilfeArtikel) expect(hilfeGruppen).toContain(artikel.gruppe);
  });
  it('enthält für jeden Artikel die Pflichtinformationen', () => {
    for (const artikel of hilfeArtikel) {
      for (const feld of ['slug', 'titel', 'gruppe', 'beschreibung', 'rollen'] as const) {
        expect(artikel[feld].trim(), `${artikel.slug}: ${feld}`).not.toBe('');
      }
      expect(artikel.abschnitte.length, artikel.slug).toBeGreaterThan(0);
    }
  });
  it('enthält in jedem Abschnitt einen Titel und verständlichen Inhalt', () => {
    for (const artikel of hilfeArtikel) for (const abschnitt of artikel.abschnitte) {
      expect(abschnitt.titel.trim(), artikel.slug).not.toBe('');
      const textVorhanden = typeof abschnitt.text === 'string' && abschnitt.text.trim().length > 0;
      const schritteVorhanden = Array.isArray(abschnitt.schritte) && abschnitt.schritte.length > 0;
      expect(textVorhanden || schritteVorhanden, `${artikel.slug}: ${abschnitt.titel}`).toBe(true);
      if (abschnitt.schritte) for (const schritt of abschnitt.schritte) expect(schritt.trim()).not.toBe('');
    }
  });
  it('verwendet nur vorhandene lokale Hilfebilder mit Alternativtext', () => {
    for (const artikel of hilfeArtikel) for (const abschnitt of artikel.abschnitte) for (const bild of abschnitt.bilder ?? []) {
      expect(bild.src).toMatch(/^\/hilfe\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.(?:png|webp|jpg)$/);
      expect(bild.alt.trim()).not.toBe('');
      expect(existsSync(resolve('static', bild.src.slice(1))), bild.src).toBe(true);
    }
  });
  it('bindet alle bereitgestellten lokalen Hilfebilder in Hilfeartikel ein', () => {
    const root = resolve('static', 'hilfe');
    const bildDateien = (ordner: string): string[] =>
      readdirSync(ordner, { withFileTypes: true }).flatMap((eintrag) => {
        const pfad = join(ordner, eintrag.name);
        return eintrag.isDirectory() ? bildDateien(pfad) : /\.(?:png|webp|jpg)$/.test(eintrag.name) ? [pfad] : [];
      });
    const vorhandene = bildDateien(root).map((pfad) => '/hilfe/' + relative(root, pfad).split(sep).join('/'));
    const referenzen = new Set(hilfeArtikel.flatMap((artikel) =>
      artikel.abschnitte.flatMap((abschnitt) => (abschnitt.bilder ?? []).map((bild) => bild.src))));
    expect(vorhandene.length).toBeGreaterThan(0);
    expect([...referenzen].sort()).toEqual(vorhandene.sort());
  });
  it('führt jedes eingebundene Hilfebild im Screenshot-Katalog mit Artikel, Abschnitt und Alternativtext', () => {
    const katalog = readFileSync(resolve('docs', 'testing', 'Hilfe-Screenshot-Katalog.md'), 'utf8');
    const dokumentierteBilder = katalog.split('\n').filter((zeile) => zeile.startsWith('| ') && zeile.includes('`static/hilfe/'));
    const erwarteteBilder = hilfeArtikel.flatMap((artikel) => artikel.abschnitte.flatMap((abschnitt) =>
      (abschnitt.bilder ?? []).map((bild) => `| ${artikel.slug} | ${abschnitt.titel} | \`static${bild.src}\` | ${bild.alt} |`)));
    expect(dokumentierteBilder.sort()).toEqual(erwarteteBilder.sort());
  });
  it('enthält die zentralen Hilfeartikel', () => {
    const slugs = hilfeArtikel.map((a) => a.slug);
    for (const slug of ['erste-schritte', 'rollen-berechtigungen', 'inventar', 'ausleihen', 'inventur', 'vereinskleider']) {
      expect(slugs).toContain(slug);
    }
  });
});

describe('Hilfebereich: Bereichsnavigation und Suche', () => {
  it('liefert alle Gruppen in der vorgesehenen Reihenfolge mit eindeutigen Sprungzielen', () => {
    const bereiche = gruppiereHilfeArtikel('');
    expect(bereiche.map((bereich) => bereich.gruppe)).toEqual(hilfeGruppen);
    expect(new Set(bereiche.map((bereich) => bereich.id)).size).toBe(bereiche.length);
    expect(bereiche.map((bereich) => bereich.id)).toContain('hilfe-gruppe-administration');
    expect(bereiche.flatMap((bereich) => bereich.artikel.map((artikel) => artikel.slug)).sort())
      .toEqual(hilfeArtikel.map((artikel) => artikel.slug).sort());
    for (const bereich of bereiche) {
      expect(bereich.id).toMatch(/^hilfe-gruppe-[a-z0-9-]+$/);
      expect(bereich.artikel.every((artikel) => artikel.gruppe === bereich.gruppe)).toBe(true);
    }
  });

  it('zeigt bei der Suche nur Gruppen und Sprungziele mit passenden Artikeln', () => {
    const bereiche = gruppiereHilfeArtikel('  VEREINSEINSTELLUNGEN UND VEREINSLOGO  ');
    expect(bereiche.map((bereich) => bereich.id)).toEqual(['hilfe-gruppe-administration']);
    expect(bereiche[0]?.artikel.map((artikel) => artikel.titel)).toContain('Vereinseinstellungen und Vereinslogo');
  });

  it('durchsucht weiterhin Inhalte und Schritte der Anleitungen', () => {
    const artikel = hilfeArtikel.find((eintrag) => eintrag.slug === 'session-passwort');
    expect(artikel).toBeDefined();
    expect(gruppiereHilfeArtikel('Behandle Startpasswörter vertraulich').flatMap((bereich) => bereich.artikel))
      .toContainEqual(artikel);
  });

  it('zeigt bei einer Suche ohne Treffer keine Sprungziele und stellt sie bei leerer Suche wieder her', () => {
    expect(gruppiereHilfeArtikel('kein-treffer-hc-navigation-xyz')).toEqual([]);
    expect(gruppiereHilfeArtikel('   ')).toEqual(gruppiereHilfeArtikel(''));
  });
});
