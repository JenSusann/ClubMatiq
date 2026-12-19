import { ObjectId } from 'mongodb';
import { json } from '@sveltejs/kit';
import { client, db } from '../../../../lib/server/mongodb';
import { pruefeBerechtigung } from '../../../../lib/server/berechtigungen';
import type { RequestHandler } from './$types';

import { ladeUebersicht, gueltigeId, schluessel, type SammelPosition, type Sammelbestellung } from '../../../../lib/server/bestellbedarf-uebersicht';

export const GET: RequestHandler = async ({ locals }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'kleiderlieferantenbestellungen:lesen');
  if (zugriff) return zugriff;
  try {
    return json(await ladeUebersicht(locals.benutzer!.vereinId), { headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    console.error('Lieferantenbestellungen konnten nicht geladen werden.');
    return json({ fehler: 'Lieferantenbestellungen konnten nicht geladen werden.' }, { status: 500 });
  }
};

class ArtikelBestellkonflikt extends Error {}

export const POST: RequestHandler = async ({ request, locals }) => {
  const zugriff = pruefeBerechtigung(locals.benutzer, 'kleiderlieferantenbestellungen:erstellen');
  if (zugriff) return zugriff;
  const eingabe: unknown = await request.json().catch(() => null);
  if (!eingabe || typeof eingabe !== 'object' || Array.isArray(eingabe))
    return json({ fehler: 'Ungültige Eingabe.' }, { status: 400 });
  const daten = eingabe as Record<string, unknown>;
  if (daten.nurBestellbedarf !== undefined && typeof daten.nurBestellbedarf !== 'boolean')
    return json({ fehler: 'Ungültige Bestellart.' }, { status: 400 });
  if (!Array.isArray(daten.positionen) || daten.positionen.length < 1 || daten.positionen.length > 100)
    return json({ fehler: 'Bitte mindestens eine und höchstens 100 Positionen angeben.' }, { status: 400 });
  if (daten.bemerkung !== undefined && (typeof daten.bemerkung !== 'string' || daten.bemerkung.length > 2000))
    return json({ fehler: 'Bemerkung ist ungültig.' }, { status: 400 });

  if (daten.lieferantId !== undefined && !gueltigeId(daten.lieferantId))
    return json({ fehler: 'Ungültiger Lieferant.' }, { status: 400 });
  const positionen: SammelPosition[] = [];
  const verwendet = new Set<string>();
  for (const roh of daten.positionen) {
    if (!roh || typeof roh !== 'object' || Array.isArray(roh))
      return json({ fehler: 'Ungültige Bestellposition.' }, { status: 400 });
    const p = roh as Record<string, unknown>;
    if (!gueltigeId(p.artikelId) || (p.groesseId !== null && !gueltigeId(p.groesseId)) ||
        !Number.isSafeInteger(p.menge) || (p.menge as number) < 1 || (p.menge as number) > 10000)
      return json({ fehler: 'Artikel, Grösse oder Menge ungültig.' }, { status: 400 });
    const artikelId = p.artikelId.toLowerCase();
    const groesseId = p.groesseId === null ? null : (p.groesseId as string).toLowerCase();
    const key = schluessel(artikelId, groesseId);
    if (verwendet.has(key)) return json({ fehler: 'Eine Position wurde doppelt angegeben.' }, { status: 400 });
    verwendet.add(key);
    positionen.push({ artikelId, groesseId,
      artikelname: '', menge: p.menge as number });
  }

  const vereinId = locals.benutzer!.vereinId;
  const session = client.startSession();
  try {
    return await session.withTransaction(async () => {
    // Gemeinsamer Schreibkonflikt pro Verein serialisiert parallele Entwürfe.
    const sperre = await db.collection('vereine').updateOne(
      { _id: new ObjectId(vereinId) }, { $inc: { bestellbedarfRevision: 1 } }, { session }
    );
    if (sperre.matchedCount !== 1) return json({ fehler: 'Verein nicht gefunden.' }, { status: 409 });
    const uebersicht = await ladeUebersicht(vereinId, session);
    let lieferantId: string | null | undefined;
    let lieferantName: string | null = null;
    for (const p of positionen) {
      const b = uebersicht.bedarf.find((b) => b.artikelId === p.artikelId && b.groesseId === p.groesseId);
      if (!b || b.bestand === null)
        return json({ fehler: 'Artikel oder Grösse ist nicht mehr bestellbar. Bitte aktualisieren.' }, { status: 409 });
      if (daten.nurBestellbedarf === true && p.menge > b.nachbestellen)
        return json({ fehler: `Der Bestellbedarf für ${b.artikelname} hat sich geändert. Bitte aktualisieren.` }, { status: 409 });
      if (!b.lieferantId)
        return json({ fehler: `Für "${b.artikelname}" ist kein gültiger Standardlieferant hinterlegt. Bitte zuerst im Inventar zuordnen.` }, { status: 409 });
      if (lieferantId !== undefined && lieferantId !== b.lieferantId)
        return json({ fehler: 'Eine Lieferantenbestellung darf nur Artikel desselben Lieferanten enthalten.' }, { status: 400 });
      lieferantId = b.lieferantId;
      lieferantName = b.lieferantName;
      p.artikelname = b.artikelname;
      // Snapshot beim Erstellen: nur noch ungedeckter Kundenbedarf zählt
      // als Nachbestellung. Darüber hinausgehende Stücke sind Lagerreserve.
      p.kundenbedarfMenge = Math.min(p.menge, b.nachbestellen);
      p.lagerreserveMenge = p.menge - p.kundenbedarfMenge;
    }
    if (!lieferantId) return json({ fehler: 'Kein gültiger Lieferant ermittelt.' }, { status: 400 });
    if (typeof daten.lieferantId === 'string') {
      if (daten.nurBestellbedarf !== true && daten.lieferantId.toLowerCase() !== lieferantId)
        return json({ fehler: 'Lieferant stimmt nicht mit dem Standardlieferanten der Artikel überein.' }, { status: 400 });
      const alternativ = await db.collection('lieferanten').findOne({ vereinId, _id: new ObjectId(daten.lieferantId) }, { session });
      if (!alternativ) return json({ fehler: 'Lieferant nicht gefunden.' }, { status: 409 });
      lieferantId = alternativ._id.toString();
      lieferantName = String(alternativ.name ?? '');
    }
    // Auch Referenzen ohne Lagerzugang müssen mit der Artikellöschung konkurrieren.
    for (const artikelId of [...new Set(positionen.map(p => p.artikelId))].sort()) {
      const artikelSperre = await db.collection('artikel').updateOne({
        _id: new ObjectId(artikelId), vereinId, archiviert: { $ne: true }
      }, { $set: { referenzMarkierung: new ObjectId() } }, { session });
      if (artikelSperre.matchedCount !== 1) throw new ArtikelBestellkonflikt();
    }
    const jetzt = new Date();
    const ergebnis = await db.collection<Sammelbestellung>('vereinskleider_sammelbestellungen').insertOne({
      vereinId, lieferantId, lieferantName, status: 'entwurf', positionen,
      bemerkung: (daten.bemerkung as string | undefined)?.trim() ?? '',
      erstelltAm: jetzt, aktualisiertAm: jetzt
    }, { session });
    return json({ erfolg: true, id: ergebnis.insertedId.toString(), status: 'entwurf', lieferantId }, { status: 201 });
    });
  } catch (fehler) {
    if (fehler instanceof ArtikelBestellkonflikt) return json({ fehler: 'Artikel wurde zwischenzeitlich geändert oder archiviert.' }, { status: 409 });
    console.error('Lieferantenbestellung konnte nicht erstellt werden.');
    return json({ fehler: 'Lieferantenbestellung konnte nicht erstellt werden.' }, { status: 500 });
  } finally { await session.endSession(); }
};
