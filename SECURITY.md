# Security Policy / Политика безопасности

## Supported Versions

Security fixes are released for the latest minor version on `main`:

| Version | Supported |
| :--- | :---: |
| `2.x` (latest) | ✅ Yes |
| `< 2.0.0` | ❌ Please update to latest |

---

## Security Architecture & Invariants

**Antigravity RU** is designed with a minimal local attack surface enforced by automated CI checks (`test.cjs`):

- **0 open local ports:** no HTTP servers, no WebSocket servers, and no Chrome DevTools Protocol (`--remote-debugging-port`) exposure.
- **0 background daemons:** all UI enhancements run strictly inside the Electron renderer window.
- **0 network calls in UI bundle:** `dist/ru-localization.js` contains zero `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`, `eval`, or `new Function` calls.
- **Sandboxed Live Code Preview:** inline SVG/HTML previews render exclusively inside `<iframe sandbox="">` with `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'`.
- **Sanitized Live Custom CSS:** strips `</style` breakouts, external `@import`, and `http(s)://` / `file://` URLs.
- **Supply-chain verification:** installers (`install.ps1`, `install.sh`) and `update.cjs` download only immutable GitHub Release archives, verify `SHA256SUMS.txt` before executing any script, and install `@electron/asar` (the sole dependency) with `--ignore-scripts`.
- **Optional update check:** the only optional network call is a read-only HTTPS GET to `api.github.com/repos/Lasckuer/antigravity-ru/releases/latest` from Electron's main process, which can be disabled in settings.

---

## Reporting a Vulnerability / Сообщить об уязвимости

**Please do not report security vulnerabilities through public GitHub issues.**

Instead, please report them privately via:
- **[GitHub Private Vulnerability Reporting (Security Advisories)](https://github.com/Lasckuer/antigravity-ru/security/advisories/new)**

Please include:
- A clear description of the vulnerability and potential impact
- Steps to reproduce (and affected OS / Antigravity / `antigravity-ru` version)
- Any suggested fix or mitigation if known

We aim to acknowledge reports within **72 hours** and release a verified fix as quickly as possible.
