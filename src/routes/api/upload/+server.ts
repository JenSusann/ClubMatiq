
import { json } from '@sveltejs/kit';
import { v2 as cloudinary } from 'cloudinary';
import { env } from 'node:process';
import { randomUUID } from 'node:crypto';
import { db } from '../../../lib/server/mongodb';
import { BildUploadZuGross, leseBildformular, istCloudinaryBildUrl, istCloudinaryPublicId, MAX_BILDDATEI_BYTES } from '../../../lib/server/bild-upload';
import { reserviereBildUpload, BILD_UPLOAD_FENSTER_MS } from '../../../lib/server/bild-upload-limit';
import { rechteEnthalten } from '../../../lib/server/berechtigungen';
import type { RequestHandler } from './$types';

// ========================================
// Cloudinary konfigurieren
// ========================================

cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
  secure: true
});

const MAX_DATEIGROESSE = MAX_BILDDATEI_BYTES;

const ERLAUBTE_DATEITYPEN = [
  'image/jpeg',
  'image/png',
  'image/webp'
];

// ========================================
// POST: Foto hochladen
// ========================================

export const POST: RequestHandler = async ({
  request,
  locals
}) => {
  // ========================================
  // 1. Anmeldung überprüfen
  // ========================================

  const benutzer = locals.benutzer;

  if (!benutzer) {
    return json(
      { fehler: 'Nicht angemeldet.' },
      { status: 401 }
    );
  }

  // ========================================
  // 2. Formulardaten lesen
  // ========================================

  if (!rechteEnthalten(benutzer.rolle, 'meldungen:erfassen', locals.standardrollenSession ? undefined : (locals.effektiveBerechtigungen ?? benutzer.profilrechte))) {
    return json({ fehler: 'Keine Berechtigung für diese Aktion.' }, { status: 403 });
  }

  if (env.MONGODB_DB_NAME === 'clubmatiq_demo') return json({ fehler: 'Foto-Uploads sind in der Demo deaktiviert.' }, { status: 403 });
  try {
    if (!await reserviereBildUpload('foto', benutzer.vereinId, benutzer.id)) {
      return json({ fehler: 'Zu viele Bild-Uploads. Bitte versuche es später erneut.' }, { status: 429, headers: { 'Retry-After': String(BILD_UPLOAD_FENSTER_MS / 1000) } });
    }
  } catch {
    return json({ fehler: 'Bild-Upload momentan nicht verfügbar.' }, { status: 503 });
  }
  let formular: FormData;

  try {
    formular = await leseBildformular(request);
  } catch (error) {
    if (error instanceof BildUploadZuGross) return json({ fehler: 'Das Bildformular ist zu gross.' }, { status: 413 });
    return json(
      { fehler: 'Ungültige Formulardaten.' },
      { status: 400 }
    );
  }

  const datei = formular.get('foto');

  if (!(datei instanceof File)) {
    return json(
      { fehler: 'Bitte ein Foto auswählen.' },
      { status: 400 }
    );
  }

  // ========================================
  // 3. Dateityp und Dateigrösse prüfen
  // ========================================

  if (!ERLAUBTE_DATEITYPEN.includes(datei.type)) {
    return json(
      {
        fehler:
          'Nur JPG-, PNG- und WebP-Bilder sind erlaubt.'
      },
      { status: 400 }
    );
  }

  if (datei.size === 0) {
    return json(
      { fehler: 'Die Bilddatei ist leer.' },
      { status: 400 }
    );
  }

  if (datei.size > MAX_DATEIGROESSE) {
    return json(
      {
        fehler:
          'Das Foto darf maximal 5 MB gross sein.'
      },
      { status: 400 }
    );
  }

  // ========================================
  // 4. Bildformat anhand der Datei prüfen
  // ========================================

  let dateipuffer: Buffer;
  try { dateipuffer = Buffer.from(await datei.arrayBuffer()); }
  catch { return json({ fehler: 'Ungültige Bilddatei.' }, { status: 400 }); }

  const istJPEG =
    dateipuffer.length >= 3 &&
    dateipuffer[0] === 0xff &&
    dateipuffer[1] === 0xd8 &&
    dateipuffer[2] === 0xff;

  const istPNG =
    dateipuffer.length >= 8 &&
    dateipuffer.subarray(0, 8).equals(
      Buffer.from([
        137, 80, 78, 71, 13, 10, 26, 10
      ])
    );

  const istWebP =
    dateipuffer.length >= 12 &&
    dateipuffer.toString('ascii', 0, 4) === 'RIFF' &&
    dateipuffer.toString('ascii', 8, 12) === 'WEBP';

  const bildtypGueltig =
    (datei.type === 'image/jpeg' && istJPEG) ||
    (datei.type === 'image/png' && istPNG) ||
    (datei.type === 'image/webp' && istWebP);

  if (!bildtypGueltig) {
    return json(
      {
        fehler:
          'Die Datei ist kein gültiges Bildformat.'
      },
      { status: 400 }
    );
  }

  // ========================================
  // 5. Upload zu Cloudinary
  // ========================================

  const publicId = `clubmatiq/${benutzer.vereinId}/schadensmeldungen/${randomUUID()}`;
  let hochgeladenesBild:
    | {
        secure_url: string;
        public_id: string;
        format: string;
        type: string;
      }
    | undefined;
  let referenzBestaetigt = false;

  try {
    hochgeladenesBild = await new Promise<{
      secure_url: string;
      public_id: string;
      format: string;
      type: string;
    }>((resolve, reject) => {
      const uploadStream =
        cloudinary.uploader.upload_stream(
          {
            public_id: publicId,
            type: 'authenticated',
            resource_type: 'image',
            overwrite: false,
            allowed_formats: [datei.type === 'image/jpeg' ? 'jpg' : datei.type === 'image/png' ? 'png' : 'webp']
          },
          (fehler, ergebnis) => {
            if (fehler) {
              reject(fehler);
              return;
            }

            if (!ergebnis) {
              reject(
                new Error(
                  'Cloudinary hat kein Ergebnis zurückgegeben.'
                )
              );
              return;
            }

            resolve({
              secure_url: ergebnis.secure_url,
              public_id: ergebnis.public_id,
              format: ergebnis.format,
              type: ergebnis.type
            });
          }
        );

      uploadStream.on('error', reject);
      uploadStream.end(dateipuffer);
    });

    const erwartetesFormat = datei.type === 'image/jpeg' ? 'jpg' : datei.type === 'image/png' ? 'png' : 'webp';
    if (!istCloudinaryPublicId(hochgeladenesBild.public_id) ||
        hochgeladenesBild.public_id !== publicId || hochgeladenesBild.type !== 'authenticated' ||
        !istCloudinaryBildUrl(hochgeladenesBild.secure_url, env.CLOUDINARY_CLOUD_NAME, 'authenticated') ||
        hochgeladenesBild.format !== erwartetesFormat) {
      throw new Error('Cloudinary-Bildreferenz ungültig.');
    }
    referenzBestaetigt = true;
    // Ausschliesslich eine unsignierte Referenz speichern und zurückgeben.
    const referenzUrl = `https://res.cloudinary.com/${env.CLOUDINARY_CLOUD_NAME}/image/authenticated/${publicId}.${erwartetesFormat}`;

    // ========================================
    // 6. Upload in MongoDB registrieren
    // ========================================

    await db.collection('bildUploads').insertOne({
      vereinId: benutzer.vereinId,
      benutzerId: benutzer.id,

      publicId: hochgeladenesBild.public_id,
      url: referenzUrl,
      zustellung: 'authenticated',
      format: erwartetesFormat,

      verwendung: 'schadensmeldung',
      status: 'hochgeladen',

      meldungId: null,

      erstelltAm: new Date()
    });

    // ========================================
    // 7. Bildreferenz zurückgeben
    // ========================================

    return json(
      {
        erfolg: true,
        foto: {
          url: referenzUrl,
          publicId: hochgeladenesBild.public_id
        }
      },
      { status: 201, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Cloudinary-Upload:', error instanceof Error ? error.name : 'Unbekannter Fehler');

    // Falls das Bild bereits hochgeladen wurde,
    // aber die MongoDB-Speicherung fehlschlägt,
    // versuchen wir es wieder zu entfernen.

    if (hochgeladenesBild && referenzBestaetigt) {
      try {
        await cloudinary.uploader.destroy(
          hochgeladenesBild.public_id,
          { resource_type: 'image', type: 'authenticated' }
        );
      } catch (loeschFehler) {
        console.error(
          'Cloudinary-Bild konnte nicht bereinigt werden:',
          loeschFehler instanceof Error ? loeschFehler.name : 'Unbekannter Fehler'
        );
      }
    }

    return json(
      {
        fehler:
          'Das Foto konnte nicht hochgeladen werden.'
      },
      { status: 500 }
    );
  }
};
