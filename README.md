<div align="center">

<img src="./assets/logo.svg" width="96" height="96" alt="Antigravity RU Logo" />

# Antigravity RU

**Оптический UI-набор, русификатор, 0-CDP телеметрия и Секрет-щит для Google Antigravity 2.0**

**🇷🇺 Русский** · [**🇬🇧 English (Visual & Security Suite)**](./README_EN.md)

7 светлых и тёмных тем · Живые фоны и Нейро-матрица · 30-дневная Heatmap (`0 CDP`) · Миникарта чата · Живое превью кода (`👁`) · Быстрые чипы и Черновик (`Alt+Shift+Q`) · Коды стиля (`AGY-STYLE`) · Секрет-щит и Шторка приватности (`Alt+Shift+H`)

<p>
  <a href="https://github.com/Lasckuer/antigravity-ru/releases"><img src="https://img.shields.io/github/v/release/Lasckuer/antigravity-ru?label=release&style=flat-square&color=38BDF8&labelColor=0F172A" alt="Release" /></a>
  <a href="https://github.com/Lasckuer/antigravity-ru/stargazers"><img src="https://img.shields.io/github/stars/Lasckuer/antigravity-ru?style=flat-square&color=FACC15&labelColor=0F172A" alt="GitHub Stars" /></a>
  <a href="https://github.com/Lasckuer/antigravity-ru/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/Lasckuer/antigravity-ru/ci.yml?style=flat-square&label=tests&labelColor=0F172A" alt="CI Tests" /></a>
  <a href="https://github.com/biTQ-m/awesome-antigravity-plugins#language-packs--rtl-layout"><img src="https://img.shields.io/badge/Awesome-Antigravity%20Plugins-818CF8?style=flat-square&labelColor=0F172A&logo=google&logoColor=white" alt="Mentioned in Awesome Antigravity Plugins" /></a>
  <img src="https://img.shields.io/badge/ports%20%7C%20telemetry-0%20%7C%200-22C55E?style=flat-square&labelColor=0F172A" alt="0 ports, 0 telemetry" />
  <img src="https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-64748B?style=flat-square&labelColor=0F172A" alt="Platforms" />
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-22C55E?style=flat-square&labelColor=0F172A" alt="MIT License" /></a>
</p>

[**Быстрый старт**](#-быстрый-старт-в-1-команду) · [**Обзор интерфейса**](#-визуальный-обзор-v200) · [**Темы**](#-7-тем-оформления) · [**Карта функций**](#-карта-возможностей) · [**Горячие клавиши**](#-горячие-клавиши) · [**Безопасность**](#-безопасность-и-сравнение-архитектуры) · [**Changelog**](./CHANGELOG.md) · [**Идеи и баги**](https://github.com/Lasckuer/antigravity-ru/issues)

<br />

<img src="./assets/demo-hero.webp" width="100%" alt="Демо Antigravity RU — Нейро-матрица с цифровым дождём, стеклянная 5-вкладочная панель RU/EN, Шторка приватности, Токенометр и Секрет-щит" />

<sub><i>Живой ролик записан напрямую из локального бандла проекта на вымышленных диалогах: <b>Нейро-матрица</b> в ритме ответа ИИ · <b>Жидкая призма</b> · мгновенный <b>RU ↔ EN</b> всей панели · <b>Шторка приватности (Alt+Shift+H)</b> · <b>Токенометр</b> и <b>Секрет-щит</b>.</i></sub>

</div>

<br />

| Словарь и перевод | Визуальный движок | Приватность и порты | Надёжность и откат |
| :---: | :---: | :---: | :---: |
| **9 593 ключа**<br><sub>UI + плагины + `Dev-RU` + `Alt+Shift+Click`</sub> | **7 тем · 6 фонов · 5 FX**<br><sub>Включая `Warm Paper`, `Frost Light` и `AGY-STYLE`</sub> | **0 портов · 0 сети**<br><sub>`0 CDP` · `0` демонов · `0 eval` в бандле</sub> | **Boot Fuse + SHA-256**<br><sub>Изоляция 24 модулей · откат к `app.asar.bak`</sub> |

---

> [!TIP]
> **Понравился проект?** Поставьте ⭐ **Star** репозиторию в правом верхнем углу — это помогает другим разработчикам найти проект и мотивирует выпускать новые обновления!  
> Есть вопрос, нашли баг или хотите предложить новую фичу? Напишите в [**GitHub Issues**](https://github.com/Lasckuer/antigravity-ru/issues) — с радостью отвечу и рассмотрю все идеи.

---

## 🚀 Что нового в `v2.0.0` (Visual & Power Suite 2.0)

- **🗺️ Миникарта длинного чата (Turn Minimap):** узкая вертикальная шкала справа с метками всех ходов (промпты, тяжёлые ответы, ошибки `⚠`, закладки `★`) и мгновенным прыжком по клику.
- **📊 30-дневная Heatmap активности (`0 CDP`):** календарь активности по дням, серия (streak), объём сэкономленных KV-кэшем токенов и спарклайн `tok/s` из локальных read-only `transcript.jsonl`.
- **👁️ Живое превью кода прямо в чате:** **SVG / HTML** в изолированном `<iframe sandbox="">` с CSP `default-src 'none'`, интерактивное дерево **JSON** и сортируемые таблицы **CSV**.
- **⚡ Быстрые чипы + Промпт-сниппеты и Черновик (`Alt+Shift+Q`):** 1-клик команды над полем ввода (`Продолжай`, `Прогони тесты`, `Объясни проще`, `Сделай коммит` + свои шаблоны) и автосохраняемый черновик.
- **☀️ Светлые темы (`Warm Paper`, `Frost Light`) + умная «Атмосфера по времени суток»:** светлый интерфейс днём, тёмный вечером и ночью с нативным `color-scheme`.
- **🎨 Shareable Style Codes (`AGY-STYLE:...`), Live Custom CSS и локальные шрифты:** делитесь оформлением одной строкой, пишите свой CSS (с блокировкой сетевых URL), выбирайте `Inter`/`Geist`/`JetBrains Mono` и скрывайте кнопку микрофона.
- **🛡️ Boot Fuse:** каждый из 24 модулей стартует в изолированном контуре — обновления Antigravity не сломают IDE.

---

## ⚡ Быстрый старт в 1 команду

> **Требования:** **Node.js 18+** и установленный **Google Antigravity**.  
> Установщик скачивает **только иммутабельный GitHub Release** (никогда не тянет сырую ветку `main`), проверяет **`SHA256SUMS.txt`** до запуска любого скрипта и устанавливает `@electron/asar` с `--ignore-scripts`.

**Windows (PowerShell):**
```powershell
irm https://github.com/Lasckuer/antigravity-ru/releases/latest/download/install.ps1 | iex
```

**macOS / Linux:**
```bash
curl -fsSL https://github.com/Lasckuer/antigravity-ru/releases/latest/download/install.sh | bash
```

> [!IMPORTANT]
> **Запускайте установщик сами в своём терминале — не просите встроенного ИИ-агента Antigravity перезапускать сам себя.**  
> Закрытие процесса `Antigravity.exe` из активного чата прервёт текущую сессию. Выполните команду в обычном PowerShell / Terminal, а дальнейшие обновления ставьте в 1 клик кнопкой **`↑ vX.Y.Z`** прямо в шапке панели настроек.

<details>
<summary><b>📌 Установка конкретной версии · 🛟 Восстановление после обновления IDE · 🗑️ Чистое удаление</b></summary>

- **Закрепить конкретный релиз:** `install.ps1 -Tag v2.0.0` (Windows) или `install.sh --tag v2.0.0` (macOS/Linux).
- **Обновление вручную в 1 команду:**
  - Windows: `node "$env:USERPROFILE\.antigravity-ru\update.cjs"`
  - macOS / Linux: `node ~/.antigravity-ru/update.cjs`
- **🛟 Пропал патч после официального обновления Antigravity?**  
  Ваши настройки, закладки, сниппеты, черновик, пользовательский словарь и коды стиля **никогда не удаляются** (они хранятся в нативном `app_storage.json`). На Windows патчер подключает тихий запуск к штатному ярлыку `Antigravity` в меню Пуск — достаточно перезапустить IDE через ярлык (или выполнить `node "$env:USERPROFILE\.antigravity-ru\patcher.cjs" --restart`).
- **🗑️ Полный заводской откат (удаляет патч и возвращает `app.asar.bak` и оригинальные ярлыки):**
  - Windows: `node "$env:USERPROFILE\.antigravity-ru\patcher.cjs" --unpatch`
  - macOS / Linux: `node ~/.antigravity-ru/patcher.cjs --unpatch`

</details>

---

## 🖼️ Визуальный обзор `v2.0.0`

*Все скриншоты ниже сняты напрямую с живого бандла `v2.0.0` (Retina `1.5×`, все диалоги вымышленные). Нажмите на любое изображение, чтобы открыть в полном размере.*

<table>
  <tr>
    <th width="50%">01 · Тёмный Suite 2.0: SVG-превью · 30-дн. Heatmap · Миникарта · Чипы</th>
    <th width="50%">02 · Светлая тема «Warm Paper» · Шрифты · AGY-STYLE · Свой CSS</th>
  </tr>
  <tr>
    <td>
      <img src="./assets/preview-v2-dark-suite.png" width="100%" alt="Antigravity RU v2.0.0 Dark Suite — живое SVG-превью в sandbox, 30-дневная Heatmap активности 0 CDP, миникарта чата и быстрые чипы" />
      <p><sub><b>Midnight Nebula + Призма-матрица:</b> встроенное <b>живое превью SVG/HTML/JSON/CSV</b> в sandbox, <b>30-дневная Heatmap</b> и экономия кэша из локального <code>transcript.jsonl</code> (<code>0 CDP</code>), <b>миникарта</b> справа, <b>луч активного чата</b> слева и <b>быстрые чипы</b> над полем ввода.</sub></p>
    </td>
    <td>
      <img src="./assets/preview-v2-warm-paper.png" width="100%" alt="Antigravity RU v2.0.0 Warm Paper — светлая бумажная тема, локальные шрифты Inter и JetBrains Mono, скрытие микрофона, код стиля AGY-STYLE и Live Custom CSS" />
      <p><sub><b>Warm Paper (<code>color-scheme: light</code>):</b> мягкая бумажная палитра с выверенным контрастом, выбор локальных шрифтов (<code>Inter</code> / <code>JetBrains Mono</code>), скрытие микрофона, перенос оформления строкой <b><code>AGY-STYLE:...</code></b> и <b>Live Custom CSS</b>.</sub></p>
    </td>
  </tr>
  <tr>
    <th>03 · Нейро-матрица · Шторка приватности · Щит опасных команд</th>
    <th>04 · 5-вкладочная стеклянная панель (мгновенный RU ↔ EN)</th>
  </tr>
  <tr>
    <td>
      <img src="./assets/preview-neural-matrix.png" width="100%" alt="Нейро-матрица с цифровым дождём, Шторкой приватности Alt+Shift+H и раскрытым Щитом опасных команд ИИ" />
      <p><sub>Цифровой дождь «Матрицы» во время ответа ИИ с зоной читаемости в центре, точечное размытие путей/IP/email через <code>CSS.highlights</code> (<code>127.0.0.1</code> остаётся видимым) и предупреждение на <code>rm -rf /</code> / <code>git push --force</code>.</sub></p>
    </td>
    <td>
      <img src="./assets/preview-ui-panel.png" width="100%" alt="Стеклянная 5-вкладочная панель настроек Antigravity RU — Midnight Nebula, Жидкая призма и Созвездия" />
      <p><sub>6 живых фонов (или свои PNG/GIF/MP4), 5 сцен атмосферы FX, 6 акцентов, автообновление <code>↑ vX.Y.Z</code> в 1 клик из шапки и мгновенное переключение всей панели и IDE на английский по <code>Alt+Shift+L</code>.</sub></p>
    </td>
  </tr>
  <tr>
    <th colspan="2">05 · Локальный Секрет-щит + Токенометр промпта и сжатие шумных логов (−70%)</th>
  </tr>
  <tr>
    <td colspan="2">
      <img src="./assets/preview-secret-guard.png" width="100%" alt="Секрет-щит Antigravity RU и Токенометр промпта с кнопкой сжатия шумных логов Сжать −70%" />
      <p><sub>Локальное обнаружение API-ключей, JWT, PEM и паролей БД до отправки в LLM с маскировкой в <code>[REDACTED]</code> в 1 клик + оценка токенов с учётом кириллицы и кнопка «Сжать −XX%» для длинных логов с ANSI-кодами.</sub></p>
    </td>
  </tr>
</table>

---

## 🎨 7 тем оформления

| Тема | Ключ | Тип | Основной фон | Поверхности | Для чего подходит |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **Стандарт** | `default` | Тёмная | `#0c0d10` | Родной UI | Оригинальная палитра Google Antigravity |
| **Obsidian Glass** | `obsidian-glass` | Тёмная | `#08090d` | `#11131b` | Строгое матовое стекло с высокой читаемостью |
| **Midnight Nebula** | `midnight-nebula` | Тёмная | `#070a15` | `#0f1426` | Глубокий ночной космос с неоновыми акцентами |
| **Emerald Dark** | `emerald-terminal` | Тёмная | `#060f0c` | `#0b1814` | Изумрудный терминальный стиль без бликов |
| **Warm Night** | `warm-night` | Тёмная | `#120f0c` | `#1c1713` | Тёплый янтарный вечерний режим (минимум синего) |
| **Warm Paper** ✨ | `warm-paper` | **Светлая** | `#f5f1e8` | `#ede6d8` | Тёплая «бумажная» дневная тема (`color-scheme: light`) |
| **Frost Light** ✨ | `frost-light` | **Светлая** | `#f2f5fa` | `#e7edf6` | Свежее светлое стекло для работы при дневном свете |

> Включите **«Атмосфера по времени суток»** во вкладке **Фон**, чтобы тема сама менялась по часам: *Утро (`Frost Light` + Циан) → День (`Warm Paper` + Синий) → Вечер (`Warm Night` + Янтарь) → Ночь (`Midnight Nebula` + Фиолетовый)*.

---

## 🧭 Карта возможностей

| Задача | Где включить / открыть | Хоткей / Граница данных |
| :--- | :--- | :--- |
| **Перевод интерфейса и Dev-русский** | Вкладка **Язык** · капсула `RU / EN` | `Alt+Shift+L` · 9 593 ключа, `0` сети, circuit breaker |
| **Точечный перевод любой фразы UI** | Вкладка **Язык** → *Перевод по клику* | `Alt+Shift+Click` · сохраняется между обновлениями |
| **Обратный `RU → EN` поиск в Настройках** | Вкладка **Язык** → *Обратный поиск* | `Tab` или 1 клик по чипу в поиске / Command Palette |
| **Темы, живые обои (PNG/GIF/MP4), Нейро-матрица** | Вкладка **Фон** | 6 процедурных сцен + локальные файлы, `0%` CPU при выкл. |
| **Атмосфера FX, Луч сайдбара, Призма ввода** | Вкладка **Эффекты** | Автопауза в фоне, `prefers-reduced-motion`, бейдж `(N)` |
| **Шрифты, ширина чата, `AGY-STYLE`, Custom CSS** | Вкладка **Вид** | Локальные шрифты, скрытие микрофона, блок сетевых `@import` |
| **Телеметрия (`tok/s`) + 30-дн. Heatmap** | Вкладка **Чат** → капсула снизу справа | Read-only IPC по `transcript.jsonl`, **`0` CDP-портов** |
| **Миникарта чата + Навигация по промптам** | Вкладка **Чат** → правый край чата | `Alt+↑` / `Alt+↓` · клик по меткам ходов, ошибок и закладок |
| **Живое превью кода (SVG / HTML / JSON / CSV)** | Вкладка **Чат** → кнопка `👁 Превью` | `<iframe sandbox="">` с `default-src 'none'` (`0` скриптов) |
| **Быстрые чипы + Сниппеты и Черновик** | Вкладка **Чат** → полоска над вводом | `Alt+Shift+Q` · автосохранение в `app_storage.json` |
| **Закладки (`🔖`) и Экспорт чата в `.md`** | Вкладка **Чат** · наведение на сообщение | `Alt+Shift+B` (закладки) · `Alt+Shift+M` (скачать `.md`) |
| **Секрет-щит · Щит команд · Шторка приватности** | Вкладка **Чат** | `Alt+Shift+H` (шторка `CSS.highlights`, `0` мутаций DOM) |

---

## ⌨️ Горячие клавиши

| Действие | Сочетание клавиш |
| :--- | :--- |
| Переключить язык **`RU` ↔ `EN`** (вся IDE + панель) | **`Alt+Shift+L`** или ЛКМ по капсуле `RU` |
| Открыть панель настроек | Клик по **`⚙`** или ПКМ по капсуле (`Esc` — закрыть) |
| Включить / выключить **Шторку приватности** | **`Alt+Shift+H`** |
| Открыть **Промпт-сниппеты и Черновик** | **`Alt+Shift+Q`** |
| Открыть **Закладки диалога (`🔖`)** | **`Alt+Shift+B`** |
| Экспортировать диалог в **Markdown (`.md`)** | **`Alt+Shift+M`** |
| Точечный перевод любой фразы UI «на лету» | **`Alt+Shift+Click`** |
| Переход к предыдущему / следующему промпту | **`Alt+↑`** / **`Alt+↓`** |
| Включить / выключить dev-сборщик непереведённых строк | **`Alt+Shift+U`** |

---

## 🖥️ Совместимость платформ

| Платформа / Цель | Статус | Подробности |
| :--- | :---: | :--- |
| **Windows 10 / 11** | ✅ **Проверено** | Полный цикл: 1-клик установка, тихая синхронизация ярлыка Пуск, обновление кнопкой `↑ vX.Y.Z` с автоперезапуском, чистый `--unpatch`. |
| **macOS (Apple Silicon & Intel)** | ✅ **Поддерживается** | Автопоиск `.app`, атомарная пересборка `app.asar`, ad-hoc `codesign`, `install.sh` с проверкой `SHA256SUMS.txt`. |
| **Linux** | ✅ **CI-проверено** | Автопоиск `/usr/share`, `/opt`, `~/.local`, `install.sh` + CI-прогон на `ubuntu-latest`. |
| **Google Antigravity `2.34–2.40+`** | ✅ **Актуально** | Словарь на 9 593 ключа, `plugin://`-фреймы, read-only `transcript.jsonl`, Boot Fuse защита от изменений DOM. |

---

## 🔒 Безопасность и сравнение архитектуры

Почему **Antigravity RU** принципиально отличается от большинства модов и расширений:

| Критерий безопасности | Обычные моды / CDP-тулкиты | **Antigravity RU (`v2.0.0`)** |
| :--- | :---: | :---: |
| **Открытые локальные порты (HTTP / CDP `9222`)** | ⚠️ Часто открывают локальный порт | ✅ **0 открытых портов** |
| **Фоновые демоны / резидентные процессы** | ⚠️ Постоянный фоновый сервер | ✅ **0 демонов** (работает только внутри окна IDE) |
| **Сетевые запросы из UI (`fetch` / `WebSocket`)** | ⚠️ Возможны | ✅ **0 сетевых вызовов** в `dist/ru-localization.js` (гейт в CI) |
| **Выполнение произвольного кода (`eval` / `Function`)** | ⚠️ Иногда встречается | ✅ **Запрещено** (проверяется автотестом + CSP `default-src 'none'` в превью) |
| **Внешние зависимости (`node_modules`)** | ⚠️ Десятки пакетов | ✅ **Ровно 1 пакет** — `@electron/asar` (`--ignore-scripts`) |
| **Проверка целостности и откат** | ⚠️ Не всегда | ✅ **`SHA256SUMS.txt`**, валидация V8 `vm.Script`, **Boot Fuse**, заводской `app.asar.bak` |

*(Единственный опциональный сетевой запрос — проверка номера последнего релиза на `api.github.com` из main-процесса Electron, полностью отключается тумблером в настройках.)*

---

<details>
<summary><b>🛠️ Ручная установка из исходников, все CLI-команды и структура проекта (24 модуля)</b></summary>

### Ручная установка
```bash
git clone https://github.com/Lasckuer/antigravity-ru.git
cd antigravity-ru
npm install
npm test
npm run patch:restart
```
> Для нестандартного пути установки укажите `AG_APP_DIR` (Windows/Linux) или `AG_APP_BUNDLE` (macOS).

### CLI-команды

| Команда | Описание |
| :--- | :--- |
| `npm run build` | Собрать `dist/ru-localization.js` из 24 модулей `src/*.js` (+ `src/custom-dict.json`) |
| `npm run lint` | Проверить словари и regex на дубли, пересечения и пустые значения |
| `npm test` | Полный прогон линтера, сборки, гейтов безопасности и всех 35 автотестов |
| `npm run status` | Показать путь к Antigravity, версию, статус бэкапа и актуальность патча |
| `npm run doctor` | Офлайн-диагностика установки, прав записи, бэкапа и бандла |
| `npm run patch:restart` | Закрыть Antigravity, применить патч и сразу перезапустить IDE |
| `npm run update` | Скачать проверенный GitHub Release (`SHA256SUMS.txt`), пропатчить и перезапустить |
| `npm run unpatch` | Полностью восстановить заводской `app.asar.bak` и оригинальные ярлыки |

### Архитектура модулей (`src/`)
```text
antigravity-ru/
├── assets/               # Логотип, демо-ролик, Retina-скриншоты v2.0.0 и Social Preview
├── src/
│   ├── settings.js       # 3-уровневое хранилище, Dev-русский, AGY-STYLE коды и Custom CSS
│   ├── core.js           # Ядро перевода, Object.create(null), кэш regex
│   ├── dict-ui.js        # Словарь интерфейса Antigravity (5 570 ключей)
│   ├── dict-plugins.js   # Словарь плагинов и навыков (4 023 ключа)
│   ├── step-engine.js    # Русские склонения, расписания и грамматика шагов агента
│   ├── regex-rules.js    # Динамические regex-правила перевода
│   ├── dom-engine.js     # DOM-движок, MutationObserver, ping-pong circuit breaker
│   ├── zen-ui.js         # Ширина/шрифт чата, локальные шрифты, скрытие микрофона, фолдинг кода
│   ├── visual-fx.js      # 7 тем (вкл. светлые), Wallpaper Mode, Ambient FX, Custom CSS
│   ├── secret-guard.js   # Секрет-щит: детектор и 1-клик маскировка ключей/паролей
│   ├── neural-pulse.js   # Живой фон «Нейро-матрица» и нативный детектор активности ИИ
│   ├── prompt-meter.js   # Токенометр промпта и локальное сжатие шумных логов/ANSI
│   ├── privacy-shield.js # Шторка приватности (CSS.highlights) и Щит опасных команд ИИ
│   ├── sidebar-pulse.js  # Луч активных чатов в сайдбаре и счётчик (N) в панели задач
│   ├── chat-tools.js     # Локальные закладки (🔖) и экспорт диалога в Markdown (.md)
│   ├── ru-search.js      # Обратный RU → EN поиск в Настройках и Command Palette
│   ├── live-translate.js # Точечный редактор перевода по Alt+Shift+Click
│   ├── session-stats.js  # Реальная телеметрия (tok/s, спарклайн) + 30-дн. Heatmap (0 CDP)
│   ├── turn-minimap.js   # Интерактивная вертикальная миникарта длинного чата
│   ├── code-preview.js   # Живое превью кода: SVG/HTML (sandbox CSP), JSON-дерево, CSV-таблица
│   ├── quick-chips.js    # Быстрые чипы над вводом + Промпт-сниппеты и Черновик (Alt+Shift+Q)
│   ├── ui-switcher.js    # 5-вкладочная стеклянная панель (RU ↔ EN) и апдейтер в 1 клик
│   ├── dev-collector.js  # Опциональный dev-сборщик непереведённых фраз (выкл. по умолчанию)
│   └── boot.js           # Boot Fuse — изолированный отказоустойчивый запуск всех модулей
├── build.cjs · lint-dict.cjs · patcher.cjs · launch.cjs · update.cjs · test.cjs
└── install.ps1 · install.sh · launch.vbs
```

</details>

---

## 💬 Поддержка, вопросы и благодарности

- ⭐ **Если Antigravity RU сделал вашу работу приятнее — поставьте звёздочку проекту!**
- 💡 **Есть идея новой фичи, темы или нашли баг?** Открывайте [GitHub Issue](https://github.com/Lasckuer/antigravity-ru/issues/new) — все предложения читаются и попадают в релизы.
- 🌟 Проект включён в каталог сообщества [**Awesome Antigravity Plugins**](https://github.com/biTQ-m/awesome-antigravity-plugins#language-packs--rtl-layout).
- 🙏 Базовая основа словаря переводов первоначально адаптирована из [**antigravity-features-v2**](https://github.com/WiseYaroslav28/antigravity-features-v2) автора [**WiseYaroslav28**](https://github.com/WiseYaroslav28) (MIT); патчер, визуальный движок, 0-CDP телеметрия и набор безопасности написаны с нуля.
- ⚖️ *Независимый open-source проект (MIT), не аффилирован с Google LLC. Упоминания Google и Antigravity используются исключительно для обозначения совместимости.*
- 📄 История релизов: [**CHANGELOG.md**](./CHANGELOG.md) · Лицензия: [**MIT**](./LICENSE)
