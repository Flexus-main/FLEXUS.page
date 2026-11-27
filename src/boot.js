// Запуск напрямків. Порядок важливий: спершу підписуються інтерфейси, останнім стартує app (вхід у Google).
import { initHotkeys } from './core/hotkeys.js';
import { initScene } from './scene/index.js';
import { initPlayer } from './player/index.js';
import { initPanel } from './panel/index.js';
import { initApp } from './app/index.js';

initScene();
initPlayer();
initHotkeys();
initPanel();
initApp();
