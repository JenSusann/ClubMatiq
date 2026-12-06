export type ManuelleMitgliedsdaten = {
  vorname: string;
  nachname: string;
  anrede: string;
  adresse: string;
  plz: string;
  ort: string;
  riegen: string[];
};

export function validiereManuellesMitglied(eingabe: unknown): ManuelleMitgliedsdaten {
  if (!eingabe || typeof eingabe !== 'object' || Array.isArray(eingabe)) {
    throw new Error('Ungültige Mitgliederdaten.');
  }
  const daten = eingabe as Record<string, unknown>;
  function feld(name: string, max: number, pflicht = false): string {
    const roh = daten[name];
    if (roh === undefined && !pflicht) return '';
    if (typeof roh !== 'string') throw new Error('Ungültiges Feld: ' + name);
    const wert = roh.trim();
    if ((pflicht && !wert) || wert.length > max) throw new Error('Ungültiges Feld: ' + name);
    return wert;
  }
  const riegen = daten.riegen === undefined ? [] : daten.riegen;
  if (!Array.isArray(riegen) || riegen.length > 100 || riegen.some(r => typeof r !== 'string' || !r.trim() || r.length > 200)) {
    throw new Error('Ungültige Riegenzuordnung.');
  }
  return {
    vorname: feld('vorname', 100, true),
    nachname: feld('nachname', 100, true),
    anrede: feld('anrede', 50),
    adresse: feld('adresse', 250),
    plz: feld('plz', 20),
    ort: feld('ort', 100),
    riegen: [...new Set((riegen as string[]).map(r => r.trim()))]
  };
}
