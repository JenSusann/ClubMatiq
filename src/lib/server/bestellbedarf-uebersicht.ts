import { ObjectId, type ClientSession } from 'mongodb';
import { db } from './mongodb';
import { berechneBestellbedarf } from './bestellbedarf';

type Position = {
  artikelId: string;
  groesseId: string | null;
  artikelname: string;
  menge: number;
  verkaufsart: string;
  uebergebenMenge?: number;
  reserviertMenge?: number;
};

type Bedarf = {
  artikelId: string;
  groesseId: string | null;
  artikelname: string;
  lieferantId: string | null;
  lieferantName: string | null;
  offen: number;
  bestand: number | null;
  verfuegbar: number;
  bereitsInSammelbestellungen: number;
  nachbestellen: number;
  reserviert: number;
  ausstehend: number;
  entwurf: number;
  fehlmenge: number;
  kategorieId: string | null;
};

export type SammelPosition = {
  artikelId: string;
  groesseId: string | null;
  artikelname: string;
  menge: number;
  geliefertMenge?: number;
  kundenbedarfMenge?: number;
  lagerreserveMenge?: number;
};

export type Sammelbestellung = {
  vereinId: string;
  lieferantId?: string | null;
  lieferantName?: string | null;
  status: 'entwurf' | 'bestellt' | 'geliefert';
  positionen: SammelPosition[];
  bestelltAm?: Date;
  geliefertAm?: Date;
  bemerkung: string;
  erstelltAm: Date;
  aktualisiertAm: Date;
};

export function schluessel(artikelId: string, groesseId: string | null): string {
  return `${artikelId}:${groesseId ?? ''}`;
}

export function gueltigeId(wert: unknown): wert is string {
  return typeof wert === 'string' && ObjectId.isValid(wert) && new ObjectId(wert).toString() === wert.toLowerCase();
}

export async function ladeUebersicht(vereinId: string, session?: ClientSession) {
  const vorgaenge = await db.collection('vereinskleider_verkaeufe')
      .find({ vereinId, 'positionen.verkaufsart': 'bestellung' }, { session })
      .project({ 'positionen.artikelId': 1, 'positionen.groesseId': 1, 'positionen.artikelname': 1,
        'positionen.menge': 1, 'positionen.verkaufsart': 1, 'positionen.uebergebenMenge': 1,
        'positionen.reserviertMenge': 1 }).toArray();
  const artikel = await db.collection('artikel').find({ vereinId }, { session })
      .project({ _id: 1, name: 1, menge: 1, hatGroessen: 1, lieferantId: 1, kategorieId: 1, archiviert: 1 }).toArray();
  const varianten = await db.collection('artikelvarianten').find({ vereinId, aktiv: { $ne: false } }, { session })
      .project({ artikelId: 1, groesseId: 1, menge: 1 }).toArray();
  const sammelDokumente = await db.collection<Sammelbestellung>('vereinskleider_sammelbestellungen')
      .find({ vereinId }, { session, projection: {
        _id: 1, lieferantId: 1, lieferantName: 1, status: 1,
        'positionen.artikelId': 1, 'positionen.groesseId': 1, 'positionen.artikelname': 1,
        'positionen.menge': 1, 'positionen.geliefertMenge': 1,
        'positionen.kundenbedarfMenge': 1, 'positionen.lagerreserveMenge': 1,
        bestelltAm: 1, geliefertAm: 1, bemerkung: 1, erstelltAm: 1, aktualisiertAm: 1
      } }).sort({ erstelltAm: -1 }).toArray();
  const lieferanten = await db.collection('lieferanten').find({ vereinId }, { session }).project({ _id: 1, name: 1 }).toArray();

  const lieferantenMap = new Map(lieferanten.map((l) => [l._id.toString(), String(l.name ?? '')]));
  const offen = new Map<string, { artikelId: string; groesseId: string | null; artikelname: string; menge: number; reserviert: number }>();
  for (const vorgang of vorgaenge) {
    const positionen = Array.isArray(vorgang.positionen) ? vorgang.positionen as Position[] : [];
    for (const position of positionen) {
      if (position.verkaufsart !== 'bestellung' || !gueltigeId(position.artikelId) ||
          (position.groesseId !== null && !gueltigeId(position.groesseId))) continue;
      const bestellt = position.menge;
      const uebergeben = position.uebergebenMenge ?? 0;
      if (!Number.isSafeInteger(bestellt) || bestellt < 1 || !Number.isSafeInteger(uebergeben) ||
          uebergeben < 0 || uebergeben > bestellt) continue;
      const reserviert = position.reserviertMenge ?? 0;
      if (!Number.isSafeInteger(reserviert) || reserviert < 0 || reserviert > bestellt - uebergeben) continue;
      const key = schluessel(position.artikelId, position.groesseId);
      const alt = offen.get(key);
      if (alt) { alt.menge += bestellt - uebergeben; alt.reserviert += reserviert; }
      else offen.set(key, { artikelId: position.artikelId, groesseId: position.groesseId,
        artikelname: position.artikelname, menge: bestellt - uebergeben, reserviert });
    }
  }

  const artikelMap = new Map(artikel.map((a) => [a._id.toString(), a]));
  const variantenMap = new Map(varianten.map((v) =>
    [schluessel(String(v.artikelId), String(v.groesseId)), typeof v.menge === 'number' ? v.menge : null]));
  const unterwegs = new Map<string, number>();
  const entwuerfe = new Map<string, number>();
  for (const sammel of sammelDokumente) {
    if (sammel.status !== 'entwurf' && sammel.status !== 'bestellt') continue;
    for (const position of sammel.positionen ?? []) {
      const key = schluessel(position.artikelId, position.groesseId);
      // Bereits eingetroffene Ware ist schon im Lagerbestand enthalten.
      // Deshalb nur die noch ausstehende Menge als "unterwegs" abziehen.
      const geliefert = position.geliefertMenge ?? 0;
      if (!Number.isSafeInteger(position.menge) || position.menge < 0 ||
          !Number.isSafeInteger(geliefert) || geliefert < 0 || geliefert > position.menge) continue;
      const ziel = sammel.status === 'entwurf' ? entwuerfe : unterwegs;
      ziel.set(key, (ziel.get(key) ?? 0) + (position.menge - geliefert));
    }
  }

  // Alle bestellbaren Artikel und aktiven Grössen aufnehmen – auch ohne
  // offene Kundenbestellung. So sind reine Lager-/Reservebestellungen möglich.
  const katalog = new Map<string, { artikelId: string; groesseId: string | null; artikelname: string }>();
  for (const a of artikel) {
    const artikelId = a._id.toString();
    if (a.hatGroessen === true || a.archiviert === true) continue;
    katalog.set(schluessel(artikelId, null), {
      artikelId, groesseId: null, artikelname: String(a.name ?? 'Unbenannter Artikel')
    });
  }
  for (const v of varianten) {
    const artikelId = String(v.artikelId);
    const a = artikelMap.get(artikelId);
    if (!a || a.archiviert === true || a.hatGroessen !== true || !gueltigeId(String(v.groesseId))) continue;
    const groesseId = String(v.groesseId);
    katalog.set(schluessel(artikelId, groesseId), {
      artikelId, groesseId, artikelname: String(a.name ?? 'Unbenannter Artikel')
    });
  }
  // Offene Bestellungen ohne aktive Variante bleiben sichtbar, aber nicht bestellbar.
  for (const [key, p] of offen) if (p.menge > 0 && !katalog.has(key)) katalog.set(key, p);
  const bedarf: Bedarf[] = [...katalog.values()].map((p) => {
    const a = artikelMap.get(p.artikelId);
    const rohLieferantId = a?.lieferantId;
    const lieferantId = typeof rohLieferantId === 'string' && lieferantenMap.has(rohLieferantId)
      ? rohLieferantId : null;
    const bestand = !a || a.archiviert === true || Boolean(a.hatGroessen) !== (p.groesseId !== null) ? null : p.groesseId === null
      ? (typeof a.menge === 'number' ? a.menge : null) : (variantenMap.get(schluessel(p.artikelId, p.groesseId)) ?? null);
    const sichererBestand = bestand !== null && Number.isSafeInteger(bestand) && bestand >= 0 ? bestand : null;
    const key = schluessel(p.artikelId, p.groesseId);
    const ausstehend = unterwegs.get(key) ?? 0;
    const entwurf = entwuerfe.get(key) ?? 0;
    const berechnung = berechneBestellbedarf({
      offen: offen.get(key)?.menge ?? 0,
      reserviert: offen.get(key)?.reserviert ?? 0,
      bestand: sichererBestand, ausstehend, entwurf
    });
    return { artikelId: p.artikelId, groesseId: p.groesseId, artikelname: p.artikelname,
      lieferantId, lieferantName: lieferantId ? lieferantenMap.get(lieferantId) ?? null : null,
      kategorieId: typeof a?.kategorieId === 'string' ? a.kategorieId : null,
      ...berechnung, bereitsInSammelbestellungen: ausstehend + entwurf };
  });
  bedarf.sort((a, b) => (a.lieferantName ?? '').localeCompare(b.lieferantName ?? '', 'de-CH') ||
    a.artikelname.localeCompare(b.artikelname, 'de-CH') ||
    String(a.groesseId).localeCompare(String(b.groesseId)));

  const sammelbestellungen = sammelDokumente.map((s) => ({
    _id: s._id.toString(), lieferantId: s.lieferantId ?? null,
    lieferantName: s.lieferantName ?? (s.lieferantId ? lieferantenMap.get(s.lieferantId) ?? null : null),
    status: s.status, positionen: (s.positionen ?? []).map((p) => ({
      artikelId: p.artikelId, groesseId: p.groesseId, artikelname: p.artikelname, menge: p.menge,
      geliefertMenge: p.geliefertMenge ?? 0,
      // Alte Bestellungen haben keine gespeicherte Aufteilung. Nicht rückwirkend schätzen.
      kundenbedarfMenge: p.kundenbedarfMenge ?? null,
      lagerreserveMenge: p.lagerreserveMenge ?? null,
      offenMenge: Math.max(0, p.menge - (p.geliefertMenge ?? 0))
    })),
    bestelltAm: s.bestelltAm ?? null, geliefertAm: s.geliefertAm ?? null,
    bemerkung: s.bemerkung, erstelltAm: s.erstelltAm, aktualisiertAm: s.aktualisiertAm
  }));
  return { bedarf, sammelbestellungen };
}
