<script lang="ts">
  import { onMount } from 'svelte';
  import { replaceState } from '$app/navigation';
  let token = $state('');
  let bereit = $state(false);
  let neu = $state('');
  let wiederholung = $state('');
  let laeuft = $state(false);
  let erfolg = $state(false);
  let fehler = $state('');
  onMount(() => {
    const fragment = window.location.hash.slice(1);
    token = /^[a-f0-9]{64}$/.test(fragment) ? fragment : '';
    replaceState(window.location.pathname, {});
    bereit = true;
  });
  async function absenden() {
    fehler = '';
    if (neu !== wiederholung || neu.length < 12 || neu.length > 1024) {
      fehler = 'Die Passwörter müssen übereinstimmen und 12 bis 1024 Zeichen enthalten.';
      return;
    }
    laeuft = true;
    try {
      const antwort = await fetch('/api/passwort-zuruecksetzen', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, neu, wiederholung }) });
      const daten = await antwort.json();
      if (!antwort.ok) { fehler = daten.fehler ?? 'Zurücksetzung fehlgeschlagen.'; return; }
      token = neu = wiederholung = '';
      erfolg = true;
    } catch { fehler = 'Verbindung fehlgeschlagen. Bitte versuche es erneut.'; }
    finally { laeuft = false; }
  }
</script>
<svelte:head><title>Passwort zurücksetzen | ClubMatiq</title><meta name="referrer" content="no-referrer" /></svelte:head>
<section>
  <h1>Neues Passwort festlegen</h1>
  {#if erfolg}
    <p role="status">Dein Passwort wurde geändert. Bitte melde dich erneut an.</p>
    <a href="/anmelden" data-sveltekit-reload>Zur Anmeldung</a>
  {:else if bereit && token}
    <form onsubmit={(event) => { event.preventDefault(); void absenden(); }}>
      <label for="neu">Neues Passwort (mindestens 12 Zeichen)</label>
      <input id="neu" type="password" autocomplete="new-password" minlength="12" maxlength="1024" bind:value={neu} required />
      <label for="wiederholung">Passwort wiederholen</label>
      <input id="wiederholung" type="password" autocomplete="new-password" minlength="12" maxlength="1024" bind:value={wiederholung} required />
      <button class="cm-aktion-primaer" disabled={laeuft}>{laeuft ? 'Wird gespeichert …' : 'Passwort speichern'}</button>
    </form>
    {#if fehler}<p role="alert">{fehler}</p>{/if}
  {:else if bereit}
    <p role="alert">Der Link ist ungültig oder nicht mehr verfügbar.</p>
  {/if}
  {#if !erfolg}<p><a href="/passwort-vergessen">Neuen Link anfordern</a></p>{/if}
</section>
<style>
  section { max-width: 460px; margin: 30px auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 14px; background: white; color: #172b4d; }
  form { display: grid; gap: 12px; }
  input { width: 100%; box-sizing: border-box; padding: 12px; border: 1px solid #cbd5e1; border-radius: 8px; }
  button { padding: 12px; border-radius: 8px; }
  a { color: #2563eb; }
</style>
