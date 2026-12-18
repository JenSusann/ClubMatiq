import { sichererBestandsfilter } from '../../../../../lib/server/lagerbestand';
import { json } from '@sveltejs/kit';
import { ObjectId, type AnyBulkWriteOperation, type Document } from 'mongodb';
import { db, client } from '../../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../../lib/server/berechtigungen';
import type { RequestHandler } from './$types';
import { type Lagerbewegung } from '../../../../../lib/server/lagerbewegungen';

import { erstelleAusstellerdaten } from '../../../../../lib/server/vereinseinstellungen';

class Inventurabschlussfehler extends Error {}

export const POST: RequestHandler = async ({ params, locals }) => {
  const berechtigungsfehler = pruefeBerechtigung(
    locals.benutzer,
    'inventur:abschliessen'
  );

  if (berechtigungsfehler) return berechtigungsfehler;

  const vereinId = locals.benutzer!.vereinId;
  if (!ObjectId.isValid(params.id)) {
    return json({ fehler: 'Ungültige Inventur-ID.' }, { status: 400 });
  }

  const inventurId = new ObjectId(params.id).toHexString();
  const session = client.startSession();

  try {
    let anzahlKorrekturen = 0;

    await session.withTransaction(async () => {
      anzahlKorrekturen = 0;
      const inventur = await db.collection('inventuren').findOne(
        { _id: new ObjectId(inventurId), vereinId },
        { session }
      );

      if (!inventur) throw new Inventurabschlussfehler('Inventur nicht gefunden.');
      if (inventur.status !== 'offen') {
        throw new Inventurabschlussfehler('Diese Inventur wurde bereits abgeschlossen.');
      }

      const versionVorher = inventur.version === undefined ? 0 : inventur.version;
      if (!Number.isSafeInteger(versionVorher) || versionVorher < 0 || versionVorher >= Number.MAX_SAFE_INTEGER) {
        throw new Inventurabschlussfehler('Ungültige Inventurversion.');
      }
      const gespeichertePositionen = await db.collection('inventurpositionen')
        .find({ inventurId, vereinId }, { session })
        .toArray();

      const positionen = gespeichertePositionen.map(position => ({ ...position }));
      if (positionen.length === 0) {
        throw new Inventurabschlussfehler('Diese Inventur enthält keine Positionen.');
      }

      const offenePositionen = positionen.filter(
        (position) => position.istBestand === null
      );
      if (offenePositionen.length > 0) {
        throw new Inventurabschlussfehler(`Es sind noch ${offenePositionen.length} Positionen nicht gezählt.`);
      }

      // Artikel und Varianten gesammelt innerhalb derselben Transaktion laden.
      for (const position of positionen) {
        if (![position.istBestand, position.sollBestand].every(wert =>
          typeof wert === 'number' && Number.isSafeInteger(wert) && wert >= 0)) {
          throw new Inventurabschlussfehler('Ungültiger Soll- oder Ist-Bestand.');
        }
        if (typeof position.artikelId !== 'string' || !ObjectId.isValid(position.artikelId)) {
          throw new Inventurabschlussfehler(`Ungültige Artikel-ID bei "${position.artikelName}".`);
        }
        if (position.groesseId != null && (typeof position.groesseId !== 'string' || !ObjectId.isValid(position.groesseId))) {
          throw new Inventurabschlussfehler('Ungültige Grösse in der Inventurposition.');
        }
        position.artikelId = new ObjectId(position.artikelId).toHexString();
        position.groesseId = position.groesseId == null ? null : new ObjectId(position.groesseId).toHexString();
      }
      const artikelIds = [...new Set<string>(positionen.map(p => p.artikelId))];
      const artikelListe = await db.collection('artikel').find(
        { _id: { $in: artikelIds.map(id => new ObjectId(id)) }, vereinId },
        { session }
      ).toArray();
      const artikelMap = new Map(artikelListe.map(a => [a._id.toString(), a]));
      const variantenArtikelIds = [...new Set<string>(
        positionen.filter(p => p.groesseId).map(p => p.artikelId)
      )];
      const variantenListe = variantenArtikelIds.length
        ? await db.collection('artikelvarianten').find(
            { artikelId: { $in: variantenArtikelIds }, vereinId }, { session }
          ).toArray()
        : [];
      const variantenMap = new Map<string, (typeof variantenListe)[number]>();
      for (const variante of variantenListe) {
        const key = JSON.stringify([variante.artikelId, variante.groesseId]);
        if (variantenMap.has(key)) {
          throw new Inventurabschlussfehler('Mehrdeutige Artikelgrössenvariante. Bitte Inventur überprüfen.');
        }
        variantenMap.set(key, variante);
      }

      // Vor dem Buchen alle Bestände mit dem Inventur-Snapshot vergleichen.
      for (const position of positionen) {
        const artikel = artikelMap.get(new ObjectId(position.artikelId).toHexString());
        if (!artikel) {
          throw new Inventurabschlussfehler(`Artikel "${position.artikelName}" existiert nicht mehr.`);
        }

        if (position.groesseId) {
          if (!artikel.hatGroessen) {
            throw new Inventurabschlussfehler(
              `Die Grössenverwaltung von "${position.artikelName}" wurde seit Inventurbeginn verändert. Bitte Inventur überprüfen.`
            );
          }

          const variante = variantenMap.get(
            JSON.stringify([position.artikelId, position.groesseId])
          );
          if (!variante) {
            throw new Inventurabschlussfehler(`Eine Grösse von "${position.artikelName}" existiert nicht mehr.`);
          }
          if (variante.aktiv === false) {
            throw new Inventurabschlussfehler(
              `Eine Grösse von "${position.artikelName}" wurde seit Inventurbeginn deaktiviert. ` +
              'Bitte die Grössenverwaltung und Inventur überprüfen, bevor du abschliesst.'
            );
          }
          if (variante.menge !== position.sollBestand) {
            throw new Inventurabschlussfehler(
              `Der Bestand von "${position.artikelName}" hat sich seit Inventurbeginn verändert. Bitte Inventur überprüfen.`
            );
          }
        } else {
          if (artikel.hatGroessen) {
            throw new Inventurabschlussfehler(
              `Die Grössenverwaltung von "${position.artikelName}" wurde seit Inventurbeginn verändert. Bitte Inventur überprüfen.`
            );
          }
          if (artikel.menge !== position.sollBestand) {
            throw new Inventurabschlussfehler(
              `Der Bestand von "${position.artikelName}" hat sich seit Inventurbeginn verändert. Bitte Inventur überprüfen.`
            );
          }
        }
      }

      const artikelWrites: AnyBulkWriteOperation<Document>[] = [];
      const variantenWrites: AnyBulkWriteOperation<Document>[] = [];
      const bewegungen: Omit<Lagerbewegung, 'zeitpunkt'>[] = [];
      const gesehen = new Set<string>();
      for (const position of positionen) {
        const key = JSON.stringify([new ObjectId(position.artikelId).toHexString(), position.groesseId ?? null]);
        if (gesehen.has(key)) throw new Inventurabschlussfehler('Doppelte Inventurposition. Bitte Inventur überprüfen.');
        gesehen.add(key);
        const differenz = position.istBestand - position.sollBestand;
        if (differenz === 0) continue;
        if (!Number.isSafeInteger(differenz)) throw new Inventurabschlussfehler('Ungültige Bestandskorrektur.');
        const artikelId = new ObjectId(position.artikelId);
        if (position.groesseId) {
          variantenWrites.push({ updateOne: {
            filter: { artikelId: position.artikelId, groesseId: position.groesseId,
              vereinId, aktiv: { $ne: false }, menge: position.sollBestand, $expr: sichererBestandsfilter().$expr },
            update: { $inc: { menge: differenz } }
          } });
          artikelWrites.push({ updateOne: {
            filter: { _id: artikelId, vereinId, hatGroessen: true,
              ...sichererBestandsfilter(Math.max(0, -differenz), Number.MAX_SAFE_INTEGER - Math.max(0, differenz)) },
            update: { $inc: { menge: differenz } }
          } });
        } else {
          artikelWrites.push({ updateOne: {
            filter: { _id: artikelId, vereinId, hatGroessen: { $ne: true }, menge: position.sollBestand, $expr: sichererBestandsfilter().$expr },
            update: { $set: { menge: position.istBestand } }
          } });
        }
        bewegungen.push({ vereinId, artikelId: position.artikelId,
          groesseId: position.groesseId ?? null, art: 'inventur', mengeDelta: differenz,
          benutzerId: locals.benutzer!.id, referenzId: inventurId, referenzTyp: 'inventur' });
      }
      if (variantenWrites.length) {
        const result = await db.collection('artikelvarianten').bulkWrite(variantenWrites, { session, ordered: true });
        if (result.modifiedCount !== variantenWrites.length) throw new Inventurabschlussfehler('Bestandskorrektur der Grössenvarianten fehlgeschlagen.');
      }
      if (artikelWrites.length) {
        const result = await db.collection('artikel').bulkWrite(artikelWrites, { session, ordered: true });
        if (result.modifiedCount !== artikelWrites.length) throw new Inventurabschlussfehler('Bestandskorrektur der Artikel fehlgeschlagen.');
      }
      if (bewegungen.length) {
        const groesseIds = [...new Set(bewegungen.map(b => b.groesseId).filter((id): id is string => !!id && ObjectId.isValid(id)))];
        const groessen = groesseIds.length ? await db.collection('groessen').find(
          { vereinId, _id: { $in: groesseIds.map(id => new ObjectId(id)) } },
          { session, projection: { bezeichnung: 1 } }
        ).toArray() : [];
        const groessenMap = new Map(groessen.map(g => [g._id.toString(), g.bezeichnung]));
        const benutzerId = locals.benutzer!.id;
        if (!vereinId || !benutzerId || !inventurId) throw new Inventurabschlussfehler('Unvollständige Lagerbewegung.');
        const benutzer = ObjectId.isValid(benutzerId) ? await db.collection('benutzer').findOne(
          { vereinId, _id: new ObjectId(benutzerId) }, { session, projection: { vorname: 1, nachname: 1 } }
        ) : null;
        const name = [benutzer?.vorname, benutzer?.nachname].filter(Boolean).join(' ').trim();
        const zeitpunkt = new Date();
        await db.collection<Lagerbewegung>('lagerbewegungen').insertMany(bewegungen.map(b => {
          const artikelName = artikelMap.get(new ObjectId(b.artikelId).toHexString())?.name;
          const groesseName = b.groesseId && ObjectId.isValid(b.groesseId)
            ? groessenMap.get(new ObjectId(b.groesseId).toHexString()) : undefined;
          return { ...b, zeitpunkt,
            ...(artikelName ? { artikelName: String(artikelName) } : {}),
            ...(groesseName ? { groesseName: String(groesseName) } : {}),
            ...(name ? { benutzerName: name } : {}) };
        }), { session, ordered: true });
      }
      anzahlKorrekturen = bewegungen.length;

      const verein = ObjectId.isValid(vereinId) ? await db.collection('vereine').findOne({ _id: new ObjectId(vereinId) }, { session }) : null;
      const aussteller = erstelleAusstellerdaten(verein);
      const jetzt = new Date();
      const abschluss = await db.collection('inventuren').updateOne(
        {
          _id: new ObjectId(inventurId),
          vereinId,
          status: 'offen',
          ...(typeof inventur.version === 'number'
            ? { version: versionVorher }
            : { version: { $exists: false } })
        },
        {
          $set: {
            status: 'abgeschlossen',
            aussteller,
            abgeschlossenAm: jetzt,
            abgeschlossenVon: locals.benutzer!.id,
            anzahlKorrekturen,
            zuletztBearbeitetAm: jetzt
          },
          $inc: { version: 1 }
        },
        { session }
      );
      if (abschluss.modifiedCount !== 1) {
        throw new Inventurabschlussfehler('Inventur konnte nicht abgeschlossen werden.');
      }

      // Originalzählung unveränderlich protokollieren.
      await db.collection('inventurprotokoll').insertOne(
        {
          vereinId,
          inventurId,
          aktion: 'abgeschlossen',
          aussteller,
          ausgefuehrtAm: jetzt,
          ausgefuehrtVon: locals.benutzer!.id,
          anzahlPositionen: positionen.length,
          anzahlKorrekturen,
          positionen: positionen.map((position) => ({
            positionId: position._id.toString(),
            artikelId: position.artikelId,
            artikelName: position.artikelName,
            groesseId: position.groesseId ?? null,
            sollBestand: position.sollBestand,
            istBestand: position.istBestand,
            differenz: position.istBestand - position.sollBestand
          })),
          versionVorher,
          versionNachher: versionVorher + 1
        },
        { session }
      );
    });

    return json({
      erfolg: true,
      meldung: 'Inventur erfolgreich abgeschlossen.',
      anzahlKorrekturen
    });
  } catch (error) {
    console.error('Inventur abschliessen:', error instanceof Error ? error.name : 'Unbekannter Fehler');
    return json(
      {
        fehler: error instanceof Inventurabschlussfehler
          ? error.message
          : 'Inventur konnte nicht abgeschlossen werden.'
      },
      { status: 409 }
    );
  } finally {
    await session.endSession();
  }
};
