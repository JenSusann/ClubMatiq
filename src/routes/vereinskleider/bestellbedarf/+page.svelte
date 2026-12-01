<script lang="ts">
  import { onMount } from 'svelte';
  type Bedarf = { artikelId: string; artikelname: string; groesseId: string | null; kategorieId: string | null; lieferantId: string | null; lieferantName: string | null; offen: number; bestand: number | null; reserviert: number; verfuegbar: number; ausstehend: number; entwurf: number; nachbestellen: number };
  type Stammdatum = { _id: string; name?: string; bezeichnung?: string };
  let bedarf = $state<Bedarf[]>([]);
  let groessen = $state<Stammdatum[]>([]);
  let kategorien = $state<Stammdatum[]>([]);
  let suche = $state('');
  let kategorie = $state('');
  let groesse = $state('');
  let lieferant = $state('');
  let nurFehlmengen = $state(false);
  let laden = $state(true);
  let fehler = $state('');
  const offene = $derived(bedarf.filter(p => p.offen > 0));
  const lieferanten = $derived([...new Map(offene.filter(p => p.lieferantId).map(p => [p.lieferantId!, p.lieferantName ?? 'Unbekannt'])).entries()]);
  const sichtbar = $derived(offene.filter(p =>
    p.artikelname.toLocaleLowerCase('de-CH').includes(suche.trim().toLocaleLowerCase('de-CH')) &&
    (!kategorie || p.kategorieId === kategorie) &&
    (!groesse || (p.groesseId ?? '-') === groesse) &&
    (!lieferant || (p.lieferantId ?? '-') === lieferant) &&
    (!nurFehlmengen || p.nachbestellen > 0)));
  const summe = $derived(sichtbar.reduce((s,p) => s + p.nachbestellen, 0));
  function name(liste: Stammdatum[], id: string | null) {
    if (!id) return '–';
    const eintrag = liste.find(p => p._id === id);
    return eintrag?.bezeichnung ?? eintrag?.name ?? id;
  }
  async function ladenDaten() {
    laden = true; fehler = '';
    try {
      const antworten = await Promise.all(['/api/vereinskleider/sammelbestellungen', '/api/groessen', '/api/kategorien'].map(p => fetch(p)));
      if (antworten.some(a => !a.ok)) throw new Error('Bestellbedarf oder Stammdaten konnten nicht geladen werden.');
      const [daten, g, k] = await Promise.all(antworten.map(a => a.json()));
      bedarf = daten.bedarf;
      groessen = Array.isArray(g) ? g : g.groessen ?? [];
      kategorien = Array.isArray(k) ? k : k.kategorien ?? [];
    } catch (e) { fehler = e instanceof Error ? e.message : 'Laden fehlgeschlagen.'; }
    finally { laden = false; }
  }
  onMount(() => { void ladenDaten(); });
</script>
<svelte:head><title>Bestellbedarf – ClubMatiq</title></svelte:head>
<main>
  <a href="/vereinskleider">← Vereinskleider</a>
  <header><div><h1>Bestellbedarf</h1><p>Offene Kundenbestellungen mit Lagerbestand und Lieferantenbestellungen abgleichen.</p></div><button onclick={ladenDaten} disabled={laden}>Aktualisieren</button></header>
  {#if fehler}<p role="alert" class="fehler">{fehler}</p>{/if}
  {#if laden}<p role="status">Bestellbedarf wird geladen …</p>
  {:else if !fehler}
    <section class="kennzahlen" aria-label="Gefilterte Übersicht">
      <div><span>Positionen</span><strong>{sichtbar.length}</strong></div>
      <div><span>Offene Stücke</span><strong>{sichtbar.reduce((s,p) => s+p.offen,0)}</strong></div>
      <div><span>Nachbestellen</span><strong>{summe}</strong></div>
    </section>
    <section class="filter" aria-label="Filter">
      <label>Artikel<input bind:value={suche} placeholder="Artikel suchen" /></label>
      <label>Kategorie<select bind:value={kategorie}><option value="">Alle</option>{#each kategorien as k}<option value={k._id}>{k.name ?? k.bezeichnung}</option>{/each}</select></label>
      <label>Grösse<select bind:value={groesse}><option value="">Alle</option><option value="-">Ohne Grösse</option>{#each groessen as g}<option value={g._id}>{g.bezeichnung ?? g.name}</option>{/each}</select></label>
      <label>Lieferant<select bind:value={lieferant}><option value="">Alle</option><option value="-">Ohne Lieferant</option>{#each lieferanten as [id, titel]}<option value={id}>{titel}</option>{/each}</select></label>
      <label class="check"><input type="checkbox" bind:checked={nurFehlmengen} /> Nur Nachbestellbedarf</label>
    </section>
    <p class="hinweis">Der freie Bestand berücksichtigt Reservierungen und die Anprobierreserve. Entwürfe werden separat von bereits bestellten Mengen angezeigt.</p>
    <div class="tabelle" tabindex="0" role="region" aria-label="Bestellbedarf">
      <table><thead><tr><th>Artikel / Grösse</th><th>Lieferant</th><th>Offen</th><th>Bestand</th><th>Reserviert</th><th>Frei</th><th>Bestellt</th><th>Entwurf</th><th>Nachbestellen</th></tr></thead>
      <tbody>{#each sichtbar as p (p.artikelId + ':' + (p.groesseId ?? ''))}
        <tr><td><strong>{p.artikelname}</strong><small>{name(groessen,p.groesseId)} · {name(kategorien,p.kategorieId)}</small></td><td>{p.lieferantName ?? '–'}</td><td>{p.offen}</td><td>{p.bestand ?? 'Unbekannt'}</td><td>{p.reserviert}</td><td>{p.verfuegbar}</td><td>{p.ausstehend}</td><td>{p.entwurf}</td><td class:fehlend={p.nachbestellen > 0}>{p.nachbestellen}</td></tr>
      {:else}<tr><td colspan="9">Keine passenden offenen Bestellungen.</td></tr>{/each}</tbody></table>
    </div>
  {/if}
</main>
<style>
  main{max-width:1400px;margin:32px auto;padding:20px;color:#172b4d}
  header{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;margin:20px 0}
  h1{margin:0;font-size:30px} p{line-height:1.5;color:#475569}
  a{color:#2563eb} button,input,select{font:inherit;padding:9px 12px;border:1px solid #cbd5e1;border-radius:8px;background:white;color:#172b4d}
  button{cursor:pointer} button:disabled{opacity:.5}
  .kennzahlen,.filter{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:14px;margin:20px 0}
  .kennzahlen div{background:white;border:1px solid #e2e8f0;border-radius:12px;padding:18px;display:grid;gap:8px}
  .kennzahlen strong{font-size:26px}.kennzahlen span,small{color:#64748b}
  label{display:grid;gap:6px;font-weight:600}.check{display:flex;align-items:center;align-self:end;padding:10px 0}
  .tabelle{overflow:auto;border:1px solid #e2e8f0;border-radius:12px;max-height:65vh}
  table{width:100%;border-collapse:collapse;background:white;font-size:15px}
  th,td{padding:12px;text-align:right;border-bottom:1px solid #e2e8f0;white-space:nowrap}
  th{position:sticky;top:0;background:#f1f5f9} th:nth-child(-n+2),td:nth-child(-n+2){text-align:left}
  small{display:block;margin-top:4px}.fehlend,.fehler{color:#b91c1c;font-weight:700}
  .hinweis{font-size:14px}
</style>
