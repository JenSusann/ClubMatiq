import type { PageServerLoad } from './$types';
import { profilKennzahlen } from '../../lib/rollenSichtbarkeit';
import { db } from '../../lib/server/mongodb';

type Kennzahlen = {
  artikel: number | null;
  bestand: number | null;
  ausleihen: number | null;
  meldungen: number | null;
  unterMindestbestand: number | null;
  bestellungen: number | null;
  offeneRechnungen: number | null;
  bezahlteRechnungen: number | null;
  gutschriften: number | null;
  eigeneMeldungen: number | null;
  inventuren: number | null;
};

export const load: PageServerLoad = async ({ locals, depends, url }) => {
  depends('clubmatiq:dashboard');
  const benutzer = locals.benutzer;
  const echteRolle = benutzer?.rolle ?? 'mitglied';
  const profil = !locals.standardrollenSession && locals.effektiveBerechtigungen !== undefined ? profilKennzahlen(locals.effektiveBerechtigungen) : null;
  const vorschau = url?.searchParams.get('rolle');
  const rolle = !profil && echteRolle === 'admin' && (vorschau === 'mitglied' || vorschau === 'leiter' || vorschau === 'kassier' || vorschau === 'materialverantwortlich') ? vorschau : echteRolle;
  if (!benutzer) return { rolle: echteRolle, vorschauRolle: rolle, kennzahlen: null, kennzahlenFehler: null };

  const vereinId = benutzer.vereinId;
  const darfVerwalten = profil?.inventar ?? (rolle === 'admin' || rolle === 'materialverantwortlich');
  const darfAusleihenSehen = profil?.ausleihen ?? (rolle === 'admin' || rolle === 'materialverantwortlich' || rolle === 'leiter');

  const darfBestandSehen = profil?.bestand ?? (darfVerwalten || rolle === 'leiter');
  try {
    const darfFinanzenSehen = profil?.finanzen ?? (rolle === 'admin' || rolle === 'kassier');
    const [artikel, varianten, ausleihen, meldungen, verkaufe, offeneRechnungen, bezahlteRechnungen, gutschriften, eigeneMeldungen, inventuren] = await Promise.all([
      darfBestandSehen ? db.collection('artikel').find({ vereinId, archiviert: { $ne: true } }, { projection: { _id: 1, menge: 1, hatGroessen: 1, mindestbestand: 1, mindestBestand: 1 } }).toArray() : Promise.resolve([]),
      darfBestandSehen ? db.collection('artikelvarianten').find({ vereinId, aktiv: { $ne: false } }, { projection: { artikelId: 1, menge: 1, mindestbestand: 1, aktiv: 1 } }).toArray() : Promise.resolve([]),
      darfAusleihenSehen
        ? db.collection('ausleihen').find({ vereinId, status: 'offen' }, { projection: { _id: 1 } }).toArray()
        : Promise.resolve(null),
      !(profil?.meldungen ?? (rolle !== 'kassier')) ? Promise.resolve(null) : db.collection('schadensmeldungen').countDocuments(darfVerwalten
        ? { vereinId, status: { $in: ['offen', 'in_bearbeitung'] } }
        : { vereinId, gemeldetVonId: benutzer.id, status: { $in: ['offen', 'in_bearbeitung'] } }),
      (profil?.bestellungen ?? darfVerwalten)
        ? db.collection('vereinskleider_verkaeufe').find({ vereinId, 'positionen.verkaufsart': 'bestellung' }, { projection: { positionen: 1 } }).toArray()
        : Promise.resolve(null),
      darfFinanzenSehen ? db.collection('vereinskleider_rechnungen').countDocuments({ vereinId, status: { $in: ['offen', 'teilweise_bezahlt'] } }) : Promise.resolve(null),
      darfFinanzenSehen ? db.collection('vereinskleider_rechnungen').countDocuments({ vereinId, status: 'bezahlt' }) : Promise.resolve(null),
      darfFinanzenSehen ? db.collection('vereinskleider_gutschriften').countDocuments({ vereinId }) : Promise.resolve(null),
      !profil && rolle === 'admin' ? db.collection('schadensmeldungen').countDocuments({ vereinId, gemeldetVonId: benutzer.id, status: { $in: ['offen', 'in_bearbeitung'] } }) : Promise.resolve(null)
      , (profil?.inventuren ?? darfVerwalten) ? db.collection('inventuren').countDocuments({ vereinId, status: 'offen' }) : Promise.resolve(null)
    ]);

    const variantenMengen = new Map<string, number>();
    const variantenWarnungen = new Set<string>();
    for (const variante of varianten) {
      if (variante.aktiv === false) continue;
      const id = String(variante.artikelId);
      variantenMengen.set(id, (variantenMengen.get(id) ?? 0) + (Number(variante.menge) || 0));
      if (variante.aktiv !== false && typeof variante.mindestbestand === 'number' && variante.mindestbestand > 0 && Number(variante.menge) < variante.mindestbestand) variantenWarnungen.add(id);
    }

    let bestand = 0;
    let unterMindestbestand = 0;
    for (const eintrag of artikel) {
      const menge = eintrag.hatGroessen
        ? (variantenMengen.get(eintrag._id.toString()) ?? 0)
        : (Number(eintrag.menge) || 0);
      bestand += menge;
      const minimum = eintrag.mindestbestand ?? eintrag.mindestBestand;
      if (eintrag.hatGroessen ? variantenWarnungen.has(eintrag._id.toString()) :
        (typeof minimum === 'number' && Number.isFinite(minimum) && minimum > 0 && menge < minimum)) {
        unterMindestbestand++;
      }
    }

    let bestellungen: number | null = null;
    if (verkaufe !== null) {
      bestellungen = 0;
      for (const vorgang of verkaufe) {
        if (!Array.isArray(vorgang.positionen)) continue;
        for (const position of vorgang.positionen) {
          if (position.verkaufsart !== 'bestellung') continue;
          const menge = Number(position.menge);
          const uebergeben = Number(position.uebergebenMenge ?? 0);
          // menge enthält bereits die aktive Menge nach Stornierungen.
          const storniert = Number(position.storniertMenge ?? 0);
          const reserviert = Number(position.reserviertMenge ?? 0);
          if (Number.isSafeInteger(menge) && menge > 0 &&
              Number.isSafeInteger(storniert) && storniert >= 0 &&
              Number.isSafeInteger(menge + storniert) &&
              Number.isSafeInteger(uebergeben) && uebergeben >= 0 && menge > uebergeben &&
              Number.isSafeInteger(reserviert) && reserviert >= 0 && reserviert <= menge - uebergeben) {
            bestellungen++;
          }
        }
      }
    }

    const kennzahlen: Kennzahlen = {
      artikel: darfVerwalten ? artikel.length : null,
      bestand: darfBestandSehen ? bestand : null,
      ausleihen: ausleihen?.length ?? null,
      meldungen,
      unterMindestbestand: darfVerwalten ? unterMindestbestand : null,
      bestellungen, offeneRechnungen, bezahlteRechnungen, gutschriften, eigeneMeldungen, inventuren
    };
    return { rolle: echteRolle, vorschauRolle: rolle, kennzahlen, kennzahlenFehler: null };
  } catch (error) {
    console.error('Dashboard-Kennzahlen:', error);
    return { rolle: echteRolle, vorschauRolle: rolle, kennzahlen: null, kennzahlenFehler: 'Kennzahlen konnten nicht geladen werden.' };
  }
};
