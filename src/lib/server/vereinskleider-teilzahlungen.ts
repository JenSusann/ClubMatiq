/** Geldbeträge immer in Rappen verrechnen, nie unbekannte Preise als 0 interpretieren. */
export type Preisposition = {
  artikelId: string;
  groesseId: string | null;
  menge: number;
  einzelpreis: number | null;
  preisOffen: boolean;
  rabattRappen?: number;
};

export type Zahlungsstand = {
  faellig: number;
  bezahlt: number;
  restbetrag: number;
  offenePreispositionen: number;
  status: 'preis_offen' | 'teilweise_bezahlt' | 'offen' | 'bezahlt';
};

export class Zahlungsstandfehler extends Error {}

function rappen(wert: number): number {
  if (!Number.isFinite(wert) || wert < 0 || Math.abs(wert * 100 - Math.round(wert * 100)) > 0.000001) {
    throw new Zahlungsstandfehler('Ungültiger Geldbetrag.');
  }
  return Math.round(wert * 100);
}

/** Beträge mit noch unbekanntem Preis werden weder fällig noch als bezahlt markiert. */
export function berechneZahlungsstand(
  positionen: Preisposition[],
  zahlungen: { betrag: number }[]
): Zahlungsstand {
  let faelligRappen = 0;
  let offenePreispositionen = 0;
  for (const p of positionen) {
    if (!Number.isSafeInteger(p.menge) || p.menge <= 0) throw new Zahlungsstandfehler('Ungültige Menge.');
    const rabatt = p.rabattRappen ?? 0;
    if (!Number.isSafeInteger(rabatt) || rabatt < 0) throw new Zahlungsstandfehler('Ungültiger Geldbetrag für Rabatt.');
    if (p.preisOffen) {
      if (rabatt !== 0) throw new Zahlungsstandfehler('Offene Preise dürfen keinen Rabatt enthalten.');
      if (p.einzelpreis !== null) throw new Zahlungsstandfehler('Offene Preise dürfen keinen Betrag enthalten.');
      offenePreispositionen++;
    } else {
      if (p.einzelpreis === null) throw new Zahlungsstandfehler('Ein fälliger Preis fehlt.');
      const brutto = rappen(p.einzelpreis) * p.menge;
      if (!Number.isSafeInteger(brutto)) throw new Zahlungsstandfehler('Betrag ausserhalb des zulässigen Bereichs.');
      if (rabatt > brutto) throw new Zahlungsstandfehler('Ungültiger Geldbetrag für Rabatt oder Preis.');
      faelligRappen += brutto - rabatt;
    }
  }
  const bezahltRappen = zahlungen.reduce((summe, z) => summe + rappen(z.betrag), 0);
  if (!Number.isSafeInteger(faelligRappen) || !Number.isSafeInteger(bezahltRappen)) {
    throw new Zahlungsstandfehler('Betrag ausserhalb des zulässigen Bereichs.');
  }
  if (bezahltRappen > faelligRappen) throw new Zahlungsstandfehler('Zahlungen übersteigen fällige Beträge.');
  const restRappen = faelligRappen - bezahltRappen;
  return {
    faellig: faelligRappen / 100,
    bezahlt: bezahltRappen / 100,
    restbetrag: restRappen / 100,
    offenePreispositionen,
    status: offenePreispositionen > 0
      ? bezahltRappen > 0 ? 'teilweise_bezahlt' : 'preis_offen'
      : restRappen === 0 ? 'bezahlt' : bezahltRappen > 0 ? 'teilweise_bezahlt' : 'offen'
  };
}


/** Payment view for a corrected mixed sale. Refund liabilities remain separate from receivables. */
export function zahlungsstandNachTeilPreiskorrektur(
  saldo: ReturnType<typeof import('./vereinskleider-preiskorrektur-teilsaldo').berechneAktuellenTeilPreisSaldo>,
  bezahltRappen: number
) {
  if (![saldo.restbetragRappen, saldo.rueckerstattungOffenRappen, bezahltRappen]
      .every(n => Number.isSafeInteger(n) && n >= 0))
    throw new Zahlungsstandfehler('Ungültiger korrigierter Zahlungsstand.');
  return {
    restbetragBekannt: saldo.restbetragRappen / 100,
    rueckerstattungOffen: saldo.rueckerstattungOffenRappen / 100,
    zahlungsstatus: saldo.restbetragRappen === 0 ? 'bezahlt' as const
      : bezahltRappen > 0 ? 'teilweise_bezahlt' as const : 'offen' as const
  };
}
