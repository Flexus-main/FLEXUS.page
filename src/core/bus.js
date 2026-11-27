// Шина подій між напрямками. Обробники викликаються одразу, у порядку підписки.
const listeners = new Map();

export function on(type, fn) {
  if (!type) throw new Error('Підписка на невідому подію (перевірте назву в core/events.js).');
  if (!listeners.has(type)) listeners.set(type, []);
  listeners.get(type).push(fn);
}

export function emit(type, detail) {
  if (!type) throw new Error('Надсилання невідомої події (перевірте назву в core/events.js).');
  for (const fn of listeners.get(type) || []) fn(detail);
}
