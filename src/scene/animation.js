import * as THREE from 'three';
import { emit } from '../core/bus.js';
import { EV } from '../core/events.js';
import { view } from './state.js';

// Відтворення анімації без інтерфейсу: про зміни повідомляє подіями PLAYBACK_*, а кнопки й шкалу малює player/.
export function attachAnimation(object) {
  view.clips = object.animations || [];
  view.scrubbing = false;
  view.mixer = new THREE.AnimationMixer(object);
  view.mixer.timeScale = view.speed;
  view.mixer.addEventListener('finished', () => { view.playing = false; emit(EV.PLAYBACK_STATE); emit(EV.PLAYBACK_TIME); });
  emit(EV.PLAYBACK_CLIPS);

  if (view.clips.length) selectClip(0, true);
  else view.mixer.update(0);
}

export function tickAnimation(dt) {
  if (view.mixer && view.playing && !view.scrubbing) {
    view.mixer.update(dt);
    emit(EV.PLAYBACK_TIME);
  }
}

// Поки користувач тримає повзунок шкали, час сам не йде; view.playing при цьому не змінюється.
export function holdPlayback(on) {
  view.scrubbing = on;
}

export function selectClip(index, autoplay) {
  if (!view.mixer || !view.clips[index]) return;
  view.mixer.stopAllAction();
  const clip = view.clips[index];
  view.action = view.mixer.clipAction(clip);
  view.action.reset();
  view.action.setLoop(view.loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
  view.action.clampWhenFinished = true;
  view.action.play();
  view.mixer.update(0);
  view.playing = autoplay && clip.duration > 0;
  emit(EV.PLAYBACK_CLIP, { index, clip });
}

export function setTime(t) {
  if (!view.action) return;
  const d = view.action.getClip().duration;
  view.action.paused = false;
  view.action.enabled = true;
  view.action.time = THREE.MathUtils.clamp(t, 0, d);
  view.mixer.update(0);
  emit(EV.PLAYBACK_TIME);
}

export function togglePlay() {
  if (!view.action) return;
  if (!view.playing) {
    const d = view.action.getClip().duration;
    if (view.action.paused || view.action.time >= d - 1e-4) {
      if (view.action.time >= d - 1e-4) view.action.time = 0;
      view.action.paused = false;
      view.action.enabled = true;
    }
  }
  view.playing = !view.playing;
  emit(EV.PLAYBACK_STATE);
}

export function stepFrame(dir) {
  if (!view.action) return;
  view.playing = false;
  emit(EV.PLAYBACK_STATE);
  const frame = Math.round(view.action.time * view.fps) + dir;
  setTime(frame / view.fps);
}

export function toggleLoop() {
  view.loop = !view.loop;
  view.action?.setLoop(view.loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
}

export function setSpeed(speed) {
  view.speed = speed;
  if (view.mixer) view.mixer.timeScale = speed;
}

export function setFps(fps) {
  view.fps = fps;
}
