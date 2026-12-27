// Multi-language localization core (19 languages, zero network, zero telemetry)

const AGY_LANG_STORAGE_KEY = 'antigravity_ru_lang';
const AGY_LAST_LANG_STORAGE_KEY = 'antigravity_ru_last_lang';

const AGY_SUPPORTED_LANGUAGES = Object.freeze([
    { code: 'ru',    short: 'RU', flag: '🇷🇺', native: 'Русский',          nameEn: 'Russian' },
    { code: 'en',    short: 'EN', flag: '🇬🇧', native: 'English',          nameEn: 'English' },
    { code: 'uk',    short: 'UK', flag: '🇺🇦', native: 'Українська',       nameEn: 'Ukrainian' },
    { code: 'be',    short: 'BE', flag: '🇧🇾', native: 'Беларуская',       nameEn: 'Belarusian' },
    { code: 'zh-CN', short: 'ZH', flag: '🇨🇳', native: '简体中文',          nameEn: 'Chinese (Simplified)' },
    { code: 'zh-TW', short: 'TW', flag: '🇹🇼', native: '繁體中文',          nameEn: 'Chinese (Traditional)' },
    { code: 'pt-BR', short: 'PT', flag: '🇧🇷', native: 'Português',        nameEn: 'Portuguese' },
    { code: 'pl',    short: 'PL', flag: '🇵🇱', native: 'Polski',           nameEn: 'Polish' },
    { code: 'tr',    short: 'TR', flag: '🇹🇷', native: 'Türkçe',           nameEn: 'Turkish' },
    { code: 'fr',    short: 'FR', flag: '🇫🇷', native: 'Français',         nameEn: 'French' },
    { code: 'es',    short: 'ES', flag: '🇪🇸', native: 'Español',          nameEn: 'Spanish' },
    { code: 'de',    short: 'DE', flag: '🇩🇪', native: 'Deutsch',          nameEn: 'German' },
    { code: 'it',    short: 'IT', flag: '🇮🇹', native: 'Italiano',         nameEn: 'Italian' },
    { code: 'ja',    short: 'JA', flag: '🇯🇵', native: '日本語',            nameEn: 'Japanese' },
    { code: 'ko',    short: 'KO', flag: '🇰🇷', native: '한국어',            nameEn: 'Korean' },
    { code: 'id',    short: 'ID', flag: '🇮🇩', native: 'Bahasa Indonesia', nameEn: 'Indonesian' },
    { code: 'vi',    short: 'VI', flag: '🇻🇳', native: 'Tiếng Việt',       nameEn: 'Vietnamese' },
    { code: 'th',    short: 'TH', flag: '🇹🇭', native: 'ไทย',              nameEn: 'Thai' },
    { code: 'hi',    short: 'HI', flag: '🇮🇳', native: 'हिन्दी',            nameEn: 'Hindi' }
]);

const AGY_LANG_META_MAP = Object.create(null);
const AGY_LANG_LOWER_MAP = Object.create(null);
for (let i = 0; i < AGY_SUPPORTED_LANGUAGES.length; i++) {
    const info = AGY_SUPPORTED_LANGUAGES[i];
    AGY_LANG_META_MAP[info.code] = info;
    AGY_LANG_LOWER_MAP[info.code.toLowerCase()] = info.code;
}
AGY_LANG_LOWER_MAP['ua'] = 'uk';
AGY_LANG_LOWER_MAP['pt'] = 'pt-BR';
AGY_LANG_LOWER_MAP['zh'] = 'zh-CN';
AGY_LANG_LOWER_MAP['zh-sg'] = 'zh-CN';
AGY_LANG_LOWER_MAP['zh-hans'] = 'zh-CN';
AGY_LANG_LOWER_MAP['zh-hant'] = 'zh-TW';
AGY_LANG_LOWER_MAP['cn'] = 'zh-CN';
AGY_LANG_LOWER_MAP['tw'] = 'zh-TW';

function normalizeLanguageCode(raw) {
    if (typeof raw !== 'string') return null;
    const clean = raw.trim();
    if (!clean) return null;
    if (AGY_LANG_META_MAP[clean]) return clean;
    const low = clean.toLowerCase();
    return AGY_LANG_LOWER_MAP[low] || null;
}

function isSupportedLanguage(lang) {
    return normalizeLanguageCode(lang) !== null;
}

function getLanguageMeta(lang) {
    const code = normalizeLanguageCode(lang) || 'ru';
    return AGY_LANG_META_MAP[code] || AGY_SUPPORTED_LANGUAGES[0];
}

let currentUiLang = 'ru';
let lastNonEnLang = 'ru';
const loadedLocaleDicts = Object.create(null);
const loadedLocaleOrder = [];
const AGY_MAX_CACHED_LOCALES = 2;

function touchLoadedLocaleCache(code) {
    const idx = loadedLocaleOrder.indexOf(code);
    if (idx >= 0) loadedLocaleOrder.splice(idx, 1);
    loadedLocaleOrder.push(code);
    while (loadedLocaleOrder.length > AGY_MAX_CACHED_LOCALES) {
        const oldest = loadedLocaleOrder[0];
        if (oldest === currentUiLang && loadedLocaleOrder.length > 1) {
            loadedLocaleOrder.push(loadedLocaleOrder.shift());
            if (loadedLocaleOrder.length <= AGY_MAX_CACHED_LOCALES) break;
        }
        const evicted = loadedLocaleOrder.shift();
        if (evicted && evicted !== currentUiLang) {
            delete loadedLocaleDicts[evicted];
        } else {
            break;
        }
    }
}

function readStoredLanguage() {
    try {
        const stored = typeof readPersistentKey === 'function'
            ? readPersistentKey(AGY_LANG_STORAGE_KEY)
            : (typeof localStorage !== 'undefined' ? localStorage.getItem(AGY_LANG_STORAGE_KEY) : null);
        const norm = normalizeLanguageCode(stored);
        if (norm) return norm;
    } catch {}
    return 'ru';
}

function readStoredLastNonEnLang() {
    try {
        const stored = typeof readPersistentKey === 'function'
            ? readPersistentKey(AGY_LAST_LANG_STORAGE_KEY)
            : (typeof localStorage !== 'undefined' ? localStorage.getItem(AGY_LAST_LANG_STORAGE_KEY) : null);
        const norm = normalizeLanguageCode(stored);
        if (norm && norm !== 'en') return norm;
    } catch {}
    return 'ru';
}

currentUiLang = readStoredLanguage();
lastNonEnLang = currentUiLang !== 'en' ? currentUiLang : readStoredLastNonEnLang();

function getSavedLanguage() {
    return currentUiLang;
}

function getLastNonEnglishLanguage() {
    return lastNonEnLang && lastNonEnLang !== 'en' ? lastNonEnLang : 'ru';
}

function setSavedLanguage(lang) {
    const next = normalizeLanguageCode(lang) || 'ru';
    currentUiLang = next;
    if (next !== 'en') {
        lastNonEnLang = next;
    }
    if (typeof writePersistentKey === 'function') {
        writePersistentKey(AGY_LANG_STORAGE_KEY, next);
        if (next !== 'en') {
            writePersistentKey(AGY_LAST_LANG_STORAGE_KEY, next);
        }
    } else {
        try {
            if (typeof localStorage !== 'undefined') {
                localStorage.setItem(AGY_LANG_STORAGE_KEY, next);
                if (next !== 'en') localStorage.setItem(AGY_LAST_LANG_STORAGE_KEY, next);
            }
        } catch {}
    }
    return next;
}

function isEnglishMode() {
    return currentUiLang === 'en';
}

function isRussianMode() {
    return currentUiLang === 'ru';
}

function sanitizeLoadedLocaleDict(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const clean = Object.create(null);
    const keys = Object.keys(raw);
    for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
        const v = raw[k];
        if (typeof v === 'string' && v.length > 0) {
            clean[k] = v;
        }
    }
    return clean;
}

function registerExternalLocaleDict(lang, rawDict) {
    const code = normalizeLanguageCode(lang);
    if (!code || code === 'en' || code === 'ru') return false;
    const clean = sanitizeLoadedLocaleDict(rawDict);
    if (!clean) return false;
    loadedLocaleDicts[code] = clean;
    touchLoadedLocaleCache(code);
    return true;
}

function loadLocaleDict(lang) {
    const code = normalizeLanguageCode(lang);
    if (!code || code === 'en') return null;
    if (code === 'ru') {
        return typeof translationDictionary !== 'undefined' ? translationDictionary : null;
    }
    if (Object.prototype.hasOwnProperty.call(loadedLocaleDicts, code)) {
        touchLoadedLocaleCache(code);
        return loadedLocaleDicts[code];
    }
    let loaded = null;
    try {
        if (typeof window !== 'undefined' && window.__antigravity_ru_locales && typeof window.__antigravity_ru_locales.loadSync === 'function') {
            const raw = window.__antigravity_ru_locales.loadSync(code);
            const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
            loaded = sanitizeLoadedLocaleDict(parsed);
        }
    } catch {}
    if (loaded) {
        loadedLocaleDicts[code] = loaded;
        touchLoadedLocaleCache(code);
        return loaded;
    }
    return null;
}

function getActiveDictionary() {
    if (isEnglishMode()) return null;
    if (isRussianMode()) {
        return typeof translationDictionary !== 'undefined' ? translationDictionary : null;
    }
    return loadLocaleDict(currentUiLang);
}

if (typeof window !== 'undefined') {
    window.__antigravity_get_lang = getSavedLanguage;
    window.__antigravity_supported_langs = AGY_SUPPORTED_LANGUAGES;
    window.__antigravity_register_locale = registerExternalLocaleDict;
}

function normalizeText(str) {
    if (!str) return '';
    return str.replace(/[\s\u00a0\xa0\u2007\u202f\r\n\t]+/g, ' ').trim();
}

function pluralizeRu(count, one, two, five) {
    const n = Math.abs(count) % 100;
    const n1 = n % 10;
    if (n > 10 && n < 20) return five;
    if (n1 > 1 && n1 < 5) return two;
    if (n1 === 1) return one;
    return five;
}

function lookupDictValue(dict, lowerKey) {
    if (!dict || !lowerKey) return null;
    if (typeof isDevRussianKeptTerm === 'function' && isDevRussianKeptTerm(lowerKey)) {
        return null;
    }
    // Check live per-user RU overrides first when in Russian mode
    if (isRussianMode() && typeof getLiveDictOverrideValue === 'function') {
        const liveHit = getLiveDictOverrideValue(lowerKey);
        if (liveHit) return liveHit;
    }
    const readOwn = (k) => {
        if (!Object.prototype.hasOwnProperty.call(dict, k)) return null;
        const v = dict[k];
        return typeof v === 'string' && v.length > 0 ? v : null;
    };

    const direct = readOwn(lowerKey);
    if (direct) return direct;

    const normApos = lowerKey.replace(/[\u2018\u2019\u2032]/g, "'").replace(/[\u201c\u201d]/g, '"');
    if (normApos !== lowerKey) {
        const hit = readOwn(normApos);
        if (hit) return hit;
    }

    if (normApos.includes('…')) {
        const dots = normApos.replace(/…/g, '...');
        const hit = readOwn(dots);
        if (hit) return hit;
    } else if (normApos.includes('...')) {
        const ellip = normApos.replace(/\.\.\./g, '…');
        const hit = readOwn(ellip);
        if (hit) return hit;
    }

    return null;
}

const regexTranslationCache = new Map();

// Compact universal dynamic patterns for non-Russian locales (zero Russian leakage)
const AGY_MULTI_PATTERNS = Object.freeze({
    uk:      { card: 'Картка {0} з {1}', showMore: 'Показати ще {0}', pinned: '{0} закріплено', turns: '{0} ходів', ago: '{0} тому', fix: 'Виправити з агентом: {0}', plugin: 'Плагін: {0}', settingsFor: 'Налаштування для {0}.', welcome: 'Ласкаво просимо до {0}!', hi: 'Привіт, {0}!', back: 'З поверненням, {0}!', units: { s: 'с', m: 'хв', h: 'год', d: 'д', w: 'тиж', mo: 'міс', y: 'р' } },
    be:      { card: 'Картка {0} з {1}', showMore: 'Паказаць яшчэ {0}', pinned: '{0} замацавана', turns: '{0} хадоў', ago: '{0} таму', fix: 'Выправіць з агентам: {0}', plugin: 'Плагін: {0}', settingsFor: 'Налады для {0}.', welcome: 'Сардэчна запрашаем у {0}!', hi: 'Прывітанне, {0}!', back: 'З вяртаннем, {0}!', units: { s: 'с', m: 'хв', h: 'г', d: 'дз', w: 'тыд', mo: 'мес', y: 'г' } },
    'zh-CN': { card: '第 {0}/{1} 张卡片', showMore: '再显示 {0} 项', pinned: '{0} 个已置顶', turns: '{0} 轮', ago: '{0}前', fix: '使用智能体修复：{0}', plugin: '插件：{0}', settingsFor: '{0} 的设置。', welcome: '欢迎来到 {0}！', hi: '你好，{0}！', back: '欢迎回来，{0}！', units: { s: '秒', m: '分钟', h: '小时', d: '天', w: '周', mo: '个月', y: '年' } },
    'zh-TW': { card: '第 {0}/{1} 張卡片', showMore: '再顯示 {0} 項', pinned: '{0} 個已置頂', turns: '{0} 輪', ago: '{0}前', fix: '使用 AI 代理修復：{0}', plugin: '外掛程式：{0}', settingsFor: '{0} 的設定。', welcome: '歡迎來到 {0}！', hi: '你好，{0}！', back: '歡迎回來，{0}！', units: { s: '秒', m: '分鐘', h: '小時', d: '天', w: '週', mo: '個月', y: '年' } },
    'pt-BR': { card: 'Cartão {0} de {1}', showMore: 'Mostrar mais {0}', pinned: '{0} fixadas', turns: '{0} turnos', ago: 'há {0}', fix: 'Corrigir com Agente: {0}', plugin: 'Plugin: {0}', settingsFor: 'Configurações para {0}.', welcome: 'Bem-vindo ao {0}!', hi: 'Olá, {0}!', back: 'Bem-vindo de volta, {0}!', units: { s: 's', m: 'min', h: 'h', d: 'd', w: 'sem', mo: 'mês', y: 'a' } },
    pl:      { card: 'Karta {0} z {1}', showMore: 'Pokaż jeszcze {0}', pinned: '{0} przypiętych', turns: '{0} tur', ago: '{0} temu', fix: 'Napraw z agentem: {0}', plugin: 'Wtyczka: {0}', settingsFor: 'Ustawienia dla {0}.', welcome: 'Witamy w {0}!', hi: 'Cześć, {0}!', back: 'Witamy z powrotem, {0}!', units: { s: 's', m: 'min', h: 'godz.', d: 'dni', w: 'tyg.', mo: 'mies.', y: 'lat' } },
    tr:      { card: 'Kart {0} / {1}', showMore: '{0} daha göster', pinned: '{0} sabitlendi', turns: '{0} tur', ago: '{0} önce', fix: 'Ajanla düzelt: {0}', plugin: 'Eklenti: {0}', settingsFor: '{0} ayarları.', welcome: '{0} hoş geldiniz!', hi: 'Merhaba, {0}!', back: 'Tekrar hoş geldin, {0}!', units: { s: 'sn', m: 'dk', h: 'sa', d: 'g', w: 'hf', mo: 'ay', y: 'yıl' } },
    fr:      { card: 'Carte {0} sur {1}', showMore: 'Afficher {0} de plus', pinned: '{0} épinglée(s)', turns: '{0} tours', ago: 'il y a {0}', fix: 'Corriger avec l’agent : {0}', plugin: 'Extension : {0}', settingsFor: 'Paramètres pour {0}.', welcome: 'Bienvenue dans {0} !', hi: 'Bonjour, {0} !', back: 'Bon retour, {0} !', units: { s: 's', m: 'min', h: 'h', d: 'j', w: 'sem.', mo: 'mois', y: 'an' } },
    es:      { card: 'Tarjeta {0} de {1}', showMore: 'Mostrar {0} más', pinned: '{0} fijadas', turns: '{0} turnos', ago: 'hace {0}', fix: 'Corregir con Agente: {0}', plugin: 'Complemento: {0}', settingsFor: 'Ajustes de {0}.', welcome: '¡Bienvenido a {0}!', hi: '¡Hola, {0}!', back: '¡Bienvenido de nuevo, {0}!', units: { s: 's', m: 'min', h: 'h', d: 'd', w: 'sem', mo: 'mes', y: 'a' } },
    de:      { card: 'Karte {0} von {1}', showMore: '{0} weitere anzeigen', pinned: '{0} angeheftet', turns: '{0} Züge', ago: 'vor {0}', fix: 'Mit Agent beheben: {0}', plugin: 'Plugin: {0}', settingsFor: 'Einstellungen für {0}.', welcome: 'Willkommen bei {0}!', hi: 'Hallo, {0}!', back: 'Willkommen zurück, {0}!', units: { s: 'Sek.', m: 'Min.', h: 'Std.', d: 'T.', w: 'Wo.', mo: 'Mon.', y: 'J.' } },
    it:      { card: 'Scheda {0} di {1}', showMore: 'Mostra altri {0}', pinned: '{0} fissate', turns: '{0} turni', ago: '{0} fa', fix: 'Correggi con Agente: {0}', plugin: 'Plugin: {0}', settingsFor: 'Impostazioni per {0}.', welcome: 'Benvenuto in {0}!', hi: 'Ciao, {0}!', back: 'Bentornato, {0}!', units: { s: 's', m: 'min', h: 'h', d: 'g', w: 'sett', mo: 'mesi', y: 'a' } },
    ja:      { card: 'カード {0} / {1}', showMore: 'さらに {0} 件表示', pinned: '{0} 件をピン留め', turns: '{0} ターン', ago: '{0}前', fix: 'エージェントで修正: {0}', plugin: 'プラグイン: {0}', settingsFor: '{0} の設定。', welcome: '{0} へようこそ！', hi: 'こんにちは、{0}！', back: 'おかえりなさい、{0}！', units: { s: '秒', m: '分', h: '時間', d: '日', w: '週間', mo: 'か月', y: '年' } },
    ko:      { card: '카드 {0} / {1}', showMore: '{0}개 더 보기', pinned: '{0}개 고정됨', turns: '{0}턴', ago: '{0} 전', fix: '에이전트로 수정: {0}', plugin: '플러그인: {0}', settingsFor: '{0} 설정.', welcome: '{0}에 오신 것을 환영합니다!', hi: '안녕하세요, {0}님!', back: '다시 오신 것을 환영합니다, {0}님!', units: { s: '초', m: '분', h: '시간', d: '일', w: '주', mo: '개월', y: '년' } },
    id:      { card: 'Kartu {0} dari {1}', showMore: 'Tampilkan {0} lagi', pinned: '{0} disematkan', turns: '{0} giliran', ago: '{0} lalu', fix: 'Perbaiki dengan Agen: {0}', plugin: 'Plugin: {0}', settingsFor: 'Pengaturan untuk {0}.', welcome: 'Selamat datang di {0}!', hi: 'Halo, {0}!', back: 'Selamat datang kembali, {0}!', units: { s: 'dtk', m: 'mnt', h: 'jam', d: 'hr', w: 'mgg', mo: 'bln', y: 'thn' } },
    vi:      { card: 'Thẻ {0} / {1}', showMore: 'Hiện thêm {0}', pinned: '{0} đã ghim', turns: '{0} lượt', ago: '{0} trước', fix: 'Sửa bằng Agent: {0}', plugin: 'Plugin: {0}', settingsFor: 'Cài đặt cho {0}.', welcome: 'Chào mừng đến với {0}!', hi: 'Xin chào, {0}!', back: 'Chào mừng trở lại, {0}!', units: { s: 'giây', m: 'phút', h: 'giờ', d: 'ngày', w: 'tuần', mo: 'tháng', y: 'năm' } },
    th:      { card: 'การ์ด {0} จาก {1}', showMore: 'แสดงเพิ่ม {0}', pinned: 'ปักหมุด {0}', turns: '{0} รอบ', ago: '{0}ที่แล้ว', fix: 'แก้ไขด้วย Agent: {0}', plugin: 'ปลั๊กอิน: {0}', settingsFor: 'การตั้งค่าสำหรับ {0}', welcome: 'ยินดีต้อนรับสู่ {0}!', hi: 'สวัสดี {0}!', back: 'ยินดีต้อนรับกลับมา {0}!', units: { s: 'วิ', m: 'นาที', h: 'ชม.', d: 'วัน', w: 'สัปดาห์', mo: 'เดือน', y: 'ปี' } },
    hi:      { card: 'कार्ड {0} / {1}', showMore: '{0} और दिखाएं', pinned: '{0} पिन किए गए', turns: '{0} चरण', ago: '{0} पहले', fix: 'एजेंट से सुधारें: {0}', plugin: 'प्लगइन: {0}', settingsFor: '{0} के लिए सेटिंग्स।', welcome: '{0} में आपका स्वागत है!', hi: 'नमस्ते, {0}!', back: 'वापस स्वागत है, {0}!', units: { s: 'से', m: 'मि', h: 'घं', d: 'दि', w: 'सप्ताह', mo: 'माह', y: 'वर्ष' } }
});

function matchMultiLangDynamic(normalized, lang) {
    const p = AGY_MULTI_PATTERNS[lang];
    if (!p) return null;
    let m;
    if ((m = normalized.match(/^Card\s+(\d+)\s+of\s+(\d+)$/i))) {
        return p.card.replace('{0}', m[1]).replace('{1}', m[2]);
    }
    if ((m = normalized.match(/^Show\s+(\d+)\s+more(?:\.{3}|…)?$/i))) {
        return p.showMore.replace('{0}', m[1]);
    }
    if ((m = normalized.match(/^(\d+)\s+pinned(?:\s+conversations?)?$/i))) {
        return p.pinned.replace('{0}', m[1]);
    }
    if ((m = normalized.match(/^(\d+)\s+turns?$/i))) {
        return p.turns.replace('{0}', m[1]);
    }
    if ((m = normalized.match(/^Fix with Agent:\s*(.+)$/i))) {
        return p.fix.replace('{0}', m[1].trim());
    }
    if ((m = normalized.match(/^Plugin:\s*(.+)$/i))) {
        return p.plugin.replace('{0}', m[1].trim());
    }
    if ((m = normalized.match(/^Settings for (.+)\.$/i))) {
        return p.settingsFor.replace('{0}', m[1].trim());
    }
    if ((m = normalized.match(/^Welcome\s+to\s+(.+?)!$/i))) {
        return p.welcome.replace('{0}', m[1].trim());
    }
    if ((m = normalized.match(/^(?:Hi|Hello|Hey),?\s+([^${}!?.]+?)[.!]*$/i))) {
        return p.hi.replace('{0}', m[1].trim());
    }
    if ((m = normalized.match(/^Welcome\s+back,\s+([^${}!?.]+?)[.!]*$/i))) {
        return p.back.replace('{0}', m[1].trim());
    }
    if ((m = normalized.match(/^(\d+)\s*(s|sec|secs|second|seconds|m|min|mins|minute|minutes|h|hr|hrs|hour|hours|d|day|days|w|wk|wks|week|weeks|mo|mos|month|months|y|yr|yrs|year|years)\s+ago$/i))) {
        const uRaw = m[2].toLowerCase();
        const uKey = uRaw.startsWith('mo') ? 'mo' : uRaw[0];
        const unit = p.units[uKey] || m[2];
        return p.ago.replace('{0}', `${m[1]} ${unit}`);
    }
    if ((m = normalized.match(/^(\d+)\s*(s|sec|m|min|h|hr|d|w|wk|mo|mos|yr|y)$/))) {
        const uKey = m[2].startsWith('mo') ? 'mo' : m[2][0];
        const unit = p.units[uKey] || m[2];
        return `${m[1]} ${unit}`;
    }
    return null;
}

let _agyRegexIndex = null;
let _agyRegexIndexRef = null;
let _agyRegexIndexLen = -1;

function readRequiredRegexLiteralPrefix(str, startIdx) {
    let prefix = '';
    let k = startIdx;
    while (k < str.length && prefix.length < 2) {
        const ch = str[k];
        let lit = '';
        let nextK = k + 1;
        if (ch === '\\') {
            if (k + 1 >= str.length) break;
            const esc = str[k + 1];
            if ('/-.:,+*()[]{}?$^"\'`@#%&~=<>!;|'.includes(esc)) {
                lit = esc;
                nextK = k + 2;
            } else {
                break;
            }
        } else if ('^$.*+?()[]{}|'.includes(ch)) {
            break;
        } else {
            const code = ch.charCodeAt(0);
            const safeCaseFold = (code >= 32 && code <= 126) || (code >= 0x0400 && code <= 0x04FF);
            if (!safeCaseFold) break;
            lit = ch;
            nextK = k + 1;
        }
        const q = str[nextK];
        if (q === '*' || q === '?' || (q === '{' && str[nextK + 1] === '0')) {
            break;
        }
        prefix += lit.toLowerCase();
        k = nextK;
        if (q === '+' || q === '{') break;
    }
    return prefix;
}

function extractLeadingGroupPrefixes(src, openIdx) {
    let bodyStart = openIdx + 1;
    if (src[bodyStart] === '?') {
        if (src[bodyStart + 1] === ':') bodyStart += 2;
        else return null; // lookahead / named group -> fall back to wildcard safely
    }
    let depth = 1;
    let inClass = false;
    let closeIdx = -1;
    const branchRanges = [];
    let branchStart = bodyStart;

    for (let k = bodyStart; k < src.length; k++) {
        const ch = src[k];
        if (ch === '\\') { k++; continue; }
        if (inClass) { if (ch === ']') inClass = false; continue; }
        if (ch === '[') { inClass = true; continue; }
        if (ch === '(') { depth++; continue; }
        if (ch === ')') {
            depth--;
            if (depth === 0) {
                branchRanges.push([branchStart, k]);
                closeIdx = k;
                break;
            }
            continue;
        }
        if (ch === '|' && depth === 1) {
            branchRanges.push([branchStart, k]);
            branchStart = k + 1;
        }
    }
    if (closeIdx < 0 || branchRanges.length === 0 || branchRanges.length > 24) return null;
    const afterQ = src[closeIdx + 1];
    if (afterQ === '*' || afterQ === '?' || (afterQ === '{' && src[closeIdx + 2] === '0')) {
        return null;
    }
    const prefixes = [];
    for (let b = 0; b < branchRanges.length; b++) {
        const sub = src.slice(branchRanges[b][0], branchRanges[b][1]);
        const pref = readRequiredRegexLiteralPrefix(sub, 0);
        if (!pref) return null;
        if (!prefixes.includes(pref)) prefixes.push(pref);
    }
    return prefixes;
}

function getRegexTranslationIndex() {
    if (typeof regexTranslations === 'undefined' || !Array.isArray(regexTranslations)) return null;
    if (_agyRegexIndex && _agyRegexIndexRef === regexTranslations && _agyRegexIndexLen === regexTranslations.length) {
        return _agyRegexIndex;
    }
    const byP2 = new Map();
    const byP1 = new Map();
    const digitRules = [];
    const wildcardRules = [];

    const addPrefixEntry = (pref, entry) => {
        if (pref.length >= 2) {
            const key2 = pref.slice(0, 2);
            let arr = byP2.get(key2);
            if (!arr) { arr = []; byP2.set(key2, arr); }
            arr.push(entry);
        } else if (pref.length === 1) {
            let arr = byP1.get(pref);
            if (!arr) { arr = []; byP1.set(pref, arr); }
            arr.push(entry);
        }
    };

    for (let i = 0; i < regexTranslations.length; i++) {
        const rule = regexTranslations[i];
        const re = rule && rule.pattern;
        const entry = { idx: i, rule };
        if (!re || typeof re.source !== 'string' || typeof re.test !== 'function' || re.multiline) {
            wildcardRules.push(entry);
            continue;
        }
        const src = re.source;
        if (!src || src[0] !== '^') {
            wildcardRules.push(entry);
            continue;
        }
        let depth = 0;
        let inClass = false;
        let topAlt = false;
        for (let k = 0; k < src.length; k++) {
            const ch = src[k];
            if (ch === '\\') { k++; continue; }
            if (inClass) { if (ch === ']') inClass = false; continue; }
            if (ch === '[') { inClass = true; continue; }
            if (ch === '(') { depth++; continue; }
            if (ch === ')') { if (depth > 0) depth--; continue; }
            if (ch === '|' && depth === 0) { topAlt = true; break; }
        }
        if (topAlt) {
            wildcardRules.push(entry);
            continue;
        }
        let startPos = 1;
        while (src.slice(startPos, startPos + 3) === '\\s*') startPos += 3;

        const tailSrc = src.slice(startPos);
        if (/^(?:\\d(?![?*]|\\?\{0)|\(\\d\+\)(?![?*]|\\?\{0))/.test(tailSrc)) {
            digitRules.push(entry);
            continue;
        }
        if (src[startPos] === '(') {
            const grpPrefixes = extractLeadingGroupPrefixes(src, startPos);
            if (grpPrefixes && grpPrefixes.length > 0) {
                for (let g = 0; g < grpPrefixes.length; g++) {
                    addPrefixEntry(grpPrefixes[g], entry);
                }
                continue;
            }
        }
        const prefix = readRequiredRegexLiteralPrefix(src, startPos);
        if (prefix.length >= 1) {
            addPrefixEntry(prefix, entry);
        } else {
            wildcardRules.push(entry);
        }
    }

    const digitFallback = [];
    let di = 0, wi = 0;
    while (di < digitRules.length && wi < wildcardRules.length) {
        if (digitRules[di].idx < wildcardRules[wi].idx) digitFallback.push(digitRules[di++]);
        else digitFallback.push(wildcardRules[wi++]);
    }
    while (di < digitRules.length) digitFallback.push(digitRules[di++]);
    while (wi < wildcardRules.length) digitFallback.push(wildcardRules[wi++]);

    _agyRegexIndex = { byP2, byP1, digitFallback, nonDigitFallback: wildcardRules };
    _agyRegexIndexRef = regexTranslations;
    _agyRegexIndexLen = regexTranslations.length;
    return _agyRegexIndex;
}

function matchIndexedRussianRegex(normalized) {
    const index = getRegexTranslationIndex();
    if (!index) return null;
    const c0 = normalized.charCodeAt(0);
    const headLow = normalized.slice(0, 2).toLowerCase();
    const low1 = headLow[0];
    const listB = index.byP1.get(low1) || null;
    const listA = headLow.length >= 2 ? (index.byP2.get(headLow) || null) : null;
    const listC = (c0 >= 48 && c0 <= 57) ? index.digitFallback : index.nonDigitFallback;

    let ia = 0, ib = 0, ic = 0;
    const lenA = listA ? listA.length : 0;
    const lenB = listB ? listB.length : 0;
    const lenC = listC.length;

    while (ia < lenA || ib < lenB || ic < lenC) {
        const idxA = ia < lenA ? listA[ia].idx : 2147483647;
        const idxB = ib < lenB ? listB[ib].idx : 2147483647;
        const idxC = ic < lenC ? listC[ic].idx : 2147483647;
        let picked;
        if (idxA <= idxB && idxA <= idxC) picked = listA[ia++].rule;
        else if (idxB <= idxC) picked = listB[ib++].rule;
        else picked = listC[ic++].rule;

        const match = normalized.match(picked.pattern);
        if (match) {
            const res = picked.replace(match);
            if (typeof res === 'string' && res && res !== normalized) {
                return res;
            }
        }
    }
    return null;
}

function matchRegexTranslation(normalized) {
    if (!normalized || normalized.length > 600 || isEnglishMode()) return null;
    if (typeof isDevRussianKeptTerm === 'function' && isDevRussianKeptTerm(normalized.toLowerCase())) {
        return null;
    }
    const cacheKey = `${currentUiLang}\0${normalized}`;
    if (regexTranslationCache.has(cacheKey)) {
        return regexTranslationCache.get(cacheKey) || null;
    }
    let translated = null;
    if (isRussianMode()) {
        translated = matchIndexedRussianRegex(normalized);
    } else {
        translated = matchMultiLangDynamic(normalized, currentUiLang);
    }
    if (regexTranslationCache.size >= 3000) {
        const iter = regexTranslationCache.keys();
        for (let evict = 0; evict < 500; evict++) {
            const oldest = iter.next();
            if (oldest.done) break;
            regexTranslationCache.delete(oldest.value);
        }
    }
    regexTranslationCache.set(cacheKey, translated || '');
    return translated;
}

function translateDuration(text) {
    if (!text) return text;
    let result = text.replace(/(\d+)\s*days?/gi, (m, p1) => {
        const count = parseInt(p1, 10);
        return `${count} ${pluralizeRu(count, 'день', 'дня', 'дней')}`;
    });
    result = result.replace(/(\d+)\s*hours?/gi, (m, p1) => {
        const count = parseInt(p1, 10);
        return `${count} ${pluralizeRu(count, 'час', 'часа', 'часов')}`;
    });
    result = result.replace(/(\d+)\s*minutes?/gi, (m, p1) => {
        const count = parseInt(p1, 10);
        return `${count} ${pluralizeRu(count, 'минуту', 'минуты', 'минут')}`;
    });
    result = result.replace(/(\d+)\s*seconds?/gi, (m, p1) => {
        const count = parseInt(p1, 10);
        return `${count} ${pluralizeRu(count, 'секунду', 'секунды', 'секунд')}`;
    });
    result = result.replace(/(\d+)\s*s\b/gi, '$1 сек');
    result = result.replace(/(\d+)\s*m\b/gi, '$1 мин');
    result = result.replace(/(\d+)\s*h\b/gi, '$1 ч');
    result = result.replace(/(\d+)\s*d\b/gi, '$1 дн');
    result = result.replace(/\band\b/gi, 'и');
    return result;
}

function translateRelativeTime(text) {
    if (!text) return '';
    let res = text.trim();
    if (/^(?:just\s+)?now$/i.test(res)) return 'только что';
    if (/^yesterday$/i.test(res)) return 'вчера';
    if (/^today$/i.test(res)) return 'сегодня';

    res = res.replace(/^(\d+)\s*(?:s|sec|secs)\s*(?:ago)?$/i, '$1 сек назад');
    res = res.replace(/^(\d+)\s*(?:m|min|mins)\s*(?:ago)?$/i, '$1 мин назад');
    res = res.replace(/^(\d+)\s*(?:h|hr|hrs)\s*(?:ago)?$/i, '$1 ч назад');
    res = res.replace(/^(\d+)\s*d\s*(?:ago)?$/i, '$1 дн назад');
    res = res.replace(/^(\d+)\s*(?:w|wk|wks)\s*(?:ago)?$/i, '$1 нед назад');
    res = res.replace(/^(\d+)\s*(?:mo|mos)\s*(?:ago)?$/i, '$1 мес назад');
    res = res.replace(/^(\d+)\s*(?:y|yr|yrs)\s*(?:ago)?$/i, '$1 г. назад');

    res = res.replace(/(\d+)\s*seconds?\s*(?:ago)?/gi, (m, p1) => {
        const count = parseInt(p1, 10);
        return `${count} ${pluralizeRu(count, 'секунду', 'секунды', 'секунд')} назад`;
    });
    res = res.replace(/(\d+)\s*minutes?\s*(?:ago)?/gi, (m, p1) => {
        const count = parseInt(p1, 10);
        return `${count} ${pluralizeRu(count, 'минуту', 'минуты', 'минут')} назад`;
    });
    res = res.replace(/(\d+)\s*hours?\s*(?:ago)?/gi, (m, p1) => {
        const count = parseInt(p1, 10);
        return `${count} ${pluralizeRu(count, 'час', 'часа', 'часов')} назад`;
    });
    res = res.replace(/(\d+)\s*days?\s*(?:ago)?/gi, (m, p1) => {
        const count = parseInt(p1, 10);
        return `${count} ${pluralizeRu(count, 'день', 'дня', 'дней')} назад`;
    });
    res = res.replace(/\bago\b/gi, 'назад');
    return res;
}

function translateText(text) {
    if (!text || isEnglishMode()) return text;
    const normalized = normalizeText(text);
    if (!normalized) return text;
    const lowerText = normalized.toLowerCase();

    const activeDict = getActiveDictionary();
    let translated = lookupDictValue(activeDict, lowerText);
    if (!translated) {
        translated = matchRegexTranslation(normalized);
    }

    if (translated) {
        const matchSpaces = text.match(/^(\s*)(.*?)(\s*)$/);
        if (matchSpaces) {
            return matchSpaces[1] + translated + matchSpaces[3];
        }
        return translated;
    }
    return text;
}

// Shared lightweight DOM & Meta Lexical composer helpers across UI modules
function isAgyTopFrame() {
    try {
        return typeof window !== 'undefined' && window.self === window.top;
    } catch {
        return false;
    }
}

function clearAgyNodeChildren(el) {
    if (!el) return;
    while (el.firstChild) {
        if (typeof el.removeChild === 'function') el.removeChild(el.firstChild);
        else break;
    }
}

function writeAgyEditableText(el, rawText, mode) {
    if (!el) return false;
    const chunk = String(rawText == null ? '' : rawText);
    const isAppend = mode === 'append';
    if (isAppend && !chunk) return false;

    try { if (typeof el.focus === 'function') el.focus(); } catch {}

    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
        const prev = String(el.value || '');
        const sep = isAppend && prev && !/\s$/.test(prev) && !/^\s/.test(chunk) ? ' ' : '';
        const nextVal = isAppend ? (prev + sep + chunk) : chunk;
        try {
            const proto = el.tagName === 'TEXTAREA'
                ? (typeof HTMLTextAreaElement !== 'undefined' ? HTMLTextAreaElement.prototype : null)
                : (typeof HTMLInputElement !== 'undefined' ? HTMLInputElement.prototype : null);
            const desc = proto && Object.getOwnPropertyDescriptor(proto, 'value');
            if (desc && typeof desc.set === 'function') desc.set.call(el, nextVal);
            else el.value = nextVal;
        } catch {
            el.value = nextVal;
        }
        try {
            if (typeof Event === 'function' && typeof el.dispatchEvent === 'function') {
                el.dispatchEvent(new Event('input', { bubbles: true }));
                if (!isAppend) el.dispatchEvent(new Event('change', { bubbles: true }));
            }
        } catch {}
        return true;
    }

    if (el.isContentEditable || (el.getAttribute && el.getAttribute('contenteditable') === 'true')) {
        const prev = String(el.textContent || '');
        const sep = isAppend && prev.trim().length > 0 && !/\s$/.test(prev) && !/^\s/.test(chunk) ? ' ' : '';
        const payload = isAppend ? (sep + chunk) : chunk;

        try {
            if (typeof window !== 'undefined' && typeof window.getSelection === 'function' &&
                typeof document !== 'undefined' && typeof document.createRange === 'function') {
                const range = document.createRange();
                range.selectNodeContents(el);
                if (isAppend) range.collapse(false);
                const sel = window.getSelection();
                if (sel) {
                    sel.removeAllRanges();
                    sel.addRange(range);
                }
            }
        } catch {}

        // Path A: Chromium execCommand('insertText') — Lexical reconciles asynchronously on microtask
        try {
            if (typeof document !== 'undefined' && typeof document.execCommand === 'function') {
                if (document.execCommand('insertText', false, payload)) {
                    return true;
                }
            }
        } catch {}

        // Path B: Synthetic ClipboardEvent('paste') — Lexical handles PASTE_COMMAND and calls preventDefault()
        try {
            if (typeof el.dispatchEvent === 'function' && typeof ClipboardEvent === 'function' && typeof DataTransfer === 'function') {
                const dt = new DataTransfer();
                dt.setData('text/plain', payload);
                const pasteEv = new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: dt });
                el.dispatchEvent(pasteEv);
                if (pasteEv.defaultPrevented) {
                    return true;
                }
            }
        } catch {}

        // Path C: Non-Lexical plain contenteditable / mock test DOM fallback (when neither execCommand nor ClipboardEvent exists)
        el.textContent = isAppend ? (prev + payload) : chunk;
        try {
            if (typeof Event === 'function' && typeof el.dispatchEvent === 'function') {
                el.dispatchEvent(new Event('input', { bubbles: true }));
            }
        } catch {}
        return true;
    }
    return false;
}
