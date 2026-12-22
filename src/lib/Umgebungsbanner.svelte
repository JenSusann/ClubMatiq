<script lang="ts">
  let { demo = false, dev = false }: { demo?: boolean; dev?: boolean } = $props();
</script>

{#if demo}
  <div class="umgebungsbanner demo-banner">DEMO-UMGEBUNG – Ausschliesslich fiktive Testdaten. Externe Integrationen sind deaktiviert.</div>
{:else if dev}
  <div class="umgebungsbanner dev-banner">DEV-UMGEBUNG – Entwicklungs- und Testdaten. Nicht für produktive Buchungen verwenden.</div>
{/if}

<style>
  .umgebungsbanner {
    padding: 0.65rem 1rem;
    text-align: center;
    font-weight: 600;
    font-size: 0.875rem;
  }
  .demo-banner { background: #fff1c2; color: #694600; }
  .dev-banner { background: #fee2e2; color: #991b1b; }
</style>
