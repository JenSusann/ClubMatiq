import { json } from '@sveltejs/kit';
import { ObjectId } from 'mongodb';
import { v2 as cloudinary } from 'cloudinary';
import { db } from '../../../../../../lib/server/mongodb';
import { rechteEnthalten } from '../../../../../../lib/server/berechtigungen';
import { istCloudinaryBildUrl, istCloudinaryPublicId, MAX_BILDDATEI_BYTES } from '../../../../../../lib/server/bild-upload';
import type { RequestHandler } from './$types';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true
});

const FEHLER = { fehler: 'Bild nicht gefunden.' };
const MIME = ['image/jpeg', 'image/png', 'image/webp'] as const;

function bildsignatur(bytes: Uint8Array, typ: string): boolean {
  const puffer = Buffer.from(bytes);
  if (typ === 'image/jpeg') return puffer.length >= 3 && puffer[0] === 255 && puffer[1] === 216 && puffer[2] === 255;
  if (typ === 'image/png') return puffer.length >= 8 && puffer.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  return typ === 'image/webp' && puffer.length >= 12 && puffer.toString('ascii', 0, 4) === 'RIFF' && puffer.toString('ascii', 8, 12) === 'WEBP';
}

export const GET: RequestHandler = async ({ locals, params }) => {
  const benutzer = locals.benutzer;
  if (!benutzer) return json({ fehler: 'Nicht angemeldet.' }, { status: 401 });
  const rechte = locals.standardrollenSession ? undefined : locals.effektiveBerechtigungen;
  if (!rechteEnthalten(benutzer.rolle, 'meldungen:lesen', rechte)) {
    return json({ fehler: 'Keine Berechtigung für diese Aktion.' }, { status: 403 });
  }
  if (!ObjectId.isValid(params.id) || !/^(0|[1-9][0-9]?)$/.test(params.index)) return json(FEHLER, { status: 404 });
  const darfAlleSehen = rechteEnthalten(benutzer.rolle, 'meldungen:alle_lesen', rechte);
  try {
    const meldung = await db.collection('schadensmeldungen').findOne({
      _id: new ObjectId(params.id),
      vereinId: benutzer.vereinId,
      ...(darfAlleSehen ? {} : { gemeldetVonId: benutzer.id })
    }, { projection: { fotos: 1 } });
    const foto: unknown = Array.isArray(meldung?.fotos) ? meldung.fotos[Number(params.index)] : undefined;
    const url = typeof foto === 'string' ? foto : foto && typeof foto === 'object' && 'url' in foto ? foto.url : undefined;
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const metadata = foto && typeof foto === 'object' ? foto as Record<string, unknown> : {};
    let abrufUrl: string;
    let erwarteterTyp: string | undefined;
    if (metadata.zustellung === 'authenticated') {
      const format = metadata.format;
      const publicId = metadata.publicId;
      if (!istCloudinaryBildUrl(url, cloudName, 'authenticated') ||
          !istCloudinaryPublicId(publicId) ||
          !publicId.startsWith(`clubmatiq/${benutzer.vereinId}/schadensmeldungen/`) ||
          (format !== 'jpg' && format !== 'png' && format !== 'webp')) {
        return json(FEHLER, { status: 404 });
      }
      erwarteterTyp = format === 'jpg' ? 'image/jpeg' : 'image/' + format;
      // Die signierte, kurzzeitig gültige URL verlässt den Server nie.
      const signiert = new URL(cloudinary.utils.private_download_url(publicId, format, {
        resource_type: 'image', type: 'authenticated', expires_at: Math.floor(Date.now() / 1000) + 60,
        attachment: false
      }));
      if (signiert.origin !== 'https://api.cloudinary.com' || signiert.username || signiert.password ||
          signiert.hash || signiert.pathname !== `/v1_1/${cloudName}/image/download`) {
        return json({ fehler: 'Bild konnte nicht geladen werden.' }, { status: 502 });
      }
      abrufUrl = signiert.toString();
    } else {
      if (metadata.zustellung !== undefined && metadata.zustellung !== 'upload') return json(FEHLER, { status: 404 });
      if (!istCloudinaryBildUrl(url, cloudName)) return json(FEHLER, { status: 404 });
      abrufUrl = url;
    }

    const antwort = await fetch(abrufUrl, { redirect: 'error', signal: AbortSignal.timeout(8000) });
    const providerTyp = antwort.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase() ?? '';
    const typ = erwarteterTyp && providerTyp === 'application/octet-stream' ? erwarteterTyp : providerTyp;
    const laenge = antwort.headers.get('content-length');
    if (!antwort.ok || !antwort.body || !MIME.some(mime => mime === typ) || (erwarteterTyp !== undefined && erwarteterTyp !== typ) ||
        (laenge !== null && Number(laenge) > MAX_BILDDATEI_BYTES)) {
      if (antwort.body) void antwort.body.cancel().catch(() => {});
      return json({ fehler: 'Bild konnte nicht geladen werden.' }, { status: 502 });
    }

    const reader = antwort.body.getReader();
    const teile: Uint8Array[] = [];
    let gesamt = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        gesamt += value.length;
        if (gesamt > MAX_BILDDATEI_BYTES) throw new Error('Bild zu gross.');
        teile.push(value);
      }
    } finally {
      void reader.cancel().catch(() => {});
      reader.releaseLock();
    }
    const bytes = new Uint8Array(gesamt);
    let offset = 0;
    for (const teil of teile) { bytes.set(teil, offset); offset += teil.length; }
    if (!bildsignatur(bytes, typ)) return json({ fehler: 'Bild konnte nicht geladen werden.' }, { status: 502 });
    return new Response(bytes, {
      headers: {
        'Content-Type': typ,
        'Content-Disposition': 'inline',
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
        'Cross-Origin-Resource-Policy': 'same-origin',
        'Referrer-Policy': 'no-referrer'
      }
    });
  } catch {
    return json({ fehler: 'Bild konnte nicht geladen werden.' }, { status: 502 });
  }
};
