// Language switching runtime, cross-frame sync, Alt+Shift+L hotkey & GitHub Releases updater
// All visual settings live natively inside official Antigravity Settings (src/native-settings.js);
// zero floating corner capsule and zero legacy overlay popovers.

function broadcastLangToSubframes(lang) {
    if (typeof document === 'undefined' || !document.querySelectorAll) return;
    try {
        const dict = (lang !== 'en' && lang !== 'ru' && typeof loadLocaleDict === 'function')
            ? loadLocaleDict(lang)
            : null;
        const frames = document.querySelectorAll('iframe');
        for (let i = 0; i < frames.length; i++) {
            try {
                if (frames[i] && frames[i].contentWindow) {
                    frames[i].contentWindow.postMessage({ type: 'ANTIGRAVITY_RU_LANG_SYNC', lang, dict }, '*');
                }
            } catch {}
        }
    } catch {}
}

function broadcastSettingsToSubframes(settings) {
    if (typeof document === 'undefined' || !document.querySelectorAll) return;
    try {
        const frames = document.querySelectorAll('iframe');
        for (let i = 0; i < frames.length; i++) {
            try {
                if (frames[i] && frames[i].contentWindow) {
                    frames[i].contentWindow.postMessage({ type: 'ANTIGRAVITY_RU_SETTINGS_SYNC', settings }, '*');
                }
            } catch {}
        }
    } catch {}
}

function applyLanguageMode(nextLang, persist) {
    const normalized = typeof normalizeLanguageCode === 'function'
        ? (normalizeLanguageCode(nextLang) || 'ru')
        : (nextLang === 'en' ? 'en' : 'ru');
    const lang = persist ? setSavedLanguage(normalized) : (currentUiLang = normalized);
    if (!persist && lang !== 'en') {
        lastNonEnLang = lang;
    }

    if (typeof regexTranslationCache !== 'undefined' && typeof regexTranslationCache.clear === 'function') {
        regexTranslationCache.clear();
    }

    if (typeof document !== 'undefined' && document.body) {
        stopObserving();
        restoreOriginalTree();
        if (lang !== 'en') {
            translateTree(document.body);
            startObserving();
        }
    }

    if (persist) {
        broadcastLangToSubframes(lang);
    }

    if (typeof runZenUiDomPass === 'function') runZenUiDomPass();
    if (typeof runPrivacyShieldPass === 'function') runPrivacyShieldPass();
    if (typeof updatePulseDom === 'function') updatePulseDom();
    if (typeof inspectPromptTokenTarget === 'function' && typeof agyTokenMeterState !== 'undefined' && agyTokenMeterState.activeInput) {
        inspectPromptTokenTarget(agyTokenMeterState.activeInput);
    }
    if (typeof syncBookmarkUi === 'function') syncBookmarkUi();
    if (typeof renderSessionStatsUi === 'function') renderSessionStatsUi();
    if (typeof syncTurnMinimap === 'function') syncTurnMinimap();
    if (typeof scanPreviewableCodeBlocks === 'function') scanPreviewableCodeBlocks();
    if (typeof renderQuickChipsBar === 'function') renderQuickChipsBar();
    if (typeof agyChipsState !== 'undefined' && agyChipsState.popOpen && typeof renderQuickChipsPopover === 'function') {
        renderQuickChipsPopover();
    }
    if (typeof secretGuardActiveInput !== 'undefined' && secretGuardActiveInput && typeof inspectEditableTarget === 'function' && typeof document !== 'undefined' && document.getElementById('antigravity-ru-secret-banner')) {
        inspectEditableTarget(secretGuardActiveInput);
    }
    if (typeof closeLiveTranslatePopover === 'function' && typeof agyLiveTrState !== 'undefined' && agyLiveTrState.activeKey) {
        closeLiveTranslatePopover();
    }
    if (typeof document !== 'undefined' && document.querySelectorAll) {
        const isRuMode = lang === 'ru';
        const pvCards = document.querySelectorAll('.agy-ru-preview-card');
        for (let i = 0; i < pvCards.length; i++) {
            const card = pvCards[i];
            const k = (card.getAttribute && card.getAttribute('data-preview-kind')) || '';
            const headSpan = card.querySelector && card.querySelector('.agy-ru-preview-head > span');
            if (headSpan && k) {
                headSpan.textContent = isRuMode
                    ? `👁 Живое превью · ${k.toUpperCase()} (sandbox)`
                    : `👁 Live Preview · ${k.toUpperCase()} (sandbox)`;
            }
            const pvBtns = card.querySelectorAll ? card.querySelectorAll('.agy-ru-preview-btn') : [];
            for (let b = 0; b < pvBtns.length; b++) {
                if (pvBtns[b].textContent && pvBtns[b].textContent.includes('◐')) {
                    pvBtns[b].textContent = isRuMode ? '◐ Фон' : '◐ Canvas';
                }
            }
        }
        const rsBar = document.getElementById('antigravity-ru-search-bar');
        if (rsBar) {
            rsBar.setAttribute('aria-label', isRuMode ? 'Подсказки перевода запроса RU на EN' : 'Localized-to-EN search query suggestions');
            const rsHint = rsBar.querySelector && rsBar.querySelector('.agy-rs-hint');
            if (rsHint) {
                rsHint.title = isRuMode ? 'Нажмите Tab для подстановки первого варианта' : 'Press Tab to insert the first suggestion';
            }
        }
    }
    if (typeof updateCollectorBadge === 'function' && typeof document !== 'undefined' && document.getElementById('antigravity-ru-collector')) {
        updateCollectorBadge();
    }
    if (typeof syncNativeSettingsPage === 'function') {
        syncNativeSettingsPage(true);
    }
    return lang;
}

function toggleLanguageMode() {
    const target = isEnglishMode()
        ? (typeof getLastNonEnglishLanguage === 'function' ? getLastNonEnglishLanguage() : 'ru')
        : 'en';
    return applyLanguageMode(target, true);
}

function syncSettingsPanelUi() {
    if (typeof syncNativeSettingsPage === 'function') {
        syncNativeSettingsPage(true);
    }
}

const AGY_UPDATE_POLL_MS = 30 * 60 * 1000;
const agyUpdateState = {
    status: 'idle',
    phase: 'idle',
    hasUpdate: false,
    latestTag: '',
    latestVersion: '',
    releaseUrl: 'https://github.com/Lasckuer/antigravity-multi-language/releases/latest',
    canSelfUpdate: false,
    isDevRepo: false,
    error: ''
};
let agyUpdateResetTimer = null;
let agyUpdateInitTimer = null;
let agyUpdatePollTimer = null;
let agyUpdateStatusTimer = null;

function syncAgyUpdatePolling(autoEnabled) {
    if (!autoEnabled) {
        if (agyUpdateInitTimer) {
            clearTimeout(agyUpdateInitTimer);
            agyUpdateInitTimer = null;
        }
        if (agyUpdatePollTimer) {
            clearInterval(agyUpdatePollTimer);
            agyUpdatePollTimer = null;
        }
        return;
    }
    if (!agyUpdatePollTimer && typeof window !== 'undefined' && window.__antigravity_ru_updater) {
        let isTop = true;
        try { isTop = window.self === window.top; } catch { isTop = false; }
        if (!isTop) return;
        agyUpdatePollTimer = setInterval(() => {
            if (typeof document !== 'undefined' && document.hidden) return;
            if (typeof getAgySettings === 'function' && getAgySettings().autoCheckUpdates !== false) {
                checkForAgyUpdates({ force: false, manual: false });
            }
        }, AGY_UPDATE_POLL_MS);
        if (agyUpdatePollTimer && typeof agyUpdatePollTimer.unref === 'function') {
            agyUpdatePollTimer.unref();
        }
    }
}

function stopAgyUpdateStatusPoll() {
    if (agyUpdateStatusTimer) {
        clearInterval(agyUpdateStatusTimer);
        agyUpdateStatusTimer = null;
    }
}

function getAgyUpdateButtonLabel(isRu) {
    const st = agyUpdateState.status;
    if (st === 'checking') return isRu ? 'Проверка…' : 'Checking…';
    if (st === 'installing' || st === 'restarting') {
        const ph = agyUpdateState.phase;
        if (ph === 'downloading') return isRu ? 'Скачивание…' : 'Downloading…';
        if (ph === 'verifying') return isRu ? 'Проверка SHA-256…' : 'Verifying…';
        if (ph === 'installing') return isRu ? 'Распаковка…' : 'Installing…';
        if (ph === 'patching') return isRu ? 'Патч и перезапуск…' : 'Patching & restarting…';
        return isRu ? 'Обновление…' : 'Updating…';
    }
    if (st === 'error') return isRu ? 'Ошибка (повторить)' : 'Update failed (retry)';
    if (agyUpdateState.hasUpdate && agyUpdateState.latestTag) return `↑ ${agyUpdateState.latestTag}`;
    if (st === 'up-to-date') return isRu ? 'Актуально ✓' : 'Up to date ✓';
    return isRu ? 'Проверить' : 'Check updates';
}

function startAgyUpdateStatusPoll(startedAtMs) {
    stopAgyUpdateStatusPoll();
    const bridge = typeof window !== 'undefined' ? window.__antigravity_ru_updater : null;
    if (!bridge || typeof bridge.status !== 'function') return;
    agyUpdateStatusTimer = setInterval(async () => {
        if (agyUpdateState.status !== 'installing' && agyUpdateState.status !== 'restarting') {
            stopAgyUpdateStatusPoll();
            return;
        }
        if (Date.now() - startedAtMs > 90000) {
            stopAgyUpdateStatusPoll();
            agyUpdateState.status = 'error';
            agyUpdateState.phase = 'error';
            agyUpdateState.error = isRussianMode()
                ? 'Превышено время ожидания обновления (см. dist/update.log)'
                : 'Update timed out (see dist/update.log)';
            if (typeof syncNativeSettingsPage === 'function') syncNativeSettingsPage(true);
            return;
        }
        try {
            const s = await bridge.status();
            if (!s || !s.ok || (s.updatedAtMs && s.updatedAtMs < startedAtMs - 2000)) return;
            if (s.phase === 'error') {
                stopAgyUpdateStatusPoll();
                agyUpdateState.status = 'error';
                agyUpdateState.phase = 'error';
                agyUpdateState.error = s.error || (isRussianMode() ? 'Ошибка установки обновления' : 'Update installation failed');
                if (typeof syncNativeSettingsPage === 'function') syncNativeSettingsPage(true);
            } else if (s.phase === 'done') {
                stopAgyUpdateStatusPoll();
                agyUpdateState.status = 'up-to-date';
                agyUpdateState.phase = 'done';
                agyUpdateState.hasUpdate = false;
                if (typeof syncNativeSettingsPage === 'function') syncNativeSettingsPage(true);
            } else if (s.phase && s.phase !== agyUpdateState.phase) {
                agyUpdateState.phase = s.phase;
                if (typeof syncNativeSettingsPage === 'function') syncNativeSettingsPage(true);
            }
        } catch {}
    }, 700);
    if (agyUpdateStatusTimer && typeof agyUpdateStatusTimer.unref === 'function') {
        agyUpdateStatusTimer.unref();
    }
}

async function checkForAgyUpdates(opts) {
    const force = Boolean(opts && opts.force);
    const manual = Boolean(opts && opts.manual);
    const bridge = typeof window !== 'undefined' ? window.__antigravity_ru_updater : null;
    if (!bridge || typeof bridge.check !== 'function') {
        if (manual) {
            agyUpdateState.status = 'error';
            agyUpdateState.error = isRussianMode()
                ? 'Перепатчите IDE для проверки обновлений'
                : 'Re-patch the IDE to enable update checks';
            clearTimeout(agyUpdateResetTimer);
            agyUpdateResetTimer = setTimeout(() => {
                if (agyUpdateState.status === 'error') agyUpdateState.status = 'idle';
            }, 3000);
        }
        return { ok: false, unavailable: true };
    }

    if (agyUpdateState.status === 'checking' || agyUpdateState.status === 'installing' || agyUpdateState.status === 'restarting') {
        return { ok: false, busy: true };
    }

    agyUpdateState.status = 'checking';
    agyUpdateState.error = '';

    try {
        const res = await bridge.check({ force });
        if (res && res.ok) {
            agyUpdateState.hasUpdate = Boolean(res.hasUpdate);
            agyUpdateState.latestTag = res.latestTag || '';
            agyUpdateState.latestVersion = res.latestVersion || '';
            if (res.releaseUrl) agyUpdateState.releaseUrl = res.releaseUrl;
            agyUpdateState.canSelfUpdate = Boolean(res.canSelfUpdate);
            agyUpdateState.isDevRepo = Boolean(res.isDevRepo);
            agyUpdateState.status = res.hasUpdate ? 'available' : (manual ? 'up-to-date' : 'idle');
            if (typeof syncNativeSettingsPage === 'function') syncNativeSettingsPage(false);
            if (!res.hasUpdate && manual) {
                clearTimeout(agyUpdateResetTimer);
                agyUpdateResetTimer = setTimeout(() => {
                    if (agyUpdateState.status === 'up-to-date') agyUpdateState.status = 'idle';
                }, 3200);
            }
            return res;
        }
        agyUpdateState.status = manual ? 'error' : 'idle';
        agyUpdateState.error = (res && res.error) || (isRussianMode() ? 'Не удалось проверить обновления' : 'Failed to check for updates');
        if (typeof syncNativeSettingsPage === 'function') syncNativeSettingsPage(false);
        return res || { ok: false };
    } catch (err) {
        agyUpdateState.status = manual ? 'error' : 'idle';
        agyUpdateState.error = (err && err.message) || (isRussianMode() ? 'Нет подключения к GitHub' : 'Cannot reach GitHub');
        if (typeof syncNativeSettingsPage === 'function') syncNativeSettingsPage(false);
        return { ok: false, error: agyUpdateState.error };
    }
}

async function triggerAgyUpdateInstall() {
    const bridge = typeof window !== 'undefined' ? window.__antigravity_ru_updater : null;
    if (!bridge || typeof bridge.install !== 'function') return { ok: false, error: 'Updater bridge unavailable' };
    if (agyUpdateState.status === 'installing' || agyUpdateState.status === 'restarting') {
        return { ok: false, busy: true };
    }

    const startedAtMs = Date.now();
    agyUpdateState.status = 'installing';
    agyUpdateState.phase = 'starting';
    agyUpdateState.error = '';
    if (typeof syncNativeSettingsPage === 'function') syncNativeSettingsPage(true);

    try {
        const res = await bridge.install(agyUpdateState.latestTag);
        if (res && res.ok) {
            agyUpdateState.status = 'restarting';
            startAgyUpdateStatusPoll(startedAtMs);
            clearTimeout(agyUpdateResetTimer);
            agyUpdateResetTimer = setTimeout(() => {
                if (agyUpdateState.status === 'restarting') {
                    stopAgyUpdateStatusPoll();
                    agyUpdateState.status = 'available';
                    agyUpdateState.phase = 'idle';
                    if (typeof syncNativeSettingsPage === 'function') syncNativeSettingsPage(true);
                }
            }, 92000);
            if (agyUpdateResetTimer && typeof agyUpdateResetTimer.unref === 'function') {
                agyUpdateResetTimer.unref();
            }
            if (typeof syncNativeSettingsPage === 'function') syncNativeSettingsPage(true);
            return res;
        }
        stopAgyUpdateStatusPoll();
        agyUpdateState.error = (res && res.error) || (isRussianMode() ? 'Не удалось запустить обновление' : 'Failed to launch updater');
        if (typeof bridge.openRelease === 'function') {
            await bridge.openRelease((res && res.releaseUrl) || agyUpdateState.releaseUrl);
        }
        agyUpdateState.status = 'error';
        agyUpdateState.phase = 'error';
        if (typeof syncNativeSettingsPage === 'function') syncNativeSettingsPage(true);
        return res || { ok: false };
    } catch (err) {
        stopAgyUpdateStatusPoll();
        agyUpdateState.status = 'error';
        agyUpdateState.phase = 'error';
        agyUpdateState.error = (err && err.message) || (isRussianMode() ? 'Сбой запуска обновления' : 'Updater error');
        if (typeof syncNativeSettingsPage === 'function') syncNativeSettingsPage(true);
        return { ok: false, error: agyUpdateState.error };
    }
}

function mountLangSwitcherUi() {
    if (typeof window === 'undefined' || typeof document === 'undefined' || !document.body) return;

    if (!window.__antigravity_ru_switcher_events) {
        window.__antigravity_ru_switcher_events = true;

        window.addEventListener('keydown', (ev) => {
            if (ev.altKey && ev.shiftKey && !ev.ctrlKey && !ev.metaKey && (ev.code === 'KeyL' || String(ev.key || '').toLowerCase() === 'l')) {
                ev.preventDefault();
                ev.stopPropagation();
                toggleLanguageMode();
            }
        }, true);

        window.addEventListener('message', (ev) => {
            if (!ev || !ev.data) return;
            if (ev.data.type === 'ANTIGRAVITY_RU_LOCALE_REQ') {
                if (typeof document !== 'undefined' && document.querySelectorAll) {
                    const frames = document.querySelectorAll('iframe');
                    for (let i = 0; i < frames.length; i++) {
                        if (frames[i] && frames[i].contentWindow === ev.source) {
                            const cur = getSavedLanguage();
                            const dict = (cur !== 'en' && cur !== 'ru' && typeof loadLocaleDict === 'function')
                                ? loadLocaleDict(cur)
                                : null;
                            try {
                                ev.source.postMessage({ type: 'ANTIGRAVITY_RU_LANG_SYNC', lang: cur, dict }, '*');
                            } catch {}
                            break;
                        }
                    }
                }
                return;
            }
            if (ev.source !== window.parent && ev.source !== window.top) return;
            if (ev.data.type === 'ANTIGRAVITY_RU_LANG_SYNC') {
                const next = typeof normalizeLanguageCode === 'function'
                    ? normalizeLanguageCode(ev.data.lang)
                    : ((ev.data.lang === 'ru' || ev.data.lang === 'en') ? ev.data.lang : null);
                if (next && ev.data.dict && typeof registerExternalLocaleDict === 'function') {
                    registerExternalLocaleDict(next, ev.data.dict);
                }
                if (next && (next !== getSavedLanguage() || ev.data.dict)) {
                    applyLanguageMode(next, false);
                }
            } else if (ev.data.type === 'ANTIGRAVITY_RU_SETTINGS_SYNC' && ev.data.settings && typeof ev.data.settings === 'object') {
                updateAgySettings(ev.data.settings, false);
            }
        });

        window.addEventListener('storage', (ev) => {
            if (!ev) return;
            if (ev.key === AGY_LANG_STORAGE_KEY && ev.newValue) {
                const next = typeof normalizeLanguageCode === 'function'
                    ? normalizeLanguageCode(ev.newValue)
                    : ((ev.newValue === 'ru' || ev.newValue === 'en') ? ev.newValue : null);
                if (next && next !== getSavedLanguage()) {
                    applyLanguageMode(next, false);
                }
            } else if (ev.key === AGY_SETTINGS_STORAGE_KEY && ev.newValue) {
                try {
                    updateAgySettings(JSON.parse(ev.newValue), false);
                } catch {}
            }
        });

        window.__antigravity_set_lang = (lang) => applyLanguageMode(lang, true);
        window.__antigravity_toggle_lang = toggleLanguageMode;
        window.__antigravity_ru_version = typeof AGY_RU_VERSION === 'string' ? AGY_RU_VERSION : '';
        window.__antigravity_ru_panel = {
            checkUpdates: (force) => checkForAgyUpdates({ force: Boolean(force), manual: true }),
            installUpdate: triggerAgyUpdateInstall,
            getUpdateState: () => Object.assign({}, agyUpdateState)
        };
    }

    // Request active locale pack from top frame if running inside a plugin:// subframe
    let isTopFrame = true;
    try { isTopFrame = window.self === window.top; } catch { isTopFrame = false; }
    if (!isTopFrame) {
        try {
            if (window.parent && window.parent !== window) {
                window.parent.postMessage({ type: 'ANTIGRAVITY_RU_LOCALE_REQ' }, '*');
            }
        } catch {}
        return;
    }

    // Remove any stale legacy corner capsule or overlay panel if left over
    const oldWrap = document.getElementById('antigravity-ru-switcher-wrap');
    if (oldWrap) oldWrap.remove();
    const oldPanel = document.getElementById('antigravity-ru-panel');
    if (oldPanel) oldPanel.remove();

    // Ensure CSS accent custom property defaults exist for visual FX and native controls
    if (!document.getElementById('antigravity-ru-switcher-style')) {
        const style = document.createElement('style');
        style.id = 'antigravity-ru-switcher-style';
        style.textContent = `:root { --agy-accent: #8ab4f8; --agy-accent-solid: #2563eb; --agy-accent-rgb: 138, 180, 248; }`;
        (document.head || document.documentElement).appendChild(style);
    }

    // Schedule non-blocking GitHub release checks via allowlisted Electron main-process bridge
    const autoCheckOn = typeof getAgySettings === 'function' ? getAgySettings().autoCheckUpdates !== false : true;
    if (autoCheckOn && typeof window !== 'undefined' && window.__antigravity_ru_updater) {
        if (!agyUpdateInitTimer && !agyUpdatePollTimer) {
            agyUpdateInitTimer = setTimeout(() => {
                agyUpdateInitTimer = null;
                if (typeof getAgySettings === 'function' && getAgySettings().autoCheckUpdates !== false) {
                    checkForAgyUpdates({ force: false, manual: false });
                }
            }, 4000);
            if (agyUpdateInitTimer && typeof agyUpdateInitTimer.unref === 'function') {
                agyUpdateInitTimer.unref();
            }
        }
        syncAgyUpdatePolling(true);
    }
}
