// ============================================================================
// 01_config_data.js  -  Settings, colors, map spots, player / server data
// ----------------------------------------------------------------------------
// Bloxd.io World Code : Private 3D Smartphone (only the owner can see it)
// No emoji anywhere (UI / chat / comments). Plain symbols only.
// ============================================================================

var CASINO_PRESENT = false;      // the phone is built on its own (not with the casino)
var PHONE_CONFIG = {
  // ---- Open / close -------------------------------------------------------
  ITEM_NAMES: ["Smartphone"],     // held item whose name or custom name matches opens the phone
  // Item types tried in order by /phone_item (first one the server accepts is used).
  // The item gets the custom name "Smartphone".
  GIVE_ITEM_TYPES: ["Stick", "Paper", "Book"],   // Book opens its own book screen, so it is last
  GIVE_ON_FIRST_JOIN: true,       // give a Smartphone on join, only if none is in the inventory
  INVENTORY_SLOTS: 46,            // slots looked at for the Smartphone
  REGIVE_CHECK_MS: 30000,         // every 30 s: a player without a Smartphone gets one (0 = off)
  DB_ITEM_GIVEN: "phone_item_given",
  SCALE: 0.45,                    // phone size (1 = 0.72 x 1.36 blocks)
  DISTANCE: 0.9,                  // blocks in front of the eyes (/phone_dist). Too close: parts not drawn from the front
  EYE_HEIGHT: 1.6,                // used when facing info has no camPos
  Y_OFFSET: -0.12,                 // phone center relative to eye height
  AUTO_CLOSE_DIST: 4,             // closes when the player moves this far from where it opened

  // ---- Meshes -------------------------------------------------------------
  PRIVATE: false,                 // true = only the owner sees the phone (/phone_private on). Off: parts went missing in game
  TOTAL_MESH_LIMIT: 398,          // room limit 400 (casino + phones together)
  // Text labels: every button / labeled block also gets a name tag (text above it),
  // visible only to the owner. Turn off with /phone_text off if Bloxd shows none.
  BOX_TEXT: true,                 // text made of small boxes (3x5 pixel font)
  HUD_SCREEN_TEXT: true,          // all screen text (buttons "> ", info) also in the right HUD (no meshes)
  HUD_SCREEN_LINES: 16,           // most lines of screen text in the HUD
  // Old size (pixel 0.014, depth 0.004, 0.003 in front) was not shown in game at all:
  // bigger, thicker and farther in front of the button. Test sizes with /phone_texttest.
  TEXT_PIXEL: 0.022,              // one text pixel (local units)
  TEXT_PIXEL_MIN: 0.014,          // smaller than this: the text is cut short instead
  TEXT_DEPTH: 0.014,              // text box thickness (local units, /phone_textsize)
  TEXT_LIFT: 0.01,                // gap between the button front and the text
  TEXT_PER_TICK: 2,               // labels drawn per tick (spreads mesh creation)
  VIS_REFRESH_PER_TICK: 8,        // meshes per tick that get 'visible for the owner' sent again
  TEXT_RESERVE: 3,                // keep this many meshes free when drawing text
  TEXT_LABELS: false,              // text on buttons / info blocks (Settings app can turn off)
  // Bloxd draws a name tag this far ABOVE its mesh. Each label gets a tiny hidden
  // anchor mesh placed this much lower, so the text lands on the button itself.
  // Adjust in the Settings app (Label height) or with /phone_label <value>.
  LABEL_OFFSET_Y: 0.45,
  ICON_PICTURE_PARTS: 1,          // picture parts drawn on each home icon (labels need the room)
  TITLE_LABEL: false,              // one text line above the phone: current app name
  LABEL_MAX_CHARS: 10,
  LABEL_FONT_SIZE: "7px",
  BODY_DEPTH: 1,                  // body thickness x this (/phone_depth)
  MAX_MESHES: 100,                 // 70 = no text room. 100 tested in game: parts shown (/phone_max 70 if parts go missing)
  // per phone (7 OS parts + icons with pictures / app parts)
  MESH_HIDE_DIST: 32,
  MESH_ANCHOR: "bottom",          // confirmed in game: setPosition = bottom center
  COLOR_FORMAT: "rgb255",         // confirmed in game: hex = invisible, rgb01 = black
  SELF_LIGHT: 0.55,               // emissive = color * this (sides are dark otherwise)
  SCREEN_LIGHT: 0.9,              // wallpaper glows brighter

  // ---- Interaction --------------------------------------------------------
  CLICK_COOLDOWN_MS: 280,
  RAY_MAX_DIST: 4,

  // ---- Data (shared keys with the casino code so both can be combined) ----
  DB_COINS: "casino_coins",
  DB_CHIPS: "casino_chips",
  DB_BANK: "phone_bank",
  DB_APPS: "phone_apps",
  DB_THEME: "phone_theme",
  DB_LANG: "casino_lang",         // shared with the casino
  START_COINS: 1000,
  DB_FLUSH_MS: 1000,

  // ---- Apps ---------------------------------------------------------------
  ALLOW_WARP: true,
  JACKPOT_START: 10000,
  JACKPOT_GROW_PER_MIN: 25,
  VIP_RANKS: [                    // total assets (coins + bank + chips) -> rank
    { min: 0, name: "MEMBER" }, { min: 5000, name: "BRONZE" }, { min: 20000, name: "SILVER" },
    { min: 50000, name: "GOLD" }, { min: 200000, name: "PLATINUM" }
  ],
  BOARD_MAX_POSTS: 50,
  BOARD_POST_COOLDOWN_MS: 5000,
  BOARD_PRESETS: ["Hello everyone!", "Anyone up for the casino?", "Looking for a team", "GG - thanks!"],
  SHOW_HUD_WHEN_CLOSED: true
};

// Map spots: world positions. Map app shows them on a 3D mini map and can warp there.
var MAP_SPOTS = [
  { id: "lobby",  name: "Lobby",  pos: [0, 6, 0],     color: "#f0f0f0" },
  { id: "casino", name: "Casino", pos: [40, 6, 0],    color: "#e8b923" },
  { id: "bank",   name: "Bank",   pos: [0, 6, 40],    color: "#30c060" },
  { id: "plaza",  name: "Plaza",  pos: [-40, 6, -30], color: "#3a8af0" }
];

var PCOL = {
  BEZEL: "#101012", NOTCH: "#050505", HOME_BAR: "#d8d8d8", CLOSE: "#d83030",
  PANEL: "#1c2230", GREEN: "#26b45a", ORANGE: "#f08a24", BLUE: "#2a6ae0", RED: "#d83a3a",
  GOLD: "#e8b923", GREY: "#8a8f98", WHITE: "#f0f0f0", PURPLE: "#8a44d8", CYAN: "#22c4d8"
};
var THEMES = [
  { name: "Ocean",  color: "#1e5fb4" }, { name: "Night",  color: "#202850" },
  { name: "Forest", color: "#1f7a46" }, { name: "Sunset", color: "#c8502a" },
  { name: "Berry",  color: "#7a2a8a" }, { name: "Gold",   color: "#a8801a" }
];

// ---- Safe call (errors are kept for /phone_errors) ---------------------------
var PHONE_ERRORS = [];
function psafe(fn, fallback) {
  try { return fn(); } catch (e) {
    PHONE_ERRORS.push(String(e && e.message || e));
    if (PHONE_ERRORS.length > 10) PHONE_ERRORS.shift();
    if (typeof PHONE_DEBUG === "function") PHONE_DEBUG(e);
    return fallback;
  }
}

function pfmt(n) {
  n = Math.floor(n);
  var s = String(Math.abs(n)), out = "";
  while (s.length > 3) { out = "," + s.slice(-3) + out; s = s.slice(0, -3); }
  return (n < 0 ? "-" : "") + s + out;
}
function pmsg(pid, text, color) { text = ptr(pid, text); psafe(function () { api.sendMessage(pid, text, { color: color || "#9fd8ff" }); }, null); }

// ---- Japanese translation (phrase table, English is the source) --------------
var PHONE_JP = {
  "Type /phone (or hold a Smartphone and right click) to open your phone.": "/phone (またはスマホを持って右クリック) で開きます。",
  "Type your post in chat now (it will not be sent to chat).": "今チャットに入力した内容が投稿されます (チャットには流れません)。",
  "installed. It is now on your home screen.": "をインストールしました。ホーム画面に追加されました。",
  "[ ONLINE CASINO (COMING SOON) ]": "[ オンラインカジノ (準備中) ]", "[ CASINO WARP ]": "[ カジノへワープ ]",
  "DEPOSIT (wallet -> bank)": "預ける", "WITHDRAW (bank -> wallet)": "引き出す", "SEND (bank -> player's bank)": "送金 (銀行 -> 相手の銀行)",
  "WRITE (type your post in chat)": "書く (チャット入力)", "SHOW: MANAGE (remove apps)": "表示: 管理", "SHOW: STORE": "表示: ストア",
  "Not enough Coins in your wallet.": "財布のコインが足りません。", "Not enough money in the bank.": "銀行の残高が足りません。",
  "Red dot = you. Top = North": "赤い点 = 自分 / 上 = 北", "[ Type your post in chat ]": "[ チャットに入力してください ]",
  "Installed apps (removable)": "インストール済み (削除可)", "Please wait a few seconds.": "数秒待ってください。",
  "Write cancelled.": "書き込みを取り消しました。", "Nobody else is online.": "他に誰もオンラインではありません。",
  "click = next player": "クリックで次の人", "click = change": "クリックで変更", "click to switch": "クリックで切替",
  "All apps installed": "全てインストール済み", "Available apps": "入手できるアプリ", "No posts yet.": "まだ投稿はありません。",
  "Choose a wallpaper": "壁紙を選択", "ONLINE CASINO": "オンラインカジノ", "COMING SOON": "準備中", "nobody online": "オンラインの人なし",
  "Download in progress...": "ダウンロード中...", "/phone to open": "/phone で開く", "Language": "言語",
  "PREV PAGE": "前へ", "NEXT PAGE": "次へ", "REFRESH": "更新", "STATISTICS": "統計", "Statistics": "統計",
  "CLOSE [X]": "閉じる", "WALLPAPER: ": "壁紙: ", "Downloading ": "ダウンロード中 ", "Deposited ": "預けました ",
  "Withdrew ": "引き出しました ", "Warping to ": "ワープ中: ", "Posted.": "投稿しました。", "closed": "閉じました",
  "AMOUNT: ": "金額: ", "MODE: ": "モード: ", "POST: ": "投稿: ", "TO: ": "送り先: ", "SEND ": "送金 ", "GET ": "入手 ",
  "REMOVE ": "削除 ", "(empty)": "(空き)", "Page ": "ページ ", "Calculator": "電卓", "Wallet": "財布", "Coins": "コイン",
  "Chips": "チップ", "JACKPOT": "ジャックポット", "Casino": "カジノ", "Board": "掲示板", "Store": "ストア", "Theme": "テーマ",
  "Total": "合計", "Current": "現在", "BACK": "戻る", "HOME": "ホーム", "Home": "ホーム", "Screen": "画面", "Apps": "アプリ", "Bank": "銀行",
  "Map": "マップ", "CHIPS": "チップ", "COINS": "コイン", "Not enough Chips.": "チップが足りません。", "Not enough Coins.": "コインが足りません。", "Coins -> Chips: ": "コイン -> チップ: ", "Chips -> Coins: ": "チップ -> コイン: ", "ZOOM ": "ズーム ", "Zoom": "ズーム", "Settings": "設定", "Text labels": "文字ラベル", "Text labels: ": "文字ラベル: ", "Label height": "文字の高さ", "Label UP": "文字を上へ", "Label DOWN": "文字を下へ", "Mode": "モード", "FREE": "無料", "blocks": "ブロック", "You": "自分"
};
var PHONE_JP_KEYS = Object.keys(PHONE_JP).sort(function (a, b) { return b.length - a.length; });
function isLetter(c) { return !!c && /[A-Za-z]/.test(c); }
function ptr(pid, text) {
  if (typeof text !== "string" || PHONE_HOOKS.getLang(pid) !== "jp") return text;
  var s = text;
  for (var i = 0; i < PHONE_JP_KEYS.length; i++) {
    var k = PHONE_JP_KEYS[i], from = 0, at;
    while ((at = s.indexOf(k, from)) >= 0) {
      // whole words only (so "Map" does not change "Maple")
      if ((isLetter(k[0]) && isLetter(s[at - 1])) || (isLetter(k[k.length - 1]) && isLetter(s[at + k.length]))) { from = at + 1; continue; }
      s = s.slice(0, at) + PHONE_JP[k] + s.slice(at + k.length);
      from = at + PHONE_JP[k].length;
    }
  }
  return s;
}
function pname(pid) { return psafe(function () { return api.getEntityName(pid); }, "Player") || "Player"; }
function onlineIds() { return psafe(function () { return api.getPlayerIds(); }, []) || []; }

// ---- Player data -----------------------------------------------------------
// PPD[pid] = { coins, chips, bank, apps: [...], theme, dirty, lastClick, hudDirty }
var PPD = {};

function dbGetP(pid, k) { return psafe(function () { return api.getPlayerDbValue(pid, k); }, null); }
function dbSetP(pid, k, v) { psafe(function () { api.setPlayerDbValue(pid, k, v); }, null); }

function defaultApps() {
  var out = [];
  for (var i = 0; i < APP_ORDER.length; i++) if (APP_REGISTRY[APP_ORDER[i]].defaultInstalled) out.push(APP_ORDER[i]);
  return out;
}

function loadPhoneData(pid) {
  var coins = dbGetP(pid, PHONE_CONFIG.DB_COINS);
  var chips = dbGetP(pid, PHONE_CONFIG.DB_CHIPS);
  var bank = dbGetP(pid, PHONE_CONFIG.DB_BANK);
  var appsRaw = dbGetP(pid, PHONE_CONFIG.DB_APPS);
  var theme = dbGetP(pid, PHONE_CONFIG.DB_THEME);
  var lang = dbGetP(pid, PHONE_CONFIG.DB_LANG);
  var apps = null;
  if (typeof appsRaw === "string") apps = psafe(function () { return JSON.parse(appsRaw); }, null);
  else if (appsRaw && appsRaw.length !== undefined) apps = appsRaw;
  if (!apps) apps = defaultApps();
  // core apps can never be missing
  for (var i = 0; i < APP_ORDER.length; i++) {
    var a = APP_REGISTRY[APP_ORDER[i]];
    if (a.core && apps.indexOf(a.id) < 0) apps.push(a.id);
  }
  var isNew = typeof coins !== "number";
  PPD[pid] = {
    _coins: isNew ? PHONE_CONFIG.START_COINS : coins,
    chips: typeof chips === "number" ? chips : 0,
    bank: typeof bank === "number" ? bank : 0,
    apps: apps,
    theme: typeof theme === "string" ? theme : THEMES[0].color,
    lang: lang === "jp" ? "jp" : "en",
    pid: pid, dirty: isNew, hudDirty: true, lastClick: 0
  };
  // d.coins always goes through PHONE_HOOKS (the casino can own the wallet)
  Object.defineProperty(PPD[pid], "coins", {
    get: function () { return PHONE_HOOKS.getCoins(pid); },
    set: function (v) { PHONE_HOOKS.setCoins(pid, v); }
  });
  return PPD[pid];
}
function PD(pid) { return PPD[pid] || loadPhoneData(pid); }

function savePhoneData(pid) {
  var d = PPD[pid];
  if (!d) return;
  if (PHONE_HOOKS.ownsCoins) dbSetP(pid, PHONE_CONFIG.DB_COINS, Math.floor(d._coins));
  dbSetP(pid, PHONE_CONFIG.DB_BANK, Math.floor(d.bank));
  dbSetP(pid, PHONE_CONFIG.DB_APPS, JSON.stringify(d.apps));
  dbSetP(pid, PHONE_CONFIG.DB_THEME, d.theme);
  if (PHONE_HOOKS.ownsCoins) dbSetP(pid, PHONE_CONFIG.DB_LANG, d.lang);
  d.dirty = false;
}
function markDirty(pid) { var d = PPD[pid]; if (d) { d.dirty = true; d.hudDirty = true; } }

var _phoneDbFlush = 0;
function flushPhoneData(now) {
  if (now - _phoneDbFlush < PHONE_CONFIG.DB_FLUSH_MS) return;
  _phoneDbFlush = now;
  for (var k in PPD) if (PPD[k].dirty) savePhoneData(PPD[k].pid);
}

// ---- Server-wide data (memory; resets when the world code restarts) ---------
var SERVER_DATA = {
  jackpot: PHONE_CONFIG.JACKPOT_START,
  board: []            // [{ author, text, time }]  newest first
};

// Hooks so other scripts (casino, RPG) can plug in their own values
var PHONE_HOOKS = {
  ownsCoins: true,
  getLang: function (pid) { return PPD[pid] ? PPD[pid].lang : "en"; },
  setLang: function (pid, l) { PD(pid).lang = l; markDirty(pid); },       // false when another script (casino) saves the wallet
  getCoins: function (pid) { return PPD[pid] ? PPD[pid]._coins : 0; },
  setCoins: function (pid, v) { if (PPD[pid]) { PPD[pid]._coins = v; markDirty(pid); } },
  getJackpot: function () { return SERVER_DATA.jackpot; },
  getChips: function (pid) { var c = dbGetP(pid, PHONE_CONFIG.DB_CHIPS); return typeof c === "number" ? c : PD(pid).chips; },
  setChips: function (pid, v) { PD(pid).chips = Math.floor(v); dbSetP(pid, PHONE_CONFIG.DB_CHIPS, Math.floor(v)); markDirty(pid); }
};

function vipRank(pid) {
  var d = PD(pid);
  var total = d.coins + d.bank + PHONE_HOOKS.getChips(pid);
  var r = PHONE_CONFIG.VIP_RANKS[0].name;
  for (var i = 0; i < PHONE_CONFIG.VIP_RANKS.length; i++) if (total >= PHONE_CONFIG.VIP_RANKS[i].min) r = PHONE_CONFIG.VIP_RANKS[i].name;
  return r;
}
