import { json } from '@sveltejs/kit';
import { ObjectId } from 'mongodb';
import { db, client } from '../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../lib/server/berechtigungen';
import type { RequestHandler } from './$types';

// ========================================
// GET: Inventuren des Vereins laden
// ========================================

export const GET: RequestHandler = async ({ locals }) => {
  const berechtigungsfehler = pruefeBerechtigung(
    locals.benutzer,
    'inventur:lesen'
  );

  if (berechtigungsfehler) {
    return berechtigungsfehler;
  }

  const vereinId = locals.benutzer!.vereinId;

  try {
    const inventuren = await db
      .collection('inventuren')
      .find({ vereinId })
      .sort({ erstelltAm: -1 })
      .toArray();

    const gezaehlteInventuren = await db.collection('inventurpositionen').distinct('inventurId', {
      vereinId,
      inventurId: { $in: inventuren.filter(i => i.status === 'offen').map(i => i._id.toString()) },
      $or: [{ istBestand: { $ne: null } }, { kontrolliertAm: { $ne: null } }]
    });
    const begonnen = new Set(gezaehlteInventuren);

    return json(
      inventuren.map((inventur) => ({
        ...inventur,
        _id: inventur._id.toString(),
        loeschbar: inventur.status === 'offen' && inventur.zaehlungBegonnen !== true && !begonnen.has(inventur._id.toString()) && !pruefeBerechtigung(locals.benutzer, 'inventur:loeschen')
      }))
    );
  } catch (error) {
    console.error('Fehler beim Laden der Inventuren:', error instanceof Error ? error.name : 'Unbekannter Fehler');

    return json(
      { fehler: 'Inventuren konnten nicht geladen werden.' },
      { status: 500 }
    );
  }
};

// ========================================
// POST: Neue Inventur erstellen
// ========================================

class Inventurerstellungsfehler extends Error {
  constructor(message: string, readonly status = 409) { super(message); }
}

export const POST: RequestHandler = async ({ request, locals }) => {
  const berechtigungsfehler = pruefeBerechtigung(
    locals.benutzer,
    'inventur:erstellen'
  );

  if (berechtigungsfehler) {
    return berechtigungsfehler;
  }

  const vereinId = locals.benutzer!.vereinId;
  const daten: unknown = await request.json().catch(() => null);

  if (!daten || typeof daten !== 'object' || Array.isArray(daten)) {
    return json({ fehler: 'Ungültige Inventurdaten.' }, { status: 400 });
  }

  const eingabe = daten as Record<string, unknown>;
  const { name, typ, lagerortId } = eingabe;

  if (
    typeof name !== 'string' ||
    !name.trim() ||
    name.trim().length > 150
  ) {
    return json(
      { fehler: 'Bitte einen gültigen Inventurnamen eingeben.' },
      { status: 400 }
    );
  }

  if (typ !== 'gesamt' && typ !== 'lagerort') {
    return json({ fehler: 'Ungültiger Inventurtyp.' }, { status: 400 });
  }

  if (
    typ === 'lagerort' &&
    (typeof lagerortId !== 'string' || !ObjectId.isValid(lagerortId))
  ) {
    return json(
      { fehler: 'Bitte einen gültigen Lagerort auswählen.' },
      { status: 400 }
    );
  }

  const session = client.startSession();
  try {
    const antwort = await session.withTransaction(async () => {
    let ausgewaehlterLagerortId: string | null = null;
    let lagerortName: string | null = null;

    // ========================================
    // Lagerort prüfen
    // ========================================

    if (typ === 'lagerort') {
      const lagerort = await db.collection('lagerorte').findOne({
        _id: new ObjectId(lagerortId as string),
        vereinId
      });

      if (!lagerort) {
        return json(
          { fehler: 'Der Lagerort existiert nicht in deinem Verein.' },
          { status: 404 }
        );
      }

      ausgewaehlterLagerortId = lagerort._id.toString();
      lagerortName = lagerort.name;
    }

    // ========================================
    // Inventarartikel laden
    // ========================================

    const artikelFilter: {
      vereinId: typeof vereinId;
      lagerortId?: string;
    } = { vereinId };

    if (ausgewaehlterLagerortId) {
      artikelFilter.lagerortId = ausgewaehlterLagerortId;
    }

    const artikel = await db
      .collection('artikel')
      .find(artikelFilter, { session })
      .sort({ name: 1 })
      .toArray();

    if (artikel.length === 0) {
      return json(
        { fehler: 'Für diese Inventur sind keine Inventarartikel vorhanden.' },
        { status: 400 }
      );
    }

    // Artikel als gemeinsamer Schreibkonflikt mit der Variantenbearbeitung.
    await db.collection('artikel').updateMany(
      { vereinId, _id: { $in: artikel.map(a => a._id) } },
      { $inc: { inventurSnapshotVersion: 1 } },
      { session }
    );

    // ========================================
    // Nur aktive Grössenvarianten laden
    // ========================================

    const artikelIdsMitGroessen = artikel
      .filter((eintrag) => eintrag.hatGroessen)
      .map((eintrag) => eintrag._id.toString());

    const varianten = artikelIdsMitGroessen.length
      ? await db
          .collection('artikelvarianten')
          .find({
            vereinId,
            artikelId: { $in: artikelIdsMitGroessen },
            // Alte Datensätze ohne aktiv-Feld gelten als aktiv.
            aktiv: { $ne: false }
          }, { session })
          .toArray()
      : [];

    // ========================================
    // Soll-Bestände als Momentaufnahme
    // ========================================

    const positionen = artikel.flatMap((eintrag) => {
      const artikelId = eintrag._id.toString();

      if (eintrag.hatGroessen) {
        return varianten
          .filter((variante) => variante.artikelId === artikelId)
          .map((variante) => ({
            artikelId,
            artikelName: eintrag.name,
            lagerortId: eintrag.lagerortId,
            groesseId: variante.groesseId,
            sollBestand: variante.menge,
            istBestand: null as number | null,
            einzelwert: variante.einzelwert ?? 0,
            bemerkung: '',
            kontrolliertAm: null as Date | null
          }));
      }

      return [
        {
          artikelId,
          artikelName: eintrag.name,
          lagerortId: eintrag.lagerortId,
          groesseId: null,
          sollBestand: eintrag.menge,
          istBestand: null as number | null,
          einzelwert: eintrag.einzelwert ?? 0,
          bemerkung: '',
          kontrolliertAm: null as Date | null
        }
      ];
    });

    if (positionen.length === 0) {
      throw new Inventurerstellungsfehler('Es konnten keine Inventurpositionen erstellt werden.', 400);
    }

    const gesehen = new Set<string>();
    for (const position of positionen) {
      if (!Number.isSafeInteger(position.sollBestand) || position.sollBestand < 0 ||
          (position.groesseId !== null && (typeof position.groesseId !== 'string' || !ObjectId.isValid(position.groesseId)))) {
        throw new Inventurerstellungsfehler('Ungültiger Soll-Bestand oder ungültige Grösse im Inventar.');
      }
      const key = JSON.stringify([position.artikelId, position.groesseId?.toLowerCase() ?? null]);
      if (gesehen.has(key)) throw new Inventurerstellungsfehler('Mehrdeutige Artikelgrössenvariante im Inventar.');
      gesehen.add(key);
    }

    // Ein Artikel zählt nur, wenn er mindestens eine Inventurposition hat.
    const anzahlArtikel = new Set(
      positionen.map((position) => position.artikelId)
    ).size;

    // ========================================
    // Inventur vorbereiten
    // ========================================

    const inventurId = new ObjectId();
    const erstelltAm = new Date();

    const inventur = {
      _id: inventurId,
      vereinId,
      name: name.trim(),
      typ,
      lagerortId: ausgewaehlterLagerortId,
      lagerortName,
      status: 'offen',
      anzahlArtikel,
      anzahlPositionen: positionen.length,
      erstelltAm,
      erstelltVon: locals.benutzer!.id
    };

    // ========================================
    // Inventur und Positionen speichern
    // ========================================

        await db.collection('inventuren').insertOne(inventur, { session });

        await db.collection('inventurpositionen').insertMany(
          positionen.map((position) => ({
            ...position,
            inventurId: inventurId.toString(),
            vereinId
          })),
          { session }
        );
    return json(
      {
        erfolg: true,
        inventurId: inventurId.toString(),
        anzahlArtikel,
        anzahlPositionen: positionen.length
      },
      { status: 201 }
    );
    });
    return antwort;
  } catch (error) {
    if (error instanceof Inventurerstellungsfehler) return json({ fehler: error.message }, { status: error.status });
    console.error('Fehler beim Erstellen der Inventur:', error instanceof Error ? error.name : 'Unbekannter Fehler');

    return json(
      { fehler: 'Inventur konnte nicht erstellt werden.' },
      { status: 500 }
    );
  } finally {
    await session.endSession();
  }
};
