import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  kosten: false,
  zugriff: false,
  projections: [] as { name: string; projection: Record<string, unknown> }[]
}));
vi.mock('../../../src/lib/server/berechtigungen', () => ({
  pruefeBerechtigung: () => m.zugriff ? new Response('Verboten', { status: 403 }) : null,
  hatBerechtigung: (_benutzer: unknown, recht: string) =>
    recht === 'kleiderbestand:einkaufspreise_lesen' && m.kosten
}));
vi.mock('../../../src/lib/server/mongodb', () => ({
  db: { collection: (name: string) => ({
    find: () => ({
      project: (projection: Record<string, unknown>) => {
        m.projections.push({ name, projection });
        return {
          sort: () => ({ toArray: async () => [] }),
          toArray: async () => name === 'vereinskleider_preise'
            ? [{ _id: 'p1', druckkosten: 18, verkaufspreis: 25, artikelId: 'a1' }]
            : []
        };
      }
    })
  }) }
}));
import { GET } from '../../../src/routes/api/vereinskleider/bestand/+server';

const aufruf = () => GET({ locals: { benutzer: { id: 'u1', rolle: 'mitglied', vereinId: 'v1' } } } as never);

describe('Vereinskleiderbestand: Einkaufskosten und Druckkosten', () => {
  beforeEach(() => { m.kosten = false; m.zugriff = false; m.projections = []; });

  it('verweigert fehlendes Bestandsrecht vor der Datenbankabfrage', async () => {
    m.zugriff = true;
    expect((await aufruf()).status).toBe(403);
    expect(m.projections).toHaveLength(0);
  });

  it('fragt Druckkosten und Einkaufspreise ohne Finanzrecht nicht ab', async () => {
    const antwort = await aufruf();
    expect(antwort.status).toBe(200);
    expect(antwort.headers.get('cache-control')).toBe('no-store');
    expect(m.projections.find(p => p.name === 'vereinskleider_preise')?.projection).not.toHaveProperty('druckkosten');
    expect(m.projections.find(p => p.name === 'artikel')?.projection).not.toHaveProperty('einzelwert');
    expect(m.projections.find(p => p.name === 'artikelvarianten')?.projection).not.toHaveProperty('einzelwert');
    expect(await antwort.text()).not.toContain('druckkosten');
  });

  it('liefert Druckkosten nur mit explizitem Einkaufspreisrecht', async () => {
    m.kosten = true;
    const antwort = await aufruf();
    expect(antwort.status).toBe(200);
    expect(m.projections.find(p => p.name === 'vereinskleider_preise')?.projection).toHaveProperty('druckkosten', 1);
    expect((await antwort.json()).preise[0].druckkosten).toBe(18);
  });
});
