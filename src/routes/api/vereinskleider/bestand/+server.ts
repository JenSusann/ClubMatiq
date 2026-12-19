import { json } from '@sveltejs/kit';
import { db } from '../../../../lib/server/mongodb';
import { hatBerechtigung, pruefeBerechtigung } from '../../../../lib/server/berechtigungen';
import type { RequestHandler } from './$types';
export const GET: RequestHandler = async ({ locals }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'kleiderbestand:lesen');
  if (zugriff) return zugriff;
  const kostenSichtbar = hatBerechtigung(locals.benutzer, 'kleiderbestand:einkaufspreise_lesen');
  const vereinId = locals.benutzer!.vereinId;
  try {
    const artikel = await db.collection('artikel').find({ vereinId, istVereinskleidung: true }).project({ name: 1, kategorieId: 1, menge: 1, ...(kostenSichtbar ? { einzelwert: 1 } : {}), beschreibung: 1, hatGroessen: 1, istVereinskleidung: 1 }).sort({ name: 1 }).toArray();
    const ids = artikel.map(a => a._id.toString());
    const [varianten, groessen, preise] = await Promise.all([
      db.collection('artikelvarianten').find({ vereinId, artikelId: { $in: ids } }).project({ artikelId: 1, groesseId: 1, menge: 1, ...(kostenSichtbar ? { einzelwert: 1 } : {}), aktiv: 1 }).toArray(),
      db.collection('groessen').find({ vereinId }).project({ bezeichnung: 1, sortierung: 1 }).toArray(),
      db.collection('vereinskleider_preise').find({ vereinId, artikelId: { $in: ids } }).project({ artikelId: 1, groesseId: 1, preistyp: 1, ...(kostenSichtbar ? { druckkosten: 1 } : {}), verkaufspreis: 1, preisOffen: 1 }).toArray()
    ]);
    return json({
      artikel: artikel.map(a => ({
        _id: a._id.toString(), name: a.name, kategorieId: a.kategorieId, menge: a.menge,
        beschreibung: a.beschreibung, hatGroessen: a.hatGroessen, istVereinskleidung: a.istVereinskleidung,
        ...(kostenSichtbar ? { einzelwert: a.einzelwert } : {}),
        varianten: varianten.filter(v => v.artikelId === a._id.toString()).map(v => ({
          _id: v._id.toString(), artikelId: v.artikelId, groesseId: v.groesseId, menge: v.menge, aktiv: v.aktiv,
          ...(kostenSichtbar ? { einzelwert: v.einzelwert } : {})
        }))
      })),
      groessen: groessen.map(g => ({ _id: g._id.toString(), bezeichnung: g.bezeichnung, sortierung: g.sortierung })),
      preise: preise.map(p => ({
        _id: p._id.toString(), artikelId: p.artikelId, groesseId: p.groesseId ?? null, preistyp: p.preistyp,
        verkaufspreis: p.verkaufspreis ?? null, preisOffen: p.preisOffen,
        ...(kostenSichtbar ? { druckkosten: p.druckkosten } : {})
      }))
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    console.error('Kleiderbestand konnte nicht geladen werden.');
    return json({ fehler: 'Kleiderbestand konnte nicht geladen werden.' }, { status: 500 });
  }
};
