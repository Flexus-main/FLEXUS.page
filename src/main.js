// Точка входу. Спершу вставляє розмітку напрямків, щоб сторінка з'явилась одразу, потім довантажує решту (three.js).
import { $ } from './core/dom.js';
import panelTemplate from './panel/template.js';
import sceneTemplate from './scene/template.js';
import playerTemplate from './player/template.js';

$('panel').innerHTML = panelTemplate;
$('viewport').innerHTML = sceneTemplate;
$('anim-bar').innerHTML = playerTemplate;

import('./boot.js');
