export const $ = (id) => document.getElementById(id);

export const nextPaint = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
