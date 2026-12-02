import { afterEach, describe, expect, it, vi } from 'vitest';
import { zurEingabemaske } from '../../src/lib/zurEingabemaske';

vi.mock('svelte', () => ({ tick: vi.fn(async () => {}) }));

afterEach(() => vi.unstubAllGlobals());

describe('zurEingabemaske', () => {
  function umgebung(reduziert = false, vorhanden = true) {
    const maske = { isConnected: true, setAttribute: vi.fn(), style: { scrollMarginTop: '' }, focus: vi.fn(), scrollIntoView: vi.fn() };
    const getElementById = vi.fn(() => vorhanden ? maske : null);
    vi.stubGlobal('document', { getElementById });
    vi.stubGlobal('window', { matchMedia: vi.fn(() => ({ matches: reduziert })) });
    return { maske, getElementById };
  }

  it('fokussiert und scrollt zur ausgewählten Maske', async () => {
    const { maske, getElementById } = umgebung();
    await zurEingabemaske('zahlung-formular');
    expect(getElementById).toHaveBeenCalledWith('zahlung-formular');
    expect(maske.focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(maske.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
  });

  it('respektiert reduzierte Bewegung', async () => {
    const { maske } = umgebung(true);
    await zurEingabemaske('retoure-formular');
    expect(maske.scrollIntoView).toHaveBeenCalledWith({ behavior: 'instant', block: 'start' });
  });

  it('ignoriert eine inzwischen geschlossene Maske', async () => {
    const { maske } = umgebung(false, false);
    await zurEingabemaske('geschlossen');
    expect(maske.focus).not.toHaveBeenCalled();
    expect(maske.scrollIntoView).not.toHaveBeenCalled();
  });

  it('funktioniert beim erneuten Öffnen', async () => {
    const { maske } = umgebung();
    await zurEingabemaske('zahlung-formular');
    await zurEingabemaske('zahlung-formular');
    expect(maske.scrollIntoView).toHaveBeenCalledTimes(2);
  });
});
