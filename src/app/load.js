import { hideLoading } from '../scene/index.js';

// Одночасно відкривається лише один файл: нове відкриття скасовує попереднє.
let currentLoad = null; // { abort: AbortController, token }
let lastToken = 0;

export function beginLoad() {
  currentLoad?.abort.abort();
  const ctl = { abort: new AbortController(), token: ++lastToken };
  currentLoad = ctl;
  return ctl;
}

export function endLoad(ctl) {
  if (currentLoad === ctl) { hideLoading(); currentLoad = null; }
}

export const isCurrent = (ctl) => currentLoad === ctl && !ctl.abort.signal.aborted;
