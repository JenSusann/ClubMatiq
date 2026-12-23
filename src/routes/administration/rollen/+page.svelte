<script lang="ts">
  import Aktionsmeldung from '../../../lib/Aktionsmeldung.svelte';
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import type { Berechtigung } from '../../../lib/server/berechtigungen';
  import { verwendeBestaetigung } from '../../../lib/bestaetigung';
  const bestaetigen = verwendeBestaetigung();
  import { verwendeRollenVorschau } from '../../../lib/rollenVorschau.svelte';
  const vorschau = verwendeRollenVorschau();
  const istAdmin = $derived(page.data.benutzer?.rolle === 'admin' && !page.data.eigenesRollenprofil);
  const adminModus = $derived(istAdmin && vorschau.rolle === 'admin');
  const profilrechte = $derived(page.data.effektiveBerechtigungen ?? []);
  const lesbar = $derived(adminModus || (istAdmin ? !!vorschau.profil?.berechtigungen.includes('rollen:lesen') : profilrechte.includes('rollen:lesen')));
  // Die Rollenvorschau bleibt lesend: keine Admin-Schreibanfragen in simulierter Rolle.
  const darf = (recht: Berechtigung) => adminModus || (!istAdmin && lesbar && profilrechte.includes(recht));
  const darfErstellen = $derived(darf('rollen:erstellen'));
  const darfBearbeiten = $derived(darf('rollen:bearbeiten'));
  const darfLoeschen = $derived(darf('rollen:loeschen'));
  let verwaltbareRollenIds = $state<string[]>([]);
  const darfRolleAendern = (id: string) => verwaltbareRollenIds.includes(id);
  type Profil = { _id: string; name: string; beschreibung: string; berechtigungen: string[]; revision: number };
  let rollen = $state<Profil[]>([]);
  let rechte = $state<string[]>([]);
  let altberechtigungen = $state<string[]>([]);
  const sichtbareRechte = $derived(rechte.filter(r => !altberechtigungen.includes(r) || auswahl.includes(r)));
  let name = $state('');
  let beschreibung = $state('');
  let auswahl = $state<string[]>([]);
  let bearbeitung = $state<Profil | null>(null);
  let vorlage = $state('');
  let standardvorlagen = $state<Record<string,string[]>>({});
  let profilvorlagen = $state<Record<string,string[] | null>>({});
  function vorlageAnwenden(wert: string) {
    vorlage = wert;
    auswahl = wert.startsWith('standard:') ? [...(standardvorlagen[wert.slice(9)] ?? [])] : wert.startsWith('profil:') ? [...(profilvorlagen[wert.slice(7)] ?? [])] : [];
  }
  type Migration = { id:string; name:string; revision:number; bisher:string[]; sammelrechte:string[]; hinzu:string[]; voraussetzungen:{recht:string; fehlt:string}[]; abloesbar:string[]; automatischAnwendbar:boolean };
  let migration = $state<Migration[] | null>(null);
  let migrationLaden = $state(false);
  async function migrationAnzeigen() {
    if (migrationLaden) return;
    migrationLaden = true; fehler = ''; migration = null;
    try {
      const res = await fetch('/api/rollen?migration=vorschau', {cache:'no-store'});
      const d = await res.json();
      if (!res.ok) throw new Error(d.fehler || 'Migrationsvorschau fehlgeschlagen.');
      migration = d.rollen;
    } catch (e) { fehler = e instanceof Error ? e.message : 'Migrationsvorschau fehlgeschlagen.'; }
    finally { migrationLaden = false; }
  }
  async function einzelrechteUebernehmen(m: Migration, abloesen = false) {
    if (speichern || migrationLaden || !adminModus || (!m.hinzu.length && !abloesen) || m.voraussetzungen.length) return;
    if (!await bestaetigen(abloesen ? 'Freigegebene Sammelrechte für «' + m.name + '» durch Einzelrechte ersetzen?' : 'Bereits wirksame Einzelrechte für «' + m.name + '» ausdrücklich speichern? Sammelrechte bleiben vorerst erhalten.', 'Übernehmen', false)) return;
    speichern = true; fehler = ''; erfolg = '';
    try {
      const res = await fetch('/api/rollen', {method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:m.id,revision:m.revision,aktion:abloesen ? 'sammelrechte_abloesen' : 'einzelrechte_materialisieren'})});
      const d = await res.json();
      if (!res.ok) throw new Error(d.fehler || 'Übernahme fehlgeschlagen.');
      await aktualisieren(); erfolg = 'Einzelrechte erfolgreich übernommen.';
    } catch(e) { fehler = e instanceof Error ? e.message : 'Übernahme fehlgeschlagen.'; }
    finally { speichern = false; }
  }
  let laden = $state(true);
  let speichern = $state(false);
  let aktiv = $state(false);
  let fehler = $state('');
  let erfolg = $state('');
  const gruppen: Record<string,string> = { kategorien:'Kategorien', lagerorte:'Lagerorte', groessen:'Grössen', lieferanten:'Lieferanten', riegen:'Riegen', meldungen:'Schadensmeldungen', rollen:'Rollenverwaltung', benutzer:'Benutzerverwaltung', verein:'Vereinseinstellungen', mail:'E-Mail-Einstellungen', qr:'QR-Code', inventarbewertung:'Inventarbewertung', inventar:'Inventar', ausleihen:'Ausleihen', stammdaten:'Stammdaten', inventur:'Inventur', rabatte:'Rabatte', verkauf:'Verkauf (bisheriges Sammelrecht)', kleiderformulare:'Kleiderbestellformulare', kleiderlieferantenbestellungen:'Lieferantenbestellungen', kleiderbestellbedarf:'Bestellbedarf', preiskorrekturen:'Preiskorrekturen', kleiderbestand:'Kleiderbestand und Preise', kleiderretouren:'Retouren', kleiderhistorie:'Verkaufshistorie', kleiderverkauf:'Verkauf', kleiderbestellungen:'Bestellverwaltung', mitglieder:'Mitglieder', finanzen:'Finanzen', buchhaltungsabgleich:'Buchhaltungsabgleich' };
  const hauptgruppen: Record<string,string[]> = { 'Administration':['rollen','benutzer','verein','mail'], 'Inventar':['inventar','qr'], 'Ausleihen':['ausleihen'], 'Vereinskleider':['verkauf','kleiderformulare','kleiderverkauf','kleiderbestellungen','kleiderretouren','kleiderbestand','kleiderbestellbedarf','kleiderlieferantenbestellungen','kleiderhistorie','preiskorrekturen','finanzen','buchhaltungsabgleich'], 'Inventur':['inventur'], 'Inventarbewertung':['inventarbewertung'], 'Schadensmeldungen':['meldungen'], 'Stammdaten':['stammdaten','kategorien','lagerorte','groessen','lieferanten','riegen','mitglieder','rabatte'] };
  const gruppenname = (recht: string) => Object.entries(hauptgruppen).find(([, keys]) => keys.includes(recht.split(':')[0]))?.[0] ?? 'Weitere Berechtigungen';
  const bereiche = $derived([...Object.keys(hauptgruppen), 'Weitere Berechtigungen'].map(titel => ({titel, rechte:sichtbareRechte.filter(r => gruppenname(r) === titel)})).filter(b => b.rechte.length));
  const aktionen: Record<string,string> = {lesen:'Lesen', erstellen:'Erstellen', bearbeiten:'Bearbeiten', loeschen:'Löschen', verwalten:'Verwalten (Sammelrecht)', erfassen:'Erfassen', rueckgabe:'Rückgabe erfassen', alle_lesen:'Alle lesen', zaehlen:'Zählen', abschliessen:'Abschliessen', korrigieren:'Korrigieren', stornieren:'Stornieren', speichern:'Speichern', exportieren:'Exportieren', archivieren:'Archivieren', einladen:'Einladen', testen:'Testversand', pdf:'PDF herunterladen', preise_bearbeiten:'Preise bearbeiten', einkaufspreise_lesen:'Einkaufspreise lesen', rechnung_erstellen:'Rechnung erstellen', zahlung_erfassen:'Zahlung erfassen', zahlung_korrigieren:'Zahlung korrigieren', gutschrift_bearbeiten:'Gutschrift bearbeiten', rabatt_korrigieren:'Rabatt korrigieren', rabatt:'Manuellen Rabatt gewähren', stand_speichern:'Stand speichern', wareneingang:'Wareneingang buchen', erstbezug:'Erstbezug bearbeiten', status:'Status ändern', zuordnung_entfernen:'Zuordnung entfernen'};
  const standard = $derived(Object.keys(standardvorlagen));
  async function aktualisieren() {
    laden = true; fehler = ''; migration = null;
    try {
      const res = await fetch('/api/rollen');
      const d = await res.json();
      aktiv = res.ok;
      if (!res.ok) throw new Error(d.fehler || 'Rollen konnten nicht geladen werden.');
      rollen = d.rollen; verwaltbareRollenIds = d.verwaltbareRollenIds ?? []; rechte = d.berechtigungen; altberechtigungen = d.altberechtigungen ?? []; standardvorlagen = d.standardvorlagen ?? {}; profilvorlagen = d.profilvorlagen ?? {};
    } catch (e) { fehler = e instanceof Error ? e.message : 'Laden fehlgeschlagen.'; }
    finally { laden = false; }
  }
  onMount(() => { if (lesbar) void aktualisieren(); });
  function neu() { bearbeitung = null; name = ''; beschreibung = ''; auswahl = []; vorlage = ''; }
  function bearbeiten(r: Profil) { bearbeitung = r; name = r.name; beschreibung = r.beschreibung; auswahl = [...r.berechtigungen]; vorlage = ''; }
  async function sichern() {
    if (!aktiv || speichern || (bearbeitung ? !darfBearbeiten || !darfRolleAendern(bearbeitung._id) : !darfErstellen)) return;
    speichern = true; fehler = ''; erfolg = '';
    try {
      const profil = { name, beschreibung, berechtigungen: auswahl };
      const body = bearbeitung ? { id: bearbeitung._id, revision: bearbeitung.revision, profil } : profil;
      const res = await fetch('/api/rollen', { method: bearbeitung ? 'PATCH' : 'POST', headers: { 'Content-Type':'application/json' }, body: JSON.stringify(body) });
      const d = await res.json();
      if (!res.ok) throw new Error(d.fehler || 'Speichern fehlgeschlagen.');
      const meldung = bearbeitung ? 'Rollenprofil erfolgreich bearbeitet.' : vorlage.startsWith('profil:') ? 'Rollenprofil erfolgreich dupliziert.' : 'Rollenprofil erfolgreich erstellt.';
      neu(); await aktualisieren(); erfolg = meldung;
    } catch (e) { fehler = e instanceof Error ? e.message : 'Speichern fehlgeschlagen.'; }
    finally { speichern = false; }
  }
  async function entfernen(r: Profil) {
    if (!aktiv || speichern || !darfLoeschen || !darfRolleAendern(r._id) || !await bestaetigen('Rollenprofil «' + r.name + '» löschen?', 'Löschen', true)) return;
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
  <p>Standardrollen bleiben geschützt. Eigene Profile enthalten ausschliesslich delegierbare Fachrechte. Vorlagen können vor dem Speichern angepasst werden. Sammelrechte können weiterhin Einzelrechte einschliessen.</p>
  {#if !lesbar}<p>In dieser Rollenansicht nicht verfügbar.</p>
  {:else}
    {#if istAdmin && !adminModus}<p class="hinweis">Rollenvorschau – Änderungen sind in der Vorschau deaktiviert.</p>{/if}
    <Aktionsmeldung {fehler} {erfolg} fehlerSchliessen={() => fehler = ''} erfolgSchliessen={() => erfolg = ''} />
    {#if laden}<p>Rollen werden geladen …</p>
    {:else if aktiv}
      <section><div class="abschnitt-kopf"><div><h2>Eigene Rollen</h2><p class="hinweis">Alle individuellen Rollen deines Vereins.</p></div><button class="cm-aktion-neutral" onclick={aktualisieren} disabled={laden || speichern}>Aktualisieren</button></div>
        {#if adminModus}<button class="cm-aktion-neutral" onclick={migrationAnzeigen} disabled={migrationLaden || speichern}>{migrationLaden ? 'Vorschau wird geladen …' : 'Berechtigungsmigration prüfen'}</button>
        {#if migration !== null}
          <section aria-label="Migrationsvorschau">
            <h3>Migrationsvorschau</h3>
            <p>Die Vorschau verändert keine Rollen. Einzelrechte können ausdrücklich übernommen werden; Sammelrechte bleiben bis zur Ablösung erhalten. Fehlende Voraussetzungen werden nicht automatisch vergeben.</p>
            <button class="cm-aktion-neutral" onclick={() => migration = null}>Vorschau schliessen</button>
            {#if migration.length === 0}<p>Keine eigenen Rollen vorhanden.</p>{/if}
            {#each migration as m (m.id)}
              <details class="rechte-gruppe"><summary>{m.name} – {m.sammelrechte.length} Sammelrechte, {m.hinzu.length} implizite Einzelrechte</summary>
                <p><strong>Bisherige Sammelrechte</strong></p>
                {#if m.sammelrechte.length === 0}<p>Keine.</p>{:else}<ul>{#each m.sammelrechte as recht}<li>{recht}</li>{/each}</ul>{/if}
                <p><strong>Implizite Einzelrechte</strong></p>
                {#if m.hinzu.length === 0}<p>Keine.</p>{:else}<ul>{#each m.hinzu as recht}<li>{recht}</li>{/each}</ul>{/if}
                {#if m.hinzu.length && !m.voraussetzungen.length}<button class="cm-aktion-primaer" disabled={speichern || migrationLaden} onclick={() => einzelrechteUebernehmen(m)}>Einzelrechte übernehmen</button>{/if}
                {#if m.abloesbar?.length && !m.voraussetzungen.length}<p>Ablösbare Sammelrechte: {m.abloesbar.join(', ')}</p><button class="cm-aktion-primaer" disabled={speichern || migrationLaden} onclick={() => einzelrechteUebernehmen(m,true)}>Freigegebene Sammelrechte ablösen</button>{/if}
                {#if m.voraussetzungen.length}<p><strong>Fehlende Voraussetzungen – manuell prüfen</strong></p><ul>{#each m.voraussetzungen as v}<li>{v.recht}: {v.fehlt}</li>{/each}</ul>{/if}
              </details>
            {/each}
          </section>
        {/if}
        {/if}
        {#if rollen.length === 0}<p>Noch keine eigenen Rollen vorhanden.</p>{/if}
        <div class="cm-tabellenbereich"><table><thead><tr><th>Name</th><th>Beschreibung</th><th>Berechtigungen</th><th>Aktion</th></tr></thead><tbody>{#each rollen as r (r._id)}
          <tr><td><strong>{r.name}</strong></td><td>{r.beschreibung}</td><td><details><summary>{r.berechtigungen.length} Rechte</summary>{#each [...new Set(r.berechtigungen.map(gruppenname))] as titel}<div class="rollen-gruppenzeile"><strong>{titel}</strong>: {r.berechtigungen.filter(recht => gruppenname(recht) === titel).length}<ul>{#each r.berechtigungen.filter(recht => gruppenname(recht) === titel) as recht}<li>{gruppen[recht.split(":")[0]] ?? recht.split(":")[0]} – {aktionen[recht.split(":")[1]] ?? recht.split(":")[1]}</li>{/each}</ul></div>{/each}</details></td><td><div class="rollen-aktionen">
            {#if darfBearbeiten && darfRolleAendern(r._id)}<button class="cm-aktion-primaer" disabled={speichern} onclick={() => bearbeiten(r)}>Bearbeiten</button>{/if}
            {#if darfErstellen && profilvorlagen[r._id]}<button class="cm-aktion-neutral" disabled={speichern} onclick={() => { neu(); name = r.name + ' Kopie'; beschreibung = r.beschreibung; vorlageAnwenden('profil:' + r._id); }}>Duplizieren</button>{/if}
            {#if darfLoeschen && darfRolleAendern(r._id)}<button class="cm-aktion-gefahr" disabled={speichern} onclick={() => entfernen(r)}>Löschen</button>{/if}
          </div></td></tr>
        {/each}</tbody></table></div>
      </section>
      {#if darfErstellen || (darfBearbeiten && bearbeitung)}<section><h2>{bearbeitung ? 'Rolle bearbeiten' : 'Neue Rolle'}</h2>
        {#if !adminModus}<p class="hinweis">Du kannst nur eigene Fachrechte vergeben. Rollenverwaltungsrechte und geschützte Rollen bleiben Administratoren vorbehalten.</p>{/if}
        <form onsubmit={(e) => { e.preventDefault(); void sichern(); }}>
          <label>Name<input required maxlength="80" bind:value={name} /></label>
          <label>Beschreibung<textarea maxlength="1000" bind:value={beschreibung}></textarea></label>
          {#if !bearbeitung}<label>Vorlage<select value={vorlage} onchange={(event) => vorlageAnwenden(event.currentTarget.value)}><option value="">Leeres Profil</option>{#each standard as s}<option value={'standard:' + s}>{s}</option>{/each}{#each rollen as r}<option value={'profil:' + r._id} disabled={!profilvorlagen[r._id]}>{r.name}{!profilvorlagen[r._id] ? ' (Migration erforderlich)' : ''}</option>{/each}</select></label>{/if}
          {#if true}
            {#each bereiche as bereich (bereich.titel)}
            <details class="rechte-gruppe hauptgruppe"><summary><span>{bereich.titel}</span><span class="rechte-anzahl">{bereich.rechte.filter(r => auswahl.includes(r)).length} / {bereich.rechte.length} ausgewählt</span></summary><div class="untergruppen">
            {#each [...new Set(bereich.rechte.map(r => r.split(':')[0]))] as key (key)}
              {#if rechte.some(r => r.startsWith(key + ':'))}
                <details class="rechte-gruppe"><summary><span>{gruppen[key] ?? key}</span><span class="rechte-anzahl">{auswahl.filter(r => r.startsWith(key + ':')).length} / {sichtbareRechte.filter(r => r.startsWith(key + ':')).length} ausgewählt</span></summary><fieldset aria-label={gruppen[key] ?? key}>{#each sichtbareRechte.filter(r => r.startsWith(key + ':')) as recht (recht)}<label class="check"><input type="checkbox" bind:group={auswahl} value={recht} />{aktionen[recht.split(':')[1]] ?? recht.split(':')[1]}{#if altberechtigungen.includes(recht)} (Altberechtigung – nur bestehende Zuweisung){/if}</label>{/each}</fieldset></details>
              {/if}
            {/each}
            </div></details>
            {/each}
          {:else}<p>Die Rechte der Vorlage werden serverseitig kopiert und können anschliessend bearbeitet werden.</p>{/if}
          <button class="cm-aktion-primaer" type="submit" disabled={speichern}>Speichern</button><button class="cm-aktion-neutral" type="button" disabled={speichern} onclick={neu}>Zurücksetzen</button>
        </form>
      </section>{/if}
    {:else}<button class="cm-aktion-neutral" onclick={aktualisieren}>Erneut laden</button>{/if}
  {/if}
</main>
<style>
  main{max-width:1000px;margin:30px auto;padding:20px}section{background:white;border:1px solid #e2e8f0;border-radius:12px;padding:20px;margin:20px 0}.abschnitt-kopf{display:flex;justify-content:space-between;align-items:center;gap:16px;margin-bottom:16px}.abschnitt-kopf h2{margin:0}.hinweis{color:#64748b;margin:6px 0 0}table{width:100%;border-collapse:collapse;text-align:left}th,td{padding:14px 12px;border-bottom:1px solid #e2e8f0;vertical-align:middle}th{color:#64748b;background:#f1f5f9;white-space:nowrap}.rollen-aktionen{display:flex;flex-direction:column;align-items:flex-start;gap:6px}.rollen-aktionen button{margin:0;white-space:nowrap}label{display:flex;flex-direction:column;gap:6px;margin:12px 0}input,textarea,select{font:inherit;padding:10px;border:1px solid #cbd5e1;border-radius:8px}button{margin:4px;cursor:pointer}button.cm-aktion-gefahr{background:#fee2e2!important;color:#991b1b!important}button:focus-visible{outline:2px solid #2563eb;outline-offset:2px}h1,h2{color:#172b4d}fieldset{border:1px solid #cbd5e1;margin:12px 0}.check{flex-direction:row;align-items:center}
  .rechte-gruppe{border:1px solid #cbd5e1;border-radius:8px;margin:8px 0}.rechte-gruppe summary{cursor:pointer;padding:12px 14px;font-weight:600;color:#172b4d}.rechte-gruppe summary:focus-visible{outline:2px solid #2563eb;outline-offset:2px}.rechte-anzahl{float:right;font-size:13px;font-weight:400;color:#64748b}.rechte-gruppe fieldset{border:0;border-top:1px solid #e2e8f0;margin:0;padding:4px 14px}.rechte-gruppe[open] summary{background:#f1f5f9;border-radius:8px 8px 0 0}
  .hauptgruppe>summary{font-size:16px}.untergruppen{padding:4px 14px 12px}.untergruppen .rechte-gruppe{margin:8px 0}.rollen-gruppenzeile{font-size:13px;margin-top:5px}
</style>
