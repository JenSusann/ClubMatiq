
<script lang="ts">
  import Aktionsmeldung from '../../../../lib/Aktionsmeldung.svelte';
  import { onMount } from 'svelte';
  import { page } from '$app/state';

  type Stammdatum = {
    _id: string;
    name: string;
  };

  type Groesse = {
    _id: string;
    bezeichnung: string;
    sortierung: number;
  };

  type Variante = {
    inventurGesperrt?: boolean;
    groesseId: string;
    menge: number;
    einzelwert: number | null;
    mindestbestand?: number;
    aktiv?: boolean;
  };

  type Artikel = {
    _id: string;
    name: string;
    kategorieId: string;
    lagerortId: string;
    menge: number;
    einzelwert: number | null;
    mindestbestand?: number;
    beschreibung: string;
    hatGroessen: boolean;
    istVereinskleidung?: boolean;
    varianten: Variante[];
    lieferantId?: string | null;
    bestandSnapshot: string;
  };

  let kategorien = $state<Stammdatum[]>([]);
  let lagerorte = $state<Stammdatum[]>([]);
  let lieferanten = $state<Stammdatum[]>([]);
  let lieferantId = $state('');
  let lieferantenFehler = $state('');
  let groessen = $state<Groesse[]>([]);

  let bestandSnapshot = $state('');
  let name = $state('');
  let kategorieId = $state('');
  let lagerortId = $state('');
  let menge = $state(0);
  let mindestbestand = $state(0);
  let groessenMindestbestaende = $state<Record<string, number>>({});
  let einzelwert = $state<number | undefined>(undefined);
  let beschreibung = $state('');
  let hatGroessen = $state(false);
  let istVereinskleidung = $state(false);

  let groessenBestaende = $state<Record<string, number>>({});
  let groessenEinzelwerte = $state<Record<string, number | undefined>>({});
  let standardEinzelwert = $state(0);
  let gesperrteGroessen = $state<string[]>([]);
  let ausgewaehlteGroessen = $state<string[]>([]);

  const aktiveGroessen = $derived(
    groessen.filter((g) => ausgewaehlteGroessen.includes(g._id))
  );

  function groesseUmschalten(id: string, aktivieren: boolean) {
    if (!aktivieren && gesperrteGroessen.includes(id)) return;
    if (aktivieren) {
      ausgewaehlteGroessen = [...new Set([...ausgewaehlteGroessen, id])];
    } else {
      if (Number(groessenBestaende[id] ?? 0) > 0) {
        fehlermeldung = 'Grössen mit Bestand können nicht deaktiviert werden.';
        return;
      }
      ausgewaehlteGroessen = ausgewaehlteGroessen.filter((x) => x !== id);
    }
    fehlermeldung = '';
    erfolgsmeldung = '';
  }

  let wirdGeladen = $state(true);
  let wirdGespeichert = $state(false);
  let fehlermeldung = $state('');
  let erfolgsmeldung = $state('');

  const artikelId = page.params.id;

  let gesamtmenge = $derived(
    hatGroessen
      ? aktiveGroessen.reduce(
          (summe, groesse) =>
            summe + Number(groessenBestaende[groesse._id] ?? 0),
          0
        )
      : Number(menge) || 0
  );

  let inventarwert = $derived(
    hatGroessen
      ? aktiveGroessen.reduce(
          (summe, groesse) =>
            summe +
            Number(groessenBestaende[groesse._id] ?? 0) *
              Number(groessenEinzelwerte[groesse._id] ?? 0),
          0
        )
      : Number(menge || 0) * Number(einzelwert || 0)
  );

  function formatiereCHF(wert: number) {
    return wert.toLocaleString('de-CH', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function einzelwertUebernehmen() {
    if (
      !Number.isFinite(standardEinzelwert) ||
      standardEinzelwert < 0
    ) {
      fehlermeldung = 'Bitte einen gültigen Einzelwert eingeben.';
      return;
    }

    fehlermeldung = '';

    groessenEinzelwerte = Object.fromEntries(
      [...Object.entries(groessenEinzelwerte).filter(([id]) => !ausgewaehlteGroessen.includes(id)), ...aktiveGroessen.map((groesse) => [groesse._id, Number(standardEinzelwert)] as const)]
    );
  }

  onMount(async () => {
    try {
      const antworten = await Promise.all([
        fetch('/api/kategorien'),
        fetch('/api/lagerorte'),
        fetch('/api/groessen'),
        fetch(`/api/artikel/${artikelId}`),
        fetch('/api/lieferanten')
      ]);

      if (antworten.slice(0, 4).some((antwort) => !antwort.ok)) {
        throw new Error('Artikeldaten konnten nicht geladen werden.');
      }

    const [k, l, g, artikel] = await Promise.all(antworten.slice(0, 4).map((antwort) => antwort.json())) as [Stammdatum[], Stammdatum[], Groesse[], Artikel];
    if (antworten[4].ok) lieferanten = await antworten[4].json() as Stammdatum[];
    else lieferantenFehler = 'Lieferanten konnten nicht geladen werden. Bestehende Zuordnung bleibt beim Speichern erhalten.';

      kategorien = k;
      lagerorte = l;
      groessen = g;

      if (typeof artikel.bestandSnapshot !== 'string' || !/^[0-9a-f]{64}$/.test(artikel.bestandSnapshot)) {
        throw new Error('Der Bestandsstand fehlt. Bitte den Artikel neu laden.');
      }
      bestandSnapshot = artikel.bestandSnapshot;
      name = artikel.name;
      kategorieId = artikel.kategorieId;
      lagerortId = artikel.lagerortId;
      lieferantId = artikel.lieferantId ?? '';
      menge = artikel.menge;
      mindestbestand = artikel.mindestbestand ?? 0;
      einzelwert = artikel.einzelwert ?? undefined;
      beschreibung = artikel.beschreibung ?? '';
      hatGroessen = artikel.hatGroessen;
      istVereinskleidung = artikel.istVereinskleidung === true;

      groessenBestaende = Object.fromEntries(
        groessen.map((groesse) => [groesse._id, 0])
      );

      groessenEinzelwerte = Object.fromEntries(
        groessen.map((groesse) => [groesse._id, undefined])
      );

      gesperrteGroessen = artikel.varianten.filter(v => v.inventurGesperrt).map(v => v.groesseId);
      ausgewaehlteGroessen = artikel.varianten
        .filter((variante) => variante.aktiv !== false)
        .map((variante) => variante.groesseId);

      for (const variante of artikel.varianten) {
        groessenBestaende[variante.groesseId] = variante.menge;
        groessenMindestbestaende[variante.groesseId] = variante.mindestbestand ?? 0;
        groessenEinzelwerte[variante.groesseId] =
          variante.einzelwert ?? undefined;
      }
    } catch (error) {
      fehlermeldung =
        error instanceof Error ? error.message : 'Laden fehlgeschlagen.';
    } finally {
      wirdGeladen = false;
    }
  });

  async function artikelSpeichern() {
    fehlermeldung = '';
    erfolgsmeldung = '';

    if (wirdGespeichert) return;
    if (!bestandSnapshot) {
      fehlermeldung = 'Bitte den Artikel neu laden, bevor du Änderungen speicherst.';
      return;
    }

    if (!name.trim() || !kategorieId || !lagerortId) {
      fehlermeldung =
        'Bitte Artikelbezeichnung, Kategorie und Lagerort ausfüllen.';
      return;
    }

    if (
      !Number.isInteger(gesamtmenge) ||
      gesamtmenge < 0 ||
      (einzelwert != null && (!Number.isFinite(einzelwert) || einzelwert < 0))
    ) {
      fehlermeldung = 'Bitte gültige Mengen und Einzelwerte eingeben.';
      return;
    }

    if (hatGroessen) {
      if (aktiveGroessen.length === 0) {
        fehlermeldung = 'Bitte mindestens eine Grösse auswählen.';
        return;
      }

      for (const groesse of aktiveGroessen) {
        const bestand = Number(
          groessenBestaende[groesse._id] ?? 0
        );

        const wert = groessenEinzelwerte[groesse._id];

        if (
          !Number.isInteger(bestand) ||
          bestand < 0 ||
          (wert != null && (!Number.isFinite(wert) || wert < 0))
        ) {
          fehlermeldung =
            'Bitte alle Grössenbestände und Einzelwerte überprüfen.';
          return;
        }
      }
    }

    wirdGespeichert = true;

    try {
      if (!Number.isInteger(mindestbestand) || mindestbestand < 0 ||
        aktiveGroessen.some((g) => !Number.isInteger(groessenMindestbestaende[g._id] ?? 0) || (groessenMindestbestaende[g._id] ?? 0) < 0)) {
        fehlermeldung = 'Mindestbestände müssen ganze Zahlen ab 0 sein.';
        return;
      }

      const varianten = hatGroessen
        ? aktiveGroessen.map((groesse) => ({
            groesseId: groesse._id,
            mindestbestand: Number(groessenMindestbestaende[groesse._id] ?? 0),
            menge: Number(groessenBestaende[groesse._id] ?? 0),
            einzelwert: groessenEinzelwerte[groesse._id] ?? null
          }))
        : [];

      const antwort = await fetch(`/api/artikel/${artikelId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: name.trim(),
          kategorieId,
          lagerortId,
          ...(lieferantenFehler ? {} : { lieferantId: lieferantId || null }),
          menge: gesamtmenge,
          mindestbestand: hatGroessen ? 0 : Number(mindestbestand),
          einzelwert: hatGroessen ? 0 : (einzelwert ?? null),
          beschreibung,
          hatGroessen,
          istVereinskleidung,
          varianten,
          bestandSnapshot
        })
      });

      const daten = await antwort.json();

      if (!antwort.ok) {
        throw new Error(
          daten.fehler || 'Artikel konnte nicht gespeichert werden.'
        );
      }

      bestandSnapshot = typeof daten.bestandSnapshot === 'string' && /^[0-9a-f]{64}$/.test(daten.bestandSnapshot)
        ? daten.bestandSnapshot : '';
      erfolgsmeldung = 'Änderungen erfolgreich gespeichert.';
    } catch (error) {
      fehlermeldung =
        error instanceof Error ? error.message : 'Speichern fehlgeschlagen.';
    } finally {
      wirdGespeichert = false;
    }
  }
</script>
<Aktionsmeldung fehler={fehlermeldung} erfolg={erfolgsmeldung} fehlerSchliessen={() => fehlermeldung = ''} erfolgSchliessen={() => erfolgsmeldung = ''} />

<svelte:head>
  <title>Artikel bearbeiten – ClubMatiq</title>
</svelte:head>

<main>
  <a href="/inventar" class="zurueck">
    ← Zurück zum Inventar
  </a>

  <h1>Inventarartikel bearbeiten</h1>

  

  

  {#if wirdGeladen}
    <p>Artikel wird geladen ...</p>
  {:else if !fehlermeldung || name}
    <form
      onsubmit={(event) => {
        event.preventDefault();
        artikelSpeichern();
      }}
    >
      <section class="bereich">
        <h2>Allgemeine Angaben</h2>

        <div class="feld">
          <label for="name">Artikelbezeichnung *</label>
          <input id="name" bind:value={name} required />
        </div>

        <div class="zweispaltig">
          <div class="feld">
            <label for="kategorie">Kategorie *</label>
            <select id="kategorie" bind:value={kategorieId} required>
              <option value="">Bitte auswählen</option>
              {#each kategorien as kategorie}
                <option value={kategorie._id}>
                  {kategorie.name}
                </option>
              {/each}
            </select>
          </div>

          <div class="feld">
            <label for="lagerort">Lagerort *</label>
            <select id="lagerort" bind:value={lagerortId} required>
              <option value="">Bitte auswählen</option>
              {#each lagerorte as lagerort}
                <option value={lagerort._id}>
                  {lagerort.name}
                </option>
              {/each}
            </select>
          </div>
        </div>

        <div class="feld">
          <label for="lieferant">Standardlieferant (optional)</label>
          <select id="lieferant" bind:value={lieferantId} disabled={Boolean(lieferantenFehler)}>
            <option value="">Kein Standardlieferant</option>
            {#each lieferanten as lieferant (lieferant._id)}
              <option value={lieferant._id}>{lieferant.name}</option>
            {/each}
          </select>
          <small>Für Nachbestellungen und Sammelbestellungen wird ein Standardlieferant benötigt. Lieferanten kannst du in den Stammdaten verwalten.</small>
          {#if lieferantenFehler}<p class="meldung fehler" role="status">{lieferantenFehler}</p>{/if}
        </div>

        <div class="feld">
          <label for="beschreibung">Beschreibung</label>
          <textarea
            id="beschreibung"
            rows="3"
            bind:value={beschreibung}
          ></textarea>
        </div>
      </section>

      <section class="bereich">
        <h2>Bestand und Inventarwert</h2>

        <label class="checkbox-zeile">
          <input type="checkbox" bind:checked={istVereinskleidung} />
          Vereinskleidung (im Verkauf verfügbar)
        </label>

        {#if hatGroessen}
          <p>
            Dieser Artikel hat Grössenvarianten.
            Du kannst die Bestände und Einzelwerte pro Grösse bearbeiten.
          </p>

          <h3>Verfügbare Grössen</h3>
          <p>Wähle die Grössen aus, die dieser Artikel tatsächlich besitzt. Grössen mit Bestand müssen aktiv bleiben.</p>
          <div class="groessen-auswahl">
            {#each groessen as groesse (groesse._id)}
              <label class="groessen-option">
                <input
                  type="checkbox"
                  checked={ausgewaehlteGroessen.includes(groesse._id)}
                  disabled={wirdGespeichert || (ausgewaehlteGroessen.includes(groesse._id) && (Number(groessenBestaende[groesse._id] ?? 0) > 0 || gesperrteGroessen.includes(groesse._id)))}
                  onchange={(event) => groesseUmschalten(groesse._id, event.currentTarget.checked)}
                />
                <span>{groesse.bezeichnung}{#if gesperrteGroessen.includes(groesse._id)} <small>– Offene Inventur</small>{/if}</span>
              </label>
            {/each}
          </div>
          {#if gesperrteGroessen.length > 0}<p class="auswahl-info">Grössen einer offenen Inventur können erst nach deren Abschluss, Stornierung oder zulässiger Löschung entfernt werden.</p>{/if}
          <p class="auswahl-info">{ausgewaehlteGroessen.length} Grössen ausgewählt</p>

          <h3>Einzelwert für alle Grössen übernehmen</h3>

          <div class="wert-uebernehmen">
            <div class="feld">
              <label for="standardwert">Einzelwert (CHF, optional)</label>
              <input
                id="standardwert"
                type="number"
                min="0"
                step="0.01"
                bind:value={standardEinzelwert}
              />
            </div>

            <button
              type="button"
              class="sekundaer"
              onclick={einzelwertUebernehmen}
            >
              Für alle übernehmen
            </button>
          </div>

          <div class="tabelle-container">
            <table>
              <thead>
                <tr>
                  <th>Grösse</th>
                  <th>Bestand</th>
                  <th>Mindestbestand</th>
                  <th>Einzelwert (CHF)</th>
                  <th>Gesamtwert (CHF)</th>
                </tr>
              </thead>

              <tbody>
                {#each aktiveGroessen as groesse (groesse._id)}
                  <tr>
                    <td><strong>{groesse.bezeichnung}</strong></td>

                    <td>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        aria-label="Bestand {groesse.bezeichnung}"
                        bind:value={groessenBestaende[groesse._id]}
                      />
                    </td>

                    <td>
                      <input type="number" min="0" step="1"
                        aria-label="Mindestbestand {groesse.bezeichnung}"
                        bind:value={groessenMindestbestaende[groesse._id]}
                      />
                    </td>

                    <td>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        aria-label="Einzelwert {groesse.bezeichnung}"
                        placeholder="Preis fehlt" bind:value={groessenEinzelwerte[groesse._id]}
                      />
                    </td>

                    <td>
                      CHF {formatiereCHF(
                        Number(groessenBestaende[groesse._id] ?? 0) *
                        Number(groessenEinzelwerte[groesse._id] ?? 0)
                      )}
                    </td>
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
        {:else}
          <div class="zweispaltig">
            <div class="feld">
              <label for="menge">Gesamtmenge *</label>
              <input
                id="menge"
                type="number"
                min="0"
                step="1"
                bind:value={menge}
              />
            </div>

            <div class="feld">
              <label for="einzelwert">Einzelwert (CHF, optional)</label>
              <input
                id="einzelwert"
                type="number"
                min="0"
                step="0.01"
                placeholder="Preis fehlt" bind:value={einzelwert}
              />
            </div>
          </div>
          <div class="feld">
            <label for="mindestbestand">Mindestbestand (0 = keine Warnung)</label>
            <input id="mindestbestand" type="number" min="0" step="1" bind:value={mindestbestand} />
          </div>
        {/if}

        <div class="zusammenfassung">
          <div>
            <span>Gesamtbestand</span>
            <strong>{gesamtmenge} Stück</strong>
          </div>

          <div>
            <span>Gesamter Inventarwert</span>
            <strong>CHF {formatiereCHF(inventarwert)}</strong>
          </div>
        </div>
      </section>

      <div class="aktionen">
        <a href="/inventar" class="abbrechen">Abbrechen</a>

        <button type="submit" disabled={wirdGespeichert} class="cm-aktion-primaer">
          {wirdGespeichert
            ? 'Wird gespeichert ...'
            : 'Änderungen speichern'}
        </button>
      </div>
    </form>
  {/if}
</main>

<style>
  main {
    max-width: 1100px;
    margin: 40px auto;
    padding: 20px;
  }

  .zurueck {
    color: #64748b;
    text-decoration: none;
  }

  h1 {
    color: #172b4d;
    margin-top: 25px;
  }

  .bereich {
    background: white;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    padding: 25px;
    margin-top: 25px;
  }

  h2, h3 {
    margin-bottom: 20px;
  }

  .feld {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-bottom: 18px;
  }

  label {
    font-size: 14px;
    font-weight: 500;
  }

  input, select, textarea {
    padding: 12px;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    font: inherit;
    width: 100%;
    box-sizing: border-box;
  }

  .zweispaltig {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 20px;
  }

  .wert-uebernehmen {
    display: flex;
    align-items: flex-end;
    gap: 15px;
    margin: 20px 0 30px;
  }

  .wert-uebernehmen .feld {
    flex: 1;
    margin-bottom: 0;
  }

  .tabelle-container {
    overflow-x: auto;
  }

  table {
    width: 100%;
    border-collapse: collapse;
  }

  th, td {
    padding: 12px;
    border-bottom: 1px solid #e2e8f0;
    text-align: left;
  }

  th {
    background: #f1f5f9;
  }

  td input {
    min-width: 100px;
  }

  .zusammenfassung {
    display: flex;
    justify-content: space-between;
    gap: 20px;
    padding: 20px;
    background: #f1f5f9;
    border-radius: 8px;
    margin-top: 25px;
  }

  .zusammenfassung div {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .zusammenfassung strong {
    font-size: 20px;
  }

  .aktionen {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 15px;
    margin-top: 25px;
  }

  button {
    background: #172b4d;
    color: white;
    border: none;
    border-radius: 8px;
    padding: 14px 25px;
    cursor: pointer;
    font: inherit;
  }

  button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .sekundaer {
    background: #e2e8f0;
    color: #172b4d;
  }

  .abbrechen {
    color: #64748b;
    text-decoration: none;
  }

  .meldung {
    padding: 12px;
    border-radius: 8px;
    margin-top: 20px;
  }

  .fehler {
    background: #fee2e2;
    color: #991b1b;
  }

  .groessen-auswahl {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(105px, 1fr));
    gap: 10px;
    margin: 15px 0;
  }

  .groessen-option {
    display: flex;
    align-items: center;
    gap: 9px;
    padding: 10px;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    cursor: pointer;
  }

  .groessen-option input {
    width: auto;
    margin: 0;
  }

  .auswahl-info {
    color: #64748b;
    margin-bottom: 24px;
  }

  @media (max-width: 700px) {
    .zweispaltig {
      grid-template-columns: 1fr;
    }

    .wert-uebernehmen,
    .zusammenfassung {
      flex-direction: column;
      align-items: stretch;
    }
  }
</style>
