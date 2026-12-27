#!/usr/bin/env node
'use strict';

/**
 * Dictionary & regex linter/deduplicator for antigravity-ru.
 *
 * Usage:
 *   node lint-dict.cjs          Check for duplicate keys, cross-dict overlaps, empty values & duplicate regexes
 *   node lint-dict.cjs --fix    Remove duplicate keys, cross-dict overlaps & unreachable duplicate regex rules
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = __dirname;
const DICT_UI_PATH = path.join(ROOT, 'src', 'dict-ui.js');
const DICT_PLUGINS_PATH = path.join(ROOT, 'src', 'dict-plugins.js');
const REGEX_PATH = path.join(ROOT, 'src', 'regex-rules.js');
const LOCALES_DIR = path.join(ROOT, 'locales');
const PROTO_BAD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const ENTRY_RE = /^(\s*)"((?:[^"\\]|\\.)+)"\s*:\s*"((?:[^"\\]|\\.)*)"\s*(,?)\s*$/;
const PATTERN_RE = /^\s*pattern:\s*(\/.+\/[gimsuy]*)\s*,?\s*$/;

function normalizeDictKey(str) {
    return String(str || '').replace(/[\s\u00a0\u2007\u202f\r\n\t]+/g, ' ').trim().toLowerCase();
}

function parseDictEntries(filePath) {
    const lines = fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n').split('\n');
    const seen = new Map();
    const dupes = [];
    const emptyVals = [];
    const unnormalized = [];
    for (let i = 0; i < lines.length; i++) {
        const m = lines[i].match(ENTRY_RE);
        if (!m) continue;
        const key = JSON.parse('"' + m[2] + '"');
        const val = JSON.parse('"' + m[3] + '"');
        const normKey = normalizeDictKey(key);
        if (val.length === 0) emptyVals.push({ line: i + 1, key });
        if (key !== normKey) unnormalized.push({ line: i + 1, key, normKey, lineIdx: i });
        if (seen.has(key)) {
            dupes.push({ key, firstLine: seen.get(key) + 1, dupLine: i + 1, lineIdx: i });
        } else {
            seen.set(key, i);
        }
    }
    return { lines, seen, dupes, emptyVals, unnormalized };
}

function locateRegexRuleBounds(lines, patternLineIdx) {
    let start = patternLineIdx;
    while (start > 0 && !/^\s*\{\s*(?:pattern:|$)/.test(lines[start])) start--;
    let end = patternLineIdx;
    let depth = 0;
    for (let j = start; j < lines.length; j++) {
        const l = lines[j];
        if (j > start && /^\s*\},?\s*$/.test(l) && depth <= 1) {
            end = j;
            break;
        }
        for (let c = 0; c < l.length; c++) {
            if (l[c] === '{') depth++;
            else if (l[c] === '}') depth--;
        }
        if (depth === 0 && j >= patternLineIdx) {
            end = j;
            break;
        }
    }
    return { start, end };
}

function extractStaticNormalizedKey(patternLiteral) {
    const m = String(patternLiteral || '').match(/^\/(.+)\/[gimsuy]*$/);
    if (!m) return null;
    const src = m[1];
    if (!src.startsWith('^') || !src.endsWith('$')) return null;
    const body = src.slice(1, -1);
    const normalized = body.replace(/\\s\+/g, ' ').replace(/\\([./\-:,()[\]'"+*?])/g, '$1');
    if (/[\\^$.*+?()[\]{}|]/.test(normalized)) return null;
    return normalizeDictKey(normalized);
}

function findRegexDuplicates(filePath, dictKeySet) {
    const lines = fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n').split('\n');
    const seen = new Map();
    const dupes = [];
    const shadowedStatic = [];

    for (let i = 0; i < lines.length; i++) {
        const m = lines[i].match(PATTERN_RE);
        if (!m) continue;
        const pat = m[1];
        if (seen.has(pat)) {
            const { start, end } = locateRegexRuleBounds(lines, i);
            dupes.push({ pattern: pat, firstLine: seen.get(pat) + 1, dupLine: i + 1, start, end });
            continue;
        }
        seen.set(pat, i);
        if (dictKeySet) {
            const staticKey = extractStaticNormalizedKey(pat);
            if (staticKey && dictKeySet.has(staticKey)) {
                const { start, end } = locateRegexRuleBounds(lines, i);
                shadowedStatic.push({ pattern: pat, key: staticKey, line: i + 1, start, end });
            }
        }
    }
    return { lines, dupes, shadowedStatic };
}

function removeLinesCleanly(lines, removeIndices) {
    const filtered = lines.filter((_, idx) => !removeIndices.has(idx));
    // Ensure last property before `};` does not accidentally have trailing syntax issue
    // (JS allows trailing commas, so removing any entry line is valid JS.)
    return filtered.join('\n');
}

function run(fixMode = false) {
    const ui = parseDictEntries(DICT_UI_PATH);
    const pl = parseDictEntries(DICT_PLUGINS_PATH);
    const overlaps = [];
    for (const [key, lineIdx] of pl.seen.entries()) {
        if (ui.seen.has(key)) {
            overlaps.push({ key, uiLine: ui.seen.get(key) + 1, pluginsLine: lineIdx + 1, lineIdx });
        }
    }
    const allDictKeys = new Set([...ui.seen.keys(), ...pl.seen.keys()]);
    const rx = findRegexDuplicates(REGEX_PATH, allDictKeys);

    if (fixMode) {
        let changed = 0;

        if (ui.dupes.length > 0) {
            const rm = new Set(ui.dupes.map((d) => d.lineIdx));
            const next = removeLinesCleanly(ui.lines, rm);
            new vm.Script(next, { filename: 'dict-ui.js' });
            fs.writeFileSync(DICT_UI_PATH, next, 'utf8');
            console.log(`[lint-dict] Removed ${rm.size} duplicate key(s) from src/dict-ui.js`);
            changed += rm.size;
        }

        const plRm = new Set([
            ...pl.dupes.map((d) => d.lineIdx),
            ...overlaps.map((o) => o.lineIdx)
        ]);
        if (plRm.size > 0) {
            const next = removeLinesCleanly(pl.lines, plRm);
            new vm.Script(next, { filename: 'dict-plugins.js' });
            fs.writeFileSync(DICT_PLUGINS_PATH, next, 'utf8');
            console.log(`[lint-dict] Removed ${pl.dupes.length} duplicate(s) and ${overlaps.length} cross-dict overlap(s) from src/dict-plugins.js`);
            changed += plRm.size;
        }

        if (rx.dupes.length > 0 || rx.shadowedStatic.length > 0) {
            const rm = new Set();
            for (const d of rx.dupes) {
                for (let idx = d.start; idx <= d.end; idx++) rm.add(idx);
            }
            for (const s of rx.shadowedStatic) {
                for (let idx = s.start; idx <= s.end; idx++) rm.add(idx);
            }
            const next = removeLinesCleanly(rx.lines, rm);
            new vm.Script(next, { filename: 'regex-rules.js' });
            fs.writeFileSync(REGEX_PATH, next, 'utf8');
            console.log(`[lint-dict] Removed ${rx.dupes.length} duplicate and ${rx.shadowedStatic.length} dictionary-shadowed static regex rule(s) from src/regex-rules.js`);
            changed += rx.dupes.length + rx.shadowedStatic.length;
        }

        if (changed === 0) {
            console.log('[lint-dict] Already clean — nothing to fix.');
        }
        return run(false);
    }

    const errors = [];
    if (ui.dupes.length > 0) errors.push(`src/dict-ui.js has ${ui.dupes.length} duplicate key(s)`);
    if (pl.dupes.length > 0) errors.push(`src/dict-plugins.js has ${pl.dupes.length} duplicate key(s)`);
    if (overlaps.length > 0) errors.push(`dict-ui.js & dict-plugins.js share ${overlaps.length} overlapping key(s)`);
    if (ui.emptyVals.length > 0) errors.push(`src/dict-ui.js has ${ui.emptyVals.length} empty value(s)`);
    if (pl.emptyVals.length > 0) errors.push(`src/dict-plugins.js has ${pl.emptyVals.length} empty value(s)`);
    if (ui.unnormalized.length > 0) errors.push(`src/dict-ui.js has ${ui.unnormalized.length} unnormalized key(s) (e.g. line ${ui.unnormalized[0].line})`);
    if (pl.unnormalized.length > 0) errors.push(`src/dict-plugins.js has ${pl.unnormalized.length} unnormalized key(s) (e.g. line ${pl.unnormalized[0].line})`);
    if (rx.dupes.length > 0) errors.push(`src/regex-rules.js has ${rx.dupes.length} duplicate pattern(s)`);
    if (rx.shadowedStatic.length > 0) errors.push(`src/regex-rules.js has ${rx.shadowedStatic.length} static rule(s) shadowed by dictionary (e.g. line ${rx.shadowedStatic[0].line})`);

    const localeStats = Object.create(null);
    let localeCount = 0;
    let localeTotalKeys = 0;
    if (fs.existsSync(LOCALES_DIR)) {
        const files = fs.readdirSync(LOCALES_DIR).filter((f) => f.endsWith('.json')).sort();
        for (const f of files) {
            const fp = path.join(LOCALES_DIR, f);
            try {
                const raw = JSON.parse(fs.readFileSync(fp, 'utf8'));
                if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
                    errors.push(`locales/${f} must be a JSON object`);
                    continue;
                }
                const entries = Object.entries(raw);
                if (entries.length === 0) {
                    errors.push(`locales/${f} is empty`);
                    continue;
                }
                for (const [k, v] of entries) {
                    if (PROTO_BAD_KEYS.has(k)) {
                        errors.push(`locales/${f} contains forbidden prototype key "${k}"`);
                        break;
                    }
                    if (typeof v !== 'string' || v.length === 0) {
                        errors.push(`locales/${f} has empty/non-string value for "${k}"`);
                        break;
                    }
                    if (k !== normalizeDictKey(k)) {
                        errors.push(`locales/${f} has unnormalized key "${k}"`);
                        break;
                    }
                }
                localeCount++;
                localeTotalKeys += entries.length;
                localeStats[f.replace(/\.json$/, '')] = entries.length;
            } catch (e) {
                errors.push(`locales/${f} failed to parse: ${e.message}`);
            }
        }
    }

    if (errors.length > 0) {
        for (const e of errors) console.error(`[lint-dict] FAIL: ${e}`);
        return { ok: false, errors, stats: { ui: ui.seen.size, plugins: pl.seen.size, localeCount, localeTotalKeys, localeStats } };
    }

    console.log(`[lint-dict] OK — dict-ui: ${ui.seen.size} keys, dict-plugins: ${pl.seen.size} keys, ${localeCount} extra locale packs (${localeTotalKeys} keys), 0 duplicates, 0 overlaps, 0 duplicate regexes.`);
    return { ok: true, errors: [], stats: { ui: ui.seen.size, plugins: pl.seen.size, localeCount, localeTotalKeys, localeStats } };
}

if (require.main === module) {
    const fix = process.argv.includes('--fix');
    const res = run(fix);
    if (!res.ok) process.exit(1);
}

module.exports = { run };
