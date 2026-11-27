// Події шини (core/bus.js): хто надсилає → що передає. Нову подію додавайте сюди окремим рядком.
export const EV = {
  // scene → player, scene/hud
  MODEL_SHOWN: 'model:shown',       // { meta, stats: { verts, tris, bones, mannequin }, missing }
  MODEL_CLEARED: 'model:cleared',
  PLAYBACK_CLIPS: 'playback:clips', // список дублів у view.clips змінився
  PLAYBACK_CLIP: 'playback:clip',   // { index, clip } — обрано дубль
  PLAYBACK_STATE: 'playback:state', // змінилося view.playing
  PLAYBACK_TIME: 'playback:time',   // змінився час view.action.time
  // scene/hud → app
  FILES_DROPPED: 'files:dropped',   // FileList, перетягнутий у вікно
  DOWNLOAD_REQUEST: 'download:request', // натиснуто «Скачати» для відкритого файла

  // drive, app → panel
  DRIVE_STATE: 'drive:state',       // { state: 'none'|'signed-out'|'signed-in', message? }
  DRIVE_CRUMBS: 'drive:crumbs',     // змінився шлях drive.stack
  DRIVE_MESSAGE: 'drive:message',   // { text, isError? } — показати текст замість списку
  DRIVE_ITEMS: 'drive:items',       // завантажено вміст папки в drive.items
  DRIVE_ACTIVE: 'drive:active',     // змінився drive.activeId
  AUTH_READY: 'auth:ready',         // бібліотека входу Google готова
  AUTH_USER: 'auth:user',           // змінився auth.user
  SESSION_START: 'session:start',   // { folder } — вхід виконано; folder порожній, якщо папку ще не задано
  LOCAL_LIST: 'local:list',         // змінився список локальних файлів або активний файл
  DOWNLOAD_FOLDER: 'download:folder', // змінилася папка для кнопки «Скачати» (download.folderName в app/)

  // core/settings.js → panel, scene
  SETTINGS_CHANGED: 'settings:changed', // { key } — змінилося налаштування settings[key]
};
