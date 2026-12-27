// Local settings store & Dev-Russian terminology preset (100% local, zero network)
// 3-tier persistence:
//   1. Electron native app_storage.json (via allowlisted window.__antigravity_ru_storage in preload.js)
//   2. Host-scoped document.cookie (survives Antigravity's random localhost:<port> changes)
//   3. localStorage (same-origin cache & cross-window sync)

const AGY_SETTINGS_STORAGE_KEY = 'antigravity_ru_settings_v1';
const AGY_CUSTOM_CSS_STORAGE_KEY = 'antigravity_ru_custom_css_v1';

const AGY_DEFAULT_SETTINGS = Object.freeze({
    devRussian: false,
    secretGuard: true,
    chatWidth: 'default', // 'default' | 'wide' | 'full'
    hideUpgradeBanner: false,
    hideMicButton: false,
    chatFontScale: '100', // '90' | '100' | '110' | '120'
    uiFont: 'default', // 'default' | local font family name
    codeFont: 'default', // 'default' | local monospace font family name
    codeLigatures: true,
    codeFolding: true,
    codePreview: true,
    turnNav: true,
    turnMinimap: true,
    quickChips: true,
    theme: 'default', // 'default' | 'obsidian-glass' | 'midnight-nebula' | 'emerald-terminal' | 'warm-night' | 'warm-paper' | 'frost-light'
    accent: 'blue', // 'blue' | 'violet' | 'emerald' | 'amber' | 'rose' | 'cyan'
    wallpaper: 'none', // 'none' | 'aether-cipher' | 'optical-prism' | 'neural-matrix' | 'prism-waves' | 'deep-nebula' | 'synth-grid' | 'custom'
    wallpaperOpacity: '35', // '20' | '35' | '50' | '65'
    wallpaperBlur: '0', // '0' | '4' | '10' | '18'
    ambientFx: 'none', // 'none' | 'fireflies' | 'stardust' | 'constellation' | 'sakura' | 'aurora'
    ambientIntensity: 'medium', // 'subtle' | 'medium' | 'vivid'
    composerGlow: false,
    cursorGlow: false,
    typingSparks: false,
    promptTokens: true,
    commandShield: true,
    privacyCurtain: false,
    sidebarBeam: true,
    timeOfDayTheme: false,
    chatBookmarks: true,
    ruSearch: true,
    liveTranslate: true,
    sessionStats: true,
    hideCornerPill: false,
    autoHidePill: false,
    autoCheckUpdates: true
});

const VALID_FONT_SCALES = new Set(['90', '100', '110', '120']);
const VALID_THEMES = new Set(['default', 'obsidian-glass', 'midnight-nebula', 'emerald-terminal', 'warm-night', 'warm-paper', 'frost-light']);
const VALID_ACCENTS = new Set(['blue', 'violet', 'emerald', 'amber', 'rose', 'cyan']);
const VALID_WALLPAPERS = new Set(['none', 'aether-cipher', 'optical-prism', 'neural-matrix', 'prism-waves', 'deep-nebula', 'synth-grid', 'custom']);
const VALID_WALLPAPER_OPACITIES = new Set(['20', '35', '50', '65']);
const VALID_WALLPAPER_BLURS = new Set(['0', '4', '10', '18']);
const VALID_AMBIENT_FX = new Set(['none', 'fireflies', 'stardust', 'constellation', 'sakura', 'aurora']);
const VALID_AMBIENT_INTENSITIES = new Set(['subtle', 'medium', 'vivid']);

const AGY_UI_FONT_PRESETS = Object.freeze([
    { id: 'default', label: 'Стандарт', labelEn: 'Default' },
    { id: 'Inter', label: 'Inter', labelEn: 'Inter' },
    { id: 'Geist', label: 'Geist', labelEn: 'Geist' },
    { id: 'Segoe UI', label: 'Segoe UI', labelEn: 'Segoe UI' },
    { id: 'IBM Plex Sans', label: 'IBM Plex Sans', labelEn: 'IBM Plex Sans' }
]);

const AGY_CODE_FONT_PRESETS = Object.freeze([
    { id: 'default', label: 'Стандарт', labelEn: 'Default' },
    { id: 'JetBrains Mono', label: 'JetBrains Mono', labelEn: 'JetBrains Mono' },
    { id: 'Fira Code', label: 'Fira Code', labelEn: 'Fira Code' },
    { id: 'Cascadia Code', label: 'Cascadia Code', labelEn: 'Cascadia Code' },
    { id: 'Geist Mono', label: 'Geist Mono', labelEn: 'Geist Mono' }
]);

function sanitizeLocalFontName(raw) {
    if (typeof raw !== 'string') return 'default';
    const clean = raw.trim().replace(/\s+/g, ' ');
    if (!clean || clean.toLowerCase() === 'default') return 'default';
    if (!/^[A-Za-z0-9 _.-]{1,48}$/.test(clean)) return 'default';
    return clean;
}

function decodeCssEscapes(str) {
    if (typeof str !== 'string' || !str.includes('\\')) return str || '';
    return str
        .replace(/\\\r?\n/g, '')
        .replace(/\\([0-9a-fA-F]{1,6})(?:\r\n|[ \t\r\n\f])?/g, (_, hex) => {
            const cp = parseInt(hex, 16);
            if (!Number.isFinite(cp) || cp <= 0 || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)) return '\ufffd';
            return String.fromCodePoint(cp);
        })
        .replace(/\\([^\r\n0-9a-fA-F])/g, '$1');
}

function findCssBalancedEnd(str, startIdx, openChar, closeChar) {
    let depth = 1;
    let quote = '';
    for (let i = startIdx; i < str.length; i++) {
        const ch = str[i];
        if (ch === '\\') {
            i++;
            continue;
        }
        if (quote) {
            if (ch === quote) quote = '';
            continue;
        }
        if (ch === '"' || ch === "'") {
            quote = ch;
        } else if (ch === openChar) {
            depth++;
        } else if (ch === closeChar) {
            depth--;
            if (depth === 0) return i;
        }
    }
    return str.length;
}

function findCssAtRuleEnd(str, startIdx) {
    let parenDepth = 0;
    let quote = '';
    for (let i = startIdx; i < str.length; i++) {
        const ch = str[i];
        if (ch === '\\') {
            i++;
            continue;
        }
        if (quote) {
            if (ch === quote) quote = '';
            continue;
        }
        if (ch === '"' || ch === "'") {
            quote = ch;
        } else if (ch === '(') {
            parenDepth++;
        } else if (ch === ')') {
            if (parenDepth > 0) parenDepth--;
        } else if (parenDepth === 0 && ch === ';') {
            return i + 1;
        } else if (parenDepth === 0 && ch === '{') {
            const blockEnd = findCssBalancedEnd(str, i + 1, '{', '}');
            return Math.min(str.length, blockEnd + 1);
        }
    }
    return str.length;
}

const AGY_SAFE_CSS_DATA_URI_RE = /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;
const AGY_CSS_AT_RULE_RE = /(?:@|\\0*40(?:\r\n|[ \t\r\n\f])?|\\@)((?:\\[0-9a-fA-F]{1,6}(?:\r\n|[ \t\r\n\f])?|\\[^\r\n]|[A-Za-z0-9_-])+)/g;
const AGY_CSS_FUNC_RE = /((?:\\[0-9a-fA-F]{1,6}(?:\r\n|[ \t\r\n\f])?|\\[^\r\n]|[A-Za-z0-9_-])+)\s*\(/g;

function sanitizeCustomCss(raw) {
    if (typeof raw !== 'string') return '';
    let css = raw.replace(/\r\n/g, '\n').replace(/\0/g, '').slice(0, 16384);
    // Strip all CSS comments (including unclosed trailing comments) so tokens cannot be split via /**/
    css = css.replace(/\/\*[\s\S]*?(?:\*\/|$)/g, '');
    css = css.replace(/<\s*\/?\s*style[^>]*>?/gi, '');

    // Pass 1: Block @import / @charset / @namespace (including hex-escaped forms like @\69mport)
    let out = '';
    let cursor = 0;
    AGY_CSS_AT_RULE_RE.lastIndex = 0;
    let m;
    while ((m = AGY_CSS_AT_RULE_RE.exec(css)) !== null) {
        if (m.index < cursor) continue;
        const atName = decodeCssEscapes(m[1]).toLowerCase();
        if (atName === 'import' || atName === 'charset' || atName === 'namespace') {
            out += css.slice(cursor, m.index);
            cursor = findCssAtRuleEnd(css, m.index + m[0].length);
            AGY_CSS_AT_RULE_RE.lastIndex = cursor;
        }
    }
    out += css.slice(cursor);
    css = out;

    // Pass 2: Neutralize image-set() / -webkit-image-set() / expression() / src() and allowlist url()
    out = '';
    cursor = 0;
    AGY_CSS_FUNC_RE.lastIndex = 0;
    while ((m = AGY_CSS_FUNC_RE.exec(css)) !== null) {
        if (m.index < cursor) continue;
        const fnName = decodeCssEscapes(m[1]).trim().toLowerCase();
        if (fnName === 'image-set' || fnName === '-webkit-image-set' || fnName === 'expression' || fnName === 'src') {
            const openEnd = m.index + m[0].length;
            const closeIdx = findCssBalancedEnd(css, openEnd, '(', ')');
            out += css.slice(cursor, m.index) + 'none';
            cursor = Math.min(css.length, closeIdx + 1);
            AGY_CSS_FUNC_RE.lastIndex = cursor;
        } else if (fnName === 'url') {
            const openEnd = m.index + m[0].length;
            const closeIdx = findCssBalancedEnd(css, openEnd, '(', ')');
            let inner = css.slice(openEnd, closeIdx).trim();
            if ((inner.startsWith('"') && inner.endsWith('"')) || (inner.startsWith("'") && inner.endsWith("'"))) {
                inner = inner.slice(1, -1);
            }
            const decodedUri = decodeCssEscapes(inner).replace(/\s+/g, '');
            if (AGY_SAFE_CSS_DATA_URI_RE.test(decodedUri)) {
                out += css.slice(cursor, Math.min(css.length, closeIdx + 1));
            } else {
                out += css.slice(cursor, m.index) + 'url(about:invalid)';
            }
            cursor = Math.min(css.length, closeIdx + 1);
            AGY_CSS_FUNC_RE.lastIndex = cursor;
        }
    }
    out += css.slice(cursor);
    css = out;

    // Pass 3: Block legacy binding/behavior properties and any residual style-tag breakout
    css = css.replace(/(?:^|[;\s{}])(?:-moz-binding|behavior)\s*:[^;{}]*/gi, '');
    css = css.replace(/<\s*\/?\s*style[^>]*>?/gi, '');
    return css.trim();
}

function readCookieValue(name) {
    try {
        if (typeof document === 'undefined' || typeof document.cookie !== 'string' || !document.cookie) return null;
        const prefix = name + '=';
        const parts = document.cookie.split(';');
        for (let i = 0; i < parts.length; i++) {
            const p = parts[i].trim();
            if (p.startsWith(prefix)) {
                return decodeURIComponent(p.slice(prefix.length));
            }
        }
    } catch {}
    return null;
}

function writeCookieValue(name, value) {
    try {
        if (typeof document !== 'undefined') {
            document.cookie = `${name}=${encodeURIComponent(String(value))}; path=/; max-age=31536000; SameSite=Lax`;
            return true;
        }
    } catch {}
    return false;
}

function readPersistentKey(key) {
    // Tier 1: Native Electron app_storage.json (allowlisted)
    try {
        if (typeof window !== 'undefined' && window.__antigravity_ru_storage && typeof window.__antigravity_ru_storage.getItemSync === 'function') {
            const v = window.__antigravity_ru_storage.getItemSync(key);
            if (v !== null && v !== undefined && v !== '') return String(v);
        }
    } catch {}

    // Tier 2: Host-scoped cookie (port-independent across localhost:<random-port>)
    const fromCookie = readCookieValue(key);
    if (fromCookie !== null && fromCookie !== '') return fromCookie;

    // Tier 3: localStorage fallback
    try {
        if (typeof localStorage !== 'undefined') {
            const v = localStorage.getItem(key);
            if (v !== null && v !== '') return v;
        }
    } catch {}

    return null;
}

const AGY_COOKIE_MIRROR_KEYS = new Set(['antigravity_ru_lang', 'antigravity_ru_last_lang', AGY_SETTINGS_STORAGE_KEY]);

function writePersistentKey(key, value) {
    const strVal = String(value);
    try {
        if (typeof window !== 'undefined' && window.__antigravity_ru_storage && typeof window.__antigravity_ru_storage.setItem === 'function') {
            window.__antigravity_ru_storage.setItem(key, strVal);
        }
    } catch {}

    if (AGY_COOKIE_MIRROR_KEYS.has(key) && strVal.length <= 3500) {
        writeCookieValue(key, strVal);
    }

    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(key, strVal);
        }
    } catch {}
}

// Technical Git/IDE/AI terms kept in English when "Dev-русский" preset is enabled
const DEV_RUSSIAN_KEEP_EN = new Set([
    'commit', 'commits', 'push', 'pull', 'fetch', 'branch', 'branches', 'merge', 'rebase', 'stash',
    'diff', 'diffs', 'fork', 'clone', 'checkout', 'cherry-pick', 'tag', 'tags', 'stage', 'staged',
    'unstaged', 'untracked', 'pull request', 'pull requests', 'pr', 'issue', 'issues', 'repository',
    'repositories', 'repo', 'remote', 'origin', 'upstream', 'head', 'worktree', 'submodule',
    'workspace', 'workspaces', 'terminal', 'terminals', 'debug', 'debugger', 'breakpoint', 'breakpoints',
    'build', 'rebuild', 'bundle', 'lint', 'linter', 'format', 'formatter', 'deploy', 'deployment',
    'refactor', 'refactoring', 'snippet', 'snippets', 'extension', 'extensions', 'plugin', 'plugins',
    'skill', 'skills', 'hook', 'hooks', 'mcp', 'mcp server', 'mcp servers', 'workflow', 'workflows',
    'agent', 'agents', 'subagent', 'subagents', 'prompt', 'prompts', 'token', 'tokens', 'context',
    'checkpoint', 'checkpoints', 'artifact', 'artifacts', 'sandbox', 'preview', 'logs', 'console',
    'output', 'problems', 'outline', 'timeline', 'minimap', 'explorer', 'source control', 'run and debug',
    'settings', 'markdown', 'json', 'yaml', 'regex', 'api', 'cli', 'sdk', 'ssh', 'wsl', 'docker'
]);

function sanitizeAgySettings(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const width = src.chatWidth === 'wide' || src.chatWidth === 'full' ? src.chatWidth : 'default';
    const rawScale = src.chatFontScale !== undefined && src.chatFontScale !== null ? String(src.chatFontScale) : '100';
    const fontScale = VALID_FONT_SCALES.has(rawScale) ? rawScale : '100';
    const theme = typeof src.theme === 'string' && VALID_THEMES.has(src.theme) ? src.theme : 'default';
    const accent = typeof src.accent === 'string' && VALID_ACCENTS.has(src.accent) ? src.accent : 'blue';
    const wallpaper = typeof src.wallpaper === 'string' && VALID_WALLPAPERS.has(src.wallpaper) ? src.wallpaper : 'none';
    const rawWpOp = src.wallpaperOpacity !== undefined && src.wallpaperOpacity !== null ? String(src.wallpaperOpacity) : '35';
    const wallpaperOpacity = VALID_WALLPAPER_OPACITIES.has(rawWpOp) ? rawWpOp : '35';
    const rawWpBlur = src.wallpaperBlur !== undefined && src.wallpaperBlur !== null ? String(src.wallpaperBlur) : '0';
    const wallpaperBlur = VALID_WALLPAPER_BLURS.has(rawWpBlur) ? rawWpBlur : '0';
    const ambientFx = typeof src.ambientFx === 'string' && VALID_AMBIENT_FX.has(src.ambientFx) ? src.ambientFx : 'none';
    const ambientIntensity = typeof src.ambientIntensity === 'string' && VALID_AMBIENT_INTENSITIES.has(src.ambientIntensity)
        ? src.ambientIntensity
        : 'medium';
    return {
        devRussian: Boolean(src.devRussian),
        secretGuard: src.secretGuard === undefined ? true : Boolean(src.secretGuard),
        chatWidth: width,
        hideUpgradeBanner: Boolean(src.hideUpgradeBanner),
        hideMicButton: Boolean(src.hideMicButton),
        chatFontScale: fontScale,
        uiFont: sanitizeLocalFontName(src.uiFont),
        codeFont: sanitizeLocalFontName(src.codeFont),
        codeLigatures: src.codeLigatures === undefined ? true : Boolean(src.codeLigatures),
        codeFolding: src.codeFolding === undefined ? true : Boolean(src.codeFolding),
        codePreview: src.codePreview === undefined ? true : Boolean(src.codePreview),
        turnNav: src.turnNav === undefined ? true : Boolean(src.turnNav),
        turnMinimap: src.turnMinimap === undefined ? true : Boolean(src.turnMinimap),
        quickChips: src.quickChips === undefined ? true : Boolean(src.quickChips),
        theme,
        accent,
        wallpaper,
        wallpaperOpacity,
        wallpaperBlur,
        ambientFx,
        ambientIntensity,
        composerGlow: Boolean(src.composerGlow),
        cursorGlow: Boolean(src.cursorGlow),
        typingSparks: Boolean(src.typingSparks),
        promptTokens: src.promptTokens === undefined ? true : Boolean(src.promptTokens),
        commandShield: src.commandShield === undefined ? true : Boolean(src.commandShield),
        privacyCurtain: Boolean(src.privacyCurtain),
        sidebarBeam: src.sidebarBeam === undefined ? true : Boolean(src.sidebarBeam),
        timeOfDayTheme: Boolean(src.timeOfDayTheme),
        chatBookmarks: src.chatBookmarks === undefined ? true : Boolean(src.chatBookmarks),
        ruSearch: src.ruSearch === undefined ? true : Boolean(src.ruSearch),
        liveTranslate: src.liveTranslate === undefined ? true : Boolean(src.liveTranslate),
        sessionStats: src.sessionStats === undefined ? true : Boolean(src.sessionStats),
        hideCornerPill: Boolean(src.hideCornerPill),
        autoHidePill: Boolean(src.autoHidePill),
        autoCheckUpdates: src.autoCheckUpdates === undefined ? true : Boolean(src.autoCheckUpdates)
    };
}

let currentAgySettings = sanitizeAgySettings(AGY_DEFAULT_SETTINGS);

function loadAgySettings() {
    try {
        const raw = readPersistentKey(AGY_SETTINGS_STORAGE_KEY);
        if (raw) {
            currentAgySettings = sanitizeAgySettings(JSON.parse(raw));
            return currentAgySettings;
        }
    } catch {}
    currentAgySettings = sanitizeAgySettings(AGY_DEFAULT_SETTINGS);
    return currentAgySettings;
}

loadAgySettings();

function getAgySettings() {
    return Object.assign({}, currentAgySettings);
}

function updateAgySettings(patch, persist = true) {
    const prev = currentAgySettings;
    currentAgySettings = sanitizeAgySettings(Object.assign({}, prev, patch || {}));

    if (persist) {
        writePersistentKey(AGY_SETTINGS_STORAGE_KEY, JSON.stringify(currentAgySettings));
        if (typeof broadcastSettingsToSubframes === 'function') {
            broadcastSettingsToSubframes(currentAgySettings);
        }
    }

    if (prev.devRussian !== currentAgySettings.devRussian) {
        if (typeof regexTranslationCache !== 'undefined') regexTranslationCache.clear();
        if (typeof document !== 'undefined' && document.body && !isEnglishMode()) {
            stopObserving();
            restoreOriginalTree();
            translateTree(document.body);
            startObserving();
        }
    }

    if (typeof applyZenUiStyles === 'function') {
        applyZenUiStyles(currentAgySettings);
    }
    if (typeof applyVisualSuite === 'function') {
        applyVisualSuite(currentAgySettings);
    }
    if (typeof syncSecretGuardState === 'function') {
        syncSecretGuardState(currentAgySettings.secretGuard);
    }
    if (typeof syncNeuralPulseState === 'function') {
        syncNeuralPulseState(currentAgySettings.wallpaper === 'neural-matrix');
    }
    if (typeof syncPromptMeterState === 'function') {
        syncPromptMeterState(currentAgySettings.promptTokens !== false);
    }
    if (typeof syncPrivacyShieldState === 'function') {
        syncPrivacyShieldState(currentAgySettings.commandShield !== false, Boolean(currentAgySettings.privacyCurtain));
    }
    if (typeof syncSidebarPulseState === 'function') {
        syncSidebarPulseState(currentAgySettings.sidebarBeam !== false);
    }
    if (typeof syncChatToolsState === 'function') {
        syncChatToolsState(currentAgySettings.chatBookmarks !== false);
    }
    if (typeof syncRuSearchState === 'function') {
        syncRuSearchState(currentAgySettings.ruSearch !== false);
    }
    if (typeof syncLiveTranslateState === 'function') {
        syncLiveTranslateState(currentAgySettings.liveTranslate !== false);
    }
    if (typeof syncSessionStatsState === 'function') {
        syncSessionStatsState(currentAgySettings.sessionStats !== false);
    }
    if (typeof syncTurnMinimapState === 'function') {
        syncTurnMinimapState(currentAgySettings.turnMinimap !== false);
    }
    if (typeof syncCodePreviewState === 'function') {
        syncCodePreviewState(currentAgySettings.codePreview !== false);
    }
    if (typeof syncQuickChipsState === 'function') {
        syncQuickChipsState(currentAgySettings.quickChips !== false);
    }
    if (typeof syncAgyUpdatePolling === 'function') {
        syncAgyUpdatePolling(currentAgySettings.autoCheckUpdates !== false);
    }
    if (typeof syncSettingsPanelUi === 'function') {
        syncSettingsPanelUi();
    }
    if (typeof syncNativeSettingsPage === 'function') {
        syncNativeSettingsPage(true);
    }

    return getAgySettings();
}

function isDevRussianKeptTerm(lowerKey) {
    if (!currentAgySettings.devRussian || !lowerKey) return false;
    return DEV_RUSSIAN_KEEP_EN.has(lowerKey);
}

function exportAgySettingsJson() {
    const payload = {
        format: 'antigravity-ru-settings',
        schema: 1,
        version: typeof AGY_RU_VERSION === 'string' ? AGY_RU_VERSION : '',
        lang: typeof getSavedLanguage === 'function' ? getSavedLanguage() : 'ru',
        settings: getAgySettings()
    };
    return JSON.stringify(payload, null, 2);
}

function importAgySettingsJson(rawText) {
    const isRu = typeof isRussianMode === 'function' ? isRussianMode() : true;
    try {
        const parsed = typeof rawText === 'string' ? JSON.parse(rawText) : rawText;
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            return { ok: false, error: isRu ? 'Некорректный JSON настроек' : 'Invalid settings JSON' };
        }
        const cfgObj = parsed.settings && typeof parsed.settings === 'object' && !Array.isArray(parsed.settings)
            ? parsed.settings
            : parsed;
        const nextSettings = updateAgySettings(sanitizeAgySettings(cfgObj), true);
        const importedLang = typeof normalizeLanguageCode === 'function'
            ? normalizeLanguageCode(parsed.lang)
            : ((parsed.lang === 'ru' || parsed.lang === 'en') ? parsed.lang : null);
        if (importedLang && typeof applyLanguageMode === 'function') {
            applyLanguageMode(importedLang, true);
        }
        return { ok: true, settings: nextSettings };
    } catch (e) {
        return { ok: false, error: (e && e.message) || (isRu ? 'Ошибка разбора JSON' : 'JSON parse error') };
    }
}

const AGY_STYLE_CODE_PREFIX = 'AGY-STYLE:';
const AGY_STYLE_CODE_KEYS = [
    'theme', 'accent', 'wallpaper', 'wallpaperOpacity', 'wallpaperBlur',
    'ambientFx', 'ambientIntensity', 'composerGlow', 'cursorGlow', 'typingSparks',
    'timeOfDayTheme', 'chatWidth', 'chatFontScale', 'uiFont', 'codeFont',
    'codeLigatures', 'hideMicButton'
];

let currentAgyCustomCss = '';

function loadCustomCss() {
    const raw = readPersistentKey(AGY_CUSTOM_CSS_STORAGE_KEY);
    currentAgyCustomCss = sanitizeCustomCss(raw || '');
    return currentAgyCustomCss;
}
loadCustomCss();

function getCustomCss() {
    return currentAgyCustomCss;
}

function setCustomCss(rawCss, persist = true) {
    currentAgyCustomCss = sanitizeCustomCss(rawCss || '');
    if (persist) {
        writePersistentKey(AGY_CUSTOM_CSS_STORAGE_KEY, currentAgyCustomCss);
    }
    if (typeof applyCustomCssStyle === 'function') {
        applyCustomCssStyle(currentAgyCustomCss);
    }
    return currentAgyCustomCss;
}

function agyBase64UrlEncode(str) {
    const utf8 = encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    let out = '';
    for (let i = 0; i < utf8.length; i += 3) {
        const b0 = utf8.charCodeAt(i);
        const has1 = i + 1 < utf8.length;
        const has2 = i + 2 < utf8.length;
        const b1 = has1 ? utf8.charCodeAt(i + 1) : 0;
        const b2 = has2 ? utf8.charCodeAt(i + 2) : 0;
        const n = (b0 << 16) | (b1 << 8) | b2;
        out += chars[(n >> 18) & 63];
        out += chars[(n >> 12) & 63];
        if (has1) out += chars[(n >> 6) & 63];
        if (has2) out += chars[n & 63];
    }
    return out;
}

function agyBase64UrlDecode(b64) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    const clean = String(b64 || '').replace(/[^A-Za-z0-9\-_]/g, '');
    if (!clean) return '';
    let bin = '';
    for (let i = 0; i < clean.length; i += 4) {
        const c0 = chars.indexOf(clean[i]);
        const c1 = i + 1 < clean.length ? chars.indexOf(clean[i + 1]) : -1;
        const c2 = i + 2 < clean.length ? chars.indexOf(clean[i + 2]) : -1;
        const c3 = i + 3 < clean.length ? chars.indexOf(clean[i + 3]) : -1;
        if (c0 < 0 || c1 < 0) break;
        bin += String.fromCharCode(((c0 << 2) | (c1 >> 4)) & 255);
        if (c2 >= 0) bin += String.fromCharCode((((c1 & 15) << 4) | (c2 >> 2)) & 255);
        if (c3 >= 0) bin += String.fromCharCode((((c2 & 3) << 6) | c3) & 255);
    }
    let pct = '';
    for (let i = 0; i < bin.length; i++) {
        pct += '%' + bin.charCodeAt(i).toString(16).padStart(2, '0');
    }
    return decodeURIComponent(pct);
}

function encodeStyleCode(settingsOverride, includeCss = true) {
    const cfg = settingsOverride ? sanitizeAgySettings(settingsOverride) : getAgySettings();
    const compact = {};
    for (let i = 0; i < AGY_STYLE_CODE_KEYS.length; i++) {
        const k = AGY_STYLE_CODE_KEYS[i];
        if (cfg[k] !== AGY_DEFAULT_SETTINGS[k]) {
            compact[k] = cfg[k];
        }
    }
    const payload = { v: 2, s: compact };
    if (includeCss) {
        const css = getCustomCss();
        if (css && css.length <= 4096) payload.css = css;
    }
    return AGY_STYLE_CODE_PREFIX + agyBase64UrlEncode(JSON.stringify(payload));
}

function applyStyleCode(rawCode) {
    const isRu = typeof isRussianMode === 'function' ? isRussianMode() : true;
    try {
        const trimmed = String(rawCode || '').trim();
        if (!trimmed.startsWith(AGY_STYLE_CODE_PREFIX)) {
            return { ok: false, error: isRu ? 'Код стиля должен начинаться с AGY-STYLE:' : 'Style code must start with AGY-STYLE:' };
        }
        const jsonStr = agyBase64UrlDecode(trimmed.slice(AGY_STYLE_CODE_PREFIX.length));
        const parsed = JSON.parse(jsonStr);
        if (!parsed || typeof parsed !== 'object' || typeof parsed.s !== 'object' || Array.isArray(parsed.s)) {
            return { ok: false, error: isRu ? 'Некорректный формат кода стиля' : 'Invalid style code format' };
        }
        const patch = {};
        for (let i = 0; i < AGY_STYLE_CODE_KEYS.length; i++) {
            const k = AGY_STYLE_CODE_KEYS[i];
            patch[k] = Object.prototype.hasOwnProperty.call(parsed.s, k) ? parsed.s[k] : AGY_DEFAULT_SETTINGS[k];
        }
        const next = updateAgySettings(patch, true);
        let hasCustomCss = false;
        if (typeof parsed.css === 'string') {
            setCustomCss(parsed.css, true);
            hasCustomCss = Boolean(getCustomCss());
        }
        return { ok: true, settings: next, hasCustomCss };
    } catch (e) {
        return { ok: false, error: (e && e.message) || (isRu ? 'Ошибка декодирования кода стиля' : 'Failed to decode style code') };
    }
}

if (typeof window !== 'undefined') {
    window.__antigravity_ru_settings = {
        get: getAgySettings,
        update: (patch) => updateAgySettings(patch, true),
        reset: () => {
            setCustomCss('', true);
            return updateAgySettings(AGY_DEFAULT_SETTINGS, true);
        },
        exportJson: exportAgySettingsJson,
        importJson: importAgySettingsJson,
        encodeStyleCode,
        applyStyleCode,
        getCustomCss,
        setCustomCss: (css) => setCustomCss(css, true)
    };
}
