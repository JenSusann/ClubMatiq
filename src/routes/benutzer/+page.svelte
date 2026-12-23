
<script lang="ts">
  import { zurEingabemaske } from '../../lib/zurEingabemaske';
  import Aktionsmeldung from '../../lib/Aktionsmeldung.svelte';
  import { onMount } from 'svelte';

  type Benutzerrolle =
    | 'admin'
    | 'materialverantwortlich'
    | 'leiter'
    | 'mitglied'
    | 'kassier';

  type Benutzer = {
    id: string;
    vorname: string;
    nachname: string;
    email: string;
    rolle: Benutzerrolle;
    rollenprofilId?: string;
    aktiv: boolean;
  };

  type Einladungsstatus =
    | 'offen'
    | 'abgelaufen'
    | 'angenommen'
    | 'widerrufen';

  type Einladung = {
    id: string;
    vorname: string;
    nachname: string;
    email: string;
    rolle: Benutzerrolle;
    rollenprofilId?: string;
    status: Einladungsstatus;
    erstelltAm: string;
    ablaufdatum: string;
    versendet: boolean;
  };

  // Benutzer
  let benutzer = $state<Benutzer[]>([]);
  let benutzerLaden = $state(true);

  // Einladungen
  let einladungen = $state<Einladung[]>([]);
  let einladungenLaden = $state(true);

  // Formular
  let vorname = $state('');
  let nachname = $state('');
  let email = $state('');
  let rolle = $state('mitglied');
  let profile = $state<{ _id: string; name: string }[]>([]);
  let profilFehler = $state('');
  let profileLaden = $state(true);
  let zuweisungFreigegeben = $state(false);
  async function ladeProfile() {
    profileLaden = true;
    zuweisungFreigegeben = false;
    profilFehler = '';
    try {
      const antwort = await fetch('/api/rollen');
      if (antwort.status === 403) { profile = []; return; }
      if (!antwort.ok) throw new Error('Rollenprofile konnten nicht geladen werden.');
      const daten = await antwort.json();
      if (!Array.isArray(daten.rollen)) throw new Error('Ungültige Rollenliste.');
      profile = daten.rollen;
      zuweisungFreigegeben = daten.zuweisungFreigegeben === true;
    } catch { profilFehler = 'Rollenprofile konnten nicht geladen werden.'; }
    finally { profileLaden = false; }
  }
  function rollenwahl(wert: string) {
    return wert.startsWith('profil:') ? { rolle: 'mitglied', rollenprofilId: wert.slice(7) } : { rolle: wert };
  }
  function profilname(person: { rolle: Benutzerrolle; rollenprofilId?: string }) {
    return person.rollenprofilId ? (profile.find(p => p._id === person.rollenprofilId)?.name ?? 'Eigenes Rollenprofil') : rollenname(person.rolle);
  }
  let ursprungsrolle = $state('');
  let rollenwechsel = $state('');
  let speichern = $state(false);
  let anlageart = $state<'einladung' | 'manuell'>('einladung');
  let startpasswort = $state('');
  let erneutSendenId = $state<string | null>(null);
  let statusAendernId = $state<string | null>(null);
  let bearbeitenId = $state<string | null>(null);
  let bearbeitungSpeichern = $state(false);
  let bearbeitung = $state({ vorname: '', nachname: '', email: '', rolle: 'mitglied' as Benutzerrolle });
  let loeschenId = $state<string | null>(null);
  let widerrufenId = $state<string | null>(null);
  type Bestaetigung = { art: 'status' | 'loeschen' | 'widerrufen'; titel: string; beschreibung: string; knopf: string; kritisch: boolean; person?: Benutzer; einladung?: Einladung };
  let bestaetigung = $state<Bestaetigung | null>(null);
  let bestaetigungLaeuft = $state(false);

  function bestaetigungSchliessen() {
    if (!bestaetigungLaeuft) bestaetigung = null;
  }

  async function bestaetigungAusfuehren() {
    if (!bestaetigung || bestaetigungLaeuft) return;
    const aktion = bestaetigung;
    bestaetigungLaeuft = true;
    try {
      if (aktion.art === 'status' && aktion.person) await statusAendern(aktion.person);
      else if (aktion.art === 'loeschen' && aktion.person) await benutzerLoeschen(aktion.person);
      else if (aktion.art === 'widerrufen' && aktion.einladung) await einladungWiderrufen(aktion.einladung);
      bestaetigung = null;
    } finally {
      bestaetigungLaeuft = false;
    }
  }


  // Meldungen
  let fehlermeldung = $state('');
  let erfolgsmeldung = $state('');
  let benutzerFehler = $state('');
  let einladungenFehler = $state('');

  const rollen: {
    wert: Benutzerrolle;
    bezeichnung: string;
  }[] = [
    {
      wert: 'admin',
      bezeichnung: 'Administrator'
    },
    {
      wert: 'materialverantwortlich',
      bezeichnung: 'Materialverantwortliche'
    },
    {
      wert: 'leiter',
      bezeichnung: 'Leiter/in'
    },
    {
      wert: 'mitglied',
      bezeichnung: 'Mitglied'
    },
    {
      wert: 'kassier',
      bezeichnung: 'Kassier/in'
    }
  ];

  function rollenname(wert: Benutzerrolle): string {
    return (
      rollen.find((eintrag) => eintrag.wert === wert)
        ?.bezeichnung ?? wert
    );
  }

  function formatiereDatum(datum: string): string {
    const wert = new Date(datum);

    if (Number.isNaN(wert.getTime())) {
      return '–';
    }

    return new Intl.DateTimeFormat('de-CH', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    }).format(wert);
  }

  function statusname(status: Einladungsstatus): string {
    switch (status) {
      case 'offen':
        return 'Offen';

      case 'abgelaufen':
        return 'Abgelaufen';

      case 'angenommen':
        return 'Angenommen';

      case 'widerrufen':
        return 'Widerrufen';

      default:
        return status;
    }
  }

  // Benutzer des eigenen Vereins laden
  async function ladeBenutzer() {
    benutzerLaden = true;
    benutzerFehler = '';

    try {
      const antwort = await fetch('/api/benutzer');
      const daten = await antwort.json();

      if (!antwort.ok) {
        throw new Error(
          daten.fehler ??
            'Benutzer konnten nicht geladen werden.'
        );
      }

      if (!Array.isArray(daten)) {
        throw new Error('Ungültige Antwort der Benutzer-API.');
      }

      benutzer = daten;
    } catch (fehler) {
      benutzerFehler =
        fehler instanceof Error
          ? fehler.message
          : 'Ein unbekannter Fehler ist aufgetreten.';
    } finally {
      benutzerLaden = false;
    }
  }

  // Einladungen des eigenen Vereins laden
  async function ladeEinladungen() {
    einladungenLaden = true;
    einladungenFehler = '';

    try {
      const antwort = await fetch('/api/benutzer/einladen');
      const daten = await antwort.json();

      if (!antwort.ok) {
        throw new Error(
          daten.fehler ??
            'Einladungen konnten nicht geladen werden.'
        );
      }

      if (!Array.isArray(daten)) {
        throw new Error('Ungültige Antwort der Einladungs-API.');
      }

      einladungen = daten;
    } catch (fehler) {
      einladungenFehler =
        fehler instanceof Error
          ? fehler.message
          : 'Ein unbekannter Fehler ist aufgetreten.';
    } finally {
      einladungenLaden = false;
    }
  }

  // Neue Einladung vorbereiten
  async function einladungErstellen(event: SubmitEvent) {
    event.preventDefault();

    if (speichern) {
      return;
    }

    speichern = true;
    fehlermeldung = '';
    erfolgsmeldung = '';

    try {
      const antwort = await fetch(anlageart === 'manuell' ? '/api/benutzer/manuell' : '/api/benutzer/einladen', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          vorname: vorname.trim(),
          nachname: nachname.trim(),
          email: email.trim().toLowerCase(),
          ...(anlageart === 'manuell' ? { passwort: startpasswort } : {}),
          ...rollenwahl(rolle)
        })
      });

      const daten = await antwort.json();

      if (!antwort.ok) {
        throw new Error(
          daten.fehler ??
            'Die Einladung konnte nicht erstellt werden.'
        );
      }

      erfolgsmeldung = daten.nachricht ?? 'Einladung gespeichert.';

      // Formular zurücksetzen
      vorname = '';
      nachname = '';
      email = '';
      rolle = 'mitglied';
      startpasswort = '';

      // Einladungsübersicht aktualisieren
      await Promise.all([ladeEinladungen(), ladeBenutzer()]);
    } catch (fehler) {
      fehlermeldung =
        fehler instanceof Error
          ? fehler.message
          : 'Ein unbekannter Fehler ist aufgetreten.';
    } finally {
      speichern = false;
    }
  }

  async function erneutSenden(id: string) {
    if (erneutSendenId) return;
    erneutSendenId = id;
    fehlermeldung = '';
    erfolgsmeldung = '';
    try {
      const antwort = await fetch(`/api/benutzer/einladen/${encodeURIComponent(id)}/erneut`, { method: 'POST' });
      const daten = await antwort.json();
      if (!antwort.ok) throw new Error(daten.fehler ?? 'Einladung konnte nicht versendet werden.');
      erfolgsmeldung = daten.nachricht ?? 'Einladung versendet.';
      await ladeEinladungen();
    } catch (error) {
      fehlermeldung = error instanceof Error ? error.message : 'Versand fehlgeschlagen.';
    } finally {
      erneutSendenId = null;
    }
  }

  function bearbeitungStarten(person: Benutzer) {
    bearbeitenId = person.id;
    ursprungsrolle = person.rollenprofilId ? 'profil:' + person.rollenprofilId : person.rolle;
    rollenwechsel = ursprungsrolle;
    bearbeitung = { vorname: person.vorname, nachname: person.nachname, email: person.email, rolle: person.rolle };
    fehlermeldung = '';
    erfolgsmeldung = '';
    void zurEingabemaske('benutzer-bearbeitung');
  }

  async function bearbeitungSichern() {
    if (!bearbeitenId || bearbeitungSpeichern) return;
    bearbeitungSpeichern = true;
    fehlermeldung = '';
    erfolgsmeldung = '';
    try {
      const profilwechsel = rollenwechsel !== ursprungsrolle && (rollenwechsel.startsWith('profil:') || ursprungsrolle.startsWith('profil:'));
      const stammdaten = { vorname: bearbeitung.vorname, nachname: bearbeitung.nachname, email: bearbeitung.email };
      const antwort = await fetch(`/api/benutzer/${encodeURIComponent(bearbeitenId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profilwechsel || ursprungsrolle.startsWith('profil:') ? stammdaten : { ...stammdaten, rolle: rollenwechsel })
      });
      const daten = await antwort.json();
      if (!antwort.ok) throw new Error(daten.fehler ?? 'Benutzer konnte nicht geändert werden.');
      if (profilwechsel) {
        const auswahl = rollenwahl(rollenwechsel);
        const r = await fetch(`/api/benutzer/${encodeURIComponent(bearbeitenId)}/rollenprofil`, {
          method: 'PATCH', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify('rollenprofilId' in auswahl ? { rollenprofilId: auswahl.rollenprofilId } : { rolle: auswahl.rolle })
        });
        if (!r.ok) {
          await ladeBenutzer();
          throw new Error('Stammdaten gespeichert, Rollenwechsel fehlgeschlagen: ' + ((await r.json()).fehler ?? 'Unbekannter Fehler'));
        }
      }
      erfolgsmeldung = 'Benutzerdaten gespeichert.';
      bearbeitenId = null;
      await ladeBenutzer();
    } catch (error) {
      fehlermeldung = error instanceof Error ? error.message : 'Änderung fehlgeschlagen.';
    } finally {
      bearbeitungSpeichern = false;
    }
  }

  async function statusAendern(person: Benutzer) {
    if (statusAendernId) return;
    statusAendernId = person.id;
    fehlermeldung = '';
    erfolgsmeldung = '';
    try {
      const antwort = await fetch(`/api/benutzer/${encodeURIComponent(person.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aktiv: !person.aktiv })
      });
      const daten = await antwort.json();
      if (!antwort.ok) throw new Error(daten.fehler ?? 'Benutzerstatus konnte nicht geändert werden.');
      erfolgsmeldung = `Benutzer erfolgreich ${person.aktiv ? 'deaktiviert' : 'reaktiviert'}.`;
      await ladeBenutzer();
    } catch (error) {
      fehlermeldung = error instanceof Error ? error.message : 'Änderung fehlgeschlagen.';
    } finally {
      statusAendernId = null;
    }
  }

  async function einladungWiderrufen(einladung: Einladung) {
    if (widerrufenId) return;
    widerrufenId = einladung.id;
    fehlermeldung = ''; erfolgsmeldung = '';
    try {
      const antwort = await fetch(`/api/benutzer/einladen/${encodeURIComponent(einladung.id)}`, { method: 'DELETE' });
      const daten = await antwort.json();
      if (!antwort.ok) throw new Error(daten.fehler ?? 'Einladung konnte nicht widerrufen werden.');
      erfolgsmeldung = daten.nachricht ?? 'Einladung widerrufen.';
      await ladeEinladungen();
    } catch (error) {
      fehlermeldung = error instanceof Error ? error.message : 'Widerruf fehlgeschlagen.';
    } finally { widerrufenId = null; }
  }

  async function benutzerLoeschen(person: Benutzer) {
    if (loeschenId) return;
    loeschenId = person.id;
    fehlermeldung = ''; erfolgsmeldung = '';
    try {
      const antwort = await fetch(`/api/benutzer/${encodeURIComponent(person.id)}`, { method: 'DELETE' });
      const daten = await antwort.json();
      if (!antwort.ok) throw new Error(daten.fehler ?? 'Benutzer konnte nicht gelöscht werden.');
      erfolgsmeldung = daten.nachricht ?? 'Benutzer gelöscht.';
      await ladeBenutzer();
    } catch (error) {
      fehlermeldung = error instanceof Error ? error.message : 'Löschen fehlgeschlagen.';
    } finally { loeschenId = null; }
  }

  // Daten beim Öffnen der Seite laden
  onMount(() => {
    void ladeBenutzer();
    void ladeEinladungen();
    void ladeProfile();
  });
</script>
<Aktionsmeldung fehler={fehlermeldung} erfolg={erfolgsmeldung} fehlerSchliessen={() => fehlermeldung = ''} erfolgSchliessen={() => erfolgsmeldung = ''} />

<svelte:head>
  <title>Benutzerverwaltung | ClubMatiq</title>
  <meta
    name="description"
    content="Benutzer und Einladungen deines Vereins verwalten."
  />
</svelte:head>

<div class="seite">
  <a href="/administration" class="zurueck">← Zurück zur Administration</a>

  <!-- Seitenkopf -->
  <header class="kopf">
    <div>
      <p class="untertitel">Vereinsverwaltung</p>
      <h1>Benutzerverwaltung</h1>
      <p>
        Verwalte Benutzer deines Vereins und erstelle Zugänge per E-Mail oder manuell.
      </p>
    </div>
  </header>

  <!-- Formularmeldungen -->
  

  

  <!-- Neue Einladung -->
  <section class="karte">
    <div class="abschnitt-titel">
      <h2>Benutzer hinzufügen</h2>
      <p class="beschreibung">
        Erfasse die Kontaktdaten und wähle die
        gewünschte Benutzerrolle.
      </p>
    </div>

    <div class="hinweis">
      <span class="hinweis-symbol">ⓘ</span>
      <span>Wähle eine Einladung per E-Mail oder erstelle einen Benutzer mit Startpasswort ohne E-Mail-Versand.</span>
    </div>

    <form onsubmit={einladungErstellen}>
      <div class="formular-raster">
        <label>
          Anlageart
          <select bind:value={anlageart}>
            <option value="einladung">Einladung per E-Mail</option>
            <option value="manuell">Manuell mit Startpasswort</option>
          </select>
        </label>
        {#if anlageart === 'manuell'}
          <label>
            Startpasswort (mindestens 12 Zeichen)
            <input type="password" bind:value={startpasswort} minlength="12" maxlength="1024" autocomplete="new-password" required />
          </label>
        {/if}
        <label>
          Vorname
          <input
            type="text"
            bind:value={vorname}
            maxlength="100"
            autocomplete="given-name"
            placeholder="Vorname eingeben"
            required
          />
        </label>

        <label>
          Nachname
          <input
            type="text"
            bind:value={nachname}
            maxlength="100"
            autocomplete="family-name"
            placeholder="Nachname eingeben"
            required
          />
        </label>

        <label>
          E-Mail-Adresse
          <input
            type="email"
            bind:value={email}
            maxlength="254"
            autocomplete="email"
            placeholder="name@beispiel.ch"
            required
          />
        </label>

        <label>
          Benutzerrolle
          <select bind:value={rolle} disabled={profileLaden}>
            {#each rollen as eintrag}
              <option value={eintrag.wert}>
                {eintrag.bezeichnung}
              </option>
            {/each}
            {#each profile as profil (profil._id)}
              <option value={'profil:' + profil._id} disabled={!zuweisungFreigegeben}>{profil.name} (eigene Rolle)</option>
            {/each}
          </select>
        </label>
      </div>
      {#if profile.length && !zuweisungFreigegeben}<p>Eigene Rollen können erst nach der technischen Sicherheitsfreigabe neu zugewiesen werden.</p>{/if}
      {#if profilFehler}<p role="alert">{profilFehler}</p>{/if}

      <div class="formular-aktionen">
        <button
          type="submit"
          class="primaer cm-aktion-primaer"
          disabled={speichern}
        >
          {speichern ? 'Wird gespeichert …' : anlageart === 'manuell' ? 'Benutzer erstellen' : 'Einladung senden'}
        </button>
      </div>
    </form>
  </section>

  <!-- Bestehende Benutzer -->
  <section class="karte">
    <div class="abschnitt-kopf">
      <div>
        <h2>Benutzer deines Vereins</h2>
        <p class="beschreibung">
          Alle bereits registrierten Benutzer.
        </p>
      </div>

      <button
        type="button"
        class="sekundaer cm-aktion-neutral"
        onclick={ladeBenutzer}
        disabled={benutzerLaden}
      >
        Aktualisieren
      </button>
    </div>

    {#if benutzerFehler}
      <div class="meldung fehler" role="alert">
        {benutzerFehler}
      </div>
    {/if}

    {#if benutzerLaden}
      <p class="platzhalter">
        Benutzer werden geladen ...
      </p>
    {:else if benutzer.length === 0}
      <p class="platzhalter">
        Noch keine Benutzer vorhanden.
      </p>
    {:else}
      <div class="tabellen-container">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>E-Mail-Adresse</th>
              <th>Rolle</th>
              <th>Status</th>
              <th>Aktion</th>
            </tr>
          </thead>

          <tbody>
            {#each benutzer as person (person.id)}
              <tr>
                <td>
                  <strong>
                    {person.vorname} {person.nachname}
                  </strong>
                </td>

                <td>{person.email}</td>

                <td>
                  {profilname(person)}
                </td>

                <td>
                  <span
                    class="status"
                    class:status-inaktiv={!person.aktiv}
                  >
                    {person.aktiv ? 'Aktiv' : 'Inaktiv'}
                  </span>
                </td>
                <td>
                  <button type="button" class="primaer" disabled={bearbeitungSpeichern} onclick={() => bearbeitungStarten(person)}>
                    Bearbeiten
                  </button>
                  <button type="button" class={person.aktiv ? "warnaktion" : "erfolgaktion"} disabled={statusAendernId !== null} onclick={() => bestaetigung = { art: 'status', titel: person.aktiv ? 'Benutzer deaktivieren' : 'Benutzer reaktivieren', beschreibung: person.aktiv ? `${person.vorname} ${person.nachname} wird der Zugang zu ClubMatiq entzogen. Bestehende Sitzungen werden beendet. Der Benutzer bleibt erhalten und kann später reaktiviert werden.` : `${person.vorname} ${person.nachname} erhält wieder Zugang zu ClubMatiq.`, knopf: person.aktiv ? 'Ja, deaktivieren' : 'Ja, reaktivieren', kritisch: person.aktiv, person }}>
                    {statusAendernId === person.id ? 'Wird gespeichert …' : person.aktiv ? 'Deaktivieren' : 'Reaktivieren'}
                  </button>
                  <button type="button" class="gefahraktion" disabled={loeschenId !== null} onclick={() => bestaetigung = { art: 'loeschen', titel: 'Benutzer löschen', beschreibung: `${person.vorname} ${person.nachname} endgültig löschen? Dies ist nur möglich, wenn keine gespeicherten Vereinsdaten mit diesem Benutzer verknüpft sind. Diese Aktion kann nicht rückgängig gemacht werden.`, knopf: 'Endgültig löschen', kritisch: true, person }}>
                    {loeschenId === person.id ? 'Wird gelöscht …' : 'Löschen'}
                  </button>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>

      {#if bearbeitenId}
        <form id="benutzer-bearbeitung" class="bearbeitungsformular" onsubmit={(event) => { event.preventDefault(); void bearbeitungSichern(); }}>
          <h3>Benutzer bearbeiten</h3>
          <div class="formular-raster">
            <label>Vorname <input type="text" bind:value={bearbeitung.vorname} maxlength="100" required /></label>
            <label>Nachname <input type="text" bind:value={bearbeitung.nachname} maxlength="100" required /></label>
            <label>E-Mail-Adresse <input type="email" bind:value={bearbeitung.email} maxlength="254" required /></label>
            <label>Benutzerrolle
              <select bind:value={rollenwechsel} disabled={profileLaden}>
                {#each rollen as eintrag}
                  <option value={eintrag.wert}>{eintrag.bezeichnung}</option>
                {/each}
                {#if ursprungsrolle.startsWith('profil:') && !profile.some(p => 'profil:' + p._id === ursprungsrolle)}
                  <option value={ursprungsrolle}>Bestehendes Rollenprofil</option>
                {/if}
                {#each profile as profil (profil._id)}
                  <option value={'profil:' + profil._id} disabled={bearbeitung.rolle === 'admin' || (!zuweisungFreigegeben && ursprungsrolle !== 'profil:' + profil._id)}>{profil.name} (eigene Rolle)</option>
                {/each}
              </select>
            </label>
          </div>
          <div class="formular-aktionen">
            <button type="submit" class="primaer cm-aktion-primaer" disabled={bearbeitungSpeichern}>{bearbeitungSpeichern ? 'Wird gespeichert …' : 'Änderungen speichern'}</button>
            <button type="button" class="sekundaer cm-aktion-primaer" style="margin-left:8px" disabled={bearbeitungSpeichern} onclick={() => bearbeitenId = null}>Abbrechen</button>
          </div>
        </form>
      {/if}

      <p class="tabellen-info">
        {benutzer.length}
        {benutzer.length === 1
          ? ' Benutzer'
          : ' Benutzer'} vorhanden
      </p>
    {/if}
  </section>

  <!-- Einladungsübersicht -->
  <section class="karte">
    <div class="abschnitt-kopf">
      <div>
        <h2>Einladungen</h2>
        <p class="beschreibung">
          Übersicht der Einladungen und ihres Versandstatus.
        </p>
      </div>

      <button
        type="button"
        class="sekundaer cm-aktion-neutral"
        onclick={ladeEinladungen}
        disabled={einladungenLaden}
      >
        Aktualisieren
      </button>
    </div>

    {#if einladungenFehler}
      <div class="meldung fehler" role="alert">
        {einladungenFehler}
      </div>
    {/if}

    {#if einladungenLaden}
      <p class="platzhalter">
        Einladungen werden geladen ...
      </p>
    {:else if einladungen.length === 0}
      <p class="platzhalter">
        Noch keine Einladungen vorhanden.
      </p>
    {:else}
      <div class="tabellen-container">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>E-Mail-Adresse</th>
              <th>Rolle</th>
              <th>Erstellt</th>
              <th>Gültig bis</th>
              <th>Versand</th>
              <th>Status</th>
              <th>Aktion</th>
            </tr>
          </thead>

          <tbody>
            {#each einladungen as einladung (einladung.id)}
              <tr>
                <td>
                  <strong>
                    {einladung.vorname}
                    {einladung.nachname}
                  </strong>
                </td>

                <td>{einladung.email}</td>

                <td>
                  {profilname(einladung)}
                </td>

                <td>
                  {formatiereDatum(einladung.erstelltAm)}
                </td>

                <td>
                  {formatiereDatum(einladung.ablaufdatum)}
                </td>

                <td>{einladung.versendet ? 'Versendet' : 'Nicht versendet'}</td>

                <td>
                  <span
                    class="status"
                    class:status-offen={einladung.status === 'offen'}
                    class:status-abgelaufen={einladung.status === 'abgelaufen'}
                    class:status-inaktiv={einladung.status === 'widerrufen'}
                  >
                    {statusname(einladung.status)}
                  </span>
                </td>
                <td>
                  {#if einladung.status === 'offen'}
                    <button type="button" class="primaer" disabled={erneutSendenId !== null} onclick={() => erneutSenden(einladung.id)}>
                      {erneutSendenId === einladung.id ? 'Wird gesendet …' : 'Erneut senden'}
                    </button>
                  {/if}
                  {#if einladung.status !== 'angenommen' && einladung.status !== 'widerrufen'}
                    <button type="button" class="gefahraktion" disabled={widerrufenId !== null} onclick={() => bestaetigung = { art: 'widerrufen', titel: 'Einladung widerrufen', beschreibung: `Die Einladung an ${einladung.email} wird widerrufen. Der Einladungslink ist danach ungültig.`, knopf: 'Einladung widerrufen', kritisch: true, einladung }}>
                      {widerrufenId === einladung.id ? 'Wird widerrufen …' : 'Widerrufen'}
                    </button>
                  {/if}
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>

      <p class="tabellen-info">
        {einladungen.length}
        {einladungen.length === 1
          ? ' Einladung'
          : ' Einladungen'} vorhanden
      </p>
    {/if}
  </section>
</div>


{#if bestaetigung}
  <div class="dialog-hintergrund" role="presentation">
    <div class="bestaetigungsdialog" role="dialog" aria-modal="true" aria-labelledby="dialog-titel" aria-describedby="dialog-text">
      <h2 id="dialog-titel">{bestaetigung.titel}</h2>
      <p id="dialog-text">{bestaetigung.beschreibung}</p>
      <div class="dialog-aktionen">
        <button type="button" class="sekundaer cm-aktion-neutral" disabled={bestaetigungLaeuft} onclick={bestaetigungSchliessen}>Abbrechen</button>
        <button type="button" class:bestaetigung-kritisch={bestaetigung.kritisch} class="primaer" disabled={bestaetigungLaeuft} onclick={() => void bestaetigungAusfuehren()}>
          {bestaetigungLaeuft ? 'Wird ausgeführt …' : bestaetigung.knopf}
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
  .zurueck {
    display: inline-block;
    margin-bottom: 25px;
    color: #64748b;
    text-decoration: none;
  }

  .dialog-hintergrund { position: fixed; inset: 0; z-index: 1000; background: rgba(15, 23, 42, .58); display: flex; align-items: center; justify-content: center; padding: 20px; }
  .bestaetigungsdialog { background: #fff; border-radius: 14px; padding: 28px; width: min(100%, 480px); box-shadow: 0 18px 60px rgba(0,0,0,.2); }
  .bestaetigungsdialog h2 { margin: 0 0 14px; }
  .bestaetigungsdialog p { line-height: 1.6; color: #475569; margin: 0 0 24px; }
  .dialog-aktionen { display: flex; gap: 12px; justify-content: flex-end; flex-wrap: wrap; }
  .bestaetigung-kritisch { background: #b91c1c !important; border-color: #b91c1c !important; color: #fff !important; }
  .seite {
    max-width: 1100px;
    margin: 0 auto;
    padding: 32px 20px 60px;
    color: #1f2937;
  }

  .kopf {
    margin-bottom: 28px;
  }

  .untertitel {
    color: #64748b;
    font-size: 13px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    margin: 0;
  }

  h1 {
    font-size: 32px;
    margin: 6px 0 10px;
  }

  h2 {
    font-size: 21px;
    margin: 0 0 8px;
  }

  .kopf > div > p:last-child,
  .beschreibung {
    color: #64748b;
    line-height: 1.5;
  }

  .beschreibung {
    margin: 0;
    font-size: 14px;
  }

  .karte {
    background: white;
    border: 1px solid #e2e8f0;
    border-radius: 14px;
    padding: 26px;
    margin-bottom: 24px;
  }

  .bearbeitungsformular { margin-top: 24px; border-top: 1px solid #e2e8f0; padding-top: 20px; }

  .abschnitt-titel {
    margin-bottom: 20px;
  }

  .abschnitt-kopf {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 22px;
  }

  .hinweis {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 14px 16px;
    margin-bottom: 24px;
    background: #eff6ff;
    color: #1e40af;
    border-radius: 8px;
    font-size: 14px;
    line-height: 1.5;
  }

  .hinweis-symbol {
    font-size: 19px;
    font-weight: 700;
    line-height: 1;
  }

  .formular-raster {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 20px;
    margin-bottom: 24px;
  }

  label {
    display: flex;
    flex-direction: column;
    gap: 8px;
    font-weight: 600;
    font-size: 14px;
  }

  input,
  select {
    width: 100%;
    box-sizing: border-box;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    padding: 12px;
    font: inherit;
    background: white;
    color: #1f2937;
  }

  input:focus,
  select:focus {
    outline: 2px solid #2563eb;
    outline-offset: 1px;
  }

  .formular-aktionen {
    display: flex;
    justify-content: flex-start;
  }

  button {
    border: none;
    border-radius: 8px;
    padding: 12px 18px;
    font: inherit;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.2s;
  }

  button.primaer {
    background: #1d4ed8;
    color: white;
  }

  button.primaer:hover:not(:disabled) {
    background: #1e40af;
  }

  button.sekundaer {
    background: #f1f5f9;
    color: #334155;
  }

  button.sekundaer:hover:not(:disabled) {
    background: #e2e8f0;
  }

  button:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  td:last-child { min-width: 150px; }
  td:last-child button { white-space: nowrap; margin: 3px; }
  .tabellen-container {
    overflow-x: auto;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    text-align: left;
  }

  th,
  td {
    padding: 14px 12px;
    border-bottom: 1px solid #e2e8f0;
    font-size: 14px;
  }

  th {
    color: #64748b;
    font-size: 13px;
    font-weight: 700;
    white-space: nowrap;
  }

  td {
    vertical-align: middle;
  }

  td strong {
    font-weight: 600;
  }

  .status {
    display: inline-block;
    padding: 5px 10px;
    border-radius: 20px;
    background: #dcfce7;
    color: #166534;
    font-size: 12px;
    font-weight: 700;
    white-space: nowrap;
  }

  .status-offen {
    background: #dbeafe;
    color: #1d4ed8;
  }

  .status-abgelaufen {
    background: #fef3c7;
    color: #92400e;
  }

  .status-inaktiv {
    background: #f1f5f9;
    color: #64748b;
  }

  .meldung {
    padding: 14px 18px;
    border-radius: 8px;
    margin-bottom: 20px;
    font-size: 14px;
  }

  .meldung.fehler {
    background: #fee2e2;
    color: #991b1b;
  }

  .platzhalter {
    color: #64748b;
    padding: 16px 0;
  }

  .tabellen-info {
    margin: 16px 0 0;
    font-size: 13px;
    color: #64748b;
  }

  @media (max-width: 650px) {
    .seite {
      padding: 24px 14px 40px;
    }

    .formular-raster {
      grid-template-columns: 1fr;
    }

    .karte {
      padding: 18px;
    }

    .abschnitt-kopf {
      align-items: flex-start;
      flex-direction: column;
    }

    h1 {
      font-size: 26px;
    }

    h2 {
      font-size: 19px;
    }
  }
  button.warnaktion { background:#fef3c7; color:#92400e; }
  button.warnaktion:hover:not(:disabled) { background:#fde68a; }
  button.erfolgaktion { background:#dcfce7; color:#166534; }
  button.erfolgaktion:hover:not(:disabled) { background:#bbf7d0; }
  button.gefahraktion { background:#fee2e2; color:#991b1b; }
  button.gefahraktion:hover:not(:disabled) { background:#fecaca; }
</style>
