<div align="center">

<img src="./assets/logo.svg" width="96" height="96" alt="Antigravity Suite Logo" />

# Antigravity Visual & Power Suite

**Optical themes, live wallpapers, 0-CDP telemetry, live code preview & local security suite for Google Antigravity 2.0**

**🇬🇧 English** · [**🇷🇺 Русский (Русификатор + Suite)**](./README.md)

7 Dark & Daylight Themes · Neural Matrix & Live Wallpapers · 30-Day Activity Heatmap (`0 CDP`) · Turn Minimap · Live Code Preview (`👁`) · Quick Chips & Scratchpad (`Alt+Shift+Q`) · Shareable `AGY-STYLE` Codes · Secret Guard & Privacy Curtain (`Alt+Shift+H`)

<p>
  <a href="https://github.com/Lasckuer/antigravity-ru/releases"><img src="https://img.shields.io/github/v/release/Lasckuer/antigravity-ru?label=release&style=flat-square&color=38BDF8&labelColor=0F172A" alt="Release" /></a>
  <a href="https://github.com/Lasckuer/antigravity-ru/stargazers"><img src="https://img.shields.io/github/stars/Lasckuer/antigravity-ru?style=flat-square&color=FACC15&labelColor=0F172A" alt="GitHub Stars" /></a>
  <a href="https://github.com/Lasckuer/antigravity-ru/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/Lasckuer/antigravity-ru/ci.yml?style=flat-square&label=tests&labelColor=0F172A" alt="CI Tests" /></a>
  <a href="https://github.com/biTQ-m/awesome-antigravity-plugins#language-packs--rtl-layout"><img src="https://img.shields.io/badge/Awesome-Antigravity%20Plugins-818CF8?style=flat-square&labelColor=0F172A&logo=google&logoColor=white" alt="Mentioned in Awesome Antigravity Plugins" /></a>
  <img src="https://img.shields.io/badge/ports%20%7C%20telemetry-0%20%7C%200-22C55E?style=flat-square&labelColor=0F172A" alt="0 ports, 0 telemetry" />
  <img src="https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-64748B?style=flat-square&labelColor=0F172A" alt="Platforms" />
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-22C55E?style=flat-square&labelColor=0F172A" alt="MIT License" /></a>
</p>

[**Quick Start**](#-quick-start-in-1-command) · [**Visual Tour**](#-visual-tour-v200) · [**7 Themes**](#-7-curated-themes) · [**Feature Map**](#-feature--data-boundary-map) · [**Shortcuts**](#-keyboard-shortcuts) · [**Security**](#-security--architecture-comparison) · [**Changelog**](./CHANGELOG.md) · [**Ideas & Issues**](https://github.com/Lasckuer/antigravity-ru/issues)

<br />

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/hero-dark.webp" />
  <source media="(prefers-color-scheme: light)" srcset="./assets/hero-light.webp" />
  <img src="./assets/hero-dark.webp" width="100%" alt="Antigravity Visual & Power Suite v2.0.0 — 3D Showcase (12s, Dark & Light): Aether Cipher, Warm Paper, Frost Light, Neural Matrix, Liquid Prism, Privacy Curtain, Secret Guard, and 30-Day Heatmap" />
</picture>

<sub><i>Adaptive 3D Hero Showcase (auto-matches GitHub Dark &amp; Light themes · 12s · 20 fps): <b>Aether Cipher (Dark &amp; Light)</b> · <b>Warm Paper</b> · <b>Frost Light</b> · <b>Neural Matrix</b> · <b>Liquid Prism</b> · <b>Privacy Curtain</b> · <b>Secret Guard</b> · <b>30-Day Heatmap (0 CDP)</b>.</i></sub>

</div>

<br />

| Visual & UI Engine | Chat Productivity | Privacy & Attack Surface | Reliability & Rollback |
| :---: | :---: | :---: | :---: |
| **7 Themes · 7 Backdrops · 5 FX**<br><sub>`Aether Cipher` Dark/Light + `Warm Paper` / `Frost Light`</sub> | **Minimap · Preview · Chips**<br><sub>Sandbox SVG/HTML, JSON/CSV, 30d Heatmap, Bookmarks</sub> | **0 Ports · 0 Network**<br><sub>`0 CDP` · `0` daemons · `0 eval` in UI bundle</sub> | **Boot Fuse + SHA-256**<br><sub>24 isolated modules · 1-command factory rollback</sub> |

---

> [!NOTE]
> **Using Antigravity in English?** Everything — the entire 5-tab settings panel (`Lang · Backdrop · Effects · View · Chat`), theme/wallpaper/FX cards, Secret Guard, Privacy Curtain, Telemetry, Minimap, Live Preview, and Quick Chips — switches cleanly to **native English**! After install, press **`Alt+Shift+L`** once (or click the corner `RU` pill) and your `EN` choice persists across restarts.

> [!TIP]
> **Enjoying the visuals and local tools?** Drop a ⭐ **Star** at the top right — it helps others discover the project and fuels future releases!  
> Have a question, spotted a bug, or want to suggest a feature? Open a [**GitHub Issue**](https://github.com/Lasckuer/antigravity-ru/issues) anytime.

---

## 🚀 What's New in `v2.0.0` (Visual & Power Suite 2.0)

- **🗺️ Interactive Turn Minimap:** slim right-edge vertical rail mapping prompts, code-heavy replies, errors (`⚠`), and bookmarks (`★`) with hover previews and 1-click smooth jump.
- **📊 30-Day Activity Heatmap & `tok/s` Sparkline (`0 CDP`):** read-only local `transcript.jsonl` analytics inside the telemetry popover — GitHub-style 30-day calendar, active streak, and total KV-cache tokens saved.
- **👁️ Inline Live Code Preview:** renders **SVG / HTML** inside a locked `<iframe sandbox="">` with `default-src 'none'` CSP (zero script/network access), collapsible **JSON** trees, and sortable **CSV** tables.
- **⚡ Quick Action Chips + Prompt Snippets & Scratchpad (`Alt+Shift+Q`):** floating 1-click chips above the composer (`Continue`, `Run tests`, `Explain`, `Commit` + custom reusable snippets) plus an auto-saved local scratchpad.
- **☀️ Daylight Themes (`Warm Paper`, `Frost Light`) + Smart Time-of-Day:** crisp `color-scheme: light` surfaces with automatic daylight-to-night transitions.
- **🎨 Shareable Style Codes (`AGY-STYLE:...`), Live Custom CSS & Local Fonts:** share full setups in a single string, inject live custom CSS (external URLs/@imports blocked), pick local UI/code fonts (`Inter`, `Geist`, `JetBrains Mono`, `Fira Code`), and hide the voice mic button.
- **🛡️ Boot Fuse Isolation:** every module boots in an isolated fault-tolerant wrapper so upstream Antigravity updates can never break your IDE.

---

## ⚡ Quick Start in 1 Command

> **Requirements:** **Node.js 18+** and **Google Antigravity** installed.  
> The installer pulls **only immutable GitHub Releases** (never mutable `main`), verifies **`SHA256SUMS.txt`** before running any script, and installs `@electron/asar` with `--ignore-scripts`.

**Windows (PowerShell):**
```powershell
irm https://github.com/Lasckuer/antigravity-ru/releases/latest/download/install.ps1 | iex
```

**macOS / Linux:**
```bash
curl -fsSL https://github.com/Lasckuer/antigravity-ru/releases/latest/download/install.sh | bash
```

> [!IMPORTANT]
> **Run the installer in your own terminal — do NOT ask Antigravity's built-in AI agent to kill or restart itself.**  
> Closing `Antigravity.exe` from an active chat drops your conversation. Run the one-liner in your regular terminal, then press **`Alt+Shift+L`** once to switch to English. Future updates install in 1 click via the **`↑ vX.Y.Z`** button in the settings header.

<details>
<summary><b>📌 Pin a Version · 🛟 Post-Update Recovery · 🗑️ Clean Factory Uninstall</b></summary>

- **Pin a specific release:** `install.ps1 -Tag v2.0.0` (Windows) or `install.sh --tag v2.0.0` (macOS/Linux).
- **Update manually in 1 command:**
  - Windows: `node "$env:USERPROFILE\.antigravity-ru\update.cjs"`
  - macOS / Linux: `node ~/.antigravity-ru/update.cjs`
- **🛟 Disappeared after an official Antigravity update?**  
  Your settings, themes, bookmarks, snippets, scratchpad, and custom CSS are **never erased** (stored safely in native `app_storage.json`). Simply reopen via the synced Start Menu shortcut on Windows, or re-apply with `node "$env:USERPROFILE\.antigravity-ru\patcher.cjs" --restart`.
- **🗑️ Clean 1-command factory rollback (restores original `app.asar.bak` & shortcuts):**
  - Windows: `node "$env:USERPROFILE\.antigravity-ru\patcher.cjs" --unpatch`
  - macOS / Linux: `node ~/.antigravity-ru/patcher.cjs --unpatch`

</details>

---

## 🖼️ Visual Tour (`v2.0.0`)

*Every showcase card below is rendered on our 3D glass studio stage from real native **`2560×1440`** Google Antigravity 2.0 captures. Click any image to inspect full size.*

<table>
  <tr>
    <th width="50%">01 · Aether Cipher (Dark) — Live Cipher Field &amp; Plasma Horizon</th>
    <th width="50%">02 · Aether Cipher (Light) — Native Daylight Mist &amp; Sky Glow</th>
  </tr>
  <tr>
    <td>
      <img src="./assets/preview-aether-dark.png" width="100%" alt="Antigravity Suite v2.0.0 2560x1440 — Aether Cipher live procedural dark wallpaper with horizontal cipher texture, cerulean horizon glow and 3D plasma dot mesh" />
      <p><sub><b>Aether Cipher Dark (<code>2560×1440</code>):</b> live Canvas2D horizontal cipher texture framing a crystal-clear center, paired with a volumetric cerulean horizon glow and undulating 3D micro-dot mesh.</sub></p>
    </td>
    <td>
      <img src="./assets/preview-aether-light.png" width="100%" alt="Antigravity Suite v2.0.0 2560x1440 — Aether Cipher native light daylight mode with pure white mist and sky-blue lavender horizon" />
      <p><sub><b>Aether Cipher Light (<code>2560×1440</code>):</b> native daylight rendering with zero inversion artifacts — airy frosted canvas, whisper-faint margin glyphs, and soft sky-blue/lavender horizon bloom.</sub></p>
    </td>
  </tr>
  <tr>
    <th width="50%">03 · Full English Suite (<code>Backdrop</code> tab · Neural Matrix · 7 Themes)</th>
    <th width="50%">04 · English <code>View</code> tab: Local Fonts · <code>AGY-STYLE</code> · Live Custom CSS</th>
  </tr>
  <tr>
    <td>
      <img src="./assets/preview-ui-panel-en-3d.png" width="100%" alt="Antigravity Suite v2.0.0 2560x1440 English UI — Backdrop tab, Neural Matrix, Midnight Nebula, 7 themes and 6 accents" />
      <p><sub><b>100% English Panel (<code>2560×1440</code>):</b> press <code>Alt+Shift+L</code> once after install — every tab, wallpaper/theme/FX card, and security widget switches cleanly to native English (saved across restarts).</sub></p>
    </td>
    <td>
      <img src="./assets/preview-v2-view-en-3d.png" width="100%" alt="Antigravity Suite v2.0.0 2560x1440 English View tab — local UI and code font selectors, hide voice button, Shareable Style Code AGY-STYLE, and Live Custom CSS" />
      <p><sub><b>View Customization:</b> chat width &amp; font scale, local UI/code fonts (<code>Inter</code>, <code>JetBrains Mono</code>), hide microphone button, 1-line shareable <b><code>AGY-STYLE:...</code></b> codes, and <b>Live Custom CSS</b>.</sub></p>
    </td>
  </tr>
  <tr>
    <th>05 · Full Daylight Theme — Warm Paper (<code>#f4efe4</code>)</th>
    <th>06 · Full Daylight Theme — Frost Light (<code>#edf2f8</code>)</th>
  </tr>
  <tr>
    <td>
      <img src="./assets/preview-v2-warm-paper-3d.png" width="100%" alt="Antigravity Suite v2.0.0 2560x1440 — full Warm Paper daylight theme across entire Antigravity UI" />
      <p><sub><b>Warm Paper:</b> transforms the entire Antigravity 2.0 workspace, sidebar, composer, panels, and live backdrops into soft cream paper while keeping images and videos in true colors.</sub></p>
    </td>
    <td>
      <img src="./assets/preview-v2-frost-light.png" width="100%" alt="Antigravity Suite v2.0.0 2560x1440 — full Frost Light daylight theme across entire Antigravity UI" />
      <p><sub><b>Frost Light:</b> crisp frosted daylight surfaces with native <code>color-scheme: light</code>, high-contrast typography (WCAG), and daylight-adapted live effects.</sub></p>
    </td>
  </tr>
  <tr>
    <th>07 · Liquid Prism — Silk Neon Live Backdrop</th>
    <th>08 · Synth Grid — Procedural Retrowave Horizon</th>
  </tr>
  <tr>
    <td>
      <img src="./assets/preview-liquid-prism.png" width="100%" alt="Antigravity Suite v2.0.0 2560x1440 — Liquid Prism live procedural wallpaper" />
      <p><sub><b>Liquid Prism:</b> silky animated light waves dynamically tinted to your chosen accent color, with automatic idle sleep when hidden (<code>0% CPU</code>).</sub></p>
    </td>
    <td>
      <img src="./assets/preview-synth-grid.png" width="100%" alt="Antigravity Suite v2.0.0 2560x1440 — Synth Grid live procedural wallpaper" />
      <p><sub><b>Synth Grid:</b> procedural neon horizon and starfield rendered locally via Canvas2D with zero external assets or network requests.</sub></p>
    </td>
  </tr>
  <tr>
    <th>09 · Real 30-Day Activity Heatmap &amp; Cache Savings (0 CDP)</th>
    <th>10 · Smart Privacy Curtain (<code>Alt+Shift+H</code>) · AI Command Shield</th>
  </tr>
  <tr>
    <td>
      <img src="./assets/preview-v2-dark-suite-3d.png" width="100%" alt="Antigravity Suite v2.0.0 2560x1440 — real 30-day activity heatmap and KV-cache savings from read-only transcript.jsonl" />
      <p><sub><b>Real Telemetry (<code>0 CDP</code>):</b> read-only IPC over local <code>transcript.jsonl</code> displaying your 30-day activity calendar, active streak, total cached tokens saved, and average cache hit rate.</sub></p>
    </td>
    <td>
      <img src="./assets/preview-neural-matrix-3d.png" width="100%" alt="Antigravity Suite v2.0.0 2560x1440 — Neural Matrix, Smart Privacy Curtain Alt+Shift+H and AI Command Shield" />
      <p><sub><b>Privacy Curtain &amp; Command Shield:</b> zero-DOM <code>CSS.highlights</code> blur for paths, IPs &amp; emails (keeping <code>127.0.0.1</code> readable) + local warnings on risky shell/Git commands.</sub></p>
    </td>
  </tr>
  <tr>
    <th>11 · Local Secret Guard + Prompt Token Meter (−82%)</th>
    <th>12 · Instant Bilingual Switch (<code>EN ↔ RU</code> · <code>Dev-RU</code>)</th>
  </tr>
  <tr>
    <td>
      <img src="./assets/preview-secret-guard-3d.png" width="100%" alt="Antigravity Suite v2.0.0 2560x1440 — Local Secret Guard and Prompt Token Meter with 1-click log compression" />
      <p><sub><b>Secret Guard &amp; Token Meter:</b> catches leaked API keys, JWTs &amp; DB passwords before sending with 1-click <code>[REDACTED]</code> masking + live token estimation and ANSI log trimming.</sub></p>
    </td>
    <td>
      <img src="./assets/preview-ui-panel-3d.png" width="100%" alt="Antigravity Suite v2.0.0 2560x1440 — optional full Russian localization and Dev-Russian mode" />
      <p><sub><b>Optional Russian Localization:</b> toggle cleanly between native English and 9,593-key Russian UI via <code>Alt+Shift+L</code> at any time with zero restart required.</sub></p>
    </td>
  </tr>
</table>

---

## 🎨 7 Curated Themes

| Theme Preset | Key | Mode | Background | Surfaces | Best For |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **Default** | `default` | Dark | `#0c0d10` | Native UI | Stock Google Antigravity appearance |
| **Obsidian Glass** | `obsidian-glass` | Dark | `#08090d` | `#11131b` | Minimal frosted slate with high code contrast |
| **Midnight Nebula** | `midnight-nebula` | Dark | `#070a15` | `#0f1426` | Deep space dark paired with neon accents |
| **Emerald Dark** | `emerald-terminal` | Dark | `#060f0c` | `#0b1814` | Low-glare emerald terminal aesthetic |
| **Warm Night** | `warm-night` | Dark | `#120f0c` | `#1c1713` | Warm amber evening palette with reduced blue light |
| **Warm Paper** ✨ | `warm-paper` | **Light** | `#f4efe4` | `#ebe3d4` | Full warm cream paper daylight theme (`color-scheme: light`) |
| **Frost Light** ✨ | `frost-light` | **Light** | `#edf2f8` | `#e3ebf5` | Full crisp frosted daylight theme (`color-scheme: light`) |

> Enable **Time-of-day atmosphere** under **Backdrop** to automatically shift palettes by local clock: *Morning (`Frost Light` + Cyan) → Day (`Warm Paper` + Blue) → Evening (`Warm Night` + Amber) → Night (`Midnight Nebula` + Violet)*.

---

## 🧭 Feature & Data Boundary Map

| Capability | Where to Configure | Shortcut / Data Boundary |
| :--- | :--- | :--- |
| **Themes, Live Wallpapers (PNG/GIF/MP4), Neural Matrix** | **Backdrop** tab | 6 procedural live scenes + local files, `0%` CPU when off |
| **Ambient FX, Sidebar Beam, Prism Composer Aura** | **Effects** tab | Auto-pauses when hidden, `prefers-reduced-motion`, `(N)` badge |
| **Local Fonts, Chat Width, `AGY-STYLE`, Custom CSS** | **View** tab | Local system fonts, hide voice button, blocks external `@import` |
| **Real Session Telemetry + 30-Day Heatmap** | **Chat** tab → bottom-right pill | Read-only IPC over `transcript.jsonl`, **`0` CDP ports** |
| **Turn Minimap & Prompt Navigation** | **Chat** tab → right edge rail | `Alt+↑` / `Alt+↓` · 1-click jump to prompts, errors & pins |
| **Live Code Preview (SVG / HTML / JSON / CSV)** | **Chat** tab → `👁 Preview` button | `<iframe sandbox="">` + `default-src 'none'` CSP (`0` scripts) |
| **Quick Action Chips + Snippets & Scratchpad** | **Chat** tab → bar above composer | `Alt+Shift+Q` · persisted locally in `app_storage.json` |
| **Chat Bookmarks (`🔖`) & Markdown Export (`.md`)** | **Chat** tab · hover any message | `Alt+Shift+B` (drawer) · `Alt+Shift+M` (download `.md`) |
| **Secret Guard · Command Shield · Privacy Curtain** | **Chat** tab | `Alt+Shift+H` (`CSS.highlights` blur, `0` React DOM mutations) |
| **Optional Russian Localization & Live Edit** | **Lang** tab · corner `EN / RU` pill | `Alt+Shift+L` (`EN ↔ RU`) · `Alt+Shift+Click` (inline edit) |

---

## ⌨️ Keyboard Shortcuts

| Action | Shortcut / Control |
| :--- | :--- |
| Switch **`EN` ↔ `RU`** mode (entire IDE + panel) | **`Alt+Shift+L`** or left-click the corner pill |
| Open settings panel | Click **`⚙`** or right-click the pill (`Esc` to close) |
| Toggle **Smart Privacy Curtain** | **`Alt+Shift+H`** |
| Open **Prompt Snippets & Scratchpad** | **`Alt+Shift+Q`** |
| Open **Chat Bookmarks (`🔖`)** | **`Alt+Shift+B`** |
| Export current chat to **Markdown (`.md`)** | **`Alt+Shift+M`** |
| Edit any UI string live | **`Alt+Shift+Click`** |
| Jump to previous / next prompt | **`Alt+↑`** / **`Alt+↓`** |

---

## 🖥️ Platform Compatibility

| Target | Status | Notes |
| :--- | :---: | :--- |
| **Windows 10 / 11** | ✅ **Verified** | Full flow: 1-line install, Start Menu shortcut sync, 1-click in-panel updates with relaunch, clean `--unpatch`. |
| **macOS (Apple Silicon & Intel)** | ✅ **Supported** | Auto-detects `.app`, atomic `app.asar` rebuild, ad-hoc `codesign`, `SHA256SUMS.txt`-verified `install.sh`. |
| **Linux** | ✅ **CI-Tested** | Auto-detects `/usr/share`, `/opt`, `~/.local`, `install.sh` + CI test suite on `ubuntu-latest`. |
| **Google Antigravity `2.34–2.40+`** | ✅ **Current** | Full `plugin://` frame support, read-only `transcript.jsonl` telemetry, Boot Fuse fault isolation. |

---

## 🔒 Security & Architecture Comparison

How **Antigravity Visual & Power Suite** differs from typical CDP-port mods and daemon toolkits:

| Security Invariant | Typical CDP / Daemon Mods | **Antigravity Suite (`v2.0.0`)** |
| :--- | :---: | :---: |
| **Open local ports (HTTP / CDP `9222`)** | ⚠️ Frequently expose loopback ports | ✅ **0 open ports** |
| **Background daemons / resident servers** | ⚠️ Persistent external daemon | ✅ **0 daemons** (runs strictly inside Electron UI) |
| **Network calls inside UI (`fetch` / `WebSocket`)** | ⚠️ Often present | ✅ **0 network calls** in `dist/ru-localization.js` (CI-enforced) |
| **Dynamic code execution (`eval` / `Function`)** | ⚠️ Sometimes used | ✅ **Forbidden** (CI-checked + CSP `default-src 'none'` previews) |
| **Third-party npm dependencies** | ⚠️ Dozens of packages | ✅ **Exactly 1** — `@electron/asar` (`--ignore-scripts`) |
| **Supply-chain & crash safety** | ⚠️ Varies | ✅ **`SHA256SUMS.txt`**, V8 `vm.Script` gate, **Boot Fuse**, `app.asar.bak` rollback |

*(The only optional network request is checking the latest release version from `api.github.com` in Electron's main process, which can be disabled in settings.)*

---

<details>
<summary><b>🛠️ Manual Installation &amp; CLI Commands</b></summary>

```bash
git clone https://github.com/Lasckuer/antigravity-ru.git
cd antigravity-ru
npm install
npm test
npm run patch:restart
```
> If Antigravity is installed in a custom directory, set `AG_APP_DIR` (Windows/Linux) or `AG_APP_BUNDLE` (macOS).

| Command | Description |
| :--- | :--- |
| `npm run build` | Assemble `dist/ru-localization.js` from 24 modules in `src/*.js` |
| `npm test` | Run dictionary linter, bundle build, security gates, and all 35 unit tests |
| `npm run status` | Show detected Antigravity path, version, backup, and patch sync status |
| `npm run doctor` | Offline diagnostics for permissions, backup, and bundle integrity |
| `npm run patch:restart` | Gracefully close Antigravity, apply patch, and relaunch automatically |
| `npm run update` | Download latest verified GitHub Release (`SHA256SUMS.txt`), patch & restart |
| `npm run unpatch` | Restore clean factory `app.asar.bak` and original Windows shortcuts |

</details>

---

## 💬 Support, Feedback & Credits

- ⭐ **If Antigravity Visual & Power Suite upgraded your workspace — please leave a Star!**
- 💡 **Have an idea for a new feature, theme, or found a bug?** Open a [GitHub Issue](https://github.com/Lasckuer/antigravity-ru/issues/new) — every suggestion is welcome.
- 🌟 Featured in [**Awesome Antigravity Plugins**](https://github.com/biTQ-m/awesome-antigravity-plugins#language-packs--rtl-layout).
- 🙏 Russian localization foundation originally adapted from [**antigravity-features-v2**](https://github.com/WiseYaroslav28/antigravity-features-v2) by [**WiseYaroslav28**](https://github.com/WiseYaroslav28) (MIT), with a clean-room patcher, optical visual engine, zero-CDP telemetry, and security suite built from scratch.
- ⚖️ *Independent open-source project (MIT), not affiliated with or endorsed by Google LLC. References to Google and Antigravity are strictly for compatibility.*
- 📄 Release history: [**CHANGELOG.md**](./CHANGELOG.md) · License: [**MIT**](./LICENSE)
