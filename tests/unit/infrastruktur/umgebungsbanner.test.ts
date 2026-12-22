import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'svelte/server';

const { collection } = vi.hoisted(() => ({ collection: vi.fn() }));
vi.mock('../../../src/lib/server/mongodb', () => ({ db: { collection } }));

import { load } from '../../../src/routes/+layout.server';
import Umgebungsbanner from '../../../src/lib/Umgebungsbanner.svelte';

const event = () => ({
  locals: { benutzer: null },
  depends: vi.fn()
}) as unknown as Parameters<typeof load>[0];

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe('Umgebungskennzeichnung im Layout', () => {
  it.each([
    ['clubmatiq_dev', true, false, 'DEV-UMGEBUNG'],
    ['clubmatiq_demo', false, true, 'DEMO-UMGEBUNG'],
    ['clubmatiq', false, false, null],
    ['clubmatiq_test', false, false, null],
    [undefined, false, false, null],
    ['clubmatiq_dev_backup', false, false, null]
  ] as const)('kennzeichnet %s ausschliesslich anhand der Serverkonfiguration', async (dbName, dev, demo, text) => {
    vi.stubEnv('MONGODB_DB_NAME', dbName);
    const data = await load(event());
    expect(data).toMatchObject({ demo, dev });
    expect(collection).not.toHaveBeenCalled();
    const html = render(Umgebungsbanner, { props: { demo, dev } }).body;
    if (text) expect(html).toContain(text);
    if (!dev) expect(html).not.toContain('DEV-UMGEBUNG');
    if (!demo) expect(html).not.toContain('DEMO-UMGEBUNG');
  });

  it('erhält den DEMO-Hinweis bei widersprüchlichen Daten', () => {
    const html = render(Umgebungsbanner, { props: { demo: true, dev: true } }).body;
    expect(html).toContain('Externe Integrationen sind deaktiviert');
    expect(html).not.toContain('DEV-UMGEBUNG');
  });
});
