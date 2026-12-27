window.__antigravity_translate_string = function(str) {
    if (!str || typeof str !== 'string') return str;
    if (isEnglishMode()) return str;
    const norm = str.replace(/[\s\u00a0\xa0\u2007\u202f\r\n\t]+/g, ' ').trim();
    if (!norm) return str;
    const lower = norm.toLowerCase();
    if (typeof isDevRussianKeptTerm === 'function' && isDevRussianKeptTerm(lower)) return str;
    const activeDict = getActiveDictionary();
    const dictHit = lookupDictValue(activeDict, lower);
    if (dictHit) return dictHit;
    const regHit = matchRegexTranslation(norm);
    if (regHit) return regHit;
    return str;
};

let translationObserver = null;
let isTranslating = false;

// Ping-pong circuit breaker: prevents fighting React if host repeatedly overwrites a Text node
const PING_PONG_WINDOW_MS = 1500;
const PING_PONG_MAX_WRITES = 5;
const PING_PONG_COOLDOWN_MS = 10000;
const nodePingPongState = typeof WeakMap === 'function' ? new WeakMap() : null;
let lastTranslatedNodeValue = typeof WeakMap === 'function' ? new WeakMap() : null;
let pingPongTripsTotal = 0;

function syncUntranslatedSlotOnParent(node, rawText) {
    if (lastTranslatedNodeValue) lastTranslatedNodeValue.delete(node);
    const parent = node && node.parentElement;
    if (!parent || !parent.getAttribute || parent.getAttribute('data-translated') !== 'true') return;
    const directTextNodes = Array.from(parent.childNodes || []).filter(n => n.nodeType === Node.TEXT_NODE);
    const nodeIdx = directTextNodes.indexOf(node);
    let anyStillTranslated = false;
    if (lastTranslatedNodeValue) {
        for (let i = 0; i < directTextNodes.length; i++) {
            const dn = directTextNodes[i];
            if (dn !== node && lastTranslatedNodeValue.get(dn) === dn.nodeValue) {
                anyStillTranslated = true;
                break;
            }
        }
    }
    if (!anyStillTranslated) {
        parent.removeAttribute('data-translated');
        parent.removeAttribute('data-original-text');
        parent.removeAttribute('data-original-nodes');
        return;
    }
    if (nodeIdx >= 0) {
        let updatedOrigNodes = null;
        if (parent.hasAttribute('data-original-nodes')) {
            try {
                const parsedOrig = JSON.parse(parent.getAttribute('data-original-nodes'));
                if (Array.isArray(parsedOrig) && parsedOrig.length === directTextNodes.length) {
                    parsedOrig[nodeIdx] = rawText;
                    updatedOrigNodes = parsedOrig;
                }
            } catch (e) {}
        }
        if (!updatedOrigNodes) {
            updatedOrigNodes = directTextNodes.map((dn, idx) => (idx === nodeIdx ? rawText : dn.nodeValue));
        }
        parent.setAttribute('data-original-nodes', JSON.stringify(updatedOrigNodes));
    }
    if (directTextNodes.length === 1) {
        parent.setAttribute('data-original-text', rawText);
    } else if (parent.hasAttribute('data-original-text')) {
        parent.removeAttribute('data-original-text');
    }
}

function isExternalI18nYieldActive() {
    return typeof window !== 'undefined' && window.__antigravity_external_i18n === true;
}

function isNodeCircuitOpen(node) {
    if (!nodePingPongState || !node || typeof node !== 'object') return false;
    const st = nodePingPongState.get(node);
    return !!(st && st.blockedUntil > Date.now());
}

function recordNodeTranslationWrite(node) {
    if (!nodePingPongState || !node || typeof node !== 'object') return true;
    const now = Date.now();
    let st = nodePingPongState.get(node);
    if (!st || (now - st.windowStart) > PING_PONG_WINDOW_MS) {
        st = { windowStart: now, count: 1, blockedUntil: 0 };
        nodePingPongState.set(node, st);
        return true;
    }
    st.count++;
    if (st.count > PING_PONG_MAX_WRITES) {
        st.blockedUntil = now + PING_PONG_COOLDOWN_MS;
        pingPongTripsTotal++;
        return false;
    }
    return true;
}

if (typeof window !== 'undefined') {
    window.__antigravity_ru_engine = {
        getStats: () => ({ pingPongTrips: pingPongTripsTotal }),
        isExternalYieldActive: isExternalI18nYieldActive,
        translateTextNode: (n) => translateTextNode(n),
        translateTitle: (el) => translateTitle(el),
        restoreOriginalTree: () => restoreOriginalTree()
    };
}

function isProtectedChatOrDocProse(node) {
    if (!node || node.nodeType !== Node.TEXT_NODE) return false;
    const pEl = node.parentElement;
    if (!pEl || typeof pEl.closest !== 'function') return false;
    // Никогда не блокируем UI-контролы, тултипы, алерты, шаги браузерного субагента и карточки плагинов
    if (pEl.closest('button, [role="button"], [role="tooltip"], [role="alert"], [role="status"], [data-testid="browser-subagent-step"], [data-testid="plugin-card-fallback"]')) {
        return false;
    }
    // 1. Текст сообщений самого пользователя в чате
    if (pEl.closest('[data-testid="user-message-content"]')) {
        return true;
    }
    // 2. Пословные анимированные <span> потокового вывода агента (Gkc: animation: fade-in 0.2s ease-out ...ms both)
    if (pEl.tagName === 'SPAN') {
        const animStyle = (pEl.style && pEl.style.animation) || (pEl.getAttribute && pEl.getAttribute('style')) || '';
        if (animStyle.includes('fade-in')) {
            return true;
        }
    }
    // 3. Markdown-текст ответов агента, расшифровки голосового чата, открытые артефакты и markdown-ячейки ноутбуков
    const inChatOrDocMarkdown = pEl.closest('[data-testid="agent-response"], [data-bubble-side="agent"], [data-testid="voice-user-message"], [data-testid="voice-agent-message"], [data-print-root], .notebook-markdown-cell');
    if (inChatOrDocMarkdown) {
        if (pEl.closest('p, li, blockquote, th, td, h1[dir="auto"], h2[dir="auto"], h3[dir="auto"], h4[dir="auto"], h5[dir="auto"], h6[dir="auto"]')) {
            const ctxText = ((pEl.parentElement && pEl.parentElement.textContent) || pEl.textContent || '').toLowerCase();
            if (!ctxText.includes('troubleshooting_guide') && !ctxText.includes('troubleshooting guide')) {
                return true;
            }
        }
    }
    return false;
}

const AGY_SHARED_UI_EXACT = new Set(["pinned","swarm","🐝 swarm","running","run","ran","auto (preview)","give feedback","extensions","customize sections","goals","documents","links","modified files","open file","open files","open folder","open folders","select folder(s)","select folder","select folders","select file(s)","sound","volume","created","creating","canceled","cancelled","completed","sort by","sort by:","last updated","last prompt","custom order","stop","stop subagent","stop task","needs attention","started","starting","timed","timing","wait for","found","listing","defined","defining","messaged","messaging","killing","killed","scheduled","asking","asked","timer has expired","every minute","every hour","custom schedule","no active tasks.","no active tasks","no messages.","no messages in inbox.","no outputs.","wait cancelled.","questions cancelled.","checking command status","checked command status","goal verification","idle guard warning","fork environment notice","system message","remote debugging required","browser configuration required","navigate to","enable","proceed anyway","check again","проверка again","checking...","click to copy url","go to","enable best-of-2","full view","previous question","next question","couldn't load message","no message text","scroll turns up","scroll turns down","turn on a flag you don't have","custom flag to turn on","% left","refreshing...","code search","recent conversations","untitled conversation","command:","only unread","only archived","only automations","only scheduled","sort conversations","see less","see more...","see all","no results found","finalizing...","finalizing","record audio","stop recording","recording","stop recording and send","chief of staff voice mode is active","send message","queue message","send immediately","subagent conversation","subagent ended","loading subagent...","loading subagent","background task output","search for content to open","search results","no results","needs your approval","view","viewing","edited","editing","updated","updating","build","building","media","folder","mentions","actions","compacting","mark all as read","disable","remove","add mcp server","copy config file path","parallel search","поиск parallel","search parallel","google cloud app optimize","new tab","+ new tab","cancel task","start recording","use global settings","task log","killed task","checked task","commands","cut","paste","select all","troubleshooting_guide","finished","now","just now","analyzed","marketplace","maximize pane","restore pane","minimize pane","close pane","workspace","workspaces","local checkout","new worktree","worktree","worktrees","featured","details","dropbox for google antigravity","linear for antigravity","bring your linear workspace into antigravity","the plugin uses","1. install from the marketplace","in antigravity, find","in the marketplace, and click","2. connect your linear account","2. click","click","install","customizations → plugins","agent settings → customizations","try it out","3. try it out","ask antigravity:","troubleshooting","installed, but linear tools are unavailable","the connection stopped working","linear mcp documentation","development","what you get","monday.com mcp server","getting started","in antigravity, or from the terminal:","administration → ai governance → ai permissions","support","help:","contact:","notion plugin for antigravity","connects","to the","notion mcp server","and adds the","mcp client skills","purpose","antigravity manifest","notion mcp server at","plugin icon","generated from",". do not edit.","do not edit.","maintain","edit skills in",", then run","and fails when","is out of date.","background commands","background command","view split diff","просмотр split diff","split diff","view inline diff","просмотр inline diff","inline diff","view unified diff","просмотр unified diff","hide whitespace changes","show whitespace changes","staged changes","unstaged changes","merge changes","untracked files","untracked changes","no file changes","no file changes.","no staged changes","no changes","changes","commit","commit...","amend","push","pull","fetch","sync","sync changes","commit & push","commit & sync","search","recent","recent:","trigger","triggers","time zone","timezone","this computer","this computer >","cloud","runs on","schedule","scheduled task","skill","command","note","tip","ui extensions","accounts","hooks","context providers","empty message","unread","context usage","agents","not","free","use","developer","website","repository","design, creative & media","productivity & project management","cloud hosting & deployment","developer tools","business","what's included","whats included","mcp server","prerequisites","example prompts","resources","api key","api key:","sdk installation","sdk installation:","interactions api guide","permission preset","permission presets","built-in browser","external browser","open links in","reopen closed tab","restore_page reopen closed tab","restore_page","move conversation up","move conversation down","5h limit","create","create with prompt","browse the marketplace","new automation","add automation","no custom agents yet","no custom agents yet.","previous card","next card","dismiss tip","explore the plugin marketplace","select a model in the model selector","agent said","you said","expand message","collapse message","to upload","to add to agent"]);
const AGY_SHARED_UI_PREFIXES = ["(preview & quota heavy)","only for the native-swarm","turn an idea into a website","build a website for my project","сборка a website for my project","publish this dashboard","update the content and design","обновление the content and design","apply a spacefast","create and publish a new spacefast","создать and publish a new spacefast","создано and publish a new spacefast","diagnose a failed spacefast","save branding, design tokens","check the spacefast connection","проверка the spacefast connection","publish an existing website","develop ideas","drafts a design document","runs drift detection","orchestrates the egm","executes the antagonistic-review","query arize ax","invoke this skill","handles llm-as-judge","migrates llm observability","migrate existing phoenix","ai-powered code review","automatically decide","enter tool name","give feedback","no extensions available","проверка ","enable notifications for agent","enable sounds for agent","manage your notification preferences","show system notifications","play a sound when your action","set the volume of agent","created ","creating ","canceled ","cancelled ","plan carefully","invoke the boost","compact the conversation now","сжать контекст the conversation now","assign github coding agent","create an issue for a problem","создать an issue for a problem","создано an issue for a problem","ask a quick question","run until the specified","run an instruction","invoke a browser","interview me to align","invoke a team","reflect on recent","uses chrome devtools","interactive guide to design","guides debugging","diagnoses and resolves","search tool for modern","поиск tool for modern","search tool","поиск tool","build and publish chrome extensions","сборка and publish chrome extensions","comprehensive guide and reference","provides a comprehensive guide","how to render rich","design, implement, and debug","automatically migrate legacy","guidelines for interacting with github","how to manage and create plugins","how to write and run a dynamic workflow","discover ui plugin panels","enable overages","see plans","explored","timed ","timing ","found ","defined ","defining ","messaged ","messaging ","killing ","killed ","scheduled ","asking ","asked ","timer has expired","cron trigger","every hour ","every hour,","waiting for command completion","to use browser tools","chrome on the machine","open google chrome","devtools port is still closed","drag to resize","user cancelled","user canceled","still thinking","configure agent execution","go to turn ","no quota information available","search for files","search files","search for conversations","search for commands","search projects","disk is full.","sort and filter conversations","finalizing transcription","sending transcribed message","voice recording is unavailable","send message ","lines ","whitelist in","line ","ran ","run ","running ","started ","starting ","wants to run:","view ","viewing ","test ","edited ","editing ","updated ","updating ","update ","build ","building ","compacting","this page is going away soon","toggle maximize auxiliary pane","toggle overview panel","see ","+ see ","core tools and knowledge","prototype, build","integration skill","official plugin for dart","this plugin provides","google cloud guidance","the app optimize","search your google cloud","поиск your google cloud","search and reference","поиск and reference","search the live web","поиск the live web","search and retrieve","поиск and retrieve","clear ","clearing ","push ","pushing ","project настройки","project settings","killed task","approve ","approved ","execute ","executed ","commands ","worked for","working","thinking","good response","bad response","error from","failed_precondition","github actions","thought for","thinking for","exploring","analyzed ","automations","local checkout","searched marketplace","searching marketplace","fix quote escaping","resize this canva","review this canva","check this canva","проверка this canva","check a canva","проверка a canva","bulk-create canva","review a canva","read a canva","чтение a canva","make edits to an existing canva","implement reviewer feedback","resize a canva","implement this figma","connect my button","create a figma","find home screen examples","compare how ai tools","review my paywall","tells your agent what mobbin","makes every report a mobbin","redesign any screen","gets better results from every mobbin","help me implement [jira-123]","investigate [jira-123]","review my current changes against [jira-123]","install, upgrade, authenticate, or repair","find and summarize the q4","create a shared link for the launch","review duplicate exports","find, summarize, share, collect uploads","clean up dropbox content","create, inspect, and manage dropbox","find dropbox files","inspect a dropbox","проверка a dropbox","organize dropbox files","share dropbox files","show my assigned linear","summarize recent updates to my linear","find linear issues","create a linear issue","add a progress update","find issues, manage projects","connect your code to the work","the linear plugin connects","installing the plugin is the first step","sign in to linear in your browser","copy the authorization code shown","return to antigravity, paste the code","install from the marketplace","connect your linear account","3. sign in to linear","4. copy the authorization code","5. return to antigravity","paste the code into settings","once antigravity retrieves","check that the plugin is enabled","проверка that the plugin is enabled","and authenticate its linear","browser sign-in finished","copy the authorization code from the browser","this manual handoff is part of","refresh or reconnect the linear","for local installation, package details","onboard me to monday","create a monday.com","bring monday.com into antigravity","- the official monday.com","the official monday.com","), with tools for boards","- first-run setup:","first-run setup:","- create, update, assign","create, update, assign","- create, read, edit","create, read, edit","- create, edit and publish","create, edit and publish","1. install the plugin","install the plugin from","2. on first use, sign in to monday","on first use, sign in to monday","3. try a starter prompt","try a starter prompt","you only get access to what your monday","creates, reads, edits, and comments on monday","creates and edits monday.com workforms","first-run onboarding for people","creates, updates, assigns, and manages items","set up notion so you can","turn this spec in notion","write a weekly update for my project","the first notion tool call","from the repository root and commit","check the plugin the way antigravity","проверка the plugin the way antigravity","turns scattered notes and recurring work","captures conversations and supplied notes","prepares meeting agendas","researches questions across notion","a guided setup flow to get the most","converts notion product or technical","produces evidence-based weekly project","list my 5 most recently modified pandadoc","список my 5 most recently modified pandadoc","show my signing pipeline","find unsigned documents","create a document from a template","build a register of signed","сборка a register of signed","track per-recipient signing progress","sweep documents that are still out","turn a signed quote or proposal","send a standard nda to a counterparty","generate an onboarding or employment","build a priced pandadoc","сборка a priced pandadoc","digest of signed contracts approaching","build a signing pipeline","сборка a signing pipeline","official trello plugin","summarize the cards that are due","create a trello card","show what is in my trello","**mandatory prerequisite**","sends after agent finishes","send after agent finishes","queue message","send immediately","send now","summarize this design doc","draft a launch announcement","reply to the open comments","read and write your google docs","чтение and write your google docs","read, create, edit, and manage google docs","чтение, create, edit, and manage google docs","find the trends and outliers","build a monthly budget tracker","сборка a monthly budget tracker","import this csv and turn it","read, write, and format your google sheets","чтение, write, and format your google sheets","read, write, format, and manage google sheets","чтение, write, format, and manage google sheets","turn my project notes into a 10-slide","add a summary slide and speaker notes","export the final deck as a pdf","build and polish your google slides","сборка and polish your google slides","read, create, and edit google slides","чтение, create, and edit google slides","find last quarter's budget","move this week's design exports","download the q3 report","скачивание the q3 report","find and organize your google drive","browse, search, and manage google drive","book 30 minutes with priya","what's on my calendar today","block focus time before friday","run your google calendar","запуск your google calendar","read, create, and manage google calendar","чтение, create, and manage google calendar","design, creative, and media","plan work, track issues","deploy and host your apps","apis, services, and tools","payments, crm, accounting","google does not control the availability","up-to-date documentation lookup","search intercom conversations","поиск intercom conversations","seo workflows on live semrush","search and read your wispr flow","поиск and read your wispr flow","give your ai agent 600","equip antigravity with specialized postman","set up qodo","connect zoho projects","build and debug pipelines","сборка and debug pipelines","connect 9,000+ apps","create, run and debug leapwork","search the web and read any page","поиск the web and read any page","search the live web and fetch","поиск the live web and fetch","official supabase plugin","create and send proposals","plan and track work in monday","equip your agent with current sdk","so your agent can search and read","environment variable with a key","gemini api documentation","github repository","build applications with the gemini","сборка applications with the gemini","use this skill when writing code","use this skill when building real-time","use this skill for generative video","investigate production issues with real dynatrace","accept payments and grow your business","build and deploy base44","teamwork graph cli is atlassian","manage your bigin crm","official antigravity plugin for mongodb","query your sentinelone","packaged workflows for sca","triage exabeam","use the official crowdstrike","use datadog directly","connect antigravity to your notion","the product development system for teams","turn figma designs","create, edit, review, resize","connect antigravity to dropbox","build and deploy on netlify","deploy, configure, monitor","build and deploy web apps","add auth0 authentication","databricks skills for","give your agent a real browser","configure link opening","choose where links open","+ create","create a ","create an ","find skills, agents","no automations configured","all automations run","checked task","inspect ","compare ","restore ","check ","select project","leaving soon","notice","exploring files","verify ","start using gemini","hey ","hi ","hello ","welcome back","good to see you","welcome to ","find plugins - bundles","new models have been enabled","select model with ","generation steps (","show more (","show submitted (","swarm worker","close swarm","board ("];
const AGY_SHARED_UI_INCLUDES = ["tabs, files, extensions","for commands","conversations with","(≡ menu)","menu)","subagent running","subagents running","subagents/tasks running","subagent/task running","task running","tasks running","subagent blocked","subagents blocked","allow remote debugging for this browser instance","side question","auxiliary pane","toggle maximize","mark this conversation","as unread","in the top left","in the sidebar","overrides your global permission","every command requires approval","ask before sensitive operations","without restrictions","task log","file changed","files changed","architect session","user location is not supported","marketplace","exited with code","завершено с кодом","hosted mcp server","sign in with your linear account","linear mcp server","oauth flow","low-latency, bidirectional voice","stateful multi-turn chat","real-time audio/video streaming","gemini omni flash","myfirstapp","samsung galaxy ultra","ready to publish to google play","android cli","android virtual devices","jetpack compose","android gradle plugin","android knowledge base","android sdk","device hub","stateful multi-turn chat script","real-time voice agent using the gemini","migrate my project from","generate multi-speaker dialogue audio","baseline quota","ai credit overages","skills & rules","custom agents","mcp servers","messages from board","message from board"];
const AGY_SPECIAL_ONLY_EXACT = new Set(["see plans","enable overages","add terminal","close terminal","failed to create terminal","don't enter corp passwords","password prompt blocked","allow next non-corp prompt","inspected commit","overview panel","close tab","open conversation history","collapse all folders","expand all folders","open keyboard shortcuts","download diagnostics","toggle between light/dark themes","open command palette","open project picker","copy","copied","copied!","paste as plain text","undo","redo","delete","copy code","copy all","copy message","troubleshooting guide","good response","bad response","thinking","new scheduled task","add scheduled task","environment","execution identity","standalone","no projects created","select workspace","not cloned locally","model cannot be changed while the agent is running","permissions cannot be changed while the agent is running"]);
const AGY_SPECIAL_ONLY_PREFIXES = ["find, check, and register domains","change the content, design, or source","change who can access a spacefast","bring a named existing spacefast","verify a spacefast source build","проверка a spacefast source build","develop an idea, improve a plan","bootstrap directory readme.md","interactive ideation and brainstorming","the elephant resolution skill","list my arize projects","список my arize projects","manages arize users","creates, reads, updates","creates and manages annotation","creates, manages, and queries arize","creates, runs, and analyzes arize","adds arize ax tracing","audits instrumentation health","generates deep links to the arize","optimizes, improves, and debugs llm","use when one python service","downloads, exports, and inspects","use when the user asks for code review","use when setting up coderabbit","safely review and apply coderabbit","run coderabbit cli reviews","запуск coderabbit cli reviews","create, update, or validate coderabbit","создать, update, or validate coderabbit","создано, update, or validate coderabbit","keep your coding agent up to date","build a chrome extension with a side panel","сборка a chrome extension with a side panel","investigate files, urls","check a file i downloaded","проверка a file i downloaded","help me assess a suspicious link","investigate an ip address","no mcp servers found for","there are currently no ","failed to initialize terminal","failed to delete terminal","terminal sandbox is not supported","requesting your permission in terminal","typing your corp password","captured dom tree","fetched network request","message from","mark all as read","sincpro","split conversation","copy ","error","agent execution","our servers","model unavailable","see our troubleshooting","thinking ","thought ","inspecting","extracting","listing","reading","testing","searching","checking","updating","upgrading","viewing","building","reverting","downloading","untracked","schema","contract","validator","dispatch_cli","git pickaxe","the original gemini 4 model","worked for ","hello,"];
const AGY_SPECIAL_ONLY_INCLUDES = ["aux pane","terminal","conversation","github actions run","validator and config getter","search app.asar","search thinking for","leaving on ","for better quality with lower quota usage"];
const AGY_FILENAME_ONLY_EXACT = new Set(["domain / endpoint","tasks / assertions","of","show","more...","more…","more","fill","verbose","middle click","tokens)","token)","domains:","loading app...","fix with agent","change…","change...","hello.","card","hold","188 real-world developer use cases","origin trial opt-in gate"]);
const AGY_FILENAME_ONLY_PREFIXES = ["copy","copied","the subagent","message from ","sincpro ","inspecting ","extracting ","listing ","reading ","testing ","searching ","checking ","upgrading ","reverting ","downloading ","untracked ","schema ","contract ","validator ","dispatch_cli ","git pickaxe ","fix with agent:","hello, ","find, check, and register","change the content, design","change who can access","bring a named existing","verify a spacefast","проверка a spacefast","develop an idea","bootstrap directory","interactive ideation","the elephant resolution","manages arize","creates,","creates and manages","adds arize ax","audits instrumentation","generates deep links","optimizes, improves","use when ","downloads, exports","safely review and apply","run coderabbit","запуск coderabbit","create, update, or validate","создать, update, or validate","создано, update, or validate","keep your coding agent","investigate ","help me ","open this pane from a conversation","swarms started in this conversation","settings for ","agent settings and permissions for ","manage ","run zoho books","запуск zoho books","run a query against","запуск a query against","check the health of","check the confirmation box","runs one read-only sql","ask a question of the live web","connect to your managed looker","connect antigravity to your managed","1. register the oauth","2. enable and authenticate","looker developer onboarding","guide for connecting to and using the looker","master developer skill for auditing","use this skill","overview of lookml","guidelines for lookml","deep dive into lookml","guide to using lookml","standards and best practices for writing lookml"];
const AGY_FILENAME_ONLY_INCLUDES = ["what can we get done"];

const _agyPrefixCharIndexCache = new WeakMap();
function getPrefixBucketForValue(prefixes, firstChar) {
    let charMap = _agyPrefixCharIndexCache.get(prefixes);
    if (!charMap) {
        charMap = new Map();
        for (let i = 0; i < prefixes.length; i++) {
            const p = prefixes[i];
            if (!p) continue;
            const c = p[0];
            let bucket = charMap.get(c);
            if (!bucket) { bucket = []; charMap.set(c, bucket); }
            bucket.push(p);
        }
        _agyPrefixCharIndexCache.set(prefixes, charMap);
    }
    return charMap.get(firstChar) || null;
}

function agyMatchesPhraseLists(v, exactSet, prefixes, includes) {
    if (!v) return false;
    if (exactSet.has(v)) return true;
    const prefBucket = getPrefixBucketForValue(prefixes, v[0]);
    if (prefBucket) {
        for (let i = 0; i < prefBucket.length; i++) {
            if (v.startsWith(prefBucket[i])) return true;
        }
    }
    for (let i = 0; i < includes.length; i++) {
        if (v.includes(includes[i])) return true;
    }
    return false;
}

function hasAddIconChildElement(root) {
    if (!root || !root.childNodes) return false;
    const stack = [root];
    while (stack.length > 0) {
        const cur = stack.pop();
        if (!cur || cur.nodeType !== 1) continue;
        const kids = cur.childNodes || [];
        if (kids.length === 1 && kids[0] && kids[0].nodeType === 3 && (kids[0].nodeValue || '').trim() === 'add') {
            return true;
        }
        for (let i = 0; i < kids.length; i++) {
            if (kids[i] && kids[i].nodeType === 1) stack.push(kids[i]);
        }
    }
    return false;
}

const AGY_HARD_IGNORED_IDS = new Set([
    'antigravity-ru-switcher-wrap',
    'antigravity-ru-switcher',
    'antigravity-ru-panel',
    'antigravity-ru-collector',
    'antigravity-ru-secret-banner'
]);
const AGY_HARD_IGNORED_TAGS = new Set(['SCRIPT', 'STYLE', 'CODE', 'PRE']);
const AGY_HARD_IGNORED_CLASS_RE = /(?:^|\s)(?:agy-ru-code-fold-bar|code-block|code-line|line-content|notebook-code-input|notebook-code-outputs|view-lines|view-line|margin-view-overlays|minimap|xterm|terminal-container)(?:\s|$)/;
const AGY_HARD_IGNORED_CLOSEST_SEL = '#antigravity-ru-switcher-wrap, #antigravity-ru-switcher, #antigravity-ru-panel, #antigravity-ru-collector, #antigravity-ru-secret-banner, .agy-ru-code-fold-bar, [data-i18n-managed="external"], [data-agy-no-translate="1"], [data-agy-native-settings="1"], script, style, [contenteditable="true"], code, pre, .code-block, .code-line, .line-content, .notebook-code-input, .notebook-code-outputs, [data-testid="background-task-command"], span.token, .view-lines, .view-line, .margin-view-overlays, .minimap, .xterm, .terminal-container';

function isHardIgnoredElement(el) {
    if (!el || el.nodeType !== 1) return false;
    const tag = el.tagName;
    if (AGY_HARD_IGNORED_TAGS.has(tag)) return true;
    if (el.id && AGY_HARD_IGNORED_IDS.has(el.id)) return true;
    if (el.contentEditable === 'true') return true;
    if (el.getAttribute) {
        if (el.getAttribute('data-agy-no-translate') === '1') return true;
        if (el.getAttribute('data-agy-native-settings') === '1') return true;
        if (el.getAttribute('data-i18n-managed') === 'external') return true;
        if (el.getAttribute('contenteditable') === 'true') return true;
        if (el.getAttribute('data-testid') === 'background-task-command') return true;
    }
    const cls = typeof el.className === 'string' ? el.className : '';
    if (cls) {
        if (AGY_HARD_IGNORED_CLASS_RE.test(cls)) return true;
        if (tag === 'SPAN' && /(?:^|\s)token(?:\s|$)/.test(cls)) return true;
    }
    return false;
}

function shouldIgnore(node) {
    if (!node) return true;
    if (node.tagName === 'INPUT' || node.tagName === 'TEXTAREA') {
        return false;
    }

    const checkEl = (node.nodeType === 1 ? node : node.parentElement);
    if (checkEl && typeof checkEl.closest === 'function') {
        if (checkEl.closest('#antigravity-ru-switcher-wrap, #antigravity-ru-switcher, #antigravity-ru-panel, #antigravity-ru-collector, #antigravity-ru-secret-banner, [data-agy-no-translate="1"], [data-agy-native-settings="1"], script, style, [contenteditable="true"], code, pre, .code-block, .code-line, .line-content, .notebook-code-input, .notebook-code-outputs, [data-testid="background-task-command"], span.token, .view-lines, .view-line, .margin-view-overlays, .minimap, .xterm, .terminal-container')) {
            return true;
        }
        // Защита терминальных команд внутри карточек run-command / terminal-card (не затрагивая кнопки и тултипы)
        if (
            !checkEl.closest('button, [role="button"], [role="tooltip"]') &&
            checkEl.closest('[class*="group/terminal-card"] .whitespace-pre-wrap.break-all, [class*="group/run-command"] .whitespace-pre-wrap.break-all')
        ) {
            return true;
        }
    }
    if (isProtectedChatOrDocProse(node)) {
        return true;
    }

    const textVal = normalizeText(node.nodeValue || node.textContent || '').toLowerCase();
    const isPluginFrame = (typeof window !== 'undefined' && window.location && window.location.protocol === 'plugin:');
    let _specialUiTextCache = null;

    const getIsSpecialUiText = () => {
        if (_specialUiTextCache !== null) return _specialUiTextCache;
        let _parentTextCache = null;
        let _fullContextCache = null;
        let _troubleshootingCache = null;
        const getParentText = () => {
            if (_parentTextCache === null) {
                _parentTextCache = (node.parentElement ? (node.parentElement.textContent || '') : '').toLowerCase();
            }
            return _parentTextCache;
        };
        const getFullContext = () => {
            if (_fullContextCache === null) {
                const gp = (node.parentElement && node.parentElement.parentElement ? (node.parentElement.parentElement.textContent || '') : '').toLowerCase();
                _fullContextCache = getParentText() + ' ' + gp;
            }
            return _fullContextCache;
        };
        const isTroubleshootingSentence = () => {
            if (_troubleshootingCache === null) {
                const ctx = getFullContext();
                _troubleshootingCache = (
                    ctx.includes('troubleshooting_guide') ||
                    ctx.includes('troubleshooting guide') ||
                    ctx.includes('руководстве по устранению неполадок') ||
                    ctx.includes('подробнее см. в')
                );
            }
            return _troubleshootingCache;
        };
        const ariaVal = normalizeText(node.getAttribute && node.getAttribute('aria-label') || '').toLowerCase();
        const titleVal = normalizeText(node.getAttribute && node.getAttribute('title') || '').toLowerCase();
        const tooltipVal = normalizeText(node.getAttribute && node.getAttribute('data-tooltip') || '').toLowerCase();
        const placeholderVal = normalizeText(node.getAttribute && node.getAttribute('placeholder') || '').toLowerCase();
        const isInsideSwarmPostOrCode = !!(checkEl && typeof checkEl.closest === 'function' && checkEl.closest('.msg-body, pre, code, kbd, .code-block, .code-line, .line-content'));
        const isInsideCodeOrPre = !!(checkEl && typeof checkEl.closest === 'function' && checkEl.closest('code, pre, .code-block, .code-line, .line-content, .notebook-code-input, .notebook-code-outputs, [data-testid="background-task-command"], span.token'));
        const isPluginMarketplaceOverlay = !!(typeof window !== 'undefined' && window.location && window.location.search && window.location.search.includes('marketplace=') && !(node.parentElement && typeof node.parentElement.closest === 'function' && node.parentElement.closest('.message-content, .message-text, .chat-output')));

        const isMatchSpecial = (val) => {
            if (!val) return false;
            const activeDict = getActiveDictionary();
            if (!isInsideCodeOrPre && (val.includes(' ') || (isPluginFrame && !isInsideSwarmPostOrCode) || isPluginMarketplaceOverlay || (typeof window !== 'undefined' && window.location && window.location.pathname && window.location.pathname.startsWith('/customizations'))) && lookupDictValue(activeDict, val)) return true;
            if (agyMatchesPhraseLists(val, AGY_SHARED_UI_EXACT, AGY_SHARED_UI_PREFIXES, AGY_SHARED_UI_INCLUDES)) return true;
            if (agyMatchesPhraseLists(val, AGY_SPECIAL_ONLY_EXACT, AGY_SPECIAL_ONLY_PREFIXES, AGY_SPECIAL_ONLY_INCLUDES)) return true;
            return (
                /^\d+\s*(?:s|sec|m|min|h|hr|d|w|wk|mo|mos|yr|y)$/.test(val) ||
                /^\d+\s*(?:h|hr)\s+\d+\s*(?:m|min)$/.test(val) ||
                /^\d+\s*(?:m|min)\s+\d+\s*(?:s|sec)$/.test(val) ||
                /^\d+\s+pinned(?:\s+conversations?)?$/i.test(val) ||
                /^show\s+\d+\s+earlier\s+steps?$/i.test(val) ||
                /^\d+\s+comments?$/i.test(val) ||
                /^\d+\s+blocked$/i.test(val) ||
                /^cron\s*\(/i.test(val) ||
                /^every\s+\d+\s+(?:seconds?|minutes?|hours?|days?)/i.test(val) ||
                /^daily\s+at\s+\d/i.test(val) ||
                /^(?:weekdays|weekends|sundays|mondays|tuesdays|wednesdays|thursdays|fridays|saturdays|(?:sun|mon|tue|wed|thu|fri|sat)\b.*)\s+at\s+\d/i.test(val) ||
                /^monthly\s+on\s+the\s+/i.test(val) ||
                /^next\s+run\s+(?:today|tomorrow|on\s+)/i.test(val) ||
                /^(?:\d+\s*(?:s|sec|secs|second|seconds|m|min|mins|minute|minutes|h|hr|hrs|hour|hours|d|day|days|w|wk|wks|week|weeks|mo|mos|month|months|y|yr|yrs|year|years)|(?:a|an|a\s+few|several)\s+(?:seconds?|minutes?|hours?|days?|weeks?|months?|years?))\s+ago$/i.test(val) ||
                /^question\s+\d+\s+of\s+\d+$/i.test(val) ||
                /^turns?\s+\d+/i.test(val) ||
                /\b\d+\s+turns?$/i.test(val) ||
                /^\d+\s+of\s+\d+$/i.test(val) ||
                /^card\s+\d+\s+of\s+\d+$/i.test(val) ||
                /^step\s+\d+\s+of\s+\d+$/i.test(val) ||
                (val === 'of' && /^(?:(?:card|карточка|step|шаг|page|страница|question|вопрос|turn|ход)\s+)?\d+\s+of\s+\d+$/i.test(getParentText().trim())) ||
                (val === 'card' && /(?:^|\s)(?:card|карточка)\s*\d+\s+(?:of|из)\s+\d+/i.test(getFullContext())) ||
                (val === 'hold' && /(?:to upload|to add to agent|для загрузки|чтобы добавить)/i.test(getFullContext())) ||
                /^show\s+\d+\s+more/i.test(val) ||
                ((val === 'show' || val === 'more...' || val === 'more…' || val === 'more') && /^(?:show|показать(?:\s+ещё)?)\s+\d+\s+(?:more(?:\.{3}|…)?|\.{3}|…)$/i.test(getParentText().trim())) ||
                /^(?:\d+(?:\.\d+)?\s*(?:s|sec|secs|second|seconds|m|min|mins|minute|minutes|h|hr|hrs|hour|hours|d|day|days)\s*)+timer\b/i.test(val) ||
                /^(?:(?:found|listing|killing|killed|started|starting|asking|asked|найдено|найден|найдена)\s+)?\d+\s+(?:subagents?|субагент(?:а|ов)?|tasks?|задач[аи]?|results?|результат(?:а|ов)?|questions?|вопрос(?:а|ов)?)(?:\s*[>˅^v\u02c5\u2304\u25bc\u25be\u2228\ufe40›»])?$/i.test(val) ||
                /^(?:(?:defined|defining|killing|killed)\s+)?[a-z0-9_\-]+\s+subagent(?:\s*[>˅^v\u02c5\u2304\u25bc\u25be\u2228\ufe40›»])?$/i.test(val) ||
                /^\d+\s+subagents?$/i.test(val) ||
                /^\d+(?:\.\d+)?\s*(?:s|sec|secs|m|min|mins|h|hr|hrs|d|day|days)(?:\s+\d+(?:\.\d+)?\s*(?:s|sec|secs|m|min|mins|h|hr|hrs))?(?:\s*[>˅^v\u02c5\u2304\u25bc\u25be\u2228\ufe40›»])?$/i.test(val) ||
                val.endsWith('new tab') ||
                val.endsWith(' finished') ||
                (val.startsWith('the subagent') && (val.includes('encountered an error') || val.includes('stopped or failed'))) ||
                (val.startsWith('for ') && /\b\d+\s*(s|sec|m|min|h|d)\b/i.test(val)) ||
                val.endsWith(' stat') ||
                val.endsWith(' help') ||
                val.endsWith(' body') ||
                val.endsWith(' toolchain') ||
                val.endsWith('on macos).') ||
                /^background\s+commands?(?:\s+\d+)?$/i.test(val) ||
                /^(?:\d+(?:\.\d+)?\s*(?:s|sec|secs|m|min|mins|h|hr|hrs|d|day|days)\s*)+timer$/i.test(val) ||
                /^\+?\s*\d+\s+more\s+lines?(?:\.{3}|…)?$/i.test(val) ||
                /^cancel\s*\(/i.test(val) ||
                /^tool\s+(arguments?|outputs?|inputs?|results?|parameters?|calls?)$/i.test(val) ||
                /^\d+\s+turns?$/i.test(val) ||
                /^(?:\d{1,2}:\d{2}(?:\s*[ap]m)?\s+)?\d+\s+(?:(?:image|file|video|audio|media|code)\s+)?attachments?$/i.test(val) ||
                /^\d+\s*(?:s|m|h|hr|hour|hours|d|day|days)[\s-]*limit$/i.test(val) ||
                /\blimit,\s*resets\s+in\b/i.test(val) ||
                /,\s*resets\s+in\s+(?:<\s*)?\d+\s*[smhd]/i.test(val) ||
                val.endsWith('% left') ||
                val.endsWith('% remaining') ||
                (val.startsWith('search ') && val.includes('in transcript')) ||
                ((
                    val === 'see our' ||
                    val === 'see our:' ||
                    val.startsWith('for more help') ||
                    val.startsWith('see our')
                ) && isTroubleshootingSentence())
            );
        };
        _specialUiTextCache = isMatchSpecial(textVal) || isMatchSpecial(ariaVal) || isMatchSpecial(titleVal) || isMatchSpecial(tooltipVal) || isMatchSpecial(placeholderVal);
        return _specialUiTextCache;
    };

    const isInsideSwarmPostOrCode = isPluginFrame
        ? !!(checkEl && typeof checkEl.closest === 'function' && checkEl.closest('.msg-body, pre, code, kbd, .code-block, .code-line, .line-content'))
        : false;
    
    let parent = node.parentElement;
    while (parent) {
        const tagName = parent.tagName;
        const className = parent.className || '';
        const isStringClass = typeof className === 'string';
        const lowerClass = isStringClass ? className.toLowerCase() : '';
        
        // 1. Абсолютный игнор (Hard Ignore) — элементы редактора кода, логов, терминала
        if (
            tagName === 'SCRIPT' || 
            tagName === 'STYLE' || 
            parent.contentEditable === 'true' ||
            (isStringClass && (
                lowerClass.includes('view-lines') || 
                lowerClass.includes('view-line') || 
                lowerClass.includes('minimap') || 
                lowerClass.includes('terminal-container') || 
                lowerClass.includes('xterm') ||
                ((
                    lowerClass.includes('monaco-editor') || 
                    lowerClass.includes('margin') || 
                    lowerClass.includes('terminal')
                ) && !getIsSpecialUiText())
            ))
        ) {
            return true;
        }

        // Защищаем код внутри <code>, <pre>, <kbd> от перевода компактных таймстемпов и содержимого в UI-плагинах
        if (tagName === 'CODE' || tagName === 'PRE' || tagName === 'KBD') {
            if (/^\d+\s*(?:s|sec|m|min|h|hr|d|w|wk|mo|mos|yr|y)$/i.test(textVal)) {
                return true;
            }
            if (isPluginFrame) {
                return true;
            }
        }

        // Всегда защищаем содержимое <code> и <pre> от перевода (например, version, mcp_config.json, assets/ в README)
        if (tagName === 'CODE' || tagName === 'PRE') {
            return true;
        }

        if (isPluginFrame && isStringClass && lowerClass.includes('msg-body')) {
            return true;
        }
        
        // 2. Белый список (White List) для интерфейса настроек, кнопок и модалок.
        // Переводим их сразу, даже если они внутри контейнера чата!
        if (
            (isPluginFrame && !isInsideSwarmPostOrCode) ||
            tagName === 'BUTTON' || 
            parent.getAttribute('role') === 'button' || 
            parent.getAttribute('role') === 'alert' || 
            parent.getAttribute('role') === 'status' || 
            parent.getAttribute('role') === 'toolbar' || 
            parent.getAttribute('role') === 'tooltip' || 
            tagName === 'A' ||
            (isStringClass && (
                lowerClass.includes('settings') || 
                lowerClass.includes('modal') || 
                lowerClass.includes('dialog') || 
                lowerClass.includes('popup') || 
                lowerClass.includes('dropdown') || 
                lowerClass.includes('select') || 
                lowerClass.includes('confirm') || 
                lowerClass.includes('action') || 
                lowerClass.includes('prompt') || 
                lowerClass.includes('card') || 
                lowerClass.includes('drawer') || 
                lowerClass.includes('panel') || 
                lowerClass.includes('overlay') || 
                lowerClass.includes('btn') || 
                lowerClass.includes('button') || 
                lowerClass.includes('popover') || 
                lowerClass.includes('switch') || 
                lowerClass.includes('toggle') || 
                lowerClass.includes('tab') || 
                lowerClass.includes('menu') || 
                lowerClass.includes('item') || 
                lowerClass.includes('error') || 
                lowerClass.includes('alert') || 
                lowerClass.includes('status') || 
                lowerClass.includes('callout') || 
                lowerClass.includes('banner') || 
                lowerClass.includes('badge') || 
                lowerClass.includes('notification') || 
                lowerClass.includes('warning') || 
                lowerClass.includes('accordion') || 
                lowerClass.includes('collapse') || 
                lowerClass.includes('progress') || 
                lowerClass.includes('copy') || 
                lowerClass.includes('clipboard') || 
                lowerClass.includes('toolbar') || 
                lowerClass.includes('tooltip') || 
                lowerClass.includes('feedback') || 
                lowerClass.includes('rating') || 
                lowerClass.includes('thumbs') || 
                lowerClass.includes('diff') || 
                lowerClass.includes('changes') || 
                lowerClass.includes('stat') || 
                lowerClass.includes('thought') || 
                lowerClass.includes('thinking') || 
                lowerClass.includes('subagent') || 
                lowerClass.includes('tool') || 
                lowerClass.includes('step') || 
                lowerClass.includes('header') || 
                lowerClass.includes('footer') ||
                lowerClass.includes('agy-hover-label') ||
                lowerClass.includes('agy-aux-tab-title')
            ))
        ) {
            return false;
        }
        
        // 3. Мягкий игнор (Soft Ignore) — чат, сообщения
        if (isStringClass && (
            lowerClass.includes('message-content') || 
            lowerClass.includes('message-text') ||
            lowerClass.includes('chat-output') ||
            lowerClass.includes('markdown-body')
        )) {
            if (getIsSpecialUiText()) return false;
            return true;
        }
        
        parent = parent.parentElement;
    }
    return false;
}

function hasFileAncestorClass(parent) {
    let current = parent;
    while (current) {
        if (current.nodeType === Node.ELEMENT_NODE) {
            const className = current.className || '';
            if (typeof className === 'string') {
                const lowerClass = className.toLowerCase();
                if (
                    lowerClass.includes('file-name') ||
                    lowerClass.includes('filename') ||
                    lowerClass.includes('filepath') ||
                    lowerClass.includes('file-path') ||
                    lowerClass.includes('artifact-name') ||
                    lowerClass.includes('artifact-title') ||
                    lowerClass.includes('artifact-filename') ||
                    lowerClass.includes('artifact-header') ||
                    lowerClass.includes('file-info')
                ) {
                    return true;
                }
            }
        }
        current = current.parentElement;
    }
    return false;
}

function isFileName(text, parent) {
    if (!text) return false;
    const trimmed = text.trim();
    if (!trimmed) return false;

    // Fast O(1) pre-filter: if the string cannot match Rules 1 (extension), 2 (path slash) or 3 (file ancestor),
    // skip all exclusion lists immediately (100% equivalent to evaluating Rules 1-3 at the end).
    const looksLikeExt = /\.[a-zA-Z0-9]{1,5}$/.test(trimmed) && (!trimmed.includes(' ') || trimmed.split(' ').length <= 2) && !/@\w+\.[a-zA-Z]{2,}$/.test(trimmed);
    const hasPathChar = trimmed.startsWith('/') || trimmed.startsWith('\\') || /^[a-zA-Z]:\\/.test(trimmed) || trimmed.startsWith('file://');
    const looksLikePath = (trimmed.includes('/') || trimmed.includes('\\')) && !/^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}$/.test(trimmed) && (!trimmed.includes(' ') || hasPathChar);
    const hasFileAncestor = (!looksLikeExt && !looksLikePath) ? hasFileAncestorClass(parent) : false;
    if (!looksLikeExt && !looksLikePath && !hasFileAncestor) {
        return false;
    }

    if (parent && typeof parent.closest === 'function' && parent.closest('[data-testid="browser-subagent-step"]')) {
        return false;
    }
    if (parent) {
        let pWalk = parent;
        for (let d = 0; pWalk && d < 4; d++, pWalk = pWalk.parentElement) {
            const prevSib = pWalk.previousElementSibling;
            if (!prevSib) continue;
            const prevOrig = (prevSib.getAttribute && prevSib.getAttribute('data-original-text') || '').trim();
            const prevTxt = (prevSib.textContent || '').trim();
            if (/^(?:Ran|Running|Killed\s+task|Killing\s+task|Stopped\s+task|Checked\s+task|Checking\s+task|Запущено:?|Выполнено:?|Выполняется:?|Задача\s+остановлена:?)$/i.test(prevOrig) ||
                /^(?:Ran|Running|Killed\s+task|Killing\s+task|Stopped\s+task|Checked\s+task|Checking\s+task|Запущено:?|Выполнено:?|Выполняется:?|Задача\s+остановлена:?)$/i.test(prevTxt)) {
                return false;
            }
        }
    }
    if (parent && typeof parent.className === 'string' && trimmed.includes(' ')) {
        if ((parent.className.includes('agy-hover-label') && parent.className.includes('font-mono')) || parent.className.includes('agy-aux-tab-title')) {
            return false;
        }
    }
    const lowerTrimmed = trimmed.toLowerCase();
    const inCode = !!(parent && typeof parent.closest === 'function' && parent.closest('code, pre'));
    const inChatMsg = !!(parent && typeof parent.closest === 'function' && parent.closest('.message-content, .message-text, .chat-output'));
    const activeDictFn = getActiveDictionary();
    if (!inCode && (lowerTrimmed.includes(' ') || (typeof window !== 'undefined' && window.location && ((window.location.pathname && window.location.pathname.startsWith('/customizations')) || (!inChatMsg && window.location.search && window.location.search.includes('marketplace='))))) && lookupDictValue(activeDictFn, lowerTrimmed)) return false;
    
    if (agyMatchesPhraseLists(lowerTrimmed, AGY_SHARED_UI_EXACT, AGY_SHARED_UI_PREFIXES, AGY_SHARED_UI_INCLUDES)) return false;
    if (agyMatchesPhraseLists(lowerTrimmed, AGY_FILENAME_ONLY_EXACT, AGY_FILENAME_ONLY_PREFIXES, AGY_FILENAME_ONLY_INCLUDES)) return false;
    if (
        lowerTrimmed.endsWith(' finished') ||
        lowerTrimmed.endsWith('on macos).') ||
            /^background\s+commands?(?:\s+\d+)?$/i.test(lowerTrimmed) ||
            /^(?:\d+(?:\.\d+)?\s*(?:s|sec|secs|m|min|mins|h|hr|hrs|d|day|days)\s*)+timer$/i.test(lowerTrimmed) ||
            /^\+?\s*\d+\s+more\s+lines?(?:\.{3}|…)?$/i.test(lowerTrimmed) ||
            /^cancel\s*\(/i.test(lowerTrimmed) ||
        /^tool\s+(arguments?|outputs?|inputs?|results?|parameters?|calls?)$/i.test(lowerTrimmed) ||
            /^\d+\s+turns?$/i.test(lowerTrimmed) ||
            /^(?:\d{1,2}:\d{2}(?:\s*[ap]m)?\s+)?\d+\s+(?:(?:image|file|video|audio|media|code)\s+)?attachments?$/i.test(lowerTrimmed) ||
        /^\d+\s*(?:h|hr|hour|hours)[\s-]*limit$/i.test(lowerTrimmed) ||
        lowerTrimmed.endsWith('% left') ||
        lowerTrimmed.endsWith('% remaining') ||
        (lowerTrimmed.startsWith('search ') && lowerTrimmed.includes('in transcript')) ||
        /^\d+\s+blocked$/i.test(lowerTrimmed) ||
        /^cron\s*\(/i.test(lowerTrimmed) ||
        /^every\s+\d+\s+(?:seconds?|minutes?|hours?|days?)/i.test(lowerTrimmed) ||
        /^daily\s+at\s+\d/i.test(lowerTrimmed) ||
        /^(?:weekdays|weekends|sundays|mondays|tuesdays|wednesdays|thursdays|fridays|saturdays|(?:sun|mon|tue|wed|thu|fri|sat)\b.*)\s+at\s+\d/i.test(lowerTrimmed) ||
        /^monthly\s+on\s+the\s+/i.test(lowerTrimmed) ||
        /^next\s+run\s+(?:today|tomorrow|on\s+)/i.test(lowerTrimmed) ||
        /^(?:\d+\s*(?:s|sec|secs|second|seconds|m|min|mins|minute|minutes|h|hr|hrs|hour|hours|d|day|days|w|wk|wks|week|weeks|mo|mos|month|months|y|yr|yrs|year|years)|(?:a|an|a\s+few|several)\s+(?:seconds?|minutes?|hours?|days?|weeks?|months?|years?))\s+ago$/i.test(lowerTrimmed) ||
        /^question\s+\d+\s+of\s+\d+$/i.test(lowerTrimmed) ||
        /^turns?\s+\d+/i.test(lowerTrimmed) ||
        /\b\d+\s+turns?$/i.test(lowerTrimmed) ||
        /^\d+\s+of\s+\d+$/i.test(lowerTrimmed) ||
        /^show\s+\d+\s+more/i.test(lowerTrimmed) ||
        /^(?:\d+(?:\.\d+)?\s*(?:s|sec|secs|second|seconds|m|min|mins|minute|minutes|h|hr|hrs|hour|hours|d|day|days)\s*)+timer\b/i.test(lowerTrimmed) ||
        /^(?:(?:found|listing|killing|killed|started|starting|asking|asked|найдено|найден|найдена)\s+)?\d+\s+(?:subagents?|субагент(?:а|ов)?|tasks?|задач[аи]?|results?|результат(?:а|ов)?|questions?|вопрос(?:а|ов)?)(?:\s*[>˅^v\u02c5\u2304\u25bc\u25be\u2228\ufe40›»])?$/i.test(lowerTrimmed) ||
        /^(?:(?:defined|defining|killing|killed)\s+)?[a-z0-9_\-]+\s+subagent(?:\s*[>˅^v\u02c5\u2304\u25bc\u25be\u2228\ufe40›»])?$/i.test(lowerTrimmed) ||
        /^\d+\s+subagents?$/i.test(lowerTrimmed) ||
        /^\d+(?:\.\d+)?\s*(?:s|sec|secs|m|min|mins|h|hr|hrs|d|day|days)(?:\s+\d+(?:\.\d+)?\s*(?:s|sec|secs|m|min|mins|h|hr|hrs))?(?:\s*[>˅^v\u02c5\u2304\u25bc\u25be\u2228\ufe40›»])?$/i.test(lowerTrimmed) ||
        lowerTrimmed.endsWith('new tab') ||
        lowerTrimmed.endsWith(' stat') ||
        lowerTrimmed.endsWith(' help') ||
        lowerTrimmed.endsWith(' body') ||
        lowerTrimmed.endsWith(' toolchain') ||
        /^card\s+\d+\s+of\s+\d+$/i.test(lowerTrimmed) ||
        /^step\s+\d+\s+of\s+\d+$/i.test(lowerTrimmed) ||
        /^\d+\s*(?:s|sec|m|min|h|hr|d|w|wk|mo|mos|yr|y)$/i.test(lowerTrimmed) ||
        /^\d+\s+pinned(?:\s+conversations?)?$/i.test(lowerTrimmed)
    ) {
        return false;
    }
    
    // Исключения: фразы с пробелами, содержащие email или известные глаголы интерфейса — не имена файлов!
    if (trimmed.includes(' ')) {
        if (/@/.test(trimmed) || /^(?:\d+\s*h\s+limit|\d+(?:[.,]\d+)?%\s+left|create\s+(?:a|an)\s+|no\s+extensions\s+available|customize\s+sections|modified\s+files|open\s+file|select\s+folder|поиск\s+tabs|auto\s*\(preview\)|automatically\s+decide|enter\s+tool\s+name|give\s+feedback|проверка\s+|enable\s+(?:notifications|sounds)\s+for\s+agent|manage\s+your\s+notification|show\s+system\s+notifications|play\s+a\s+sound|set\s+the\s+volume)\b/i.test(trimmed) || /for\s+commands/i.test(trimmed) || /conversations\s+with/i.test(trimmed) || /\(.*?menu\)/i.test(trimmed) || /^created\s+/i.test(trimmed) || /^creating\s+/i.test(trimmed) || /^(?:canceled|cancelled)\s+/i.test(trimmed) || /^plan\s+carefully/i.test(trimmed) || /^invoke\s+the\s+boost/i.test(trimmed) || /^compact\s+the\s+conversation/i.test(trimmed) || /^assign\s+github\s+coding/i.test(trimmed) || /^create\s+an\s+issue/i.test(trimmed) || /^ask\s+a\s+quick\s+question/i.test(trimmed) || /^interview\s+me/i.test(trimmed) || /^invoke\s+a\s+(?:browser|team)/i.test(trimmed) || /^reflect\s+on\s+recent/i.test(trimmed) || /^uses\s+chrome\s+devtools/i.test(trimmed) || /^interactive\s+guide/i.test(trimmed) || /^guides\s+debugging/i.test(trimmed) || /^diagnoses\s+and\s+resolves/i.test(trimmed) || /^(?:search|поиск)\s+tool\s+for\s+modern/i.test(trimmed) || /^(?:build|сборка)\s+and\s+publish/i.test(trimmed) || /^comprehensive\s+guide/i.test(trimmed) || /^provides\s+a\s+comprehensive/i.test(trimmed) || /^how\s+to\s+render\s+rich/i.test(trimmed) || /^design,\s*implement/i.test(trimmed) || /^automatically\s+migrate/i.test(trimmed) || /^guidelines\s+for\s+interacting/i.test(trimmed) || /^how\s+to\s+manage\s+and\s+create/i.test(trimmed) || /^how\s+to\s+write\s+and\s+run/i.test(trimmed) || /^discover\s+ui\s+plugin/i.test(trimmed) || /^inspecting\s+/i.test(trimmed) || /^extracting\s+/i.test(trimmed) || /^listing\s+/i.test(trimmed) || /^reading\s+/i.test(trimmed) || /^testing\s+/i.test(trimmed) || /^searching\s+/i.test(trimmed) || /^checking\s+/i.test(trimmed) || /^updating\s+/i.test(trimmed) || /^updated\s+/i.test(trimmed) || /^update\s+/i.test(trimmed) || /^upgrading\s+/i.test(trimmed) || /^viewing\s+/i.test(trimmed) || /^message\s+from\s+/i.test(trimmed) || /^compacting/i.test(trimmed) || /^mark\s+all\s+as\s+read/i.test(trimmed) || /^this\s+page\s+is\s+going/i.test(trimmed) || /^toggle\s+maximize/i.test(trimmed) || /^toggle\s+overview/i.test(trimmed) || /^sincpro\s+/i.test(trimmed) || /^reverting\s+/i.test(trimmed) || /^downloading\s+/i.test(trimmed) || /^github\s+actions/i.test(trimmed) || /^untracked\s+/i.test(trimmed) || /^consilium\s+/i.test(trimmed) || /^schema\s+/i.test(trimmed) || /^contract\s+/i.test(trimmed) || /^validator\s+/i.test(trimmed) || /^dispatch_cli\s+/i.test(trimmed) || /^git\s+pickaxe/i.test(trimmed) || /\s+stat$/i.test(trimmed) || /\s+help$/i.test(trimmed) || /\s+body$/i.test(trimmed) || /\s+toolchain$/i.test(trimmed) || /^edited\s+/i.test(trimmed) || /^editing\s+/i.test(trimmed) || /^build\s+/i.test(trimmed) || /^building\s+/i.test(trimmed) || /^clear\s+/i.test(trimmed) || /^clearing\s+/i.test(trimmed) || /^push\s+/i.test(trimmed) || /^pushing\s+/i.test(trimmed) || /^killed\s+task/i.test(trimmed) || /^cancel\s+task/i.test(trimmed) || /^stop\s+recording/i.test(trimmed) || /^approve\s+/i.test(trimmed) || /^approved\s+/i.test(trimmed) || /^execute\s+/i.test(trimmed) || /^executed\s+/i.test(trimmed) || /^see\s+plans/i.test(trimmed) || /^enable\s+overages/i.test(trimmed) || /^explored\s+/i.test(trimmed) || /^ran\s+/i.test(trimmed) || /^run\s+/i.test(trimmed) || /^running\s+/i.test(trimmed) || /^view\s+/i.test(trimmed) || /^test\s+/i.test(trimmed) || /^commands/i.test(trimmed) || /^close\s+tab/i.test(trimmed) || /^split\s+/i.test(trimmed) || /^open\s+/i.test(trimmed) || /^collapse\s+/i.test(trimmed) || /^expand\s+/i.test(trimmed) || /^unpin\s+/i.test(trimmed) || /^pin\s+/i.test(trimmed) || /^rename\s+/i.test(trimmed) || /^archive\s+/i.test(trimmed) || /^download\s+/i.test(trimmed) || /^toggle\s+/i.test(trimmed) || /^next\s+aux/i.test(trimmed) || /^previous\s+aux/i.test(trimmed) || /^send\s+feedback/i.test(trimmed) || /^this\s+conversation/i.test(trimmed) || /^visit\s+/i.test(trimmed) || /^the\s+canva/i.test(trimmed) || /^our\s+servers/i.test(trimmed) || /^error\s+/i.test(trimmed) || /^model\s+unavailable/i.test(trimmed) || /^agent\s+execution/i.test(trimmed) || /^working/i.test(trimmed) || /^worked\s+for/i.test(trimmed) || /^copy/i.test(trimmed) || /^select\s+all/i.test(trimmed) || /files?\s+changed/i.test(trimmed) || /^(good|bad)\s+response/i.test(trimmed) || / finished$/i.test(trimmed) || /^the\s+subagent/i.test(trimmed) || /^failed_precondition/i.test(trimmed) || /architect\s+session/i.test(trimmed) || /^thought\s+for/i.test(trimmed) || /^thinking\s+for/i.test(trimmed) || /^exploring\s+/i.test(trimmed) || /^analyzed\s+/i.test(trimmed) || /^automations/i.test(trimmed) || /marketplace/i.test(trimmed) || /pane$/i.test(trimmed) || /^\+\s*create/i.test(trimmed) || /baseline quota/i.test(trimmed) || /ai credit overages/i.test(trimmed) || /all automations run/i.test(trimmed) || /google workspace/i.test(trimmed) || /custom agents/i.test(trimmed) || /skills & rules/i.test(trimmed) || /mcp servers/i.test(trimmed) || /^search\s+/i.test(trimmed) || /^inspect\s+/i.test(trimmed) || /^compare\s+/i.test(trimmed) || /^restore\s+/i.test(trimmed) || /^check\s+/i.test(trimmed) || /^checked\s+task/i.test(trimmed) || /^select\s+project/i.test(trimmed) || /^leaving\s+soon/i.test(trimmed) || /^notice/i.test(trimmed) || /^verify\s+/i.test(trimmed) || /^start\s+/i.test(trimmed) || /^stop\s+/i.test(trimmed) || /^restart\s+/i.test(trimmed) || /^re-?run\s+/i.test(trimmed) || /^lint\s+/i.test(trimmed) || /^type[\s-]?check\s+/i.test(trimmed) || /^format\s+/i.test(trimmed) || /^compile\s+/i.test(trimmed) || /^patch\s+/i.test(trimmed) || /^fix\s+/i.test(trimmed) || /^clean\s+/i.test(trimmed) || /^install\s+/i.test(trimmed) || /^deploy\s+/i.test(trimmed) || /^commit\s+/i.test(trimmed) || /^stage\s+/i.test(trimmed) || /^validate\s+/i.test(trimmed) || /^audit\s+/i.test(trimmed) || /^analyze\s+/i.test(trimmed) || /^started\s+/i.test(trimmed) || /^starting\s+/i.test(trimmed) || /^wants\s+to\s+run:/i.test(trimmed)) {
            return false;
        }
    }
    
    return looksLikeExt || looksLikePath || hasFileAncestor;
}

const STEP_PREFIX_EXACT_RE = /^(?:Ran|Running|Killed\s+task|Killing\s+task|Stopped\s+task|Checked\s+task|Checking\s+task|Sent\s+input\s+to\s+task|Sending\s+input\s+to\s+task|Запущено:?|Выполнено:?|Выполняется:?|Задача\s+остановлена:?|Завершена\s+задача:?|Остановка\s+задачи:?|Задача\s+проверена:?|Проверена\s+задача:?|Проверка\s+задачи:?|Ввод\s+отправлен\s+в\s+задачу:?|Отправка\s+ввода\s+в\s+задачу:?)$/i;

function hasFollowingStepTarget(node, normalizedPrefix) {
    if (!node || !normalizedPrefix) return false;
    const pEl = node.parentElement;
    if (!pEl) return false;
    const pClass = (typeof pEl.className === 'string' ? pEl.className : '').toLowerCase();
    if (/\b(?:badge|pill|rounded-full|status-badge|chip)\b/.test(pClass)) return false;

    const escaped = normalizedPrefix.replace(/[.*+?^$()|[\]\\]/g, '\\$&');
    const rowStartRe = new RegExp('^' + escaped + '\\s+(.+)$', 'i');

    const candidates = [];
    let cur = pEl;
    for (let d = 0; cur && d < 6; d++, cur = cur.parentElement) {
        const tag = cur.tagName;
        if (tag === 'BODY' || tag === 'HTML' || tag === 'MAIN') break;
        if (cur.childNodes && cur.childNodes.length > 16) break;
        candidates.push(cur);
    }
    for (let i = 0; i < candidates.length; i++) {
        const container = candidates[i];
        const rawTxt = container.textContent || '';
        if (rawTxt.length > 320) break;
        const cTxt = rawTxt.replace(/[\s\u00a0\r\n\t]+/g, ' ').trim();
        if (!cTxt) continue;
        if (cTxt.length > 260) break;
        const m = cTxt.match(rowStartRe);
        if (m) {
            const rem = m[1].replace(/[>˅^v\u02c5\u2304\u25bc\u25be\u2228\ufe40›»↺↻⟳⟲·•]/g, '').trim();
            if (rem.length >= 2) {
                const directChild = i > 0 ? candidates[i - 1] : pEl;
                const nextEl = directChild && directChild.nextElementSibling;
                if (nextEl && nextEl.tagName === 'BUTTON') return false;
                return true;
            }
        }
    }
    return false;
}

function getPrecedingStepPrefix(node, normalizedTarget) {
    if (!node || !normalizedTarget) return null;
    const pEl = node.parentElement;
    const prevCandidates = [node.previousSibling];
    let walkEl = pEl;
    for (let d = 0; walkEl && d < 5; d++, walkEl = walkEl.parentElement) {
        if (walkEl.tagName === 'BODY' || walkEl.tagName === 'HTML' || walkEl.tagName === 'MAIN') break;
        if (walkEl.previousElementSibling) {
            prevCandidates.push(walkEl.previousElementSibling);
        }
    }
    for (const prev of prevCandidates) {
        if (!prev) continue;
        if (prev.nodeType === 1 && prev.childNodes && prev.childNodes.length > 6) continue;
        const orig = (prev.getAttribute && prev.getAttribute('data-original-text') || '').trim();
        if (orig && STEP_PREFIX_EXACT_RE.test(orig)) return orig;
        const rawPrev = prev.nodeType === 3 ? (prev.nodeValue || '') : (prev.textContent || '');
        if (rawPrev.length > 64) continue;
        const txt = rawPrev.trim();
        if (txt && STEP_PREFIX_EXACT_RE.test(txt)) {
            return txt;
        }
    }
    // Also check if compact row container starts with "<stepPrefix> <normalizedTarget>"
    let cWalk = pEl;
    for (let d = 0; cWalk && d < 6; d++, cWalk = cWalk.parentElement) {
        const tag = cWalk.tagName;
        if (tag === 'BODY' || tag === 'HTML' || tag === 'MAIN') break;
        if (cWalk.childNodes && cWalk.childNodes.length > 16) break;
        const rawTxt = cWalk.textContent || '';
        if (rawTxt.length > 320) break;
        const cTxt = rawTxt.replace(/[\s\u00a0\r\n\t]+/g, ' ').trim();
        if (!cTxt) continue;
        if (cTxt.length > 260) break;
        const m = cTxt.match(/^(Ran|Running|Killed\s+task|Killing\s+task|Stopped\s+task|Checked\s+task|Checking\s+task|Sent\s+input\s+to\s+task|Sending\s+input\s+to\s+task|Запущено:?|Выполнено:?|Выполняется:?|Задача\s+остановлена:?|Завершена\s+задача:?|Остановка\s+задачи:?|Задача\s+проверена:?|Проверена\s+задача:?|Проверка\s+задачи:?)\s+(.+)$/i);
        if (m) {
            const afterPrefix = m[2].trim();
            if (afterPrefix === normalizedTarget || afterPrefix.startsWith(normalizedTarget + ' ') || afterPrefix.startsWith(normalizedTarget + '·')) {
                return m[1];
            }
        }
    }
    return null;
}

const SLASH_CMD_EXACT_NAMES = new Set([
    'plan', 'goal', 'compact', 'schedule', 'browser', 'btw',
    'grill-me', 'teamwork', 'learn', 'boost', 'swarm',
    'automation', 'plugin', 'skills', 'help', 'clear', 'review'
]);

const SLASH_CMD_DESC_HINTS = [
    'plan carefully', 'тщательное планирование',
    'compact the conversation', 'сжать диалог',
    'run until the specified', 'работать до полного',
    'run an instruction', 'запуск инструкций',
    'invoke a browser', 'вызов браузерного',
    'ask a quick question', 'задать быстрый вопрос',
    'interview me to align', 'invoke a team',
    'reflect on recent', 'invoke the boost',
    'design and create a scheduled', 'orchestrate a swarm'
];

function isSlashCommandNameNode(node, normalized) {
    if (!node || !normalized || !node.parentElement) return false;
    const lower = normalized.toLowerCase();
    if (!SLASH_CMD_EXACT_NAMES.has(lower)) return false;
    const pEl = node.parentElement;
    if (typeof pEl.closest !== 'function') return false;
    const row = pEl.closest('[role="option"], [role="menuitem"], [data-base-ui-portal] button, [role="listbox"] button, [role="menu"] button') || pEl.parentElement;
    if (!row) return false;
    const rowText = (row.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
    if (SLASH_CMD_DESC_HINTS.some((h) => rowText.includes(h))) return true;
    if (normalized === lower) {
        const nextEl = pEl.nextElementSibling;
        const nextTxt = nextEl ? (nextEl.textContent || '').trim() : '';
        if (nextTxt.length >= 18 && row.closest('[role="listbox"], [role="menu"], [data-base-ui-portal], [data-floating-ui-portal]')) {
            return true;
        }
    }
    return false;
}

function translateTextNode(node) {
    try {
        if (isEnglishMode() || isExternalI18nYieldActive()) return;
        if (!node || node.nodeType !== Node.TEXT_NODE) return;
        if (isNodeCircuitOpen(node)) return;
        const pElFast = node.parentElement;
        if (pElFast && typeof pElFast.closest === 'function') {
            if (pElFast.closest('#antigravity-ru-switcher-wrap, #antigravity-ru-switcher, #antigravity-ru-panel, #antigravity-ru-collector, #antigravity-ru-secret-banner, .agy-ru-code-fold-bar, [data-i18n-managed="external"], [data-agy-no-translate="1"], script, style, [contenteditable="true"], code, pre, .code-block, .code-line, .line-content, .notebook-code-input, .notebook-code-outputs, [data-testid="background-task-command"], span.token, .view-lines, .view-line, .margin-view-overlays, .minimap, .xterm, .terminal-container')) {
                return;
            }
            if (
                !pElFast.closest('button, [role="button"], [role="tooltip"]') &&
                pElFast.closest('[class*="group/terminal-card"] .whitespace-pre-wrap.break-all, [class*="group/run-command"] .whitespace-pre-wrap.break-all')
            ) {
                return;
            }
        }
        if (isProtectedChatOrDocProse(node)) return;

        const text = node.nodeValue;
        if (lastTranslatedNodeValue && lastTranslatedNodeValue.get(node) === text) return;
        const normalized = text.replace(/[\s\u00a0\xa0\u2007\u202f\r\n\t]+/g, ' ').trim();
        if (!normalized) return;

        if (isSlashCommandNameNode(node, normalized)) {
            syncUntranslatedSlotOnParent(node, text);
            return;
        }
        
        if (isFileName(normalized, node.parentElement)) {
            syncUntranslatedSlotOnParent(node, text);
            return;
        }
        
        const lowerText = normalized.toLowerCase();
        if (typeof isDevRussianKeptTerm === 'function' && isDevRussianKeptTerm(lowerText)) {
            syncUntranslatedSlotOnParent(node, text);
            return;
        }
        let translated = null;

        // Защита от перевода имён файлов-ссылок вроде [LICENSE](LICENSE) и коротких inline-тегов внутри непереведённого английского абзаца
        const pEl = node.parentElement;
        const pTag = pEl ? pEl.tagName : '';
        if (pTag === 'A' && /^LICENSE(?:\.[A-Z]+)?$/i.test(normalized) && (normalized === 'LICENSE' || (pEl.getAttribute && (pEl.getAttribute('href') || '').toUpperCase().includes('LICENSE')))) {
            syncUntranslatedSlotOnParent(node, text);
            return;
        }
        if ((pTag === 'A' || pTag === 'STRONG' || pTag === 'B' || pTag === 'EM' || pTag === 'SPAN') && typeof pEl.closest === 'function') {
            const proseContainer = pEl.closest('p, li');
            if (proseContainer && proseContainer !== pEl) {
                const encText = (proseContainer.textContent || '').trim();
                const isProse = proseContainer.tagName === 'P' || /[a-z][.!?]$/.test(encText);
                const wordCount = normalized.split(/\s+/).length;
                const encWordCount = encText.split(/\s+/).length;
                if (isRussianMode() && isProse && !/[а-яА-ЯёЁ]/.test(encText) && wordCount <= 2 && encWordCount >= 5) {
                    syncUntranslatedSlotOnParent(node, text);
                    return;
                }
                // Защита одиночного <span>-слова (например, пословного рендера Gkc) внутри смешанного русско-английского предложения вне страниц плагинов
                const isPluginPageCtx = !!(typeof window !== 'undefined' && window.location && (
                    (window.location.pathname && window.location.pathname.startsWith('/customizations')) ||
                    (window.location.search && window.location.search.includes('marketplace='))
                ));
                if (!isPluginPageCtx && pTag === 'SPAN' && !(pEl.className && String(pEl.className).trim()) && wordCount === 1 && encWordCount >= 4) {
                    syncUntranslatedSlotOnParent(node, text);
                    return;
                }
            }
        }

        let _parentTextCache = null;
        let _fullContextCache = null;
        const getParentText = () => {
            if (_parentTextCache === null) {
                _parentTextCache = (pEl ? (pEl.textContent || '') : '').toLowerCase();
            }
            return _parentTextCache;
        };
        const getFullContext = () => {
            if (_fullContextCache === null) {
                const gp = (pEl && pEl.parentElement ? (pEl.parentElement.textContent || '') : '').toLowerCase();
                _fullContextCache = getParentText() + ' ' + gp;
            }
            return _fullContextCache;
        };
        const isTroubleshootingSentence = () => {
            const ctx = getFullContext();
            return (
                ctx.includes('troubleshooting_guide') ||
                ctx.includes('troubleshooting guide') ||
                ctx.includes('руководстве по устранению неполадок') ||
                ctx.includes('подробнее см. в')
            );
        };

        // Context-aware translation for native Antigravity Context Window popup (Russian mode)
        // (avoids translating "Free" [available tokens] as "Бесплатно" [free of charge] and handles split text nodes)
        const isRuLang = isRussianMode();
        if (isRuLang && !translated && (lowerText === 'free' || lowerText === '% used' || lowerText === 'of' || lowerText === 'tokens') && pEl && typeof pEl.closest === 'function' && pEl.closest('[data-testid="context-usage-panel"]')) {
            if (lowerText === 'free') translated = 'Свободно';
            else if (lowerText === '% used') translated = '% использовано';
            else if (lowerText === 'of') translated = 'из';
            else if (lowerText === 'tokens') translated = 'токенов';
        }

        if (isRuLang && !translated && (lowerText === 'see our' || lowerText === 'see our:' || lowerText === 'troubleshooting_guide' || lowerText === 'troubleshooting guide' || lowerText.startsWith('for more help')) && isTroubleshootingSentence()) {
            if (lowerText === 'see our' || lowerText === 'see our:') {
                translated = 'Подробнее см. в';
            } else if (lowerText === 'troubleshooting_guide' || lowerText === 'troubleshooting guide') {
                translated = 'руководстве по устранению неполадок';
            } else if (lowerText.startsWith('for more help')) {
                translated = '.';
            }
        }
        
        const isBrowserSubagentStepRow = !!(pEl && typeof pEl.closest === 'function' && pEl.closest('[data-testid="browser-subagent-step"]'));
        if (isRuLang && !translated && isBrowserSubagentStepRow) {
            const brStep = translateBrowserStepIntent(normalized);
            if (brStep && brStep !== normalized) {
                translated = brStep;
            }
        }
        if (isRuLang && !translated && (lowerText === 'выполнено' || lowerText === 'выполняется' || lowerText === 'запущено' || lowerText === 'задача остановлена')) {
            if (hasFollowingStepTarget(node, normalized)) {
                translated = normalized + ':';
            }
        }

        if (!translated) {
            const activeDict = getActiveDictionary();
            const dictHit = lookupDictValue(activeDict, lowerText);
            if (dictHit) {
                translated = dictHit;
                if (lowerText === 'name' && (getParentText().includes(': string') || getFullContext().includes('const greet') || getFullContext().includes('hello, ${name}'))) {
                    syncUntranslatedSlotOnParent(node, text);
                    return;
                }
                if (lowerText === 'card' && !/(?:^|\s)(?:card|карточка)\s*\d+\s+(?:of|из)\s+\d+/i.test(getFullContext())) {
                    syncUntranslatedSlotOnParent(node, text);
                    return;
                }
                if (lowerText === 'select' && normalized === 'SELECT') {
                    syncUntranslatedSlotOnParent(node, text);
                    return;
                }
                if (isRuLang) {
                if (lowerText === 'new') {
                    const pTestId = (node.parentElement && node.parentElement.getAttribute) ? (node.parentElement.getAttribute('data-testid') || '') : '';
                    const pClass = (node.parentElement && typeof node.parentElement.className === 'string') ? node.parentElement.className.toLowerCase() : '';
                    const closestBtn = (node.parentElement && typeof node.parentElement.closest === 'function') ? node.parentElement.closest('button, [role="button"]') : null;
                    const btnHasAddIcon = !!(closestBtn && (
                        (closestBtn.textContent || '').trim().startsWith('+') ||
                        hasAddIconChildElement(closestBtn) ||
                        /^(?:new|\+\s*new)$/i.test((closestBtn.getAttribute('aria-label') || '').trim())
                    ));
                    if (pTestId === 'swarm-unread-divider' || pClass.includes('divider')) {
                        translated = 'Новые';
                    } else if (
                        !btnHasAddIcon && (
                            pClass.includes('rounded-full') ||
                            pClass.includes('rounded ') ||
                            pClass.includes('badge') ||
                            pClass.includes('pill') ||
                            (node.parentElement && typeof node.parentElement.closest === 'function' && node.parentElement.closest('[role="option"], [role="menuitem"], [role="listbox"], [role="menu"], [data-base-ui-portal]'))
                        )
                    ) {
                        translated = 'Новинка';
                    } else {
                        translated = 'Создать';
                    }
                }
                if (lowerText === 'stage' && node.parentElement && typeof node.parentElement.closest === 'function' && node.parentElement.closest('[data-agy-layout-option], [data-agy-layout]')) {
                    translated = 'Сцена';
                }
                if (lowerText === 'copy link' && normalized[0] === 'C') {
                    translated = 'Скопировать ссылку';
                }
                if (lowerText === 'plan' && (getFullContext().includes('create a plan') || getFullContext().includes('составил план') || getFullContext().includes('select') || getFullContext().includes('выберите'))) {
                    translated = 'План';
                } else if (lowerText === 'click' && node.parentElement && node.parentElement.tagName === 'KBD') {
                    translated = 'Клик';
                } else if (lowerText === 'conversations' && /(?:^\d+\s+|no\s+|нет\s+|search\s+|поиск\s+|delete\s+|удалить\s+)/i.test(getParentText().trim())) {
                    translated = 'диалогов';
                } else if (lowerText === 'no' && /\s+yet$/i.test(getParentText().trim())) {
                    translated = 'Пока нет';
                } else if (lowerText === 'automations' && /^(?:no|нет|пока нет)\s+/i.test(getParentText().trim())) {
                    translated = 'автоматизаций';
                } else if (lowerText === 'scheduled tasks' && /^(?:no|нет|пока нет)\s+/i.test(getParentText().trim())) {
                    translated = 'запланированных задач';
                }
                if (lowerText === 'resources' && /^(?:add|добавить)\s+/i.test(getParentText().trim())) {
                    translated = 'ресурсы';
                }
                if ((lowerText === 'open' || lowerText === 'открыть') && getParentText().includes('google chrome')) {
                    translated = 'Откройте';
                } else if (lowerText === 'show' && /^(?:show|показать(?:\s+ещё)?)\s+\d+\s+(?:more(?:\.{3}|…)?|\.{3}|…)$/i.test(getParentText().trim())) {
                    translated = 'Показать ещё';
                } else if (lowerText === 'found' || lowerText === 'killed' || lowerText === 'started' || lowerText === 'asked') {
                    const mCtx = getFullContext().match(/(?:^|\s)(\d+)\s*(subagents?|субагент(?:а|ов)?|tasks?|задач[аи]?|results?|результат(?:а|ов)?|questions?|вопрос(?:а|ов)?)\b/i);
                    if (mCtx) {
                        const c = parseInt(mCtx[1], 10);
                        const n = Math.abs(c) % 100;
                        const n1 = n % 10;
                        const isSing = (n <= 10 || n >= 20) && n1 === 1;
                        const isFem = /^(?:task|задач)/i.test(mCtx[2]);
                        if (lowerText === 'found') translated = isSing ? (isFem ? 'Найдена' : 'Найден') : 'Найдено';
                        else if (lowerText === 'killed') translated = isSing ? (isFem ? 'Остановлена' : 'Остановлен') : 'Остановлено';
                        else if (lowerText === 'started') translated = isSing ? (isFem ? 'Запущена' : 'Запущен') : 'Запущено';
                        else if (lowerText === 'asked') translated = isSing ? 'Задан' : 'Задано';
                    }
                } else if (
                    lowerText === 'ran' ||
                    lowerText === 'running' ||
                    lowerText === 'killed task' ||
                    lowerText === 'killing task' ||
                    lowerText === 'checked task' ||
                    lowerText === 'checking task' ||
                    lowerText === 'sent input to task' ||
                    lowerText === 'sending input to task'
                ) {
                    if (hasFollowingStepTarget(node, normalized)) {
                        translated = translated.replace(/:$/, '') + ':';
                    }
                } else if (!STEP_PREFIX_EXACT_RE.test(normalized) && !/^[·•・]/.test(normalized) && getPrecedingStepPrefix(node, normalized)) {
                    translated = lowercaseFirstCyrillic(translated);
                }
                }
            } else {
                const stepPrefixBefore = isRuLang ? getPrecedingStepPrefix(node, normalized) : null;
                translated = matchRegexTranslation(normalized);
                if (isRuLang && !translated && stepPrefixBefore) {
                    const loc = localizeActionTarget(normalized, true);
                    if (loc && loc !== normalized) {
                        translated = loc;
                    }
                }
                if (isRuLang && translated && stepPrefixBefore) {
                    translated = lowercaseFirstCyrillic(translated);
                }
            }
        }
        
        if (isRuLang && !translated) {
            if (/\bin this conversation\b/i.test(normalized) || /files modified by the agent/i.test(normalized)) {
                translated = normalized
                    .replace(/files modified by the agent/gi, 'Файлы, измененные агентом')
                    .replace(/\bin this conversation\b/gi, 'в этом диалоге')
                    .replace(/when not in a project/gi, 'вне проекта');
            } else if (/when not in a project/i.test(normalized)) {
                translated = normalized.replace(/when not in a project/gi, 'вне проекта');
            } else if (lowerText === 'type') {
                const parentText = node.parentElement ? node.parentElement.textContent : '';
                if (/plan/i.test(parentText) || /\//.test(parentText)) {
                    translated = 'Введите';
                }
            } else if (lowerText === 'visit') {
                const parentText = node.parentElement ? node.parentElement.textContent.toLowerCase() : '';
                if (parentText.includes('legal help') || parentText.includes('legal reasons')) {
                    translated = 'Посетите раздел';
                } else if (node.parentElement && (node.parentElement.tagName === 'BUTTON' || (typeof node.parentElement.closest === 'function' && node.parentElement.closest('button, [role="button"]')))) {
                    translated = 'Перейти';
                }
            } else if (lowerText === 'legal help') {
                translated = '«Юридическая помощь»';
            } else if (lowerText.includes('to ask for content changes for legal reasons')) {
                translated = ', чтобы запросить изменение содержания по юридическим причинам.';
            } else if (lowerText === 'thinking') {
                const parentText = node.parentElement ? node.parentElement.textContent.toLowerCase() : '';
                const grandText = node.parentElement && node.parentElement.parentElement ? node.parentElement.parentElement.textContent.toLowerCase() : '';
                if (/\bfor\s+\d+\s*(?:s|sec|m|min|h)\b/i.test(parentText + ' ' + grandText) || /thought|thinking/i.test((node.parentElement && node.parentElement.className) || '')) {
                    translated = 'Размышляет';
                }
            } else if (lowerText === 'thought') {
                translated = 'Размышлял';
            } else if (lowerText === 'edited') {
                translated = 'Изменено';
            } else if (lowerText === 'editing') {
                translated = 'Изменение';
            } else if (lowerText === 'running') {
                const pText = node.parentElement ? normalizeText(node.parentElement.textContent) : '';
                const gpText = (node.parentElement && node.parentElement.parentElement) ? normalizeText(node.parentElement.parentElement.textContent) : '';
                if ((pText.length > 8 && /^running\b/i.test(pText)) || (gpText.length > 8 && /^running\b/i.test(gpText))) {
                    translated = 'Выполняется:';
                } else {
                    translated = 'Выполняется';
                }
            } else if (lowerText === 'the') {
                const pText = node.parentElement ? normalizeText(node.parentElement.textContent).toLowerCase() : '';
                if (pText.includes('android skills')) {
                    translated = 'Команда';
                } else if (pText.includes('google developer knowledge') && pText.includes('connects your coding agent')) {
                    translated = 'Плагин';
                } else if (pText.includes('google-cloud-developer') && pText.includes('equips antigravity')) {
                    translated = 'Плагин';
                } else if (pText.includes('modern-web-guidance') && pText.includes('publish target')) {
                    translated = 'Репозиторий';
                } else if (pText.includes('navigation-drawer')) {
                    translated = 'руководство';
                } else if (pText.includes('context7')) {
                    translated = 'Плагин';
                }
            } else if (lowerText === 'yet' && /^(?:no|нет|пока нет)\s+/i.test(getParentText().trim())) {
                translated = ' ';
            } else if (lowerText === 'guide') {
                const pText = node.parentElement ? normalizeText(node.parentElement.textContent).toLowerCase() : '';
                if (pText.includes('navigation-drawer')) {
                    translated = ' ';
                }
            } else if (lowerText === 'or' && (getFullContext().includes('mcp_config.json') || getFullContext().includes('assets/'))) {
                translated = 'или';
            } else if (lowerText === 'in' && (getFullContext().includes('plugin.json') || getFullContext().includes('mcp_config.json') || getFullContext().includes('bump'))) {
                translated = 'в';
            } else if (lowerText === 'not') {
                const pText = node.parentElement ? normalizeText(node.parentElement.textContent).toLowerCase() : '';
                const gpText = (node.parentElement && node.parentElement.parentElement) ? normalizeText(node.parentElement.parentElement.textContent).toLowerCase() : '';
                if ((pText + ' ' + gpText).includes('science plugin') || (pText + ' ' + gpText).includes('плагина science')) {
                    translated = 'не';
                }
            } else if (lowerText === 'free') {
                const pText = node.parentElement ? normalizeText(node.parentElement.textContent).toLowerCase() : '';
                const gpText = (node.parentElement && node.parentElement.parentElement) ? normalizeText(node.parentElement.parentElement.textContent).toLowerCase() : '';
                if ((pText + ' ' + gpText).includes('data agent kit')) {
                    translated = 'бесплатный';
                }
            } else if (lowerText === 'use') {
                const pText = node.parentElement ? normalizeText(node.parentElement.textContent).toLowerCase() : '';
                const testId = (node.parentElement && node.parentElement.getAttribute && node.parentElement.getAttribute('data-testid')) || '';
                if (testId === 'voice-picker-use' || /^use\s+(?:fola|arlo|cleo|finn|gero|lora|neno|olin|tari)$/i.test(pText)) {
                    translated = 'Использовать';
                } else if (pText.includes('service account') || pText.includes('имперсонацию') || pText.includes('principal access') || pText.includes('политики границ')) {
                    translated = 'Используйте';
                }
            } else if (lowerText === 'checks') {
                const pText = node.parentElement ? normalizeText(node.parentElement.textContent).toLowerCase() : '';
                if (pText.includes('gcloud')) {
                    translated = '';
                }
            } else if (lowerText === 'these skills target the new') {
                translated = 'Эти навыки предназначены для нового ';
            } else if (lowerText === ". they don't generate legacy velo or corvid code.") {
                translated = '. Они не генерируют устаревший код Velo или Corvid.';
            } else if (lowerText === '): lists your sites, calls wix apis on them, and searches the wix docs. the first time a wix tool is used, you sign in to your wix account in the browser; the server shows in') {
                translated = '): выводит список ваших сайтов, вызывает для них API Wix и выполняет поиск по документации Wix. При первом вызове инструмента Wix вы входите в свой аккаунт Wix в браузере; сервер отображается в ';
            } else if (lowerText === 'as') {
                const pText = node.parentElement ? normalizeText(node.parentElement.textContent).toLowerCase() : '';
                if (pText.includes('wix_mcp')) {
                    translated = 'как';
                }
            } else if (lowerText === ': build and review wix cli app extensions, and prepare an app for the wix app market.') {
                translated = ': создание и проверка расширений приложений Wix CLI, а также подготовка приложения для публикации в Wix App Market.';
            } else if (lowerText === ': wix design system component reference.') {
                translated = ': справочник компонентов Wix Design System.';
            } else if (lowerText === ': rest recipes for configuring wix business solutions: stores, bookings, payments, cms, and more.') {
                translated = ': REST-рецепты для настройки бизнес-решений Wix: магазинов, бронирований, платежей, CMS и многого другого.';
            } else if (lowerText === ': build and release a headless site fast on shipped, per-solution code. the kit fetches that code (') {
                translated = ': быстрое создание и публикация headless-сайтов на основе готового проверенного кода для каждого решения. Набор загружает этот код (';
            } else if (lowerText === ') the first time it builds a site.') {
                translated = ') при первой сборке сайта.';
            } else if (lowerText === ': look up an exact wix endpoint, field or schema before writing code.') {
                translated = ': поиск точного эндпоинта, поля или схемы Wix перед написанием кода.';
            } else if (lowerText === ': the index of the plugin: its skills and the wix mcp tools, with what each does.') {
                translated = ': указатель плагина: список его навыков и инструментов Wix MCP с описанием их возможностей.';
            } else if (lowerText === 'a') {
                const pText = node.parentElement ? normalizeText(node.parentElement.textContent).toLowerCase() : '';
                if (pText.includes('wix')) {
                    translated = 'Аккаунт ';
                }
            } else if (lowerText === ", for the wix cli and the skills' helper scripts.") {
                translated = ' — для работы Wix CLI и вспомогательных скриптов навыков.';
            } else if (lowerText === 'build, publish, and manage your' || lowerText === 'сборка, publish, and manage your') {
                translated = 'Создавайте, публикуйте и управляйте вашими сайтами ';
            } else if (lowerText === 'sites and') {
                const pText = node.parentElement ? normalizeText(node.parentElement.textContent).toLowerCase() : '';
                if (pText.includes('wordpress') || pText.includes('jetpack')) {
                    translated = ' и подключёнными через ';
                }
            } else if (lowerText === 'self-hosted wordpress sites directly from google antigravity.') {
                translated = ' автономными (self-hosted) сайтами WordPress напрямую из Google Antigravity.';
            } else if (lowerText === 'ensure mcp access is enabled in your' || lowerText === ': ensure mcp access is enabled in your') {
                translated = (lowerText.startsWith(':') ? ': ' : '') + 'Убедитесь, что доступ MCP включён в ваших ';
            } else if (lowerText === 'for the sites you want to manage. self-hosted wordpress sites can also connect via') {
                translated = ' для сайтов, которыми вы хотите управлять. Автономные сайты WordPress также можно подключить через ';
            } else if (lowerText === 'install the' || lowerText === ': install the') {
                const pText = node.parentElement ? normalizeText(node.parentElement.textContent).toLowerCase() : '';
                if (pText.includes('wordpress') || pText.includes('antigravity')) {
                    translated = (lowerText.startsWith(':') ? ': ' : '') + 'Установите плагин ';
                }
            } else if (lowerText === 'plugin in antigravity. when prompted, sign in with your wordpress.com account via oauth to authorize access.') {
                translated = ' в Antigravity. При появлении запроса войдите в свой аккаунт WordPress.com через OAuth для авторизации доступа.';
            } else if (lowerText === 'invoke a starter prompt or use the bundled skills (' || lowerText === ': invoke a starter prompt or use the bundled skills (') {
                translated = (lowerText.startsWith(':') ? ': ' : '') + 'Запустите стартовый промпт или используйте встроенные навыки (';
            } else if (lowerText === 'note' || lowerText === 'примечание') {
                const gpText = (node.parentElement && node.parentElement.parentElement) ? normalizeText(node.parentElement.parentElement.textContent).toLowerCase() : '';
                if (gpText.includes('google-cloud-recipe-onboarding')) {
                    translated = 'ПРИМЕЧАНИЕ — Основные встроенные навыки:';
                }
            } else if (lowerText === 'if the') {
                const pText = node.parentElement ? normalizeText(node.parentElement.textContent).toLowerCase() : '';
                if (pText.includes('android') && (pText.includes('path') || pText.includes('installer') || pText.includes('установщик'))) {
                    translated = 'Если инструмент';
                }
            } else if (/^(\d+(?:\.\d+)?)\s*(s|sec|secs|m|min|mins|h|hr|hrs|d|day|days)(\s*[>˅^v\u02c5\u2304\u25bc\u25be\u2228\ufe40›»])?$/i.test(normalized)) {
                const gpText = (node.parentElement && node.parentElement.parentElement) ? normalizeText(node.parentElement.parentElement.textContent).toLowerCase() : '';
                const pText = node.parentElement ? normalizeText(node.parentElement.textContent).toLowerCase() : '';
                const ctx = pText + ' ' + gpText;
                if (ctx.includes('timed') || ctx.includes('timing') || ctx.includes('таймер') || ctx.includes('wait for') || ctx.includes('ожидание')) {
                    const mDur = normalized.match(/^(\d+(?:\.\d+)?)\s*(s|sec|secs|m|min|mins|h|hr|hrs|d|day|days)(\s*[>˅^v\u02c5\u2304\u25bc\u25be\u2228\ufe40›»])?$/i);
                    if (mDur) {
                        const unitMap = { s: 'сек', m: 'мин', h: 'ч', d: 'дн' };
                        const u = unitMap[mDur[2].toLowerCase()[0]] || mDur[2];
                        const arr = mDur[3] ? (' ' + mDur[3].trim()) : '';
                        translated = `${mDur[1]} ${u}${arr}`;
                    }
                }
            } else if (lowerText === 'subagents' || lowerText === 'subagent' || lowerText === 'tasks' || lowerText === 'task' || lowerText === 'questions' || lowerText === 'question') {
                const pText = node.parentElement ? normalizeText(node.parentElement.textContent).toLowerCase() : '';
                const mSub = pText.match(/(\d+)\s*(subagents?|tasks?|questions?)/i);
                if (mSub) {
                    const count = parseInt(mSub[1], 10);
                    const kind = mSub[2].toLowerCase();
                    const n = Math.abs(count) % 100;
                    const n1 = n % 10;
                    const isSingular = (n <= 10 || n >= 20) && n1 === 1;
                    const isFew = (n <= 10 || n >= 20) && (n1 > 1 && n1 < 5);
                    if (kind.startsWith('task')) {
                        translated = isSingular ? 'задача' : (isFew ? 'задачи' : 'задач');
                    } else if (kind.startsWith('question')) {
                        translated = isSingular ? 'вопрос' : (isFew ? 'вопроса' : 'вопросов');
                    } else {
                        translated = isSingular ? 'субагент' : (isFew ? 'субагента' : 'субагентов');
                    }
                }
            } else if (/^([a-zA-Z0-9_\-]+)\s+subagent$/i.test(normalized)) {
                const mName = normalized.match(/^([a-zA-Z0-9_\-]+)\s+subagent$/i);
                const ctx = getFullContext();
                if (mName && (ctx.includes('defin') || ctx.includes('kill') || ctx.includes('определ') || ctx.includes('останов'))) {
                    const isGen = ctx.includes('defining') || ctx.includes('killing') || ctx.includes('определение') || ctx.includes('остановка');
                    translated = `${isGen ? 'субагента' : 'субагент'} ${mName[1]}`;
                }
            } else if (lowerText === 'insertion' || lowerText === 'insertions' || lowerText === 'deletion' || lowerText === 'deletions') {
                const pText = node.parentElement ? normalizeText(node.parentElement.textContent) : '';
                const mDiff = pText.match(/(\d+)\s*(?:insertion|deletion)/i);
                if (mDiff && /\([+-]\)/.test(pText)) {
                    const c = parseInt(mDiff[1], 10);
                    translated = lowerText.startsWith('ins')
                        ? pluralizeRu(c, 'вставка', 'вставки', 'вставок')
                        : pluralizeRu(c, 'удаление', 'удаления', 'удалений');
                }
            } else if (lowerText === 's' && node.parentElement) {
                const nextTxt = node.nextSibling ? (node.nextSibling.nodeValue || '') : '';
                const prevTxt = node.previousSibling ? (node.previousSibling.nodeValue || '') : '';
                if (/^\s*\([+-]\)\s*$/.test(nextTxt) && /(?:insertion|deletion|встав(?:к|ок)|удален)/i.test(prevTxt)) {
                    translated = '\u200b';
                }
            } else if (lowerText === 'left' || lowerText === '% left') {
                const pText = node.parentElement ? normalizeText(node.parentElement.textContent) : '';
                const gpText = (node.parentElement && node.parentElement.parentElement) ? normalizeText(node.parentElement.parentElement.textContent) : '';
                if (/\d+%\s*left/i.test(pText) || /\d+%\s*left/i.test(gpText)) {
                    translated = lowerText === '% left' ? '% осталось' : 'осталось';
                }
            } else if ((lowerText === 'show' || lowerText === 'more...' || lowerText === 'more…' || lowerText === 'more') && node.parentElement) {
                const pText = normalizeText(node.parentElement.textContent);
                if (/^(?:show|показать(?:\s+ещё)?)\s+\d+\s+(?:more(?:\.{3}|…)?|\.{3}|…)$/i.test(pText)) {
                    translated = lowerText === 'show' ? 'Показать ещё' : '...';
                }
            } else if (lowerText === 'of') {
                const pText = node.parentElement ? normalizeText(node.parentElement.textContent) : '';
                if (/^(?:(?:card|карточка|step|шаг|page|страница|question|вопрос|turn|ход)\s+)?\d+\s+of\s+\d+$/i.test(pText)) {
                    translated = 'из';
                }
            } else if (lowerText === 'hold') {
                if (/(?:to upload|to add to agent|для загрузки|чтобы добавить)/i.test(getFullContext())) {
                    translated = 'Удерживайте';
                }
            } else if (/^pinned(?:\s+conversations?)?$/i.test(normalized)) {
                const pText = node.parentElement ? normalizeText(node.parentElement.textContent) : '';
                const gpText = (node.parentElement && node.parentElement.parentElement) ? normalizeText(node.parentElement.parentElement.textContent) : '';
                const mPin = (pText + ' ' + gpText).match(/(\d+)\s*pinned/i);
                if (mPin) {
                    const c = parseInt(mPin[1], 10);
                    const adj = pluralizeRu(c, 'закреплённый', 'закреплённых', 'закреплённых');
                    if (/conversation/i.test(normalized)) {
                        const noun = pluralizeRu(c, 'диалог', 'диалога', 'диалогов');
                        translated = `${adj} ${noun}`;
                    } else {
                        translated = adj;
                    }
                } else {
                    translated = 'закреплено';
                }
            } else if (/^over\s+(.+)$/i.test(normalized) && node.parentElement && node.parentElement.id === 'replay-label') {
                const mOver = normalized.match(/^over\s+(.+)$/i);
                if (mOver) {
                    const dur = mOver[1].replace(/(\d+)\s*(s|m|h|d)\b/gi, (_, c, u) => `${c} ${{ s: 'сек', m: 'мин', h: 'ч', d: 'дн.' }[u.toLowerCase()] || u}`);
                    translated = `за ${dur}`;
                }
            } else {
                const stepPrefixFallback = getPrecedingStepPrefix(node, normalized);
                if (stepPrefixFallback) {
                    const loc = localizeActionTarget(normalized, true);
                    if (loc && loc !== normalized) {
                        translated = lowercaseFirstCyrillic(loc);
                    }
                } else if (node.parentElement) {
                    const pCls = typeof node.parentElement.className === 'string' ? node.parentElement.className : '';
                    if (pCls.includes('agy-hover-label') && pCls.includes('font-mono')) {
                        const cmdSum = translateEnglishCommandSummary(normalized, true);
                        if (cmdSum && cmdSum !== normalized) {
                            translated = uppercaseFirstCyrillic(cmdSum);
                        }
                    } else if (pCls.includes('agy-aux-tab-title') || (typeof node.parentElement.closest === 'function' && node.parentElement.closest('[role="tooltip"]'))) {
                        const cmdSum = translateEnglishCommandSummary(normalized, false);
                        if (cmdSum && cmdSum !== normalized) {
                            translated = uppercaseFirstCyrillic(cmdSum);
                        }
                    } else if (lowerText === 'daemon' && (pCls.includes('rounded') || pCls.includes('badge') || pCls.includes('pill') || pCls.includes('text-[10px]') || pCls.includes('text-xs'))) {
                        translated = 'фоновый';
                    }
                }
            }
        }

        
        if (translated) {
            if (shouldIgnore(node)) {
                syncUntranslatedSlotOnParent(node, text);
                return;
            }
            
            const parent = node.parentElement;
            if (parent) {
                if (normalizeText(node.nodeValue) === translated) {
                    if (lastTranslatedNodeValue) lastTranslatedNodeValue.set(node, node.nodeValue);
                    return;
                }
                
                try {
                    const directTextNodes = Array.from(parent.childNodes || []).filter(n => n.nodeType === Node.TEXT_NODE);
                    const nodeIdx = directTextNodes.indexOf(node);
                    let origNodes = null;
                    if (parent.hasAttribute('data-original-nodes')) {
                        try {
                            const parsedOrig = JSON.parse(parent.getAttribute('data-original-nodes'));
                            if (Array.isArray(parsedOrig) && parsedOrig.length === directTextNodes.length && nodeIdx >= 0) {
                                parsedOrig[nodeIdx] = text;
                                origNodes = parsedOrig;
                            }
                        } catch (e) {}
                    }
                    if (!origNodes) {
                        origNodes = directTextNodes.map(n => n.nodeValue);
                        if (nodeIdx >= 0) origNodes[nodeIdx] = text;
                    }
                    parent.setAttribute('data-original-nodes', JSON.stringify(origNodes));
                } catch (e) {}
                parent.setAttribute('data-original-text', text);
                parent.setAttribute('data-translated', 'true');
            }

            if (!recordNodeTranslationWrite(node)) return;

            const match = node.nodeValue.match(/^(\s*)([\s\S]*?)(\s*)$/);
            let finalValue;
            if (match) {
                let leadingSpaces = match[1];
                const trailingSpaces = match[3];
                if ((translated.startsWith(',') || translated.startsWith('.')) && leadingSpaces) {
                    leadingSpaces = '';
                }
                finalValue = leadingSpaces + translated + trailingSpaces;
            } else {
                finalValue = translated;
            }
            node.nodeValue = finalValue;
            if (lastTranslatedNodeValue) lastTranslatedNodeValue.set(node, finalValue);
        } else {
            syncUntranslatedSlotOnParent(node, text);
            if (typeof recordUntranslatedCandidate === 'function') {
                recordUntranslatedCandidate(normalized, node);
            }
        }
    } catch (e) {
        console.error('Error in translateTextNode:', e);
    }
}

function translatePlaceholder(element) {
    try {
        if (isEnglishMode() || isExternalI18nYieldActive()) return;
        if (!element || element.nodeType !== Node.ELEMENT_NODE || !element.getAttribute) return;
        if (element.tagName !== 'INPUT' && element.tagName !== 'TEXTAREA') return;
        const placeholder = element.getAttribute('placeholder');
        if (!placeholder) return;
        if (element.getAttribute('data-translated-placeholder') === 'true' && element.getAttribute('data-agy-tr-placeholder') === placeholder) return;
        if (shouldIgnore(element)) return;
        
        const normalized = normalizeText(placeholder);
        const lowerPlaceholder = normalized.toLowerCase();
        
        let translatedValue = lookupDictValue(getActiveDictionary(), lowerPlaceholder);
        if (!translatedValue) {
            translatedValue = matchRegexTranslation(normalized);
        }
        
        if (translatedValue && translatedValue !== placeholder) {
            element.setAttribute('data-translated-placeholder', 'true');
            element.setAttribute('data-original-placeholder', placeholder);
            element.setAttribute('data-agy-tr-placeholder', translatedValue);
            element.setAttribute('placeholder', translatedValue);
        } else if (element.hasAttribute('data-translated-placeholder')) {
            element.removeAttribute('data-translated-placeholder');
            element.removeAttribute('data-original-placeholder');
            element.removeAttribute('data-agy-tr-placeholder');
        }
    } catch (e) {
        console.error('Error in translatePlaceholder:', e);
    }
}

function translateTitle(element) {
    try {
        if (isEnglishMode() || isExternalI18nYieldActive()) return;
        if (!element || element.nodeType !== Node.ELEMENT_NODE || !element.getAttribute) return;
        const title = element.getAttribute('title');
        const tooltip = element.getAttribute('data-tooltip');
        if ((!title || typeof title !== 'string') && (!tooltip || typeof tooltip !== 'string')) return;
        if (shouldIgnore(element)) return;
        
        if (title && typeof title === 'string') {
            if (!(element.getAttribute('data-translated-title') === 'true' && element.getAttribute('data-agy-tr-title') === title)) {
                const normalized = normalizeText(title);
                const lowerTitle = normalized.toLowerCase();
                
                let translated = null;
                const isRuTitle = isRussianMode();
                if (isRuTitle && typeof element.closest === 'function' && element.closest('[data-testid="browser-subagent-step"]')) {
                    const brStep = translateBrowserStepIntent(normalized);
                    if (brStep && brStep !== normalized) {
                        translated = brStep;
                    }
                }
                if (!translated) {
                    translated = lookupDictValue(getActiveDictionary(), lowerTitle);
                }
                if (!translated) {
                    translated = matchRegexTranslation(normalized);
                    if (isRuTitle && !translated && element.previousElementSibling) {
                        const prevEl = element.previousElementSibling;
                        const prevOrig = (prevEl.getAttribute && prevEl.getAttribute('data-original-text') || '').trim();
                        const prevTxt = (prevEl.textContent || '').trim();
                        if (STEP_PREFIX_EXACT_RE.test(prevOrig) || STEP_PREFIX_EXACT_RE.test(prevTxt)) {
                            const loc = localizeActionTarget(normalized, true);
                            if (loc && loc !== normalized) {
                                translated = lowercaseFirstCyrillic(loc);
                            }
                        }
                    }
                    if (isRuTitle && !translated && typeof element.className === 'string' && element.className.includes('agy-hover-label') && element.className.includes('font-mono')) {
                        const cmdSum = translateEnglishCommandSummary(normalized, true);
                        if (cmdSum && cmdSum !== normalized) {
                            translated = uppercaseFirstCyrillic(cmdSum);
                        }
                    }
                }
                
                if (translated && translated !== title) {
                    element.setAttribute('data-translated-title', 'true');
                    element.setAttribute('data-original-title', title);
                    element.setAttribute('data-agy-tr-title', translated);
                    element.setAttribute('title', translated);
                } else if (element.hasAttribute('data-translated-title')) {
                    element.removeAttribute('data-translated-title');
                    element.removeAttribute('data-original-title');
                    element.removeAttribute('data-agy-tr-title');
                }
            }
        }

        if (tooltip && typeof tooltip === 'string') {
            if (!(element.getAttribute('data-translated-tooltip') === 'true' && element.getAttribute('data-agy-tr-tooltip') === tooltip)) {
                const normalized = normalizeText(tooltip);
                const lowerTooltip = normalized.toLowerCase();
                
                let translated = lookupDictValue(getActiveDictionary(), lowerTooltip);
                if (!translated) {
                    translated = matchRegexTranslation(normalized);
                }
                
                if (translated && translated !== tooltip) {
                    element.setAttribute('data-translated-tooltip', 'true');
                    element.setAttribute('data-original-tooltip', tooltip);
                    element.setAttribute('data-agy-tr-tooltip', translated);
                    element.setAttribute('data-tooltip', translated);
                } else if (element.hasAttribute('data-translated-tooltip')) {
                    element.removeAttribute('data-translated-tooltip');
                    element.removeAttribute('data-original-tooltip');
                    element.removeAttribute('data-agy-tr-tooltip');
                }
            }
        }
    } catch (e) {
        console.error('Error in translateTitle:', e);
    }
}

function translateAriaLabel(element) {
    try {
        if (isEnglishMode() || isExternalI18nYieldActive()) return;
        if (!element || element.nodeType !== Node.ELEMENT_NODE || !element.getAttribute) return;
        const ariaLabel = element.getAttribute('aria-label');
        if (!ariaLabel || typeof ariaLabel !== 'string') return;
        if (element.getAttribute('data-translated-aria') === 'true' && element.getAttribute('data-agy-tr-aria') === ariaLabel) return;
        if (shouldIgnore(element)) return;
        
        const normalized = normalizeText(ariaLabel);
        const lower = normalized.toLowerCase();
        
        let translated = lookupDictValue(getActiveDictionary(), lower);
        if (!translated) {
            translated = matchRegexTranslation(normalized);
        }
        
        if (translated && translated !== ariaLabel) {
            element.setAttribute('data-translated-aria', 'true');
            element.setAttribute('data-original-aria', ariaLabel);
            element.setAttribute('data-agy-tr-aria', translated);
            element.setAttribute('aria-label', translated);
        } else if (element.hasAttribute('data-translated-aria')) {
            element.removeAttribute('data-translated-aria');
            element.removeAttribute('data-original-aria');
            element.removeAttribute('data-agy-tr-aria');
        }
    } catch (e) {
        console.error('Error in translateAriaLabel:', e);
    }
}

function translateElementAttrsInline(el) {
    if (!el || !el.getAttribute) return;
    const tag = el.tagName;
    if ((tag === 'INPUT' || tag === 'TEXTAREA') && el.getAttribute('placeholder')) {
        translatePlaceholder(el);
    }
    if (el.getAttribute('title') || el.getAttribute('data-tooltip')) {
        translateTitle(el);
    }
    if (el.getAttribute('aria-label')) {
        translateAriaLabel(el);
    }
}

function translateTree(root) {
    if (!root || isTranslating || isEnglishMode() || isExternalI18nYieldActive()) return;
    if (root.nodeType === Node.ELEMENT_NODE) {
        if (isHardIgnoredElement(root)) return;
        if (typeof root.closest === 'function' && root.closest(AGY_HARD_IGNORED_CLOSEST_SEL)) return;
    }
    isTranslating = true;
    
    try {
        const canRejectElements = (
            typeof NodeFilter !== 'undefined' &&
            NodeFilter.SHOW_ELEMENT === 1 &&
            NodeFilter.SHOW_TEXT === 4 &&
            NodeFilter.FILTER_REJECT === 2 &&
            NodeFilter.FILTER_SKIP === 3
        );
        let walkerVisited = 0;

        if (typeof document !== 'undefined' && typeof document.createTreeWalker === 'function') {
            if (canRejectElements) {
                if (root.nodeType === Node.ELEMENT_NODE) {
                    translateElementAttrsInline(root);
                }
                const filter = (n) => {
                    if (!n) return 3;
                    if (n.nodeType === Node.ELEMENT_NODE) {
                        if (isHardIgnoredElement(n)) return 2; // FILTER_REJECT: prunes entire subtree in C++
                        translateElementAttrsInline(n);
                        return 3; // FILTER_SKIP: descend into children without returning element from nextNode()
                    }
                    return n.nodeType === Node.TEXT_NODE ? 1 : 3;
                };
                const walker = document.createTreeWalker(root, 5, filter, false);
                let node;
                while ((node = walker.nextNode())) {
                    walkerVisited++;
                    translateTextNode(node);
                }
            } else {
                const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
                let node;
                while ((node = walker.nextNode())) {
                    walkerVisited++;
                    translateTextNode(node);
                }
                if (walkerVisited > 0 && root.nodeType === Node.ELEMENT_NODE) {
                    translateElementAttrsInline(root);
                    if (root.querySelectorAll) {
                        const inputs = root.querySelectorAll('input[placeholder], textarea[placeholder]');
                        inputs.forEach(translatePlaceholder);
                        const attrElements = root.querySelectorAll('[title], [data-tooltip], [aria-label]');
                        attrElements.forEach((el) => {
                            translateTitle(el);
                            translateAriaLabel(el);
                        });
                    }
                }
            }
        }

        // Fallback for mock DOM trees where createTreeWalker is a no-op stub while childNodes are populated
        if (!canRejectElements && walkerVisited === 0 && root.childNodes && root.childNodes.length > 0) {
            const stack = [root];
            while (stack.length > 0) {
                const cur = stack.pop();
                if (!cur) continue;
                if (cur.nodeType === Node.TEXT_NODE) {
                    translateTextNode(cur);
                    continue;
                }
                if (cur.nodeType !== Node.ELEMENT_NODE) continue;
                if (cur !== root && isHardIgnoredElement(cur)) continue;
                translateElementAttrsInline(cur);
                const kids = cur.childNodes;
                if (kids) {
                    for (let k = kids.length - 1; k >= 0; k--) {
                        if (kids[k]) stack.push(kids[k]);
                    }
                }
            }
        }
    } catch (e) {
        console.error('Error in translateTree:', e);
    } finally {
        isTranslating = false;
    }
}


function restoreOriginalTree() {
    isTranslating = true;
    if (typeof WeakMap === 'function') lastTranslatedNodeValue = new WeakMap();
    
    try {
        const elements = document.querySelectorAll('[data-translated="true"]');
        elements.forEach(el => {
            const directTextNodes = Array.from(el.childNodes).filter(n => n.nodeType === Node.TEXT_NODE);
            const origNodesJson = el.getAttribute('data-original-nodes');
            let restoredFromNodes = false;
            if (origNodesJson) {
                try {
                    const origNodes = JSON.parse(origNodesJson);
                    if (Array.isArray(origNodes) && origNodes.length === directTextNodes.length) {
                        directTextNodes.forEach((n, idx) => {
                            n.nodeValue = origNodes[idx];
                        });
                        restoredFromNodes = true;
                    }
                } catch (e) {}
            }
            if (!restoredFromNodes) {
                const originalText = el.getAttribute('data-original-text');
                if (originalText) {
                    const nonWsNodes = directTextNodes.filter(n => /\S/.test(n.nodeValue));
                    if (directTextNodes.length === 2 && directTextNodes[0].nodeValue === directTextNodes[1].nodeValue) {
                        directTextNodes[0].nodeValue = ' ';
                        directTextNodes[1].nodeValue = originalText;
                    } else if (nonWsNodes.length === 1) {
                        nonWsNodes[0].nodeValue = originalText;
                    }
                }
            }
            el.removeAttribute('data-translated');
            el.removeAttribute('data-original-text');
            el.removeAttribute('data-original-nodes');
        });
        
        const inputs = document.querySelectorAll('[data-translated-placeholder="true"]');
        inputs.forEach(el => {
            const originalPlaceholder = el.getAttribute('data-original-placeholder');
            if (originalPlaceholder) {
                el.setAttribute('placeholder', originalPlaceholder);
            }
            el.removeAttribute('data-translated-placeholder');
            el.removeAttribute('data-original-placeholder');
            el.removeAttribute('data-agy-tr-placeholder');
        });

        const titles = document.querySelectorAll('[data-translated-title="true"]');
        titles.forEach(el => {
            const originalTitle = el.getAttribute('data-original-title');
            if (originalTitle) {
                el.setAttribute('title', originalTitle);
            }
            el.removeAttribute('data-translated-title');
            el.removeAttribute('data-original-title');
            el.removeAttribute('data-agy-tr-title');
        });

        const tooltips = document.querySelectorAll('[data-translated-tooltip="true"]');
        tooltips.forEach(el => {
            const originalTooltip = el.getAttribute('data-original-tooltip');
            if (originalTooltip) {
                el.setAttribute('data-tooltip', originalTooltip);
            }
            el.removeAttribute('data-translated-tooltip');
            el.removeAttribute('data-original-tooltip');
            el.removeAttribute('data-agy-tr-tooltip');
        });

        const arias = document.querySelectorAll('[data-translated-aria="true"]');
        arias.forEach(el => {
            const originalAria = el.getAttribute('data-original-aria');
            if (originalAria) {
                el.setAttribute('aria-label', originalAria);
            }
            el.removeAttribute('data-translated-aria');
            el.removeAttribute('data-original-aria');
            el.removeAttribute('data-agy-tr-aria');
        });
    } catch (e) {
        console.error('Error in restoreOriginalTree:', e);
    } finally {
        isTranslating = false;
    }
}

function startObserving() {
    if (translationObserver) return;
    // Clean up any legacy <=v2.1.46 global observer handle and leave it null so old superseded listeners cannot disconnect our private observer
    if (window.__antigravity_active_observer) {
        try { window.__antigravity_active_observer.disconnect(); } catch (e) {}
        window.__antigravity_active_observer = null;
    }

    try {
        let isHandlingMutations = false;
        translationObserver = new MutationObserver((mutations) => {
            if (isHandlingMutations || isEnglishMode()) return;
            isHandlingMutations = true;

            try {
                const addedElementRoots = [];
                const addedElementSet = typeof Set === 'function' ? new Set() : null;
                const pendingTextNodes = [];

                for (let mIdx = 0; mIdx < mutations.length; mIdx++) {
                    const mutation = mutations[mIdx];
                    if (mutation.type === 'attributes') {
                        const target = mutation.target;
                        if (target && target.nodeType === Node.ELEMENT_NODE && target.isConnected !== false) {
                            if (mutation.attributeName === 'placeholder') {
                                translatePlaceholder(target);
                            } else if (mutation.attributeName === 'title' || mutation.attributeName === 'data-tooltip') {
                                translateTitle(target);
                            } else if (mutation.attributeName === 'aria-label') {
                                translateAriaLabel(target);
                            }
                        }
                    } else {
                        const added = mutation.addedNodes;
                        if (added && added.length) {
                            for (let aIdx = 0; aIdx < added.length; aIdx++) {
                                const node = added[aIdx];
                                if (!node || node.isConnected === false) continue;
                                if (node.nodeType === Node.ELEMENT_NODE) {
                                    if (!isHardIgnoredElement(node) && (!addedElementSet || !addedElementSet.has(node))) {
                                        if (addedElementSet) addedElementSet.add(node);
                                        addedElementRoots.push(node);
                                    }
                                } else if (node.nodeType === Node.TEXT_NODE) {
                                    pendingTextNodes.push(node);
                                }
                            }
                        }
                        if (mutation.type === 'characterData' && mutation.target && mutation.target.isConnected !== false) {
                            pendingTextNodes.push(mutation.target);
                        }
                    }
                }

                const hasTranslatedAncestorInBatch = (n) => {
                    if (!addedElementSet || addedElementSet.size === 0) return false;
                    let p = n.parentElement;
                    while (p) {
                        if (addedElementSet.has(p)) return true;
                        p = p.parentElement;
                    }
                    return false;
                };

                for (let rIdx = 0; rIdx < addedElementRoots.length; rIdx++) {
                    const elRoot = addedElementRoots[rIdx];
                    if (!hasTranslatedAncestorInBatch(elRoot)) {
                        translateTree(elRoot);
                    }
                }
                for (let tIdx = 0; tIdx < pendingTextNodes.length; tIdx++) {
                    const tNode = pendingTextNodes[tIdx];
                    if (!hasTranslatedAncestorInBatch(tNode)) {
                        translateTextNode(tNode);
                    }
                }
            } catch (e) {
                console.error('Error in MutationObserver loop:', e);
            } finally {
                // Drain records produced by our own DOM writes without ever disconnecting the observer
                try { if (translationObserver) translationObserver.takeRecords(); } catch (e) {}
                isHandlingMutations = false;
            }
        });

        translationObserver.observe(document.body, {
            childList: true,
            subtree: true,
            characterData: true,
            attributes: true,
            attributeFilter: ['title', 'data-tooltip', 'placeholder', 'aria-label']
        });
    } catch (e) {
        console.error('Error in startObserving:', e);
    }
}

function stopObserving() {
    if (translationObserver) {
        translationObserver.disconnect();
        translationObserver = null;
    }
}
