import { ladeKleiderreservierungen, reservierungsschluessel, Reservierungsfehler } from '../../../lib/server/kleiderreservierungen';
import { sichererBestandsfilter } from '../../../lib/server/lagerbestand';

import { json } from '@sveltejs/kit';
import { ObjectId } from 'mongodb';
import { db, client } from '../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../lib/server/berechtigungen';
import type { RequestHandler } from './$types';
import { protokolliereLagerbewegung } from '../../../lib/server/lagerbewegungen';

class Ausleihfehler extends Error {}

// ========================================
// GET: Materialausleihen des Vereins laden
// ========================================

export const GET: RequestHandler = async ({ locals }) => {
  // Berechtigung zum Anzeigen der Ausleihen prüfen
  const berechtigungsfehler = pruefeBerechtigung(
    locals.benutzer,
    'ausleihen:lesen'
  );

  if (berechtigungsfehler) {
    return berechtigungsfehler;
  }

  const vereinId = locals.benutzer!.vereinId;

  try {
    const ausleihen = await db
      .collection('ausleihen')
      .find({ vereinId }, { projection: { artikelId: 1, groesseId: 1, vereinId: 1, person: 1,
        menge: 1, ausleihdatum: 1, rueckgabedatum: 1, bemerkung: 1, status: 1, zurueckgegeben: 1, erstelltAm: 1 } })
      .sort({ erstelltAm: -1 })
      .toArray();

    const ids = (feld: 'artikelId' | 'groesseId') => [...new Set(ausleihen.map(a => a[feld]).filter((id): id is string => typeof id === 'string' && ObjectId.isValid(id)))].map(id => new ObjectId(id));
    const artikelIds = ids('artikelId');
    const groessenIds = ids('groesseId');
    const [artikel, groessen] = await Promise.all([
      artikelIds.length ? db.collection('artikel').find({ vereinId, _id: { $in: artikelIds } }).project({ name: 1 }).toArray() : [],
      groessenIds.length ? db.collection('groessen').find({ vereinId, _id: { $in: groessenIds } }).project({ bezeichnung: 1 }).toArray() : []
    ]);
    const artikelNamen = new Map(artikel.map(a => [a._id.toString(), a.name]));
    const groessenNamen = new Map(groessen.map(g => [g._id.toString(), g.bezeichnung]));
    return json(ausleihen.map(a => ({
      _id: a._id.toString(), vereinId: a.vereinId, artikelId: a.artikelId,
      groesseId: a.groesseId, person: a.person, menge: a.menge,
      ausleihdatum: a.ausleihdatum, rueckgabedatum: a.rueckgabedatum,
      bemerkung: a.bemerkung, status: a.status, zurueckgegeben: a.zurueckgegeben,
      erstelltAm: a.erstelltAm,
      artikelName: artikelNamen.get(a.artikelId) ?? null,
      groesseName: groessenNamen.get(a.groesseId) ?? null
    })), { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Ausleihen laden:', error instanceof Error ? error.name : 'Unbekannter Fehler');

    return json(
      {
        fehler: 'Ausleihen konnten nicht geladen werden.'
      },
      { status: 500 }
    );
  }
};

// ========================================
// POST: Neue Materialausleihe erfassen
// ========================================

export const POST: RequestHandler = async ({
  request,
  locals
}) => {
  // Berechtigung zur Verwaltung der Ausleihen prüfen
  const berechtigungsfehler = pruefeBerechtigung(
    locals.benutzer,
    'ausleihen:erfassen'
  );

  if (berechtigungsfehler) {
    return berechtigungsfehler;
  }

  const vereinId = locals.benutzer!.vereinId;

  const daten = await request.json().catch(() => null);

  if (
    !daten ||
    typeof daten !== 'object' ||
    Array.isArray(daten)
  ) {
    return json(
      { fehler: 'Ungültige Ausleihdaten.' },
      { status: 400 }
    );
  }

  const {
    artikelId: artikelIdEingabe,
    groesseId: groesseIdEingabe,
    person,
    menge,
    ausleihdatum,
    rueckgabedatum,
    bemerkung
  } = daten;

  // ========================================
  // Eingaben überprüfen
  // ========================================

  if (
    typeof artikelIdEingabe !== 'string' ||
    !ObjectId.isValid(artikelIdEingabe)
  ) {
    return json(
      { fehler: 'Ungültiger Artikel.' },
      { status: 400 }
    );
  }

  const artikelId = new ObjectId(artikelIdEingabe).toHexString();
  const groesseId = typeof groesseIdEingabe === 'string' && ObjectId.isValid(groesseIdEingabe)
    ? new ObjectId(groesseIdEingabe).toHexString() : groesseIdEingabe;

  if (
    typeof person !== 'string' ||
    !person.trim()
  ) {
    return json(
      {
        fehler: 'Bitte eine ausleihende Person angeben.'
      },
      { status: 400 }
    );
  }

  if (
    typeof menge !== 'number' ||
    !Number.isSafeInteger(menge) ||
    menge <= 0
  ) {
    return json(
      {
        fehler:
          'Die Ausleihmenge muss grösser als 0 sein.'
      },
      { status: 400 }
    );
  }

  const istDatum = (wert: unknown): wert is string =>
    typeof wert === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(wert) &&
    !Number.isNaN(Date.parse(wert)) &&
    new Date(wert).toISOString().slice(0, 10) === wert;

  if (
    !istDatum(ausleihdatum) ||
    !istDatum(rueckgabedatum) ||
    rueckgabedatum < ausleihdatum
  ) {
    return json(
      {
        fehler:
          'Bitte gültige Ausleih- und Rückgabedaten angeben.'
      },
      { status: 400 }
    );
  }

  if (
    bemerkung !== undefined &&
    typeof bemerkung !== 'string'
  ) {
    return json(
      { fehler: 'Ungültige Bemerkung.' },
      { status: 400 }
    );
  }

  // ========================================
  // Ausleihe als Transaktion speichern
  // ========================================

  try {
    const session = client.startSession();

    try {
      let neueAusleiheId = '';

      await session.withTransaction(async () => {
        // Artikel muss zum Verein gehören
        const artikel = await db
          .collection('artikel')
          .findOne(
            {
              _id: new ObjectId(artikelId),
              vereinId
            },
            { session }
          );

        if (!artikel) {
          throw new Ausleihfehler(
            'Artikel nicht gefunden oder nicht verfügbar.'
          );
        }

        if (artikel.archiviert === true) {
          throw new Ausleihfehler('Dieser Artikel ist archiviert und kann nicht ausgeliehen werden.');
        }

        const hatGroessen =
          artikel.hatGroessen === true;

        // Grössenangaben überprüfen
        if (
          hatGroessen &&
          (
            typeof groesseId !== 'string' ||
            !ObjectId.isValid(groesseId)
          )
        ) {
          throw new Ausleihfehler(
            'Bitte eine gültige Grösse auswählen.'
          );
        }

        if (!hatGroessen && groesseId) {
          throw new Ausleihfehler(
            'Dieser Artikel hat keine Grössen.'
          );
        }

        // ========================================
        // Bestand des Vereins reduzieren
        // ========================================

        let reserviert = 0;
        if (artikel.istVereinskleidung === true) {
          const key = reservierungsschluessel(artikelId, hatGroessen ? groesseId : null);
          const reservierungen = await ladeKleiderreservierungen(vereinId, session, new Set([key]));
          reserviert = reservierungen.get(key) ?? 0;
        }
        if (!Number.isSafeInteger(menge + reserviert)) throw new Ausleihfehler('Nicht genügend freier Bestand für diese Ausleihe vorhanden.');

        const bestandFilter = hatGroessen
          ? {
              artikelId,
              groesseId,
              vereinId,
              aktiv: { $ne: false }
            }
          : {
              _id: new ObjectId(artikelId),
              vereinId
            };

        const bestandCollection = hatGroessen
          ? db.collection('artikelvarianten')
          : db.collection('artikel');

        const aktualisierung =
          await bestandCollection.updateOne(
            {
              ...bestandFilter,
              ...sichererBestandsfilter(menge + reserviert)
            },
            {
              $inc: { menge: -menge }
            },
            { session }
          );

        if (aktualisierung.modifiedCount !== 1) {
          throw new Ausleihfehler(
            'Nicht genügend Bestand für diese Ausleihe vorhanden.'
          );
        }

        // Gesamtbestand synchronisieren
        if (hatGroessen) {
          const gesamtAktualisierung = await db
            .collection('artikel')
            .updateOne(
              {
                _id: new ObjectId(artikelId),
                vereinId,
                ...sichererBestandsfilter(menge)
              },
              {
                $inc: { menge: -menge }
              },
              { session }
            );

          if (
            gesamtAktualisierung.modifiedCount !== 1
          ) {
            throw new Ausleihfehler(
              'Gesamtbestand konnte nicht aktualisiert werden.'
            );
          }
        }

        // ========================================
        // Ausleihe mit Vereins-ID speichern
        // ========================================

        const ergebnis = await db
          .collection('ausleihen')
          .insertOne(
            {
              vereinId,
              artikelId,
              groesseId: hatGroessen
                ? groesseId
                : null,
              person: person.trim(),
              menge,
              ausleihdatum,
              rueckgabedatum,
              bemerkung: (bemerkung ?? '').trim(),
              status: 'offen',
              zurueckgegeben: 0,
              erstelltAm: new Date()
            },
            { session }
          );

        neueAusleiheId =
          ergebnis.insertedId.toString();
        await protokolliereLagerbewegung({ vereinId, artikelId, groesseId: hatGroessen ? groesseId : null, art: 'ausleihe', mengeDelta: -menge, benutzerId: locals.benutzer!.id, referenzId: neueAusleiheId, referenzTyp: 'ausleihe' }, session);
      });

      return json(
        {
          erfolg: true,
          ausleiheId: neueAusleiheId,
          meldung:
            'Materialausleihe erfolgreich erfasst.'
        },
        { status: 201 }
      );
    } finally {
      await session.endSession();
    }
  } catch (error) {
    if (error instanceof Ausleihfehler || error instanceof Reservierungsfehler) return json({ fehler: error.message }, { status: 400 });
    console.error('Ausleihe erfassen:', error instanceof Error ? error.name : 'Unbekannter Fehler');
    return json({ fehler: 'Ausleihe konnte nicht gespeichert werden.' }, { status: 500 });
  }
};
