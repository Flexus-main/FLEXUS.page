const keys = new Map(); // KeyboardEvent.code → { handler, preventDefault }

export function hotkey(code, handler, { preventDefault = false } = {}) {
  if (keys.has(code)) throw new Error(`Клавішу ${code} вже зайнято іншим напрямком.`);
  keys.set(code, { handler, preventDefault });
}

export function initHotkeys() {
  // Після кліку мишею знімаємо фокус з кнопок і списків, щоб пробіл і стрілки керували анімацією.
  document.addEventListener('click', (e) => { const b = e.target.closest?.('button'); if (b && e.detail > 0) b.blur(); });
  document.addEventListener('change', (e) => { if (e.target.matches('select, input[type=checkbox], input[type=range]')) e.target.blur(); });

  window.addEventListener('keydown', (e) => {
    if (!(e.target instanceof Element) || e.target.closest('input, select, textarea, button') || e.ctrlKey || e.metaKey || e.altKey) return;
    const key = keys.get(e.code);
    if (!key) return;
    if (key.preventDefault) e.preventDefault();
    key.handler();
  });
}
