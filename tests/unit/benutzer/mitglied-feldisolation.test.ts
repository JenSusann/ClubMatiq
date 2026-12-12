import { expect, it } from 'vitest';
import { validiereManuellesMitglied } from '../../../src/lib/server/manuelle-mitglieder';
it('übernimmt keine geschützten Felder aus verschachtelten Mitgliederdaten', () => {
 const daten = validiereManuellesMitglied({vorname:'Test',nachname:'Person',aktiv:false,vereinId:'fremd',herkunft:'clubdesk',erstbezugsRabattIds:['x'],rolle:'admin'});
 expect(daten).toEqual({vorname:'Test',nachname:'Person',anrede:'',adresse:'',plz:'',ort:'',riegen:[]});
});
