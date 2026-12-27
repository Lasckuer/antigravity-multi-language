// Native Google Antigravity Settings Integration (Official Multi-Tab Distribution)
// Integrates cleanly across official Antigravity Settings tabs with zero foreign sidebar tabs,
// zero floating corner capsules, zero OS <select>, and zero innerHTML XSS:
//   - General (Общие): Language & Translation, Chat & Productivity, Plugin Info & Updates
//   - Appearance (Внешний вид): Themes & Backdrop, Visual Effects, Typography & Layout, Style Code & CSS
//   - Voice (Голос): Hide voice microphone button
//   - Keyboard shortcuts (Горячие клавиши): Antigravity Suite shortcut reference
//   - Notifications (Уведомления): Sidebar running beam & taskbar unread (N) badge
//   - Models & Usage (Модели и использование): 0-CDP Telemetry & Heatmap, Prompt Token Meter, Hide upgrade banner
//   - Permissions (Разрешения): Secret Guard, AI Command Shield, Smart Privacy Curtain

const AGY_NATIVE_LANG_COPY = Object.freeze({
    en:      { title: 'Display language', desc: 'Choose the display language for the Antigravity interface (Alt+Shift+L toggles with English).' },
    ru:      { title: 'Язык интерфейса', desc: 'Выберите язык интерфейса Antigravity (Alt+Shift+L быстро переключает с английским).' },
    uk:      { title: 'Мова інтерфейсу', desc: 'Оберіть мову інтерфейсу Antigravity (Alt+Shift+L перемикає з англійською).' },
    be:      { title: 'Мова інтэрфейсу', desc: 'Абярыце мову інтэрфейсу Antigravity (Alt+Shift+L пераключае з англійскай).' },
    'zh-CN': { title: '界面语言', desc: '选择 Antigravity 界面显示语言（Alt+Shift+L 快速切换英文）。' },
    'zh-TW': { title: '介面語言', desc: '選擇 Antigravity 介面顯示語言（Alt+Shift+L 快速切換英文）。' },
    'pt-BR': { title: 'Idioma de exibição', desc: 'Escolha o idioma da interface do Antigravity (Alt+Shift+L alterna com inglês).' },
    pl:      { title: 'Język interfejsu', desc: 'Wybierz język interfejsu Antigravity (Alt+Shift+L przełącza z angielskim).' },
    tr:      { title: 'Görüntüleme dili', desc: 'Antigravity arayüz dilini seçin (Alt+Shift+L İngilizce ile geçiş yapar).' },
    fr:      { title: 'Langue d’affichage', desc: 'Choisissez la langue de l’interface Antigravity (Alt+Shift+L bascule avec l’anglais).' },
    es:      { title: 'Idioma de la interfaz', desc: 'Elige el idioma de Antigravity (Alt+Shift+L alterna con inglés).' },
    de:      { title: 'Anzeigesprache', desc: 'Wählen Sie die Anzeigesprache für Antigravity (Alt+Shift+L wechselt mit Englisch).' },
    it:      { title: 'Lingua di visualizzazione', desc: 'Scegli la lingua dell’interfaccia di Antigravity (Alt+Shift+L alterna con l’inglese).' },
    ja:      { title: '表示言語', desc: 'Antigravity インターフェースの表示言語を選択します（Alt+Shift+L で英語と切替）。' },
    ko:      { title: '표시 언어', desc: 'Antigravity 인터페이스 표시 언어를 선택합니다 (Alt+Shift+L로 영어 전환).' },
    id:      { title: 'Bahasa tampilan', desc: 'Pilih bahasa antarmuka Antigravity (Alt+Shift+L beralih ke Inggris).' },
    vi:      { title: 'Ngôn ngữ hiển thị', desc: 'Chọn ngôn ngữ giao diện Antigravity (Alt+Shift+L chuyển đổi tiếng Anh).' },
    th:      { title: 'ภาษาที่แสดง', desc: 'เลือกภาษาสำหรับอินเทอร์เฟซ Antigravity (Alt+Shift+L สลับกับภาษาอังกฤษ)' },
    hi:      { title: 'प्रदर्शन भाषा', desc: 'Antigravity इंटरफ़ेस की भाषा चुनें (Alt+Shift+L अंग्रेज़ी के साथ स्विच करता है)।' }
});

// Localized aliases across all 19 supported languages for official Antigravity Settings tabs
const AGY_SETTINGS_TAB_ALIASES = Object.freeze({
    general: new Set([
        'general', 'общие', 'общее', 'основные', 'загальне', 'загальні', 'агульныя',
        '一般', '常规', 'geral', 'ogólne', 'genel', 'général', 'generales',
        'allgemein', 'generale', '일반', 'umum', 'chung', 'ทั่วไป', 'सामान्य'
    ]),
    appearance: new Set([
        'appearance', 'внешний вид', 'зовнішній вигляд', 'знешні выгляд',
        'выгляд', '外观', '外觀', 'aparência', 'wygląd', 'görünüm',
        'apparence', 'apariencia', 'darstellung', 'aspetto', '外観', '모양',
        'tampilan', 'giao diện', 'หน้าตา', 'รูปลักษณ์', 'दिखावट'
    ]),
    voice: new Set([
        'voice', 'voice input', 'голос', 'голас', '语音', '語音', '嗓音',
        'voz', 'głos', 'ses', 'voix', 'sprache', 'voce', '音声', '음성',
        'karakter suara', 'suara', 'giọng đọc', 'giọng nói', 'เสียงพูด', 'आवाज़'
    ]),
    shortcuts: new Set([
        'keyboard shortcuts', 'shortcuts', 'горячие клавиши', 'комбінації клавіш',
        'гарачыя клавішы', '键盘快捷键', '鍵盤快速鍵', '快捷键', '快捷鍵',
        'atalhos de teclado', 'atalhos', 'skróty klawiszowe', 'skróty',
        'klavye kısayolları', 'kısayollar', 'raccourcis clavier', 'raccourcis',
        'atajos de teclado', 'atajos', 'tastenkombinationen', 'tastenkürzel',
        'scorciatoie da tastiera', 'scorciatoie', 'キーボードショートカット', 'ショートカット',
        '바로 가기 키', '단축키', 'pintasan keyboard', 'pintasan',
        'phím tắt', 'แป้นพิมพ์ลัด', 'คีย์ลัด', 'कीबोर्ड शॉर्टकट्स', 'शॉर्टकट्स', 'ярлики'
    ]),
    notifications: new Set([
        'notifications', 'уведомления', 'сповіщення', 'апавяшчэнні', '通知',
        'notificações', 'powiadomienia', 'bildirimler', 'notifications système',
        'notificaciones', 'benachrichtigungen', 'notifiche', '알림',
        'notifikasi', 'thông báo', 'แจ้งเตือน', 'सूचनाएं'
    ]),
    models: new Set([
        'models & usage', 'models and usage', 'models',
        'модели и использование', 'моделі та використання', 'мадэлі і выкарыстанне',
        'модели', 'моделі', 'мадэлі', '型号及用途', '型號及用途', '模型与用量', '模型與用量', '模型',
        'modelos e uso', 'modelos', 'modele i użycie', 'modele',
        'modeller ve kullanım', 'modeller', 'modèles et utilisation', 'modèles',
        'modelos y uso', 'modelle & nutzung', 'modelle und nutzung', 'modelle',
        'modelli e utilizzo', 'modelli', 'モデルと使用状況', 'モデルと使用量', 'モデル',
        '모델 및 사용량', '모델', 'model & penggunaan', 'model ai',
        'mô hình & mức sử dụng', 'mô hình', 'โมเดลและการใช้งาน', 'โมเดล',
        'मॉडल्स और उपयोग', 'मॉडल्स'
    ]),
    permissions: new Set([
        'permissions', 'permissions & domains', 'разрешения', 'разрешения и домены',
        'дозволи', 'дазволы', '权限', '權限', '权限与域名', '權限與網域',
        'permissões', 'permissões e domínios', 'uprawnienia', 'izinler', 'i̇zinler',
        'autorisations', 'autorisations et domaines', 'permisos', 'permisos y dominios',
        'berechtigungen', 'berechtigungen & domains', 'autorizzazioni', 'autorizzazioni e domini',
        '権限', '権限とドメイン', '권한', '권한 및 도메인', 'izin', 'izin & domain',
        'quyền hạn', 'quyền hạn & tên miền', 'สิทธิ์', 'สิทธิ์และโดเมน',
        'अनुमतियाँ', 'अनुमतियाँ और डोमेन'
    ]),
    // Other official Settings tabs where we must NOT inject our cards
    other: new Set([
        'browser', 'браузер', 'браўзер', '浏览器', '瀏覽器', 'navegador', 'przeglądarka', 'tarayıcı', 'navigateur', 'ブラウザ', '브라우저', 'peramban', 'trình duyệt', 'เบราว์เซอร์', 'ब्राउज़र',
        'environments', 'среды', 'середовища', 'асяроддзі', '环境', '環境', 'ambientes', 'środowiska', 'ortamlar', 'environnements', 'entornos', 'umgebungen', 'ambienti', '환경', 'lingkungan', 'môi trường', 'สภาพแวดล้อม', 'परिवेश',
        'conversations', 'диалоги', 'разговоры', 'діалоги', 'accounts', 'аккаунты', 'учётные записи', 'customizations', 'персонализация'
    ])
});

const AGY_NATIVE_MANAGED_TABS = new Set([
    'general', 'appearance', 'voice', 'shortcuts', 'notifications', 'models', 'permissions'
]);

// Official Antigravity 2.42+ language-independent data-testid="settings-nav-item-<Screen>" mapping
const AGY_TESTID_TO_TAB = Object.freeze({
    general: 'general',
    app: 'general',
    appearance: 'appearance',
    voice: 'voice',
    shortcuts: 'shortcuts',
    notifications: 'notifications',
    models: 'models',
    permissions: 'permissions'
});

const agyNativeSettingsState = {
    observer: null,
    debounceTimer: 0,
    activeDropdownId: '',
    lastRenderSig: '',
    globalEventsBound: false
};

function isNativeUiRu() {
    return typeof isRussianMode === 'function' ? isRussianMode() : true;
}

function normalizeLabel(str) {
    return String(str || '').replace(/\s+/g, ' ').trim().toLowerCase();
}

function getNativeTextOriginal(el) {
    if (!el) return '';
    const origAttr = el.getAttribute && el.getAttribute('data-original-text');
    if (origAttr) return origAttr.trim();
    // Check direct child text-holding spans that carry data-original-text (e.g. icon + label buttons)
    if (el.querySelectorAll) {
        const origNodes = el.querySelectorAll('[data-original-text]');
        if (origNodes && origNodes.length === 1) {
            const innerOrig = origNodes[0].getAttribute('data-original-text');
            if (innerOrig) return innerOrig.trim();
        }
    }
    return (el.textContent || '').replace(/\s+/g, ' ').trim();
}

function matchOfficialTabId(rawText) {
    const clean = normalizeLabel(rawText);
    if (!clean || clean.length > 48) return '';
    const keys = Object.keys(AGY_SETTINGS_TAB_ALIASES);
    for (let i = 0; i < keys.length; i++) {
        if (AGY_SETTINGS_TAB_ALIASES[keys[i]].has(clean)) {
            return keys[i];
        }
    }
    return '';
}

function createSvgIcon(viewBox, dPath, size, strokeMode) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = typeof document.createElementNS === 'function'
        ? document.createElementNS(ns, 'svg')
        : document.createElement('span');
    if (typeof svg.setAttribute === 'function') {
        svg.setAttribute('width', String(size || 16));
        svg.setAttribute('height', String(size || 16));
        svg.setAttribute('viewBox', viewBox);
        svg.setAttribute('aria-hidden', 'true');
        if (strokeMode) {
            svg.setAttribute('fill', 'none');
            svg.setAttribute('stroke', 'currentColor');
            svg.setAttribute('stroke-width', '1.7');
            svg.setAttribute('stroke-linecap', 'round');
            svg.setAttribute('stroke-linejoin', 'round');
        } else {
            svg.setAttribute('fill', 'currentColor');
        }
    }
    if (typeof document.createElementNS === 'function') {
        const p = document.createElementNS(ns, 'path');
        p.setAttribute('d', dPath);
        svg.appendChild(p);
    }
    return svg;
}

function closeNativeDropdownPopover() {
    if (typeof document === 'undefined') return;
    const pop = document.getElementById('agy-ns-dropdown-popover');
    if (pop) pop.remove();
    if (agyNativeSettingsState.activeDropdownId) {
        const trig = document.getElementById(agyNativeSettingsState.activeDropdownId);
        if (trig) trig.setAttribute('aria-expanded', 'false');
        agyNativeSettingsState.activeDropdownId = '';
    }
}

function ensureNativeSettingsStyle() {
    if (typeof document === 'undefined' || document.getElementById('agy-native-settings-style')) return;
    const style = document.createElement('style');
    style.id = 'agy-native-settings-style';
    style.textContent = `
[data-agy-native-settings="1"] {
    font-family: inherit;
    color: inherit;
}
#agy-ns-tab-bundle {
    display: flex;
    flex-direction: column;
    gap: 28px;
    width: 100%;
}
.agy-ns-section {
    display: flex;
    flex-direction: column;
    gap: 8px;
}
.agy-ns-section-title {
    margin: 0;
    font-size: 14px;
    font-weight: 500;
    line-height: 1.4;
    color: var(--foreground, inherit);
}
.agy-ns-card {
    background: transparent;
    border-radius: 12px;
    border: 1px solid var(--border, rgba(255, 255, 255, 0.10));
    overflow: hidden;
}
.agy-ns-card > .agy-ns-row + .agy-ns-row {
    border-top: 1px solid var(--border, rgba(255, 255, 255, 0.08));
}
.agy-ns-row {
    padding: 12px 16px;
    width: 100%;
    box-sizing: border-box;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
    background: transparent;
}
.agy-ns-row-col {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
}
.agy-ns-left {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
}
.agy-ns-title {
    font-size: 14px;
    font-weight: 400;
    line-height: 1.4;
    color: var(--foreground, inherit);
}
.agy-ns-desc {
    font-size: 13px;
    font-weight: 400;
    line-height: 1.45;
    color: var(--muted-foreground, #8e9196);
}
.agy-ns-right {
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
}
/* Pixel-matched Antigravity pill dropdown trigger */
.agy-ns-dd-trigger {
    appearance: none;
    display: inline-flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    min-width: 132px;
    max-width: 240px;
    height: 32px;
    padding: 0 12px 0 14px;
    border-radius: 9999px;
    border: 1px solid transparent;
    background: var(--secondary, rgba(255, 255, 255, 0.08));
    color: var(--secondary-foreground, var(--foreground, #e8eaed));
    font: inherit;
    font-size: 13.5px;
    font-weight: 400;
    cursor: pointer;
    transition: background 0.14s ease, border-color 0.14s ease;
}
.agy-ns-dd-trigger:hover,
.agy-ns-dd-trigger[aria-expanded="true"] {
    background: rgba(255, 255, 255, 0.13);
    border-color: var(--border, rgba(255, 255, 255, 0.14));
}
.agy-ns-dd-trigger-text {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
.agy-ns-dd-chevron {
    flex-shrink: 0;
    opacity: 0.7;
    transition: transform 0.15s ease;
}
.agy-ns-dd-trigger[aria-expanded="true"] .agy-ns-dd-chevron {
    transform: rotate(180deg);
}
/* Pixel-matched Antigravity floating rounded dropdown menu */
#agy-ns-dropdown-popover {
    position: fixed;
    z-index: 2147483050;
    min-width: 196px;
    max-width: 280px;
    max-height: 320px;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 5px;
    border-radius: 14px;
    border: 1px solid var(--border, rgba(255, 255, 255, 0.12));
    background: var(--popover, var(--background, rgba(20, 21, 26, 0.96)));
    color: var(--popover-foreground, var(--foreground, #e8eaed));
    backdrop-filter: blur(18px) saturate(140%);
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.48);
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-family: inherit;
}
#agy-ns-dropdown-popover .agy-ns-dd-item {
    appearance: none;
    width: 100%;
    border: none;
    border-radius: 9px;
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: 13.5px;
    padding: 7px 11px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    text-align: left;
    cursor: pointer;
    transition: background 0.12s ease;
}
#agy-ns-dropdown-popover .agy-ns-dd-item:hover {
    background: var(--secondary, rgba(255, 255, 255, 0.08));
}
#agy-ns-dropdown-popover .agy-ns-dd-item[aria-selected="true"] {
    background: var(--secondary, rgba(255, 255, 255, 0.11));
    font-weight: 500;
}
#agy-ns-dropdown-popover .agy-ns-dd-item-sub {
    font-size: 12px;
    color: var(--muted-foreground, #8e9196);
    margin-left: 6px;
}
/* Pixel-matched Antigravity pill segmented control (matches По умолчанию | Высокая) */
.agy-ns-seg {
    display: inline-flex;
    align-items: center;
    padding: 3px;
    gap: 2px;
    border-radius: 9999px;
    border: 1px solid var(--border, rgba(255, 255, 255, 0.12));
    background: transparent;
}
.agy-ns-seg button {
    appearance: none;
    border: 1px solid transparent;
    border-radius: 9999px;
    background: transparent;
    color: var(--muted-foreground, #9aa0a6);
    font: inherit;
    font-size: 13px;
    font-weight: 400;
    padding: 4px 12px;
    line-height: 1.3;
    cursor: pointer;
    transition: background 0.14s ease, color 0.14s ease, border-color 0.14s ease;
}
.agy-ns-seg button:hover {
    color: var(--foreground, #f1f3f4);
}
.agy-ns-seg button[data-active="1"] {
    background: var(--secondary, rgba(255, 255, 255, 0.12));
    border-color: var(--border, rgba(255, 255, 255, 0.10));
    color: var(--foreground, #ffffff);
    font-weight: 500;
}
/* Pixel-matched Antigravity toggle switch (matches Сезонное оформление) */
.agy-ns-switch {
    position: relative;
    width: 38px;
    height: 22px;
    border-radius: 9999px;
    border: 1px solid transparent;
    background: var(--secondary, rgba(255, 255, 255, 0.16));
    cursor: pointer;
    padding: 0;
    flex-shrink: 0;
    transition: background 0.16s ease;
}
.agy-ns-switch::after {
    content: '';
    position: absolute;
    top: 2px;
    left: 2px;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: #ffffff;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.28);
    transition: transform 0.18s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.agy-ns-switch[aria-checked="true"] {
    background: var(--agy-accent-solid, #3b82f6);
}
.agy-ns-switch[aria-checked="true"]::after {
    transform: translateX(16px);
}
/* Native pill action buttons & kbd badges */
.agy-ns-btn {
    appearance: none;
    height: 30px;
    padding: 0 13px;
    border-radius: 9999px;
    border: 1px solid var(--border, rgba(255, 255, 255, 0.14));
    background: var(--secondary, rgba(255, 255, 255, 0.07));
    color: var(--foreground, inherit);
    font: inherit;
    font-size: 13px;
    font-weight: 400;
    cursor: pointer;
    transition: background 0.14s ease, border-color 0.14s ease;
}
.agy-ns-btn:hover {
    background: rgba(255, 255, 255, 0.13);
    border-color: rgba(255, 255, 255, 0.22);
}
.agy-ns-btn-danger {
    color: #f87171;
    border-color: rgba(248, 113, 113, 0.30);
}
.agy-ns-btn-danger:hover {
    background: rgba(248, 113, 113, 0.12);
    border-color: rgba(248, 113, 113, 0.55);
}
.agy-ns-kbd {
    display: inline-flex;
    align-items: center;
    padding: 3px 9px;
    border-radius: 7px;
    border: 1px solid var(--border, rgba(255, 255, 255, 0.14));
    background: var(--secondary, rgba(255, 255, 255, 0.07));
    color: var(--foreground, inherit);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
    line-height: 1.3;
}
.agy-ns-swatches {
    display: inline-flex;
    align-items: center;
    gap: 8px;
}
.agy-ns-swatch {
    position: relative;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    border: 2px solid transparent;
    cursor: pointer;
    padding: 0;
    transition: transform 0.14s ease, box-shadow 0.14s ease;
}
.agy-ns-swatch:hover {
    transform: scale(1.1);
}
.agy-ns-swatch[data-active="1"] {
    border-color: #ffffff;
    box-shadow: 0 0 0 2px var(--swatch-ring, var(--agy-accent, #8ab4f8));
}
.agy-ns-theme-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(156px, 1fr));
    gap: 8px;
    width: 100%;
}
.agy-ns-theme-card {
    display: flex;
    align-items: center;
    gap: 9px;
    padding: 9px 11px;
    border-radius: 10px;
    border: 1px solid var(--border, rgba(255, 255, 255, 0.10));
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
    transition: border-color 0.14s ease, background 0.14s ease;
}
.agy-ns-theme-card:hover {
    background: var(--secondary, rgba(255, 255, 255, 0.06));
}
.agy-ns-theme-card[data-active="1"] {
    background: var(--secondary, rgba(255, 255, 255, 0.10));
    border-color: rgba(255, 255, 255, 0.28);
}
.agy-ns-dots {
    display: inline-flex;
    gap: 2px;
    padding: 3px;
    border-radius: 6px;
    background: rgba(0, 0, 0, 0.30);
    flex-shrink: 0;
}
.agy-ns-dot {
    width: 5px;
    height: 14px;
    border-radius: 2px;
    display: inline-block;
}
.agy-ns-card-meta {
    display: flex;
    flex-direction: column;
    min-width: 0;
    flex: 1;
}
.agy-ns-card-name {
    font-size: 13px;
    font-weight: 500;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
.agy-ns-card-hint {
    font-size: 11.5px;
    color: var(--muted-foreground, #8e9196);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
.agy-ns-input,
.agy-ns-textarea {
    width: 100%;
    box-sizing: border-box;
    border-radius: 9px;
    border: 1px solid var(--border, rgba(255, 255, 255, 0.12));
    background: var(--secondary, rgba(255, 255, 255, 0.05));
    color: inherit;
    font: inherit;
    font-size: 13px;
    padding: 7px 11px;
    outline: none;
}
.agy-ns-input:focus,
.agy-ns-textarea:focus {
    border-color: rgba(255, 255, 255, 0.30);
}
.agy-ns-textarea {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    resize: vertical;
}
.agy-ns-details {
    width: 100%;
}
.agy-ns-details > summary {
    cursor: pointer;
    list-style: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 13.5px;
    color: var(--foreground, inherit);
}
.agy-ns-details > summary::-webkit-details-marker {
    display: none;
}
.agy-ns-details-body {
    margin-top: 10px;
    display: flex;
    flex-direction: column;
    gap: 8px;
}
`;
    (document.head || document.documentElement).appendChild(style);
}

function makeNativeCardSection(id, headingText) {
    const sec = document.createElement('div');
    sec.id = id;
    sec.className = 'space-y-2 agy-ns-section';
    sec.setAttribute('data-agy-native-settings', '1');
    sec.setAttribute('data-agy-no-translate', '1');

    const h3 = document.createElement('h3');
    h3.className = 'm-0 font-medium agy-ns-section-title';
    h3.textContent = headingText;

    const card = document.createElement('div');
    card.className = 'agy-card agy-ns-card bg-transparent rounded-xl border border-border overflow-hidden divide-y divide-border';

    sec.appendChild(h3);
    sec.appendChild(card);
    return { sec, card, h3 };
}

function makeNativeRow(title, desc, controlEl, extraClass) {
    const row = document.createElement('div');
    row.className = 'agy-ns-row' + (extraClass ? ' ' + extraClass : '');
    row.setAttribute('data-agy-native-settings', '1');
    row.setAttribute('data-agy-no-translate', '1');

    const left = document.createElement('div');
    left.className = 'agy-ns-left';
    const t = document.createElement('span');
    t.className = 'agy-ns-title';
    t.textContent = title;
    left.appendChild(t);
    if (desc) {
        const d = document.createElement('span');
        d.className = 'agy-ns-desc';
        d.textContent = desc;
        left.appendChild(d);
    }
    row.appendChild(left);

    if (controlEl) {
        const right = document.createElement('div');
        right.className = 'agy-ns-right';
        right.appendChild(controlEl);
        row.appendChild(right);
    }
    return row;
}

function makeNativeSwitch(checked, ariaLabel, onToggle) {
    const sw = document.createElement('button');
    sw.type = 'button';
    sw.className = 'agy-ns-switch';
    sw.setAttribute('role', 'switch');
    sw.setAttribute('aria-checked', checked ? 'true' : 'false');
    sw.setAttribute('aria-label', ariaLabel);
    sw.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        onToggle();
    });
    return sw;
}

function makeNativeDropdown(id, options, currentVal, ariaLabel, onSelect) {
    const selectedOpt = options.find((o) => o.value === currentVal) || options[0] || { value: '', label: '' };
    const btn = document.createElement('button');
    btn.type = 'button';
    if (id) btn.id = id;
    btn.className = 'agy-ns-dd-trigger';
    btn.setAttribute('role', 'combobox');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', ariaLabel);
    btn.setAttribute('data-value', selectedOpt.value);

    const txt = document.createElement('span');
    txt.className = 'agy-ns-dd-trigger-text';
    txt.textContent = selectedOpt.label;

    const chev = createSvgIcon('0 0 16 16', 'M4.5 6.5L8 10l3.5-3.5', 13, true);
    if (chev.setAttribute) chev.setAttribute('class', 'agy-ns-dd-chevron');

    btn.appendChild(txt);
    btn.appendChild(chev);

    btn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const myKey = id || ariaLabel;
        if (agyNativeSettingsState.activeDropdownId === myKey && document.getElementById('agy-ns-dropdown-popover')) {
            closeNativeDropdownPopover();
            return;
        }
        closeNativeDropdownPopover();
        agyNativeSettingsState.activeDropdownId = myKey;
        btn.setAttribute('aria-expanded', 'true');

        const pop = document.createElement('div');
        pop.id = 'agy-ns-dropdown-popover';
        pop.setAttribute('role', 'listbox');
        pop.setAttribute('data-agy-native-settings', '1');
        pop.setAttribute('data-agy-no-translate', '1');

        for (let i = 0; i < options.length; i++) {
            const opt = options[i];
            const isSel = opt.value === currentVal;
            const item = document.createElement('button');
            item.type = 'button';
            item.className = 'agy-ns-dd-item';
            item.setAttribute('role', 'option');
            item.setAttribute('aria-selected', isSel ? 'true' : 'false');

            const labelWrap = document.createElement('span');
            labelWrap.textContent = opt.label;
            if (opt.sub) {
                const sub = document.createElement('span');
                sub.className = 'agy-ns-dd-item-sub';
                sub.textContent = opt.sub;
                labelWrap.appendChild(sub);
            }
            item.appendChild(labelWrap);

            if (isSel) {
                const chk = createSvgIcon('0 0 16 16', 'M3.5 8.5L6.5 11.5L12.5 5', 14, true);
                item.appendChild(chk);
            }

            item.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                closeNativeDropdownPopover();
                onSelect(opt.value);
            });
            pop.appendChild(item);
        }

        const rect = typeof btn.getBoundingClientRect === 'function'
            ? btn.getBoundingClientRect()
            : { left: 200, right: 380, top: 100, bottom: 132, width: 180 };
        const vw = (typeof window !== 'undefined' && window.innerWidth) || 1280;
        const vh = (typeof window !== 'undefined' && window.innerHeight) || 800;
        const popW = Math.max(196, Math.min(264, Math.round(rect.width || 196)));
        const estH = Math.min(320, options.length * 36 + 14);
        const top = (rect.bottom + 6 + estH <= vh - 12)
            ? Math.round(rect.bottom + 6)
            : Math.max(12, Math.round(rect.top - estH - 6));
        const left = Math.max(12, Math.min(vw - popW - 12, Math.round(rect.right - popW)));

        pop.style.top = `${top}px`;
        pop.style.left = `${left}px`;
        pop.style.width = `${popW}px`;
        document.body.appendChild(pop);
    });

    return btn;
}

function makeNativeSegmented(options, currentVal, onSelect) {
    const seg = document.createElement('div');
    seg.className = 'agy-ns-seg';
    for (let i = 0; i < options.length; i++) {
        const [val, label] = options[i];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = label;
        btn.setAttribute('data-active', val === currentVal ? '1' : '0');
        btn.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            onSelect(val);
        });
        seg.appendChild(btn);
    }
    return seg;
}

function isElementVisible(el) {
    if (!el || el.nodeType !== 1) return false;
    let cur = el;
    while (cur && cur.nodeType === 1) {
        if (cur.hidden) return false;
        if (cur.style && cur.style.display === 'none') return false;
        if (cur.getAttribute && (cur.getAttribute('aria-hidden') === 'true' || cur.getAttribute('data-state') === 'inactive')) return false;
        const cls = String(cur.className || '');
        if (/(?:^|\s)hidden(?:\s|$)/.test(cls)) return false;
        cur = cur.parentElement;
    }
    if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function' && typeof el.getBoundingClientRect === 'function') {
        try {
            const bodyRect = document.body && document.body.getBoundingClientRect ? document.body.getBoundingClientRect() : null;
            if (bodyRect && bodyRect.width > 0) {
                const cs = window.getComputedStyle(el);
                if (cs && (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0')) return false;
                const r = el.getBoundingClientRect();
                if (r && r.width === 0 && r.height === 0) return false;
            }
        } catch {}
    }
    return true;
}

function getOwnBgTokens(el) {
    return String((el && el.className) || '')
        .split(/\s+/)
        .filter((t) => /^bg-/.test(t) && t !== 'bg-transparent' && !t.startsWith('hover:'));
}

function isOpaqueCssColor(c) {
    if (!c || c === 'transparent') return false;
    return !/rgba\([^)]*,\s*0(?:\.0+)?\)$/.test(c);
}

// Strict detection of the highlighted Settings sidebar item:
// Antigravity 2.42+ exact class `bg-sidebar-secondary`, then explicit ARIA/data state,
// then a UNIQUE highlighted background token/computed color (exactly one item).
function findActiveSidebarItem(navItems) {
    for (let i = 0; i < navItems.length; i++) {
        const el = navItems[i].el;
        if (!el) continue;
        if (/\bbg-sidebar-secondary\b/.test(String(el.className || ''))) {
            return navItems[i];
        }
    }
    for (let i = 0; i < navItems.length; i++) {
        const el = navItems[i].el;
        if (!el || !el.getAttribute) continue;
        if (el.getAttribute('aria-current') === 'page'
            || el.getAttribute('aria-selected') === 'true'
            || el.getAttribute('data-state') === 'active'
            || el.getAttribute('data-active') === 'true') {
            return navItems[i];
        }
    }

    const tokenHits = navItems.filter((n) => getOwnBgTokens(n.el).length > 0);
    if (tokenHits.length === 1) return tokenHits[0];

    if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
        try {
            const bgHits = navItems.filter((n) => isOpaqueCssColor(window.getComputedStyle(n.el).backgroundColor || ''));
            if (bgHits.length === 1) return bgHits[0];
        } catch {}
    }
    return null;
}

function findOfficialTestIdNavItems() {
    if (typeof document === 'undefined' || !document.querySelectorAll) return [];
    const btns = Array.from(document.querySelectorAll('[data-testid^="settings-nav-item-"]'))
        .filter((el) => (!el.closest || !el.closest('[data-agy-native-settings="1"]')) && isElementVisible(el));
    return btns.map((el) => {
        const rawScreen = String((el.getAttribute && el.getAttribute('data-testid')) || '').replace(/^settings-nav-item-/, '').trim();
        const tabId = AGY_TESTID_TO_TAB[rawScreen.toLowerCase()] || 'other';
        return { el, tabId, rawScreen };
    });
}

function findSettingsNavItems() {
    if (typeof document === 'undefined' || !document.querySelectorAll) return [];
    const testIdItems = findOfficialTestIdNavItems();
    if (testIdItems.length >= 2) return testIdItems;

    const candidates = document.querySelectorAll('button, a, [role="tab"], [role="button"]');
    const matched = [];
    const seenTabs = new Set();
    for (let i = 0; i < candidates.length; i++) {
        const el = candidates[i];
        if (!el || (el.closest && el.closest('[data-agy-native-settings="1"]'))) continue;
        // Cheap O(1) label check BEFORE expensive getComputedStyle / getBoundingClientRect visibility reflow
        const tabId = matchOfficialTabId(getNativeTextOriginal(el));
        if (!tabId) continue;
        if (!isElementVisible(el)) continue;
        if (typeof el.getBoundingClientRect === 'function') {
            const r = el.getBoundingClientRect();
            if (r && r.width > 0 && r.left > 360) continue;
        }
        matched.push({ el, tabId });
        seenTabs.add(tabId);
    }

    if (seenTabs.size < 2) return [];
    return matched;
}

function findSettingsContentHost(matchedNavItems) {
    if (typeof document === 'undefined' || !document.querySelectorAll) return null;

    const sidebarRoot = (document.querySelector && document.querySelector('[data-testid="settings-sidebar"]')) || null;
    const isInsideNav = (node) => {
        if (!node) return false;
        if (sidebarRoot && (node === sidebarRoot || (sidebarRoot.contains && sidebarRoot.contains(node)) || (node.contains && node.contains(sidebarRoot)))) {
            return true;
        }
        for (let i = 0; i < matchedNavItems.length; i++) {
            const navEl = matchedNavItems[i].el;
            if (navEl === node) return true;
            if (node.contains && node.contains(navEl)) return true;
            if (navEl.contains && navEl.contains(node)) return true;
        }
        return false;
    };

    // 1. Prefer the SINGLE VISIBLE .max-w-2xl settings container (Antigravity 2.42 keeps inactive tabs in DOM with display:none!)
    const maxWList = Array.from(document.querySelectorAll('.max-w-2xl, .max-w-3xl')).filter(
        (el) => (!el.closest || !el.closest('[data-agy-native-settings="1"]')) && !isInsideNav(el) && isElementVisible(el)
    );
    for (let i = 0; i < maxWList.length; i++) {
        const panel = maxWList[i];
        const stacks = panel.querySelectorAll
            ? Array.from(panel.querySelectorAll('.flex.flex-col.gap-8, .flex.flex-col.gap-6, .space-y-8, .space-y-6'))
                .filter((st) => (!st.closest || !st.closest('[data-agy-native-settings="1"]')) && isElementVisible(st))
            : [];
        if (stacks.length > 0) {
            return { sectionsWrap: stacks[0], firstCard: null, firstSection: null };
        }
        return { sectionsWrap: panel, firstCard: null, firstSection: null };
    }

    // 2. Fallback: visible native .agy-card inside .space-y-2 (outside sidebar)
    const cards = Array.from(document.querySelectorAll('.agy-card')).filter(
        (c) => (!c.closest || !c.closest('[data-agy-native-settings="1"]')) && !isInsideNav(c) && isElementVisible(c)
    );
    for (let i = 0; i < cards.length; i++) {
        const card = cards[i];
        const sec = card.closest && card.closest('.space-y-2');
        if (sec && sec.parentElement && !isInsideNav(sec.parentElement) && isElementVisible(sec.parentElement)) {
            return { sectionsWrap: sec.parentElement, firstCard: card, firstSection: sec };
        }
    }
    if (cards.length > 0 && cards[0].parentElement && !isInsideNav(cards[0].parentElement) && isElementVisible(cards[0].parentElement)) {
        return { sectionsWrap: cards[0].parentElement, firstCard: cards[0], firstSection: cards[0] };
    }

    return null;
}

function getContentHeadings(levels) {
    if (typeof document === 'undefined' || !document.querySelectorAll) return [];
    return Array.from(document.querySelectorAll(levels)).filter((h) => {
        if (!levels.includes(String(h.tagName || '').toLowerCase())) return false;
        if (h.closest && h.closest('[data-agy-native-settings="1"]')) return false;
        if (!isElementVisible(h)) return false;
        if (typeof h.getBoundingClientRect === 'function') {
            const r = h.getBoundingClientRect();
            if (r && r.width > 0 && r.left < 240 && r.width < 220) return false;
        }
        return true;
    });
}

function detectActiveOfficialSettingsContext() {
    if (typeof document === 'undefined' || !document.querySelectorAll) return null;

    const testIdItems = findOfficialTestIdNavItems();
    const navItems = testIdItems.length >= 2 ? testIdItems : findSettingsNavItems();
    if (!navItems.length) return null;

    let activeTab = '';

    // Signal 1: Official sidebar active pill (language-independent via data-testid & bg-sidebar-secondary)
    const activeItem = findActiveSidebarItem(navItems);
    if (activeItem) {
        activeTab = activeItem.tabId;
    } else if (testIdItems.length >= 2) {
        // Official sidebar is visible and NO nav item has bg-sidebar-secondary (e.g. Account card at bottom is active) -> do NOT inject!
        return null;
    }

    // Signal 2: Visible page title fallback ONLY when official data-testid sidebar is absent
    if (!activeTab && testIdItems.length < 2) {
        const hs = getContentHeadings('h1, h2');
        for (let i = 0; i < hs.length; i++) {
            const tid = matchOfficialTabId(getNativeTextOriginal(hs[i]));
            if (tid) { activeTab = tid; break; }
        }
    }

    if (!activeTab || !AGY_NATIVE_MANAGED_TABS.has(activeTab)) return null;

    const host = findSettingsContentHost(navItems);
    if (!host || !host.sectionsWrap) return null;
    return {
        tabId: activeTab,
        sectionsWrap: host.sectionsWrap,
        firstCard: host.firstCard,
        navItems
    };
}

function triggerLocalWallpaperPicker() {
    if (typeof document === 'undefined') return;
    let inp = document.getElementById('agy-ns-wp-file-input');
    if (!inp) {
        inp = document.createElement('input');
        inp.type = 'file';
        inp.id = 'agy-ns-wp-file-input';
        inp.accept = 'image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm';
        inp.style.display = 'none';
        inp.setAttribute('data-agy-native-settings', '1');
        inp.addEventListener('change', () => {
            const file = inp.files && inp.files[0];
            if (!file || typeof setCustomWallpaperFile !== 'function') return;
            setCustomWallpaperFile(file, () => syncNativeSettingsPage(true));
            inp.value = '';
        });
        document.body.appendChild(inp);
    }
    inp.click();
}

function triggerSettingsImportPicker(feedbackBtn, isRu) {
    if (typeof document === 'undefined') return;
    let inp = document.getElementById('agy-ns-import-file-input');
    if (!inp) {
        inp = document.createElement('input');
        inp.type = 'file';
        inp.id = 'agy-ns-import-file-input';
        inp.accept = '.json,application/json';
        inp.style.display = 'none';
        inp.setAttribute('data-agy-native-settings', '1');
        document.body.appendChild(inp);
    }
    inp.onchange = () => {
        const file = inp.files && inp.files[0];
        if (!file || typeof FileReader === 'undefined') return;
        const reader = new FileReader();
        reader.onload = () => {
            const res = typeof importAgySettingsJson === 'function' ? importAgySettingsJson(String(reader.result || '')) : { ok: false };
            if (feedbackBtn) {
                const orig = feedbackBtn.textContent;
                feedbackBtn.textContent = res.ok ? (isRu ? 'Загружено ✓' : 'Loaded ✓') : (isRu ? 'Ошибка JSON' : 'Invalid JSON');
                setTimeout(() => { feedbackBtn.textContent = orig; }, 1600);
            }
        };
        reader.readAsText(file);
        inp.value = '';
    };
    inp.click();
}

function buildLanguageRowElement() {
    const curLang = typeof getSavedLanguage === 'function' ? getSavedLanguage() : 'ru';
    const copy = AGY_NATIVE_LANG_COPY[curLang] || AGY_NATIVE_LANG_COPY.en;
    const langs = typeof AGY_SUPPORTED_LANGUAGES !== 'undefined'
        ? AGY_SUPPORTED_LANGUAGES
        : [{ code: 'ru', native: 'Русский', nameEn: 'Russian' }, { code: 'en', native: 'English', nameEn: 'English' }];

    const opts = langs.map((l) => ({
        value: l.code,
        label: l.native,
        sub: l.code === 'en' ? '' : l.nameEn
    }));
    const dd = makeNativeDropdown('agy-ns-lang-select', opts, curLang, copy.title, (nextCode) => {
        if (typeof applyLanguageMode === 'function') {
            applyLanguageMode(nextCode, true);
        }
    });

    const row = makeNativeRow(copy.title, copy.desc, dd);
    row.id = 'agy-ns-language-row';
    return row;
}

// =========================================================================
// TAB 1: GENERAL (Общие) — Language & Translation, Chat & Productivity, Plugin Info & Updates
// =========================================================================
function buildGeneralTabSections(cfg, isRu) {
    const sections = [];

    // 1. Language & Translation
    const langSec = makeNativeCardSection(
        'agy-ns-sec-langtools',
        isRu ? 'Язык и перевод' : 'Language & Translation'
    );
    langSec.card.appendChild(buildLanguageRowElement());
    langSec.card.appendChild(makeNativeRow(
        isRu ? 'Dev-режим терминов' : 'Developer terminology mode',
        isRu ? 'Оставлять Commit, Push, Branch и Workspace на английском' : 'Keep Git and IDE terms (Commit, Push, Branch, Workspace) in English',
        makeNativeSwitch(Boolean(cfg.devRussian), 'Dev terminology mode', () => {
            updateAgySettings({ devRussian: !getAgySettings().devRussian }, true);
        })
    ));
    langSec.card.appendChild(makeNativeRow(
        isRu ? 'Обратный поиск в Настройках' : 'Reverse localized search',
        isRu ? 'Подсказывать английские ключи при вводе запроса на вашем языке' : 'Suggest English setting keys when typing localized queries',
        makeNativeSwitch(cfg.ruSearch !== false, 'Reverse localized search', () => {
            updateAgySettings({ ruSearch: getAgySettings().ruSearch === false }, true);
        })
    ));
    langSec.card.appendChild(makeNativeRow(
        isRu ? 'Точечный перевод (Alt+Shift+Click)' : 'Inline translation editor (Alt+Shift+Click)',
        isRu ? 'Кликните с Alt+Shift по любой фразе интерфейса для правки на лету' : 'Hold Alt+Shift and click any UI label to customize its translation',
        makeNativeSwitch(cfg.liveTranslate !== false, 'Inline translation editor', () => {
            updateAgySettings({ liveTranslate: getAgySettings().liveTranslate === false }, true);
        })
    ));
    sections.push(langSec.sec);

    // 2. Chat & Productivity
    const chatSec = makeNativeCardSection(
        'agy-ns-sec-chat',
        isRu ? 'Чат и продуктивность' : 'Chat & Productivity'
    );
    chatSec.card.appendChild(makeNativeRow(
        isRu ? 'Миникарта чата' : 'Turn minimap',
        isRu ? 'Вертикальная шкала ходов, ошибок и закладок у правого края' : 'Right-edge vertical navigator for turns, errors, and pins',
        makeNativeSwitch(cfg.turnMinimap !== false, 'Turn minimap', () => {
            updateAgySettings({ turnMinimap: getAgySettings().turnMinimap === false }, true);
        })
    ));
    chatSec.card.appendChild(makeNativeRow(
        isRu ? 'Живое превью кода' : 'Inline live code preview',
        isRu ? 'Песочница SVG/HTML (CSP), дерево JSON и таблицы CSV' : 'Sandboxed SVG/HTML preview, collapsible JSON tree, and CSV table',
        makeNativeSwitch(cfg.codePreview !== false, 'Live code preview', () => {
            updateAgySettings({ codePreview: getAgySettings().codePreview === false }, true);
        })
    ));
    chatSec.card.appendChild(makeNativeRow(
        isRu ? 'Быстрые чипы и черновик (Alt+Shift+Q)' : 'Quick chips & scratchpad (Alt+Shift+Q)',
        isRu ? '1-клик промпты над вводом и сохранённые сниппеты' : '1-click prompt chips above composer and reusable snippets',
        makeNativeSwitch(cfg.quickChips !== false, 'Quick chips', () => {
            updateAgySettings({ quickChips: getAgySettings().quickChips === false }, true);
        })
    ));
    chatSec.card.appendChild(makeNativeRow(
        isRu ? 'Закладки в чате (Alt+Shift+B)' : 'Chat bookmarks (Alt+Shift+B)',
        isRu ? 'Закрепление важных сообщений и быстрый переход' : 'Pin important replies and jump back in 1 click',
        makeNativeSwitch(cfg.chatBookmarks !== false, 'Chat bookmarks', () => {
            updateAgySettings({ chatBookmarks: getAgySettings().chatBookmarks === false }, true);
        })
    ));
    chatSec.card.appendChild(makeNativeRow(
        isRu ? 'Сворачивать длинный код' : 'Fold long code blocks',
        isRu ? 'Липкая кнопка сворачивания для блоков от 48 строк' : 'Sticky fold button for blocks of 48+ lines',
        makeNativeSwitch(cfg.codeFolding !== false, 'Code folding', () => {
            updateAgySettings({ codeFolding: !getAgySettings().codeFolding }, true);
        })
    ));
    chatSec.card.appendChild(makeNativeRow(
        isRu ? 'Навигация по промптам (Alt+↑ / Alt+↓)' : 'Prompt navigation (Alt+↑ / Alt+↓)',
        isRu ? 'Быстрый переход между сообщениями в длинных диалогах' : 'Jump between user prompts in long conversations',
        makeNativeSwitch(cfg.turnNav !== false, 'Turn navigation', () => {
            updateAgySettings({ turnNav: !getAgySettings().turnNav }, true);
        })
    ));
    sections.push(chatSec.sec);

    // 3. Plugin Info, Auto-Updates & Backup
    const sysSec = makeNativeCardSection(
        'agy-ns-sec-system',
        isRu ? 'О плагине и обновления' : 'Plugin Info & Updates'
    );
    const ver = typeof AGY_RU_VERSION === 'string' && AGY_RU_VERSION ? `v${AGY_RU_VERSION}` : '';
    const langCount = typeof AGY_SUPPORTED_LANGUAGES !== 'undefined' ? AGY_SUPPORTED_LANGUAGES.length : 19;
    sysSec.card.appendChild(makeNativeRow(
        isRu ? 'Автопроверка обновлений' : 'Auto-check updates',
        isRu ? 'Проверять новые релизы на GitHub раз в 30 минут (SHA-256)' : 'Check GitHub Releases every 30 minutes (SHA-256 verified)',
        makeNativeSwitch(cfg.autoCheckUpdates !== false, 'Auto check updates', () => {
            updateAgySettings({ autoCheckUpdates: getAgySettings().autoCheckUpdates === false }, true);
        })
    ));

    const backupActs = document.createElement('div');
    backupActs.className = 'agy-ns-right';
    const checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'agy-ns-btn';
    const updBusy = typeof agyUpdateState !== 'undefined' && (agyUpdateState.status === 'checking' || agyUpdateState.status === 'installing' || agyUpdateState.status === 'restarting');
    const hasUpd = typeof agyUpdateState !== 'undefined' && agyUpdateState.hasUpdate && agyUpdateState.latestTag;
    checkBtn.disabled = Boolean(updBusy);
    checkBtn.textContent = typeof getAgyUpdateButtonLabel === 'function'
        ? getAgyUpdateButtonLabel(isRu)
        : (hasUpd ? `↑ ${agyUpdateState.latestTag}` : (isRu ? 'Проверить' : 'Check updates'));
    if (typeof agyUpdateState !== 'undefined' && agyUpdateState.error) {
        checkBtn.title = agyUpdateState.error;
    }
    checkBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        if (typeof agyUpdateState !== 'undefined' && (agyUpdateState.status === 'installing' || agyUpdateState.status === 'restarting' || agyUpdateState.status === 'checking')) {
            return;
        }
        if (typeof agyUpdateState !== 'undefined' && agyUpdateState.hasUpdate && typeof triggerAgyUpdateInstall === 'function') {
            checkBtn.disabled = true;
            checkBtn.textContent = isRu ? 'Обновление…' : 'Updating…';
            triggerAgyUpdateInstall().then((res) => {
                if (!res || !res.ok) {
                    checkBtn.disabled = false;
                    checkBtn.textContent = isRu ? 'Ошибка (повторить)' : 'Update failed (retry)';
                    if (res && res.error) checkBtn.title = res.error;
                }
            });
            return;
        }
        if (typeof checkForAgyUpdates === 'function') {
            checkBtn.disabled = true;
            checkBtn.textContent = isRu ? 'Проверка…' : 'Checking…';
            checkForAgyUpdates({ force: true, manual: true }).then((res) => {
                checkBtn.disabled = false;
                checkBtn.textContent = res && res.hasUpdate
                    ? `↑ ${res.latestTag}`
                    : (isRu ? 'Актуально ✓' : 'Up to date ✓');
                if (!res || !res.hasUpdate) {
                    setTimeout(() => { checkBtn.textContent = isRu ? 'Проверить' : 'Check updates'; }, 2400);
                }
            });
        }
    });
    const expBtn = document.createElement('button');
    expBtn.type = 'button';
    expBtn.className = 'agy-ns-btn';
    expBtn.textContent = isRu ? 'Экспорт' : 'Export';
    expBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        try {
            if (typeof exportAgySettingsJson === 'function') {
                const json = exportAgySettingsJson();
                if (typeof Blob !== 'undefined' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
                    const blob = new Blob([json], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'antigravity-suite-settings.json';
                    a.click();
                    setTimeout(() => URL.revokeObjectURL(url), 1000);
                }
                expBtn.textContent = isRu ? 'Сохранено ✓' : 'Saved ✓';
                setTimeout(() => { expBtn.textContent = isRu ? 'Экспорт' : 'Export'; }, 1400);
            }
        } catch {}
    });
    const impBtn = document.createElement('button');
    impBtn.type = 'button';
    impBtn.className = 'agy-ns-btn';
    impBtn.textContent = isRu ? 'Импорт' : 'Import';
    impBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        triggerSettingsImportPicker(impBtn, isRu);
    });
    const rstBtn = document.createElement('button');
    rstBtn.type = 'button';
    rstBtn.className = 'agy-ns-btn agy-ns-btn-danger';
    rstBtn.textContent = isRu ? 'Сброс' : 'Reset';
    rstBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        if (typeof setCustomCss === 'function') setCustomCss('', true);
        if (typeof updateAgySettings === 'function' && typeof AGY_DEFAULT_SETTINGS !== 'undefined') {
            updateAgySettings(AGY_DEFAULT_SETTINGS, true);
        }
    });
    backupActs.appendChild(checkBtn);
    backupActs.appendChild(expBtn);
    backupActs.appendChild(impBtn);
    backupActs.appendChild(rstBtn);

    sysSec.card.appendChild(makeNativeRow(
        ver ? `Antigravity Multi-Language Suite ${ver}` : 'Antigravity Multi-Language Suite',
        isRu
            ? `${langCount} языков локально · 0 телеметрии · 0 CDP-портов · Резервная копия настроек`
            : `${langCount} local languages · 0 telemetry · 0 CDP ports · Configuration backup`,
        backupActs
    ));
    sections.push(sysSec.sec);

    return sections;
}

// =========================================================================
// TAB 2: APPEARANCE (Внешний вид) — Purely visual: Themes, FX, Typography, CSS
// =========================================================================
function buildAppearanceTabSections(cfg, isRu) {
    const sections = [];

    // 1. Themes & Backdrop
    const themeSec = makeNativeCardSection(
        'agy-ns-sec-themes',
        isRu ? 'Темы и фон' : 'Themes & Backdrop'
    );

    const themeGrid = document.createElement('div');
    themeGrid.className = 'agy-ns-theme-grid';
    const themeIds = typeof AGY_THEME_PRESETS !== 'undefined'
        ? Object.keys(AGY_THEME_PRESETS)
        : ['default', 'obsidian-glass', 'midnight-nebula', 'emerald-terminal', 'warm-night', 'warm-paper', 'frost-light'];
    for (let i = 0; i < themeIds.length; i++) {
        const tid = themeIds[i];
        const preset = typeof getThemePreset === 'function'
            ? getThemePreset(tid)
            : { id: tid, label: tid, labelEn: tid, hint: '', hintEn: '', preview: ['#0c0d10', '#1a1c23', '#8ab4f8'] };
        const cardBtn = document.createElement('button');
        cardBtn.type = 'button';
        cardBtn.className = 'agy-ns-theme-card';
        cardBtn.setAttribute('data-active', (cfg.theme || 'default') === tid ? '1' : '0');
        cardBtn.setAttribute('data-agy-ns-theme', tid);

        const dots = document.createElement('span');
        dots.className = 'agy-ns-dots';
        const cols = preset.preview || ['#0c0d10', '#1a1c23', '#8ab4f8'];
        for (let c = 0; c < cols.length; c++) {
            const dot = document.createElement('span');
            dot.className = 'agy-ns-dot';
            dot.style.background = cols[c];
            dots.appendChild(dot);
        }
        const meta = document.createElement('span');
        meta.className = 'agy-ns-card-meta';
        const nm = document.createElement('span');
        nm.className = 'agy-ns-card-name';
        nm.textContent = isRu ? preset.label : (preset.labelEn || preset.label);
        const ht = document.createElement('span');
        ht.className = 'agy-ns-card-hint';
        ht.textContent = isRu ? preset.hint : (preset.hintEn || preset.hint);
        meta.appendChild(nm);
        meta.appendChild(ht);

        cardBtn.appendChild(dots);
        cardBtn.appendChild(meta);
        cardBtn.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            updateAgySettings({ theme: tid }, true);
        });
        themeGrid.appendChild(cardBtn);
    }
    const themeGridRow = makeNativeRow(
        isRu ? 'Палитра темы' : 'Theme preset',
        isRu ? '7 светлых и тёмных палитр для всего интерфейса' : '7 dark and daylight palettes across the workspace',
        null,
        'agy-ns-row-col'
    );
    themeGridRow.appendChild(themeGrid);
    themeSec.card.appendChild(themeGridRow);

    const swatchWrap = document.createElement('div');
    swatchWrap.className = 'agy-ns-swatches';
    const accentIds = typeof AGY_ACCENT_PALETTES !== 'undefined'
        ? Object.keys(AGY_ACCENT_PALETTES)
        : ['blue', 'violet', 'emerald', 'amber', 'rose', 'cyan'];
    for (let i = 0; i < accentIds.length; i++) {
        const aid = accentIds[i];
        const pal = typeof getAccentPalette === 'function'
            ? getAccentPalette(aid)
            : { id: aid, label: aid, labelEn: aid, hex: '#8ab4f8', solid: '#2563eb' };
        const sw = document.createElement('button');
        sw.type = 'button';
        sw.className = 'agy-ns-swatch';
        sw.setAttribute('data-active', (cfg.accent || 'blue') === aid ? '1' : '0');
        sw.title = isRu ? pal.label : (pal.labelEn || pal.label);
        sw.style.background = pal.solid;
        if (typeof sw.style.setProperty === 'function') {
            sw.style.setProperty('--swatch-ring', pal.hex);
        }
        sw.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            updateAgySettings({ accent: aid }, true);
        });
        swatchWrap.appendChild(sw);
    }
    themeSec.card.appendChild(makeNativeRow(
        isRu ? 'Акцентный цвет' : 'Accent color',
        isRu ? 'Подсветка активных элементов и живых эффектов' : 'Accent tint for active controls and effects',
        swatchWrap
    ));

    const wpList = typeof AGY_WALLPAPER_PRESETS !== 'undefined'
        ? AGY_WALLPAPER_PRESETS
        : [{ id: 'none', label: 'Нет', labelEn: 'Off' }];
    const wpDd = makeNativeDropdown(
        'agy-ns-wp-select',
        wpList.map((w) => ({ value: w.id, label: isRu ? w.label : (w.labelEn || w.label) })),
        cfg.wallpaper || 'none',
        isRu ? 'Живой фон' : 'Live backdrop',
        (val) => {
            if (val === 'custom') {
                const hasExisting = typeof readStoredCustomWallpaper === 'function' && readStoredCustomWallpaper();
                if (!hasExisting) {
                    triggerLocalWallpaperPicker();
                    return;
                }
            }
            updateAgySettings({ wallpaper: val }, true);
        }
    );
    const wpControlsWrap = document.createElement('div');
    wpControlsWrap.className = 'agy-ns-right';
    wpControlsWrap.appendChild(wpDd);
    const wpFileBtn = document.createElement('button');
    wpFileBtn.type = 'button';
    wpFileBtn.className = 'agy-ns-btn';
    wpFileBtn.textContent = isRu ? 'Файл…' : 'File…';
    wpFileBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        triggerLocalWallpaperPicker();
    });
    wpControlsWrap.appendChild(wpFileBtn);
    const customMeta = typeof readStoredCustomWallpaper === 'function' ? readStoredCustomWallpaper() : null;
    if (customMeta) {
        const wpClear = document.createElement('button');
        wpClear.type = 'button';
        wpClear.className = 'agy-ns-btn agy-ns-btn-danger';
        wpClear.textContent = '✕';
        wpClear.title = isRu ? 'Удалить свой файл' : 'Remove custom file';
        wpClear.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            if (typeof clearCustomWallpaper === 'function') clearCustomWallpaper();
            syncNativeSettingsPage(true);
        });
        wpControlsWrap.appendChild(wpClear);
    }
    themeSec.card.appendChild(makeNativeRow(
        isRu ? 'Живой фон и обои' : 'Live backdrop',
        customMeta && customMeta.name
            ? (isRu ? `Локальный файл: ${customMeta.name}` : `Local file: ${customMeta.name}`)
            : (isRu ? 'Процедурные сцены или локальный PNG/GIF/MP4 (0 сети)' : 'Procedural scenes or local PNG/GIF/MP4 (0 network)'),
        wpControlsWrap
    ));

    if ((cfg.wallpaper || 'none') !== 'none') {
        themeSec.card.appendChild(makeNativeRow(
            isRu ? 'Яркость фона' : 'Backdrop opacity',
            null,
            makeNativeSegmented([['20', '20%'], ['35', '35%'], ['50', '50%'], ['65', '65%']], cfg.wallpaperOpacity || '35', (val) => {
                updateAgySettings({ wallpaperOpacity: val }, true);
            })
        ));
        themeSec.card.appendChild(makeNativeRow(
            isRu ? 'Размытие фона' : 'Backdrop blur',
            null,
            makeNativeSegmented([['0', '0px'], ['4', '4px'], ['10', '10px'], ['18', '18px']], cfg.wallpaperBlur || '0', (val) => {
                updateAgySettings({ wallpaperBlur: val }, true);
            })
        ));
    }

    themeSec.card.appendChild(makeNativeRow(
        isRu ? 'Атмосфера по времени суток' : 'Time-of-day atmosphere',
        isRu ? 'Автоматически переключать тему: утро, день, вечер и ночь' : 'Automatically shift palettes for morning, day, evening, and night',
        makeNativeSwitch(Boolean(cfg.timeOfDayTheme), 'Time of day atmosphere', () => {
            updateAgySettings({ timeOfDayTheme: !getAgySettings().timeOfDayTheme }, true);
        })
    ));
    sections.push(themeSec.sec);

    // 2. Visual Effects
    const fxSec = makeNativeCardSection(
        'agy-ns-sec-effects',
        isRu ? 'Визуальные эффекты' : 'Visual Effects'
    );
    const fxList = typeof AGY_FX_MODES !== 'undefined'
        ? AGY_FX_MODES
        : [{ id: 'none', label: 'Выкл', labelEn: 'Off' }];
    fxSec.card.appendChild(makeNativeRow(
        isRu ? 'Живая атмосфера (FX)' : 'Ambient atmosphere',
        isRu ? 'Частицы с автопаузой при сворачивании окна' : 'Ambient particles with automatic pause when hidden',
        makeNativeDropdown(
            'agy-ns-fx-select',
            fxList.map((f) => ({ value: f.id, label: isRu ? f.label : (f.labelEn || f.label) })),
            cfg.ambientFx || 'none',
            'Ambient FX',
            (val) => updateAgySettings({ ambientFx: val }, true)
        )
    ));
    if ((cfg.ambientFx || 'none') !== 'none') {
        fxSec.card.appendChild(makeNativeRow(
            isRu ? 'Интенсивность FX' : 'Effect intensity',
            null,
            makeNativeSegmented(
                isRu ? [['subtle', 'Тихо'], ['medium', 'Средне'], ['vivid', 'Ярко']] : [['subtle', 'Subtle'], ['medium', 'Medium'], ['vivid', 'Vivid']],
                cfg.ambientIntensity || 'medium',
                (val) => updateAgySettings({ ambientIntensity: val }, true)
            )
        ));
    }
    fxSec.card.appendChild(makeNativeRow(
        isRu ? 'Призма поля ввода' : 'Prism composer aura',
        isRu ? 'Анимированная неоновая рамка вокруг поля промпта' : 'Animated neon aura around the prompt box',
        makeNativeSwitch(Boolean(cfg.composerGlow), 'Prism composer aura', () => {
            updateAgySettings({ composerGlow: !getAgySettings().composerGlow }, true);
        })
    ));
    fxSec.card.appendChild(makeNativeRow(
        isRu ? 'Сияние курсора' : 'Cursor glow',
        isRu ? 'Мягкий световой шлейф и волны при клике' : 'Soft light trail and click ripples',
        makeNativeSwitch(Boolean(cfg.cursorGlow), 'Cursor glow', () => {
            updateAgySettings({ cursorGlow: !getAgySettings().cursorGlow }, true);
        })
    ));
    fxSec.card.appendChild(makeNativeRow(
        isRu ? 'Искры при печати' : 'Typing sparks',
        isRu ? 'Деликатные искры в чате при наборе и Enter' : 'Subtle sparks while typing and pressing Enter',
        makeNativeSwitch(Boolean(cfg.typingSparks), 'Typing sparks', () => {
            updateAgySettings({ typingSparks: !getAgySettings().typingSparks }, true);
        })
    ));
    sections.push(fxSec.sec);

    // 3. Typography & Layout
    const layoutSec = makeNativeCardSection(
        'agy-ns-sec-layout',
        isRu ? 'Шрифты и раскладка' : 'Typography & Layout'
    );
    layoutSec.card.appendChild(makeNativeRow(
        isRu ? 'Ширина чата' : 'Chat width',
        isRu ? 'Максимальная ширина колонки диалога' : 'Maximum width of the conversation column',
        makeNativeSegmented(
            isRu ? [['default', 'Авто'], ['wide', 'Широкий'], ['full', 'Во всю']] : [['default', 'Auto'], ['wide', 'Wide'], ['full', 'Full']],
            cfg.chatWidth || 'default',
            (val) => updateAgySettings({ chatWidth: val }, true)
        )
    ));
    layoutSec.card.appendChild(makeNativeRow(
        isRu ? 'Масштаб шрифта чата' : 'Chat font scale',
        null,
        makeNativeSegmented([['90', '90%'], ['100', '100%'], ['110', '110%'], ['120', '120%']], cfg.chatFontScale || '100', (val) => {
            updateAgySettings({ chatFontScale: val }, true);
        })
    ));
    const uiPresets = typeof AGY_UI_FONT_PRESETS !== 'undefined' ? AGY_UI_FONT_PRESETS : [{ id: 'default', label: 'Стандарт', labelEn: 'Default' }];
    const codePresets = typeof AGY_CODE_FONT_PRESETS !== 'undefined' ? AGY_CODE_FONT_PRESETS : [{ id: 'default', label: 'Стандарт', labelEn: 'Default' }];
    layoutSec.card.appendChild(makeNativeRow(
        isRu ? 'Локальный шрифт UI' : 'Local UI font',
        isRu ? 'Системный шрифт интерфейса без сетевых загрузок' : 'Local system UI font family',
        makeNativeDropdown(
            'agy-ns-uifont-select',
            uiPresets.map((p) => ({ value: p.id, label: isRu ? p.label : (p.labelEn || p.label) })),
            cfg.uiFont || 'default',
            'UI font',
            (val) => updateAgySettings({ uiFont: val }, true)
        )
    ));
    layoutSec.card.appendChild(makeNativeRow(
        isRu ? 'Локальный шрифт кода' : 'Local code font',
        isRu ? 'Моноширинный шрифт для блоков кода' : 'Monospace font for code blocks',
        makeNativeDropdown(
            'agy-ns-codefont-select',
            codePresets.map((p) => ({ value: p.id, label: isRu ? p.label : (p.labelEn || p.label) })),
            cfg.codeFont || 'default',
            'Code font',
            (val) => updateAgySettings({ codeFont: val }, true)
        )
    ));
    layoutSec.card.appendChild(makeNativeRow(
        isRu ? 'Лигатуры в коде' : 'Code ligatures',
        isRu ? 'Отображать составные символы (===, =>, !=)' : 'Render combined font ligatures (===, =>, !=)',
        makeNativeSwitch(cfg.codeLigatures !== false, 'Code ligatures', () => {
            updateAgySettings({ codeLigatures: !getAgySettings().codeLigatures }, true);
        })
    ));
    sections.push(layoutSec.sec);

    // 4. Style Code & Custom CSS
    const styleSec = makeNativeCardSection(
        'agy-ns-sec-stylecss',
        isRu ? 'Код стиля и свой CSS' : 'Style Code & Custom CSS'
    );
    const codeRow = makeNativeRow(
        isRu ? 'Код стиля (AGY-STYLE)' : 'Shareable style code',
        isRu ? 'Поделитесь или примените оформление одной строкой' : 'Share or import your visual setup as a single string',
        null,
        'agy-ns-row-col'
    );
    const codeInput = document.createElement('input');
    codeInput.type = 'text';
    codeInput.className = 'agy-ns-input';
    codeInput.placeholder = 'AGY-STYLE:...';
    const styleActs = document.createElement('div');
    styleActs.className = 'agy-ns-right';
    const copyStyleBtn = document.createElement('button');
    copyStyleBtn.type = 'button';
    copyStyleBtn.className = 'agy-ns-btn';
    copyStyleBtn.textContent = isRu ? 'Скопировать стиль' : 'Copy style';
    copyStyleBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        if (typeof encodeStyleCode === 'function') {
            const code = encodeStyleCode();
            codeInput.value = code;
            try { navigator.clipboard && navigator.clipboard.writeText(code).catch(() => {}); } catch {}
            copyStyleBtn.textContent = isRu ? 'Скопировано ✓' : 'Copied ✓';
            setTimeout(() => { copyStyleBtn.textContent = isRu ? 'Скопировать стиль' : 'Copy style'; }, 1400);
        }
    });
    const applyStyleBtn = document.createElement('button');
    applyStyleBtn.type = 'button';
    applyStyleBtn.className = 'agy-ns-btn';
    applyStyleBtn.textContent = isRu ? 'Применить' : 'Apply';
    applyStyleBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        if (typeof applyStyleCode === 'function') {
            const res = applyStyleCode(codeInput.value);
            applyStyleBtn.textContent = res.ok ? (isRu ? 'Применено ✓' : 'Applied ✓') : (isRu ? 'Неверный код' : 'Invalid');
            setTimeout(() => { applyStyleBtn.textContent = isRu ? 'Применить' : 'Apply'; }, 1400);
        }
    });
    styleActs.appendChild(copyStyleBtn);
    styleActs.appendChild(applyStyleBtn);
    codeRow.appendChild(codeInput);
    codeRow.appendChild(styleActs);
    styleSec.card.appendChild(codeRow);

    const cssWrapRow = document.createElement('div');
    cssWrapRow.className = 'agy-ns-row';
    cssWrapRow.setAttribute('data-agy-native-settings', '1');
    cssWrapRow.setAttribute('data-agy-no-translate', '1');
    const cssDetails = document.createElement('details');
    cssDetails.className = 'agy-ns-details';
    const cssSum = document.createElement('summary');
    cssSum.textContent = isRu ? 'Свой CSS (Live Custom CSS)' : 'Live Custom CSS';
    cssSum.appendChild(createSvgIcon('0 0 16 16', 'M4.5 6.5L8 10l3.5-3.5', 13, true));
    const cssBody = document.createElement('div');
    cssBody.className = 'agy-ns-details-body';
    const cssArea = document.createElement('textarea');
    cssArea.className = 'agy-ns-textarea';
    cssArea.rows = 4;
    cssArea.placeholder = '/* :root { --agy-accent: #38bdf8; } */';
    cssArea.value = typeof getCustomCss === 'function' ? getCustomCss() : '';
    const cssActs = document.createElement('div');
    cssActs.className = 'agy-ns-right';
    const cssApply = document.createElement('button');
    cssApply.type = 'button';
    cssApply.className = 'agy-ns-btn';
    cssApply.textContent = isRu ? 'Применить CSS' : 'Apply CSS';
    cssApply.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        if (typeof setCustomCss === 'function') setCustomCss(cssArea.value, true);
        cssApply.textContent = isRu ? 'Применено ✓' : 'Applied ✓';
        setTimeout(() => { cssApply.textContent = isRu ? 'Применить CSS' : 'Apply CSS'; }, 1300);
    });
    const cssClear = document.createElement('button');
    cssClear.type = 'button';
    cssClear.className = 'agy-ns-btn agy-ns-btn-danger';
    cssClear.textContent = isRu ? 'Очистить' : 'Clear';
    cssClear.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        cssArea.value = '';
        if (typeof setCustomCss === 'function') setCustomCss('', true);
    });
    cssActs.appendChild(cssApply);
    cssActs.appendChild(cssClear);
    cssBody.appendChild(cssArea);
    cssBody.appendChild(cssActs);
    cssDetails.appendChild(cssSum);
    cssDetails.appendChild(cssBody);
    cssWrapRow.appendChild(cssDetails);
    styleSec.card.appendChild(cssWrapRow);
    sections.push(styleSec.sec);

    return sections;
}

// =========================================================================
// TAB 3: VOICE (Голос) — Voice button visibility in composer
// =========================================================================
function buildVoiceTabSections(cfg, isRu) {
    const voiceSec = makeNativeCardSection(
        'agy-ns-sec-voice',
        isRu ? 'Кнопка в поле ввода' : 'Composer Voice Control'
    );
    voiceSec.card.appendChild(makeNativeRow(
        isRu ? 'Скрыть кнопку микрофона' : 'Hide voice button',
        isRu ? 'Убрать кнопку голосового ввода из поля промпта' : 'Remove the voice input button from the prompt composer',
        makeNativeSwitch(Boolean(cfg.hideMicButton), 'Hide voice button', () => {
            updateAgySettings({ hideMicButton: !getAgySettings().hideMicButton }, true);
        })
    ));
    return [voiceSec.sec];
}

// =========================================================================
// TAB 4: KEYBOARD SHORTCUTS (Горячие клавиши) — Built-in suite shortcuts
// =========================================================================
function buildShortcutsTabSections(_cfg, isRu) {
    const scSec = makeNativeCardSection(
        'agy-ns-sec-shortcuts',
        isRu ? 'Горячие клавиши Antigravity Suite' : 'Antigravity Suite Shortcuts'
    );
    const items = [
        [isRu ? 'Переключить активный язык ↔ English' : 'Toggle active language ↔ English', 'Alt+Shift+L'],
        [isRu ? 'Шторка приватности (размытие секретов)' : 'Toggle Smart Privacy Curtain', 'Alt+Shift+H'],
        [isRu ? 'Сниппеты промптов и черновик' : 'Open Prompt Snippets & Scratchpad', 'Alt+Shift+Q'],
        [isRu ? 'Закладки сообщений чата' : 'Open Chat Bookmarks', 'Alt+Shift+B'],
        [isRu ? 'Экспорт диалога в Markdown (.md)' : 'Export conversation to Markdown (.md)', 'Alt+Shift+M'],
        [isRu ? 'Точечное редактирование перевода фразы' : 'Inline translation editor', 'Alt+Shift+Click'],
        [isRu ? 'Переход к предыдущему / следующему промпту' : 'Jump to previous / next prompt', 'Alt+↑ / Alt+↓']
    ];
    for (let i = 0; i < items.length; i++) {
        const kbd = document.createElement('kbd');
        kbd.className = 'agy-ns-kbd';
        kbd.textContent = items[i][1];
        scSec.card.appendChild(makeNativeRow(items[i][0], null, kbd));
    }
    return [scSec.sec];
}

// =========================================================================
// TAB 5: NOTIFICATIONS (Уведомления) — Running beam & taskbar unread (N) badge
// =========================================================================
function buildNotificationsTabSections(cfg, isRu) {
    const notifSec = makeNativeCardSection(
        'agy-ns-sec-notifications',
        isRu ? 'Индикация активности чатов' : 'Chat Activity Indicators'
    );
    notifSec.card.appendChild(makeNativeRow(
        isRu ? 'Луч активных чатов и бейдж (N)' : 'Sidebar running beam & (N) badge',
        isRu ? 'Подсветка работающих чатов в сайдбаре и счётчик завершённых фоновых ответов в заголовке окна' : 'Highlight active sidebar chats and show unread count in the window title',
        makeNativeSwitch(cfg.sidebarBeam !== false, 'Sidebar beam', () => {
            updateAgySettings({ sidebarBeam: getAgySettings().sidebarBeam === false }, true);
        })
    ));
    return [notifSec.sec];
}

// =========================================================================
// TAB 6: MODELS & USAGE (Модели и использование) — Telemetry, Token Meter, Promo Banner
// =========================================================================
function buildModelsUsageTabSections(cfg, isRu) {
    const usageSec = makeNativeCardSection(
        'agy-ns-sec-models',
        isRu ? 'Аналитика и токены' : 'Analytics & Tokens'
    );
    usageSec.card.appendChild(makeNativeRow(
        isRu ? 'Телеметрия и Heatmap 30 дн. (0 CDP)' : 'Session telemetry & 30-day Heatmap',
        isRu ? 'Скорость tok/s, экономия KV-кэша и календарь активности из локальных логов' : 'Real tok/s, KV-cache savings, and 30-day activity calendar (0 CDP)',
        makeNativeSwitch(cfg.sessionStats !== false, 'Session telemetry', () => {
            updateAgySettings({ sessionStats: getAgySettings().sessionStats === false }, true);
        })
    ));
    usageSec.card.appendChild(makeNativeRow(
        isRu ? 'Токенометр промпта' : 'Prompt token meter',
        isRu ? 'Оценка токенов с учётом кириллицы и сжатие шумных логов/ANSI в 1 клик' : 'Live token estimate and 1-click noisy log/ANSI compression',
        makeNativeSwitch(cfg.promptTokens !== false, 'Prompt token meter', () => {
            updateAgySettings({ promptTokens: getAgySettings().promptTokens === false }, true);
        })
    ));
    usageSec.card.appendChild(makeNativeRow(
        isRu ? 'Скрыть промо-баннер тарифа' : 'Hide upgrade banner',
        isRu ? 'Убрать баннер апгрейда (индикаторы квот и использования остаются)' : 'Hide promo upgrade banner while keeping usage quotas visible',
        makeNativeSwitch(Boolean(cfg.hideUpgradeBanner), 'Hide upgrade banner', () => {
            updateAgySettings({ hideUpgradeBanner: !getAgySettings().hideUpgradeBanner }, true);
        })
    ));
    return [usageSec.sec];
}

// =========================================================================
// TAB 7: PERMISSIONS (Разрешения) — Secret Guard, Command Shield, Privacy Curtain
// =========================================================================
function buildPermissionsTabSections(cfg, isRu) {
    const secSec = makeNativeCardSection(
        'agy-ns-sec-security',
        isRu ? 'Безопасность и приватность' : 'Security & Privacy'
    );
    secSec.card.appendChild(makeNativeRow(
        isRu ? 'Секрет-щит' : 'Secret Guard',
        isRu ? 'Предупреждать об API-ключах, JWT и паролях в промпте до отправки' : 'Warn on leaked API keys, JWTs, and passwords before sending',
        makeNativeSwitch(cfg.secretGuard !== false, 'Secret guard', () => {
            updateAgySettings({ secretGuard: !getAgySettings().secretGuard }, true);
        })
    ));
    secSec.card.appendChild(makeNativeRow(
        isRu ? 'Щит опасных команд ИИ' : 'AI Command Shield',
        isRu ? 'Подсвечивать рискованные shell, Git и SQL команды в ответах' : 'Highlight destructive shell, Git, and SQL commands in code blocks',
        makeNativeSwitch(cfg.commandShield !== false, 'Command shield', () => {
            updateAgySettings({ commandShield: getAgySettings().commandShield === false }, true);
        })
    ));
    secSec.card.appendChild(makeNativeRow(
        isRu ? 'Шторка приватности (Alt+Shift+H)' : 'Privacy Curtain (Alt+Shift+H)',
        isRu ? 'Точечное размытие путей, ключей, IP и email без изменения DOM' : 'Zero-DOM CSS.highlights blur for paths, IPs, keys, and emails',
        makeNativeSwitch(Boolean(cfg.privacyCurtain), 'Privacy curtain', () => {
            updateAgySettings({ privacyCurtain: !getAgySettings().privacyCurtain }, true);
        })
    ));
    return [secSec.sec];
}

function buildSectionsForOfficialTab(tabId, cfg, isRu) {
    switch (tabId) {
        case 'general': return buildGeneralTabSections(cfg, isRu);
        case 'appearance': return buildAppearanceTabSections(cfg, isRu);
        case 'voice': return buildVoiceTabSections(cfg, isRu);
        case 'shortcuts': return buildShortcutsTabSections(cfg, isRu);
        case 'notifications': return buildNotificationsTabSections(cfg, isRu);
        case 'models': return buildModelsUsageTabSections(cfg, isRu);
        case 'permissions': return buildPermissionsTabSections(cfg, isRu);
        default: return [];
    }
}

function cleanupStaleNativeSettingsDom() {
    if (typeof document === 'undefined') return;
    const staleIds = [
        'agy-ns-tab-bundle',
        'agy-ns-appearance-bundle',
        'agy-ns-language-row',
        'agy-ns-sec-lang-standalone',
        'agy-ns-suite-pane',
        'agy-ns-nav-suite-tab',
        'agy-ns-nav-suite-li'
    ];
    for (let i = 0; i < staleIds.length; i++) {
        const el = document.getElementById(staleIds[i]);
        if (el) el.remove();
    }
}

function syncNativeSettingsPage(force) {
    if (typeof document === 'undefined' || !document.body) return false;
    let isTopFrame = true;
    try { isTopFrame = window.self === window.top; } catch { isTopFrame = false; }
    if (!isTopFrame) return false;

    const ctx = detectActiveOfficialSettingsContext();
    if (!ctx || !AGY_NATIVE_MANAGED_TABS.has(ctx.tabId)) {
        cleanupStaleNativeSettingsDom();
        closeNativeDropdownPopover();
        agyNativeSettingsState.lastRenderSig = '';
        return false;
    }

    ensureNativeSettingsStyle();

    const cfg = typeof getAgySettings === 'function' ? getAgySettings() : {};
    const curLang = typeof getSavedLanguage === 'function' ? getSavedLanguage() : 'ru';
    const isRu = isNativeUiRu();
    const sig = `${ctx.tabId}|${curLang}|${JSON.stringify(cfg)}`;

    const existingBundle = document.getElementById('agy-ns-tab-bundle');
    const sameHost = existingBundle && existingBundle.parentElement === ctx.sectionsWrap && existingBundle.getAttribute('data-agy-tab') === ctx.tabId;
    if (!force && sameHost && agyNativeSettingsState.lastRenderSig === sig) {
        return true;
    }

    agyNativeSettingsState.lastRenderSig = sig;
    closeNativeDropdownPopover();
    cleanupStaleNativeSettingsDom();

    const sections = buildSectionsForOfficialTab(ctx.tabId, cfg, isRu);
    if (!sections.length) return false;

    const bundleWrap = document.createElement('div');
    bundleWrap.id = 'agy-ns-tab-bundle';
    bundleWrap.className = 'flex flex-col gap-8';
    bundleWrap.setAttribute('data-agy-tab', ctx.tabId);
    bundleWrap.setAttribute('data-agy-native-settings', '1');
    bundleWrap.setAttribute('data-agy-no-translate', '1');
    // If mounted directly inside a non-flex container, ensure clean vertical separation from native cards above
    const wrapCls = String(ctx.sectionsWrap.className || '');
    if (!/\bgap-/.test(wrapCls) && !/\bspace-y-/.test(wrapCls)) {
        bundleWrap.style.marginTop = '28px';
    }

    for (let i = 0; i < sections.length; i++) {
        bundleWrap.appendChild(sections[i]);
    }
    ctx.sectionsWrap.appendChild(bundleWrap);

    return true;
}

function scheduleNativeSettingsSync() {
    if (agyNativeSettingsState.debounceTimer) return;
    agyNativeSettingsState.debounceTimer = setTimeout(() => {
        agyNativeSettingsState.debounceTimer = 0;
        try { syncNativeSettingsPage(false); } catch {}
    }, 90);
}

function mountNativeSettingsIntegration() {
    if (typeof window === 'undefined' || typeof document === 'undefined' || !document.body) return;
    let isTopFrame = true;
    try { isTopFrame = window.self === window.top; } catch { isTopFrame = false; }
    if (!isTopFrame) return;

    if (!agyNativeSettingsState.globalEventsBound) {
        agyNativeSettingsState.globalEventsBound = true;
        document.addEventListener('click', (ev) => {
            const t = ev && ev.target;
            if (t && t.closest && t.closest('[data-testid="settings-sidebar"], [data-testid^="settings-nav-item-"]')) {
                scheduleNativeSettingsSync();
                setTimeout(() => { try { syncNativeSettingsPage(false); } catch {} }, 180);
            }

            const pop = document.getElementById('agy-ns-dropdown-popover');
            if (!pop) return;
            if (t && t.closest && (t.closest('#agy-ns-dropdown-popover') || t.closest('.agy-ns-dd-trigger'))) return;
            closeNativeDropdownPopover();
        }, true);

        window.addEventListener('keydown', (ev) => {
            if (ev && ev.key === 'Escape') closeNativeDropdownPopover();
        }, true);
    }

    syncNativeSettingsPage(true);

    if (!agyNativeSettingsState.observer && typeof MutationObserver === 'function') {
        agyNativeSettingsState.observer = new MutationObserver((mutations) => {
            const settingsMounted = Boolean(
                (agyNativeSettingsState.hostWrap && agyNativeSettingsState.hostWrap.isConnected !== false) ||
                (document.querySelector && document.querySelector('[data-testid="settings-sidebar"], [data-testid^="settings-nav-item-"]'))
            );
            for (let i = 0; i < mutations.length; i++) {
                const m = mutations[i];
                const t = m && m.target;
                if (t && t.closest && t.closest('[data-agy-native-settings="1"]')) continue;
                if (!settingsMounted) {
                    if (m.type === 'attributes') {
                        const attr = m.attributeName;
                        if (attr === 'class' || attr === 'style') {
                            const tid = (t && t.getAttribute && t.getAttribute('data-testid')) || '';
                            const cls = (t && typeof t.className === 'string') ? t.className : '';
                            if (!tid.startsWith('settings-') && !cls.includes('max-w-2xl') && !cls.includes('max-w-3xl') && !cls.includes('settings')) {
                                continue;
                            }
                        }
                    } else if (t && t.closest && t.closest('[data-testid="agent-response"], [data-bubble-side="agent"], [data-testid="user-message-content"], .monaco-editor, .xterm, .terminal-container, pre, code')) {
                        continue;
                    }
                }
                scheduleNativeSettingsSync();
                break;
            }
        });
        try {
            agyNativeSettingsState.observer.observe(document.body, {
                childList: true,
                subtree: true,
                attributes: true,
                attributeFilter: ['style', 'class', 'aria-current', 'aria-selected', 'data-state', 'data-active']
            });
        } catch {}
    }

    window.__antigravity_ru_native_settings = {
        sync: () => syncNativeSettingsPage(true),
        detectTab: () => {
            const ctx = detectActiveOfficialSettingsContext();
            return ctx ? ctx.tabId : '';
        },
        closeDropdown: closeNativeDropdownPopover
    };
}
