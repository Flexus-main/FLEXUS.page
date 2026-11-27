// Панель відтворення під сценою: кнопки, шкала часу, вибір дубля, швидкість і лічильник кадрів.
import { $ } from '../core/dom.js';
import { on } from '../core/bus.js';
import { EV } from '../core/events.js';
import { hotkey } from '../core/hotkeys.js';
import { holdPlayback, selectClip, setFps, setSpeed, setTime, stepFrame, toggleLoop, togglePlay, view } from '../scene/index.js';

function setAnimBarEnabled(enabled) {
  $('anim-bar').classList.toggle('disabled', !enabled);
  $('anim-empty').hidden = enabled;
  if (!enabled) {
    $('t-cur').textContent = '0.00'; $('t-dur').textContent = '0.00';
    $('f-cur').textContent = '0'; $('f-dur').textContent = '0';
    $('timeline').value = 0;
  }
  if (!enabled && view.root) $('anim-empty').textContent = 'У файлі немає анімації';
  else if (!enabled) $('anim-empty').textContent = 'Відкрийте файл з анімацією';
}

function renderClips() {
  $('clip').replaceChildren(...view.clips.map((c, i) => {
    const o = document.createElement('option');
    o.value = String(i);
    o.textContent = `${c.name || `Дубль ${i + 1}`} (${c.duration.toFixed(2)} с)`;
    return o;
  }));
  $('clip').hidden = view.clips.length < 2;
  if (!view.clips.length) setAnimBarEnabled(false);
}

function onClipSelected({ index, clip }) {
  $('timeline').max = String(Math.max(clip.duration, 0.001));
  $('t-dur').textContent = clip.duration.toFixed(2);
  $('f-dur').textContent = String(Math.round(clip.duration * view.fps));
  $('clip').value = String(index);
  setAnimBarEnabled(true);
  updatePlayButton();
  syncTimeline();
}

function syncTimeline() {
  if (!view.action) return;
  const t = view.action.time;
  if (!view.scrubbing) $('timeline').value = String(t);
  $('t-cur').textContent = t.toFixed(2);
  $('f-cur').textContent = String(Math.round(t * view.fps));
}

function releaseTimeline() {
  if (!view.scrubbing) return;
  holdPlayback(false);
  $('timeline').blur(); // якщо повзунок не зрушили, події change немає — фокус знімаємо самі, щоб працювали пробіл і стрілки
}

function updatePlayButton() {
  $('ico-play').toggleAttribute('hidden', view.playing);
  $('ico-pause').toggleAttribute('hidden', !view.playing);
  $('play').setAttribute('aria-label', view.playing ? 'Пауза' : 'Відтворити');
}

function updateLoopButton() {
  $('loop-btn').classList.toggle('on', view.loop);
  $('loop-btn').setAttribute('aria-pressed', String(view.loop));
}

export function initPlayer() {
  $('play').addEventListener('click', togglePlay);
  $('prev-frame').addEventListener('click', () => stepFrame(-1));
  $('next-frame').addEventListener('click', () => stepFrame(1));
  $('timeline').addEventListener('input', (e) => setTime(Number(e.target.value)));
  $('timeline').addEventListener('pointerdown', (e) => { if (e.button === 0) holdPlayback(true); });
  // Відпускання ловимо на вікні: кнопку можуть відпустити поза шкалою або поза сторінкою.
  for (const type of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(type, releaseTimeline);
  $('clip').addEventListener('change', (e) => selectClip(Number(e.target.value), true));
  $('speed').addEventListener('change', (e) => setSpeed(Number(e.target.value)));
  $('fps').addEventListener('change', (e) => {
    setFps(Number(e.target.value));
    if (view.action) $('f-dur').textContent = String(Math.round(view.action.getClip().duration * view.fps));
    syncTimeline();
  });
  $('loop-btn').addEventListener('click', () => { toggleLoop(); updateLoopButton(); });

  hotkey('Space', togglePlay, { preventDefault: true });
  hotkey('ArrowLeft', () => stepFrame(-1), { preventDefault: true });
  hotkey('ArrowRight', () => stepFrame(1), { preventDefault: true });
  hotkey('Home', () => setTime(0));

  on(EV.MODEL_CLEARED, () => { setAnimBarEnabled(false); updatePlayButton(); });
  on(EV.PLAYBACK_CLIPS, renderClips);
  on(EV.PLAYBACK_CLIP, onClipSelected);
  on(EV.PLAYBACK_STATE, updatePlayButton);
  on(EV.PLAYBACK_TIME, syncTimeline);

  setAnimBarEnabled(false);
}
