<script lang="ts">
  import Aktionsmeldung from '../../../lib/Aktionsmeldung.svelte';
  import { page } from '$app/state';
  import { verwendeRollenVorschau } from '../../../lib/rollenVorschau.svelte';
  const rollenVorschau = verwendeRollenVorschau();
  const rolle = $derived(page.data.benutzer?.rolle === 'admin' ? rollenVorschau.rolle ?? 'admin' : page.data.benutzer?.rolle);
  const profil = $derived(page.data.benutzer?.rolle === 'admin' && rollenVorschau.profil ? rollenVorschau.profil.berechtigungen : page.data.eigenesRollenprofil ? page.data.effektiveBerechtigungen ?? [] : null);
  const darf = (aktion: string) => profil !== null ? profil.some((r: string) => r === 'preiskorrekturen:' + aktion || r === 'preiskorrekturen:verwalten' || r === 'finanzen:verwalten') : ['admin','materialverantwortlich','kassier'].includes(rolle ?? '');
  const darfZukunft = $derived(darf('zukunftspreise') && (profil !== null ? profil.includes('inventar:bearbeiten') : rolle === 'admin' || rolle === 'materialverantwortlich'));
  type Gutschrift = { id: string; rechnungId: string; rechnungsnummer: string; gutschriftnummer: string; betrag: number };
  let gutschriften = $state<Gutschrift[]>([]);
  import { onMount } from 'svelte';
  type Artikel = { _id: string; name: string; istVereinskleidung?: boolean };
  type Groesse = { _id: string; bezeichnung: string };
  type Teil = { belegId: string | null; nettoDifferenzRappen: number };
  type Position = { verkaufId: string; positionsIndex: number; kaeufer: string; groesseId: string | null; menge: number; bisherNettoRappen?: number; neuNettoRappen?: number; nettoDifferenzRappen?: number | null; belegZuordnungStatus: string; belegAufteilung: Teil[]; hinweis?: string };
  type Vorschau = { fingerabdruck: string; positionen: Position[]; belegReferenzen?: { id: string; nummer: string }[] };
  type Preis = { _id: string; artikelId: string; groesseId: string | null; verkaufspreis: number | null; preisOffen?: boolean };
  let artikel = $state<Artikel[]>([]);
  let groessen = $state<Groesse[]>([]);
  let preise = $state<Preis[]>([]);
  let artikelId = $state('');
  let groesse = $state('');
  let bisher = $state<number | undefined>();
  let neu = $state<number | undefined>();
  let von = $state('');
  let bis = $state('');
  let grund = $state('');
  let vorschau = $state<Vorschau | null>(null);
  let eingabe = $state<Record<string, unknown>>({});
  let ausgeschlossen = $state<string[]>([]);
  let auftragId = $state('');
  let wiederaufnahmeId = $state('');
  let wiederaufnahmeTotal = $state<number | null>(null);
  let wiederaufnahme = $state(false);
  let vorbereitet = $state(false);
  let bestaetigt = $state(false);
  let gebucht = $state(false);
  let gutschriftIds = $state<string[]>([]);
  let preisIds = $state<string[]>([]);
  let preisBestaetigt = $state(false);
  let preisGespeichert = $state(false);
  let busy = $state(false);
  let fehler = $state('');
  let erfolg = $state('');
  const ausgewaehlt = $derived(vorschau?.positionen.filter(p => !ausgeschlossen.includes(p.verkaufId)) ?? []);
  const offenTotal = $derived(ausgewaehlt.flatMap(p => p.belegAufteilung).filter(t => t.belegId === null).reduce((s,t) => s+t.nettoDifferenzRappen,0));
  const gutschriftTotal = $derived(ausgewaehlt.flatMap(p => p.belegAufteilung).filter(t => t.belegId !== null).reduce((s,t) => s+t.nettoDifferenzRappen,0));
  const buchbar = $derived(ausgewaehlt.length > 0 && ausgewaehlt.every(p => p.belegZuordnungStatus === 'zugeordnet' && p.nettoDifferenzRappen != null && p.nettoDifferenzRappen >= 0) && ausgewaehlt.some(p => (p.nettoDifferenzRappen ?? 0) > 0));
  const total = $derived(wiederaufnahmeTotal ?? ausgewaehlt.reduce((s,p) => s + (p.nettoDifferenzRappen ?? 0),0));
  const zukunft = $derived(preise.filter(p => p.artikelId === eingabe.artikelId && (eingabe.groesseId === undefined || p.groesseId === eingabe.groesseId) && p.verkaufspreis !== null && !p.preisOffen));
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
    const [a,g,p] = await Promise.all([request('/api/vereinskleider/preiskorrekturen/artikel'),request('/api/vereinskleider/preiskorrekturen/groessen'),request('/api/vereinskleider/preiskorrekturen/preise')]);
    artikel = a.filter((x: Artikel) => x.istVereinskleidung); groessen = g; preise = p;
  }).then(() => { const id = page.url.searchParams.get('auftragId'); if (id) { wiederaufnahmeId = id; void fortsetzen(); } }); });
  function reset() {
    wiederaufnahme = false; wiederaufnahmeTotal = null; vorschau = null; ausgeschlossen = []; auftragId = ''; vorbereitet = false; bestaetigt = false; gebucht = false; gutschriftIds = []; gutschriften = []; preisIds = []; preisBestaetigt = false; preisGespeichert = false;
  }
  const passendePreise = $derived(preise.filter(p => p.artikelId === artikelId && (!groesse || p.groesseId === (groesse === 'ohne' ? null : groesse))));
  const eindeutigerPreis = $derived(passendePreise.length > 0 && passendePreise.every(p => !p.preisOffen && p.verkaufspreis !== null && p.verkaufspreis === passendePreise[0].verkaufspreis) ? passendePreise[0].verkaufspreis : null);
  function preisLaden() {
    reset();
    bisher = eindeutigerPreis ?? undefined;
  }
  async function fortsetzen() {
    await aktion(async () => {
      const id = wiederaufnahmeId.trim();
      const r = await request('/api/vereinskleider/preiskorrekturen/status?auftragId=' + encodeURIComponent(id));
      if (r.status !== 'gebucht' && (r.status !== 'vorbereitet' || !r.buchungsplanVorhanden)) throw new Error('Auftrag ist nicht buchbar.');
      reset();
      auftragId = id; wiederaufnahme = true; wiederaufnahmeTotal = r.totalRappen;
      vorbereitet = r.status === 'vorbereitet'; gebucht = r.status === 'gebucht'; gutschriftIds = r.gutschriftIds ?? []; gutschriften = r.gutschriften ?? [];
    });
  }
  async function suchen() {
    await aktion(async () => {
      reset();
      eingabe = { artikelId, bisher, neu, grund, ...(groesse ? {groesseId: groesse === 'ohne' ? null : groesse} : {}), ...(von ? {von} : {}), ...(bis ? {bis} : {}) };
      vorschau = await request('/api/vereinskleider/preiskorrekturen/vorschau', eingabe);
      auftragId = crypto.randomUUID();
    });
  }
  function ausschluss(id: string, aktiv: boolean) {
    ausgeschlossen = aktiv ? ausgeschlossen.filter(x => x !== id) : [...new Set([...ausgeschlossen,id])];
    vorbereitet = false; bestaetigt = false; auftragId = crypto.randomUUID();
  }
  async function vorbereiten() {
    if (!darf('vorbereiten') || !vorschau || !buchbar) return;
    await aktion(async () => {
      const r = await request('/api/vereinskleider/preiskorrekturen/vorbereiten', {...eingabe, fingerabdruck: vorschau!.fingerabdruck, auftragId, ausgeschlossen});
      if (!r.ausfuehrbar || r.totalRappen !== total) throw new Error('Buchungsbetrag nicht bestätigt. Bitte Vorschau erneut erstellen.');
      vorbereitet = true;
      });
  }
  async function buchen() {
    if (!darf('buchen') || !vorbereitet || !bestaetigt || gebucht) return;
    await aktion(async () => {
      const r = await request('/api/vereinskleider/preiskorrekturen/ausfuehren', {auftragId, bestaetigt:true});
      gutschriftIds = r.gutschriftIds ?? []; gebucht = true;
      erfolg = `Preiskorrektur von ${chf(total)} erfolgreich gebucht. ${gutschriftIds.length} Gutschrift(en) erstellt.`;
      const status = await request('/api/vereinskleider/preiskorrekturen/status?auftragId=' + encodeURIComponent(auftragId));
      gutschriften = status.gutschriften ?? [];
      });
  }
  async function zukunftSpeichern() {
    if (!darfZukunft || !gebucht || !preisBestaetigt || !preisIds.length) return;
    await aktion(async () => {
      await request('/api/vereinskleider/preiskorrekturen/zukunftspreise', {auftragId,bestaetigt:true,preise:zukunft.filter(p => preisIds.includes(p._id)).map(p => ({preisId:p._id,bisher:p.verkaufspreis}))});
      preisGespeichert = true;
      erfolg = 'Zukünftige Verkaufspreise erfolgreich gespeichert.';
      preise = await request("/api/vereinskleider/preiskorrekturen/preise");
    });
  }
</script>
<svelte:head><title>Preiskorrekturen – ClubMatiq</title></svelte:head>
<main>
  <a href="/vereinskleider">← Vereinskleider</a>
  <h1>Artikelbezogene Preiskorrektur</h1>
  <p>Historische Verkäufe prüfen und Preissenkungen buchen. Originalrechnungen und Lagerbestände bleiben unverändert.</p>
  <Aktionsmeldung {fehler} {erfolg} fehlerSchliessen={() => fehler = ''} erfolgSchliessen={() => erfolg = ''} />
  <p><a class="cm-aktion-neutral" href="/vereinskleider/preiskorrekturen/historie">Preiskorrekturhistorie öffnen</a></p>
  {#if !vorbereitet && !gebucht}
    <form onsubmit={(e) => { e.preventDefault(); void fortsetzen(); }}>
      <label>Bestehenden Auftrag wiederaufnehmen<input bind:value={wiederaufnahmeId} placeholder="Auftrags-ID" disabled={busy}/></label>
      <button class="cm-aktion-primaer" disabled={busy || !wiederaufnahmeId.trim()} type="submit">Auftrag laden</button>
    </form>
  {/if}
  <form onsubmit={(e) => { e.preventDefault(); void suchen(); }}>
    <fieldset disabled={busy || vorbereitet || gebucht}>
      <legend>1. Suchkriterien</legend>
      <label>Artikel<select required bind:value={artikelId} onchange={() => { groesse = ""; preisLaden(); }}><option value="">Bitte wählen</option>{#each artikel as a}<option value={a._id}>{a.name}</option>{/each}</select></label>
      <label>Grösse<select bind:value={groesse} onchange={preisLaden}><option value="">Alle Grössen</option><option value="ohne">Ohne Grösse</option>{#each groessen as g}<option value={g._id}>{g.bezeichnung}</option>{/each}</select></label>
      <label>Bisheriger Einzelpreis (CHF)<input required type="number" min="0" step="0.01" bind:value={bisher} oninput={reset}/><small>{eindeutigerPreis !== null ? "Aktueller Verkaufspreis übernommen; historischen Preis bei Bedarf anpassen." : "Kein eindeutiger aktueller Preis. Grösse wählen oder historischen Preis manuell eingeben."}</small></label>
      <label>Neuer Einzelpreis (CHF)<input required type="number" min="0" step="0.01" bind:value={neu} oninput={reset}/></label>
      <label>Von<input type="date" bind:value={von} oninput={reset}/></label>
      <label>Bis<input type="date" bind:value={bis} oninput={reset}/></label>
      <label>Begründung<textarea required bind:value={grund} oninput={reset}></textarea></label>
      <button class="cm-aktion-primaer" type="submit">Vorschau erstellen</button>
    </fieldset>
  </form>
  {#if vorschau}
    <h2>2. Vorschau</h2>
    <p>Ausgewählte Nettokorrektur: <strong>{chf(total)}</strong>. Nicht eindeutig zuordenbare Verkäufe müssen ausgeschlossen werden.</p>
    <p>Offene Verkäufe: {chf(offenTotal)} · Gutschriften: {chf(gutschriftTotal)}</p>
    <div class="scroll"><table><thead><tr><th>Einbeziehen</th><th>Mitglied / Verkauf</th><th>Grösse / Menge</th><th>Netto vorher</th><th>Netto nachher</th><th>Differenz</th><th>Belegzuordnung</th></tr></thead><tbody>
    {#each vorschau.positionen as p}
      <tr><td><input aria-label={'Verkauf '+p.verkaufId+' einbeziehen'} type="checkbox" checked={!ausgeschlossen.includes(p.verkaufId)} disabled={busy || vorbereitet || gebucht} onchange={(e)=>ausschluss(p.verkaufId,e.currentTarget.checked)}/></td><td>{p.kaeufer}<small>{p.verkaufId}</small></td><td>{groessenname(p.groesseId)} / {p.menge}</td><td>{chf(p.bisherNettoRappen)}</td><td>{chf(p.neuNettoRappen)}</td><td>{chf(p.nettoDifferenzRappen)}</td><td>{#if p.belegZuordnungStatus !== 'zugeordnet'}Prüfung erforderlich{#if p.hinweis}<small>{p.hinweis}</small>{/if}{:else}{#each p.belegAufteilung as t}<div>{t.belegId ? 'Rechnung '+(vorschau?.belegReferenzen?.find(b => b.id === t.belegId)?.nummer || t.belegId) : 'Unverrechnet'}: {chf(t.nettoDifferenzRappen)}</div>{/each}{/if}</td></tr>
    {/each}
    </tbody></table></div>
    {#if !vorschau.positionen.length}<p>Keine passenden Verkäufe gefunden.</p>{/if}
    {#if darf('vorbereiten') && !vorbereitet && !gebucht}<button class="cm-aktion-primaer" disabled={busy || !buchbar || (neu ?? 0) >= (bisher ?? 0)} onclick={vorbereiten}>Auftrag vorbereiten</button>{/if}
  {/if}
  {#if darf('buchen') && vorbereitet && !gebucht}
    <h2>3. Verbindliche Buchung</h2>
    <p>Auftrags-ID: {auftragId}</p>
    <p>Die Korrektur von {chf(total)} wird gebucht. Rückerstattungen werden nicht automatisch ausgezahlt.</p>
    <label class="check"><input type="checkbox" bind:checked={bestaetigt} disabled={busy}/> Ich bestätige die verbindliche Buchung.</label>
    <button class="cm-aktion-primaer" disabled={busy || !bestaetigt} onclick={buchen}>Preiskorrektur buchen</button>
  {/if}
  {#if gebucht}
    <h2>4. Ergebnis</h2><p role="status">Auftrag {auftragId} gebucht. {gutschriftIds.length} Gutschriften erstellt.</p>
    {#each gutschriften as g}
      <p><a href={`/api/vereinskleider/verrechnung/${g.rechnungId}/pdf?gutschriftId=${g.id}`} target="_blank" rel="noopener noreferrer">{g.gutschriftnummer} – PDF</a> · Rechnung {g.rechnungsnummer} · {chf(g.betrag * 100)}</p>
    {/each}
    <a class="cm-aktion-neutral" href="/vereinskleider/verrechnung">Zur Verrechnung</a>
    {#if !wiederaufnahme && darfZukunft}
    <h2>5. Zukünftige Preise (optional)</h2>
    <fieldset disabled={busy || preisGespeichert}>
      <legend>Preise separat bestätigen</legend>
      {#each zukunft as p}<label class="check"><input type="checkbox" bind:group={preisIds} value={p._id}/>{groessenname(p.groesseId)}: {chf((p.verkaufspreis ?? 0)*100)} → {chf(Number(eingabe.neu)*100)}</label>{/each}
      <label class="check"><input type="checkbox" bind:checked={preisBestaetigt}/> Ich bestätige die Änderung der ausgewählten zukünftigen Preise.</label>
      <button class="cm-aktion-primaer" disabled={!preisBestaetigt || !preisIds.length} onclick={zukunftSpeichern}>Zukünftige Preise speichern</button>
    </fieldset>
    {#if preisGespeichert}<p role="status">Zukünftige Preise gespeichert.</p>{/if}
    {/if}
  {/if}
  {#if vorbereitet || gebucht}<button class="cm-aktion-neutral" disabled={busy} onclick={reset}>Neue Korrektur starten</button>{/if}
</main>
<style>
  main{max-width:1200px;margin:2rem auto;padding:1rem}fieldset{display:grid;gap:1rem;border:1px solid #cbd5e1;border-radius:8px;padding:1rem;margin:1rem 0}label{display:grid;gap:.35rem}input,select,textarea{padding:.5rem;font:inherit}.cm-aktion-neutral,.cm-aktion-primaer{margin:.25rem .25rem .25rem 0}a.cm-aktion-neutral{display:inline-flex;align-items:center;text-decoration:none}.check{display:flex;align-items:center;gap:.5rem}.scroll{overflow-x:auto}table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:.65rem;border-bottom:1px solid #cbd5e1}small{display:block;color:#64748b}h2{margin-top:2rem}
</style>
