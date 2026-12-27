// Minimal bootstrap with Boot Fuse isolation: each module mounts inside its own fault-tolerant guard
// so an upstream DOM change can never break Antigravity UI or crash sibling modules.
(function bootRussianLocalization() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    if (window.__antigravity_ru_booted) return;
    window.__antigravity_ru_booted = true;

    const health = { ok: true, loaded: [], failed: [] };
    const safeRun = (name, fn) => {
        if (typeof fn !== 'function') return;
        try {
            fn();
            health.loaded.push(name);
        } catch (err) {
            health.ok = false;
            health.failed.push({ name, error: (err && err.message) || String(err) });
            try { console.warn(`[antigravity-ru] Module "${name}" isolated by boot fuse:`, err); } catch {}
        }
    };

    let bootStarted = false;
    let waitTimer = 0;

    const start = () => {
        if (bootStarted || !document.body) return false;
        bootStarted = true;
        safeRun('settings', () => { if (typeof loadAgySettings === 'function') loadAgySettings(); });
        safeRun('lang', () => { if (typeof readStoredLanguage === 'function') currentUiLang = readStoredLanguage(); });
        safeRun('zen-ui', () => { if (typeof applyZenUiStyles === 'function') applyZenUiStyles(); });
        safeRun('visual-fx', () => { if (typeof applyVisualSuite === 'function') applyVisualSuite(); });
        safeRun('ui-switcher', () => { if (typeof mountLangSwitcherUi === 'function') mountLangSwitcherUi(); });
        safeRun('native-settings', () => { if (typeof mountNativeSettingsIntegration === 'function') mountNativeSettingsIntegration(); });
        safeRun('secret-guard', () => { if (typeof mountSecretGuard === 'function') mountSecretGuard(); });
        safeRun('neural-pulse', () => { if (typeof mountNeuralPulse === 'function') mountNeuralPulse(); });
        safeRun('prompt-meter', () => { if (typeof mountPromptMeter === 'function') mountPromptMeter(); });
        safeRun('privacy-shield', () => { if (typeof mountPrivacyShield === 'function') mountPrivacyShield(); });
        safeRun('sidebar-pulse', () => { if (typeof mountSidebarPulse === 'function') mountSidebarPulse(); });
        safeRun('chat-tools', () => { if (typeof mountChatTools === 'function') mountChatTools(); });
        safeRun('ru-search', () => { if (typeof mountRuSearch === 'function') mountRuSearch(); });
        safeRun('live-translate', () => { if (typeof mountLiveTranslate === 'function') mountLiveTranslate(); });
        safeRun('session-stats', () => { if (typeof mountSessionStats === 'function') mountSessionStats(); });
        safeRun('turn-minimap', () => { if (typeof mountTurnMinimap === 'function') mountTurnMinimap(); });
        safeRun('code-preview', () => { if (typeof mountCodePreview === 'function') mountCodePreview(); });
        safeRun('quick-chips', () => { if (typeof mountQuickChips === 'function') mountQuickChips(); });
        safeRun('dev-collector', () => { if (typeof mountDevCollector === 'function') mountDevCollector(); });
        safeRun('dom-engine', () => {
            if (!isEnglishMode()) {
                translateTree(document.body);
                startObserving();
            }
        });
        window.__antigravity_ru_health = health;
        return true;
    };

    if (start()) return;

    const cleanupBootWaiters = () => {
        if (waitTimer) {
            clearInterval(waitTimer);
            waitTimer = 0;
        }
        document.removeEventListener('DOMContentLoaded', onReady);
    };

    function onReady() {
        if (start() || bootStarted) {
            cleanupBootWaiters();
        }
    }
    document.addEventListener('DOMContentLoaded', onReady);

    waitTimer = setInterval(() => {
        if (start() || bootStarted) {
            cleanupBootWaiters();
        }
    }, 100);
})();
