export default /* html */ `
<div id="empty-state"><div class="box"><b>Перетягніть FBX сюди</b>або оберіть анімацію в списку зліва</div></div>
<div id="drop-overlay">Відпустіть, щоб відкрити</div>
<div id="loading" hidden><div class="card"><div class="label" id="loading-label">Завантаження…</div><div class="bar" id="loading-bar"><div></div></div></div></div>
<div id="info" hidden>
  <div class="title"><span id="info-name"></span><em class="badge" id="info-source"></em></div>
  <div class="stats" id="info-stats"></div>
  <div class="stats" id="info-extra"></div>
</div>
<div id="toolbar">
  <button class="tool on" id="t-grid" title="Показати/сховати сітку">Сітка</button>
  <button class="tool" id="t-skeleton" title="Показати кістки">Скелет</button>
  <button class="tool" id="t-wire" title="Показати каркас">Каркас</button>
  <button class="tool" id="t-follow" title="Камера рухається разом із персонажем (для анімацій з переміщенням)">Слідкувати</button>
  <button class="tool" id="t-frame" title="Навести камеру на модель (F)">Центрувати</button>
  <button class="tool" id="t-share" title="Скопіювати посилання на цю анімацію" hidden>Посилання</button>
</div>
`;
