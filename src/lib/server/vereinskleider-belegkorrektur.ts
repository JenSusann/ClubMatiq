/** Alle Eingabebeträge in ganzzahligen Rappen. */
export function berechneBelegkorrektur(
  gesamt: number, bezahlt: number, bisherGutgeschrieben: number, korrektur: number
) {
  if (![gesamt, bezahlt, bisherGutgeschrieben, korrektur].every(n => Number.isSafeInteger(n) && n >= 0) ||
      bezahlt > gesamt || bisherGutgeschrieben > gesamt || korrektur > gesamt - bisherGutgeschrieben) {
    throw new Error('Ungültige Belegkorrektur.');
  }
  const gutgeschrieben = bisherGutgeschrieben + korrektur;
  const netto = gesamt - gutgeschrieben;
  return {
    gutgeschriebenRappen: gutgeschrieben,
    nettoRappen: netto,
    restbetragRappen: Math.max(0, netto - bezahlt),
    rueckerstattungOffenRappen: Math.max(0, bezahlt - netto),
    status: netto === 0 ? 'storniert' as const :
      bezahlt >= netto ? 'bezahlt' as const :
      bezahlt > 0 ? 'teilweise_bezahlt' as const : 'offen' as const
  };
}
