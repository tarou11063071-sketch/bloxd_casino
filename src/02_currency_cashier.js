// ============================================================================
// 02_currency_cashier.js  -  Player data (Coins / Chips), HUD, i18n, Cashier
// ============================================================================

// ---- Safe API wrapper (never throw into the engine) ------------------------
// CASINO_DEBUG (optional global function) receives swallowed errors in tests.
var CASINO_ERRORS = [];   // last swallowed errors (see /casino_errors)
function safeCall(fn, fallback) {
  try { return fn(); } catch (e) {
    CASINO_ERRORS.push(String(e && e.message || e));
    if (CASINO_ERRORS.length > 10) CASINO_ERRORS.shift();
    if (typeof CASINO_DEBUG === "function") CASINO_DEBUG(e);
    return fallback;
  }
}

// ---- Player data cache -----------------------------------------------------
// PDATA[pid] = { coins, chips, lang, dirty, hudDirty, activeMachine, lastClick }
var PDATA = {};

function fmtNum(n) {
  n = Math.floor(n);
  var s = String(Math.abs(n));
  var out = "";
  while (s.length > 3) { out = "," + s.slice(-3) + out; s = s.slice(0, -3); }
  return (n < 0 ? "-" : "") + s + out;
}

function dbGet(pid, key) {
  return safeCall(function () { return api.getPlayerDbValue(pid, key); }, null);
}
function dbSet(pid, key, val) {
  safeCall(function () { api.setPlayerDbValue(pid, key, val); }, null);
}

function loadPlayer(pid) {
  var c = dbGet(pid, CONFIG.DB_KEY_COINS);
  var h = dbGet(pid, CONFIG.DB_KEY_CHIPS);
  var l = dbGet(pid, CONFIG.DB_KEY_LANG);
  var isNew = (c === null || c === undefined || typeof c !== "number");
  PDATA[pid] = {
    coins: isNew ? CONFIG.START_COINS : c,
    chips: (typeof h === "number") ? h : CONFIG.START_CHIPS,
    lang: (l === "en") ? "en" : "jp",   // new players start in Japanese
    dirty: isNew,
    hudDirty: true,
    activeMachine: null,
    lastClick: 0
  };
  return PDATA[pid];
}

function P(pid) {
  return PDATA[pid] || loadPlayer(pid);
}

function savePlayer(pid) {
  var d = PDATA[pid];
  if (!d) return;
  dbSet(pid, CONFIG.DB_KEY_COINS, Math.floor(d.coins));
  dbSet(pid, CONFIG.DB_KEY_CHIPS, Math.floor(d.chips));
  dbSet(pid, CONFIG.DB_KEY_LANG, d.lang);
  d.dirty = false;
}

var _lastDbFlush = 0;
function flushDirtyPlayers(now) {
  if (now - _lastDbFlush < CONFIG.DB_FLUSH_MS) return;
  _lastDbFlush = now;
  for (var pid in PDATA) {
    if (PDATA[pid].dirty) savePlayer(pid);
  }
}

// ---- Chips / Coins operations ----------------------------------------------
function takeChips(pid, amt) {
  var d = P(pid);
  amt = Math.floor(amt);
  if (amt <= 0 || d.chips < amt) return false;
  d.chips -= amt; d.dirty = true; d.hudDirty = true;
  return true;
}
function giveChips(pid, amt) {
  var d = PDATA[pid];
  amt = Math.floor(amt);
  if (!d || amt <= 0) return;
  d.chips += amt; d.dirty = true; d.hudDirty = true;
}

// ---- i18n / messages -------------------------------------------------------
function T(pid, key) {
  var d = PDATA[pid];
  var lang = (d && d.lang) || "en";
  var s = (STR[lang] && STR[lang][key]) || STR.en[key] || key;
  for (var i = 2; i < arguments.length; i++) {
    s = s.split("{" + (i - 2) + "}").join(String(arguments[i]));
  }
  return s;
}

function msg(pid, text, color) {
  safeCall(function () { api.sendMessage(pid, text, { color: color || "#ffe080" }); }, null);
}
function msgT(pid, color, key) {
  var args = [pid, key];
  for (var i = 3; i < arguments.length; i++) args.push(arguments[i]);
  msg(pid, T.apply(null, args), color);
}
function broadcast(text, color) {
  safeCall(function () { api.broadcastMessage(text, { color: color || "#ffd040" }); }, null);
}
function playerName(pid) {
  return safeCall(function () { return api.getEntityName(pid); }, "Player") || "Player";
}
function isOnline(pid) {
  var ids = safeCall(function () { return api.getPlayerIds(); }, []) || [];
  for (var i = 0; i < ids.length; i++) if (ids[i] === pid) return true;
  return false;
}

var C_WIN = "#60ff70", C_LOSE = "#ff7070", C_INFO = "#ffe080", C_SYS = "#80d0ff";

// Report a round result to a player and broadcast big wins.
function reportResult(pid, bet, payout, gameName) {
  var net = payout - bet;
  if (payout > bet) {
    msgT(pid, C_WIN, "win", fmtNum(net));
    sfxCoins(pid, payout >= bet * 50 ? 14 : payout >= bet * 10 ? 9 : payout >= bet * 3 ? 6 : 3);
  } else if (payout === bet && bet > 0) {
    msgT(pid, C_INFO, "push", fmtNum(bet));
    sfxTo(pid, "coin", 0.5, 1, 150);
  } else {
    msgT(pid, C_LOSE, "lose", fmtNum(bet - payout));
    sfxTo(pid, "lose", 0.3, 0.6, 100);
  }
  if (bet > 0 && payout >= bet * CONFIG.BIG_WIN_BROADCAST_MULT) {
    broadcast(STR.en.bigWin.split("{0}").join(playerName(pid))
      .split("{1}").join(fmtNum(payout)).split("{2}").join(gameName), "#ffd040");
  }
}

// ---- Right HUD -------------------------------------------------------------
// Shows Coins, Chips and info of the machine the player used last.
function hudText(pid) {
  var d = P(pid);
  var lines = [
    T(pid, "title"),
    T(pid, "coins") + ": " + fmtNum(d.coins),
    T(pid, "chips") + ": " + fmtNum(d.chips)
  ];
  var m = d.activeMachine ? ACTIVE_MACHINES[d.activeMachine] : null;
  if (m && m.hudLines) {
    lines.push("----------");
    var extra = safeCall(function () { return m.hudLines(pid); }, []) || [];
    for (var i = 0; i < extra.length; i++) lines.push(extra[i]);
  }
  return lines.join("\n");
}

function updateHud(pid) {
  var d = PDATA[pid];
  if (!d) return;
  d.hudDirty = false;
  var txt = hudText(pid);
  safeCall(function () { api.setClientOption(pid, "RightInfoText", txt); }, null);
}

var _lastHud = 0;
function flushHuds(now) {
  if (now - _lastHud < 200) return;
  _lastHud = now;
  for (var pid in PDATA) if (PDATA[pid].hudDirty) updateHud(pid);
}

// Mark HUD dirty for every player currently looking at machine m.
function touchMachineHud(m) {
  for (var pid in PDATA) {
    if (PDATA[pid].activeMachine === m.id) PDATA[pid].hudDirty = true;
  }
}

// ============================================================================
// CASHIER  (3D exchange counter)   1 Coin = 1 Chip
// ============================================================================
function buildCashier(m) {
  // Counter body + marble top + back sign
  m.box(0, 0.5, 0, 2.6, 1.0, 0.8, COL.WOOD);
  m.box(0, 1.04, 0.05, 2.8, 0.08, 0.95, COL.CREAM);
  m.box(0, 1.6, -0.55, 2.8, 1.1, 0.12, COL.WOOD_DARK);
  m.box(0, 2.35, -0.5, 2.0, 0.4, 0.14, COL.GOLD, { emissive: COL.GOLD_DARK });
  m.box(0, 1.6, -0.47, 0.06, 0.9, 0.04, COL.GOLD);                // divider on wall
  drawGlyphs(m, "S", 0, 2.35, -0.42, 1.2, COL.RED);               // "$" sign: S + bar
  m.box(0, 2.35, -0.41, 0.035, 0.36, 0.03, COL.RED, { emissive: COL.RED });
  // Decorative stacks: coins (gold) on the left, chips (purple) on the right
  m.box(-1.0, 1.45, -0.42, 0.5, 0.06, 0.06, COL.GOLD);
  m.box(1.0, 1.45, -0.42, 0.5, 0.06, 0.06, COL.BTN_PURPLE);

  // gold pillars with lamps at both ends, carpet in front (real blocks)
  for (var py = 0; py <= 2; py++) { m.furn(-2, py, 0, CONFIG.FURN.PILLAR); m.furn(2, py, 0, CONFIG.FURN.PILLAR); }
  m.furn(-2, 3, 0, CONFIG.FURN.LAMP); m.furn(2, 3, 0, CONFIG.FURN.LAMP);
  m.furnRow(-1, 1, 0, 1, CONFIG.FURN.CARPET); m.furnRow(-1, 1, 0, 2, CONFIG.FURN.CARPET);

  var y = 1.13;
  // Left group : COINS -> CHIPS
  m.button(-1.05, y, 0.2, 0.32, 0.08, 0.3, COL.GOLD, "COINS -> CHIPS  +100", function (pid) { exchange(pid, "c2h", 100); });
  m.button(-0.65, y, 0.2, 0.32, 0.08, 0.3, COL.GOLD, "COINS -> CHIPS  +500", function (pid) { exchange(pid, "c2h", 500); });
  m.button(-0.25, y, 0.2, 0.32, 0.08, 0.3, COL.GOLD_DARK, "COINS -> CHIPS  ALL", function (pid) { exchange(pid, "c2h", -1); });
  // Right group : CHIPS -> COINS
  m.button(0.25, y, 0.2, 0.32, 0.08, 0.3, COL.BTN_PURPLE, "CHIPS -> COINS  +100", function (pid) { exchange(pid, "h2c", 100); });
  m.button(0.65, y, 0.2, 0.32, 0.08, 0.3, COL.BTN_PURPLE, "CHIPS -> COINS  +500", function (pid) { exchange(pid, "h2c", 500); });
  m.button(1.05, y, 0.2, 0.32, 0.08, 0.3, "#5a1a90", "CHIPS -> COINS  ALL", function (pid) { exchange(pid, "h2c", -1); });

  m.hudLines = function (pid) {
    return [T(pid, "game") + ": " + T(pid, "caName") + " (" + m.id + ")", "1 Coin = 1 Chip"];
  };
}

function exchange(pid, dir, amt) {
  var d = P(pid);
  var have = (dir === "c2h") ? d.coins : d.chips;
  var n = (amt < 0) ? have : Math.min(amt, have);
  n = Math.floor(n);
  if (n <= 0) { msgT(pid, C_LOSE, "nothingToExchange"); return; }
  if (amt > 0 && have < amt) { msgT(pid, C_LOSE, dir === "c2h" ? "noCoins" : "noChips"); return; }
  if (dir === "c2h") { d.coins -= n; d.chips += n; }
  else { d.chips -= n; d.coins += n; }
  d.dirty = true; d.hudDirty = true;
  var a = T(pid, dir === "c2h" ? "coins" : "chips");
  var b = T(pid, dir === "c2h" ? "chips" : "coins");
  msgT(pid, C_WIN, "exchanged", fmtNum(n), a, fmtNum(n), b);
  sfxCoins(pid, 3);
}
