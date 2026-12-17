import { sichererBestandsfilter } from '../../../../../lib/server/lagerbestand';

import { json } from '@sveltejs/kit';
import { ObjectId } from 'mongodb';
import { db, client } from '../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../lib/server/berechtigungen';
import type { RequestHandler } from './$types';
import { protokolliereLagerbewegung } from '../../../../../lib/server/lagerbewegungen';

class Rueckgabefehler extends Error {}

// ========================================
// POST: Materialrückgabe erfassen
// ========================================

export const POST: RequestHandler = async ({
  params,
  request,
  locals
}) => {
  // Berechtigung zur Verwaltung der Ausleihen prüfen
  const berechtigungsfehler = pruefeBerechtigung(
    locals.benutzer,
    'ausleihen:rueckgabe'
  );

  if (berechtigungsfehler) {
    return berechtigungsfehler;
  }

  const vereinId = locals.benutzer!.vereinId;
  const ausleiheId = params.id;

  if (!ausleiheId || !ObjectId.isValid(ausleiheId)) {
    return json(
      { fehler: 'Ungültige Ausleihe-ID.' },
      { status: 400 }
    );
  }

  // ========================================
  // Rückgabemenge prüfen
  // ========================================

  const daten = await request.json().catch(() => null);
  const menge = daten?.menge;

  if (
    typeof menge !== 'number' ||
    !Number.isSafeInteger(menge) ||
    menge <= 0
  ) {
    return json(
      {
        fehler: 'Bitte eine gültige Rückgabemenge angeben.'
      },
      { status: 400 }
    );
  }

  // ========================================
  // Rückgabe als Transaktion speichern
  // ========================================

  try {
    const session = client.startSession();
    try {
      let rueckgabeErgebnis = {
        erfolg: false,
        status: '',
        zurueckgegeben: 0,
        offen: 0
      };

      await session.withTransaction(async () => {
        const ausleihenCollection = db.collection<{
          _id: ObjectId;
          vereinId: string;
          artikelId: string;
          groesseId: string | null;
          person: string;
          menge: number;
          ausleihdatum: string;
          rueckgabedatum: string;
          bemerkung: string;
          status: string;
          zurueckgegeben: number;
          rueckgaben?: {
            menge: number;
            datum: Date;
          }[];
          letzteRueckgabeAm?: Date;
          abgeschlossenAm?: Date;
        }>('ausleihen');

        // ========================================
        // Ausleihe des eigenen Vereins laden
        // ========================================

        const ausleihe = await ausleihenCollection.findOne(
          {
            _id: new ObjectId(ausleiheId),
            vereinId
          },
          { session }
        );

        if (!ausleihe) {
          throw new Rueckgabefehler(
            'Ausleihe wurde nicht gefunden.'
          );
        }

        if (typeof ausleihe.artikelId !== 'string' || !ObjectId.isValid(ausleihe.artikelId) ||
            (ausleihe.groesseId != null && (typeof ausleihe.groesseId !== 'string' || !ObjectId.isValid(ausleihe.groesseId)))) {
          throw new Rueckgabefehler('Gespeicherte Artikel- oder Grössenreferenz ist ungültig.');
        }
        const artikelId = new ObjectId(ausleihe.artikelId).toHexString();
        const groesseId = ausleihe.groesseId == null ? null : new ObjectId(ausleihe.groesseId).toHexString();
        const bereitsZurueckgegeben =
          ausleihe.zurueckgegeben ?? 0;

        if (!Number.isSafeInteger(ausleihe.menge) || ausleihe.menge <= 0 ||
            !Number.isSafeInteger(bereitsZurueckgegeben) || bereitsZurueckgegeben < 0 ||
            bereitsZurueckgegeben > ausleihe.menge) {
          throw new Rueckgabefehler('Gespeicherte Ausleihmenge ist inkonsistent.');
        }
        const nochOffen =
          ausleihe.menge - bereitsZurueckgegeben;

        if (
          ausleihe.status === 'abgeschlossen' ||
          nochOffen <= 0
        ) {
          throw new Rueckgabefehler(
            'Diese Ausleihe ist bereits abgeschlossen.'
          );
        }

        if (menge > nochOffen) {
          throw new Rueckgabefehler(
            `Es können maximal ${nochOffen} Stück zurückgegeben werden.`
          );
        }

        const neuerRueckgabestand =
          bereitsZurueckgegeben + menge;

        const neuerStatus =
          neuerRueckgabestand === ausleihe.menge
            ? 'abgeschlossen'
            : 'teilweise';

        const jetzt = new Date();

        // ========================================
        // Ausleihe aktualisieren
        // ========================================

        // Die Bedingungen verhindern doppelte
        // Rückbuchungen bei gleichzeitigen Anfragen.
        const aktualisierung =
          await ausleihenCollection.updateOne(
            {
              _id: new ObjectId(ausleiheId),
              vereinId,
              zurueckgegeben: ausleihe.zurueckgegeben === undefined ? { $exists: false } : ausleihe.zurueckgegeben,
              status: ausleihe.status
            },
            {
              $set: {
                zurueckgegeben: neuerRueckgabestand,
                status: neuerStatus,
                letzteRueckgabeAm: jetzt,
                ...(neuerStatus === 'abgeschlossen'
                  ? { abgeschlossenAm: jetzt }
                  : {})
              },
              $push: {
                rueckgaben: {
                  menge,
                  datum: jetzt
                }
              }
            },
            { session }
          );

        if (aktualisierung.modifiedCount !== 1) {
          throw new Rueckgabefehler(
            'Die Ausleihe wurde zwischenzeitlich verändert. Bitte erneut versuchen.'
          );
        }

        // ========================================
        // Lagerbestand des Vereins erhöhen
        // ========================================

        if (groesseId) {
          // Bestand der Grössenvariante erhöhen
          const variante = await db
            .collection('artikelvarianten')
            .updateOne(
              {
                artikelId,
                groesseId,
                vereinId,
                ...sichererBestandsfilter(0, Number.MAX_SAFE_INTEGER - menge)
              },
              {
                $inc: { menge }
              },
              { session }
            );

          if (variante.modifiedCount !== 1) {
            throw new Rueckgabefehler(
              'Artikelgrösse wurde nicht gefunden.'
            );
          }

          // Gesamtbestand des Artikels erhöhen
          const artikel = await db
            .collection('artikel')
            .updateOne(
              {
                _id: new ObjectId(artikelId),
                vereinId,
                ...sichererBestandsfilter(0, Number.MAX_SAFE_INTEGER - menge)
              },
              {
                $inc: { menge }
              },
              { session }
            );

          if (artikel.modifiedCount !== 1) {
            throw new Rueckgabefehler(
              'Artikel wurde nicht gefunden.'
            );
          }
        } else {
          // Artikel ohne Grössen
          const artikel = await db
            .collection('artikel')
            .updateOne(
              {
                _id: new ObjectId(artikelId),
                vereinId,
                ...sichererBestandsfilter(0, Number.MAX_SAFE_INTEGER - menge)
              },
              {
                $inc: { menge }
              },
              { session }
            );

          if (artikel.modifiedCount !== 1) {
            throw new Rueckgabefehler(
              'Artikel wurde nicht gefunden.'
            );
          }
        }

        await protokolliereLagerbewegung({ vereinId, artikelId, groesseId, art: 'rueckgabe', mengeDelta: menge, benutzerId: locals.benutzer!.id, referenzId: new ObjectId(ausleiheId).toHexString(), referenzTyp: 'ausleihe' }, session);

        // ========================================
        // Ergebnis zurückgeben
        // ========================================

        rueckgabeErgebnis = {
          erfolg: true,
          status: neuerStatus,
          zurueckgegeben: neuerRueckgabestand,
          offen: ausleihe.menge - neuerRueckgabestand
        };
      });

      return json(rueckgabeErgebnis);
    } finally {
      await session.endSession();
    }
  } catch (error) {
    if (error instanceof Rueckgabefehler) return json({ fehler: error.message }, { status: 400 });
    console.error('Materialrückgabe:', error instanceof Error ? error.name : 'Unbekannter Fehler');
    return json({ fehler: 'Materialrückgabe konnte nicht gespeichert werden.' }, { status: 500 });
  }
};
