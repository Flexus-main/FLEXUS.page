export default /* html */ `
<div id="empty-state"><div class="box"><b>Перетягніть FBX сюди</b>або оберіть анімацію в списку зліва</div></div>
<div id="drop-overlay">Відпустіть, щоб відкрити</div>
<div id="loading" hidden><div class="card"><div class="label" id="loading-label">Завантаження…</div><div class="bar" id="loading-bar"><div></div></div></div></div>
<div id="info" hidden>
  <div class="title"><span id="info-name"></span><em class="badge" id="info-source"></em></div>
</div>
<div id="model-stats" hidden></div>
<div id="grid-scale" hidden title="Крок малих і великих клітинок підлогової сітки в одиницях сцени (одиниці беруться з FBX, найчастіше це сантиметри або метри)"></div>
<div id="toolbar">
  <button class="tool on" id="t-grid" title="Показати/сховати підлогову сітку">Підлога</button>
  <button class="tool" id="t-skeleton" title="Показати кістки">Скелет</button>
  <button class="tool" id="t-wire" title="Показати сітку моделі: ребра трикутників поверх моделі">Сітка</button>
  <button class="tool" id="t-uv" title="Перевірка UV: шахівниця на моделі, звіт про розгортку і її 2D-вигляд (U)" disabled>UV</button>
  <button class="tool" id="t-follow" title="Камера рухається разом із персонажем (для анімацій з переміщенням)">Слідкувати</button>
  <button class="tool" id="t-frame" title="Навести камеру на модель (F)">Центрувати</button>
  <button class="tool" id="t-share" title="Скопіювати посилання на цю анімацію" hidden><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.6 9.4a3 3 0 0 0 4.2 0l2.1-2.1a3 3 0 0 0-4.2-4.2l-.7.7"/><path d="M9.4 6.6a3 3 0 0 0-4.2 0L3.1 8.7a3 3 0 0 0 4.2 4.2l.7-.7"/></svg>Посилання</button>
  <button class="tool" id="t-download" title="Зберегти цей FBX на комп'ютер. Папку вибирають у налаштуваннях — кнопка з шестернею вгорі панелі" hidden><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2.5v8M5 7.5l3 3 3-3"/><path d="M2.5 10v2a1.5 1.5 0 0 0 1.5 1.5h8a1.5 1.5 0 0 0 1.5-1.5v-2"/></svg>Скачати</button>
</div>
<div id="uv-panel" hidden>
  <div class="uv-head"><b>Перевірка UV</b><button class="uv-x" id="uv-close" title="Закрити (U)" aria-label="Закрити">×</button></div>
  <ul id="uv-report"></ul>
  <canvas id="uv-canvas" title="Колесо — масштаб, перетягування — зсув, подвійний клік — показати все"></canvas>
  <div class="uv-legend"><span class="k fill"></span>розгортка <span class="k over"></span>перекриття <span class="k out"></span>поза 0–1 <span id="uv-coord"></span></div>
</div>
<div id="gizmo" hidden>
  <svg viewBox="-44 -44 88 88">
    <g id="gizmo-axes">
      <g class="end x" data-view="right"><title>Вид справа</title><line/><circle r="9"/><text dy=".35em">X</text></g>
      <g class="end y" data-view="top"><title>Вид зверху</title><line/><circle r="9"/><text dy=".35em">Y</text></g>
      <g class="end z" data-view="front"><title>Вид спереду</title><line/><circle r="9"/><text dy=".35em">Z</text></g>
      <g class="end x neg" data-view="left"><title>Вид зліва</title><circle r="6"/></g>
      <g class="end y neg" data-view="bottom"><title>Вид знизу</title><circle r="6"/></g>
      <g class="end z neg" data-view="back"><title>Вид ззаду</title><circle r="6"/></g>
    </g>
  </svg>
  <div id="gizmo-view" hidden></div>
</div>
`;
