<script lang="ts">
  import { page } from '$app/state';
  import { verwendeRollenVorschau } from '../../../lib/rollenVorschau.svelte';
  import type { Berechtigung } from '../../../lib/server/berechtigungen';
  const vorschau = verwendeRollenVorschau();
  const profil = $derived(page.data.benutzer?.rolle === 'admin' && vorschau.profil ? vorschau.profil.berechtigungen : page.data.eigenesRollenprofil ? page.data.effektiveBerechtigungen ?? [] : null);
  const rolle = $derived(page.data.benutzer?.rolle === 'admin' ? vorschau.rolle ?? 'admin' : page.data.benutzer?.rolle);
  function darf(recht: Berechtigung) { return profil !== null ? profil.includes(recht) : rolle === 'admin' || rolle === 'materialverantwortlich'; }
  import { verfuegbareGruppen } from '../../../lib/gruppenauswahl';
  import Aktionsmeldung from '../../../lib/Aktionsmeldung.svelte';
  import { verwendeBestaetigung } from '../../../lib/bestaetigung';
  const bestaetigen = verwendeBestaetigung();
  import { onMount } from 'svelte';
  type Riege = { _id: string; name: string; bereich: 'juko' | 'aktive'; aktiv: boolean };
  type Zuordnung = { _id: string; gruppe: string; funktion: string | null; riegeId: string };
  let riegen = $state<Riege[]>([]);
  let zuordnungen = $state<Zuordnung[]>([]);
  let name = $state('');
  let bereich = $state<'juko' | 'aktive'>('juko');
  let gruppen = $state<{ gruppe: string; funktion: string | null }[]>([]);
  let gruppenAuswahl = $state('');
  let riegeId = $state('');
  let gruppenSuche = $state('');
  const auswahl = $derived(verfuegbareGruppen(gruppen, zuordnungen, riegeId, gruppenSuche));
  let fehler = $state('');
  let erfolg = $state('');
  let beschaeftigt = $state(false);

  async function api(url: string, method = 'GET', daten?: unknown) {
    const res = await fetch(url, { method, ...(daten !== undefined ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(daten) } : {}) });
    const result = await res.json();
    if (!res.ok) throw new Error(result.fehler ?? result.message ?? 'Anfrage fehlgeschlagen.');
    return result;
  }
  async function laden() {
    const [r, z, g] = await Promise.all([api('/api/riegen'), api('/api/gruppenzuordnungen'), darf('riegen:zuordnen') ? api('/api/gruppenzuordnungen/gruppen') : Promise.resolve([])]);
    gruppen = g;
    riegen = r;
    zuordnungen = z;
  }
  async function ausfuehren(aktion: () => Promise<void>, initial = false) {
    if (beschaeftigt) return;
    beschaeftigt = true;
    fehler = '';
    erfolg = '';
    try { await aktion(); if (!initial) erfolg = 'Änderung gespeichert.'; await laden(); }
    catch (e) { fehler = e instanceof Error ? e.message : 'Unbekannter Fehler.'; }
    finally { beschaeftigt = false; }
  }
  onMount(() => { void ausfuehren(async () => {}, true); });
  function neueRiege() {
    if (!darf('riegen:erstellen')) return;
    return ausfuehren(async () => { await api('/api/riegen', 'POST', { name, bereich }); name = ''; });
  }
  function neueZuordnung() {
    if (!darf('riegen:zuordnen')) return;
    return ausfuehren(async () => { await api('/api/gruppenzuordnungen', 'POST', { ...JSON.parse(gruppenAuswahl), riegeId }); gruppenAuswahl = ''; });
  }
</script>
<Aktionsmeldung fehler={fehler} erfolg={erfolg} fehlerSchliessen={() => fehler = ''} erfolgSchliessen={() => erfolg = ''} />
<svelte:head><title>Riegen – ClubMatiq</title></svelte:head>
<main>
  <a class="cm-zurueck" href="/stammdaten">← Zurück zu Stammdaten</a>
  <h1>Riegen und ClubDesk-Gruppen</h1>
  
  <section>
    <h2>Riegenverwaltung</h2>
    {#if darf('riegen:erstellen')}<form onsubmit={(e) => { e.preventDefault(); void neueRiege(); }}>
      <label>Riegenname<input bind:value={name} required maxlength="100" /></label>
      <label>Bereich<select bind:value={bereich}><option value="juko">JUKO</option><option value="aktive">Aktivriege</option></select></label>
      <button disabled={beschaeftigt}>Riege erstellen</button>
    </form>{/if}
    {#each riegen as r (r._id)}
      <div class="eintrag"><span>{r.name} · {r.bereich === 'juko' ? 'JUKO' : 'Aktivriege'} · {r.aktiv ? 'Aktiv' : 'Inaktiv'}</span>
      {#if darf('riegen:bearbeiten')}<button disabled={beschaeftigt} onclick={() => ausfuehren(async () => { await api('/api/riegen', 'PATCH', { id: r._id, aktiv: !r.aktiv }); })}>{r.aktiv ? 'Deaktivieren' : 'Aktivieren'}</button>{/if}</div>
    {:else}<p>Keine Riegen vorhanden.</p>{/each}
  </section>
  <section>
    <h2>ClubDesk-Gruppenzuordnung</h2>
    <p>Wähle zuerst eine Riege. Bereits dieser Riege zugeordnete Gruppen und Funktionen werden ausgeblendet. Zuordnungen zu weiteren Riegen bleiben möglich. Importierte Mitglieder werden anhand ihrer Gruppen und Funktionen automatisch zugeordnet.</p>
    {#if darf('riegen:zuordnen')}<form onsubmit={(e) => { e.preventDefault(); void neueZuordnung(); }}>
      <label>Riege<select bind:value={riegeId} onchange={() => gruppenAuswahl = ''} required><option value="">Bitte auswählen</option>{#each riegen.filter(r => r.aktiv) as r (r._id)}<option value={r._id}>{r.name}</option>{/each}</select></label>
      <label>Gruppen und Funktionen suchen<input type="search" bind:value={gruppenSuche} oninput={() => gruppenAuswahl = ''} placeholder="Gruppe oder Funktion" /></label>
      <label>ClubDesk-Gruppe und Funktion<select bind:value={gruppenAuswahl} disabled={!riegeId} required><option value="">Bitte auswählen</option>{#each auswahl as g (JSON.stringify(g))}<option value={JSON.stringify(g)}>{g.gruppe}{g.funktion ? " (" + g.funktion + ")" : " (ohne Funktion)"}</option>{/each}</select></label>
      <button disabled={beschaeftigt || !riegeId || !gruppenAuswahl}>Zuordnung erstellen</button>
    </form>{/if}
    {#if riegeId && auswahl.length === 0}<p>Keine weiteren passenden Gruppen oder Funktionen verfügbar.</p>{/if}
    {#each zuordnungen as z (z._id)}
      <div class="eintrag"><span>{z.gruppe}{z.funktion ? ' (' + z.funktion + ')' : ''} → {riegen.find(r => r._id === z.riegeId)?.name ?? 'Unbekannte Riege'}</span>
      {#if darf('riegen:zuordnung_entfernen')}<button disabled={beschaeftigt} onclick={async () => { if (await bestaetigen('Zuordnung entfernen?', 'Entfernen', true)) void ausfuehren(async () => { await api('/api/gruppenzuordnungen?id=' + encodeURIComponent(z._id), 'DELETE'); }); }}>Entfernen</button>{/if}</div>
    {:else}<p>Keine Zuordnungen vorhanden.</p>{/each}
  </section>
</main>
<style>
  main { max-width: 1100px; margin: 40px auto; padding: 20px; color: #172b4d; }
  section { background: white; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; margin: 20px 0; }
  form { display: flex; flex-wrap: wrap; align-items: end; gap: 12px; margin-bottom: 20px; }
  label { display: flex; flex-direction: column; gap: 6px; flex: 1 1 180px; }
  input, select, button { font: inherit; padding: 10px; border: 1px solid #cbd5e1; border-radius: 6px; }
  button { background: #172b4d; color: white; cursor: pointer; }
  button:disabled { opacity: .5; cursor: default; }
  .eintrag { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 0; border-top: 1px solid #e2e8f0; }

</style>
