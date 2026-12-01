/** Einheitliche native Scrollleiste am oberen Rand bestehender Tabellencontainer. */
export function tabellenScroll(root: HTMLElement): () => void {
  const aktiv = new Map<HTMLElement, () => void>();
  let frame = 0;
  function pruefen() {
    frame = 0;
    const container = new Set<HTMLElement>();
    for (const tabelle of root.querySelectorAll('table')) {
      let el = tabelle.parentElement;
      while (el && el !== root) {
        if (/^(auto|scroll|overlay)$/.test(getComputedStyle(el).overflowX)) {
          container.add(el); break;
        }
        el = el.parentElement;
      }
    }
    for (const [el, entfernen] of aktiv) {
      if (!container.has(el)) { entfernen(); aktiv.delete(el); }
    }
    for (const el of container) {
      if (aktiv.has(el)) continue;
      const leiste = document.createElement('div');
      leiste.className = 'cm-tabellen-scroll';
      leiste.tabIndex = 0;
      leiste.setAttribute('role', 'region');
      leiste.setAttribute('aria-label', 'Tabelle horizontal scrollen');
      const breite = document.createElement('div');
      leiste.append(breite);
      el.prepend(leiste);
      function aktualisieren() {
        const max = Math.max(0, el.scrollWidth - el.clientWidth);
        leiste.hidden = max <= 1;
        breite.style.width = String(el.scrollWidth) + 'px';
        leiste.scrollLeft = el.scrollLeft;
      }
      function verschieben() {
        if (Math.abs(el.scrollLeft - leiste.scrollLeft) > 1) el.scrollLeft = leiste.scrollLeft;
      }
      leiste.addEventListener('scroll', verschieben, { passive: true });
      el.addEventListener('scroll', aktualisieren, { passive: true });
      const resize = new ResizeObserver(aktualisieren);
      resize.observe(el);
      for (const table of el.querySelectorAll('table')) resize.observe(table);
      aktualisieren();
      aktiv.set(el, () => {
        resize.disconnect();
        el.removeEventListener('scroll', aktualisieren);
        leiste.removeEventListener('scroll', verschieben);
        leiste.remove();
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
