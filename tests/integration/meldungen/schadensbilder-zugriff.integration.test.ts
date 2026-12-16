import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  findOne: vi.fn(),
  fetch: vi.fn()
}));
vi.mock('../../../src/lib/server/mongodb', () => ({
  db: { collection: () => ({ findOne: mocks.findOne }) }
}));
vi.mock('../../../src/lib/server/berechtigungen', () => ({
  rechteEnthalten: (_rolle: string, recht: string) => recht === 'meldungen:lesen'
}));
vi.mock('cloudinary', () => ({
  v2: { config: vi.fn(), utils: { private_download_url: vi.fn() } }
}));

import { GET } from '../../../src/routes/api/meldungen/[id]/fotos/[index]/+server';

const meldungId = '507f1f77bcf86cd799439011';
const benutzer = { id: 'u1', vereinId: 'v1', rolle: 'mitglied' };
const aufruf = (user: typeof benutzer | null, id = meldungId, index = '0') =>
  GET({ locals: { benutzer: user }, params: { id, index } } as never);

describe('Schadensbilder: Mandantentrennung und Zugriffsschutz', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.findOne.mockResolvedValue(null);
    vi.stubGlobal('fetch', mocks.fetch);
  });
  it('verweigert anonymen Zugriff ohne Datenbank- oder Provider-Aufruf', async () => {
    expect((await aufruf(null)).status).toBe(401);
    expect(mocks.findOne).not.toHaveBeenCalled();
    expect(mocks.fetch).not.toHaveBeenCalled();
  });
  it('verweigert ungültige Meldungs-IDs und Bildindizes', async () => {
    expect((await aufruf(benutzer, 'ungueltig')).status).toBe(404);
    expect((await aufruf(benutzer, meldungId, '../1')).status).toBe(404);
    expect(mocks.findOne).not.toHaveBeenCalled();
  });
  it('erzwingt Vereins- und Eigentümerfilter bereits in der Datenbankabfrage', async () => {
    expect((await aufruf(benutzer)).status).toBe(404);
    expect(mocks.findOne).toHaveBeenCalledWith(
      expect.objectContaining({ vereinId: 'v1', gemeldetVonId: 'u1' }),
      expect.objectContaining({ projection: { fotos: 1 } })
    );
    expect(mocks.fetch).not.toHaveBeenCalled();
  });
  it('verweigert fremde Vereinsmeldungen auch bei gültiger Bild-ID', async () => {
    mocks.findOne.mockResolvedValue(null);
    expect((await aufruf({ ...benutzer, vereinId: 'fremder-verein' })).status).toBe(404);
    expect(mocks.findOne).toHaveBeenCalledWith(
      expect.objectContaining({ vereinId: 'fremder-verein', gemeldetVonId: 'u1' }),
      expect.anything()
    );
    expect(mocks.fetch).not.toHaveBeenCalled();
  });
  it('gibt für fehlende Fotos keine Cloudinary-Referenz preis', async () => {
    mocks.findOne.mockResolvedValue({ fotos: [] });
    const antwort = await aufruf(benutzer);
    expect(antwort.status).toBe(404);
    expect(await antwort.text()).not.toContain('cloudinary');
    expect(mocks.fetch).not.toHaveBeenCalled();
  });
});
