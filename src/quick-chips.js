// Quick Action Chips + Local Prompt Snippets & Scratchpad (Alt+Shift+Q, 100% local, zero network)
// Floats a slim 1-click prompt chip strip above the visible chat composer + persistent Snippets & Scratchpad drawer.

const AGY_SNIPPETS_STORAGE_KEY = 'antigravity_ru_snippets_v1';
const AGY_SCRATCHPAD_STORAGE_KEY = 'antigravity_ru_scratchpad_v1';

const AGY_DEFAULT_QUICK_CHIPS = Object.freeze([
    { id: 'builtin-continue', labelRu: 'Продолжай', labelEn: 'Continue', textRu: 'Продолжай', textEn: 'Continue' },
    { id: 'builtin-tests', labelRu: 'Прогони тесты', labelEn: 'Run tests', textRu: 'Прогони тесты и убедись, что всё проходит', textEn: 'Run the test suite and verify everything passes' },
    { id: 'builtin-explain', labelRu: 'Объясни проще', labelEn: 'Explain', textRu: 'Объясни максимально кратко и простыми словами', textEn: 'Explain this briefly in plain words' },
    { id: 'builtin-commit', labelRu: 'Сделай коммит', labelEn: 'Commit', textRu: 'Сделай чистый коммит с понятным описанием изменений', textEn: 'Create a clean commit with a concise summary' }
]);

const agyChipsState = {
    enabled: false,
    popOpen: false,
    activeTab: 'snippets', // 'snippets' | 'scratchpad'
    snippets: [],
    scratchpad: '',
    scratchpadSaveTimer: 0,
    cachedComposer: null,
    cachedCard: null,
    barEl: null,
    popEl: null,
    posTimer: 0,
    eventsBound: false
};

function loadQuickSnippets() {
    try {
        const raw = typeof readPersistentKey === 'function' ? readPersistentKey(AGY_SNIPPETS_STORAGE_KEY) : null;
        if (raw) {
            const arr = JSON.parse(raw);
            if (Array.isArray(arr)) {
                agyChipsState.snippets = arr
                    .filter((s) => s && typeof s.label === 'string' && typeof s.text === 'string' && s.label.trim() && s.text.trim())
                    .slice(0, 24)
                    .map((s) => ({
                        id: String(s.id || ('sn-' + Math.random().toString(36).slice(2, 8))),
                        label: s.label.trim().slice(0, 32),
                        text: s.text.trim().slice(0, 2000)
                    }));
                return agyChipsState.snippets;
            }
        }
    } catch {}
    agyChipsState.snippets = [];
    return agyChipsState.snippets;
}

function saveQuickSnippets() {
    if (typeof writePersistentKey === 'function') {
        writePersistentKey(AGY_SNIPPETS_STORAGE_KEY, JSON.stringify(agyChipsState.snippets));
    }
}

function loadScratchpadText() {
    const raw = typeof readPersistentKey === 'function' ? readPersistentKey(AGY_SCRATCHPAD_STORAGE_KEY) : '';
    agyChipsState.scratchpad = String(raw || '').slice(0, 12000);
    return agyChipsState.scratchpad;
}

function flushScratchpadPersist() {
    if (agyChipsState.scratchpadSaveTimer) {
        clearTimeout(agyChipsState.scratchpadSaveTimer);
        agyChipsState.scratchpadSaveTimer = 0;
    }
    if (typeof writePersistentKey === 'function') {
        writePersistentKey(AGY_SCRATCHPAD_STORAGE_KEY, agyChipsState.scratchpad);
    }
}

function setScratchpadText(text, persist = true, debounceMs = 0) {
    agyChipsState.scratchpad = String(text || '').slice(0, 12000);
    if (!persist || typeof writePersistentKey !== 'function') return agyChipsState.scratchpad;
    if (agyChipsState.scratchpadSaveTimer) {
        clearTimeout(agyChipsState.scratchpadSaveTimer);
        agyChipsState.scratchpadSaveTimer = 0;
    }
    if (debounceMs > 0 && typeof setTimeout === 'function') {
        agyChipsState.scratchpadSaveTimer = setTimeout(() => {
            agyChipsState.scratchpadSaveTimer = 0;
            writePersistentKey(AGY_SCRATCHPAD_STORAGE_KEY, agyChipsState.scratchpad);
        }, debounceMs);
        if (agyChipsState.scratchpadSaveTimer && typeof agyChipsState.scratchpadSaveTimer.unref === 'function') {
            agyChipsState.scratchpadSaveTimer.unref();
        }
    } else {
        writePersistentKey(AGY_SCRATCHPAD_STORAGE_KEY, agyChipsState.scratchpad);
    }
    return agyChipsState.scratchpad;
}

function addQuickSnippet(label, text) {
    const lbl = String(label || '').trim().slice(0, 32);
    const body = String(text || '').trim().slice(0, 2000);
    if (!lbl || !body) return false;
    agyChipsState.snippets.push({
        id: 'sn-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
        label: lbl,
        text: body
    });
    if (agyChipsState.snippets.length > 24) {
        agyChipsState.snippets = agyChipsState.snippets.slice(-24);
    }
    saveQuickSnippets();
    renderQuickChipsBar();
    if (agyChipsState.popOpen) renderQuickChipsPopover();
    return true;
}

function removeQuickSnippet(id) {
    const before = agyChipsState.snippets.length;
    agyChipsState.snippets = agyChipsState.snippets.filter((s) => s.id !== id);
    if (agyChipsState.snippets.length !== before) {
        saveQuickSnippets();
        renderQuickChipsBar();
        if (agyChipsState.popOpen) renderQuickChipsPopover();
        return true;
    }
    return false;
}

function findVisibleChatComposer() {
    if (typeof document === 'undefined' || !document.querySelectorAll) return null;
    const isUsable = (el) => {
        if (!el || el.nodeType !== 1) return false;
        if (el.closest && el.closest('#antigravity-ru-panel, #antigravity-ru-chips-pop, #antigravity-ru-bm-drawer, [role="dialog"], [role="search"], .quick-input-box, .monaco-editor, .xterm, aside, nav')) {
            return false;
        }
        return true;
    };
    const active = document.activeElement;
    if (active && (active.tagName === 'TEXTAREA' || active.isContentEditable || (active.getAttribute && active.getAttribute('contenteditable') === 'true')) && isUsable(active)) {
        return active;
    }
    const candidates = document.querySelectorAll('textarea, [contenteditable="true"]');
    let best = null;
    let bestBottom = -1;
    for (let i = 0; i < candidates.length; i++) {
        const el = candidates[i];
        if (!isUsable(el)) continue;
        if (typeof el.getBoundingClientRect === 'function') {
            const r = el.getBoundingClientRect();
            if (r.width < 140 || r.height < 18) continue;
            if (r.bottom > bestBottom) {
                bestBottom = r.bottom;
                best = el;
            }
        } else if (!best) {
            best = el;
        }
    }
    return best;
}

function insertTextIntoComposer(text, targetOverride) {
    const chunk = String(text || '');
    if (!chunk) return false;
    const el = targetOverride || findVisibleChatComposer();
    if (!el) return false;

    try { if (typeof el.focus === 'function') el.focus(); } catch {}

    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
        const prev = String(el.value || '');
        const sep = prev && !/\s$/.test(prev) ? ' ' : '';
        const nextVal = prev + sep + chunk;
        try {
            const proto = typeof HTMLTextAreaElement !== 'undefined' ? HTMLTextAreaElement.prototype : null;
            const desc = proto && Object.getOwnPropertyDescriptor(proto, 'value');
            if (desc && typeof desc.set === 'function') desc.set.call(el, nextVal);
            else el.value = nextVal;
        } catch {
            el.value = nextVal;
        }
        try {
            if (typeof Event === 'function' && typeof el.dispatchEvent === 'function') {
                el.dispatchEvent(new Event('input', { bubbles: true }));
            }
        } catch {}
        return true;
    }

    // contenteditable composer (TipTap / ProseMirror / plain)
    let inserted = false;
    try {
        if (typeof document !== 'undefined' && typeof document.execCommand === 'function') {
            inserted = document.execCommand('insertText', false, chunk);
        }
    } catch {}
    if (!inserted) {
        const prev = String(el.textContent || '');
        el.textContent = prev + (prev && !/\s$/.test(prev) ? ' ' : '') + chunk;
    }
    try {
        if (typeof Event === 'function' && typeof el.dispatchEvent === 'function') {
            el.dispatchEvent(new Event('input', { bubbles: true }));
        }
    } catch {}
    return true;
}

function buildQuickChipsCss() {
    return `
#antigravity-ru-chips-bar {
    position: fixed;
    z-index: 2147482965;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    max-width: min(680px, calc(100vw - 64px));
    overflow-x: auto;
    scrollbar-width: none;
    padding: 3px 5px;
    border-radius: 999px;
    background: var(--agy-panel-bg, rgba(16, 19, 28, 0.84));
    border: 1px solid rgba(var(--agy-accent-rgb, 138, 180, 248), 0.24);
    backdrop-filter: blur(12px) saturate(140%);
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.28);
    opacity: 0.78;
    transition: opacity 0.16s ease, border-color 0.16s ease;
    user-select: none;
}
#antigravity-ru-chips-bar::-webkit-scrollbar { display: none; }
#antigravity-ru-chips-bar[hidden] { display: none; }
#antigravity-ru-chips-bar:hover,
#antigravity-ru-chips-bar:focus-within {
    opacity: 1;
    border-color: rgba(var(--agy-accent-rgb, 138, 180, 248), 0.56);
}
#antigravity-ru-chips-bar .agy-qc-btn {
    border: 1px solid rgba(255, 255, 255, 0.11);
    background: rgba(255, 255, 255, 0.055);
    color: var(--agy-text, #e2e8f0);
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    font-size: 11px;
    font-weight: 600;
    padding: 3px 9px;
    border-radius: 999px;
    white-space: nowrap;
    cursor: pointer;
    transition: background 0.14s ease, border-color 0.14s ease;
}
#antigravity-ru-chips-bar .agy-qc-btn:hover {
    background: rgba(var(--agy-accent-rgb, 138, 180, 248), 0.22);
    border-color: var(--agy-accent, #8ab4f8);
}
[data-agy-color-scheme="light"] #antigravity-ru-chips-bar .agy-qc-btn {
    border-color: rgba(30, 41, 59, 0.16);
    background: rgba(30, 41, 59, 0.05);
}
#antigravity-ru-chips-bar .agy-qc-more {
    border-color: rgba(var(--agy-accent-rgb, 138, 180, 248), 0.35);
    color: var(--agy-accent, #8ab4f8);
    padding: 3px 8px;
}
#antigravity-ru-chips-pop {
    position: fixed;
    right: 20px;
    bottom: 84px;
    z-index: 2147483003;
    width: 340px;
    max-height: 430px;
    padding: 12px 13px;
    border-radius: 14px;
    border: 1px solid rgba(var(--agy-accent-rgb, 138, 180, 248), 0.38);
    background: var(--agy-panel-bg, rgba(14, 17, 26, 0.96));
    color: var(--agy-text, #e2e8f0);
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    font-size: 12px;
    backdrop-filter: blur(18px) saturate(150%);
    box-shadow: 0 20px 46px rgba(0, 0, 0, 0.56);
    display: flex;
    flex-direction: column;
    gap: 9px;
}
#antigravity-ru-chips-pop[hidden] { display: none; }
#antigravity-ru-chips-pop .agy-qcp-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-weight: 700;
}
#antigravity-ru-chips-pop .agy-qcp-tabs {
    display: flex;
    gap: 4px;
    padding: 2px;
    border-radius: 8px;
    background: rgba(148, 163, 184, 0.12);
}
#antigravity-ru-chips-pop .agy-qcp-tab {
    flex: 1;
    border: none;
    background: transparent;
    color: var(--agy-text-muted, #94a3b8);
    font-size: 11px;
    font-weight: 600;
    padding: 4px 6px;
    border-radius: 6px;
    cursor: pointer;
}
#antigravity-ru-chips-pop .agy-qcp-tab[data-active="1"] {
    background: rgba(var(--agy-accent-rgb, 138, 180, 248), 0.24);
    color: var(--agy-text, #f8fafc);
}
#antigravity-ru-chips-pop .agy-qcp-list {
    display: flex;
    flex-direction: column;
    gap: 5px;
    max-height: 160px;
    overflow-y: auto;
}
#antigravity-ru-chips-pop .agy-qcp-item {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 5px 8px;
    border-radius: 8px;
    border: 1px solid rgba(148, 163, 184, 0.18);
    background: rgba(148, 163, 184, 0.07);
}
#antigravity-ru-chips-pop .agy-qcp-item-btn {
    flex: 1;
    border: none;
    background: transparent;
    color: inherit;
    text-align: left;
    font-size: 11.5px;
    font-weight: 600;
    cursor: pointer;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
#antigravity-ru-chips-pop .agy-qcp-del,
#antigravity-ru-chips-pop .agy-qcp-close {
    border: none;
    background: transparent;
    color: var(--agy-text-muted, #94a3b8);
    cursor: pointer;
    padding: 2px 5px;
    border-radius: 5px;
}
#antigravity-ru-chips-pop .agy-qcp-del:hover,
#antigravity-ru-chips-pop .agy-qcp-close:hover {
    color: #f43f5e;
}
#antigravity-ru-chips-pop .agy-qcp-input,
#antigravity-ru-chips-pop .agy-qcp-textarea {
    width: 100%;
    box-sizing: border-box;
    border-radius: 8px;
    border: 1px solid rgba(148, 163, 184, 0.28);
    background: rgba(148, 163, 184, 0.08);
    color: inherit;
    font-family: inherit;
    font-size: 11.5px;
    padding: 6px 8px;
    resize: vertical;
}
#antigravity-ru-chips-pop .agy-qcp-actions {
    display: flex;
    gap: 6px;
}
#antigravity-ru-chips-pop .agy-qcp-primary {
    flex: 1;
    border: 1px solid var(--agy-accent, #8ab4f8);
    background: rgba(var(--agy-accent-rgb, 138, 180, 248), 0.22);
    color: inherit;
    border-radius: 8px;
    padding: 5px 9px;
    font-size: 11.5px;
    font-weight: 600;
    cursor: pointer;
}
#antigravity-ru-chips-pop .agy-qcp-secondary {
    border: 1px solid rgba(148, 163, 184, 0.25);
    background: transparent;
    color: var(--agy-text-muted, #94a3b8);
    border-radius: 8px;
    padding: 5px 9px;
    font-size: 11.5px;
    font-weight: 600;
    cursor: pointer;
}
@media (forced-colors: active) {
    #antigravity-ru-chips-bar,
    #antigravity-ru-chips-pop {
        backdrop-filter: none;
        border: 1px solid CanvasText;
    }
}
`;
}

function positionQuickChipsBar() {
    const bar = agyChipsState.barEl;
    if (!bar || !agyChipsState.enabled) return;
    let composer = agyChipsState.cachedComposer;
    let card = agyChipsState.cachedCard;
    if (!composer || composer.isConnected === false || !card || card.isConnected === false) {
        composer = findVisibleChatComposer();
        agyChipsState.cachedComposer = composer || null;
        card = composer ? (typeof resolveComposerCard === 'function' ? resolveComposerCard(composer) : composer) : null;
        agyChipsState.cachedCard = card || null;
    }
    if (!composer) {
        bar.hidden = true;
        bar.setAttribute('hidden', '');
        return;
    }
    if (card && typeof card.getBoundingClientRect === 'function') {
        const rect = card.getBoundingClientRect();
        if (rect.width < 160 || rect.height < 24 || rect.top < 44 || rect.top > (window.innerHeight || 1000)) {
            agyChipsState.cachedComposer = null;
            agyChipsState.cachedCard = null;
            bar.hidden = true;
            bar.setAttribute('hidden', '');
            return;
        }
        bar.style.left = `${Math.max(12, Math.round(rect.left))}px`;
        bar.style.top = `${Math.max(8, Math.round(rect.top - 34))}px`;
        bar.style.maxWidth = `${Math.max(180, Math.round(rect.width - 175))}px`;
    }
    bar.hidden = false;
    bar.removeAttribute('hidden');
}

function renderQuickChipsBar() {
    const bar = agyChipsState.barEl;
    if (!bar || !agyChipsState.enabled) return;
    while (bar.firstChild) {
        if (typeof bar.removeChild === 'function') bar.removeChild(bar.firstChild);
        else break;
    }
    const isRu = typeof isEnglishMode === 'function' ? !isEnglishMode() : true;
    for (let i = 0; i < AGY_DEFAULT_QUICK_CHIPS.length; i++) {
        const c = AGY_DEFAULT_QUICK_CHIPS[i];
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'agy-qc-btn';
        b.textContent = isRu ? c.labelRu : c.labelEn;
        b.title = isRu ? c.textRu : c.textEn;
        b.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            insertTextIntoComposer(isRu ? c.textRu : c.textEn);
        });
        bar.appendChild(b);
    }
    const customShown = agyChipsState.snippets.slice(0, 4);
    for (let i = 0; i < customShown.length; i++) {
        const s = customShown[i];
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'agy-qc-btn';
        b.textContent = s.label;
        b.title = s.text;
        b.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            insertTextIntoComposer(s.text);
        });
        bar.appendChild(b);
    }
    const more = document.createElement('button');
    more.type = 'button';
    more.id = 'agy-ru-chips-more';
    more.className = 'agy-qc-btn agy-qc-more';
    more.textContent = isRu ? '+ 📝 Сниппеты' : '+ 📝 Snippets';
    more.title = isRu ? 'Сниппеты и черновик (Alt+Shift+Q)' : 'Prompt Snippets & Scratchpad (Alt+Shift+Q)';
    more.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        toggleQuickChipsPopover();
    });
    bar.appendChild(more);
    positionQuickChipsBar();
}

function closeQuickChipsPopover() {
    if (agyChipsState.scratchpadSaveTimer) flushScratchpadPersist();
    agyChipsState.popOpen = false;
    if (agyChipsState.popEl) {
        agyChipsState.popEl.hidden = true;
        agyChipsState.popEl.setAttribute('hidden', '');
    }
}

function renderQuickChipsPopover() {
    const pop = agyChipsState.popEl;
    if (!pop) return;
    while (pop.firstChild) {
        if (typeof pop.removeChild === 'function') pop.removeChild(pop.firstChild);
        else break;
    }
    const isRu = typeof isEnglishMode === 'function' ? !isEnglishMode() : true;

    const head = document.createElement('div');
    head.className = 'agy-qcp-head';
    const title = document.createElement('span');
    title.textContent = isRu ? '⚡ Сниппеты и Черновик' : '⚡ Snippets & Scratchpad';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'agy-qcp-close';
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        closeQuickChipsPopover();
    });
    head.appendChild(title);
    head.appendChild(closeBtn);
    pop.appendChild(head);

    const tabs = document.createElement('div');
    tabs.className = 'agy-qcp-tabs';
    [
        ['snippets', isRu ? `Сниппеты (${agyChipsState.snippets.length})` : `Snippets (${agyChipsState.snippets.length})`],
        ['scratchpad', isRu ? 'Черновик' : 'Scratchpad']
    ].forEach(([tid, tlbl]) => {
        const tb = document.createElement('button');
        tb.type = 'button';
        tb.className = 'agy-qcp-tab';
        tb.setAttribute('data-active', agyChipsState.activeTab === tid ? '1' : '0');
        tb.textContent = tlbl;
        tb.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            agyChipsState.activeTab = tid;
            renderQuickChipsPopover();
        });
        tabs.appendChild(tb);
    });
    pop.appendChild(tabs);

    if (agyChipsState.activeTab === 'scratchpad') {
        const ta = document.createElement('textarea');
        ta.id = 'agy-ru-scratchpad-input';
        ta.className = 'agy-qcp-textarea';
        ta.rows = 7;
        ta.value = agyChipsState.scratchpad;
        ta.placeholder = isRu ? 'Локальный черновик (сохраняется автоматически)…' : 'Local scratchpad (auto-saved)…';
        ta.addEventListener('input', () => setScratchpadText(ta.value, true, 250));
        pop.appendChild(ta);

        const acts = document.createElement('div');
        acts.className = 'agy-qcp-actions';
        const insBtn = document.createElement('button');
        insBtn.type = 'button';
        insBtn.className = 'agy-qcp-primary';
        insBtn.textContent = isRu ? '→ Вставить в чат' : '→ Insert into chat';
        insBtn.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            if (ta.value.trim()) {
                insertTextIntoComposer(ta.value.trim());
                closeQuickChipsPopover();
            }
        });
        const clrBtn = document.createElement('button');
        clrBtn.type = 'button';
        clrBtn.className = 'agy-qcp-secondary';
        clrBtn.textContent = isRu ? 'Очистить' : 'Clear';
        clrBtn.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            ta.value = '';
            setScratchpadText('', true);
        });
        acts.appendChild(insBtn);
        acts.appendChild(clrBtn);
        pop.appendChild(acts);
    } else {
        const list = document.createElement('div');
        list.className = 'agy-qcp-list';
        if (agyChipsState.snippets.length === 0) {
            const empty = document.createElement('div');
            empty.style.opacity = '0.68';
            empty.style.fontSize = '11px';
            empty.textContent = isRu
                ? 'Добавьте свой частый промпт — он появится прямо в чипах над чатом.'
                : 'Add a reusable prompt snippet — it appears right above the composer.';
            list.appendChild(empty);
        } else {
            for (let i = 0; i < agyChipsState.snippets.length; i++) {
                const sn = agyChipsState.snippets[i];
                const row = document.createElement('div');
                row.className = 'agy-qcp-item';
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'agy-qcp-item-btn';
                btn.textContent = sn.label;
                btn.title = sn.text;
                btn.addEventListener('click', (ev) => {
                    ev.preventDefault();
                    ev.stopPropagation();
                    insertTextIntoComposer(sn.text);
                    closeQuickChipsPopover();
                });
                const del = document.createElement('button');
                del.type = 'button';
                del.className = 'agy-qcp-del';
                del.textContent = '✕';
                del.title = isRu ? 'Удалить' : 'Delete';
                del.addEventListener('click', (ev) => {
                    ev.preventDefault();
                    ev.stopPropagation();
                    removeQuickSnippet(sn.id);
                });
                row.appendChild(btn);
                row.appendChild(del);
                list.appendChild(row);
            }
        }
        pop.appendChild(list);

        const lblInput = document.createElement('input');
        lblInput.type = 'text';
        lblInput.className = 'agy-qcp-input';
        lblInput.placeholder = isRu ? 'Название чипа (напр. «Ревью PR»)' : 'Chip label (e.g. "PR Review")';
        const txtInput = document.createElement('textarea');
        txtInput.className = 'agy-qcp-textarea';
        txtInput.rows = 3;
        txtInput.placeholder = isRu ? 'Текст промпта…' : 'Prompt text…';
        const addBtn = document.createElement('button');
        addBtn.type = 'button';
        addBtn.className = 'agy-qcp-primary';
        addBtn.textContent = isRu ? '+ Добавить сниппет' : '+ Add snippet';
        addBtn.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            if (addQuickSnippet(lblInput.value, txtInput.value)) {
                lblInput.value = '';
                txtInput.value = '';
            }
        });
        pop.appendChild(lblInput);
        pop.appendChild(txtInput);
        pop.appendChild(addBtn);
    }
}

function toggleQuickChipsPopover() {
    if (!agyChipsState.enabled || !agyChipsState.popEl) return;
    agyChipsState.popOpen = !agyChipsState.popOpen;
    if (agyChipsState.popOpen) {
        renderQuickChipsPopover();
        agyChipsState.popEl.hidden = false;
        agyChipsState.popEl.removeAttribute('hidden');
    } else {
        closeQuickChipsPopover();
    }
}

function syncQuickChipsState(enabled) {
    let isTop = true;
    try { isTop = typeof window !== 'undefined' && window.self === window.top; } catch { isTop = false; }
    if (!isTop) return;

    agyChipsState.enabled = Boolean(enabled);
    if (typeof document === 'undefined' || !document.body) return;

    if (!agyChipsState.enabled) {
        agyChipsState.cachedComposer = null;
        agyChipsState.cachedCard = null;
        if (agyChipsState.posTimer) {
            clearInterval(agyChipsState.posTimer);
            agyChipsState.posTimer = 0;
        }
        if (agyChipsState.barEl) {
            agyChipsState.barEl.hidden = true;
            agyChipsState.barEl.setAttribute('hidden', '');
        }
        closeQuickChipsPopover();
        return;
    }

    if (!document.getElementById('antigravity-ru-chips-style')) {
        const st = document.createElement('style');
        st.id = 'antigravity-ru-chips-style';
        st.textContent = buildQuickChipsCss();
        (document.head || document.documentElement).appendChild(st);
    }

    if (!agyChipsState.barEl) {
        const bar = document.createElement('div');
        bar.id = 'antigravity-ru-chips-bar';
        bar.setAttribute('data-agy-no-translate', '1');
        bar.hidden = true;
        bar.setAttribute('hidden', '');
        document.body.appendChild(bar);
        agyChipsState.barEl = bar;
    }

    if (!agyChipsState.popEl) {
        const pop = document.createElement('div');
        pop.id = 'antigravity-ru-chips-pop';
        pop.setAttribute('role', 'dialog');
        pop.setAttribute('data-agy-no-translate', '1');
        pop.hidden = true;
        pop.setAttribute('hidden', '');
        document.body.appendChild(pop);
        agyChipsState.popEl = pop;
    }

    if (!agyChipsState.eventsBound) {
        agyChipsState.eventsBound = true;
        window.addEventListener('keydown', (ev) => {
            if (!ev) return;
            if (ev.altKey && ev.shiftKey && !ev.ctrlKey && !ev.metaKey && (ev.code === 'KeyQ' || String(ev.key || '').toLowerCase() === 'q')) {
                if (!agyChipsState.enabled) return;
                ev.preventDefault();
                ev.stopPropagation();
                toggleQuickChipsPopover();
            } else if (ev.key === 'Escape' && agyChipsState.popOpen) {
                closeQuickChipsPopover();
            }
        }, true);
        document.addEventListener('click', (ev) => {
            if (!agyChipsState.popOpen) return;
            const t = ev && ev.target;
            if (t && t.closest && t.closest('#antigravity-ru-chips-pop, #antigravity-ru-chips-bar')) return;
            closeQuickChipsPopover();
        }, true);
        window.addEventListener('resize', positionQuickChipsBar, { passive: true });
        document.addEventListener('focusin', (ev) => {
            if (!agyChipsState.enabled) return;
            const t = ev && ev.target;
            if (t && t.nodeType === 1 && (t.tagName === 'TEXTAREA' || t.isContentEditable || (t.getAttribute && t.getAttribute('contenteditable') === 'true'))) {
                if (t !== agyChipsState.cachedComposer) {
                    agyChipsState.cachedComposer = null;
                    agyChipsState.cachedCard = null;
                    positionQuickChipsBar();
                }
            }
        }, true);
    }

    renderQuickChipsBar();
    if (!agyChipsState.posTimer) {
        agyChipsState.posTimer = setInterval(() => {
            if (!agyChipsState.enabled || (typeof document !== 'undefined' && document.hidden)) return;
            positionQuickChipsBar();
        }, 1200);
        if (agyChipsState.posTimer && typeof agyChipsState.posTimer.unref === 'function') {
            agyChipsState.posTimer.unref();
        }
    }
}

function mountQuickChips() {
    let isTop = true;
    try { isTop = typeof window !== 'undefined' && window.self === window.top; } catch { isTop = false; }
    if (!isTop) return;
    loadQuickSnippets();
    loadScratchpadText();
    const cfg = typeof getAgySettings === 'function' ? getAgySettings() : {};
    syncQuickChipsState(cfg.quickChips !== false);
}

if (typeof window !== 'undefined') {
    window.__antigravity_ru_chips = {
        getSnippets: () => agyChipsState.snippets.slice(),
        addSnippet: addQuickSnippet,
        removeSnippet: removeQuickSnippet,
        getScratchpad: () => agyChipsState.scratchpad,
        setScratchpad: (t) => setScratchpadText(t, true),
        insert: insertTextIntoComposer,
        togglePopover: toggleQuickChipsPopover,
        sync: renderQuickChipsBar
    };
}
