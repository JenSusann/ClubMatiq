import { ladeKleiderreservierungen, Reservierungsfehler } from '../../../lib/server/kleiderreservierungen';
import { sichererBestandsfilter } from '../../../lib/server/lagerbestand';
import { erstellePositionsRabatte, verteileRegelRabatt } from '../../../lib/rabattzuordnung';
import { verteileRabatte, type RabattAbschnitt } from '../../../lib/rabattverteilung';
import { json } from '@sveltejs/kit';
import { ObjectId } from 'mongodb';
import { db, client } from '../../../lib/server/mongodb';
import { protokolliereLagerbewegung } from '../../../lib/server/lagerbewegungen';
import { pruefeBerechtigung } from '../../../lib/server/berechtigungen';
import type { RequestHandler } from './$types';
import { ermittleRiegen, type Gruppenmitglied, type Riegenregel, type Zuordnungsriege } from '../../../lib/server/riegenzuordnung';
import { berechneZahlungsstand } from '../../../lib/server/vereinskleider-teilzahlungen';

type PositionEingabe = {
  artikelId: string;
  groesseId: string | null;
  menge: number;
  einzelpreis?: number;
  preisOffen?: boolean;
};
type Rabattart = 'prozent' | 'betrag' | 'fixpreis';
type Rabattregel = {
  _id: ObjectId;
  name: string;
  rabattart: Rabattart;
  wert: number;
  geltungsbereich: 'warenkorb' | 'artikel' | 'kategorie';
  artikelIds?: string[];
  kategorieIds?: string[];
  riegen?: string[];
  maximaleMenge?: number | null;
  gueltigAb?: string | null;
  gueltigBis?: string | null;
  einmaligProMitglied?: boolean;
  anspruchsgruppe?: string;
  kombinierbar?: boolean;
  aktiv?: boolean;
};
type PositionGeprueft = Omit<PositionEingabe, 'einzelpreis'> & {
  einzelpreis: number | null;
  artikelname: string;
  kategorieId: string;
  positionsbetrag: number;
};

const geld = (betrag: number) => Math.round((betrag + Number.EPSILON) * 100);
const betragGueltig = (wert: unknown): wert is number =>
  typeof wert === 'number' && Number.isFinite(wert) && wert >= 0 &&
  Math.abs(wert * 100 - Math.round(wert * 100)) < 0.000001;
const gueltigeId = (wert: unknown): wert is string =>
  typeof wert === 'string' && ObjectId.isValid(wert) && new ObjectId(wert).toString() === wert.toLowerCase();

class Verkaufsfehler extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

function pruefeEingabe(daten: unknown) {
  if (!daten || typeof daten !== 'object' || Array.isArray(daten)) {
    throw new Verkaufsfehler('Ungültige Verkaufsdaten.');
  }
  const d = daten as Record<string, unknown>;
  if (d.verkaufsart !== 'direkt' && d.verkaufsart !== 'bestellung' && d.verkaufsart !== 'automatisch') {
    throw new Verkaufsfehler('Ungültige Verkaufsart.');
  }
  if (typeof d.kaeufer !== 'string' || !d.kaeufer.trim() || d.kaeufer.length > 200) {
    throw new Verkaufsfehler('Bitte einen Käufer angeben (maximal 200 Zeichen).');
  }
  if (!['rechnung', 'twint', 'bar'].includes(d.zahlungsart as string)) {
    throw new Verkaufsfehler('Ungültige Zahlungsart.');
  }
  if (d.zahlungErhalten !== undefined && typeof d.zahlungErhalten !== 'boolean') {
    throw new Verkaufsfehler('Ungültige Zahlungsbestätigung.');
  }
  if (d.zahlungsart === 'rechnung' && d.zahlungErhalten === true) {
    throw new Verkaufsfehler('Bei Zahlungsart Rechnung kann die Zahlung nicht beim Verkauf bestätigt werden.');
  }
  if (d.bemerkung !== undefined && (typeof d.bemerkung !== 'string' || d.bemerkung.length > 2000)) {
    throw new Verkaufsfehler('Ungültige Bemerkung.');
  }
  if (!Array.isArray(d.riegen) || d.riegen.length === 0 || d.riegen.length > 30 ||
      !d.riegen.every((r) => typeof r === 'string' && r.trim() && r.length <= 100)) {
    throw new Verkaufsfehler('Bitte mindestens eine gültige Riege auswählen.');
  }
  if (!Array.isArray(d.positionen) || d.positionen.length === 0 || d.positionen.length > 100) {
    throw new Verkaufsfehler('Der Warenkorb muss 1 bis 100 Positionen enthalten.');
  }
  const positionen: PositionEingabe[] = [];
  for (const p of d.positionen) {
    if (!p || typeof p !== 'object' || Array.isArray(p) || !gueltigeId(p.artikelId) ||
        (p.groesseId !== null && !gueltigeId(p.groesseId)) ||
        !Number.isSafeInteger(p.menge) || p.menge < 1 || p.menge > 10000 ||
        (p.einzelpreis !== undefined && !betragGueltig(p.einzelpreis)) ||
        (p.preisOffen !== undefined && typeof p.preisOffen !== 'boolean')) {
      throw new Verkaufsfehler('Eine Warenkorbposition ist ungültig.');
    }
    positionen.push({ artikelId: p.artikelId.toLowerCase(), groesseId: p.groesseId?.toLowerCase() ?? null, menge: p.menge, einzelpreis: p.einzelpreis, preisOffen: p.preisOffen === true });
  }
  if (d.mitgliedId != null && !gueltigeId(d.mitgliedId)) throw new Verkaufsfehler('Ungültige Mitglieder-ID.');
  const rabattIds = d.rabattIds ?? [];
  if (!Array.isArray(rabattIds) || rabattIds.length > 30 || !rabattIds.every(gueltigeId) ||
      new Set(rabattIds).size !== rabattIds.length) {
    throw new Verkaufsfehler('Ungültige Rabattregel-Auswahl.');
  }
  const zusatz = d.zusaetzlicherRabatt ?? 0;
  if (!betragGueltig(zusatz)) throw new Verkaufsfehler('Ungültiger zusätzlicher Rabatt.');
  return {
    verkaufsart: d.verkaufsart as 'direkt' | 'bestellung' | 'automatisch',
    kaeufer: (d.kaeufer as string).trim(),
    mitgliedId: (d.mitgliedId as string | null | undefined) ?? null,
    zahlungsart: d.zahlungsart as string,
    zahlungErhalten: d.zahlungErhalten === true,
    bemerkung: (d.bemerkung as string | undefined)?.trim() ?? '',
    riegen: [...new Set(d.riegen as string[])],
    positionen,
    rabattIds: rabattIds as string[],
    zusaetzlicherRabatt: zusatz as number
  };
}

export const POST: RequestHandler = async ({ request, locals }) => {
  const berechtigungsfehler = pruefeBerechtigung(locals.benutzer, 'kleiderverkauf:erfassen');
  if (berechtigungsfehler) return berechtigungsfehler;

  let eingabe: ReturnType<typeof pruefeEingabe>;
  try {
    eingabe = pruefeEingabe(await request.json().catch(() => null));
  } catch (error) {
    return json({ fehler: error instanceof Error ? error.message : 'Ungültige Eingabe.' }, { status: 400 });
  }

  if (eingabe.zahlungErhalten) {
    const zahlungszugriff = pruefeBerechtigung(locals.benutzer, 'finanzen:zahlung_erfassen');
    if (zahlungszugriff) return zahlungszugriff;
  }
  if (eingabe.zusaetzlicherRabatt > 0) {
    const rabattzugriff = pruefeBerechtigung(locals.benutzer, 'kleiderverkauf:rabatt');
    if (rabattzugriff) return rabattzugriff;
  }
  const vereinId = locals.benutzer!.vereinId;
  const session = client.startSession();
  try {
    const ergebnis = await session.withTransaction(async () => {
      const mitglied = eingabe.mitgliedId ? await db.collection('clubdesk_mitglieder').findOne({
        _id: new ObjectId(eingabe.mitgliedId), vereinId, aktiv: { $ne: false }
      }, { session }) : null;
      if (eingabe.mitgliedId && !mitglied) throw new Verkaufsfehler('Mitglied nicht gefunden oder inaktiv.', 409);
      const artikelCollection = db.collection('artikel');
      const variantenCollection = db.collection('artikelvarianten');
      const preiseCollection = db.collection('vereinskleider_preise');
      const geprueft: PositionGeprueft[] = [];
      const mengen = new Map<string, { artikelId: string; groesseId: string | null; menge: number }>();

      for (const position of eingabe.positionen) {
        const artikel = await artikelCollection.findOne({ _id: new ObjectId(position.artikelId), vereinId }, { session });
        if (!artikel) throw new Verkaufsfehler('Ein Artikel wurde nicht gefunden.', 404);
        if (artikel.archiviert === true) throw new Verkaufsfehler('Dieser Artikel ist archiviert und kann nicht verkauft oder bestellt werden.', 409);
        if (artikel.istVereinskleidung !== true) {
          throw new Verkaufsfehler('Ein Artikel gehört nicht zu den Vereinskleidern.');
        }
        if (artikel.hatGroessen !== (position.groesseId !== null)) {
          throw new Verkaufsfehler('Die Grössenzuordnung einer Position ist ungültig.');
        }
        if (position.groesseId !== null) {
          const variante = await variantenCollection.findOne({
            artikelId: position.artikelId, groesseId: position.groesseId, vereinId, aktiv: { $ne: false }
          }, { session });
          if (!variante) throw new Verkaufsfehler('Eine Grössenvariante ist nicht verfügbar.');
        }
        const preis = await preiseCollection.findOne({
          vereinId, artikelId: position.artikelId, groesseId: position.groesseId
        }, { session });
        if (!preis) throw new Verkaufsfehler(`Für ${artikel.name} fehlt ein Verkaufspreis.`);
        // Preis-offen-Positionen dürfen bis zur Einführung der Teilzahlungslogik
        // keinesfalls mit einem manuellen Ersatzpreis als bezahlt verbucht werden.
        if (preis.preisOffen === true) {
          // Unbekannte Preise sind ausdrücklich keine Null-Franken-Positionen.
          // Der Warenkorb kann solche Positionen bereits verbindlich vorsehen,
          // ihre Verrechnung benötigt jedoch eine separate Teilforderung.
          if (position.einzelpreis !== undefined) {
            throw new Verkaufsfehler(`Für ${artikel.name} ist der Verkaufspreis noch offen. Ein Ersatzpreis ist nicht zulässig.`, 409);
          }
          if (eingabe.verkaufsart === 'direkt') {
            throw new Verkaufsfehler('Artikel mit offenem Preis können nicht direkt verkauft werden. Bitte Automatisch oder Nur Bestellung wählen.', 409);
          }
          const schluessel = `${position.artikelId}:${position.groesseId ?? ''}`;
          const bisher = mengen.get(schluessel);
          mengen.set(schluessel, { artikelId: position.artikelId, groesseId: position.groesseId,
            menge: (bisher?.menge ?? 0) + position.menge });
          geprueft.push({ artikelId: position.artikelId, groesseId: position.groesseId,
            menge: position.menge, einzelpreis: null, preisOffen: true,
            artikelname: artikel.name, kategorieId: artikel.kategorieId, positionsbetrag: 0 });
          continue;
        }
        let einzelpreis: number;
        if (preis.preistyp === 'fix') {
          if (!betragGueltig(preis.verkaufspreis)) throw new Verkaufsfehler('Ein Fixpreis ist ungültig.');
          einzelpreis = preis.verkaufspreis;
          if (position.einzelpreis !== undefined && geld(position.einzelpreis) !== geld(einzelpreis)) {
            throw new Verkaufsfehler(`Der Preis für ${artikel.name} wurde geändert. Bitte Warenkorb neu laden.`, 409);
          }
        } else if (preis.preistyp === 'variabel') {
          const wert = position.einzelpreis ?? preis.verkaufspreis;
          if (!betragGueltig(wert)) throw new Verkaufsfehler(`Bitte einen gültigen Preis für ${artikel.name} angeben.`);
          einzelpreis = wert;
        } else {
          throw new Verkaufsfehler('Unbekannter Preistyp.');
        }
        const schluessel = `${position.artikelId}:${position.groesseId ?? ''}`;
        const bisher = mengen.get(schluessel);
        mengen.set(schluessel, {
          artikelId: position.artikelId,
          groesseId: position.groesseId,
          menge: (bisher?.menge ?? 0) + position.menge
        });
        geprueft.push({
          artikelId: position.artikelId,
          groesseId: position.groesseId,
          menge: position.menge,
          einzelpreis,
          artikelname: artikel.name,
          kategorieId: artikel.kategorieId,
          positionsbetrag: geld(einzelpreis) * position.menge
        });
      }

      const hatOffenePreise = geprueft.some((p) => p.preisOffen);
      const zwischentotalRappen = geprueft.reduce((summe, p) => summe + p.positionsbetrag, 0);
      let regelRabattRappen = 0;
      let regelRabatteJePosition = geprueft.map(() => 0);
      const regelDetailsJePosition = geprueft.map(() => [] as { rabattId: string; rabattRappen: number; berechtigteMenge: number }[]);
      const angewendeteRabatte: Array<{ rabattId: string; name: string; betrag: number; einmaligProMitglied?: boolean }> = [];
      // Historische Regelparameter unabhängig von späteren Stammdatenänderungen speichern.
      const rabattRegelSnapshot: { rabattId: string; rabattart: Rabattregel['rabattart']; wert: number; geltungsbereich: Rabattregel['geltungsbereich']; einmaligProMitglied: boolean }[] = [];
      const erstbezugsIds: string[] = [];
      const erstbezugsZuordnungen: { anspruch: string; rabattId: string; warenkorbIndex: number; rabattRappen: number }[] = [];
      let rabattAbschnitte: RabattAbschnitt[] = [];
      if (eingabe.rabattIds.length) {
        const regeln = await db.collection<Rabattregel>('rabattregeln').find({
          _id: { $in: eingabe.rabattIds.map((id) => new ObjectId(id)) }, vereinId
        }, { session }).toArray();
        if (regeln.length !== eingabe.rabattIds.length) throw new Verkaufsfehler('Eine Rabattregel existiert nicht in diesem Verein.');
        if (regeln.length > 1 && regeln.some((r) => !r.kombinierbar)) {
          throw new Verkaufsfehler('Diese Rabattregeln dürfen nicht kombiniert werden.');
        }
        const betrifft = (r: Rabattregel, p: typeof geprueft[number]) =>
          r.geltungsbereich === 'warenkorb' ||
          (r.geltungsbereich === 'artikel' && r.artikelIds?.includes(p.artikelId)) ||
          (r.geltungsbereich === 'kategorie' && r.kategorieIds?.includes(p.kategorieId));
        if (regeln.some((a, i) => regeln.slice(i + 1).some(b =>
          (a.einmaligProMitglied && b.einmaligProMitglied) &&
          (geprueft.some(p => betrifft(a, p) && betrifft(b, p)) ||
            (a.einmaligProMitglied && b.einmaligProMitglied && a.anspruchsgruppe && a.anspruchsgruppe === b.anspruchsgruppe))
        ))) throw new Verkaufsfehler('Erstbezugsregeln dürfen sich nicht überschneiden.', 409);
        const gemischt = regeln.some(r => r.einmaligProMitglied) && regeln.some(r => !r.einmaligProMitglied);
        if (gemischt) {
          try {
            rabattAbschnitte = verteileRabatte(geprueft, regeln.map(r => ({
              id: r._id.toString(), einmalig: r.einmaligProMitglied === true, kombinierbar: r.kombinierbar === true,
              art: r.rabattart, wert: r.wert, maximaleMenge: r.maximaleMenge,
              passendeIndizes: geprueft.flatMap((p,i) => betrifft(r,p) ? [i] : [])
            }))).abschnitte;
          } catch (e) { throw new Verkaufsfehler(e instanceof Error ? e.message : 'Ungültige Rabattkombination.', 409); }
        }
        const heute = new Date().toISOString().slice(0, 10);
        for (const regel of (gemischt ? [...regeln].sort((a,b) => Number(!!b.einmaligProMitglied)-Number(!!a.einmaligProMitglied) || a._id.toString().localeCompare(b._id.toString())) : regeln)) {

          if (regel.aktiv === false || (regel.gueltigAb && heute < regel.gueltigAb) ||
              (regel.gueltigBis && heute > regel.gueltigBis)) {
            throw new Verkaufsfehler(`Rabattregel «${regel.name}» ist nicht gültig.`);
          }
          if (regel.riegen?.length && !regel.riegen.some((r: string) => eingabe.riegen.includes(r))) {
            throw new Verkaufsfehler(`Rabattregel «${regel.name}» gilt nicht für die gewählte Riege.`);
          }
          if (regel.einmaligProMitglied === true && regel.riegen?.length) {
            if (!mitglied) throw new Verkaufsfehler('Für einen Erstbezug muss ein Mitglied ausgewählt werden.', 409);
            const zuordnungen = await db.collection<Riegenregel & { vereinId: string }>('clubdesk_gruppenzuordnungen').find({ vereinId }, { session }).toArray();
            const aktiveRiegen = await db.collection<Zuordnungsriege & { vereinId: string }>('riegen').find({ vereinId, aktiv: true }, { session }).toArray();
            const tatsaechlicheRiegen = ermittleRiegen(mitglied as Gruppenmitglied, zuordnungen, aktiveRiegen);
            if (!regel.riegen.some(r => tatsaechlicheRiegen.includes(r) && eingabe.riegen.includes(r))) {
              throw new Verkaufsfehler('Das Mitglied ist für diese Riege nicht erstbezugsberechtigt.', 409);
            }
          }
          const passend = geprueft.filter((p) => p.einzelpreis !== null && (
            regel.geltungsbereich === 'warenkorb' ||
            (regel.geltungsbereich === 'artikel' && regel.artikelIds?.includes(p.artikelId)) ||
            (regel.geltungsbereich === 'kategorie' && regel.kategorieIds?.includes(p.kategorieId))
          ));
          if (!passend.length) throw new Verkaufsfehler(`Für «${regel.name}» gibt es keine passende Position.`);
          let erstbezugsAnspruch: string | undefined;
          if (regel.einmaligProMitglied === true) {
            if (!mitglied) throw new Verkaufsfehler('Für einen Erstbezug muss ein Mitglied ausgewählt werden.', 409);
            if (regel.rabattart !== 'fixpreis' || regel.geltungsbereich === 'warenkorb' || regel.maximaleMenge !== 1) {
              throw new Verkaufsfehler('Ungültige Erstbezugsregel.', 409);
            }
            const gruppe = regel.anspruchsgruppe;
            if (gruppe && !/^[a-z0-9][a-z0-9_-]{0,79}$/.test(gruppe)) throw new Verkaufsfehler('Ungültige Anspruchsgruppe.', 409);
            const anspruch = gruppe ? 'gruppe:' + gruppe : passend[0].artikelId;
            const bisherigeIds = [passend[0].artikelId, regel._id.toString(), anspruch];
            if (gruppe) {
              const gruppenregeln = await db.collection<Rabattregel>('rabattregeln').find({ vereinId, anspruchsgruppe: gruppe, einmaligProMitglied: true }, { session }).toArray();
              for (const gr of gruppenregeln) {
                bisherigeIds.push(gr._id.toString(), ...(gr.artikelIds ?? []));
                if (gr.kategorieIds?.length) {
                  const artikel = await db.collection('artikel').find({ vereinId, kategorieId: { $in: gr.kategorieIds } }, { session, projection: { _id: 1 } }).toArray();
                  bisherigeIds.push(...artikel.map(a => String(a._id)));
                }
              }
            }
            // Ein Schreibzugriff auf das Mitglied serialisiert konkurrierende Ansprüche.
            const sperre = await db.collection('clubdesk_mitglieder').updateOne(
              { _id: mitglied._id, vereinId, aktiv: { $ne: false }, erstbezugsRabattIds: { $nin: [...new Set(bisherigeIds)] } },
              { $addToSet: { erstbezugsRabattIds: anspruch } }, { session }
            );
            if (sperre.modifiedCount !== 1) throw new Verkaufsfehler(`Erstbezug «${regel.name}» wurde bereits beansprucht.`, 409);
            erstbezugsIds.push(anspruch);
            erstbezugsAnspruch = anspruch;
          }
          // Maximale Menge begrenzt die Anzahl rabattierter Stücke, nicht die Warenkorbmenge.
          let restmenge: number = typeof regel.maximaleMenge === 'number' ? regel.maximaleMenge : Number.MAX_SAFE_INTEGER;
          let basis = 0;
          for (const p of passend) {
            const anzahl: number = Math.min(restmenge, p.menge);
            basis += anzahl * geld(p.einzelpreis!);
            restmenge -= anzahl;
            if (restmenge === 0) break;
          }
          let rabatt = 0;
          if (regel.rabattart === 'prozent') rabatt = Math.round(basis * regel.wert / 100);
          else if (regel.rabattart === 'betrag') rabatt = Math.min(basis, geld(regel.wert));
          else if (regel.rabattart === 'fixpreis') {
            // Sonderpreis pro rabattiertem Stück; bei Warenkorb-Regeln nicht eindeutig.
            if (regel.geltungsbereich === 'warenkorb') {
              throw new Verkaufsfehler('Sonderpreise sind nur für Artikel oder Kategorien möglich.');
            }
            restmenge = typeof regel.maximaleMenge === 'number' ? regel.maximaleMenge : Number.MAX_SAFE_INTEGER;
            for (const p of passend) {
              const anzahl: number = Math.min(restmenge, p.menge);
              rabatt += anzahl * Math.max(0, geld(p.einzelpreis!) - geld(regel.wert));
              restmenge -= anzahl;
              if (restmenge === 0) break;
            }
          } else throw new Verkaufsfehler('Ungültige Rabattart.');
          if (gemischt) rabatt = rabattAbschnitte.filter(a => a.regelId === regel._id.toString()).reduce((s,a) => s+a.rabattRappen,0);
          rabatt = Math.min(rabatt, Math.max(0, zwischentotalRappen - regelRabattRappen));
          if (hatOffenePreise && !gemischt) {
            let rest = regel.maximaleMenge ?? Number.MAX_SAFE_INTEGER;
            const berechtigteMengen = geprueft.map(() => 0);
            const basis = geprueft.map((p, i) => {
              if (!passend.includes(p)) return 0;
              const anzahl = Math.min(rest, p.menge);
              rest -= anzahl;
              berechtigteMengen[i] = anzahl;
              return anzahl * (regel.rabattart === 'fixpreis' ? Math.max(0, geld(p.einzelpreis!) - geld(regel.wert)) : geld(p.einzelpreis!));
            });
            try {
              const bisher = regelRabatteJePosition;
              regelRabatteJePosition = verteileRegelRabatt(geprueft.map(p => p.einzelpreis === null ? null : p.positionsbetrag), regelRabatteJePosition, basis, rabatt);
              regelRabatteJePosition.forEach((betrag, i) => {
                if (betrag > bisher[i]) regelDetailsJePosition[i].push({ rabattId: regel._id.toString(), rabattRappen: betrag - bisher[i], berechtigteMenge: berechtigteMengen[i] });
              });
            } catch (e) { throw new Verkaufsfehler(e instanceof Error ? e.message : 'Ungültige Rabattzuordnung.', 409); }
          }
          regelRabattRappen += rabatt;
          if (erstbezugsAnspruch !== undefined) {
            erstbezugsZuordnungen.push({ anspruch: erstbezugsAnspruch, rabattId: regel._id.toString(), warenkorbIndex: geprueft.indexOf(passend[0]), rabattRappen: rabatt });
          }
          rabattRegelSnapshot.push({ rabattId: regel._id.toString(), rabattart: regel.rabattart,
            wert: regel.wert, geltungsbereich: regel.geltungsbereich, einmaligProMitglied: regel.einmaligProMitglied === true });
          angewendeteRabatte.push({ rabattId: regel._id.toString(), name: regel.name, betrag: rabatt / 100, ...(regel.einmaligProMitglied ? { einmaligProMitglied: true } : {}) });
        }
      }
      const zusatzRappen = geld(eingabe.zusaetzlicherRabatt);
      if (regelRabattRappen + zusatzRappen > zwischentotalRappen) {
        throw new Verkaufsfehler('Die Rabatte übersteigen den Warenkorbwert.');
      }

       // Pro Artikel und Grösse wird nur der tatsächlich verfügbare Bestand
       // (abzüglich Kundenreservierungen und eines Stücks Anprobierreserve) direkt verkauft.
       const direkteMengen = new Map<string, number>();
       const offeneVarianten = new Set(geprueft.filter((p) => p.preisOffen).map((p) => `${p.artikelId}:${p.groesseId ?? ''}`));
       const reservierungen = await ladeKleiderreservierungen(vereinId, session,
         new Set(eingabe.verkaufsart === 'bestellung' ? [] : [...mengen.keys()].filter(key => !offeneVarianten.has(key))));
       const direktGebuchteArtikel = new Set<string>();
       for (const [schluessel, eintrag] of mengen) {
         let direkt = 0;
         const reserviert = reservierungen.get(schluessel) ?? 0;
         if (eingabe.verkaufsart !== 'bestellung' && !offeneVarianten.has(schluessel)) {
           const bestandDokument = eintrag.groesseId !== null
             ? await variantenCollection.findOne({
                 vereinId, artikelId: eintrag.artikelId, groesseId: eintrag.groesseId,
                 aktiv: { $ne: false }
               }, { session })
             : await artikelCollection.findOne({
                 _id: new ObjectId(eintrag.artikelId), vereinId
               }, { session });
           if (!bestandDokument) throw new Verkaufsfehler('Lagerbestand nicht gefunden.', 409);
           if (!Number.isSafeInteger(bestandDokument.menge) || bestandDokument.menge < 0) {
             throw new Verkaufsfehler('Lagerbestand ist ungültig.', 409);
           }
           const verfuegbar = Math.max(0, bestandDokument.menge - reserviert - 1);
           direkt = eingabe.verkaufsart === 'direkt'
             ? eintrag.menge
             : Math.min(eintrag.menge, verfuegbar);
           if (eingabe.verkaufsart === 'direkt' && direkt > verfuegbar) {
             throw new Verkaufsfehler('Nicht genügend Lagerbestand nach Abzug der Anprobierreserve und Kundenreservierungen.', 409);
           }
         }
         direkteMengen.set(schluessel, direkt);
         if (direkt === 0) continue;

         direktGebuchteArtikel.add(eintrag.artikelId);
         // Bedingte Updates schützen vor konkurrierenden Verkäufen.
         if (eintrag.groesseId !== null) {
           const aktualisiert = await variantenCollection.updateOne({
             vereinId, artikelId: eintrag.artikelId, groesseId: eintrag.groesseId,
             aktiv: { $ne: false }, ...sichererBestandsfilter(direkt + reserviert + 1)
           }, { $inc: { menge: -direkt } }, { session });
           if (aktualisiert.modifiedCount !== 1) throw new Verkaufsfehler('Bestand der Grösse wurde zwischenzeitlich geändert.', 409);
           const artikelAktualisiert = await artikelCollection.updateOne({
             _id: new ObjectId(eintrag.artikelId), vereinId, ...sichererBestandsfilter(direkt)
           }, { $inc: { menge: -direkt }, $set: { aktualisiertAm: new Date() } }, { session });
           if (artikelAktualisiert.modifiedCount !== 1) throw new Verkaufsfehler('Artikelbestand konnte nicht aktualisiert werden.', 409);
         } else {
           const aktualisiert = await artikelCollection.updateOne({
             _id: new ObjectId(eintrag.artikelId), vereinId, ...sichererBestandsfilter(direkt + reserviert + 1)
           }, { $inc: { menge: -direkt }, $set: { aktualisiertAm: new Date() } }, { session });
           if (aktualisiert.modifiedCount !== 1) throw new Verkaufsfehler('Lagerbestand wurde zwischenzeitlich geändert.', 409);
         }
       }

       // Die Aufteilung erfolgt auch bei mehreren Positionen derselben Variante
       // deterministisch in Warenkorbreihenfolge.
       const verbleibendDirekt = new Map(direkteMengen);
       const aufgeteiltePositionen: Array<PositionGeprueft & { verkaufsart: 'direkt' | 'bestellung' }> = [];
       const finaleRabattAbschnitte: RabattAbschnitt[] = [];
       const regulaereAbschnitte: RabattAbschnitt[] = [];
       const finaleRegelRabatte: number[] = [];
       const finaleRegelDetails: { rabattId: string; rabattRappen: number }[][] = [];
       const erstbezugsPositionen: { anspruch: string; rabattId: string; positionsIndex: number; rabattBetrag: number }[] = [];
       for (const [warenkorbIndex, p] of geprueft.entries()) {
         for (const zuordnung of erstbezugsZuordnungen.filter(z => z.warenkorbIndex === warenkorbIndex)) {
           erstbezugsPositionen.push({ anspruch: zuordnung.anspruch, rabattId: zuordnung.rabattId, positionsIndex: aufgeteiltePositionen.length, rabattBetrag: zuordnung.rabattRappen / 100 });
         }
         const schluessel = `${p.artikelId}:${p.groesseId ?? ''}`;
         const direkt = Math.min(p.menge, verbleibendDirekt.get(schluessel) ?? 0);
         verbleibendDirekt.set(schluessel, (verbleibendDirekt.get(schluessel) ?? 0) - direkt);
         const bestellt = p.menge - direkt;
         // Rabattabschnitte auf die endgültigen Direkt-/Bestellpositionen abbilden.
         const basisIndex = aufgeteiltePositionen.length;
         for (const a of rabattAbschnitte.filter(a => a.positionsIndex === warenkorbIndex)) {
           const ende = a.abStueck + a.menge;
           const direktAnteil = Math.max(0, Math.min(ende, direkt) - a.abStueck);
           const direktRabatt = Math.round(a.rabattRappen * direktAnteil / a.menge);
           if (direktAnteil > 0) finaleRabattAbschnitte.push({
             ...a, positionsIndex: basisIndex, menge: direktAnteil, rabattRappen: direktRabatt
           });
           if (a.menge > direktAnteil) finaleRabattAbschnitte.push({
             ...a, positionsIndex: basisIndex + (direkt > 0 ? 1 : 0),
             abStueck: Math.max(0, a.abStueck - direkt),
             menge: a.menge - direktAnteil, rabattRappen: a.rabattRappen - direktRabatt
           });
         }
         const details = regelDetailsJePosition[warenkorbIndex];
         const direktDetails = details.map(d => ({ rabattId: d.rabattId, rabattRappen: Number((2n * BigInt(d.rabattRappen) * BigInt(Math.min(direkt, d.berechtigteMenge)) + BigInt(d.berechtigteMenge)) / (2n * BigInt(d.berechtigteMenge))) }));
         for (const [i, d] of details.entries()) {
           const direktAnteil = Math.min(direkt, d.berechtigteMenge);
           const direktRabatt = direktDetails[i].rabattRappen;
           if (direktRabatt > 0) regulaereAbschnitte.push({
             positionsIndex: basisIndex, abStueck: 0, menge: direktAnteil,
             rabattRappen: direktRabatt, regelId: d.rabattId
           });
           if (d.rabattRappen > direktRabatt) regulaereAbschnitte.push({
             positionsIndex: basisIndex + Number(direkt > 0), abStueck: 0,
             menge: d.berechtigteMenge - direktAnteil,
             rabattRappen: d.rabattRappen - direktRabatt, regelId: d.rabattId
           });
         }
         if (direkt > 0) finaleRegelDetails.push(direktDetails.filter(d => d.rabattRappen > 0));
         if (bestellt > 0) finaleRegelDetails.push(details.map((d, i) => ({ rabattId: d.rabattId, rabattRappen: d.rabattRappen - direktDetails[i].rabattRappen })).filter(d => d.rabattRappen > 0));
         const regelRabatt = regelRabatteJePosition[warenkorbIndex];
         const direktRegelRabatt = direktDetails.reduce((s, d) => s + d.rabattRappen, 0);
         if (hatOffenePreise && p.einzelpreis !== null &&
             (direktRegelRabatt > geld(p.einzelpreis) * direkt ||
              regelRabatt - direktRegelRabatt > geld(p.einzelpreis) * bestellt)) {
           throw new Verkaufsfehler('Die Rabattkombination übersteigt den Wert der rabattberechtigten Stücke.', 409);
         }
         if (direkt > 0) finaleRegelRabatte.push(direktRegelRabatt);
         if (bestellt > 0) finaleRegelRabatte.push(regelRabatt - direktRegelRabatt);
         if (direkt > 0) aufgeteiltePositionen.push({
           ...p, menge: direkt, positionsbetrag: p.einzelpreis === null ? 0 : geld(p.einzelpreis) * direkt, verkaufsart: 'direkt'
         });
         if (bestellt > 0) aufgeteiltePositionen.push({
           ...p, menge: bestellt, positionsbetrag: p.einzelpreis === null ? 0 : geld(p.einzelpreis) * bestellt, verkaufsart: 'bestellung'
         });
       }
       const direktMenge = aufgeteiltePositionen.filter((p) => p.verkaufsart === 'direkt')
         .reduce((summe, p) => summe + p.menge, 0);
       const bestellMenge = aufgeteiltePositionen.filter((p) => p.verkaufsart === 'bestellung')
         .reduce((summe, p) => summe + p.menge, 0);
       const effektiveVerkaufsart = direktMenge > 0 && bestellMenge > 0
         ? 'gemischt' : bestellMenge > 0 ? 'bestellung' : 'direkt';

      // Gemeinsame, auf Rappen geprüfte Zahlungsberechnung für den bisherigen
      // Festpreis-Verkauf. Künftige offene Positionen bleiben explizit null.
      const zahlungsbasis = berechneZahlungsstand(
        geprueft.map((p) => ({ artikelId: p.artikelId, groesseId: p.groesseId,
          menge: p.menge, einzelpreis: p.einzelpreis, preisOffen: p.preisOffen === true })), []
      );
      if (Math.round(zahlungsbasis.faellig * 100) !== zwischentotalRappen) {
        throw new Verkaufsfehler('Der Warenkorbwert konnte nicht korrekt berechnet werden.');
      }
      // Positionsbezogene Basis für manuelle Rabatte ohne Regelrabatte.
      // Bestehende Regelrabatt-Verkäufe behalten vorerst ihr bisheriges Format.
      const positionsRabatte = (hatOffenePreise && (zusatzRappen > 0 || regelRabattRappen > 0)) || (zusatzRappen > 0 && regelRabattRappen === 0)
        ? erstellePositionsRabatte(
            aufgeteiltePositionen.map(p => p.einzelpreis === null ? null : p.positionsbetrag),
            hatOffenePreise ? finaleRegelRabatte.map((betrag, i) => betrag + finaleRabattAbschnitte.filter(a => a.positionsIndex === i).reduce((s, a) => s + a.rabattRappen, 0)) : aufgeteiltePositionen.map(() => 0),
            zusatzRappen,
            hatOffenePreise ? finaleRegelDetails.map((details, i) => {
              const summen = new Map(details.map(d => [d.rabattId, d.rabattRappen]));
              for (const a of finaleRabattAbschnitte.filter(a => a.positionsIndex === i)) summen.set(a.regelId, (summen.get(a.regelId) ?? 0) + a.rabattRappen);
              return [...summen].map(([rabattId, rabattRappen]) => ({ rabattId, rabattRappen }));
            }) : undefined
          )
        : undefined;
      const jetzt = new Date();
      const endbetrag = (zwischentotalRappen - regelRabattRappen - zusatzRappen) / 100;
      const bezahlt = eingabe.zahlungErhalten && eingabe.zahlungsart !== 'rechnung';
      const zahlungen: { betrag: number; datum: Date; zahlungsart: string }[] = bezahlt && endbetrag > 0
        ? [{ betrag: endbetrag, datum: jetzt, zahlungsart: eingabe.zahlungsart }]
        : [];
      const dokument = {
        vereinId,
        verkaufsart: effektiveVerkaufsart,
        status: bestellMenge > 0 ? 'offen' : 'abgeschlossen',
        preisOffen: hatOffenePreise,
        offenePreispositionen: geprueft.filter((p) => p.preisOffen).length,
        direktMenge,
        bestellMenge,
        kaeufer: mitglied ? `${mitglied.vorname} ${mitglied.nachname}`.trim() : eingabe.kaeufer,
        ...(mitglied ? { mitgliedId: String(mitglied._id), clubdeskId: mitglied.clubdeskId } : {}),
        riegen: eingabe.riegen,
        zahlungsart: eingabe.zahlungsart,
        zahlungsstatus: hatOffenePreise ? (bezahlt && endbetrag > 0 ? 'teilweise_bezahlt' : 'preis_offen') : bezahlt || endbetrag === 0 ? 'bezahlt' : 'offen',
        bezahltBetrag: bezahlt ? endbetrag : 0,
        zahlungen,
        bemerkung: eingabe.bemerkung,
        positionen: aufgeteiltePositionen.map(({ kategorieId, positionsbetrag, ...p }) => ({ ...p, positionsbetrag: positionsbetrag / 100 })),
        rabatte: angewendeteRabatte,
        ...(rabattRegelSnapshot.length ? { rabattRegelSnapshot } : {}),
        ...(positionsRabatte ? {
          positionsRabatte,
          rabattUrsprungsbasis: positionsRabatte.map((z, i) => ({
            ...z,
            ursprungsMenge: aufgeteiltePositionen[i].menge,
            einzelpreisRappen: aufgeteiltePositionen[i].einzelpreis === null ? null : geld(aufgeteiltePositionen[i].einzelpreis!)
          }))
        } : {}),
        ...(finaleRabattAbschnitte.length + regulaereAbschnitte.length > 0 ? {
          rabattAbschnitte: [...finaleRabattAbschnitte, ...regulaereAbschnitte]
        } : {}),
        ...(erstbezugsIds.length ? { erstbezugsIds, erstbezugsPositionen } : {}),
        zusaetzlicherRabatt: eingabe.zusaetzlicherRabatt,
        zwischentotal: zwischentotalRappen / 100,
        rabattTotal: (regelRabattRappen + zusatzRappen) / 100,
        endbetrag,
        restbetragBekannt: bezahlt ? 0 : endbetrag,
        erstelltAm: jetzt,
        aktualisiertAm: jetzt
      };
      // Auch reine Bestellungen brauchen einen Schreibkonflikt mit Löschung,
      // Archivierung und Variantenbearbeitung. Bei Direktbuchungen besteht er bereits.
      const bestellteArtikel = [...new Set([...mengen.values()].map(p => p.artikelId))].sort();
      for (const artikelId of bestellteArtikel) {
        if (direktGebuchteArtikel.has(artikelId)) continue;
        const sperre = await artikelCollection.updateOne({
          _id: new ObjectId(artikelId), vereinId, archiviert: { $ne: true }
        }, { $set: { referenzMarkierung: new ObjectId() } }, { session });
        if (sperre.modifiedCount !== 1) throw new Verkaufsfehler('Artikel wurde zwischenzeitlich geändert oder archiviert.', 409);
      }

      const gespeichert = await db.collection('vereinskleider_verkaeufe').insertOne(dokument, { session });
      for (const [schluessel, eintrag] of mengen) {
        const direkt = direkteMengen.get(schluessel) ?? 0;
        if (direkt === 0) continue;
        await protokolliereLagerbewegung({
          vereinId, artikelId: eintrag.artikelId, groesseId: eintrag.groesseId,
          art: 'verkauf', mengeDelta: -direkt, benutzerId: locals.benutzer!.id,
          referenzId: gespeichert.insertedId.toString(), referenzTyp: 'verkauf'
        }, session);
      }
      return { _id: gespeichert.insertedId.toString(), ...dokument };
    });
    return json({ erfolg: true, verkauf: ergebnis }, { status: 201 });
  } catch (error) {
    if (error instanceof Verkaufsfehler) return json({ fehler: error.message }, { status: error.status });
    if (error instanceof Reservierungsfehler) return json({ fehler: error.message }, { status: 409 });
    console.error('Fehler beim Speichern des Verkaufs:', error instanceof Error ? error.name : 'Unbekannter Fehler');
    return json({ fehler: 'Verkauf konnte nicht gespeichert werden.' }, { status: 500 });
  } finally {
    await session.endSession();
  }
};


// Verkaufshistorie: serverseitige Suche und Filter, ohne die Verkaufslogik zu verändern.
export const GET: RequestHandler = async ({ locals, url }) => {
  const berechtigungsfehler = pruefeBerechtigung(locals.benutzer, 'kleiderhistorie:lesen');
  if (berechtigungsfehler) return berechtigungsfehler;

  const vereinId = locals.benutzer!.vereinId;
  const parameter = url.searchParams;
  const seiteText = parameter.get('seite') ?? '1';
  if (!/^[1-9]\d*$/.test(seiteText) || !Number.isSafeInteger(Number(seiteText)) || Number(seiteText) > 10000) {
    return json({ fehler: 'Ungültige Seitennummer.' }, { status: 400 });
  }
  const seite = Number(seiteText);
  const suche = (parameter.get('suche') ?? '').trim();
  const art = parameter.get('art') ?? 'alle';
  const zahlung = parameter.get('zahlung') ?? 'alle';
  const riege = (parameter.get('riege') ?? '').trim();
  const von = parameter.get('von') ?? '';
  const bis = parameter.get('bis') ?? '';
  if (suche.length > 120 || riege.length > 100 || !['alle', 'direkt', 'bestellung', 'gemischt'].includes(art) ||
      !['alle', 'bezahlt', 'offen', 'gutschrift'].includes(zahlung) ||
      (von && !/^\d{4}-\d{2}-\d{2}$/.test(von)) || (bis && !/^\d{4}-\d{2}-\d{2}$/.test(bis))) {
    return json({ fehler: 'Ungültige Such- oder Filterparameter.' }, { status: 400 });
  }
  const datumGueltig = (wert: string) => !wert || (!Number.isNaN(Date.parse(`${wert}T00:00:00Z`)) &&
    new Date(`${wert}T00:00:00Z`).toISOString().slice(0, 10) === wert);
  if (!datumGueltig(von) || !datumGueltig(bis) || (von && bis && von > bis)) {
    return json({ fehler: 'Ungültiger Datumsbereich.' }, { status: 400 });
  }

  const limit = 100;
  try {
    const collection = db.collection('vereinskleider_verkaeufe');
    const rechnungsCollection = db.collection('vereinskleider_rechnungen');
    const filter: Record<string, unknown> = { vereinId };
    if (art !== 'alle') filter.verkaufsart = art;
    if (riege) filter.riegen = riege;
    if (von || bis) {
      const bereich: Record<string, Date> = {};
      if (von) bereich.$gte = new Date(`${von}T00:00:00.000Z`);
      if (bis) {
        const ende = new Date(`${bis}T00:00:00.000Z`);
        ende.setUTCDate(ende.getUTCDate() + 1);
        bereich.$lt = ende;
      }
      filter.erstelltAm = bereich;
    }
    if (suche) {
      const escaped = suche.replace(/[^a-zA-Z0-9äöüÄÖÜéèàÉÈÀ\s-]/g, (zeichen) => `\\${zeichen}`);
      const regex = new RegExp(escaped, 'i');
      const passendeRechnungen = await rechnungsCollection.find({ vereinId, rechnungsnummer: regex })
        .project({ verkaufId: 1 }).toArray();
      const rechnungsVerkaufIds = passendeRechnungen.map((r) => r.verkaufId).filter((id): id is string => typeof id === 'string');
      const sucheOder: Record<string, unknown>[] = [
        { kaeufer: regex }, { 'positionen.artikelname': regex }, { rechnungId: { $in: [] } },
        { _id: { $in: rechnungsVerkaufIds.filter((id) => /^[0-9a-f]{24}$/i.test(id)).map((id) => new ObjectId(id)) } }
      ];
      sucheOder.splice(2, 1);
      if (/^[0-9a-f]{24}$/i.test(suche)) sucheOder.push({ _id: new ObjectId(suche) });
      filter.$or = sucheOder;
    }

    // Zahlungsstatus wird anhand des aktuellen Rechnungsstands ermittelt.
    // Die Aggregation vermeidet falsche Treffer nach Gutschriften/Stornierungen.
    const pipeline: Record<string, unknown>[] = [
      { $match: filter },
      { $lookup: {
        from: 'vereinskleider_rechnungen',
        let: { verkaufSchluessel: { $toString: '$_id' }, verein: '$vereinId' },
        pipeline: [
          { $match: { $expr: { $and: [
            { $eq: ['$verkaufId', '$$verkaufSchluessel'] }, { $eq: ['$vereinId', '$$verein'] }
          ] } } },
          { $project: { rechnungsnummer: 1, status: 1, gesamtbetrag: 1, bezahltBetrag: 1,
            gutgeschriebenBetrag: 1, rueckerstattungOffen: 1,
            verkaufszahlung: { $cond: [
              { $gt: [{ $size: { $ifNull: ['$zahlungen', []] } }, 0] },
              { $sum: { $map: { input: { $filter: { input: '$zahlungen', as: 'z',
                cond: { $and: [{ $eq: ['$z.quelle', 'verkauf'] }, { $ne: [{ $ifNull: ['$z.korrigiert', false] }, true] }] } } }, as: 'z', in: '$z.betrag' } } },
              { $ifNull: ['$bezahltBetrag', 0] }
            ] } } },
          { $sort: { _id: 1 } }
        ], as: 'rechnungsTreffer'
      } },
      { $set: { rechnung: { $arrayElemAt: ['$rechnungsTreffer', 0] }, rechnungen: '$rechnungsTreffer' } },
      { $set: {
        gutschriftFilter: { $sum: '$rechnungen.gutgeschriebenBetrag' },
        offenFilter: { $cond: [
          { $gt: [{ $size: { $ifNull: ['$trancheRechnungIds', []] } }, 0] },
          { $add: [
            { $max: [0, { $subtract: [
              { $subtract: [{ $ifNull: ['$endbetrag', 0] }, { $sum: '$rechnungen.gesamtbetrag' }] },
              { $add: [
                { $subtract: [{ $ifNull: ['$bezahltBetrag', 0] }, { $sum: '$rechnungen.verkaufszahlung' }] },
                { $divide: [{ $sum: '$preiskorrekturen.offenKorrekturRappen' }, 100] }
              ] }
            ] }] },
            { $sum: { $map: { input: '$rechnungen', as: 'r', in: { $max: [0, { $subtract: [
              { $subtract: [{ $ifNull: ['$r.gesamtbetrag', 0] }, { $ifNull: ['$r.gutgeschriebenBetrag', 0] }] },
              { $ifNull: ['$r.bezahltBetrag', 0] }
            ] }] } } } }
          ] },
          { $cond: [
          { $gt: [{ $size: '$rechnungen' }, 0] },
          { $sum: { $map: { input: '$rechnungen', as: 'r', in: { $max: [0, { $subtract: [
            { $subtract: [{ $ifNull: ['$$r.gesamtbetrag', 0] }, { $ifNull: ['$$r.gutgeschriebenBetrag', 0] }] },
            { $ifNull: ['$$r.bezahltBetrag', 0] }
          ] }] } } } },
          { $max: [0, { $subtract: [{ $ifNull: ['$endbetrag', 0] }, { $ifNull: ['$bezahltBetrag', 0] }] }] }
        ] }
        ] }
      } }
    ];
    if (zahlung === 'gutschrift') pipeline.push({ $match: { gutschriftFilter: { $gt: 0 } } });
    if (zahlung === 'bezahlt') pipeline.push({ $match: { offenFilter: { $lte: 0.005 } } });
    if (zahlung === 'offen') pipeline.push({ $match: { offenFilter: { $gt: 0.005 } } });
    pipeline.push({ $facet: {
      eintraege: [
        { $sort: { erstelltAm: -1, _id: -1 } },
        { $skip: (seite - 1) * limit }, { $limit: limit },
        { $project: { kaeufer: 1, erstelltAm: 1, verkaufsart: 1, status: 1, zahlungsart: 1, zahlungsstatus: 1, bezahltBetrag: 1, endbetrag: 1, zwischentotal: 1, rabattTotal: 1, zusaetzlicherRabatt: 1, bemerkung: 1, riegen: 1, positionen: 1, rabatte: 1, rechnung: 1, rechnungen: 1, uebergaben: 1, retouren: 1, stornierungen: 1 } }
      ],
      zaehler: [{ $count: 'anzahl' }]
    } });
    const [resultat] = await collection.aggregate<{
      eintraege: Record<string, unknown>[];
      zaehler: { anzahl: number }[];
    }>(pipeline).toArray();
    const gesamt = resultat?.zaehler?.[0]?.anzahl ?? 0;
    const verkaeufe = (resultat?.eintraege ?? []).map((v) => {
      const rechnung = v.rechnung as Record<string, unknown> | undefined;
      return {
        ...v,
        _id: String(v._id),
        rechnung: rechnung ? { ...rechnung, _id: String(rechnung._id) } : null,
        rechnungen: Array.isArray(v.rechnungen) ? v.rechnungen.map((r: Record<string, unknown>) => ({ ...r, _id: String(r._id) })) : []
      };
    });
    return json({ verkaeufe, seite, proSeite: limit, gesamt, seiten: Math.ceil(gesamt / limit) });
  } catch (error) {
    console.error('Fehler beim Laden der Verkaufshistorie:', error);
    return json({ fehler: 'Verkaufshistorie konnte nicht geladen werden.' }, { status: 500 });
  }
};
