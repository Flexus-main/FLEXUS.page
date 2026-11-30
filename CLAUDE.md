# FBX Preview — карта коду для агентів

Переглядач FBX у браузері. Збирання немає: браузер сам завантажує модулі з `src/`, three.js іде з jsDelivr (importmap в `index.html`).

Запуск на своєму комп'ютері: `python -m http.server 8000` у цій папці, потім `http://localhost:8000`. Подвійний клік по `index.html` (`file://`) не працює — модулі вантажаться лише із сервера.

## Напрямки

Кожен напрямок — окрема папка зі своїм кодом, розміткою (`template.js`) і стилями (`*.css`). Один агент працює в одному напрямку й змінює файли лише в його папці.

| Напрямок | Папка | Що всередині | Що може імпортувати |
|---|---|---|---|
| Панель | `src/panel/` | Бічна панель: кнопки вгорі, вхід, посилання на папку, віконце налаштувань, список локальних файлів, шлях і список папки Диска, кольори папок, пошук і сортування | `core`, `app`, `drive` |
| Сцена | `src/scene/` | Усе в області перегляду: three.js, камера, режими керування мишею, світло, сітка, показ моделі, скелет, матеріали, текстури, манекен, анімація без інтерфейсу, а також накладки — інформація про FBX, панель інструментів, індикатор завантаження, зона перетягування | `core` |
| Плеєр | `src/player/` | Панель відтворення під сценою: кнопки, шкала часу, дублі, швидкість, лічильник кадрів, клавіші відтворення | `core`, `scene` |
| Диск | `src/drive/` | Google Диск без інтерфейсу: стан входу, запити, кеш файлів, пошук текстур, перехід між папками | `core` |
| Застосунок | `src/app/` | Сценарії, що зв'язують напрямки: відкриття локального файла і файла з Диска, збереження відкритого файла на комп'ютер, вхід і вихід, адреса сторінки (`#folder=…&file=…`) | `core`, `scene`, `drive` |
| Ядро | `src/core/`, `src/config.js`, `src/main.js`, `src/boot.js`, `index.html` | Спільне: `$`, шина подій, список подій, налаштування користувача, формати, імена файлів, повідомлення, гарячі клавіші, базові стилі, запуск | — |

Сцена ділиться ще на три частини, у яких можна працювати одночасно:

- `scene/assets/` — як файл читається і виглядає: розбір FBX, текстури, PSD, матеріали, манекен;
- `scene/hud/` — накладки поверх сцени: `info.js` (картка файла і статистика моделі), `toolbar.js`, `gizmo.js` (вказівник осей і види камери), `loading.js`, `dropzone.js`, `missing.js`;
- `scene/stage.js`, `camera.js`, `navigation.js`, `cursors.js`, `model.js`, `animation.js` — полотно, камера, керування мишею і клавішами, показ моделі, відтворення.

## Правила

1. Чужий напрямок імпортуйте лише через його `index.js`. Файли всередині чужої папки напряму не імпортуйте.
2. Панель і плеєр не імпортують одне одного. Сцена й диск не імпортують ні одне одного, ні інтерфейс. Якщо потрібен зв'язок у зворотний бік — додайте подію.
3. Напрямок звертається через `$('id')` лише до елементів зі свого `template.js`. Чужі елементи змінює їхній власник у відповідь на подію.
4. Розмітка й стилі напрямку лежать у його папці. `index.html` містить лише порожні контейнери (`#panel`, `#viewport`, `#anim-bar`, `#toasts`) і його чіпати не треба.
5. Стан `view` (сцена) змінює лише `scene/`; `auth` і `drive` змінюють лише `drive/` і `app/`. Решта тільки читає. Налаштування `settings` (`core/settings.js`) читає будь-хто, а змінюють їх лише через `setSetting(key, value)` — вона зберігає значення в браузері й надсилає `SETTINGS_CHANGED`.
6. Спільні файли (ядро і `src/app/`) змінюйте мінімально, краще дописуванням: нова подія — новий рядок у `core/events.js`, нова функція для інших — новий рядок експорту в `index.js` напрямку. Якщо без зміни спільного файла не обійтись, скажіть про це у звіті.
7. Поведінку і тексти інтерфейсу за межами завдання не міняйте.

## Події (`core/events.js`, шина `core/bus.js`)

Обробники викликаються одразу, у порядку підписки. Підписка — у функції `init…` напрямку.

| Подія | Хто надсилає | Що означає |
|---|---|---|
| `MODEL_SHOWN` `{ meta, stats, missing }` | `scene/model.js` | Модель показано |
| `MODEL_CLEARED` | `scene/model.js` | Сцену очищено |
| `PLAYBACK_CLIPS` | `scene/animation.js` | Змінився список дублів `view.clips` |
| `PLAYBACK_CLIP` `{ index, clip }` | `scene/animation.js` | Обрано дубль |
| `PLAYBACK_STATE` | `scene/animation.js` | Змінилося `view.playing` |
| `PLAYBACK_TIME` | `scene/animation.js` | Змінився час анімації |
| `FILES_DROPPED` `FileList` | `scene/hud/dropzone.js` | У вікно перетягнули файли |
| `DOWNLOAD_REQUEST` | `scene/hud/toolbar.js` | Натиснуто «Скачати» для відкритого файла; зберігає його `app/download.js` |
| `DRIVE_STATE` `{ state, message }` | `drive/state.js` | Стан входу: `none`, `signed-out`, `signed-in` |
| `DRIVE_CRUMBS` | `drive/browse.js` | Змінився шлях `drive.stack` |
| `DRIVE_MESSAGE` `{ text, isError }` | `drive/browse.js` | Показати текст замість списку |
| `DRIVE_ITEMS` | `drive/browse.js` | Завантажено вміст папки `drive.items` |
| `DRIVE_ACTIVE` | `app/` | Змінився відкритий файл `drive.activeId` |
| `AUTH_READY` | `app/session.js` | Бібліотека входу Google готова |
| `AUTH_USER` | `app/session.js` | Стала відома пошта `auth.user` |
| `SESSION_START` `{ folder }` | `app/session.js` | Вхід виконано; `folder` порожній, якщо папку не задано |
| `LOCAL_LIST` | `app/local.js` | Змінився список локальних файлів |
| `DOWNLOAD_FOLDER` | `app/download.js` | Змінилася папка для кнопки «Скачати» (`download.folderName`) |
| `SETTINGS_CHANGED` `{ key }` | `core/settings.js` | Змінилося налаштування `settings[key]`: `mouseMode` або `folderColors` |

## Де що міняти

| Завдання | Файли |
|---|---|
| Кнопка або віконце вгорі панелі | `panel/template.js`, `panel/panel.css`, `panel/topbar.js`, `panel/popovers.js` |
| Список файлів, структура папок, пошук, сортування | `panel/drive-list.js`, `panel/local-list.js` |
| Кнопка входу й меню акаунта | `panel/account.js` |
| Віконце налаштувань (шестерня) | `panel/settings.js`, `panel/template.js`; нове налаштування — поле в `core/settings.js` |
| Колір папки в дереві Диска, палітра | `panel/folder-colors.js`, показ у `panel/drive-list.js` |
| Режими керування мишею, огляд правою кнопкою, політ на W A S D | `scene/navigation.js`; курсори — `scene/cursors.js`; список режимів у віконці — `panel/template.js` |
| Кнопка «Скачати», папка для завантаження | `app/download.js` (`downloadDriveItem`); кнопка над сценою — `scene/hud/toolbar.js`, кнопка в рядку файла — `panel/drive-list.js` |
| Інформація про FBX над сценою | `scene/hud/info.js`; нові числа рахує `scene/model.js` і передає в `stats` |
| Вигляд скелета, каркас, стеження | `scene/model.js`, `scene/hud/toolbar.js`, `scene/camera.js` |
| Сітка (шейдер: дрібні й великі клітинки, осі X/Z, згасання), підпис кроку сітки | `scene/stage.js` (`GRID_FRAG`, `updateGrid`); кнопка «Сітка» — `scene/hud/toolbar.js` |
| Перевірка UV: кнопка «UV» (клавіша U), звіт, 2D-розгортка | `scene/hud/uv.js`; розрахунок — `scene/assets/uv-analysis.js`; шахівниця на моделі — `scene/assets/uv-view.js` |
| Види камери (зверху, спереду, справа), вказівник осей | `scene/hud/gizmo.js`, `setView` у `scene/camera.js` |
| Матеріали, текстури, манекен | `scene/assets/` |
| Кнопки відтворення, шкала часу | `player/` (логіка відтворення — `scene/animation.js`) |
| Гаряча клавіша | `hotkey(code, fn)` з `core/hotkeys.js` у своєму напрямку |
| Запити до Google Диска, кеш | `drive/` |
| Порядок відкриття файла, вхід, адреса сторінки | `app/` |
| Client ID і папка за замовчуванням | `src/config.js` |

## Викладання

GitHub → репозиторій → Add file → Upload files → перетягнути `index.html` і папку `src` разом → Commit changes.
