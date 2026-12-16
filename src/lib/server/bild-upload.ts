// Begrenzung des gesamten Multipart-Bodys zusätzlich zur Bilddateigrösse.
export const MAX_BILDDATEI_BYTES = 5 * 1024 * 1024;
export const MAX_BILDFORMULAR_BYTES = MAX_BILDDATEI_BYTES + 128 * 1024;

export class BildUploadZuGross extends Error {}

export async function leseBildformular(request: Request): Promise<FormData> {
  const laenge = request.headers?.get('content-length');
  if (laenge && /^\d+$/.test(laenge) && Number(laenge) > MAX_BILDFORMULAR_BYTES) {
    throw new BildUploadZuGross('Bildformular zu gross.');
  }
  if (!request.body) return request.formData();
  const reader = request.body.getReader();
  const teile: Uint8Array[] = [];
  let gesamt = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      gesamt += value.length;
      if (gesamt > MAX_BILDFORMULAR_BYTES) {
        void reader.cancel().catch(() => {});
        throw new BildUploadZuGross('Bildformular zu gross.');
      }
      teile.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(gesamt);
  let offset = 0;
  for (const teil of teile) {
    bytes.set(teil, offset);
    offset += teil.length;
  }
  const contentType = request.headers.get('content-type');
  if (!contentType) throw new Error('Content-Type fehlt.');
  return new Response(bytes, { headers: { 'Content-Type': contentType } }).formData();
}

// Nur die erwartete Cloudinary-Delivery-Origin und den eigenen Cloud-Namen akzeptieren.
// Keine externen, benutzerdefinierten oder nicht abgesicherten Bildreferenzen speichern.
export function istCloudinaryBildUrl(wert: unknown, cloudName: string | undefined, zustellung: 'upload' | 'authenticated' = 'upload'): wert is string {
  if (!cloudName || !/^[A-Za-z0-9_-]+$/.test(cloudName) || typeof wert !== 'string' || wert.length > 2048) return false;
  try {
    const url = new URL(wert);
    const prefix = '/' + cloudName + '/image/' + zustellung + '/';
    return url.origin === 'https://res.cloudinary.com' && !url.username && !url.password &&
      !url.hash && url.pathname.startsWith(prefix) && url.pathname.length > prefix.length;
  } catch { return false; }
}

export function istCloudinaryPublicId(wert: unknown): wert is string {
  return typeof wert === 'string' && wert.length <= 512 &&
    /^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*$/.test(wert);
}
