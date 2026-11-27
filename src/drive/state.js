import { emit } from '../core/bus.js';
import { EV } from '../core/events.js';

export class AuthError extends Error {}

// Стан входу й перегляду Диска. Змінюють його drive/ і app/; panel/ лише читає.
export const auth = { token: null, expiresAt: 0, client: null, user: '' };
export const drive = { rootId: '', stack: [], items: [], activeId: null, loading: false, state: '' };

// Стан входу показується кнопками вгорі сайдбара, а підказки — на місці списку файлів (panel/account.js).
export function setDriveState(state, message) {
  drive.state = state;
  emit(EV.DRIVE_STATE, { state, message });
}
