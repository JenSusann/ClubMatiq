import { tick } from 'svelte';

/** Nur nach einer expliziten Benutzeraktion aufrufen. */
export async function zurEingabemaske(id: string): Promise<void> {
  await tick();
  if (typeof document === 'undefined') return;
  const maske = document.getElementById(id);
  if (!maske || !maske.isConnected) return;
  // Fokus auf den Container statt auf ein Eingabefeld: keine mobile Tastatur erzwingen.
  maske.setAttribute('tabindex', '-1');
  maske.style.scrollMarginTop = '1.5rem';
  maske.focus({ preventScroll: true });
  const reduziert = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  maske.scrollIntoView({ behavior: reduziert ? 'instant' : 'smooth', block: 'start' });
}
