export default /* html */ `
<button class="step" id="prev-frame" title="Попередній кадр (←)" aria-label="Попередній кадр"><svg width="12" height="12" viewBox="0 0 12 12"><path d="M8 2L3 6l5 4z" fill="currentColor"/></svg></button>
<button id="play" title="Відтворити / пауза (пробіл)" aria-label="Відтворити">
  <svg id="ico-play" width="14" height="14" viewBox="0 0 14 14"><path d="M3 1.5v11l9.5-5.5z" fill="currentColor"/></svg>
  <svg id="ico-pause" width="14" height="14" viewBox="0 0 14 14" hidden><path d="M3 1.5h3v11H3zM8 1.5h3v11H8z" fill="currentColor"/></svg>
</button>
<button class="step" id="next-frame" title="Наступний кадр (→)" aria-label="Наступний кадр"><svg width="12" height="12" viewBox="0 0 12 12"><path d="M4 2l5 4-5 4z" fill="currentColor"/></svg></button>
<button class="step on" id="loop-btn" title="Повтор" aria-label="Повтор" aria-pressed="true"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7V6a2 2 0 0 1 2-2h8l-2-2M13 9v1a2 2 0 0 1-2 2H3l2 2"/></svg></button>
<input type="range" id="timeline" min="0" max="1" step="0.001" value="0" aria-label="Час анімації">
<div class="time"><b id="t-cur">0.00</b> / <span id="t-dur">0.00</span> с · кадр <b id="f-cur">0</b>/<span id="f-dur">0</span></div>
<select class="ctl-select" id="clip" title="Дубль (take) з FBX" hidden></select>
<select class="ctl-select" id="speed" title="Швидкість відтворення">
  <option value="0.1">0.1×</option><option value="0.25">0.25×</option><option value="0.5">0.5×</option>
  <option value="1" selected>1×</option><option value="1.5">1.5×</option><option value="2">2×</option>
</select>
<select class="ctl-select" id="fps" title="Частота кадрів для лічильника кадрів">
  <option value="24">24 fps</option><option value="25">25 fps</option><option value="30" selected>30 fps</option><option value="60">60 fps</option>
</select>
<span id="anim-empty">Відкрийте файл з анімацією</span>
`;
