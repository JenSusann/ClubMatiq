<script lang="ts">
  import Aktionsmeldung from '../../lib/Aktionsmeldung.svelte';
  import { verwendeBestaetigung } from '../../lib/bestaetigung';
  const bestaetigen = verwendeBestaetigung();
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { verwendeRollenVorschau } from '../../lib/rollenVorschau.svelte';

  const rollenVorschau = verwendeRollenVorschau();
  const echteRolle = $derived(page.data.benutzer?.rolle ?? 'mitglied');
  const angezeigteRolle = $derived(echteRolle === 'admin' ? rollenVorschau.rolle : echteRolle);
  const profil = $derived(echteRolle === 'admin' && rollenVorschau.profil ? rollenVorschau.profil.berechtigungen : page.data.eigenesRollenprofil ? page.data.effektiveBerechtigungen ?? [] : null);
  const darfArchivieren = $derived(profil !== null ? profil.includes('inventar:archivieren') : angezeigteRolle === 'admin' || angezeigteRolle === 'materialverantwortlich');
  const darfLoeschen = $derived(profil !== null ? profil.includes('inventar:loeschen') : angezeigteRolle === 'admin' || angezeigteRolle === 'materialverantwortlich');
  const darfBearbeiten = $derived(profil !== null ? profil.includes('inventar:bearbeiten') : angezeigteRolle === 'admin' || angezeigteRolle === 'materialverantwortlich');

  const werteSichtbar = $derived(!page.data.eigenesRollenprofil || ((page.data.effektiveBerechtigungen ?? []).includes('finanzen:lesen') || (page.data.effektiveBerechtigungen ?? []).includes('inventar:bearbeiten')));

  type Variante = {
    groesseId: string;
    groesse: string;
    sortierung: number;
    menge: number;
    einzelwert?: number;
    mindestbestand?: number;
    unterMindestbestand?: boolean;
  };
  type Artikel = {
    _id: string;
    archiviert?: boolean;
    archiviertAm?: string | null;
    archiviertVonName?: string | null;
    name: string;
    kategorieId: string;
    kategorie: string;
    lagerortId: string;
    lagerort: string;
    beschreibung: string;
    hatGroessen: boolean;
    gesamtmenge: number;
    mindestbestand?: number;
    unterMindestbestand?: boolean;
    inventarwert?: number;
    einzelwert?: number;
    varianten: Variante[];
    lieferantId?: string | null;
  };

  let artikel = $state<Artikel[]>([]);
  let lieferanten = $state<{ _id: string; name: string }[]>([]);
  let artikelLieferanten = $state<Record<string, string>>({});
  let suche = $state('');
  let kategorieFilter = $state('');
  let lagerortFilter = $state('');
  let nurUnterMindestbestand = $state(false);
  let archivFilter = $state<'aktiv' | 'archiviert' | 'alle'>('aktiv');
  let ausgeklappteArtikel = $state<string[]>([]);
  let wirdGeladen = $state(true);
  let fehlermeldung = $state('');
  let erfolgsmeldung = $state('');
  let wirdGeloescht = $state<string | null>(null);

  const exportUrl = $derived('/api/export/inventar?' + new URLSearchParams({
    modus: 'inventar', suche, kategorie: kategorieFilter, lagerort: lagerortFilter, archiv: archivFilter
  }).toString());

  function lieferantenName(a: Artikel): string {
    const id = artikelLieferanten[a._id] ?? a.lieferantId;
    return lieferanten.find((l) => l._id === id)?.name ?? 'Nicht zugeordnet';
  }

  let kategorien = $derived([...new Set(artikel.map((a) => a.kategorie))].sort());
  let lagerorte = $derived([...new Set(artikel.map((a) => a.lagerort))].sort());

  let gefilterteArtikel = $derived(
    artikel.filter((a) => {
      const suchtext = suche.toLocaleLowerCase('de-CH').trim();
      const passtZurSuche = !suchtext || [
        a.name, a.kategorie, a.lagerort, lieferantenName(a)
      ].some((wert) => wert.toLocaleLowerCase('de-CH').includes(suchtext));
      const passtZurKategorie = !kategorieFilter || a.kategorie === kategorieFilter;
      const passtZumLagerort = !lagerortFilter || a.lagerort === lagerortFilter;
      return (archivFilter === 'alle' || (archivFilter === 'archiviert' ? a.archiviert === true : a.archiviert !== true)) && passtZurSuche && passtZurKategorie && passtZumLagerort && (!nurUnterMindestbestand || a.unterMindestbestand === true);
    })
  );

  let gesamtArtikel = $derived(gefilterteArtikel.length);
  let gesamtBestand = $derived(gefilterteArtikel.reduce((summe, a) => summe + a.gesamtmenge, 0));
  let gesamtWert = $derived(gefilterteArtikel.reduce((summe, a) => summe + (a.inventarwert ?? 0), 0));

  function formatiereCHF(wert: number | undefined) {
    if (wert === undefined || !Number.isFinite(wert)) return '–';
    return wert.toLocaleString('de-CH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function detailsUmschalten(id: string) {
    ausgeklappteArtikel = ausgeklappteArtikel.includes(id)
      ? ausgeklappteArtikel.filter((x) => x !== id)
      : [...ausgeklappteArtikel, id];
  }

  async function artikelLoeschen(a: Artikel) {
    if (!darfLoeschen) return;
    const bestaetigt = await bestaetigen(
      `Möchtest du den Artikel "${a.name}" wirklich löschen?\n\n` +
      'Der Artikel und seine Grössenbestände werden dauerhaft gelöscht.', 'Löschen', true
    );
    if (!bestaetigt) return;
    wirdGeloescht = a._id;
    fehlermeldung = '';
    erfolgsmeldung = '';
    try {
      const antwort = await fetch(`/api/artikel/${a._id}`, { method: 'DELETE' });
      const daten = await antwort.json();
      if (!antwort.ok) throw new Error(daten.fehler || 'Artikel konnte nicht gelöscht werden.');
      artikel = artikel.filter((eintrag) => eintrag._id !== a._id);
      ausgeklappteArtikel = ausgeklappteArtikel.filter((id) => id !== a._id);
      erfolgsmeldung = `Artikel «${a.name}» gelöscht.`;
    } catch (error) {
      fehlermeldung = error instanceof Error ? error.message : 'Löschen fehlgeschlagen.';
    } finally {
      wirdGeloescht = null;
    }
  }

  async function archivStatusAendern(a: Artikel) {
    if (!darfArchivieren) return;
    const archivieren = a.archiviert !== true;
    if (!(await bestaetigen(archivieren
      ? `Artikel "${a.name}" archivieren? Der Bestand bleibt gespeichert, der Artikel wird aus der aktiven Ansicht ausgeblendet.`
      : `Artikel "${a.name}" wieder aktivieren?`, archivieren ? 'Archivieren' : 'Aktivieren'))) return;
    wirdGeloescht = a._id;
    fehlermeldung = '';
    erfolgsmeldung = '';
    try {
      const antwort = await fetch(`/api/artikel/${a._id}/archiv`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ archiviert: archivieren })
      });
      const daten = await antwort.json();
      if (!antwort.ok) throw new Error(daten.fehler ?? 'Archivstatus konnte nicht geändert werden.');
      artikel = artikel.map((eintrag) => eintrag._id === a._id
        ? { ...eintrag, archiviert: archivieren, archiviertAm: archivieren ? new Date().toISOString() : null }
        : eintrag);
      erfolgsmeldung = `Artikel «${a.name}» ${archivieren ? 'archiviert' : 'aktiviert'}.`;
      await artikelLaden(false);
    } catch (error) {
      fehlermeldung = error instanceof Error ? error.message : 'Archivierung fehlgeschlagen.';
    } finally { wirdGeloescht = null; }
  }

  async function artikelLaden(initial = true) {
    if (initial) wirdGeladen = true;
    fehlermeldung = '';
    try {
      const antwort = await fetch('/api/inventar-uebersicht');
      if (!antwort.ok) throw new Error('Inventar konnte nicht geladen werden.');
      artikel = await antwort.json();
      const [artikelAntwort, lieferantenAntwort] = await Promise.allSettled([
        fetch('/api/artikel'),
        fetch('/api/lieferanten')
      ]);
      if (artikelAntwort.status === 'fulfilled' && artikelAntwort.value.ok) {
        const alleArtikel: { _id: string; lieferantId?: string | null }[] =
          await artikelAntwort.value.json();
        artikelLieferanten = Object.fromEntries(
          alleArtikel.filter((a) => a.lieferantId).map((a) => [a._id, a.lieferantId!])
        );
      }
      if (lieferantenAntwort.status === 'fulfilled' && lieferantenAntwort.value.ok) {
        const daten: unknown = await lieferantenAntwort.value.json();
        if (Array.isArray(daten)) {
          lieferanten = daten;
        } else if (daten && typeof daten === 'object' && 'lieferanten' in daten &&
          Array.isArray(daten.lieferanten)) {
          lieferanten = daten.lieferanten;
        }
      }
    } catch (error) {
      fehlermeldung = error instanceof Error ? error.message : 'Laden fehlgeschlagen.';
    } finally {
      wirdGeladen = false;
    }
  }

  onMount(() => {
    nurUnterMindestbestand = new URLSearchParams(window.location.search).get('mindestbestand') === '1';
    artikelLaden();
  });
</script>
<Aktionsmeldung fehler={fehlermeldung} erfolg={erfolgsmeldung} fehlerSchliessen={() => fehlermeldung = ''} erfolgSchliessen={() => erfolgsmeldung = ''} />

<svelte:head><title>Inventarverwaltung – ClubMatiq</title></svelte:head>

<main>
  <div class="kopf">
    <div>
      <h1>Inventarverwaltung</h1>
      <p>Verwalte das Material und die Vereinskleider.</p>
    </div>
    <div class="kopf-aktionen"><a href="/inventar/lagerbewegungen" class="button">Gesamtes Lagerbewegungsjournal</a></div>
  </div>

  

  {#if wirdGeladen}
    <p>Inventar wird geladen ...</p>
  {:else}
    <div class="kennzahlen">
      <div class="kennzahl"><span>Artikel</span><strong>{gesamtArtikel}</strong></div>
      <div class="kennzahl"><span>Gesamtbestand</span><strong>{gesamtBestand} Stück</strong></div>
      {#if werteSichtbar}<div class="kennzahl"><span>Inventarwert</span><strong>CHF {formatiereCHF(gesamtWert)}</strong></div>{/if}
    </div>

    <section class="bereich">
      {#if page.data.eigenesRollenprofil ? (page.data.effektiveBerechtigungen ?? []).includes('finanzen:lesen') : darfBearbeiten || angezeigteRolle === 'kassier'}
        <div class="export-zeile">
          <a class="export-button" href={exportUrl}>CSV exportieren (aktuelle Filter)</a>
        </div>
      {/if}
      <div class="filter">
        <div class="feld">
          <label for="suche">Artikel suchen</label>
          <input id="suche" type="search"
            placeholder="Name, Kategorie, Lagerort oder Lieferant ..."
            bind:value={suche} />
        </div>
        <div class="feld">
          <label for="kategorie">Kategorie</label>
          <select id="kategorie" bind:value={kategorieFilter}>
            <option value="">Alle Kategorien</option>
            {#each kategorien as kategorie}
              <option value={kategorie}>{kategorie}</option>
            {/each}
          </select>
        </div>
        <div class="feld">
          <label for="lagerort">Lagerort</label>
          <select id="lagerort" bind:value={lagerortFilter}>
            <option value="">Alle Lagerorte</option>
            {#each lagerorte as lagerort}
              <option value={lagerort}>{lagerort}</option>
            {/each}
          </select>
        </div>
      </div>

      <div class="feld archiv-filter">
        <label for="archiv-filter">Artikelstatus</label>
        <select id="archiv-filter" bind:value={archivFilter}>
          <option value="aktiv">Aktive Artikel</option>
          <option value="archiviert">Archivierte Artikel</option>
          <option value="alle">Alle Artikel</option>
        </select>
      </div>
      <label class="mindest-filter"><input type="checkbox" bind:checked={nurUnterMindestbestand} /> Nur Artikel unter Mindestbestand anzeigen</label>
      <div class="tabellen-container">
        <table>
          <thead>
            <tr>
              <th>Artikel</th><th>Kategorie</th><th>Lagerort</th>
              <th>Standardlieferant</th><th>Bestand</th>
              {#if werteSichtbar}<th>Inventarwert</th>{/if}<th>Aktionen</th>
            </tr>
          </thead>
          <tbody>
            {#each gefilterteArtikel as a (a._id)}
              <tr>
                <td><strong>{a.name}</strong>{#if a.archiviert}<small>Archiviert{a.archiviertAm ? ` am ${new Date(a.archiviertAm).toLocaleDateString("de-CH")}` : ""}{a.archiviertVonName ? ` · ${a.archiviertVonName}` : ""}</small>{/if}{#if a.unterMindestbestand}<span class="bestandswarnung">Unter Mindestbestand</span>{/if}</td>
                <td>{a.kategorie}</td>
                <td>{a.lagerort}</td>
                <td>{lieferantenName(a)}</td>
                <td>{a.gesamtmenge} Stück{#if !a.hatGroessen && (a.mindestbestand ?? 0) > 0}<small>Minimum: {a.mindestbestand}</small>{/if}</td>
                {#if werteSichtbar}<td>CHF {formatiereCHF(a.inventarwert)}</td>{/if}
                <td>
                  <div class="artikel-aktionen">
                    <button type="button" class="details-button"
                      onclick={() => detailsUmschalten(a._id)}
                      aria-expanded={ausgeklappteArtikel.includes(a._id)}>
                      {ausgeklappteArtikel.includes(a._id) ? 'Schliessen' : 'Anzeigen'}
                    </button>
                    <a href={`/inventar/${a._id}`} class="bearbeiten-button">Details / Verlauf</a>
                    {#if darfBearbeiten}
                      <a href={`/inventar/${a._id}/bearbeiten`} class="bearbeiten-button">Bearbeiten</a>
                    {/if}
                    {#if darfArchivieren}
                      <button type="button" class="details-button" disabled={wirdGeloescht !== null} onclick={() => archivStatusAendern(a)}>
                        {wirdGeloescht === a._id ? 'Speichern ...' : a.archiviert ? 'Reaktivieren' : 'Archivieren'}
                      </button>
                    {/if}
                    {#if darfLoeschen}
                      <button type="button" class="loeschen-button"
                        disabled={wirdGeloescht !== null}
                        onclick={() => artikelLoeschen(a)}>
                        {wirdGeloescht === a._id ? 'Löschen ...' : 'Löschen'}
                      </button>
                    {/if}
                  </div>
                </td>
              </tr>
              {#if ausgeklappteArtikel.includes(a._id)}
                <tr class="detail-zeile">
                  <td colspan={werteSichtbar ? 7 : 6}>
                    <div class="details">
                      {#if a.beschreibung}
                        <p><strong>Beschreibung:</strong> {a.beschreibung}</p>
                      {/if}
                      {#if a.hatGroessen}
                        <h3>Bestand nach Grösse</h3>
                        <table class="varianten-tabelle">
                          <thead>
                            <tr><th>Grösse</th><th>Bestand</th>{#if werteSichtbar}<th>Einzelwert</th><th>Gesamtwert</th>{/if}</tr>
                          </thead>
                          <tbody>
                            {#each a.varianten.filter((variante) => variante.menge > 0 || variante.unterMindestbestand) as variante (variante.groesseId)}
                              <tr>
                                <td>{variante.groesse}</td>
                                <td>{variante.menge} Stück{#if (variante.mindestbestand ?? 0) > 0}<small>Minimum: {variante.mindestbestand}</small>{/if}{#if variante.unterMindestbestand}<span class="bestandswarnung">Zu wenig Bestand</span>{/if}</td>
                                {#if werteSichtbar}<td>CHF {formatiereCHF(variante.einzelwert)}</td>
                                <td>CHF {formatiereCHF(variante.einzelwert === undefined ? undefined : variante.menge * variante.einzelwert)}</td>{/if}
                              </tr>
                            {/each}
                          </tbody>
                        </table>
                        {#if !a.varianten.some((variante) => variante.menge > 0)}
                          <p class="kein-bestand">Aktuell kein Bestand vorhanden.</p>
                        {/if}
                      {:else}
                        {#if werteSichtbar}<p><strong>Einzelwert:</strong> CHF {formatiereCHF(a.einzelwert)}</p>{/if}
                      {/if}
                    </div>
                  </td>
                </tr>
              {/if}
            {/each}
          </tbody>
        </table>
        {#if gefilterteArtikel.length === 0}
          <p class="leer">Keine passenden Inventarartikel gefunden.</p>
        {/if}
      </div>
    </section>
  {/if}
</main>

<style>
  .kopf-aktionen { display:flex; gap:10px; flex-wrap:wrap; align-items:center; }

  main { max-width:1200px; margin:40px auto; padding:20px; }
  .kopf { display:flex; justify-content:space-between; align-items:center; gap:20px; margin-bottom:30px; }
  h1 { color:#172b4d; margin-bottom:8px; }
  .kopf p { color:#64748b; margin:0; }
  .button { display:inline-block; background:#172b4d; color:white; padding:12px 20px;
    border-radius:8px; text-decoration:none; white-space:nowrap; font-weight:500; }
  .button:hover { background:#29456f; }
  .kennzahlen { display:grid; grid-template-columns:repeat(3,1fr); gap:20px; margin-bottom:30px; }
  .kennzahl { display:flex; flex-direction:column; gap:10px; background:white;
    border:1px solid #e2e8f0; border-radius:12px; padding:25px; }
  .kennzahl span { color:#64748b; font-size:14px; }
  .kennzahl strong { font-size:26px; color:#172b4d; }
  .bereich { background:white; border:1px solid #e2e8f0; border-radius:12px; padding:25px; }
  .export-zeile { display:flex; justify-content:flex-end; margin-bottom:18px; }
  .export-button { background:#166534; color:white; text-decoration:none; padding:11px 16px; border-radius:8px; font-size:14px; font-weight:600; }
  .export-button:hover { background:#14532d; }
  .filter { display:grid; grid-template-columns:2fr 1fr 1fr; gap:20px; margin-bottom:25px; }
  .feld { display:flex; flex-direction:column; gap:8px; }
  .feld label { font-size:14px; font-weight:500; }
  input,select { padding:12px; border:1px solid #cbd5e1; border-radius:8px;
    font:inherit; width:100%; box-sizing:border-box; }
  .tabellen-container { overflow-x:auto; }
  table { width:100%; border-collapse:collapse; }
  th,td { padding:14px; text-align:left; border-bottom:1px solid #e2e8f0; vertical-align:middle; }
  th { background:#f8fafc; font-size:13px; color:#475569; font-weight:600; }
  .artikel-aktionen { display:flex; align-items:center; gap:8px; }
  .details-button,.bearbeiten-button { display:inline-block; padding:9px 13px; border-radius:6px;
    font-size:14px; font-weight:500; white-space:nowrap; cursor:pointer;
    font-family:inherit; text-align:center; }
  .details-button { background:#e2e8f0; color:#172b4d; border:none; }
  .details-button:hover { background:#cbd5e1; }
  .bearbeiten-button { background:#172b4d; color:white; border:none; text-decoration:none; }
  .bearbeiten-button:hover { background:#29456f; }
  .loeschen-button { padding:9px 13px; background:#fee2e2; color:#991b1b;
    border:none; border-radius:6px; font-size:14px; font-weight:500;
    font-family:inherit; white-space:nowrap; cursor:pointer; }
  .loeschen-button:hover { background:#fecaca; }
  .loeschen-button:disabled { opacity:.5; cursor:not-allowed; }
  .detail-zeile { background:#f8fafc; }
  .details { padding:15px; }
  .details h3 { margin-top:10px; margin-bottom:15px; color:#172b4d; }
  .varianten-tabelle { max-width:700px; background:white; }
  .varianten-tabelle th { background:#e2e8f0; }
  .kein-bestand { color:#64748b; font-style:italic; }
  .archiv-filter { max-width: 240px; margin-bottom: 15px; }
  .mindest-filter { display:flex; gap:10px; align-items:center; margin:0 0 20px; }
  .mindest-filter input { width:auto; }
  .bestandswarnung { display:block; color:#b45309; font-size:12px; font-weight:700; margin-top:5px; }
  td small { display:block; color:#64748b; }
  .leer { text-align:center; padding:30px; color:#64748b; }

  @media (max-width:900px) { .filter { grid-template-columns:1fr 1fr; } .filter .feld:first-child { grid-column:1/-1; } }
  @media (max-width:750px) {
    .kopf { flex-direction:column; align-items:flex-start; }
    .kennzahlen { grid-template-columns:1fr; }
    .filter { grid-template-columns:1fr; }
    .filter .feld:first-child { grid-column:auto; }
    .bereich { padding:15px; }
  }
</style>
