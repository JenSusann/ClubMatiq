import { validiereRollenrechte } from './rollenprofile';
import type { Berechtigung } from './berechtigungen';

export type RollenprofilDaten = {
  name: string;
  namensschluessel: string;
  beschreibung: string;
  berechtigungen: Berechtigung[];
};

export type Rollenprofil = RollenprofilDaten & {
  vereinId: string;
  revision: number;
  erstelltAm: Date;
  erstelltVon: string;
  geaendertAm: Date;
  geaendertVon: string;
};

const reserviert = new Set(['admin','administrator','administratorin','materialverantwortlich','leiter','mitglied','kassier','kassierin']);

export function validiereRollenprofil(wert: unknown): RollenprofilDaten {
  if (!wert || typeof wert !== 'object' || Array.isArray(wert)) throw new Error('Ungültiges Rollenprofil.');
  const d = wert as Record<string, unknown>;
  if (Object.keys(d).some(k => !['name','beschreibung','berechtigungen'].includes(k))) throw new Error('Unbekannte Rollenfelder.');
  if (typeof d.name !== 'string' || typeof d.beschreibung !== 'string') throw new Error('Name und Beschreibung müssen Text sein.');
  const name = d.name.normalize('NFKC').trim().replace(/ +/g, ' ');
  const beschreibung = d.beschreibung.trim();
  const namensschluessel = name.toLocaleLowerCase('de-CH');
  if (!name || name.length > 80 || /[\u0000-\u001f\u007f]/.test(name) || reserviert.has(namensschluessel)) throw new Error('Ungültiger oder reservierter Rollenname.');
  if (beschreibung.length > 1000) throw new Error('Beschreibung zu lang.');
  return { name, namensschluessel, beschreibung, berechtigungen: validiereRollenrechte(d.berechtigungen) };
}

export function eigeneRollenAktiv(verein: unknown): boolean {
  return !!verein && typeof verein === 'object' && (verein as Record<string, unknown>).eigeneRollenAktiv === true;
}
