<script lang="ts">
  import { onMount } from 'svelte';
  import { verwendeBestaetigung } from '../../../lib/bestaetigung';
  const bestaetigen = verwendeBestaetigung();
  import { verwendeRollenVorschau } from '../../../lib/rollenVorschau.svelte';
  const vorschau = verwendeRollenVorschau();
  type Profil = { _id: string; name: string; beschreibung: string; berechtigungen: string[]; revision: number };
  let rollen = $state<Profil[]>([]);
  let rechte = $state<string[]>([]);
  let name = $state('');
  let beschreibung = $state('');
  let auswahl = $state<string[]>([]);
  let bearbeitung = $state<Profil | null>(null);
  let vorlage = $state('');
  let laden = $state(true);
  let speichern = $state(false);
  let aktiv = $state(false);
  let fehler = $state('');
  let erfolg = $state('');
  const gruppen: Record<string,string> = { inventar:'Inventar', ausleihen:'Ausleihen', stammdaten:'Stammdaten', inventur:'Inventur', rabatte:'Rabatte', verkauf:'Verkauf', mitglieder:'Mitglieder', finanzen:'Finanzen', buchhaltungsabgleich:'Buchhaltungsabgleich' };
  const standard = ['admin','materialverantwortlich','leiter','mitglied','kassier'];
  async function aktualisieren() {
    laden = true; fehler = '';
    try {
      const res = await fetch('/api/rollen');
      const d = await res.json();
      aktiv = res.ok;
      if (!res.ok) throw new Error(d.fehler || 'Rollen konnten nicht geladen werden.');
      rollen = d.rollen; rechte = d.berechtigungen;
    } catch (e) { fehler = e instanceof Error ? e.message : 'Laden fehlgeschlagen.'; }
    finally { laden = false; }
  }
  onMount(() => { void aktualisieren(); });
  function neu() { bearbeitung = null; name = ''; beschreibung = ''; auswahl = []; vorlage = ''; }
  function bearbeiten(r: Profil) { bearbeitung = r; name = r.name; beschreibung = r.beschreibung; auswahl = [...r.berechtigungen]; vorlage = ''; }
  async function sichern() {
    if (!aktiv || speichern || vorschau.rolle !== 'admin') return;
    speichern = true; fehler = ''; erfolg = '';
    try {
      const profil = { name, beschreibung, berechtigungen: auswahl };
      const body = bearbeitung ? { id: bearbeitung._id, revision: bearbeitung.revision, profil } : vorlage.startsWith('standard:') ? { name, beschreibung, standardrolle: vorlage.slice(9) } : vorlage.startsWith('profil:') ? { name, beschreibung, quellrolleId: vorlage.slice(7) } : profil;
      const res = await fetch('/api/rollen', { method: bearbeitung ? 'PATCH' : 'POST', headers: { 'Content-Type':'application/json' }, body: JSON.stringify(body) });
      const d = await res.json();
      if (!res.ok) throw new Error(d.fehler || 'Speichern fehlgeschlagen.');
      neu(); await aktualisieren(); erfolg = 'Rollenprofil gespeichert.';
    } catch (e) { fehler = e instanceof Error ? e.message : 'Speichern fehlgeschlagen.'; }
    finally { speichern = false; }
  }
  async function entfernen(r: Profil) {
    if (!aktiv || speichern || vorschau.rolle !== 'admin' || !await bestaetigen('Rollenprofil «' + r.name + '» löschen?', 'Löschen', true)) return;
    speichern = true; fehler = ''; erfolg = '';
    try {
      const res = await fetch('/api/rollen', { method:'DELETE', headers:{'Content-Type':'application/json'}, body:JSON.stringify({id:r._id,revision:r.revision}) });
      const d = await res.json();
      if (!res.ok) throw new Error(d.fehler || 'Löschen fehlgeschlagen.');
      neu(); await aktualisieren(); erfolg = 'Rollenprofil gelöscht.';
    } catch (e) { fehler = e instanceof Error ? e.message : 'Löschen fehlgeschlagen.'; }
    finally { speichern = false; }
  }
</script>
<svelte:head><title>Rollenverwaltung – ClubMatiq</title></svelte:head>
<main>
  <a class="cm-zurueck" href="/administration">← Administration</a>
  <h1>Rollenverwaltung</h1>
  <p>Standardrollen bleiben geschützt. Eigene Profile enthalten ausschliesslich delegierbare Fachrechte.</p>
  {#if vorschau.rolle !== 'admin'}<p>In dieser Rollenansicht nicht verfügbar.</p>
  {:else}
    {#if fehler}<p role="alert" class="fehler">{fehler}</p>{/if}
    {#if erfolg}<p role="status">{erfolg}</p>{/if}
    {#if laden}<p>Rollen werden geladen …</p>
    {:else if aktiv}
      <section><h2>Eigene Rollen</h2>
        {#if rollen.length === 0}<p>Noch keine eigenen Rollen vorhanden.</p>{/if}
        {#each rollen as r (r._id)}
          <article><strong>{r.name}</strong><p>{r.beschreibung}</p><p>{r.berechtigungen.length} Berechtigungen</p>
            <button class="cm-aktion-neutral" disabled={speichern} onclick={() => bearbeiten(r)}>Bearbeiten</button>
            <button class="cm-aktion-neutral" disabled={speichern} onclick={() => { neu(); name = r.name + ' Kopie'; beschreibung = r.beschreibung; vorlage = 'profil:' + r._id; }}>Duplizieren</button>
            <button class="cm-aktion-gefahr" disabled={speichern} onclick={() => entfernen(r)}>Löschen</button>
          </article>
        {/each}
      </section>
      <section><h2>{bearbeitung ? 'Rolle bearbeiten' : 'Neue Rolle'}</h2>
        <form onsubmit={(e) => { e.preventDefault(); void sichern(); }}>
          <label>Name<input required maxlength="80" bind:value={name} /></label>
          <label>Beschreibung<textarea maxlength="1000" bind:value={beschreibung}></textarea></label>
          {#if !bearbeitung}<label>Vorlage<select bind:value={vorlage}><option value="">Leeres Profil</option>{#each standard as s}<option value={'standard:' + s}>{s}</option>{/each}{#each rollen as r}<option value={'profil:' + r._id}>{r.name}</option>{/each}</select></label>{/if}
          {#if !vorlage}
            {#each Object.entries(gruppen) as [key, titel]}
              {#if rechte.some(r => r.startsWith(key + ':'))}
                <fieldset><legend>{titel}</legend>{#each rechte.filter(r => r.startsWith(key + ':')) as recht}<label class="check"><input type="checkbox" bind:group={auswahl} value={recht} />{recht.split(':')[1]}</label>{/each}</fieldset>
              {/if}
            {/each}
          {:else}<p>Die Rechte der Vorlage werden serverseitig kopiert und können anschliessend bearbeitet werden.</p>{/if}
          <button class="cm-aktion-primaer" type="submit" disabled={speichern}>Speichern</button><button class="cm-aktion-neutral" type="button" disabled={speichern} onclick={neu}>Zurücksetzen</button>
        </form>
      </section>
    {:else}<button class="cm-aktion-neutral" onclick={aktualisieren}>Erneut laden</button>{/if}
  {/if}
</main>
<style>
  main{max-width:1000px;margin:30px auto;padding:20px}section{background:white;border:1px solid #e2e8f0;border-radius:12px;padding:20px;margin:20px 0}article{border-bottom:1px solid #e2e8f0;padding:12px 0}label{display:flex;flex-direction:column;gap:6px;margin:12px 0}input,textarea,select{font:inherit;padding:10px;border:1px solid #cbd5e1;border-radius:8px}button{margin:4px;cursor:pointer}h1,h2{color:#172b4d}fieldset{border:1px solid #cbd5e1;margin:12px 0}.check{flex-direction:row;align-items:center}.fehler{color:#b91c1c}
</style>
