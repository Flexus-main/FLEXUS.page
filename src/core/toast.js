import { $ } from './dom.js';

// Повідомлення показується згорнутим: лише головна думка (перше речення), кнопка «розгорнути» і хрестик.
// Розгорнуте повідомлення не зникає саме, поки його не закриють. Поки курсор над повідомленням, воно теж не зникає.
const TOAST_ICONS = {
  expand: '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 4.5L6 8l3.5-3.5"/></svg>',
  close: '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 3l6 6M9 3l-6 6"/></svg>',
};
export function toast(text, kind = 'info', ms, details) {
  let title = text;
  if (details == null) {
    const m = /^(.+?[.!?…])\s+([\s\S]+)$/.exec(text);
    if (m) { title = m[1]; details = m[2]; }
  }
  const el = document.createElement('div');
  el.className = `toast ${kind}${details ? ' collapsible' : ''}`;
  el.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  el.innerHTML = `<div class="head"><span class="title"></span>${details ? `<button class="tbtn expand" title="Розгорнути" aria-label="Розгорнути" aria-expanded="false">${TOAST_ICONS.expand}</button>` : ''}<button class="tbtn close" title="Закрити" aria-label="Закрити">${TOAST_ICONS.close}</button></div>${details ? '<div class="details"></div>' : ''}`;
  el.querySelector('.title').textContent = title;
  if (details) el.querySelector('.details').textContent = details;

  let timer = 0;
  const arm = () => {
    clearTimeout(timer);
    if (!el.classList.contains('open')) timer = setTimeout(() => el.remove(), ms ?? (kind === 'error' ? 9000 : 5000));
  };
  el.addEventListener('mouseenter', () => clearTimeout(timer));
  el.addEventListener('mouseleave', arm);
  el.querySelector('.close').addEventListener('click', () => { clearTimeout(timer); el.remove(); });
  el.querySelector('.expand')?.addEventListener('click', (e) => {
    const open = el.classList.toggle('open');
    const label = open ? 'Згорнути' : 'Розгорнути';
    Object.assign(e.currentTarget, { title: label });
    e.currentTarget.setAttribute('aria-label', label);
    e.currentTarget.setAttribute('aria-expanded', String(open));
    if (open) clearTimeout(timer);
  });
  $('toasts').appendChild(el);
  arm();
}
