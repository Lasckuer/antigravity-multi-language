<div align="center">

<img src="./assets/logo.svg" width="96" height="96" alt="Antigravity RU Logo" />

# Antigravity Visual & Security Suite (`antigravity-ru`)

**Live optical wallpapers, dark glass themes, ambient FX, Secret Guard & privacy tools for Google Antigravity 2.0**

Neural Matrix · 7 Themes (incl. Warm Paper & Frost Light) · Turn Minimap · 30-Day Heatmap (`0 CDP`) · Live Code Preview (`👁`) · Quick Chips & Scratchpad (`Alt+Shift+Q`) · Style Codes (`AGY-STYLE`) · Secret Guard

**🇬🇧 English** · [**🇷🇺 Русский**](./README.md)

[**Quick Start**](#-quick-start-in-1-command) · [**Features**](#-all-features) · [**Shortcuts**](#-keyboard-shortcuts) · [**Security**](#-security-principles) · [**Changelog**](./CHANGELOG.md) · [**Ideas & Issues**](https://github.com/Lasckuer/antigravity-ru/issues)

[![GitHub Stars](https://img.shields.io/github/stars/Lasckuer/antigravity-ru?style=flat-square&logo=github&color=eab308)](https://github.com/Lasckuer/antigravity-ru/stargazers)
[![Mentioned in Awesome Antigravity Plugins](https://img.shields.io/badge/Awesome-Antigravity%20Plugins-6366f1?style=flat-square&logo=google&logoColor=white)](https://github.com/biTQ-m/awesome-antigravity-plugins)
[![Release](https://img.shields.io/github/v/release/Lasckuer/antigravity-ru?style=flat-square&color=1a73e8)](https://github.com/Lasckuer/antigravity-ru/releases)
[![CI](https://img.shields.io/github/actions/workflow/status/Lasckuer/antigravity-ru/ci.yml?style=flat-square&label=tests)](https://github.com/Lasckuer/antigravity-ru/actions/workflows/ci.yml)
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-1e293b?style=flat-square)](#-quick-start-in-1-command)
[![Zero Telemetry](https://img.shields.io/badge/telemetry-0%20%7C%20ports%200-16a34a?style=flat-square)](#-security-principles)
[![License: MIT](https://img.shields.io/badge/license-MIT-green?style=flat-square)](./LICENSE)

<br />

<img src="./assets/demo-hero.webp" width="100%" alt="Antigravity Visual & Security Suite v1.7.5 Demo — Neural Matrix digital rain, glass EN/RU settings panel, Privacy Curtain, Prompt Token Meter, and Secret Guard" />

<sub><i>Recorded directly from the local v1.7.5 bundle: <b>Neural Matrix</b> (Matrix rain synced to AI streaming) + <b>AI Command Shield</b> · <b>Liquid Prism</b> &amp; glass themes · instant <b>EN ↔ RU</b> full panel switch · <b>Privacy Curtain (Alt+Shift+H)</b> · <b>Token Meter</b> &amp; <b>Secret Guard</b>.</i></sub>

</div>

---

> [!NOTE]
> **Using Antigravity in English?** Everything — including the entire 5-tab settings panel, wallpaper/theme/FX cards, Secret Guard, and Privacy Curtain — automatically switches to **English**! After installation, just click the **`RU`** pill once (or press **`Alt+Shift+L`**) to switch to **`EN`** mode; your choice is saved across restarts.

---

## 🔥 Why Install It

| ✨ Live Optical Wallpapers & Themes | 🛡 Local Secret Guard & Privacy | 🔒 Zero-Telemetry Architecture |
| :--- | :--- | :--- |
| **5 dark glass themes**, **6 accent palettes**, interactive **Neural Matrix** (Matrix digital rain synced to AI streaming), **Optical Prism**, **Liquid Prism**, **Deep Nebula**, **Synth Grid**, custom local **PNG/GIF/MP4** wallpapers, and ambient particle FX — **0% CPU when off**. | **Secret Guard** catches leaked API keys & passwords (`AIza*`, `ghp_*`, `sk-*`, `AKIA*`, `JWT`, `PEM`, `postgres://user:pass@`) before they hit the LLM; **Privacy Curtain (`Alt+Shift+H`)** blurs paths, emails, IPs & `.env` values via native `CSS.highlights` with zero React DOM mutations. | **0 network calls** inside the UI bundle, **0 open HTTP/CDP ports**, **0 background daemons**, **0 `eval`**. Single dependency (`@electron/asar`), `SHA256SUMS.txt`-verified installers, V8 `vm.Script` validation, and clean 1-command factory rollback. |

<table>
  <tr>
    <th width="50%">✨ Full English Settings Panel &amp; Neural Matrix</th>
    <th width="50%">🔒 Privacy Curtain (Alt+Shift+H) &amp; AI Command Shield</th>
  </tr>
  <tr>
    <td>
      <img src="./assets/preview-ui-panel-en.png" width="100%" alt="Antigravity Suite English 5-tab settings panel with Neural Matrix live backdrop and AI Command Shield" />
      <p><sub>Press <code>Alt+Shift+L</code> once after install — the entire 5-tab glass settings panel, wallpaper/theme/FX cards, and security alerts switch to crisp English (saved across restarts).</sub></p>
    </td>
    <td>
      <img src="./assets/preview-neural-matrix.png" width="100%" alt="Neural Matrix digital rain with Smart Privacy Curtain blurring usernames/IPs/emails and expanded AI Command Shield warning" />
      <p><sub>Live Matrix rain around a clear reading corridor, zero-DOM <code>CSS.highlights</code> selective blur (keeping <code>127.0.0.1</code> readable), and local warnings for destructive shell/Git commands.</sub></p>
    </td>
  </tr>
  <tr>
    <th colspan="2">🛡 Local Secret Guard + Prompt Token Meter &amp; 1-Click Log Compressor (−70%)</th>
  </tr>
  <tr>
    <td colspan="2">
      <img src="./assets/preview-secret-guard.png" width="100%" alt="Secret Guard detecting API keys & URL passwords alongside Prompt Token Meter and 1-click noisy log compression" />
    </td>
  </tr>
</table>

---

## ⚡ Quick Start in 1 Command

> **Requirements:** **Node.js 18+** and **Google Antigravity** installed.  
> The installer downloads only immutable **GitHub Releases** (never pulls the mutable `main` branch), verifies **`SHA256SUMS.txt`** before running any script, and installs `@electron/asar` with `--ignore-scripts`.

**Windows (PowerShell):**
```powershell
irm https://github.com/Lasckuer/antigravity-ru/releases/latest/download/install.ps1 | iex
```

**macOS / Linux:**
```bash
curl -fsSL https://github.com/Lasckuer/antigravity-ru/releases/latest/download/install.sh | bash
```

*(You can pin a specific release tag: `install.ps1 -Tag v2.0.0` or `install.sh --tag v2.0.0`. Press **`Alt+Shift+L`** once after launch to switch both Antigravity and the settings panel to **English**.)*

> [!TIP]
> **Enjoying the visuals and tools?** Drop a ⭐ **Star** at the top right of the repo — it helps others discover the project and motivates new updates!  
> Have a question, spotted a bug, or want to suggest a new feature? Open an [**Issue**](https://github.com/Lasckuer/antigravity-ru/issues) anytime — all feedback and ideas are welcome.

---

## ✨ All Features

- **Live Optical Wallpapers & Wallpaper Mode (`0%` CPU when off, auto-pauses when hidden):**
  - **Neural Matrix** — an interactive optical micro-glyph backdrop that smoothly reacts to your AI agent in real time: calm ambient grid at idle, indigo neural-radar rings while thinking, **classic Matrix digital rain** during live response streaming (with a **Safe Reading Zone mask** keeping chat text and code crisp), amber scan sweep during tool runs, and ruby perimeter pulse when awaiting approval;
  - **Optical Prism** — twinkling optical micro-glyph grid with cursor glow and expanding click ripples;
  - **3 Procedural Live Backdrops** — **Liquid Prism**, **Deep Nebula**, and **Synth Grid**, automatically tinted to your chosen accent color;
  - **Custom Local Wallpapers** — load any local **PNG / JPG / WebP / GIF / MP4 / WebM** directly from disk (0 network), with adjustable opacity (`20%`–`65%`) and blur (`0px`–`18px`) persisted across restarts.
- **Themes, Accents & Ambient FX (100% local, respects `prefers-reduced-motion`):**
  - **7 Themes** (`Default`, `Obsidian Glass`, `Midnight Nebula`, `Emerald Dark`, `Warm Night`, **`Warm Paper`**, **`Frost Light`** with native `color-scheme`), **6 Accent Palettes**, **Time-of-Day Atmosphere** (light themes by day, dark themes by evening/night), **Shareable Style Codes (`AGY-STYLE:...`)**, and **Live Custom CSS**;
  - **5 Ambient Atmosphere Scenes** — **Fireflies**, **Stardust**, **Constellation** (interactive cursor threads), **Petals**, and **Aurora** with 3 intensity levels (`Subtle` / `Medium` / `Vivid`);
  - **Micro-Effects & Sidebar Beam** — **Sidebar Running Beam + Taskbar `(N)` Unread Badge** (amber pulse when awaiting approval), rotating **Prism Composer Aura**, **Cursor Glow**, and **Typing Sparks**.
- **Local Security & Privacy Tools (100% offline):**
  - **Secret Guard** — scans chat prompts in real time on input/paste for leaked Google/OpenAI/GitHub/AWS/Slack/Telegram keys, JWTs, PEM private keys, and DB URL passwords, masking them to `[REDACTED]` in 1 click before sending;
  - **Smart Privacy Curtain (`Alt+Shift+H`)** — selectively frosted-blurs OS usernames in file paths, emails, non-loopback IPv4 addresses (keeping `127.0.0.1` readable), `.env` secret values, and tokens using native **`CSS.highlights`** without mutating React DOM — built for screen sharing, calls, and screenshots;
  - **AI Command Shield** — scans agent code blocks locally and flags risky commands (`rm -rf /`, `curl | bash`, `irm | iex`, `DROP TABLE`, `DELETE` without `WHERE`, `git push --force`, `chmod 777`, hidden Trojan Bidi Unicode) before you run them, while leaving safe commands (`git push --force-with-lease`, `rm -rf /tmp/...`) untouched.
- **Chat Productivity, Telemetry & Workbench UX (`0` CDP ports):**
  - **Real Session Telemetry + 30-Day Activity Heatmap (`0` CDP)** — read-only IPC reader over local `transcript.jsonl` showing real `tok/s` with sparkline, response time, cache hit %, real context size, a GitHub-style 30-day activity calendar, active streak, and total cached tokens saved;
  - **Interactive Turn Minimap** — slim right-edge vertical rail mapping every prompt, heavy code reply, error (`⚠`), and bookmark (`★`) with 1-click smooth jump;
  - **Live Code Preview (`👁 Preview`)** — inline sandboxed `<iframe sandbox="">` preview for SVG & HTML (`default-src 'none'` CSP), interactive collapsible JSON trees, and sortable CSV tables;
  - **Quick Action Chips + Prompt Snippets & Scratchpad (`Alt+Shift+Q`)** — floating 1-click prompt chips above the composer (`Continue`, `Run tests`, `Explain`, `Commit` + custom reusable snippets) plus an auto-saved local scratchpad;
  - **Local Chat Bookmarks (`🔖`, `Alt+Shift+B`) & 1-Click Markdown Export (`Alt+Shift+M`)** — hover any message to pin a bookmark with 1-click jump, and download or copy the full conversation as clean `.md`;
  - **Prompt Token Meter & 1-Click Log Compressor** — live local token estimator floating neatly above the chat composer (`% of 128K` tooltip), plus an automatic **`Trim −XX%`** button when pasting noisy logs (strips ANSI escape codes and collapses repeated lines into `[×N]`);
  - **Prompt Navigation (`Alt+↑` / `Alt+↓`)** — smooth jump and highlight between your prompts in long sessions;
  - **Sticky Long Code-Block Folding** (blocks `>= 48` lines) without clipping content;
  - **Adjustable Chat Width** (`Auto` / `Wide` / `Full`), **Chat Font Scale** (`90%`–`120%`), **Local UI & Code Font Selectors** (`Inter`, `Geist`, `JetBrains Mono`, `Fira Code`, etc.), **Code Ligatures**, **Hide Voice/Mic Button**, and optional Upgrade promo hiding (usage quotas stay visible).
- **Glassmorphic 5-Tab Settings Panel & 1-Click Updates:**
  - Click **`⚙`** (or right-click the `EN` / `RU` pill) to customize everything live, export/import your full config as JSON, reset to defaults in 1 click, or install verified GitHub Releases directly from the panel header.
- **Optional Russian Localization (`RU` ↔ `EN`):**
  - Includes a full Russian UI & native menu translation pack (9,590+ entries + `Dev-Russian` mode) that can be toggled on or off instantly anytime with **`Alt+Shift+L`**.

---

## ⌨️ Keyboard Shortcuts

| Action | Shortcut / Control |
| :--- | :--- |
| Switch **`EN` ↔ `RU`** mode (keep native English UI) | **`Alt+Shift+L`** or left-click the `EN` / `RU` pill |
| Open settings panel | Click **`⚙`** or right-click the pill (`Esc` to close) |
| Toggle **Smart Privacy Curtain** | **`Alt+Shift+H`** |
| Open **Chat Bookmarks (`🔖`)** | **`Alt+Shift+B`** |
| Open **Prompt Snippets & Scratchpad** | **`Alt+Shift+Q`** |
| Export current chat to **Markdown (`.md`)** | **`Alt+Shift+M`** |
| Edit any UI translation live | **`Alt+Shift+Click`** |
| Jump to previous / next prompt | **`Alt+↑`** / **`Alt+↓`** |

---

## 🔒 Security Principles

- ❌ **No** local HTTP server, background daemons, open CDP debug ports, or listening sockets (`127.0.0.1:*`)
- ❌ **No** telemetry, `fetch` / `WebSocket` / `XMLHttpRequest`, or `eval` / `new Function` inside the UI bundle (`dist/ru-localization.js`) — enforced automatically in CI; optional release update checks only query `api.github.com` (toggleable in settings)
- ✅ Single npm dependency — [`@electron/asar`](https://www.npmjs.com/package/@electron/asar)
- ✅ Atomic `app.asar` replacement preserving `app.asar.unpacked`, V8 `vm.Script` syntax validation before repacking, `SHA256SUMS.txt` verification on install/update, and full factory restore via `npm run unpatch`

---

<details>
<summary><b>🛠 Manual Installation &amp; CLI Commands</b></summary>

### Manual installation from source

```bash
git clone https://github.com/Lasckuer/antigravity-ru.git
cd antigravity-ru
npm install
npm test
npm run patch:restart
```

> If Antigravity is installed in a custom directory, set `AG_APP_DIR` (Windows/Linux) or `AG_APP_BUNDLE` (macOS).

### CLI commands

| Command | Description |
| :--- | :--- |
| `npm run build` | Assemble `dist/ru-localization.js` from `src/*.js` |
| `npm test` | Run dictionary linter, bundle build, security gates, and all unit tests |
| `npm run status` | Show detected Antigravity path, version, backup, and patch sync status |
| `npm run doctor` | Run offline diagnostics for permissions, backup, and bundle integrity |
| `npm run patch:restart` | Gracefully close Antigravity, apply patch, and relaunch automatically |
| `npm run update` | Download latest verified GitHub Release (`SHA256SUMS.txt`), patch & restart |
| `npm run unpatch` | Restore clean factory `app.asar.bak` and original Windows shortcuts |

</details>

---

## 💬 Questions, Ideas & Support

If **Antigravity Visual & Security Suite** made your workspace look and feel better — **please give the repository a ⭐ Star**! It really helps the project grow.

- 💡 **Suggest a new feature** or wallpaper/effect idea — [open a feature request](https://github.com/Lasckuer/antigravity-ru/issues/new)
- ❓ **Ask a question or report a bug** — [visit GitHub Issues](https://github.com/Lasckuer/antigravity-ru/issues)

---

## 🙏 Credits & License

- Listed in [**Awesome Antigravity Plugins**](https://github.com/biTQ-m/awesome-antigravity-plugins#language-packs--rtl-layout)
- Localization foundation originally adapted from [**antigravity-features-v2**](https://github.com/WiseYaroslav28/antigravity-features-v2) by [**WiseYaroslav28**](https://github.com/WiseYaroslav28) (MIT), with a clean-room patcher, visual engine, and security suite built from scratch with zero open ports
- Release history: [CHANGELOG.md](./CHANGELOG.md) (**SemVer**)
- License: **MIT** — [LICENSE](./LICENSE)
