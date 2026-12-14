<div align="center">

<img src="./assets/logo.svg" width="96" height="96" alt="Antigravity RU Logo" />

# Antigravity RU

**Локальный русификатор, живые оптические фоны, темы и Секрет-щит для Google Antigravity 2.0**

Нейро-матрица · 7 тем (вкл. Warm Paper & Frost Light) · Миникарта чата · 30-дневная Heatmap (`0 CDP`) · Живое превью кода (`👁`) · Быстрые чипы и Черновик (`Alt+Shift+Q`) · Коды стиля (`AGY-STYLE`) · Секрет-щит

**🇷🇺 Русский** · [**🇬🇧 English (Visual & Security Suite)**](./README_EN.md)

[**Быстрый старт**](#-быстрый-старт-в-1-команду) · [**Возможности**](#-все-возможности) · [**Горячие клавиши**](#-горячие-клавиши) · [**Безопасность**](#-принципы-безопасности) · [**Changelog**](./CHANGELOG.md) · [**Идеи и вопросы**](https://github.com/Lasckuer/antigravity-ru/issues)

[![GitHub Stars](https://img.shields.io/github/stars/Lasckuer/antigravity-ru?style=flat-square&logo=github&color=eab308)](https://github.com/Lasckuer/antigravity-ru/stargazers)
[![Mentioned in Awesome Antigravity Plugins](https://img.shields.io/badge/Awesome-Antigravity%20Plugins-6366f1?style=flat-square&logo=google&logoColor=white)](https://github.com/biTQ-m/awesome-antigravity-plugins)
[![Release](https://img.shields.io/github/v/release/Lasckuer/antigravity-ru?style=flat-square&color=1a73e8)](https://github.com/Lasckuer/antigravity-ru/releases)
[![CI](https://img.shields.io/github/actions/workflow/status/Lasckuer/antigravity-ru/ci.yml?style=flat-square&label=tests)](https://github.com/Lasckuer/antigravity-ru/actions/workflows/ci.yml)
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-1e293b?style=flat-square)](#-быстрый-старт-в-1-команду)
[![Zero Telemetry](https://img.shields.io/badge/telemetry-0%20%7C%20ports%200-16a34a?style=flat-square)](#-принципы-безопасности)
[![License: MIT](https://img.shields.io/badge/license-MIT-green?style=flat-square)](./LICENSE)

<br />

<img src="./assets/demo-hero.webp" width="100%" alt="Демо Antigravity RU v1.7.5 — Нейро-матрица с цифровым дождём, 5-вкладочная стеклянная панель RU/EN, Шторка приватности, Токенометр и Секрет-щит" />

<sub><i>Живой ролик записан напрямую из бандла Antigravity RU v1.7.5: <b>Нейро-матрица</b> (дождь в ритме ответа ИИ) + <b>Щит команд</b> · <b>Жидкая призма</b> и 5 тем · мгновенный <b>RU ↔ EN</b> · <b>Шторка приватности (Alt+Shift+H)</b> · <b>Токенометр</b> и <b>Секрет-щит</b>.</i></sub>

</div>

---

## 🔥 Почему Antigravity RU

| 🧑‍💻 Пресет «Dev-русский» | 🛡 Секрет-щит (Secret Guard) | 🔒 Параноидальная безопасность |
| :--- | :--- | :--- |
| Переводит интерфейс и меню на живой русский, но **оставляет привычные термины** (`Commit`, `Push`, `Branch`, `Diff`, `Workspace`, `Terminal`, `MCP`, `Prompt`) на английском. | Локально сканирует промпт при вводе и вставке на ключи и пароли (`AIza*`, `ghp_*`, `sk-*`, `AKIA*`, `JWT`, `PEM`, `postgres://user:pass@`) и маскирует в **`[REDACTED]` в 1 клик до отправки в LLM**. | **0 сетевых запросов** внутри IDE, **0 открытых портов** и демонов, **0 `eval`**. Единственная зависимость — `@electron/asar`, проверка `SHA256SUMS.txt` до запуска, валидация `vm.Script` и чистый откат. |

<table>
  <tr>
    <th width="50%">⚡ Нейро-матрица · Шторка приватности · Щит команд</th>
    <th width="50%">🎨 5-вкладочная стеклянная панель (RU ↔ EN)</th>
  </tr>
  <tr>
    <td>
      <img src="./assets/preview-neural-matrix.png" width="100%" alt="Нейро-матрица с цифровым дождём, Шторкой приватности Alt+Shift+H и раскрытым Щитом опасных команд ИИ" />
      <p><sub>Цифровой дождь «Матрицы» во время ответа ИИ с маской читаемости текста, точечное размытие путей/IP/email (<code>127.0.0.1</code> остаётся видимым) и предупреждение на <code>rm -rf /</code> / <code>git push --force</code>.</sub></p>
    </td>
    <td>
      <img src="./assets/preview-ui-panel.png" width="100%" alt="Стеклянная 5-вкладочная панель настроек Antigravity RU — Midnight Nebula, Жидкая призма и Созвездия" />
      <p><sub>5 тем оформления, 6 акцентов, живые фоны (или свои фото/GIF/MP4), атмосфера FX, автообновление в 1 клик из шапки и мгновенный переход всей панели на <code>EN</code>.</sub></p>
    </td>
  </tr>
  <tr>
    <th colspan="2">🛡 Секрет-щит + Токенометр промпта и сжатие логов (−70%)</th>
  </tr>
  <tr>
    <td colspan="2">
      <img src="./assets/preview-secret-guard.png" width="100%" alt="Секрет-щит Antigravity RU и Токенометр промпта с кнопкой сжатия шумных логов Сжать −70%" />
    </td>
  </tr>
</table>

---

## ⚡ Быстрый старт в 1 команду

> **Требования:** **Node.js 18+** и установленный **Google Antigravity**.  
> Установщик скачивает только иммутабельный **GitHub Release** (никогда не тянет сырую ветку `main`), проверяет контрольные суммы **`SHA256SUMS.txt`** до запуска любого скрипта и ставит `@electron/asar` с `--ignore-scripts`.

**Windows (PowerShell):**
```powershell
irm https://github.com/Lasckuer/antigravity-ru/releases/latest/download/install.ps1 | iex
```

**macOS / Linux:**
```bash
curl -fsSL https://github.com/Lasckuer/antigravity-ru/releases/latest/download/install.sh | bash
```

*(Можно указать конкретную версию: `install.ps1 -Tag v2.0.0` или `install.sh --tag v2.0.0`. На Windows патчер автоматически подключает тихий запуск к существующему ярлыку `Antigravity` в меню Пуск без создания лишних иконок на рабочем столе.)*

> [!TIP]
> **Понравился проект?** Поставьте ⭐ **Star** репозиторию в правом верхнем углу — это лучшая поддержка и мотивация выпускать новые обновления!  
> Есть вопрос, нашли баг или есть идея для нового функционала? Напишите в [**GitHub Issues**](https://github.com/Lasckuer/antigravity-ru/issues) — с радостью отвечу и рассмотрю предложения.

---

## ✨ Все возможности

- **Полная локализация UI и нативных меню** — 9 590+ переведённых строк интерфейса и плагинов, динамические regex-правила с русскими склонениями, перевод `plugin://`-фреймов, контекстных меню и диалогов Electron, **обратный `RU → EN` поиск** в Настройках и Command Palette и **точечный перевод «на лету» по `Alt+Shift+Click`** с сохранением между обновлениями.
- **Закалённый DOM-движок** — встроенный **ping-pong circuit breaker** (`WeakMap`) не даёт переводчику «бороться» с React, а **auto-yield** обеспечивает совместимость со сторонними модами.
- **Удобная 5-вкладочная стеклянная панель настроек** — ЛКМ по капсуле `RU` / `EN` (или **`Alt+Shift+L`**) мгновенно переключает язык, а клик по `⚙` (или ПКМ) открывает панель с вкладками **«Язык» · «Фон» · «Эффекты» · «Вид» · «Чат»**, отображением версии, **экспортом/импортом JSON** и сбросом в 1 клик.
- **Темы, живые обои (Wallpaper Mode) и оптические эффекты (100% локально, 0% CPU в выключенном состоянии):**
  - **7 тем** (`Стандарт`, `Obsidian Glass`, `Midnight Nebula`, `Emerald Dark`, `Warm Night`, **`Warm Paper`**, **`Frost Light`** с нативным `color-scheme`), **6 акцентных цветов**, **«Атмосфера по времени суток»** (светлая днём, тёмная вечером/ночью), **Shareable Style Codes (`AGY-STYLE:...`)** и **Live Custom CSS**;
  - **Живые фоны:** **Нейро-матрица** (оптическая матрица в ритме работы ИИ с цифровым дождём «Матрицы» во время ответа и маской читаемости текста), **Призма-матрица** (интерактивные микро-глифы с волнами при клике), **Жидкая призма**, **Космос 4K**, **Кибер-горизонт** и **свои локальные фото / GIF / MP4** с настройкой яркости и размытия;
  - **Живая атмосфера и микро-эффекты:** **Светлячки**, **Невесомость**, **Созвездия**, **Лепестки**, **Аврора**, **живой луч активных чатов в сайдбаре + счётчик `(N)` в панели задач**, бегущая **Призма поля ввода**, **Сияние курсора** и **Искры при печати** (автопауза при сворачивании окна и поддержка `prefers-reduced-motion`).
- **Защита, телеметрия и продуктивность чата (100% локально, 0 CDP-портов):**
  - **Реальная телеметрия сессии + 30-дневная Heatmap активности (0 CDP)** — read-only чтение локальных `transcript.jsonl` через изолированный IPC: показывает скорость (`tok/s`) со спарклайном, время ответа, % кэша, контекст, GitHub-календарь активности за 30 дней, серию дней (streak) и экономию токенов на кэше;
  - **Миникарта длинного чата (Turn Minimap)** — узкая вертикальная шкала справа с метками промптов, ответов, ошибок и закладок + мгновенный прыжок по клику;
  - **Живое превью кода (`👁 Превью`)** — SVG/HTML в изолированном `<iframe sandbox="">` с CSP `default-src 'none'`, сворачиваемое дерево JSON и сортируемые таблицы CSV прямо в чате;
  - **Быстрые чипы-действия + Промпт-сниппеты и Черновик (`Alt+Shift+Q`)** — 1-клик команды над полем ввода (`Продолжай`, `Прогони тесты`, `Объясни проще`, `Сделай коммит` + свои шаблоны) и локальный автосохраняемый черновик;
  - **Локальные закладки сообщений (`🔖`, `Alt+Shift+B`) и экспорт в Markdown (`.md`, `Alt+Shift+M`)** — закрепляй важные ответы с переходом в 1 клик и сохраняй или копируй весь диалог с чистыми блоками кода;
  - **Токенометр промпта + сжатие логов в 1 клик** — оценивает вес промпта в токенах с учётом кириллицы и кода прямо над полем ввода, а при вставке шумных логов предлагает кнопку **«Сжать −XX%»** (убирает ANSI-коды и схлопывает повторы `[×N]`);
  - **Шторка приватности (`Alt+Shift+H`)** — точечно размывает имена пользователей в путях, email, IP-адреса (кроме `127.0.0.1`), значения `.env` и токены через нативный `CSS.highlights` без изменения DOM React — идеально для созвонов и скриншотов;
  - **Щит опасных команд ИИ** — подсвечивает рискованные команды (`rm -rf /`, `curl | bash`, `DROP TABLE`, `git push --force`, `chmod 777`, Bidi Unicode) в блоках кода агента до их запуска.
- **Workbench UX & Zen UI (чистый DOM/CSS, 0 нагрузки в простое):**
  - **Навигация по промптам (`Alt+↑` / `Alt+↓`)** с плавным переходом и подсветкой сообщения;
  - **Сворачивание длинных блоков кода** (от 48 строк) с липкой кнопкой без автообрезания;
  - **Ширина чата** (`Авто` / `Широкий` / `Во всю`), **масштаб шрифта чата** (`90%`–`120%`), **свои локальные шрифты UI и кода** (`Inter`, `Geist`, `JetBrains Mono`, `Fira Code` и др.), тумблер **лигатур**, **скрытие кнопки микрофона** и промо-баннера Upgrade (квоты остаются видимыми).
- **Пользовательский словарь (`src/custom-dict.json`)** — добавь свои переводы поверх стандартных словарей; файл сохраняется при обновлениях.
- **Автообновление и безопасный откат** — умный запуск проверяет обновления по `SHA256SUMS.txt` (не чаще раза в 30 мин, отключается через `--no-update` / `AG_NO_AUTO_UPDATE=1`) и сам перенакатывает патч после обновлений Antigravity; `npm run unpatch` полностью возвращает заводской `app.asar.bak` и оригинальные ярлыки.

---

## ⌨️ Горячие клавиши

| Действие | Управление |
| :--- | :--- |
| Переключить язык **`RU` ↔ `EN`** | **`Alt+Shift+L`** или ЛКМ по капсуле `RU` |
| Открыть панель настроек | Клик по **`⚙`** или ПКМ по капсуле `RU` (`Esc` — закрыть) |
| Переход к предыдущему / следующему промпту | **`Alt+↑`** / **`Alt+↓`** |
| Включить / выключить **Шторку приватности** | **`Alt+Shift+H`** |
| Открыть **Закладки диалога (`🔖`)** | **`Alt+Shift+B`** |
| Открыть **Промпт-сниппеты и Черновик** | **`Alt+Shift+Q`** |
| Экспортировать текущий диалог в **Markdown (`.md`)** | **`Alt+Shift+M`** |
| Точечный перевод любой фразы UI «на лету» | **`Alt+Shift+Click`** |
| Включить / выключить dev-сборщик строк | **`Alt+Shift+U`** |

---

## 🔒 Принципы безопасности

- ❌ **Нет** локального HTTP-сервера, фоновых демонов, CDP-портов и открытых сокетов (`127.0.0.1:*`)
- ❌ **Нет** телеметрии, `fetch`/`WebSocket` и `eval` / `new Function` внутри UI-бандла (`dist/ru-localization.js`) — проверяется автотестом в CI; опциональная проверка новых релизов обращается только к `api.github.com` (отключается тумблером в настройках)
- ✅ Единственная зависимость — [`@electron/asar`](https://www.npmjs.com/package/@electron/asar)
- ✅ Атомарная замена `app.asar` с сохранением `app.asar.unpacked`, проверка синтаксиса через V8 `vm.Script` до упаковки и верификация `SHA256SUMS.txt` при установке/обновлении

---

<details>
<summary><b>🛠 Ручная установка, все CLI-команды и структура проекта</b></summary>

### Ручная установка из репозитория

```bash
git clone https://github.com/Lasckuer/antigravity-ru.git
cd antigravity-ru
npm install
npm test
npm run patch:restart
```

> Если Antigravity установлен в нестандартную папку, укажи переменную окружения `AG_APP_DIR` (Windows/Linux) или `AG_APP_BUNDLE` (macOS).

### Все команды

| Команда | Описание |
| :--- | :--- |
| `npm run build` | Собрать `dist/ru-localization.js` из `src/*.js` (+ опционально `src/custom-dict.json`) |
| `npm run lint` | Проверить словари и regex-правила на дубли, пересечения и пустые значения |
| `npm run lint:fix` | Автоматически очистить найденные дубли |
| `npm test` | Полный прогон линтера, сборки, гейтов безопасности и всех автотестов |
| `npm run status` | Показать путь к Antigravity, версию, статус бэкапа и актуальность патча |
| `npm run doctor` | Провести офлайн-диагностику установки, прав записи, бэкапа и бандла |
| `npm run patch` | Собрать и применить русификацию к `resources/app.asar` (код `2`, если IDE открыта) |
| `npm run patch:restart` | Закрыть Antigravity (включая трей), применить патч и сразу перезапустить IDE |
| `npm run patch:ensure` | Быстро проверить актуальность патча и обновить только при необходимости |
| `npm run patch:build-only` | Только собрать `dist/app.asar.patched` без записи в IDE |
| `npm run launch` | Проверить новый релиз (с `SHA256SUMS.txt`), обновить патч и запустить Antigravity |
| `npm run update` | Скачать последний релиз с проверкой `SHA256SUMS.txt`, закрыть IDE, пропатчить и перезапустить |
| `npm run update:check` | Только проверить, вышла ли новая версия на GitHub Releases |
| `npm run unpatch` | Восстановить заводской `app.asar.bak` и оригинальные ярлыки |

### Структура проекта

```text
antigravity-ru/
├── assets/               # Логотип (logo.svg), демо-ролик (demo-hero.webp), скриншоты и Social Preview
├── src/
│   ├── settings.js       # 3-уровневое хранилище настроек, JSON экспорт/импорт и Dev-русский
│   ├── core.js           # Ядро перевода, защита прототипа (Object.create(null)), кэш regex
│   ├── dict-ui.js        # Словарь интерфейса Antigravity (5 570 ключей)
│   ├── dict-plugins.js   # Словарь плагинов и навыков (4 023 ключа)
│   ├── step-engine.js    # Русские склонения, расписания и грамматика шагов агента
│   ├── regex-rules.js    # Динамические regex-правила перевода
│   ├── dom-engine.js     # DOM-переводчик, MutationObserver, ping-pong circuit breaker
│   ├── zen-ui.js         # Чистый CSS/DOM: ширина/шрифт чата, сворачивание кода, Alt+↑/↓
│   ├── visual-fx.js      # Темы, Wallpaper Mode, Призма-матрица, Ambient FX, аура ввода и искры
│   ├── secret-guard.js   # Секрет-щит: детектор и маскировка ключей/токенов в промпте
│   ├── neural-pulse.js   # Живой фон «Нейро-матрица» и нативный детектор активности агента
│   ├── prompt-meter.js   # Токенометр промпта и локальное сжатие шумных логов/ANSI
│   ├── privacy-shield.js # Шторка приватности (CSS.highlights, Alt+Shift+H) и Щит команд ИИ
│   ├── sidebar-pulse.js  # Луч активных чатов в сайдбаре и счётчик (N) в панели задач
│   ├── chat-tools.js     # Локальные закладки сообщений (🔖) и экспорт диалога в Markdown (.md)
│   ├── ru-search.js      # Обратный RU→EN поиск в Настройках и Command Palette
│   ├── live-translate.js # Точечный редактор перевода по Alt+Shift+Click
│   ├── session-stats.js  # Реальная телеметрия сессии (tok/s, кэш, время) без CDP-порта
│   ├── ui-switcher.js    # Капсула RU/EN, 5-вкладочная стеклянная панель настроек и хоткеи
│   ├── dev-collector.js  # Опциональный сборщик новых строк (Alt+Shift+U)
│   └── boot.js           # Точка входа
├── build.cjs             # Zero-dep сборщик dist/ru-localization.js
├── lint-dict.cjs         # Линтер и дедупликатор словарей/регулярок
├── patcher.cjs           # Безопасный патчер, диагностика --doctor и откат app.asar
├── launch.cjs            # Умный лаунчер IDE с кэшированной автопроверкой релизов и патча
├── launch.vbs            # Тихий запуск launch.cjs на Windows (с фоллбэком на Antigravity.exe)
├── update.cjs            # Верифицированный апдейтер по GitHub Releases + SHA256SUMS.txt
├── install.ps1           # Установщик для Windows (pure ASCII, SHA256SUMS.txt, автоперезапуск)
├── install.sh            # Установщик для macOS/Linux (SHA256SUMS.txt, автоперезапуск)
├── test.cjs              # Автотесты и CI-гейты безопасности/версий
└── CHANGELOG.md          # История релизов (SemVer)
```

</details>

<details>
<summary><b>🇬🇧 English Version (Themes, Live Wallpapers &amp; Security Suite)</b></summary>

Looking for the **live optical wallpapers, dark glass themes, ambient FX, Secret Guard, and Privacy Curtain** while keeping Antigravity in **English**?  
Read the dedicated English guide: [**README_EN.md**](./README_EN.md) (press **`Alt+Shift+L`** once after installing to keep the native English UI).

</details>

---

## 💬 Вопросы, идеи и поддержка проекта

Если **Antigravity RU** сделал работу удобнее — **поставьте ⭐ звезду репозиторию**! Это помогает проекту развиваться и делает его заметнее для других пользователей Antigravity.

- 💡 **Предложить новый функционал** или обсудить идею — [создать запрос в Issues](https://github.com/Lasckuer/antigravity-ru/issues/new)
- ❓ **Задать вопрос или сообщить о баге** — [открыть GitHub Issues](https://github.com/Lasckuer/antigravity-ru/issues)

---

## 🙏 Благодарности и лицензия

Основа русской локализации взята из открытого проекта [**antigravity-features-v2**](https://github.com/WiseYaroslav28/antigravity-features-v2) автора [**WiseYaroslav28**](https://github.com/WiseYaroslav28) (лицензия **MIT**): словари очищены от дублей и пересечений, DOM-движок ускорен и защищён от гонок с React, а патчер переписан с нуля без открытых портов и сторонних хуков.

- Включён в каталог [**Awesome Antigravity Plugins**](https://github.com/biTQ-m/awesome-antigravity-plugins#language-packs--rtl-layout) (раздел *Language Packs & RTL Layout*)
- История изменений: [CHANGELOG.md](./CHANGELOG.md) (**SemVer**)
- Лицензия: **MIT** — [LICENSE](./LICENSE)
