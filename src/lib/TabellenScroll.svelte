<script lang="ts">
  import type { Snippet } from 'svelte';
  let { children }: { children: Snippet } = $props();
</script>
<!-- svelte-ignore a11y_no_noninteractive_tabindex (Tastaturzugriff auf scrollbare Tabellenregion) -->
<div class="cm-tabellenbereich" role="region" aria-label="Scrollbare Tabelle" tabindex="0">
  {@render children()}
</div>
