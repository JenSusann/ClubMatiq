import { json } from '@sveltejs/kit';

import { pruefeBerechtigung } from '../../../../lib/server/berechtigungen';
import type { RequestHandler } from './$types';

type HistorieAntwort = { verkaeufe?: { _id: string; positionen?: unknown[] }[]; gesamt?: number; seiten?: number; fehler?: string };
const FILTER = ['suche', 'art', 'zahlung', 'riege', 'von', 'bis'] as const;
export const GET: RequestHandler = async ({ locals, url, fetch }) => {
  const berechtigungsfehler = pruefeBerechtigung(locals.benutzer, 'kleiderhistorie:exportieren');
  if (berechtigungsfehler) return berechtigungsfehler;
  // Der gemeinsame Excel-Generator enthält auch Rechnungs- und Zahlungsdaten.
  const finanzzugriff = pruefeBerechtigung(locals.benutzer, 'finanzen:lesen');
  if (finanzzugriff) return finanzzugriff;

  // Die bestehende Historien-API prüft und verarbeitet sämtliche Filter.
  // Dadurch entsprechen die Exportdaten exakt der serverseitigen Suche.
  const parameter = new URLSearchParams();
  for (const name of FILTER) {
    const wert = url.searchParams.get(name);
    if (wert !== null) parameter.set(name, wert);
  }

  try {
    parameter.set('seite', '1');
    const ersteAntwort = await fetch(`/api/vereinskleider?${parameter.toString()}`);
    const ersteDaten = (await ersteAntwort.json()) as HistorieAntwort;
    if (!ersteAntwort.ok) {
      return json({ fehler: ersteDaten.fehler || 'Verkäufe konnten nicht geladen werden.' }, { status: ersteAntwort.status });
    }
    const gesamt = ersteDaten.gesamt ?? 0;
    if (gesamt > 5000) {
      return json({ fehler: `Der Export ist auf ${5000} Verkäufe begrenzt. Bitte den Zeitraum oder die Filter einschränken.` }, { status: 400 });
    }
    const verkaeufe = [...(ersteDaten.verkaeufe ?? [])];
    const seiten = ersteDaten.seiten ?? 0;
    for (let seite = 2; seite <= seiten; seite++) {
      parameter.set('seite', String(seite));
      const antwort = await fetch(`/api/vereinskleider?${parameter.toString()}`);
      const daten = (await antwort.json()) as HistorieAntwort;
      if (!antwort.ok) {
        return json({ fehler: daten.fehler || `Seite ${seite} konnte nicht geladen werden.` }, { status: antwort.status });
      }
      verkaeufe.push(...(daten.verkaeufe ?? []));
    }
    // Bei parallelen Änderungen keine unvollständige Excel-Datei ausgeben.
    if (verkaeufe.length !== gesamt) {
      return json({ fehler: 'Die Verkäufe haben sich während des Exports geändert. Bitte erneut versuchen.' }, { status: 409 });
    }

    if (new Set(verkaeufe.map(v => v._id)).size !== verkaeufe.length)
      return json({ fehler: 'Die Verkäufe haben sich während des Exports geändert. Bitte erneut versuchen.' }, { status: 409 });
    const positionen = verkaeufe.flatMap(v => (v.positionen ?? []).map((_, positionsIndex) => ({ vorgangId: v._id, positionsIndex })));
    if (!positionen.length || positionen.length > 5000)
      return json({ fehler: 'Bitte Filter auf 1 bis 5000 Positionen eingrenzen.' }, { status: 400 });
    return await fetch('/api/vereinskleider/bestellungen/excel', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ positionen })
    });
  } catch (fehler) {
    console.error('Excel-Export Verkaufshistorie:', fehler);
    return json({ fehler: 'Excel-Export konnte nicht erstellt werden.' }, { status: 500 });
  }
};
