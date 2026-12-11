<script lang="ts">
  import Aktionsmeldung from '../../../lib/Aktionsmeldung.svelte';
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
  const gruppen: Record<string,string> = { meldungen:'Schadensmeldungen', benutzer:'Benutzerverwaltung', verein:'Vereinseinstellungen', mail:'E-Mail-Einstellungen', qr:'QR-Code', inventarbewertung:'Inventarbewertung', inventar:'Inventar', ausleihen:'Ausleihen', stammdaten:'Stammdaten', inventur:'Inventur', rabatte:'Rabatte', verkauf:'Verkauf (bisheriges Sammelrecht)', kleiderformulare:'Kleiderbestellformulare', kleiderlieferantenbestellungen:'Lieferantenbestellungen', kleiderbestellbedarf:'Bestellbedarf', preiskorrekturen:'Preiskorrekturen', kleiderbestand:'Kleiderbestand und Preise (Lesen)', kleiderretouren:'Retouren', kleiderhistorie:'Verkaufshistorie', kleiderverkauf:'Verkauf erfassen', kleiderbestellungen:'Bestellverwaltung', mitglieder:'Mitglieder', finanzen:'Finanzen', buchhaltungsabgleich:'Buchhaltungsabgleich' };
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
      const meldung = bearbeitung ? 'Rollenprofil erfolgreich bearbeitet.' : vorlage.startsWith('profil:') ? 'Rollenprofil erfolgreich dupliziert.' : 'Rollenprofil erfolgreich erstellt.';
      neu(); await aktualisieren(); erfolg = meldung;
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
      neu(); await aktualisieren(); erfolg = 'Rollenprofil erfolgreich gelöscht.';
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
    <Aktionsmeldung {fehler} {erfolg} fehlerSchliessen={() => fehler = ''} erfolgSchliessen={() => erfolg = ''} />
    {#if laden}<p>Rollen werden geladen …</p>
    {:else if aktiv}
      <section><div class="abschnitt-kopf"><div><h2>Eigene Rollen</h2><p class="hinweis">Alle individuellen Rollen deines Vereins.</p></div><button class="cm-aktion-neutral" onclick={aktualisieren} disabled={laden || speichern}>Aktualisieren</button></div>
        {#if rollen.length === 0}<p>Noch keine eigenen Rollen vorhanden.</p>{/if}
        <div class="cm-tabellenbereich"><table><thead><tr><th>Name</th><th>Beschreibung</th><th>Berechtigungen</th><th>Aktion</th></tr></thead><tbody>{#each rollen as r (r._id)}
          <tr><td><strong>{r.name}</strong></td><td>{r.beschreibung}</td><td>{r.berechtigungen.length}</td><td><div class="rollen-aktionen">
            <button class="cm-aktion-primaer" disabled={speichern} onclick={() => bearbeiten(r)}>Bearbeiten</button>
            <button class="cm-aktion-neutral" disabled={speichern} onclick={() => { neu(); name = r.name + ' Kopie'; beschreibung = r.beschreibung; vorlage = 'profil:' + r._id; }}>Duplizieren</button>
            <button class="cm-aktion-gefahr" disabled={speichern} onclick={() => entfernen(r)}>Löschen</button>
          </div></td></tr>
        {/each}</tbody></table></div>
      </section>
      <section><h2>{bearbeitung ? 'Rolle bearbeiten' : 'Neue Rolle'}</h2>
        <form onsubmit={(e) => { e.preventDefault(); void sichern(); }}>
          <label>Name<input required maxlength="80" bind:value={name} /></label>
          <label>Beschreibung<textarea maxlength="1000" bind:value={beschreibung}></textarea></label>
          {#if !bearbeitung}<label>Vorlage<select bind:value={vorlage}><option value="">Leeres Profil</option>{#each standard as s}<option value={'standard:' + s}>{s}</option>{/each}{#each rollen as r}<option value={'profil:' + r._id}>{r.name}</option>{/each}</select></label>{/if}
          {#if !vorlage}
            {#each [...new Set(rechte.map(r => r.split(':')[0]))].sort((a,b) => (gruppen[a] ?? a).localeCompare(gruppen[b] ?? b, 'de')) as key (key)}
              {#if rechte.some(r => r.startsWith(key + ':'))}
                <details class="rechte-gruppe"><summary><span>{gruppen[key] ?? key}</span><span class="rechte-anzahl">{auswahl.filter(r => r.startsWith(key + ':')).length} / {rechte.filter(r => r.startsWith(key + ':')).length} ausgewählt</span></summary><fieldset aria-label={gruppen[key] ?? key}>{#each rechte.filter(r => r.startsWith(key + ':')) as recht (recht)}<label class="check"><input type="checkbox" bind:group={auswahl} value={recht} />{recht.split(':')[1]}</label>{/each}</fieldset></details>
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
  main{max-width:1000px;margin:30px auto;padding:20px}section{background:white;border:1px solid #e2e8f0;border-radius:12px;padding:20px;margin:20px 0}.abschnitt-kopf{display:flex;justify-content:space-between;align-items:center;gap:16px;margin-bottom:16px}.abschnitt-kopf h2{margin:0}.hinweis{color:#64748b;margin:6px 0 0}table{width:100%;border-collapse:collapse;text-align:left}th,td{padding:14px 12px;border-bottom:1px solid #e2e8f0;vertical-align:middle}th{color:#64748b;background:#f1f5f9;white-space:nowrap}.rollen-aktionen{display:flex;flex-direction:column;align-items:flex-start;gap:6px}.rollen-aktionen button{margin:0;white-space:nowrap}label{display:flex;flex-direction:column;gap:6px;margin:12px 0}input,textarea,select{font:inherit;padding:10px;border:1px solid #cbd5e1;border-radius:8px}button{margin:4px;cursor:pointer}button.cm-aktion-gefahr{background:#fee2e2!important;color:#991b1b!important}button:focus-visible{outline:2px solid #2563eb;outline-offset:2px}h1,h2{color:#172b4d}fieldset{border:1px solid #cbd5e1;margin:12px 0}.check{flex-direction:row;align-items:center}
  .rechte-gruppe{border:1px solid #cbd5e1;border-radius:8px;margin:8px 0}.rechte-gruppe summary{cursor:pointer;padding:12px 14px;font-weight:600;color:#172b4d}.rechte-gruppe summary:focus-visible{outline:2px solid #2563eb;outline-offset:2px}.rechte-anzahl{float:right;font-size:13px;font-weight:400;color:#64748b}.rechte-gruppe fieldset{border:0;border-top:1px solid #e2e8f0;margin:0;padding:4px 14px}.rechte-gruppe[open] summary{background:#f1f5f9;border-radius:8px 8px 0 0}
</style>
