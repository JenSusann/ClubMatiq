<script lang="ts">
  let email = $state('');
  let vereinId = $state('');
  let laeuft = $state(false);
  let meldung = $state('');
  async function absenden() {
    laeuft = true;
    meldung = '';
    try {
      const antwort = await fetch('/api/passwort-vergessen', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, vereinId }) });
      if (!antwort.ok) throw new Error();
      meldung = 'Falls eine Zurücksetzung möglich ist, erhältst du eine E-Mail. Andernfalls kontaktiere deine Vereinsadministration.';
    } catch { meldung = 'Die Anfrage konnte nicht gesendet werden. Bitte versuche es erneut.'; }
    finally { laeuft = false; }
  }
</script>
<svelte:head><title>Passwort vergessen | ClubMatiq</title></svelte:head>
<section>
  <h1>Passwort vergessen?</h1>
  <p>Gib deine E-Mail-Adresse ein, um einen Link zur Zurücksetzung anzufordern.</p>
  <form onsubmit={(event) => { event.preventDefault(); void absenden(); }}>
    <label for="email">E-Mail-Adresse</label>
    <input id="email" type="email" autocomplete="email" maxlength="254" bind:value={email} required />
    <label for="vereinId">Vereins-ID (optional)</label>
    <input id="vereinId" type="text" maxlength="128" bind:value={vereinId} aria-describedby="verein-hinweis" />
    <small id="verein-hinweis">Falls du dieselbe E-Mail-Adresse in mehreren Vereinen verwendest, frage deine Vereinsadministration nach der Vereins-ID.</small>
    <button class="cm-aktion-primaer" disabled={laeuft}>{laeuft ? 'Anfrage läuft …' : 'Link anfordern'}</button>
  </form>
  {#if meldung}<p role="status">{meldung}</p>{/if}
  <p><a href="/anmelden">Zurück zur Anmeldung</a></p>
</section>
<style>
  section { max-width: 460px; margin: 30px auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 14px; background: white; color: #172b4d; }
  form { display: grid; gap: 12px; }
  input { width: 100%; box-sizing: border-box; padding: 12px; border: 1px solid #cbd5e1; border-radius: 8px; }
  button { padding: 12px; border-radius: 8px; }
  a { color: #2563eb; }
</style>
