import { $ } from '../core/dom.js';

const POPOVERS = [['folder-form', 'link-btn'], ['account-menu', 'account-btn'], ['settings-menu', 'settings-btn']];

export function togglePopover(id, open) {
  for (const [pid, bid] of POPOVERS) {
    const show = pid === id && (open ?? $(pid).hidden);
    $(pid).hidden = !show;
    $(bid).setAttribute('aria-expanded', String(show));
  }
  if (id === 'folder-form' && !$('folder-form').hidden) $('folder-link').focus();
}

export const closePopovers = () => togglePopover(null);

export function initPopovers() {
  document.addEventListener('pointerdown', (e) => {
    if (POPOVERS.some(([pid, bid]) => $(pid).contains(e.target) || $(bid).contains(e.target))) return;
    closePopovers();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePopovers(); });
}
