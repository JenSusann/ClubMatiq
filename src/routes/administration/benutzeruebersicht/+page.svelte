<script lang="ts">
  import { onMount } from 'svelte';
  import Aktionsmeldung from '../../../lib/Aktionsmeldung.svelte';
  type Person = {id:string;vorname:string;nachname:string;email:string;aktiv:boolean};
  let personen = $state<Person[]>([]);
  let laden = $state(true);
  let fehler = $state('');
  async function aktualisieren() {
    laden = true; fehler = '';
    try {
      const r = await fetch('/api/benutzer/uebersicht');
      if (!r.ok) throw new Error('Benutzer konnten nicht geladen werden.');
      personen = await r.json();
    } catch (e) { personen = []; fehler = e instanceof Error ? e.message : 'Unbekannter Fehler.'; }
    finally { laden = false; }
  }
  onMount(()=>{void aktualisieren();});
</script>
<svelte:head><title>Benutzerübersicht – ClubMatiq</title></svelte:head>
<Aktionsmeldung {fehler} erfolg="" fehlerSchliessen={()=>fehler=''} erfolgSchliessen={()=>{}} />
<main>
  <a href="/administration">← Zurück zur Administration</a>
  <h1>Benutzerübersicht</h1>
  <button class="cm-aktion-neutral" type="button" onclick={aktualisieren} disabled={laden}>Aktualisieren</button>
  {#if laden}<p>Benutzer werden geladen…</p>
  {:else}
    <div class="tabelle"><table><thead><tr><th>Vorname</th><th>Nachname</th><th>E-Mail</th><th>Status</th></tr></thead>
    <tbody>{#each personen as p (p.id)}<tr><td>{p.vorname}</td><td>{p.nachname}</td><td>{p.email}</td><td>{p.aktiv?'Aktiv':'Inaktiv'}</td></tr>{:else}<tr><td colspan="4">Keine Benutzer vorhanden.</td></tr>{/each}</tbody></table></div>
  {/if}
</main>
<style>
  main{max-width:1100px;margin:40px auto;padding:20px} .tabelle{overflow-x:auto;margin-top:20px} table{width:100%;border-collapse:collapse} th,td{text-align:left;padding:12px;border-bottom:1px solid #e2e8f0} th{background:#f1f5f9}
</style>
