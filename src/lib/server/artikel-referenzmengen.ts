/** Historische Mengen niemals durch Number(...) stillschweigend umwandeln. */
function nichtNegativeMenge(wert: unknown): wert is number {
  return typeof wert === 'number' && Number.isSafeInteger(wert) && wert >= 0;
}

/** Ungültige oder fehlende Sollmengen blockieren genauso wie offene Mengen. */
export function offeneOderInkonsistenteAusleihe(a: Record<string, unknown>): boolean {
  if (!nichtNegativeMenge(a.menge) || a.menge === 0) return true;
  const rueckgaben = a.rueckgaben ?? [];
  if (!Array.isArray(rueckgaben)) return true;
  let summe = 0;
  for (const r of rueckgaben) {
    if (!r || !nichtNegativeMenge(r.menge) || r.menge === 0) return true;
    summe += r.menge;
    if (!Number.isSafeInteger(summe) || summe > a.menge) return true;
  }
  return summe !== a.menge;
}

/** 0/0/0 ist eine vollständig stornierte Position; fehlende Teilmengen sind historisch 0. */
export function offeneOderInkonsistenteKundenposition(p: Record<string, unknown>): boolean {
  if (p.verkaufsart === 'direkt') return false;
  if (p.verkaufsart !== 'bestellung') return true;
  const uebergeben = p.uebergebenMenge ?? 0;
  const reserviert = p.reserviertMenge ?? 0;
  if (!nichtNegativeMenge(p.menge) || !nichtNegativeMenge(uebergeben) ||
      !nichtNegativeMenge(reserviert) || uebergeben > p.menge ||
      reserviert > p.menge - uebergeben) return true;
  return uebergeben !== p.menge;
}
