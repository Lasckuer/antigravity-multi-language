// Local Chat Bookmarks (🔖) + 1-Click Markdown (.md) Export (MIT, 100% local, zero network)
// - Hover any message to pin a local bookmark with an editable label (persisted per conversation)
// - Compact floating 🔖 N trigger (only shown when current chat has bookmarks, or Alt+Shift+B)
// - 1-click Markdown export (download .md or copy to clipboard, Alt+Shift+M)

const AGY_BOOKMARKS_STORAGE_KEY = 'antigravity_ru_bookmarks_v1';
const AGY_MAX_BOOKMARKS_PER_CHAT = 40;
const AGY_MAX_BOOKMARK_CHATS = 30;

const agyChatToolsState = {
    enabled: false,
    drawerOpen: false,
    store: Object.create(null), // { [chatKey]: Array<{ id, role, label, snippet, createdAt }> }
    fabEl: null,
    drawerEl: null,
    scanTimer: 0,
    eventsBound: false
};

function getCurrentChatScopeKey() {
    if (typeof window === 'undefined') return 'default';
    try {
        const href = String((window.location && (window.location.pathname + window.location.search + window.location.hash)) || '');
        const uuidMatch = href.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
        if (uuidMatch) return uuidMatch[0].toLowerCase();
    } catch {}
    if (typeof document !== 'undefined' && document.title) {
        const cleanTitle = String(document.title).replace(/^\(\d+\)\s+/, '').trim().slice(0, 64);
        if (cleanTitle && cleanTitle !== 'Antigravity') return `t:${cleanTitle}`;
    }
    return 'default';
}

function hashSnippetKey(str) {
    let h = 2166136261;
    const s = String(str || '').slice(0, 160);
    for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36);
}

function loadBookmarkStore() {
    try {
        const raw = typeof readPersistentKey === 'function' ? readPersistentKey(AGY_BOOKMARKS_STORAGE_KEY) : null;
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                const clean = Object.create(null);
                const keys = Object.keys(parsed).slice(-AGY_MAX_BOOKMARK_CHATS);
                for (let i = 0; i < keys.length; i++) {
                    const k = keys[i];
                    if (Array.isArray(parsed[k])) {
                        clean[k] = parsed[k]
                            .filter((item) => item && typeof item.id === 'string' && typeof item.label === 'string')
                            .slice(0, AGY_MAX_BOOKMARKS_PER_CHAT);
                    }
                }
                agyChatToolsState.store = clean;
                return clean;
            }
        }
    } catch {}
    agyChatToolsState.store = Object.create(null);
    return agyChatToolsState.store;
}

function saveBookmarkStore() {
    try {
        const keys = Object.keys(agyChatToolsState.store);
        while (keys.length > AGY_MAX_BOOKMARK_CHATS) {
            const oldest = keys.shift();
            delete agyChatToolsState.store[oldest];
        }
        if (typeof writePersistentKey === 'function') {
            writePersistentKey(AGY_BOOKMARKS_STORAGE_KEY, JSON.stringify(agyChatToolsState.store));
        }
    } catch {}
}

function getBookmarksForCurrentChat() {
    const scope = getCurrentChatScopeKey();
    return Array.isArray(agyChatToolsState.store[scope]) ? agyChatToolsState.store[scope] : [];
}

function extractCleanMessageText(msgEl) {
    if (!msgEl) return '';
    // Clone-free extraction skipping our own injected chrome (fold bars, shield bars, bookmark buttons)
    const parts = [];
    const walk = (node) => {
        if (!node) return;
        if (node.nodeType === 3) {
            const v = node.nodeValue || '';
            if (v) parts.push(v);
            return;
        }
        if (node.nodeType !== 1) return;
        const cls = String(node.className || '');
        if (cls.includes('agy-ru-code-fold-bar') || cls.includes('agy-ru-shield-bar') || cls.includes('agy-ru-bm-pin') || cls.includes('agy-ru-preview-trigger')) {
            return;
        }
        if (node.tagName === 'PRE') {
            const codeEl = (node.querySelector && node.querySelector('code')) || node;
            const codeCls = String((codeEl && codeEl.className) || '');
            const langMatch = codeCls.match(/language-([a-z0-9_+-]+)/i);
            const lang = langMatch ? langMatch[1] : '';
            const rawCode = extractPlainCodeText(codeEl);
            parts.push(`\n\`\`\`${lang}\n${rawCode.trimEnd()}\n\`\`\`\n`);
            return;
        }
        if (node.tagName === 'BR') {
            parts.push('\n');
            return;
        }
        const kids = node.childNodes || [];
        for (let i = 0; i < kids.length; i++) walk(kids[i]);
        if (/^(P|DIV|LI|H1|H2|H3|H4|H5|H6|BLOCKQUOTE|TR)$/.test(node.tagName)) {
            parts.push('\n');
        }
    };
    walk(msgEl);
    return parts.join('').replace(/\n{3,}/g, '\n\n').trim();
}

function extractPlainCodeText(el) {
    if (!el) return '';
    const out = [];
    const walk = (n) => {
        if (!n) return;
        if (n.nodeType === 3) { out.push(n.nodeValue || ''); return; }
        if (n.nodeType !== 1) return;
        const cls = String(n.className || '');
        if (cls.includes('agy-ru-code-fold-bar') || cls.includes('agy-ru-shield-bar') || cls.includes('agy-ru-preview-trigger')) return;
        const kids = n.childNodes || [];
        for (let i = 0; i < kids.length; i++) walk(kids[i]);
    };
    walk(el);
    return out.join('');
}

function collectChatMessageElements() {
    if (typeof document === 'undefined' || !document.querySelectorAll) return [];
    const raw = document.querySelectorAll('[data-testid="user-message-content"], [data-bubble-side="user"], [data-testid="agent-response"], [data-bubble-side="agent"]');
    const out = [];
    const seen = new Set();
    for (let i = 0; i < raw.length; i++) {
        const el = raw[i];
        if (!el || seen.has(el)) continue;
        if (el.closest && el.closest('#antigravity-ru-panel, #antigravity-ru-switcher-wrap, #antigravity-ru-bm-drawer')) continue;
        // Skip nested duplicate matches
        let nested = false;
        for (let j = 0; j < out.length; j++) {
            if (typeof out[j].el.contains === 'function' && out[j].el.contains(el)) { nested = true; break; }
        }
        if (nested) continue;
        seen.add(el);
        const testId = (el.getAttribute && el.getAttribute('data-testid')) || '';
        const side = (el.getAttribute && el.getAttribute('data-bubble-side')) || '';
        const role = (testId === 'user-message-content' || side === 'user') ? 'user' : 'agent';
        out.push({ el, role });
    }
    return out;
}

function exportChatToMarkdown() {
    const msgs = collectChatMessageElements();
    const isRu = typeof isRussianMode === 'function' ? isRussianMode() : (typeof isEnglishMode === 'function' ? !isEnglishMode() : true);
    const title = (typeof document !== 'undefined' && document.title)
        ? String(document.title).replace(/^\(\d+\)\s+/, '').trim()
        : 'Antigravity Chat';
    const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const lines = [
        `# ${title || 'Antigravity Chat'}`,
        '',
        `> ${isRu ? 'Экспортировано из Google Antigravity' : 'Exported from Google Antigravity'} · ${stamp}`,
        ''
    ];

    for (let i = 0; i < msgs.length; i++) {
        const { el, role } = msgs[i];
        const body = extractCleanMessageText(el);
        if (!body) continue;
        const heading = role === 'user'
            ? (isRu ? '## 👤 Пользователь' : '## 👤 User')
            : (isRu ? '## 🤖 Агент' : '## 🤖 Agent');
        lines.push(heading, '', body, '', '---', '');
    }

    return {
        markdown: lines.join('\n').trim() + '\n',
        messageCount: msgs.length
    };
}

function downloadChatMarkdown() {
    const res = exportChatToMarkdown();
    if (!res.markdown) return res;
    try {
        if (typeof Blob !== 'undefined' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function' && typeof document !== 'undefined') {
            const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
            const blob = new Blob([res.markdown], { type: 'text/markdown;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `antigravity-chat-${stamp}.md`;
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        }
    } catch {}
    return res;
}

function copyChatMarkdown() {
    const res = exportChatToMarkdown();
    try {
        if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText(res.markdown).catch(() => {});
        }
    } catch {}
    return res;
}

function getMessageBookmarkId(msgEl, role, idx) {
    const existing = msgEl.getAttribute && msgEl.getAttribute('data-agy-bm-id');
    if (existing) return existing;
    const text = extractCleanMessageText(msgEl);
    const id = `${role[0]}-${hashSnippetKey(text || String(idx))}`;
    if (msgEl.setAttribute) msgEl.setAttribute('data-agy-bm-id', id);
    return id;
}

function toggleMessageBookmark(msgEl, role, idx) {
    const scope = getCurrentChatScopeKey();
    const list = getBookmarksForCurrentChat().slice();
    const id = getMessageBookmarkId(msgEl, role, idx);
    const existingIdx = list.findIndex((b) => b.id === id);

    if (existingIdx >= 0) {
        list.splice(existingIdx, 1);
    } else {
        const text = extractCleanMessageText(msgEl).replace(/\s+/g, ' ').trim();
        const snippet = text.slice(0, 84);
        const label = text.slice(0, 42) + (text.length > 42 ? '…' : '');
        list.push({
            id,
            role,
            label: label || (role === 'user' ? 'Prompt' : 'Reply'),
            snippet,
            createdAt: Date.now()
        });
        if (list.length > AGY_MAX_BOOKMARKS_PER_CHAT) list.shift();
    }

    if (list.length === 0) {
        delete agyChatToolsState.store[scope];
    } else {
        agyChatToolsState.store[scope] = list;
    }
    saveBookmarkStore();
    syncBookmarkUi();
    return existingIdx < 0;
}

function jumpToBookmark(bmId) {
    const msgs = collectChatMessageElements();
    for (let i = 0; i < msgs.length; i++) {
        const id = getMessageBookmarkId(msgs[i].el, msgs[i].role, i);
        if (id === bmId) {
            const el = msgs[i].el;
            if (typeof el.scrollIntoView === 'function') {
                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            if (el.setAttribute) {
                el.setAttribute('data-agy-bm-flash', '1');
                setTimeout(() => {
                    try { el.removeAttribute('data-agy-bm-flash'); } catch {}
                }, 1400);
            }
            return el;
        }
    }
    return null;
}

function buildChatToolsCss() {
    return `
[data-agy-bm-host="1"] {
    position: relative;
}
.agy-ru-bm-pin {
    position: absolute;
    top: -10px;
    right: 8px;
    z-index: 4;
    border: 1px solid rgba(255, 255, 255, 0.14);
    background: rgba(14, 17, 26, 0.82);
    color: #94a3b8;
    border-radius: 7px;
    padding: 2px 6px;
    font-size: 11px;
    line-height: 1.25;
    cursor: pointer;
    opacity: 0;
    transition: opacity 0.16s ease, border-color 0.16s ease, color 0.16s ease, background 0.16s ease;
    backdrop-filter: blur(8px);
}
[data-agy-bm-host="1"]:hover .agy-ru-bm-pin,
.agy-ru-bm-pin:focus-visible,
.agy-ru-bm-pin[data-pinned="1"] {
    opacity: 1;
}
.agy-ru-bm-pin[data-pinned="1"] {
    border-color: rgba(251, 191, 36, 0.62);
    background: rgba(245, 158, 11, 0.22);
    color: #fde68a;
}
.agy-ru-bm-pin:hover {
    border-color: rgba(var(--agy-accent-rgb, 138, 180, 248), 0.62);
    color: #f8fafc;
}
[data-agy-bm-flash="1"] {
    outline: 2px solid rgba(251, 191, 36, 0.78) !important;
    outline-offset: 4px !important;
    border-radius: 10px !important;
    transition: outline-color 0.35s ease;
}

#antigravity-ru-bm-fab {
    position: fixed;
    top: 44px;
    right: 16px;
    z-index: 2147482996;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 4px 10px;
    border-radius: 999px;
    border: 1px solid rgba(251, 191, 36, 0.42);
    background: rgba(14, 17, 26, 0.88);
    color: #fef3c7;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    backdrop-filter: blur(12px) saturate(140%);
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.42);
    user-select: none;
}
#antigravity-ru-bm-fab[hidden] { display: none; }
#antigravity-ru-bm-fab:hover {
    border-color: rgba(251, 191, 36, 0.75);
    background: rgba(24, 24, 34, 0.95);
}

#antigravity-ru-bm-drawer {
    position: fixed;
    top: 78px;
    right: 16px;
    z-index: 2147482999;
    width: 312px;
    max-height: 390px;
    display: flex;
    flex-direction: column;
    border-radius: 14px;
    border: 1px solid rgba(var(--agy-accent-rgb, 138, 180, 248), 0.32);
    background: rgba(14, 17, 26, 0.95);
    color: #e2e8f0;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    font-size: 12px;
    backdrop-filter: blur(18px) saturate(150%);
    box-shadow: 0 18px 42px rgba(0, 0, 0, 0.58);
    overflow: hidden;
}
#antigravity-ru-bm-drawer[hidden] { display: none; }
#antigravity-ru-bm-drawer .agy-bm-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 9px 12px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    font-weight: 700;
    color: #f8fafc;
}
#antigravity-ru-bm-drawer .agy-bm-head-acts {
    display: inline-flex;
    align-items: center;
    gap: 5px;
}
#antigravity-ru-bm-drawer .agy-bm-mini-btn {
    border: 1px solid rgba(255, 255, 255, 0.14);
    background: rgba(255, 255, 255, 0.06);
    color: #cbd5e1;
    border-radius: 6px;
    padding: 2px 7px;
    font-size: 10.5px;
    font-weight: 600;
    cursor: pointer;
}
#antigravity-ru-bm-drawer .agy-bm-mini-btn:hover {
    border-color: var(--agy-accent, #8ab4f8);
    color: #fff;
}
#antigravity-ru-bm-drawer .agy-bm-list {
    overflow-y: auto;
    padding: 8px;
    display: flex;
    flex-direction: column;
    gap: 6px;
}
#antigravity-ru-bm-drawer .agy-bm-empty {
    padding: 16px 10px;
    text-align: center;
    color: #94a3b8;
    font-size: 11.5px;
}
#antigravity-ru-bm-drawer .agy-bm-row {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 8px;
    border-radius: 9px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    background: rgba(255, 255, 255, 0.03);
}
#antigravity-ru-bm-drawer .agy-bm-row:hover {
    border-color: rgba(251, 191, 36, 0.44);
    background: rgba(251, 191, 36, 0.08);
}
#antigravity-ru-bm-drawer .agy-bm-go {
    flex: 1;
    min-width: 0;
    border: none;
    background: transparent;
    color: #f1f5f9;
    font: inherit;
    text-align: left;
    cursor: pointer;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
#antigravity-ru-bm-drawer .agy-bm-del {
    border: none;
    background: transparent;
    color: #94a3b8;
    cursor: pointer;
    font-size: 12px;
    padding: 2px 4px;
    border-radius: 4px;
}
#antigravity-ru-bm-drawer .agy-bm-del:hover { color: #fda4af; }
@media (forced-colors: active) {
    #antigravity-ru-bm-fab,
    #antigravity-ru-bm-drawer {
        backdrop-filter: none;
        border: 1px solid CanvasText;
    }
}
`;
}

function renderBookmarkDrawer() {
    const drawer = agyChatToolsState.drawerEl;
    if (!drawer) return;
    while (drawer.firstChild) drawer.removeChild(drawer.firstChild);

    const isRu = typeof isRussianMode === 'function' ? isRussianMode() : (typeof isEnglishMode === 'function' ? !isEnglishMode() : true);
    const list = getBookmarksForCurrentChat();

    const head = document.createElement('div');
    head.className = 'agy-bm-head';
    const title = document.createElement('span');
    title.textContent = isRu ? `🔖 Закладки (${list.length})` : `🔖 Bookmarks (${list.length})`;

    const acts = document.createElement('div');
    acts.className = 'agy-bm-head-acts';
    const mdBtn = document.createElement('button');
    mdBtn.type = 'button';
    mdBtn.className = 'agy-bm-mini-btn';
    mdBtn.textContent = '↓ .md';
    mdBtn.title = isRu ? 'Экспорт диалога в Markdown (Alt+Shift+M)' : 'Export chat to Markdown (Alt+Shift+M)';
    mdBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        downloadChatMarkdown();
        mdBtn.textContent = '✓ .md';
        setTimeout(() => { mdBtn.textContent = '↓ .md'; }, 1200);
    });
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'agy-bm-mini-btn';
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        closeBookmarkDrawer();
    });
    acts.appendChild(mdBtn);
    acts.appendChild(closeBtn);
    head.appendChild(title);
    head.appendChild(acts);
    drawer.appendChild(head);

    const body = document.createElement('div');
    body.className = 'agy-bm-list';

    if (list.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'agy-bm-empty';
        empty.textContent = isRu
            ? 'Наведите на любое сообщение в чате и нажмите 🔖, чтобы закрепить его здесь.'
            : 'Hover any chat message and click 🔖 to pin it here.';
        body.appendChild(empty);
    } else {
        for (let i = 0; i < list.length; i++) {
            const bm = list[i];
            const row = document.createElement('div');
            row.className = 'agy-bm-row';

            const goBtn = document.createElement('button');
            goBtn.type = 'button';
            goBtn.className = 'agy-bm-go';
            goBtn.textContent = `${bm.role === 'user' ? '👤' : '🤖'} ${bm.label}`;
            goBtn.title = bm.snippet || bm.label;
            goBtn.addEventListener('click', (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                jumpToBookmark(bm.id);
            });

            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'agy-bm-del';
            delBtn.textContent = '✕';
            delBtn.title = isRu ? 'Удалить закладку' : 'Remove bookmark';
            delBtn.addEventListener('click', (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                const scope = getCurrentChatScopeKey();
                const next = getBookmarksForCurrentChat().filter((x) => x.id !== bm.id);
                if (next.length) agyChatToolsState.store[scope] = next;
                else delete agyChatToolsState.store[scope];
                saveBookmarkStore();
                syncBookmarkUi();
            });

            row.appendChild(goBtn);
            row.appendChild(delBtn);
            body.appendChild(row);
        }
    }

    drawer.appendChild(body);
}

function closeBookmarkDrawer() {
    agyChatToolsState.drawerOpen = false;
    if (agyChatToolsState.drawerEl) {
        agyChatToolsState.drawerEl.hidden = true;
        agyChatToolsState.drawerEl.setAttribute('hidden', '');
    }
}

function toggleBookmarkDrawer() {
    if (!agyChatToolsState.enabled || !agyChatToolsState.drawerEl) return;
    agyChatToolsState.drawerOpen = !agyChatToolsState.drawerOpen;
    if (agyChatToolsState.drawerOpen) {
        renderBookmarkDrawer();
        agyChatToolsState.drawerEl.hidden = false;
        agyChatToolsState.drawerEl.removeAttribute('hidden');
    } else {
        closeBookmarkDrawer();
    }
}

function syncBookmarkUi() {
    if (!agyChatToolsState.enabled || typeof document === 'undefined') return;
    const isRu = typeof isRussianMode === 'function' ? isRussianMode() : (typeof isEnglishMode === 'function' ? !isEnglishMode() : true);
    const list = getBookmarksForCurrentChat();
    const pinnedSet = new Set(list.map((b) => b.id));

    const msgs = collectChatMessageElements();
    for (let i = 0; i < msgs.length; i++) {
        const { el, role } = msgs[i];
        const id = getMessageBookmarkId(el, role, i);
        const pinned = pinnedSet.has(id);
        if (el.setAttribute) el.setAttribute('data-agy-bm-host', '1');

        let btn = el.querySelector && el.querySelector('.agy-ru-bm-pin');
        if (!btn && typeof el.appendChild === 'function') {
            btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'agy-ru-bm-pin';
            btn.setAttribute('data-agy-no-translate', '1');
            btn.addEventListener('click', (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                toggleMessageBookmark(el, role, i);
            });
            el.appendChild(btn);
        }
        if (btn) {
            btn.textContent = pinned ? '🔖' : '☆';
            btn.setAttribute('data-pinned', pinned ? '1' : '0');
            btn.title = pinned
                ? (isRu ? 'Убрать из закладок' : 'Remove bookmark')
                : (isRu ? 'Добавить в закладки' : 'Bookmark message');
        }
    }

    if (agyChatToolsState.fabEl) {
        if (list.length > 0) {
            agyChatToolsState.fabEl.hidden = false;
            agyChatToolsState.fabEl.removeAttribute('hidden');
            agyChatToolsState.fabEl.textContent = `🔖 ${list.length}`;
            agyChatToolsState.fabEl.title = isRu
                ? `Закладки диалога (${list.length}) — Alt+Shift+B`
                : `Chat bookmarks (${list.length}) — Alt+Shift+B`;
        } else {
            agyChatToolsState.fabEl.hidden = true;
            agyChatToolsState.fabEl.setAttribute('hidden', '');
        }
    }

    if (agyChatToolsState.drawerOpen) {
        renderBookmarkDrawer();
    }
}

function destroyChatTools() {
    agyChatToolsState.enabled = false;
    agyChatToolsState.drawerOpen = false;
    if (agyChatToolsState.scanTimer) {
        clearInterval(agyChatToolsState.scanTimer);
        agyChatToolsState.scanTimer = 0;
    }
    if (typeof document !== 'undefined') {
        if (document.querySelectorAll) {
            const pins = document.querySelectorAll('.agy-ru-bm-pin');
            for (let i = 0; i < pins.length; i++) {
                if (pins[i] && typeof pins[i].remove === 'function') pins[i].remove();
            }
            const hosts = document.querySelectorAll('[data-agy-bm-host]');
            for (let i = 0; i < hosts.length; i++) {
                hosts[i].removeAttribute('data-agy-bm-host');
                hosts[i].removeAttribute('data-agy-bm-id');
            }
        }
        const fab = document.getElementById('antigravity-ru-bm-fab');
        if (fab) fab.remove();
        const drawer = document.getElementById('antigravity-ru-bm-drawer');
        if (drawer) drawer.remove();
        const st = document.getElementById('antigravity-ru-chat-tools-style');
        if (st) st.remove();
    }
    agyChatToolsState.fabEl = null;
    agyChatToolsState.drawerEl = null;
}

function syncChatToolsState(enabled) {
    if (typeof document === 'undefined' || !document.body) return;
    let isTop = true;
    try { isTop = window.self === window.top; } catch { isTop = false; }
    if (!isTop) return;

    if (!enabled) {
        destroyChatTools();
        return;
    }

    if (agyChatToolsState.enabled && document.getElementById('antigravity-ru-bm-fab')) {
        syncBookmarkUi();
        return;
    }

    destroyChatTools();
    agyChatToolsState.enabled = true;
    loadBookmarkStore();

    const style = document.createElement('style');
    style.id = 'antigravity-ru-chat-tools-style';
    style.textContent = buildChatToolsCss();
    (document.head || document.documentElement).appendChild(style);

    const fab = document.createElement('button');
    fab.type = 'button';
    fab.id = 'antigravity-ru-bm-fab';
    fab.setAttribute('data-agy-no-translate', '1');
    fab.hidden = true;
    fab.setAttribute('hidden', '');
    fab.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        toggleBookmarkDrawer();
    });
    document.body.appendChild(fab);
    agyChatToolsState.fabEl = fab;

    const drawer = document.createElement('div');
    drawer.id = 'antigravity-ru-bm-drawer';
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('data-agy-no-translate', '1');
    drawer.hidden = true;
    drawer.setAttribute('hidden', '');
    document.body.appendChild(drawer);
    agyChatToolsState.drawerEl = drawer;

    if (!agyChatToolsState.eventsBound) {
        agyChatToolsState.eventsBound = true;
        window.addEventListener('keydown', (ev) => {
            if (!ev) return;
            if (ev.key === 'Escape' && agyChatToolsState.drawerOpen) {
                closeBookmarkDrawer();
                return;
            }
            if (ev.altKey && ev.shiftKey && !ev.ctrlKey && !ev.metaKey) {
                const code = ev.code || '';
                const key = String(ev.key || '').toLowerCase();
                if (agyChatToolsState.enabled && (code === 'KeyB' || key === 'b')) {
                    ev.preventDefault();
                    ev.stopPropagation();
                    toggleBookmarkDrawer();
                } else if (code === 'KeyM' || key === 'm') {
                    ev.preventDefault();
                    ev.stopPropagation();
                    downloadChatMarkdown();
                }
            }
        }, true);

        document.addEventListener('click', (ev) => {
            if (!agyChatToolsState.drawerOpen) return;
            const t = ev && ev.target;
            if (t && t.closest && t.closest('#antigravity-ru-bm-drawer, #antigravity-ru-bm-fab')) return;
            closeBookmarkDrawer();
        }, true);
    }

    syncBookmarkUi();
    agyChatToolsState.scanTimer = setInterval(() => {
        if (!agyChatToolsState.enabled || (typeof document !== 'undefined' && document.hidden)) return;
        syncBookmarkUi();
    }, 1800);
}

function mountChatTools() {
    const enabled = typeof getAgySettings === 'function' ? getAgySettings().chatBookmarks !== false : true;
    syncChatToolsState(enabled);
}

if (typeof window !== 'undefined') {
    window.__antigravity_ru_chat = {
        exportMarkdown: exportChatToMarkdown,
        downloadMarkdown: downloadChatMarkdown,
        copyMarkdown: copyChatMarkdown,
        toggleBookmark: toggleMessageBookmark,
        getBookmarks: getBookmarksForCurrentChat,
        jumpToBookmark,
        toggleDrawer: toggleBookmarkDrawer,
        sync: syncBookmarkUi
    };
}
