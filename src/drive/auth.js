import { auth, setDriveState } from './state.js';

export function saveToken() {
  try { sessionStorage.setItem('fbxp.token', JSON.stringify({ token: auth.token, expiresAt: auth.expiresAt })); } catch { /* ignore */ }
}
export function loadSavedToken() {
  try {
    const s = JSON.parse(sessionStorage.getItem('fbxp.token') || 'null');
    if (s?.token && s.expiresAt > Date.now() + 60_000) { auth.token = s.token; auth.expiresAt = s.expiresAt; }
  } catch { /* ignore */ }
}
export function forgetToken() {
  auth.token = null; auth.expiresAt = 0; auth.user = '';
  try { sessionStorage.removeItem('fbxp.token'); } catch { /* ignore */ }
}

export function waitForGis(timeout = 15000) {
  return new Promise((resolve, reject) => {
    const start = performance.now();
    (function check() {
      if (window.google?.accounts?.oauth2) return resolve(window.google.accounts.oauth2);
      if (performance.now() - start > timeout) return reject(new Error('Не вдалося завантажити бібліотеку входу Google. Можливо, її блокує розширення браузера.'));
      setTimeout(check, 100);
    })();
  });
}

export function requestSignIn() {
  auth.client?.requestAccessToken({ prompt: '' });
}

export function sessionExpired() {
  forgetToken();
  setDriveState('signed-out', 'Сесія Google закінчилась — увійдіть ще раз.');
}
