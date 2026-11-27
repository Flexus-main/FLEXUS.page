import { emit } from './bus.js';
import { EV } from './events.js';

// Налаштування користувача. Живуть у цьому браузері (localStorage): на іншому комп'ютері чи в іншому браузері вони свої.
// mouseMode — керування камерою: 'orbit' | 'wheel' | 'unity' (scene/navigation.js);
// folderColors — кольори папок Диска: { id папки: '#rrggbb' } (panel/folder-colors.js).
const KEY = 'fbxp.settings';

function load() {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* немає доступу до сховища або запис зіпсовано */ }
  const s = { mouseMode: 'orbit', folderColors: {}, ...saved };
  if (!s.folderColors || typeof s.folderColors !== 'object') s.folderColors = {};
  return s;
}

export const settings = load();

// Значення-об'єкт передавайте новим об'єктом, а не змінюйте старий на місці.
export function setSetting(key, value) {
  settings[key] = value;
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* без сховища налаштування діє до закриття вкладки */ }
  emit(EV.SETTINGS_CHANGED, { key });
}
