// Inline Live Code Preview for chat code blocks: SVG / HTML (strict sandbox CSP), JSON Tree, Sortable CSV
// 100% local, zero network, zero script execution inside previews, zero innerHTML in host DOM.

const agyPreviewState = {
    enabled: false,
    observer: null,
    scanTimer: 0
};

function parseCsvLine(line, delim) {
    const out = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
            if (inQuotes && line[i + 1] === '"') {
                cur += '"';
                i++;
            } else {
                inQuotes = !inQuotes;
            }
        } else if (ch === delim && !inQuotes) {
            out.push(cur.trim());
            cur = '';
        } else {
            cur += ch;
        }
    }
    out.push(cur.trim());
    return out;
}

function parseCsvMatrix(raw) {
    const lines = String(raw || '').replace(/\r\n/g, '\n').split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length < 3 || lines.length > 250) return null;
    const sample = lines[0];
    if (/[{}();=]/.test(sample) && !sample.includes('"')) return null;
    const commas = (sample.match(/,/g) || []).length;
    const semis = (sample.match(/;/g) || []).length;
    const delim = semis > commas ? ';' : ',';
    if ((delim === ',' ? commas : semis) < 1) return null;
    const headers = parseCsvLine(lines[0], delim);
    if (headers.length < 2 || headers.length > 16) return null;
    const rows = [];
    for (let i = 1; i < lines.length; i++) {
        const cols = parseCsvLine(lines[i], delim);
        if (cols.length !== headers.length) return null;
        rows.push(cols);
    }
    return { headers, rows };
}

function detectPreviewableKind(rawCode, langHint) {
    const text = String(rawCode || '').trim();
    if (!text || text.length < 14 || text.length > 120000) return null;
    const hint = String(langHint || '').toLowerCase();

    if (/^<svg[\s>]/i.test(text) && /<\/svg>\s*$/i.test(text)) {
        return 'svg';
    }
    if (
        hint.includes('html') ||
        /^<!doctype\s+html/i.test(text) ||
        (/^<html[\s>]/i.test(text) && /<\/html>\s*$/i.test(text)) ||
        (/^<(?:div|section|main|header|article|table|form|style)\b/i.test(text) && /<\/(?:div|section|main|header|article|table|form|style)>\s*$/i.test(text))
    ) {
        return 'html';
    }
    if ((text[0] === '{' && text[text.length - 1] === '}') || (text[0] === '[' && text[text.length - 1] === ']')) {
        try {
            const parsed = JSON.parse(text);
            if (parsed && typeof parsed === 'object') {
                const count = Array.isArray(parsed) ? parsed.length : Object.keys(parsed).length;
                if (count >= 2) return 'json';
            }
        } catch {}
    }
    if (hint.includes('csv') || parseCsvMatrix(text)) {
        if (parseCsvMatrix(text)) return 'csv';
    }
    return null;
}

function buildCodePreviewCss() {
    return `
.agy-ru-preview-trigger {
    position: absolute;
    top: 6px;
    right: 72px;
    z-index: 4;
    border: 1px solid rgba(var(--agy-accent-rgb, 138, 180, 248), 0.42);
    background: rgba(16, 20, 30, 0.86);
    color: #dbeafe;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    font-size: 11px;
    font-weight: 600;
    padding: 2px 8px;
    border-radius: 6px;
    cursor: pointer;
    backdrop-filter: blur(8px);
    transition: background 0.14s ease, border-color 0.14s ease;
}
pre[data-agy-ru-code-foldable="1"] > .agy-ru-preview-trigger {
    top: 34px;
    right: 8px;
}
.agy-ru-preview-trigger:hover,
.agy-ru-preview-trigger[aria-expanded="true"] {
    background: rgba(var(--agy-accent-rgb, 138, 180, 248), 0.28);
    border-color: var(--agy-accent, #8ab4f8);
    color: #fff;
}
.agy-ru-preview-card {
    margin: 6px 0 10px;
    border-radius: 12px;
    border: 1px solid rgba(var(--agy-accent-rgb, 138, 180, 248), 0.34);
    background: var(--agy-panel-bg, rgba(14, 17, 26, 0.94));
    color: var(--agy-text, #e2e8f0);
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    overflow: hidden;
    box-shadow: 0 12px 30px rgba(0, 0, 0, 0.32);
}
.agy-ru-preview-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 6px 10px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    font-size: 11px;
    font-weight: 600;
}
.agy-ru-preview-head-actions {
    display: inline-flex;
    align-items: center;
    gap: 6px;
}
.agy-ru-preview-btn {
    border: 1px solid rgba(255, 255, 255, 0.15);
    background: rgba(255, 255, 255, 0.06);
    color: inherit;
    font-size: 10.5px;
    font-weight: 600;
    padding: 2px 7px;
    border-radius: 6px;
    cursor: pointer;
}
.agy-ru-preview-btn:hover {
    border-color: var(--agy-accent, #8ab4f8);
}
.agy-ru-preview-frame {
    display: block;
    width: 100%;
    height: 220px;
    border: none;
    background: #ffffff;
}
.agy-ru-preview-card[data-preview-kind="svg"] .agy-ru-preview-frame {
    height: 150px;
}
.agy-ru-preview-card[data-canvas="dark"] .agy-ru-preview-frame {
    background: #0d1117;
}
.agy-ru-preview-tree {
    padding: 8px 11px;
    max-height: 300px;
    overflow: auto;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 11.5px;
    line-height: 1.5;
}
.agy-ru-jt-row {
    padding-left: 14px;
}
.agy-ru-jt-toggle {
    border: none;
    background: transparent;
    color: inherit;
    font-family: inherit;
    font-size: inherit;
    cursor: pointer;
    padding: 0 4px 0 0;
    text-align: left;
}
.agy-ru-jt-key { color: #93c5fd; font-weight: 600; }
.agy-ru-jt-str { color: #86efac; }
.agy-ru-jt-num { color: #fcd34d; }
.agy-ru-jt-bool { color: #f472b6; }
.agy-ru-jt-meta { color: #94a3b8; font-size: 10.5px; }
[data-agy-color-scheme="light"] .agy-ru-jt-key { color: #1d4ed8; }
[data-agy-color-scheme="light"] .agy-ru-jt-str { color: #15803d; }
[data-agy-color-scheme="light"] .agy-ru-jt-num { color: #b45309; }
[data-agy-color-scheme="light"] .agy-ru-jt-bool { color: #be185d; }
[data-agy-color-scheme="light"] .agy-ru-preview-head { border-bottom-color: rgba(15, 23, 42, 0.10); }
[data-agy-color-scheme="light"] .agy-ru-preview-btn { border-color: rgba(15, 23, 42, 0.16); background: rgba(15, 23, 42, 0.05); }
.agy-ru-preview-table-wrap {
    max-height: 300px;
    overflow: auto;
}
.agy-ru-preview-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 11.5px;
}
.agy-ru-preview-table th,
.agy-ru-preview-table td {
    padding: 5px 9px;
    border-bottom: 1px solid rgba(148, 163, 184, 0.16);
    text-align: left;
    white-space: nowrap;
}
.agy-ru-preview-table th {
    position: sticky;
    top: 0;
    background: rgba(30, 41, 59, 0.92);
    color: #f8fafc;
    font-weight: 600;
    cursor: pointer;
    user-select: none;
}
[data-agy-color-scheme="light"] .agy-ru-preview-table th {
    background: #e2e8f0;
    color: #0f172a;
}
@media (forced-colors: active) {
    .agy-ru-preview-card,
    .agy-ru-preview-trigger {
        border: 1px solid CanvasText;
    }
}
`;
}

function buildSandboxedSrcdoc(kind, rawCode, darkCanvas) {
    const bg = darkCanvas ? '#0d1117' : '#ffffff';
    const fg = darkCanvas ? '#e6edf3' : '#111827';
    const csp = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; media-src data:; connect-src 'none'; form-action 'none';">`;
    const baseStyle = `<style>html,body{margin:0;padding:12px;background:${bg};color:${fg};font-family:system-ui,-apple-system,sans-serif;box-sizing:border-box;}svg{max-width:100%;height:auto;display:block;margin:0 auto;}</style>`;
    if (kind === 'svg') {
        return `<!doctype html><html><head><meta charset="utf-8">${csp}${baseStyle}</head><body>${rawCode}</body></html>`;
    }
    const stripped = String(rawCode || '').replace(/^\s*<!doctype[^>]*>/i, '');
    if (/<(?:html|head|body)[\s>]/i.test(stripped)) {
        // Prepend CSP unconditionally before any user markup/comments so <!--<head>--> can never swallow CSP
        return `<!doctype html><head><meta charset="utf-8">${csp}</head>${stripped}`;
    }
    return `<!doctype html><html><head><meta charset="utf-8">${csp}${baseStyle}</head><body>${rawCode}</body></html>`;
}

function renderJsonTreeNode(key, val, depth) {
    const row = document.createElement('div');
    row.className = 'agy-ru-jt-row';
    const isObj = val !== null && typeof val === 'object';
    if (!isObj) {
        if (key !== null) {
            const kEl = document.createElement('span');
            kEl.className = 'agy-ru-jt-key';
            kEl.textContent = JSON.stringify(key) + ': ';
            row.appendChild(kEl);
        }
        const vEl = document.createElement('span');
        if (typeof val === 'string') {
            vEl.className = 'agy-ru-jt-str';
            vEl.textContent = JSON.stringify(val.length > 140 ? val.slice(0, 139) + '…' : val);
        } else if (typeof val === 'number') {
            vEl.className = 'agy-ru-jt-num';
            vEl.textContent = String(val);
        } else {
            vEl.className = 'agy-ru-jt-bool';
            vEl.textContent = String(val);
        }
        row.appendChild(vEl);
        return row;
    }

    const isArr = Array.isArray(val);
    const entries = isArr ? val.map((v, i) => [String(i), v]) : Object.entries(val);
    let expanded = depth < 2 && entries.length <= 24;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'agy-ru-jt-toggle';
    const arrow = document.createElement('span');
    arrow.textContent = expanded ? '▾ ' : '▸ ';
    btn.appendChild(arrow);
    if (key !== null) {
        const kEl = document.createElement('span');
        kEl.className = 'agy-ru-jt-key';
        kEl.textContent = JSON.stringify(key) + ': ';
        btn.appendChild(kEl);
    }
    const meta = document.createElement('span');
    meta.className = 'agy-ru-jt-meta';
    meta.textContent = isArr ? `[${entries.length}]` : `{${entries.length}}`;
    btn.appendChild(meta);
    row.appendChild(btn);

    const childrenBox = document.createElement('div');
    childrenBox.hidden = !expanded;
    if (!expanded) childrenBox.setAttribute('hidden', '');
    let built = false;
    const ensureBuilt = () => {
        if (built) return;
        built = true;
        const limit = Math.min(entries.length, 100);
        for (let i = 0; i < limit; i++) {
            childrenBox.appendChild(renderJsonTreeNode(isArr ? i : entries[i][0], entries[i][1], depth + 1));
        }
        if (entries.length > limit) {
            const more = document.createElement('div');
            more.className = 'agy-ru-jt-row agy-ru-jt-meta';
            more.textContent = `… +${entries.length - limit}`;
            childrenBox.appendChild(more);
        }
    };
    if (expanded) ensureBuilt();
    btn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        expanded = !expanded;
        arrow.textContent = expanded ? '▾ ' : '▸ ';
        if (expanded) {
            ensureBuilt();
            childrenBox.hidden = false;
            childrenBox.removeAttribute('hidden');
        } else {
            childrenBox.hidden = true;
            childrenBox.setAttribute('hidden', '');
        }
    });
    row.appendChild(childrenBox);
    return row;
}

function renderCsvTable(matrix) {
    const wrap = document.createElement('div');
    wrap.className = 'agy-ru-preview-table-wrap';
    const table = document.createElement('table');
    table.className = 'agy-ru-preview-table';

    let sortCol = -1;
    let sortDir = 1;
    const rows = matrix.rows.slice();

    const thead = document.createElement('thead');
    const htr = document.createElement('tr');
    const tbody = document.createElement('tbody');

    const renderBody = () => {
        while (tbody.firstChild) {
            if (typeof tbody.removeChild === 'function') tbody.removeChild(tbody.firstChild);
            else break;
        }
        const cap = Math.min(rows.length, 200);
        for (let r = 0; r < cap; r++) {
            const tr = document.createElement('tr');
            for (let c = 0; c < rows[r].length; c++) {
                const td = document.createElement('td');
                td.textContent = rows[r][c];
                tr.appendChild(td);
            }
            tbody.appendChild(tr);
        }
    };

    const thEls = [];
    for (let c = 0; c < matrix.headers.length; c++) {
        const th = document.createElement('th');
        th.textContent = matrix.headers[c];
        th.setAttribute('data-col', String(c));
        th.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            if (sortCol === c) sortDir = -sortDir;
            else { sortCol = c; sortDir = 1; }
            rows.sort((a, b) => {
                const va = a[c] || '';
                const vb = b[c] || '';
                const na = Number(va);
                const nb = Number(vb);
                if (va !== '' && vb !== '' && Number.isFinite(na) && Number.isFinite(nb)) {
                    return (na - nb) * sortDir;
                }
                return va.localeCompare(vb) * sortDir;
            });
            for (let k = 0; k < thEls.length; k++) {
                thEls[k].textContent = matrix.headers[k] + (k === sortCol ? (sortDir > 0 ? ' ▲' : ' ▼') : '');
            }
            renderBody();
        });
        thEls.push(th);
        htr.appendChild(th);
    }
    thead.appendChild(htr);
    table.appendChild(thead);
    table.appendChild(tbody);
    renderBody();
    wrap.appendChild(table);
    return wrap;
}

function extractPreviewCodeText(el) {
    if (!el) return '';
    const kids = el.childNodes;
    if (!kids || !kids.length) return String(el.textContent || '');
    const out = [];
    const walk = (n) => {
        if (!n) return;
        if (n.nodeType === 3) {
            out.push(n.nodeValue || '');
            return;
        }
        if (n.nodeType !== 1) return;
        const cls = String(n.className || '');
        if (cls.includes('agy-ru-preview-trigger') || cls.includes('agy-ru-code-fold-bar') || cls.includes('agy-ru-shield-bar')) {
            return;
        }
        const sub = n.childNodes || [];
        if (!sub.length && typeof n.textContent === 'string') {
            out.push(n.textContent);
            return;
        }
        for (let i = 0; i < sub.length; i++) walk(sub[i]);
    };
    walk(el);
    return out.join('');
}

function toggleCodeBlockPreview(preEl, kind, btnEl) {
    if (!preEl || !preEl.parentElement) return null;
    const existing = preEl.nextElementSibling && preEl.nextElementSibling.className === 'agy-ru-preview-card'
        ? preEl.nextElementSibling
        : null;
    if (existing) {
        existing.remove();
        if (btnEl) btnEl.setAttribute('aria-expanded', 'false');
        return null;
    }

    const codeEl = (preEl.querySelector && preEl.querySelector('code')) || preEl;
    const rawCode = extractPreviewCodeText(codeEl).trim();
    const isRu = typeof isRussianMode === 'function' ? isRussianMode() : (typeof isEnglishMode === 'function' ? !isEnglishMode() : true);

    const isLightTheme = typeof document !== 'undefined' && document.documentElement &&
        typeof document.documentElement.getAttribute === 'function' &&
        document.documentElement.getAttribute('data-agy-color-scheme') === 'light';
    const initialDark = !isLightTheme;

    const card = document.createElement('div');
    card.className = 'agy-ru-preview-card';
    card.setAttribute('data-agy-no-translate', '1');
    card.setAttribute('data-preview-kind', kind);
    card.setAttribute('data-canvas', initialDark ? 'dark' : 'light');

    const head = document.createElement('div');
    head.className = 'agy-ru-preview-head';
    const title = document.createElement('span');
    title.textContent = isRu
        ? `👁 Живое превью · ${kind.toUpperCase()} (sandbox)`
        : `👁 Live Preview · ${kind.toUpperCase()} (sandbox)`;
    const actions = document.createElement('div');
    actions.className = 'agy-ru-preview-head-actions';

    let iframeEl = null;
    if (kind === 'svg' || kind === 'html') {
        const bgToggle = document.createElement('button');
        bgToggle.type = 'button';
        bgToggle.className = 'agy-ru-preview-btn';
        bgToggle.textContent = isRu ? '◐ Фон' : '◐ Canvas';
        bgToggle.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            const dark = card.getAttribute('data-canvas') !== 'dark';
            card.setAttribute('data-canvas', dark ? 'dark' : 'light');
            if (iframeEl) iframeEl.setAttribute('srcdoc', buildSandboxedSrcdoc(kind, rawCode, dark));
        });
        actions.appendChild(bgToggle);
    }

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'agy-ru-preview-btn';
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        card.remove();
        if (btnEl) btnEl.setAttribute('aria-expanded', 'false');
    });
    actions.appendChild(closeBtn);
    head.appendChild(title);
    head.appendChild(actions);
    card.appendChild(head);

    if (kind === 'svg' || kind === 'html') {
        iframeEl = document.createElement('iframe');
        iframeEl.className = 'agy-ru-preview-frame';
        iframeEl.setAttribute('sandbox', '');
        iframeEl.setAttribute('referrerpolicy', 'no-referrer');
        iframeEl.setAttribute('srcdoc', buildSandboxedSrcdoc(kind, rawCode, initialDark));
        card.appendChild(iframeEl);
    } else if (kind === 'json') {
        try {
            const parsed = JSON.parse(rawCode);
            const tree = document.createElement('div');
            tree.className = 'agy-ru-preview-tree';
            tree.appendChild(renderJsonTreeNode(null, parsed, 0));
            card.appendChild(tree);
        } catch {}
    } else if (kind === 'csv') {
        const matrix = parseCsvMatrix(rawCode);
        if (matrix) card.appendChild(renderCsvTable(matrix));
    }

    if (preEl.nextSibling && typeof preEl.parentElement.insertBefore === 'function') {
        preEl.parentElement.insertBefore(card, preEl.nextSibling);
    } else {
        preEl.parentElement.appendChild(card);
    }
    if (btnEl) btnEl.setAttribute('aria-expanded', 'true');
    return card;
}

function clearCodePreviewControls() {
    if (typeof document === 'undefined' || !document.querySelectorAll) return;
    const btns = document.querySelectorAll('.agy-ru-preview-trigger, .agy-ru-preview-card');
    for (let i = 0; i < btns.length; i++) {
        if (btns[i] && typeof btns[i].remove === 'function') btns[i].remove();
    }
    const pres = document.querySelectorAll('[data-agy-ru-previewable]');
    for (let i = 0; i < pres.length; i++) {
        const pre = pres[i];
        pre.removeAttribute('data-agy-ru-previewable');
        if (pre.getAttribute && pre.getAttribute('data-agy-ru-preview-pos') === '1') {
            pre.removeAttribute('data-agy-ru-preview-pos');
            if (pre.style && pre.style.position === 'relative') pre.style.position = '';
        }
    }
}

function scanPreviewableCodeBlocks() {
    if (!agyPreviewState.enabled || typeof document === 'undefined' || !document.querySelectorAll) return;
    const pres = document.querySelectorAll('pre');
    const isRu = typeof isRussianMode === 'function' ? isRussianMode() : (typeof isEnglishMode === 'function' ? !isEnglishMode() : true);
    for (let i = 0; i < pres.length; i++) {
        const pre = pres[i];
        if (!pre || pre.nodeType !== 1) continue;
        if (pre.closest && pre.closest('#antigravity-ru-panel, .monaco-editor, .xterm, .terminal-container, [role="dialog"]')) {
            continue;
        }
        const codeEl = (pre.querySelector && pre.querySelector('code')) || pre;
        const rawCodeText = extractPreviewCodeText(codeEl);
        const kind = detectPreviewableKind(rawCodeText, codeEl.className || pre.className || '');
        const existingBtn = pre.querySelector && pre.querySelector('.agy-ru-preview-trigger');
        if (!kind) {
            if (existingBtn && typeof existingBtn.remove === 'function') existingBtn.remove();
            if (pre.nextElementSibling && pre.nextElementSibling.className === 'agy-ru-preview-card' && typeof pre.nextElementSibling.remove === 'function') {
                pre.nextElementSibling.remove();
            }
            if (pre.hasAttribute && pre.hasAttribute('data-agy-ru-previewable')) {
                pre.removeAttribute('data-agy-ru-previewable');
            }
            continue;
        }

        pre.setAttribute('data-agy-ru-previewable', kind);
        if (existingBtn) {
            existingBtn.textContent = isRu ? `👁 Превью (${kind.toUpperCase()})` : `👁 Preview (${kind.toUpperCase()})`;
            continue;
        }

        if (pre.style && !pre.style.position) {
            pre.style.position = 'relative';
            pre.setAttribute('data-agy-ru-preview-pos', '1');
        }

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'agy-ru-preview-trigger';
        btn.setAttribute('data-agy-no-translate', '1');
        btn.setAttribute('aria-expanded', 'false');
        btn.textContent = isRu ? `👁 Превью (${kind.toUpperCase()})` : `👁 Preview (${kind.toUpperCase()})`;
        btn.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            const liveKind = (pre.getAttribute && pre.getAttribute('data-agy-ru-previewable')) || kind;
            toggleCodeBlockPreview(pre, liveKind, btn);
        });
        pre.appendChild(btn);
    }
}

function scheduleCodePreviewScan() {
    if (!agyPreviewState.enabled) return;
    if (agyPreviewState.scanTimer) clearTimeout(agyPreviewState.scanTimer);
    agyPreviewState.scanTimer = setTimeout(() => {
        agyPreviewState.scanTimer = 0;
        scanPreviewableCodeBlocks();
    }, 220);
    if (agyPreviewState.scanTimer && typeof agyPreviewState.scanTimer.unref === 'function') {
        agyPreviewState.scanTimer.unref();
    }
}

function syncCodePreviewState(enabled) {
    agyPreviewState.enabled = Boolean(enabled);
    if (typeof document === 'undefined' || !document.body) return;

    if (!agyPreviewState.enabled) {
        if (agyPreviewState.observer) {
            try { agyPreviewState.observer.disconnect(); } catch {}
            agyPreviewState.observer = null;
        }
        if (agyPreviewState.scanTimer) {
            clearTimeout(agyPreviewState.scanTimer);
            agyPreviewState.scanTimer = 0;
        }
        clearCodePreviewControls();
        const st = document.getElementById('antigravity-ru-preview-style');
        if (st && typeof st.remove === 'function') st.remove();
        return;
    }

    if (!document.getElementById('antigravity-ru-preview-style')) {
        const st = document.createElement('style');
        st.id = 'antigravity-ru-preview-style';
        st.textContent = buildCodePreviewCss();
        (document.head || document.documentElement).appendChild(st);
    }

    if (!agyPreviewState.observer && typeof MutationObserver !== 'undefined') {
        agyPreviewState.observer = new MutationObserver((muts) => {
            for (let i = 0; i < muts.length; i++) {
                if (muts[i].addedNodes && muts[i].addedNodes.length > 0) {
                    scheduleCodePreviewScan();
                    return;
                }
            }
        });
        try { agyPreviewState.observer.observe(document.body, { childList: true, subtree: true }); } catch {}
    }

    scanPreviewableCodeBlocks();
}

function mountCodePreview() {
    const cfg = typeof getAgySettings === 'function' ? getAgySettings() : {};
    syncCodePreviewState(cfg.codePreview !== false);
}

if (typeof window !== 'undefined') {
    window.__antigravity_ru_preview = {
        detect: detectPreviewableKind,
        parseCsv: parseCsvMatrix,
        scan: scanPreviewableCodeBlocks,
        toggle: toggleCodeBlockPreview
    };
}
