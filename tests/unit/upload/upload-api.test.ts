import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { File as NodeFile } from 'node:buffer';

const m = vi.hoisted(() => ({ config: vi.fn(), upload_stream: vi.fn(), destroy: vi.fn(), limit: vi.fn(), insertOne: vi.fn(), end: vi.fn() }));
vi.mock('cloudinary', () => ({ v2: { config: m.config, uploader: { upload_stream: m.upload_stream, destroy: m.destroy } } }));
vi.mock('../../../src/lib/server/mongodb', () => ({ db: { collection: vi.fn(() => ({ insertOne: m.insertOne })) } }));
vi.mock('../../../src/lib/server/bild-upload-limit', () => ({ reserviereBildUpload: m.limit, BILD_UPLOAD_FENSTER_MS: 900000 }));
import { POST } from '../../../src/routes/api/upload/+server';

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0x01]);
const PNG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 1]);
const WEBP = Buffer.from('RIFF1234WEBPpayload');
const benutzer = { id: 'user-1', vereinId: 'verein-1', rolle: 'mitglied' };
const file = (bytes: Uint8Array, type = 'image/jpeg') => new NodeFile([Uint8Array.from(bytes)], 'foto.jpg', { type });
const context = (foto?: unknown, user: unknown = benutzer, formError = false) => ({
  locals: { benutzer: user },
  request: { formData: formError ? vi.fn().mockRejectedValue(new Error('form')) : vi.fn().mockImplementation(async () => {
    const form = new FormData();
    if (foto !== undefined) form.set('foto', foto as string | Blob);
    return form;
  }) }
} as any);

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('File', NodeFile);
  vi.stubEnv('CLOUDINARY_CLOUD_NAME', 'test');
  m.limit.mockReset().mockResolvedValue(true);
  m.insertOne.mockResolvedValue({ insertedId: '1' });
  m.destroy.mockResolvedValue({ result: 'ok' });
  m.upload_stream.mockImplementation((opts, cb) => {
    m.end.mockImplementation(() => cb(null, { secure_url: 'https://res.cloudinary.com/test/image/authenticated/s--signature--/v1/' + opts.public_id + '.' + opts.allowed_formats[0], public_id: opts.public_id, format: opts.allowed_formats[0], type: 'authenticated' }));
    return { on: vi.fn(), end: m.end };
  });
});

afterEach(() => vi.unstubAllEnvs());

describe('POST /api/upload', () => {
  it('begrenzt Anfragen vor dem Lesen des Formulars', async () => {
    m.limit.mockResolvedValueOnce(false);
    const e = context(file(JPEG));
    const result = await POST(e);
    expect(result.status).toBe(429);
    expect(result.headers.get('Retry-After')).toBe('900');
    expect(m.limit).toHaveBeenCalledWith('foto', benutzer.vereinId, benutzer.id);
    expect(e.request.formData).not.toHaveBeenCalled();
    expect(m.upload_stream).not.toHaveBeenCalled();
  });
  it('verweigert Upload bei ausgefallenem Rate-Limiter', async () => {
    m.limit.mockRejectedValueOnce(new Error('DB offline'));
    const e = context(file(JPEG));
    expect((await POST(e)).status).toBe(503);
    expect(e.request.formData).not.toHaveBeenCalled();
    expect(m.upload_stream).not.toHaveBeenCalled();
  });
  it.each([
    { secure_url: 'https://extern.example/image.jpg' },
    { secure_url: 'https://res.cloudinary.com/fremd/image/upload/v1/bild.jpg' },
    { public_id: '../fremd' },
    { format: 'svg' },
    { type: 'upload' },
    { secure_url: 'https://res.cloudinary.com/test/image/upload/v1/bild.jpg' }
  ])('verweigert ungültige Provider-Referenzen %#', async (abweichung) => {
    m.upload_stream.mockImplementation((opts, cb) => ({ on: vi.fn(), end: () => cb(null, {
      secure_url: 'https://res.cloudinary.com/test/image/authenticated/v1/' + opts.public_id + '.jpg',
      public_id: opts.public_id, format: 'jpg', type: 'authenticated', ...abweichung
    }) }));
    expect((await POST(context(file(JPEG)))).status).toBe(500);
    expect(m.insertOne).not.toHaveBeenCalled();
    expect(m.destroy).not.toHaveBeenCalled();
  });
  it('weist übergrossen Content-Length vor dem Parsen ab', async () => {
    const e = context(file(JPEG));
    e.request.headers = new Headers({ 'content-length': String(6 * 1024 * 1024) });
    expect((await POST(e)).status).toBe(413);
    expect(e.request.formData).not.toHaveBeenCalled();
    expect(m.upload_stream).not.toHaveBeenCalled();
  });
  it('begrenzt den tatsächlichen Body ohne Content-Length', async () => {
    const form = new FormData();
    form.set('foto', new File([Uint8Array.from(JPEG)], 'foto.jpg', { type: 'image/jpeg' }));
    form.set('zusatz', 'x'.repeat(6 * 1024 * 1024));
    const request = new Request('http://localhost/api/upload', { method: 'POST', body: form });
    expect((await POST({ locals: { benutzer }, request } as never)).status).toBe(413);
    expect(m.upload_stream).not.toHaveBeenCalled();
  });
  it('verlangt Anmeldung vor FormData', async () => { const r = await POST(context(undefined, null)); expect(r.status).toBe(401); expect(m.upload_stream).not.toHaveBeenCalled(); });
  it('fängt ungültige Formulardaten ab', async () => { const r = await POST(context(undefined, benutzer, true)); expect(r.status).toBe(400); });
  it('verlangt eine Datei', async () => { const r = await POST(context()); expect(r.status).toBe(400); expect((await r.json()).fehler).toMatch(/Foto auswählen/); });
  it('verweigert Textdateien', async () => { const r = await POST(context(file(Buffer.from('hello'), 'text/plain'))); expect(r.status).toBe(400); });
  it('verweigert leere Bilder', async () => { const r = await POST(context(file(Buffer.alloc(0)))); expect(r.status).toBe(400); });
  it('verweigert Bilder über 5 MB', async () => { const r = await POST(context(file(Buffer.alloc(5 * 1024 * 1024 + 1)))); expect(r.status).toBe(400); });
  it.each([
    ['JPEG', JPEG, 'image/jpeg'], ['PNG', PNG, 'image/png'], ['WebP', WEBP, 'image/webp']
  ])('akzeptiert echtes %s', async (_label, bytes, type) => {
    const r = await POST(context(file(bytes as Buffer, type as string)));
    expect(r.status).toBe(201);
    const opts = m.upload_stream.mock.calls[0][0];
    const publicId = opts.public_id;
    const format = type === 'image/jpeg' ? 'jpg' : type === 'image/png' ? 'png' : 'webp';
    const url = 'https://res.cloudinary.com/test/image/authenticated/' + publicId + '.' + format;
    expect(publicId).toMatch(/^clubmatiq\/verein-1\/schadensmeldungen\/[a-f0-9-]{36}$/);
    expect(await r.json()).toEqual({ erfolg: true, foto: { url, publicId } });
    expect(m.upload_stream).toHaveBeenCalledWith({ public_id: publicId, type: 'authenticated', resource_type: 'image', overwrite: false, allowed_formats: [format] }, expect.any(Function));
    expect(m.insertOne).toHaveBeenCalledWith(expect.objectContaining({ vereinId: 'verein-1', benutzerId: 'user-1', publicId, url, zustellung: 'authenticated', format, status: 'hochgeladen', meldungId: null, erstelltAm: expect.any(Date) }));
  });
  it.each([
    ['falsche JPEG-Signatur', Buffer.from('fake'), 'image/jpeg'],
    ['zu kurze JPEG-Signatur', Buffer.from([0xff, 0xd8]), 'image/jpeg'],
    ['falsche PNG-Signatur', Buffer.from('not-a-png'), 'image/png'],
    ['zu kurze PNG-Signatur', Buffer.from([137, 80]), 'image/png'],
    ['falsche WebP-Signatur', Buffer.from('RIFF1234FAIL'), 'image/webp'],
    ['zu kurze WebP-Signatur', Buffer.from('RIFF'), 'image/webp'],
    ['JPEG-Inhalt als PNG', JPEG, 'image/png'],
    ['PNG-Inhalt als WebP', PNG, 'image/webp']
  ])('verweigert %s', async (_label, bytes, type) => { const r = await POST(context(file(bytes as Buffer, type as string))); expect(r.status).toBe(400); expect(m.upload_stream).not.toHaveBeenCalled(); });
  it('behandelt Cloudinary-Fehler', async () => { m.upload_stream.mockImplementation((_opts, cb) => ({ on: vi.fn(), end: () => cb(new Error('Cloudinary offline'), null) })); const r = await POST(context(file(JPEG))); expect(r.status).toBe(500); expect(m.insertOne).not.toHaveBeenCalled(); expect(m.destroy).not.toHaveBeenCalled(); });
  it('behandelt fehlendes Cloudinary-Ergebnis', async () => { m.upload_stream.mockImplementation((_opts, cb) => ({ on: vi.fn(), end: () => cb(null, null) })); const r = await POST(context(file(JPEG))); expect(r.status).toBe(500); expect(m.destroy).not.toHaveBeenCalled(); });
  it('entfernt hochgeladenes Bild nach Datenbankfehler', async () => { m.insertOne.mockRejectedValue(new Error('MongoDB offline')); const r = await POST(context(file(JPEG))); expect(r.status).toBe(500); expect(m.destroy).toHaveBeenCalledWith(m.upload_stream.mock.calls[0][0].public_id, { resource_type: 'image', type: 'authenticated' }); });
  it('fängt auch Fehler bei der Bildbereinigung ab', async () => { m.insertOne.mockRejectedValue(new Error('DB')); m.destroy.mockRejectedValue(new Error('delete')); const r = await POST(context(file(JPEG))); expect(r.status).toBe(500); expect(m.destroy).toHaveBeenCalledOnce(); });
  it('behandelt asynchronen Streamfehler ohne Registrierung', async () => {
    m.upload_stream.mockImplementation(() => ({ on: (_event: string, callback: (e: Error) => void) => callback(new Error('Streamfehler')), end: vi.fn() }));
    expect((await POST(context(file(JPEG)))).status).toBe(500);
    expect(m.insertOne).not.toHaveBeenCalled();
  });
  it('verweigert Upload mit effektiv entzogenem Melderecht', async () => {
    const e = context(file(JPEG), {...benutzer, profilrechte:['meldungen:erfassen']});
    e.locals.effektiveBerechtigungen = ['inventar:lesen'];
    expect((await POST(e)).status).toBe(403);
    expect(m.upload_stream).not.toHaveBeenCalled();
  });
  it('behandelt synchronen Upload-Stream-Fehler', async () => { m.upload_stream.mockImplementation(() => { throw new Error('stream'); }); const r = await POST(context(file(JPEG))); expect(r.status).toBe(500); });
});

it('verweigert Foto-Upload mit reinem Inventarleserecht', async () => {
 const e = context(file(JPEG), {...benutzer, profilrechte:['inventar:lesen']});
 expect((await POST(e)).status).toBe(403);
 expect(e.request.formData).not.toHaveBeenCalled();
 expect(m.upload_stream).not.toHaveBeenCalled();
});
it('erlaubt Foto-Upload mit explizitem Melderecht', async () => {
 expect((await POST(context(file(JPEG), {...benutzer, profilrechte:['inventar:lesen','meldungen:lesen','meldungen:erfassen']}))).status).toBe(201);
});
