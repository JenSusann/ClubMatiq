import { nachtraeglicherRetourenrabatt } from '../../../../lib/server/verrechnungskorrekturen';
import { berechneBelegkorrektur } from '../../../../lib/server/vereinskleider-belegkorrektur';
import { berechneRabattretoure } from '../../../../lib/server/vereinskleider-rabattretoure';
import { berechneAnteiligStorno } from '../../../../lib/rabattkorrektur';
import { korrigiereRabattAbschnitte } from '../../../../lib/rabattstornierung';
import type { RabattAbschnitt } from '../../../../lib/rabattverteilung';
import { json } from '@sveltejs/kit';
import { ObjectId, type Document } from 'mongodb';
import { client, db } from '../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../lib/server/berechtigungen';
import type { RequestHandler } from './$types';

type Position = {
  artikelId: string;
  groesseId: string | null;
  artikelname?: string;
  verkaufsart: 'direkt' | 'bestellung';
  menge: number;
  einzelpreis: number;
  positionsbetrag: number;
  uebergebenMenge?: number;
  reserviertMenge?: number;
  storniertMenge?: number;
  preisOffen?: boolean;
  positionsIndex?: number;
};
type Verkauf = Document & {
  vereinId: string;
  positionen: Position[];
  status: string;
  endbetrag: number;
  zwischentotal: number;
  rabattTotal: number;
  mitgliedId?: string;
  erstbezugsIds?: string[];
  rabattAbschnitte?: RabattAbschnitt[];
  direktMenge?: number;
  bestellMenge?: number;
  bezahltBetrag?: number;
  zahlungen?: { betrag: number }[];
  rechnungId?: string;
  trancheRechnungIds?: string[];
  aktualisiertAm?: Date;
  rabatte?: { betrag: number }[];
  zusaetzlicherRabatt?: number;
  stornierungen?: { positionsIndex: number; menge: number; grund: string; storniertAm: Date; storniertVon?: string; storniertVonName?: string; erstbezugsFreigaben?: { anspruch: string; rabattId: string; positionsIndex: number; rabattBetrag: number }[]; rabattKorrektur?: number; rechnungId?: string }[];
};
type Rechnung = Document & {
  vereinId: string;
  verkaufId: string;
  rechnungsnummer: string;
  gesamtbetrag: number;
  bezahltBetrag: number;
  gutgeschriebenBetrag?: number;
  status: 'offen' | 'teilweise_bezahlt' | 'bezahlt' | 'storniert';
  positionen: Position[];
  aktualisiertAm?: Date;
};
class Stornierungsfehler extends Error {
  constructor(message: string, readonly statusCode = 400) { super(message); }
}
const idGueltig = (wert: unknown): wert is string => typeof wert === 'string' && /^[0-9a-f]{24}$/i.test(wert);
const rappen = (wert: number) => Math.round(wert * 100);
const gueltigeRappen = (wert: unknown): wert is number =>
  typeof wert === 'number' && Number.isFinite(wert) && wert >= 0 &&
  Number.isSafeInteger(Math.round(wert * 100)) &&
  Math.abs(wert * 100 - Math.round(wert * 100)) < 0.000001;

// Storniert ausschliesslich nicht übergebene Bestellmengen ohne Rabatte.
// Bei bereits ausgestellten Belegen wird eine separate Gutschrift erzeugt.
// Bereits bezahlte Beträge bleiben erhalten; Rückerstattungen werden vorgemerkt.
// Ein PDF für die Gutschrift und die Auszahlung sind separate Folgeschritte.
export const POST: RequestHandler = async ({ request, locals }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'kleiderbestellungen:stornieren');
  if (zugriff) return zugriff;
  const roh: unknown = await request.json().catch(() => null);
  if (!roh || typeof roh !== 'object' || Array.isArray(roh)) {
    return json({ fehler: 'Ungültige Stornierungsdaten.' }, { status: 400 });
  }
  const eingabe = roh as Record<string, unknown>;
  if (!idGueltig(eingabe.verkaufId) || !Number.isSafeInteger(eingabe.positionsIndex) ||
      (eingabe.positionsIndex as number) < 0 || !Number.isSafeInteger(eingabe.menge) ||
      (eingabe.menge as number) < 1 || (eingabe.menge as number) > 10000 ||
      typeof eingabe.grund !== 'string' || !eingabe.grund.trim() || eingabe.grund.length > 1000) {
    return json({ fehler: 'Verkauf, Position, Menge oder Stornierungsgrund ungültig.' }, { status: 400 });
  }
  const verkaufId = new ObjectId(eingabe.verkaufId);
  const index = eingabe.positionsIndex as number;
  const menge = eingabe.menge as number;
  const grund = eingabe.grund.trim();
  const vereinId = locals.benutzer!.vereinId;
  const session = client.startSession();
  try {
    const ergebnis = await session.withTransaction(async () => {
      const sammlung = db.collection<Verkauf>('vereinskleider_verkaeufe');
      const verkauf = await sammlung.findOne({ _id: verkaufId, vereinId }, { session });
      if (!verkauf) throw new Stornierungsfehler('Verkauf nicht gefunden.', 404);
      if (verkauf.positionen?.[index] && verkauf.positionen[index].verkaufsart !== 'bestellung') {
        throw new Stornierungsfehler('Nur Bestellartikel können hier storniert werden.', 409);
      }
      if (verkauf.status === 'storniert') throw new Stornierungsfehler('Der Verkauf ist bereits storniert.', 409);
      if (verkauf.hatNachtraeglicheRabattkorrektur === true && (!verkauf.rechnungId || (verkauf.trancheRechnungIds ?? []).length > 0 || verkauf.rabattTotal !== 0 || (verkauf.zusaetzlicherRabatt ?? 0) !== 0 || (verkauf.rabatte ?? []).length > 0 || (verkauf.erstbezugsIds ?? []).length > 0 || (verkauf.retouren ?? []).length > 0)) {
        throw new Stornierungsfehler('Stornierung nach nachträglicher Rabattkorrektur benötigt eine eindeutige Rabattzuordnung.', 409);
      }
      // Historische vollständig manuell rabattierte Einzelbestellung ohne Rabattbasis.
      const altPosition = verkauf.positionen?.[0];
      if (!verkauf.positionsRabatte && !verkauf.rabattUrsprungsbasis &&
          verkauf.positionen?.length === 1 && index === 0 && altPosition?.verkaufsart === 'bestellung' &&
          altPosition.menge === menge && (altPosition.uebergebenMenge ?? 0) === 0 &&
          (altPosition.storniertMenge ?? 0) === 0 && !altPosition.preisOffen &&
          !(verkauf.rabatte ?? []).length && !(verkauf.erstbezugsIds ?? []).length &&
          !(verkauf.trancheRechnungIds ?? []).length && !(verkauf.retouren ?? []).length &&
          !(verkauf.stornierungen ?? []).length && verkauf.endbetrag === 0 &&
          (verkauf.bezahltBetrag ?? 0) === 0 && !(verkauf.zahlungen ?? []).some(z => z.betrag !== 0) &&
          gueltigeRappen(altPosition.einzelpreis) && gueltigeRappen(altPosition.positionsbetrag) &&
          altPosition.positionsbetrag > 0 && rappen(altPosition.einzelpreis)*menge === rappen(altPosition.positionsbetrag) &&
          verkauf.zwischentotal === altPosition.positionsbetrag && verkauf.rabattTotal === verkauf.zwischentotal &&
          verkauf.zusaetzlicherRabatt === verkauf.rabattTotal) {
        const reserve = altPosition.reserviertMenge ?? 0;
        if (!Number.isSafeInteger(reserve) || reserve < 0 || reserve > menge)
          throw new Stornierungsfehler('Ungültige Reservierung.', 409);
        if (verkauf.rechnungId) {
          if (!idGueltig(verkauf.rechnungId)) throw new Stornierungsfehler('Ungültige Belegreferenz.', 409);
          const beleg = await db.collection<Rechnung>('vereinskleider_rechnungen').findOne({
            _id: new ObjectId(verkauf.rechnungId), vereinId, verkaufId: verkaufId.toString()
          }, { session });
          const bp = beleg?.positionen?.[0];
          if (!beleg || beleg.gesamtbetrag !== 0 || beleg.bezahltBetrag !== 0 ||
              (beleg.gutgeschriebenBetrag ?? 0) !== 0 || beleg.positionen.length !== 1 ||
              !bp || bp.artikelId !== altPosition.artikelId || bp.groesseId !== altPosition.groesseId ||
              bp.menge !== menge || bp.einzelpreis !== altPosition.einzelpreis ||
              bp.positionsbetrag !== altPosition.positionsbetrag)
            throw new Stornierungsfehler('Historischer Nullbeleg ist nicht eindeutig zugeordnet.', 409);
        }
        const jetzt = new Date();
        const u = await sammlung.updateOne({_id: verkaufId, vereinId, aktualisiertAm: verkauf.aktualisiertAm},
          {$set: {positionen: [{...altPosition, menge: 0, positionsbetrag: 0, reserviertMenge: 0, storniertMenge: menge}],
            status: 'storniert', bestellMenge: 0, zwischentotal: 0, rabattTotal: 0, zusaetzlicherRabatt: 0,
            restbetragBekannt: 0, aktualisiertAm: jetzt, stornierungen: [{positionsIndex: index, menge, grund,
              storniertAm: jetzt, storniertVon: locals.benutzer!.id, rabattKorrektur: verkauf.rabattTotal}]}}, {session});
        if (u.modifiedCount !== 1) throw new Stornierungsfehler('Verkauf wurde zwischenzeitlich geändert.', 409);
        return {verkaufId: eingabe.verkaufId, positionsIndex: index, storniert: menge, freigegebeneReserve: reserve,
          gutschriftId: null, gutschriftBetrag: 0, rueckerstattungOffen: 0, status: 'storniert'};
      }
      // Unverrechnete gemischte Verkäufe mit ausschliesslich manuellem Rabatt.
      if (verkauf.rabattUrsprungsbasis && !verkauf.rechnungId &&
          !(verkauf.trancheRechnungIds ?? []).length &&
          !(verkauf.rabatte ?? []).length && !(verkauf.erstbezugsIds ?? []).length) {
        const basis = verkauf.rabattUrsprungsbasis;
        const zuordnung = verkauf.positionsRabatte;
        const p = verkauf.positionen[index];
        if (!Array.isArray(basis) || !Array.isArray(zuordnung) ||
            basis.length !== verkauf.positionen.length || zuordnung.length !== basis.length ||
            !p || p.verkaufsart !== 'bestellung' || !Number.isSafeInteger(p.menge) ||
            !Number.isSafeInteger(p.uebergebenMenge ?? 0) || (p.uebergebenMenge ?? 0) < 0 ||
            !Number.isSafeInteger(p.reserviertMenge ?? 0) || (p.reserviertMenge ?? 0) < 0 ||
            (p.reserviertMenge ?? 0) > p.menge - (p.uebergebenMenge ?? 0) ||
            menge > p.menge - (p.uebergebenMenge ?? 0) ||
            (verkauf.bezahltBetrag ?? 0) !== 0 || (verkauf.zahlungen ?? []).some(z => z.betrag !== 0)) {
          throw new Stornierungsfehler('Bestellung kann nicht sicher korrigiert werden.', 409);
        }
        const b = basis[index], z = zuordnung[index];
        if (b?.bruttoRappen === null && z?.bruttoRappen === null) {
          if (b.regelRabattRappen !== 0 || b.manuellerRabattRappen !== 0 ||
              z.regelRabattRappen !== 0 || z.manuellerRabattRappen !== 0 ||
              b.ursprungsMenge !== p.menge + (p.storniertMenge ?? 0) ||
              !Number.isSafeInteger(p.storniertMenge ?? 0) || (p.storniertMenge ?? 0) < 0 ||
              (p.preisOffen ? p.einzelpreis !== null || p.positionsbetrag !== 0 :
                !gueltigeRappen(p.einzelpreis) || !gueltigeRappen(p.positionsbetrag) ||
                rappen(p.positionsbetrag) !== rappen(p.einzelpreis) * p.menge)) {
            throw new Stornierungsfehler('Offene Preisposition ist inkonsistent.', 409);
          }
          const differenz = p.preisOffen ? 0 : rappen(p.einzelpreis) * menge;
          if (!Number.isSafeInteger(differenz) || !gueltigeRappen(verkauf.endbetrag) ||
              !gueltigeRappen(verkauf.zwischentotal) || differenz > rappen(verkauf.endbetrag) ||
              differenz > rappen(verkauf.zwischentotal)) {
            throw new Stornierungsfehler('Ungültiger Korrekturbetrag.', 409);
          }
          const reserve = Math.min(menge, p.reserviertMenge ?? 0);
          const positionen = verkauf.positionen.map((alt, i) => i === index ? {
            ...alt, menge: alt.menge - menge, positionsbetrag: (rappen(alt.positionsbetrag)-differenz)/100,
            reserviertMenge: (alt.reserviertMenge ?? 0)-reserve,
            storniertMenge: (alt.storniertMenge ?? 0)+menge
          } : alt);
          const offenePreispositionen = positionen.filter(pos => pos.menge > 0 && pos.preisOffen).length;
          const endbetrag = (rappen(verkauf.endbetrag)-differenz)/100;
          const status = positionen.every(pos => pos.menge === 0) ? 'storniert' :
            positionen.some(pos => pos.verkaufsart === 'bestellung' && pos.menge > (pos.uebergebenMenge ?? 0)) ? 'offen' : 'abgeschlossen';
          const jetzt = new Date();
          const update = await sammlung.updateOne({ _id: verkaufId, vereinId, aktualisiertAm: verkauf.aktualisiertAm }, { $set: {
            positionen, status, endbetrag, restbetragBekannt: endbetrag,
            zwischentotal: (rappen(verkauf.zwischentotal)-differenz)/100,
            offenePreispositionen, preisOffen: offenePreispositionen > 0,
            zahlungsstatus: offenePreispositionen > 0 ? 'preis_offen' : endbetrag === 0 ? 'bezahlt' : 'offen',
            bestellMenge: positionen.filter(pos => pos.verkaufsart === 'bestellung').reduce((s,pos) => s+pos.menge,0),
            aktualisiertAm: jetzt, stornierungen: [...(verkauf.stornierungen ?? []), {
              positionsIndex: index, menge, grund, storniertAm: jetzt, storniertVon: locals.benutzer!.id,
              rabattKorrektur: 0
            }]
          } }, { session });
          if (update.modifiedCount !== 1) throw new Stornierungsfehler('Verkauf wurde zwischenzeitlich geändert.',409);
          return { verkaufId: eingabe.verkaufId, positionsIndex: index, storniert: menge,
            freigegebeneReserve: reserve, gutschriftId: null, gutschriftBetrag: 0, rueckerstattungOffen: 0, status };
        }

        if (!b || !z || b.bruttoRappen === null || p.preisOffen || !gueltigeRappen(p.einzelpreis) ||
            b.regelRabattRappen !== 0 || z.regelRabattRappen !== 0 ||
            b.einzelpreisRappen !== rappen(p.einzelpreis) ||
            b.ursprungsMenge !== p.menge + (p.storniertMenge ?? 0)) {
          throw new Stornierungsfehler('Rabattbasis kann nicht sicher korrigiert werden.', 409);
        }
        const vorher = p.storniertMenge ?? 0;
        let korrektur;
        try {
          korrektur = berechneAnteiligStorno(b.einzelpreisRappen, b.ursprungsMenge, b.manuellerRabattRappen, vorher, menge);
        } catch {
          throw new Stornierungsfehler('Ungültige Rabattbasis.', 409);
        }
        if (z.manuellerRabattRappen !== korrektur.restRabattRappen + korrektur.rabattKorrekturRappen ||
            z.bruttoRappen !== rappen(p.positionsbetrag) ||
            z.bruttoRappen !== rappen(p.einzelpreis) * p.menge ||
            ![verkauf.zwischentotal, verkauf.endbetrag, verkauf.rabattTotal, verkauf.zusaetzlicherRabatt].every(gueltigeRappen) ||
            rappen(verkauf.zwischentotal) < korrektur.bruttoKorrekturRappen ||
            rappen(verkauf.endbetrag) < korrektur.nettoKorrekturRappen ||
            rappen(verkauf.rabattTotal) < korrektur.rabattKorrekturRappen ||
            verkauf.rabattTotal !== verkauf.zusaetzlicherRabatt) {
          throw new Stornierungsfehler('Rabattbeträge sind inkonsistent.', 409);
        }
        const reserve = Math.min(menge, p.reserviertMenge ?? 0);
        const positionen = verkauf.positionen.map((alt, i) => i === index ? {
          ...alt, menge: alt.menge - menge, positionsbetrag: (z.bruttoRappen - korrektur.bruttoKorrekturRappen)/100,
          reserviertMenge: (alt.reserviertMenge ?? 0) - reserve, storniertMenge: vorher + menge
        } : alt);
        const positionsRabatte = zuordnung.map((alt, i) => i === index ? {
          ...alt, bruttoRappen: z.bruttoRappen - korrektur.bruttoKorrekturRappen,
          manuellerRabattRappen: korrektur.restRabattRappen
        } : alt);
        const endbetrag = (rappen(verkauf.endbetrag) - korrektur.nettoKorrekturRappen)/100;
        const rabattTotal = (rappen(verkauf.rabattTotal) - korrektur.rabattKorrekturRappen)/100;
        const offenePreispositionen = positionen.filter(pos => pos.menge > 0 && pos.preisOffen).length;
        const status = positionen.every(pos => pos.menge === 0) ? 'storniert' :
          positionen.some(pos => pos.verkaufsart === 'bestellung' && pos.menge > (pos.uebergebenMenge ?? 0)) ? 'offen' : 'abgeschlossen';
        const jetzt = new Date();
        const update = await sammlung.updateOne({ _id: verkaufId, vereinId, aktualisiertAm: verkauf.aktualisiertAm }, { $set: {
          positionen, positionsRabatte, status, endbetrag, rabattTotal, zusaetzlicherRabatt: rabattTotal,
          zwischentotal: (rappen(verkauf.zwischentotal) - korrektur.bruttoKorrekturRappen)/100,
          restbetragBekannt: endbetrag, offenePreispositionen, preisOffen: offenePreispositionen > 0,
          zahlungsstatus: offenePreispositionen > 0 ? 'preis_offen' : endbetrag === 0 ? 'bezahlt' : 'offen',
          bestellMenge: positionen.filter(pos => pos.verkaufsart === 'bestellung').reduce((s,pos) => s+pos.menge,0),
          aktualisiertAm: jetzt, stornierungen: [...(verkauf.stornierungen ?? []), {
            positionsIndex: index, menge, grund, storniertAm: jetzt, storniertVon: locals.benutzer!.id,
            rabattKorrektur: korrektur.rabattKorrekturRappen/100
          }]
        } }, { session });
        if (update.modifiedCount !== 1) throw new Stornierungsfehler('Verkauf wurde zwischenzeitlich geändert.',409);
        return { verkaufId: eingabe.verkaufId, positionsIndex: index, storniert: menge,
          freigegebeneReserve: reserve, gutschriftId: null, gutschriftBetrag: 0, rueckerstattungOffen: 0, status };
      }
      // Teilrechnungen: ausschliesslich eine eindeutig zuordenbare,
      // bereits abgerechnete Bestellposition darf gutgeschrieben werden.
      // Mehrere Teilrechnungen derselben Position werden bis zur expliziten
      // Aufteilungslogik gesperrt, um doppelte Gutschriften zu verhindern.
      if (Array.isArray(verkauf.trancheRechnungIds) && verkauf.trancheRechnungIds.length > 0) {
        if (!Array.isArray(verkauf.positionen)) throw new Stornierungsfehler('Verkaufspositionen fehlen.', 409);
        const p = verkauf.positionen[index];
        if (!p || p.verkaufsart !== 'bestellung' || p.preisOffen === true ||
            !Number.isSafeInteger(p.menge) || p.menge < menge ||
            !gueltigeRappen(p.einzelpreis) || !gueltigeRappen(p.positionsbetrag)) {
          throw new Stornierungsfehler('Position kann nicht sicher storniert werden.', 409);
        }
        const uebergeben = p.uebergebenMenge ?? 0;
        const reserviert = p.reserviertMenge ?? 0;
        if (!Number.isSafeInteger(uebergeben) || uebergeben < 0 || uebergeben > p.menge ||
            !Number.isSafeInteger(reserviert) || reserviert < 0 || reserviert > p.menge - uebergeben ||
            menge > p.menge - uebergeben) {
          throw new Stornierungsfehler('Nur noch nicht übergebene Mengen können storniert werden.', 409);
        }
        const manuell = Array.isArray(verkauf.positionsRabatte) &&
          !(verkauf.rabatte ?? []).length && !(verkauf.erstbezugsIds ?? []).length;
        if (verkauf.rechnungId) {
          throw new Stornierungsfehler('Rabatte oder weitere Belege verhindern die sichere Korrektur.', 409);
        }
        const rechnungen = db.collection<Rechnung>('vereinskleider_rechnungen');
        const belege = await rechnungen.find({
          vereinId, verkaufId: verkaufId.toString(), rechnungstranche: true
        }, { session }).toArray();
        const trancheIds = verkauf.trancheRechnungIds;
        if (belege.length !== trancheIds.length ||
            belege.some((r) => !trancheIds.includes(r._id.toString()))) {
          throw new Stornierungsfehler('Teilrechnungen sind inkonsistent.', 409);
        }
        const passende = belege.filter((r) => r.positionen?.some((bp: Position & { positionsIndex?: number }) =>
          bp.positionsIndex === index));
        if (passende.length !== 1) {
          throw new Stornierungsfehler('Position ist nicht eindeutig einer Teilrechnung zugeordnet.', 409);
        }
        const rechnung = passende[0];
        const belegPositionen = rechnung.positionen.filter((bp: Position & { positionsIndex?: number }) =>
          bp.positionsIndex === index);
        if (belegPositionen.length !== 1 ||
            !gueltigeRappen(rechnung.gesamtbetrag) || !gueltigeRappen(rechnung.bezahltBetrag) ||
            !gueltigeRappen(rechnung.gutgeschriebenBetrag ?? 0)) {
          throw new Stornierungsfehler('Teilrechnung kann nicht korrigiert werden.', 409);
        }
        const bp = belegPositionen[0];
        const zZiel = verkauf.positionsRabatte?.[index];
        const rabattfreiePosition = Array.isArray(verkauf.positionsRabatte) &&
          zZiel?.regelRabattRappen === 0 && zZiel?.manuellerRabattRappen === 0 &&
          !(verkauf.erstbezugsPositionen ?? []).some((z: { positionsIndex: number }) => z.positionsIndex === index) &&
          (verkauf.erstbezugsIds ?? []).length === 0 &&
          (rechnung.rabattTotal ?? 0) === 0 && (rechnung.zusaetzlicherRabatt ?? 0) === 0 &&
          !(rechnung.rabatte ?? []).length;
        const kombinierteEinzelposition = !manuell && Array.isArray(verkauf.positionsRabatte) &&
          !(verkauf.erstbezugsIds ?? []).length && !(verkauf.retouren ?? []).length &&
          Array.isArray(zZiel?.regelDetails) && zZiel.regelRabattRappen > 0;
        if (!rabattfreiePosition && !kombinierteEinzelposition && ((verkauf.rabatte ?? []).length || (!manuell &&
            ((verkauf.zusaetzlicherRabatt ?? 0) !== 0 || verkauf.rabattTotal !== 0)))) {
          throw new Stornierungsfehler('Rabatte oder weitere Belege verhindern die sichere Korrektur.', 409);
        }

        const bereitsStorniert = (verkauf.stornierungen ?? [])
          .filter((st) => st.positionsIndex === index)
          .reduce((sum, st) => sum + st.menge, 0);
        if (bp.artikelId !== p.artikelId || bp.groesseId !== p.groesseId ||
            rappen(bp.einzelpreis) !== rappen(p.einzelpreis) ||
            !Number.isSafeInteger(bp.menge) || bp.menge < menge + bereitsStorniert ||
            rappen(p.positionsbetrag) !== rappen(p.einzelpreis) * p.menge) {
          throw new Stornierungsfehler('Abgerechnete Menge oder Preis stimmt nicht überein.', 409);
        }
        const brutto = rappen(p.einzelpreis) * menge;
        let differenz = brutto;
        let rabattKorrektur = 0;
        let positionsRabatte = verkauf.positionsRabatte;
        let korrigierteRegeln = verkauf.rabatte;
        let korrigierteAbschnitte = verkauf.rabattAbschnitte;
        let manuellerAbzug = 0;
        if (kombinierteEinzelposition) {
          const z = zZiel;
          const belegZ = rechnung.positionsRabatte?.[rechnung.positionen.indexOf(bp)];
          if (!belegZ || bp.menge !== p.menge + bereitsStorniert ||
              (p.storniertMenge ?? 0) !== bereitsStorniert ||
              z.bruttoRappen !== rappen(p.positionsbetrag) || belegZ.bruttoRappen !== rappen(bp.einzelpreis) * bp.menge ||
              z.regelRabattRappen > belegZ.regelRabattRappen ||
              z.manuellerRabattRappen > belegZ.manuellerRabattRappen ||
              !Array.isArray(belegZ.regelDetails) ||
              (bereitsStorniert === 0 && JSON.stringify(z.regelDetails) !== JSON.stringify(belegZ.regelDetails))) {
            throw new Stornierungsfehler('Rabattbasis der Teilrechnung ist inkonsistent.', 409);
          }
          try {
            berechneRabattretoure(rechnung, rechnung.positionen.indexOf(bp), bereitsStorniert, menge);
            const man = berechneAnteiligStorno(rappen(bp.einzelpreis), bp.menge,
              belegZ.manuellerRabattRappen, bereitsStorniert, menge);
            if (z.manuellerRabattRappen !== man.restRabattRappen + man.rabattKorrekturRappen) throw new Error('Manuelle Rabattbasis');
            manuellerAbzug = man.rabattKorrekturRappen;
            const korrekturen = new Map<string, number>();
            if (Array.isArray(verkauf.rabattAbschnitte)) {
              const abschnitt = korrigiereRabattAbschnitte(verkauf.rabattAbschnitte, index, p.menge, menge);
              const voll = korrigiereRabattAbschnitte(verkauf.rabattAbschnitte, index, p.menge, p.menge);
              if (voll.rabattKorrektur !== z.regelRabattRappen ||
                  z.regelDetails.some((d: { rabattId: string; rabattRappen: number }) => (voll.korrekturen[d.rabattId] ?? 0) !== d.rabattRappen)) throw new Error('Rabattabschnitt');
              for (const [id, wert] of Object.entries(abschnitt.korrekturen)) korrekturen.set(id, wert);
              korrigierteAbschnitte = abschnitt.abschnitte;
            } else {
              if (bp.menge > 1) {
                // Historische Verkäufe: nur eine nachweislich unbeschränkte
                // Prozentregel mit unverändertem Regelwert rekonstruieren.
                if (z.regelDetails.length !== 1 || belegZ.regelDetails.length !== 1) throw new Error('Rabattabschnitt fehlt');
                const d = z.regelDetails[0];
                const original = belegZ.regelDetails[0];
                const regel = (rechnung.rabatte ?? []).find((r: { rabattId?: string }) => r.rabattId === d.rabattId) as { name?: string } | undefined;
                const prozent = regel?.name?.match(/(?:^|\s)(\d+(?:[.,]\d+)?)\s*%$/);
                if (!prozent || original.rabattId !== d.rabattId) throw new Error('Rabattabschnitt fehlt');
                const satz = Number(prozent[1].replace(',', '.'));
                const jeStueck = rappen(bp.einzelpreis) * satz / 100;
                if (!(satz > 0 && satz <= 100) || !Number.isSafeInteger(jeStueck) ||
                    original.rabattRappen !== jeStueck * bp.menge ||
                    d.rabattRappen !== jeStueck * p.menge) throw new Error('Rabattabschnitt fehlt');
                korrekturen.set(d.rabattId, jeStueck * menge);
              } else {
                for (const d of z.regelDetails) korrekturen.set(d.rabattId, d.rabattRappen);
              }
            }
            const regelAbzug = [...korrekturen.values()].reduce((s,n)=>s+n,0);
            rabattKorrektur = regelAbzug + manuellerAbzug;
            differenz = brutto - rabattKorrektur;
            if (differenz < 0 || z.regelRabattRappen + z.manuellerRabattRappen - rabattKorrektur > rappen(p.positionsbetrag) - brutto) throw new Error('Nettobetrag');
            const restDetails = (z.regelDetails as { rabattId: string; rabattRappen: number }[]).map(d => ({...d, rabattRappen: d.rabattRappen - (korrekturen.get(d.rabattId) ?? 0)})).filter(d => d.rabattRappen !== 0);
            if (restDetails.some(d=>d.rabattRappen<0)) throw new Error('Regelrest');
            if (!gueltigeRappen(verkauf.rabattTotal) || !gueltigeRappen(verkauf.zusaetzlicherRabatt) ||
                rappen(verkauf.rabattTotal) < rabattKorrektur ||
                rappen(verkauf.zusaetzlicherRabatt) < manuellerAbzug) throw new Error('Rabattbetrag');
            korrigierteRegeln = (verkauf.rabatte ?? []).map(regel => {
              const id = (regel as { rabattId?: string }).rabattId ?? '';
              const abzug = korrekturen.get(id) ?? 0;
              if (!gueltigeRappen(regel.betrag) || rappen(regel.betrag) < abzug) throw new Error('Regelbetrag');
              korrekturen.delete(id);
              return { ...regel, betrag: (rappen(regel.betrag) - abzug) / 100 };
            }).filter(regel => regel.betrag > 0);
            if (korrekturen.size) throw new Error('Regelzuordnung');
            positionsRabatte = positionsRabatte.map((alt: typeof z, i: number) => i === index ?
              { ...alt, bruttoRappen: z.bruttoRappen - brutto, regelRabattRappen: z.regelRabattRappen - regelAbzug,
                manuellerRabattRappen: z.manuellerRabattRappen - manuellerAbzug, regelDetails: restDetails } : alt);
          } catch {
            throw new Stornierungsfehler('Kombinierte Rabattkorrektur ist nicht eindeutig.', 409);
          }
        } else if (manuell) {
          const z = positionsRabatte[index];
          if (!z || z.regelRabattRappen !== 0 || (verkauf.retouren ?? []).length ||
              bp.menge !== p.menge + bereitsStorniert ||
              (p.storniertMenge ?? 0) !== bereitsStorniert ||
              !gueltigeRappen(verkauf.rabattTotal) ||
              verkauf.rabattTotal !== verkauf.zusaetzlicherRabatt ||
              (z.bruttoRappen !== null && z.bruttoRappen !== rappen(p.positionsbetrag))) {
            throw new Stornierungsfehler('Rabattbasis der Teilrechnung ist inkonsistent.',409);
          }
          if ((rechnung.rabattTotal ?? 0) !== 0 || (rechnung.zusaetzlicherRabatt ?? 0) !== 0 ||
              (rechnung.rabatte ?? []).length) {
            let k;
            try {
              k = berechneRabattretoure(rechnung, rechnung.positionen.indexOf(bp), bereitsStorniert, menge);
            } catch { throw new Stornierungsfehler('Ungültige Rabattbasis der Teilrechnung.',409); }
            if (z.manuellerRabattRappen !== k.restRabattRappen + k.rabattKorrekturRappen ||
                rappen(verkauf.rabattTotal) < k.rabattKorrekturRappen) {
              throw new Stornierungsfehler('Rabattkorrektur ist nicht eindeutig.',409);
            }
            differenz = k.nettoKorrekturRappen;
            rabattKorrektur = k.rabattKorrekturRappen;
          } else if (z.manuellerRabattRappen !== 0) {
            throw new Stornierungsfehler('Rabatt fehlt auf der Teilrechnung.',409);
          }
          positionsRabatte = positionsRabatte.map((alt: typeof z,i:number)=>i===index ?
            {...alt,bruttoRappen:z.bruttoRappen===null?null:z.bruttoRappen-brutto,
              manuellerRabattRappen:z.manuellerRabattRappen-rabattKorrektur}:alt);
        } else if ((rechnung.rabattTotal ?? 0) !== 0 || (rechnung.zusaetzlicherRabatt ?? 0) !== 0 ||
            (rechnung.rabatte ?? []).length) {
          throw new Stornierungsfehler('Rabattierte Teilrechnung ist nicht eindeutig zugeordnet.',409);
        }
        const gesamt = rappen(rechnung.gesamtbetrag);
        const bezahlt = rappen(rechnung.bezahltBetrag);
        const gutgeschrieben = rappen(rechnung.gutgeschriebenBetrag ?? 0);
        if ((rechnung.status === 'storniert' && (differenz !== 0 || gutgeschrieben !== gesamt)) ||
            bezahlt > gesamt || gutgeschrieben > gesamt ||
            differenz > gesamt - gutgeschrieben ||
            differenz > rappen(verkauf.endbetrag) ||
            brutto > rappen(verkauf.zwischentotal)) {
          throw new Stornierungsfehler('Gutschrift übersteigt den verfügbaren Betrag.', 409);
        }
        const bisherigeGutschriften = await db.collection('vereinskleider_gutschriften')
          .find({ vereinId, rechnungId: rechnung._id.toString() }, { session }).toArray();
        let summe = 0, erstattet = 0;
        for (const g of bisherigeGutschriften) {
          if (!gueltigeRappen(g.betrag) || !gueltigeRappen(g.rueckerstattetBetrag ?? 0) ||
              (g.rueckerstattetBetrag ?? 0) > g.betrag) {
            throw new Stornierungsfehler('Ungültige bisherige Gutschrift.', 409);
          }
          summe += rappen(g.betrag);
          erstattet += rappen(g.rueckerstattetBetrag ?? 0);
        }
        if (summe !== gutgeschrieben) throw new Stornierungsfehler('Gutschriften inkonsistent.', 409);
        let finanz;
        try {
          finanz = berechneBelegkorrektur(gesamt, bezahlt, gutgeschrieben, differenz, erstattet);
        } catch {
          throw new Stornierungsfehler('Ungültige Teilrechnungskorrektur.', 409);
        }
        const jetzt = new Date();
        const rueckerstattungOffen = finanz.rueckerstattungOffenRappen / 100;
        const status = finanz.status;
        if (differenz > 0) {
        const belegUpdate = await rechnungen.updateOne({
          _id: rechnung._id, vereinId, status: rechnung.status,
          bezahltBetrag: rechnung.bezahltBetrag,
          gutgeschriebenBetrag: rechnung.gutgeschriebenBetrag === undefined
            ? { $exists: false } : rechnung.gutgeschriebenBetrag
        }, { $set: {
          gutgeschriebenBetrag: (gutgeschrieben + differenz) / 100,
          rueckerstattungOffen, status, aktualisiertAm: jetzt
        } }, { session });
        if (belegUpdate.modifiedCount !== 1) throw new Stornierungsfehler('Teilrechnung wurde geändert.', 409);
        }
        const freigegeben = Math.min(menge, reserviert);
        const positionen = verkauf.positionen.map((alt, i) => i === index ? {
          ...alt, menge: alt.menge - menge,
          positionsbetrag: (rappen(alt.positionsbetrag) - brutto) / 100,
          reserviertMenge: reserviert - freigegeben,
          storniertMenge: (alt.storniertMenge ?? 0) + menge
        } : alt);
        const aktive = positionen.filter((pos) => pos.menge > 0);
        const offen = aktive.some((pos) => pos.verkaufsart === 'bestellung' &&
          pos.menge > (pos.uebergebenMenge ?? 0));
        const neuerStatus = !aktive.length ? 'storniert' : offen ? 'offen' : 'abgeschlossen';
        const update = await sammlung.updateOne({
          _id: verkaufId, vereinId, aktualisiertAm: verkauf.aktualisiertAm
        }, { $set: {
          positionen, zwischentotal: (rappen(verkauf.zwischentotal) - brutto) / 100,
          ...(kombinierteEinzelposition ? { positionsRabatte, rabatte: korrigierteRegeln,
            ...(korrigierteAbschnitte ? { rabattAbschnitte: korrigierteAbschnitte } : {}),
            rabattTotal: (rappen(verkauf.rabattTotal)-rabattKorrektur)/100,
            zusaetzlicherRabatt: (rappen(verkauf.zusaetzlicherRabatt ?? 0)-manuellerAbzug)/100 } : {}),
          ...(manuell ? {positionsRabatte, rabattTotal: (rappen(verkauf.rabattTotal)-rabattKorrektur)/100,
            zusaetzlicherRabatt: (rappen(verkauf.rabattTotal)-rabattKorrektur)/100} : {}),
          endbetrag: (rappen(verkauf.endbetrag) - differenz) / 100,
          bestellMenge: positionen.filter((pos) => pos.verkaufsart === 'bestellung')
            .reduce((sum, pos) => sum + pos.menge, 0),
          status: neuerStatus, aktualisiertAm: jetzt,
          stornierungen: [...(verkauf.stornierungen ?? []), {
            positionsIndex: index, menge, grund, storniertAm: jetzt,
            rechnungId: rechnung._id.toString(), rabattKorrektur: rabattKorrektur / 100,
            storniertVon: locals.benutzer!.id,
            storniertVonName: [locals.benutzer!.vorname, locals.benutzer!.nachname]
              .filter(Boolean).join(' ').trim() || undefined
          }]
        } }, { session });
        if (update.modifiedCount !== 1) throw new Stornierungsfehler('Verkauf wurde geändert.', 409);
        const gutschrift = differenz > 0 ? new ObjectId() : null;
        if (gutschrift) {
        await db.collection('vereinskleider_gutschriften').insertOne({
          ...(rechnung.aussteller ? { aussteller: rechnung.aussteller } : {}),
          _id: gutschrift, vereinId, verkaufId: verkaufId.toString(),
          rechnungId: rechnung._id.toString(), rechnungsnummer: rechnung.rechnungsnummer,
          gutschriftnummer: `GS-${gutschrift.toString().slice(-12).toUpperCase()}`,
          positionsIndex: index, artikelId: p.artikelId, groesseId: p.groesseId,
          artikelname: p.artikelname ?? '', menge, einzelpreis: p.einzelpreis,
          betrag: differenz / 100, ...(rabattKorrektur ? {rabattBetrag:rabattKorrektur/100}:{}), grund, erstelltAm: jetzt, status: 'erstellt',
          pdfStatus: 'ausstehend', clubdeskExportStatus: 'nicht_exportiert'
        }, { session });
        }
        return {
          verkaufId: eingabe.verkaufId, positionsIndex: index, storniert: menge,
          freigegebeneReserve: freigegeben, gutschriftId: gutschrift?.toString() ?? null,
          gutschriftBetrag: differenz / 100, rueckerstattungOffen, status: neuerStatus
        };
      }
      // Vollständiger Erstbezug mit genau einer nicht übergebenen Bestellposition:
      // Rabatt und Anspruch werden gemeinsam mit der Bestellung aufgehoben.
      if (verkauf.erstbezugsIds?.length &&
          !Array.isArray(verkauf.erstbezugsPositionen) &&
          (verkauf.rechnungId || ((verkauf.bezahltBetrag ?? 0) === 0 && !(verkauf.zahlungen ?? []).some(z => z.betrag > 0))) &&
          verkauf.positionen?.length === 1 && index === 0) {
        const p = verkauf.positionen[0];
        if (p.verkaufsart === 'bestellung' && (p.uebergebenMenge ?? 0) === 0 &&
            p.menge === menge && idGueltig(verkauf.mitgliedId) &&
            verkauf.erstbezugsIds.every(id => idGueltig(id) || /^gruppe:[a-z0-9][a-z0-9_-]{0,79}$/.test(id))) {
          const jetzt = new Date();
          let gutschriftId: string | null = null;
          let gutschriftBetrag = 0;
          let rueckerstattungOffen = 0;
          if (verkauf.rechnungId) {
            if (!idGueltig(verkauf.rechnungId) || !gueltigeRappen(verkauf.endbetrag) || verkauf.endbetrag <= 0 || p.preisOffen) {
              throw new Stornierungsfehler('Erstbezugsrechnung kann nicht sicher korrigiert werden.', 409);
            }
            const rechnungen = db.collection<Rechnung>('vereinskleider_rechnungen');
            const rechnung = await rechnungen.findOne({ _id: new ObjectId(verkauf.rechnungId), vereinId, verkaufId: verkaufId.toString() }, { session });
            const bp = rechnung?.positionen?.[0];
            if (!rechnung || rechnung.status === 'storniert' || rechnung.positionen?.length !== 1 ||
                !bp || bp.artikelId !== p.artikelId || bp.groesseId !== p.groesseId || bp.menge !== p.menge ||
                !gueltigeRappen(rechnung.gesamtbetrag) || !gueltigeRappen(rechnung.bezahltBetrag) ||
                rappen(rechnung.gesamtbetrag) !== rappen(verkauf.endbetrag) ||
                rechnung.bezahltBetrag > rechnung.gesamtbetrag || (rechnung.gutgeschriebenBetrag ?? 0) !== 0) {
              throw new Stornierungsfehler('Erstbezugsrechnung stimmt nicht eindeutig mit dem Verkauf überein.', 409);
            }
            gutschriftBetrag = rechnung.gesamtbetrag;
            rueckerstattungOffen = rechnung.bezahltBetrag;
            const korrigiert = await rechnungen.updateOne({
              _id: rechnung._id, vereinId, status: rechnung.status, bezahltBetrag: rechnung.bezahltBetrag,
              gutgeschriebenBetrag: rechnung.gutgeschriebenBetrag === undefined ? { $exists: false } : 0
            }, { $set: { gutgeschriebenBetrag: gutschriftBetrag, rueckerstattungOffen, status: 'storniert', aktualisiertAm: jetzt } }, { session });
            if (korrigiert.modifiedCount !== 1) throw new Stornierungsfehler('Rechnung wurde zwischenzeitlich geändert.', 409);
            const gs = new ObjectId();
            gutschriftId = gs.toString();
            await db.collection('vereinskleider_gutschriften').insertOne({
              ...(rechnung.aussteller ? { aussteller: rechnung.aussteller } : {}),
              _id: gs, vereinId, verkaufId: verkaufId.toString(), rechnungId: rechnung._id.toString(),
              rechnungsnummer: rechnung.rechnungsnummer, gutschriftnummer: `GS-${gs.toString().slice(-12).toUpperCase()}`,
              positionsIndex: index, artikelId: p.artikelId, groesseId: p.groesseId, artikelname: p.artikelname ?? '',
              menge, einzelpreis: gutschriftBetrag / menge, betrag: gutschriftBetrag, grund, erstelltAm: jetzt,
              status: 'erstellt', pdfStatus: 'ausstehend', clubdeskExportStatus: 'nicht_exportiert'
            }, { session });
          }
          const update = await sammlung.updateOne(
            { _id: verkaufId, vereinId, aktualisiertAm: verkauf.aktualisiertAm },
            { $set: {
              positionen: [{ ...p, menge: 0, positionsbetrag: 0, reserviertMenge: 0,
                storniertMenge: (p.storniertMenge ?? 0) + menge }],
              zwischentotal: 0, rabattTotal: 0, endbetrag: 0, bestellMenge: 0,
              status: 'storniert', aktualisiertAm: jetzt,
              erstbezugsFreigegebenAm: jetzt,
              stornierungen: [...(verkauf.stornierungen ?? []), {
                positionsIndex: index, menge, grund, storniertAm: jetzt,
                storniertVon: locals.benutzer!.id,
                storniertVonName: [locals.benutzer!.vorname, locals.benutzer!.nachname].filter(Boolean).join(' ').trim() || undefined
              }]
            } }, { session });
          if (update.modifiedCount !== 1) throw new Stornierungsfehler('Verkauf wurde zwischenzeitlich geändert.', 409);
          const freigabe = await db.collection<{ erstbezugsRabattIds?: string[]; vereinId: string }>('clubdesk_mitglieder').updateOne(
            { _id: new ObjectId(verkauf.mitgliedId), vereinId, erstbezugsRabattIds: { $all: verkauf.erstbezugsIds } },
            { $pullAll: { erstbezugsRabattIds: verkauf.erstbezugsIds } }, { session });
          if (freigabe.modifiedCount !== 1) throw new Stornierungsfehler('Erstbezugsanspruch konnte nicht freigegeben werden.', 409);
          return { verkaufId: eingabe.verkaufId, positionsIndex: index, storniert: menge,
            freigegebeneReserve: p.reserviertMenge ?? 0, gutschriftId, gutschriftBetrag,
            rueckerstattungOffen, status: 'storniert' };
        }
      }
      // Positionsbezogene Erstbezüge: reguläre Stücke zuerst stornieren.
      const zuordnungen = verkauf.erstbezugsPositionen as { anspruch: string; rabattId: string; positionsIndex: number; rabattBetrag: number }[] | undefined;
      const abschnitte = verkauf.rabattAbschnitte;
      const gemischt = Array.isArray(abschnitte);
      if ((verkauf.erstbezugsIds?.length || gemischt) && Array.isArray(zuordnungen) && (verkauf.rechnungId ||
          ((verkauf.bezahltBetrag ?? 0) === 0 && !(verkauf.zahlungen ?? []).some(z => z.betrag > 0)))) {
        const p = verkauf.positionen[index];
        const rabatte = verkauf.rabatte as { rabattId: string; betrag: number; einmaligProMitglied?: boolean }[] | undefined;
        if (!p || p.verkaufsart !== 'bestellung' || p.preisOffen || !idGueltig(verkauf.mitgliedId) ||
            !Number.isSafeInteger(p.menge) || !Number.isSafeInteger(p.uebergebenMenge ?? 0) ||
            (p.uebergebenMenge ?? 0) < 0 || menge > p.menge - (p.uebergebenMenge ?? 0) ||
            !Number.isSafeInteger(p.reserviertMenge ?? 0) || (p.reserviertMenge ?? 0) < 0 ||
            (p.reserviertMenge ?? 0) > p.menge - (p.uebergebenMenge ?? 0) ||
            !gueltigeRappen(p.einzelpreis) || rappen(p.positionsbetrag) !== rappen(p.einzelpreis) * p.menge ||
            (verkauf.zusaetzlicherRabatt ?? 0) !== 0 || !rabatte ||
            (!gemischt && (rabatte.length !== zuordnungen.length || rabatte.some(r => !r.einmaligProMitglied))) ||
            zuordnungen.length !== (verkauf.erstbezugsIds ?? []).length ||
            new Set(zuordnungen.map(z => z.anspruch)).size !== zuordnungen.length ||
            zuordnungen.some(z => !verkauf.erstbezugsIds!.includes(z.anspruch) ||
              !Number.isSafeInteger(z.positionsIndex) || !verkauf.positionen[z.positionsIndex]?.menge ||
              !gueltigeRappen(z.rabattBetrag) ||
              !rabatte.some(r => r.rabattId === z.rabattId && r.betrag === z.rabattBetrag)) ||
            (!gemischt && zuordnungen.reduce((s,z) => s + rappen(z.rabattBetrag),0) !== rappen(verkauf.rabattTotal))) {
          throw new Stornierungsfehler('Erstbezugszuordnung oder Bestellmenge ist nicht eindeutig.', 409);
        }
        const freigaben = menge === p.menge ? zuordnungen.filter(z => z.positionsIndex === index) : [];
        let korrektur: ReturnType<typeof korrigiereRabattAbschnitte> | undefined;
        if (gemischt) {
          try {
            if (abschnitte.reduce((s,a)=>s+a.rabattRappen,0) !== rappen(verkauf.rabattTotal) ||
                abschnitte.some(a => !verkauf.positionen[a.positionsIndex] || !rabatte.some(r=>r.rabattId===a.regelId)) ||
                rabatte.some(r=>abschnitte.filter(a=>a.regelId===r.rabattId).reduce((s,a)=>s+a.rabattRappen,0)!==rappen(r.betrag)) ||
                zuordnungen.some(z=>!abschnitte.some(a=>a.regelId===z.rabattId && a.positionsIndex===z.positionsIndex && a.abStueck===0 && a.menge===1 && a.rabattRappen===rappen(z.rabattBetrag)))) throw new Error('Inkonsistente Rabattzuordnung.');
            for (const [i,pos] of verkauf.positionen.entries()) {
              if (pos.menge > 0) korrigiereRabattAbschnitte(abschnitte,i,pos.menge,pos.menge);
              else if (abschnitte.some(a=>a.positionsIndex===i)) throw new Error('Rabatt auf stornierter Position.');
              if (abschnitte.some(a=>a.positionsIndex===i && a.rabattRappen > rappen(pos.einzelpreis)*a.menge)) throw new Error('Rabatt über Warenwert.');
            }
            korrektur = korrigiereRabattAbschnitte(abschnitte,index,p.menge,menge);
          } catch { throw new Stornierungsfehler('Rabattabschnitte sind nicht eindeutig.',409); }
        }
        const rabattKorrektur = korrektur?.rabattKorrektur ?? freigaben.reduce((s,z) => s + rappen(z.rabattBetrag),0);
        const brutto = rappen(p.einzelpreis) * menge;
        const netto = brutto - rabattKorrektur;
        if (netto < 0 || netto > rappen(verkauf.endbetrag) || brutto > rappen(verkauf.zwischentotal)) {
          throw new Stornierungsfehler('Stornierungsbetrag ist inkonsistent.', 409);
        }
        const jetzt = new Date();
        const reserve = Math.min(menge,p.reserviertMenge ?? 0);
        const positionen = verkauf.positionen.map((alt,i) => i === index ? { ...alt, menge: alt.menge-menge,
          positionsbetrag: (rappen(alt.positionsbetrag)-brutto)/100, reserviertMenge: (alt.reserviertMenge ?? 0)-reserve,
          storniertMenge: (alt.storniertMenge ?? 0)+menge } : alt);
        const ids = freigaben.map(z => z.anspruch);
        const endbetrag = (rappen(verkauf.endbetrag)-netto)/100;
        let gutschriftId: string | null = null;
        let rueckerstattungOffen = 0;
        let bezahlt = 0;
        if (verkauf.rechnungId) {
          if (!idGueltig(verkauf.rechnungId)) throw new Stornierungsfehler('Ungültige Belegreferenz.',409);
          const rechnungen = db.collection<Rechnung>('vereinskleider_rechnungen');
          const rechnung = await rechnungen.findOne({ _id: new ObjectId(verkauf.rechnungId), vereinId, verkaufId: verkaufId.toString() }, { session });
          const bp = rechnung?.positionen?.[index];
          if (!rechnung || !bp || bp.artikelId !== p.artikelId || bp.groesseId !== p.groesseId ||
              bp.verkaufsart !== p.verkaufsart || bp.einzelpreis !== p.einzelpreis ||
              bp.menge < p.menge || !gueltigeRappen(rechnung.gesamtbetrag) ||
              !gueltigeRappen(rechnung.bezahltBetrag) || !gueltigeRappen(rechnung.gutgeschriebenBetrag ?? 0) ||
              rechnung.bezahltBetrag > rechnung.gesamtbetrag ||
              rappen(rechnung.gesamtbetrag) - rappen(rechnung.gutgeschriebenBetrag ?? 0) !== rappen(verkauf.endbetrag) ||
              (rechnung.status === 'storniert' && netto !== 0)) {
            throw new Stornierungsfehler('Erstbezugsrechnung stimmt nicht eindeutig mit dem Verkauf überein.',409);
          }
          bezahlt = rappen(rechnung.bezahltBetrag);
          const gutgeschrieben = rappen(rechnung.gutgeschriebenBetrag ?? 0) + netto;
          rueckerstattungOffen = Math.max(0, bezahlt - rappen(endbetrag))/100;
          if (netto > 0) {
            const neuerStatus: Rechnung['status'] = endbetrag === 0 ? 'storniert' : bezahlt >= rappen(endbetrag) ? 'bezahlt' : bezahlt > 0 ? 'teilweise_bezahlt' : 'offen';
            const korrigiert = await rechnungen.updateOne({ _id: rechnung._id, vereinId, status: rechnung.status,
              bezahltBetrag: rechnung.bezahltBetrag, gutgeschriebenBetrag: rechnung.gutgeschriebenBetrag === undefined ? { $exists: false } : rechnung.gutgeschriebenBetrag },
              { $set: { gutgeschriebenBetrag: gutgeschrieben/100, rueckerstattungOffen, status: neuerStatus, aktualisiertAm: jetzt } }, { session });
            if (korrigiert.modifiedCount !== 1) throw new Stornierungsfehler('Rechnung wurde zwischenzeitlich geändert.',409);
            const gs = new ObjectId();
            gutschriftId = gs.toString();
            await db.collection('vereinskleider_gutschriften').insertOne({
              ...(rechnung.aussteller ? { aussteller: rechnung.aussteller } : {}),
              _id: gs, vereinId, verkaufId: verkaufId.toString(), rechnungId: rechnung._id.toString(),
              rechnungsnummer: rechnung.rechnungsnummer, gutschriftnummer: `GS-${gs.toString().slice(-12).toUpperCase()}`,
              positionsIndex: index, artikelId: p.artikelId, groesseId: p.groesseId, artikelname: p.artikelname ?? '',
              menge, einzelpreis: p.einzelpreis, rabattBetrag: rabattKorrektur/100, betrag: netto/100,
              grund, erstelltAm: jetzt, status: 'erstellt', pdfStatus: 'ausstehend', clubdeskExportStatus: 'nicht_exportiert'
            }, { session });
          }
        }
        const status = positionen.every(p => p.menge === 0) ? 'storniert' :
          positionen.some(p => p.verkaufsart === 'bestellung' && p.menge > (p.uebergebenMenge ?? 0)) ? 'offen' : 'abgeschlossen';
        const update = await sammlung.updateOne({ _id: verkaufId, vereinId, aktualisiertAm: verkauf.aktualisiertAm }, { $set: {
          positionen, status, endbetrag, restbetragBekannt: Math.max(0, rappen(endbetrag)-bezahlt)/100, zahlungsstatus: bezahlt >= rappen(endbetrag) ? 'bezahlt' : bezahlt > 0 ? 'teilweise_bezahlt' : 'offen',
          zwischentotal: (rappen(verkauf.zwischentotal)-brutto)/100, rabattTotal: (rappen(verkauf.rabattTotal)-rabattKorrektur)/100,
          erstbezugsIds: (verkauf.erstbezugsIds ?? []).filter(id => !ids.includes(id)),
          erstbezugsPositionen: zuordnungen.filter(z => !ids.includes(z.anspruch)),
          rabatte: korrektur ? rabatte.filter(r=>korrektur!.abschnitte.some(a=>a.regelId===r.rabattId)).map(r=>({...r,betrag:(rappen(r.betrag)-(korrektur!.korrekturen[r.rabattId] ?? 0))/100})) : rabatte.filter(r => !freigaben.some(z => z.rabattId === r.rabattId)),
          ...(korrektur ? { rabattAbschnitte: korrektur.abschnitte } : {}),
          bestellMenge: positionen.filter(p => p.verkaufsart === 'bestellung').reduce((s,p) => s+p.menge,0),
          aktualisiertAm: jetzt, stornierungen: [...(verkauf.stornierungen ?? []), { positionsIndex: index, menge, grund,
            storniertAm: jetzt, storniertVon: locals.benutzer!.id, storniertVonName: [locals.benutzer!.vorname, locals.benutzer!.nachname].filter(Boolean).join(' ').trim() || undefined,
            erstbezugsFreigaben: freigaben, rabattKorrektur: rabattKorrektur/100 }]
        } }, { session });
        if (update.modifiedCount !== 1) throw new Stornierungsfehler('Verkauf wurde zwischenzeitlich geändert.',409);
        if (ids.length) {
          const freigabe = await db.collection<{ vereinId: string; erstbezugsRabattIds?: string[] }>('clubdesk_mitglieder').updateOne(
            { _id: new ObjectId(verkauf.mitgliedId), vereinId, erstbezugsRabattIds: { $all: ids } },
            { $pullAll: { erstbezugsRabattIds: ids } }, { session });
          if (freigabe.modifiedCount !== 1) throw new Stornierungsfehler('Erstbezugsanspruch konnte nicht freigegeben werden.',409);
        }
        return { verkaufId: eingabe.verkaufId, positionsIndex: index, storniert: menge, freigegebeneReserve: reserve,
          gutschriftId, gutschriftBetrag: gutschriftId ? netto/100 : 0, rueckerstattungOffen, status };
      }
      // Manuelle Rabattkorrektur auf einer vollständigen Rechnung.
      if (verkauf.rechnungId && Array.isArray(verkauf.positionsRabatte) &&
          !(verkauf.rabatte ?? []).length && !(verkauf.erstbezugsIds ?? []).length &&
          !(verkauf.trancheRechnungIds ?? []).length) {
        const p = verkauf.positionen?.[index];
        if (!p || p.verkaufsart !== 'bestellung' || p.preisOffen ||
            !idGueltig(verkauf.rechnungId) || !Number.isSafeInteger(p.menge) ||
            !Number.isSafeInteger(p.uebergebenMenge ?? 0) || (p.uebergebenMenge ?? 0) < 0 ||
            !Number.isSafeInteger(p.reserviertMenge ?? 0) || (p.reserviertMenge ?? 0) < 0 ||
            (p.reserviertMenge ?? 0) > p.menge - (p.uebergebenMenge ?? 0) ||
            menge > p.menge - (p.uebergebenMenge ?? 0) || (verkauf.retouren ?? []).length) {
          throw new Stornierungsfehler('Rabattierte Bestellposition kann nicht sicher storniert werden.', 409);
        }
        const rechnungen = db.collection<Rechnung>('vereinskleider_rechnungen');
        const rechnung = await rechnungen.findOne({ _id: new ObjectId(verkauf.rechnungId), vereinId,
          verkaufId: verkaufId.toString() }, { session });
        const bp = rechnung?.positionen?.[index];
        if (!rechnung || !bp || bp.artikelId !== p.artikelId || bp.groesseId !== p.groesseId ||
            bp.verkaufsart !== p.verkaufsart || bp.einzelpreis !== p.einzelpreis ||
            (bp.storniertMenge ?? 0) !== 0 || !gueltigeRappen(rechnung.gesamtbetrag) ||
            !gueltigeRappen(rechnung.bezahltBetrag) || !gueltigeRappen(rechnung.gutgeschriebenBetrag ?? 0) ||
            bp.menge !== p.menge + (p.storniertMenge ?? 0)) {
          throw new Stornierungsfehler('Rechnungsposition ist nicht eindeutig zugeordnet.', 409);
        }
        let k;
        try {
          k = berechneRabattretoure(rechnung, index, p.storniertMenge ?? 0, menge);
        } catch { throw new Stornierungsfehler('Ungültige Rabattbasis auf der Rechnung.', 409); }
        const z = verkauf.positionsRabatte[index];
        if (!z || z.regelRabattRappen !== 0 || z.manuellerRabattRappen !== k.restRabattRappen + k.rabattKorrekturRappen ||
            z.bruttoRappen !== rappen(p.positionsbetrag) || z.bruttoRappen !== rappen(p.einzelpreis)*p.menge ||
            ![verkauf.endbetrag, verkauf.zwischentotal, verkauf.rabattTotal, verkauf.zusaetzlicherRabatt].every(gueltigeRappen) ||
            verkauf.rabattTotal !== verkauf.zusaetzlicherRabatt ||
            rappen(verkauf.endbetrag) !== rappen(rechnung.gesamtbetrag)-rappen(rechnung.gutgeschriebenBetrag ?? 0) ||
            rappen(verkauf.zwischentotal) < k.bruttoKorrekturRappen || rappen(verkauf.rabattTotal) < k.rabattKorrekturRappen) {
          throw new Stornierungsfehler('Verkauf und Rabattbasis stimmen nicht überein.', 409);
        }
        const gutschriften = db.collection('vereinskleider_gutschriften');
        const bisher = await gutschriften.find({ vereinId, rechnungId: rechnung._id.toString() }, { session }).toArray();
        let summe = 0, erstattet = 0;
        for (const g of bisher) {
          if (!gueltigeRappen(g.betrag) || !gueltigeRappen(g.rueckerstattetBetrag ?? 0) ||
              (g.rueckerstattetBetrag ?? 0) > g.betrag) throw new Stornierungsfehler('Ungültige Gutschrift.', 409);
          summe += rappen(g.betrag);
          erstattet += rappen(g.rueckerstattetBetrag ?? 0);
        }
        if (summe !== rappen(rechnung.gutgeschriebenBetrag ?? 0)) throw new Stornierungsfehler('Gutschriften inkonsistent.', 409);
        let finanz;
        try {
          finanz = berechneBelegkorrektur(rappen(rechnung.gesamtbetrag), rappen(rechnung.bezahltBetrag), summe, k.nettoKorrekturRappen, erstattet);
        } catch { throw new Stornierungsfehler('Ungültige Belegkorrektur.', 409); }
        const jetzt = new Date();
        const reserve = Math.min(menge, p.reserviertMenge ?? 0);
        const positionen = verkauf.positionen.map((alt,i) => i === index ? {...alt, menge: alt.menge-menge,
          positionsbetrag: (z.bruttoRappen-k.bruttoKorrekturRappen)/100,
          reserviertMenge: (alt.reserviertMenge ?? 0)-reserve, storniertMenge: (alt.storniertMenge ?? 0)+menge} : alt);
        const positionsRabatte = verkauf.positionsRabatte.map((alt: typeof z,i: number) => i === index ?
          {...alt, bruttoRappen: z.bruttoRappen-k.bruttoKorrekturRappen, manuellerRabattRappen: k.restRabattRappen} : alt);
        const status = positionen.every(p => p.menge === 0) ? 'storniert' :
          positionen.some(p => p.verkaufsart === 'bestellung' && p.menge > (p.uebergebenMenge ?? 0)) ? 'offen' : 'abgeschlossen';
        let gutschriftId: string | null = null;
        if (k.nettoKorrekturRappen > 0) {
          const u = await rechnungen.updateOne({_id: rechnung._id, vereinId, bezahltBetrag: rechnung.bezahltBetrag,
            gutgeschriebenBetrag: rechnung.gutgeschriebenBetrag === undefined ? {$exists:false} : rechnung.gutgeschriebenBetrag},
            {$set:{gutgeschriebenBetrag: finanz.gutgeschriebenRappen/100, rueckerstattungOffen: finanz.rueckerstattungOffenRappen/100,
              status: finanz.status, aktualisiertAm: jetzt}}, {session});
          if (u.modifiedCount !== 1) throw new Stornierungsfehler('Rechnung wurde geändert.',409);
          const gs = new ObjectId();
          gutschriftId = gs.toString();
          await gutschriften.insertOne({_id:gs, vereinId, verkaufId:verkaufId.toString(), rechnungId:rechnung._id.toString(),
            rechnungsnummer:rechnung.rechnungsnummer, gutschriftnummer:`GS-${gs.toString().slice(-12).toUpperCase()}`,
            positionsIndex:index, artikelId:p.artikelId, groesseId:p.groesseId, artikelname:p.artikelname ?? '',
            menge, einzelpreis:p.einzelpreis, rabattBetrag:k.rabattKorrekturRappen/100, betrag:k.nettoKorrekturRappen/100,
            grund, erstelltAm:jetzt, status:'erstellt', pdfStatus:'ausstehend', clubdeskExportStatus:'nicht_exportiert'}, {session});
        }
        const rabattTotal = (rappen(verkauf.rabattTotal)-k.rabattKorrekturRappen)/100;
        const u = await sammlung.updateOne({_id:verkaufId, vereinId, aktualisiertAm:verkauf.aktualisiertAm},
          {$set:{positionen, positionsRabatte, status, rabattTotal, zusaetzlicherRabatt:rabattTotal,
            endbetrag:finanz.nettoRappen/100, zwischentotal:(rappen(verkauf.zwischentotal)-k.bruttoKorrekturRappen)/100,
            restbetragBekannt:finanz.restbetragRappen/100, zahlungsstatus:finanz.restbetragRappen === 0 ? 'bezahlt' : finanz.status,
            bestellMenge:positionen.filter(p=>p.verkaufsart==='bestellung').reduce((s,p)=>s+p.menge,0),
            aktualisiertAm:jetzt, stornierungen:[...(verkauf.stornierungen ?? []),{positionsIndex:index, menge, grund,
              storniertAm:jetzt, storniertVon:locals.benutzer!.id, rabattKorrektur:k.rabattKorrekturRappen/100}]}}, {session});
        if (u.modifiedCount !== 1) throw new Stornierungsfehler('Verkauf wurde geändert.',409);
        return {verkaufId:eingabe.verkaufId, positionsIndex:index, storniert:menge, freigegebeneReserve:reserve,
          gutschriftId, gutschriftBetrag:k.nettoKorrekturRappen/100, rueckerstattungOffen:finanz.rueckerstattungOffenRappen/100,status};
      }
      // Ohne Beleg bleibt der bisherige Schutz für bereits bezahlte Verkäufe bestehen.
      if (!verkauf.rechnungId && ((verkauf.bezahltBetrag ?? 0) > 0 ||
          (verkauf.zahlungen ?? []).some((z) => z.betrag > 0))) {
        throw new Stornierungsfehler('Für bezahlte Verkäufe ohne Beleg ist zuerst eine Belegkorrektur erforderlich.', 409);
      }
      if ((verkauf.rabatte ?? []).some((r) => r.betrag > 0) || (verkauf.zusaetzlicherRabatt ?? 0) > 0 || verkauf.rabattTotal !== 0) {
        throw new Stornierungsfehler('Für Verkäufe mit Rabatten muss zuerst die anteilige Rabattkorrektur umgesetzt werden.', 409);
      }
      if (!Array.isArray(verkauf.positionen)) throw new Stornierungsfehler('Verkaufspositionen fehlen.', 409);
      const position = verkauf.positionen[index];
      if (!position || position.verkaufsart !== 'bestellung') {
        throw new Stornierungsfehler('Aktuell können nur noch nicht übergebene Bestellartikel storniert werden.', 409);
      }
      const uebergeben = position.uebergebenMenge ?? 0;
      const reserviert = position.reserviertMenge ?? 0;
      if (!Number.isSafeInteger(position.menge) || position.menge < 1 ||
          !Number.isSafeInteger(uebergeben) || uebergeben < 0 || uebergeben > position.menge ||
          !Number.isSafeInteger(reserviert) || reserviert < 0 || reserviert > position.menge - uebergeben ||
          !Number.isFinite(position.einzelpreis) || !Number.isFinite(position.positionsbetrag)) {
        throw new Stornierungsfehler('Bestellmengen oder Preise sind inkonsistent.', 409);
      }
      const offen = position.menge - uebergeben;
      if (menge > offen) throw new Stornierungsfehler(`Nur ${offen} nicht übergebene Stück können storniert werden.`, 409);
      // Die reservierte Menge wird zuerst freigegeben. Der physische Bestand
      // bleibt unverändert, da die Ware noch nicht übergeben wurde.
      const freigegebeneReserve = Math.min(menge, reserviert);
      const neuerPositionsbetrag = rappen(position.einzelpreis) * (position.menge - menge);
      const alterPositionsbetrag = rappen(position.positionsbetrag);
      const differenz = alterPositionsbetrag - neuerPositionsbetrag;
      let gutschriftBetrag = differenz;
      if (differenz < 0 || !Number.isSafeInteger(differenz) ||
          rappen(verkauf.endbetrag) < differenz || rappen(verkauf.zwischentotal) < differenz) {
        throw new Stornierungsfehler('Der Verkaufsbetrag ist inkonsistent.', 409);
      }
      const rechnungen = db.collection<Rechnung>('vereinskleider_rechnungen');
      let rechnung: Rechnung | null = null;
      let gutgeschriebenVorher = 0;
      let bezahlt = 0;
      let gesamt = 0;
      if (verkauf.rechnungId) {
        if (!idGueltig(verkauf.rechnungId)) throw new Stornierungsfehler('Ungültige Belegreferenz.', 409);
        rechnung = await rechnungen.findOne({
          _id: new ObjectId(verkauf.rechnungId), vereinId, verkaufId: verkaufId.toString()
        }, { session });
        if (!rechnung || rechnung.status === 'storniert') {
          throw new Stornierungsfehler('Rechnung fehlt oder ist bereits storniert.', 409);
        }
        if (!gueltigeRappen(rechnung.gesamtbetrag) || !gueltigeRappen(rechnung.bezahltBetrag) ||
            !gueltigeRappen(rechnung.gutgeschriebenBetrag ?? 0)) {
          throw new Stornierungsfehler('Die Rechnungsbeträge sind ungültig.', 409);
        }
        gesamt = rappen(rechnung.gesamtbetrag);
        bezahlt = rappen(rechnung.bezahltBetrag);
        gutgeschriebenVorher = rappen(rechnung.gutgeschriebenBetrag ?? 0);
        if (bezahlt > gesamt || gutgeschriebenVorher > gesamt ||
            (verkauf.hatNachtraeglicheRabattkorrektur !== true && differenz > gesamt - gutgeschriebenVorher)) {
          throw new Stornierungsfehler('Gutschrift übersteigt den verbleibenden Rechnungsbetrag.', 409);
        }
        const belegPosition = rechnung.positionen?.[index];
        if (!belegPosition || belegPosition.artikelId !== position.artikelId ||
            belegPosition.groesseId !== position.groesseId ||
            belegPosition.verkaufsart !== position.verkaufsart ||
            rappen(belegPosition.einzelpreis) !== rappen(position.einzelpreis)) {
          throw new Stornierungsfehler('Rechnungsposition und Bestellposition stimmen nicht überein.', 409);
        }
      }
      const jetzt = new Date();
      let gutschriftId: string | null = null;
      let rueckerstattungOffen = 0;
      if (rechnung) {
        const bisherigeGutschriften = await db.collection('vereinskleider_gutschriften')
          .find({ vereinId, rechnungId: rechnung._id.toString() }, { session }).toArray();
        let bisherRueckerstattet = 0;
        let summeGutschriften = 0;
        for (const g of bisherigeGutschriften) {
          if (!gueltigeRappen(g.betrag) || !gueltigeRappen(g.rueckerstattetBetrag ?? 0) ||
              rappen(g.rueckerstattetBetrag ?? 0) > rappen(g.betrag)) {
            throw new Stornierungsfehler('Gutschriften oder Rückerstattungen sind inkonsistent.', 409);
          }
          summeGutschriften += rappen(g.betrag);
          bisherRueckerstattet += rappen(g.rueckerstattetBetrag ?? 0);
        }
        if (summeGutschriften !== gutgeschriebenVorher) {
          throw new Stornierungsfehler('Gutschriften stimmen nicht mit der Rechnung überein.', 409);
        }
        if (verkauf.hatNachtraeglicheRabattkorrektur === true) {
          const bp = rechnung.positionen[index];
          const bisher = position.storniertMenge ?? 0;
          if (bp.menge !== position.menge + bisher) throw new Stornierungsfehler('Inkonsistente Mengenbasis.', 409);
          try {
            const anteil = nachtraeglicherRetourenrabatt(bisherigeGutschriften.map(g => ({
              typ: g.typ, positionsKorrekturen: g.positionsKorrekturen, bereitsKorrigierteMengen: g.bereitsKorrigierteMengen
            })), index, bp.menge, bisher, menge);
            if (anteil > differenz) throw new Error('Rabatt übersteigt Warenwert.');
            gutschriftBetrag -= anteil;
          } catch { throw new Stornierungsfehler('Ungültige nachträgliche Rabattbasis.', 409); }
        }
        let korrektur;
        try {
          korrektur = berechneBelegkorrektur(gesamt, bezahlt, gutgeschriebenVorher, gutschriftBetrag, bisherRueckerstattet);
        } catch {
          throw new Stornierungsfehler('Belegkorrektur ist inkonsistent.', 409);
        }
        const gutgeschriebenNeu = korrektur.gutgeschriebenRappen;
        rueckerstattungOffen = korrektur.rueckerstattungOffenRappen / 100;
        const neuerRechnungsstatus: Rechnung['status'] = korrektur.status;
        const aktualisierteRechnung = await rechnungen.updateOne(
          { _id: rechnung._id, vereinId, status: rechnung.status,
            gutgeschriebenBetrag: rechnung.gutgeschriebenBetrag === undefined
              ? { $exists: false } : rechnung.gutgeschriebenBetrag,
            bezahltBetrag: rechnung.bezahltBetrag },
          { $set: { gutgeschriebenBetrag: gutgeschriebenNeu / 100,
            rueckerstattungOffen, status: neuerRechnungsstatus, aktualisiertAm: jetzt } },
          { session }
        );
        if (aktualisierteRechnung.modifiedCount !== 1) {
          throw new Stornierungsfehler('Die Rechnung wurde zwischenzeitlich geändert. Bitte neu laden.', 409);
        }
        if (gutschriftBetrag > 0) {
        const gutschrift = new ObjectId();
        gutschriftId = gutschrift.toString();
        await db.collection('vereinskleider_gutschriften').insertOne({
          ...(rechnung.aussteller ? { aussteller: rechnung.aussteller } : {}),
          _id: gutschrift, vereinId, verkaufId: verkaufId.toString(),
          rechnungId: rechnung._id.toString(), rechnungsnummer: rechnung.rechnungsnummer,
          gutschriftnummer: `GS-${gutschrift.toString().slice(-12).toUpperCase()}`,
          positionsIndex: index, artikelId: position.artikelId,
          groesseId: position.groesseId, artikelname: position.artikelname ?? '',
          menge, einzelpreis: position.einzelpreis, betrag: gutschriftBetrag / 100,
          ...(gutschriftBetrag !== differenz ? { rabattBetrag: (differenz - gutschriftBetrag) / 100 } : {}),
          grund, erstelltAm: jetzt, status: 'erstellt',
          pdfStatus: 'ausstehend', clubdeskExportStatus: 'nicht_exportiert'
        }, { session });
        }
      }
      const neuePositionen = verkauf.positionen.map((p, i) => i === index ? {
        ...p,
        menge: p.menge - menge,
        positionsbetrag: neuerPositionsbetrag / 100,
        reserviertMenge: reserviert - freigegebeneReserve,
        storniertMenge: (p.storniertMenge ?? 0) + menge
      } : p);
      const aktivePositionen = neuePositionen.filter((p) => p.menge > 0);
      const nochOffen = aktivePositionen.some((p) => p.verkaufsart === 'bestellung' &&
        p.menge > (p.uebergebenMenge ?? 0));
      const allesStorniert = aktivePositionen.length === 0;
      const aktualisiert = await sammlung.updateOne(
        { _id: verkaufId, vereinId, aktualisiertAm: verkauf.aktualisiertAm },
        { $set: {
          positionen: neuePositionen,
          zwischentotal: (rappen(verkauf.zwischentotal) - differenz) / 100,
          endbetrag: (rappen(verkauf.endbetrag) - differenz) / 100,
          bestellMenge: neuePositionen.filter((p) => p.verkaufsart === 'bestellung').reduce((s, p) => s + p.menge, 0),
          status: allesStorniert ? 'storniert' : nochOffen ? 'offen' : 'abgeschlossen',
          aktualisiertAm: jetzt,
          stornierungen: [
            ...(verkauf.stornierungen ?? []),
            { positionsIndex: index, menge, grund, storniertAm: jetzt, storniertVon: locals.benutzer!.id, storniertVonName: [locals.benutzer!.vorname, locals.benutzer!.nachname].filter(Boolean).join(' ').trim() || undefined }
          ]
        } },
        { session }
      );
      if (aktualisiert.modifiedCount !== 1) throw new Stornierungsfehler('Verkauf wurde zwischenzeitlich geändert. Bitte neu laden.', 409);
      return { verkaufId: eingabe.verkaufId, positionsIndex: index, storniert: menge,
        freigegebeneReserve, gutschriftId, gutschriftBetrag: gutschriftId ? gutschriftBetrag / 100 : 0,
        rueckerstattungOffen, status: allesStorniert ? 'storniert' : nochOffen ? 'offen' : 'abgeschlossen' };
    });
    return json({ erfolg: true, stornierung: ergebnis });
  } catch (fehler) {
    if (fehler instanceof Stornierungsfehler) return json({ fehler: fehler.message }, { status: fehler.statusCode });
    console.error('Stornierung Vereinskleider:', fehler instanceof Error ? fehler.name : 'Unbekannter Fehler');
    return json({ fehler: 'Stornierung konnte nicht gespeichert werden.' }, { status: 500 });
  } finally {
    await session.endSession();
  }
};


// Gutschriften für die Verrechnungsübersicht laden.
export const GET: RequestHandler = async ({ locals }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'kleiderhistorie:lesen');
  if (zugriff) return zugriff;
  try {
    const vereinId = locals.benutzer!.vereinId;
    const gutschriften = await db.collection('vereinskleider_gutschriften')
      .find({ vereinId })
      .sort({ erstelltAm: -1 })
      .limit(1000)
      .project({ rechnungId: 1, gutschriftnummer: 1, artikelname: 1, menge: 1, betrag: 1, grund: 1, erstelltAm: 1, bearbeitungsstatus: 1, rueckerstattetBetrag: 1, rueckerstattungen: 1, clubdeskVerbuchung: 1 })
      .toArray();
    return json({
      gutschriften: gutschriften.map((g) => ({ ...g, _id: g._id.toString() })),
      begrenzt: gutschriften.length === 1000
    });
  } catch (fehler) {
    console.error('Gutschriften laden:', fehler instanceof Error ? fehler.name : 'Unbekannter Fehler');
    return json({ fehler: 'Gutschriften konnten nicht geladen werden.' }, { status: 500 });
  }
};
