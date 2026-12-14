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

<img src="./assets/demo-hero.webp" width="100%" alt="Antigravity Visual & Power Suite Demo — Neural Matrix digital rain, glass EN/RU settings panel, Privacy Curtain, Prompt Token Meter, and Secret Guard" />

<sub><i>Recorded directly from our local front-end bundle on fictional workspaces: <b>Neural Matrix</b> synced to AI streaming · <b>Liquid Prism</b> &amp; themes · instant <b>EN ↔ RU</b> panel switch · <b>Privacy Curtain (Alt+Shift+H)</b> · <b>Token Meter</b> &amp; <b>Secret Guard</b>.</i></sub>

</div>

<br />

| Visual & UI Engine | Chat Productivity | Privacy & Attack Surface | Reliability & Rollback |
| :---: | :---: | :---: | :---: |
| **7 Themes · 6 Backdrops · 5 FX**<br><sub>Dark glass + `Warm Paper` / `Frost Light` + `AGY-STYLE`</sub> | **Minimap · Preview · Chips**<br><sub>Sandbox SVG/HTML, JSON/CSV, 30d Heatmap, Bookmarks</sub> | **0 Ports · 0 Network**<br><sub>`0 CDP` · `0` daemons · `0 eval` in UI bundle</sub> | **Boot Fuse + SHA-256**<br><sub>24 isolated modules · 1-command factory rollback</sub> |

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

*Every screenshot below is captured live from the `v2.0.0` front-end bundle (`1.5×` Retina, fictional conversations). Click any image to inspect full size.*

<table>
  <tr>
    <th width="50%">01 · Frost Light (EN): Live SVG Preview · Fonts · AGY-STYLE · Quick Chips</th>
    <th width="50%">02 · Midnight Nebula: 30-Day Heatmap (0 CDP) · Minimap · Sidebar Beam</th>
  </tr>
  <tr>
    <td>
      <img src="./assets/preview-v2-frost-light-en.png" width="100%" alt="Antigravity Suite v2.0.0 Frost Light English UI — live SVG preview, local Inter and JetBrains Mono fonts, hide mic button, AGY-STYLE code, and Quick Action Chips" />
      <p><sub><b>Frost Light (<code>color-scheme: light</code>):</b> 100% English 5-tab settings panel, inline sandboxed SVG preview, local UI/code font selectors, hidden voice button, shareable <code>AGY-STYLE:...</code> code, Live Custom CSS, and Quick Chips above the composer.</sub></p>
    </td>
    <td>
      <img src="./assets/preview-v2-dark-suite.png" width="100%" alt="Antigravity Suite v2.0.0 Dark Mode — Optical Prism backdrop, 30-day activity heatmap with 0 CDP, Turn Minimap, and dark sandboxed SVG preview" />
      <p><sub><b>Midnight Nebula + Optical Prism:</b> dark-adapted inline SVG/HTML/JSON/CSV preview, read-only <b>30-Day Activity Heatmap</b> &amp; cache savings (<code>0 CDP</code>), right-edge <b>Turn Minimap</b>, and left <b>Sidebar Running Beam</b>.</sub></p>
    </td>
  </tr>
  <tr>
    <th>03 · Neural Matrix · Smart Privacy Curtain · AI Command Shield</th>
    <th>04 · Full English Dark Glass Panel &amp; Live Backdrops</th>
  </tr>
  <tr>
    <td>
      <img src="./assets/preview-neural-matrix.png" width="100%" alt="Neural Matrix digital rain with Smart Privacy Curtain blurring paths, emails and IPs while keeping 127.0.0.1 readable, plus AI Command Shield" />
      <p><sub>Matrix digital rain around a clear reading corridor during AI streaming, zero-DOM <code>CSS.highlights</code> selective blur (keeping <code>127.0.0.1</code> readable), and local warnings for destructive shell/Git/SQL commands.</sub></p>
    </td>
    <td>
      <img src="./assets/preview-ui-panel-en.png" width="100%" alt="Antigravity Suite English 5-tab glass settings panel with Neural Matrix live backdrop" />
      <p><sub>6 procedural live backdrops (or custom local PNG/GIF/MP4), 5 ambient FX scenes, 6 accent palettes, 1-click verified updates from the panel header, and instant <code>EN ↔ RU</code> toggling.</sub></p>
    </td>
  </tr>
  <tr>
    <th colspan="2">05 · Local Secret Guard + Prompt Token Meter &amp; 1-Click Log Compressor (−70%)</th>
  </tr>
  <tr>
    <td colspan="2">
      <img src="./assets/preview-secret-guard.png" width="100%" alt="Secret Guard detecting API keys and DB passwords alongside Prompt Token Meter and 1-click noisy log compression" />
      <p><sub>Real-time local scanner for API keys, JWTs, PEM private keys, and DB URL credentials with 1-click <code>[REDACTED]</code> masking + live token estimation and automatic noisy-log/ANSI compression.</sub></p>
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
| **Warm Paper** ✨ | `warm-paper` | **Light** | `#f5f1e8` | `#ede6d8` | Soft cream paper surface (`color-scheme: light`) |
| **Frost Light** ✨ | `frost-light` | **Light** | `#f2f5fa` | `#e7edf6` | Crisp frosted daylight surface (`color-scheme: light`) |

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
