import { createHash } from 'node:crypto';
import { verteileManuellenRabatt } from '../rabattzuordnung';
import { korrekturGrund, korrekturRappen } from './verrechnungskorrekturen';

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

export type PreisSuchfilter = {
  artikelId: string;
  groesseId?: string | null;
  bisher: number;
  von?: string;
  bis?: string;
};

export function historischerPreisFilter(vereinId: string, suche: PreisSuchfilter) {
  const idGueltig = (id: unknown) => typeof id === 'string' && /^[0-9a-f]{24}$/.test(id);
  if (!vereinId || !idGueltig(suche.artikelId) ||
      (suche.groesseId !== undefined && suche.groesseId !== null && !idGueltig(suche.groesseId))) {
    throw new Error('Ungültige Artikel- oder Vereinszuordnung.');
  }
  korrekturRappen(suche.bisher);
  const datum = (wert: string) => {
    const d = new Date(wert + 'T00:00:00.000Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(wert) || !Number.isFinite(d.getTime()) || d.toISOString().slice(0, 10) !== wert)
      throw new Error('Ungültiger Zeitraum.');
    return d;
  };
  const von = suche.von ? datum(suche.von) : undefined;
  const bis = suche.bis ? datum(suche.bis) : undefined;
  if (von && bis && von > bis) throw new Error('Ungültiger Zeitraum.');
  if (bis) bis.setUTCDate(bis.getUTCDate() + 1);
  const position = {
    artikelId: suche.artikelId,
    ...(suche.groesseId !== undefined ? { groesseId: suche.groesseId } : {}),
    einzelpreis: suche.bisher,
    preisOffen: { $ne: true }
  };
  return {
    vereinId,
    positionen: { $elemMatch: position },
    ...(von || bis ? { erstelltAm: { ...(von ? { $gte: von } : {}), ...(bis ? { $lt: bis } : {}) } } : {})
  };
}

type HistorischerVerkauf = {
  _id: { toString(): string };
  vereinId: string;
  kaeufer?: string;
  zahlungsstatus?: string;
  status?: string;
  positionen: { artikelId: string; groesseId?: string | null; einzelpreis: number | null; menge: number; preisOffen?: boolean }[];
};

export function historischePositionsVorschau(verkauf: HistorischerVerkauf, vereinId: string, suche: PreisSuchfilter, neu: number) {
  historischerPreisFilter(vereinId, suche);
  korrekturRappen(neu);
  if (verkauf.vereinId !== vereinId) throw new Error('Ungültige Vereinszuordnung.');
  return verkauf.positionen.flatMap((p, index) => {
    if (p.artikelId !== suche.artikelId ||
        (suche.groesseId !== undefined && p.groesseId !== suche.groesseId) ||
        p.preisOffen === true || p.einzelpreis !== suche.bisher) return [];
    return [{
      verkaufId: verkauf._id.toString(), positionsIndex: index,
      kaeufer: verkauf.kaeufer ?? '', zahlungsstatus: verkauf.zahlungsstatus ?? 'unbekannt',
      artikelId: p.artikelId, groesseId: p.groesseId ?? null, menge: p.menge,
      ...berechnePreisDifferenz(suche.bisher, neu, p.menge),
      // Historische Bruttowerte sind noch keine freigegebenen Nettokorrekturen.
      ausfuehrbar: false as const,
      hinweis: 'Beleg-, Rabatt- und Retourenprüfung ausstehend.'
    }];
  });
}

type HistorischerBeleg = {
  _id: { toString(): string };
  vereinId: string;
  verkaufId: string;
  rechnungsnummer?: string;
  gesamtbetrag?: number;
  bezahltBetrag?: number;
  positionen?: { positionsIndex?: number }[];
};

/** Ordnet Belege zu, ohne aus einer unklaren historischen Zuordnung
 * bereits einen Korrekturanspruch abzuleiten.
 */
export function preisVorschauBelege(verkauf: HistorischerVerkauf, belege: readonly HistorischerBeleg[], vereinId: string) {
  if (verkauf.vereinId !== vereinId) throw new Error('Ungültige Vereinszuordnung.');
  return belege.filter(b => b.vereinId === vereinId && b.verkaufId === verkauf._id.toString()).map(b => ({
    belegId: b._id.toString(),
    rechnungsnummer: b.rechnungsnummer ?? '',
    gesamtbetrag: b.gesamtbetrag ?? null,
    bezahltBetrag: b.bezahltBetrag ?? null,
    positionsIndizes: (b.positionen ?? []).flatMap(p =>
      typeof p.positionsIndex === 'number' && Number.isSafeInteger(p.positionsIndex) &&
      p.positionsIndex >= 0 && p.positionsIndex < verkauf.positionen.length ? [p.positionsIndex] : [])
  }));
}

/** Rabattart muss aus einer verlässlichen historischen Grundlage stammen,
 * nicht aus einer heute möglicherweise geänderten Rabattregel.
 * Beträge in Rappen; Prozentwert in Basispunkten (10000 = 100 Prozent).
 */
export type HistorischerPreisRabatt =
  | { art: 'kein' }
  | { art: 'fixpreis'; wertRappen: number }
  | { art: 'betrag'; wertRappen: number }
  | { art: 'prozent'; basispunkte: number };

export function berechneNettoPreisDifferenz(bisher: number, neu: number, menge: number, rabatt: HistorischerPreisRabatt) {
  const brutto = berechnePreisDifferenz(bisher, neu, menge);
  const netto = (betrag: number) => {
    if (rabatt.art === 'kein') return betrag;
    if (rabatt.art === 'prozent') {
      if (!Number.isSafeInteger(rabatt.basispunkte) || rabatt.basispunkte < 0 || rabatt.basispunkte > 10000)
        throw new Error('Ungültiger Prozentrabatt.');
      const abzug = Number((BigInt(betrag) * BigInt(rabatt.basispunkte) + 5000n) / 10000n);
      return betrag - abzug;
    }
    if (!Number.isSafeInteger(rabatt.wertRappen) || rabatt.wertRappen < 0)
      throw new Error('Ungültiger historischer Rabatt.');
    if (rabatt.art === 'betrag') return Math.max(0, betrag - rabatt.wertRappen);
    if (rabatt.art === 'fixpreis') {
      // Fixpreisvorteil bleibt bestehen; der Nettopreis übersteigt nie den regulären Preis.
      return Number(BigInt(betrag) < BigInt(rabatt.wertRappen) * BigInt(menge)
        ? BigInt(betrag) : BigInt(rabatt.wertRappen) * BigInt(menge));
    }
    throw new Error('Unbekannte historische Rabattart.');
  };
  const bisherNettoRappen = netto(brutto.bisherRappen);
  const neuNettoRappen = netto(brutto.neuRappen);
  return { ...brutto, bisherNettoRappen, neuNettoRappen, nettoDifferenzRappen: bisherNettoRappen - neuNettoRappen };
}

/** Prüft die rekonstruierte Rabattart gegen die tatsächlich gespeicherte
 * Positionsbasis. Teilmengen und frühere Korrekturen sind separat aufzulösen.
 */
export function pruefeHistorischeRabattbasis(
  bisher: number, neu: number, menge: number,
  basis: { bruttoRappen: number | null; regelRabattRappen: number; manuellerRabattRappen: number; ursprungsMenge: number; einzelpreisRappen: number | null },
  rabatt: HistorischerPreisRabatt
) {
  const vorschau = berechneNettoPreisDifferenz(bisher, neu, menge, rabatt);
  const { regelRabattRappen: regel, manuellerRabattRappen: manuell } = basis;
  if (basis.ursprungsMenge !== menge || basis.einzelpreisRappen !== korrekturRappen(bisher) ||
      basis.bruttoRappen !== vorschau.bisherRappen ||
      ![regel, manuell].every(n => Number.isSafeInteger(n) && n >= 0) ||
      !Number.isSafeInteger(regel + manuell) || regel + manuell > vorschau.bisherRappen ||
      (regel > 0 && manuell > 0) ||
      vorschau.bisherNettoRappen !== vorschau.bisherRappen - regel - manuell) {
    return { ausfuehrbar: false as const, hinweis: 'Historische Rabattbasis nicht eindeutig rekonstruierbar.' };
  }
  return { ausfuehrbar: false as const, hinweis: 'Rabattbasis rechnerisch bestätigt; Beleg- und Retourenprüfung ausstehend.', ...vorschau };
}

/** Aktuelle Positionsmenge enthält bereits die Stornoreduktion.
 * Retouren werden anhand des Protokolls zusätzlich abgezogen.
 */
export function verbleibendePreisMenge(
  position: { menge: number; storniertMenge?: number; retourniertMenge?: number },
  retouren: readonly { positionsIndex: number; menge: number }[],
  index: number
) {
  const { menge, storniertMenge = 0 } = position;
  if (![menge, storniertMenge, index].every(n => Number.isSafeInteger(n) && n >= 0) ||
      !Number.isSafeInteger(menge + storniertMenge)) throw new Error('Inkonsistente Positionsmenge.');
  let retourniert = 0;
  for (const r of retouren) {
    if (r.positionsIndex !== index) continue;
    if (!Number.isSafeInteger(r.menge) || r.menge <= 0) throw new Error('Inkonsistente Retourenmenge.');
    retourniert += r.menge;
  }
  if (!Number.isSafeInteger(retourniert) || retourniert > menge ||
      (position.retourniertMenge !== undefined && position.retourniertMenge !== retourniert))
    throw new Error('Retourenprotokoll stimmt nicht mit der Position überein.');
  return { ursprungsMenge: menge + storniertMenge, storniertMenge, retourniertMenge: retourniert, restMenge: menge - retourniert };
}

/** Ohne eindeutig aufgelöste frühere Wertkorrekturen keine automatische
 * Freigabe. Auch eine rechnerische Differenz darf nicht doppelt gebucht werden.
 */
export function pruefePreisKorrekturHistorie(gutschriften: readonly unknown[]) {
  return gutschriften.length === 0
    ? { eindeutig: true as const }
    : { eindeutig: false as const, hinweis: 'Bestehende Gutschriften müssen positionsbezogen abgeglichen werden.' };
}

/** Lesende Vorschau für eindeutig rabattfreie Positionen.
 * Belegzuordnung und Ausführungsfreigabe bleiben separate Schritte.
 */
export function einfacheNettoVorschau(
  position: { menge: number; storniertMenge?: number; retourniertMenge?: number },
  index: number,
  bisher: number,
  neu: number,
  historie: {
    retouren: readonly { positionsIndex: number; menge: number }[];
    gutschriften: readonly unknown[];
    rabattTotal: number;
    rabatte: readonly unknown[];
    zusaetzlicherRabatt: number;
  }
) {
  const mengen = verbleibendePreisMenge(position, historie.retouren, index);
  korrekturRappen(bisher);
  korrekturRappen(neu);
  const sperre = (hinweis: string) => ({ ...mengen, ausfuehrbar: false as const, nettoDifferenzRappen: null, hinweis });
  if (historie.rabattTotal !== 0 || historie.rabatte.length || historie.zusaetzlicherRabatt !== 0)
    return sperre('Historische Rabattzuordnung erforderlich.');
  if (!pruefePreisKorrekturHistorie(historie.gutschriften).eindeutig)
    return sperre('Bestehende Gutschriften müssen abgeglichen werden.');
  if (mengen.restMenge === 0) return sperre('Keine verbleibende Menge.');
  const netto = berechneNettoPreisDifferenz(bisher, neu, mengen.restMenge, { art: 'kein' });
  return { ...mengen, ...netto, ausfuehrbar: false as const,
    hinweis: 'Belegprüfung und Ausführungsfreigabe ausstehend.' };
}

/** Nur eindeutig verknüpfte, betragsgleiche Retourengutschriften sind
 * durch die bereits reduzierte Restmenge berücksichtigt.
 * Andere Gutschriften bleiben bis zur Wertkorrekturauflösung gesperrt.
 */
export function offenePreisKorrekturHistorie(
  gutschriften: readonly { retourId?: string; positionsIndex?: number; menge?: number; betrag?: number; typ?: string }[],
  retouren: readonly { id: string; positionsIndex: number; menge: number; betrag: number }[]
) {
  const verwendet = new Set<string>();
  return gutschriften.filter(g => {
    if (!g.retourId || g.typ || verwendet.has(g.retourId)) return true;
    const treffer = retouren.filter(r => r.id === g.retourId);
    if (treffer.length !== 1) return true;
    const r = treffer[0];
    if (r.positionsIndex !== g.positionsIndex || r.menge !== g.menge ||
        !Number.isSafeInteger(r.menge) || r.menge <= 0) return true;
    try {
      if (korrekturRappen(r.betrag) !== korrekturRappen(g.betrag)) return true;
    } catch { return true; }
    verwendet.add(g.retourId);
    return false;
  });
}

/** Historische, ausdrücklich belegte Regeltypen; keine Ableitung aus heutigen
 * Rabattregeln. Teilmengen werden erst nach separater Prüfung freigegeben. */
export function historischeAbschnittsVorschau(
  bisher: number, neu: number, menge: number,
  basis: { bruttoRappen: number | null; regelRabattRappen: number; manuellerRabattRappen: number; ursprungsMenge: number; einzelpreisRappen: number | null },
  abschnitte: readonly { abStueck: number; menge: number; rabattRappen: number; rabatt: HistorischerPreisRabatt }[]
) {
  const brutto = berechnePreisDifferenz(bisher, neu, menge);
  const sperre = { ausfuehrbar: false as const, nettoDifferenzRappen: null, hinweis: 'Historische Rabattabschnitte nicht eindeutig rekonstruierbar.' };
  if (basis.ursprungsMenge !== menge || basis.bruttoRappen !== brutto.bisherRappen ||
      basis.einzelpreisRappen !== korrekturRappen(bisher) || basis.manuellerRabattRappen !== 0 ||
      !Number.isSafeInteger(basis.regelRabattRappen) || basis.regelRabattRappen < 0) return sperre;
  let ende = 0, regelSumme = 0, neuerAbzug = 0;
  for (const a of [...abschnitte].sort((a, b) => a.abStueck - b.abStueck)) {
    if (!Number.isSafeInteger(a.abStueck) || !Number.isSafeInteger(a.menge) ||
        a.abStueck < ende || a.menge <= 0 || a.abStueck + a.menge > menge) return sperre;
    const v = berechneNettoPreisDifferenz(bisher, neu, a.menge, a.rabatt);
    if (v.bisherRappen - v.bisherNettoRappen !== a.rabattRappen) return sperre;
    ende = a.abStueck + a.menge;
    regelSumme += a.rabattRappen;
    neuerAbzug += v.neuRappen - v.neuNettoRappen;
  }
  if (regelSumme !== basis.regelRabattRappen) return sperre;
  const bisherNettoRappen = brutto.bisherRappen - regelSumme;
  const neuNettoRappen = brutto.neuRappen - neuerAbzug;
  return { ...brutto, bisherNettoRappen, neuNettoRappen,
    nettoDifferenzRappen: bisherNettoRappen - neuNettoRappen, ausfuehrbar: false as const,
    hinweis: 'Historische Rabattabschnitte bestätigt; Belegprüfung ausstehend.' };
}

/** Rekonstruiert eine einzelne Prozentregel mit kumulativer Rundung wie
 * bei der ursprünglichen Rabattverteilung. Alle berechtigten Abschnitte
 * müssen übergeben werden, auch diejenigen ohne Preisänderung. */
type HistorischerVerteilungsteil = { positionsIndex: number; bisherRappen: number; neuRappen: number; rabattRappen: number };

export function historischeProzentVerteilung(prozent: number, teile: readonly HistorischerVerteilungsteil[]) {
  const punkte = korrekturRappen(prozent);
  if (punkte > 10000 || teile.length === 0) throw new Error('Ungültige Prozentregel.');
  return historischeRegelVerteilung(teile, basis => (basis * BigInt(punkte) + 5000n) / 10000n);
}

/** Verteilt einen festen historischen Gesamtbetrag einmalig, begrenzt auf die jeweilige Rabattbasis. */
export function historischeBetragVerteilung(betrag: number, teile: readonly HistorischerVerteilungsteil[]) {
  const rappen = BigInt(korrekturRappen(betrag));
  if (teile.length === 0) throw new Error('Ungültige Betragsregel.');
  return historischeRegelVerteilung(teile, basis => basis < rappen ? basis : rappen);
}

function historischeRegelVerteilung(
  teile: readonly HistorischerVerteilungsteil[],
  gesamtRabatt: (basis: bigint) => bigint
) {
  const sortiert = [...teile].sort((a, b) => a.positionsIndex - b.positionsIndex);
  const ids = new Set<number>();
  for (const t of sortiert) {
    if (![t.positionsIndex, t.bisherRappen, t.neuRappen, t.rabattRappen].every(n => Number.isSafeInteger(n) && n >= 0) ||
        ids.has(t.positionsIndex) || t.rabattRappen > t.bisherRappen) throw new Error('Inkonsistente Rabattverteilung.');
    ids.add(t.positionsIndex);
  }
  const verteile = (feld: 'bisherRappen' | 'neuRappen') => {
    const basis = sortiert.reduce((s, t) => s + BigInt(t[feld]), 0n);
    if (basis > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error('Rabattbasis zu gross.');
    const gesamt = gesamtRabatt(basis);
    let kumuliert = 0n, verteilt = 0n;
    return sortiert.map(t => {
      kumuliert += BigInt(t[feld]);
      const ziel = basis === 0n ? 0n : (2n * gesamt * kumuliert + basis) / (2n * basis);
      const rabatt = Number(ziel - verteilt);
      verteilt = ziel;
      return rabatt;
    });
  };
  const alt = verteile('bisherRappen');
  const neu = verteile('neuRappen');
  if (sortiert.some((t, i) => t.rabattRappen !== alt[i]))
    throw new Error('Historische Rabattverteilung stimmt nicht überein.');
  return sortiert.map((t, i) => ({
    positionsIndex: t.positionsIndex, bisherRabattRappen: alt[i], neuRabattRappen: neu[i],
    bisherNettoRappen: t.bisherRappen - alt[i], neuNettoRappen: t.neuRappen - neu[i],
    nettoDifferenzRappen: t.bisherRappen - alt[i] - (t.neuRappen - neu[i])
  }));
}

/** Rekonstruiert disjunkte historische Rabattabschnitte ohne neue Anspruchsvergabe.
 * Überlappende Regeln werden bewusst nicht unterstützt. */
export function historischeKombinationsVerteilung(
  positionen: readonly { bisher: number; neu: number; menge: number }[],
  regeln: readonly { id: string; art: 'prozent' | 'betrag' | 'fixpreis'; wert: number }[],
  abschnitte: readonly { positionsIndex: number; abStueck: number; menge: number; rabattRappen: number; regelId: string }[],
  einzelregelErlaubt = false
) {
  if (regeln.length < (einzelregelErlaubt ? 1 : 2) || new Set(regeln.map(r => r.id)).size !== regeln.length)
    throw new Error('Ungültige Regelkombination.');
  const result = positionen.map((p, positionsIndex) => ({
    positionsIndex, ...berechnePreisDifferenz(p.bisher, p.neu, p.menge),
    bisherRabattRappen: 0, neuRabattRappen: 0
  }));
  const sortiert = [...abschnitte].sort((a, b) => a.positionsIndex - b.positionsIndex || a.abStueck - b.abStueck);
  const enden = new Map<number, number>();
  for (const a of sortiert) {
    const p = positionen[a.positionsIndex];
    if (!Number.isSafeInteger(a.positionsIndex) || !p ||
        !Number.isSafeInteger(a.abStueck) || a.abStueck < (enden.get(a.positionsIndex) ?? 0) ||
        !Number.isSafeInteger(a.menge) || a.menge <= 0 || a.abStueck + a.menge > p.menge ||
        !regeln.some(r => r.id === a.regelId))
      throw new Error('Inkonsistente oder überlappende Rabattabschnitte.');
    enden.set(a.positionsIndex, a.abStueck + a.menge);
  }
  for (const regel of regeln) {
    const teile = sortiert.filter(a => a.regelId === regel.id);
    if (!teile.length || new Set(teile.map(a => a.positionsIndex)).size !== teile.length)
      throw new Error('Mehrdeutige Regelabschnitte.');
    const basis = teile.map(a => ({
      positionsIndex: a.positionsIndex, rabattRappen: a.rabattRappen,
      ...berechnePreisDifferenz(positionen[a.positionsIndex].bisher, positionen[a.positionsIndex].neu, a.menge)
    }));
    const verteilt = regel.art === 'prozent' ? historischeProzentVerteilung(regel.wert, basis) :
      regel.art === 'betrag' ? historischeBetragVerteilung(regel.wert, basis) :
      regel.art === 'fixpreis' ? teile.map(a => {
        const p = positionen[a.positionsIndex];
        const v = berechneNettoPreisDifferenz(p.bisher, p.neu, a.menge, { art: 'fixpreis', wertRappen: korrekturRappen(regel.wert) });
        const bisherRabattRappen = v.bisherRappen - v.bisherNettoRappen;
        if (bisherRabattRappen !== a.rabattRappen) throw new Error('Historischer Fixpreis stimmt nicht überein.');
        return { positionsIndex: a.positionsIndex, bisherRabattRappen, neuRabattRappen: v.neuRappen - v.neuNettoRappen };
      }) : (() => { throw new Error('Unbekannte Rabattart.'); })();
    for (const t of verteilt) {
      result[t.positionsIndex].bisherRabattRappen += t.bisherRabattRappen;
      result[t.positionsIndex].neuRabattRappen += t.neuRabattRappen;
    }
  }
  return result.map(t => ({
    ...t, bisherNettoRappen: t.bisherRappen - t.bisherRabattRappen,
    neuNettoRappen: t.neuRappen - t.neuRabattRappen,
    nettoDifferenzRappen: t.bisherRappen - t.bisherRabattRappen - (t.neuRappen - t.neuRabattRappen)
  }));
}

/** Behält den historischen manuellen Gesamtbetrag bei und verteilt ihn
 * erneut auf die Nettobasis nach Regelrabatten. Keine stillschweigende
 * Reduktion, falls der neue Warenkorb den Rabatt nicht mehr deckt. */
export function historischeManuelleRabattVerteilung(
  betrag: number,
  teile: readonly { bisherRappen: number; neuRappen: number; bisherRabattRappen: number; neuRabattRappen: number; manuellerRabattRappen: number }[]
) {
  const rabatt = korrekturRappen(betrag);
  if (!teile.length) throw new Error('Fehlende manuelle Rabattbasis.');
  const rest = (neu: boolean) => teile.map(t => {
    const brutto = neu ? t.neuRappen : t.bisherRappen;
    const regel = neu ? t.neuRabattRappen : t.bisherRabattRappen;
    if (![brutto, regel].every(n => Number.isSafeInteger(n) && n >= 0) || regel > brutto)
      throw new Error('Inkonsistente manuelle Rabattbasis.');
    return brutto - regel;
  });
  const altBasis = rest(false), neuBasis = rest(true);
  const alt = verteileManuellenRabatt(altBasis, rabatt);
  if (teile.some((t, i) => t.manuellerRabattRappen !== alt[i]))
    throw new Error('Historischer manueller Rabatt stimmt nicht überein.');
  const neu = verteileManuellenRabatt(neuBasis, rabatt);
  return teile.map((t, i) => ({
    positionsIndex: i,
    bisherManuellerRabattRappen: alt[i], neuManuellerRabattRappen: neu[i],
    bisherNettoRappen: altBasis[i] - alt[i], neuNettoRappen: neuBasis[i] - neu[i],
    nettoDifferenzRappen: altBasis[i] - alt[i] - (neuBasis[i] - neu[i])
  }));
}


/** Konservative Mengenzuordnung für unveränderte Verkaufspositionen.
 * Vollbelege verwenden die ursprüngliche Reihenfolge, Teilbelege explizite Indizes.
 * Noch keine finanzielle Freigabe; Retouren und Stornos separat prüfen.
 */
export function historischeBelegMengen(
  verkauf: HistorischerVerkauf & { rechnungId?: string; trancheRechnungIds?: string[] },
  belege: readonly (Omit<HistorischerBeleg, 'positionen'> & {
    rechnungstranche?: boolean;
    positionen?: { positionsIndex?: number; artikelId?: string; groesseId?: string | null; einzelpreis?: number | null; menge?: number }[];
  })[],
  vereinId: string
) {
  if (verkauf.vereinId !== vereinId) throw new Error('Ungültige Vereinszuordnung.');
  const teilIds = verkauf.trancheRechnungIds ?? [];
  const ids = verkauf.rechnungId ? [verkauf.rechnungId] : teilIds;
  const relevant = belege.filter(b => b.vereinId === vereinId && b.verkaufId === verkauf._id.toString());
  if ((verkauf.rechnungId && teilIds.length) || new Set(ids).size !== ids.length ||
      relevant.length !== ids.length || ids.some(id => relevant.filter(b => b._id.toString() === id).length !== 1))
    throw new Error('Inkonsistente Belegreferenzen.');
  const result = verkauf.positionen.map((p, positionsIndex) => {
    if (!Number.isSafeInteger(p.menge) || p.menge <= 0) throw new Error('Ungültige Verkaufsmenge.');
    return { positionsIndex, unverrechnetMenge: p.menge, belege: [] as { belegId: string; menge: number }[] };
  });
  for (const id of ids) {
    const b = relevant.find(b => b._id.toString() === id)!;
    const voll = id === verkauf.rechnungId;
    if ((b.rechnungstranche === true) === voll || !b.positionen?.length ||
        (voll && b.positionen.length !== verkauf.positionen.length))
      throw new Error('Inkonsistente Belegart.');
    const gesehen = new Set<number>();
    for (const [i, bp] of b.positionen.entries()) {
      const index = voll ? i : bp.positionsIndex;
      if (typeof index !== 'number' || !Number.isSafeInteger(index) || !result[index] ||
          gesehen.has(index) || (voll && bp.positionsIndex !== undefined && bp.positionsIndex !== index))
        throw new Error('Mehrdeutige Belegposition.');
      gesehen.add(index);
      const p = verkauf.positionen[index], z = result[index], menge = bp.menge;
      if (bp.artikelId !== p.artikelId || (bp.groesseId ?? null) !== (p.groesseId ?? null) ||
          bp.einzelpreis !== p.einzelpreis || typeof menge !== 'number' ||
          !Number.isSafeInteger(menge) || menge <= 0 || menge > z.unverrechnetMenge ||
          (voll && menge !== p.menge))
        throw new Error('Inkonsistente Belegmenge oder Artikelzuordnung.');
      z.unverrechnetMenge -= menge;
      z.belege.push({ belegId: id, menge });
    }
  }
  return result;
}


/** Teilmengen nur bei eindeutig gleichmässigem Nettopreis aufteilen.
 * Nicht gleichmässige Rabattabschnitte benötigen eine eigene Belegbasis.
 */
export function historischeBelegBetragsAufteilung(
  menge: number, bisherNettoRappen: number, neuNettoRappen: number,
  zuordnung: { unverrechnetMenge: number; belege: readonly { belegId: string; menge: number }[] },
  rabattfrei: boolean
) {
  if (!Number.isSafeInteger(menge) || menge <= 0 ||
      ![bisherNettoRappen, neuNettoRappen, zuordnung.unverrechnetMenge].every(n => Number.isSafeInteger(n) && n >= 0) ||
      zuordnung.belege.some(b => !b.belegId || !Number.isSafeInteger(b.menge) || b.menge <= 0) ||
      new Set(zuordnung.belege.map(b => b.belegId)).size !== zuordnung.belege.length ||
      zuordnung.belege.reduce((s, b) => s + b.menge, zuordnung.unverrechnetMenge) !== menge)
    throw new Error('Inkonsistente finanzielle Belegbasis.');
  const teile = [...zuordnung.belege.map(b => ({ ...b, belegId: b.belegId as string | null })),
    ...(zuordnung.unverrechnetMenge ? [{ belegId: null, menge: zuordnung.unverrechnetMenge }] : [])];
  if (teile.length > 1 && !rabattfrei) throw new Error('Rabattierte Teilmengen benötigen eine eindeutige Belegbasis.');
  if (teile.length > 1 && (bisherNettoRappen % menge !== 0 || neuNettoRappen % menge !== 0))
    throw new Error('Nicht eindeutiger Stückpreis.');
  return teile.map(t => {
    const alt = teile.length === 1 ? bisherNettoRappen : bisherNettoRappen / menge * t.menge;
    const neu = teile.length === 1 ? neuNettoRappen : neuNettoRappen / menge * t.menge;
    return { ...t, bisherNettoRappen: alt, neuNettoRappen: neu, nettoDifferenzRappen: alt - neu };
  });
}


/** Nur eindeutig belegte rabattfreie Mengenänderungen berücksichtigen.
 * Stornos mit Rechnung ohne eindeutige Gutschriftreferenz bleiben gesperrt. */
export function bereinigteBelegMengen(
  verkauf: Parameters<typeof historischeBelegMengen>[0],
  belege: Parameters<typeof historischeBelegMengen>[1],
  vereinId: string,
  positionen: readonly { menge: number; storniertMenge?: number; retourniertMenge?: number }[],
  retouren: readonly { _id: string; positionsIndex: number; menge: number; betrag: number; rechnungId?: string }[],
  stornos: readonly { positionsIndex: number; menge: number; rechnungId?: string }[],
  gutschriften: readonly { retourId?: string; positionsIndex?: number; menge?: number; betrag?: number; rechnungId?: string; typ?: string }[]
) {
  if (positionen.length !== verkauf.positionen.length ||
      stornos.some(s => !positionen[s.positionsIndex] || !Number.isSafeInteger(s.menge) || s.menge <= 0 || s.rechnungId) ||
      retouren.some(r => !positionen[r.positionsIndex] || !r._id) ||
      new Set(retouren.map(r => r._id)).size !== retouren.length)
    throw new Error('Inkonsistente Mengenhistorie.');
  if (positionen.some((p, i) => p.menge !== verkauf.positionen[i].menge ||
      stornos.filter(s => s.positionsIndex === i).reduce((s, t) => s + t.menge, 0) !== (p.storniertMenge ?? 0)) ||
      (stornos.length && (verkauf.rechnungId || verkauf.trancheRechnungIds?.length)))
    throw new Error('Stornobelege nicht eindeutig.');
  const result = historischeBelegMengen(verkauf, belege, vereinId);
  const verwendet = new Set<number>();
  for (const r of retouren) {
    const p = verkauf.positionen[r.positionsIndex];
    const z = result[r.positionsIndex];
    if (!Number.isSafeInteger(r.menge) || r.menge <= 0 ||
        korrekturRappen(r.betrag) !== korrekturRappen(p.einzelpreis) * r.menge)
      throw new Error('Inkonsistenter Retourenbetrag.');
    if (r.rechnungId) {
      const b = z.belege.find(b => b.belegId === r.rechnungId);
      const treffer = gutschriften.map((g, i) => ({ g, i })).filter(({g}) =>
        !g.typ && g.retourId === r._id && g.rechnungId === r.rechnungId &&
        g.positionsIndex === r.positionsIndex && g.menge === r.menge &&
        korrekturRappen(g.betrag) === korrekturRappen(r.betrag));
      if (!b || b.menge < r.menge || treffer.length !== 1 || verwendet.has(treffer[0].i))
        throw new Error('Retourengutschrift nicht eindeutig.');
      verwendet.add(treffer[0].i);
      b.menge -= r.menge;
    } else {
      if (z.unverrechnetMenge < r.menge) throw new Error('Retourenmenge nicht eindeutig.');
      z.unverrechnetMenge -= r.menge;
    }
  }
  if (verwendet.size !== gutschriften.length) throw new Error('Weitere Gutschriften vorhanden.');
  return result.map((z, i) => {
    const m = verbleibendePreisMenge(positionen[i], retouren, i);
    const belege = z.belege.filter(b => b.menge > 0);
    if (belege.reduce((s, b) => s + b.menge, z.unverrechnetMenge) !== m.restMenge)
      throw new Error('Inkonsistente Restmenge.');
    return { ...z, belege };
  });
}


/** Tranchen speichern Rabattzuordnungen in lokaler Belegreihenfolge,
 * nicht in der Reihenfolge des ursprünglichen Verkaufs. */
export function pruefeTrancheRabattbasis(
  beleg: { positionen: readonly { positionsIndex?: number; menge: number; einzelpreis: number; positionsbetrag: number }[];
    positionsRabatte?: readonly { bruttoRappen: number; regelRabattRappen: number; manuellerRabattRappen: number }[];
    rabattTotal: number; gesamtbetrag: number },
  positionsIndex: number, bisherNettoRappen: number
) {
  if (!beleg.positionen.length || (beleg.positionsRabatte && beleg.positionsRabatte.length !== beleg.positionen.length))
    throw new Error('Unvollständige Belegbasis.');
  let netto = 0, rabatt = 0;
  const indices = new Set<number>();
  let gefunden = false;
  for (const [i, p] of beleg.positionen.entries()) {
    const index = p.positionsIndex;
    if (typeof index !== 'number' || !Number.isSafeInteger(index) || index < 0 || indices.has(index) ||
        !Number.isSafeInteger(p.menge) || p.menge <= 0)
      throw new Error('Ungültige Belegposition.');
    indices.add(index);
    const brutto = korrekturRappen(p.einzelpreis) * p.menge;
    const z = beleg.positionsRabatte?.[i];
    const regel = z?.regelRabattRappen ?? 0, manuell = z?.manuellerRabattRappen ?? 0;
    if (!Number.isSafeInteger(brutto) || korrekturRappen(p.positionsbetrag) !== brutto ||
        (z && z.bruttoRappen !== brutto) || ![regel, manuell].every(n => Number.isSafeInteger(n) && n >= 0) ||
        regel + manuell > brutto)
      throw new Error('Inkonsistente Belegbeträge.');
    const wert = brutto - regel - manuell;
    netto += wert; rabatt += regel + manuell;
    if (index === positionsIndex) {
      if (wert !== bisherNettoRappen) throw new Error('Historischer Nettobetrag weicht ab.');
      gefunden = true;
    }
  }
  if (!gefunden || netto !== korrekturRappen(beleg.gesamtbetrag) || rabatt !== korrekturRappen(beleg.rabattTotal))
    throw new Error('Historische Belegsumme weicht ab.');
}


/** Fingerabdruck über die vollständigen gelesenen Daten und Suchparameter.
 * Kein Berechtigungsnachweis: bei Ausführung innerhalb der Transaktion neu bilden. */
export function preisVorschauFingerabdruck(
  vereinId: string, eingabe: unknown,
  verkaeufe: readonly { _id: { toString(): string } }[],
  belege: readonly { _id: { toString(): string } }[],
  gutschriften: readonly { _id: { toString(): string } }[]
) {
  const sortiert = (werte: readonly { _id: { toString(): string } }[]) =>
    [...werte].sort((a, b) => (a._id?.toString() ?? '').localeCompare(b._id?.toString() ?? ''));
  const daten = JSON.stringify({ version: 1, vereinId, eingabe,
    verkaeufe: sortiert(verkaeufe), belege: sortiert(belege), gutschriften: sortiert(gutschriften) },
    (_key, wert: unknown) => {
      if (wert && typeof wert === 'object' && !Array.isArray(wert)) {
        const objekt = wert as Record<string, unknown>;
        return Object.fromEntries(Object.keys(objekt).sort().map(k => [k, objekt[k]]));
      }
      return wert;
    });
  return createHash('sha256').update(daten).digest('hex');
}


export function normalisierePreisVorschau(vereinId: string, eingabe: unknown) {
  if (!eingabe || typeof eingabe !== 'object' || Array.isArray(eingabe)) throw new Error('Ungültige Eingabe.');
  const d = eingabe as PreisSuchfilter & { neu: number; grund: string };
  if ((d.von !== undefined && typeof d.von !== 'string') ||
      (d.bis !== undefined && typeof d.bis !== 'string')) throw new Error('Ungültiger Zeitraum.');
  historischerPreisFilter(vereinId, d);
  korrekturRappen(d.neu);
  return { artikelId: d.artikelId, ...(d.groesseId !== undefined ? { groesseId: d.groesseId } : {}), bisher: d.bisher, neu: d.neu,
    ...(d.von ? { von: d.von } : {}), ...(d.bis ? { bis: d.bis } : {}), grund: korrekturGrund(d.grund) };
}

export function validierePreisAusfuehrung(vereinId: string, eingabe: unknown) {
  const suche = normalisierePreisVorschau(vereinId, eingabe);
  const d = eingabe as { fingerabdruck?: unknown; auftragId?: unknown; ausgeschlossen?: unknown };
  if (typeof d.fingerabdruck !== 'string' || !/^[a-f0-9]{64}$/.test(d.fingerabdruck) ||
      typeof d.auftragId !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(d.auftragId) ||
      !Array.isArray(d.ausgeschlossen) || d.ausgeschlossen.length > 500 ||
      d.ausgeschlossen.some(id => typeof id !== 'string' || !/^[a-f0-9]{24}$/.test(id)) ||
      new Set(d.ausgeschlossen).size !== d.ausgeschlossen.length ||
      suche.neu >= suche.bisher)
    throw new Error('Ungültiger Korrekturauftrag.');
  return { suche, fingerabdruck: d.fingerabdruck, auftragId: d.auftragId,
    ausgeschlossen: [...d.ausgeschlossen].sort() as string[] };
}

/** Reconstructs the effective net value of a historical allocation without changing the original invoice. */
export function effektivePreisBasis(ursprungRappen: number, korrekturen: readonly { auftragId: string; bisherNettoRappen: number; neuNettoRappen: number; nettoDifferenzRappen: number }[]) {
  if (!Number.isSafeInteger(ursprungRappen) || ursprungRappen < 0) throw new Error('Ungültige ursprüngliche Preisbasis.');
  const ids = new Set<string>();
  let aktuell = ursprungRappen;
  for (const k of korrekturen) {
    if (!k.auftragId || ids.has(k.auftragId) || k.bisherNettoRappen !== aktuell ||
        !Number.isSafeInteger(k.neuNettoRappen) || k.neuNettoRappen < 0 || k.neuNettoRappen > aktuell ||
        k.nettoDifferenzRappen !== aktuell - k.neuNettoRappen) throw new Error('Inkonsistente Preiskorrekturhistorie.');
    ids.add(k.auftragId);
    aktuell = k.neuNettoRappen;
  }
  return { aktuellRappen: aktuell, korrigiertRappen: ursprungRappen - aktuell };
}

/** Extracts a single allocation's correction chain from persisted credit documents. */
export function effektiveBelegPositionsBasis(ursprungRappen: number, belegId: string, verkaufId: string, positionsIndex: number,
  gutschriften: readonly { rechnungId?: string; verkaufId?: string; typ?: string; preiskorrekturAuftragId?: string; positionsKorrekturen?: readonly { belegId: string | null; verkaufId: string; positionsIndex: number; bisherNettoRappen: number; neuNettoRappen: number; nettoDifferenzRappen: number }[] }[]) {
  const korrekturen = gutschriften.filter(g => g.rechnungId === belegId && g.typ === 'preiskorrektur').flatMap(g => {
    if (g.verkaufId !== verkaufId || !g.preiskorrekturAuftragId || !Array.isArray(g.positionsKorrekturen)) throw new Error('Inkonsistente Gutschrifthistorie.');
    if (g.positionsKorrekturen.some(p => p.belegId !== belegId || p.verkaufId !== verkaufId)) throw new Error('Inkonsistente Gutschriftzuordnung.');
    return g.positionsKorrekturen.filter(p => p.positionsIndex === positionsIndex).map(p => ({ ...p, auftragId: g.preiskorrekturAuftragId! }));
  });
  // Reconstruct by matching the previous balance, independent of database order.
  const rest = [...korrekturen];
  const geordnet: typeof korrekturen = [];
  let aktuell = ursprungRappen;
  while (rest.length) {
    const kandidaten = rest.filter(k => k.bisherNettoRappen === aktuell);
    if (kandidaten.length !== 1 || kandidaten[0].neuNettoRappen >= aktuell) throw new Error('Nicht eindeutige Gutschriftfolge.');
    const k = kandidaten[0];
    geordnet.push(k);
    rest.splice(rest.indexOf(k), 1);
    aktuell = k.neuNettoRappen;
  }
  return effektivePreisBasis(ursprungRappen, geordnet);
}
