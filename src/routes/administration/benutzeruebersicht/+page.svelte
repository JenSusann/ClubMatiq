<script lang="ts">
  import { page } from '$app/state';
  import { verwendeRollenVorschau } from '../../../lib/rollenVorschau.svelte';
  import { onMount } from 'svelte';
  import Aktionsmeldung from '../../../lib/Aktionsmeldung.svelte';
  type Person = {id:string;vorname:string;nachname:string;email:string;aktiv:boolean;bearbeitbar:boolean};
  const vorschau = verwendeRollenVorschau();
  const darfBearbeiten = $derived((page.data.benutzer?.rolle === 'admin' && vorschau.profil ? vorschau.profil.berechtigungen : page.data.effektiveBerechtigungen ?? []).includes('benutzer:bearbeiten'));
  const darfEinladen = $derived((page.data.benutzer?.rolle === 'admin' && vorschau.profil ? vorschau.profil.berechtigungen : page.data.effektiveBerechtigungen ?? []).includes('benutzer:einladen'));
  let einVorname = $state(''); let einNachname = $state(''); let einEmail = $state(''); let einladen = $state(false);
  async function einladungSenden() {
    if (!darfEinladen || einladen) return;
    einladen=true; fehler=''; erfolg='';
    try { const r=await fetch('/api/benutzer/einladen',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({vorname:einVorname,nachname:einNachname,email:einEmail,rolle:'mitglied'})}); const d=await r.json(); if(!r.ok) throw new Error(d.fehler ?? 'Einladung fehlgeschlagen.'); einVorname='';einNachname='';einEmail=''; if(d.versandFehler) fehler=d.nachricht; else erfolg=d.nachricht; } catch(e){fehler=e instanceof Error?e.message:'Einladung fehlgeschlagen.';} finally{einladen=false;}
  }
  let auswahl = $state<Person|null>(null);
  let vorname = $state(''); let nachname = $state(''); let speichern = $state(false); let erfolg = $state('');
  async function sichern() {
    if (!auswahl || !darfBearbeiten || speichern) return;
    speichern = true; fehler = ''; erfolg = '';
    try { const r = await fetch('/api/benutzer/uebersicht/'+encodeURIComponent(auswahl.id),{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({vorname,nachname})}); const d = await r.json(); if (!r.ok) throw new Error(d.fehler ?? 'Änderung fehlgeschlagen.'); auswahl=null; await aktualisieren(); erfolg='Benutzerstammdaten gespeichert.'; } catch(e) { fehler=e instanceof Error ? e.message : 'Änderung fehlgeschlagen.'; } finally { speichern=false; }
  }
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
<Aktionsmeldung {fehler} {erfolg} fehlerSchliessen={()=>fehler=''} erfolgSchliessen={()=>erfolg=''} />
<main>
  <a href="/administration">← Zurück zur Administration</a>
  <h1>Benutzerübersicht</h1>
  {#if darfEinladen}<form onsubmit={e=>{e.preventDefault();void einladungSenden();}}><h2>Mitglied einladen</h2><label for="ein-vorname">Vorname</label><input id="ein-vorname" bind:value={einVorname} required maxlength="100"/><label for="ein-nachname">Nachname</label><input id="ein-nachname" bind:value={einNachname} required maxlength="100"/><label for="ein-email">E-Mail</label><input id="ein-email" type="email" bind:value={einEmail} required maxlength="254"/><button type="submit" class="cm-aktion-primaer" disabled={einladen}>Einladung senden</button></form>{/if}
  <button class="cm-aktion-neutral" type="button" onclick={aktualisieren} disabled={laden}>Aktualisieren</button>
  {#if laden}<p>Benutzer werden geladen…</p>
  {:else}
    <div class="tabelle"><table><thead><tr><th>Vorname</th><th>Nachname</th><th>E-Mail</th><th>Status</th>{#if darfBearbeiten}<th>Aktion</th>{/if}</tr></thead>
    <tbody>{#each personen as p (p.id)}<tr><td>{p.vorname}</td><td>{p.nachname}</td><td>{p.email}</td><td>{p.aktiv?'Aktiv':'Inaktiv'}</td>{#if darfBearbeiten}<td>{#if p.bearbeitbar}<button type="button" class="cm-aktion-primaer" onclick={()=>{auswahl=p;vorname=p.vorname;nachname=p.nachname;}}>Bearbeiten</button>{/if}</td>{/if}</tr>{:else}<tr><td colspan={darfBearbeiten?5:4}>Keine Benutzer vorhanden.</td></tr>{/each}</tbody></table></div>
  {/if}
  {#if auswahl && darfBearbeiten}
    <form onsubmit={e=>{e.preventDefault();void sichern();}}>
      <h2>Benutzerstammdaten bearbeiten</h2>
      <label for="vorname">Vorname</label><input id="vorname" bind:value={vorname} required maxlength="100"/>
      <label for="nachname">Nachname</label><input id="nachname" bind:value={nachname} required maxlength="100"/>
      <button type="submit" class="cm-aktion-primaer" disabled={speichern}>Speichern</button>
      <button type="button" class="cm-aktion-neutral" disabled={speichern} onclick={()=>auswahl=null}>Abbrechen</button>
    </form>
  {/if}
</main>
<style>
  main{max-width:1100px;margin:40px auto;padding:20px} .tabelle{overflow-x:auto;margin-top:20px} table{width:100%;border-collapse:collapse} th,td{text-align:left;padding:12px;border-bottom:1px solid #e2e8f0} th{background:#f1f5f9}
</style>
