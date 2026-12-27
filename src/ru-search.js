// Reverse RU -> EN Search Assistant for Settings & Command Palette (MIT, 100% local, zero network)
// Lets users type Russian queries ("тема", "шрифт", "терминал", "квота") in Antigravity's English-indexed
// Settings search & Command Palette, offering instant 1-click / Tab English query chips from our 8,950+ dictionary.

const RU_SEARCH_CURATED = Object.freeze([
    ['тема', ['theme', 'color theme', 'dark mode']],
    ['шрифт', ['font', 'font size', 'font family', 'font ligatures']],
    ['размер шрифта', ['font size', 'zoom']],
    ['терминал', ['terminal', 'shell', 'integrated terminal']],
    ['звук', ['sound', 'audio', 'notification sound', 'chime']],
    ['горячие клавиши', ['keyboard shortcuts', 'keybindings']],
    ['клавиши', ['keybindings', 'keyboard shortcuts']],
    ['автосохранение', ['auto save', 'files.autoSave']],
    ['сохранение', ['save', 'auto save', 'format on save']],
    ['форматирование', ['format', 'formatter', 'format on save']],
    ['перенос строк', ['word wrap', 'wrap']],
    ['отступ', ['tab size', 'indent', 'insert spaces']],
    ['прокси', ['proxy', 'http.proxy']],
    ['квота', ['usage', 'quota', 'plan', 'credits']],
    ['лимит', ['usage', 'limit', 'quota']],
    ['модель', ['model', 'gemini', 'claude']],
    ['расширения', ['extensions', 'marketplace']],
    ['плагины', ['plugins', 'extensions', 'mcp']],
    ['навыки', ['skills', 'workflows']],
    ['язык', ['language', 'locale', 'display language']],
    ['уведомления', ['notifications', 'alerts', 'sound']],
    ['обновление', ['update', 'auto update', 'release']],
    ['обновления', ['update', 'auto update']],
    ['безопасность', ['security', 'sandbox', 'approval', 'trust']],
    ['песочница', ['sandbox', 'terminal policy']],
    ['браузер', ['browser', 'preview']],
    ['поиск', ['search', 'find', 'replace']],
    ['ветка', ['branch', 'git branch']],
    ['коммит', ['commit', 'git commit']],
    ['курсор', ['cursor', 'cursor blinking', 'cursor style']],
    ['миникарта', ['minimap', 'editor.minimap']],
    ['мини-карта', ['minimap', 'editor.minimap']],
    ['лигатуры', ['font ligatures', 'ligatures']],
    ['масштаб', ['zoom', 'window.zoomLevel']],
    ['приватность', ['telemetry', 'privacy', 'diagnostics']],
    ['телеметрия', ['telemetry', 'crash reporter']],
    ['боковая панель', ['sidebar', 'side bar', 'activity bar']],
    ['вкладки', ['tabs', 'tab bar']],
    ['история', ['history', 'timeline', 'conversations']],
    ['диалог', ['conversation', 'chat']],
    ['чат', ['chat', 'agent', 'composer']],
    ['агент', ['agent', 'subagent', 'autonomy']],
    ['политика', ['policy', 'auto run', 'approval']],
    ['правила', ['rules', 'instructions']],
    ['память', ['memory', 'context']],
    ['контекст', ['context', 'compact', 'tokens']],
    ['аккаунт', ['account', 'sign out', 'profile']],
    ['выход', ['sign out', 'quit', 'close']],
    ['сброс', ['reset', 'restore defaults']],
    ['отладка', ['debug', 'debugger', 'breakpoints']],
    ['проблемы', ['problems', 'diagnostics']],
    ['файлы', ['files', 'explorer', 'exclude']],
    ['проводник', ['explorer', 'files']],
    ['гит', ['git', 'source control']],
    ['терминальный', ['terminal', 'shell']],
    ['автозапуск', ['auto run', 'terminal']],
    ['подтверждение', ['approval', 'confirm', 'ask']]
]);

const CYRILLIC_CHECK_RE = /[а-яёА-ЯЁіїєґІЇЄҐўЎ]{2,}/;
const NON_ASCII_QUERY_RE = /(?:[а-яёА-ЯЁіїєґІЇЄҐўЎ]{2,}|[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u0e00-\u0e7f\u0900-\u097f]{1,})/;
const SEARCH_INPUT_HINT_RE = /search|find|filter|command|setting|palette|type\s+to|поиск|найти|фильтр|команд|настро|введите/i;

let ruReverseEntries = null; // Lazy-built Array<{ ru: string, en: string }>
let ruReverseBuiltLang = '';

function buildReverseSearchIndex() {
    const curLang = typeof getSavedLanguage === 'function' ? getSavedLanguage() : 'ru';
    if (ruReverseEntries && ruReverseBuiltLang === curLang) return ruReverseEntries;
    const out = [];
    const seen = new Set();

    // 1. High-priority curated IDE terms first (Russian mode)
    if (curLang === 'ru') {
        for (let i = 0; i < RU_SEARCH_CURATED.length; i++) {
            const [ruKey, enList] = RU_SEARCH_CURATED[i];
            for (let j = 0; j < enList.length; j++) {
                const pair = `${ruKey}\0${enList[j]}`;
                if (!seen.has(pair)) {
                    seen.add(pair);
                    out.push({ ru: ruKey, en: enList[j], curated: true });
                }
            }
        }
    }

    // 2. Full reverse index from active localization dictionary (or Russian default when in EN)
    const activeDict = (typeof getActiveDictionary === 'function' && getActiveDictionary())
        || (typeof translationDictionary === 'object' ? translationDictionary : null);
    if (activeDict) {
        const keys = Object.keys(activeDict);
        for (let i = 0; i < keys.length; i++) {
            const en = keys[i];
            if (!en || en.length < 2 || en.length > 42) continue;
            if (/[\r\n{}<>]/.test(en)) continue;
            const locRaw = activeDict[en];
            if (typeof locRaw !== 'string' || locRaw.length < 1 || locRaw.length > 64) continue;
            const loc = locRaw.trim().toLowerCase();
            if (!NON_ASCII_QUERY_RE.test(loc)) continue;
            const pair = `${loc}\0${en}`;
            if (seen.has(pair)) continue;
            seen.add(pair);
            out.push({ ru: loc, en, curated: false });
        }
    }

    ruReverseEntries = out;
    ruReverseBuiltLang = curLang;
    return out;
}

function queryReverseRuSearch(rawQuery, maxResults) {
    const q = String(rawQuery || '').trim().toLowerCase();
    if (!q || !NON_ASCII_QUERY_RE.test(q)) return [];
    if (CYRILLIC_CHECK_RE.test(q) && q.length < 2) return [];

    const limit = maxResults || 5;
    const index = buildReverseSearchIndex();
    const scored = [];
    const seenEn = new Set();

    for (let i = 0; i < index.length; i++) {
        const item = index[i];
        let score = 0;
        if (item.ru === q) {
            score = item.curated ? 120 : 95;
        } else if (item.ru.startsWith(q)) {
            score = item.curated ? 100 : 72;
        } else if (q.startsWith(item.ru) && item.ru.length >= 3) {
            score = item.curated ? 85 : 55;
        } else if (item.ru.includes(q)) {
            score = item.curated ? 78 : 48;
        } else {
            continue;
        }
        // Prefer concise, crisp English search keywords over long sentences
        score -= Math.min(25, Math.floor(item.en.length * 0.45));
        scored.push({ en: item.en, ru: item.ru, score });
    }

    scored.sort((a, b) => b.score - a.score || a.en.length - b.en.length);

    const results = [];
    for (let i = 0; i < scored.length && results.length < limit; i++) {
        const enLow = scored[i].en.toLowerCase();
        if (seenEn.has(enLow)) continue;
        seenEn.add(enLow);
        results.push(scored[i]);
    }
    return results;
}

const agyRuSearchState = {
    enabled: false,
    eventsBound: false,
    activeInput: null,
    activeResults: [],
    barEl: null,
    scanTimer: 0
};

function isReverseSearchInput(el) {
    if (!el || el.nodeType !== 1 || el.tagName !== 'INPUT') return false;
    if (el.closest && el.closest('#antigravity-ru-panel, #antigravity-ru-switcher-wrap, #antigravity-ru-collector, #antigravity-ru-secret-banner, #antigravity-ru-search-bar, .agy-ru-preview-card')) {
        return false;
    }
    const t = String(el.type || 'text').toLowerCase();
    if (t !== 'text' && t !== 'search') return false;
    const role = (el.getAttribute && el.getAttribute('role')) || '';
    const ph = (el.getAttribute && el.getAttribute('placeholder')) || '';
    const aria = (el.getAttribute && el.getAttribute('aria-label')) || '';
    if (t === 'search' || role === 'combobox' || role === 'searchbox') return true;
    if (SEARCH_INPUT_HINT_RE.test(ph) || SEARCH_INPUT_HINT_RE.test(aria)) return true;
    if (el.closest && el.closest('.quick-input-box, [role="dialog"], [class*="search"], [class*="setting"], [class*="palette"], [class*="command"]')) {
        return true;
    }
    return false;
}

function buildRuSearchCss() {
    return `
#antigravity-ru-search-bar {
    position: fixed;
    z-index: 2147483004;
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 5px;
    max-width: 460px;
    padding: 5px 8px;
    border-radius: 10px;
    border: 1px solid rgba(var(--agy-accent-rgb, 138, 180, 248), 0.36);
    background: rgba(14, 17, 26, 0.94);
    color: #e2e8f0;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    font-size: 11px;
    line-height: 1.25;
    backdrop-filter: blur(14px) saturate(145%);
    box-shadow: 0 10px 28px rgba(0, 0, 0, 0.52);
    user-select: none;
}
#antigravity-ru-search-bar[hidden] {
    display: none;
}
#antigravity-ru-search-bar .agy-rs-tag {
    font-size: 10px;
    font-weight: 700;
    color: var(--agy-accent, #8ab4f8);
    letter-spacing: 0.03em;
    padding-right: 2px;
}
#antigravity-ru-search-bar .agy-rs-chip {
    border: 1px solid rgba(255, 255, 255, 0.14);
    background: rgba(255, 255, 255, 0.06);
    color: #f8fafc;
    border-radius: 6px;
    padding: 3px 8px;
    min-height: 24px;
    font: inherit;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.14s ease, border-color 0.14s ease;
}
#antigravity-ru-search-bar .agy-rs-chip[data-primary="1"] {
    border-color: rgba(var(--agy-accent-rgb, 138, 180, 248), 0.52);
    background: rgba(var(--agy-accent-rgb, 138, 180, 248), 0.20);
}
#antigravity-ru-search-bar .agy-rs-chip:hover {
    background: rgba(var(--agy-accent-rgb, 138, 180, 248), 0.34);
    border-color: var(--agy-accent, #8ab4f8);
}
#antigravity-ru-search-bar .agy-rs-chip:focus-visible {
    outline: 2px solid var(--agy-accent, #8ab4f8);
    outline-offset: 2px;
}
#antigravity-ru-search-bar .agy-rs-hint {
    font-size: 10px;
    color: #94a3b8;
    margin-left: 2px;
}
@media (forced-colors: active) {
    #antigravity-ru-search-bar {
        backdrop-filter: none;
        border: 1px solid CanvasText;
    }
}
`;
}

function hideRuSearchBar() {
    agyRuSearchState.activeInput = null;
    agyRuSearchState.activeResults = [];
    if (agyRuSearchState.barEl) {
        agyRuSearchState.barEl.hidden = true;
        agyRuSearchState.barEl.setAttribute('hidden', '');
    }
}

function applyRuSearchReplacement(inputEl, enText) {
    if (!inputEl || !enText) return false;
    const ok = typeof writeEditableText === 'function'
        ? writeEditableText(inputEl, enText)
        : ((inputEl.value = enText), true);
    try {
        if (typeof inputEl.focus === 'function') inputEl.focus();
        if (typeof inputEl.setSelectionRange === 'function') {
            inputEl.setSelectionRange(enText.length, enText.length);
        }
    } catch {}
    hideRuSearchBar();
    return ok;
}

function renderRuSearchSuggestions(inputEl, results) {
    const bar = agyRuSearchState.barEl;
    if (!bar || !inputEl || !results || results.length === 0) {
        hideRuSearchBar();
        return;
    }

    agyRuSearchState.activeInput = inputEl;
    agyRuSearchState.activeResults = results;

    while (bar.firstChild) bar.removeChild(bar.firstChild);

    const tag = document.createElement('span');
    tag.className = 'agy-rs-tag';
    const meta = typeof getLanguageMeta === 'function' ? getLanguageMeta(typeof getSavedLanguage === 'function' ? getSavedLanguage() : 'ru') : { short: 'RU' };
    tag.textContent = `${meta.short === 'EN' ? 'RU' : meta.short}→EN`;
    bar.appendChild(tag);

    for (let i = 0; i < results.length; i++) {
        const item = results[i];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'agy-rs-chip';
        btn.setAttribute('data-primary', i === 0 ? '1' : '0');
        btn.textContent = item.en;
        btn.title = `${item.ru} → ${item.en}`;
        btn.addEventListener('mousedown', (ev) => {
            // Prevent blur from firing before click replaces the input
            ev.preventDefault();
        });
        btn.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            applyRuSearchReplacement(inputEl, item.en);
        });
        bar.appendChild(btn);
    }

    const isRu = typeof isRussianMode === 'function' ? isRussianMode() : (typeof isEnglishMode === 'function' ? !isEnglishMode() : true);
    bar.setAttribute('aria-label', isRu ? 'Подсказки перевода запроса RU на EN' : 'RU-to-EN search query suggestions');
    const hint = document.createElement('span');
    hint.className = 'agy-rs-hint';
    hint.textContent = 'Tab';
    hint.title = isRu ? 'Нажмите Tab для подстановки первого варианта' : 'Press Tab to insert the first suggestion';
    bar.appendChild(hint);

    if (typeof inputEl.getBoundingClientRect === 'function') {
        const r = inputEl.getBoundingClientRect();
        const vw = (typeof window !== 'undefined' && window.innerWidth) || 1280;
        const vh = (typeof window !== 'undefined' && window.innerHeight) || 760;
        const left = Math.max(10, Math.min(vw - 380, Math.round(r.left)));
        const preferBelow = r.bottom + 48 < vh;
        const top = preferBelow ? Math.round(r.bottom + 6) : Math.max(8, Math.round(r.top - 42));
        bar.style.left = `${left}px`;
        bar.style.top = `${top}px`;
    } else {
        bar.style.left = '24px';
        bar.style.top = '54px';
    }

    bar.hidden = false;
    bar.removeAttribute('hidden');
}

function inspectRuSearchInput(target) {
    if (!agyRuSearchState.enabled || !isReverseSearchInput(target)) {
        hideRuSearchBar();
        return;
    }
    const val = (target.value || '').trim();
    if (!val || !NON_ASCII_QUERY_RE.test(val)) {
        hideRuSearchBar();
        return;
    }
    const hits = queryReverseRuSearch(val, 5);
    renderRuSearchSuggestions(target, hits);
}

function destroyRuSearch() {
    agyRuSearchState.enabled = false;
    agyRuSearchState.activeInput = null;
    agyRuSearchState.activeResults = [];
    if (agyRuSearchState.scanTimer) {
        clearTimeout(agyRuSearchState.scanTimer);
        agyRuSearchState.scanTimer = 0;
    }
    if (typeof document !== 'undefined') {
        const bar = document.getElementById('antigravity-ru-search-bar');
        if (bar) bar.remove();
        const style = document.getElementById('antigravity-ru-search-style');
        if (style) style.remove();
    }
    agyRuSearchState.barEl = null;
}

function syncRuSearchState(enabled) {
    if (typeof document === 'undefined' || !document.body) return;
    if (!enabled) {
        destroyRuSearch();
        return;
    }

    if (agyRuSearchState.enabled && document.getElementById('antigravity-ru-search-bar')) {
        return;
    }

    destroyRuSearch();
    agyRuSearchState.enabled = true;

    const style = document.createElement('style');
    style.id = 'antigravity-ru-search-style';
    style.textContent = buildRuSearchCss();
    (document.head || document.documentElement).appendChild(style);

    const isRu = typeof isRussianMode === 'function' ? isRussianMode() : (typeof isEnglishMode === 'function' ? !isEnglishMode() : true);
    const bar = document.createElement('div');
    bar.id = 'antigravity-ru-search-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', isRu ? 'Подсказки перевода запроса RU на EN' : 'RU-to-EN search query suggestions');
    bar.setAttribute('data-agy-no-translate', '1');
    bar.hidden = true;
    bar.setAttribute('hidden', '');
    document.body.appendChild(bar);
    agyRuSearchState.barEl = bar;

    if (!agyRuSearchState.eventsBound) {
        agyRuSearchState.eventsBound = true;
        document.addEventListener('input', (ev) => {
            if (!agyRuSearchState.enabled) return;
            const t = ev && ev.target;
            if (!isReverseSearchInput(t)) return;
            if (agyRuSearchState.scanTimer) clearTimeout(agyRuSearchState.scanTimer);
            agyRuSearchState.scanTimer = setTimeout(() => {
                agyRuSearchState.scanTimer = 0;
                inspectRuSearchInput(t);
            }, 60);
        }, true);

        document.addEventListener('keydown', (ev) => {
            if (!agyRuSearchState.enabled || !agyRuSearchState.barEl || agyRuSearchState.barEl.hidden) return;
            if (ev.key === 'Escape') {
                hideRuSearchBar();
                return;
            }
            if (ev.key === 'Tab' && !ev.shiftKey && !ev.ctrlKey && !ev.altKey && agyRuSearchState.activeInput && agyRuSearchState.activeResults.length > 0) {
                if (ev.target === agyRuSearchState.activeInput) {
                    ev.preventDefault();
                    ev.stopPropagation();
                    applyRuSearchReplacement(agyRuSearchState.activeInput, agyRuSearchState.activeResults[0].en);
                }
            }
        }, true);

        document.addEventListener('focusout', (ev) => {
            if (!agyRuSearchState.enabled) return;
            const t = ev && ev.target;
            if (t && t === agyRuSearchState.activeInput) {
                setTimeout(() => {
                    if (document.activeElement !== agyRuSearchState.activeInput) {
                        hideRuSearchBar();
                    }
                }, 120);
            }
        }, true);
    }
}

function mountRuSearch() {
    const enabled = typeof getAgySettings === 'function' ? getAgySettings().ruSearch !== false : true;
    syncRuSearchState(enabled);
}

if (typeof window !== 'undefined') {
    window.__antigravity_ru_search = {
        query: queryReverseRuSearch,
        inspect: inspectRuSearchInput,
        apply: applyRuSearchReplacement,
        hide: hideRuSearchBar
    };
}
