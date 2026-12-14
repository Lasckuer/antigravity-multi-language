# Accessibility Statement / Доступность интерфейса

**Antigravity RU** aims to keep every visual theme, panel, and productivity widget usable across keyboards, reduced-motion preferences, high-contrast modes, and daylight/dark environments.

## Built-in Accessibility Support

- **Reduced Motion (`prefers-reduced-motion: reduce`):** automatically pauses all live Canvas2D wallpapers (Aether Cipher, Neural Matrix, Optical Prism), ambient particle FX, Prism Composer Aura rotation, and CSS animations while keeping static visual clarity.
- **High Contrast / Forced Colors (`forced-colors: active`):** disables decorative optical filters and backdrop blurs so Windows High Contrast / OS forced-color palettes remain fully legible.
- **Native Color Schemes (`color-scheme: light` / `dark`):** both dark themes and daylight themes (`Warm Paper`, `Frost Light`) set native `color-scheme` and maintain WCAG-checked text contrast.
- **Keyboard Navigation & Shortcuts:**
  - Settings panel tabs support `ArrowLeft` / `ArrowRight` / `Home` / `End` and `Esc` to close, with `role="tablist"`, `role="tab"`, `aria-selected`, and `role="switch"` / `aria-checked`.
  - Global hotkeys: `Alt+Shift+L` (`RU ↔ EN`), `Alt+Shift+H` (Privacy Curtain), `Alt+Shift+Q` (Quick Snippets & Scratchpad), `Alt+Shift+B` (Bookmarks), `Alt+Shift+M` (Markdown export), `Alt+↑` / `Alt+↓` (jump between prompts).
- **Adjustable Typography:** configurable chat font scale (`90%`–`120%`), chat width (`Auto` / `Wide` / `Full`), and local UI/code font selectors.

## Known Limitations & Feedback

Because Antigravity RU enhances a third-party Electron UI, upstream DOM changes may occasionally affect focus or contrast in specific panels. If you encounter any accessibility barrier, please open an issue via [GitHub Issues](https://github.com/Lasckuer/antigravity-ru/issues/new?template=bug_report.yml) so we can fix it.
