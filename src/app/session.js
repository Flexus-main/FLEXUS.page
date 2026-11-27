import { emit } from '../core/bus.js';
import { EV } from '../core/events.js';
import { toast } from '../core/toast.js';
import { CONFIG } from '../config.js';
import { SCOPE, auth, cacheClear, drive, driveFetch, forgetToken, loadSavedToken, openRoot, saveToken, setDriveState, texSearchCache, waitForGis } from '../drive/index.js';
import { clearModel, view } from '../scene/index.js';
import { readHash } from './hash.js';
import { openDriveFileById } from './drive-open.js';

export async function initDrive() {
  if (!CONFIG.CLIENT_ID) {
    setDriveState('none', 'Підключення до Google Диска ще не налаштоване: вкажіть CLIENT_ID у файлі src/config.js (див. README). Перегляд власних файлів працює і без цього.');
    return;
  }
  if (location.protocol === 'file:') {
    setDriveState('none', 'Вхід через Google працює лише тоді, коли сторінка відкрита з сайту (https://…), а не з диска.');
    return;
  }
  loadSavedToken();
  setDriveState(auth.token ? 'signed-in' : 'signed-out');
  try {
    const oauth2 = await waitForGis();
    auth.client = oauth2.initTokenClient({
      client_id: CONFIG.CLIENT_ID,
      scope: SCOPE,
      callback: onTokenResponse,
      error_callback: (err) => {
        if (err?.type === 'popup_closed') return;
        toast(err?.type === 'popup_failed_to_open'
          ? 'Браузер заблокував вікно входу. Дозвольте спливні вікна для цього сайту.'
          : `Вхід не вдався: ${err?.message || err?.type || 'невідома помилка'}`, 'error');
      },
    });
    emit(EV.AUTH_READY);
  } catch (e) {
    if (!auth.token) setDriveState('signed-out', e.message);
  }
  if (auth.token) onSignedIn();
}

function onTokenResponse(resp) {
  if (resp.error) { toast(`Вхід не вдався: ${resp.error_description || resp.error}`, 'error'); return; }
  if (!window.google.accounts.oauth2.hasGrantedAllScopes(resp, SCOPE)) {
    toast('Без дозволу на перегляд файлів Google Диска список анімацій не відкриється. Увійдіть ще раз і поставте галочку.', 'error', 12000);
    return;
  }
  auth.token = resp.access_token;
  auth.expiresAt = Date.now() + (Number(resp.expires_in) || 3600) * 1000 - 60_000;
  saveToken();
  onSignedIn();
}

async function onSignedIn() {
  setDriveState('signed-in');
  driveFetch('about', { fields: 'user(displayName,emailAddress)' })
    .then((r) => r.json())
    .then((d) => { auth.user = d.user?.emailAddress || d.user?.displayName || ''; emit(EV.AUTH_USER); })
    .catch(() => {});
  const { folder, file } = readHash();
  emit(EV.SESSION_START, { folder });
  if (folder) {
    await openRoot(folder);
    if (file && auth.token) await openDriveFileById(file);
  }
}

export async function signOut() {
  const token = auth.token;
  forgetToken();
  if (token && window.google?.accounts?.oauth2) window.google.accounts.oauth2.revoke(token, () => {});
  await cacheClear();
  if (view.meta?.source === 'drive') clearModel();
  Object.assign(drive, { rootId: '', stack: [], items: [], activeId: null });
  texSearchCache.clear();
  auth.user = '';
  setDriveState('signed-out');
  toast('Ви вийшли. Збережені на цьому комп\'ютері копії анімацій видалено.');
}
