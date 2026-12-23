<script lang="ts">
  import { page } from '$app/state';
  import { verwendeRollenVorschau } from '../../../lib/rollenVorschau.svelte';
  import type { Berechtigung } from '../../../lib/server/berechtigungen';
  const vorschau = verwendeRollenVorschau();
  const profil = $derived(page.data.benutzer?.rolle === 'admin' && vorschau.profil ? vorschau.profil.berechtigungen : page.data.eigenesRollenprofil ? page.data.effektiveBerechtigungen ?? [] : null);
  const rolle = $derived(page.data.benutzer?.rolle === 'admin' ? vorschau.rolle ?? 'admin' : page.data.benutzer?.rolle);
  function darf(recht: Berechtigung) { return profil !== null ? profil.includes(recht) || profil.includes('mitglieder:verwalten') : rolle === 'admin'; }
  import Aktionsmeldung from '../../../lib/Aktionsmeldung.svelte';
  let importMeldung = $state('');
  import { onMount, tick } from 'svelte';

  type Mitglied = {
    _id: string;
    erstbezugsstatus?: { id: string; name: string; status: 'verfuegbar' | 'beansprucht' | 'nicht_berechtigt'; bezugsdatum: string | null; verkaufsId: string | null }[];
    clubdeskId: string;
    herkunft?: 'manuell' | 'clubdesk';
    anrede: string;
    nachname: string;
    vorname: string;
    anzeigename: string;
    adresse: string;
    plz: string;
    ort: string;
    status: string;
    aktiv: boolean;
    riegen?: string[];
    bereiche?: string[];
    clubdeskHauptgruppe?: string;
    clubdeskGruppen?: string[];
    clubdeskGruppendetails?: { gruppe: string; funktion: string | null }[];
  };

  type ImportErgebnis = {
    erfolg: boolean;
    eingelesen: number;
    neu: number;
    aktualisiert: number;
    unveraendert: number;
    hinweis?: string;
  };

  let mitglieder = $state<Mitglied[]>([]);
  let suche = $state('');
  let anspruchFilter = $state('');
  let herkunftFilter = $state('');
  const statusText = { verfuegbar: 'Verfügbar', beansprucht: 'Beansprucht', nicht_berechtigt: 'Nicht anspruchsberechtigt' };
  async function anspruchAendern(m: Mitglied, id: string, beansprucht: boolean, bestaetigt = false) {
    if (!darf('mitglieder:erstbezug')) return;
    if (speichern) return;
    if (!bestaetigt) { bestaetigung = { text: beansprucht ? 'Erstbezug als beansprucht markieren?' : 'Erstbezug wieder freigeben?', aktion: () => void anspruchAendern(m, id, beansprucht, true) }; return; }
    speichern = true;
    formularFehler = '';
    formularMeldung = '';
    try {
      const antwort = await fetch('/api/mitglieder', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: m._id, erstbezug: { id, beansprucht } }) });
      if (!antwort.ok) throw new Error(fehlerText(await antwort.json(), 'Erstbezugsänderung fehlgeschlagen.'));
      formularMeldung = 'Erstbezugsstatus aktualisiert.';
      await mitgliederLaden();
    } catch (e) { formularFehler = e instanceof Error ? e.message : 'Erstbezugsänderung fehlgeschlagen.'; }
    finally { speichern = false; }
  }
  let aktivFilter = $state('true');
  let bearbeiten = $state(false);
  let mitgliedId = $state('');
  let speichern = $state(false);
  let formularFehler = $state('');
  let formularMeldung = $state('');
  const leer = () => ({ vorname: '', nachname: '', anrede: '', adresse: '', plz: '', ort: '', riegen: [] as string[] });
  let formular = $state(leer());
  let formularElement = $state<HTMLFormElement>();
  let validiert = $state(false);
  let bestaetigung = $state<{ text: string; aktion: () => void } | null>(null);
  async function oeffnen(m?: Mitglied) {
    if (!darf(m ? 'mitglieder:bearbeiten' : 'mitglieder:erstellen')) return;
    mitgliedId = m?._id ?? '';
    formular = m ? { vorname: m.vorname, nachname: m.nachname, anrede: m.anrede, adresse: m.adresse, plz: m.plz, ort: m.ort, riegen: [...(m.riegen ?? [])] } : leer();
    formularFehler = '';
    formularMeldung = '';
    bearbeiten = true;
    validiert = false;
    await tick();
    formularElement?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    formularElement?.querySelector('input')?.focus({ preventScroll: true });
  }
  async function mitgliedSpeichern(dublettenBestaetigt = false) {
    if (!darf(mitgliedId ? 'mitglieder:bearbeiten' : 'mitglieder:erstellen')) return;
    if (speichern) return;
    validiert = true;
    if (!formular.vorname.trim() || !formular.nachname.trim()) {
      formularFehler = 'Bitte Vorname und Nachname ausfüllen.';
      return;
    }
    speichern = true;
    formularFehler = '';
    try {
      const antwort = await fetch('/api/mitglieder', {
        method: mitgliedId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mitgliedId ? { id: mitgliedId, daten: formular } : { ...formular, dublettenBestaetigt })
      });
      const daten = await antwort.json();
      if (!mitgliedId && antwort.status === 409 && daten.dubletten?.length && !dublettenBestaetigt) {
        bestaetigung = { text: 'Ein Mitglied mit diesem Namen existiert bereits. Trotzdem separat erfassen?', aktion: () => void mitgliedSpeichern(true) };
        return;
      }
      if (!antwort.ok) throw new Error(fehlerText(daten, 'Speichern fehlgeschlagen.'));
      formularMeldung = daten.dubletten?.length ? 'Mitglied gespeichert. Es bestehen weitere Mitglieder mit identischem Namen.' : 'Mitglied gespeichert.';
      bearbeiten = false;
      await mitgliederLaden();
    } catch (e) {
      formularFehler = e instanceof Error ? e.message : 'Speichern fehlgeschlagen.';
    } finally { speichern = false; }
  }
  async function statusAendern(m: Mitglied, bestaetigt = false) {
    if (!darf('mitglieder:status')) return;
    if (speichern) return;
    if (!bestaetigt) { bestaetigung = { text: m.aktiv ? 'Mitglied deaktivieren?' : 'Mitglied reaktivieren?', aktion: () => void statusAendern(m, true) }; return; }
    speichern = true;
    formularFehler = '';
    try {
      const antwort = await fetch('/api/mitglieder', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: m._id, aktiv: !m.aktiv }) });
      if (!antwort.ok) throw new Error(fehlerText(await antwort.json(), 'Statusänderung fehlgeschlagen.'));
      formularMeldung = 'Mitgliedsstatus aktualisiert.';
      await mitgliederLaden();
    } catch (e) { formularFehler = e instanceof Error ? e.message : 'Statusänderung fehlgeschlagen.'; }
    finally { speichern = false; }
  }
  let riege = $state('');
  let bereich = $state('');
  let riegen = $state<{ name: string; aktiv: boolean }[]>([]);
  async function riegenLaden() {
    try {
      const antwort = await fetch('/api/mitglieder/riegen');
      if (!antwort.ok) throw new Error('Riegen konnten nicht geladen werden.');
      riegen = await antwort.json();
    } catch (e) {
      fehlermeldung = e instanceof Error ? e.message : 'Riegen konnten nicht geladen werden.';
    }
  }
  let datei = $state<File | null>(null);
  let laden = $state(false);
  let importieren = $state(false);
  let fehlermeldung = $state('');
  let importFehler = $state('');
  let importErgebnis = $state<ImportErgebnis | null>(null);
  let dateiEingabe = $state<HTMLInputElement>();
  let letzteAnfrage = 0;

  function fehlerText(daten: unknown, standard: string): string {
    if (daten && typeof daten === 'object') {
      const eintrag = daten as Record<string, unknown>;
      if (typeof eintrag.fehler === 'string') return eintrag.fehler;
      if (typeof eintrag.message === 'string') return eintrag.message;
    }
    return standard;
  }

  async function mitgliederLaden(): Promise<void> {
    const anfrage = ++letzteAnfrage;
    laden = true;
    fehlermeldung = '';
    try {
      const antwort = await fetch(`/api/mitglieder?details=1&erstbezug=1&erstbezugsstatus=${encodeURIComponent(anspruchFilter)}&herkunft=${encodeURIComponent(herkunftFilter)}&aktiv=${encodeURIComponent(aktivFilter)}&suche=${encodeURIComponent(suche.trim())}&riege=${encodeURIComponent(riege)}&bereich=${encodeURIComponent(bereich)}`);
      const daten: unknown = await antwort.json();
      if (!antwort.ok) throw new Error(fehlerText(daten, 'Mitglieder konnten nicht geladen werden.'));
      if (!Array.isArray(daten)) throw new Error('Unerwartete Antwort vom Server.');
      if (anfrage === letzteAnfrage) mitglieder = daten as Mitglied[];
    } catch (fehler) {
      if (anfrage === letzteAnfrage) {
        fehlermeldung = fehler instanceof Error ? fehler.message : 'Unbekannter Fehler.';
        mitglieder = [];
      }
    } finally {
      if (anfrage === letzteAnfrage) laden = false;
    }
  }

  function dateiAuswaehlen(ereignis: Event): void {
    const eingabe = ereignis.currentTarget as HTMLInputElement;
    datei = eingabe.files?.[0] ?? null;
    importErgebnis = null;
    importMeldung = '';
    importFehler = '';
  }

  async function csvImportieren(): Promise<void> {
    if (!darf('mitglieder:importieren') || !datei || importieren) return;
    importieren = true;
    importFehler = '';
    importErgebnis = null;
    importMeldung = '';
    try {
      const formular = new FormData();
      formular.append('datei', datei);
      const antwort = await fetch('/api/mitglieder', { method: 'POST', body: formular });
      const daten: unknown = await antwort.json();
      if (!antwort.ok) throw new Error(fehlerText(daten, 'Der CSV-Import ist fehlgeschlagen.'));
      importErgebnis = daten as ImportErgebnis;
      importMeldung = 'Mitgliederimport erfolgreich abgeschlossen.';
      datei = null;
      if (dateiEingabe) dateiEingabe.value = '';
      await mitgliederLaden();
    } catch (fehler) {
      importFehler = fehler instanceof Error ? fehler.message : 'Unbekannter Fehler beim Import.';
    } finally {
      importieren = false;
    }
  }

  onMount(() => {
    void mitgliederLaden();
    void riegenLaden();
  });
</script>
<Aktionsmeldung fehler={importFehler} erfolg={importMeldung} fehlerSchliessen={() => importFehler = ''} erfolgSchliessen={() => importMeldung = ''} />

<Aktionsmeldung fehler={formularFehler} erfolg={formularMeldung} fehlerSchliessen={() => formularFehler = ''} erfolgSchliessen={() => formularMeldung = ''} />
{#if bestaetigung}
  <div class="dialog-hintergrund">
    <div role="alertdialog" aria-modal="true" aria-labelledby="bestaetigung-titel" aria-describedby="bestaetigung-text" class="dialog-karte">
      <h2 id="bestaetigung-titel">Bitte bestätigen</h2>
      <p id="bestaetigung-text">{bestaetigung.text}</p>
      <button type="button" class="sekundaer" onclick={() => bestaetigung = null}>Abbrechen</button>
      <button type="button" class="cm-aktion-primaer" onclick={() => { const aktion = bestaetigung?.aktion; bestaetigung = null; aktion?.(); }}>Bestätigen</button>
    </div>
  </div>
{/if}
<svelte:head>
  <title>Mitglieder | ClubMatiq</title>
  <meta name="description" content="ClubDesk-Mitglieder importieren und durchsuchen" />
</svelte:head>

<main class="seite">
  <a class="zurueck" href="/stammdaten">← Zurück zu Stammdaten</a>
  <header>
    <h1>Mitglieder</h1>
    <p>Erfasse Mitglieder manuell oder importiere sie aus ClubDesk.</p>
  </header>

  {#if darf('mitglieder:erstellen') || darf('mitglieder:bearbeiten')}
<section class="karte" aria-label="Manuelle Mitgliederverwaltung">
    {#if darf('mitglieder:erstellen')}<button type="button" class="cm-aktion-primaer" onclick={() => oeffnen()} disabled={speichern}>Mitglied hinzufügen</button>{/if}
    
    {#if bearbeiten}
      <h2>{mitgliedId ? 'Mitglied bearbeiten' : 'Mitglied hinzufügen'}</h2>
      <form bind:this={formularElement} class="bearbeitungsformular" novalidate onsubmit={(e) => { e.preventDefault(); void mitgliedSpeichern(); }}>
        <p class="hinweis">* Pflichtfelder</p>
        <div class="mitglied-formular">
          <label>Vorname <span class="pflicht">*</span><input required aria-invalid={validiert && !formular.vorname.trim()} maxlength="100" bind:value={formular.vorname} /></label>
          <label>Nachname <span class="pflicht">*</span><input required aria-invalid={validiert && !formular.nachname.trim()} maxlength="100" bind:value={formular.nachname} /></label>
          <label>Anrede <input maxlength="50" bind:value={formular.anrede} /></label>
          <label>Adresse <input maxlength="250" bind:value={formular.adresse} /></label>
          <label>PLZ <input maxlength="20" bind:value={formular.plz} /></label>
          <label>Ort <input maxlength="100" bind:value={formular.ort} /></label>
        </div>
        <fieldset><legend>Riegen</legend>
          {#each riegen.filter(r => r.aktiv) as r}
            <label><input type="checkbox" value={r.name} bind:group={formular.riegen} /> {r.name}</label>
          {/each}
        </fieldset>
        <button type="submit" class="cm-aktion-primaer" disabled={speichern}>Speichern</button>
        <button type="button" class="sekundaer" disabled={speichern} onclick={() => bearbeiten = false}>Abbrechen</button>
      </form>
    {/if}
  </section>
{/if}
  {#if darf('mitglieder:importieren')}
<section class="karte" aria-labelledby="import-titel">
    <h2 id="import-titel">ClubDesk-CSV importieren</h2>
    <p>Exportiere deine Mitglieder in ClubDesk als CSV-Datei. Importiert werden Anrede, Nachname, Vorname, Adresse, Ort, PLZ, ID und Status. Das Feld «aktiv» wird beim Import auf «Ja» gesetzt.</p>
    <p class="hinweis">Bestehende Mitglieder mit derselben ClubDesk-ID werden aktualisiert. Mitglieder, die in der CSV fehlen, bleiben gespeichert. ClubDesk-Gruppen und Funktionen werden übernommen. Mehrfache Einträge mit derselben ID und demselben Namen werden zusammengeführt.</p>
    <form onsubmit={(ereignis) => { ereignis.preventDefault(); void csvImportieren(); }}>
      <label for="csv-datei">CSV-Datei auswählen (max. 5 MB)</label>
      <input id="csv-datei" type="file" accept=".csv,text/csv" bind:this={dateiEingabe} onchange={dateiAuswaehlen} />
      <button type="submit" disabled={!datei || importieren} class="cm-aktion-primaer">{importieren ? 'Wird importiert …' : 'CSV importieren'}</button>
    </form>
    
    {#if importErgebnis}
      <div class="meldung erfolg" role="status">
        <strong>Import abgeschlossen.</strong>
        {importErgebnis.eingelesen} eingelesen · {importErgebnis.neu} neu · {importErgebnis.aktualisiert} aktualisiert · {importErgebnis.unveraendert} unverändert.
      </div>
    {/if}
  </section>
{/if}

  <section class="karte" aria-labelledby="liste-titel">
    <div class="listen-kopf">
      <div>
        <h2 id="liste-titel">Mitgliederübersicht</h2>
        <p class="hinweis">Die API zeigt maximal 50 Mitglieder pro Suche an. Suche nach Vorname, Nachname oder ClubDesk-ID.</p>
      </div>
      <button type="button" class="sekundaer" onclick={() => void mitgliederLaden()} disabled={laden}>Aktualisieren</button>
    </div>
    <form class="suche" onsubmit={(ereignis) => { ereignis.preventDefault(); void mitgliederLaden(); }}>
      <label for="mitglied-suche">Mitglied suchen</label>
      <div class="filter">
        <label>Erstbezugsstatus <select bind:value={anspruchFilter} onchange={() => void mitgliederLaden()}><option value="">Alle Ansprüche</option><option value="verfuegbar">Verfügbar</option><option value="beansprucht">Beansprucht</option><option value="nicht_berechtigt">Nicht anspruchsberechtigt</option></select></label>
        <label>Herkunft <select bind:value={herkunftFilter} onchange={() => void mitgliederLaden()}><option value="">Alle Herkünfte</option><option value="manuell">Manuell</option><option value="clubdesk">ClubDesk</option></select></label>
        <label>Aktivstatus <select bind:value={aktivFilter} onchange={() => void mitgliederLaden()}><option value="true">Aktiv</option><option value="false">Inaktiv</option><option value="alle">Alle</option></select></label>
        <label>Riege
          <select bind:value={riege} onchange={() => void mitgliederLaden()}>
            <option value="">Alle Riegen</option>
            <option value="__ohne">Nicht zugeordnet</option>
            {#each riegen.filter(r => r.aktiv) as r}<option value={r.name}>{r.name}</option>{/each}
          </select>
        </label>
        <label>Bereich
          <select bind:value={bereich} onchange={() => void mitgliederLaden()}>
            <option value="">Alle Bereiche</option>
            <option value="juko">JUKO</option>
            <option value="aktive">Aktivriege</option>
          </select>
        </label>
      </div>
      <div class="suchzeile">
        <input id="mitglied-suche" type="search" placeholder="Name oder ClubDesk-ID" bind:value={suche} />
        <button type="submit" disabled={laden} class="cm-aktion-primaer">{laden ? 'Suche …' : 'Suchen'}</button>
      </div>
    </form>

    {#if fehlermeldung}
      <p class="meldung fehler" role="alert">{fehlermeldung}</p>
    {:else if laden}
      <p class="hinweis" role="status">Mitglieder werden geladen …</p>
    {:else if mitglieder.length === 0}
      <p class="hinweis">Keine Mitglieder gefunden. Importiere eine CSV-Datei oder ändere die Suche.</p>
    {:else}
      <div class="tabellenbereich">
        <table>
          <thead>
            <tr><th>Anrede</th><th>Nachname</th><th>Vorname</th><th>Adresse</th><th>PLZ</th><th>Ort</th><th>ClubDesk-ID</th><th>Status</th><th>Aktiv</th><th>Riegen</th><th>Bereich</th><th>ClubDesk-Gruppen</th><th>Herkunft</th><th>Aktionen</th><th>Erstbezugsansprüche</th></tr>
          </thead>
          <tbody>
            {#each mitglieder as mitglied (mitglied._id)}
              <tr>
                <td>{mitglied.anrede || '–'}</td>
                <td>{mitglied.nachname || '–'}</td>
                <td>{mitglied.vorname || '–'}</td>
                <td>{mitglied.adresse || '–'}</td>
                <td>{mitglied.plz || '–'}</td>
                <td>{mitglied.ort || '–'}</td>
                <td>{mitglied.clubdeskId}</td>
                <td>{mitglied.status || '–'}</td>
                <td>{mitglied.aktiv ? 'Ja' : 'Nein'}</td>
                <td>{mitglied.riegen?.join(', ') || 'Nicht zugeordnet'}</td>
                <td>{mitglied.bereiche?.map(b => b === 'juko' ? 'JUKO' : 'Aktivriege').join(', ') || '–'}</td>
                <td><details><summary>Gruppen anzeigen</summary>
                  {#if mitglied.clubdeskHauptgruppe}<p>Hauptgruppe: {mitglied.clubdeskHauptgruppe}</p>{/if}
                  {#if mitglied.clubdeskGruppendetails?.length}
                    {#each mitglied.clubdeskGruppendetails as g}<div>{g.gruppe}{g.funktion ? ' (' + g.funktion + ')' : ''}</div>{/each}
                  {:else}
                    {#each mitglied.clubdeskGruppen ?? [] as g}<div>{g}</div>{/each}
                  {/if}
                </details></td>
                <td>{mitglied.herkunft === 'manuell' ? 'Manuell' : 'ClubDesk'}</td>
                <td>{#if mitglied.herkunft === 'manuell'}{#if darf('mitglieder:bearbeiten')}<button type="button" class="sekundaer" disabled={speichern} onclick={() => oeffnen(mitglied)}>Bearbeiten</button>{/if} {#if darf('mitglieder:status')}<button type="button" class="sekundaer" disabled={speichern} onclick={() => void statusAendern(mitglied)}>{mitglied.aktiv ? 'Deaktivieren' : 'Reaktivieren'}</button>{/if}{/if}</td>
                <td>
                  {#each mitglied.erstbezugsstatus ?? [] as anspruch (anspruch.id)}
                    <div class="anspruch">
                      <strong>{anspruch.name}</strong>
                      <span>{statusText[anspruch.status]}</span>
                      {#if anspruch.bezugsdatum}<span>Bezug: {new Date(anspruch.bezugsdatum).toLocaleDateString('de-CH')}</span>{/if}
                      {#if anspruch.verkaufsId}<span>Verkauf: {anspruch.verkaufsId}</span>{/if}
                      {#if anspruch.status === 'verfuegbar'}
                        {#if darf('mitglieder:erstbezug')}<button type="button" class="sekundaer" disabled={speichern} onclick={() => void anspruchAendern(mitglied, anspruch.id, true)}>Als beansprucht markieren</button>{/if}
                      {:else if anspruch.status === 'beansprucht' && !anspruch.verkaufsId}
                        {#if darf('mitglieder:erstbezug')}<button type="button" class="sekundaer" disabled={speichern} onclick={() => void anspruchAendern(mitglied, anspruch.id, false)}>Freigeben</button>{/if}
                      {/if}
                    </div>
                  {:else}–{/each}
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      <p class="hinweis">{mitglieder.length} Mitglied(er) angezeigt.</p>
    {/if}
  </section>
</main>

<style>
  .pflicht { color: #b91c1c; }
  .mitglied-formular input[aria-invalid="true"] { border-color: #b91c1c; }
  .bearbeitungsformular { scroll-margin-top: 100px; }
  .dialog-hintergrund { position: fixed; inset: 0; background: #0f172a80; display: grid; place-items: center; z-index: 1000; padding: 1rem; }
  .dialog-karte { background: white; color: #1e293b; border-radius: 14px; padding: 1.5rem; width: min(440px, 100%); box-sizing: border-box; box-shadow: 0 8px 30px #0f172a40; }
  .dialog-karte button { margin-right: .5rem; }
  .mitglied-formular { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: .75rem; }
  .mitglied-formular input { display: block; width: 100%; box-sizing: border-box; padding: .6rem; border: 1px solid #cbd5e1; border-radius: 8px; font: inherit; }
  .anspruch { display: grid; gap: .35rem; padding: .5rem 0; white-space: normal; min-width: 200px; }
  .seite { max-width: 1200px; margin: 0 auto; padding: 2rem 1.25rem 4rem; color: var(--text, #1e293b); }
  .zurueck { color: #2563eb; text-decoration: none; font-weight: 600; }
  header { margin: 1.5rem 0; }
  h1 { font-size: 2rem; margin: 0 0 .5rem; }
  h2 { font-size: 1.2rem; margin: 0 0 .7rem; }
  p { line-height: 1.55; }
  .karte { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.5rem; margin-bottom: 1.5rem; box-shadow: 0 2px 12px #0f172a0a; }
  .hinweis { color: #64748b; font-size: .92rem; }
  form { margin-top: 1.2rem; }
  label { display: block; font-weight: 600; margin-bottom: .5rem; }
  input[type="file"], input[type="search"] { border: 1px solid #cbd5e1; border-radius: 8px; padding: .75rem; background: #fff; font: inherit; max-width: 100%; }
  input[type="file"] { display: block; width: 100%; margin-bottom: 1rem; }
  input[type="search"] { flex: 1; min-width: 0; }
  button { background: #2563eb; color: #fff; border: 0; border-radius: 8px; padding: .75rem 1.2rem; font: inherit; font-weight: 600; cursor: pointer; }
  button:disabled { opacity: .55; cursor: not-allowed; }
  .sekundaer { background: #eff6ff; color: #1d4ed8; }
  .listen-kopf { display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; }
  .suche { margin-bottom: 1.2rem; }
  .filter { display: flex; flex-wrap: wrap; gap: 1rem; margin-bottom: .75rem; }
  .filter select { display: block; padding: .5rem; border: 1px solid #cbd5e1; border-radius: 8px; font: inherit; }
  details summary { cursor: pointer; color: #2563eb; }
  .suchzeile { display: flex; gap: .6rem; }
  .tabellenbereich { overflow-x: auto; }
  table { border-collapse: collapse; width: 100%; font-size: .9rem; }
  th, td { text-align: left; padding: .8rem .65rem; border-bottom: 1px solid #e2e8f0; white-space: nowrap; }
  th { background: #f8fafc; font-weight: 700; }
  .meldung { border-radius: 8px; padding: .9rem 1rem; margin-top: 1rem; }
  .fehler { background: #fef2f2; color: #991b1b; }
  .erfolg { background: #f0fdf4; color: #166534; }
  @media (max-width: 600px) { .seite { padding: 1.25rem .75rem 3rem; } .karte { padding: 1rem; } .listen-kopf { flex-direction: column; } .suchzeile { flex-direction: column; } }
</style>
