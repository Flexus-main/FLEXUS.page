import { $ } from '../../core/dom.js';
import { emit, on } from '../../core/bus.js';
import { EV } from '../../core/events.js';
import { hotkey } from '../../core/hotkeys.js';
import { toast } from '../../core/toast.js';
import { view } from '../state.js';
import { setGridVisible } from '../stage.js';
import { frameModel, toggleFollow } from '../camera.js';
import { applyWireframe } from '../model.js';

function updateToolButtons() {
  $('t-grid').classList.toggle('on', view.showGrid);
  $('t-skeleton').classList.toggle('on', !!view.skeleton?.visible);
  $('t-wire').classList.toggle('on', view.wireframe);
  $('t-follow').classList.toggle('on', view.follow);
}

export function initToolbar() {
  $('t-follow').addEventListener('click', () => { toggleFollow(); updateToolButtons(); });
  $('t-grid').addEventListener('click', () => { view.showGrid = !view.showGrid; setGridVisible(view.showGrid); updateToolButtons(); });
  $('t-skeleton').addEventListener('click', () => {
    if (!view.skeleton) return;
    view.showSkeleton = !view.skeleton.visible;
    view.skeleton.visible = view.showSkeleton;
    updateToolButtons();
  });
  $('t-wire').addEventListener('click', () => { view.wireframe = !view.wireframe; applyWireframe(); updateToolButtons(); });
  $('t-frame').addEventListener('click', () => frameModel(false));
  $('t-share').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      toast('Посилання скопійовано. Відкриється лише в тих, кому відкрита папка на Диску.');
    } catch {
      toast(`Скопіюйте посилання з адресного рядка: ${location.href}`, 'info', 10000);
    }
  });
  // Сам файл зберігає app/ у відповідь на подію: сцена про Диск і папки нічого не знає.
  $('t-download').addEventListener('click', () => emit(EV.DOWNLOAD_REQUEST));
  hotkey('KeyF', () => frameModel(false));

  on(EV.MODEL_SHOWN, ({ meta }) => {
    $('t-share').hidden = meta.source !== 'drive';
    $('t-download').hidden = meta.source !== 'drive';
    $('t-skeleton').disabled = !view.hasBones;
    $('t-follow').disabled = !view.rootBone;
    updateToolButtons();
  });
  on(EV.MODEL_CLEARED, () => { $('t-share').hidden = true; $('t-download').hidden = true; });
}
