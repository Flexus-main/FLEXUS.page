import { $ } from '../../core/dom.js';

export function showLoading(label, progress) {
  $('loading').hidden = false;
  $('loading-label').textContent = label;
  const bar = $('loading-bar');
  bar.classList.toggle('indeterminate', progress == null);
  bar.firstElementChild.style.width = progress == null ? '' : `${Math.round(progress * 100)}%`;
}

export function hideLoading() {
  $('loading').hidden = true;
}
