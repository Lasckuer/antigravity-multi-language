# Contributing to Antigravity RU / Участие в разработке

Спасибо за интерес к проекту! Приветствуются любые улучшения: правки переводов, новые темы/фоны, фиксы багов, идеи функций и улучшения совместимости.  
Thank you for your interest in contributing! Translations, themes, bug fixes, feature ideas, and compatibility improvements are all welcome (Russian or English).

---

## Quick Ways to Contribute / Быстрый вклад

- **Bug report / Баг-репорт:** use the [Bug Report form](https://github.com/Lasckuer/antigravity-ru/issues/new?template=bug_report.yml).
- **Feature or theme idea / Идея фичи или темы:** use the [Feature Request form](https://github.com/Lasckuer/antigravity-ru/issues/new?template=feature_request.yml).
- **Translation fix / Правка перевода:** use the [Translation Fix form](https://github.com/Lasckuer/antigravity-ru/issues/new?template=translation_fix.yml) or edit `src/dict-ui.js` / `src/dict-plugins.js`.

---

## Local Development Setup / Локальная разработка

Requirements: **Node.js 18+** and **Google Antigravity** (optional for running unit tests).

```bash
git clone https://github.com/Lasckuer/antigravity-ru.git
cd antigravity-ru
npm install
npm run lint
npm test
```

### Key Scripts

| Command | Purpose |
| :--- | :--- |
| `npm run lint` | Verify `dict-ui.js`, `dict-plugins.js`, and `regex-rules.js` have 0 duplicates and 0 overlaps |
| `npm run build` | Assemble `dist/ru-localization.js` from modular `src/*.js` sources |
| `npm test` | Run linter, bundle build, security gates, and all unit tests |
| `npm run doctor` | Offline diagnostics for local installation, backup, and bundle integrity |
| `npm run patch:restart` | Apply local build to your installed Antigravity and restart it |
| `npm run unpatch` | Restore factory `app.asar.bak` and original shortcuts |

---

## Project Invariants (Required for All PRs)

Every pull request is automatically verified against our core architecture & security guarantees:

1. **Zero open ports & zero daemons:** no HTTP servers, no CDP (`9222`), no background processes.
2. **Zero network calls & zero `eval` in UI bundle:** `dist/ru-localization.js` must not use `fetch`, `XMLHttpRequest`, `WebSocket`, `eval`, or `new Function`.
3. **Single dependency policy:** `@electron/asar` remains the sole npm dependency.
4. **Clean-room & MIT-compatible:** only submit original work or properly attributed MIT-compatible code.
5. **Pass all checks:** `npm run lint` and `npm test` must pass with 0 errors.
6. **ASCII-only `install.ps1`:** keep `install.ps1` pure 7-bit ASCII without UTF-8 BOM for Windows PowerShell 5.1 compatibility.

---

## Pull Request Checklist

- Keep PRs focused and surgical (avoid unrelated refactors).
- Add or update unit tests in `test.cjs` for new behavior or bug fixes.
- If adding UI controls, provide both Russian and English labels (`bindPanelText`).
- Confirm `npm test` passes locally before opening the PR.
