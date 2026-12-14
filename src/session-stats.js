// Real Session Telemetry (tok/s, Response Time, Cache Hit %, Real Context) via Read-Only IPC (0 CDP ports!)
// Reads official Antigravity server metrics from local transcript.jsonl through allowlisted ipcMain bridge.

const agySessionStatsState = {
    enabled: false,
    popOpen: false,
    activeTab: 'session', // 'session' | 'heatmap'
    lastData: null,
    heatmapData: null,
    pillEl: null,
    pillTextEl: null,
    popEl: null,
    pollTimer: 0,
    eventsBound: false
};

function formatStatTokens(n) {
    const v = Math.max(0, Math.round(Number(n) || 0));
    if (v >= 1000000) return `${(v / 1000000).toFixed(2).replace(/\.00$/, '')}M`;
    if (v >= 10000) return `${(v / 1000).toFixed(1)}k`;
    if (v >= 1000) return `${(v / 1000).toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1')}k`;
    return String(v);
}

function detectActiveConvUuid() {
    if (typeof window === 'undefined') return '';
    try {
        const raw = String((window.location && (window.location.pathname + window.location.search + window.location.hash)) || '');
        const m = raw.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
        return m ? m[0].toLowerCase() : '';
    } catch {
        return '';
    }
}

function buildSessionStatsCss() {
    return `
#antigravity-ru-stats-pill {
    position: fixed;
    right: 106px;
    bottom: 10px;
    z-index: 2147482998;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 10px;
    border-radius: 999px;
    border: 1px solid rgba(var(--agy-accent-rgb, 138, 180, 248), 0.28);
    background: var(--agy-panel-bg, rgba(16, 18, 26, 0.88));
    color: #dbe7ff;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    font-size: 11px;
    font-weight: 600;
    line-height: 1.2;
    font-variant-numeric: tabular-nums;
    backdrop-filter: blur(12px) saturate(140%);
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35);
    cursor: pointer;
    user-select: none;
    opacity: 0.72;
    transition: opacity 0.18s ease, border-color 0.18s ease;
}
#antigravity-ru-stats-pill[hidden] { display: none; }
#antigravity-ru-stats-pill:hover,
#antigravity-ru-stats-pill[aria-expanded="true"] {
    opacity: 1;
    border-color: rgba(var(--agy-accent-rgb, 138, 180, 248), 0.68);
    color: #fff;
}
#antigravity-ru-stats-pill .agy-st-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #34d399;
    box-shadow: 0 0 8px rgba(52, 211, 153, 0.8);
}

#antigravity-ru-stats-pop {
    position: fixed;
    right: 106px;
    bottom: 44px;
    z-index: 2147483001;
    width: 292px;
    padding: 11px 13px;
    border-radius: 13px;
    border: 1px solid rgba(var(--agy-accent-rgb, 138, 180, 248), 0.36);
    background: rgba(14, 17, 26, 0.95);
    color: #e2e8f0;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    font-size: 11.5px;
    line-height: 1.35;
    font-variant-numeric: tabular-nums;
    backdrop-filter: blur(16px) saturate(150%);
    box-shadow: 0 18px 42px rgba(0, 0, 0, 0.58);
    display: flex;
    flex-direction: column;
    gap: 8px;
}
#antigravity-ru-stats-pop[hidden] { display: none; }
#antigravity-ru-stats-pop .agy-st-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-weight: 700;
    color: #f8fafc;
}
#antigravity-ru-stats-pop .agy-st-badge {
    font-size: 9.5px;
    font-weight: 700;
    padding: 2px 6px;
    border-radius: 999px;
    background: rgba(16, 185, 129, 0.16);
    border: 1px solid rgba(52, 211, 153, 0.42);
    color: #a7f3d0;
}
#antigravity-ru-stats-pop .agy-st-sec {
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #94a3b8;
    margin-top: 2px;
}
#antigravity-ru-stats-pop .agy-st-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px;
}
#antigravity-ru-stats-pop .agy-st-card {
    padding: 6px 8px;
    border-radius: 8px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    background: rgba(255, 255, 255, 0.035);
    display: flex;
    flex-direction: column;
    gap: 2px;
}
#antigravity-ru-stats-pop .agy-st-val {
    font-size: 13px;
    font-weight: 700;
    color: #f8fafc;
}
#antigravity-ru-stats-pop .agy-st-lbl {
    font-size: 10px;
    color: #94a3b8;
}
#antigravity-ru-stats-pop .agy-st-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 10px;
    color: #64748b;
    padding-top: 4px;
    border-top: 1px solid rgba(255, 255, 255, 0.07);
}
#antigravity-ru-stats-pop .agy-st-refresh {
    border: 1px solid rgba(255, 255, 255, 0.14);
    background: rgba(255, 255, 255, 0.06);
    color: #cbd5e1;
    border-radius: 6px;
    padding: 2px 7px;
    font-size: 10px;
    font-weight: 600;
    cursor: pointer;
}
#antigravity-ru-stats-pop .agy-st-refresh:hover {
    border-color: var(--agy-accent, #8ab4f8);
    color: #fff;
}
#antigravity-ru-stats-pop .agy-st-tabs {
    display: flex;
    gap: 4px;
    padding: 2px;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.08);
}
#antigravity-ru-stats-pop .agy-st-tab {
    flex: 1;
    border: none;
    background: transparent;
    color: #94a3b8;
    font-size: 10.5px;
    font-weight: 600;
    padding: 4px 6px;
    border-radius: 6px;
    cursor: pointer;
    transition: background 0.14s ease, color 0.14s ease;
}
#antigravity-ru-stats-pop .agy-st-tab[data-active="1"] {
    background: rgba(var(--agy-accent-rgb, 138, 180, 248), 0.22);
    color: #f8fafc;
}
[data-agy-color-scheme="light"] #antigravity-ru-stats-pop .agy-st-tab[data-active="1"] {
    background: rgba(var(--agy-accent-rgb, 37, 99, 235), 0.16);
    color: #0f172a;
}
#antigravity-ru-stats-pop .agy-st-spark {
    display: flex;
    align-items: flex-end;
    gap: 3px;
    height: 28px;
    padding: 4px 6px;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 255, 255, 0.07);
}
#antigravity-ru-stats-pop .agy-st-spark-bar {
    flex: 1;
    min-height: 3px;
    border-radius: 2px 2px 0 0;
    background: linear-gradient(180deg, var(--agy-accent, #8ab4f8), rgba(var(--agy-accent-rgb, 138, 180, 248), 0.35));
}
#antigravity-ru-stats-pop .agy-st-hm-grid {
    display: grid;
    grid-template-columns: repeat(10, minmax(0, 1fr));
    gap: 4px;
    padding: 6px;
    border-radius: 9px;
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 255, 255, 0.07);
}
#antigravity-ru-stats-pop .agy-st-hm-cell {
    aspect-ratio: 1 / 1;
    border-radius: 4px;
    background: rgba(148, 163, 184, 0.14);
    border: 1px solid rgba(255, 255, 255, 0.06);
}
#antigravity-ru-stats-pop .agy-st-hm-cell[data-lvl="1"] { background: rgba(52, 211, 153, 0.28); border-color: rgba(52, 211, 153, 0.35); }
#antigravity-ru-stats-pop .agy-st-hm-cell[data-lvl="2"] { background: rgba(52, 211, 153, 0.50); border-color: rgba(52, 211, 153, 0.55); }
#antigravity-ru-stats-pop .agy-st-hm-cell[data-lvl="3"] { background: rgba(16, 185, 129, 0.76); border-color: rgba(52, 211, 153, 0.80); }
#antigravity-ru-stats-pop .agy-st-hm-cell[data-lvl="4"] { background: #34d399; border-color: #a7f3d0; box-shadow: 0 0 6px rgba(52, 211, 153, 0.55); }
#antigravity-ru-stats-pop .agy-st-hm-legend {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 9.5px;
    color: #94a3b8;
}
#antigravity-ru-stats-pop .agy-st-hm-empty {
    font-size: 11px;
    color: #94a3b8;
    text-align: center;
    padding: 12px 6px;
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

function renderSessionStatsUi() {
    const pill = agySessionStatsState.pillEl;
    const pop = agySessionStatsState.popEl;
    const data = agySessionStatsState.lastData;
    if (!pill || !agySessionStatsState.enabled) return;

    if (!data || !data.ok || !data.last) {
        pill.hidden = true;
        pill.setAttribute('hidden', '');
        closeSessionStatsPopover();
        return;
    }

    const isRu = typeof isEnglishMode === 'function' ? !isEnglishMode() : true;
    const last = data.last;
    const sess = data.session || {};

    const parts = [];
    if (last.tokPerSec > 0) parts.push(`${last.tokPerSec} tok/s`);
    else parts.push(`${formatStatTokens(last.outputTokens)} out`);
    if (last.cacheHitPct > 0) parts.push(isRu ? `Кэш ${last.cacheHitPct}%` : `Cache ${last.cacheHitPct}%`);
    if (last.durationSec > 0) parts.push(`${last.durationSec}s`);
    if (agySessionStatsState.pillTextEl) {
        agySessionStatsState.pillTextEl.textContent = parts.join(' · ');
    }
    pill.title = isRu
        ? `Реальная статистика сессии (read-only, 0 CDP) — контекст ${formatStatTokens(last.contextTokens)}`
        : `Real session telemetry (read-only, 0 CDP) — context ${formatStatTokens(last.contextTokens)}`;
    pill.hidden = false;
    pill.removeAttribute('hidden');

    if (pop && agySessionStatsState.popOpen) {
        while (pop.firstChild) {
            if (typeof pop.removeChild === 'function') pop.removeChild(pop.firstChild);
            else if (typeof pop.firstChild.remove === 'function') pop.firstChild.remove();
            else break;
        }
        const head = document.createElement('div');
        head.className = 'agy-st-head';
        const title = document.createElement('span');
        title.textContent = isRu ? '⚡ Телеметрия и активность' : '⚡ Session & Activity';
        const badge = document.createElement('span');
        badge.className = 'agy-st-badge';
        badge.textContent = '0 CDP';
        head.appendChild(title);
        head.appendChild(badge);
        pop.appendChild(head);

        const tabs = document.createElement('div');
        tabs.className = 'agy-st-tabs';
        tabs.setAttribute('role', 'tablist');
        [
            ['session', isRu ? 'Сессия' : 'Session'],
            ['heatmap', isRu ? '30 дней' : '30 Days']
        ].forEach(([tid, tlbl]) => {
            const tb = document.createElement('button');
            tb.type = 'button';
            tb.className = 'agy-st-tab';
            tb.id = `agy-ru-stats-tab-${tid}`;
            tb.setAttribute('role', 'tab');
            tb.setAttribute('data-active', agySessionStatsState.activeTab === tid ? '1' : '0');
            tb.textContent = tlbl;
            tb.addEventListener('click', (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                agySessionStatsState.activeTab = tid;
                if (tid === 'heatmap' && !agySessionStatsState.heatmapData) {
                    refreshActivityHeatmap();
                }
                renderSessionStatsUi();
            });
            tabs.appendChild(tb);
        });
        pop.appendChild(tabs);

        const addSec = (text) => {
            const s = document.createElement('div');
            s.className = 'agy-st-sec';
            s.textContent = text;
            pop.appendChild(s);
        };
        const addGrid = (items) => {
            const g = document.createElement('div');
            g.className = 'agy-st-grid';
            for (let i = 0; i < items.length; i++) {
                const c = document.createElement('div');
                c.className = 'agy-st-card';
                const v = document.createElement('span');
                v.className = 'agy-st-val';
                v.textContent = items[i][0];
                const l = document.createElement('span');
                l.className = 'agy-st-lbl';
                l.textContent = items[i][1];
                c.appendChild(v);
                c.appendChild(l);
                g.appendChild(c);
            }
            pop.appendChild(g);
        };

        if (agySessionStatsState.activeTab === 'heatmap') {
            const hm = agySessionStatsState.heatmapData;
            if (!hm || !hm.ok || !Array.isArray(hm.days)) {
                const empty = document.createElement('div');
                empty.className = 'agy-st-hm-empty';
                empty.textContent = isRu ? 'Сканирование локальных логов…' : 'Scanning local transcripts…';
                pop.appendChild(empty);
            } else {
                const sum = hm.summary || {};
                addSec(isRu ? 'Активность за 30 дней' : '30-Day Activity Heatmap');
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
                pop.appendChild(hmGrid);

                const leg = document.createElement('div');
                leg.className = 'agy-st-hm-legend';
                const legLeft = document.createElement('span');
                legLeft.textContent = hm.days[0] ? hm.days[0].date.slice(5) : '';
                const legRight = document.createElement('span');
                legRight.textContent = isRu
                    ? `Серия: ${sum.streakDays || 0} дн. · Дней: ${sum.activeDays || 0}/30`
                    : `Streak: ${sum.streakDays || 0}d · Active: ${sum.activeDays || 0}/30`;
                leg.appendChild(legLeft);
                leg.appendChild(legRight);
                pop.appendChild(leg);

                addSec(isRu ? 'Экономия на кэше (30 дн.)' : 'Cache Savings (30d)');
                addGrid([
                    [formatStatTokens(sum.totalCacheReadTokens || 0), isRu ? 'Сэкономлено кэшем' : 'Cached tokens'],
                    [`${sum.avgCacheHitPct || 0}%`, isRu ? 'Средний кэш-хит' : 'Avg cache hit'],
                    [`${sum.totalTurns || 0}`, isRu ? 'Ходов за 30 дней' : '30d model turns'],
                    [formatStatTokens(sum.totalOutputTokens || 0), isRu ? 'Вывод за 30 дней' : '30d output']
                ]);
            }
        } else {
            addSec(isRu ? 'Последний ответ' : 'Last reply');
            addGrid([
                [last.tokPerSec > 0 ? `${last.tokPerSec} tok/s` : '—', isRu ? 'Скорость вывода' : 'Throughput'],
                [last.durationSec > 0 ? `${last.durationSec}s` : '—', isRu ? 'Время ответа' : 'Response time'],
                [`${last.cacheHitPct}%`, isRu ? 'Попадание в кэш' : 'Cache hit rate'],
                [formatStatTokens(last.contextTokens), isRu ? 'Реальный контекст' : 'Real context']
            ]);

            if (Array.isArray(data.recentTps) && data.recentTps.length >= 2) {
                addSec(isRu ? 'График скорости (tok/s)' : 'Speed trend (tok/s)');
                const spark = document.createElement('div');
                spark.className = 'agy-st-spark';
                const maxV = Math.max(1, ...data.recentTps);
                for (let i = 0; i < data.recentTps.length; i++) {
                    const bar = document.createElement('div');
                    bar.className = 'agy-st-spark-bar';
                    const pct = Math.max(12, Math.round((data.recentTps[i] / maxV) * 100));
                    bar.style.height = `${pct}%`;
                    bar.title = `${data.recentTps[i]} tok/s`;
                    spark.appendChild(bar);
                }
                pop.appendChild(spark);
            }

            addSec(isRu ? 'За сессию' : 'Session total');
            addGrid([
                [`${sess.turns || 0}`, isRu ? 'Шагов модели' : 'Model turns'],
                [`${sess.toolCalls || 0}`, isRu ? 'Вызовов тулов' : 'Tool calls'],
                [`${sess.avgCacheHitPct || 0}%`, isRu ? 'Средний кэш' : 'Avg cache hit'],
                [formatStatTokens(sess.outputTokens || 0), isRu ? 'Сгенерировано' : 'Total output']
            ]);
        }

        const foot = document.createElement('div');
        foot.className = 'agy-st-foot';
        const info = document.createElement('span');
        const shortId = data.convId ? data.convId.slice(0, 8) : 'local';
        info.textContent = agySessionStatsState.activeTab === 'heatmap' ? 'read-only · 30d' : `read-only · #${shortId}`;
        const refBtn = document.createElement('button');
        refBtn.type = 'button';
        refBtn.className = 'agy-st-refresh';
        refBtn.textContent = isRu ? '↻ Обновить' : '↻ Refresh';
        refBtn.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            refreshSessionStats();
            if (agySessionStatsState.activeTab === 'heatmap') refreshActivityHeatmap();
        });
        foot.appendChild(info);
        foot.appendChild(refBtn);
        pop.appendChild(foot);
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
        if (agySessionStatsState.activeTab === 'heatmap') refreshActivityHeatmap();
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
    if (typeof document !== 'undefined') {
        const pill = document.getElementById('antigravity-ru-stats-pill');
        if (pill) pill.remove();
        const pop = document.getElementById('antigravity-ru-stats-pop');
        if (pop) pop.remove();
        const st = document.getElementById('antigravity-ru-stats-style');
        if (st) st.remove();
    }
    agySessionStatsState.pillEl = null;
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
    const dot = document.createElement('span');
    dot.className = 'agy-st-dot';
    dot.setAttribute('aria-hidden', 'true');
    const lbl = document.createElement('span');
    lbl.id = 'agy-ru-stats-text';
    pill.appendChild(dot);
    pill.appendChild(lbl);
    document.body.appendChild(pill);
    agySessionStatsState.pillEl = pill;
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
    }

    refreshSessionStats();
    agySessionStatsState.pollTimer = setInterval(() => {
        if (!agySessionStatsState.enabled || (typeof document !== 'undefined' && document.hidden)) return;
        refreshSessionStats();
    }, 4500);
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
        setTab: (t) => { agySessionStatsState.activeTab = t === 'heatmap' ? 'heatmap' : 'session'; renderSessionStatsUi(); },
        toggle: toggleSessionStatsPopover,
        render: renderSessionStatsUi
    };
}
