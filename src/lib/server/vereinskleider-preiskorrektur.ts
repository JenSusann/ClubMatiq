import { korrekturRappen } from './verrechnungskorrekturen';

/** Reine Berechnung für eine Position ohne Rabatt oder frühere Wertkorrektur.
 * Komplexere Positionen benötigen eine gesonderte Berechnung vor der Freigabe.
 */
export function berechnePreisDifferenz(bisher: number, neu: number, menge: number) {
  const altRappen = korrekturRappen(bisher);
  const neuRappen = korrekturRappen(neu);
  if (!Number.isSafeInteger(menge) || menge <= 0) throw new Error('Ungültige Menge.');
  const bisherRappen = altRappen * menge;
  const neuGesamtRappen = neuRappen * menge;
  if (![bisherRappen, neuGesamtRappen].every(Number.isSafeInteger)) throw new Error('Betrag zu gross.');
  const differenzRappen = bisherRappen - neuGesamtRappen;
  return {
    bisherRappen, neuRappen: neuGesamtRappen, differenzRappen,
    typ: differenzRappen > 0 ? 'preissenkung' as const :
      differenzRappen < 0 ? 'preiserhoehung' as const : 'unveraendert' as const
  };
}
