// ============================================================================
// 01_core.js  -  Sports (ping pong / billiards): config, helpers, tables, HUD
// ----------------------------------------------------------------------------
// STYLE "mesh" (default): realistic tables made of meshes (top, lines, net, legs,
//   rails, cushions, pockets) + invisible solid blocks under them (meshes have no hitbox).
// STYLE "block": tables of real blocks, meshes only for the balls (lightest).
// No 3D buttons in either style. Every table remembers the blocks it replaced
// and puts them back on removal.
// NOTE: No emoji anywhere (UI / chat / comments). Plain symbols only.
// New sports: register in SP_TYPES (see 02_pingpong.js / 03_billiards.js).
// ============================================================================

var SP_CONFIG = {
  STYLE: "mesh",                  // "mesh" = realistic mesh tables  /  "block" = block tables (balls only are meshes)
  COLLISION: true,                // mesh style: invisible solid blocks under the table
  COLLISION_BLOCKS: ["Barrier", "Invisible Solid", "Invisible Block"],   // first one that works is used
  MESH_LIMIT: 395,                // room limit is 400 meshes
  HIDE_DIST: 96,                  // hideDist of every ball mesh
  COLOR_FORMAT: "rgb255",         // confirmed in game: hex = invisible, rgb01 = black
  MESH_ANCHOR: "bottom",          // confirmed in game: setPosition = bottom center
  SELF_LIGHT: 0.6,                // emissive = color * this (meshes are lit only from above)
  PLACE_DIST: 3,                  // first table row is this many blocks in front of the player
  CLICK_COOLDOWN_MS: 200,         // one click can fire several callbacks
  HUD_MS: 200,                    // right HUD refresh
  PLAYER_SCAN_MS: 400,            // how often player positions are read for zones / HUD
  REQUIRE_ITEM: true,             // clicks count only while holding the paddle / cue
  PROTECT_BLOCKS: true,           // table blocks can not be broken
  REMOVE_ON_LEAVE: true,          // tables of a player who leaves are removed
  DB_LANG: "casino_lang"          // shared with the casino (/lang)
};

var SP_TABLES = {};               // id -> table
var SP_OWNED = {};                // pid -> { pingpong: id, billiards: id }
var SP_BLOCK_KEY = {};            // "x,y,z" -> table id (protected cells)
var SP_MESH_COUNT = 0;
var SP_MESH_OWNER = {};           // mesh id -> table id
var SP_ERRORS = [];
var SP_P = {};                    // pid -> per player state
var SP_TYPES = {};                // type -> { build, tick, onClick, onRemove, hud, isNear }
var SP_COUNTER = 0;

// Set by a glue file when sports run together with the casino (one world code).
var SP_HOOKS = {
  getLang: null,                  // function (pid) -> "en" | "jp" (casino language, /lang is the casino's)
  hudBlocked: null,               // function (pid) -> true while another HUD owns the screen
  hudReleased: null,              // function (pid): sports HUD ended, the casino draws its own again
  meshRoom: null,                 // function () -> meshes sports may still add (shared 400 room)
  meshAdded: null,                // function (delta): +1 on every ball mesh created, -1 on delete
  changed: null                   // function (): a table was placed or removed (the world is saved)
};

function spSafe(fn, fb) {
  try { return fn(); }
  catch (e) {
    SP_ERRORS.push(String(e && e.message || e));
    if (SP_ERRORS.length > 30) SP_ERRORS.shift();
    return fb;
  }
}

// ---- Language ---------------------------------------------------------------
var SP_STR = { en: {}, jp: {} };
function spP(pid) {
  var d = SP_P[pid];
  if (!d) {
    var l = spSafe(function () { return api.getPlayerDbValue(pid, SP_CONFIG.DB_LANG); }, null);
    d = SP_P[pid] = { lang: l === "jp" ? "jp" : "en", hud: null, click: {}, power: 1, crouch: false, pos: null };
  }
  return d;
}
function spLang(pid) {
  var l = SP_HOOKS.getLang ? spSafe(function () { return SP_HOOKS.getLang(pid); }, null) : null;
  return (l === "jp" || l === "en") ? l : spP(pid).lang;
}
function spT(pid, key) {
  var s = SP_STR[spLang(pid)][key];
  if (s === undefined) s = SP_STR.en[key];
  if (s === undefined) s = key;
  for (var i = 2; i < arguments.length; i++) s = s.split("{" + (i - 2) + "}").join(String(arguments[i]));
  return s;
}
var SPC_SYS = "#a0d8ff", SPC_WIN = "#80ff90", SPC_LOSE = "#ff8080", SPC_INFO = "#ffe080";
function spMsg(pid, text, color) {
  spSafe(function () { api.sendMessage(pid, text, { color: color || SPC_INFO }); }, null);
}
function spMsgT(pid, color, key) {
  var args = [pid, key];
  for (var i = 3; i < arguments.length; i++) args.push(arguments[i]);
  spMsg(pid, spT.apply(null, args), color);
}

// ---- Local frame --------------------------------------------------------------
// r = right of the placer, f = forward (away from the placer), h = up from the floor.
// (ox, oz) = center of table cell (0, 0), oy = floor (feet) level.
function spFrame(ox, oy, oz, fx, fz) { return { ox: ox, oy: oy, oz: oz, Fx: fx, Fz: fz, Rx: -fz, Rz: fx }; }
function spToWorld(fr, r, f, h) { return [fr.ox + r * fr.Rx + f * fr.Fx, fr.oy + h, fr.oz + r * fr.Rz + f * fr.Fz]; }
function spToLocal(fr, x, z) {
  var dx = x - fr.ox, dz = z - fr.oz;
  return [dx * fr.Rx + dz * fr.Rz, dx * fr.Fx + dz * fr.Fz];
}
function spDirToLocal(fr, dx, dz) { return [dx * fr.Rx + dz * fr.Rz, dx * fr.Fx + dz * fr.Fz]; }

// ---- Players --------------------------------------------------------------------
function spPos(pid) { return spSafe(function () { return api.getPosition(pid); }, null); }
function spLookDir(pid) {
  var info = spSafe(function () { return api.getPlayerFacingInfo(pid); }, null);
  var d = info && (info.dir || info.moveDir);
  return (d && d.length >= 3) ? d : null;
}
function spCardinal(d) {
  if (!d) return [0, 1];
  if (Math.abs(d[0]) > Math.abs(d[2])) return [d[0] > 0 ? 1 : -1, 0];
  return [0, d[2] >= 0 ? 1 : -1];
}
function spPlayerIds() { return spSafe(function () { return api.getPlayerIds(); }, []) || []; }
function spName(pid) { return spSafe(function () { return api.getEntityName(pid); }, null) || String(pid); }

// ---- Items (paddle / cue) ------------------------------------------------------
// types: tried in order until giveItem works. name: customDisplayName.
function spGiveItem(pid, types, name) {
  for (var i = 0; i < types.length; i++) {
    var type = types[i], err = "";
    try { api.giveItem(pid, type, 1, { customDisplayName: name }); } catch (e) { err = String(e && e.message || e); }
    if (!err) return type;
    SP_ERRORS.push("giveItem " + type + ": " + err);
  }
  return null;
}
// true when the held item is one of these types / names. Unknown (api error) = true.
function spHolds(pid, types, name) {
  if (!SP_CONFIG.REQUIRE_ITEM) return true;
  var it;
  try { it = api.getHeldItem(pid); } catch (e) { return true; }
  if (!it) return false;
  var text = spSafe(function () { return JSON.stringify(it); }, "") || "";
  if (name && text.indexOf(name) >= 0) return true;
  if (text.indexOf("customDisplayName") >= 0) return false;   // another named item (e.g. the Smartphone is also a Stick)
  for (var i = 0; i < types.length; i++) if (text.indexOf(types[i]) >= 0) return true;
  return false;
}

// ---- Click de-duplication ---------------------------------------------------------
// kind: "alt" (right click / tap) or "left". Returns true if this click counts.
// A click of the other kind right after one (same mouse press seen twice) is ignored too.
function spClickOk(pid, kind) {
  var d = spP(pid), now = Date.now();
  if (now - (d.click[kind] || 0) < SP_CONFIG.CLICK_COOLDOWN_MS) return false;
  if (d.lastKind && d.lastKind !== kind && now - d.lastAt < 120) return false;
  d.click[kind] = now; d.lastKind = kind; d.lastAt = now;
  return true;
}

// ---- Ball meshes ---------------------------------------------------------------------
function spColor(hex) {
  var v = parseInt(String(hex).slice(1), 16);
  var r = (v >> 16) & 255, g = (v >> 8) & 255, b = v & 255;
  if (SP_CONFIG.COLOR_FORMAT === "hex") return hex;
  if (SP_CONFIG.COLOR_FORMAT === "rgb255") return [r, g, b];
  return [r / 255, g / 255, b / 255];
}
function spShade(hex, k) {
  var v = parseInt(String(hex).slice(1), 16);
  var r = Math.floor(((v >> 16) & 255) * k), g = Math.floor(((v >> 8) & 255) * k), b = Math.floor((v & 255) * k);
  return "#" + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}
function spMeshRoom() {
  var room = SP_CONFIG.MESH_LIMIT - SP_MESH_COUNT;
  if (SP_HOOKS.meshRoom) room = Math.min(room, spSafe(SP_HOOKS.meshRoom, 0));
  return room;
}
function spMakeMesh(t, w, h, d, hex) {
  if (spMeshRoom() < 1) return null;
  var opts = { width: w, height: h, depth: d, diffuseColor: spColor(hex), emissiveColor: spColor(spShade(hex, SP_CONFIG.SELF_LIGHT)), hideDist: SP_CONFIG.HIDE_DIST };
  var id = spSafe(function () { return api.attemptCreateMeshEntity("Box", opts, ""); }, null);
  if (id === null || id === undefined) return null;
  SP_MESH_COUNT++;
  if (SP_HOOKS.meshAdded) spSafe(function () { SP_HOOKS.meshAdded(1); }, null);
  SP_MESH_OWNER[id] = t.id;
  t.meshes.push(id);
  spSafe(function () { api.setTargetedPlayerSettingForEveryone(id, "canAttack", false); }, null);
  return id;
}
// Returns { id, size } or null
function spCreateBall(t, size, hex) {
  var id = spMakeMesh(t, size, size, size, hex);
  return id === null ? null : { id: id, size: size };
}
// Static table part: center (r, f), bottom at height h, wr = size across (r), hh = height, wf = size along (f).
function spBox(t, r, f, h, wr, hh, wf, hex) {
  var alongX = Math.abs(t.fr.Fx) > 0.5;                       // f runs along world x
  var id = spMakeMesh(t, alongX ? wf : wr, hh, alongX ? wr : wf, hex);
  if (id === null) return null;
  var p = spToWorld(t.fr, r, f, h);
  var y = SP_CONFIG.MESH_ANCHOR === "bottom" ? p[1] : p[1] + hh / 2;
  spSafe(function () { api.setPosition(id, p[0], y, p[2]); }, null);
  return id;
}
// Move a static-style mesh made by spBox (bottom at h)
function spMoveMesh(t, id, r, f, h) {
  if (id === null || id === undefined) return;
  var p = spToWorld(t.fr, r, f, h);
  spSafe(function () { api.setPosition(id, p[0], p[1], p[2]); }, null);
}
function spDeleteMesh(t, id) { if (id !== null && id !== undefined) spDeleteBall(t, { id: id }); }
// Mesh style: invisible solid blocks on the cells r0..r1, f0..f1 (floor level)
function spCollision(t, r0, r1, f0, f1) {
  if (!SP_CONFIG.COLLISION) return;
  for (var f = f0; f <= f1; f++) for (var r = r0; r <= r1; r++) spSetBlock(t, r, f, 0, SP_CONFIG.COLLISION_BLOCKS);
}
function spMeshStyle() { return SP_CONFIG.STYLE !== "block"; }
// meshes one table of this type needs (number or function)
function spNeed(def) { return typeof def.meshes === "function" ? def.meshes() : def.meshes; }
// (r, f) local, h = height of the ball CENTER above the floor
function spMoveBall(t, ball, r, f, h) {
  if (!ball) return;
  var p = spToWorld(t.fr, r, f, h);
  var y = SP_CONFIG.MESH_ANCHOR === "bottom" ? p[1] - ball.size / 2 : p[1];
  spSafe(function () { api.setPosition(ball.id, p[0], y, p[2]); }, null);
}
function spDeleteBall(t, ball) {
  if (!ball) return;
  var id = ball.id, i = t.meshes.indexOf(id);
  if (i >= 0) t.meshes.splice(i, 1);
  delete SP_MESH_OWNER[id];
  spSafe(function () { api.deleteMeshEntity(id); }, null);
  if (SP_MESH_COUNT > 0) {
    SP_MESH_COUNT--;
    if (SP_HOOKS.meshAdded) spSafe(function () { SP_HOOKS.meshAdded(-1); }, null);
  }
}

// ---- Table blocks ---------------------------------------------------------------------
var SP_BLOCK_BAD = {};            // block names the game refused
// names: one name or a list (first that works is used). Remembers the old block.
function spSetBlock(t, r, f, dy, names) {
  var list = (typeof names === "string") ? [names] : names;
  var p = spToWorld(t.fr, r, f, dy + 0.01);
  var c = [Math.floor(p[0]), Math.floor(p[1]), Math.floor(p[2])], key = c.join(",");
  if (SP_BLOCK_KEY[key] && SP_BLOCK_KEY[key] !== t.id) return false;       // another sport table
  if (!t.cells[key]) {
    var orig = spSafe(function () { return api.getBlock(c[0], c[1], c[2]); }, "Air");
    t.cells[key] = true;
    if (t.restored) {                                       // the block there may be this table's own, from before the code was replaced
      if (t.origs[key]) orig = t.origs[key];
      else if (list.indexOf(String(orig).split("|")[0]) >= 0) orig = "Air";
    }
    t.blocks.push({ x: c[0], y: c[1], z: c[2], orig: (orig === null || orig === undefined || orig === 0) ? "Air" : orig });
    SP_BLOCK_KEY[key] = t.id;
  }
  for (var i = 0; i < list.length; i++) {
    var name = list[i];
    if (SP_BLOCK_BAD[name] && i < list.length - 1) continue;
    spSafe(function () { api.setBlock(c[0], c[1], c[2], name); }, null);
    var got = spSafe(function () { return api.getBlock(c[0], c[1], c[2]); }, null);
    if (got === name || (got && got !== "Air" && got !== 0)) return true;
    SP_BLOCK_BAD[name] = true;
  }
  return false;
}

// ---- Tables ------------------------------------------------------------------------------
function spNewTable(type, pid, fr) {
  SP_COUNTER++;
  var t = { id: type + "_" + SP_COUNTER, type: type, owner: pid, fr: fr, blocks: [], cells: {}, meshes: [], dead: false };
  SP_TABLES[t.id] = t;
  return t;
}
function spRemoveTable(t) {
  if (!t || t.dead) return false;
  t.dead = true;
  var def = SP_TYPES[t.type];
  if (def && def.onRemove) spSafe(function () { def.onRemove(t); }, null);
  while (t.meshes.length) spDeleteBall(t, { id: t.meshes[t.meshes.length - 1] });
  for (var i = t.blocks.length - 1; i >= 0; i--) {
    var b = t.blocks[i];
    spSafe(function () { api.setBlock(b.x, b.y, b.z, b.orig); }, null);
    delete SP_BLOCK_KEY[b.x + "," + b.y + "," + b.z];
  }
  t.blocks = []; t.cells = {};
  delete SP_TABLES[t.id];
  var own = SP_OWNED[t.owner];
  if (own && own[t.type] === t.id) delete own[t.type];
  if (SP_HOOKS.changed) spSafe(SP_HOOKS.changed, null);
  return true;
}
// Nobody looks at it and the mesh room is short: the meshes go, the blocks stay. Waking builds
// the table again (a fresh game). Only used for tables with nobody near (glue/sports_casino.js).
function spSleepTable(t) {
  if (t.dead || t.asleep) return false;
  while (t.meshes.length) spDeleteBall(t, { id: t.meshes[t.meshes.length - 1] });
  t.asleep = true;
  return true;
}
function spWakeTable(t) {
  var def = SP_TYPES[t.type];
  if (t.dead || !t.asleep || spMeshRoom() < spNeed(def)) return false;
  t.asleep = false;
  if (spBuild(t)) { t.broken = false; return true; }
  spSleepTable(t);
  return false;
}
function spRemoveOwned(pid) {
  var n = 0, ids = [];
  for (var id in SP_TABLES) if (SP_TABLES[id].owner === pid) ids.push(id);     // every table of this player (also restored ones)
  for (var i = 0; i < ids.length; i++) if (spRemoveTable(SP_TABLES[ids[i]])) n++;
  delete SP_OWNED[pid];
  return n;
}
// building stays true when the game stops the callback halfway (see spTick)
function spBuild(t) {
  t.building = true;
  var ok = spSafe(function () { SP_TYPES[t.type].build(t); return true; }, false);
  t.building = false;
  return ok;
}
// Put a saved table back (the world was saved and the code started again): owner = the player who is here now
// origs: { "x,y,z": block that was there before the table }
function spRestoreTable(pid, type, ox, oy, oz, fx, fz, origs) {
  var def = SP_TYPES[type];
  if (!def) return null;
  if (spMeshRoom() < spNeed(def) && SP_HOOKS.makeRoom) spSafe(function () { SP_HOOKS.makeRoom(spNeed(def), ox, oy, oz); }, null);
  var full = spMeshRoom() < spNeed(def);
  if (full && !SP_HOOKS.makeRoom) return null;
  var t = spNewTable(type, pid, spFrame(ox, oy, oz, fx, fz));
  t.restored = true; t.origs = origs || {};
  if (full) t.asleep = true;                               // built as soon as there is room
  var ok = full || spBuild(t);
  if (!ok) { spRemoveTable(t); return null; }
  var own = SP_OWNED[pid] || (SP_OWNED[pid] = {});
  if (!own[type]) own[type] = t.id;
  return t;
}

// Place a table of `type` in front of pid (replaces this player's old one of that type).
function spPlace(pid, type) {
  var def = SP_TYPES[type];
  var pos = spPos(pid);
  if (!def || !pos) return null;
  var own = SP_OWNED[pid] || (SP_OWNED[pid] = {});
  if (own[type]) spRemoveTable(SP_TABLES[own[type]]);
  if (spMeshRoom() < spNeed(def) && SP_HOOKS.makeRoom) spSafe(function () { SP_HOOKS.makeRoom(spNeed(def), pos[0], pos[1], pos[2]); }, null);
  var room = spMeshRoom();
  if (room < spNeed(def)) { spMsgT(pid, SPC_LOSE, "meshLimit", spNeed(def), Math.max(0, room)); return null; }
  var F = spCardinal(spLookDir(pid)), D = SP_CONFIG.PLACE_DIST;
  var fr = spFrame(Math.floor(pos[0]) + 0.5 + F[0] * D, Math.floor(pos[1] + 0.01), Math.floor(pos[2]) + 0.5 + F[1] * D, F[0], F[1]);
  var t = spNewTable(type, pid, fr);
  var ok = spBuild(t);
  if (!ok) { spRemoveTable(t); spMsgT(pid, SPC_LOSE, "buildFail"); return null; }
  own[type] = t.id;
  if (SP_HOOKS.changed) spSafe(SP_HOOKS.changed, null);
  return t;
}

// ---- HUD (RightInfoText) -------------------------------------------------------------------
function spSetHud(pid, text) {
  var d = spP(pid);
  if (d.hud === text) return;
  d.hud = text;
  spSafe(function () { api.setClientOption(pid, "RightInfoText", text); }, null);
}
// Each type's hud(t, pid) returns lines, or null when pid is not at that table.
// While a player is at a table the sports HUD owns RightInfoText (hudOn);
// when they walk away it is handed back (SP_HOOKS.hudReleased) or cleared.
function spHudActive(pid) { return !!(SP_P[pid] && SP_P[pid].hudOn); }
function spHudTick() {
  var ids = spPlayerIds();
  for (var i = 0; i < ids.length; i++) {
    var pid = ids[i], d = spP(pid), lines = null;
    if (SP_HOOKS.hudBlocked && spSafe(function () { return SP_HOOKS.hudBlocked(pid); }, false)) { d.hudOn = false; d.hud = null; continue; }
    for (var id in SP_TABLES) {
      var t = SP_TABLES[id], def = SP_TYPES[t.type];
      if (t.asleep) continue;
      lines = def.hud ? spSafe(function () { return def.hud(t, pid); }, null) : null;
      if (lines) { lines = lines.filter(function (s) { return s !== ""; }).concat(spLobbyHud(t, pid)); break; }
    }
    if (lines) {
      if (!d.hudOn) { d.hudOn = true; d.hud = null; }
      spSetHud(pid, lines.join("\n"));
    } else if (d.hudOn) {
      d.hudOn = false; d.hud = null;
      if (SP_HOOKS.hudReleased) spSafe(function () { SP_HOOKS.hudReleased(pid); }, null);
      else spSetHud(pid, "");
    }
  }
}
// Cached player positions (read every PLAYER_SCAN_MS)
var SP_SCAN_AT = 0;
function spScanPlayers(now) {
  if (now - SP_SCAN_AT < SP_CONFIG.PLAYER_SCAN_MS) return;
  SP_SCAN_AT = now;
  var ids = spPlayerIds();
  for (var i = 0; i < ids.length; i++) spP(ids[i]).pos = spPos(ids[i]);
}
// Local position of a player (from the scan cache) or null when far above / below
function spLocalOf(t, pid) {
  var p = spP(pid).pos;
  if (!p || Math.abs(p[1] - t.fr.oy) > 3) return null;
  return spToLocal(t.fr, p[0], p[2]);
}

// ---- Shared strings ---------------------------------------------------------------------------
SP_STR.en.meshLimit = "Not enough mesh room (needs {0}, free {1}). Remove a table first.";
SP_STR.jp.meshLimit = "メッシュの空きが足りません (必要 {0}, 空き {1})。先に台を撤去してください。";
SP_STR.en.buildFail = "Could not build the table here. See /sport_errors.";
SP_STR.jp.buildFail = "ここには台を作れませんでした。/sport_errors を見てください。";
