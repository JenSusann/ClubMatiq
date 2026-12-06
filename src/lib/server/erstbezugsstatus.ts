export type Anspruchsregel = {
  _id: { toString(): string };
  name: string;
  anspruchsgruppe?: string;
  artikelIds?: string[];
  kategorieIds?: string[];
  riegen?: string[];
  aktiv?: boolean;
  gueltigAb?: string | null;
  gueltigBis?: string | null;
  rabattart?: string;
  geltungsbereich?: string;
  maximaleMenge?: number | null;
};
export type Anspruchsartikel = { _id: { toString(): string }; kategorieId?: string };
export function erstbezugsstatus(
  mitglied: { aktiv: boolean; riegen?: string[]; erstbezugsRabattIds?: string[] },
  regeln: Anspruchsregel[], artikel: Anspruchsartikel[], heute: string
) {
  const gruppen = new Map<string, Anspruchsregel[]>();
  for (const regel of regeln) {
    const id = regel.anspruchsgruppe ? 'gruppe:' + regel.anspruchsgruppe : regel._id.toString();
    gruppen.set(id, [...(gruppen.get(id) ?? []), regel]);
  }
  return [...gruppen].map(([id, gruppe]) => {
    const nachweise = new Set([id, ...gruppe.flatMap(r => [
      r._id.toString(), ...(r.artikelIds ?? []),
      ...artikel.filter(a => a.kategorieId && r.kategorieIds?.includes(a.kategorieId)).map(a => a._id.toString())
    ])]);
    const beansprucht = mitglied.erstbezugsRabattIds?.some(n => nachweise.has(n));
    const berechtigt = mitglied.aktiv && gruppe.some(r =>
      r.aktiv !== false && (!r.gueltigAb || heute >= r.gueltigAb) &&
      (!r.gueltigBis || heute <= r.gueltigBis) &&
      r.rabattart === 'fixpreis' && r.geltungsbereich !== 'warenkorb' && r.maximaleMenge === 1 &&
      (!r.riegen?.length || r.riegen.some(n => mitglied.riegen?.includes(n)))
    );
    return { id, name: gruppe.map(r => r.name).join(' / '),
      status: beansprucht ? 'beansprucht' : berechtigt ? 'verfuegbar' : 'nicht_berechtigt',
      nachweisIds: [...nachweise] };
  });
}
