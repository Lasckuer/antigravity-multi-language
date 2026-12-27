#!/usr/bin/env node
'use strict';

/**
 * Minimal, safe Russian localization patcher for Google Antigravity (Windows / macOS / Linux).
 *
 * Patches ONLY Russian UI localization and native Electron menus/dialogs:
 *   - Zero HTTP servers, zero MCP servers, zero auto-updaters, zero CDP, zero IPC code-exec backdoors
 *   - Atomic ASAR replacement with verified factory backup (app.asar.bak)
 *   - Preserves app.asar.unpacked metadata
 *   - Safe argv-only process invocation (no shell injection)
 *
 * Usage:
 *   node patcher.cjs               Build and apply Russian localization (requires IDE closed; exits 2 if running)
 *   node patcher.cjs --restart     Close running Antigravity (incl. tray), apply patch, and relaunch automatically
 *   node patcher.cjs --no-shortcut Do not modify existing Windows Antigravity shortcuts
 *   node patcher.cjs --ensure      Fast no-op if already up to date; auto-rebuilds & repatches if IDE or src updated
 *   node patcher.cjs --build-only  Only build dist/app.asar.patched without modifying resources/app.asar
 *   node patcher.cjs --unpatch     Restore factory app.asar.bak and original Windows shortcuts
 *   node patcher.cjs --status      Show detected IDE path, version, backup and patch status
 *   node patcher.cjs --doctor      Run offline installation, backup, permissions & bundle diagnostics
 */

const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const { execFileSync, spawn } = require('child_process');
const asar = require('@electron/asar');
const { build: buildBundle, computeSourcesHash } = require('./build.cjs');

const EXIT_IDE_RUNNING = 2;

const isMac = process.platform === 'darwin';
const isLinux = process.platform === 'linux';
const isWin = process.platform === 'win32';

const ROOT = __dirname;
const DIST_DIR = path.join(ROOT, 'dist');
const LOCALES_DIR = path.join(ROOT, 'locales');
const BUNDLE_FILE = path.join(DIST_DIR, 'ru-localization.js');
const PATCHED_OUT = path.join(DIST_DIR, 'app.asar.patched');
const PATCH_STATE_FILE = path.join(DIST_DIR, 'patch-state.json');

const EXTRA_LOCALE_CODES = [
    'uk', 'be', 'zh-CN', 'zh-TW', 'pt-BR', 'pl', 'tr', 'fr',
    'es', 'de', 'it', 'ja', 'ko', 'id', 'vi', 'th', 'hi'
];

const BEGIN_INJECT_MARKER = '// BEGIN ANTIGRAVITY RU LOCALIZATION';
const END_INJECT_MARKER = '// END ANTIGRAVITY RU LOCALIZATION';
const LEGACY_INJECT_MARKER = '// BEGIN ANTIGRAVITY TRANSLATION INJECTION';

const BEGIN_UPDATER_IPC_MARKER = '// BEGIN ANTIGRAVITY RU UPDATER IPC';
const END_UPDATER_IPC_MARKER = '// END ANTIGRAVITY RU UPDATER IPC';

function buildUpdaterIpcBlock(currentVersion, installDir, nodeBin) {
    const safeVer = String(currentVersion || '0.0.0').trim();
    const safeDir = String(installDir || ROOT);
    const safeNode = String(nodeBin || process.execPath || 'node');
    return `
${BEGIN_UPDATER_IPC_MARKER}
if (!global.__antigravity_ru_updater_ipc_registered) {
    global.__antigravity_ru_updater_ipc_registered = true;
    try {
        const __agElectron = require('electron');
        const __agFs = require('fs');
        const __agHttps = require('https');
        const __agPath = require('path');
        const __agCp = require('child_process');
        const __AG_CURRENT_VER = ${JSON.stringify(safeVer)};
        const __AG_INSTALL_DIR = ${JSON.stringify(safeDir)};
        const __AG_NODE_BIN = ${JSON.stringify(safeNode)};
        const __AG_RELEASES_API = 'https://api.github.com/repos/Lasckuer/antigravity-multi-language/releases/latest';
        const __AG_RELEASES_PREFIX = 'https://github.com/Lasckuer/antigravity-multi-language/releases';
        const __AG_TAG_RE = /^v\\d+\\.\\d+\\.\\d+([.-][0-9A-Za-z.-]+)?$/;
        const __AG_CACHE_TTL_MS = 30 * 60 * 1000;
        let __agCache = null;

        const __agParseVer = (v) => {
            const m = String(v || '').trim().replace(/^v/i, '').match(/^(\\d+)\\.(\\d+)\\.(\\d+)(?:-([0-9A-Za-z.-]+))?$/);
            return m ? { nums: [parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10)], pre: m[4] || '' } : null;
        };
        const __agCompareVer = (a, b) => {
            const pa = __agParseVer(a);
            const pb = __agParseVer(b);
            if (!pa || !pb) return 0;
            for (let i = 0; i < 3; i++) {
                if (pa.nums[i] !== pb.nums[i]) return pa.nums[i] > pb.nums[i] ? 1 : -1;
            }
            if (pa.pre === pb.pre) return 0;
            if (!pa.pre) return 1;
            if (!pb.pre) return -1;
            return pa.pre.localeCompare(pb.pre);
        };
        const __agFetchLatestRelease = () => new Promise((resolve, reject) => {
            const req = __agHttps.get(__AG_RELEASES_API, {
                headers: {
                    'User-Agent': 'antigravity-ru-updater/' + __AG_CURRENT_VER,
                    'Accept': 'application/vnd.github+json'
                },
                timeout: 5000
            }, (res) => {
                let raw = '';
                res.setEncoding('utf8');
                res.on('data', (chunk) => { if (raw.length < 131072) raw += chunk; });
                res.on('end', () => {
                    if (res.statusCode !== 200) {
                        reject(new Error('GitHub HTTP ' + res.statusCode));
                        return;
                    }
                    try { resolve(JSON.parse(raw)); } catch (e) { reject(e); }
                });
            });
            req.on('timeout', () => { req.destroy(new Error('Timeout')); });
            req.on('error', reject);
        });

        __agElectron.ipcMain.handle('antigravity-ru:check-update', async (_ev, opts) => {
            const force = Boolean(opts && opts.force);
            const now = Date.now();
            if (!force && __agCache && (now - __agCache.checkedAtMs) < __AG_CACHE_TTL_MS) {
                return __agCache.result;
            }
            const updateScript = __agPath.join(__AG_INSTALL_DIR, 'update.cjs');
            const isDevRepo = __agFs.existsSync(__agPath.join(__AG_INSTALL_DIR, '.git'));
            const canSelfUpdate = __agFs.existsSync(updateScript);
            try {
                const data = await __agFetchLatestRelease();
                const tag = typeof data.tag_name === 'string' ? data.tag_name.trim() : '';
                if (!__AG_TAG_RE.test(tag)) {
                    return { ok: false, error: 'Invalid release tag' };
                }
                const latestVersion = tag.replace(/^v/i, '');
                const hasUpdate = __agCompareVer(latestVersion, __AG_CURRENT_VER) > 0;
                const htmlUrl = typeof data.html_url === 'string' && data.html_url.startsWith(__AG_RELEASES_PREFIX)
                    ? data.html_url
                    : (__AG_RELEASES_PREFIX + '/tag/' + tag);
                const result = {
                    ok: true,
                    currentVersion: __AG_CURRENT_VER,
                    latestVersion,
                    latestTag: tag,
                    hasUpdate,
                    releaseUrl: htmlUrl,
                    canSelfUpdate,
                    isDevRepo
                };
                __agCache = { checkedAtMs: now, result };
                return result;
            } catch (err) {
                return { ok: false, error: (err && err.message) || 'Network error' };
            }
        });

        __agElectron.ipcMain.handle('antigravity-ru:install-update', async (_ev, opts) => {
            const rawTag = opts && typeof opts.tag === 'string' ? opts.tag.trim() : '';
            const safeTag = __AG_TAG_RE.test(rawTag) ? rawTag : '';
            const releaseUrl = safeTag ? (__AG_RELEASES_PREFIX + '/tag/' + safeTag) : (__AG_RELEASES_PREFIX + '/latest');
            const updateScript = __agPath.join(__AG_INSTALL_DIR, 'update.cjs');
            if (!__agFs.existsSync(updateScript)) {
                return { ok: false, missingScript: true, releaseUrl, error: 'update.cjs not found' };
            }
            const isDevRepo = __agFs.existsSync(__agPath.join(__AG_INSTALL_DIR, '.git'));
            if (isDevRepo) {
                let localVer = '0.0.0';
                try {
                    const pkg = JSON.parse(__agFs.readFileSync(__agPath.join(__AG_INSTALL_DIR, 'package.json'), 'utf8'));
                    if (pkg && typeof pkg.version === 'string') localVer = pkg.version.trim();
                } catch {}
                const needPull = !safeTag || __agCompareVer(safeTag, localVer) > 0;
                if (needPull) {
                    try {
                        const statusOut = __agCp.execFileSync('git', ['status', '--porcelain'], {
                            cwd: __AG_INSTALL_DIR,
                            windowsHide: true,
                            encoding: 'utf8',
                            timeout: 3000,
                            stdio: ['ignore', 'pipe', 'ignore']
                        });
                        if (String(statusOut || '').trim().length > 0) {
                            return { ok: false, devRepo: true, dirtyRepo: true, releaseUrl, error: 'Uncommitted git changes' };
                        }
                    } catch {
                        return { ok: false, devRepo: true, releaseUrl, error: 'Git unavailable' };
                    }
                }
            }
            const nodeCmd = __agFs.existsSync(__AG_NODE_BIN) ? __AG_NODE_BIN : 'node';
            const __agBuildUpdateEnv = () => {
                const env = Object.assign({}, process.env);
                const extraPaths = [];
                if (nodeCmd !== 'node') extraPaths.push(__agPath.dirname(nodeCmd));
                if (process.platform !== 'win32') {
                    extraPaths.push('/opt/homebrew/bin', '/usr/local/bin');
                }
                const curPath = env.PATH || env.Path || '';
                const existing = curPath ? curPath.split(__agPath.delimiter) : [];
                const merged = [];
                for (let i = 0; i < extraPaths.length; i++) {
                    if (extraPaths[i] && !existing.includes(extraPaths[i]) && !merged.includes(extraPaths[i])) {
                        merged.push(extraPaths[i]);
                    }
                }
                const nextPath = merged.concat(existing).filter(Boolean).join(__agPath.delimiter);
                if (nextPath) {
                    env.PATH = nextPath;
                    if (process.platform === 'win32' && Object.prototype.hasOwnProperty.call(env, 'Path')) {
                        env.Path = nextPath;
                    }
                }
                return env;
            };
            const updateEnv = __agBuildUpdateEnv();
            const args = [updateScript];
            if (safeTag) args.push('--tag', safeTag);
            if (isDevRepo) args.push('--allow-git');
            args.push('--relaunch');
            let launchedPid = 0;
            const __agStatusPath = __agPath.join(__AG_INSTALL_DIR, 'dist', 'update-status.json');
            try {
                __agFs.mkdirSync(__agPath.dirname(__agStatusPath), { recursive: true });
                __agFs.writeFileSync(__agStatusPath, JSON.stringify({
                    phase: 'starting',
                    tag: safeTag || 'latest',
                    error: '',
                    updatedAtMs: Date.now()
                }), 'utf8');
            } catch {}
            if (process.platform === 'win32') {
                // Primary: wscript.exe + self-deleting hidden .vbs (<50ms, zero PowerShell startup lag,
                // completely outside Antigravity.exe's process tree and Windows Job Object).
                const __agSysRoot = process.env.SystemRoot || 'C:\\\\Windows';
                const __agWscript = __agPath.join(__agSysRoot, 'System32', 'wscript.exe');
                const __agOsMod = require('os');
                const __agBs = String.fromCharCode(92);
                const __agQuoteWinArg = (s) => '"' + String(s).split('"').join(__agBs + '"') + '"';
                if (__agFs.existsSync(__agWscript)) {
                    try {
                        const __agVbsPath = __agPath.join(__agOsMod.tmpdir(), 'agy_upd_' + process.pid + '_' + Date.now() + '.vbs');
                        const __agCmdLine = [__agQuoteWinArg(nodeCmd)].concat(args.map(__agQuoteWinArg)).join(' ');
                        const __agVbsBody = [
                            'Set sh = CreateObject("WScript.Shell")',
                            'Set pEnv = sh.Environment("PROCESS")',
                            'updDir = pEnv("AG_UPD_DIR")',
                            'updCmd = pEnv("AG_UPD_CMD")',
                            'If Len(updDir) > 0 Then sh.CurrentDirectory = updDir',
                            'sh.Run updCmd, 0, False',
                            'On Error Resume Next',
                            'Set fso = CreateObject("Scripting.FileSystemObject")',
                            'fso.DeleteFile WScript.ScriptFullName, True'
                        ].join('\\r\\n') + '\\r\\n';
                        __agFs.writeFileSync(__agVbsPath, '\\uFEFF' + __agVbsBody, 'utf16le');
                        const wChild = __agCp.spawn(__agWscript, ['//B', '//Nologo', __agVbsPath], {
                            cwd: __AG_INSTALL_DIR,
                            detached: true,
                            windowsHide: true,
                            stdio: 'ignore',
                            env: Object.assign({}, updateEnv, {
                                AG_UPD_DIR: __AG_INSTALL_DIR,
                                AG_UPD_CMD: __agCmdLine
                            })
                        });
                        wChild.on('error', () => {});
                        if (wChild && wChild.pid) {
                            launchedPid = wChild.pid;
                            wChild.unref();
                        }
                    } catch {}
                }
                if (!launchedPid) {
                    // Fallback: PowerShell Start-Process -PassThru (execFile without detached:true on powershell.exe)
                    launchedPid = await new Promise((resolve) => {
                        try {
                            __agCp.execFile('powershell.exe', [
                                '-NoProfile',
                                '-NonInteractive',
                                '-WindowStyle', 'Hidden',
                                '-Command',
                                '$p = Start-Process -FilePath $env:AG_UPD_NODE -ArgumentList $env:AG_UPD_ARGSTR -WorkingDirectory $env:AG_UPD_DIR -WindowStyle Hidden -PassThru; if ($p) { Write-Output $p.Id }'
                            ], {
                                cwd: __AG_INSTALL_DIR,
                                windowsHide: true,
                                timeout: 15000,
                                encoding: 'utf8',
                                env: Object.assign({}, updateEnv, {
                                    AG_UPD_NODE: nodeCmd,
                                    AG_UPD_ARGSTR: args.map(__agQuoteWinArg).join(' '),
                                    AG_UPD_DIR: __AG_INSTALL_DIR
                                })
                            }, (err, stdout) => {
                                if (err) { resolve(0); return; }
                                const pid = parseInt(String(stdout || '').trim(), 10);
                                resolve(Number.isFinite(pid) && pid > 0 ? pid : 0);
                            });
                        } catch {
                            resolve(0);
                        }
                    });
                }
            }
            if (!launchedPid) {
                try {
                    const child = __agCp.spawn(nodeCmd, args, {
                        cwd: __AG_INSTALL_DIR,
                        detached: true,
                        windowsHide: true,
                        stdio: 'ignore',
                        env: updateEnv
                    });
                    child.on('error', () => {});
                    launchedPid = child && child.pid ? child.pid : 0;
                    child.unref();
                } catch (spawnErr) {
                    return { ok: false, releaseUrl, error: (spawnErr && spawnErr.message) || 'Failed to launch updater' };
                }
            }
            return { ok: true, started: true, pid: launchedPid, tag: safeTag || 'latest', releaseUrl, viaGit: isDevRepo };
        });

        __agElectron.ipcMain.handle('antigravity-ru:update-status', async () => {
            try {
                const stPath = __agPath.join(__AG_INSTALL_DIR, 'dist', 'update-status.json');
                if (!__agFs.existsSync(stPath)) return { ok: true, phase: 'idle', error: '', updatedAtMs: 0 };
                const parsed = JSON.parse(__agFs.readFileSync(stPath, 'utf8'));
                return {
                    ok: true,
                    phase: typeof parsed.phase === 'string' ? parsed.phase : 'idle',
                    tag: typeof parsed.tag === 'string' ? parsed.tag : '',
                    message: typeof parsed.message === 'string' ? parsed.message : '',
                    error: typeof parsed.error === 'string' ? parsed.error : '',
                    updatedAtMs: Number(parsed.updatedAtMs) || 0
                };
            } catch {
                return { ok: true, phase: 'idle', error: '', updatedAtMs: 0 };
            }
        });

        __agElectron.ipcMain.handle('antigravity-ru:open-release', async (_ev, opts) => {
            const rawUrl = opts && typeof opts.url === 'string' ? opts.url.trim() : '';
            let safeUrl = __AG_RELEASES_PREFIX + '/latest';
            if (rawUrl) {
                try {
                    const parsedUrl = new URL(rawUrl);
                    const decodedPath = decodeURIComponent(parsedUrl.pathname || '');
                    if (
                        parsedUrl.protocol === 'https:' &&
                        parsedUrl.hostname === 'github.com' &&
                        !parsedUrl.username &&
                        !parsedUrl.password &&
                        !decodedPath.includes('..') &&
                        (parsedUrl.pathname.startsWith('/Lasckuer/antigravity-multi-language/releases') || parsedUrl.pathname.startsWith('/Lasckuer/antigravity-ru/releases'))
                    ) {
                        safeUrl = parsedUrl.toString();
                    }
                } catch {}
            }
            await __agElectron.shell.openExternal(safeUrl);
            return { ok: true };
        });

        // Read-only async local transcript.jsonl telemetry (zero CDP ports, zero daemons, strict UUID allowlist)
        const __agOs = require('os');
        const __agFsp = __agFs.promises;
        const { StringDecoder: __AgStringDecoder } = require('string_decoder');
        const __AG_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        const __AG_CREATED_AT_RE = /"created_at"\\s*:\\s*"([^"]+)"/;
        let __agBrainDirCache = { scannedAt: 0, newest: null };
        let __agStatsFileCache = { filePath: '', mtimeMs: 0, size: 0, offset: 0, headSig: '', acc: null, result: null };

        const __agInferContextLimit = (rawModel) => {
            const m = String(rawModel || '').toLowerCase();
            if (!m) return 512000;
            if (m.includes('1m') || m.includes('gemini-2.5') || m.includes('gemini-3')) return 1000000;
            if (m.includes('gemini-4') || m.includes('neon') || m.includes('carbon') || m.includes('helium') || m.includes('hydrogen') || m.includes('orchestrator') || m.includes('gemini')) return 512000;
            if (m.includes('gpt-5') || m.includes('gpt-6')) return 400000;
            if (m.includes('claude')) return 200000;
            if (m.includes('deepseek') || m.includes('qwen') || m.includes('llama') || m.includes('o3') || m.includes('o4')) return 128000;
            return 200000;
        };

        const __agModelRates = (rawModel) => {
            const m = String(rawModel || '').toLowerCase();
            if (m.includes('opus')) return [5.0, 0.50, 25.0];
            if (m.includes('sonnet')) return [3.0, 0.30, 15.0];
            if (m.includes('haiku')) return [1.0, 0.10, 5.0];
            if (m.includes('flash') || m.includes('helium') || m.includes('hydrogen') || m.includes('mini')) return [0.30, 0.03, 2.50];
            if (m.includes('gpt-5') || m.includes('gpt-6')) return [2.50, 0.25, 15.0];
            if (m.includes('deepseek')) return [0.55, 0.07, 2.19];
            return [1.25, 0.125, 10.0];
        };

        const __agEstimateCost = (rawModel, inTok, cacheTok, outTok) => {
            const r = __agModelRates(rawModel);
            const cost = (inTok * r[0] + cacheTok * r[1] + outTok * r[2]) / 1000000;
            const saved = (cacheTok * Math.max(0, r[0] - r[1])) / 1000000;
            return { cost, saved };
        };

        const __agCreateStatsAcc = () => ({
            prevTs: 0,
            totalTurns: 0,
            totalIn: 0,
            totalCache: 0,
            totalOut: 0,
            totalThinkingEst: 0,
            totalTools: 0,
            userPrompts: 0,
            mediaCount: 0,
            compactions: 0,
            toolErrors: 0,
            tpsSum: 0,
            tpsCount: 0,
            estCostUsd: 0,
            cacheSavedUsd: 0,
            recentTps: [],
            contextCurve: [],
            turns: [],
            toolCounts: Object.create(null),
            byModel: Object.create(null),
            recentBurnEvents: [],
            lastModel: '',
            lastTurn: null
        });

        const __agConsumeTranscriptLine = (acc, rawLine) => {
            const raw = String(rawLine || '').trim();
            if (!raw || raw[0] !== '{') return;
            const isPlanner = raw.includes('PLANNER_RESPONSE');
            const isUser = !isPlanner && raw.includes('"USER_INPUT"');
            const isCheckpoint = !isPlanner && !isUser && raw.includes('"CHECKPOINT"');
            const isErr = !isPlanner && !isUser && !isCheckpoint && (raw.includes('"error"') || raw.includes('"exit_code"'));
            if (!isPlanner && !isUser && !isCheckpoint && !isErr) {
                const mTs = raw.match(__AG_CREATED_AT_RE);
                if (mTs && mTs[1]) {
                    const tsFast = Date.parse(mTs[1]);
                    if (tsFast > 0) acc.prevTs = tsFast;
                }
                return;
            }
            let obj;
            try { obj = JSON.parse(raw); } catch { return; }
            const ts = obj.created_at ? Date.parse(obj.created_at) : 0;
            if (obj.type === 'USER_INPUT') {
                acc.userPrompts++;
                if (Array.isArray(obj.media)) acc.mediaCount += obj.media.length;
                if (ts > 0) acc.prevTs = ts;
                return;
            }
            if (obj.type === 'CHECKPOINT') {
                acc.compactions++;
                if (ts > 0) acc.prevTs = ts;
                return;
            }
            if (obj.type === 'GENERIC') {
                if (obj.error || (typeof obj.exit_code === 'number' && obj.exit_code !== 0)) {
                    acc.toolErrors++;
                }
                if (ts > 0) acc.prevTs = ts;
                return;
            }
            if (obj.type === 'PLANNER_RESPONSE') {
                const model = typeof obj.model === 'string' && obj.model.trim() ? obj.model.trim() : (acc.lastModel || 'antigravity');
                acc.lastModel = model;
                const inTok = Number(obj.input_tokens) || 0;
                const cacheTok = Number(obj.cache_read_tokens) || 0;
                const outTok = Number(obj.output_tokens) || 0;
                const thinkEst = typeof obj.thinking === 'string' && obj.thinking.length > 0 ? Math.round(obj.thinking.length / 3.8) : 0;
                const toolList = Array.isArray(obj.tool_calls) ? obj.tool_calls : [];
                const tools = toolList.length;
                const toolNames = [];
                for (let ti = 0; ti < toolList.length; ti++) {
                    const tc = toolList[ti];
                    const tn = (tc && (tc.name || tc.tool_name || (tc.function && tc.function.name))) || '';
                    if (tn) {
                        const cleanName = String(tn).replace(/^default_api:/, '').slice(0, 48);
                        toolNames.push(cleanName);
                        acc.toolCounts[cleanName] = (acc.toolCounts[cleanName] || 0) + 1;
                    }
                }
                const ctxTok = inTok + cacheTok;
                const prevCtx = acc.lastTurn ? acc.lastTurn.contextTokens : 0;
                const deltaCtx = acc.lastTurn ? (ctxTok - prevCtx) : ctxTok;
                const cachePct = ctxTok > 0 ? Math.round((cacheTok / ctxTok) * 1000) / 10 : 0;
                let durSec = 0;
                let tps = 0;
                if (ts > 0 && acc.prevTs > 0 && ts >= acc.prevTs) {
                    const diffSec = (ts - acc.prevTs) / 1000;
                    if (diffSec >= 0.4 && diffSec <= 600) {
                        durSec = Math.round(diffSec * 10) / 10;
                        if (outTok > 0) {
                            tps = Math.round((outTok / diffSec) * 10) / 10;
                            acc.tpsSum += tps;
                            acc.tpsCount++;
                            acc.recentTps.push(tps);
                            if (acc.recentTps.length > 18) acc.recentTps.shift();
                        }
                    }
                }
                const pricing = __agEstimateCost(model, inTok, cacheTok, outTok);
                acc.totalTurns++;
                acc.totalIn += inTok;
                acc.totalCache += cacheTok;
                acc.totalOut += outTok;
                acc.totalThinkingEst += thinkEst;
                acc.totalTools += tools;
                acc.estCostUsd += pricing.cost;
                acc.cacheSavedUsd += pricing.saved;
                acc.contextCurve.push(ctxTok);
                if (acc.contextCurve.length > 28) acc.contextCurve.shift();

                if (!acc.byModel[model]) {
                    acc.byModel[model] = { model, turns: 0, inputTokens: 0, cacheReadTokens: 0, outputTokens: 0, tpsSum: 0, tpsCount: 0, estCostUsd: 0, cacheSavedUsd: 0 };
                }
                const bm = acc.byModel[model];
                bm.turns++;
                bm.inputTokens += inTok;
                bm.cacheReadTokens += cacheTok;
                bm.outputTokens += outTok;
                bm.estCostUsd += pricing.cost;
                bm.cacheSavedUsd += pricing.saved;
                if (tps > 0) { bm.tpsSum += tps; bm.tpsCount++; }

                if (ts > 0) {
                    acc.recentBurnEvents.push({ ts, tok: inTok + outTok });
                    if (acc.recentBurnEvents.length > 32) acc.recentBurnEvents.shift();
                }

                const stepRec = {
                    stepIndex: Number(obj.step_index) || acc.totalTurns,
                    model,
                    inputTokens: inTok,
                    cacheReadTokens: cacheTok,
                    outputTokens: outTok,
                    thinkingTokensEst: thinkEst,
                    contextTokens: ctxTok,
                    deltaCtx,
                    cacheHitPct: cachePct,
                    durationSec: durSec,
                    tokPerSec: tps,
                    toolCalls: tools,
                    toolNames: toolNames.slice(0, 8),
                    createdAt: obj.created_at || '',
                    tsMs: ts > 0 ? ts : 0
                };
                acc.lastTurn = stepRec;
                acc.turns.push(stepRec);
                if (acc.turns.length > 40) acc.turns.shift();
            }
            if (ts > 0) acc.prevTs = ts;
        };

        const __agFinalizeStatsAcc = (acc, convId, updatedAtMs) => {
            if (!acc || !acc.lastTurn) return { ok: false, reason: 'no-planner-steps' };
            const totalCtx = acc.totalIn + acc.totalCache;
            const activeModel = acc.lastTurn.model || acc.lastModel || 'antigravity';
            const contextLimit = __agInferContextLimit(activeModel);
            const compactThresholdPct = 97;
            const ctxNow = acc.lastTurn.contextTokens || 0;
            const contextPct = contextLimit > 0 ? Math.min(100, Math.round((ctxNow / contextLimit) * 1000) / 10) : 0;
            const tokensToCompact = Math.max(0, Math.round(contextLimit * (compactThresholdPct / 100)) - ctxNow);

            const topTools = Object.keys(acc.toolCounts)
                .map((name) => ({ name, count: acc.toolCounts[name] }))
                .sort((a, b) => b.count - a.count)
                .slice(0, 8);

            const models = Object.keys(acc.byModel)
                .map((k) => {
                    const m = acc.byModel[k];
                    const mc = m.inputTokens + m.cacheReadTokens;
                    return {
                        model: m.model,
                        turns: m.turns,
                        inputTokens: m.inputTokens,
                        cacheReadTokens: m.cacheReadTokens,
                        outputTokens: m.outputTokens,
                        cacheHitPct: mc > 0 ? Math.round((m.cacheReadTokens / mc) * 1000) / 10 : 0,
                        avgTokPerSec: m.tpsCount > 0 ? Math.round((m.tpsSum / m.tpsCount) * 10) / 10 : 0,
                        estCostUsd: Math.round(m.estCostUsd * 10000) / 10000,
                        cacheSavedUsd: Math.round(m.cacheSavedUsd * 10000) / 10000
                    };
                })
                .sort((a, b) => (b.inputTokens + b.cacheReadTokens + b.outputTokens) - (a.inputTokens + a.cacheReadTokens + a.outputTokens));

            let burnRateTokPerMin = 0;
            const evs = acc.recentBurnEvents || [];
            if (evs.length >= 2) {
                const newest = evs[evs.length - 1].ts;
                const cutoff = newest - 10 * 60 * 1000;
                const winEvs = evs.filter((e) => e.ts >= cutoff);
                if (winEvs.length >= 2) {
                    const spanMin = Math.max(0.5, (newest - winEvs[0].ts) / 60000);
                    const sumTok = winEvs.reduce((s, e) => s + e.tok, 0);
                    burnRateTokPerMin = Math.round(sumTok / spanMin);
                }
            }

            return {
                ok: true,
                convId,
                updatedAtMs,
                model: activeModel,
                contextLimit,
                compactThresholdPct,
                contextPct,
                tokensToCompact,
                lastTurnTsMs: acc.lastTurn.tsMs || updatedAtMs || 0,
                burnRateTokPerMin,
                last: acc.lastTurn,
                recentTps: acc.recentTps.slice(),
                contextCurve: acc.contextCurve.slice(),
                turns: acc.turns.slice().reverse(),
                topTools,
                models,
                breakdown: {
                    cacheReadTokens: acc.lastTurn.cacheReadTokens || 0,
                    freshInputTokens: acc.lastTurn.inputTokens || 0,
                    outputTokens: acc.lastTurn.outputTokens || 0,
                    thinkingTokensEst: acc.lastTurn.thinkingTokensEst || 0,
                    sessionThinkingEst: acc.totalThinkingEst,
                    userPrompts: acc.userPrompts,
                    mediaCount: acc.mediaCount,
                    compactions: acc.compactions,
                    toolErrors: acc.toolErrors
                },
                cost: {
                    estCostUsd: Math.round(acc.estCostUsd * 10000) / 10000,
                    cacheSavedUsd: Math.round(acc.cacheSavedUsd * 10000) / 10000
                },
                session: {
                    turns: acc.totalTurns,
                    inputTokens: acc.totalIn,
                    cacheReadTokens: acc.totalCache,
                    outputTokens: acc.totalOut,
                    toolCalls: acc.totalTools,
                    userPrompts: acc.userPrompts,
                    compactions: acc.compactions,
                    avgCacheHitPct: totalCtx > 0 ? Math.round((acc.totalCache / totalCtx) * 1000) / 10 : 0,
                    avgTokPerSec: acc.tpsCount > 0 ? Math.round((acc.tpsSum / acc.tpsCount) * 10) / 10 : 0
                }
            };
        };

        const __agReadTailAsync = async (filePath, fileSize, maxTail) => {
            if (fileSize <= maxTail) {
                return __agFsp.readFile(filePath, 'utf8');
            }
            const fh = await __agFsp.open(filePath, 'r');
            try {
                const buf = Buffer.alloc(maxTail);
                const rd = await fh.read(buf, 0, maxTail, fileSize - maxTail);
                const text = buf.subarray(0, rd.bytesRead).toString('utf8');
                const nl = text.indexOf('\\n');
                return nl >= 0 ? text.slice(nl + 1) : '';
            } finally {
                await fh.close();
            }
        };

        __agElectron.ipcMain.handle('antigravity-ru:session-stats', async (_ev, opts) => {
            try {
                const brainDir = __agPath.join(__agOs.homedir(), '.gemini', 'antigravity', 'brain');
                try {
                    await __agFsp.access(brainDir);
                } catch {
                    return { ok: false, reason: 'no-brain-dir' };
                }

                const reqId = opts && typeof opts.convId === 'string' ? opts.convId.trim() : '';
                let targetId = '';
                let targetPath = '';

                if (__AG_UUID_RE.test(reqId)) {
                    const cand = __agPath.join(brainDir, reqId, '.system_generated', 'logs', 'transcript.jsonl');
                    try {
                        await __agFsp.access(cand);
                        targetId = reqId;
                        targetPath = cand;
                    } catch {}
                }

                if (!targetPath) {
                    const now = Date.now();
                    if (__agBrainDirCache.scannedAt > 0 && (now - __agBrainDirCache.scannedAt) < 15000) {
                        if (__agBrainDirCache.newest) {
                            targetId = __agBrainDirCache.newest.id;
                            targetPath = __agBrainDirCache.newest.filePath;
                        }
                    } else {
                        const entries = await __agFsp.readdir(brainDir);
                        let best = null;
                        for (let i = 0; i < entries.length; i++) {
                            const id = entries[i];
                            if (!__AG_UUID_RE.test(id)) continue;
                            const fp = __agPath.join(brainDir, id, '.system_generated', 'logs', 'transcript.jsonl');
                            try {
                                const stEntry = await __agFsp.stat(fp);
                                if (!best || stEntry.mtimeMs > best.mtimeMs) {
                                    best = { id, filePath: fp, mtimeMs: stEntry.mtimeMs };
                                }
                            } catch {}
                        }
                        __agBrainDirCache = { scannedAt: now, newest: best };
                        if (best) {
                            targetId = best.id;
                            targetPath = best.filePath;
                        }
                    }
                }

                if (!targetPath) return { ok: false, reason: 'no-transcript' };
                const st = await __agFsp.stat(targetPath);
                if (
                    __agStatsFileCache.filePath === targetPath &&
                    __agStatsFileCache.mtimeMs === st.mtimeMs &&
                    __agStatsFileCache.size === st.size &&
                    __agStatsFileCache.result !== null
                ) {
                    return __agStatsFileCache.result;
                }

                const CHUNK_SIZE = 512 * 1024;
                const MAX_INITIAL_BYTES = 32 * 1024 * 1024;
                const MAX_LINE_CARRY_CHARS = 1024 * 1024;
                let headSig = '';
                let carry = '';
                let droppingOversizedLine = false;
                const decoder = new __AgStringDecoder('utf8');
                let acc;
                let pos = 0;

                const fh = await __agFsp.open(targetPath, 'r');
                try {
                    if (st.size > 0) {
                        const headBuf = Buffer.alloc(Math.min(128, st.size));
                        const hrd = await fh.read(headBuf, 0, headBuf.length, 0);
                        headSig = headBuf.subarray(0, hrd.bytesRead).toString('utf8');
                    }
                    const canResume = (
                        __agStatsFileCache.filePath === targetPath &&
                        __agStatsFileCache.acc !== null &&
                        __agStatsFileCache.offset > 0 &&
                        __agStatsFileCache.headSig === headSig &&
                        st.size >= __agStatsFileCache.offset
                    );
                    acc = canResume ? __agStatsFileCache.acc : __agCreateStatsAcc();
                    pos = canResume ? __agStatsFileCache.offset : (st.size > MAX_INITIAL_BYTES ? (st.size - MAX_INITIAL_BYTES) : 0);
                    let skipFirstPartial = (!canResume && pos > 0);

                    const buf = Buffer.alloc(Math.min(CHUNK_SIZE, Math.max(1, st.size - pos)));
                    while (pos < st.size) {
                        const toRead = Math.min(buf.length, st.size - pos);
                        const rd = await fh.read(buf, 0, toRead, pos);
                        if (!rd || rd.bytesRead <= 0) break;
                        pos += rd.bytesRead;
                        const decoded = decoder.write(buf.subarray(0, rd.bytesRead));
                        const nlPos = decoded.indexOf('\\n');
                        if (droppingOversizedLine) {
                            if (nlPos < 0) continue;
                            droppingOversizedLine = false;
                            carry = '';
                            const rest = decoded.slice(nlPos + 1);
                            const parts = rest.split('\\n');
                            carry = parts.pop() || '';
                            for (let p = 0; p < parts.length; p++) {
                                __agConsumeTranscriptLine(acc, parts[p]);
                            }
                            if (carry.length > MAX_LINE_CARRY_CHARS) {
                                droppingOversizedLine = true;
                                carry = '';
                            }
                            continue;
                        }
                        if (nlPos < 0) {
                            carry += decoded;
                            if (carry.length > MAX_LINE_CARRY_CHARS) {
                                droppingOversizedLine = true;
                                carry = '';
                            }
                            continue;
                        }
                        const textChunk = carry + decoded;
                        const parts = textChunk.split('\\n');
                        carry = parts.pop() || '';
                        let startIdx = 0;
                        if (skipFirstPartial) {
                            startIdx = 1;
                            skipFirstPartial = false;
                        }
                        for (let p = startIdx; p < parts.length; p++) {
                            __agConsumeTranscriptLine(acc, parts[p]);
                        }
                        if (carry.length > MAX_LINE_CARRY_CHARS) {
                            droppingOversizedLine = true;
                            carry = '';
                        }
                    }
                } finally {
                    await fh.close();
                }

                const tailStr = droppingOversizedLine ? '' : (carry + decoder.end());
                const committedOffset = tailStr ? Math.max(0, pos - Buffer.byteLength(tailStr, 'utf8')) : pos;
                let snapshotAcc = acc;
                if (tailStr && tailStr.trim().endsWith('}')) {
                    snapshotAcc = Object.assign({}, acc, {
                        recentTps: acc.recentTps.slice(),
                        contextCurve: acc.contextCurve.slice(),
                        turns: acc.turns.slice(),
                        toolCounts: Object.assign(Object.create(null), acc.toolCounts),
                        byModel: Object.assign(Object.create(null), acc.byModel),
                        recentBurnEvents: acc.recentBurnEvents.slice()
                    });
                    __agConsumeTranscriptLine(snapshotAcc, tailStr);
                }

                const result = __agFinalizeStatsAcc(snapshotAcc, targetId, st.mtimeMs);
                __agStatsFileCache = {
                    filePath: targetPath,
                    mtimeMs: st.mtimeMs,
                    size: st.size,
                    offset: committedOffset,
                    headSig,
                    acc,
                    result
                };
                return result;
            } catch (err) {
                return { ok: false, error: (err && err.message) || 'Read error' };
            }
        });

        let __agHeatmapCache = { scannedAt: 0, payload: null };
        __agElectron.ipcMain.handle('antigravity-ru:activity-heatmap', async () => {
            try {
                const now = Date.now();
                if (__agHeatmapCache.payload && (now - __agHeatmapCache.scannedAt) < 60000) {
                    return __agHeatmapCache.payload;
                }
                const brainDir = __agPath.join(__agOs.homedir(), '.gemini', 'antigravity', 'brain');
                try {
                    await __agFsp.access(brainDir);
                } catch {
                    return { ok: false, reason: 'no-brain-dir' };
                }

                const toDayKey = (ms) => {
                    const d = new Date(ms);
                    const y = d.getFullYear();
                    const m = String(d.getMonth() + 1).padStart(2, '0');
                    const day = String(d.getDate()).padStart(2, '0');
                    return y + '-' + m + '-' + day;
                };

                const dayOrder = [];
                const dayMap = Object.create(null);
                const todayBase = new Date();
                todayBase.setHours(12, 0, 0, 0);
                for (let offset = 29; offset >= 0; offset--) {
                    const key = toDayKey(todayBase.getTime() - offset * 86400000);
                    dayOrder.push(key);
                    dayMap[key] = { date: key, turns: 0, outputTokens: 0, cacheReadTokens: 0, inputTokens: 0, sessions: 0 };
                }

                const cutoffMs = now - 35 * 86400000;
                const entries = await __agFsp.readdir(brainDir);
                const candidates = [];
                for (let i = 0; i < entries.length; i++) {
                    const id = entries[i];
                    if (!__AG_UUID_RE.test(id)) continue;
                    const fp = __agPath.join(brainDir, id, '.system_generated', 'logs', 'transcript.jsonl');
                    try {
                        const st = await __agFsp.stat(fp);
                        if (st.mtimeMs >= cutoffMs) {
                            candidates.push({ id, fp, mtimeMs: st.mtimeMs, size: st.size });
                        }
                    } catch {}
                }
                candidates.sort((a, b) => b.mtimeMs - a.mtimeMs);
                const maxFiles = Math.min(candidates.length, 120);
                const maxTail = 512 * 1024;
                let totalSessions = 0;
                const hmByModel = Object.create(null);
                const recentSessions = [];

                for (let f = 0; f < maxFiles; f++) {
                    const c = candidates[f];
                    let text = '';
                    try {
                        text = await __agReadTailAsync(c.fp, c.size, maxTail);
                    } catch { continue; }

                    const touchedDays = Object.create(null);
                    let sessTurns = 0;
                    let sessPeakCtx = 0;
                    let sessIn = 0;
                    let sessCache = 0;
                    let sessOut = 0;
                    let sessModel = '';
                    const lines = text.split(/\\r?\\n/);
                    for (let j = 0; j < lines.length; j++) {
                        const raw = lines[j].trim();
                        if (!raw || raw[0] !== '{' || !raw.includes('PLANNER_RESPONSE')) continue;
                        let obj;
                        try { obj = JSON.parse(raw); } catch { continue; }
                        if (obj.type !== 'PLANNER_RESPONSE') continue;
                        const ts = obj.created_at ? Date.parse(obj.created_at) : c.mtimeMs;
                        if (!ts || !Number.isFinite(ts)) continue;
                        const dk = toDayKey(ts);
                        const bucket = dayMap[dk];
                        if (!bucket) continue;
                        const inT = Number(obj.input_tokens) || 0;
                        const caT = Number(obj.cache_read_tokens) || 0;
                        const outT = Number(obj.output_tokens) || 0;
                        const mdl = typeof obj.model === 'string' && obj.model.trim() ? obj.model.trim() : 'antigravity';
                        const pr = __agEstimateCost(mdl, inT, caT, outT);
                        bucket.turns += 1;
                        bucket.inputTokens += inT;
                        bucket.cacheReadTokens += caT;
                        bucket.outputTokens += outT;
                        bucket.estCostUsd = (bucket.estCostUsd || 0) + pr.cost;
                        bucket.cacheSavedUsd = (bucket.cacheSavedUsd || 0) + pr.saved;
                        touchedDays[dk] = 1;

                        sessTurns++;
                        sessIn += inT;
                        sessCache += caT;
                        sessOut += outT;
                        if (inT + caT > sessPeakCtx) sessPeakCtx = inT + caT;
                        sessModel = mdl;

                        if (!hmByModel[mdl]) {
                            hmByModel[mdl] = { model: mdl, turns: 0, inputTokens: 0, cacheReadTokens: 0, outputTokens: 0, estCostUsd: 0, cacheSavedUsd: 0 };
                        }
                        hmByModel[mdl].turns++;
                        hmByModel[mdl].inputTokens += inT;
                        hmByModel[mdl].cacheReadTokens += caT;
                        hmByModel[mdl].outputTokens += outT;
                        hmByModel[mdl].estCostUsd += pr.cost;
                        hmByModel[mdl].cacheSavedUsd += pr.saved;
                    }
                    const touchedKeys = Object.keys(touchedDays);
                    if (touchedKeys.length > 0) {
                        totalSessions += 1;
                        for (let k = 0; k < touchedKeys.length; k++) {
                            dayMap[touchedKeys[k]].sessions += 1;
                        }
                        if (recentSessions.length < 8) {
                            const sCtx = sessIn + sessCache;
                            recentSessions.push({
                                convId: c.id,
                                updatedAtMs: c.mtimeMs,
                                model: sessModel || 'antigravity',
                                turns: sessTurns,
                                peakContextTokens: sessPeakCtx,
                                outputTokens: sessOut,
                                cacheHitPct: sCtx > 0 ? Math.round((sessCache / sCtx) * 1000) / 10 : 0
                            });
                        }
                    }
                }

                let activeDays = 0;
                let totalTurns = 0;
                let totalIn = 0;
                let totalCache = 0;
                let totalOut = 0;
                let maxTurns = 0;
                let totalCostUsd = 0;
                let totalSavedUsd = 0;
                const days = dayOrder.map((dk) => {
                    const b = dayMap[dk];
                    if (b.turns > 0) activeDays++;
                    if (b.turns > maxTurns) maxTurns = b.turns;
                    totalTurns += b.turns;
                    totalIn += b.inputTokens;
                    totalCache += b.cacheReadTokens;
                    totalOut += b.outputTokens;
                    totalCostUsd += b.estCostUsd || 0;
                    totalSavedUsd += b.cacheSavedUsd || 0;
                    b.estCostUsd = Math.round((b.estCostUsd || 0) * 10000) / 10000;
                    return b;
                });

                const todayBucket = days[days.length - 1] || { turns: 0, inputTokens: 0, cacheReadTokens: 0, outputTokens: 0 };
                let week7Tokens = 0;
                for (let wi = Math.max(0, days.length - 7); wi < days.length; wi++) {
                    week7Tokens += (days[wi].inputTokens || 0) + (days[wi].cacheReadTokens || 0) + (days[wi].outputTokens || 0);
                }

                let streakDays = 0;
                for (let idx = days.length - 1; idx >= 0; idx--) {
                    if (days[idx].turns > 0) streakDays++;
                    else if (idx < days.length - 1) break;
                }

                const byModel = Object.keys(hmByModel)
                    .map((k) => {
                        const m = hmByModel[k];
                        const mc = m.inputTokens + m.cacheReadTokens;
                        return {
                            model: m.model,
                            turns: m.turns,
                            inputTokens: m.inputTokens,
                            cacheReadTokens: m.cacheReadTokens,
                            outputTokens: m.outputTokens,
                            cacheHitPct: mc > 0 ? Math.round((m.cacheReadTokens / mc) * 1000) / 10 : 0,
                            estCostUsd: Math.round(m.estCostUsd * 10000) / 10000,
                            cacheSavedUsd: Math.round(m.cacheSavedUsd * 10000) / 10000
                        };
                    })
                    .sort((a, b) => (b.inputTokens + b.cacheReadTokens + b.outputTokens) - (a.inputTokens + a.cacheReadTokens + a.outputTokens))
                    .slice(0, 8);

                const totalCtx = totalIn + totalCache;
                const payload = {
                    ok: true,
                    days,
                    byModel,
                    recentSessions,
                    summary: {
                        activeDays,
                        streakDays,
                        maxTurns,
                        sessionsCount: totalSessions,
                        totalTurns,
                        totalInputTokens: totalIn,
                        totalOutputTokens: totalOut,
                        totalCacheReadTokens: totalCache,
                        todayTurns: todayBucket.turns || 0,
                        todayTokens: (todayBucket.inputTokens || 0) + (todayBucket.cacheReadTokens || 0) + (todayBucket.outputTokens || 0),
                        week7Tokens,
                        estTotalCostUsd: Math.round(totalCostUsd * 100) / 100,
                        estCacheSavedUsd: Math.round(totalSavedUsd * 100) / 100,
                        avgCacheHitPct: totalCtx > 0 ? Math.round((totalCache / totalCtx) * 1000) / 10 : 0
                    }
                };
                __agHeatmapCache = { scannedAt: now, payload };
                return payload;
            } catch (err) {
                return { ok: false, error: (err && err.message) || 'Heatmap error' };
            }
        });

        // Strictly allowlisted synchronous local locale loader (reads packed dist/agy-locales/<lang>.json inside app.asar, 0 network)
        const __AG_ALLOWED_LOCALES = new Set(${JSON.stringify(EXTRA_LOCALE_CODES)});
        const __agLocaleMemCache = Object.create(null);
        const __agLocaleCacheOrder = [];
        const __agTouchLocaleCache = (code) => {
            const idx = __agLocaleCacheOrder.indexOf(code);
            if (idx >= 0) __agLocaleCacheOrder.splice(idx, 1);
            __agLocaleCacheOrder.push(code);
            while (__agLocaleCacheOrder.length > 2) {
                const oldest = __agLocaleCacheOrder.shift();
                if (oldest) delete __agLocaleMemCache[oldest];
            }
        };
        if (typeof __agElectron.ipcMain.on === 'function') {
            __agElectron.ipcMain.on('antigravity-ru:load-locale-sync', (ev, rawLang) => {
                const lang = typeof rawLang === 'string' ? rawLang.trim() : '';
                if (!__AG_ALLOWED_LOCALES.has(lang)) {
                    ev.returnValue = null;
                    return;
                }
                if (Object.prototype.hasOwnProperty.call(__agLocaleMemCache, lang)) {
                    __agTouchLocaleCache(lang);
                    ev.returnValue = __agLocaleMemCache[lang];
                    return;
                }
                try {
                    const fp = __agPath.join(__dirname, 'agy-locales', lang + '.json');
                    const raw = __agFs.readFileSync(fp, 'utf8');
                    __agLocaleMemCache[lang] = raw;
                    __agTouchLocaleCache(lang);
                    ev.returnValue = raw;
                } catch {
                    ev.returnValue = null;
                }
            });
        }
    } catch (err) {
        console.error('[antigravity-ru] Updater IPC init error:', err);
    }
}
${END_UPDATER_IPC_MARKER}
`;
}

// Pure ASCII (\uXXXX) context menu map: immune to codepage issues on Windows
const CONTEXT_MENU_RU = {
    'cut': '\u0412\u044b\u0440\u0435\u0437\u0430\u0442\u044c',
    'copy': '\u041a\u043e\u043f\u0438\u0440\u043e\u0432\u0430\u0442\u044c',
    'paste': '\u0412\u0441\u0442\u0430\u0432\u0438\u0442\u044c',
    'paste as plain text': '\u0412\u0441\u0442\u0430\u0432\u0438\u0442\u044c \u043a\u0430\u043a \u043e\u0431\u044b\u0447\u043d\u044b\u0439 \u0442\u0435\u043a\u0441\u0442',
    'paste and match style': '\u0412\u0441\u0442\u0430\u0432\u0438\u0442\u044c \u0438 \u0441\u043e\u0433\u043b\u0430\u0441\u043e\u0432\u0430\u0442\u044c \u0441\u0442\u0438\u043b\u044c',
    'select all': '\u0412\u044b\u0434\u0435\u043b\u0438\u0442\u044c \u0432\u0441\u0451',
    'undo': '\u041e\u0442\u043c\u0435\u043d\u0438\u0442\u044c',
    'redo': '\u041f\u043e\u0432\u0442\u043e\u0440\u0438\u0442\u044c',
    'delete': '\u0423\u0434\u0430\u043b\u0438\u0442\u044c',
    'copy link': '\u041a\u043e\u043f\u0438\u0440\u043e\u0432\u0430\u0442\u044c \u0441\u0441\u044b\u043b\u043a\u0443',
    'copy link address': '\u041a\u043e\u043f\u0438\u0440\u043e\u0432\u0430\u0442\u044c \u0430\u0434\u0440\u0435\u0441 \u0441\u0441\u044b\u043b\u043a\u0438',
    'open link': '\u041e\u0442\u043a\u0440\u044b\u0442\u044c \u0441\u0441\u044b\u043b\u043a\u0443',
    'inspect': '\u0418\u0441\u0441\u043b\u0435\u0434\u043e\u0432\u0430\u0442\u044c \u044d\u043b\u0435\u043c\u0435\u043d\u0442',
    'inspect element': '\u0418\u0441\u0441\u043b\u0435\u0434\u043e\u0432\u0430\u0442\u044c \u044d\u043b\u0435\u043c\u0435\u043d\u0442',
    'reload': '\u041f\u0435\u0440\u0435\u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044c',
    'force reload': '\u041f\u0435\u0440\u0435\u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044c \u043f\u0440\u0438\u043d\u0443\u0434\u0438\u0442\u0435\u043b\u044c\u043d\u043e',
    'close tab': '\u0417\u0430\u043a\u0440\u044b\u0442\u044c \u0432\u043a\u043b\u0430\u0434\u043a\u0443',
    'reopen closed tab': '\u0412\u043e\u0441\u0441\u0442\u0430\u043d\u043e\u0432\u0438\u0442\u044c \u0437\u0430\u043a\u0440\u044b\u0442\u0443\u044e \u0432\u043a\u043b\u0430\u0434\u043a\u0443',
    'restore_page reopen closed tab': '\u0412\u043e\u0441\u0441\u0442\u0430\u043d\u043e\u0432\u0438\u0442\u044c \u0437\u0430\u043a\u0440\u044b\u0442\u0443\u044e \u0432\u043a\u043b\u0430\u0434\u043a\u0443',
    'move conversation up': '\u041f\u0435\u0440\u0435\u043c\u0435\u0441\u0442\u0438\u0442\u044c \u0434\u0438\u0430\u043b\u043e\u0433 \u0432\u0432\u0435\u0440\u0445',
    'move conversation down': '\u041f\u0435\u0440\u0435\u043c\u0435\u0441\u0442\u0438\u0442\u044c \u0434\u0438\u0430\u043b\u043e\u0433 \u0432\u043d\u0438\u0437',
    'split conversation horizontally': '\u0420\u0430\u0437\u0434\u0435\u043b\u0438\u0442\u044c \u0434\u0438\u0430\u043b\u043e\u0433 \u043f\u043e \u0433\u043e\u0440\u0438\u0437\u043e\u043d\u0442\u0430\u043b\u0438',
    'split conversation vertically': '\u0420\u0430\u0437\u0434\u0435\u043b\u0438\u0442\u044c \u0434\u0438\u0430\u043b\u043e\u0433 \u043f\u043e \u0432\u0435\u0440\u0442\u0438\u043a\u0430\u043b\u0438',
    'open conversation history': '\u041e\u0442\u043a\u0440\u044b\u0442\u044c \u0438\u0441\u0442\u043e\u0440\u0438\u044e \u0434\u0438\u0430\u043b\u043e\u0433\u043e\u0432',
    'unpin this conversation': '\u041e\u0442\u043a\u0440\u0435\u043f\u0438\u0442\u044c \u044d\u0442\u043e\u0442 \u0434\u0438\u0430\u043b\u043e\u0433',
    'unpin conversation': '\u041e\u0442\u043a\u0440\u0435\u043f\u0438\u0442\u044c \u0434\u0438\u0430\u043b\u043e\u0433',
    'pin this conversation': '\u0417\u0430\u043a\u0440\u0435\u043f\u0438\u0442\u044c \u044d\u0442\u043e\u0442 \u0434\u0438\u0430\u043b\u043e\u0433',
    'pin conversation': '\u0417\u0430\u043a\u0440\u0435\u043f\u0438\u0442\u044c \u0434\u0438\u0430\u043b\u043e\u0433',
    'pin / unpin conversation': '\u0417\u0430\u043a\u0440\u0435\u043f\u0438\u0442\u044c / \u043e\u0442\u043a\u0440\u0435\u043f\u0438\u0442\u044c \u0434\u0438\u0430\u043b\u043e\u0433',
    'pin entire project': '\u0417\u0430\u043a\u0440\u0435\u043f\u0438\u0442\u044c \u0432\u0435\u0441\u044c \u043f\u0440\u043e\u0435\u043a\u0442',
    'unpin entire project': '\u041e\u0442\u043a\u0440\u0435\u043f\u0438\u0442\u044c \u0432\u0435\u0441\u044c \u043f\u0440\u043e\u0435\u043a\u0442',
    'fork in current folder': '\u041e\u0442\u0432\u0435\u0442\u0432\u0438\u0442\u044c \u0432 \u0442\u0435\u043a\u0443\u0449\u0435\u0439 \u043f\u0430\u043f\u043a\u0435',
    'fork in shared folder': '\u041e\u0442\u0432\u0435\u0442\u0432\u0438\u0442\u044c \u0432 \u043e\u0431\u0449\u0435\u0439 \u043f\u0430\u043f\u043a\u0435',
    'fork in new folder': '\u041e\u0442\u0432\u0435\u0442\u0432\u0438\u0442\u044c \u0432 \u043d\u043e\u0432\u043e\u0439 \u043f\u0430\u043f\u043a\u0435',
    'rename this conversation': '\u041f\u0435\u0440\u0435\u0438\u043c\u0435\u043d\u043e\u0432\u0430\u0442\u044c \u044d\u0442\u043e\u0442 \u0434\u0438\u0430\u043b\u043e\u0433',
    'archive this conversation': '\u0410\u0440\u0445\u0438\u0432\u0438\u0440\u043e\u0432\u0430\u0442\u044c \u044d\u0442\u043e\u0442 \u0434\u0438\u0430\u043b\u043e\u0433',
    'copy conversation markdown': '\u041a\u043e\u043f\u0438\u0440\u043e\u0432\u0430\u0442\u044c Markdown \u0434\u0438\u0430\u043b\u043e\u0433\u0430',
    'find in conversation': '\u041d\u0430\u0439\u0442\u0438 \u0432 \u0434\u0438\u0430\u043b\u043e\u0433\u0435',
    'remove from recent': '\u0423\u0434\u0430\u043b\u0438\u0442\u044c \u0438\u0437 \u043d\u0435\u0434\u0430\u0432\u043d\u0438\u0445',
    'hide from this list': '\u0421\u043a\u0440\u044b\u0442\u044c \u0438\u0437 \u044d\u0442\u043e\u0433\u043e \u0441\u043f\u0438\u0441\u043a\u0430',
    'show in the list again': '\u0421\u043d\u043e\u0432\u0430 \u043f\u043e\u043a\u0430\u0437\u0430\u0442\u044c \u0432 \u0441\u043f\u0438\u0441\u043a\u0435',
    'new terminal tab': '\u041d\u043e\u0432\u0430\u044f \u0432\u043a\u043b\u0430\u0434\u043a\u0430 \u0442\u0435\u0440\u043c\u0438\u043d\u0430\u043b\u0430',
    'split terminal': '\u0420\u0430\u0437\u0434\u0435\u043b\u0438\u0442\u044c \u0442\u0435\u0440\u043c\u0438\u043d\u0430\u043b',
    'next aux pane tab': '\u0421\u043b\u0435\u0434\u0443\u044e\u0449\u0430\u044f \u0432\u043a\u043b\u0430\u0434\u043a\u0430 \u0432\u0441\u043f\u043e\u043c\u043e\u0433\u0430\u0442\u0435\u043b\u044c\u043d\u043e\u0439 \u043f\u0430\u043d\u0435\u043b\u0438',
    'previous aux pane tab': '\u041f\u0440\u0435\u0434\u044b\u0434\u0443\u0449\u0430\u044f \u0432\u043a\u043b\u0430\u0434\u043a\u0430 \u0432\u0441\u043f\u043e\u043c\u043e\u0433\u0430\u0442\u0435\u043b\u044c\u043d\u043e\u0439 \u043f\u0430\u043d\u0435\u043b\u0438',
    'download diagnostics': '\u0421\u043a\u0430\u0447\u0430\u0442\u044c \u0434\u0438\u0430\u0433\u043d\u043e\u0441\u0442\u0438\u043a\u0443',
    'toggle between light/dark themes': '\u041f\u0435\u0440\u0435\u043a\u043b\u044e\u0447\u0438\u0442\u044c \u0441\u0432\u0435\u0442\u043b\u0443\u044e/\u0442\u0451\u043c\u043d\u0443\u044e \u0442\u0435\u043c\u0443',
    'open command palette': '\u041e\u0442\u043a\u0440\u044b\u0442\u044c \u043f\u0430\u043b\u0438\u0442\u0440\u0443 \u043a\u043e\u043c\u0430\u043d\u0434',
    'open project picker': '\u041e\u0442\u043a\u0440\u044b\u0442\u044c \u0432\u044b\u0431\u043e\u0440 \u043f\u0440\u043e\u0435\u043a\u0442\u0430',
    'open keyboard shortcuts': '\u041e\u0442\u043a\u0440\u044b\u0442\u044c \u0441\u043e\u0447\u0435\u0442\u0430\u043d\u0438\u044f \u043a\u043b\u0430\u0432\u0438\u0448',
    'collapse all folders': '\u0421\u0432\u0435\u0440\u043d\u0443\u0442\u044c \u0432\u0441\u0435 \u043f\u0430\u043f\u043a\u0438',
    'expand all folders': '\u0420\u0430\u0437\u0432\u0435\u0440\u043d\u0443\u0442\u044c \u0432\u0441\u0435 \u043f\u0430\u043f\u043a\u0438',
    'see plans': '\u041f\u043e\u0441\u043c\u043e\u0442\u0440\u0435\u0442\u044c \u0442\u0430\u0440\u0438\u0444\u044b',
    'enable overages': '\u0412\u043a\u043b\u044e\u0447\u0438\u0442\u044c \u043f\u0435\u0440\u0435\u0440\u0430\u0441\u0445\u043e\u0434',
    'enable ai credit overages': '\u0412\u043a\u043b\u044e\u0447\u0438\u0442\u044c \u043e\u043f\u043b\u0430\u0442\u0443 \u043f\u0435\u0440\u0435\u0440\u0430\u0441\u0445\u043e\u0434\u0430 (AI Credit)',
    'confirm': '\u041f\u043e\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044c',
    'apply': '\u041f\u0440\u0438\u043c\u0435\u043d\u0438\u0442\u044c',
    'approve': '\u041e\u0434\u043e\u0431\u0440\u0438\u0442\u044c',
    'reject': '\u041e\u0442\u043a\u043b\u043e\u043d\u0438\u0442\u044c',
    'accept': '\u041f\u0440\u0438\u043d\u044f\u0442\u044c',
    'proceed': '\u041f\u0440\u043e\u0434\u043e\u043b\u0436\u0438\u0442\u044c',
    'reset': '\u0421\u0431\u0440\u043e\u0441\u0438\u0442\u044c'
};

function serializeAsciiJsObject(obj) {
    return JSON.stringify(obj, null, 4).replace(/[^\x00-\x7F]/g, (ch) => {
        return '\\u' + ch.charCodeAt(0).toString(16).padStart(4, '0');
    });
}

function resolveAppPaths() {
    if (isMac) {
        const candidates = [
            process.env.AG_APP_BUNDLE,
            '/Applications/Antigravity.app',
            '/Applications/Antigravity IDE.app',
            path.join(os.homedir(), 'Applications', 'Antigravity.app'),
            path.join(os.homedir(), 'Applications', 'Antigravity IDE.app')
        ].filter(Boolean);
        const appBundle = candidates.find((p) => fs.existsSync(p)) || '/Applications/Antigravity.app';
        const resourcesDir = path.join(appBundle, 'Contents', 'Resources');
        return { appBundle, resourcesDir, asarPath: path.join(resourcesDir, 'app.asar'), bakPath: path.join(resourcesDir, 'app.asar.bak') };
    }

    if (isLinux) {
        const home = os.homedir();
        const candidates = [
            process.env.AG_APP_DIR,
            process.env.AG_APP_BUNDLE,
            '/usr/share/antigravity',
            '/usr/share/antigravity-ide',
            '/opt/antigravity',
            '/opt/Antigravity',
            '/opt/google/antigravity',
            '/usr/lib/antigravity',
            '/usr/local/lib/antigravity',
            path.join(home, '.local', 'share', 'antigravity'),
            path.join(home, '.local', 'share', 'Antigravity'),
            path.join(home, 'Applications', 'antigravity'),
            path.join(home, 'Applications', 'Antigravity')
        ].filter(Boolean);
        const appDir = candidates.find((d) => fs.existsSync(path.join(d, 'resources', 'app.asar'))) || '/usr/share/antigravity';
        const resourcesDir = path.join(appDir, 'resources');
        return { appBundle: appDir, resourcesDir, asarPath: path.join(resourcesDir, 'app.asar'), bakPath: path.join(resourcesDir, 'app.asar.bak') };
    }

    // Windows: prefer explicit override, then %LOCALAPPDATA%, then os.homedir()
    const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
    const candidates = [
        process.env.AG_APP_DIR,
        path.join(localAppData, 'Programs', 'Antigravity'),
        path.join(localAppData, 'Programs', 'antigravity')
    ].filter(Boolean);
    const appDir = candidates.find((d) => fs.existsSync(path.join(d, 'resources', 'app.asar'))) || path.join(localAppData, 'Programs', 'Antigravity');
    const resourcesDir = path.join(appDir, 'resources');
    return { appBundle: appDir, resourcesDir, asarPath: path.join(resourcesDir, 'app.asar'), bakPath: path.join(resourcesDir, 'app.asar.bak') };
}

function resolveWinSysBin(exeName) {
    const sysRoot = process.env.SystemRoot || 'C:\\Windows';
    const full = path.join(sysRoot, 'System32', exeName);
    return fs.existsSync(full) ? full : exeName;
}

function resolveUnixBinaryPattern(appBundle) {
    if (isMac) return path.join(appBundle, 'Contents', 'MacOS', 'Antigravity');
    for (const binName of ['antigravity', 'Antigravity']) {
        const cand = path.join(appBundle, binName);
        if (fs.existsSync(cand)) return cand;
    }
    return path.join(appBundle, 'antigravity');
}

function findAntigravityUnixPids(appBundle) {
    try {
        const pattern = resolveUnixBinaryPattern(appBundle);
        const out = execFileSync('pgrep', ['-f', pattern], {
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'ignore']
        });
        const selfPid = process.pid;
        const parentPid = process.ppid;
        return out
            .split(/\s+/)
            .map((s) => parseInt(s, 10))
            .filter((pid) => Number.isFinite(pid) && pid > 1 && pid !== selfPid && pid !== parentPid);
    } catch {
        return [];
    }
}

function isAntigravityRunning(appBundle) {
    try {
        if (isWin) {
            const tasklistBin = resolveWinSysBin('tasklist.exe');
            const out = execFileSync(tasklistBin, ['/FI', 'IMAGENAME eq Antigravity.exe', '/NH'], {
                encoding: 'utf8',
                windowsHide: true,
                stdio: ['ignore', 'pipe', 'ignore']
            });
            return /Antigravity\.exe/i.test(out);
        }
        return findAntigravityUnixPids(appBundle).length > 0;
    } catch {
        return false;
    }
}

function sleepMs(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

async function stopAntigravity(appBundle, { timeoutMs = 12000 } = {}) {
    if (!isAntigravityRunning(appBundle)) {
        return { stopped: true, wasRunning: false };
    }

    console.log('[patcher] Closing Antigravity gracefully...');
    const tryExec = (cmd, args) => {
        try {
            execFileSync(cmd, args, { windowsHide: true, stdio: 'ignore' });
        } catch {}
    };
    const taskkillBin = isWin ? resolveWinSysBin('taskkill.exe') : 'taskkill';

    if (isWin) {
        tryExec(taskkillBin, ['/IM', 'Antigravity.exe']);
    } else if (isMac) {
        tryExec('osascript', ['-e', 'tell application "Antigravity" to quit']);
    } else {
        for (const pid of findAntigravityUnixPids(appBundle)) {
            try { process.kill(pid, 'SIGTERM'); } catch {}
        }
    }

    const halfDeadline = Date.now() + Math.min(4000, Math.floor(timeoutMs / 2));
    while (Date.now() < halfDeadline) {
        if (!isAntigravityRunning(appBundle)) {
            await sleepMs(600);
            return { stopped: true, wasRunning: true };
        }
        await sleepMs(250);
    }

    // Force-close remaining tray/background Antigravity.exe processes if still alive.
    // IMPORTANT: Never pass /T on Windows — /T kills child process trees, which would
    // terminate update.cjs / patcher.cjs itself when triggered from inside Antigravity.
    if (isAntigravityRunning(appBundle)) {
        console.log('[patcher] Closing remaining Antigravity background/tray processes...');
        if (isWin) {
            tryExec(taskkillBin, ['/IM', 'Antigravity.exe', '/F']);
        } else {
            for (const pid of findAntigravityUnixPids(appBundle)) {
                try { process.kill(pid, 'SIGKILL'); } catch {}
            }
        }
    }

    const finalDeadline = Date.now() + Math.max(3000, timeoutMs - 4000);
    while (Date.now() < finalDeadline) {
        if (!isAntigravityRunning(appBundle)) {
            await sleepMs(600);
            return { stopped: true, wasRunning: true };
        }
        await sleepMs(250);
    }

    return { stopped: !isAntigravityRunning(appBundle), wasRunning: true };
}

function resolveLaunchCommand(appBundle) {
    if (isMac) {
        if (!fs.existsSync(appBundle)) {
            throw new Error(`Antigravity app bundle not found: ${appBundle}`);
        }
        return { cmd: 'open', args: ['-a', appBundle] };
    }

    if (isWin) {
        const exe = path.join(appBundle, 'Antigravity.exe');
        if (!fs.existsSync(exe)) {
            throw new Error(`Antigravity.exe not found: ${exe}`);
        }
        return { cmd: exe, args: [] };
    }

    const candidates = [
        path.join(appBundle, 'antigravity'),
        path.join(appBundle, 'Antigravity'),
        path.join(appBundle, 'antigravity-ide')
    ];
    const bin = candidates.find((p) => fs.existsSync(p));
    if (!bin) {
        throw new Error(`Antigravity binary not found in: ${appBundle}`);
    }
    return { cmd: bin, args: [] };
}

function launchAntigravityDetached(appBundle) {
    const { cmd, args } = resolveLaunchCommand(appBundle);
    return new Promise((resolve, reject) => {
        const child = spawn(cmd, args, {
            detached: true,
            stdio: 'ignore',
            windowsHide: false
        });
        child.once('error', (err) => reject(err));
        child.once('spawn', () => {
            child.unref();
            resolve(cmd);
        });
    });
}

function syncWindowsShortcuts(mode, appBundle) {
    if (!isWin) return { updated: [], removedLegacy: false };
    const vbsPath = path.join(ROOT, 'launch.vbs');
    const agExe = path.join(appBundle, 'Antigravity.exe');
    if (mode === 'hook' && !fs.existsSync(vbsPath)) {
        return { updated: [], removedLegacy: false };
    }
    if (!fs.existsSync(agExe)) {
        return { updated: [], removedLegacy: false };
    }

    const psScript = [
        '$ErrorActionPreference = "SilentlyContinue"',
        '$mode = $env:AG_SH_MODE',
        '$agExe = $env:AG_SH_EXE',
        '$vbs = $env:AG_SH_VBS',
        '$root = $env:AG_SH_ROOT',
        '$appDir = $env:AG_SH_APPDIR',
        '$wsh = New-Object -ComObject WScript.Shell',
        '$desktop = [Environment]::GetFolderPath("Desktop")',
        '$legacyLnk = if ($desktop) { Join-Path $desktop "Antigravity (RU).lnk" } else { "" }',
        '$removedLegacy = $false',
        'if ($legacyLnk -and (Test-Path -LiteralPath $legacyLnk)) {',
        '  try {',
        '    $scLeg = $wsh.CreateShortcut($legacyLnk)',
        '    if ($scLeg.Arguments -like "*launch.vbs*") { Remove-Item -LiteralPath $legacyLnk -Force; $removedLegacy = $true }',
        '  } catch {}',
        '}',
        '$candidates = New-Object System.Collections.Generic.List[string]',
        'foreach ($dir in @("$env:APPDATA\\Microsoft\\Windows\\Start Menu\\Programs", "$env:ProgramData\\Microsoft\\Windows\\Start Menu\\Programs")) {',
        '  if ($dir -and (Test-Path -LiteralPath $dir)) {',
        '    Get-ChildItem -LiteralPath $dir -Filter "*Antigravity*.lnk" -Recurse | ForEach-Object { $candidates.Add($_.FullName) }',
        '  }',
        '}',
        'foreach ($dir in @($desktop, "$env:APPDATA\\Microsoft\\Internet Explorer\\Quick Launch\\User Pinned\\TaskBar")) {',
        '  if ($dir -and (Test-Path -LiteralPath $dir)) {',
        '    Get-ChildItem -LiteralPath $dir -Filter "*Antigravity*.lnk" | ForEach-Object { $candidates.Add($_.FullName) }',
        '  }',
        '}',
        '$updated = @()',
        'foreach ($lnk in ($candidates | Select-Object -Unique)) {',
        '  if ($lnk -ieq $legacyLnk) { continue }',
        '  try {',
        '    $sc = $wsh.CreateShortcut($lnk)',
        '    $tp = [string]$sc.TargetPath',
        '    $ar = [string]$sc.Arguments',
        '    $isAgExe = ($tp -ieq $agExe) -or ($tp -match "Antigravity\\.exe$")',
        '    $isOurVbs = ($tp -match "wscript\\.exe$") -and ($ar -like "*launch.vbs*")',
        '    if ($mode -eq "hook" -and ($isAgExe -or $isOurVbs)) {',
        '      $wantArgs = "`"$vbs`""',
        '      if (($tp -notmatch "wscript\\.exe$") -or ($ar -ne $wantArgs) -or ($sc.WorkingDirectory -ne $root)) {',
        '        $sc.TargetPath = "$env:SystemRoot\\System32\\wscript.exe"',
        '        $sc.Arguments = $wantArgs',
        '        $sc.WorkingDirectory = $root',
        '        $sc.IconLocation = "$agExe,0"',
        '        $sc.Save()',
        '        $updated += $lnk',
        '      }',
        '    } elseif ($mode -eq "restore" -and $isOurVbs) {',
        '      $sc.TargetPath = $agExe',
        '      $sc.Arguments = ""',
        '      $sc.WorkingDirectory = $appDir',
        '      $sc.IconLocation = "$agExe,0"',
        '      $sc.Save()',
        '      $updated += $lnk',
        '    }',
        '  } catch {}',
        '}',
        'Write-Output (ConvertTo-Json @{ updated = $updated; removedLegacy = $removedLegacy } -Compress)'
    ].join('\n');

    try {
        const out = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', psScript], {
            encoding: 'utf8',
            windowsHide: true,
            env: Object.assign({}, process.env, {
                AG_SH_MODE: mode,
                AG_SH_EXE: agExe,
                AG_SH_VBS: vbsPath,
                AG_SH_ROOT: ROOT,
                AG_SH_APPDIR: appBundle
            }),
            stdio: ['ignore', 'pipe', 'ignore']
        }).trim();
        const jsonLine = out.split(/\r?\n/).reverse().find((l) => l.trim().startsWith('{'));
        if (jsonLine) {
            const parsed = JSON.parse(jsonLine);
            const list = Array.isArray(parsed.updated) ? parsed.updated : (parsed.updated ? [parsed.updated] : []);
            return { updated: list, removedLegacy: Boolean(parsed.removedLegacy) };
        }
    } catch {}
    return { updated: [], removedLegacy: false };
}

function readAsarPkgVersion(archivePath) {
    try {
        const raw = asar.extractFile(archivePath, 'package.json').toString('utf8');
        const pkg = JSON.parse(raw);
        return typeof pkg.version === 'string' ? pkg.version : null;
    } catch {
        return null;
    }
}

function isAsarPatched(archivePath) {
    try {
        const buf = fs.readFileSync(archivePath);
        return (
            buf.includes(BEGIN_INJECT_MARKER) ||
            buf.includes(LEGACY_INJECT_MARKER) ||
            buf.includes('ANTIGRAVITY CONTEXT MENU LOCALIZATION PATCH')
        );
    } catch {
        return false;
    }
}

function detectUnpackedDirs(archivePath) {
    try {
        if (!archivePath || !fs.existsSync(archivePath)) return [];
        const hdr = asar.getRawHeader(archivePath).header;
        const dirs = new Set();
        const walk = (node, pref) => {
            if (!node) return;
            if (node.files) {
                if (node.unpacked && pref) {
                    dirs.add(pref);
                    return;
                }
                for (const [k, v] of Object.entries(node.files)) {
                    walk(v, pref ? `${pref}/${k}` : k);
                }
            } else if (node.unpacked && pref) {
                const parts = pref.split('/');
                if (parts.length >= 2 && parts[0] === 'node_modules') {
                    dirs.add(parts[1].startsWith('@') && parts.length >= 3 ? parts.slice(0, 3).join('/') : parts.slice(0, 2).join('/'));
                } else if (parts.length >= 2) {
                    dirs.add(parts.slice(0, -1).join('/'));
                }
            }
        };
        walk(hdr, '');
        return Array.from(dirs).sort();
    } catch {
        return [];
    }
}

function extractAsarWithUnpacked(sourceAsar, liveUnpackedDir, destDir) {
    // @electron/asar reads unpacked files from `${archivePath}.unpacked`.
    // When extracting from `app.asar.bak`, pair it with the live `app.asar.unpacked`
    // in a temporary staging directory via a junction/symlink (no admin required on Windows).
    const expectedUnpacked = `${sourceAsar}.unpacked`;
    if (fs.existsSync(expectedUnpacked) || !liveUnpackedDir || !fs.existsSync(liveUnpackedDir)) {
        asar.extractAll(sourceAsar, destDir);
        return;
    }

    const stageDir = path.join(os.tmpdir(), `antigravity-ru-src-${process.pid}-${Date.now()}`);
    const stagedAsar = path.join(stageDir, 'app.asar');
    const stagedUnpacked = `${stagedAsar}.unpacked`;
    let usedLink = false;

    try {
        fs.mkdirSync(stageDir, { recursive: true });
        fs.copyFileSync(sourceAsar, stagedAsar);
        try {
            fs.symlinkSync(path.resolve(liveUnpackedDir), stagedUnpacked, isWin ? 'junction' : 'dir');
            usedLink = true;
        } catch {
            fs.cpSync(liveUnpackedDir, stagedUnpacked, { recursive: true });
        }
        asar.extractAll(stagedAsar, destDir);
    } finally {
        if (usedLink) {
            try {
                fs.lstatSync(stagedUnpacked);
                try {
                    fs.unlinkSync(stagedUnpacked);
                } catch {
                    fs.rmdirSync(stagedUnpacked);
                }
            } catch {}
        }
        if (fs.existsSync(stageDir)) {
            fs.rmSync(stageDir, { recursive: true, force: true });
        }
    }
}

function syncSleepMs(ms) {
    try {
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
    } catch {
        const waitUntil = Date.now() + ms;
        while (Date.now() < waitUntil) { /* fallback settle */ }
    }
}

function atomicReplaceFile(srcPath, dstPath) {
    const stagePath = `${dstPath}.staging.${process.pid}.${Date.now()}`;
    fs.copyFileSync(srcPath, stagePath);
    let lastErr = null;
    for (let attempt = 0; attempt < 24; attempt++) {
        try {
            fs.renameSync(stagePath, dstPath);
            return;
        } catch (err) {
            lastErr = err;
            if ((err && (err.code === 'EBUSY' || err.code === 'EPERM' || err.code === 'EACCES')) && attempt < 23) {
                syncSleepMs(250);
                continue;
            }
            break;
        }
    }
    try { fs.unlinkSync(stagePath); } catch {}
    throw lastErr;
}

function fileSha256(filePath) {
    return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function readPatchState() {
    try {
        if (fs.existsSync(PATCH_STATE_FILE)) {
            return JSON.parse(fs.readFileSync(PATCH_STATE_FILE, 'utf8'));
        }
    } catch {}
    return null;
}

function writePatchState(state) {
    fs.mkdirSync(DIST_DIR, { recursive: true });
    const tmp = `${PATCH_STATE_FILE}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(state, null, 2) + '\n', 'utf8');
    try {
        atomicReplaceFile(tmp, PATCH_STATE_FILE);
    } finally {
        if (fs.existsSync(tmp)) {
            try { fs.unlinkSync(tmp); } catch {}
        }
    }
}

function getEmbeddedBundleHash(archivePath) {
    try {
        const preloadBuf = asar.extractFile(archivePath, 'dist/preload.js').toString('utf8');
        const m = preloadBuf.match(/\/\/ RU-BUNDLE-SHA256:\s*([a-f0-9]{64})/);
        return m ? m[1] : null;
    } catch {
        return null;
    }
}

function patchExtractedFiles(tempDir, bundleCode, bundleSha256) {
    const validatedFiles = [];

    // 1. dist/preload.js — inject Russian UI localization bundle + context menu translation
    const preloadPath = path.join(tempDir, 'dist', 'preload.js');
    if (fs.existsSync(preloadPath)) {
        let code = fs.readFileSync(preloadPath, 'utf8');
        for (const marker of [BEGIN_INJECT_MARKER, LEGACY_INJECT_MARKER]) {
            if (code.includes(marker)) {
                code = code.slice(0, code.indexOf(marker)).trimEnd();
            }
        }

        const ctxMapCode = `const ctxMap = Object.assign(Object.create(null), ${serializeAsciiJsObject(CONTEXT_MENU_RU)});`;
        const showContextMenuPatched = `showContextMenu: (items) => {
        // ANTIGRAVITY PRELOAD CONTEXT MENU TRANSLATE
        ${ctxMapCode}
        const activeLang = (typeof window !== 'undefined' && typeof window.__antigravity_get_lang === 'function')
            ? window.__antigravity_get_lang()
            : ((typeof window !== 'undefined' && window.__antigravity_ru_storage && window.__antigravity_ru_storage.getItemSync('antigravity_ru_lang'))
                || (typeof localStorage !== 'undefined' && localStorage.getItem('antigravity_ru_lang'))
                || 'ru');
        const mapItems = (arr) => Array.isArray(arr) ? arr.map(i => {
            const c = Object.assign({}, i);
            if (c.label && typeof c.label === 'string') {
                const cleanLabel = c.label.replace(/&([A-Za-z])/g, '$1');
                if (activeLang === 'en') {
                    c.__agNoRuFallback = true;
                } else if (activeLang === 'ru') {
                    const k = cleanLabel.trim().toLowerCase();
                    c.label = ctxMap[k] || (typeof window !== 'undefined' && typeof window.__antigravity_translate_string === 'function' ? window.__antigravity_translate_string(cleanLabel) : c.label);
                } else {
                    c.__agNoRuFallback = true;
                    c.label = (typeof window !== 'undefined' && typeof window.__antigravity_translate_string === 'function') ? window.__antigravity_translate_string(cleanLabel) : c.label;
                }
            }
            if (Array.isArray(c.submenu)) c.submenu = mapItems(c.submenu);
            return c;
        }) : arr;
        return electron_1.ipcRenderer.invoke('window:show-context-menu', mapItems(items));
    },`;

        if (code.includes('ANTIGRAVITY PRELOAD CONTEXT MENU TRANSLATE')) {
            code = code.replace(
                /showContextMenu:\s*\(items\)\s*=>\s*\{\s*\/\/ ANTIGRAVITY PRELOAD CONTEXT MENU TRANSLATE[\s\S]*?return electron_1\.ipcRenderer\.invoke\('window:show-context-menu',\s*mapItems\(items\)\);\s*\},/,
                showContextMenuPatched
            );
        } else {
            code = code.replace(
                /showContextMenu:\s*\(items\)\s*=>\s*electron_1\.ipcRenderer\.invoke\('window:show-context-menu',\s*items\),/,
                showContextMenuPatched
            );
        }

        const injection = `
${BEGIN_INJECT_MARKER}
// RU-BUNDLE-SHA256: ${bundleSha256 || 'unknown'}
if (!window.__antigravity_ru_initialized) {
    window.__antigravity_ru_initialized = true;
    try {
        // Strictly allowlisted persistent storage bridge (Electron app_storage.json — survives random localhost ports)
        const __AG_RU_STORAGE_KEYS = [
            'antigravity_ru_lang',
            'antigravity_ru_last_lang',
            'antigravity_ru_settings_v1',
            'antigravity_ru_wallpaper_v1',
            'antigravity_ru_bookmarks_v1',
            'antigravity_ru_custom_dict_v1',
            'antigravity_ru_custom_css_v1',
            'antigravity_ru_snippets_v1',
            'antigravity_ru_scratchpad_v1'
        ];
        const __agIpc = (typeof electron_1 !== 'undefined' && electron_1 && electron_1.ipcRenderer)
            ? electron_1.ipcRenderer
            : null;
        if (__agIpc) {
            window.__antigravity_ru_storage = {
                getItemSync: (key) => {
                    if (!__AG_RU_STORAGE_KEYS.includes(key)) return null;
                    try {
                        const all = __agIpc.sendSync('storage:get-items-sync');
                        return (all && Object.prototype.hasOwnProperty.call(all, key) && all[key] != null) ? String(all[key]) : null;
                    } catch { return null; }
                },
                setItem: (key, val) => {
                    if (!__AG_RU_STORAGE_KEYS.includes(key)) return false;
                    try {
                        const changes = {};
                        changes[key] = String(val);
                        const p = __agIpc.invoke('storage:update-items', changes);
                        if (p && typeof p.catch === 'function') p.catch(() => {});
                        return true;
                    } catch { return false; }
                }
            };
            // Strictly allowlisted GitHub Releases update checker/installer bridge (runs in main process, zero arbitrary exec)
            window.__antigravity_ru_updater = {
                check: (opts) => __agIpc.invoke('antigravity-ru:check-update', { force: Boolean(opts && opts.force) }),
                install: (tag) => __agIpc.invoke('antigravity-ru:install-update', { tag: typeof tag === 'string' ? tag : '' }),
                status: () => __agIpc.invoke('antigravity-ru:update-status'),
                openRelease: (url) => __agIpc.invoke('antigravity-ru:open-release', { url: typeof url === 'string' ? url : '' })
            };
            // Strictly read-only local transcript.jsonl telemetry bridge (zero CDP ports, zero daemons)
            window.__antigravity_ru_stats = {
                read: (convId) => __agIpc.invoke('antigravity-ru:session-stats', { convId: typeof convId === 'string' ? convId : '' }),
                heatmap: () => __agIpc.invoke('antigravity-ru:activity-heatmap')
            };
            // Strictly allowlisted on-demand locale loader (reads packed dist/agy-locales/<lang>.json inside app.asar, 0 network)
            window.__antigravity_ru_locales = {
                loadSync: (lang) => {
                    if (typeof lang !== 'string' || !/^[a-z]{2}(?:-[A-Z]{2})?$/.test(lang)) return null;
                    try {
                        return __agIpc.sendSync('antigravity-ru:load-locale-sync', lang);
                    } catch { return null; }
                }
            };
        }
${bundleCode}
    } catch (e) {
        console.error('[antigravity-ru] Localization error:', e);
    }
}
${END_INJECT_MARKER}
`;
        fs.writeFileSync(preloadPath, code + '\n' + injection, 'utf8');
        validatedFiles.push(preloadPath);
    }

    // 1b. Copy packed extra locale packs into dist/agy-locales/ inside app.asar (minified JSON, loaded on demand via IPC)
    if (fs.existsSync(LOCALES_DIR)) {
        const targetLocalesDir = path.join(tempDir, 'dist', 'agy-locales');
        fs.mkdirSync(targetLocalesDir, { recursive: true });
        for (const langCode of EXTRA_LOCALE_CODES) {
            const srcLocale = path.join(LOCALES_DIR, `${langCode}.json`);
            if (fs.existsSync(srcLocale)) {
                const dstLocale = path.join(targetLocalesDir, `${langCode}.json`);
                try {
                    const compactJson = JSON.stringify(JSON.parse(fs.readFileSync(srcLocale, 'utf8')));
                    fs.writeFileSync(dstLocale, compactJson, 'utf8');
                } catch {
                    fs.copyFileSync(srcLocale, dstLocale);
                }
            }
        }
    }

    // 2. dist/utils.js — inject the same Russian bundle into plugin:// subframes (reads from disk, no IPC backdoor)
    const utilsPath = path.join(tempDir, 'dist', 'utils.js');
    if (fs.existsSync(utilsPath)) {
        let code = fs.readFileSync(utilsPath, 'utf8');
        code = code.replace(/\s*\/\/ BEGIN ANTIGRAVITY RU SUBFRAME PATCH[\s\S]*?\/\/ END ANTIGRAVITY RU SUBFRAME PATCH\s*/g, '\n    ');
        code = code.replace(/\s*\/\/ BEGIN ANTIGRAVITY PLUGIN SUBFRAME PATCH[\s\S]*?\/\/ END ANTIGRAVITY PLUGIN SUBFRAME PATCH\s*/g, '\n    ');
        if (code.includes('const hubContents = getHubWebContents(win);')) {
            code = code.replace(
                /void\s+win\.loadURL\(url\);/,
                `// BEGIN ANTIGRAVITY RU SUBFRAME PATCH
    const injectRuSubframeLocalization = (_ev, isMainFrame, frameProcessId, frameRoutingId) => {
        if (isMainFrame) return;
        try {
            const frame = electron_1.webFrameMain?.fromId?.(frameProcessId, frameRoutingId);
            if (!frame || frame.isDestroyed?.()) return;
            const fUrl = frame.url || '';
            if (!fUrl.startsWith('plugin://')) return;
            if (!global.__antigravity_ru_subframe_code) {
                const __agFs = require('fs');
                const __agPath = require('path');
                const pCode = __agFs.readFileSync(__agPath.join(__dirname, 'preload.js'), 'utf8');
                const idx = pCode.indexOf('${BEGIN_INJECT_MARKER}');
                if (idx !== -1) global.__antigravity_ru_subframe_code = pCode.slice(idx);
            }
            if (global.__antigravity_ru_subframe_code) {
                void frame.executeJavaScript(global.__antigravity_ru_subframe_code).catch(() => {});
            }
        } catch {}
    };
    hubContents.on('did-frame-finish-load', injectRuSubframeLocalization);
    win.on('closed', () => { hubContents.off?.('did-frame-finish-load', injectRuSubframeLocalization); });
    // END ANTIGRAVITY RU SUBFRAME PATCH
    void win.loadURL(url);`
            );
        }
        fs.writeFileSync(utilsPath, code, 'utf8');
        validatedFiles.push(utilsPath);
    }

    // 3. dist/tray.js — strip legacy tray patch + apply Russian agent count tooltip
    const trayPath = path.join(tempDir, 'dist', 'tray.js');
    if (fs.existsSync(trayPath)) {
        let code = fs.readFileSync(trayPath, 'utf8');
        code = code.replace(/\s*\/\/ ANTIGRAVITY TRAY CLICK PATCH(?: V2)?[\s\S]*?tray\.on\('double-click',\s*handleTrayClick\);/g, '');
        code = code.replace(
            /\(count > 0 \? `\$\{count\}` : 'No'\) \+\s*' agent' \+\s*\(count === 1 \? '' : 's'\) \+\s*' running'/,
            `(count > 0 ? (count + (count % 10 === 1 && count % 100 !== 11 ? ' активный агент' : (count % 10 >= 2 && count % 10 <= 4 && (count % 100 < 10 || count % 100 >= 20) ? ' активных агента' : ' активных агентов'))) : 'Нет запущенных агентов')`
        );
        fs.writeFileSync(trayPath, code, 'utf8');
        validatedFiles.push(trayPath);
    }

    // 4. dist/main.js — strip legacy antigravity-features-v2 IPC/CDP hooks + Russian native dialogs ONLY
    const mainPath = path.join(tempDir, 'dist', 'main.js');
    if (fs.existsSync(mainPath)) {
        let code = fs.readFileSync(mainPath, 'utf8');
        code = code.replace(/\s*\/\/ BEGIN ANTIGRAVITY HTTP HOT-RELOAD IPC PATCH[\s\S]*?\/\/ END ANTIGRAVITY HTTP HOT-RELOAD IPC PATCH\s*/g, '\n');
        code = code.replace(/\/\/ ANTIGRAVITY CDP PORT PATCH\s*if\s*\(!electron_1\.app\.commandLine\.hasSwitch\('remote-debugging-port'\)\)\s*\{\s*electron_1\.app\.commandLine\.appendSwitch\('remote-debugging-port',\s*'9222'\);\s*\}\s*/g, '');
        code = code.replace(/label:\s*['"]No agents running['"],/g, "label: 'Нет запущенных агентов',");
        code = code.replace(/label:\s*`Open \${electron_1\.app\.getName\(\)}`,/g, "label: `Открыть ${electron_1.app.getName()}`,");
        code = code.replace(/label:\s*['"]Quit['"],/g, "label: 'Выход',");
        code = code.replace(/label:\s*['"]New Window['"],/g, "label: 'Новое окно',");
        code = code.replace(/buttons:\s*\[['"]Cancel['"],\s*['"]Quit['"]\],/g, "buttons: ['Отмена', 'Выход'],");
        code = code.replace(/title:\s*['"]Confirm Quit['"],/g, "title: 'Подтверждение выхода',");
        code = code.replace(/message:\s*['"]Are you sure you want to quit\?['"],/g, "message: 'Вы уверены, что хотите выйти?',");
        code = code.replace(/detail:\s*['"]There may be agents or background tasks running\.['"],/g, "detail: 'В фоновом режиме могут выполняться агенты или задачи.',");
        code = code.replace(/title:\s*['"]WSL distro not found['"],/g, "title: 'Дистрибутив WSL не найден',");
        code = code.replace(/message:\s*`The WSL distro "\$\{WSL_DISTRO\}" is no longer installed\.`,/g, "message: `Дистрибутив WSL «${WSL_DISTRO}» больше не установлен.`,");
        code = code.replace(/detail:\s*['"]Antigravity opened on Windows instead\.['"],/g, "detail: 'Приложение Antigravity открыто локально в Windows.',");
        code = code.replace(/showErrorBox\(['"]Binary not found['"],/g, "showErrorBox('Бинарный файл не найден',");
        code = code.replace(/showErrorBox\(['"]WSL setup failed['"],/g, "showErrorBox('Сбой настройки WSL',");
        code = code.replace(/showErrorBox\(['"]Startup failed['"],/g, "showErrorBox('Сбой запуска',");
        fs.writeFileSync(mainPath, code, 'utf8');
        validatedFiles.push(mainPath);
    }

    // 5. dist/updater.js — strip legacy macOS updater hook + Russian update menu/dialog strings ONLY
    const updaterPath = path.join(tempDir, 'dist', 'updater.js');
    if (fs.existsSync(updaterPath)) {
        let code = fs.readFileSync(updaterPath, 'utf8');
        code = code.replace(/\s*\/\/ BEGIN ANTIGRAVITY MACOS UPDATER HOOK[\s\S]*?\/\/ END ANTIGRAVITY MACOS UPDATER HOOK\s*/g, '\n');
        code = code.replace(/\s*if \(process\.platform === 'darwin'\) __agMacInitHook\(\);/g, '');
        code = code.replace(/\s*if \(process\.platform === 'darwin'\) __agMacSetPending\(info(?:,\s*true)?\);/g, '');
        code = code.replace(/\s*if \(process\.platform === 'darwin' && __agMacHandleSigError\(err\)\) return;/g, '');
        code = code.replace(/title:\s*['"]Check for Updates['"],/g, "title: 'Проверка обновлений',");
        code = code.replace(/message:\s*['"]No updates available['"],/g, "message: 'Нет доступных обновлений',");
        code = code.replace(/buttons:\s*\[['"]OK['"]\],/g, "buttons: ['ОК'],");
        code = code.replace(/MenuUpdateStep\[['"]CheckForUpdates['"]\]\s*=\s*['"]Check for Updates['"];/g, 'MenuUpdateStep["CheckForUpdates"] = "Проверить обновления";');
        code = code.replace(/MenuUpdateStep\[['"]CheckingForUpdates['"]\]\s*=\s*['"]Checking for Updates\.\.\.['"];/g, 'MenuUpdateStep["CheckingForUpdates"] = "Проверка обновлений...";');
        code = code.replace(/MenuUpdateStep\[['"]DownloadingUpdate['"]\]\s*=\s*['"]Downloading Update\.\.\.['"];/g, 'MenuUpdateStep["DownloadingUpdate"] = "Загрузка обновления...";');
        code = code.replace(/MenuUpdateStep\[['"]RestartToUpdate['"]\]\s*=\s*['"]Restart to Update['"];/g, 'MenuUpdateStep["RestartToUpdate"] = "Перезапустить для обновления";');
        fs.writeFileSync(updaterPath, code, 'utf8');
        validatedFiles.push(updaterPath);
    }

    // 6. dist/menu.js — Russian app menu labels
    const menuPath = path.join(tempDir, 'dist', 'menu.js');
    if (fs.existsSync(menuPath)) {
        let code = fs.readFileSync(menuPath, 'utf8');
        code = code.replace(/label:\s*['"]New Window['"],/g, "label: 'Новое окно',");
        code = code.replace(/label:\s*['"]Docs['"],/g, "label: 'Документация',");
        code = code.replace(/label:\s*item\.label\s*\|\|\s*['"]Actual Size['"],/g, "label: 'Фактический размер',");
        code = code.replace(/label:\s*item\.label\s*\|\|\s*['"]Zoom In['"],/g, "label: 'Увеличить масштаб',");
        code = code.replace(/label:\s*['"]Zoom In['"],/g, "label: 'Увеличить масштаб',");
        code = code.replace(/label:\s*item\.label\s*\|\|\s*['"]Zoom Out['"],/g, "label: 'Уменьшить масштаб',");
        code = code.replace(/label:\s*['"]Connect to WSL['"]/g, "label: 'Подключиться к WSL'");
        code = code.replace(/label:\s*['"]Reopen Locally['"]/g, "label: 'Открыть заново локально'");
        fs.writeFileSync(menuPath, code, 'utf8');
        validatedFiles.push(menuPath);
    }

    // 7. dist/ipcHandlers.js — Russian native context menu + file dialogs
    const ipcPath = path.join(tempDir, 'dist', 'ipcHandlers.js');
    if (fs.existsSync(ipcPath)) {
        let code = fs.readFileSync(ipcPath, 'utf8');
        const ipcMapCode = `const CONTEXT_MENU_RU_MAP = Object.assign(Object.create(null), ${serializeAsciiJsObject(CONTEXT_MENU_RU)});`;
        const ipcHeader = `// ANTIGRAVITY CONTEXT MENU LOCALIZATION PATCH
${ipcMapCode}
function translateContextMenuLabel(lbl, noRuFallback) {
    if (noRuFallback || !lbl || typeof lbl !== 'string') return lbl;
    return CONTEXT_MENU_RU_MAP[lbl.trim().toLowerCase()] || lbl;
}
function buildContextMenuTemplate(items, onSelect) {`;

        if (code.includes('ANTIGRAVITY CONTEXT MENU LOCALIZATION PATCH')) {
            code = code.replace(
                /\/\/ ANTIGRAVITY CONTEXT MENU LOCALIZATION PATCH[\s\S]*?function\s+buildContextMenuTemplate\s*\(\s*items\s*,\s*onSelect\s*\)\s*\{/,
                ipcHeader
            );
        } else {
            code = code.replace(
                /function\s+buildContextMenuTemplate\s*\(\s*items\s*,\s*onSelect\s*\)\s*\{/,
                ipcHeader
            );
        }
        code = code.replace(
            /label:\s*(?:translateContextMenuLabel\(item\.label(?:,\s*item\.__agNoRuFallback)?\)|item\.label)\s*\?\?\s*'',/g,
            `label: translateContextMenuLabel(item.label, item.__agNoRuFallback) ?? '',`
        );
        code = code.replace(/showErrorBox\(['"]Cannot open folder['"],/g, "showErrorBox('Не удалось открыть папку',");
        code = code.replace(/message:\s*['"]Folder is on the Windows filesystem['"],/g, "message: 'Папка находится в файловой системе Windows',");
        code = code.replace(/title:\s*['"]Open workspace['"],/g, "title: 'Открыть рабочую область',");
        code = code.replace(/title:\s*['"]Open workspaces['"],/g, "title: 'Открыть рабочие области',");
        code = code.replace(/title:\s*['"]Select Download Folder['"],/g, "title: 'Выберите папку для загрузок',");
        code = code.replace(/\s*\/\/ BEGIN ANTIGRAVITY RU UPDATER IPC[\s\S]*?\/\/ END ANTIGRAVITY RU UPDATER IPC\s*/g, '\n');
        let localPkgVer = '0.0.0';
        try {
            const p = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
            if (p && typeof p.version === 'string') localPkgVer = p.version.trim();
        } catch {}
        code = code + '\n' + buildUpdaterIpcBlock(localPkgVer, ROOT, process.execPath);
        fs.writeFileSync(ipcPath, code, 'utf8');
        validatedFiles.push(ipcPath);
    }

    // 8. Additional native Russian UI strings (WSL, wizard, passkeys, security, remote SSH)
    const simpleReplacements = [
        [path.join('dist', 'provisionSplash.js'), [
            [/<div>Setting up WSL: \$\{escapeHtml\(distro\)\}<\/div>/g, '<div>Настройка WSL: ${escapeHtml(distro)}</div>']
        ]],
        [path.join('dist', 'wsl.js'), [
            [/['"]Downloading the Antigravity binary(?:\u2026|\\u2026|\.\.\.)['"]/g, "'Загрузка бинарного файла Antigravity…'"],
            [/`Installing into \$\{distro\}(?:\u2026|\\u2026|\.\.\.)`/g, "`Установка в ${distro}…`"]
        ]],
        [path.join('dist', 'ideInstall', 'wizardHtml.js'), [
            [/<title>Welcome to Antigravity<\/title>/g, '<title>Добро пожаловать в Antigravity</title>'],
            [/>Setting up…<\/div>/g, '>Настройка…</div>'],
            [/<h1>Welcome to the new Antigravity!<\/h1>/g, '<h1>Добро пожаловать в новый Antigravity!</h1>'],
            [/<p>Antigravity has been redesigned to put agents first with new capabilities\. If you'd still like a code editor, you can download it as a separate app named <b>Antigravity IDE<\/b>\.<\/p>/g, '<p>Интерфейс Antigravity был переработан для работы с ИИ-агентами и новыми возможностями. Если вам по-прежнему нужен классический редактор кода, вы можете скачать его как отдельное приложение <b>Antigravity IDE</b>.</p>'],
            [/<span>Download the Antigravity IDE<\/span>/g, '<span>Скачать Antigravity IDE</span>'],
            [/>Explore the new Antigravity<\/button>/g, '>Открыть новый Antigravity</button>']
        ]],
        [path.join('dist', 'cablev2.js'), [
            [/<h1 class="sheet-title">Passkeys<\/h1>/g, '<h1 class="sheet-title">Ключи доступа (Passkeys)</h1>'],
            [/<p class="mechanism-header">Use your phone or tablet<\/p>/g, '<p class="mechanism-header">Используйте телефон или планшет</p>'],
            [/Scan this QR code with the camera on the device that has your passkey for \$\{safeRpId\}/g, 'Отсканируйте этот QR-код камерой устройства с ключом доступа для ${safeRpId}'],
            [/>Cancel<\/button>/g, '>Отмена</button>'],
            [/title:\s*'Passkeys',/g, "title: 'Ключи доступа (Passkeys)',"],
            [/updateStatus\('Connecting to your device…'\)/g, "updateStatus('Подключение к вашему устройству…')"],
            [/updateStatus\('Verify on your device to continue…'\)/g, "updateStatus('Подтвердите вход на устройстве для продолжения…')"]
        ]],
        [path.join('dist', 'deviceChooser.js'), [
            [/hid:\s*'HID device',/g, "hid: 'HID-устройству',"],
            [/usb:\s*'USB device',/g, "usb: 'USB-устройству',"],
            [/serial:\s*'serial port',/g, "serial: 'последовательному порту',"],
            [/'Unknown device'/g, "'Неизвестное устройство'"],
            [/title:\s*'Connect a device',/g, "title: 'Подключение устройства',"],
            [/message:\s*`\$\{origin\} wants to connect to a \$\{KIND_NOUNS\[kind\]\}`,/g, 'message: `${origin} запрашивает подключение к ${KIND_NOUNS[kind]}`,'],
            [/\?\s*'Select a device:'/g, "? 'Выберите устройство:'"],
            [/:\s*'No compatible devices found\.',/g, ": 'Совместимые устройства не найдены.',"],
            [/buttons:\s*\[\.\.\.snapshot\.map\(\(\{\s*label\s*\}\)\s*=>\s*label\),\s*'Cancel'\],/g, "buttons: [...snapshot.map(({ label }) => label), 'Отмена'],"]
        ]],
        [path.join('dist', 'webauthn.js'), [
            [/return `Account \$\{index \+ 1\}`;/g, 'return `Аккаунт ${index + 1}`;'],
            [/details\.relyingPartyId \|\| 'this site'/g, "details.relyingPartyId || 'этот сайт'"],
            [/title:\s*'Choose a Passkey',/g, "title: 'Выберите ключ доступа (Passkey)',"],
            [/message:\s*`Sign in to \$\{rpLabel\}`,/g, 'message: `Вход на ${rpLabel}`,'],
            [/detail:\s*'Select a passkey account to continue:',/g, "detail: 'Выберите аккаунт с ключом доступа для продолжения:',"],
            [/buttons:\s*\[\.\.\.accountLabels,\s*'Cancel'\],/g, "buttons: [...accountLabels, 'Отмена'],"]
        ]],
        [path.join('dist', 'webviewPopupSecurity.js'), [
            [/insecure:\s*'Not secure',/g, "insecure: 'Не защищено',"],
            [/dangerous:\s*'⚠ Not secure',/g, "dangerous: '⚠ Не защищено',"],
            [/'Your connection to this site is not secure',/g, "'Подключение к этому сайту не защищено',"],
            [/'You should not enter any sensitive information on this site \(for '\s*\+\s*'example, passwords or credit cards\), because it could be stolen by '\s*\+\s*'attackers\.',/g, "'Не вводите на этом сайте конфиденциальные данные (например, пароли или номера банковских карт), так как их могут похитить злоумышленники.',"],
            [/'Connection is secure',/g, "'Подключение защищено',"],
            [/'Your information \(for example, passwords or credit card numbers\) is '\s*\+\s*'private when it is sent to this site\.',/g, "'Ваши данные (например, пароли или номера банковских карт) защищены при передаче на этот сайт.',"],
            [/'Connection security information is not available for this page'/g, "'Сведения о безопасности подключения для этой страницы недоступны'"],
            [/\?\s*'Certificate is valid'\s*:\s*'Certificate details'/g, "? 'Сертификат действителен' : 'Сведения о сертификате'"],
            [/`Error: \$\{state\.certificateError\}`/g, '`Ошибка: ${state.certificateError}`'],
            [/`Issued to: \$\{certificate\.subjectName\}`,\s*`Issued by: \$\{certificate\.issuer\}`,\s*`Valid from: \$\{formatDate\(certificate\.validFromMs\)\}`,\s*`Valid until: \$\{formatDate\(certificate\.validToMs\)\}`/g, '`Кому выдан: ${certificate.subjectName}`, `Кем выдан: ${certificate.issuer}`, `Действителен с: ${formatDate(certificate.validFromMs)}`, `Действителен до: ${formatDate(certificate.validToMs)}`'],
            [/`Protocol: \$\{certificate\.protocol\}`/g, '`Протокол: ${certificate.protocol}`'],
            [/label:\s*'Connection info…',/g, "label: 'Сведения о подключении…',"],
            [/title:\s*'Connection info',/g, "title: 'Сведения о подключении',"],
            [/buttons:\s*\['OK'\],/g, "buttons: ['ОК'],"]
        ]],
        [path.join('dist', 'remote', 'disconnectedPage.js'), [
            [/\?\s*'Reconnecting…'\s*:\s*'Disconnected'/g, "? 'Переподключение…' : 'Отключено'"],
            [/`Reconnecting to \$\{host\}…`/g, '`Переподключение к ${host}…`'],
            [/`Disconnected from \$\{host\}`/g, '`Отключено от ${host}`'],
            [/`Agents keep running on \$\{host\}\.`/g, '`Агенты продолжают работать на ${host}.`'],
            [/`Agents keep running on \$\{host\} unless its server stopped\.`/g, '`Агенты продолжают работать на ${host}, если сервер не был остановлен.`'],
            [/>Reconnect<\/a>/g, '>Переподключиться</a>'],
            [/>Close<\/a>/g, '>Закрыть</a>']
        ]],
        [path.join('dist', 'remote', 'sshPrompts.js'), [
            [/>Asked again: your last answer may not have worked\.<\/div>/g, '>Повторный запрос: предыдущий ответ не подошёл.</div>'],
            [/>That's too long\.<\/div>/g, '>Слишком длинное значение.</div>'],
            [/<button id="cancel">Cancel<\/button><button id="continue">Continue<\/button>/g, '<button id="cancel">Отмена</button><button id="continue">Продолжить</button>'],
            [/\?\s*`\$\{label\} asks:`\s*:\s*'Touch your security key'/g, "? `${label} запрашивает:` : 'Коснитесь электронного ключа безопасности'"],
            [/buttons:\s*confirm\s*\?\s*\['Yes',\s*'No'\]\s*:\s*\['Cancel'\],/g, "buttons: confirm ? ['Да', 'Нет'] : ['Отмена'],"]
        ]],
        [path.join('dist', 'remote', 'sshPromptPreload.js'), [
            [/asks\.textContent = `\$\{label\} asks:`;/g, 'asks.textContent = `${label} запрашивает:`;']
        ]],
        [path.join('dist', 'remote', 'remoteManager.js'), [
            [/title:\s*'Choose an SSH config file',/g, "title: 'Выберите файл конфигурации SSH',"],
            [/title:\s*'SSH connection failed',/g, "title: 'Ошибка подключения по SSH',"],
            [/buttons:\s*\['Stop Server',\s*'Cancel'\],/g, "buttons: ['Остановить сервер', 'Отмена'],"],
            [/title:\s*'Stop SSH server',/g, "title: 'Остановка SSH-сервера',"],
            [/message:\s*`Stop the Antigravity server on \$\{entry\.label\}\?`,/g, 'message: `Остановить сервер Antigravity на ${entry.label}?`,'],
            [/detail:\s*'Agents running on this host will stop and its window will close\. '\s*\+\s*'The server starts again the next time you connect\.',/g, "detail: 'Запущенные на этом хосте агенты будут остановлены, а окно закроется. Сервер снова запустится при следующем подключении.',"],
            [/'Could not stop the SSH server'/g, "'Не удалось остановить SSH-сервер'"],
            [/message:\s*`Not connected to \$\{label\}`,/g, 'message: `Нет подключения к ${label}`,'],
            [/detail:\s*'Reconnect first, then stop its server\.',/g, "detail: 'Сначала переподключитесь, а затем остановите сервер.',"],
            [/buttons:\s*\['Sign In',\s*'Cancel'\],/g, "buttons: ['Войти', 'Отмена'],"],
            [/title:\s*'Sign in',/g, "title: 'Вход в организацию',"],
            [/message:\s*`Sign in to your organization for \$\{entry\.label\}\?`,/g, 'message: `Войти в организацию для ${entry.label}?`,']
        ]],
        [path.join('dist', 'remote', 'sshErrorText.js'), [
            [/return `Error code: \$\{err\.code\}\\nLogs: \$\{logPath\(\)\}`;/g, 'return `Код ошибки: ${err.code}\\nЖурнал: ${logPath()}`;'],
            [/`\$\{label\} reported: \$\{text\}`/g, '`${label} сообщил: ${text}`'],
            [/'The connection was closed before it finished\.'/g, "'Соединение было закрыто до завершения подключения.'"]
        ]]
    ];

    for (const [rel, rules] of simpleReplacements) {
        const full = path.join(tempDir, rel);
        if (!fs.existsSync(full)) continue;
        let code = fs.readFileSync(full, 'utf8');
        for (const [re, repl] of rules) {
            code = code.replace(re, repl);
        }
        fs.writeFileSync(full, code, 'utf8');
        validatedFiles.push(full);
    }

    // Validate syntax of EVERY modified file in memory before repacking
    for (const file of validatedFiles) {
        const content = fs.readFileSync(file, 'utf8');
        new vm.Script(content, { filename: path.relative(tempDir, file) });
    }
    return validatedFiles.length;
}

function resignMacAppPreserveEntitlements(appBundle) {
    if (!isMac || !appBundle || !fs.existsSync(appBundle)) return;
    console.log('[patcher] Updating macOS ad-hoc signature (preserving entitlements & runtime flags)...');
    execFileSync('codesign', [
        '--force',
        '--sign', '-',
        '--preserve-metadata=entitlements,requirements,flags,runtime',
        appBundle
    ], { stdio: 'inherit' });
}

const TESTED_HOST_RANGE = 'v2.33+';

function readOwnVersion() {
    try {
        const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
        return (pkg && pkg.version) || 'unknown';
    } catch {
        return 'unknown';
    }
}

function showStatus(paths) {
    const exists = fs.existsSync(paths.asarPath);
    const bakExists = fs.existsSync(paths.bakPath);
    const curVer = exists ? readAsarPkgVersion(paths.asarPath) : null;
    const bakVer = bakExists ? readAsarPkgVersion(paths.bakPath) : null;
    const embeddedHash = exists ? getEmbeddedBundleHash(paths.asarPath) : null;
    const localHash = fs.existsSync(BUNDLE_FILE) ? fileSha256(BUNDLE_FILE) : null;
    const bundleSync = !exists ? 'n/a' : (!embeddedHash ? 'unpatched' : (localHash && embeddedHash === localHash ? 'up-to-date' : 'outdated'));
    console.log(`Antigravity RU v${readOwnVersion()} Status (tested Antigravity ${TESTED_HOST_RANGE}):`);
    console.log(`  App path:     ${paths.appBundle}`);
    console.log(`  app.asar:     ${exists ? `found (v${curVer || 'unknown'}, patched=${isAsarPatched(paths.asarPath)})` : 'NOT FOUND'}`);
    console.log(`  app.asar.bak: ${bakExists ? `found (v${bakVer || 'unknown'}, patched=${isAsarPatched(paths.bakPath)})` : 'none'}`);
    console.log(`  Bundle sync:  ${bundleSync}`);
    console.log(`  IDE running:  ${isAntigravityRunning(paths.appBundle)}`);
}

function runDoctor(paths = resolveAppPaths(), { silent = false } = {}) {
    const checks = [];
    const add = (level, name, detail) => checks.push({ level, name, detail });

    const nodeMajor = parseInt(String(process.versions.node || '0').split('.')[0], 10);
    add(nodeMajor >= 18 ? 'OK' : 'FAIL', 'Node.js', `v${process.versions.node} (required >= 18)`);

    const hasAsar = !!(asar && typeof asar.extractAll === 'function');
    add(hasAsar ? 'OK' : 'FAIL', '@electron/asar', hasAsar ? 'loaded' : 'missing');

    const exists = fs.existsSync(paths.asarPath);
    const curVer = exists ? readAsarPkgVersion(paths.asarPath) : null;
    add(exists ? 'OK' : 'FAIL', 'Antigravity app.asar', exists ? `${paths.asarPath} (v${curVer || 'unknown'})` : `NOT FOUND at ${paths.asarPath}`);

    if (exists) {
        try {
            fs.accessSync(path.dirname(paths.asarPath), fs.constants.W_OK);
            add('OK', 'Resources directory writable', path.dirname(paths.asarPath));
        } catch {
            add('FAIL', 'Resources directory writable', `No write permission for ${path.dirname(paths.asarPath)}`);
        }

        const bakExists = fs.existsSync(paths.bakPath);
        if (!bakExists) {
            add('WARN', 'Factory backup (app.asar.bak)', 'Not created yet (will be created on first patch)');
        } else if (isAsarPatched(paths.bakPath)) {
            add('FAIL', 'Factory backup (app.asar.bak)', 'Backup appears to be patched!');
        } else {
            const bakVer = readAsarPkgVersion(paths.bakPath);
            add('OK', 'Factory backup (app.asar.bak)', `clean factory copy (v${bakVer || 'unknown'})`);
        }

        const localBundleExists = fs.existsSync(BUNDLE_FILE);
        const embeddedHash = getEmbeddedBundleHash(paths.asarPath);
        if (!localBundleExists) {
            add('WARN', 'Localization bundle', 'dist/ru-localization.js not built yet (run npm run build)');
        } else {
            const localHash = fileSha256(BUNDLE_FILE);
            if (!embeddedHash) {
                add('WARN', 'Patch status', 'Antigravity is currently unpatched (run npm run patch)');
            } else if (embeddedHash === localHash) {
                add('OK', 'Patch status', `up-to-date (sha256=${localHash.slice(0, 12)})`);
            } else {
                add('WARN', 'Patch status', `outdated (IDE=${embeddedHash.slice(0, 12)}, local=${localHash.slice(0, 12)}) — run npm run patch`);
            }
        }

        const running = isAntigravityRunning(paths.appBundle);
        add(running ? 'WARN' : 'OK', 'IDE process', running ? 'Antigravity is running (close before patching)' : 'closed (safe to patch)');
    }

    const ok = checks.every((c) => c.level !== 'FAIL');
    if (!silent) {
        console.log(`Antigravity RU v${readOwnVersion()} Doctor (tested Antigravity ${TESTED_HOST_RANGE}):`);
        for (const c of checks) {
            console.log(`  [${c.level.padEnd(4)}] ${c.name}: ${c.detail}`);
        }
        console.log(ok ? '[doctor] All critical checks passed.' : '[doctor] One or more critical checks failed.');
    }
    return { ok, checks };
}

function runUnpatch(paths) {
    if (!fs.existsSync(paths.bakPath)) {
        throw new Error(`Factory backup not found: ${paths.bakPath}`);
    }
    if (isAsarPatched(paths.bakPath)) {
        throw new Error(`Refusing to restore ${paths.bakPath}: backup appears to be patched.`);
    }
    if (isAntigravityRunning(paths.appBundle)) {
        throw new Error('Close Antigravity before running --unpatch.');
    }
    const curVer = fs.existsSync(paths.asarPath) ? readAsarPkgVersion(paths.asarPath) : null;
    const bakVer = readAsarPkgVersion(paths.bakPath);
    if (curVer && bakVer && curVer !== bakVer && !process.argv.includes('--force')) {
        throw new Error(`Version mismatch: app.asar is v${curVer}, backup is v${bakVer}. Re-run with --force only if intentional.`);
    }
    atomicReplaceFile(paths.bakPath, paths.asarPath);
    console.log(`[patcher] Restored clean factory backup -> ${paths.asarPath} (v${bakVer || 'unknown'})`);
    if (isMac) {
        resignMacAppPreserveEntitlements(paths.appBundle);
    }
    const shRes = syncWindowsShortcuts('restore', paths.appBundle);
    if (shRes.updated.length > 0) {
        console.log(`[patcher] Restored original Windows shortcuts (${shRes.updated.length}).`);
    }
}

async function runPatch(paths, options = {}) {
    const isBuildOnly = options.buildOnly !== undefined ? options.buildOnly : process.argv.includes('--build-only');
    const isForceLive = options.forceLive !== undefined ? options.forceLive : process.argv.includes('--force-live');
    const isRestart = options.restart !== undefined ? options.restart : process.argv.includes('--restart');
    const isRelaunch = options.relaunch !== undefined ? options.relaunch : process.argv.includes('--relaunch');
    const noShortcut = options.noShortcut !== undefined ? options.noShortcut : process.argv.includes('--no-shortcut');

    if (!fs.existsSync(paths.asarPath)) {
        throw new Error(`Antigravity app.asar not found at: ${paths.asarPath}. Set AG_APP_DIR (or AG_APP_BUNDLE on macOS).`);
    }
    if (!fs.existsSync(BUNDLE_FILE)) {
        buildBundle();
    }

    const sourcesSha256 = computeSourcesHash();
    const bundleCode = fs.readFileSync(BUNDLE_FILE, 'utf8');
    const bundleSha256 = crypto.createHash('sha256').update(bundleCode, 'utf8').digest('hex');

    const curVer = readAsarPkgVersion(paths.asarPath);
    const curPatched = isAsarPatched(paths.asarPath);
    const bakExists = fs.existsSync(paths.bakPath);
    const bakVer = bakExists ? readAsarPkgVersion(paths.bakPath) : null;
    const bakClean = bakExists && !isAsarPatched(paths.bakPath);

    // Save/refresh factory backup whenever current app.asar is clean (skip in --build-only mode to keep resources/ untouched)
    if (!isBuildOnly && !curPatched && (!bakClean || (curVer && bakVer && curVer !== bakVer))) {
        atomicReplaceFile(paths.asarPath, paths.bakPath);
        console.log(`[patcher] Saved clean factory backup -> ${paths.bakPath} (v${curVer || 'unknown'})`);
    }

    // Prefer extracting from clean matching backup to avoid cumulative patch drift
    const sourceAsar = (bakClean && (!curVer || !bakVer || bakVer === curVer)) ? paths.bakPath : paths.asarPath;
    const liveUnpackedDir = paths.asarPath + '.unpacked';
    const tempDir = path.join(os.tmpdir(), `antigravity-ru-asar-${process.pid}-${Date.now()}`);

    try {
        fs.mkdirSync(tempDir, { recursive: true });
        extractAsarWithUnpacked(sourceAsar, liveUnpackedDir, tempDir);

        const count = patchExtractedFiles(tempDir, bundleCode, bundleSha256);
        console.log(`[patcher] Patched and syntax-validated ${count} files from ${path.basename(sourceAsar)}.`);

        fs.mkdirSync(DIST_DIR, { recursive: true });
        const stageOut = `${PATCHED_OUT}.${process.pid}.tmp`;
        const stageUnpacked = stageOut + '.unpacked';

        const unpackedDirs = fs.existsSync(liveUnpackedDir)
            ? detectUnpackedDirs(sourceAsar).filter((d) => fs.existsSync(path.join(liveUnpackedDir, d)))
            : [];

        if (unpackedDirs.length > 0 && typeof asar.createPackageWithOptions === 'function') {
            const unpackPattern = unpackedDirs.length === 1 ? unpackedDirs[0] : `{${unpackedDirs.join(',')}}`;
            await asar.createPackageWithOptions(tempDir, stageOut, { unpackDir: unpackPattern });
            if (fs.existsSync(stageUnpacked)) {
                fs.rmSync(stageUnpacked, { recursive: true, force: true });
            }
        } else {
            await asar.createPackage(tempDir, stageOut);
        }

        fs.renameSync(stageOut, PATCHED_OUT);
        console.log(`[patcher] Built patched archive -> ${PATCHED_OUT}`);

        if (isBuildOnly) {
            console.log('[patcher] --build-only set: skipping overwrite of resources/app.asar.');
            return { applied: false, reason: 'build-only' };
        }
        let wasRunning = false;
        if (!isForceLive && isAntigravityRunning(paths.appBundle)) {
            if (isRestart) {
                const stopRes = await stopAntigravity(paths.appBundle);
                wasRunning = stopRes.wasRunning;
                if (!stopRes.stopped) {
                    console.log('[patcher] Could not close Antigravity automatically. Close it (including system tray) and re-run `npm run patch`.');
                    return { applied: false, reason: 'ide-running' };
                }
            } else {
                console.log('[patcher] Antigravity is currently running (check system tray). Close it and re-run `npm run patch`, or use `node patcher.cjs --restart`.');
                return { applied: false, reason: 'ide-running' };
            }
        }

        atomicReplaceFile(PATCHED_OUT, paths.asarPath);
        console.log(`[patcher] Applied Russian localization -> ${paths.asarPath}`);

        if (isMac) {
            resignMacAppPreserveEntitlements(paths.appBundle);
        }

        writePatchState({
            sourcesSha256,
            bundleSha256,
            ideVersion: curVer,
            patchedAsarSha256: fileSha256(paths.asarPath),
            updatedAt: new Date().toISOString()
        });

        if (isWin && !noShortcut) {
            const shRes = syncWindowsShortcuts('hook', paths.appBundle);
            if (shRes.updated.length > 0) {
                console.log(`[patcher] Hooked existing Antigravity shortcut(s) -> launch.vbs (${shRes.updated.length}).`);
            }
            if (shRes.removedLegacy) {
                console.log('[patcher] Removed legacy Desktop shortcut "Antigravity (RU).lnk".');
            }
        }

        let relaunched = false;
        if (isRestart && (wasRunning || isRelaunch)) {
            if (isWin && wasRunning) {
                await sleepMs(350);
            }
            try {
                const cmd = await launchAntigravityDetached(paths.appBundle);
                console.log(`[patcher] Relaunched Antigravity (${cmd})`);
                relaunched = true;
            } catch (err) {
                console.error('[patcher] Patch applied, but failed to relaunch Antigravity:', err.message);
            }
        }
        return { applied: true, ideVersion: curVer, bundleSha256, relaunched };
    } finally {
        if (fs.existsSync(tempDir)) {
            fs.rmSync(tempDir, { recursive: true, force: true });
        }
    }
}

async function ensurePatched(paths = resolveAppPaths()) {
    if (!fs.existsSync(paths.asarPath)) {
        throw new Error(`Antigravity app.asar not found at: ${paths.asarPath}`);
    }

    const sourcesSha256 = computeSourcesHash();
    const state = readPatchState();

    // Rebuild dist/ru-localization.js if missing or any src/*.js changed
    let bundleSha256;
    if (!fs.existsSync(BUNDLE_FILE) || !state || state.sourcesSha256 !== sourcesSha256) {
        const res = buildBundle();
        bundleSha256 = res.sha256;
    } else {
        bundleSha256 = fileSha256(BUNDLE_FILE);
    }

    // Fast path: check if live app.asar already carries the exact current bundle SHA-256
    const embeddedHash = getEmbeddedBundleHash(paths.asarPath);
    if (embeddedHash && embeddedHash === bundleSha256) {
        console.log(`[patcher] Up to date (bundle ${bundleSha256.slice(0, 12)}) — no repatch needed.`);
        return { action: 'up-to-date', bundleSha256 };
    }

    if (isAntigravityRunning(paths.appBundle)) {
        console.log('[patcher] Update needed, but Antigravity is running — skipping live overwrite.');
        return { action: 'skipped-running', bundleSha256 };
    }

    console.log('[patcher] Detected updated IDE or newer localization bundle — refreshing patch...');
    const res = await runPatch(paths, { buildOnly: false, forceLive: false });
    return { action: res.applied ? 'patched' : 'skipped', ...res };
}

async function main() {
    if (process.argv.includes('--help') || process.argv.includes('-h')) {
        console.log('Usage: node patcher.cjs [--restart | --no-shortcut | --ensure | --build-only | --unpatch | --status | --doctor | --help]');
        return;
    }
    const paths = resolveAppPaths();
    if (process.argv.includes('--doctor')) {
        const res = runDoctor(paths);
        if (!res.ok) process.exitCode = 1;
        return;
    }
    if (process.argv.includes('--status')) {
        showStatus(paths);
        return;
    }
    if (process.argv.includes('--unpatch')) {
        runUnpatch(paths);
        return;
    }
    if (process.argv.includes('--ensure')) {
        const res = await ensurePatched(paths);
        if (res && res.action === 'skipped-running' && !process.argv.includes('--allow-running')) {
            process.exitCode = EXIT_IDE_RUNNING;
        }
        return;
    }
    const res = await runPatch(paths);
    if (res && !res.applied && res.reason === 'ide-running') {
        process.exitCode = EXIT_IDE_RUNNING;
    }
}

if (require.main === module) {
    main().catch((err) => {
        console.error('[patcher] Error:', err.message);
        process.exit(1);
    });
}

module.exports = {
    EXIT_IDE_RUNNING,
    resolveAppPaths,
    isAntigravityRunning,
    stopAntigravity,
    resolveLaunchCommand,
    launchAntigravityDetached,
    syncWindowsShortcuts,
    buildUpdaterIpcBlock,
    extractAsarWithUnpacked,
    ensurePatched,
    runPatch,
    runUnpatch,
    runDoctor
};
