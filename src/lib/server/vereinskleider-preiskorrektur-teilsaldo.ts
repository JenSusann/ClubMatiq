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
