export type Bestellfilter = {
  suche: string;
  status: string;
  artikelId: string;
  groesse: string;
  mitglied: string;
  riege: string;
  zahlungsstatus: string;
  verfuegbarkeit: string;
  von: string;
  bis: string;
};

export type Filterposition = {
  artikelId: string;
  artikelname: string;
  groesseId: string | null;
  kaeufer: string;
  bemerkung?: string;
  riegen: string[];
  status: string;
  zahlungsstatus: string;
  erstelltAm: string;
  offen: number;
};

export function standardBestellfilter(): Bestellfilter {
  return { suche: '', status: 'offen', artikelId: '', groesse: '', mitglied: '', riege: '',
    zahlungsstatus: '', verfuegbarkeit: '', von: '', bis: '' };
}

export function verfuegbarkeitsstatus(offen: number, verfuegbar: number | null): string {
  if (offen === 0) return 'erledigt';
  if (verfuegbar === null) return 'unbekannt';
  if (verfuegbar >= offen) return 'voll';
  return verfuegbar > 0 ? 'teilweise' : 'keine';
}

const datumFormat = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Zurich', year: 'numeric', month: '2-digit', day: '2-digit'
});

export function bestellungenFiltern<T extends Filterposition>(
  positionen: T[], f: Bestellfilter,
  groesseName: (id: string | null) => string,
  verfuegbar: (b: T) => number | null
): T[] {
  const suche = f.suche.trim().toLocaleLowerCase('de-CH');
  return positionen.filter(b => {
    if (f.status !== 'alle' && b.status !== f.status &&
        !(f.status === 'offen' && b.status === 'teilweise')) return false;
    if (f.artikelId && b.artikelId !== f.artikelId) return false;
    if (f.groesse && (b.groesseId ?? 'ohne') !== f.groesse) return false;
    if (f.mitglied && b.kaeufer !== f.mitglied) return false;
    if (f.riege && !b.riegen.includes(f.riege)) return false;
    if (f.zahlungsstatus && b.zahlungsstatus !== f.zahlungsstatus) return false;
    if (suche && ![b.kaeufer, b.bemerkung ?? '', b.artikelname, ...b.riegen, groesseName(b.groesseId)]
      .some(wert => wert.toLocaleLowerCase('de-CH').includes(suche))) return false;
    if (f.von || f.bis) {
      const datum = new Date(b.erstelltAm);
      if (Number.isNaN(datum.getTime())) return false;
      const tag = datumFormat.format(datum);
      if ((f.von && tag < f.von) || (f.bis && tag > f.bis)) return false;
    }
    return !f.verfuegbarkeit || verfuegbarkeitsstatus(b.offen, verfuegbar(b)) === f.verfuegbarkeit;
  });
}
