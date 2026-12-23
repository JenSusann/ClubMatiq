import { berechneBelegkorrektur } from './vereinskleider-belegkorrektur';

type Teil = { belegId: string | null; bisherNettoRappen: number; neuNettoRappen: number; nettoDifferenzRappen: number };
type Position = { verkaufId: string; positionsIndex: number; nettoDifferenzRappen: number | null;
  belegZuordnungStatus: string; belegAufteilung: readonly Teil[] };
type Beleg = { belegId: string; verkaufId: string; gesamtRappen: number; bezahltRappen: number;
  gutgeschriebenRappen: number; rueckerstattetRappen: number };

export function erstellePreisBuchungsplan(positionen: readonly Position[], belege: readonly Beleg[], ausgeschlossen: readonly string[]) {
  const ids = new Set(positionen.map(p => p.verkaufId));
  if (ausgeschlossen.some(id => !ids.has(id)) || new Set(ausgeschlossen).size !== ausgeschlossen.length)
    throw new Error('Ungültiger Ausschluss.');
  const gesehen = new Set<string>();
  const gruppen = new Map<string, { beleg: Beleg; korrekturRappen: number }>();
  const offen: { verkaufId: string; positionsIndex: number; korrekturRappen: number }[] = [];
  const protokoll: (Teil & { verkaufId: string; positionsIndex: number })[] = [];
  let totalRappen = 0;
  for (const p of positionen) {
    if (ausgeschlossen.includes(p.verkaufId)) continue;
    const key = JSON.stringify([p.verkaufId, p.positionsIndex]);
    if (!p.verkaufId || !Number.isSafeInteger(p.positionsIndex) || p.positionsIndex < 0 || gesehen.has(key) ||
        p.belegZuordnungStatus !== 'zugeordnet' || p.nettoDifferenzRappen === null ||
        !Number.isSafeInteger(p.nettoDifferenzRappen) || p.nettoDifferenzRappen < 0 || !p.belegAufteilung.length)
      throw new Error('Position nicht eindeutig korrigierbar.');
    gesehen.add(key);
    const teilIds = new Set<string | null>();
    let summe = 0;
    for (const t of p.belegAufteilung) {
      if (teilIds.has(t.belegId) || ![t.bisherNettoRappen, t.neuNettoRappen, t.nettoDifferenzRappen].every(n => Number.isSafeInteger(n) && n >= 0) ||
          t.bisherNettoRappen - t.neuNettoRappen !== t.nettoDifferenzRappen)
        throw new Error('Ungültige Belegaufteilung.');
      teilIds.add(t.belegId);
      summe += t.nettoDifferenzRappen;
      if (t.belegId !== null) {
        const treffer = belege.filter(b => b.belegId === t.belegId);
        if (treffer.length !== 1 || treffer[0].verkaufId !== p.verkaufId) throw new Error('Beleg nicht eindeutig.');
        if (t.nettoDifferenzRappen > 0) {
          const g = gruppen.get(t.belegId) ?? { beleg: treffer[0], korrekturRappen: 0 };
          g.korrekturRappen += t.nettoDifferenzRappen;
          gruppen.set(t.belegId, g);
        }
      } else if (t.nettoDifferenzRappen > 0) {
        offen.push({ verkaufId: p.verkaufId, positionsIndex: p.positionsIndex, korrekturRappen: t.nettoDifferenzRappen });
      }
      protokoll.push({ ...t, verkaufId: p.verkaufId, positionsIndex: p.positionsIndex });
    }
    if (!Number.isSafeInteger(summe) || summe !== p.nettoDifferenzRappen) throw new Error('Positionssumme weicht ab.');
    totalRappen += summe;
  }
  if (!Number.isSafeInteger(totalRappen) || totalRappen <= 0) throw new Error('Keine gültige Preissenkung.');
  const gutschriften = [...gruppen.values()].map(({ beleg: b, korrekturRappen }) => ({
    belegId: b.belegId, verkaufId: b.verkaufId, korrekturRappen,
    saldo: berechneBelegkorrektur(b.gesamtRappen, b.bezahltRappen, b.gutgeschriebenRappen, korrekturRappen, b.rueckerstattetRappen)
  }));
  return { totalRappen, offen, gutschriften, protokoll };
}


/** Separate open and invoiced amounts per sale without losing position-level provenance. */
export function gruppierePreisBuchungsplan(plan: ReturnType<typeof erstellePreisBuchungsplan>) {
  const ids = new Set([...plan.offen.map(t => t.verkaufId), ...plan.gutschriften.map(t => t.verkaufId)]);
  return [...ids].map(verkaufId => {
    const offen = plan.offen.filter(t => t.verkaufId === verkaufId);
    const gutschriften = plan.gutschriften.filter(t => t.verkaufId === verkaufId);
    const protokoll = plan.protokoll.filter(t => t.verkaufId === verkaufId);
    const offenRappen = offen.reduce((s,t) => s + t.korrekturRappen, 0);
    const gutschriftRappen = gutschriften.reduce((s,t) => s + t.korrekturRappen, 0);
    const totalRappen = offenRappen + gutschriftRappen;
    if (totalRappen !== protokoll.reduce((s,t) => s + t.nettoDifferenzRappen, 0))
      throw new Error('Verkaufsgruppe weicht vom Buchungsprotokoll ab.');
    return { verkaufId, offen, gutschriften, protokoll, offenRappen, gutschriftRappen, totalRappen,
      teilweiseVerrechnet: protokoll.some(t => t.belegId === null) && protokoll.some(t => t.belegId !== null) };
  });
}
