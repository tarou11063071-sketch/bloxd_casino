// ---- glue: the placed tables stay when the world code stops or is replaced ---------------
// Included in the casino build (after the sports code, before glue/casino_sports.js).
// Saving a new world code starts it from nothing, but the old meshes and blocks stay in the
// world (onClose is only promised when the lobby shuts down). So what is saved is WHERE every
// table stands (+ the ids of its meshes), in the player data of the online players. The new
// code deletes the old meshes and builds the tables again, one per tick; blocks that a table
// left there are taken over (RESTORE_MODE). An entry stays in the list until it really stands.
var PERSIST_KEY = "casino_world_v1";          // {"v": time, "r": run, "m": [[type, x, y, z, fx, fz, dealer]], "s": [[type, x, y, z, fx, fz, [[x, y, z, old block]]]]}
var PERSIST_IDS_KEY = "casino_world_ids";     // mesh ids (and "mob:id:x:y:z" dealers) of the last run
var PERSIST_CONFIG = { FLUSH_MS: 200, IDS_MS: 1000, IDS_PLAYERS: 3, CLEAN_PER_TICK: 40, RETRY_MS: 5000, ENABLED: true };
var PERSIST = { run: Math.random().toString(36).slice(2), stamp: 0, dirty: false, flushAt: 0, idsAt: 0, idsText: "", restored: false, restoring: false, closing: false,
                queue: [], clean: [], last: null, busy: false };

function persistSafe(fn, fb) { try { return fn(); } catch (e) { return fb; } }
function persistPids() { return persistSafe(function () { return api.getPlayerIds(); }, []) || []; }

PERSIST_HOOKS.changed = function () { if (!PERSIST.busy && !PERSIST.closing) PERSIST.dirty = true; };
SP_HOOKS.changed = PERSIST_HOOKS.changed;
SP_CONFIG.REMOVE_ON_LEAVE = false;            // placed tables stay when their owner leaves and comes back

function persistSnapshot() {
  var m = [], s = [], id, i;
  for (id in ACTIVE_MACHINES) {
    var a = ACTIVE_MACHINES[id];
    if (a.dead) continue;
    m.push([a.type, a.origin[0], a.origin[1], a.origin[2], a.frame.Fx, a.frame.Fz, a.dealer || a.wantDealer ? 1 : 0]);
  }
  for (id in SP_TABLES) {
    var t = SP_TABLES[id], old = [];
    if (t.dead) continue;
    for (i = 0; i < t.blocks.length; i++) if (t.blocks[i].orig !== "Air") old.push([t.blocks[i].x, t.blocks[i].y, t.blocks[i].z, t.blocks[i].orig]);
    if (!t.blocks.length && t.origs) for (var ok in t.origs) old.push(ok.split(",").map(Number).concat([t.origs[ok]]));     // put back, but not built yet
    s.push([t.type, t.fr.ox, t.fr.oy, t.fr.oz, t.fr.Fx, t.fr.Fz].concat(old.length ? [old] : []));
  }
  for (i = 0; i < PERSIST.queue.length; i++) {                 // not built yet: must not get lost
    var q = PERSIST.queue[i];
    if (!persistStands(q)) (q.k === "m" ? m : s).push(q.a);
  }
  return { v: PERSIST.stamp, r: PERSIST.run, m: m, s: s };
}
// Is there a table of this type at this place already?
function persistStands(q) {
  var id, a = q.a;
  if (q.k === "m") { for (id in ACTIVE_MACHINES) { var m = ACTIVE_MACHINES[id]; if (!m.dead && m.type === a[0] && m.origin[0] === a[1] && m.origin[1] === a[2] && m.origin[2] === a[3]) return true; } }
  else for (id in SP_TABLES) { var t = SP_TABLES[id]; if (!t.dead && t.type === a[0] && t.fr.ox === a[1] && t.fr.oy === a[2] && t.fr.oz === a[3]) return true; }
  return false;
}

function persistWrite(pids, text, key) {
  for (var i = 0; i < pids.length; i++) { var pid = pids[i]; persistSafe(function () { api.setPlayerDbValue(pid, key, text); }, null); }
}
function persistSaveList(now) {
  PERSIST.dirty = false; PERSIST.flushAt = now;
  PERSIST.stamp = Math.max(now, PERSIST.stamp + 1);
  PERSIST.last = JSON.stringify(persistSnapshot());
  persistWrite(persistPids(), PERSIST.last, PERSIST_KEY);
}
function persistSaveIds(now) {                                 // lets the next run clean up
  PERSIST.idsAt = now;
  var ids = PERSIST.clean.slice(), k;
  for (k in MESH) ids.push(k);
  for (k in SP_MESH_OWNER) ids.push(k);
  for (k in ACTIVE_MACHINES) {
    var d = ACTIVE_MACHINES[k].dealer;
    if (d && d.mob !== undefined && d.pos) ids.push("mob:" + d.mob + ":" + d.pos.map(function (v) { return Math.round(v * 10) / 10; }).join(":"));
  }
  var pids = persistPids().slice(0, PERSIST_CONFIG.IDS_PLAYERS), txt = JSON.stringify(ids), key = pids.join() + txt;
  if (key !== PERSIST.idsText) { PERSIST.idsText = key; persistWrite(pids, txt, PERSIST_IDS_KEY); }
}
function persistFlush(now) {
  if (!PERSIST_CONFIG.ENABLED || PERSIST.closing) return;
  if (PERSIST.dirty && now - PERSIST.flushAt >= PERSIST_CONFIG.FLUSH_MS) persistSaveList(now);
  if (now - PERSIST.idsAt >= PERSIST_CONFIG.IDS_MS) persistSaveIds(now);
}

// newest list of an earlier run among the given players
function persistRead(pids) {
  var best = null;
  for (var i = 0; i < pids.length; i++) {
    var pid = pids[i];
    var raw = persistSafe(function () { return api.getPlayerDbValue(pid, PERSIST_KEY); }, null);
    if (!raw || typeof raw !== "string") continue;
    var d = persistSafe(function () { return JSON.parse(raw); }, null);
    if (d && typeof d.v === "number" && d.r !== PERSIST.run && (!best || d.v > best.v)) best = d;
  }
  return best;
}

// ---- meshes of the old code -------------------------------------------------------------
function persistOwned(id) {
  if (MESH[id] || SP_MESH_OWNER[id]) return true;
  for (var i = 0; i < MESH_TEST.length; i++) if (String(MESH_TEST[i].id) === String(id)) return true;
  return false;
}
function persistDelete(id) {
  if (persistOwned(id)) return false;
  var ok = persistSafe(function () { return api.deleteMeshEntity(id); }, false);
  if (ok !== true && typeof id === "string" && /^-?\d+$/.test(id)) ok = persistSafe(function () { return api.deleteMeshEntity(Number(id)); }, false);
  return ok === true;
}
function persistReadIds(pids) {
  var done = {}, i, j;
  for (i = 0; i < PERSIST.clean.length; i++) done[PERSIST.clean[i]] = true;
  for (i = 0; i < pids.length; i++) {
    var pid = pids[i];
    var raw = persistSafe(function () { return api.getPlayerDbValue(pid, PERSIST_IDS_KEY); }, null);
    var list = persistSafe(function () { return JSON.parse(raw || "[]"); }, []) || [];
    for (j = 0; j < list.length; j++) if (!done[list[j]]) { done[list[j]] = true; PERSIST.clean.push(list[j]); }
  }
}
function persistCleanOne(id) {
  var x = /^mob:(.+):([^:]+):([^:]+):([^:]+)$/.exec(String(id));
  if (!x) { persistDelete(id); return; }
  for (var k in ACTIVE_MACHINES) { var d = ACTIVE_MACHINES[k].dealer; if (d && String(d.mob) === x[1]) return; }
  var p = persistSafe(function () { return api.getPosition(x[1]); }, null);        // only when it still stands at the table
  if (p && Math.abs(p[0] - x[2]) + Math.abs(p[1] - x[3]) + Math.abs(p[2] - x[4]) < 3) despawnMob(x[1]);
}
// Meshes in this box that no table of this run owns (their ids were not saved in time)
function persistSweep(lo, hi) {
  var ids = persistSafe(function () { return api.getEntitiesInRect(lo, hi); }, []) || [], skip = {}, n = 0, i;
  var no = persistPids().concat(persistSafe(function () { return api.getMobIds(); }, []) || []);
  for (i = 0; i < no.length; i++) skip[no[i]] = true;
  for (i = 0; i < ids.length; i++) if (!skip[ids[i]] && persistDelete(ids[i])) n++;
  return n;
}
PERSIST_HOOKS.sweep = persistSweep;

// Called for the players present: restore once per run, and pass the newest list on to everybody
function persistLoad(joiner) {
  if (!PERSIST_CONFIG.ENABLED || PERSIST.closing) return;
  var pids = persistPids(), i;
  if (pids.indexOf(joiner) < 0) pids.push(joiner);
  if (!PERSIST.restored) {
    var best = persistRead(pids);
    persistReadIds(pids);
    if (best) {                                            // tables placed in this run before the list arrived stay too
      PERSIST.restored = true;
      PERSIST.stamp = Math.max(PERSIST.stamp, best.v);
      PERSIST.owner = joiner;
      for (i = 0; i < (best.m || []).length; i++) PERSIST.queue.push({ k: "m", a: best.m[i], at: 0, tries: 0 });
      for (i = 0; i < (best.s || []).length; i++) PERSIST.queue.push({ k: "s", a: best.s[i], at: 0, tries: 0 });
      PERSIST.restoring = PERSIST.queue.length > 0;
      PERSIST.dirty = true;
      return;
    }
  }
  if (PERSIST.last) persistWrite([joiner], PERSIST.last, PERSIST_KEY);      // older or no list: gets the current one
}

function persistRestoreTick(now) {
  var n, i;
  if (PERSIST.clean.length) {                              // first the old meshes: they use up the room limit
    for (n = 0; n < PERSIST_CONFIG.CLEAN_PER_TICK && PERSIST.clean.length; n++) persistCleanOne(PERSIST.clean.pop());
    return;
  }
  if (!PERSIST.restoring) return;
  for (i = 0; i < PERSIST.queue.length && PERSIST.queue[i].at > now; i++) {}
  var q = PERSIST.queue[i];
  if (!q) { PERSIST.restoring = PERSIST.queue.length > 0; return; }
  if (persistStands(q)) { PERSIST.queue.splice(i, 1); return; }
  q.tries++; q.at = now + (q.tries < 3 ? 300 : PERSIST_CONFIG.RETRY_MS);     // set first: the game may stop this tick
  var a = q.a, R = q.k === "m" ? 5 : 24;                             // a bowling lane is long
  persistSweep([a[1] - R, a[2] - 1, a[3] - R], [a[1] + R, a[2] + 7, a[3] + R]);
  PERSIST.busy = true;
  if (q.k === "m") {
    RESTORE_MODE = true;
    var r = placeMachine(a[0], a[1], a[2], a[3], a[4], a[5]);
    RESTORE_MODE = false;
    if (r.machine && a[6] && !r.machine.dealer) { if (r.machine.pending) r.machine.wantDealer = true; else addDealer(r.machine); }
  } else {
    var old = {}, L = a[6] || [];
    for (i = 0; i < L.length; i++) old[L[i][0] + "," + L[i][1] + "," + L[i][2]] = L[i][3];
    spRestoreTable(PERSIST.owner, a[0], a[1], a[2], a[3], a[4], a[5], old);
  }
  PERSIST.busy = false;
  if (persistStands(q)) { i = PERSIST.queue.indexOf(q); if (i >= 0) PERSIST.queue.splice(i, 1); }
}
// /remove_all also drops the machines that still wait to be put back
var _persistRemoveAll0 = removeAllMachines;
removeAllMachines = function () {
  if (!PERSIST.closing) { PERSIST.queue = PERSIST.queue.filter(function (q) { return q.k !== "m"; }); PERSIST.dirty = true; }
  return _persistRemoveAll0();
};

var _persistTick0 = CASINO_CB.tick;
CASINO_CB.tick = function (ms) {
  _persistTick0(ms);
  var now = Date.now();
  PERSIST.busy = false;
  if (!PERSIST.tickLoaded) {                        // players who were here before the first tick
    var ids = persistPids();
    if (ids.length) { PERSIST.tickLoaded = true; persistLoad(ids[0]); }
  }
  safeCall(function () { persistRestoreTick(now); }, null);
  safeCall(function () { persistFlush(now); }, null);
};
var _persistJoin0 = CASINO_CB.onPlayerJoin;
CASINO_CB.onPlayerJoin = function (pid) { _persistJoin0(pid); persistLoad(pid); };
// Closing: save a pending change first, then freeze the list (removing tables on close is not "removed")
function persistPrepareClose() {
  if (PERSIST.closing) return;
  if (PERSIST.dirty) persistSaveList(Date.now());
  persistSaveIds(Date.now());                      // deleting may be cut short: the next run tries these again
  PERSIST.closing = true;
}
var _persistClose0 = CASINO_CB.onClose, _persistSportsClose0 = SPORTS_CB.onClose;
CASINO_CB.onClose = function () { persistPrepareClose(); _persistClose0(); };
SPORTS_CB.onClose = function () { persistPrepareClose(); _persistSportsClose0(); };
