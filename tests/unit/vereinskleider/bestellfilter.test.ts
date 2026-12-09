import { describe, it, expect } from 'vitest';
import { bestellungenFiltern, standardBestellfilter, verfuegbarkeitsstatus, type Bestellfilter } from '../../../src/lib/vereinskleider-bestellfilter';

const basis = { artikelId:'a', artikelname:'Shirt', groesseId:'s' as string | null, kaeufer:'Ada', riegen:['TI','TV'], status:'offen', zahlungsstatus:'bezahlt', erstelltAm:'2026-11-29T23:30:00Z', offen:3 };
const daten = [basis, {...basis, groesseId:'m', kaeufer:'Ben', riegen:['TU'], status:'teilweise', zahlungsstatus:'offen', offen:2}, {...basis, artikelId:'b', artikelname:'Tasche', groesseId:null, status:'abgeschlossen', offen:0}];
const filtern = (f: Partial<Bestellfilter> = {}) => bestellungenFiltern(daten, {...standardBestellfilter(), ...f}, id => id === null ? 'Ohne Grösse' : id.toUpperCase(), b => b === basis ? 3 : 1);
describe('Issue #149 – Bestellfilter', () => {
  it('behält offene und teilweise übergebene Bestellungen als Standard', () => expect(filtern()).toEqual(daten.slice(0,2)));
  it('zeigt alle Status', () => expect(filtern({status:'alle'})).toEqual(daten));
  it('findet mehrzeilige Bestellbemerkungen und toleriert Altdaten', () => {
    const mitBemerkung = {...basis, bemerkung:'Namensdruck\nSeparat verpacken'};
    expect(bestellungenFiltern([mitBemerkung, ...daten], {...standardBestellfilter(), suche:'NAMENSDRUCK'}, () => '', () => null)).toEqual([mitBemerkung]);
  });
  it('kombiniert Artikel und Grösse', () => expect(filtern({artikelId:'a',groesse:'m'})).toEqual([daten[1]]));
  it('findet Artikel ohne Grösse', () => expect(filtern({status:'alle',groesse:'ohne'})).toEqual([daten[2]]));
  it('kombiniert Käufer, Riege, Zahlung und Status', () => expect(filtern({mitglied:'Ada',riege:'TV',zahlungsstatus:'bezahlt',status:'offen'})).toEqual([basis]));
  it('liefert keine Ergebnisse bei widersprüchlichen Filtern', () => expect(filtern({mitglied:'Ada',riege:'TU'})).toEqual([]));
  it.each([' ADA ','shirt','TV','S'])('erhält Freitextsuche %s', suche => expect(filtern({suche})).toContain(basis));
  it('berücksichtigt Schweizer Kalendertag inklusive Grenzen', () => {
    expect(filtern({von:'2026-11-30',bis:'2026-11-30'})).toHaveLength(2);
    expect(filtern({bis:'2026-11-29'})).toEqual([]);
    expect(filtern({von:'2026-12-01'})).toEqual([]);
  });
  it('schliesst ungültige Daten bei Datumsfilter aus', () => expect(bestellungenFiltern([{...basis,erstelltAm:'ungültig'}], {...standardBestellfilter(),von:'2026-01-01'}, () => '', () => null)).toEqual([]));
  it('filtert Verfügbarkeit', () => {
    expect(filtern({verfuegbarkeit:'voll'})).toEqual([basis]);
    expect(filtern({verfuegbarkeit:'teilweise'})).toEqual([daten[1]]);
    expect(filtern({status:'alle',verfuegbarkeit:'erledigt'})).toEqual([daten[2]]);
  });
  it.each([[0,null,'erledigt'],[3,null,'unbekannt'],[3,3,'voll'],[3,1,'teilweise'],[3,0,'keine']] as const)('klassifiziert %s / %s', (offen,verfuegbar,status) => expect(verfuegbarkeitsstatus(offen,verfuegbar)).toBe(status));
  it('liefert unabhängige Standardfilter', () => { const f=standardBestellfilter(); f.suche='Ada'; expect(standardBestellfilter().suche).toBe(''); });
});
