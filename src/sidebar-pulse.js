// Sidebar Running Border Beam + Taskbar Unread (N) Badge (MIT, 100% local, zero network)
// Highlights active/running conversations in the sidebar with a subtle sweep beam (amber when awaiting approval)
// and displays (N) unread completions in document.title (taskbar) when background chats finish.

const agySidebarPulseState = {
    enabled: false,
    timer: 0,
    runningIds: new Set(),
    unreadIds: new Set(),
    baseTitle: '',
    eventsBound: false
};

const SIDEBAR_ATTENTION_RE = /\b(needs attention|awaiting approval|waiting for approval|permission required)\b|требует внимания|ждёт подтверждения|ожидание подтверждения/i;
const SIDEBAR_RUNNING_RE = /\b(running|generating|thinking|working|in progress|streaming)\b|выполняется|думает|генерирует|в работе/i;

function buildSidebarPulseCss() {
    return `
@keyframes agy-ru-sb-sweep {
    0% { transform: translateX(-100%); }
    100% { transform: translateX(220%); }
}
@keyframes agy-ru-sb-pulse {
    0%, 100% { opacity: 0.55; }
    50% { opacity: 1; }
}
[data-agy-sidebar-beam="running"],
[data-agy-sidebar-beam="attention"] {
    position: relative !important;
    overflow: hidden !important;
    box-shadow: inset 2px 0 0 var(--agy-sb-color, var(--agy-accent, #8ab4f8)) !important;
}
[data-agy-sidebar-beam="running"] {
    --agy-sb-color: var(--agy-accent, #8ab4f8);
    background-image: linear-gradient(90deg, rgba(var(--agy-accent-rgb, 138, 180, 248), 0.12) 0%, transparent 72%) !important;
}
[data-agy-sidebar-beam="attention"] {
    --agy-sb-color: #f59e0b;
    background-image: linear-gradient(90deg, rgba(245, 158, 11, 0.18) 0%, transparent 78%) !important;
}
[data-agy-sidebar-beam="running"]::after,
[data-agy-sidebar-beam="attention"]::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 1.5px;
    background: linear-gradient(90deg, transparent 0%, var(--agy-sb-color, #8ab4f8) 50%, transparent 100%);
    pointer-events: none;
    opacity: 0.85;
}
@media (prefers-reduced-motion: no-preference) {
    [data-agy-sidebar-beam="running"]::after {
        width: 45%;
        right: auto;
        animation: agy-ru-sb-sweep 2.1s cubic-bezier(0.4, 0, 0.2, 1) infinite;
    }
    [data-agy-sidebar-beam="attention"]::after {
        animation: agy-ru-sb-pulse 1.5s ease-in-out infinite;
    }
}
[data-agy-sidebar-unread="1"] {
    box-shadow: inset 2px 0 0 #34d399 !important;
}
@media (forced-colors: active) {
    [data-agy-sidebar-beam="running"],
    [data-agy-sidebar-beam="attention"],
    [data-agy-sidebar-unread="1"] {
        outline: 1px solid Highlight;
    }
}
`;
}

function getSidebarRowId(rowEl, idx) {
    if (!rowEl) return `row-${idx}`;
    const explicit = (rowEl.getAttribute && (
        rowEl.getAttribute('data-conversation-id') ||
        rowEl.getAttribute('data-id') ||
        rowEl.getAttribute('href') ||
        rowEl.getAttribute('aria-label')
    )) || '';
    if (explicit) return explicit.slice(0, 80);
    const txt = String(rowEl.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 64);
    return txt || `row-${idx}`;
}

function classifySidebarRow(rowEl) {
    if (!rowEl || rowEl.nodeType !== 1) return 'idle';
    const statusAttr = String((rowEl.getAttribute && (
        rowEl.getAttribute('data-status') ||
        rowEl.getAttribute('data-state') ||
        rowEl.getAttribute('aria-label')
    )) || '');
    const txt = String(rowEl.textContent || '');
    const combined = `${statusAttr} ${txt}`;

    if (SIDEBAR_ATTENTION_RE.test(combined)) return 'attention';
    if (rowEl.querySelector && rowEl.querySelector('[data-status="attention"], [data-state="attention"], [data-needs-attention="true"]')) {
        return 'attention';
    }
    if (SIDEBAR_RUNNING_RE.test(statusAttr)) return 'running';
    if (rowEl.querySelector && rowEl.querySelector('.animate-spin, [data-status="running"], [data-state="running"], [aria-busy="true"], [role="progressbar"]')) {
        return 'running';
    }
    if (rowEl.getAttribute && rowEl.getAttribute('aria-busy') === 'true') {
        return 'running';
    }
    return 'idle';
}

function isSidebarRowActive(rowEl) {
    if (!rowEl || !rowEl.getAttribute) return false;
    if (rowEl.getAttribute('aria-current') === 'page' || rowEl.getAttribute('aria-selected') === 'true' || rowEl.getAttribute('data-active') === 'true') {
        return true;
    }
    const cls = String(rowEl.className || '');
    return /\bactive\b|\bselected\b/i.test(cls);
}

function syncTaskbarTitleBadge() {
    if (typeof document === 'undefined' || typeof document.title !== 'string') return;
    const raw = document.title;
    const clean = raw.replace(/^\(\d+\)\s+/, '');
    if (clean) agySidebarPulseState.baseTitle = clean;
    const base = agySidebarPulseState.baseTitle || clean || 'Antigravity';
    const count = agySidebarPulseState.enabled ? agySidebarPulseState.unreadIds.size : 0;
    const target = count > 0 ? `(${count}) ${base}` : base;
    if (document.title !== target) {
        document.title = target;
    }
}

function clearSidebarPulseDecorations() {
    if (typeof document !== 'undefined' && document.querySelectorAll) {
        const nodes = document.querySelectorAll('[data-agy-sidebar-beam], [data-agy-sidebar-unread]');
        for (let i = 0; i < nodes.length; i++) {
            nodes[i].removeAttribute('data-agy-sidebar-beam');
            nodes[i].removeAttribute('data-agy-sidebar-unread');
        }
    }
    agySidebarPulseState.runningIds.clear();
    agySidebarPulseState.unreadIds.clear();
    syncTaskbarTitleBadge();
}

function scanSidebarPulseDom() {
    if (!agySidebarPulseState.enabled || typeof document === 'undefined' || !document.querySelectorAll) return;

    const containers = document.querySelectorAll('aside, nav, [data-testid="sidebar"]');
    const rows = [];
    const seenEls = new Set();
    for (let c = 0; c < containers.length; c++) {
        const box = containers[c];
        if (!box || (box.closest && box.closest('#antigravity-ru-panel, #antigravity-ru-switcher-wrap'))) continue;
        const found = box.querySelectorAll ? box.querySelectorAll('a, button, [role="listitem"], [role="treeitem"], [data-conversation-id], .side-item') : [];
        for (let i = 0; i < found.length; i++) {
            const el = found[i];
            if (!el || seenEls.has(el)) continue;
            seenEls.add(el);
            rows.push(el);
        }
    }

    const nextRunning = new Set();
    const isWindowFocused = typeof document.hasFocus === 'function' ? document.hasFocus() && !document.hidden : !document.hidden;

    for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const id = getSidebarRowId(row, i);
        const state = classifySidebarRow(row);
        const active = isSidebarRowActive(row);

        if (active && isWindowFocused && agySidebarPulseState.unreadIds.has(id)) {
            agySidebarPulseState.unreadIds.delete(id);
        }

        if (state === 'running' || state === 'attention') {
            nextRunning.add(id);
            row.setAttribute('data-agy-sidebar-beam', state);
            row.removeAttribute('data-agy-sidebar-unread');
        } else {
            row.removeAttribute('data-agy-sidebar-beam');
            if (agySidebarPulseState.runningIds.has(id) && (!active || !isWindowFocused)) {
                agySidebarPulseState.unreadIds.add(id);
            }
            if (agySidebarPulseState.unreadIds.has(id)) {
                row.setAttribute('data-agy-sidebar-unread', '1');
            } else {
                row.removeAttribute('data-agy-sidebar-unread');
            }
        }
    }

    agySidebarPulseState.runningIds = nextRunning;
    syncTaskbarTitleBadge();
}

function destroySidebarPulse() {
    agySidebarPulseState.enabled = false;
    if (agySidebarPulseState.timer) {
        clearInterval(agySidebarPulseState.timer);
        agySidebarPulseState.timer = 0;
    }
    clearSidebarPulseDecorations();
    if (typeof document !== 'undefined') {
        const st = document.getElementById('antigravity-ru-sidebar-pulse-style');
        if (st) st.remove();
    }
}

function syncSidebarPulseState(enabled) {
    if (typeof document === 'undefined' || !document.body) return;
    let isTop = true;
    try { isTop = window.self === window.top; } catch { isTop = false; }
    if (!isTop) return;

    if (!enabled) {
        destroySidebarPulse();
        return;
    }

    if (agySidebarPulseState.enabled && document.getElementById('antigravity-ru-sidebar-pulse-style')) {
        scanSidebarPulseDom();
        return;
    }

    destroySidebarPulse();
    agySidebarPulseState.enabled = true;

    const style = document.createElement('style');
    style.id = 'antigravity-ru-sidebar-pulse-style';
    style.textContent = buildSidebarPulseCss();
    (document.head || document.documentElement).appendChild(style);

    if (!agySidebarPulseState.eventsBound) {
        agySidebarPulseState.eventsBound = true;
        if (typeof window !== 'undefined') {
            window.addEventListener('focus', () => {
                if (!agySidebarPulseState.enabled) return;
                // Clear unread count for active chat on focus; keep background unread until clicked
                scanSidebarPulseDom();
            }, { passive: true });
        }
        document.addEventListener('visibilitychange', () => {
            if (agySidebarPulseState.enabled && !document.hidden) {
                scanSidebarPulseDom();
            }
        });
        document.addEventListener('click', (ev) => {
            if (!agySidebarPulseState.enabled) return;
            const t = ev && ev.target;
            const row = t && t.closest ? t.closest('aside a, aside button, aside [role="listitem"], aside .side-item, nav a, nav button') : null;
            if (row) {
                const id = getSidebarRowId(row, 0);
                agySidebarPulseState.unreadIds.delete(id);
                row.removeAttribute('data-agy-sidebar-unread');
                syncTaskbarTitleBadge();
            }
        }, true);
    }

    scanSidebarPulseDom();
    agySidebarPulseState.timer = setInterval(() => {
        if (!agySidebarPulseState.enabled || (typeof document !== 'undefined' && document.hidden)) return;
        scanSidebarPulseDom();
    }, 1400);
    if (agySidebarPulseState.timer && typeof agySidebarPulseState.timer.unref === 'function') {
        agySidebarPulseState.timer.unref();
    }
}

function mountSidebarPulse() {
    const enabled = typeof getAgySettings === 'function' ? getAgySettings().sidebarBeam !== false : true;
    syncSidebarPulseState(enabled);
}

if (typeof window !== 'undefined') {
    window.__antigravity_ru_sidebar = {
        scan: scanSidebarPulseDom,
        classify: classifySidebarRow,
        getUnreadCount: () => agySidebarPulseState.unreadIds.size,
        clearUnread: () => {
            agySidebarPulseState.unreadIds.clear();
            syncTaskbarTitleBadge();
        }
    };
}
