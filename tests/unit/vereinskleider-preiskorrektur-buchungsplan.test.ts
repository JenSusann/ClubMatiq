import { describe, it, expect } from 'vitest';
import { erstellePreisBuchungsplan, gruppierePreisBuchungsplan } from '../../src/lib/server/vereinskleider-preiskorrektur-buchungsplan';

const teil = (belegId: string | null = 'r') => ({ belegId, bisherNettoRappen: 8500, neuNettoRappen: 7500, nettoDifferenzRappen: 1000 });
const position = (positionsIndex = 0, belegId: string | null = 'r') => ({
  verkaufId: 'v', positionsIndex, nettoDifferenzRappen: 1000, belegZuordnungStatus: 'zugeordnet', belegAufteilung: [teil(belegId)]
});
const beleg = (bezahltRappen = 0) => ({ belegId: 'r', verkaufId: 'v', gesamtRappen: 17000, bezahltRappen, gutgeschriebenRappen: 0, rueckerstattetRappen: 0 });
describe('Preis-Buchungsplan', () => {
  it('gruppiert mehrere Positionen derselben Rechnung und trennt offene Positionen', () => {
    const r = erstellePreisBuchungsplan([position(), position(1), position(2, null)], [beleg()], []);
    expect(r.totalRappen).toBe(3000);
    expect(r.gutschriften).toHaveLength(1);
    expect(r.gutschriften[0]).toMatchObject({ korrekturRappen: 2000, saldo: { restbetragRappen: 15000, status: 'offen' } });
    expect(r.offen).toEqual([{ verkaufId: 'v', positionsIndex: 2, korrekturRappen: 1000 }]);
    expect(r.protokoll).toHaveLength(3);
  });
  it.each([[0, 16000, 0, 'offen'], [5000, 11000, 0, 'teilweise_bezahlt'], [16500, 0, 500, 'bezahlt'], [17000, 0, 1000, 'bezahlt']] as const)(
    'berechnet Saldo bei Zahlung %i', (bezahlt, rest, rueck, status) => {
      expect(erstellePreisBuchungsplan([position()], [beleg(bezahlt)], []).gutschriften[0].saldo)
        .toMatchObject({ restbetragRappen: rest, rueckerstattungOffenRappen: rueck, status });
    });
  it('berücksichtigt bisherige Gutschriften und Rückerstattungen', () => {
    const b = { ...beleg(17000), gutgeschriebenRappen: 2000, rueckerstattetRappen: 500 };
    expect(erstellePreisBuchungsplan([position()], [b], []).gutschriften[0].saldo)
      .toMatchObject({ gutgeschriebenRappen: 3000, rueckerstattungOffenRappen: 2500 });
  });
  it('schliesst den gesamten ausgewählten Verkauf aus', () => {
    const r = erstellePreisBuchungsplan([position(), { ...position(1, null), verkaufId: 'w' }], [beleg()], ['v']);
    expect(r.totalRappen).toBe(1000);
    expect(r.gutschriften).toEqual([]);
  });
  it.each(['unbekannt', 'doppelt', 'alle'])('verwirft ungültige Ausschlüsse: %s', fall => {
    expect(() => erstellePreisBuchungsplan([position()], [beleg()], fall === 'unbekannt' ? ['x'] : fall === 'doppelt' ? ['v', 'v'] : ['v'])).toThrow();
  });
  it.each(['status', 'null', 'negativ', 'index', 'doppelt', 'summe', 'teil', 'leer', 'teilDoppelt', 'fremd', 'fehlend', 'belegDoppelt', 'saldo'])(
    'verwirft inkonsistente Buchungsbasis: %s', fall => {
      const p = position(), b = beleg();
      const ps: Parameters<typeof erstellePreisBuchungsplan>[0][number][] = [p], bs = [b];
      if (fall === 'status') p.belegZuordnungStatus = 'pruefung_erforderlich';
      if (fall === 'null') ps[0] = { ...p, nettoDifferenzRappen: null };
      if (fall === 'negativ') p.nettoDifferenzRappen = -1000;
      if (fall === 'index') p.positionsIndex = -1;
      if (fall === 'doppelt') ps.push(position());
      if (fall === 'summe') p.nettoDifferenzRappen = 999;
      if (fall === 'teil') p.belegAufteilung[0].neuNettoRappen = 7501;
      if (fall === 'leer') p.belegAufteilung = [];
      if (fall === 'teilDoppelt') p.belegAufteilung.push(teil());
      if (fall === 'fremd') b.verkaufId = 'fremd';
      if (fall === 'fehlend') bs.pop();
      if (fall === 'belegDoppelt') bs.push(beleg());
      if (fall === 'saldo') b.gutgeschriebenRappen = 16500;
      expect(() => erstellePreisBuchungsplan(ps, bs, [])).toThrow();
    });
});


describe('Verkaufsgruppen für Preisbuchung', () => {
  it('trennt offene und verrechnete Teilmengen derselben Position', () => {
    const p = { ...position(), nettoDifferenzRappen: 2000, belegAufteilung: [teil(), teil(null)] };
    const plan = erstellePreisBuchungsplan([p], [beleg()], []);
    expect(gruppierePreisBuchungsplan(plan)).toEqual([{
      verkaufId: 'v', offen: plan.offen, gutschriften: plan.gutschriften, protokoll: plan.protokoll,
      offenRappen: 1000, gutschriftRappen: 1000, totalRappen: 2000, teilweiseVerrechnet: true
    }]);
  });
  it('trennt verschiedene Verkäufe ohne falsche Mischklassifikation', () => {
    const plan = erstellePreisBuchungsplan([position(), { ...position(0, null), verkaufId: 'w' }], [beleg()], []);
    expect(gruppierePreisBuchungsplan(plan)).toEqual([
      expect.objectContaining({ verkaufId: 'w', offenRappen: 1000, gutschriftRappen: 0, teilweiseVerrechnet: false }),
      expect.objectContaining({ verkaufId: 'v', offenRappen: 0, gutschriftRappen: 1000, teilweiseVerrechnet: false })
    ]);
  });
  it('erkennt gemischte Belegzuordnung auch bei unverändertem offenen Nettobetrag', () => {
    const p = { ...position(), belegAufteilung: [teil(), { belegId: null, bisherNettoRappen: 0, neuNettoRappen: 0, nettoDifferenzRappen: 0 }] };
    const plan = erstellePreisBuchungsplan([p], [beleg()], []);
    expect(gruppierePreisBuchungsplan(plan)[0]).toMatchObject({ teilweiseVerrechnet: true, offenRappen: 0, totalRappen: 1000 });
  });
  it('verwirft Abweichungen vom Buchungsprotokoll', () => {
    const plan = erstellePreisBuchungsplan([position(0, null)], [], []);
    plan.offen[0].korrekturRappen = 999;
    expect(() => gruppierePreisBuchungsplan(plan)).toThrow('Verkaufsgruppe weicht vom Buchungsprotokoll ab.');
  });
  it('übernimmt ausgeschlossene Verkäufe nicht', () => {
    const plan = erstellePreisBuchungsplan([position(), { ...position(0, null), verkaufId: 'w' }], [beleg()], ['v']);
    expect(gruppierePreisBuchungsplan(plan).map(g => g.verkaufId)).toEqual(['w']);
  });
});
