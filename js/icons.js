const s = (d, v = '0 0 48 48') => `<svg viewBox="${v}" aria-hidden="true">${d}</svg>`;
export const ICON = {
  coin: s('<circle cx="24" cy="24" r="22" fill="#F5A300"/><circle cx="24" cy="24" r="15.5" fill="#FFD84A"/><rect x="21" y="14" width="6" height="20" rx="3" fill="#F5A300"/>'),
  none: s('<path fill-rule="evenodd" d="M24 5a19 19 0 1 0 0 38a19 19 0 1 0 0-38ZM24 12a12 12 0 0 1 7 2.200L14.200 31A12 12 0 0 1 24 12ZM33.800 17A12 12 0 0 1 17 33.800Z" fill="#BDB2DE"/>'),
  foot: s('<path d="M15 6c6 0 8 6 8 12s-2 9-3 13c-1 3-8 3-9 0C10 26 7 22 7 16S10 6 15 6ZM33 16c5 0 8 4 8 9s-3 8-4 12c-1 3-8 3-9 0-1-4-3-7-3-11 0-6 3-10 8-10Z" fill="#fff"/>'),
  flag: s('<path d="M10 4h6v40h-6zM16 6c10-4 16 5 26 1l-5 10 5 10c-10 4-16-5-26-1Z" fill="currentColor"/>'),
  map: s('<path d="M24 3c10 0 16 7 16 16 0 10-9 18-16 26C17 37 8 29 8 19 8 10 14 3 24 3Zm0 9a7 7 0 1 0 0 14a7 7 0 1 0 0-14Z" fill="currentColor" fill-rule="evenodd"/>'),
  shirt: s('<path d="M16 6q8 7 16 0l12 7-5 11-6-2v18q0 3-3 3H18q-3 0-3-3V22l-6 2-5-11Z" fill="currentColor"/>'),
  aim: s('<path d="M44 4 28 44q-1 2-3-1l-4-16-16-4q-3-2-1-3Z" fill="currentColor"/>'),
  x: s('<path d="M12 6 24 18 36 6l6 6-12 12 12 12-6 6-12-12-12 12-6-6 12-12L6 12Z" fill="currentColor"/>'),
  find: s('<path fill-rule="evenodd" d="M20 4a16 16 0 1 0 9 29l10 10 5-5-10-10A16 16 0 0 0 20 4Zm0 7a9 9 0 1 1 0 18a9 9 0 1 1 0-18Z" fill="currentColor"/>'),
  l: s('<path d="M32 6q4 0 4 4v28q0 5-5 3L9 27q-3-3 0-6L29 7Z" fill="currentColor"/>'), r: s('<path d="M16 6q-4 0-4 4v28q0 5 5 3l22-14q3-3 0-6L19 7Z" fill="currentColor"/>'),
};
