// Kleine Symbole für die Oberfläche: im Code gezeichnet (SVG), keine Bilddateien.

const svg = (inner: string) => `<svg class="sym" viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`;

export const SYM = {
  /** Steinzeit-Währung */
  muschel: svg('<path d="M12 3 3 11c0 6 4 9 9 9s9-3 9-9z" fill="currentColor"/><path d="M12 5v14M8 7l2 12M16 7l-2 12M5 11l5 8M19 11l-5 8" stroke="#0005" stroke-width="1.3" fill="none"/>'),
  muenze: svg('<circle cx="12" cy="12" r="9" fill="currentColor"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="#0005" stroke-width="1.8"/>'),
  wissen: svg('<path d="M2.5 5.5c3.5-1.5 6.5-1 9 1v13c-2.5-2-5.5-2.5-9-1z M21.5 5.5c-3.5-1.5-6.5-1-9 1v13c2.5-2 5.5-2.5 9-1z" fill="currentColor"/>'),
  last: svg('<path d="M8.5 3h7l-2 3.5c4 1.8 6.5 5.5 6.5 9.5 0 2.5-2 4-4.5 4h-7C6 20 4 18.5 4 16c0-4 2.5-7.7 6.5-9.5z" fill="currentColor"/><path d="M9 7h6" stroke="#0006" stroke-width="1.6"/>'),
  pfeile: svg('<path d="M4 20 17 7" stroke="currentColor" stroke-width="2.2"/><path d="M20.5 3.5 13 5.5l5.5 5.5z" fill="currentColor"/><path d="M4 20l-.5-4 2.5 1.5M4 20l4 .5-1.5-2.5" stroke="currentColor" stroke-width="1.6" fill="none"/>'),
};
