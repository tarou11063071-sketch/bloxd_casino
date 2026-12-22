// ============================================================================
// 04_main.js  -  Commands and engine callbacks
// ----------------------------------------------------------------------------
//   /pingpong          table tennis table + ball in front of you, paddle given
//   /billiards         billiards table + 7 balls in front of you, cue given
//   /remove_sport      remove your tables (blocks put back, ball meshes deleted)
//   /billiards_reset   rack the balls of the nearest billiards table again
//   /bowling           bowling lane (blocks) + 10 pins + ball (meshes), ball item given
//   /darts             dart machine + board (meshes only), darts given
//   /darts_mode [countup|301]   game mode of the nearest dart machine (new game)
//   /sport_help  /sport_list  /sport_errors  /lang (sports only build; with the casino /lang is the casino's)
// ============================================================================
SP_STR.en.help1 = "[ SPORTS ] /pingpong  /billiards  /bowling  /darts  /remove_sport  /billiards_reset  /darts_mode";
SP_STR.jp.help1 = "[ スポーツ ] /pingpong  /billiards  /bowling  /darts  /remove_sport  /billiards_reset  /darts_mode";
SP_STR.en.help2 = "Ping pong: hold the paddle, click to serve / hit.  Billiards: hold the cue, right click = shoot, left click / crouch = power.";
SP_STR.jp.help2 = "卓球: ラケットを持ってクリックでサーブ / 打ち返し。ビリヤード: キューを持って右クリックで打つ、左クリック / しゃがみでパワー。";
SP_STR.en.removed = "[ SPORTS ] Removed {0} table(s).";
SP_STR.jp.removed = "[ スポーツ ] 台を {0} 個撤去しました。";
SP_STR.en.lang = "Language: English";
SP_STR.jp.lang = "言語: 日本語";

function spCommand(pid, cmd, arg) {
  var t;
  switch (cmd) {
    case "pingpong": case "ping_pong": case "tabletennis":
      t = spPlace(pid, "pingpong");
      if (!t) return true;
      spMsgT(pid, SPC_WIN, "ppPlaced", PP_CONFIG.WIN_POINTS);
      var it = spGiveItem(pid, PP_CONFIG.ITEM_TYPES, PP_CONFIG.ITEM_NAME);
      if (it) spMsgT(pid, SPC_SYS, "ppGot", it); else spMsgT(pid, SPC_LOSE, "ppNoItem");
      return true;
    case "billiards": case "pool":
      t = spPlace(pid, "billiards");
      if (!t) return true;
      spMsgT(pid, SPC_WIN, "blPlaced");
      var ic = spGiveItem(pid, BL_CONFIG.ITEM_TYPES, BL_CONFIG.ITEM_NAME);
      if (ic) spMsgT(pid, SPC_SYS, "blGot", ic); else spMsgT(pid, SPC_LOSE, "blNoItem");
      return true;
    case "bowling":
      t = spPlace(pid, "bowling");
      if (!t) return true;
      spMsgT(pid, SPC_WIN, "bwPlaced", BW_CONFIG.FRAMES);
      var ib = spGiveItem(pid, BW_CONFIG.ITEM_TYPES, BW_CONFIG.ITEM_NAME);
      if (ib) spMsgT(pid, SPC_SYS, "bwGot", ib); else spMsgT(pid, SPC_LOSE, "bwNoItem");
      return true;
    case "darts":
      t = spPlace(pid, "darts");
      if (!t) return true;
      spMsgT(pid, SPC_WIN, "dtPlaced", t.dt.mode);
      var idt = spGiveItem(pid, DT_CONFIG.ITEM_TYPES, DT_CONFIG.ITEM_NAME);
      if (idt) spMsgT(pid, SPC_SYS, "dtGot", idt); else spMsgT(pid, SPC_LOSE, "dtNoItem");
      return true;
    case "darts_mode": {
      t = dtNearestBoard(pid);
      if (!t) { spMsgT(pid, SPC_LOSE, "dtNoBoard"); return true; }
      t.dt.mode = (arg === "301" || arg === "01") ? "301" : (arg === "countup" || arg === "count-up" || arg === "cu") ? "COUNT-UP" : (t.dt.mode === "301" ? "COUNT-UP" : "301");
      dtNewGame(t);
      spMsgT(pid, SPC_SYS, "dtModeSet", t.dt.mode);
      return true;
    }
    case "recruit": case "sport_recruit":
      spLobbyRecruit(pid);
      return true;
    case "recruit_stop": case "sport_recruit_stop":
      spLobbyStop(pid);
      return true;
    case "leave_sport": case "sport_leave":
      if (!spLobbyLeave(pid, false)) spMsgT(pid, SPC_LOSE, "lbNotIn");
      return true;
    case "remove_sport": case "remove_sports": {
      if (arg === "all") {                                     // every table, whoever owns it
        var all = [], an = 0;
        for (var tid in SP_TABLES) all.push(tid);
        for (var ai = 0; ai < all.length; ai++) if (spRemoveTable(SP_TABLES[all[ai]])) an++;
        spMsgT(pid, SPC_SYS, "removed", an);
        return true;
      }
      spMsgT(pid, SPC_SYS, "removed", spRemoveOwned(pid));
      return true;
    }
    case "billiards_reset":
      t = blNearestTable(pid);
      if (!t) { spMsgT(pid, SPC_LOSE, "blNoTable"); return true; }
      blRack(t);
      spMsgT(pid, SPC_SYS, "blReset");
      return true;
    case "sport_help": case "sports":
      spMsgT(pid, SPC_SYS, "help1"); spMsgT(pid, SPC_SYS, "help2"); spMsgT(pid, SPC_SYS, "help3");
      return true;
    case "sport_list": {
      var n = 0;
      for (var id in SP_TABLES) { n++; spMsg(pid, "  " + id + "  owner " + spName(SP_TABLES[id].owner) + "  meshes " + SP_TABLES[id].meshes.length + "  blocks " + SP_TABLES[id].blocks.length, SPC_SYS); }
      spMsg(pid, "[ SPORTS ] tables " + n + "  meshes " + SP_MESH_COUNT + "/" + SP_CONFIG.MESH_LIMIT, SPC_SYS);
      return true;
    }
    case "sport_errors":
      if (!SP_ERRORS.length) spMsg(pid, "[DEBUG] no errors", SPC_SYS);
      for (var i = Math.max(0, SP_ERRORS.length - 8); i < SP_ERRORS.length; i++) spMsg(pid, "[DEBUG] " + SP_ERRORS[i], SPC_LOSE);
      return true;
    case "lang": {
      if (SP_HOOKS.getLang) return false;                    // the casino owns /lang
      var d = spP(pid);
      d.lang = (arg === "jp" || arg === "ja") ? "jp" : (arg === "en") ? "en" : (d.lang === "en" ? "jp" : "en");
      spSafe(function () { api.setPlayerDbValue(pid, SP_CONFIG.DB_LANG, d.lang); }, null);
      d.hud = null;
      spMsgT(pid, SPC_SYS, "lang");
      return true;
    }
  }
  return false;
}

// A click goes to the first table that counts pid as its player.
// Returns true when a table used it (then block placing is cancelled).
function spHandleClick(pid, alt) {
  if (!spClickOk(pid, alt ? "alt" : "left")) return spP(pid).lastUsed === true;
  if (alt && spLobbyTryJoin(pid)) { spP(pid).lastUsed = true; return true; }
  var now = Date.now(), used = false;
  for (var id in SP_TABLES) {
    var t = SP_TABLES[id], def = SP_TYPES[t.type];
    if (t.asleep || !def.owns(t, pid)) continue;
    if (spSafe(function () { return def.onClick(t, pid, alt, now); }, false)) { used = true; break; }
  }
  spP(pid).lastUsed = used;
  if (used) spP(pid).hud = null;
  return used;
}

var SP_HUD_AT = 0, SP_SLOW_AT = 0, SP_TICK_BUSY = false, SP_BUSY_AT = 0;
function spTick() {
  var now = Date.now();
  if (SP_TICK_BUSY && now - SP_BUSY_AT < 500) return;      // still set after that: the game stopped the last tick halfway
  SP_TICK_BUSY = true; SP_BUSY_AT = now;
  for (var bid in SP_TABLES) {                             // half built table: take it down, build it again later
    var bt = SP_TABLES[bid];
    if (bt.building) { bt.building = false; bt.asleep = false; spSleepTable(bt); bt.broken = true; bt.wakeAt = now + 500; }
    else if (bt.broken && now >= bt.wakeAt) { bt.wakeAt = now + 3000; spWakeTable(bt); break; }
  }
  spScanPlayers(now);
  for (var id in SP_TABLES) {
    var t = SP_TABLES[id], def = SP_TYPES[t.type];
    if (def.tick && !t.asleep) spSafe(function () { def.tick(t, now); }, null);
  }
  if (now - SP_SLOW_AT >= 100) {
    SP_SLOW_AT = now;
    for (var id2 in SP_TABLES) {
      var t2 = SP_TABLES[id2], d2 = SP_TYPES[t2.type];
      if (d2.slowTick && !t2.asleep) spSafe(function () { d2.slowTick(t2, now); }, null);
    }
  }
  if (now - SP_HUD_AT >= SP_CONFIG.HUD_MS) { SP_HUD_AT = now; spHudTick(); }
  SP_TICK_BUSY = false;
}

// ---- Engine callbacks (collected in SPORTS_CB so a glue file can merge them) ----
var SPORTS_CB = {};
SPORTS_CB.onPlayerJoin = function (pid) { spP(pid); };
SPORTS_CB.onPlayerLeave = function (pid) {
  spLobbyLeave(pid, true);
  if (SP_CONFIG.REMOVE_ON_LEAVE) spRemoveOwned(pid);
  for (var id in SP_TABLES) {                                // left the far side of a ping pong table
    var t = SP_TABLES[id];
    if (t.pp && t.pp.p2 === pid) { t.pp.p2 = null; t.pp.state = "serve"; t.pp.score = [0, 0]; t.pp.rally = 0; t.pp.shot = null; t.pp.stateAt = Date.now(); }
  }
  delete SP_P[pid];
};
SPORTS_CB.playerCommand = function (pid, command) {
  var raw = String(command || "").trim();
  if (raw.charAt(0) === "/") raw = raw.slice(1);
  var parts = raw.split(/\s+/);
  return spSafe(function () { return spCommand(pid, (parts[0] || "").toLowerCase(), (parts[1] || "").toLowerCase()); }, false);
};
// Right click: returning "preventAction" stops block placing while it was used
SPORTS_CB.onPlayerAttemptAltAction = function (pid) { if (spHandleClick(pid, true)) return "preventAction"; };
SPORTS_CB.onPlayerAltAction = function (pid) { spHandleClick(pid, true); };
SPORTS_CB.onPlayerClick = function (pid, wasAltClick) { spHandleClick(pid, !!wasAltClick); };
// Left click on a ball mesh: no damage, counts as a left click
SPORTS_CB.onPlayerDamagingMeshEntity = function (pid, meshId) {
  if (SP_MESH_OWNER[meshId]) { spHandleClick(pid, false); return "preventDamage"; }
};
// Table blocks can not be broken / replaced by players
function spIsTableBlock(x, y, z) { return !!SP_BLOCK_KEY[Math.floor(x) + "," + Math.floor(y) + "," + Math.floor(z)]; }
SPORTS_CB.onPlayerChangeBlock = function (pid, x, y, z) {
  if (SP_CONFIG.PROTECT_BLOCKS && spIsTableBlock(x, y, z)) return "preventChange";
};
SPORTS_CB.onPlayerAttemptBreakBlock = SPORTS_CB.onPlayerChangeBlock;
SPORTS_CB.onClose = function () {                            // world code stops: tidy up every table
  for (var id in SP_TABLES) spRemoveTable(SP_TABLES[id]);
};
SPORTS_CB.tick = function () { spTick(); };
// Global callbacks are set by the glue files (glue/casino_sports.js, glue/sports_only.js).
