/** Ergänzt bestehende horizontal scrollbare Tabellencontainer ohne DOM-Umschichtung. */
export function tabellenScroll(root: HTMLElement): () => void {
  const aktiv = new Map<HTMLElement, () => void>();
  let frame = 0;
  function pruefen() {
    frame = 0;
    const container = new Set<HTMLElement>();
    for (const tabelle of root.querySelectorAll('table')) {
      const el = tabelle.parentElement;
      if (el && /^(auto|scroll)$/.test(getComputedStyle(el).overflowX)) container.add(el);
    }
    for (const [el, entfernen] of aktiv) {
      if (!container.has(el)) { entfernen(); aktiv.delete(el); }
    }
    for (const el of container) {
      if (aktiv.has(el)) continue;
      const leiste = document.createElement('div');
      leiste.className = 'cm-tabellen-scroll';
      const regler = document.createElement('input');
      regler.type = 'range'; regler.min = '0'; regler.step = '1';
      regler.setAttribute('aria-label', 'Tabelle horizontal verschieben');
      leiste.append(regler);
      el.prepend(leiste);
      function aktualisieren() {
        const max = Math.max(0, el.scrollWidth - el.clientWidth);
        leiste.hidden = max <= 1;
        regler.max = String(max);
        regler.value = String(el.scrollLeft);
        el.classList.toggle('cm-breite-tabelle', max > 1);
      }
      function verschieben() { el.scrollLeft = Number(regler.value); }
      regler.addEventListener('input', verschieben);
      el.addEventListener('scroll', aktualisieren, { passive: true });
      const resize = new ResizeObserver(aktualisieren);
      resize.observe(el);
      for (const table of el.querySelectorAll('table')) resize.observe(table);
      aktualisieren();
      aktiv.set(el, () => {
        resize.disconnect();
        el.removeEventListener('scroll', aktualisieren);
        regler.removeEventListener('input', verschieben);
        leiste.remove();
        el.classList.remove('cm-breite-tabelle');
      });
    }
  }
  function planen() { if (!frame) frame = requestAnimationFrame(pruefen); }
  const observer = new MutationObserver(planen);
  observer.observe(root, { childList: true, subtree: true });
  planen();
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    for (const entfernen of aktiv.values()) entfernen();
    aktiv.clear();
  };
}
