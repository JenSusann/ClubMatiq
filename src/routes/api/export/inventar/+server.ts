import { json } from '@sveltejs/kit';
import { db } from '../../../../lib/server/mongodb';
import { hatBerechtigung } from '../../../../lib/server/berechtigungen';
import type { RequestHandler } from './$types';

type ExportZeile = {
  artikel: string; kategorie: string; lagerort: string; groesse: string;
  lieferant: string; menge: number; einzelwert: number | null;
  gesamtwert: number | null; preisFehlt: boolean;
};

// Gegen CSV-Formelinjektion in Excel schützen.
function zelle(wert: string | number | null): string {
  const roh = wert === null ? '' : String(wert);
  const sicher = /^[\s\u0000-\u001f]*[=+@\-\t\r]/.test(roh) && typeof wert === 'string'
    ? `'${roh}` : roh;
  return `"${sicher.replace(/"/g, '""')}"`;
}

const geld = (wert: number | null) => wert === null ? '' : wert.toFixed(2).replace('.', ',');
const lower = (wert: string) => wert.toLocaleLowerCase('de-CH');

export const GET: RequestHandler = async ({ locals, url }) => {
  if (!locals.benutzer) return json({ fehler: 'Nicht angemeldet.' }, { status: 401 });

  const modus = url.searchParams.get('modus') ?? 'inventar';
  if (modus !== 'inventar' && modus !== 'bewertung') {
    return json({ fehler: 'Ungültiger Exporttyp.' }, { status: 400 });
  }
  if (modus === 'bewertung' && !hatBerechtigung(locals.benutzer, 'inventarbewertung:exportieren')) return json({fehler:'Keine Berechtigung für den Bewertungsexport.'},{status:403});
  if (modus === 'inventar' && !hatBerechtigung(locals.benutzer, 'inventar:exportieren')) return json({fehler:'Keine Berechtigung für den Export.'},{status:403});
  const werteSichtbar = modus === 'bewertung' || hatBerechtigung(locals.benutzer, 'finanzen:lesen') || hatBerechtigung(locals.benutzer, 'inventar:bearbeiten');
  const suche = lower((url.searchParams.get('suche') ?? '').trim());
  const kategorie = url.searchParams.get('kategorie') ?? '';
  const lagerort = url.searchParams.get('lagerort') ?? '';
  const nurFehlende = url.searchParams.get('nurFehlende') === 'true';
  const vereinId = locals.benutzer.vereinId;

  try {
    const [artikel, kategorien, lagerorte, groessen, varianten, lieferanten] = await Promise.all([
      db.collection('artikel').find({ vereinId }, { projection: {
        _id: 1, name: 1, kategorieId: 1, lagerortId: 1, lieferantId: 1, hatGroessen: 1, menge: 1,
        ...(werteSichtbar ? { einzelwert: 1 } : {})
      } }).sort({ name: 1 }).toArray(),
      db.collection('kategorien').find({ vereinId }, { projection: { _id: 1, name: 1 } }).toArray(),
      db.collection('lagerorte').find({ vereinId }, { projection: { _id: 1, name: 1 } }).toArray(),
      db.collection('groessen').find({ vereinId }, { projection: { _id: 1, bezeichnung: 1 } }).toArray(),
      db.collection('artikelvarianten').find({ vereinId }, { projection: {
        artikelId: 1, groesseId: 1, menge: 1, ...(werteSichtbar ? { einzelwert: 1 } : {})
      } }).toArray(),
      db.collection('lieferanten').find({ vereinId }, { projection: { _id: 1, name: 1 } }).toArray()
    ]);
    const kat = new Map(kategorien.map((x) => [String(x._id), String(x.name)]));
    const ort = new Map(lagerorte.map((x) => [String(x._id), String(x.name)]));
    const gro = new Map(groessen.map((x) => [String(x._id), String(x.bezeichnung)]));
    const lief = new Map(lieferanten.map((x) => [String(x._id), String(x.name)]));
    const gueltigerPreis = (wert: unknown): wert is number =>
      typeof wert === 'number' && Number.isFinite(wert) && wert >= 0;

    const zeilen: ExportZeile[] = [];
    for (const a of artikel) {
      const artikelId = String(a._id);
      const artikelName = String(a.name ?? '');
      const kategorieName = kat.get(String(a.kategorieId)) ?? 'Unbekannt';
      const lagerortName = ort.get(String(a.lagerortId)) ?? 'Unbekannt';
      const lieferantenName = lief.get(String(a.lieferantId)) ?? 'Nicht zugeordnet';
      if (kategorie && kategorieName !== kategorie) continue;
      if (lagerort && lagerortName !== lagerort) continue;
      // Inventarsuche durchsucht auch Lieferant; Bewertungssuche zusätzlich Grössen.
      const artikelPasst = [artikelName, kategorieName, lagerortName,
        ...(modus === 'inventar' ? [lieferantenName] : [])].some((x) => lower(x).includes(suche));

      const positionen = a.hatGroessen
        ? varianten.filter((v) => String(v.artikelId) === artikelId).map((v) => ({
            groesse: gro.get(String(v.groesseId)) ?? 'Unbekannt',
            menge: Number(v.menge ?? 0),
            preis: v.einzelwert as unknown
          }))
        : [{ groesse: '', menge: Number(a.menge ?? 0), preis: a.einzelwert as unknown }];

      // Inventarexport: auch Artikel ohne Variantenbestand ausgeben.
      // Bewertungsexport: dieselbe Sicht wie die Bewertungsseite (nur positive Varianten).
      if (positionen.length === 0 && modus === 'inventar') {
        zeilen.push({ artikel: artikelName, kategorie: kategorieName, lagerort: lagerortName,
          groesse: '', lieferant: lieferantenName, menge: 0,
          einzelwert: null, gesamtwert: null, preisFehlt: false });
      }
      for (const p of positionen) {
        if (modus === 'bewertung' && a.hatGroessen && p.menge <= 0) continue;
        if (suche && !artikelPasst && !(modus === 'bewertung' && lower(p.groesse).includes(suche))) continue;
        const fehlt = werteSichtbar && p.menge > 0 && !gueltigerPreis(p.preis);
        if (modus === 'bewertung' && nurFehlende && !fehlt) continue;
        const preis = werteSichtbar && gueltigerPreis(p.preis) ? p.preis : null;
        zeilen.push({ artikel: artikelName, kategorie: kategorieName,
          lagerort: lagerortName, groesse: p.groesse, lieferant: lieferantenName,
          menge: p.menge, einzelwert: preis,
          gesamtwert: preis === null ? null : p.menge * preis,
          preisFehlt: fehlt });
      }
    }

    const kopf = ['Artikel', 'Kategorie', 'Lagerort', 'Grösse', 'Lieferant',
      'Bestand', 'Einzelwert CHF', 'Gesamtwert CHF', 'Preis fehlt', 'Bewertungsdatum'];
    const zeit = new Date();
    const bewertungsdatum = zeit.toISOString().slice(0, 10);
    const daten = zeilen.map((x) => [x.artikel, x.kategorie, x.lagerort, x.groesse,
      x.lieferant, x.menge, geld(x.einzelwert), geld(x.gesamtwert),
      x.preisFehlt ? 'Ja' : 'Nein', bewertungsdatum]);
    const csv = '\uFEFF' + [kopf, ...daten].map((zeile) => zeile.map(zelle).join(';')).join('\r\n') + '\r\n';
    const dateiname = `clubmatiq_${modus}_${bewertungsdatum}.csv`;
    return new Response(csv, { headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${dateiname}"`,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    } });
  } catch {
    console.error('Inventar-CSV-Export konnte nicht erstellt werden.');
    return json({ fehler: 'CSV-Export konnte nicht erstellt werden.' }, { status: 500 });
  }
};
