import { describe, it, expect } from 'vitest';
import ExcelJS from 'exceljs';
import { erstelleBestellExcel, type ExcelBestellung } from '../../../src/lib/server/lieferantenbestellungen-excel';

const bestellung: ExcelBestellung = {
  _id: '123456789012345678901234', lieferantName: 'Lieferant A',
  status: 'bestellt', erstelltAm: new Date('2026-12-01T10:00:00Z'),
  bestelltAm: new Date('2026-12-02T10:00:00Z'),
  positionen: [
    { artikelname: 'T-Shirt', groesseId: 'm', menge: 3, geliefertMenge: 1, einzelpreis: 12.35 },
    { artikelname: 'Jacke', groesseId: 's', menge: 2 },
    { artikelname: 'Tasche', groesseId: null, menge: 1, einzelpreis: 0 }
  ]
};
async function lesen(bestellungen: ExcelBestellung[]) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await erstelleBestellExcel(bestellungen, new Map([['m', 'M']])));
  return workbook.getWorksheet('Lieferantenbestellungen')!;
}
describe('Lieferantenbestellungen Excel', () => {
  it('exportiert Bestellinformationen, Grössen und numerische Mengen und Beträge', async () => {
    const sheet = await lesen([bestellung]);
    expect(sheet.getCell('A2').value).toBe('Lieferant A');
    expect(sheet.getCell('B2').value).toBe(bestellung._id);
    expect(sheet.getCell('C2').value).toBe('2026-12-01');
    expect(sheet.getCell('D2').value).toBe('2026-12-02');
    expect(sheet.getCell('E2').value).toBe('Bestellt');
    expect(sheet.getCell('F2').value).toBe('T-Shirt');
    expect(sheet.getCell('G2').value).toBe('M');
    expect(sheet.getCell('H2').value).toBe(3);
    expect(sheet.getCell('I2').value).toBe(1);
    expect(sheet.getCell('J2').value).toBe(2);
    expect(sheet.getCell('K2').value).toBe(12.35);
    expect(sheet.getCell('L2').value).toBe(37.05);
    expect(sheet.getCell('L2').numFmt).toContain('CHF');
  });
  it('unterscheidet fehlende Preise von einem echten Nullpreis', async () => {
    const sheet = await lesen([bestellung]);
    expect(sheet.getCell('G3').value).toBe('Unbekannte Grösse');
    expect(sheet.getCell('K3').value).toBeNull();
    expect(sheet.getCell('L3').value).toBeNull();
    expect(sheet.getCell('G4').value).toBe('Ohne Grösse');
    expect(sheet.getCell('K4').value).toBe(0);
    expect(sheet.getCell('L4').value).toBe(0);
  });
  it.each([-1, NaN, Infinity, null])('lässt ungültige oder fehlende Preise leer: %s', async (einzelpreis) => {
    const sheet = await lesen([{ ...bestellung, positionen: [{ ...bestellung.positionen[0], einzelpreis }] }]);
    expect(sheet.getCell('K2').value).toBeNull();
    expect(sheet.getCell('L2').value).toBeNull();
  });
  it('exportiert mehrere Lieferanten und historische Bestellungen', async () => {
    const sheet = await lesen([bestellung, { ...bestellung, _id: '234567890123456789012345', lieferantName: 'Lieferant B', status: 'geliefert', bestelltAm: null }, { ...bestellung, status: 'entwurf', lieferantName: null }]);
    expect(sheet.rowCount).toBe(10);
    expect(sheet.getCell('A5').value).toBe('Lieferant B');
    expect(sheet.getCell('E5').value).toBe('Geliefert');
    expect(sheet.getCell('D5').value).toBeNull();
    expect(sheet.getCell('A8').value).toBe('Unbekannter Lieferant');
    expect(sheet.getCell('E8').value).toBe('Entwurf');
  });
});
