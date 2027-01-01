/**
 * Client-side deterrence helpers.
 * Note: In a frontend-only app, these deter casual inspection and polite crawlers
 * but cannot provide true cryptographic or server-side anti-scraping protection.
 */
export function initClientProtection(): () => void {
  const preventContext = (e: MouseEvent) => {
    const target = e.target as HTMLElement | null;
    // Allow right-click only inside note/search text inputs so usability stays intact
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
      return;
    }
    e.preventDefault();
  };

  const preventShortcuts = (e: KeyboardEvent) => {
    const key = e.key.toLowerCase();
    const isCtrlOrMeta = e.ctrlKey || e.metaKey;

    if (e.key === 'F12') {
      e.preventDefault();
      return;
    }

    // Ctrl+Shift+I / J / C (DevTools) & Cmd+Option+I / J / C
    if ((isCtrlOrMeta && e.shiftKey && (key === 'i' || key === 'j' || key === 'c')) ||
        (e.metaKey && e.altKey && (key === 'i' || key === 'j' || key === 'c'))) {
      e.preventDefault();
      return;
    }

    // Ctrl+U (View Source) & Ctrl+S (Save Page)
    if (isCtrlOrMeta && (key === 'u' || key === 's')) {
      e.preventDefault();
    }
  };

  const preventDrag = (e: DragEvent) => {
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'IMG' || target.tagName === 'VIDEO')) {
      e.preventDefault();
    }
  };

  document.addEventListener('contextmenu', preventContext);
  document.addEventListener('keydown', preventShortcuts);
  document.addEventListener('dragstart', preventDrag);

  return () => {
    document.removeEventListener('contextmenu', preventContext);
    document.removeEventListener('keydown', preventShortcuts);
    document.removeEventListener('dragstart', preventDrag);
  };
}

/**
 * Lightweight heuristic for docked DevTools open detection.
 * Returns a cleanup function.
 */
export function watchDevToolsState(onChange: (isOpen: boolean) => void): () => void {
  const THRESHOLD = 180;
  let lastState = false;

  const check = () => {
    const widthDiff = window.outerWidth - window.innerWidth;
    const heightDiff = window.outerHeight - window.innerHeight;
    const isOpen = widthDiff > THRESHOLD || heightDiff > THRESHOLD;
    if (isOpen !== lastState) {
      lastState = isOpen;
      onChange(isOpen);
    }
  };

  const interval = window.setInterval(check, 1000);
  window.addEventListener('resize', check);
  check();

  return () => {
    window.clearInterval(interval);
    window.removeEventListener('resize', check);
  };
}
