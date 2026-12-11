<script lang="ts">
  import { page } from '$app/state';
  import { verwendeRollenVorschau } from '../../../../lib/rollenVorschau.svelte';
  const rollenVorschau = verwendeRollenVorschau();
  const rolle = $derived(page.data.benutzer?.rolle === 'admin' ? rollenVorschau.rolle ?? 'admin' : page.data.benutzer?.rolle);
  const profil = $derived(page.data.benutzer?.rolle === 'admin' && rollenVorschau.profil ? rollenVorschau.profil.berechtigungen : page.data.eigenesRollenprofil ? page.data.effektiveBerechtigungen ?? [] : null);
  const darf = (aktion: string) => profil !== null ? profil.some((r: string) => r === 'preiskorrekturen:' + aktion || r === 'preiskorrekturen:verwalten' || r === 'finanzen:verwalten') : ['admin','materialverantwortlich','kassier'].includes(rolle ?? '');
  import { onMount } from 'svelte';
  import Aktionsmeldung from '../../../../lib/Aktionsmeldung.svelte';
  type Artikel = { _id: string; name: string };
  type Groesse = { _id: string; bezeichnung: string };
  let artikel = $state<Artikel[]>([]);
  let groessen = $state<Groesse[]>([]);
  let busy = $state(false);
  let fehler = $state('');
  let erfolg = $state('');
  type HistorienEintrag = { auftragId: string; status: string; erstelltAm: string; gebuchtAm: string | null; gebuchtVon: string | null; suche: { artikelId: string; groesseId?: string | null; bisher: number; neu: number; grund: string }; totalRappen: number | null; gutschriftenAnzahl: number };
  let historie = $state<HistorienEintrag[]>([]);
  let loeschAuftrag = $state<string | null>(null);
  async function loeschen() {
    const id = loeschAuftrag;
    if (!id || !darf('loeschen')) return;
    await aktion(async () => {
      const r = await fetch('/api/vereinskleider/preiskorrekturen/status?auftragId=' + encodeURIComponent(id), { method: 'DELETE' });
      const d = await r.json();
      if (!r.ok) throw new Error(d.fehler ?? 'Auftrag konnte nicht gelöscht werden.');
      loeschAuftrag = null;
      erfolg = 'Vorbereiteter Auftrag gelöscht.';
      await historieLaden(historie.length === 1 && historieSeite > 1 ? historieSeite - 1 : historieSeite);
    });
  }
  let historieSeite = $state(1);
  let historieWeitere = $state(false);
  async function historieLaden(seite = 1) {
    const r = await request('/api/vereinskleider/preiskorrekturen/historie?seite=' + seite);
    historie = r.auftraege; historieSeite = seite; historieWeitere = r.weitere;
  }
  async function kopieren(id: string) {
    await aktion(async () => { await navigator.clipboard.writeText(id); erfolg = 'Auftrags-ID kopiert.'; });
  }
  const chf = (n: number | null | undefined) => n == null ? '–' : 'CHF ' + (n / 100).toFixed(2);
  const groessenname = (id: string | null) => id ? groessen.find(g => g._id === id)?.bezeichnung ?? 'Unbekannt' : 'Ohne Grösse';
  async function request(url: string, body?: unknown) {
    const r = await fetch(url, body === undefined ? undefined : { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(body) });
    const d = await r.json();
    if (!r.ok) throw new Error(d.fehler ?? 'Anfrage fehlgeschlagen.');
    return d;
  }
  async function aktion(fn: () => Promise<void>) {
    if (busy) return;
    busy = true; fehler = ''; erfolg = '';
    try { await fn(); } catch(e) { fehler = e instanceof Error ? e.message : 'Anfrage fehlgeschlagen.'; } finally { busy = false; }
  }

  onMount(() => { void aktion(async () => {
    const [a,g] = await Promise.all([request('/api/vereinskleider/preiskorrekturen/artikel'),request('/api/vereinskleider/preiskorrekturen/groessen')]);
    artikel = a; groessen = g; await historieLaden();
  }); });
</script>
<svelte:head><title>Preiskorrekturhistorie – ClubMatiq</title></svelte:head>
<main>
  <a href="/vereinskleider/preiskorrekturen">← Preiskorrektur</a>
  <Aktionsmeldung {fehler} {erfolg} fehlerSchliessen={() => fehler = ''} erfolgSchliessen={() => erfolg = ''} />
  <h1>Preiskorrekturhistorie</h1>
  <div class="scroll"><table><thead><tr><th>Datum / Benutzer</th><th>Artikel / Grösse</th><th>Preisänderung</th><th>Korrektur</th><th>Status</th><th>Auftrag</th></tr></thead><tbody>
    {#each historie as h (h.auftragId)}
      <tr><td>{new Date(h.gebuchtAm ?? h.erstelltAm).toLocaleString('de-CH')}<small>{h.gebuchtVon ?? 'Benutzer nicht erfasst'}</small></td>
      <td>{artikel.find(a => a._id === h.suche.artikelId)?.name ?? h.suche.artikelId}<small>{h.suche.groesseId === undefined ? 'Alle Grössen' : groessenname(h.suche.groesseId)}</small></td>
      <td>{chf(h.suche.bisher * 100)} → {chf(h.suche.neu * 100)}<small>{h.suche.grund}</small></td>
      <td>{chf(h.totalRappen)}<small>{h.gutschriftenAnzahl} Gutschrift(en)</small></td>
      <td>{h.status === 'gebucht' ? 'Gebucht' : 'Vorbereitet'}</td>
      <td><small>{h.auftragId}</small><button class="cm-aktion-neutral" disabled={busy} onclick={() => kopieren(h.auftragId)}>ID kopieren</button> <a class="cm-aktion-neutral" href={`/vereinskleider/preiskorrekturen?auftragId=${encodeURIComponent(h.auftragId)}`}>Auftrag öffnen</a>{#if darf('loeschen') && h.status === 'vorbereitet'} <button class="cm-aktion-neutral" disabled={busy} onclick={() => loeschAuftrag = h.auftragId}>Löschen</button>{/if}</td></tr>
    {/each}
  </tbody></table></div>
  {#if darf('loeschen') && loeschAuftrag}
    <section aria-label="Löschen bestätigen">
      <p>Vorbereiteten Auftrag wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.</p>
      <button class="cm-aktion-primaer" disabled={busy} onclick={loeschen}>Löschen bestätigen</button>
      <button class="cm-aktion-neutral" disabled={busy} onclick={() => loeschAuftrag = null}>Abbrechen</button>
    </section>
  {/if}
  {#if !historie.length}<p>Keine Korrekturaufträge vorhanden.</p>{/if}
  <button class="cm-aktion-neutral" disabled={busy || historieSeite === 1} onclick={() => aktion(() => historieLaden(historieSeite - 1))}>Zurück</button>
  Seite {historieSeite}
  <button class="cm-aktion-neutral" disabled={busy || !historieWeitere} onclick={() => aktion(() => historieLaden(historieSeite + 1))}>Weiter</button>

</main>
<style>
  main{max-width:1200px;margin:2rem auto;padding:1rem}fieldset{display:grid;gap:1rem;border:1px solid #cbd5e1;border-radius:8px;padding:1rem;margin:1rem 0}label{display:grid;gap:.35rem}input,select,textarea{padding:.5rem;font:inherit}.cm-aktion-neutral,.cm-aktion-primaer{margin:.25rem .25rem .25rem 0}a.cm-aktion-neutral{display:inline-flex;align-items:center;text-decoration:none}.check{display:flex;align-items:center;gap:.5rem}.scroll{overflow-x:auto}table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:.65rem;border-bottom:1px solid #cbd5e1}small{display:block;color:#64748b}h2{margin-top:2rem}
</style>

