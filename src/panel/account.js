import { $ } from '../core/dom.js';
import { on } from '../core/bus.js';
import { EV } from '../core/events.js';
import { signOut } from '../app/index.js';
import { auth, drive, requestSignIn } from '../drive/index.js';
import { closePopovers, togglePopover } from './popovers.js';
import { renderListMessage } from './drive-list.js';

// Стан входу показується кнопками вгорі сайдбара, а підказки — на місці списку файлів.
function applyDriveState({ state, message }) {
  const signedIn = state === 'signed-in';
  const btn = $('account-btn');
  btn.classList.toggle('signed-in', signedIn);
  btn.disabled = state === 'none' || (state === 'signed-out' && !auth.client);
  $('account-label').hidden = signedIn;
  updateAccountTitle();
  $('link-btn').disabled = !signedIn;
  if (!signedIn) {
    closePopovers();
    $('breadcrumbs').replaceChildren();
    $('list-tools').hidden = true;
    renderListMessage(message || 'Увійдіть через Google (кнопка «Увійти» вгорі), щоб бачити анімації команди. Їх бачать лише ті, з ким поділилися папкою на Диску.', !!message && state !== 'none');
  }
}

function updateAccountTitle() {
  const btn = $('account-btn');
  const text = drive.state === 'signed-in' ? (auth.user ? `Ви: ${auth.user}` : 'Ви увійшли') : drive.state === 'none' ? 'Вхід через Google недоступний' : 'Увійти через Google';
  btn.title = text;
  btn.setAttribute('aria-label', text);
  $('user-name').textContent = auth.user || 'Google-акаунт';
  $('user-name').title = auth.user;
}

export function initAccount() {
  $('account-btn').addEventListener('click', () => {
    if (drive.state === 'signed-in') togglePopover('account-menu');
    else requestSignIn();
  });
  $('sign-out').addEventListener('click', signOut);

  on(EV.DRIVE_STATE, applyDriveState);
  on(EV.AUTH_READY, () => { if (drive.state === 'signed-out') $('account-btn').disabled = false; });
  on(EV.AUTH_USER, updateAccountTitle);
}
