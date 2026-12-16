import { leseBegrenztesFormular } from './multipart-formular';

// Begrenzung des gesamten Multipart-Bodys zusätzlich zur Bilddateigrösse.
export const MAX_BILDDATEI_BYTES = 5 * 1024 * 1024;
export const MAX_BILDFORMULAR_BYTES = MAX_BILDDATEI_BYTES + 128 * 1024;

export class BildUploadZuGross extends Error {}

export async function leseBildformular(request: Request): Promise<FormData> {
  return leseBegrenztesFormular(request, MAX_BILDFORMULAR_BYTES, new BildUploadZuGross('Bildformular zu gross.'));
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
