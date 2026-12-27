// On-the-Fly Point Translation Editor (Alt+Shift+Click) — MIT, 100% local, zero network
// Hold Alt+Shift and click any UI label in Antigravity to customize or add its Russian translation live.
// Overrides persist across IDE restarts & updates via 3-tier storage (antigravity_ru_custom_dict_v1).

const AGY_LIVE_DICT_STORAGE_KEY = 'antigravity_ru_custom_dict_v1';
const AGY_LIVE_DICT_MAX_ENTRIES = 500;
const AGY_LIVE_DICT_PROTO_BAD = new Set(['__proto__', 'constructor', 'prototype', 'tostring', 'valueof', 'hasownproperty']);

const agyLiveTrState = {
    enabled: true,
    overrides: Object.create(null),
    builtInBackup: Object.create(null),
    popEl: null,
    activeKey: '',
    activeEl: null,
    eventsBound: false
};

function loadLiveDictOverrides() {
    const clean = Object.create(null);
    try {
        const raw = typeof readPersistentKey === 'function' ? readPersistentKey(AGY_LIVE_DICT_STORAGE_KEY) : null;
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                const keys = Object.keys(parsed).slice(0, AGY_LIVE_DICT_MAX_ENTRIES);
                for (let i = 0; i < keys.length; i++) {
                    const k = keys[i].trim().toLowerCase();
                    const v = parsed[keys[i]];
                    if (k && !AGY_LIVE_DICT_PROTO_BAD.has(k) && typeof v === 'string' && v.trim()) {
                        clean[k] = v.trim();
                    }
                }
            }
        }
    } catch {}
    agyLiveTrState.overrides = clean;
    applyAllLiveDictOverridesToRuntime();
    return clean;
}

function saveLiveDictOverrides() {
    try {
        if (typeof writePersistentKey === 'function') {
            writePersistentKey(AGY_LIVE_DICT_STORAGE_KEY, JSON.stringify(agyLiveTrState.overrides));
        }
    } catch {}
}

function getLiveDictOverrideValue(lowerKey) {
    if (!lowerKey || !Object.prototype.hasOwnProperty.call(agyLiveTrState.overrides, lowerKey)) return null;
    const v = agyLiveTrState.overrides[lowerKey];
    return typeof v === 'string' && v.length > 0 ? v : null;
}

function applyAllLiveDictOverridesToRuntime() {
    if (typeof translationDictionary !== 'object' || !translationDictionary) return;
    const keys = Object.keys(agyLiveTrState.overrides);
    for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (!Object.prototype.hasOwnProperty.call(agyLiveTrState.builtInBackup, k)) {
            agyLiveTrState.builtInBackup[k] = Object.prototype.hasOwnProperty.call(translationDictionary, k)
                ? translationDictionary[k]
                : null;
        }
        translationDictionary[k] = agyLiveTrState.overrides[k];
    }
    if (typeof regexTranslationCache !== 'undefined' && typeof regexTranslationCache.clear === 'function') {
        regexTranslationCache.clear();
    }
}

function refreshLiveTranslationDom() {
    if (typeof document === 'undefined' || !document.body) return;
    if (typeof isEnglishMode === 'function' && isEnglishMode()) return;
    try {
        if (typeof stopObserving === 'function') stopObserving();
        if (typeof restoreOriginalTree === 'function') restoreOriginalTree();
        if (typeof translateTree === 'function') translateTree(document.body);
        if (typeof startObserving === 'function') startObserving();
    } catch {}
}

function setLiveDictOverride(rawEn, rawRu) {
    const k = String(rawEn || '').replace(/\s+/g, ' ').trim().toLowerCase();
    const v = String(rawRu || '').trim();
    if (!k || !v || AGY_LIVE_DICT_PROTO_BAD.has(k)) return false;

    if (typeof translationDictionary === 'object' && translationDictionary) {
        if (!Object.prototype.hasOwnProperty.call(agyLiveTrState.builtInBackup, k)) {
            agyLiveTrState.builtInBackup[k] = Object.prototype.hasOwnProperty.call(translationDictionary, k)
                ? translationDictionary[k]
                : null;
        }
        translationDictionary[k] = v;
    }

    agyLiveTrState.overrides[k] = v;
    const keys = Object.keys(agyLiveTrState.overrides);
    if (keys.length > AGY_LIVE_DICT_MAX_ENTRIES) {
        delete agyLiveTrState.overrides[keys[0]];
    }
    if (typeof regexTranslationCache !== 'undefined' && typeof regexTranslationCache.clear === 'function') {
        regexTranslationCache.clear();
    }
    saveLiveDictOverrides();
    refreshLiveTranslationDom();
    if (typeof syncSettingsPanelUi === 'function') syncSettingsPanelUi();
    return true;
}

function removeLiveDictOverride(rawEn) {
    const k = String(rawEn || '').replace(/\s+/g, ' ').trim().toLowerCase();
    if (!k || !Object.prototype.hasOwnProperty.call(agyLiveTrState.overrides, k)) return false;
    delete agyLiveTrState.overrides[k];

    if (typeof translationDictionary === 'object' && translationDictionary) {
        const prev = Object.prototype.hasOwnProperty.call(agyLiveTrState.builtInBackup, k)
            ? agyLiveTrState.builtInBackup[k]
            : null;
        if (prev !== null && prev !== undefined) {
            translationDictionary[k] = prev;
        } else {
            delete translationDictionary[k];
        }
    }
    if (typeof regexTranslationCache !== 'undefined' && typeof regexTranslationCache.clear === 'function') {
        regexTranslationCache.clear();
    }
    saveLiveDictOverrides();
    refreshLiveTranslationDom();
    if (typeof syncSettingsPanelUi === 'function') syncSettingsPanelUi();
    return true;
}

function clearAllLiveDictOverrides() {
    const keys = Object.keys(agyLiveTrState.overrides);
    for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        delete agyLiveTrState.overrides[k];
        if (typeof translationDictionary === 'object' && translationDictionary) {
            const prev = Object.prototype.hasOwnProperty.call(agyLiveTrState.builtInBackup, k)
                ? agyLiveTrState.builtInBackup[k]
                : null;
            if (prev !== null && prev !== undefined) translationDictionary[k] = prev;
            else delete translationDictionary[k];
        }
    }
    if (typeof regexTranslationCache !== 'undefined' && typeof regexTranslationCache.clear === 'function') {
        regexTranslationCache.clear();
    }
    saveLiveDictOverrides();
    refreshLiveTranslationDom();
    if (typeof syncSettingsPanelUi === 'function') syncSettingsPanelUi();
    return keys.length;
}

function resolveTranslatableTarget(el) {
    if (!el || el.nodeType !== 1) return null;
    if (el.closest && el.closest('#antigravity-ru-panel, #antigravity-ru-switcher-wrap, #antigravity-ru-live-tr-pop, #antigravity-ru-bm-drawer, #antigravity-ru-stats-pop, #antigravity-ru-search-bar, pre, code, textarea, input, .monaco-editor, .xterm, [data-testid="user-message-content"], [data-testid="agent-response"]')) {
        return null;
    }
    const translatedHost = (el.getAttribute && el.getAttribute('data-original-text'))
        ? el
        : ((el.closest && el.closest('[data-original-text]')) || (el.querySelector && el.querySelector('[data-original-text]')));
    if (translatedHost) {
        const orig = (translatedHost.getAttribute('data-original-text') || '').replace(/\s+/g, ' ').trim();
        const cur = (translatedHost.textContent || '').replace(/\s+/g, ' ').trim();
        if (orig && orig.length <= 160) {
            return { el: translatedHost, originalEn: orig, currentText: cur };
        }
    }
    const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!txt || txt.length > 160) return null;
    return { el, originalEn: txt, currentText: txt };
}

function buildLiveTranslateCss() {
    return `
#antigravity-ru-live-tr-pop {
    position: fixed;
    z-index: 2147483006;
    width: 312px;
    padding: 11px 12px;
    border-radius: 13px;
    border: 1px solid rgba(var(--agy-accent-rgb, 138, 180, 248), 0.45);
    background: rgba(14, 17, 26, 0.96);
    color: #e2e8f0;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    font-size: 12px;
    line-height: 1.35;
    backdrop-filter: blur(16px) saturate(150%);
    box-shadow: 0 18px 42px rgba(0, 0, 0, 0.62);
    display: flex;
    flex-direction: column;
    gap: 8px;
}
#antigravity-ru-live-tr-pop[hidden] { display: none; }
#antigravity-ru-live-tr-pop .agy-lt-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-weight: 700;
    color: #f8fafc;
    font-size: 12px;
}
#antigravity-ru-live-tr-pop .agy-lt-orig {
    font-size: 11px;
    color: #94a3b8;
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 7px;
    padding: 5px 8px;
    word-break: break-word;
}
#antigravity-ru-live-tr-pop .agy-lt-input {
    width: 100%;
    box-sizing: border-box;
    border: 1px solid rgba(var(--agy-accent-rgb, 138, 180, 248), 0.42);
    background: rgba(9, 11, 18, 0.92);
    color: #f8fafc;
    border-radius: 8px;
    padding: 6px 9px;
    font: inherit;
    outline: none;
}
#antigravity-ru-live-tr-pop .agy-lt-input:focus {
    border-color: var(--agy-accent, #8ab4f8);
    box-shadow: 0 0 0 2px rgba(var(--agy-accent-rgb, 138, 180, 248), 0.25);
}
#antigravity-ru-live-tr-pop .agy-lt-acts {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 6px;
}
#antigravity-ru-live-tr-pop .agy-lt-btn {
    border: 1px solid rgba(255, 255, 255, 0.14);
    background: rgba(255, 255, 255, 0.06);
    color: #e2e8f0;
    border-radius: 7px;
    padding: 4px 10px;
    font: inherit;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
}
#antigravity-ru-live-tr-pop .agy-lt-btn.primary {
    border-color: rgba(var(--agy-accent-rgb, 138, 180, 248), 0.65);
    background: rgba(var(--agy-accent-rgb, 138, 180, 248), 0.24);
    color: #fff;
}
#antigravity-ru-live-tr-pop .agy-lt-btn.primary:hover {
    background: rgba(var(--agy-accent-rgb, 138, 180, 248), 0.40);
}
#antigravity-ru-live-tr-pop .agy-lt-btn.danger:hover {
    border-color: rgba(251, 113, 133, 0.65);
    color: #fecdd3;
}
`;
}

function closeLiveTranslatePopover() {
    agyLiveTrState.activeKey = '';
    agyLiveTrState.activeEl = null;
    if (agyLiveTrState.popEl) {
        agyLiveTrState.popEl.hidden = true;
        agyLiveTrState.popEl.setAttribute('hidden', '');
    }
}

function openLiveTranslatePopover(el) {
    if (!agyLiveTrState.enabled || !agyLiveTrState.popEl) return false;
    const info = resolveTranslatableTarget(el);
    if (!info) return false;

    const pop = agyLiveTrState.popEl;
    while (pop.firstChild) pop.removeChild(pop.firstChild);

    const isRu = typeof isRussianMode === 'function' ? isRussianMode() : (typeof isEnglishMode === 'function' ? !isEnglishMode() : true);
    const keyLower = info.originalEn.toLowerCase();
    const hasOverride = Object.prototype.hasOwnProperty.call(agyLiveTrState.overrides, keyLower);
    agyLiveTrState.activeKey = keyLower;
    agyLiveTrState.activeEl = info.el;

    const head = document.createElement('div');
    head.className = 'agy-lt-head';
    const title = document.createElement('span');
    title.textContent = isRu ? '✎ Свой перевод (Alt+Shift+Click)' : '✎ Custom Translation (Alt+Shift+Click)';
    const closeX = document.createElement('button');
    closeX.type = 'button';
    closeX.className = 'agy-lt-btn';
    closeX.textContent = '✕';
    closeX.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        closeLiveTranslatePopover();
    });
    head.appendChild(title);
    head.appendChild(closeX);
    pop.appendChild(head);

    const origBox = document.createElement('div');
    origBox.className = 'agy-lt-orig';
    origBox.textContent = `${isRu ? 'Оригинал' : 'Original'}: ${info.originalEn}`;
    pop.appendChild(origBox);

    const input = document.createElement('input');
    input.type = 'text';
    input.id = 'agy-ru-live-tr-input';
    input.className = 'agy-lt-input';
    input.value = hasOverride ? agyLiveTrState.overrides[keyLower] : (info.currentText !== info.originalEn ? info.currentText : '');
    input.placeholder = isRu ? 'Введите русский перевод…' : 'Enter Russian translation…';
    input.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') {
            ev.preventDefault();
            ev.stopPropagation();
            if (input.value.trim()) {
                setLiveDictOverride(info.originalEn, input.value.trim());
                closeLiveTranslatePopover();
            }
        } else if (ev.key === 'Escape') {
            ev.preventDefault();
            ev.stopPropagation();
            closeLiveTranslatePopover();
        }
    });
    pop.appendChild(input);

    const acts = document.createElement('div');
    acts.className = 'agy-lt-acts';

    if (hasOverride) {
        const resetBtn = document.createElement('button');
        resetBtn.type = 'button';
        resetBtn.className = 'agy-lt-btn danger';
        resetBtn.textContent = isRu ? 'Сбросить' : 'Reset';
        resetBtn.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            removeLiveDictOverride(info.originalEn);
            closeLiveTranslatePopover();
        });
        acts.appendChild(resetBtn);
    }

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.id = 'agy-ru-live-tr-save';
    saveBtn.className = 'agy-lt-btn primary';
    saveBtn.textContent = isRu ? 'Сохранить' : 'Save';
    saveBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        if (input.value.trim()) {
            setLiveDictOverride(info.originalEn, input.value.trim());
            closeLiveTranslatePopover();
        }
    });
    acts.appendChild(saveBtn);
    pop.appendChild(acts);

    if (typeof info.el.getBoundingClientRect === 'function') {
        const r = info.el.getBoundingClientRect();
        const vw = (typeof window !== 'undefined' && window.innerWidth) || 1280;
        const vh = (typeof window !== 'undefined' && window.innerHeight) || 760;
        const left = Math.max(12, Math.min(vw - 328, Math.round(r.left)));
        const top = r.bottom + 145 < vh ? Math.round(r.bottom + 8) : Math.max(12, Math.round(r.top - 148));
        pop.style.left = `${left}px`;
        pop.style.top = `${top}px`;
    } else {
        pop.style.left = '24px';
        pop.style.top = '64px';
    }

    pop.hidden = false;
    pop.removeAttribute('hidden');
    try { if (typeof input.focus === 'function') input.focus(); } catch {}
    return true;
}

function destroyLiveTranslate() {
    agyLiveTrState.enabled = false;
    closeLiveTranslatePopover();
    if (typeof document !== 'undefined') {
        const pop = document.getElementById('antigravity-ru-live-tr-pop');
        if (pop) pop.remove();
        const st = document.getElementById('antigravity-ru-live-tr-style');
        if (st) st.remove();
    }
    agyLiveTrState.popEl = null;
}

function syncLiveTranslateState(enabled) {
    if (typeof document === 'undefined' || !document.body) return;
    if (!enabled) {
        destroyLiveTranslate();
        return;
    }

    if (agyLiveTrState.enabled && document.getElementById('antigravity-ru-live-tr-pop')) {
        return;
    }

    destroyLiveTranslate();
    agyLiveTrState.enabled = true;

    const style = document.createElement('style');
    style.id = 'antigravity-ru-live-tr-style';
    style.textContent = buildLiveTranslateCss();
    (document.head || document.documentElement).appendChild(style);

    const pop = document.createElement('div');
    pop.id = 'antigravity-ru-live-tr-pop';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('data-agy-no-translate', '1');
    pop.hidden = true;
    pop.setAttribute('hidden', '');
    document.body.appendChild(pop);
    agyLiveTrState.popEl = pop;

    if (!agyLiveTrState.eventsBound) {
        agyLiveTrState.eventsBound = true;
        document.addEventListener('click', (ev) => {
            if (!agyLiveTrState.enabled || !ev) return;
            const t = ev.target;
            if (ev.altKey && ev.shiftKey && !ev.ctrlKey && !ev.metaKey) {
                if (openLiveTranslatePopover(t)) {
                    ev.preventDefault();
                    ev.stopPropagation();
                }
                return;
            }
            if (agyLiveTrState.popEl && !agyLiveTrState.popEl.hidden) {
                if (t && t.closest && t.closest('#antigravity-ru-live-tr-pop')) return;
                closeLiveTranslatePopover();
            }
        }, true);
    }
}

function mountLiveTranslate() {
    loadLiveDictOverrides();
    const enabled = typeof getAgySettings === 'function' ? getAgySettings().liveTranslate !== false : true;
    syncLiveTranslateState(enabled);
}

if (typeof window !== 'undefined') {
    window.__antigravity_ru_live_dict = {
        set: setLiveDictOverride,
        remove: removeLiveDictOverride,
        clearAll: clearAllLiveDictOverrides,
        getAll: () => Object.assign({}, agyLiveTrState.overrides),
        getCount: () => Object.keys(agyLiveTrState.overrides).length,
        openForElement: openLiveTranslatePopover,
        close: closeLiveTranslatePopover
    };
}
