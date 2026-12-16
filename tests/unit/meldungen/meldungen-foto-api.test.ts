import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';
const { findOne, signieren } = vi.hoisted(() => ({ findOne: vi.fn(), signieren: vi.fn() }));
vi.mock('cloudinary', () => ({ v2: { config: vi.fn(), utils: { private_download_url: signieren } } }));
vi.mock('../../../src/lib/server/mongodb', () => ({ db: { collection: () => ({ findOne }) } }));
import { GET } from '../../../src/routes/api/meldungen/[id]/fotos/[index]/+server';
import { MAX_BILDDATEI_BYTES } from '../../../src/lib/server/bild-upload';

const id = '507f1f77bcf86cd799439011';
const url = 'https://res.cloudinary.com/test/image/upload/v1/clubmatiq/v1/schadensmeldungen/bild.png';
const png = new Uint8Array([137,80,78,71,13,10,26,10]);
const benutzer = { id: 'u1', vereinId: 'v1', rolle: 'mitglied' };
const fetchMock = vi.fn();
const event = (user: unknown = benutzer, index = '0', meldungId = id, effektiveBerechtigungen?: string[]) => ({
  locals: { benutzer: user, effektiveBerechtigungen }, params: { id: meldungId, index }
}) as never;
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv('CLOUDINARY_CLOUD_NAME', 'test');
  signieren.mockReturnValue('https://api.cloudinary.com/v1_1/test/image/download?signature=TEST');
  vi.stubGlobal('fetch', fetchMock);
  findOne.mockResolvedValue({ fotos: [{ url, publicId: 'clubmatiq/v1/schadensmeldungen/bild' }] });
  fetchMock.mockImplementation(async () => new Response(png, { headers: { 'Content-Type': 'image/png' } }));
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe('Geschützte Schadensbild-Auslieferung', () => {
  it('signiert authentifizierte Bilder nur serverseitig nach Rechteprüfung', async () => {
    const publicId = 'clubmatiq/v1/schadensmeldungen/bild';
    findOne.mockResolvedValue({ fotos: [{ url: 'https://res.cloudinary.com/test/image/authenticated/'+publicId+'.png', publicId, format: 'png', zustellung: 'authenticated' }] });
    fetchMock.mockResolvedValue(new Response(png, { headers: { 'Content-Type': 'application/octet-stream' } }));
    const result = await GET(event());
    expect(result.status).toBe(200);
    expect(signieren).toHaveBeenCalledWith(publicId, 'png', expect.objectContaining({ type: 'authenticated', resource_type: 'image', expires_at: expect.any(Number), attachment: false }));
    expect(fetchMock).toHaveBeenCalledWith('https://api.cloudinary.com/v1_1/test/image/download?signature=TEST', expect.objectContaining({ redirect: 'error' }));
    expect(result.headers.get('Location')).toBeNull();
    expect(result.headers.get('Content-Type')).toBe('image/png');
  });
  it.each([{ publicId: 'clubmatiq/fremd/schadensmeldungen/bild' }, { format: 'svg' }, { url }])('signiert keine ungültige authentifizierte Referenz %#', async (abweichung) => {
    const publicId = 'clubmatiq/v1/schadensmeldungen/bild';
    findOne.mockResolvedValue({ fotos: [{ url: 'https://res.cloudinary.com/test/image/authenticated/'+publicId+'.png', publicId, format: 'png', zustellung: 'authenticated', ...abweichung }] });
    expect((await GET(event())).status).toBe(404);
    expect(signieren).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('verweigert signierte URL auf fremder Origin', async () => {
    const publicId = 'clubmatiq/v1/schadensmeldungen/bild';
    findOne.mockResolvedValue({ fotos: [{ url: 'https://res.cloudinary.com/test/image/authenticated/'+publicId+'.png', publicId, format: 'png', zustellung: 'authenticated' }] });
    signieren.mockReturnValue('https://extern.example/v1_1/test/image/download?signature=TEST');
    expect((await GET(event())).status).toBe(502);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('verweigert fehlende Anmeldung und entzogenes Leserecht vor dem Datenbankzugriff', async () => {
    expect((await GET(event(null))).status).toBe(401);
    expect((await GET(event(benutzer, '0', id, []))).status).toBe(403);
    expect(findOne).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it.each([['01', id], ['-1', id], ['100', id], ['0', 'ungültig']])('verweigert ungültige Referenz', async (index, meldungId) => {
    expect((await GET(event(benutzer, index, meldungId))).status).toBe(404);
    expect(findOne).not.toHaveBeenCalled();
  });
  it('liefert Bild nur mit Vereins- und Eigentümerfilter sowie No-Store', async () => {
    const result = await GET(event());
    expect(result.status).toBe(200);
    expect(findOne).toHaveBeenCalledWith({ _id: new ObjectId(id), vereinId: 'v1', gemeldetVonId: 'u1' }, { projection: { fotos: 1 } });
    expect(fetchMock).toHaveBeenCalledWith(url, expect.objectContaining({ redirect: 'error', signal: expect.anything() }));
    expect(result.headers.get('Cache-Control')).toBe('private, no-store');
    expect(result.headers.get('Cross-Origin-Resource-Policy')).toBe('same-origin');
    expect(result.headers.get('Content-Type')).toBe('image/png');
    expect(new Uint8Array(await result.arrayBuffer())).toEqual(png);
  });
  it('erlaubt Admin den Vereinsfilter ohne Eigentümerbeschränkung und ältere String-Fotos', async () => {
    findOne.mockResolvedValue({ fotos: [url] });
    expect((await GET(event({ ...benutzer, rolle: 'admin' }))).status).toBe(200);
    expect(findOne).toHaveBeenCalledWith({ _id: new ObjectId(id), vereinId: 'v1' }, { projection: { fotos: 1 } });
  });
  it.each([null, {}, { fotos: [] }, { fotos: ['https://fremd.example/bild.png'] }, { fotos: ['https://res.cloudinary.com/fremd/image/upload/bild.png'] }])('verweigert fremde oder fehlende Foto-Referenzen %#', async (meldung) => {
    findOne.mockResolvedValue(meldung);
    expect((await GET(event())).status).toBe(404);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('verweigert ungültiges Bildformat', async () => {
    fetchMock.mockResolvedValue(new Response('html', { headers: { 'Content-Type': 'text/html' } }));
    expect((await GET(event())).status).toBe(502);
    fetchMock.mockResolvedValue(new Response('fake', { headers: { 'Content-Type': 'image/png' } }));
    expect((await GET(event())).status).toBe(502);
  });
  it.each(['image/jpeg', 'image/webp'])('liefert gültiges %s aus', async typ => {
    const bytes = typ === 'image/jpeg' ? new Uint8Array([255,216,255,0]) : new TextEncoder().encode('RIFF1234WEBP');
    fetchMock.mockResolvedValue(new Response(bytes, { headers: { 'Content-Type': typ } }));
    expect((await GET(event())).status).toBe(200);
  });
  it('verweigert übergrosse Bilder mit und ohne Längenheader', async () => {
    fetchMock.mockResolvedValue(new Response(png, { headers: { 'Content-Type': 'image/png', 'Content-Length': String(MAX_BILDDATEI_BYTES + 1) } }));
    expect((await GET(event())).status).toBe(502);
    fetchMock.mockResolvedValue(new Response(new Uint8Array(MAX_BILDDATEI_BYTES + 1), { headers: { 'Content-Type': 'image/png' } }));
    expect((await GET(event())).status).toBe(502);
  });
  it('liefert bei Provider- und DB-Fehler eine generische Antwort', async () => {
    fetchMock.mockRejectedValueOnce(new Error('intern'));
    expect((await GET(event())).status).toBe(502);
    findOne.mockRejectedValueOnce(new Error('DB'));
    expect((await GET(event())).status).toBe(502);
  });
});
