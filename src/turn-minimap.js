// Interactive Turn Minimap for long chats (100% local, pure DOM/CSS, 0 network)
// Renders a slim right-edge vertical rail of all conversation turns (prompts, replies, errors, bookmarks).
// Hidden automatically when < 2 turns; 0% CPU when disabled.

const agyMinimapState = {
    enabled: false,
    railEl: null,
    tipEl: null,
    turns: [],
    activeIdx: -1,
    observer: null,
    scanTimer: 0,
    scrollRaf: 0,
    scrollBound: false,
    focusTimer: 0
};

const AGY_MINIMAP_ERROR_RE = /\b(?:uncaught|typeerror|syntaxerror|referenceerror|traceback|segfault|enoent|eperm|eacces|exit code [1-9]|command failed)\b|ошибка\s+выполнения/i;

function buildTurnMinimapCss() {
    return `
#antigravity-ru-minimap {
    position: fixed;
    right: 6px;
    top: 50%;
    transform: translateY(-50%);
    z-index: 2147482960;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 4px;
    padding: 7px 4px;
    max-height: 62vh;
    overflow-y: auto;
    scrollbar-width: none;
    border-radius: 999px;
    background: rgba(14, 16, 24, 0.42);
    border: 1px solid rgba(var(--agy-accent-rgb, 138, 180, 248), 0.16);
    backdrop-filter: blur(8px);
    opacity: 0.56;
    transition: opacity 0.18s ease, background 0.18s ease;
    user-select: none;
}
#antigravity-ru-minimap::-webkit-scrollbar { display: none; }
#antigravity-ru-minimap[hidden] { display: none; }
#antigravity-ru-minimap:hover,
#antigravity-ru-minimap:focus-within {
    opacity: 1;
    background: var(--agy-panel-bg, rgba(16, 19, 28, 0.88));
}
[data-agy-color-scheme="light"] #antigravity-ru-minimap {
    background: rgba(246, 248, 252, 0.72);
    border-color: rgba(30, 41, 59, 0.18);
}
#antigravity-ru-minimap .agy-mm-tick {
    position: relative;
    border: none;
    padding: 2px 3px;
    background: transparent;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    width: 18px;
}
#antigravity-ru-minimap .agy-mm-bar {
    display: block;
    height: 4px;
    width: 7px;
    border-radius: 999px;
    background: rgba(148, 163, 184, 0.55);
    transition: width 0.14s ease, background 0.14s ease, transform 0.14s ease;
}
#antigravity-ru-minimap .agy-mm-tick[data-kind="user"] .agy-mm-bar {
    width: 9px;
    height: 5px;
    background: rgba(var(--agy-accent-rgb, 138, 180, 248), 0.85);
}
#antigravity-ru-minimap .agy-mm-tick[data-heavy="1"] .agy-mm-bar {
    width: 12px;
}
#antigravity-ru-minimap .agy-mm-tick[data-error="1"] .agy-mm-bar {
    width: 11px;
    height: 5px;
    border-radius: 2px;
    background: #f43f5e;
}
#antigravity-ru-minimap .agy-mm-tick[data-bookmarked="1"] .agy-mm-bar {
    width: 13px;
    height: 5px;
    background: #fbbf24;
    box-shadow: 0 0 6px rgba(251, 191, 36, 0.7);
}
#antigravity-ru-minimap .agy-mm-tick[data-active="1"] .agy-mm-bar,
#antigravity-ru-minimap .agy-mm-tick:hover .agy-mm-bar,
#antigravity-ru-minimap .agy-mm-tick:focus-visible .agy-mm-bar {
    width: 14px;
    background: var(--agy-accent, #8ab4f8);
    transform: scaleY(1.25);
}
#antigravity-ru-minimap-tip {
    position: fixed;
    right: 34px;
    z-index: 2147482961;
    max-width: 240px;
    padding: 5px 9px;
    border-radius: 8px;
    border: 1px solid rgba(var(--agy-accent-rgb, 138, 180, 248), 0.36);
    background: var(--agy-panel-bg, rgba(14, 17, 26, 0.95));
    color: var(--agy-text, #f1f5f9);
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    font-size: 11px;
    font-weight: 500;
    line-height: 1.3;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    pointer-events: none;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.42);
}
#antigravity-ru-minimap-tip[hidden] { display: none; }
@media (prefers-reduced-motion: reduce) {
    #antigravity-ru-minimap,
    #antigravity-ru-minimap .agy-mm-bar {
        transition: none;
    }
}
@media (forced-colors: active) {
    #antigravity-ru-minimap {
        backdrop-filter: none;
        border: 1px solid CanvasText;
    }
    #antigravity-ru-minimap .agy-mm-bar {
        background: CanvasText;
    }
    #antigravity-ru-minimap .agy-mm-tick[data-active="1"] .agy-mm-bar {
        background: Highlight;
    }
}
`;
}

function collectMinimapTurns() {
    if (typeof document === 'undefined' || !document.querySelectorAll) return [];
    const nodes = document.querySelectorAll(
        '[data-testid="user-message-content"], [data-bubble-side="user"], [data-testid="agent-response"], [data-bubble-side="agent"]'
    );
    const seen = new Set();
    const out = [];
    for (let i = 0; i < nodes.length; i++) {
        const el = nodes[i];
        if (!el || el.nodeType !== 1 || seen.has(el)) continue;
        if (el.closest && el.closest('#antigravity-ru-panel, #antigravity-ru-bm-drawer, [role="dialog"]')) continue;
        // Skip nested duplicate matches
        let dup = false;
        let p = el.parentElement;
        while (p && p !== document.body) {
            if (seen.has(p)) { dup = true; break; }
            p = p.parentElement;
        }
        if (dup) continue;
        seen.add(el);

        const tid = (el.getAttribute && el.getAttribute('data-testid')) || '';
        const side = (el.getAttribute && el.getAttribute('data-bubble-side')) || '';
        const kind = (tid === 'user-message-content' || side === 'user') ? 'user' : 'agent';
        const rawText = String(el.textContent || '').replace(/\s+/g, ' ').trim();
        const snippet = rawText.length > 64 ? rawText.slice(0, 63) + '…' : (rawText || (kind === 'user' ? 'Prompt' : 'Reply'));
        const hasPre = Boolean(el.querySelector && el.querySelector('pre'));
        const heavy = kind === 'agent' && (rawText.length > 900 || hasPre);
        const hasError = kind === 'agent' && AGY_MINIMAP_ERROR_RE.test(rawText.slice(0, 1200));
        const bmPin = el.querySelector && el.querySelector('.agy-ru-bm-pin');
        const bookmarked = Boolean(bmPin && bmPin.getAttribute && bmPin.getAttribute('data-pinned') === '1');
        out.push({ el, kind, snippet, heavy, hasError, bookmarked, index: out.length });
    }
    return out;
}

function hideMinimapTip() {
    if (agyMinimapState.tipEl) {
        agyMinimapState.tipEl.hidden = true;
        agyMinimapState.tipEl.setAttribute('hidden', '');
    }
}

function showMinimapTip(turn, tickEl) {
    const tip = agyMinimapState.tipEl;
    if (!tip || !turn) return;
    const badges = [];
    badges.push(turn.kind === 'user' ? '👤' : '⚡');
    if (turn.bookmarked) badges.push('★');
    if (turn.hasError) badges.push('⚠');
    tip.textContent = `#${turn.index + 1} ${badges.join(' ')} ${turn.snippet}`;
    if (tickEl && typeof tickEl.getBoundingClientRect === 'function') {
        const rect = tickEl.getBoundingClientRect();
        const top = Math.max(12, Math.min((window.innerHeight || 800) - 38, Math.round(rect.top - 6)));
        tip.style.top = `${top}px`;
    }
    tip.hidden = false;
    tip.removeAttribute('hidden');
}

function jumpToMinimapTurn(index) {
    const turn = agyMinimapState.turns[index];
    if (!turn || !turn.el) return null;
    if (typeof turn.el.scrollIntoView === 'function') {
        try { turn.el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch {
            try { turn.el.scrollIntoView(); } catch {}
        }
    }
    if (agyMinimapState.focusTimer) clearTimeout(agyMinimapState.focusTimer);
    if (typeof turn.el.setAttribute === 'function') {
        turn.el.setAttribute('data-agy-ru-turn-focus', '1');
        agyMinimapState.focusTimer = setTimeout(() => {
            agyMinimapState.focusTimer = 0;
            try { turn.el.removeAttribute('data-agy-ru-turn-focus'); } catch {}
        }, 900);
        if (agyMinimapState.focusTimer && typeof agyMinimapState.focusTimer.unref === 'function') {
            agyMinimapState.focusTimer.unref();
        }
    }
    setMinimapActiveIndex(index);
    return turn.el;
}

function setMinimapActiveIndex(idx) {
    agyMinimapState.activeIdx = idx;
    const rail = agyMinimapState.railEl;
    if (!rail) return;
    const ticks = rail.childNodes || [];
    for (let i = 0; i < ticks.length; i++) {
        if (ticks[i] && typeof ticks[i].setAttribute === 'function') {
            ticks[i].setAttribute('data-active', i === idx ? '1' : '0');
        }
    }
}

function syncActiveMinimapTickFromViewport() {
    agyMinimapState.scrollRaf = 0;
    if (!agyMinimapState.enabled || agyMinimapState.turns.length < 2) return;
    const mid = (typeof window !== 'undefined' && window.innerHeight ? window.innerHeight : 800) * 0.42;
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < agyMinimapState.turns.length; i++) {
        const el = agyMinimapState.turns[i].el;
        if (!el || typeof el.getBoundingClientRect !== 'function') continue;
        const r = el.getBoundingClientRect();
        const d = Math.abs(r.top - mid);
        if (d < bestDist) {
            bestDist = d;
            bestIdx = i;
        }
    }
    setMinimapActiveIndex(bestIdx);
}

function clearMinimapRailChildren(rail) {
    if (!rail) return;
    while (rail.firstChild) {
        if (typeof rail.removeChild === 'function') rail.removeChild(rail.firstChild);
        else if (typeof rail.firstChild.remove === 'function') rail.firstChild.remove();
        else break;
    }
}

function syncTurnMinimap() {
    const rail = agyMinimapState.railEl;
    if (!rail || !agyMinimapState.enabled) return;

    const turns = collectMinimapTurns();
    if (turns.length < 2) {
        agyMinimapState.turns = [];
        clearMinimapRailChildren(rail);
        rail.hidden = true;
        rail.setAttribute('hidden', '');
        hideMinimapTip();
        return;
    }
    agyMinimapState.turns = turns;
    clearMinimapRailChildren(rail);

    const isRu = typeof isRussianMode === 'function' ? isRussianMode() : (typeof isEnglishMode === 'function' ? !isEnglishMode() : true);
    rail.setAttribute('aria-label', isRu ? 'Миникарта ходов чата' : 'Chat turn minimap');

    for (let i = 0; i < turns.length; i++) {
        const t = turns[i];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'agy-mm-tick';
        btn.setAttribute('data-kind', t.kind);
        btn.setAttribute('data-heavy', t.heavy ? '1' : '0');
        btn.setAttribute('data-error', t.hasError ? '1' : '0');
        btn.setAttribute('data-bookmarked', t.bookmarked ? '1' : '0');
        btn.setAttribute('data-active', i === agyMinimapState.activeIdx ? '1' : '0');
        btn.setAttribute('aria-label', `#${i + 1}: ${t.snippet}`);

        const bar = document.createElement('span');
        bar.className = 'agy-mm-bar';
        bar.setAttribute('aria-hidden', 'true');
        btn.appendChild(bar);

        btn.addEventListener('mouseenter', () => showMinimapTip(t, btn));
        btn.addEventListener('focus', () => showMinimapTip(t, btn));
        btn.addEventListener('mouseleave', hideMinimapTip);
        btn.addEventListener('blur', hideMinimapTip);
        btn.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            jumpToMinimapTurn(i);
        });
        rail.appendChild(btn);
    }

    rail.hidden = false;
    rail.removeAttribute('hidden');
    syncActiveMinimapTickFromViewport();
}

function scheduleTurnMinimapSync() {
    if (!agyMinimapState.enabled) return;
    if (agyMinimapState.scanTimer) clearTimeout(agyMinimapState.scanTimer);
    agyMinimapState.scanTimer = setTimeout(() => {
        agyMinimapState.scanTimer = 0;
        syncTurnMinimap();
    }, 240);
    if (agyMinimapState.scanTimer && typeof agyMinimapState.scanTimer.unref === 'function') {
        agyMinimapState.scanTimer.unref();
    }
}

function syncTurnMinimapState(enabled) {
    let isTop = true;
    try { isTop = typeof window !== 'undefined' && window.self === window.top; } catch { isTop = false; }
    if (!isTop) return;

    agyMinimapState.enabled = Boolean(enabled);
    if (typeof document === 'undefined' || !document.body) return;

    if (!agyMinimapState.enabled) {
        if (agyMinimapState.observer) {
            try { agyMinimapState.observer.disconnect(); } catch {}
            agyMinimapState.observer = null;
        }
        if (agyMinimapState.scanTimer) {
            clearTimeout(agyMinimapState.scanTimer);
            agyMinimapState.scanTimer = 0;
        }
        if (agyMinimapState.focusTimer) {
            clearTimeout(agyMinimapState.focusTimer);
            agyMinimapState.focusTimer = 0;
        }
        if (agyMinimapState.scrollRaf && typeof cancelAnimationFrame === 'function') {
            cancelAnimationFrame(agyMinimapState.scrollRaf);
            agyMinimapState.scrollRaf = 0;
        }
        if (agyMinimapState.scrollBound && agyMinimapState.onScroll && typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
            window.removeEventListener('scroll', agyMinimapState.onScroll, true);
            agyMinimapState.scrollBound = false;
        }
        agyMinimapState.turns = [];
        hideMinimapTip();
        if (agyMinimapState.railEl) {
            clearMinimapRailChildren(agyMinimapState.railEl);
            if (typeof agyMinimapState.railEl.remove === 'function') agyMinimapState.railEl.remove();
            agyMinimapState.railEl = null;
        }
        if (agyMinimapState.tipEl) {
            if (typeof agyMinimapState.tipEl.remove === 'function') agyMinimapState.tipEl.remove();
            agyMinimapState.tipEl = null;
        }
        const st = document.getElementById('antigravity-ru-minimap-style');
        if (st && typeof st.remove === 'function') st.remove();
        return;
    }

    if (!document.getElementById('antigravity-ru-minimap-style')) {
        const st = document.createElement('style');
        st.id = 'antigravity-ru-minimap-style';
        st.textContent = buildTurnMinimapCss();
        (document.head || document.documentElement).appendChild(st);
    }

    if (!agyMinimapState.railEl) {
        const rail = document.createElement('nav');
        rail.id = 'antigravity-ru-minimap';
        rail.setAttribute('data-agy-no-translate', '1');
        rail.hidden = true;
        rail.setAttribute('hidden', '');
        document.body.appendChild(rail);
        agyMinimapState.railEl = rail;
    }

    if (!agyMinimapState.tipEl) {
        const tip = document.createElement('div');
        tip.id = 'antigravity-ru-minimap-tip';
        tip.setAttribute('role', 'tooltip');
        tip.setAttribute('data-agy-no-translate', '1');
        tip.hidden = true;
        tip.setAttribute('hidden', '');
        document.body.appendChild(tip);
        agyMinimapState.tipEl = tip;
    }

    if (!agyMinimapState.scrollBound && typeof window !== 'undefined') {
        agyMinimapState.scrollBound = true;
        if (!agyMinimapState.onScroll) {
            agyMinimapState.onScroll = () => {
                if (!agyMinimapState.enabled || agyMinimapState.scrollRaf) return;
                if (typeof requestAnimationFrame === 'function') {
                    agyMinimapState.scrollRaf = requestAnimationFrame(syncActiveMinimapTickFromViewport);
                } else {
                    syncActiveMinimapTickFromViewport();
                }
            };
        }
        window.addEventListener('scroll', agyMinimapState.onScroll, true);
    }

    if (!agyMinimapState.observer && typeof MutationObserver !== 'undefined') {
        agyMinimapState.observer = new MutationObserver((muts) => {
            for (let i = 0; i < muts.length; i++) {
                const t = muts[i].target;
                if (t && t.closest && t.closest('#antigravity-ru-minimap, #antigravity-ru-panel, #antigravity-ru-stats-pop')) continue;
                if (muts[i].addedNodes && muts[i].addedNodes.length > 0) {
                    scheduleTurnMinimapSync();
                    return;
                }
            }
        });
        try { agyMinimapState.observer.observe(document.body, { childList: true, subtree: true }); } catch {}
    }

    syncTurnMinimap();
}

function mountTurnMinimap() {
    let isTop = true;
    try { isTop = typeof window !== 'undefined' && window.self === window.top; } catch { isTop = false; }
    if (!isTop) return;
    const cfg = typeof getAgySettings === 'function' ? getAgySettings() : {};
    syncTurnMinimapState(cfg.turnMinimap !== false);
}

if (typeof window !== 'undefined') {
    window.__antigravity_ru_minimap = {
        sync: syncTurnMinimap,
        jumpTo: jumpToMinimapTurn,
        getTurns: () => agyMinimapState.turns.map((t) => ({
            index: t.index,
            kind: t.kind,
            snippet: t.snippet,
            heavy: t.heavy,
            hasError: t.hasError,
            bookmarked: t.bookmarked
        })),
        isEnabled: () => agyMinimapState.enabled
    };
}
