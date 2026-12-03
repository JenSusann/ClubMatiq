import { describe, expect, it, vi } from 'vitest';
vi.mock('../../../src/lib/server/mongodb', () => ({
  db: { collection: () => { throw new Error('Unerwarteter Datenbankzugriff'); } },
  client: { startSession: () => { throw new Error('Unerwartete Transaktion'); } }
}));
import { POST as verkauf } from '../../../src/routes/api/vereinskleider/+server';
import { POST as storno } from '../../../src/routes/api/vereinskleider/stornierungen/+server';
import { POST as artikel } from '../../../src/routes/api/artikel/+server';
import { POST as inventur } from '../../../src/routes/api/inventuren/+server';
import { POST as teilzahlung } from '../../../src/routes/api/vereinskleider/teilzahlung/+server';
import { POST as excel } from '../../../src/routes/api/vereinskleider/bestellungen/excel/+server';

function event(rolle: string | null) {
  return {
    locals: { benutzer: rolle === null ? null : { id: '507f1f77bcf86cd799439011', vereinId: '507f1f77bcf86cd799439012', rolle } },
    request: new Request('http://localhost/api/test', { method: 'POST', body: '{}' })
  } as never;
}

describe('Kassier: direkte API-Zugriffe (#79)', () => {
  it.each([verkauf, storno, artikel, inventur])('verweigert operative Schreibaktion vor Datenbankzugriff', async handler => {
    expect((await handler(event('kassier'))).status).toBe(403);
  });
  it.each([teilzahlung, excel])('erlaubt Finanzaktion bis zur Eingabevalidierung', async handler => {
    expect((await handler(event('kassier'))).status).toBe(400);
    expect((await handler(event('mitglied'))).status).toBe(403);
    expect((await handler(event('leiter'))).status).toBe(403);
    expect((await handler(event(null))).status).toBe(401);
  });
});
