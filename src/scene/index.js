// Публічний інтерфейс сцени. Інші напрямки імпортують лише звідси.
import { onFrame, startStage } from './stage.js';
import { initCursors } from './cursors.js';
import { initNavigation } from './navigation.js';
import { followRoot } from './camera.js';
import { tickAnimation } from './animation.js';
import { initInfo } from './hud/info.js';
import { initToolbar } from './hud/toolbar.js';
import { initGizmo } from './hud/gizmo.js';
import { initMissingNotice } from './hud/missing.js';
import { initDropzone } from './hud/dropzone.js';
import { initUV } from './hud/uv.js';

export { view } from './state.js';
export { parseFBX } from './assets/fbx.js';
export { clearModel, showModel } from './model.js';
export { holdPlayback, selectClip, setFps, setSpeed, setTime, stepFrame, toggleLoop, togglePlay } from './animation.js';
export { hideLoading, showLoading } from './hud/loading.js';

export function initScene() {
  initCursors();
  initNavigation();
  onFrame(tickAnimation);
  onFrame(followRoot);
  initInfo();
  initToolbar();
  initGizmo();
  initMissingNotice();
  initDropzone();
  initUV();
  startStage();
}
