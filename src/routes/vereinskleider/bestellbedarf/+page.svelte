<script lang="ts">
  import TabellenScroll from '../../../lib/TabellenScroll.svelte';
  import { page } from '$app/state';
  import type { Berechtigung } from '../../../lib/server/berechtigungen';
  import { verwendeRollenVorschau } from '../../../lib/rollenVorschau.svelte';
  const vorschau = verwendeRollenVorschau();
  const profil = $derived(page.data.benutzer?.rolle === 'admin' && vorschau.profil ? vorschau.profil.berechtigungen as Berechtigung[] : page.data.eigenesRollenprofil ? (page.data.effektiveBerechtigungen ?? []) as Berechtigung[] : null);
  const darfEntwurf = $derived(profil !== null ? profil.includes('kleiderlieferantenbestellungen:erstellen') || profil.includes('kleiderlieferantenbestellungen:verwalten') || profil.includes('verkauf:verwalten') : ['admin','materialverantwortlich'].includes(page.data.benutzer?.rolle === 'admin' ? vorschau.rolle ?? 'admin' : page.data.benutzer?.rolle ?? ''));
  const darfExport = $derived(profil !== null ? profil.includes('kleiderbestellbedarf:exportieren') || profil.includes('verkauf:verwalten') : ['admin','materialverantwortlich'].includes(page.data.benutzer?.rolle === 'admin' ? vorschau.rolle ?? 'admin' : page.data.benutzer?.rolle ?? ''));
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
  let auswahl = $state<Record<string, number>>({});
  let alternativLieferant = $state('');
  let alleLieferanten = $state<Stammdatum[]>([]);
  let entwurfOffen = $state(false);
  let speichern = $state(false);
  let exportLaeuft = $state(false);
  async function excelExport() {
    if (!darfExport) return;
    if (exportLaeuft) return;
    exportLaeuft = true; meldung = '';
    try {
      const parameter = new URLSearchParams({ suche, kategorie, groesse, lieferant, nurFehlmengen: String(nurFehlmengen) });
      const antwort = await fetch('/api/vereinskleider/bestellbedarf/excel?' + parameter.toString());
      if (!antwort.ok) throw new Error('Excel-Export fehlgeschlagen.');
      const url = URL.createObjectURL(await antwort.blob());
      const a = document.createElement('a');
      a.href = url; a.download = 'ClubMatiq_Bestellbedarf.xlsx';
      document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    } catch (e) { meldung = e instanceof Error ? e.message : 'Excel-Export fehlgeschlagen.'; }
    finally { exportLaeuft = false; }
  }
  let meldung = $state('');
  const key = (p: Bedarf) => p.artikelId + ':' + (p.groesseId ?? '');
  function waehlen(p: Bedarf, aktiv: boolean) {
    if (aktiv) auswahl[key(p)] = p.nachbestellen;
    else delete auswahl[key(p)];
  }
  async function entwurfErstellen() {
    if (!darfEntwurf || speichern || !gewaehlt.length || !auswahlLieferant) return;
    if (gewaehlt.some(p => p.lieferantId !== auswahlLieferant || !Number.isSafeInteger(auswahl[key(p)]) || auswahl[key(p)] < 1 || auswahl[key(p)] > p.nachbestellen)) {
      meldung = 'Bitte gültige Mengen und Positionen desselben Lieferanten auswählen.'; return;
    }
    speichern = true; meldung = '';
    try {
      const antwort = await fetch('/api/vereinskleider/sammelbestellungen', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nurBestellbedarf: true, lieferantId: alternativLieferant || auswahlLieferant, positionen: gewaehlt.map(p => ({ artikelId: p.artikelId, groesseId: p.groesseId, menge: auswahl[key(p)] })) })
      });
      const daten = await antwort.json();
      if (!antwort.ok) throw new Error(daten.fehler ?? 'Entwurf konnte nicht erstellt werden.');
      auswahl = {}; entwurfOffen = false;
      await ladenDaten();
      meldung = 'Lieferantenbestellungsentwurf erstellt.';
    } catch (e) { meldung = e instanceof Error ? e.message : 'Speichern fehlgeschlagen.'; }
    finally { speichern = false; }
  }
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
  const gewaehlt = $derived(offene.filter(p => Object.hasOwn(auswahl, key(p))));
  const auswahlLieferant = $derived(gewaehlt[0]?.lieferantId ?? null);
  function auswahlHinweis(p: Bedarf): string {
    if (!darfEntwurf) return 'Nur Lesezugriff.';
    if (speichern) return 'Entwurf wird gespeichert.';
    if (p.bestand === null) return 'Bestand unbekannt – Artikel oder Grösse prüfen.';
    if (p.nachbestellen <= 0) return 'Kein verbleibender Nachbestellbedarf.';
    if (!p.lieferantId) return 'Kein Standardlieferant hinterlegt – im Inventar zuordnen.';
    if (auswahlLieferant && p.lieferantId !== auswahlLieferant) return 'Bitte zuerst die Auswahl des anderen Lieferanten aufheben.';
    return '';
  }
  const summe = $derived(sichtbar.reduce((s,p) => s + p.nachbestellen, 0));
  function name(liste: Stammdatum[], id: string | null) {
    if (!id) return '–';
    const eintrag = liste.find(p => p._id === id);
    return eintrag?.bezeichnung ?? eintrag?.name ?? id;
  }
  async function ladenDaten() {
    laden = true; fehler = ''; auswahl = {}; entwurfOffen = false;
    try {
      const antworten = await Promise.all([fetch('/api/vereinskleider/bestellbedarf'), ...(darfEntwurf ? [fetch('/api/vereinskleider/bestellbedarf/lieferanten')] : [])]);
      if (antworten.some(a => !a.ok)) throw new Error('Bestellbedarf oder Stammdaten konnten nicht geladen werden.');
      const [daten, l = []] = await Promise.all(antworten.map(a => a.json()));
      const g = daten.groessen; const k = daten.kategorien;
      bedarf = daten.bedarf;
      alleLieferanten = Array.isArray(l) ? l : l.lieferanten ?? [];
      groessen = Array.isArray(g) ? g : g.groessen ?? [];
      kategorien = Array.isArray(k) ? k : k.kategorien ?? [];
    } catch (e) { fehler = e instanceof Error ? e.message : 'Laden fehlgeschlagen.'; }
    finally { laden = false; }
  }
  onMount(() => { void ladenDaten(); });
</script>
<svelte:head><title>Bestellbedarf – ClubMatiq</title></svelte:head>
<main>
  <a class="zurueck" href="/vereinskleider">← Zurück zu Vereinskleider</a>
  <header><div><h1>Bestellbedarf</h1><p>Offene Kundenbestellungen mit Lagerbestand und Lieferantenbestellungen abgleichen.</p></div><button onclick={ladenDaten} disabled={laden} class="cm-aktion-neutral">Aktualisieren</button></header>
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
    {#if meldung}<p role="status">{meldung}</p>{/if}
    <div class="aktionen">{#if darfExport}<button onclick={excelExport} disabled={exportLaeuft} class="cm-aktion-excel">{exportLaeuft ? "Export läuft …" : "Excel exportieren"}</button>{/if}{#if darfEntwurf}<button disabled={!gewaehlt.length || speichern} onclick={() => { alternativLieferant = auswahlLieferant ?? ''; entwurfOffen = !entwurfOffen; }}>Entwurf vorbereiten ({gewaehlt.length})</button><a href="/vereinskleider/sammelbestellungen">Zu den Lieferantenbestellungen</a>{/if}</div>
    {#if darfEntwurf && entwurfOffen && gewaehlt.length}
      <section class="entwurf" aria-label="Bestellentwurf prüfen">
        <h2>Bestellentwurf prüfen</h2>
        <label>Lieferant<select bind:value={alternativLieferant} disabled={speichern}>
          <option value={auswahlLieferant ?? ''}>{gewaehlt[0].lieferantName} (Standard)</option>
          {#each alleLieferanten.filter(l => l._id !== auswahlLieferant) as l}<option value={l._id}>{l.name ?? l.bezeichnung}</option>{/each}
        </select></label>
        {#each gewaehlt as p (key(p))}
          <label>{p.artikelname} · {name(groessen,p.groesseId)}
            <input type="number" min="1" max={p.nachbestellen} step="1" bind:value={auswahl[key(p)]} disabled={speichern} />
          </label>
        {/each}
        <p>Es wird nur ein Entwurf gespeichert, keine Bestellung versendet.</p>
        <button disabled={speichern} onclick={entwurfErstellen}>Entwurf speichern</button>
        <button disabled={speichern} onclick={() => entwurfOffen = false}>Abbrechen</button>
      </section>
    {/if}
    <TabellenScroll>
      <table><thead><tr><th>Auswahl</th><th>Artikel / Grösse</th><th>Lieferant</th><th>Offen</th><th>Bestand</th><th>Reserviert</th><th>Frei</th><th>Bestellt</th><th>Entwurf</th><th>Nachbestellen</th></tr></thead>
      <tbody>{#each sichtbar as p (p.artikelId + ':' + (p.groesseId ?? ''))}
        <tr><td><label class="auswahlfeld" title={auswahlHinweis(p)}><input type="checkbox" aria-label={'Auswählen: ' + p.artikelname + ' ' + name(groessen,p.groesseId)} checked={Object.hasOwn(auswahl, key(p))} disabled={!!auswahlHinweis(p)} onchange={(e) => waehlen(p,e.currentTarget.checked)} />{#if auswahlHinweis(p)}<small>{auswahlHinweis(p)}</small>{/if}</label></td><td><strong>{p.artikelname}</strong><small>{name(groessen,p.groesseId)} · {name(kategorien,p.kategorieId)}</small></td><td>{p.lieferantName ?? '–'}</td><td>{p.offen}</td><td>{p.bestand ?? 'Unbekannt'}</td><td>{p.reserviert}</td><td>{p.verfuegbar}</td><td>{p.ausstehend}</td><td>{p.entwurf}</td><td class:fehlend={p.nachbestellen > 0}>{p.nachbestellen}</td></tr>
      {:else}<tr><td colspan="10">Keine passenden offenen Bestellungen.</td></tr>{/each}</tbody></table>
    </TabellenScroll>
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
  table{width:100%;min-width:1200px;border-collapse:collapse;background:white;font-size:15px}
  th,td{padding:12px;text-align:right;border-bottom:1px solid #e2e8f0;white-space:nowrap}
  th{position:sticky;top:0;background:#f1f5f9} th:nth-child(-n+2),td:nth-child(-n+2){text-align:left}
  small{display:block;margin-top:4px}.fehlend,.fehler{color:#b91c1c;font-weight:700}
  .aktionen{display:flex;align-items:center;gap:16px;margin:16px 0;flex-wrap:wrap}.entwurf{border:1px solid #cbd5e1;border-radius:12px;padding:20px;margin:16px 0;background:white}.entwurf label{margin:10px 0;max-width:400px}.entwurf button{margin-right:8px}
  .hinweis{font-size:14px}
  .zurueck{display:inline-block;margin-bottom:12px;text-decoration:none;font-weight:600}
  .auswahlfeld{display:flex;align-items:center;gap:8px;cursor:pointer;white-space:normal;min-width:110px}
  input[type='checkbox']{appearance:auto;width:20px;height:20px;padding:0;accent-color:#2563eb;flex-shrink:0;cursor:pointer}
  input[type='checkbox']:disabled{cursor:not-allowed}
  .auswahlfeld small{max-width:180px;font-weight:400;font-size:12px;margin:0}
</style>
