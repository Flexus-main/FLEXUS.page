export default /* html */ `
<div class="topbar">
  <div class="brand">
    <svg width="20" height="20" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#202634"/><path d="M16 6l9 5v10l-9 5-9-5V11z" fill="none" stroke="#8fa8ff" stroke-width="2.6" stroke-linejoin="round"/><path d="M7 11l9 5 9-5M16 16v10" fill="none" stroke="#8fa8ff" stroke-width="2.6" stroke-linejoin="round"/></svg>
    <b>FBX Preview</b>
  </div>
  <div class="actions">
    <button class="icon-btn" id="open-local" title="Імпорт FBX у прев'ю" aria-label="Імпорт FBX у прев'ю">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 10.5V2.5M5 5.5l3-3 3 3"/><path d="M2.5 10v2a1.5 1.5 0 0 0 1.5 1.5h8a1.5 1.5 0 0 0 1.5-1.5v-2"/></svg>
    </button>
    <button class="icon-btn" id="link-btn" title="Відкрити папку Google Диска за посиланням" aria-label="Відкрити папку Google Диска за посиланням" aria-expanded="false" aria-controls="folder-form" disabled>
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6.6 9.4a3 3 0 0 0 4.2 0l2.1-2.1a3 3 0 0 0-4.2-4.2l-.7.7"/><path d="M9.4 6.6a3 3 0 0 0-4.2 0L3.1 8.7a3 3 0 0 0 4.2 4.2l.7-.7"/></svg>
    </button>
    <button class="icon-btn" id="settings-btn" title="Налаштування" aria-label="Налаштування" aria-expanded="false" aria-controls="settings-menu">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M6.8 1.5h2.4l.4 1.9 1.3.7 1.8-.6 1.2 2.1-1.4 1.3v1.4l1.4 1.3-1.2 2.1-1.8-.6-1.3.7-.4 1.9H6.8l-.4-1.9-1.3-.7-1.8.6-1.2-2.1 1.4-1.3V6.9L2.1 5.6l1.2-2.1 1.8.6 1.3-.7z"/><circle cx="8" cy="8" r="2.1"/></svg>
    </button>
    <button class="icon-btn" id="account-btn" title="Увійти через Google" aria-label="Увійти через Google" aria-expanded="false" disabled>
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="8" cy="5.5" r="2.8"/><path d="M2.8 13.8c.6-2.6 2.7-4 5.2-4s4.6 1.4 5.2 4"/></svg>
      <span id="account-label">Увійти</span>
    </button>
  </div>
</div>
<input type="file" id="file-input" multiple accept=".fbx,.png,.jpg,.jpeg,.tga,.psd,.bmp,.gif,.webp,.tif,.tiff" hidden>

<form class="popover" id="folder-form" autocomplete="off" hidden>
  <span class="label">Посилання на папку Google Диска з анімаціями</span>
  <div class="row">
    <input class="field" id="folder-link" placeholder="https://drive.google.com/drive/folders/…">
    <button class="btn primary" type="submit">Відкрити</button>
  </div>
</form>
<div class="popover" id="account-menu" hidden>
  <span class="label">Ви увійшли як</span>
  <div class="row"><span id="user-name">—</span><button class="btn small" id="sign-out" style="margin-left:auto">Вийти</button></div>
</div>
<div class="popover" id="settings-menu" hidden>
  <label class="label" for="mouse-mode">Керування камерою</label>
  <select class="field" id="mouse-mode">
    <option value="orbit">Стандартне</option>
    <option value="wheel">Рух колесом</option>
    <option value="unity">Як в Unity</option>
  </select>
  <div class="hint" id="mouse-hint"></div>
  <span class="label">Папка для кнопки «Скачати»</span>
  <div class="row"><span id="download-folder"></span><button class="btn small" id="download-pick">Вибрати…</button><button class="btn small" id="download-clear">Скинути</button></div>
  <div class="hint" id="download-hint"></div>
</div>
<div id="folder-colors" role="menu" aria-label="Колір папки" hidden></div>

<ul class="list" id="local-list" hidden></ul>

<section id="drive-panel">
  <nav id="breadcrumbs"></nav>
  <div class="row" id="list-tools" hidden>
    <input class="field" id="filter" type="search" placeholder="Пошук за назвою">
    <select class="field" id="sort" style="flex:none">
      <option value="new">Нові</option>
      <option value="name">А–Я</option>
    </select>
    <button class="btn" id="refresh" title="Оновити список" aria-label="Оновити список">
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9"/><path d="M13.5 2.5v3h-3"/></svg>
    </button>
  </div>
  <ul class="list" id="file-list"></ul>
</section>
`;
