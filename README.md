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

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/hero-dark.webp" />
  <source media="(prefers-color-scheme: light)" srcset="./assets/hero-light.webp" />
  <img src="./assets/hero-dark.webp" width="100%" alt="Демо Antigravity RU v2.0.0 — 3D-презентация (12 сек, Dark & Light): Эфир-горизонт, Warm Paper, Frost Light, Нейро-матрица, Жидкая призма, Шторка приватности, Секрет-щит и 30-дн. Heatmap" />
</picture>

<sub><i>Адаптивное 3D-превью (подстраивается под тёмную и светлую тему GitHub · 12 сек · 20 fps): <b>Эфир-горизонт (Dark &amp; Light)</b> · <b>Warm Paper</b> · <b>Frost Light</b> · <b>Нейро-матрица</b> · <b>Жидкая призма</b> · <b>Шторка приватности</b> · <b>Секрет-щит</b> · <b>30-дн. Heatmap (0 CDP)</b>.</i></sub>

</div>

<br />

| Словарь и перевод | Визуальный движок | Приватность и порты | Надёжность и откат |
| :---: | :---: | :---: | :---: |
| **9 593 ключа**<br><sub>UI + плагины + `Dev-RU` + `Alt+Shift+Click`</sub> | **7 тем · 7 фонов · 5 FX**<br><sub>Включая `Эфир-горизонт`, `Warm Paper`, `Frost Light`</sub> | **0 портов · 0 сети**<br><sub>`0 CDP` · `0` демонов · `0 eval` в бандле</sub> | **Boot Fuse + SHA-256**<br><sub>Изоляция 24 модулей · откат к `app.asar.bak`</sub> |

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

*Все превью ниже собраны на 3D-студийной сцене из реальных **`2560×1440`** кадров Google Antigravity 2.0. Нажмите на любое изображение, чтобы открыть в полном размере.*

<table>
  <tr>
    <th width="50%">01 · Эфир-горизонт (Aether Cipher · Dark) — шифр и плазменное сияние</th>
    <th width="50%">02 · Эфир-горизонт (Aether Cipher · Light) — светлый эфирный горизонт</th>
  </tr>
  <tr>
    <td>
      <img src="./assets/preview-aether-dark.png" width="100%" alt="Antigravity RU v2.0.0 2560x1440 — живой фон Эфир-горизонт (Aether Cipher) в тёмной теме с шифр-матрицей и 3D-волной сияния" />
      <p><sub><b>Эфир-горизонт (Dark · <code>2560×1440</code>):</b> живой процедурный Canvas2D-фон с тонкой горизонтальной шифр-текстурой, чистой центральной зоной, объёмным неоновым горизонтом и 3D-сеткой микроточек.</sub></p>
    </td>
    <td>
      <img src="./assets/preview-aether-light.png" width="100%" alt="Antigravity RU v2.0.0 2560x1440 — живой фон Эфир-горизонт (Aether Cipher) в светлой теме Frost Light" />
      <p><sub><b>Эфир-горизонт (Light · <code>2560×1440</code>):</b> нативная светлая адаптация без инверсии — воздушный белый холст, едва заметный шифр по краям и мягкое небесно-лавандовое свечение снизу.</sub></p>
    </td>
  </tr>
  <tr>
    <th width="50%">03 · Нейро-матрица · 7 тем · 7 живых фонов · Prism-аура</th>
    <th width="50%">04 · Реальная телеметрия + 30-дневная Heatmap (0 CDP)</th>
  </tr>
  <tr>
    <td>
      <img src="./assets/preview-ui-panel-3d.png" width="100%" alt="Antigravity RU v2.0.0 2560x1440 — Нейро-матрица, вкладка Фон, 7 тем оформления, 7 живых обоев и Prism-аура" />
      <p><sub><b>Вкладка «Фон» (<code>2560×1440</code>):</b> Нейро-матрица, Эфир-горизонт, 7 тем оформления (включая <code>Warm Paper</code> и <code>Frost Light</code>), 6 акцентов и бегущая Prism-аура вокруг поля ввода.</sub></p>
    </td>
    <td>
      <img src="./assets/preview-v2-dark-suite-3d.png" width="100%" alt="Antigravity RU v2.0.0 2560x1440 — реальная 30-дневная Heatmap активности и экономия KV-кэша без CDP-портов" />
      <p><sub><b>Телеметрия и 30-дн. Heatmap (<code>0 CDP</code>):</b> read-only аналитика из локального <code>transcript.jsonl</code> — календарь активности, серия дней, объём сэкономленных KV-кэшем токенов и средний кэш-хит.</sub></p>
    </td>
  </tr>
  <tr>
    <th>05 · Светлая тема «Warm Paper» (весь интерфейс)</th>
    <th>06 · Светлая тема «Frost Light» (весь интерфейс)</th>
  </tr>
  <tr>
    <td>
      <img src="./assets/preview-v2-warm-paper-3d.png" width="100%" alt="Antigravity RU v2.0.0 2560x1440 — полная светлая тема Warm Paper для всего интерфейса Antigravity" />
      <p><sub><b>Warm Paper (<code>#f4efe4</code>):</b> тёплая бумажная дневная тема преобразует весь интерфейс Antigravity 2.0, сайдбар, поле ввода, виджеты и живые фоны (сохраняя настоящие цвета картинок и видео).</sub></p>
    </td>
    <td>
      <img src="./assets/preview-v2-frost-light.png" width="100%" alt="Antigravity RU v2.0.0 2560x1440 — полная светлая тема Frost Light для всего интерфейса Antigravity" />
      <p><sub><b>Frost Light (<code>#edf2f8</code>):</b> прохладное матовое стекло для работы днём с нативным <code>color-scheme: light</code>, высоким контрастом (WCAG) и адаптацией эффектов.</sub></p>
    </td>
  </tr>
  <tr>
    <th>07 · Жидкая призма (Liquid Prism) — шёлковый неон</th>
    <th>08 · Кибер-горизонт (Synth Grid) — неоновая сетка</th>
  </tr>
  <tr>
    <td>
      <img src="./assets/preview-liquid-prism.png" width="100%" alt="Antigravity RU v2.0.0 2560x1440 — живой процедурный фон Жидкая призма (Liquid Prism)" />
      <p><sub><b>Жидкая призма:</b> плавные шёлковые световые волны с подстройкой под выбранный акцентный цвет и автоматической паузой при сворачивании окна (<code>0% CPU</code> в фоне).</sub></p>
    </td>
    <td>
      <img src="./assets/preview-synth-grid.png" width="100%" alt="Antigravity RU v2.0.0 2560x1440 — живой процедурный фон Кибер-горизонт (Synth Grid)" />
      <p><sub><b>Кибер-горизонт:</b> ретровейв-горизонт, звёздное небо и перспективная сетка — полностью процедурный рендер без единого внешнего файла и сетевого запроса.</sub></p>
    </td>
  </tr>
  <tr>
    <th>09 · Шторка приватности (<code>Alt+Shift+H</code>) · Щит опасных команд</th>
    <th>10 · Секрет-щит + Токенометр и сжатие логов (−82%)</th>
  </tr>
  <tr>
    <td>
      <img src="./assets/preview-neural-matrix-3d.png" width="100%" alt="Antigravity RU v2.0.0 2560x1440 — Нейро-матрица, Шторка приватности Alt+Shift+H и Щит опасных команд ИИ" />
      <p><sub><b>Шторка приватности &amp; Щит команд:</b> точечное размытие путей, IP и email через <code>CSS.highlights</code> (<code>127.0.0.1</code> остаётся видимым) + локальная подсветка опасных shell/Git-команд.</sub></p>
    </td>
    <td>
      <img src="./assets/preview-secret-guard-3d.png" width="100%" alt="Antigravity RU v2.0.0 2560x1440 — Секрет-щит и Токенометр промпта с кнопкой сжатия логов Сжать −82%" />
      <p><sub><b>Секрет-щит &amp; Токенометр:</b> перехват API-ключей, JWT и паролей БД до отправки с маскировкой в <code>[REDACTED]</code> в 1 клик + оценка токенов и сжатие шумных логов с ANSI.</sub></p>
    </td>
  </tr>
  <tr>
    <th>11 · Вкладка «Вид»: шрифты · <code>AGY-STYLE</code> · Live CSS</th>
    <th>12 · Мгновенный английский режим (<code>Alt+Shift+L</code>)</th>
  </tr>
  <tr>
    <td>
      <img src="./assets/preview-v2-view.png" width="100%" alt="Antigravity RU v2.0.0 2560x1440 — вкладка Вид: ширина чата, локальные шрифты UI/кода, скрытие микрофона, AGY-STYLE и Свой CSS" />
      <p><sub><b>Вкладка «Вид»:</b> ширина и масштаб чата, выбор локальных шрифтов (<code>Inter</code>, <code>JetBrains Mono</code>), скрытие микрофона, экспорт/импорт оформления строкой <b><code>AGY-STYLE:...</code></b> и <b>Live Custom CSS</b>.</sub></p>
    </td>
    <td>
      <img src="./assets/preview-ui-panel-en-3d.png" width="100%" alt="Antigravity RU v2.0.0 2560x1440 — мгновенное переключение всего интерфейса и панели настроек на английский язык" />
      <p><sub><b>100% двуязычный интерфейс:</b> одно нажатие <code>Alt+Shift+L</code> переключает всю IDE и все 5 вкладок панели настроек между русским и английским без перезагрузки.</sub></p>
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
| **Warm Paper** ✨ | `warm-paper` | **Светлая** | `#f4efe4` | `#ebe3d4` | Полная тёплая «бумажная» дневная тема (`color-scheme: light`) |
| **Frost Light** ✨ | `frost-light` | **Светлая** | `#edf2f8` | `#e3ebf5` | Полная тема светлого стекла для работы при дневном свете |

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
