// Native In-App Context & Token Cockpit (0 CDP, 0 daemons, 0 external windows, 0 innerHTML)
// Docked cleanly in Antigravity's top titlebar with live SVG context ring, 5-min KV-cache warmth timer,
// Context X-Ray breakdown, Step-by-Step Request Flow ledger, Per-Model & API value split,
// 30-Day Heatmap + Trends, Recent Sessions switcher, 1-click /compact, and offline JSON/CSV export.

const AGY_KV_CACHE_TTL_MS = 5 * 60 * 1000;

const agySessionStatsState = {
    enabled: false,
    popOpen: false,
    activeTab: 'session', // 'session' | 'turns' | 'models' | 'heatmap'
    expandedStepKey: '',
    pinnedConvId: '',
    lastData: null,
    heatmapData: null,
    pillEl: null,
    pillRingArcEl: null,
    pillPctEl: null,
    pillCacheEl: null,
    pillCacheLabelEl: null,
    pillTextEl: null,
    popEl: null,
    pollTimer: 0,
    tickTimer: 0,
    eventsBound: false
};

function formatStatTokens(n) {
    const v = Math.max(0, Math.round(Number(n) || 0));
    if (v >= 1000000) return `${(v / 1000000).toFixed(2).replace(/\.00$/, '')}M`;
    if (v >= 10000) return `${(v / 1000).toFixed(1)}k`;
    if (v >= 1000) return `${(v / 1000).toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1')}k`;
    return String(v);
}

function formatSignedTokens(n) {
    const num = Math.round(Number(n) || 0);
    if (num === 0) return '0';
    return (num > 0 ? '+' : '−') + formatStatTokens(Math.abs(num));
}

function formatUsd(n) {
    const v = Number(n) || 0;
    if (v <= 0) return '$0.00';
    if (v < 0.01) return '<$0.01';
    if (v < 10) return `$${v.toFixed(2)}`;
    return `$${v.toFixed(1)}`;
}

function formatModelShortName(raw) {
    const s = String(raw || '').trim().split('/').pop() || 'Antigravity';
    return s
        .replace(/^models\//i, '')
        .replace(/[-_]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase())
        .slice(0, 28);
}

function formatStepClock(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (!Number.isFinite(d.getTime())) return '';
    const pad = (x) => String(x).padStart(2, '0');
    return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function computeKvCacheWarmth(lastTurnTsMs, nowMs) {
    const ts = Number(lastTurnTsMs) || 0;
    if (!ts) return { state: 'unknown', remainMs: 0, label: '--:--', pct: 0 };
    const elapsed = Math.max(0, (nowMs || Date.now()) - ts);
    const remain = Math.max(0, AGY_KV_CACHE_TTL_MS - elapsed);
    const secs = Math.ceil(remain / 1000);
    const mm = Math.floor(secs / 60);
    const ss = String(secs % 60).padStart(2, '0');
    const pct = Math.round((remain / AGY_KV_CACHE_TTL_MS) * 100);
    if (remain <= 0) return { state: 'cold', remainMs: 0, label: '0:00', pct: 0 };
    if (remain <= 60000) return { state: 'cooling', remainMs: remain, label: `${mm}:${ss}`, pct };
    return { state: 'warm', remainMs: remain, label: `${mm}:${ss}`, pct };
}

function detectActiveConvUuid() {
    if (agySessionStatsState.pinnedConvId) return agySessionStatsState.pinnedConvId;
    if (typeof document !== 'undefined' && document.querySelectorAll) {
        try {
            const views = Array.from(document.querySelectorAll('[data-testid="conversation-view"][data-cascade-id], [data-cascade-id], [data-conversation-id]'));
            for (let i = 0; i < views.length; i++) {
                const el = views[i];
                if (el.hidden || (el.style && el.style.display === 'none')) continue;
                const cid = (el.getAttribute && (el.getAttribute('data-cascade-id') || el.getAttribute('data-conversation-id'))) || '';
                if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cid)) {
                    return cid.toLowerCase();
                }
            }
        } catch {}
    }
    if (typeof window === 'undefined') return '';
    try {
        const raw = String((window.location && (window.location.pathname + window.location.search + window.location.hash)) || '');
        const m = raw.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
        return m ? m[0].toLowerCase() : '';
    } catch {
        return '';
    }
}

function isElementRectVisible(el) {
    if (!el || el.hidden) return false;
    if (el.style && (el.style.display === 'none' || el.style.visibility === 'hidden' || el.style.opacity === '0')) return false;
    try {
        if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
            const cs = window.getComputedStyle(el);
            if (cs && (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0)) return false;
        }
        if (typeof el.getBoundingClientRect === 'function') {
            const r = el.getBoundingClientRect();
            if (r && (r.width <= 0 || r.height <= 0)) return false;
        }
    } catch {}
    return true;
}

function readOfficialContextSummary() {
    if (typeof document === 'undefined' || !document.querySelectorAll) return null;
    try {
        const indicators = Array.from(document.querySelectorAll('[data-testid="context-usage-indicator"]'));
        const ind = indicators.find((el) => isElementRectVisible(el)) || indicators[0];
        if (!ind) return null;

        // 1. Read live authoritative summary from Antigravity's P8d React Fiber hook state (0 CDP, read-only)
        try {
            const fiberKey = Object.keys(ind).find((k) => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$'));
            let cur = fiberKey ? ind[fiberKey] : null;
            for (let depth = 0; cur && depth < 12; depth++) {
                let st = cur.memoizedState;
                for (let h = 0; st && h < 14; h++) {
                    const cand = st.memoizedState;
                    const val = (cand && typeof cand === 'object' && 'current' in cand && cand.current && typeof cand.current === 'object')
                        ? cand.current
                        : (cand && typeof cand === 'object' && typeof cand.getSnapshot === 'function' ? null : cand);
                    if (
                        val && typeof val === 'object' &&
                        typeof val.maxTokens === 'number' && val.maxTokens >= 1000 &&
                        typeof val.usedTokens === 'number' && val.usedTokens >= 0 &&
                        typeof val.instructionTokens === 'number' &&
                        typeof val.conversationTokens === 'number'
                    ) {
                        const usedFrac = typeof val.usedFraction === 'number'
                            ? val.usedFraction
                            : Math.min(1, val.usedTokens / val.maxTokens);
                        return {
                            source: 'official-fiber',
                            usedTokens: Math.round(val.usedTokens),
                            maxTokens: Math.round(val.maxTokens),
                            usedFraction: Math.max(0, Math.min(1, usedFrac)),
                            percent: Math.round(Math.max(0, Math.min(1, usedFrac)) * 100),
                            instructionTokens: Math.max(0, Math.round(val.instructionTokens)),
                            conversationTokens: Math.max(0, Math.round(val.conversationTokens)),
                            freeTokens: Math.max(0, Math.round(typeof val.freeTokens === 'number' ? val.freeTokens : (val.maxTokens - val.usedTokens))),
                            compactedSinceLastCall: Boolean(val.compactedSinceLastCall)
                        };
                    }
                    st = st.next;
                }
                cur = cur.return;
            }
        } catch {}

        // 2. Zero-fiber fallback: read visible "96%" text directly from the official indicator button
        const txt = String((ind.textContent || ind.getAttribute && ind.getAttribute('aria-label')) || '');
        const m = txt.match(/(\d{1,3})\s*%/);
        if (m) {
            const pct = Math.max(0, Math.min(100, Number(m[1])));
            return { source: 'official-dom', percent: pct };
        }
    } catch {}
    return null;
}

function calibrateContextLimitFromOfficialPct(ctxTokens, officialPct, fallbackLimit) {
    if (!(ctxTokens > 0) || !(officialPct > 0)) return fallbackLimit;
    const tiers = [128000, 200000, 256000, 400000, 512000, 1000000, 2000000];
    let bestTier = fallbackLimit;
    let bestErr = Infinity;
    for (let i = 0; i < tiers.length; i++) {
        const t = tiers[i];
        const estPct = (ctxTokens / t) * 100;
        const err = Math.abs(estPct - officialPct);
        if (err < bestErr) {
            bestErr = err;
            bestTier = t;
        }
    }
    return bestErr <= 6 ? bestTier : fallbackLimit;
}

function computeTopbarAnchor() {
    const fallbackRight = 236;
    const fallbackTop = 6;
    if (typeof window === 'undefined') return { right: fallbackRight, top: fallbackTop };
    const vw = window.innerWidth || 1280;
    let minRightGap = 152;
    try {
        const wco = window.navigator && window.navigator.windowControlsOverlay;
        if (wco && wco.visible && typeof wco.getTitlebarAreaRect === 'function') {
            const rect = wco.getTitlebarAreaRect();
            if (rect && rect.width > 0) {
                minRightGap = Math.max(12, Math.round(vw - (rect.x + rect.width) + 10));
            }
        } else {
            const plat = String((window.navigator && window.navigator.platform) || '').toLowerCase();
            if (plat.includes('mac')) minRightGap = 18;
        }
    } catch {}

    let topPx = fallbackTop;
    let rightPx = minRightGap;

    if (typeof document !== 'undefined' && document.querySelectorAll) {
        try {
            const toolbars = Array.from(document.querySelectorAll('[data-testid="pane-titlebar-toolbar"]'));
            let bestBar = null;
            let bestRightEdge = -1;
            for (let i = 0; i < toolbars.length; i++) {
                const tb = toolbars[i];
                if (!isElementRectVisible(tb) || typeof tb.getBoundingClientRect !== 'function') continue;
                const r = tb.getBoundingClientRect();
                if (!r || r.top < -6 || r.top > 64 || r.width <= 0) continue;
                if (r.right > bestRightEdge) {
                    bestRightEdge = r.right;
                    bestBar = tb;
                }
            }
            if (bestBar) {
                const barRect = bestBar.getBoundingClientRect();
                if (barRect && barRect.height >= 24 && barRect.height <= 64) {
                    topPx = Math.max(4, Math.min(18, Math.round(barRect.top + (barRect.height - 28) / 2)));
                }
                let leftmostBtn = Infinity;
                const controls = bestBar.querySelectorAll('button, [role="button"], a');
                for (let i = 0; i < controls.length; i++) {
                    const ctrl = controls[i];
                    if (!isElementRectVisible(ctrl) || typeof ctrl.getBoundingClientRect !== 'function') continue;
                    const cr = ctrl.getBoundingClientRect();
                    if (cr && cr.width > 0 && cr.left > 0 && cr.left < leftmostBtn) {
                        leftmostBtn = cr.left;
                    }
                }
                if (leftmostBtn < Infinity) {
                    rightPx = Math.max(minRightGap, Math.round(vw - leftmostBtn) + 10);
                } else if (barRect && barRect.left > 0) {
                    rightPx = Math.max(minRightGap, Math.round(vw - barRect.left) + 10);
                }
            }
        } catch {}
    }

    const maxSafeRight = Math.max(12, vw - 220);
    return {
        right: Math.max(12, Math.min(maxSafeRight, rightPx)),
        top: topPx
    };
}

function syncTopbarPosition() {
    if (typeof document === 'undefined' || !document.documentElement || !document.documentElement.style || typeof document.documentElement.style.setProperty !== 'function') return;
    const pos = computeTopbarAnchor();
    document.documentElement.style.setProperty('--agy-ctx-right', `${pos.right}px`);
    document.documentElement.style.setProperty('--agy-ctx-top', `${pos.top}px`);
}

function buildSessionStatsCss() {
    return `
#antigravity-ru-stats-pill {
    position: fixed;
    top: var(--agy-ctx-top, 6px);
    right: var(--agy-ctx-right, 236px);
    z-index: 2147482998;
    -webkit-app-region: no-drag;
    app-region: no-drag;
    display: inline-flex;
    align-items: center;
    gap: 7px;
    height: 28px;
    padding: 0 10px 0 7px;
    border-radius: 9999px;
    border: 1px solid var(--border, rgba(255, 255, 255, 0.12));
    background: var(--secondary, rgba(22, 24, 32, 0.86));
    color: var(--foreground, #e8eaed);
    font-family: inherit;
    font-size: 11.5px;
    font-weight: 500;
    line-height: 1;
    font-variant-numeric: tabular-nums;
    backdrop-filter: blur(14px) saturate(140%);
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.24);
    cursor: pointer;
    user-select: none;
    transition: background 0.14s ease, border-color 0.14s ease, box-shadow 0.14s ease;
}
#antigravity-ru-stats-pill[hidden] { display: none !important; }
#antigravity-ru-stats-pill:hover,
#antigravity-ru-stats-pill[aria-expanded="true"] {
    background: rgba(255, 255, 255, 0.12);
    border-color: rgba(var(--agy-accent-rgb, 138, 180, 248), 0.55);
}
#antigravity-ru-stats-pill .agy-ctx-ring-wrap {
    display: inline-flex;
    align-items: center;
    gap: 4px;
}
#antigravity-ru-stats-pill .agy-ctx-ring {
    width: 16px;
    height: 16px;
    transform: rotate(-90deg);
    flex-shrink: 0;
}
#antigravity-ru-stats-pill .agy-ctx-ring-bg {
    fill: none;
    stroke: rgba(255, 255, 255, 0.16);
    stroke-width: 2.4;
}
#antigravity-ru-stats-pill .agy-ctx-ring-arc {
    fill: none;
    stroke: #34d399;
    stroke-width: 2.4;
    stroke-linecap: round;
    transition: stroke-dashoffset 0.3s ease, stroke 0.25s ease;
}
#antigravity-ru-stats-pill[data-level="warn"] .agy-ctx-ring-arc { stroke: #fbbf24; }
#antigravity-ru-stats-pill[data-level="crit"] .agy-ctx-ring-arc { stroke: #f87171; }
#antigravity-ru-stats-pill .agy-ctx-pct {
    font-weight: 600;
    color: var(--foreground, #f8fafc);
}
#antigravity-ru-stats-pill .agy-ctx-sep {
    width: 1px;
    height: 11px;
    background: var(--border, rgba(255, 255, 255, 0.14));
}
#antigravity-ru-stats-pill .agy-ctx-kv {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 11px;
    color: #a7f3d0;
}
#antigravity-ru-stats-pill .agy-ctx-kv[data-warm="cooling"] { color: #fde68a; }
#antigravity-ru-stats-pill .agy-ctx-kv[data-warm="cold"],
#antigravity-ru-stats-pill .agy-ctx-kv[data-warm="unknown"] { color: var(--muted-foreground, #8e9196); }
#antigravity-ru-stats-pill .agy-ctx-kv-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: currentColor;
}
#antigravity-ru-stats-pill .agy-ctx-meta {
    color: var(--muted-foreground, #b4bcc8);
    font-weight: 400;
}

#antigravity-ru-stats-pop {
    position: fixed;
    top: calc(var(--agy-ctx-top, 6px) + 34px);
    right: max(12px, var(--agy-ctx-right, 236px));
    z-index: 2147483020;
    -webkit-app-region: no-drag;
    app-region: no-drag;
    width: 432px;
    max-width: calc(100vw - 24px);
    max-height: calc(100vh - 58px);
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 14px;
    border-radius: 14px;
    border: 1px solid var(--border, rgba(255, 255, 255, 0.13));
    background: var(--popover, rgba(16, 18, 24, 0.96));
    color: var(--popover-foreground, var(--foreground, #e8eaed));
    font-family: inherit;
    font-size: 12px;
    line-height: 1.4;
    font-variant-numeric: tabular-nums;
    backdrop-filter: blur(20px) saturate(145%);
    box-shadow: 0 20px 48px rgba(0, 0, 0, 0.56);
    display: flex;
    flex-direction: column;
    gap: 11px;
}
#antigravity-ru-stats-pop[hidden] { display: none !important; }
#antigravity-ru-stats-pop .agy-ck-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
}
#antigravity-ru-stats-pop .agy-ck-title-wrap {
    display: flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
}
#antigravity-ru-stats-pop .agy-ck-title {
    font-size: 13.5px;
    font-weight: 600;
    color: var(--foreground, #f8fafc);
    white-space: nowrap;
}
#antigravity-ru-stats-pop .agy-ck-model-chip {
    font-size: 10.5px;
    font-weight: 500;
    padding: 2px 8px;
    border-radius: 9999px;
    border: 1px solid var(--border, rgba(255, 255, 255, 0.12));
    background: var(--secondary, rgba(255, 255, 255, 0.07));
    color: var(--foreground, #e2e8f0);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 170px;
}
#antigravity-ru-stats-pop .agy-ck-head-acts {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    flex-shrink: 0;
}
#antigravity-ru-stats-pop .agy-ck-badge {
    font-size: 10px;
    font-weight: 600;
    padding: 2px 7px;
    border-radius: 9999px;
    background: rgba(16, 185, 129, 0.14);
    border: 1px solid rgba(52, 211, 153, 0.35);
    color: #6ee7b7;
}
#antigravity-ru-stats-pop .agy-ck-icon-btn {
    appearance: none;
    width: 24px;
    height: 24px;
    border-radius: 9999px;
    border: 1px solid var(--border, rgba(255, 255, 255, 0.12));
    background: var(--secondary, rgba(255, 255, 255, 0.06));
    color: var(--muted-foreground, #cbd5e1);
    font-size: 12px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: background 0.12s ease, color 0.12s ease;
}
#antigravity-ru-stats-pop .agy-ck-icon-btn:hover {
    background: rgba(255, 255, 255, 0.14);
    color: var(--foreground, #fff);
}
/* Native pill segmented tabs */
#antigravity-ru-stats-pop .agy-ck-tabs {
    display: flex;
    gap: 2px;
    padding: 3px;
    border-radius: 9999px;
    border: 1px solid var(--border, rgba(255, 255, 255, 0.11));
    background: transparent;
}
#antigravity-ru-stats-pop .agy-ck-tab {
    flex: 1;
    appearance: none;
    border: 1px solid transparent;
    border-radius: 9999px;
    background: transparent;
    color: var(--muted-foreground, #9aa0a6);
    font: inherit;
    font-size: 11.5px;
    font-weight: 500;
    padding: 5px 8px;
    cursor: pointer;
    transition: background 0.14s ease, color 0.14s ease;
}
#antigravity-ru-stats-pop .agy-ck-tab:hover { color: var(--foreground, #f1f3f4); }
#antigravity-ru-stats-pop .agy-ck-tab[data-active="1"] {
    background: var(--secondary, rgba(255, 255, 255, 0.12));
    border-color: var(--border, rgba(255, 255, 255, 0.09));
    color: var(--foreground, #ffffff);
}
#antigravity-ru-stats-pop .agy-ck-card {
    padding: 10px 12px;
    border-radius: 11px;
    border: 1px solid var(--border, rgba(255, 255, 255, 0.09));
    background: rgba(255, 255, 255, 0.025);
    display: flex;
    flex-direction: column;
    gap: 7px;
}
#antigravity-ru-stats-pop .agy-ck-row-between {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
}
#antigravity-ru-stats-pop .agy-ck-sec {
    font-size: 11px;
    font-weight: 600;
    color: var(--muted-foreground, #9aa0a6);
}
#antigravity-ru-stats-pop .agy-ck-big {
    font-size: 17px;
    font-weight: 600;
    color: var(--foreground, #f8fafc);
}
#antigravity-ru-stats-pop .agy-ck-sub {
    font-size: 11px;
    color: var(--muted-foreground, #8e9196);
}
/* Context progress bar with 97% compaction marker */
#antigravity-ru-stats-pop .agy-ck-bar-track {
    position: relative;
    height: 8px;
    width: 100%;
    border-radius: 9999px;
    background: rgba(255, 255, 255, 0.08);
    overflow: hidden;
}
#antigravity-ru-stats-pop .agy-ck-bar-fill {
    height: 100%;
    border-radius: 9999px;
    background: linear-gradient(90deg, #10b981, #34d399);
    transition: width 0.25s ease;
}
#antigravity-ru-stats-pop .agy-ck-bar-fill[data-level="warn"] { background: linear-gradient(90deg, #d97706, #fbbf24); }
#antigravity-ru-stats-pop .agy-ck-bar-fill[data-level="crit"] { background: linear-gradient(90deg, #dc2626, #f87171); }
#antigravity-ru-stats-pop .agy-ck-bar-mark {
    position: absolute;
    top: 0;
    bottom: 0;
    left: 97%;
    width: 2px;
    background: rgba(248, 113, 113, 0.85);
}
/* Stacked X-Ray composition bar */
#antigravity-ru-stats-pop .agy-ck-stack {
    display: flex;
    height: 9px;
    width: 100%;
    border-radius: 9999px;
    overflow: hidden;
    background: rgba(255, 255, 255, 0.07);
    gap: 1px;
}
#antigravity-ru-stats-pop .agy-ck-seg-cache { background: #34d399; }
#antigravity-ru-stats-pop .agy-ck-seg-input { background: #60a5fa; }
#antigravity-ru-stats-pop .agy-ck-seg-out   { background: #a78bfa; }
#antigravity-ru-stats-pop .agy-ck-seg-think { background: #fbbf24; }
#antigravity-ru-stats-pop .agy-ck-legend {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 4px 10px;
    font-size: 11px;
}
#antigravity-ru-stats-pop .agy-ck-leg-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
}
#antigravity-ru-stats-pop .agy-ck-leg-left {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    color: var(--muted-foreground, #9aa0a6);
}
#antigravity-ru-stats-pop .agy-ck-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    flex-shrink: 0;
}
/* KPI Grid */
#antigravity-ru-stats-pop .agy-ck-grid-2 {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 7px;
}
#antigravity-ru-stats-pop .agy-ck-grid-3 {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 7px;
}
#antigravity-ru-stats-pop .agy-ck-kpi {
    padding: 8px 10px;
    border-radius: 10px;
    border: 1px solid var(--border, rgba(255, 255, 255, 0.08));
    background: rgba(255, 255, 255, 0.025);
    display: flex;
    flex-direction: column;
    gap: 2px;
}
#antigravity-ru-stats-pop .agy-ck-kpi-val {
    font-size: 13.5px;
    font-weight: 600;
    color: var(--foreground, #f8fafc);
}
#antigravity-ru-stats-pop .agy-ck-kpi-lbl {
    font-size: 10.5px;
    color: var(--muted-foreground, #8e9196);
}
/* Sparklines */
#antigravity-ru-stats-pop .agy-ck-spark {
    display: flex;
    align-items: flex-end;
    gap: 2.5px;
    height: 32px;
    padding: 4px 5px;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid var(--border, rgba(255, 255, 255, 0.07));
}
#antigravity-ru-stats-pop .agy-ck-spark-bar {
    flex: 1;
    min-height: 3px;
    border-radius: 2px 2px 0 0;
    background: linear-gradient(180deg, var(--agy-accent, #8ab4f8), rgba(var(--agy-accent-rgb, 138, 180, 248), 0.30));
}
#antigravity-ru-stats-pop .agy-ck-spark-bar.is-ctx {
    background: linear-gradient(180deg, #34d399, rgba(52, 211, 153, 0.28));
}
/* Step-by-Step Turns Ledger */
#antigravity-ru-stats-pop .agy-ck-turns-list {
    display: flex;
    flex-direction: column;
    gap: 4px;
    max-height: 280px;
    overflow-y: auto;
}
#antigravity-ru-stats-pop .agy-ck-turn-row {
    width: 100%;
    text-align: left;
    appearance: none;
    border: 1px solid var(--border, rgba(255, 255, 255, 0.07));
    border-radius: 9px;
    background: rgba(255, 255, 255, 0.02);
    color: inherit;
    font: inherit;
    padding: 7px 9px;
    cursor: pointer;
    display: flex;
    flex-direction: column;
    gap: 4px;
    transition: background 0.12s ease, border-color 0.12s ease;
}
#antigravity-ru-stats-pop .agy-ck-turn-row:hover {
    background: var(--secondary, rgba(255, 255, 255, 0.06));
}
#antigravity-ru-stats-pop .agy-ck-turn-row[data-open="1"] {
    background: var(--secondary, rgba(255, 255, 255, 0.08));
    border-color: rgba(var(--agy-accent-rgb, 138, 180, 248), 0.38);
}
#antigravity-ru-stats-pop .agy-ck-turn-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 11.5px;
}
#antigravity-ru-stats-pop .agy-ck-delta-pos { color: #fbbf24; font-size: 10.5px; }
#antigravity-ru-stats-pop .agy-ck-delta-neg { color: #34d399; font-size: 10.5px; }
#antigravity-ru-stats-pop .agy-ck-turn-detail {
    padding-top: 5px;
    border-top: 1px solid var(--border, rgba(255, 255, 255, 0.07));
    display: flex;
    flex-direction: column;
    gap: 5px;
    font-size: 11px;
    color: var(--muted-foreground, #9aa0a6);
}
#antigravity-ru-stats-pop .agy-ck-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
}
#antigravity-ru-stats-pop .agy-ck-chip {
    font-size: 10.5px;
    padding: 2px 7px;
    border-radius: 9999px;
    border: 1px solid var(--border, rgba(255, 255, 255, 0.10));
    background: var(--secondary, rgba(255, 255, 255, 0.05));
    color: var(--foreground, #dbe4f0);
}
/* Heatmap */
#antigravity-ru-stats-pop .agy-st-hm-grid {
    display: grid;
    grid-template-columns: repeat(10, minmax(0, 1fr));
    gap: 4px;
    padding: 6px;
    border-radius: 9px;
    background: rgba(255, 255, 255, 0.025);
    border: 1px solid var(--border, rgba(255, 255, 255, 0.07));
}
#antigravity-ru-stats-pop .agy-st-hm-cell {
    aspect-ratio: 1 / 1;
    border-radius: 4px;
    background: rgba(148, 163, 184, 0.14);
    border: 1px solid rgba(255, 255, 255, 0.05);
}
#antigravity-ru-stats-pop .agy-st-hm-cell[data-lvl="1"] { background: rgba(52, 211, 153, 0.28); border-color: rgba(52, 211, 153, 0.35); }
#antigravity-ru-stats-pop .agy-st-hm-cell[data-lvl="2"] { background: rgba(52, 211, 153, 0.50); border-color: rgba(52, 211, 153, 0.55); }
#antigravity-ru-stats-pop .agy-st-hm-cell[data-lvl="3"] { background: rgba(16, 185, 129, 0.76); border-color: rgba(52, 211, 153, 0.80); }
#antigravity-ru-stats-pop .agy-st-hm-cell[data-lvl="4"] { background: #34d399; border-color: #a7f3d0; }
/* Action Buttons */
#antigravity-ru-stats-pop .agy-ck-actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    padding-top: 6px;
    border-top: 1px solid var(--border, rgba(255, 255, 255, 0.08));
}
#antigravity-ru-stats-pop .agy-ck-btn {
    appearance: none;
    height: 28px;
    padding: 0 11px;
    border-radius: 9999px;
    border: 1px solid var(--border, rgba(255, 255, 255, 0.13));
    background: var(--secondary, rgba(255, 255, 255, 0.06));
    color: var(--foreground, #e8eaed);
    font: inherit;
    font-size: 11.5px;
    font-weight: 500;
    cursor: pointer;
    transition: background 0.12s ease, border-color 0.12s ease;
}
#antigravity-ru-stats-pop .agy-ck-btn:hover {
    background: rgba(255, 255, 255, 0.13);
    border-color: rgba(255, 255, 255, 0.24);
}
#antigravity-ru-stats-pop .agy-ck-btn-primary {
    border-color: rgba(var(--agy-accent-rgb, 138, 180, 248), 0.45);
    background: rgba(var(--agy-accent-rgb, 138, 180, 248), 0.14);
}
#antigravity-ru-stats-pop .agy-ck-empty {
    text-align: center;
    padding: 18px 8px;
    color: var(--muted-foreground, #8e9196);
    font-size: 12px;
}
/* Light theme adaptation */
[data-agy-color-scheme="light"] #antigravity-ru-stats-pill {
    background: rgba(255, 255, 255, 0.88);
    color: #0f172a;
    border-color: rgba(15, 23, 42, 0.14);
    box-shadow: 0 2px 10px rgba(15, 23, 42, 0.08);
}
[data-agy-color-scheme="light"] #antigravity-ru-stats-pill .agy-ctx-ring-bg { stroke: rgba(15, 23, 42, 0.14); }
[data-agy-color-scheme="light"] #antigravity-ru-stats-pill .agy-ctx-pct { color: #0f172a; }
[data-agy-color-scheme="light"] #antigravity-ru-stats-pill .agy-ctx-kv { color: #047857; }
[data-agy-color-scheme="light"] #antigravity-ru-stats-pill .agy-ctx-meta { color: #475569; }
[data-agy-color-scheme="light"] #antigravity-ru-stats-pop {
    background: rgba(255, 255, 255, 0.96);
    color: #0f172a;
    border-color: rgba(15, 23, 42, 0.14);
    box-shadow: 0 18px 42px rgba(15, 23, 42, 0.16);
}
[data-agy-color-scheme="light"] #antigravity-ru-stats-pop .agy-ck-title,
[data-agy-color-scheme="light"] #antigravity-ru-stats-pop .agy-ck-big,
[data-agy-color-scheme="light"] #antigravity-ru-stats-pop .agy-ck-kpi-val { color: #0f172a; }
[data-agy-color-scheme="light"] #antigravity-ru-stats-pop .agy-ck-tab[data-active="1"] {
    background: rgba(15, 23, 42, 0.08);
    color: #0f172a;
}
[data-agy-color-scheme="light"] #antigravity-ru-stats-pop .agy-ck-card,
[data-agy-color-scheme="light"] #antigravity-ru-stats-pop .agy-ck-kpi,
[data-agy-color-scheme="light"] #antigravity-ru-stats-pop .agy-ck-turn-row {
    background: rgba(15, 23, 42, 0.03);
    border-color: rgba(15, 23, 42, 0.10);
}
@media (forced-colors: active) {
    #antigravity-ru-stats-pill,
    #antigravity-ru-stats-pop {
        backdrop-filter: none;
        border: 1px solid CanvasText;
    }
}
`;
}

function createContextRingSvg() {
    const ns = 'http://www.w3.org/2000/svg';
    const hasNs = typeof document.createElementNS === 'function';
    const svg = hasNs ? document.createElementNS(ns, 'svg') : document.createElement('span');
    if (svg.setAttribute) {
        svg.setAttribute('class', 'agy-ctx-ring');
        svg.setAttribute('viewBox', '0 0 20 20');
        svg.setAttribute('aria-hidden', 'true');
    }
    let arc = null;
    if (hasNs) {
        const bg = document.createElementNS(ns, 'circle');
        bg.setAttribute('class', 'agy-ctx-ring-bg');
        bg.setAttribute('cx', '10');
        bg.setAttribute('cy', '10');
        bg.setAttribute('r', '7.5');
        svg.appendChild(bg);

        arc = document.createElementNS(ns, 'circle');
        arc.setAttribute('class', 'agy-ctx-ring-arc');
        arc.setAttribute('cx', '10');
        arc.setAttribute('cy', '10');
        arc.setAttribute('r', '7.5');
        arc.setAttribute('stroke-dasharray', '47.12');
        arc.setAttribute('stroke-dashoffset', '47.12');
        svg.appendChild(arc);
    }
    return { svg, arc };
}

function findActiveChatComposer() {
    if (typeof document === 'undefined' || !document.querySelectorAll) return null;
    const isExcluded = (el) => {
        if (!el || !isElementRectVisible(el)) return true;
        if (el.closest && el.closest('#antigravity-ru-stats-pop, [data-agy-native-settings="1"]')) return true;
        if (el.tagName === 'INPUT' && el.type === 'search') return true;
        return false;
    };

    // 1. Prefer Antigravity's real Meta Lexical chat composer inside the active conversation / near attach button
    const lexicalList = Array.from(document.querySelectorAll('[data-lexical-editor="true"][contenteditable="true"], [data-lexical-editor="true"]')).filter((el) => !isExcluded(el));
    if (lexicalList.length > 0) {
        const nearComposer = lexicalList.find((el) => {
            let p = el.parentElement;
            for (let i = 0; p && i < 8; i++) {
                if (p.querySelector && (p.querySelector('[data-testid="chat-composer-attach"]') || p.querySelector('[data-testid="context-usage-indicator"]'))) {
                    return true;
                }
                p = p.parentElement;
            }
            return false;
        });
        if (nearComposer) return nearComposer;
        const inConv = lexicalList.find((el) => el.closest && el.closest('[data-testid="conversation-view"]'));
        if (inConv) return inConv;
        // Bottom-most visible Lexical editor is usually the main prompt composer
        lexicalList.sort((a, b) => {
            const ra = typeof a.getBoundingClientRect === 'function' ? a.getBoundingClientRect().top : 0;
            const rb = typeof b.getBoundingClientRect === 'function' ? b.getBoundingClientRect().top : 0;
            return rb - ra;
        });
        return lexicalList[0];
    }

    // 2. Generic fallback (textarea / contenteditable textbox)
    const generic = Array.from(document.querySelectorAll('[contenteditable="true"][role="textbox"], textarea, [contenteditable="true"]')).filter((el) => !isExcluded(el));
    return generic[0] || null;
}

function insertSlashCompactIntoComposer() {
    const target = findActiveChatComposer();
    if (!target) return false;
    const cmd = '/compact';
    try {
        target.focus();
        if (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT') {
            const proto = target.tagName === 'TEXTAREA'
                ? (typeof HTMLTextAreaElement !== 'undefined' ? HTMLTextAreaElement.prototype : null)
                : (typeof HTMLInputElement !== 'undefined' ? HTMLInputElement.prototype : null);
            const desc = proto && Object.getOwnPropertyDescriptor(proto, 'value');
            if (desc && typeof desc.set === 'function') desc.set.call(target, cmd);
            else target.value = cmd;
            if (typeof target.dispatchEvent === 'function' && typeof Event === 'function') {
                target.dispatchEvent(new Event('input', { bubbles: true }));
            }
            return true;
        }

        // Meta Lexical / contentEditable composer: place selection at end and trigger native insertText / paste
        try {
            if (typeof window !== 'undefined' && typeof window.getSelection === 'function' && typeof document.createRange === 'function') {
                const sel = window.getSelection();
                const range = document.createRange();
                range.selectNodeContents(target);
                range.collapse(false);
                if (sel) {
                    sel.removeAllRanges();
                    sel.addRange(range);
                }
            }
        } catch {}

        const existing = String(target.textContent || '').trim();
        if (existing === cmd || existing.endsWith(cmd)) return true;
        const toInsert = existing.length > 0 ? ` ${cmd}` : cmd;

        // Path A: Chromium execCommand('insertText') -> Lexical handles asynchronously on microtask.
        // Do NOT check target.textContent synchronously after execCommand, or fallbacks will insert duplicates!
        if (typeof document.execCommand === 'function') {
            try {
                if (document.execCommand('insertText', false, toInsert)) {
                    return true;
                }
            } catch {}
        }

        // Path B: Synthetic ClipboardEvent('paste') -> Lexical calls preventDefault() when handling PASTE_COMMAND
        if (typeof target.dispatchEvent === 'function' && typeof ClipboardEvent === 'function' && typeof DataTransfer === 'function') {
            try {
                const dt = new DataTransfer();
                dt.setData('text/plain', toInsert);
                const pasteEv = new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: dt });
                target.dispatchEvent(pasteEv);
                if (pasteEv.defaultPrevented) {
                    return true;
                }
            } catch {}
        }

        // Path C: Non-Lexical / mock DOM fallback
        target.textContent = existing ? `${existing} ${cmd}` : cmd;
        if (typeof target.dispatchEvent === 'function' && typeof Event === 'function') {
            target.dispatchEvent(new Event('input', { bubbles: true }));
        }
        return true;
    } catch {
        return false;
    }
}

function buildHandoffSummaryText(data, isRu) {
    const last = (data && data.last) || {};
    const sess = (data && data.session) || {};
    const bd = (data && data.breakdown) || {};
    const tools = Array.isArray(data && data.topTools) ? data.topTools.slice(0, 5).map((t) => `${t.name}(${t.count})`).join(', ') : '—';
    const ctxLimit = data.contextLimit || 1000000;
    const pct = typeof data.contextPct === 'number' ? data.contextPct : Math.round(((last.contextTokens || 0) / ctxLimit) * 1000) / 10;
    return [
        isRu ? `### Сводка контекста сессии (#${String(data.convId || 'local').slice(0, 8)})` : `### Session Context Summary (#${String(data.convId || 'local').slice(0, 8)})`,
        `- Model: ${data.model || last.model || 'Antigravity'}`,
        `- Context: ${formatStatTokens(last.contextTokens || 0)} / ${formatStatTokens(ctxLimit)} (${pct}%)`,
        `- KV-Cache hit: ${last.cacheHitPct || 0}% (session avg ${sess.avgCacheHitPct || 0}%)`,
        `- Turns: ${sess.turns || 0} · User prompts: ${bd.userPrompts || 0} · Compactions: ${bd.compactions || 0}`,
        `- Top tools: ${tools}`
    ].join('\n');
}

function downloadTelemetryFile(filename, mime, content) {
    try {
        if (typeof Blob === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return false;
        const blob = new Blob([content], { type: mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        return true;
    } catch {
        return false;
    }
}

function exportTelemetryCsv(data, hm) {
    const rows = [['scope', 'step_or_date', 'model', 'input_tokens', 'cache_read_tokens', 'output_tokens', 'cache_hit_pct', 'tok_per_sec']];
    if (data && Array.isArray(data.turns)) {
        for (let i = 0; i < data.turns.length; i++) {
            const t = data.turns[i];
            rows.push(['turn', String(t.stepIndex || i + 1), String(t.model || ''), String(t.inputTokens || 0), String(t.cacheReadTokens || 0), String(t.outputTokens || 0), String(t.cacheHitPct || 0), String(t.tokPerSec || 0)]);
        }
    }
    if (hm && Array.isArray(hm.days)) {
        for (let i = 0; i < hm.days.length; i++) {
            const d = hm.days[i];
            const ctx = (d.inputTokens || 0) + (d.cacheReadTokens || 0);
            const pct = ctx > 0 ? Math.round(((d.cacheReadTokens || 0) / ctx) * 1000) / 10 : 0;
            rows.push(['day', String(d.date || ''), 'all', String(d.inputTokens || 0), String(d.cacheReadTokens || 0), String(d.outputTokens || 0), String(pct), '']);
        }
    }
    return rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
}

function closeSessionStatsPopover() {
    agySessionStatsState.popOpen = false;
    if (agySessionStatsState.popEl) {
        agySessionStatsState.popEl.hidden = true;
        agySessionStatsState.popEl.setAttribute('hidden', '');
    }
    if (agySessionStatsState.pillEl) {
        agySessionStatsState.pillEl.setAttribute('aria-expanded', 'false');
    }
}

function updateTopbarKvCountdownOnly() {
    const data = agySessionStatsState.lastData;
    const kvEl = agySessionStatsState.pillCacheEl;
    if (!data || !data.ok || !kvEl) return;
    syncTopbarPosition();
    const isRu = typeof isRussianMode === 'function' ? isRussianMode() : (typeof isEnglishMode === 'function' ? !isEnglishMode() : true);
    const warmth = computeKvCacheWarmth(data.lastTurnTsMs || data.updatedAtMs);
    kvEl.setAttribute('data-warm', warmth.state);
    const txtSpan = agySessionStatsState.pillCacheLabelEl || kvEl.lastChild;
    if (txtSpan) txtSpan.textContent = isRu ? `Кэш ${warmth.label}` : `KV ${warmth.label}`;
}

function renderSessionStatsUi() {
    const pill = agySessionStatsState.pillEl;
    const pop = agySessionStatsState.popEl;
    const data = agySessionStatsState.lastData;
    if (!pill || !agySessionStatsState.enabled) return;

    if (typeof document !== 'undefined' && document.body) {
        if (pill.isConnected === false) document.body.appendChild(pill);
        if (pop && pop.isConnected === false) document.body.appendChild(pop);
    }

    if (!data || !data.ok || !data.last) {
        pill.hidden = true;
        pill.setAttribute('hidden', '');
        closeSessionStatsPopover();
        return;
    }

    syncTopbarPosition();

    const isRu = typeof isRussianMode === 'function' ? isRussianMode() : (typeof isEnglishMode === 'function' ? !isEnglishMode() : true);
    const last = data.last;
    const sess = data.session || {};
    const official = agySessionStatsState.pinnedConvId ? null : readOfficialContextSummary();

    let ctxLimit = Number(data.contextLimit) || 512000;
    let ctxTokens = Number(last.contextTokens) || 0;
    let ctxPct = typeof data.contextPct === 'number'
        ? data.contextPct
        : Math.min(100, Math.round((ctxTokens / ctxLimit) * 1000) / 10);

    if (official && official.source === 'official-fiber') {
        ctxLimit = official.maxTokens;
        ctxTokens = official.usedTokens;
        ctxPct = Math.round(official.usedFraction * 1000) / 10;
    } else if (official && official.source === 'official-dom' && typeof official.percent === 'number') {
        ctxLimit = calibrateContextLimitFromOfficialPct(ctxTokens, official.percent, ctxLimit);
        ctxPct = official.percent;
    }

    const level = ctxPct >= 82 ? 'crit' : (ctxPct >= 60 ? 'warn' : 'ok');
    const warmth = computeKvCacheWarmth(data.lastTurnTsMs || data.updatedAtMs);

    pill.setAttribute('data-level', level);
    if (agySessionStatsState.pillRingArcEl && agySessionStatsState.pillRingArcEl.setAttribute) {
        const dashOffset = Math.max(0, 47.12 * (1 - Math.min(100, ctxPct) / 100));
        agySessionStatsState.pillRingArcEl.setAttribute('stroke-dashoffset', dashOffset.toFixed(2));
    }
    if (agySessionStatsState.pillPctEl) {
        agySessionStatsState.pillPctEl.textContent = `${Math.round(ctxPct)}%`;
    }
    if (agySessionStatsState.pillCacheEl) {
        agySessionStatsState.pillCacheEl.setAttribute('data-warm', warmth.state);
        agySessionStatsState.pillCacheEl.title = isRu
            ? 'Таймер «тёплого» KV-кэша промпта (5 мин): пока идёт отсчёт, контекст остаётся в кэше сервера и следующий ответ быстрее и экономичнее'
            : '5-min KV-cache warmth timer: while active, prompt context stays warm in server cache for faster, cheaper follow-ups';
        const kvTxt = agySessionStatsState.pillCacheLabelEl || agySessionStatsState.pillCacheEl.lastChild;
        if (kvTxt) {
            kvTxt.textContent = isRu ? `Кэш ${warmth.label}` : `KV ${warmth.label}`;
        }
    }

    const parts = [];
    if (last.tokPerSec > 0) parts.push(`${last.tokPerSec} tok/s`);
    else parts.push(`${formatStatTokens(last.outputTokens)} out`);
    if (last.cacheHitPct > 0) parts.push(`${last.cacheHitPct}%`);
    if (agySessionStatsState.pillTextEl) {
        agySessionStatsState.pillTextEl.textContent = parts.join(' · ');
    }
    pill.title = isRu
        ? `Контекст ${formatStatTokens(ctxTokens)} / ${formatStatTokens(ctxLimit)} (${Math.round(ctxPct)}%) · KV-кэш ${warmth.label} (5 мин TTL) · Кэш-хит ${last.cacheHitPct || 0}%`
        : `Context ${formatStatTokens(ctxTokens)} / ${formatStatTokens(ctxLimit)} (${Math.round(ctxPct)}%) · KV-cache ${warmth.label} (5m TTL) · Cache hit ${last.cacheHitPct || 0}%`;
    pill.hidden = false;
    pill.removeAttribute('hidden');

    if (!pop || !agySessionStatsState.popOpen) return;

    while (pop.firstChild) {
        if (typeof pop.removeChild === 'function') pop.removeChild(pop.firstChild);
        else if (typeof pop.firstChild.remove === 'function') pop.firstChild.remove();
        else break;
    }

    // 1. Header
    const head = document.createElement('div');
    head.className = 'agy-ck-head';
    const titleWrap = document.createElement('div');
    titleWrap.className = 'agy-ck-title-wrap';
    const title = document.createElement('span');
    title.className = 'agy-ck-title';
    title.textContent = isRu ? 'Контекст и токены' : 'Context & Tokens';
    const modelChip = document.createElement('span');
    modelChip.className = 'agy-ck-model-chip';
    modelChip.textContent = formatModelShortName(data.model || last.model);
    titleWrap.appendChild(title);
    titleWrap.appendChild(modelChip);

    const headActs = document.createElement('div');
    headActs.className = 'agy-ck-head-acts';
    const badge = document.createElement('span');
    badge.className = 'agy-ck-badge';
    badge.textContent = '0 CDP';
    const refBtn = document.createElement('button');
    refBtn.type = 'button';
    refBtn.className = 'agy-ck-icon-btn';
    refBtn.title = isRu ? 'Обновить' : 'Refresh';
    refBtn.textContent = '↻';
    refBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        refreshSessionStats();
        if (agySessionStatsState.activeTab === 'heatmap' || agySessionStatsState.activeTab === 'models') refreshActivityHeatmap();
    });
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'agy-ck-icon-btn';
    closeBtn.title = isRu ? 'Закрыть' : 'Close';
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        closeSessionStatsPopover();
    });
    headActs.appendChild(badge);
    headActs.appendChild(refBtn);
    headActs.appendChild(closeBtn);
    head.appendChild(titleWrap);
    head.appendChild(headActs);
    pop.appendChild(head);

    if (agySessionStatsState.pinnedConvId) {
        const pinBanner = document.createElement('div');
        pinBanner.className = 'agy-ck-row-between';
        const pinTxt = document.createElement('span');
        pinTxt.className = 'agy-ck-sub';
        pinTxt.textContent = isRu
            ? `Просмотр сессии #${agySessionStatsState.pinnedConvId.slice(0, 8)}`
            : `Inspecting session #${agySessionStatsState.pinnedConvId.slice(0, 8)}`;
        const unpinBtn = document.createElement('button');
        unpinBtn.type = 'button';
        unpinBtn.className = 'agy-ck-btn';
        unpinBtn.textContent = isRu ? '← Текущий чат' : '← Active chat';
        unpinBtn.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            agySessionStatsState.pinnedConvId = '';
            refreshSessionStats();
        });
        pinBanner.appendChild(pinTxt);
        pinBanner.appendChild(unpinBtn);
        pop.appendChild(pinBanner);
    }

    // 2. Native Pill Segmented Navigation (4 focused views)
    const tabs = document.createElement('div');
    tabs.className = 'agy-ck-tabs';
    tabs.setAttribute('role', 'tablist');
    [
        ['session', isRu ? 'Контекст' : 'Context'],
        ['turns', isRu ? 'Шаги' : 'Turns'],
        ['models', isRu ? 'Модели' : 'Models'],
        ['heatmap', isRu ? '30 дней' : '30 Days']
    ].forEach(([tid, tlbl]) => {
        const tb = document.createElement('button');
        tb.type = 'button';
        tb.className = 'agy-ck-tab';
        tb.id = `agy-ru-stats-tab-${tid}`;
        tb.setAttribute('role', 'tab');
        tb.setAttribute('data-active', agySessionStatsState.activeTab === tid ? '1' : '0');
        tb.textContent = tlbl;
        tb.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            agySessionStatsState.activeTab = tid;
            if ((tid === 'heatmap' || tid === 'models') && !agySessionStatsState.heatmapData) {
                refreshActivityHeatmap();
            }
            renderSessionStatsUi();
        });
        tabs.appendChild(tb);
    });
    pop.appendChild(tabs);

    const makeKpiGrid = (items, cols) => {
        const g = document.createElement('div');
        g.className = cols === 3 ? 'agy-ck-grid-3' : 'agy-ck-grid-2';
        for (let i = 0; i < items.length; i++) {
            const c = document.createElement('div');
            c.className = 'agy-ck-kpi';
            const v = document.createElement('span');
            v.className = 'agy-ck-kpi-val';
            v.textContent = items[i][0];
            const l = document.createElement('span');
            l.className = 'agy-ck-kpi-lbl';
            l.textContent = items[i][1];
            c.appendChild(v);
            c.appendChild(l);
            g.appendChild(c);
        }
        return g;
    };

    // =========================================================================
    // TAB 1: CONTEXT & X-RAY OVERVIEW
    // =========================================================================
    if (agySessionStatsState.activeTab === 'session') {
        const tokensToCompact = Math.max(0, Math.round(ctxLimit * 0.97) - ctxTokens);
        const bd = data.breakdown || {};
        const cost = data.cost || {};

        // Hero Context Gauge Card
        const gaugeCard = document.createElement('div');
        gaugeCard.className = 'agy-ck-card';
        const gTop = document.createElement('div');
        gTop.className = 'agy-ck-row-between';
        const gBig = document.createElement('span');
        gBig.className = 'agy-ck-big';
        gBig.textContent = `${formatStatTokens(ctxTokens)} / ${formatStatTokens(ctxLimit)}`;
        const gPct = document.createElement('span');
        gPct.className = 'agy-ck-big';
        gPct.textContent = `${Math.round(ctxPct)}%`;
        gTop.appendChild(gBig);
        gTop.appendChild(gPct);

        const track = document.createElement('div');
        track.className = 'agy-ck-bar-track';
        const fill = document.createElement('div');
        fill.className = 'agy-ck-bar-fill';
        fill.setAttribute('data-level', level);
        fill.style.width = `${Math.max(2, Math.min(100, ctxPct))}%`;
        const mark = document.createElement('div');
        mark.className = 'agy-ck-bar-mark';
        mark.title = isRu ? 'Порог автосжатия 97%' : '97% auto-compact threshold';
        track.appendChild(fill);
        track.appendChild(mark);

        const gFoot = document.createElement('div');
        gFoot.className = 'agy-ck-row-between';
        const gLeft = document.createElement('span');
        gLeft.className = 'agy-ck-sub';
        gLeft.textContent = isRu
            ? `Запас до 97%: ${formatStatTokens(tokensToCompact)}${bd.compactions ? ` · Сжатий: ${bd.compactions}` : ''}`
            : `To 97% compact: ${formatStatTokens(tokensToCompact)}${bd.compactions ? ` · Compactions: ${bd.compactions}` : ''}`;
        const gRight = document.createElement('span');
        gRight.className = 'agy-ck-sub';
        gRight.title = isRu
            ? 'Таймер «тёплого» KV-кэша на сервере (TTL 5 мин)'
            : 'Server prompt KV-cache warmth timer (5m TTL)';
        gRight.textContent = warmth.state === 'warm'
            ? (isRu ? `KV-кэш (5м): ${warmth.label}` : `KV-cache (5m): ${warmth.label}`)
            : (warmth.state === 'cooling'
                ? (isRu ? `KV-кэш остывает: ${warmth.label}` : `KV-cache cooling: ${warmth.label}`)
                : (isRu ? 'KV-кэш остыл (TTL 5м)' : 'KV-cache cold (5m TTL)'));
        gFoot.appendChild(gLeft);
        gFoot.appendChild(gRight);
        gaugeCard.appendChild(gTop);
        gaugeCard.appendChild(track);
        if (official && official.source === 'official-fiber') {
            const offRow = document.createElement('div');
            offRow.className = 'agy-ck-chips';
            [
                `${isRu ? 'Инструкции' : 'Instructions'}: ${formatStatTokens(official.instructionTokens)}`,
                `${isRu ? 'Диалог' : 'Chat'}: ${formatStatTokens(official.conversationTokens)}`,
                `${isRu ? 'Свободно' : 'Free'}: ${formatStatTokens(official.freeTokens)}`
            ].forEach((txt) => {
                const ch = document.createElement('span');
                ch.className = 'agy-ck-chip';
                ch.textContent = txt;
                offRow.appendChild(ch);
            });
            gaugeCard.appendChild(offRow);
        }
        gaugeCard.appendChild(gFoot);
        pop.appendChild(gaugeCard);

        // Context X-Ray Composition Card
        const cacheTok = Number(bd.cacheReadTokens !== undefined ? bd.cacheReadTokens : last.cacheReadTokens) || 0;
        const freshIn = Number(bd.freshInputTokens !== undefined ? bd.freshInputTokens : last.inputTokens) || 0;
        const outTok = Number(bd.outputTokens !== undefined ? bd.outputTokens : last.outputTokens) || 0;
        const thinkTok = Number(bd.thinkingTokensEst) || 0;
        const sumX = Math.max(1, cacheTok + freshIn + outTok + thinkTok);

        const xrayCard = document.createElement('div');
        xrayCard.className = 'agy-ck-card';
        const xHead = document.createElement('div');
        xHead.className = 'agy-ck-row-between';
        const xSec = document.createElement('span');
        xSec.className = 'agy-ck-sec';
        xSec.textContent = isRu ? 'Состав контекста (X-Ray)' : 'Context Composition (X-Ray)';
        const xPrompts = document.createElement('span');
        xPrompts.className = 'agy-ck-sub';
        xPrompts.textContent = isRu
            ? `Промптов: ${bd.userPrompts || 0} · Шагов: ${sess.turns || 0}`
            : `Prompts: ${bd.userPrompts || 0} · Turns: ${sess.turns || 0}`;
        xHead.appendChild(xSec);
        xHead.appendChild(xPrompts);

        const stackBar = document.createElement('div');
        stackBar.className = 'agy-ck-stack';
        [
            ['agy-ck-seg-cache', cacheTok],
            ['agy-ck-seg-input', freshIn],
            ['agy-ck-seg-out', outTok],
            ['agy-ck-seg-think', thinkTok]
        ].forEach(([cls, val]) => {
            if (val <= 0) return;
            const seg = document.createElement('div');
            seg.className = cls;
            seg.style.width = `${Math.max(1.5, (val / sumX) * 100)}%`;
            stackBar.appendChild(seg);
        });

        const legend = document.createElement('div');
        legend.className = 'agy-ck-legend';
        [
            ['#34d399', isRu ? 'KV-кэш' : 'KV-Cache', formatStatTokens(cacheTok)],
            ['#60a5fa', isRu ? 'Новый ввод' : 'Fresh input', formatStatTokens(freshIn)],
            ['#a78bfa', isRu ? 'Ответ' : 'Output', formatStatTokens(outTok)],
            ['#fbbf24', isRu ? 'Размышления ~' : 'Thinking ~', formatStatTokens(thinkTok)]
        ].forEach(([col, lbl, val]) => {
            const it = document.createElement('div');
            it.className = 'agy-ck-leg-item';
            const lf = document.createElement('span');
            lf.className = 'agy-ck-leg-left';
            const dot = document.createElement('span');
            dot.className = 'agy-ck-dot';
            dot.style.background = col;
            const lt = document.createElement('span');
            lt.textContent = lbl;
            lf.appendChild(dot);
            lf.appendChild(lt);
            const rv = document.createElement('span');
            rv.textContent = val;
            it.appendChild(lf);
            it.appendChild(rv);
            legend.appendChild(it);
        });
        xrayCard.appendChild(xHead);
        xrayCard.appendChild(stackBar);
        xrayCard.appendChild(legend);
        pop.appendChild(xrayCard);

        // 4 KPI Metric Tiles
        pop.appendChild(makeKpiGrid([
            [last.tokPerSec > 0 ? `${last.tokPerSec} tok/s` : '—', isRu ? `Скорость (ср. ${sess.avgTokPerSec || 0})` : `Throughput (avg ${sess.avgTokPerSec || 0})`],
            [`${last.cacheHitPct || 0}%`, isRu ? `Кэш-хит (экономия ${formatUsd(cost.cacheSavedUsd)})` : `Cache hit (saved ${formatUsd(cost.cacheSavedUsd)})`],
            [last.durationSec > 0 ? `${last.durationSec}s` : '—', isRu ? `Время ответа · Тулов: ${sess.toolCalls || 0}` : `Latency · Tools: ${sess.toolCalls || 0}`],
            [data.burnRateTokPerMin > 0 ? `${formatStatTokens(data.burnRateTokPerMin)}/m` : formatUsd(cost.estCostUsd), isRu ? `Темп расхода · API ~${formatUsd(cost.estCostUsd)}` : `Burn rate · API ~${formatUsd(cost.estCostUsd)}`]
        ], 2));

        // Dual Mini Charts: Context Growth + Speed Trend
        const hasCurve = Array.isArray(data.contextCurve) && data.contextCurve.length >= 2;
        const hasTps = Array.isArray(data.recentTps) && data.recentTps.length >= 2;
        if (hasCurve || hasTps) {
            const chartGrid = document.createElement('div');
            chartGrid.className = hasCurve && hasTps ? 'agy-ck-grid-2' : '';
            if (hasCurve) {
                const cBox = document.createElement('div');
                cBox.className = 'agy-ck-card';
                const cLbl = document.createElement('span');
                cLbl.className = 'agy-ck-sec';
                cLbl.textContent = isRu ? 'Рост контекста' : 'Context growth';
                const sp = document.createElement('div');
                sp.className = 'agy-ck-spark';
                const maxC = Math.max(1, ...data.contextCurve);
                for (let i = 0; i < data.contextCurve.length; i++) {
                    const b = document.createElement('div');
                    b.className = 'agy-ck-spark-bar is-ctx';
                    b.style.height = `${Math.max(10, Math.round((data.contextCurve[i] / maxC) * 100))}%`;
                    b.title = formatStatTokens(data.contextCurve[i]);
                    sp.appendChild(b);
                }
                cBox.appendChild(cLbl);
                cBox.appendChild(sp);
                chartGrid.appendChild(cBox);
            }
            if (hasTps) {
                const sBox = document.createElement('div');
                sBox.className = 'agy-ck-card';
                const sLbl = document.createElement('span');
                sLbl.className = 'agy-ck-sec';
                sLbl.textContent = isRu ? 'Скорость (tok/s)' : 'Speed (tok/s)';
                const sp = document.createElement('div');
                sp.className = 'agy-ck-spark';
                const maxV = Math.max(1, ...data.recentTps);
                for (let i = 0; i < data.recentTps.length; i++) {
                    const b = document.createElement('div');
                    b.className = 'agy-ck-spark-bar';
                    b.style.height = `${Math.max(10, Math.round((data.recentTps[i] / maxV) * 100))}%`;
                    b.title = `${data.recentTps[i]} tok/s`;
                    sp.appendChild(b);
                }
                sBox.appendChild(sLbl);
                sBox.appendChild(sp);
                chartGrid.appendChild(sBox);
            }
            pop.appendChild(chartGrid);
        }

        // Quick Actions Bar (/compact + Copy handoff summary)
        const acts = document.createElement('div');
        acts.className = 'agy-ck-actions';
        const leftActs = document.createElement('div');
        leftActs.className = 'agy-ck-chips';
        const compactBtn = document.createElement('button');
        compactBtn.type = 'button';
        compactBtn.id = 'agy-ru-ctx-compact-btn';
        compactBtn.className = 'agy-ck-btn agy-ck-btn-primary';
        compactBtn.textContent = '/compact';
        compactBtn.title = isRu ? 'Вставить /compact в поле ввода' : 'Insert /compact into composer';
        compactBtn.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            closeSessionStatsPopover();
            const runInsert = () => { insertSlashCompactIntoComposer(); };
            if (typeof requestAnimationFrame === 'function') {
                requestAnimationFrame(runInsert);
            } else {
                runInsert();
            }
        });
        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'agy-ck-btn';
        copyBtn.textContent = isRu ? 'Копировать сводку' : 'Copy handoff';
        copyBtn.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            const txt = buildHandoffSummaryText(data, isRu);
            try { navigator.clipboard && navigator.clipboard.writeText(txt).catch(() => {}); } catch {}
            copyBtn.textContent = isRu ? 'Скопировано ✓' : 'Copied ✓';
            setTimeout(() => { copyBtn.textContent = isRu ? 'Копировать сводку' : 'Copy handoff'; }, 1400);
        });
        leftActs.appendChild(compactBtn);
        leftActs.appendChild(copyBtn);
        const footId = document.createElement('span');
        footId.className = 'agy-ck-sub';
        footId.textContent = `#${String(data.convId || 'local').slice(0, 8)}`;
        acts.appendChild(leftActs);
        acts.appendChild(footId);
        pop.appendChild(acts);
    }

    // =========================================================================
    // TAB 2: STEP-BY-STEP REQUEST FLOW LEDGER & TOP TOOLS
    // =========================================================================
    else if (agySessionStatsState.activeTab === 'turns') {
        const topTools = Array.isArray(data.topTools) ? data.topTools : [];
        if (topTools.length > 0) {
            const tCard = document.createElement('div');
            tCard.className = 'agy-ck-card';
            const tHead = document.createElement('div');
            tHead.className = 'agy-ck-row-between';
            const tSec = document.createElement('span');
            tSec.className = 'agy-ck-sec';
            tSec.textContent = isRu ? 'Топ инструментов сессии' : 'Top Session Tools';
            const errCnt = (data.breakdown && data.breakdown.toolErrors) || 0;
            const tSub = document.createElement('span');
            tSub.className = 'agy-ck-sub';
            tSub.textContent = errCnt > 0
                ? (isRu ? `Ошибок: ${errCnt}` : `Errors: ${errCnt}`)
                : (isRu ? `Всего: ${sess.toolCalls || 0}` : `Total: ${sess.toolCalls || 0}`);
            tHead.appendChild(tSec);
            tHead.appendChild(tSub);
            const chips = document.createElement('div');
            chips.className = 'agy-ck-chips';
            for (let i = 0; i < topTools.length; i++) {
                const ch = document.createElement('span');
                ch.className = 'agy-ck-chip';
                ch.textContent = `${topTools[i].name} ×${topTools[i].count}`;
                chips.appendChild(ch);
            }
            tCard.appendChild(tHead);
            tCard.appendChild(chips);
            pop.appendChild(tCard);
        }

        const turns = Array.isArray(data.turns) && data.turns.length > 0 ? data.turns : [last];
        const list = document.createElement('div');
        list.className = 'agy-ck-turns-list';
        list.id = 'agy-ru-turns-list';

        for (let i = 0; i < turns.length; i++) {
            const st = turns[i];
            const key = `${st.stepIndex || i}-${st.createdAt || i}`;
            const isOpen = agySessionStatsState.expandedStepKey === key;

            const row = document.createElement('button');
            row.type = 'button';
            row.className = 'agy-ck-turn-row';
            row.setAttribute('data-open', isOpen ? '1' : '0');
            row.addEventListener('click', (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                agySessionStatsState.expandedStepKey = isOpen ? '' : key;
                renderSessionStatsUi();
            });

            const top = document.createElement('div');
            top.className = 'agy-ck-turn-top';
            const left = document.createElement('span');
            const clock = formatStepClock(st.createdAt);
            left.textContent = `#${st.stepIndex || (turns.length - i)}${clock ? ` · ${clock}` : ''}`;

            const right = document.createElement('span');
            right.className = 'agy-ck-chips';
            const ctxSpan = document.createElement('span');
            ctxSpan.textContent = formatStatTokens(st.contextTokens || 0);
            right.appendChild(ctxSpan);
            if (typeof st.deltaCtx === 'number' && st.deltaCtx !== 0) {
                const dl = document.createElement('span');
                dl.className = st.deltaCtx > 0 ? 'agy-ck-delta-pos' : 'agy-ck-delta-neg';
                dl.textContent = formatSignedTokens(st.deltaCtx);
                right.appendChild(dl);
            }
            const meta = document.createElement('span');
            meta.className = 'agy-ck-sub';
            meta.textContent = `${st.cacheHitPct || 0}%${st.tokPerSec ? ` · ${st.tokPerSec}t/s` : ''}`;
            right.appendChild(meta);

            top.appendChild(left);
            top.appendChild(right);
            row.appendChild(top);

            if (isOpen) {
                const det = document.createElement('div');
                det.className = 'agy-ck-turn-detail';
                const line1 = document.createElement('div');
                line1.textContent = `${formatModelShortName(st.model || data.model)} · In ${formatStatTokens(st.inputTokens)} · Cache ${formatStatTokens(st.cacheReadTokens)} · Out ${formatStatTokens(st.outputTokens)}${st.durationSec ? ` · ${st.durationSec}s` : ''}`;
                det.appendChild(line1);
                if (Array.isArray(st.toolNames) && st.toolNames.length > 0) {
                    const tcWrap = document.createElement('div');
                    tcWrap.className = 'agy-ck-chips';
                    for (let ti = 0; ti < st.toolNames.length; ti++) {
                        const c = document.createElement('span');
                        c.className = 'agy-ck-chip';
                        c.textContent = st.toolNames[ti];
                        tcWrap.appendChild(c);
                    }
                    det.appendChild(tcWrap);
                }
                row.appendChild(det);
            }

            list.appendChild(row);
        }
        pop.appendChild(list);
    }

    // =========================================================================
    // TAB 3: PER-MODEL BREAKDOWN & REFERENCE API VALUE
    // =========================================================================
    else if (agySessionStatsState.activeTab === 'models') {
        const sessModels = Array.isArray(data.models) && data.models.length > 0
            ? data.models
            : [{
                model: data.model || last.model || 'Antigravity',
                turns: sess.turns || 1,
                inputTokens: sess.inputTokens || last.inputTokens || 0,
                cacheReadTokens: sess.cacheReadTokens || last.cacheReadTokens || 0,
                outputTokens: sess.outputTokens || last.outputTokens || 0,
                cacheHitPct: sess.avgCacheHitPct || last.cacheHitPct || 0,
                avgTokPerSec: sess.avgTokPerSec || last.tokPerSec || 0,
                estCostUsd: (data.cost && data.cost.estCostUsd) || 0,
                cacheSavedUsd: (data.cost && data.cost.cacheSavedUsd) || 0
            }];

        const renderModelSection = (heading, list) => {
            const secTitle = document.createElement('span');
            secTitle.className = 'agy-ck-sec';
            secTitle.textContent = heading;
            pop.appendChild(secTitle);
            for (let i = 0; i < list.length; i++) {
                const m = list[i];
                const card = document.createElement('div');
                card.className = 'agy-ck-card';
                const top = document.createElement('div');
                top.className = 'agy-ck-row-between';
                const nm = document.createElement('span');
                nm.className = 'agy-ck-title';
                nm.textContent = formatModelShortName(m.model);
                const cst = document.createElement('span');
                cst.className = 'agy-ck-sub';
                cst.textContent = `~${formatUsd(m.estCostUsd)} (${isRu ? 'кэш −' : 'saved '}${formatUsd(m.cacheSavedUsd)})`;
                top.appendChild(nm);
                top.appendChild(cst);

                const tot = Math.max(1, (m.cacheReadTokens || 0) + (m.inputTokens || 0) + (m.outputTokens || 0));
                const bar = document.createElement('div');
                bar.className = 'agy-ck-stack';
                [
                    ['agy-ck-seg-cache', m.cacheReadTokens || 0],
                    ['agy-ck-seg-input', m.inputTokens || 0],
                    ['agy-ck-seg-out', m.outputTokens || 0]
                ].forEach(([cls, val]) => {
                    if (val <= 0) return;
                    const seg = document.createElement('div');
                    seg.className = cls;
                    seg.style.width = `${Math.max(2, (val / tot) * 100)}%`;
                    bar.appendChild(seg);
                });

                const bot = document.createElement('div');
                bot.className = 'agy-ck-row-between';
                const bL = document.createElement('span');
                bL.className = 'agy-ck-sub';
                bL.textContent = isRu
                    ? `${m.turns || 0} шагов · Кэш ${m.cacheHitPct || 0}%${m.avgTokPerSec ? ` · ${m.avgTokPerSec} tok/s` : ''}`
                    : `${m.turns || 0} turns · Cache ${m.cacheHitPct || 0}%${m.avgTokPerSec ? ` · ${m.avgTokPerSec} tok/s` : ''}`;
                const bR = document.createElement('span');
                bR.className = 'agy-ck-sub';
                bR.textContent = `Out ${formatStatTokens(m.outputTokens || 0)}`;
                bot.appendChild(bL);
                bot.appendChild(bR);

                card.appendChild(top);
                card.appendChild(bar);
                card.appendChild(bot);
                pop.appendChild(card);
            }
        };

        renderModelSection(isRu ? 'Текущая сессия' : 'Current Session', sessModels);
        const hm = agySessionStatsState.heatmapData;
        if (hm && hm.ok && Array.isArray(hm.byModel) && hm.byModel.length > 0) {
            renderModelSection(isRu ? 'За последние 30 дней' : 'Last 30 Days', hm.byModel.slice(0, 5));
        }
        const note = document.createElement('span');
        note.className = 'agy-ck-sub';
        note.textContent = isRu
            ? 'Оценка в USD — локальный ориентир по API-тарифам (не фактическое списание).'
            : 'USD figures are local API reference estimates (not subscription billing).';
        pop.appendChild(note);
    }

    // =========================================================================
    // TAB 4: 30-DAY TRENDS, HEATMAP, RECENT SESSIONS & OFFLINE EXPORT
    // =========================================================================
    else if (agySessionStatsState.activeTab === 'heatmap') {
        const hm = agySessionStatsState.heatmapData;
        if (!hm || !hm.ok || !Array.isArray(hm.days)) {
            const empty = document.createElement('div');
            empty.className = 'agy-ck-empty';
            empty.textContent = isRu ? 'Сканирование локальных логов…' : 'Scanning local transcripts…';
            pop.appendChild(empty);
        } else {
            const sum = hm.summary || {};
            pop.appendChild(makeKpiGrid([
                [formatStatTokens(sum.todayTokens || 0), isRu ? `Сегодня (${sum.todayTurns || 0} ш.)` : `Today (${sum.todayTurns || 0} turns)`],
                [formatStatTokens(sum.week7Tokens || 0), isRu ? 'За 7 дней' : 'Last 7 days'],
                [`${sum.streakDays || 0}d · ${sum.avgCacheHitPct || 0}%`, isRu ? `Серия · Кэш (${sum.activeDays || 0}/30)` : `Streak · Cache (${sum.activeDays || 0}/30)`]
            ], 3));

            const hmCard = document.createElement('div');
            hmCard.className = 'agy-ck-card';
            const hmHead = document.createElement('div');
            hmHead.className = 'agy-ck-row-between';
            const hmTitle = document.createElement('span');
            hmTitle.className = 'agy-ck-sec';
            hmTitle.textContent = isRu ? 'Активность за 30 дней' : '30-Day Activity Heatmap';
            const hmRange = document.createElement('span');
            hmRange.className = 'agy-ck-sub';
            hmRange.textContent = isRu
                ? `Экономия кэша: ${formatStatTokens(sum.totalCacheReadTokens || 0)} (~${formatUsd(sum.estCacheSavedUsd)})`
                : `Cache saved: ${formatStatTokens(sum.totalCacheReadTokens || 0)} (~${formatUsd(sum.estCacheSavedUsd)})`;
            hmHead.appendChild(hmTitle);
            hmHead.appendChild(hmRange);

            const hmGrid = document.createElement('div');
            hmGrid.className = 'agy-st-hm-grid';
            hmGrid.id = 'agy-ru-heatmap-grid';
            const maxT = Math.max(1, Number(sum.maxTurns) || 1);
            for (let i = 0; i < hm.days.length; i++) {
                const d = hm.days[i];
                const cell = document.createElement('div');
                cell.className = 'agy-st-hm-cell';
                const t = Number(d.turns) || 0;
                const lvl = t <= 0 ? 0 : (t / maxT <= 0.25 ? 1 : (t / maxT <= 0.5 ? 2 : (t / maxT <= 0.78 ? 3 : 4)));
                cell.setAttribute('data-lvl', String(lvl));
                cell.setAttribute('data-date', String(d.date || ''));
                const dayCtx = (Number(d.inputTokens) || 0) + (Number(d.cacheReadTokens) || 0);
                const dayCachePct = dayCtx > 0 ? Math.round(((Number(d.cacheReadTokens) || 0) / dayCtx) * 100) : 0;
                cell.title = isRu
                    ? `${d.date}: ${t} ходов · ${formatStatTokens(d.outputTokens)} выв. · кэш ${dayCachePct}%`
                    : `${d.date}: ${t} turns · ${formatStatTokens(d.outputTokens)} out · cache ${dayCachePct}%`;
                hmGrid.appendChild(cell);
            }
            hmCard.appendChild(hmHead);
            hmCard.appendChild(hmGrid);

            // 14-day Daily Token Sparkline
            const last14 = hm.days.slice(-14);
            const maxDayTok = Math.max(1, ...last14.map((d) => (d.inputTokens || 0) + (d.cacheReadTokens || 0) + (d.outputTokens || 0)));
            const daySpark = document.createElement('div');
            daySpark.className = 'agy-ck-spark';
            for (let i = 0; i < last14.length; i++) {
                const d = last14[i];
                const v = (d.inputTokens || 0) + (d.cacheReadTokens || 0) + (d.outputTokens || 0);
                const b = document.createElement('div');
                b.className = 'agy-ck-spark-bar';
                b.style.height = `${v > 0 ? Math.max(12, Math.round((v / maxDayTok) * 100)) : 4}%`;
                b.title = `${d.date}: ${formatStatTokens(v)}`;
                daySpark.appendChild(b);
            }
            hmCard.appendChild(daySpark);
            pop.appendChild(hmCard);

            // Recent Sessions Switcher
            if (Array.isArray(hm.recentSessions) && hm.recentSessions.length > 0) {
                const sLbl = document.createElement('span');
                sLbl.className = 'agy-ck-sec';
                sLbl.textContent = isRu ? 'Недавние сессии (клик — открыть разбор)' : 'Recent Sessions (click to inspect)';
                pop.appendChild(sLbl);
                const sList = document.createElement('div');
                sList.className = 'agy-ck-turns-list';
                for (let i = 0; i < Math.min(6, hm.recentSessions.length); i++) {
                    const rs = hm.recentSessions[i];
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'agy-ck-turn-row';
                    btn.addEventListener('click', (ev) => {
                        ev.preventDefault();
                        ev.stopPropagation();
                        agySessionStatsState.pinnedConvId = rs.convId;
                        agySessionStatsState.activeTab = 'session';
                        refreshSessionStats();
                    });
                    const top = document.createElement('div');
                    top.className = 'agy-ck-turn-top';
                    const lf = document.createElement('span');
                    lf.textContent = `#${String(rs.convId || '').slice(0, 8)} · ${formatModelShortName(rs.model)}`;
                    const rt = document.createElement('span');
                    rt.className = 'agy-ck-sub';
                    rt.textContent = `${formatStatTokens(rs.peakContextTokens || 0)} · ${rs.turns || 0}t · ${rs.cacheHitPct || 0}%`;
                    top.appendChild(lf);
                    top.appendChild(rt);
                    btn.appendChild(top);
                    sList.appendChild(btn);
                }
                pop.appendChild(sList);
            }

            // Offline Export Row
            const expRow = document.createElement('div');
            expRow.className = 'agy-ck-actions';
            const expLeft = document.createElement('div');
            expLeft.className = 'agy-ck-chips';
            const csvBtn = document.createElement('button');
            csvBtn.type = 'button';
            csvBtn.className = 'agy-ck-btn';
            csvBtn.textContent = isRu ? 'Экспорт CSV' : 'Export CSV';
            csvBtn.addEventListener('click', (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                downloadTelemetryFile('antigravity-telemetry.csv', 'text/csv;charset=utf-8', exportTelemetryCsv(data, hm));
            });
            const jsonBtn = document.createElement('button');
            jsonBtn.type = 'button';
            jsonBtn.className = 'agy-ck-btn';
            jsonBtn.textContent = isRu ? 'Экспорт JSON' : 'Export JSON';
            jsonBtn.addEventListener('click', (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                downloadTelemetryFile('antigravity-telemetry.json', 'application/json', JSON.stringify({ session: data, heatmap: hm }, null, 2));
            });
            expLeft.appendChild(csvBtn);
            expLeft.appendChild(jsonBtn);
            const sCount = document.createElement('span');
            sCount.className = 'agy-ck-sub';
            sCount.textContent = isRu ? `Сессий: ${sum.sessionsCount || 0}` : `Sessions: ${sum.sessionsCount || 0}`;
            expRow.appendChild(expLeft);
            expRow.appendChild(sCount);
            pop.appendChild(expRow);
        }
    }
}

async function refreshSessionStats() {
    if (!agySessionStatsState.enabled) return null;
    const bridge = typeof window !== 'undefined' ? window.__antigravity_ru_stats : null;
    if (!bridge || typeof bridge.read !== 'function') return null;
    try {
        const res = await bridge.read(detectActiveConvUuid());
        if (res && res.ok) {
            agySessionStatsState.lastData = res;
            renderSessionStatsUi();
            return res;
        }
    } catch {}
    return null;
}

async function refreshActivityHeatmap() {
    if (!agySessionStatsState.enabled) return null;
    const bridge = typeof window !== 'undefined' ? window.__antigravity_ru_stats : null;
    if (!bridge || typeof bridge.heatmap !== 'function') return null;
    try {
        const res = await bridge.heatmap();
        if (res && res.ok) {
            agySessionStatsState.heatmapData = res;
            renderSessionStatsUi();
            return res;
        }
    } catch {}
    return null;
}

function toggleSessionStatsPopover() {
    if (!agySessionStatsState.enabled || !agySessionStatsState.popEl) return;
    agySessionStatsState.popOpen = !agySessionStatsState.popOpen;
    if (agySessionStatsState.popOpen) {
        if (agySessionStatsState.pillEl) agySessionStatsState.pillEl.setAttribute('aria-expanded', 'true');
        agySessionStatsState.popEl.hidden = false;
        agySessionStatsState.popEl.removeAttribute('hidden');
        renderSessionStatsUi();
        refreshSessionStats();
        if (agySessionStatsState.activeTab === 'heatmap' || agySessionStatsState.activeTab === 'models') {
            refreshActivityHeatmap();
        }
    } else {
        closeSessionStatsPopover();
    }
}

function destroySessionStats() {
    agySessionStatsState.enabled = false;
    agySessionStatsState.popOpen = false;
    if (agySessionStatsState.pollTimer) {
        clearInterval(agySessionStatsState.pollTimer);
        agySessionStatsState.pollTimer = 0;
    }
    if (agySessionStatsState.tickTimer) {
        clearInterval(agySessionStatsState.tickTimer);
        agySessionStatsState.tickTimer = 0;
    }
    if (typeof document !== 'undefined') {
        const pill = document.getElementById('antigravity-ru-stats-pill');
        if (pill) pill.remove();
        const pop = document.getElementById('antigravity-ru-stats-pop');
        if (pop) pop.remove();
        const st = document.getElementById('antigravity-ru-stats-style');
        if (st) st.remove();
    }
    agySessionStatsState.pillEl = null;
    agySessionStatsState.pillRingArcEl = null;
    agySessionStatsState.pillPctEl = null;
    agySessionStatsState.pillCacheEl = null;
    agySessionStatsState.pillCacheLabelEl = null;
    agySessionStatsState.pillTextEl = null;
    agySessionStatsState.popEl = null;
}

function syncSessionStatsState(enabled) {
    if (typeof document === 'undefined' || !document.body) return;
    let isTop = true;
    try { isTop = window.self === window.top; } catch { isTop = false; }
    if (!isTop) return;

    if (!enabled) {
        destroySessionStats();
        return;
    }

    if (agySessionStatsState.enabled && document.getElementById('antigravity-ru-stats-pill')) {
        renderSessionStatsUi();
        return;
    }

    destroySessionStats();
    agySessionStatsState.enabled = true;

    const style = document.createElement('style');
    style.id = 'antigravity-ru-stats-style';
    style.textContent = buildSessionStatsCss();
    (document.head || document.documentElement).appendChild(style);

    const pill = document.createElement('button');
    pill.type = 'button';
    pill.id = 'antigravity-ru-stats-pill';
    pill.setAttribute('data-agy-no-translate', '1');
    pill.setAttribute('aria-expanded', 'false');
    pill.hidden = true;
    pill.setAttribute('hidden', '');
    pill.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        toggleSessionStatsPopover();
    });

    const ringWrap = document.createElement('span');
    ringWrap.className = 'agy-ctx-ring-wrap';
    const { svg: ringSvg, arc: ringArc } = createContextRingSvg();
    const pctSpan = document.createElement('span');
    pctSpan.id = 'agy-ru-stats-pct';
    pctSpan.className = 'agy-ctx-pct';
    pctSpan.textContent = '0%';
    ringWrap.appendChild(ringSvg);
    ringWrap.appendChild(pctSpan);

    const sep1 = document.createElement('span');
    sep1.className = 'agy-ctx-sep';

    const kvWrap = document.createElement('span');
    kvWrap.id = 'agy-ru-stats-kv';
    kvWrap.className = 'agy-ctx-kv';
    kvWrap.setAttribute('data-warm', 'unknown');
    const kvDot = document.createElement('span');
    kvDot.className = 'agy-ctx-kv-dot';
    const kvLbl = document.createElement('span');
    kvLbl.id = 'agy-ru-stats-kv-label';
    kvLbl.textContent = '--:--';
    kvWrap.appendChild(kvDot);
    kvWrap.appendChild(kvLbl);

    const sep2 = document.createElement('span');
    sep2.className = 'agy-ctx-sep';

    const lbl = document.createElement('span');
    lbl.id = 'agy-ru-stats-text';
    lbl.className = 'agy-ctx-meta';

    pill.appendChild(ringWrap);
    pill.appendChild(sep1);
    pill.appendChild(kvWrap);
    pill.appendChild(sep2);
    pill.appendChild(lbl);
    document.body.appendChild(pill);

    agySessionStatsState.pillEl = pill;
    agySessionStatsState.pillRingArcEl = ringArc;
    agySessionStatsState.pillPctEl = pctSpan;
    agySessionStatsState.pillCacheEl = kvWrap;
    agySessionStatsState.pillCacheLabelEl = kvLbl;
    agySessionStatsState.pillTextEl = lbl;

    const pop = document.createElement('div');
    pop.id = 'antigravity-ru-stats-pop';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('data-agy-no-translate', '1');
    pop.hidden = true;
    pop.setAttribute('hidden', '');
    document.body.appendChild(pop);
    agySessionStatsState.popEl = pop;

    if (!agySessionStatsState.eventsBound) {
        agySessionStatsState.eventsBound = true;
        document.addEventListener('click', (ev) => {
            if (!agySessionStatsState.popOpen) return;
            const t = ev && ev.target;
            if (t && t.closest && t.closest('#antigravity-ru-stats-pop, #antigravity-ru-stats-pill')) return;
            closeSessionStatsPopover();
        }, true);
        window.addEventListener('keydown', (ev) => {
            if (ev && ev.key === 'Escape' && agySessionStatsState.popOpen) {
                closeSessionStatsPopover();
            }
        }, true);
        window.addEventListener('resize', () => {
            if (agySessionStatsState.enabled) syncTopbarPosition();
        });
    }

    refreshSessionStats();
    agySessionStatsState.pollTimer = setInterval(() => {
        if (!agySessionStatsState.enabled || (typeof document !== 'undefined' && document.hidden)) return;
        refreshSessionStats();
    }, 4500);
    agySessionStatsState.tickTimer = setInterval(() => {
        if (!agySessionStatsState.enabled || (typeof document !== 'undefined' && document.hidden)) return;
        updateTopbarKvCountdownOnly();
    }, 1000);
}

function mountSessionStats() {
    const enabled = typeof getAgySettings === 'function' ? getAgySettings().sessionStats !== false : true;
    syncSessionStatsState(enabled);
}

if (typeof window !== 'undefined') {
    window.__antigravity_ru_telemetry = {
        refresh: refreshSessionStats,
        refreshHeatmap: refreshActivityHeatmap,
        setData: (d) => { agySessionStatsState.lastData = d; renderSessionStatsUi(); },
        getData: () => agySessionStatsState.lastData,
        setHeatmapData: (d) => { agySessionStatsState.heatmapData = d; renderSessionStatsUi(); },
        getHeatmapData: () => agySessionStatsState.heatmapData,
        setTab: (t) => {
            agySessionStatsState.activeTab = ['session', 'turns', 'models', 'heatmap'].includes(t) ? t : 'session';
            renderSessionStatsUi();
        },
        computeKvCacheWarmth,
        readOfficialContextSummary,
        insertSlashCompact: insertSlashCompactIntoComposer,
        exportCsv: () => exportTelemetryCsv(agySessionStatsState.lastData, agySessionStatsState.heatmapData),
        toggle: toggleSessionStatsPopover,
        render: renderSessionStatsUi
    };
}
