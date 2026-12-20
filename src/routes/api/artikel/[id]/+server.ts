
import { json } from '@sveltejs/kit';
import { ObjectId, type Document } from 'mongodb';
import { artikelBestandsSnapshot, gespeicherterBestand } from '../../../../lib/server/artikel-bestandssnapshot';
import { db, client } from '../../../../lib/server/mongodb';
import { protokolliereLagerbewegung } from '../../../../lib/server/lagerbewegungen';
import { pruefeBerechtigung } from '../../../../lib/server/berechtigungen';
import { inventarWerteSichtbar } from '../../../../lib/server/inventarwert-sichtbarkeit';
import { artikelLesefelder, artikelLeseantwort } from '../../../../lib/server/artikel-lesefelder';
import { offeneOderInkonsistenteAusleihe, offeneOderInkonsistenteKundenposition } from '../../../../lib/server/artikel-referenzmengen';
import { ladeKleiderreservierungen, reservierungsschluessel, Reservierungsfehler } from '../../../../lib/server/kleiderreservierungen';
import type { RequestHandler } from './$types';

class InventurVariantensperre extends Error {}
class ArtikelBestandskonflikt extends Error {}
class Artikelloeschkonflikt extends Error {}
const bestandskonflikt = 'Der Artikelbestand wurde zwischenzeitlich geändert oder ist ungültig. Bitte den Artikel neu laden und die Änderungen prüfen.';

type Variante = {
  groesseId: string;
  menge: number;
  einzelwert: number | null;
  mindestbestand: number;
};

// ========================================
// GET: Einzelnen Inventarartikel laden
// ========================================

export const GET: RequestHandler = async ({
  params,
  locals
}) => {
  const berechtigungsfehler = pruefeBerechtigung(
    locals.benutzer,
    'inventar:lesen'
  );

  if (berechtigungsfehler) {
    return berechtigungsfehler;
  }

  const werteSichtbar = inventarWerteSichtbar(locals.benutzer);
  const vereinId = locals.benutzer!.vereinId;
  const artikelId = params.id.toLowerCase();

  if (!ObjectId.isValid(artikelId)) {
    return json(
      { fehler: 'Ungültige Artikel-ID.' },
      { status: 400 }
    );
  }

  try {
    const artikel = await db.collection('artikel').findOne({
      _id: new ObjectId(artikelId),
      vereinId
    }, { projection: artikelLesefelder(werteSichtbar) });

    if (!artikel) {
      return json(
        { fehler: 'Inventarartikel nicht gefunden.' },
        { status: 404 }
      );
    }

    const varianten = artikel.hatGroessen
      ? await db.collection('artikelvarianten')
          .find({
            artikelId,
            vereinId
          }, { projection: { _id: 1, artikelId: 1, groesseId: 1, menge: 1, mindestbestand: 1, aktiv: 1,
            ...(werteSichtbar ? { einzelwert: 1 } : {}) } })
          .toArray()
      : [];

    const offeneInventuren = artikel.hatGroessen
      ? await db.collection('inventuren').find({ vereinId, status: 'offen' }, { projection: { _id: 1 } }).toArray()
      : [];
    const gesperrteGroessen = new Set(offeneInventuren.length
      ? await db.collection('inventurpositionen').distinct('groesseId', {
          vereinId, artikelId,
          inventurId: { $in: offeneInventuren.map(i => i._id.toString()) }
        })
      : []);

    return json({
      ...artikelLeseantwort(artikel, werteSichtbar),
      bestandSnapshot: artikelBestandsSnapshot(vereinId, artikelId, artikel, varianten),
      varianten: varianten.map((variante) => ({
        _id: variante._id.toString(),
        artikelId: variante.artikelId,
        groesseId: variante.groesseId,
        menge: variante.menge,
        einzelwert: werteSichtbar ? variante.einzelwert ?? null : undefined,
        mindestbestand: variante.mindestbestand ?? 0,
        inventurGesperrt: gesperrteGroessen.has(variante.groesseId),
        aktiv: variante.aktiv !== false
      }))
    }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    console.error('Fehler beim Laden des Inventarartikels.');

    return json(
      { fehler: 'Artikel konnte nicht geladen werden.' },
      { status: 500 }
    );
  }
};

// ========================================
// PATCH: Inventarartikel bearbeiten
// ========================================

export const PATCH: RequestHandler = async ({
  params,
  request,
  locals
}) => {
  const berechtigungsfehler = pruefeBerechtigung(
    locals.benutzer,
    'inventar:bearbeiten'
  );

  if (berechtigungsfehler) {
    return berechtigungsfehler;
  }

  const vereinId = locals.benutzer!.vereinId;
  const artikelId = params.id.toLowerCase();

  if (!ObjectId.isValid(artikelId)) {
    return json(
      { fehler: 'Ungültige Artikel-ID.' },
      { status: 400 }
    );
  }

  const daten = await request.json().catch(() => null);

  if (
    !daten ||
    typeof daten !== 'object' ||
    Array.isArray(daten)
  ) {
    return json(
      { fehler: 'Ungültige Artikeldaten.' },
      { status: 400 }
    );
  }

  const {
    name,
    kategorieId,
    lagerortId,
    lieferantId,
    menge,
    einzelwert,
    beschreibung,
    hatGroessen,
    istVereinskleidung,
    varianten,
    mindestbestand,
    bestandSnapshot
  } = daten;

  if (bestandSnapshot !== undefined && (typeof bestandSnapshot !== 'string' || !/^[0-9a-f]{64}$/.test(bestandSnapshot))) {
    return json({ fehler: 'Ungültiger Bestands-Snapshot.' }, { status: 400 });
  }

  if (typeof mindestbestand !== 'number' || !Number.isSafeInteger(mindestbestand) || mindestbestand < 0) {
    return json({ fehler: 'Ungültiger Mindestbestand.' }, { status: 400 });
  }

  // Allgemeine Angaben prüfen
  if (typeof name !== 'string' || !name.trim()) {
    return json(
      { fehler: 'Bitte eine Artikelbezeichnung eingeben.' },
      { status: 400 }
    );
  }

  if (
    typeof kategorieId !== 'string' ||
    typeof lagerortId !== 'string' ||
    !ObjectId.isValid(kategorieId) ||
    !ObjectId.isValid(lagerortId)
  ) {
    return json(
      { fehler: 'Ungültige Kategorie oder Lagerort.' },
      { status: 400 }
    );
  }

  if (
    (einzelwert !== null && (typeof einzelwert !== 'number' || !Number.isFinite(einzelwert) || einzelwert < 0))
  ) {
    return json(
      { fehler: 'Ungültiger Einzelwert.' },
      { status: 400 }
    );
  }

  if (istVereinskleidung !== undefined && typeof istVereinskleidung !== 'boolean') {
    return json({ fehler: 'Ungültige Vereinskleider-Kennzeichnung.' }, { status: 400 });
  }
  if (
    typeof hatGroessen !== 'boolean' ||
    (beschreibung !== undefined &&
      typeof beschreibung !== 'string')
  ) {
    return json(
      { fehler: 'Ungültige Artikelangaben.' },
      { status: 400 }
    );
  }

  // Optionaler Standardlieferant: fehlendes Feld belässt die bestehende Zuordnung.
  // null oder ein leerer String entfernt die Zuordnung bewusst.
  if (
    lieferantId !== undefined &&
    lieferantId !== null &&
    (typeof lieferantId !== 'string' ||
      (lieferantId.trim() !== '' && !ObjectId.isValid(lieferantId.trim())))
  ) {
    return json(
      { fehler: 'Ungültige Lieferanten-ID.' },
      { status: 400 }
    );
  }

  let gesamtmenge = 0;
  let gepruefteVarianten: Variante[] = [];

  if (hatGroessen) {
    if (
      !Array.isArray(varianten) ||
      varianten.length === 0
    ) {
      return json(
        { fehler: 'Bitte Grössenvarianten angeben.' },
        { status: 400 }
      );
    }

    for (const variante of varianten) {
      if (
        !variante ||
        typeof variante.groesseId !== 'string' ||
        !ObjectId.isValid(variante.groesseId) ||
        typeof variante.menge !== 'number' ||
        !Number.isSafeInteger(variante.menge) ||
        variante.menge < 0 ||
        (variante.einzelwert !== null && (typeof variante.einzelwert !== 'number' || !Number.isFinite(variante.einzelwert) || variante.einzelwert < 0)) ||
        typeof variante.mindestbestand !== 'number' || !Number.isSafeInteger(variante.mindestbestand) || variante.mindestbestand < 0
      ) {
        return json(
          {
            fehler:
              'Ungültige Grössenbestände oder Einzelwerte.'
          },
          { status: 400 }
        );
      }
    }

    gepruefteVarianten = varianten.map(({ groesseId, menge, einzelwert, mindestbestand }: Variante) => ({
      groesseId: new ObjectId(groesseId).toHexString(), menge, einzelwert, mindestbestand
    }));

    const ids = gepruefteVarianten.map(
      (v) => v.groesseId
    );

    if (new Set(ids).size !== ids.length) {
      return json(
        { fehler: 'Eine Grösse wurde mehrfach angegeben.' },
        { status: 400 }
      );
    }

    gesamtmenge = gepruefteVarianten.reduce(
      (summe, v) => summe + v.menge,
      0
    );
  } else {
    if (
      typeof menge !== 'number' ||
      !Number.isSafeInteger(menge) ||
      menge < 0
    ) {
      return json(
        { fehler: 'Ungültige Menge.' },
        { status: 400 }
      );
    }

    gesamtmenge = menge;
  }

  if (!Number.isSafeInteger(gesamtmenge)) return json({ fehler: 'Ungültige Gesamtmenge.' }, { status: 400 });
  try {
    const objektId = new ObjectId(artikelId);

    // Artikel muss zum angemeldeten Verein gehören
    const bestehenderArtikel = await db
      .collection('artikel')
      .findOne({
        _id: objektId,
        vereinId
      });

    if (!bestehenderArtikel) {
      return json(
        { fehler: 'Artikel nicht gefunden.' },
        { status: 404 }
      );
    }

    // Wechsel zwischen Artikel mit/ohne Grössen
    // weiterhin nicht erlauben
    if (
      bestehenderArtikel.hatGroessen !== hatGroessen
    ) {
      return json(
        {
          fehler:
            'Der Grössentyp eines bestehenden Artikels kann nicht geändert werden.'
        },
        { status: 400 }
      );
    }

    // Kategorie und Lagerort müssen
    // zum gleichen Verein gehören
    const [kategorie, lagerort] = await Promise.all([
      db.collection('kategorien').findOne({
        _id: new ObjectId(kategorieId),
        vereinId
      }),
      db.collection('lagerorte').findOne({
        _id: new ObjectId(lagerortId),
        vereinId
      })
    ]);

    if (!kategorie || !lagerort) {
      return json(
        {
          fehler:
            'Kategorie oder Lagerort existiert nicht in deinem Verein.'
        },
        { status: 400 }
      );
    }

    // Zugewiesener Lieferant muss zum angemeldeten Verein gehören.
    const lieferantIdNeu =
      typeof lieferantId === 'string' ? lieferantId.trim() : lieferantId;

    if (lieferantIdNeu) {
      const lieferant = await db.collection('lieferanten').findOne({
        _id: new ObjectId(lieferantIdNeu),
        vereinId
      });

      if (!lieferant) {
        return json(
          { fehler: 'Lieferant existiert nicht in deinem Verein.' },
          { status: 400 }
        );
      }
    }

    // Grössen müssen ebenfalls zum Verein gehören
    if (hatGroessen) {
      const groessenIds = gepruefteVarianten.map(
        (v) => new ObjectId(v.groesseId)
      );

      const anzahlGroessen = await db
        .collection('groessen')
        .countDocuments({
          _id: { $in: groessenIds },
          vereinId
        });

      if (anzahlGroessen !== groessenIds.length) {
        return json(
          {
            fehler:
              'Mindestens eine Grösse existiert nicht in deinem Verein.'
          },
          { status: 400 }
        );
      }
    }

    // Bestehende Varianten vor der Änderung prüfen.
    // Nicht ausgewählte Grössen bleiben als inaktive Datensätze erhalten.
    let bisherigeVarianten: Document[] = [];
    if (hatGroessen) {
      const bestehendeVarianten = await db
        .collection('artikelvarianten')
        .find({ artikelId, vereinId })
        .toArray();

      bisherigeVarianten = bestehendeVarianten;
      const ausgewaehlteIds = new Set(
        gepruefteVarianten.map((v) => v.groesseId)
      );

      const nichtAusgewaehlteMitBestand = bestehendeVarianten.filter(
        (v) => !ausgewaehlteIds.has(v.groesseId) && v.menge > 0
      );

      if (nichtAusgewaehlteMitBestand.length > 0) {
        return json(
          {
            fehler:
              'Eine nicht ausgewählte Grösse hat noch Lagerbestand. Bitte zuerst den Bestand auf 0 setzen.'
          },
          { status: 409 }
        );
      }
    }

    // Ältere Clients ohne Snapshot werden zumindest gegen Änderungen während dieses Requests geschützt.
    // Bei Transaktionswiederholungen bleibt der ursprüngliche Vergleichswert unverändert.
    const erwarteterSnapshot = bestandSnapshot ?? artikelBestandsSnapshot(vereinId, artikelId, bestehenderArtikel, bisherigeVarianten);
    let neuerSnapshot = '';

    // Artikel und Varianten atomar speichern.
    // Bestehende Grössen mit Bestand 0 werden nur deaktiviert, nicht gelöscht.
    const session = client.startSession();

    try {
      await session.withTransaction(async () => {
        const vorher = await db.collection('artikel').findOne({ _id: objektId, vereinId }, { session });
        if (!vorher) throw new Error('Artikel nicht gefunden.');
        const alteVarianten = hatGroessen
          ? await db.collection('artikelvarianten').find({ artikelId, vereinId }, { session }).toArray()
          : [];
        if (artikelBestandsSnapshot(vereinId, artikelId, vorher, alteVarianten) !== erwarteterSnapshot) {
          throw new ArtikelBestandskonflikt(bestandskonflikt);
        }
        const alterArtikelbestand = gespeicherterBestand(vorher.menge);
        if (alterArtikelbestand === null) throw new ArtikelBestandskonflikt(bestandskonflikt);
        const alteMengen = new Map<string, number>();
        for (const v of alteVarianten) {
          const alt = gespeicherterBestand(v.menge);
          const id = v.groesseId;
          if (alt === null || typeof id !== 'string' || !ObjectId.isValid(id) || new ObjectId(id).toHexString() !== id || alteMengen.has(id)) throw new ArtikelBestandskonflikt(bestandskonflikt);
          alteMengen.set(id, alt);
        }
        // Die Referenzen und Reservierungen im selben Snapshot wie die nachfolgende
        // Änderung lesen. Bestellungen, Ausleihen und Wareneingänge schreiben ebenfalls den Artikel.
        const neueMengen = new Map(gepruefteVarianten.map(v => [v.groesseId, v.menge]));
        const entfernteGroessen = alteVarianten
          .filter(v => v.aktiv !== false && !neueMengen.has(String(v.groesseId)))
          .map(v => String(v.groesseId).toLowerCase());
        if (entfernteGroessen.length > 0) {
          const referenz = new RegExp('^' + artikelId + '$', 'i');
          const groessen = entfernteGroessen.map(id => new RegExp('^' + new ObjectId(id).toHexString() + '$', 'i'));
          const ausleihen = await db.collection('ausleihen').find({
            vereinId, artikelId: referenz, groesseId: { $in: groessen }
          }, { session, projection: { menge: 1, 'rueckgaben.menge': 1 } }).toArray();
          if (ausleihen.some(a => offeneOderInkonsistenteAusleihe(a))) {
            throw new ArtikelBestandskonflikt('Eine nicht ausgewählte Grösse ist noch ausgeliehen oder hat inkonsistente Rückgabemengen.');
          }
          const bestellungen = await db.collection('vereinskleider_verkaeufe').find({
            vereinId, positionen: { $elemMatch: { artikelId: referenz, groesseId: { $in: groessen } } }
          }, { session, projection: { 'positionen.artikelId': 1, 'positionen.groesseId': 1,
            'positionen.verkaufsart': 1, 'positionen.menge': 1, 'positionen.uebergebenMenge': 1, 'positionen.reserviertMenge': 1 } }).toArray();
          const entfernt = new Set(entfernteGroessen);
          if (bestellungen.some(v => !Array.isArray(v.positionen) || v.positionen.some(p =>
            p && typeof p.artikelId === 'string' && p.artikelId.toLowerCase() === artikelId &&
            typeof p.groesseId === 'string' && entfernt.has(p.groesseId.toLowerCase()) &&
            offeneOderInkonsistenteKundenposition(p)
          ))) throw new ArtikelBestandskonflikt('Eine nicht ausgewählte Grösse ist Bestandteil einer offenen oder inkonsistenten Kundenbestellung.');
          const lieferantenbestellung = await db.collection('vereinskleider_sammelbestellungen').findOne({
            vereinId, status: { $in: ['entwurf', 'bestellt'] },
            positionen: { $elemMatch: { artikelId: referenz, groesseId: { $in: groessen } } }
          }, { session, projection: { _id: 1 } });
          if (lieferantenbestellung) throw new ArtikelBestandskonflikt('Eine nicht ausgewählte Grösse ist Bestandteil einer offenen Lieferantenbestellung.');
        }

        const reduzierteBestandsmengen = (hatGroessen ? gepruefteVarianten : [{ groesseId: null, menge: gesamtmenge }])
          .filter(v => v.menge < (v.groesseId === null ? alterArtikelbestand : alteMengen.get(v.groesseId) ?? 0));
        if (reduzierteBestandsmengen.length > 0) {
          const reservierungen = await ladeKleiderreservierungen(vereinId, session,
            new Set(reduzierteBestandsmengen.map(v => reservierungsschluessel(artikelId, v.groesseId))));
          if (reduzierteBestandsmengen.some(v => v.menge < (reservierungen.get(reservierungsschluessel(artikelId, v.groesseId)) ?? 0))) {
            throw new ArtikelBestandskonflikt('Der neue Lagerbestand unterschreitet bereits reservierte Kundenbestellungen.');
          }
        }
        const jetzt = new Date();
        const aktualisierung = await db
          .collection('artikel')
          .updateOne(
            { _id: objektId, vereinId },
            {
              $set: {
                name: name.trim(),
                kategorieId: new ObjectId(kategorieId).toHexString(),
                ...(istVereinskleidung !== undefined ? { istVereinskleidung } : {}),
                lagerortId: new ObjectId(lagerortId).toHexString(),
                // Bei älteren Clients ohne Feld bleibt die Zuordnung unverändert.
                ...(lieferantId !== undefined
                  ? { lieferantId: lieferantIdNeu ? new ObjectId(lieferantIdNeu).toHexString() : null }
                  : {}),
                menge: gesamtmenge,
                mindestbestand: hatGroessen ? 0 : mindestbestand,
                einzelwert: hatGroessen ? 0 : einzelwert,
                beschreibung: (beschreibung ?? '').trim(),
                aktualisiertAm: jetzt
              }
            },
            { session }
          );

        if (aktualisierung.matchedCount !== 1) {
          throw new Error('Artikel nicht gefunden.');
        }

        if (hatGroessen) {
          const ausgewaehlteIds = gepruefteVarianten.map(
            (v) => v.groesseId
          );

          const offeneInventuren = await db.collection('inventuren')
            .find({ vereinId, status: 'offen' }, { session }).toArray();
          if (offeneInventuren.length > 0) {
            const gesperrtePosition = await db.collection('inventurpositionen').findOne({
              vereinId,
              artikelId,
              inventurId: { $in: offeneInventuren.map(i => i._id.toString()) },
              groesseId: { $ne: null, $nin: ausgewaehlteIds }
            }, { session });
            if (gesperrtePosition) {
              throw new InventurVariantensperre('Diese Artikelgrösse ist Bestandteil einer offenen Inventur und kann erst nach deren Abschluss, Stornierung oder zulässiger Löschung entfernt werden.');
            }
          }

          // Zur Sicherheit nochmals innerhalb der Transaktion prüfen.
          const nichtAusgewaehlteMitBestand = await db
            .collection('artikelvarianten')
            .find({
              artikelId,
              vereinId,
              groesseId: { $nin: ausgewaehlteIds },
              menge: { $gt: 0 }
            }, { session })
            .toArray();

          if (nichtAusgewaehlteMitBestand.length > 0) {
            throw new Error(
              'Nicht ausgewählte Grössen haben noch Bestand.'
            );
          }

          await db.collection('artikelvarianten').updateMany(
            {
              artikelId,
              vereinId,
              groesseId: { $nin: ausgewaehlteIds }
            },
            { $set: { aktiv: false } },
            { session }
          );

          for (const variante of gepruefteVarianten) {
            await db.collection('artikelvarianten').updateOne(
              {
                artikelId,
                groesseId: variante.groesseId,
                vereinId
              },
              {
                $set: {
                  menge: variante.menge,
                  mindestbestand: variante.mindestbestand,
                  einzelwert: variante.einzelwert,
                  aktiv: true
                },
                $setOnInsert: {
                  artikelId,
                  groesseId: variante.groesseId,
                  vereinId
                }
              },
              { upsert: true, session }
            );
          }
        }
        for (const v of hatGroessen ? gepruefteVarianten : [{ groesseId: null, menge: gesamtmenge }]) {
          const alt = v.groesseId === null ? alterArtikelbestand : (alteMengen.get(v.groesseId) ?? 0);
          const delta = v.menge - alt;
          if (delta === 0) continue;
          await protokolliereLagerbewegung({
            vereinId, artikelId, groesseId: v.groesseId, art: 'korrektur',
            mengeDelta: delta, benutzerId: locals.benutzer!.id,
            referenzId: artikelId, referenzTyp: 'artikel'
          }, session);
        }

        const neueVarianten = hatGroessen ? [
          ...alteVarianten.filter(v => !gepruefteVarianten.some(n => n.groesseId === v.groesseId))
            .map(v => ({ ...v, aktiv: false })),
          ...gepruefteVarianten.map(v => ({ ...v, aktiv: true }))
        ] : [];
        neuerSnapshot = artikelBestandsSnapshot(vereinId, artikelId, {
          ...vorher, menge: gesamtmenge, aktualisiertAm: jetzt,
          ...(istVereinskleidung !== undefined ? { istVereinskleidung } : {})
        }, neueVarianten);
      });
    } finally {
      await session.endSession();
    }

    return json({
      erfolg: true,
      artikelId,
      gesamtmenge,
      bestandSnapshot: neuerSnapshot
    });
  } catch (error) {
    if (error instanceof InventurVariantensperre || error instanceof ArtikelBestandskonflikt || error instanceof Reservierungsfehler) {
      return json({ fehler: error.message }, { status: 409 });
    }
    console.error('Fehler beim Aktualisieren:', error instanceof Error ? error.name : 'Unbekannter Fehler');

    return json(
      {
        fehler: 'Artikel konnte nicht aktualisiert werden.'
      },
      { status: 500 }
    );
  }
};

// ========================================
// DELETE: Inventarartikel löschen
// ========================================

export const DELETE: RequestHandler = async ({
  params,
  locals
}) => {
  const berechtigungsfehler = pruefeBerechtigung(
    locals.benutzer,
    'inventar:loeschen'
  );

  if (berechtigungsfehler) {
    return berechtigungsfehler;
  }

  const vereinId = locals.benutzer!.vereinId;
  const artikelId = params.id.toLowerCase();

  if (!ObjectId.isValid(artikelId)) {
    return json(
      { fehler: 'Ungültige Artikel-ID.' },
      { status: 400 }
    );
  }

  try {
    const objektId = new ObjectId(artikelId);

    // Nur Artikel des eigenen Vereins finden
    const artikel = await db
      .collection('artikel')
      .findOne({
        _id: objektId,
        vereinId
      });

    if (!artikel) {
      return json(
        {
          fehler: 'Inventarartikel nicht gefunden.'
        },
        { status: 404 }
      );
    }

    // Alle Referenzprüfungen müssen bei jeder Transaktionswiederholung neu erfolgen.
    // Die Anlegepfade, die den Artikel in derselben Transaktion schreiben,
    // konkurrieren mit der Löschung auf dem Artikel selbst.
    const session = client.startSession();
    const referenz = new RegExp('^' + artikelId + '$', 'i');

    try {
      await session.withTransaction(async () => {
        // Historische Referenzen können noch Grossbuchstaben enthalten.
        const ausleihe = await db.collection('ausleihen').findOne({ artikelId: referenz, vereinId }, { session, projection: { _id: 1 } });
        const meldung = await db.collection('schadensmeldungen').findOne({ artikelId: referenz, vereinId }, { session, projection: { _id: 1 } });
        if (ausleihe || meldung) {
          throw new Artikelloeschkonflikt('Dieser Artikel kann nicht gelöscht werden, weil bereits Ausleihen oder Schadensmeldungen vorhanden sind.');
        }

        const verwendung = await db.collection('vereinskleider_verkaeufe').findOne({
          vereinId, 'positionen.artikelId': referenz
        }, { session, projection: { _id: 1 } });
        if (verwendung) {
          throw new Artikelloeschkonflikt('Dieser Artikel ist mit einer Vereinskleiderbestellung oder einem Verkauf verknüpft und kann nicht gelöscht werden.');
        }

        const aktuell = await db.collection('artikel').findOne({ _id: objektId, vereinId }, { session });
        if (!aktuell) throw new Artikelloeschkonflikt('Der Artikel wurde zwischenzeitlich gelöscht.');

        const inventurposition = await db.collection('inventurpositionen').findOne({ vereinId, artikelId: referenz }, { session, projection: { _id: 1 } });
        if (inventurposition) {
          throw new Artikelloeschkonflikt('Dieser Artikel ist mit einer Inventur verknüpft und kann nicht gelöscht werden. Bitte archiviere ihn stattdessen.');
        }
        const lieferantenbestellung = await db.collection('vereinskleider_sammelbestellungen').findOne({
          vereinId, 'positionen.artikelId': referenz
        }, { session, projection: { _id: 1 } });
        if (lieferantenbestellung) {
          throw new Artikelloeschkonflikt('Dieser Artikel ist mit einer Lieferantenbestellung verknüpft und kann nicht gelöscht werden. Bitte archiviere ihn stattdessen.');
        }

        const varianten = aktuell.hatGroessen
          ? await db.collection('artikelvarianten').find({ artikelId, vereinId }, { session }).toArray()
          : [];
        const positionen: { groesseId: string | null; menge: number }[] = [];
        const artikelbestand = gespeicherterBestand(aktuell.menge);
        if (artikelbestand === null) throw new Artikelloeschkonflikt('Der gespeicherte Artikelbestand ist ungültig.');
        if (aktuell.hatGroessen) {
          const groessenIds = new Set<string>();
          for (const v of varianten) {
            const menge = gespeicherterBestand(v.menge);
            if (menge === null || typeof v.groesseId !== 'string' || !ObjectId.isValid(v.groesseId)) {
              throw new Artikelloeschkonflikt('Ein gespeicherter Grössenbestand ist ungültig.');
            }
            const groesseId = new ObjectId(v.groesseId).toHexString();
            if (groessenIds.has(groesseId)) throw new Artikelloeschkonflikt('Eine gespeicherte Grösse ist mehrfach vorhanden.');
            groessenIds.add(groesseId);
            positionen.push({ groesseId, menge });
          }
        } else {
          positionen.push({ groesseId: null, menge: artikelbestand });
        }
        for (const position of positionen) {
          if (position.menge === 0) continue;
          await protokolliereLagerbewegung({
            vereinId, artikelId, groesseId: position.groesseId,
            art: 'korrektur', mengeDelta: -position.menge,
            benutzerId: locals.benutzer!.id, referenzId: artikelId,
            referenzTyp: 'artikel-loeschung'
          }, session);
        }
        await db
          .collection('artikelvarianten')
          .deleteMany(
            {
              artikelId,
              vereinId
            },
            { session }
          );

        const ergebnis = await db
          .collection('artikel')
          .deleteOne(
            {
              _id: objektId,
              vereinId
            },
            { session }
          );

        if (ergebnis.deletedCount !== 1) {
          throw new Error(
            'Artikel konnte nicht gelöscht werden.'
          );
        }
      });
    } finally {
      await session.endSession();
    }

    return json({
      erfolg: true,
      meldung: 'Inventarartikel wurde gelöscht.'
    });
  } catch (error) {
    if (error instanceof Artikelloeschkonflikt) return json({ fehler: error.message }, { status: 409 });
    console.error('Fehler beim Löschen:', error instanceof Error ? error.name : 'Unbekannter Fehler');

    return json(
      {
        fehler:
          'Inventarartikel konnte nicht gelöscht werden.'
      },
      { status: 500 }
    );
  }
};
