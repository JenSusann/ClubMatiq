import { describe, it, expect } from 'vitest';
import { verfuegbareGruppen } from '../../src/lib/gruppenauswahl';

const gruppen = [{gruppe:'Jugend',funktion:null},{gruppe:'Jugend',funktion:'Leitung'},{gruppe:'Aktive',funktion:null}];
const zuordnungen = [{...gruppen[0],riegeId:'a'}];
describe('Gruppenauswahl', () => {
  it('blendet nur bereits zugeordnete Kombinationen der gewählten Riege aus', () => expect(verfuegbareGruppen(gruppen,zuordnungen,'a')).toEqual(gruppen.slice(1)));
  it('erlaubt dieselbe Gruppe in einer weiteren Riege', () => expect(verfuegbareGruppen(gruppen,zuordnungen,'b')).toEqual(gruppen));
  it('zeigt entfernte Zuordnungen wieder an', () => expect(verfuegbareGruppen(gruppen,[],'a')).toEqual(gruppen));
  it('sucht nach Funktion unabhängig von Grossschreibung', () => expect(verfuegbareGruppen(gruppen,zuordnungen,'a',' LEITUNG ')).toEqual([gruppen[1]]));
  it('sucht nach Gruppe', () => expect(verfuegbareGruppen(gruppen,[],'a','aktive')).toEqual([gruppen[2]]));
  it('zeigt ohne Riegenwahl alle Gruppen', () => expect(verfuegbareGruppen(gruppen,zuordnungen,'')).toEqual(gruppen));
});
