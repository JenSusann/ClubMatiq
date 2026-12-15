import { describe, expect, it, vi } from 'vitest';
vi.mock('../../../src/lib/server/mongodb', () => ({ db: { collection: vi.fn() }, client: {} }));
import { GET, POST } from '../../../src/routes/api/meldungen/+server';
import { PATCH } from '../../../src/routes/api/meldungen/[id]/+server';
import { db } from '../../../src/lib/server/mongodb';
const locals = { benutzer: { rolle: 'mitglied', vereinId: 'v1', id: 'u1' }, effektiveBerechtigungen: [] };
describe('Schadensmeldungen: eingeschränkte Profile', () => {
  it('verweigert Lesen, Erstellen und Bearbeiten ohne Rechte vor Datenbankzugriff', async () => {
    expect((await GET({ locals } as never)).status).toBe(403);
    expect((await POST({ locals } as never)).status).toBe(403);
    expect((await PATCH({ locals } as never)).status).toBe(403);
    expect(db.collection).not.toHaveBeenCalled();
  });
});
