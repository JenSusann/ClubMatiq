/** Alle Eingabebeträge in ganzzahligen Rappen. */
export function berechneBelegkorrektur(
  gesamt: number, bezahlt: number, bisherGutgeschrieben: number, korrektur: number, bisherRueckerstattet = 0
) {
  if (![gesamt, bezahlt, bisherGutgeschrieben, korrektur, bisherRueckerstattet].every(n => Number.isSafeInteger(n) && n >= 0) ||
      bisherRueckerstattet > Math.max(0, bezahlt - (gesamt - bisherGutgeschrieben)) ||
      bezahlt > gesamt || bisherGutgeschrieben > gesamt || korrektur > gesamt - bisherGutgeschrieben) {
    throw new Error('Ungültige Belegkorrektur.');
  }
  const gutgeschrieben = bisherGutgeschrieben + korrektur;
  const netto = gesamt - gutgeschrieben;
  const effektivBezahlt = bezahlt - bisherRueckerstattet;
  return {
    gutgeschriebenRappen: gutgeschrieben,
    nettoRappen: netto,
    restbetragRappen: Math.max(0, netto - effektivBezahlt),
    rueckerstattungOffenRappen: Math.max(0, effektivBezahlt - netto),
    status: netto === 0 ? 'storniert' as const :
      effektivBezahlt >= netto ? 'bezahlt' as const :
      effektivBezahlt > 0 ? 'teilweise_bezahlt' as const : 'offen' as const
  };
}
