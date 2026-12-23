import { describe, it, expect } from 'vitest';
import { validiereRollenprofil, eigeneRollenAktiv } from '../../src/lib/server/rollenmodell';
const basis = {name:'  Material  Team ', beschreibung:' Test ', berechtigungen:['inventar:lesen']};
describe('Rollenmodell #99', () => {
  it('normalisiert Namen und Beschreibung', () => expect(validiereRollenprofil(basis)).toEqual({name:'Material Team',namensschluessel:'material team',beschreibung:'Test',berechtigungen:['inventar:lesen']}));
  it.each([null, [], {}, {...basis,vereinId:'fremd'}, {...basis,name:42}, {...basis,beschreibung:42}, {...basis,name:''}, {...basis,name:'ADMIN'}, {...basis,name:'a\nb'}, {...basis,name:'a'.repeat(81)}, {...basis,beschreibung:'a'.repeat(1001)}])('verweigert ungültige Profile %j', wert => expect(() => validiereRollenprofil(wert)).toThrow());
  it.each([null, undefined, {}, {eigeneRollenAktiv:false}, {eigeneRollenAktiv:'true'}])('bleibt standardmässig deaktiviert %j', verein => expect(eigeneRollenAktiv(verein)).toBe(false));
  it('aktiviert nur explizites true', () => expect(eigeneRollenAktiv({eigeneRollenAktiv:true})).toBe(true));
});
