/** All amounts are integer Rappen. Existing invoice principal remains unchanged. */
export function berechnePreisTeilSaldo(e: {
  offenBisherRappen: number; offenKorrekturRappen: number; offenBezahltRappen: number;
  belege: readonly { gesamtRappen: number; bezahltRappen: number; gutgeschriebenRappen: number;
    korrekturRappen: number; rueckerstattetRappen: number }[];
}) {
  const gueltig = (n: number) => Number.isSafeInteger(n) && n >= 0;
  if (![e.offenBisherRappen, e.offenKorrekturRappen, e.offenBezahltRappen].every(gueltig) ||
      e.offenKorrekturRappen > e.offenBisherRappen || e.offenBezahltRappen > e.offenBisherRappen)
    throw new Error('Ungültiger offener Verkaufssaldo.');
  const offenNeuRappen = e.offenBisherRappen - e.offenKorrekturRappen;
  const offenRestRappen = Math.max(0, offenNeuRappen - e.offenBezahltRappen);
  const offenUeberzahlungRappen = Math.max(0, e.offenBezahltRappen - offenNeuRappen);
  let belegRestRappen = 0, belegRueckerstattungRappen = 0;
  for (const b of e.belege) {
    if (![b.gesamtRappen, b.bezahltRappen, b.gutgeschriebenRappen, b.korrekturRappen, b.rueckerstattetRappen].every(gueltig) ||
        b.gutgeschriebenRappen + b.korrekturRappen > b.gesamtRappen ||
        b.bezahltRappen > b.gesamtRappen ||
        b.rueckerstattetRappen > Math.max(0, b.bezahltRappen - b.gesamtRappen + b.gutgeschriebenRappen))
      throw new Error('Ungültiger Teilrechnungssaldo.');
    const netto = b.gesamtRappen - b.gutgeschriebenRappen - b.korrekturRappen;
    belegRestRappen += Math.max(0, netto - b.bezahltRappen);
    belegRueckerstattungRappen += Math.max(0, b.bezahltRappen - netto - b.rueckerstattetRappen);
  }
  const restbetragRappen = offenRestRappen + belegRestRappen;
  const rueckerstattungOffenRappen = offenUeberzahlungRappen + belegRueckerstattungRappen;
  if (![restbetragRappen, rueckerstattungOffenRappen].every(gueltig)) throw new Error('Teilrechnungssaldo zu gross.');
  return { offenNeuRappen, offenRestRappen, offenUeberzahlungRappen, belegRestRappen,
    belegRueckerstattungRappen, restbetragRappen, rueckerstattungOffenRappen };
}


/** Reconcile explicit historical balances before any mixed-sale write. */
export function rekonstruierePreisTeilSaldo(e: {
  verkaufId: string; gesamtRappen: number; bezahltRappen: number; offeneKorrekturenRappen?: number;
  belege: readonly { belegId: string; verkaufId: string; gesamtRappen: number; bezahltRappen: number;
    gutgeschriebenRappen: number; rueckerstattetRappen: number }[];
  gruppe: ReturnType<typeof import('./vereinskleider-preiskorrektur-buchungsplan').gruppierePreisBuchungsplan>[number];
}) {
  const { gruppe, belege } = e;
  if (!e.verkaufId || gruppe.verkaufId !== e.verkaufId ||
      new Set(belege.map(b => b.belegId)).size !== belege.length ||
      belege.some(b => !b.belegId || b.verkaufId !== e.verkaufId) ||
      gruppe.protokoll.some(p => p.belegId !== null && !belege.some(b => b.belegId === p.belegId)) ||
      gruppe.gutschriften.some(g => !belege.some(b => b.belegId === g.belegId)))
    throw new Error('Teilrechnungen nicht eindeutig zugeordnet.');
  if (![e.gesamtRappen, e.bezahltRappen].every(n => Number.isSafeInteger(n) && n >= 0))
    throw new Error('Ungültiger historischer Verkaufssaldo.');
  const bisherKorrigiert = e.offeneKorrekturenRappen ?? 0;
  if (!Number.isSafeInteger(bisherKorrigiert) || bisherKorrigiert < 0) throw new Error('Ungültige Korrekturhistorie.');
  const offenBisherRappen = e.gesamtRappen - belege.reduce((s,b) => s+b.gesamtRappen,0) - bisherKorrigiert;
  const offenBezahltRappen = e.bezahltRappen - belege.reduce((s,b) => s+b.bezahltRappen,0);
  if (gruppe.protokoll.filter(p => p.belegId === null).reduce((s,p) => s+p.bisherNettoRappen,0) > offenBisherRappen)
    throw new Error('Offene Positionsbasis übersteigt Verkaufssaldo.');
  return berechnePreisTeilSaldo({ offenBisherRappen, offenBezahltRappen,
    offenKorrekturRappen: gruppe.offenRappen,
    belege: belege.map(b => ({ ...b, korrekturRappen: gruppe.gutschriften.find(g => g.belegId === b.belegId)?.korrekturRappen ?? 0 })) });
}


/** Current balance after persisted adjustments, without subtracting invoice credits twice.
 * Only use while the original invoice allocations and open principal remain unchanged.
 */
export function berechneAktuellenTeilPreisSaldo(e: {
  gesamtRappen: number; bezahltRappen: number; offeneKorrekturenRappen: number;
  belege: readonly { gesamtRappen: number; bezahltRappen: number;
    gutgeschriebenRappen: number; rueckerstattetRappen: number }[];
}) {
  if (![e.gesamtRappen, e.bezahltRappen].every(n => Number.isSafeInteger(n) && n >= 0))
    throw new Error('Ungültiger historischer Verkaufssaldo.');
  return berechnePreisTeilSaldo({
    offenBisherRappen: e.gesamtRappen - e.belege.reduce((s,b) => s+b.gesamtRappen,0),
    offenBezahltRappen: e.bezahltRappen - e.belege.reduce((s,b) => s+b.bezahltRappen,0),
    offenKorrekturRappen: e.offeneKorrekturenRappen,
    belege: e.belege.map(b => ({ ...b, korrekturRappen: 0 }))
  });
}
