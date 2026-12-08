import type { Document } from 'mongodb';
import { korrekturRappen } from './verrechnungskorrekturen';
import type { gruppierePreisBuchungsplan } from './vereinskleider-preiskorrektur-buchungsplan';
import type { rekonstruierePreisTeilSaldo } from './vereinskleider-preiskorrektur-teilsaldo';

type Gruppe = ReturnType<typeof gruppierePreisBuchungsplan>[number];
type Saldo = ReturnType<typeof rekonstruierePreisTeilSaldo>;

/** Keep original unit prices and invoice allocations intact; record the open adjustment separately. */
export function erstelleTeilPreisKorrektur(v: Document, gruppe: Gruppe, saldo: Saldo,
  auftragId: string, benutzerId: string, grund: string, jetzt: Date) {
  if (!gruppe.teilweiseVerrechnet || v._id.toString() !== gruppe.verkaufId ||
      !auftragId || !benutzerId || !grund.trim() || !v.trancheRechnungIds?.length || v.rechnungId ||
      v.preiskorrekturen?.some((k: Document) => k.auftragId === auftragId))
    throw new Error('Teilbuchung nicht eindeutig.');
  if (v.preisOffen || v.status === 'storniert' || v.retouren?.length || v.stornierungen?.length ||
      v.rabatte?.length || v.rabattTotal || v.zusaetzlicherRabatt || v.erstbezugsIds?.length)
    throw new Error('Teilbuchung benötigt weitere Prüfung.');
  const offen = gruppe.protokoll.filter(p => p.belegId === null && p.nettoDifferenzRappen > 0);
  if (offen.some(p => !v.positionen?.[p.positionsIndex]) ||
      offen.reduce((s,p) => s+p.nettoDifferenzRappen,0) !== gruppe.offenRappen ||
      korrekturRappen(v.endbetrag) < gruppe.totalRappen)
    throw new Error('Inkonsistente Teilbuchungspositionen.');
  return {
    auftragId, benutzerId, grund, erstelltAm: jetzt,
    positionen: gruppe.protokoll, offenKorrekturRappen: gruppe.offenRappen,
    gutschriftRappen: gruppe.gutschriftRappen, saldo,
    vorher: { endbetrag: v.endbetrag, restbetragBekannt: v.restbetragBekannt,
      zahlungsstatus: v.zahlungsstatus, positionen: v.positionen }
  };
}
