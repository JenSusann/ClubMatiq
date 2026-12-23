import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const page = readFileSync('src/routes/vereinskleider/preiskorrekturen/+page.svelte', 'utf8');
describe('Preiskorrektur UI (#206)', () => {
  it('trennt Vorschau, Vorbereitung und verbindliche Buchung', () => {
    for (const endpoint of ['vorschau', 'vorbereiten', 'ausfuehren'])
      expect(page).toContain('/api/vereinskleider/preiskorrekturen/' + endpoint);
    expect(page).toContain('!vorbereitet || !bestaetigt || gebucht');
    expect(page).toContain('r.totalRappen !== total');
  });
  it('unterstützt Ausschluss und Wiederaufnahme', () => {
    expect(page).toContain('fingerabdruck: vorschau!.fingerabdruck');
    expect(page).toContain('auftragId, ausgeschlossen');
    expect(page).toContain('/status?auftragId=');
  });
  it('trennt zukünftige Preise von der historischen Buchung', () => {
    expect(page).toContain('!gebucht || !preisBestaetigt');
    expect(page).toContain('!wiederaufnahme && darfZukunft');
    expect(page).toContain('/preiskorrekturen/zukunftspreise');
  });
  it('verlinkt Gutschriften mit der ursprünglichen Rechnung', () => {
    expect(page).toContain('/pdf?gutschriftId=');
    expect(page).toContain('g.rechnungsnummer');
  });
});
