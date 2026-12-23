import { describe, it, expect } from 'vitest';
import { validiereManuellesMitglied } from '../../src/lib/server/manuelle-mitglieder';
import { ermittleRiegen } from '../../src/lib/server/riegenzuordnung';
import { erstbezugsstatus } from '../../src/lib/server/erstbezugsstatus';

describe('Manuelle Mitglieder', () => {
  it('normalisiert Namen und dedupliziert Riegen', () => {
    expect(validiereManuellesMitglied({ vorname: ' Anna ', nachname: ' Muster ', riegen: ['TI', ' TI '] })).toEqual({
      vorname: 'Anna', nachname: 'Muster', anrede: '', adresse: '', plz: '', ort: '', riegen: ['TI']
    });
  });
  it.each([null, [], {}, { vorname: 'Anna', nachname: ' ' }, { vorname: 'Anna', nachname: 'Muster', riegen: [1] }])('verwirft ungültige Eingabe %j', eingabe => {
    expect(() => validiereManuellesMitglied(eingabe)).toThrow();
  });
  it('übernimmt keine fremden Systemfelder', () => {
    expect(validiereManuellesMitglied({ vorname: 'Anna', nachname: 'Muster', vereinId: 'fremd', clubdeskId: '123', aktiv: false })).not.toHaveProperty('vereinId');
  });
  it('berücksichtigt nur aktive direkt zugewiesene Riegen', () => {
    expect(ermittleRiegen({ herkunft: 'manuell', riegen: ['TI', 'TU', 'unbekannt'] }, [], [
      { _id: '1', name: 'TI', aktiv: true }, { _id: '2', name: 'TU', aktiv: false }
    ])).toEqual(['TI']);
  });
});

describe('Erstbezugsstatus', () => {
  const regel = { _id: 'r1', name: 'T-Shirt', anspruchsgruppe: 'shirt', artikelIds: ['a1'], riegen: ['TI'], rabattart: 'fixpreis', geltungsbereich: 'artikel', maximaleMenge: 1 };
  const mitglied = { aktiv: true, riegen: ['TI'] };
  const heute = '2026-12-06';
  it('zeigt einen verfügbaren Anspruch', () => {
    expect(erstbezugsstatus(mitglied, [regel], [], heute)[0].status).toBe('verfuegbar');
  });
  it.each(['gruppe:shirt', 'r1', 'a1'])('erkennt historischen Nachweis %s', id => {
    expect(erstbezugsstatus({ ...mitglied, erstbezugsRabattIds: [id] }, [regel], [], heute)[0].status).toBe('beansprucht');
  });
  it('erkennt fehlende Riegenberechtigung', () => {
    expect(erstbezugsstatus({ ...mitglied, riegen: ['TU'] }, [regel], [], heute)[0].status).toBe('nicht_berechtigt');
  });
  it('erkennt inaktive Mitglieder', () => {
    expect(erstbezugsstatus({ ...mitglied, aktiv: false }, [regel], [], heute)[0].status).toBe('nicht_berechtigt');
  });
  it('berücksichtigt abgelaufene und deaktivierte Regeln', () => {
    expect(erstbezugsstatus(mitglied, [{ ...regel, gueltigBis: '2026-12-05' }], [], heute)[0].status).toBe('nicht_berechtigt');
    expect(erstbezugsstatus(mitglied, [{ ...regel, aktiv: false }], [], heute)[0].status).toBe('nicht_berechtigt');
  });
  it('fasst Regeln derselben Anspruchsgruppe zusammen', () => {
    expect(erstbezugsstatus(mitglied, [regel, { ...regel, _id: 'r2' }], [], heute)).toHaveLength(1);
  });
  it('erkennt historische Kategorieartikel', () => {
    expect(erstbezugsstatus({ ...mitglied, erstbezugsRabattIds: ['a2'] }, [{ ...regel, kategorieIds: ['k1'] }], [{ _id: 'a2', kategorieId: 'k1' }], heute)[0].status).toBe('beansprucht');
  });
});
