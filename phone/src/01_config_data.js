// ============================================================================
// 01_config_data.js  -  Settings, colors, map spots, language, player / server data
// ----------------------------------------------------------------------------
// Bloxd.io World Code : Private 3D Smartphone (only the owner can see it)
// No emoji anywhere (UI / chat / comments). Plain symbols only.
// Text: big box digits / letters, optional name tag labels, right HUD, prompts (02_phone_text.js).
// The game shows each player only the nearest 100 Box meshes, so one phone stays below that.
// ============================================================================

var CASINO_PRESENT = false;      // the phone is built on its own (not with the casino)
var PHONE_CONFIG = {
  // ---- Open / close -------------------------------------------------------
  ITEM_NAMES: ["Smartphone"],     // held item whose name or custom name matches opens the phone
  // Item types tried in order by /phone_item (first one the server accepts is used).
  GIVE_ITEM_TYPES: ["Stick", "Paper", "Book"],   // Book opens its own book screen, so it is last
  GIVE_ON_FIRST_JOIN: true,       // give a Smartphone on join, only if none is in the inventory
  INVENTORY_SLOTS: 46,            // slots looked at for the Smartphone
  REGIVE_CHECK_MS: 30000,         // every 30 s: a player without a Smartphone gets one (0 = off)
  DB_ITEM_GIVEN: "phone_item_given",
  SCALE: 1.0,                     // phone size (1 = 0.72 x 1.36 blocks)
  DISTANCE: 0.98,                 // blocks in front of the eyes (each player: Settings > DISTANCE, /phone_dist)
  DISTANCES: [[0.98, "NEAR", "近い"], [0.84, "VERY NEAR", "とても近い"], [1.4, "FAR", "遠い"], [1.15, "MIDDLE", "ふつう"]],      // Settings: one after the other
  NEAR: 0.5,                      // a wall or the floor is in the way: size and distance x this (looks the same)
  EYE_HEIGHT: 1.6,                // used when facing info has no camPos
  Y_OFFSET: -0.04,                // phone center relative to eye height
  AUTO_CLOSE_DIST: 4,             // closes when the player moves this far from where it opened (only when FOLLOW is off)
  // Follow the eyes: the phone stays at the same place relative to the eyes (moves with the body)
  // and comes along when the view leaves it by more than FOLLOW_DEAD_DEG degrees.
  // Inside the dead zone it stays, so every button can still be looked at and clicked.
  FOLLOW: true,                   // /phone_follow on|off
  FOLLOW_DEAD_DEG: 24,            // gaze angle from the phone center that does not move it (/phone_follow 10-60),
                                  // for a phone 1.7 blocks away; a nearer (= bigger) phone gets more, so its edges can be reached
  FOLLOW_CENTER: true,            // it then glides to the middle of the view (false: it is only dragged along at its edge)
  FOLLOW_SMOOTH: 0.45,            // 0-1, share of the gap closed per update (1 = no delay)
  FOLLOW_MS: 50,                  // update interval (ms)
  TURN: "360",                    // "360": the phone always faces the eyes, every angle; "360b": the same with the angle the other way
                                  // round; "90": 4 directions, like before (each player: Settings > TURN, /phone_turn)
  TURN_STEP_DEG: 2.5,             // 360: smallest turn that is sent to the game
  FOLLOW_TURN_MS: 500,            // 90: shortest time between two turns of the phone body

  // ---- Meshes -------------------------------------------------------------
  PRIVATE: true,                  // only the owner sees the phone (/phone_private off to test)
  TOTAL_MESH_LIMIT: 398,          // room limit 400
  MAX_MESHES: 90,                 // per phone, frame + screen together (/phone_max)
  MIN_MESHES: 35,                 // enough for every button; decoration and signs are left out first
  HARD_MESHES: 98,                // with labels: a player sees only the nearest 100 Box meshes
  MAX_LABELS: 20,                 // name tag labels per screen
  LABELS: false,                  // name tag labels for new players (each player: Settings > Text)
  LABEL_K: 0.005,                 // blocks per font px (guess: fit it with /phone_text)
  LABEL_UP: 0.3,                  // blocks from the mesh up to its name tag (guess)
  HUD_COLORS: true,               // colored right HUD
  VIS_REFRESH_PER_TICK: 4,        // meshes per tick that get 'visible for the owner' sent again
  BODY_DEPTH: 1,                  // body thickness x this (/phone_depth)
  MESH_HIDE_DIST: 32,
  MESH_ANCHOR: "bottom",          // confirmed in game: setPosition = bottom center
  COLOR_FORMAT: "rgb255",         // confirmed in game: hex = invisible, rgb01 = black
  SELF_LIGHT: 0.55,               // body: emissive = color * this (sides are dark otherwise)
  // The screen gives its own light: nearly the same colors at noon, in the shade and at night
  SCREEN_SUN: 0.3,                // part of a screen color that depends on the light of the world (1 = like any other block)
  SCREEN_GLOW: 0.85,              // part that always glows
  APP_BACK: 0.34,                 // apps: wallpaper this dark behind the buttons (1 = as bright as on the home screen)
  SCREEN_LIGHT: 0.9,              // wallpaper glows
  HUD_SCREEN_LINES: 22,           // most lines of button text in the HUD
  // Block letters: words on the screen made of BloxdBlock meshes. The game counts "nearest 100" for every
  // block name on its own, so they do not take room from the boxes. Used after the check screen was answered.
  LETTER_MESHES: 240,             // block pieces per phone (about 5 per letter); all of them move with the phone
  LETTER_MESHES_MOST: 330,        // most of them, while the world has room for boxes + pieces (every block name: 96 at most)
  LETTERS_PER_TICK: 70,           // pieces made per tick: a full screen of words comes in 3-4 ticks
  LETTER_MIN: 0.03,               // smaller letters than this (screen units) are only used when there is no shorter word
  LETTER_BIG: 0.095,              // biggest letters on buttons
  LETTER_FILL: 0.7,               // part of the height of a button that its letters fill
  LETTER_BOLD: 0.1,               // strokes are this much thicker on every side (1 = one dot of the letter)
  PHOTO_TILES: 300,               // GALLERY: pieces of real blocks the photo on the phone gets on top of its boxes (0 = boxes only; each player: /photo_tiles)
  DB_TILES: "phone_photo_tiles",
  DB_LETTERS: "phone_letters",    // player data and world data: "off" or place + material, e.g. "b1"
  DB_DIST: "phone_dist2",         // phone_dist: distances of the older version (moved closer once)
  DB_DIST_OLD: "phone_dist",
  DB_LANG_OK: "phone_lang_ok",    // the language was chosen (first start)
  DB_TURN: "phone_turn",

  // ---- Interaction --------------------------------------------------------
  CLICK_COOLDOWN_MS: 280,
  RAY_MAX_DIST: 4,
  LIGHT_MS: 80,                   // the button under the eyes gets a bright edge, looked at this often (0 = off)
  LIGHT_EDGE: 0.012,              // width of the edge (screen units)

  // ---- Camera / Gallery -----------------------------------------------------
  // Real photo (03_camera_real.js): the game's own picture from the place of the photo, full screen
  CAM_REAL_DIST: 90,              // works this near to the place (the game only draws what is near the player)
  CAM_REAL_LOAD: 40,              // farther away than this: more of the world is loaded meanwhile (client option minChunkAddDist)
  CAM_REAL_LOAD_MS: 1600,         // and the screen stays dark so long
  CAM_REAL_MS: 60000,             // longest look from GALLERY
  CAM_REAL_REVIEW_MS: 2600,       // after the shutter
  CAM_REAL_WIDER: 1.12,           // a little more than the finder showed (black bars cover some of it)
  CAM_REAL_LIGHT: true,           // light and shadows are on while it is open (client option lightingOverride)
  CAM_REAL_PEOPLE: 6,             // people / mobs that are remembered with their place and look
  CAM_REAL_MOBS: 3,
  // SAVE in GALLERY (03_photo_file.js)
  CAM_SHOT_MS: 180000,            // SCREENSHOT: longest time without HUD
  SAVE_SIZES: [[480, 320, 48000, 86], [240, 160, 16000, 84]],      // IMAGE FILE, SMALL FILE: width, height, most letters of the text, JPEG quality to start with
  SAVE_RANGE: 90,                 // farthest block
  SAVE_MS_PER_TICK: 24,           // work per tick (of 50 ms) while an image is made
  SAVE_PIXELS_PER_TICK: 1600,
  // Calculated photo: on the phone and wherever the real one can not be shown
  CAM_COLS: 72,                   // CAM_COLS x CAM_ROWS pixels (3456), one ray each
  CAM_ROWS: 48,
  CAM_SMOOTH: true,               // two rays more for pixels on an edge
  CAM_VIGNETTE: 0.16,             // the corners are darker by this much
  CAM_RANGE: 60,                  // farthest block a photo can show
  CAM_PIXELS_PER_TICK: 160,       // in the background: about 30 ticks (1.5 s)
  CAM_PIXELS_WAIT: 300,           // when the player looks at CAPTURING... meanwhile
  CAM_CLOUDS: true,               // clouds in the sky of a photo
  CAM_SHADOW: 22,                 // blocks a shadow can reach (0 = no shadows)
  CAM_READS_PER_TICK: 6000,       // brakes: a tick stops earlier after this many api.getBlock calls
  CAM_MS_PER_TICK: 30,            // or this many ms (the photo then takes a few ticks more)
  CAM_GRAIN: 0.05,                // blocks differ in brightness by this much (0 = flat areas)
  CAM_PHONE_SIZE: 1.2,            // the phone looks this much bigger while the camera is open (at DISTANCE 1.15): bigger finder, wider photo
  CAM_PALETTE: 64,                // colors per saved photo (at most 64)
  CAM_MAX_PHOTOS: 8,              // photos kept per player
  CAM_TEXT_MERGE: 20,             // neighbors in the text photo that differ less share one color (0 = exact)
  CAM_TEXT_FIT: 8,                // text photo in the HUD: number in PHOTO_FITS, 8 = none (each player: /photo_text). The lines of
                                  // the HUD are 1.6 letters high, so rows of small blocks have dark gaps between them
  CAM_SELFIE_NEAR: 5,             // players this near always count as subjects of a selfie
  // ZOOM magnifies the view: "fov" = client option gameCamera (field of view), "zoom" = api.setCameraZoom,
  // "off" = the view stays, the frame gets smaller. "auto" = "fov" when the game says its normal
  // zoom level (client option playerZoom) is 0, because setCameraZoom then moves the camera back.
  CAM_LENS: "auto",               // each player: /cam_lens
  CAM_ZOOM_BASE: null,            // normal value for api.setCameraZoom; null = playerZoom of the game, or 1
  CAM_FOV: 75,                    // normal field of view (degrees), only for the size of the phone in the "fov" lens
  CAM_SOUND_SHUTTER: "cameraShutter",
  CAM_SOUND_COUNT: "beep",
  CAM_SOUND_FOCUS: "uiClick",

  // ---- Data -----------------------------------------------------------------
  DB_PHOTO: "phone_photo_",       // + 0 ... 7: one photo each (03_camera_engine.js)
  DB_PHOTOS: "phone_photos_hd",   // JSON list of photos of older versions
  DB_PHOTO_FIT: "phone_photo_fit4",
  DB_PHOTO_REAL: "phone_photo_real",
  DB_CAM_SET: "phone_cam_set",    // filter, timer, flash, grid
  DB_CAM_VIEW: "phone_cam_view",  // "fov" / "zoom" / "real" while the view is changed (put back on the next join / code change)
  DB_CAM_LENS: "phone_cam_lens",
  DB_APPS_VER: "phone_apps_ver",
  DB_COINS: "casino_coins",
  DB_CHIPS: "casino_chips",
  DB_BANK: "phone_bank",
  DB_APPS: "phone_apps",
  DB_THEME: "phone_theme",        // wallpaper color
  DB_FRAME: "phone_frame",        // frame color id
  DB_SOUND: "phone_sound",
  DB_STATS: "phone_stats",
  DB_STOCKS: "phone_stocks",
  DB_MAIL: "phone_mail",
  DB_LANG: "casino_lang",
  DEFAULT_LANG: "jp",             // new players see Japanese (/lang en)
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
  BOARD_PRESETS: [["Hello everyone!", "みなさん、こんにちは!", "HELLO", "コンニチハ"], ["Anyone up for the casino?", "誰かカジノ行かない?", "CASINO", "カジノ イク?"],
                  ["Looking for a team", "チームメンバー募集中", "TEAM", "チーム ボシュウ"], ["GG - thanks!", "GG! ありがとう!", "GG", "アリガトウ"]],   // English, Japanese, short words for the buttons
  SOUND_CLICK: "uiClick",         // every button (Settings: sound ON / OFF)
  SOUND_NOTIFY: "pop",            // api.playSound name for notifications (wrong name: nothing plays)
  SHOW_HUD_WHEN_CLOSED: true
};

// Map spots: world positions. letter = mark on the HUD radar.
var MAP_SPOTS = [
  { id: "lobby",  name: "Lobby",  jp: "ロビー", letter: "L", pos: [0, 6, 0],     color: "#f0f0f0" },
  { id: "casino", name: "Casino", jp: "カジノ", letter: "C", pos: [40, 6, 0],    color: "#e8b923" },
  { id: "bank",   name: "Bank",   jp: "銀行",   letter: "B", pos: [0, 6, 40],    color: "#30c060" },
  { id: "shop",   name: "Shop",   jp: "ショップ", letter: "S", pos: [-40, 6, 30], color: "#f07a20" },
  { id: "plaza",  name: "Plaza",  jp: "広場",   letter: "Q", pos: [-40, 6, -30], color: "#3a8af0" }
];

var PCOL = {
  NOTCH: "#050506", HOME_BAR: "#e8e8ec", CLOSE: "#e03838",
  PANEL: "#1c2230", GREEN: "#26b45a", ORANGE: "#f08a24", BLUE: "#2a6ae0", RED: "#d83a3a",
  GOLD: "#e8b923", GREY: "#6a707c", WHITE: "#f0f0f0", PURPLE: "#8a44d8", CYAN: "#22c4d8", DARK: "#161a22"
};
// Wallpapers (Settings app)
var THEMES = [
  { name: "Ocean", jp: "オーシャン", color: "#1e5fb4" }, { name: "Night", jp: "ナイト", color: "#202850" },
  { name: "Forest", jp: "フォレスト", color: "#1f7a46" }, { name: "Sunset", jp: "サンセット", color: "#c8502a" },
  { name: "Berry", jp: "ベリー", color: "#7a2a8a" }, { name: "Gold", jp: "ゴールド", color: "#a8801a" }
];
// Frame colors (Settings app): metal = frame, edge = side buttons, glow = emissive strength
var FRAMES = [
  { id: "black", name: "Black", jp: "ブラック", metal: "#2a2b30", edge: "#5a5c66", glow: 0.35 },
  { id: "white", name: "White", jp: "ホワイト", metal: "#e6e6ea", edge: "#b8bac2", glow: 0.45 },
  { id: "gold", name: "Gold", jp: "ゴールド", metal: "#c9a046", edge: "#f0d890", glow: 0.55 },
  { id: "silver", name: "Silver", jp: "シルバー", metal: "#a8acb4", edge: "#e0e2e8", glow: 0.5 },
  { id: "neon", name: "Neon Blue", jp: "ネオンブルー", metal: "#1aa0ff", edge: "#90e0ff", glow: 1.0 },
  { id: "pink", name: "Neon Pink", jp: "ネオンピンク", metal: "#ff3ca8", edge: "#ffb0dc", glow: 1.0 }
];
function frameDef(id) { for (var i = 0; i < FRAMES.length; i++) if (FRAMES[i].id === id) return FRAMES[i]; return FRAMES[0]; }
function themeDef(color) { for (var i = 0; i < THEMES.length; i++) if (THEMES[i].color === color) return THEMES[i]; return THEMES[0]; }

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

// ---- Language -----------------------------------------------------------------
// tl(pid, english, japanese): the text in the player's language.
function isJP(pid) { return PHONE_HOOKS.getLang(pid) === "jp"; }
// TL_LOG: while a screen is drawn, the pairs that were used (block letters show the English words)
var TL_LOG = null;
function tl(pid, en, jp) { if (!isJP(pid)) return en; tlPair(en, jp); return jp; }
function tlPair(en, jp) { if (TL_LOG && jp && jp !== en && TL_LOG.length < 400) TL_LOG.push([String(jp), String(en)]); }
function coinWord(pid) { return tl(pid, " Coins", "コイン"); }
function spotName(pid, s) { return s.jp ? tl(pid, s.name, s.jp) : s.name; }
function pmsg(pid, text, color) { psafe(function () { api.sendMessage(pid, text, { color: color || "#9fd8ff" }); }, null); }
function pname(pid) { return psafe(function () { return api.getEntityName(pid); }, "Player") || "Player"; }
function onlineIds() { return psafe(function () { return api.getPlayerIds(); }, []) || []; }
// notification sound (Settings: sound ON / OFF)
function pSound(pid, kind) {
  if (!PD(pid).sound) return;
  psafe(function () { api.playSound(pid, PHONE_CONFIG.SOUND_NOTIFY, kind === "big" ? 0.8 : 0.5, kind === "big" ? 1.3 : 1); }, null);
}

// ---- Player data -----------------------------------------------------------
var PPD = {};

function dbGetP(pid, k) { return psafe(function () { return api.getPlayerDbValue(pid, k); }, null); }
function dbSetP(pid, k, v) { psafe(function () { api.setPlayerDbValue(pid, k, v); }, null); }
function dbGetJSON(pid, k, def) {
  var raw = dbGetP(pid, k);
  if (raw && typeof raw === "object") return raw;
  if (typeof raw !== "string") return def;
  var v = null;
  try { v = JSON.parse(raw); } catch (e) { v = null; }
  return v === null || v === undefined ? def : v;
}

var APPS_VER = 1;                // 1 = Camera and Gallery
function defaultApps() {
  var out = [];
  for (var i = 0; i < APP_ORDER.length; i++) if (APP_REGISTRY[APP_ORDER[i]].defaultInstalled) out.push(APP_ORDER[i]);
  return out;
}

function loadPhoneData(pid) {
  var coins = dbGetP(pid, PHONE_CONFIG.DB_COINS);
  var chips = dbGetP(pid, PHONE_CONFIG.DB_CHIPS);
  var bank = dbGetP(pid, PHONE_CONFIG.DB_BANK);
  var apps = dbGetJSON(pid, PHONE_CONFIG.DB_APPS, null);
  var theme = dbGetP(pid, PHONE_CONFIG.DB_THEME);
  var lang = dbGetP(pid, PHONE_CONFIG.DB_LANG);
  var sound = dbGetP(pid, PHONE_CONFIG.DB_SOUND);
  var fresh = !apps || apps.length === undefined, appsVer = dbGetP(pid, PHONE_CONFIG.DB_APPS_VER) || 0;
  if (fresh) apps = defaultApps();
  for (var i = 0; i < APP_ORDER.length; i++) {            // core apps can never be missing
    var a = APP_REGISTRY[APP_ORDER[i]];
    // since: default apps that came later are added once to phones that already have a list
    if ((a.core || (!fresh && a.defaultInstalled && a.since > appsVer)) && apps.indexOf(a.id) < 0) apps.push(a.id);
  }
  var isNew = typeof coins !== "number";
  PPD[pid] = {
    _coins: isNew ? PHONE_CONFIG.START_COINS : coins,
    chips: typeof chips === "number" ? chips : 0,
    bank: typeof bank === "number" ? bank : 0,
    apps: apps,
    theme: typeof theme === "string" ? theme : THEMES[0].color,
    frame: frameDef(dbGetP(pid, PHONE_CONFIG.DB_FRAME)).id,
    sound: sound !== false,
    lang: (lang === "en" || lang === "jp") ? lang : PHONE_CONFIG.DEFAULT_LANG,
    stats: dbGetJSON(pid, PHONE_CONFIG.DB_STATS, {}),
    stocks: dbGetJSON(pid, PHONE_CONFIG.DB_STOCKS, {}),
    mail: dbGetJSON(pid, PHONE_CONFIG.DB_MAIL, []),
    pid: pid, dirty: isNew, hudDirty: true, lastClick: 0
  };
  // d.coins always goes through PHONE_HOOKS (another script can own the wallet)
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
  dbSetP(pid, PHONE_CONFIG.DB_APPS_VER, APPS_VER);
  dbSetP(pid, PHONE_CONFIG.DB_THEME, d.theme);
  dbSetP(pid, PHONE_CONFIG.DB_FRAME, d.frame);
  dbSetP(pid, PHONE_CONFIG.DB_SOUND, !!d.sound);
  dbSetP(pid, PHONE_CONFIG.DB_STATS, JSON.stringify(d.stats));
  dbSetP(pid, PHONE_CONFIG.DB_STOCKS, JSON.stringify(d.stocks));
  dbSetP(pid, PHONE_CONFIG.DB_MAIL, JSON.stringify(d.mail));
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

// ---- Statistics (STATS app) -------------------------------------------------------
// earned: Coins won / gained   plays / wins: casino games   maxWin   spent: purchases
function statAdd(pid, key, v) { var s = PD(pid).stats; s[key] = (s[key] || 0) + v; markDirty(pid); }
function statMax(pid, key, v) { var s = PD(pid).stats; if (!(s[key] >= v)) { s[key] = v; markDirty(pid); } }
// one casino game ended: bet taken, payout given (0 = lost)
function statGame(pid, bet, payout) {
  statAdd(pid, "plays", 1);
  if (payout > bet) { statAdd(pid, "wins", 1); statMax(pid, "maxWin", payout - bet); }
  if (payout > 0) statAdd(pid, "earned", payout);
  statAdd(pid, "bet", bet);
}

// ---- Server-wide data (memory; resets when the world code restarts) ---------
var SERVER_DATA = {
  jackpot: PHONE_CONFIG.JACKPOT_START,
  board: []            // [{ author, text, time }]  newest first
};

// Hooks so other scripts can plug in their own values
var PHONE_HOOKS = {
  ownsCoins: true,
  getLang: function (pid) { return PPD[pid] ? PPD[pid].lang : PHONE_CONFIG.DEFAULT_LANG; },
  setLang: function (pid, l) { PD(pid).lang = l; markDirty(pid); },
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
