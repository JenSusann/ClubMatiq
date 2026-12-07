import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../lib/server/berechtigungen';
import { korrekturRappen, korrekturGrund } from '../../../../../lib/server/verrechnungskorrekturen';
import { historischerPreisFilter, historischePositionsVorschau, einfacheNettoVorschau, preisVorschauBelege, offenePreisKorrekturHistorie } from '../../../../../lib/server/vereinskleider-preiskorrektur';

export const POST: RequestHandler = async ({ request, locals }) => {
  const fehler = pruefeBerechtigung(locals.benutzer, 'finanzen:verwalten');
  if (fehler) return fehler;
  const vereinId = locals.benutzer!.vereinId;
  const d = await request.json().catch(() => null);
  let filter: ReturnType<typeof historischerPreisFilter>;
  try {
    if (!d || typeof d !== 'object' || Array.isArray(d) ||
        (d.von !== undefined && typeof d.von !== 'string') ||
        (d.bis !== undefined && typeof d.bis !== 'string')) throw new Error('Ungültige Eingabe.');
    korrekturRappen(d.neu);
    korrekturGrund(d.grund);
    filter = historischerPreisFilter(vereinId, d);
  } catch {
    return json({ fehler: 'Ungültige Suchparameter, Preise oder Begründung.' }, { status: 400 });
  }
  try {
    const verkaeufe = await db.collection('vereinskleider_verkaeufe').find(filter).sort({ erstelltAm: 1, _id: 1 }).limit(501).toArray();
    if (verkaeufe.length > 500) return json({ fehler: 'Bitte den Zeitraum eingrenzen (maximal 500 Verkäufe).' }, { status: 422 });
    const ids = verkaeufe.map(v => v._id.toString());
    const belege = await db.collection('vereinskleider_rechnungen').find({ vereinId, verkaufId: { $in: ids } }).toArray();
    const gutschriften = await db.collection('vereinskleider_gutschriften').find({
      vereinId, $or: [{ verkaufId: { $in: ids } }, { rechnungId: { $in: belege.map(b => b._id.toString()) } }]
    }).toArray();
    const positionen = verkaeufe.flatMap(v => {
      const verkauf = { _id: v._id, vereinId: v.vereinId, kaeufer: v.kaeufer, zahlungsstatus: v.zahlungsstatus, status: v.status, positionen: v.positionen };
      const zugeordnet = belege.filter(b => b.verkaufId === v._id.toString());
      const belegIds = new Set(zugeordnet.map(b => b._id.toString()));
      const belegVorschau = preisVorschauBelege(verkauf, zugeordnet.map(b => ({
        _id: b._id, vereinId: b.vereinId, verkaufId: b.verkaufId, rechnungsnummer: b.rechnungsnummer,
        gesamtbetrag: b.gesamtbetrag, bezahltBetrag: b.bezahltBetrag, positionen: b.positionen
      })), vereinId);
      return historischePositionsVorschau(verkauf, vereinId, d, d.neu).map(p => {
        const basis = { ...p, belege: belegVorschau };
        if (v.status === 'storniert') return { ...basis, nettoDifferenzRappen: null, hinweis: 'Verkauf storniert.' };
        try {
          return { ...basis, ...einfacheNettoVorschau(v.positionen[p.positionsIndex], p.positionsIndex, d.bisher, d.neu, {
            retouren: v.retouren ?? [], gutschriften: offenePreisKorrekturHistorie(
              gutschriften.filter(g => g.verkaufId === v._id.toString() || belegIds.has(g.rechnungId)).map(g => ({
                retourId: g.retourId, positionsIndex: g.positionsIndex, menge: g.menge, betrag: g.betrag, typ: g.typ
              })),
              (v.retouren ?? []).map((r: { _id: string; positionsIndex: number; menge: number; betrag: number }) => ({
                id: r._id, positionsIndex: r.positionsIndex, menge: r.menge, betrag: r.betrag
              }))
            ),
            rabattTotal: v.rabattTotal, rabatte: v.rabatte ?? [], zusaetzlicherRabatt: v.zusaetzlicherRabatt
          }) };
        } catch {
          return { ...basis, nettoDifferenzRappen: null, hinweis: 'Historische Daten inkonsistent.' };
        }
      });
    });
    const differenzRappen = positionen.reduce((summe, p) => summe + (p.nettoDifferenzRappen ?? 0), 0);
    if (!Number.isSafeInteger(differenzRappen)) return json({ fehler: 'Gesamtsumme zu gross.' }, { status: 422 });
    return json({ positionen, anzahlVerkaeufe: verkaeufe.length, differenzRappen, ausfuehrbar: false }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return json({ fehler: 'Vorschau konnte nicht erstellt werden.' }, { status: 500 });
  }
};
