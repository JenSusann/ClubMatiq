<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  let { children }: { children: Snippet } = $props();
  let oben: HTMLDivElement;
  let unten: HTMLDivElement;
  let inhalt: HTMLDivElement;
  let breite = $state(0);
  let sichtbar = $state(false);
  function messen() {
    breite = unten.scrollWidth;
    sichtbar = breite > unten.clientWidth + 1;
    oben.scrollLeft = unten.scrollLeft;
  }
  onMount(() => {
    const resize = new ResizeObserver(messen);
    resize.observe(unten); resize.observe(inhalt);
    messen();
    return () => resize.disconnect();
  });
  function verschieben(delta: number) { unten.scrollBy({ left: delta, behavior: 'auto' }); }
</script>
<div class="rahmen">
  <div class="steuerung" hidden={!sichtbar}>
    <button type="button" aria-label="Tabelle nach links scrollen" onclick={() => verschieben(-240)}>←</button>
    <div class="leiste" bind:this={oben} role="region" aria-label="Horizontale Tabellen-Scrollleiste" tabindex="0" onscroll={() => { if (Math.abs(unten.scrollLeft - oben.scrollLeft) > 1) unten.scrollLeft = oben.scrollLeft; }}>
      <div style:width={breite + 'px'}></div>
    </div>
    <button type="button" aria-label="Tabelle nach rechts scrollen" onclick={() => verschieben(240)}>→</button>
  </div>
  <div class="viewport" bind:this={unten} role="region" aria-label="Scrollbare Tabelle" tabindex="0" onscroll={() => { if (Math.abs(oben.scrollLeft - unten.scrollLeft) > 1) oben.scrollLeft = unten.scrollLeft; }}>
    <div class="inhalt" bind:this={inhalt}>{@render children()}</div>
  </div>
</div>
<style>
  .rahmen{width:100%;min-width:0;max-width:100%}
  .steuerung{display:flex;align-items:center;gap:6px;background:#f8fafc;padding:4px 0}
  .steuerung[hidden]{display:none}
  .leiste{flex:1;min-width:0;overflow-x:scroll;overflow-y:hidden;min-height:18px}
  .leiste div{height:1px}
  button{border:1px solid #cbd5e1;background:white;color:#172b4d;border-radius:6px;padding:4px 10px;cursor:pointer}
  .viewport{overflow:auto;max-height:65dvh;max-width:100%;min-width:0}
  .inhalt{width:max-content;min-width:100%}
  .inhalt :global(thead th){position:sticky;top:0;background:#f1f5f9;z-index:1}
</style>
