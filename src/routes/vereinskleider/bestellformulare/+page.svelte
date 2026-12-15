<script lang="ts">
  import { page } from '$app/state';
  import { verwendeRollenVorschau } from '../../../lib/rollenVorschau.svelte';
  import { onMount } from 'svelte';
  import Aktionsmeldung from '../../../lib/Aktionsmeldung.svelte';
  import type { PageData } from './$types';
  import type { FormularVorlage, FormularArtikel } from '../../../lib/server/kleiderbestellformular';
  let { data }: { data: PageData } = $props();
  const vorschau = verwendeRollenVorschau();
  const profil = $derived(page.data.benutzer?.rolle === 'admin' && vorschau.profil ? vorschau.profil.berechtigungen : page.data.eigenesRollenprofil ? page.data.effektiveBerechtigungen ?? [] : null);
  const rolle = $derived(page.data.benutzer?.rolle === 'admin' ? vorschau.rolle ?? 'admin' : page.data.benutzer?.rolle);
  const darf = (aktion: string) => profil !== null ? profil.some((r: string) => r === 'kleiderformulare:' + aktion || r === 'kleiderformulare:verwalten' || r === 'verkauf:verwalten') : rolle === 'admin' || rolle === 'materialverantwortlich';
  type Gespeichert = FormularVorlage & { _id: string; revision: number; archiviert: boolean };
  const api = '/api/vereinskleider/bestellformulare';
  const leer = (): FormularVorlage => ({ titel: '', aktion: '', hinweise: '', abschnitte: [], felder: { datum: true, unterschrift: true, bemerkungen: true, gesamtbetrag: true, erstbezug: false }, bestellfrist: '', zahlungshinweise: '' });
  let vorlagen = $state<Gespeichert[]>([]);
  let entwurf = $state<FormularVorlage | null>(null);
  let auswahl = $state<Gespeichert | null>(null);
  let riegenId = $state('');
  function pdfLink(id:string, download=false) {
    const query = new URLSearchParams();
    if (riegenId) query.set('riegenId',riegenId);
    if (download) query.set('download','1');
    return api+'/'+id+'/pdf?'+query.toString();
  }
  type Stand = {_id:string;revision:number;mitgliedId:string;riegenId?:string;erstelltAm:string;erstelltVon:string};
  let historieId = $state('');
  let staende = $state<Stand[]>([]);
  async function historie(v:Gespeichert) {
    historieId=v._id; staende=[]; fehler='';
    try {
      const r=await fetch(api+'/'+v._id+'/pdf?historie=1');
      if(!r.ok) throw new Error('Formularstände konnten nicht geladen werden.');
      staende=await r.json();
    } catch(e) { fehler=e instanceof Error ? e.message : 'Aktion fehlgeschlagen.'; }
  }
  async function standSpeichern(v:Gespeichert) {
    if (!darf('stand_speichern')) return;
    beschaeftigt=true; fehler=''; meldung='';
    try {
      const r=await fetch(api+'/'+v._id+'/pdf',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision:v.revision,riegenId:riegenId || null})});
      if(!r.ok) throw new Error('Formularstand konnte nicht gespeichert werden. Bitte Vorlage aktualisieren.');
      meldung='Formularstand gespeichert.';
      await historie(v);
    } catch(e) { fehler=e instanceof Error ? e.message : 'Aktion fehlgeschlagen.'; }
    finally { beschaeftigt=false; }
  }
  let fehler = $state('');
  let meldung = $state('');
  let beschaeftigt = $state(false);
  async function laden() {
    const r = await fetch(api);
    if (!r.ok) throw new Error('Vorlagen konnten nicht geladen werden.');
    vorlagen = await r.json();
  }
  onMount(() => { laden().catch(e => { fehler = e.message; }); });
  function bearbeiten(v: Gespeichert | null) {
    if (!darf(v ? 'bearbeiten' : 'erstellen')) return;
    auswahl = v;
    const kopie: FormularVorlage = v ? JSON.parse(JSON.stringify(v)) : leer();
    kopie.zahlung ??= {empfaenger:'',iban:'',zweck:'',frist:''};
    entwurf = kopie;
    fehler = ''; meldung = '';
  }
  async function senden(body: unknown, method: string, erfolgstext = 'Vorlage gespeichert.') {
    beschaeftigt = true; fehler = ''; meldung = '';
    try {
      const r = await fetch(api, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const antwort = await r.json();
      if (!r.ok) throw new Error(antwort.fehler ?? 'Aktion fehlgeschlagen.');
      entwurf = null; auswahl = null;
      meldung = erfolgstext;
      await laden();
    } catch (e) { fehler = e instanceof Error ? e.message : 'Aktion fehlgeschlagen.'; }
    finally { beschaeftigt = false; }
  }
  async function qrLaden(event:Event) {
    const input=event.currentTarget as HTMLInputElement;
    const datei=input.files?.[0], ziel=entwurf;
    if(!datei || !ziel) return;
    fehler='';
    if(datei.type!=='image/png' || datei.size>250000) { fehler='Bitte ein PNG bis 250 KB auswählen.'; input.value=''; return; }
    const reader=new FileReader();
    reader.onload=()=>{if(entwurf===ziel && typeof reader.result==='string') ziel.twintQr=reader.result;};
    reader.onerror=()=>{fehler='QR-Bild konnte nicht gelesen werden.';};
    reader.readAsDataURL(datei);
  }
  function speichern() {
    if (!entwurf || !darf(auswahl ? 'bearbeiten' : 'erstellen')) return;
    return auswahl ? senden({ id: auswahl._id, revision: auswahl.revision, aktion: 'bearbeiten', vorlage: entwurf }, 'PATCH') : senden(entwurf, 'POST');
  }
  async function loeschen(v: Gespeichert) {
    if (!darf('loeschen') || (!v.archiviert && !darf('bearbeiten'))) return;
    if (!confirm('Vorlage „'+v.titel+'“ endgültig löschen? Vorlagen mit gespeicherten Formularständen bleiben erhalten.')) return;
    beschaeftigt=true; fehler=''; meldung='';
    try {
      const pruefung=await fetch(api+'/'+v._id+'/pdf?historie=1');
      if(!pruefung.ok) throw new Error('Formularhistorie konnte nicht geprüft werden.');
      if((await pruefung.json()).length) throw new Error('Vorlagen mit gespeicherten Formularständen können nur archiviert werden.');
      let revision=v.revision;
      const ausfuehren=async (aktion:string)=>{
        const r=await fetch(api,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:v._id,revision,aktion})});
        const antwort=await r.json();
        if(!r.ok) throw new Error(antwort.fehler ?? 'Aktion fehlgeschlagen.');
        return antwort;
      };
      if(!v.archiviert) revision=(await ausfuehren('archivieren')).revision;
      await ausfuehren('loeschen');
      if(historieId===v._id){historieId='';staende=[];}
      meldung='Vorlage gelöscht.';
    } catch(e){fehler=e instanceof Error ? e.message : 'Löschen fehlgeschlagen.';}
    finally {try{await laden();}catch{fehler=fehler || 'Vorlagen konnten nicht aktualisiert werden.';}beschaeftigt=false;}
  }
  function aktion(v: Gespeichert, name: string) {
    if (!darf(name === 'duplizieren' ? 'erstellen' : 'bearbeiten')) return;
    if (name === 'archivieren' && !confirm('Vorlage archivieren?')) return;
    return senden({ id: v._id, revision: v.revision, aktion: name }, 'PATCH', name === 'archivieren' ? 'Vorlage archiviert.' : name === 'reaktivieren' ? 'Vorlage reaktiviert.' : 'Vorlage dupliziert.');
  }
  function verschieben<T>(liste: T[], index: number, richtung: number) {
    const ziel = index + richtung;
    if (ziel < 0 || ziel >= liste.length) return;
    const [element] = liste.splice(index, 1);
    liste.splice(ziel, 0, element);
  }
  function neuerArtikel(): FormularArtikel {
    return { artikelId: '', variantenIds: [], preisart: 'aktuell', hinweis: '', obligatorisch: false };
  }
</script>
<svelte:head><title>Bestellformulare – ClubMatiq</title></svelte:head>
<main>
  <a class="cm-zurueck" href="/vereinskleider">← Vereinskleider</a>
  <h1>Kleiderbestellformulare</h1>
  <Aktionsmeldung {fehler} erfolg={meldung} fehlerSchliessen={() => fehler = ''} erfolgSchliessen={() => meldung = ''} />
  {#if !entwurf}
    {#if darf('erstellen')}<button class="cm-aktion-primaer" disabled={beschaeftigt} onclick={() => bearbeiten(null)}>Neue Vorlage</button>{/if}
    <fieldset><legend>PDF-Ausgabe</legend>
      <label>Formular für<select bind:value={riegenId}><option value="">Allgemeines Formular (alle Riegen)</option>{#each data.riegen as r}<option value={r.id}>{r.name}</option>{/each}</select></label>
      <p>Bei Auswahl einer Riege werden allgemeine und dieser Riege zugeordnete Abschnitte ausgegeben. Der Name wird von Hand eingetragen.</p>
    </fieldset>
    {#each vorlagen as v (v._id)}
      <section>
        <h2>{v.titel}</h2>
        <p>{v.aktion} · Revision {v.revision} · {v.archiviert ? 'Archiviert' : 'Aktiv'}</p>
        {#if !v.archiviert}{#if darf('pdf')}<a class="cm-aktion-neutral" href={pdfLink(v._id)} target="_blank" rel="noopener">PDF-Vorschau</a> <a class="cm-aktion-neutral" href={pdfLink(v._id,true)}>PDF herunterladen</a>{/if}{#if darf('bearbeiten')}<button class="cm-aktion-neutral" disabled={beschaeftigt} onclick={() => bearbeiten(v)}>Bearbeiten</button>{/if}{#if darf('stand_speichern')}<button class="cm-aktion-primaer" disabled={beschaeftigt} onclick={() => standSpeichern(v)}>Formularstand speichern</button>{/if}{/if}
        <button class="cm-aktion-neutral" disabled={beschaeftigt} onclick={() => historieId===v._id ? (historieId='') : historie(v)}>Formularstände</button>
        {#if historieId===v._id}
          <h3>Gespeicherte Formularstände</h3>
          {#each staende as s (s._id)}
            <p>Revision {s.revision} · {new Date(s.erstelltAm).toLocaleString('de-CH')} · {s.riegenId ? (data.riegen.find(r=>r.id===s.riegenId)?.name ?? 'Riegenformular') : s.mitgliedId ? 'Personalisiert (früher)' : 'Allgemein'}{#if darf('pdf')} · <a class="cm-aktion-neutral" href={api+'/'+v._id+'/pdf?stand='+s._id} target="_blank" rel="noopener">Vorschau</a> · <a href={api+'/'+v._id+'/pdf?stand='+s._id+'&download=1'}>Download</a>{/if}</p>
          {:else}<p>Keine Formularstände vorhanden.</p>{/each}
        {/if}
        {#if darf('erstellen')}<button class="cm-aktion-neutral" disabled={beschaeftigt} onclick={() => aktion(v, 'duplizieren')}>Duplizieren</button>{/if}
        {#if darf('bearbeiten')}<button class="cm-aktion-warnung" disabled={beschaeftigt} onclick={() => aktion(v, v.archiviert ? 'reaktivieren' : 'archivieren')}>{v.archiviert ? 'Reaktivieren' : 'Archivieren'}</button>{/if}
        {#if darf('loeschen') && (v.archiviert || darf('bearbeiten'))}<button class="cm-aktion-gefahr" disabled={beschaeftigt} onclick={() => loeschen(v)}>Endgültig löschen</button>{/if}
      </section>
    {:else}<p>Noch keine Vorlagen vorhanden.</p>{/each}
  {:else}
    <form oninvalidcapture={(e)=>{const ziel=e.target;if(ziel instanceof HTMLElement){let el=ziel.parentElement;while(el){if(el instanceof HTMLDetailsElement)el.open=true;el=el.parentElement;}}}} onsubmit={(e) => { e.preventDefault(); void speichern(); }}>
      <fieldset disabled={beschaeftigt}>
        <legend>Allgemeine Angaben</legend>
        <label>Titel<input required maxlength="150" bind:value={entwurf.titel}/></label>
        <label>Jahr / Bestellaktion<input maxlength="150" bind:value={entwurf.aktion}/></label>
        <label>Hinweise<textarea maxlength="4000" bind:value={entwurf.hinweise}></textarea></label>
        <label>Bestellfrist<input bind:value={entwurf.bestellfrist}/></label>
      </fieldset>
      {#each entwurf.abschnitte as abschnitt, i (abschnitt)}
        <details class="abschnitt" open>
          <summary><strong>{abschnitt.titel || `Abschnitt ${i + 1}`}</strong><span class="abschnittinfo">{abschnitt.artikel.length} Artikelpositionen · {abschnitt.riegenIds.length ? abschnitt.riegenIds.length+' Riegen' : 'Alle Riegen'}</span></summary>
          <fieldset disabled={beschaeftigt} aria-label={abschnitt.titel || `Abschnitt ${i + 1}`}>
          <label>Titel<input required maxlength="150" bind:value={abschnitt.titel}/></label>
          <details><summary>Auswahloptionen (z. B. Erstes T-Shirt gratis)</summary>
          {#each abschnitt.auswahloptionen ?? [] as option, k}
            <label>Option {k+1}<input required maxlength="200" value={option} oninput={e=>{if(abschnitt.auswahloptionen) abschnitt.auswahloptionen[k]=e.currentTarget.value;}}/></label>
            <button class="cm-aktion-gefahr" type="button" onclick={()=>abschnitt.auswahloptionen?.splice(k,1)}>Option entfernen</button>
          {/each}
          <button class="cm-aktion-primaer" type="button" onclick={()=>{abschnitt.auswahloptionen=[...(abschnitt.auswahloptionen ?? []),''];}}>Option hinzufügen</button>
          </details>
          <fieldset><legend>Riegen (keine Auswahl = alle)</legend><div class="groessenwahl">{#each data.riegen as r}<label><input type="checkbox" checked={abschnitt.riegenIds.includes(r.id)} onchange={e=>{abschnitt.riegenIds=e.currentTarget.checked?[...abschnitt.riegenIds,r.id]:abschnitt.riegenIds.filter(id=>id!==r.id);}}/> {r.name}</label>{/each}</div></fieldset>
          <button class="cm-aktion-neutral" type="button" disabled={i === 0} onclick={() => verschieben(entwurf!.abschnitte, i, -1)}>Nach oben</button>
          <button class="cm-aktion-neutral" type="button" disabled={i === entwurf.abschnitte.length - 1} onclick={() => verschieben(entwurf!.abschnitte, i, 1)}>Nach unten</button>
          <button class="cm-aktion-gefahr" type="button" onclick={() => entwurf!.abschnitte.splice(i, 1)}>Abschnitt entfernen</button>
          {#each abschnitt.artikel as position, j}
            <div class="artikelzeile">
              <label>Artikel<select required bind:value={position.artikelId} onchange={() => { position.variantenIds = []; }}><option value="">Bitte wählen</option>{#each data.artikel as a}<option value={a.id}>{a.name}</option>{/each}</select></label>
              {#if data.artikel.find(a=>a.id===position.artikelId)?.hatGroessen}
                {@const varianten = data.varianten.filter(v=>v.artikelId===position.artikelId)}
                <div class="groessenblock"><strong>Grössen</strong>
                  <label><input type="checkbox" checked={position.variantenIds.length===0} onchange={(e)=>{position.variantenIds=e.currentTarget.checked ? [] : varianten.map(v=>v.id);}}/> Alle verfügbaren Grössen (auch zukünftige)</label>
                  <div class="groessenwahl">
                    {#each varianten as v (v.id)}
                      <label><input type="checkbox" checked={!position.variantenIds.length || position.variantenIds.includes(v.id)} onchange={(e)=>{const ids=position.variantenIds.length ? [...position.variantenIds] : varianten.map(x=>x.id); const neu=e.currentTarget.checked ? [...new Set([...ids,v.id])] : ids.filter(id=>id!==v.id); if(!neu.length){e.currentTarget.checked=true;fehler='Mindestens eine Grösse auswählen.';return;} position.variantenIds=neu;fehler='';}}/> {v.name}</label>
                    {/each}
                  </div>
                </div>
              {/if}
              <label>Grössenkategorie<select bind:value={position.groessenkategorie}><option value="">Keine Angabe</option><option value="Kinder">Kinder</option><option value="Damen">Damen</option><option value="Herren">Herren</option><option value="Unisex">Unisex</option></select></label>
              <label>Preisart<select bind:value={position.preisart}><option value="aktuell">Aktueller Preis</option><option value="fix">Fixpreis</option><option value="richtpreis">Richtpreis</option><option value="offen">Offener Preis</option></select></label>
              {#if position.preisart === 'fix' || position.preisart === 'richtpreis'}<label>Preis CHF<input type="number" min="0" step="0.01" required bind:value={position.preis}/></label>{/if}
              <details class="optionen"><summary>Weitere Optionen</summary><label>Hinweis<input bind:value={position.hinweis}/></label>
              <label><input type="checkbox" bind:checked={position.obligatorisch}/> Obligatorisch</label>
              </details><div class="zeilenaktionen"><button class="cm-aktion-neutral" type="button" onclick={()=>abschnitt.artikel.splice(j+1,0,{...neuerArtikel(),artikelId:position.artikelId,preisart:position.preisart,preis:position.preis})}>+ Kategorie</button><button class="cm-aktion-neutral" type="button" disabled={j === 0} onclick={() => verschieben(abschnitt.artikel, j, -1)}>Nach oben</button>
              <button class="cm-aktion-neutral" type="button" disabled={j === abschnitt.artikel.length - 1} onclick={() => verschieben(abschnitt.artikel, j, 1)}>Nach unten</button>
              <button class="cm-aktion-gefahr" type="button" onclick={() => abschnitt.artikel.splice(j, 1)}>Entfernen</button></div>
            </div>
          {/each}
          <button class="cm-aktion-primaer" type="button" onclick={() => abschnitt.artikel.push(neuerArtikel())}>Artikel hinzufügen</button>
          </fieldset>
        </details>
      {/each}
      <button class="cm-aktion-primaer" type="button" disabled={beschaeftigt} onclick={() => entwurf!.abschnitte.push({ titel: '', riegenIds: [], artikel: [] })}>Abschnitt hinzufügen</button>
      <fieldset disabled={beschaeftigt}><legend>Administratives</legend>
        <label><input type="checkbox" bind:checked={entwurf.felder.datum}/> Datum</label>
        <label><input type="checkbox" bind:checked={entwurf.felder.unterschrift}/> Unterschrift</label>
        <label><input type="checkbox" bind:checked={entwurf.felder.bemerkungen}/> Bemerkungen</label>
        <label><input type="checkbox" bind:checked={entwurf.felder.erstbezug}/> Erstbezug</label>
      </fieldset>
      <fieldset disabled={beschaeftigt}><legend>Rechnung und Zahlung</legend>
        <label><input type="checkbox" bind:checked={entwurf.felder.gesamtbetrag}/> Gesamtbetrag</label>
        <label>TWINT-Zahlungs-QR (PNG, max. 250 KB)<input type="file" accept="image/png" onchange={qrLaden}/></label>
        {#if entwurf.twintQr}
          <img src={entwurf.twintQr} alt="Hinterlegter TWINT-Zahlungs-QR" width="140"/>
          <button class="cm-aktion-gefahr" type="button" onclick={()=>{if(entwurf) entwurf.twintQr='';}}>QR entfernen</button>
        {/if}
        <p>Nur den offiziellen Zahlungs-QR des Vereins verwenden und vor der Ausgabe prüfen.</p>
        <label>Zahlungshinweise<textarea bind:value={entwurf.zahlungshinweise}></textarea></label>
        {#if entwurf.zahlung}
          <label>Zahlungsempfänger<input maxlength="150" bind:value={entwurf.zahlung.empfaenger}/></label>
          <label>IBAN<input maxlength="42" bind:value={entwurf.zahlung.iban}/></label>
          <label>Zahlungszweck<input maxlength="150" bind:value={entwurf.zahlung.zweck}/></label>
          <label>Zahlungsfrist<input maxlength="100" bind:value={entwurf.zahlung.frist}/></label>
        {/if}
      </fieldset>
      <button class="cm-aktion-primaer" type="submit" disabled={beschaeftigt}>Speichern</button>
      <button class="cm-aktion-neutral" type="button" disabled={beschaeftigt} onclick={() => { entwurf = null; auswahl = null; }}>Abbrechen</button>
    </form>
  {/if}
</main>
<style>
  main { max-width: 1000px; margin: 2rem auto; padding: 1rem; }
  section, fieldset { border: 1px solid #cbd5e1; border-radius: 8px; padding: 1rem; margin: 1rem 0; min-width: 0; }
  label { display: block; margin: .6rem 0; }
  input:not([type="checkbox"]), select, textarea { display: block; width: 100%; box-sizing: border-box; padding: .5rem; }
  button, a[class*="cm-aktion-"] { margin: .25rem; cursor: pointer; }
  a[class*="cm-aktion-"] { display:inline-block; }
  section { background:#fff; }
  .abschnitt { border:1px solid #cbd5e1; border-radius:8px; margin:1rem 0; }
  .abschnitt > summary { cursor:pointer; padding:.8rem 1rem; }
  .abschnitt > fieldset { border:0; margin:0; padding:0 1rem 1rem; }
  .abschnittinfo { margin-left:.8rem; font-size:.85em; opacity:.8; }
  .artikelzeile { display:grid; grid-template-columns:minmax(130px,1fr) minmax(180px,2fr) minmax(100px,1fr) minmax(110px,1fr); gap:.4rem .8rem; align-items:start; border-bottom:1px solid #cbd5e1; padding:.6rem 0; }
  .artikelzeile > label { margin:0; }
  .groessenblock { grid-column:2; grid-row:1 / span 2; }
  .optionen, .zeilenaktionen { grid-column:1 / -1; }
  @media(max-width:700px){ .artikelzeile { grid-template-columns:1fr 1fr; } .groessenblock { grid-column:1 / -1; grid-row:auto; } }
  .groessenwahl { display:flex; flex-wrap:wrap; gap:.5rem 1rem; }
</style>
