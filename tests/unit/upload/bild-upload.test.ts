import { describe, expect, it } from 'vitest';
import { BildUploadZuGross, istCloudinaryBildUrl, istCloudinaryPublicId, leseBildformular, MAX_BILDFORMULAR_BYTES } from '../../../src/lib/server/bild-upload';

describe('Begrenztes Bildformular und Provider-Referenz', () => {
  it('liest ein echtes Multipart-Formular innerhalb der Grenze', async () => {
    const form = new FormData();
    form.set('foto', new File(['abc'], 'foto.png', { type: 'image/png' }));
    const result = await leseBildformular(new Request('http://localhost/upload', { method: 'POST', body: form }));
    const bild = result.get('foto') as File;
    expect(bild.name).toBe('foto.png');
    expect(await bild.text()).toBe('abc');
  });
  it('lehnt übergrosse deklarierte Laenge ab', async () => {
    const request = new Request('http://localhost/upload', { method: 'POST', headers: { 'content-length': String(MAX_BILDFORMULAR_BYTES + 1) }, body: 'a' });
    await expect(leseBildformular(request)).rejects.toBeInstanceOf(BildUploadZuGross);
  });
  it('lehnt zu grossen tatsächlichen Inhalt trotz kleiner deklarierter Laenge ab', async () => {
    const request = new Request('http://localhost/upload', { method: 'POST', headers: { 'content-length': '1' }, body: new Uint8Array(MAX_BILDFORMULAR_BYTES + 1) });
    await expect(leseBildformular(request)).rejects.toBeInstanceOf(BildUploadZuGross);
  });
  it('lehnt fehlenden Content-Type ab', async () => {
    const request = new Request('http://localhost/upload', { method: 'POST', body: new Uint8Array([1]) });
    await expect(leseBildformular(request)).rejects.toThrow('Content-Type fehlt');
  });
  it('akzeptiert nur die erwartete Cloudinary-Bild-URL', () => {
    expect(istCloudinaryBildUrl('https://res.cloudinary.com/test/image/upload/v1/bild.png', 'test')).toBe(true);
    for (const url of [null, 'kein-url', 'http://res.cloudinary.com/test/image/upload/bild.png',
      'https://user@res.cloudinary.com/test/image/upload/bild.png',
      'https://res.cloudinary.com/test/image/upload/bild.png#frag',
      'https://res.cloudinary.com/anderer/image/upload/bild.png', 'https://res.cloudinary.com/test/image/upload/',
      'https://res.cloudinary.com.evil.test/test/image/upload/bild.png', 'x'.repeat(2049)]) {
      expect(istCloudinaryBildUrl(url, 'test')).toBe(false);
    }
    expect(istCloudinaryBildUrl('https://res.cloudinary.com/test/image/upload/bild.png', undefined)).toBe(false);
    expect(istCloudinaryBildUrl('https://res.cloudinary.com/test/image/upload/bild.png', 'test/name')).toBe(false);
  });
  it('trennt öffentliche und authentifizierte Cloudinary-Auslieferung strikt', () => {
    const publicUrl = 'https://res.cloudinary.com/test/image/upload/v1/bild.png';
    const privateUrl = 'https://res.cloudinary.com/test/image/authenticated/v1/bild.png';
    expect(istCloudinaryBildUrl(publicUrl, 'test', 'upload')).toBe(true);
    expect(istCloudinaryBildUrl(publicUrl, 'test', 'authenticated')).toBe(false);
    expect(istCloudinaryBildUrl(privateUrl, 'test', 'authenticated')).toBe(true);
    expect(istCloudinaryBildUrl(privateUrl, 'test', 'upload')).toBe(false);
    expect(istCloudinaryBildUrl(privateUrl, 'anderer', 'authenticated')).toBe(false);
  });
  it('verwirft fremde Hosts und manipulierte authentifizierte Referenzen', () => {
    for (const url of [
      'http://res.cloudinary.com/test/image/authenticated/v1/bild.png',
      'https://res.cloudinary.com.evil.test/test/image/authenticated/v1/bild.png',
      'https://res.cloudinary.com/anderer/image/authenticated/v1/bild.png',
      'https://res.cloudinary.com/test/image/authenticated/',
      'https://res.cloudinary.com/test/image/authenticated/v1/bild.png#fragment',
      'https://user@res.cloudinary.com/test/image/authenticated/v1/bild.png'
    ]) {
      expect(istCloudinaryBildUrl(url, 'test', 'authenticated')).toBe(false);
    }
  });
  it('verwirft unzulässige Public-IDs', () => {
    expect(istCloudinaryPublicId('clubmatiq/verein/schaden_1')).toBe(true);
    for (const id of [null, '', '../fremd', '/fremd', 'a//b', 'bild?x', 'x'.repeat(513)]) expect(istCloudinaryPublicId(id)).toBe(false);
  });
});
