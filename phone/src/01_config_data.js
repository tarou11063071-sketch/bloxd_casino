// ============================================================================
// 01_config_data.js  -  Settings, colors, map spots, player / server data
// ----------------------------------------------------------------------------
// Bloxd.io World Code : Private 3D Smartphone (only the owner can see it)
// No emoji anywhere (UI / chat / comments). Plain symbols only.
// ============================================================================

var PHONE_CONFIG = {
  // ---- Open / close -------------------------------------------------------
  ITEM_NAMES: ["Smartphone"],     // held item whose name or custom name matches opens the phone
  // Item types tried in order by /phone_item (first one the server accepts is used).
  // The item gets the custom name "Smartphone".
  GIVE_ITEM_TYPES: ["Stick", "Paper", "Book"],   // Book opens its own book screen, so it is last
  GIVE_ON_FIRST_JOIN: true,       // every player gets one Smartphone on their first join
  DB_ITEM_GIVEN: "phone_item_given",
  SCALE: 0.45,                    // phone size (1 = 0.72 x 1.36 blocks)
  DISTANCE: 0.66,                 // blocks in front of the eyes
  EYE_HEIGHT: 1.6,                // used when facing info has no camPos
  Y_OFFSET: -0.12,                 // phone center relative to eye height
  AUTO_CLOSE_DIST: 4,             // closes when the player moves this far from where it opened

  // ---- Meshes -------------------------------------------------------------
  PRIVATE: true,                  // false = everyone can see phones (debug: /phone_private off)
  TOTAL_MESH_LIMIT: 398,          // room limit 400 (casino + phones together)
  // Text labels: every button / labeled block also gets a name tag (text above it),
  // visible only to the owner. Turn off with /phone_text off if Bloxd shows none.
  TEXT_LABELS: true,
  LABEL_MAX_CHARS: 14,
  MAX_MESHES: 30,                 // per phone (7 OS parts + icons with pictures / app parts)
  MESH_HIDE_DIST: 16,
  MESH_ANCHOR: "center",          // "center" or "bottom" (what api.setPosition points at)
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
function pmsg(pid, text, color) { psafe(function () { api.sendMessage(pid, text, { color: color || "#9fd8ff" }); }, null); }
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
  ownsCoins: true,       // false when another script (casino) saves the wallet
  getCoins: function (pid) { return PPD[pid] ? PPD[pid]._coins : 0; },
  setCoins: function (pid, v) { if (PPD[pid]) { PPD[pid]._coins = v; markDirty(pid); } },
  getJackpot: function () { return SERVER_DATA.jackpot; },
  getChips: function (pid) { var c = dbGetP(pid, PHONE_CONFIG.DB_CHIPS); return typeof c === "number" ? c : PD(pid).chips; }
};

function vipRank(pid) {
  var d = PD(pid);
  var total = d.coins + d.bank + PHONE_HOOKS.getChips(pid);
  var r = PHONE_CONFIG.VIP_RANKS[0].name;
  for (var i = 0; i < PHONE_CONFIG.VIP_RANKS.length; i++) if (total >= PHONE_CONFIG.VIP_RANKS[i].min) r = PHONE_CONFIG.VIP_RANKS[i].name;
  return r;
}
