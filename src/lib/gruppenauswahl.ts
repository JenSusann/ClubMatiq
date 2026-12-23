export type Gruppe = { gruppe: string; funktion: string | null };
type Zuordnung = Gruppe & { riegeId: string };

export function verfuegbareGruppen(gruppen: Gruppe[], zuordnungen: Zuordnung[], riegeId: string, suche = '') {
  const suchtext = suche.trim().toLocaleLowerCase('de-CH');
  return gruppen.filter(g =>
    (!riegeId || !zuordnungen.some(z => z.riegeId === riegeId && z.gruppe === g.gruppe && z.funktion === g.funktion)) &&
    (!suchtext || (g.gruppe + ' ' + (g.funktion ?? 'ohne Funktion')).toLocaleLowerCase('de-CH').includes(suchtext))
  );
}
