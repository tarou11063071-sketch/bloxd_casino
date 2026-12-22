// ---- glue: the placed tables stay when the world code stops and starts again -------------
// Included in the casino build (after the sports code, before glue/casino_sports.js).
// Meshes cannot outlive the code, so what is saved is WHERE every table stands. The list
// (casino machines + sports tables) is written to the player data of every online player;
// when the code starts again, the first player to join gets it read back and the tables
// are built again, a few per tick. A closing world code does not change the saved list.
var PERSIST_KEY = "casino_world_v1";          // {"v": time, "m": [[type, x, y, z, fx, fz, dealer]], "s": [[type, x, y, z, fx, fz]]}
var PERSIST_IDS_KEY = "casino_world_ids";     // mesh ids of the last run (deleted before restoring when they still exist)
var PERSIST_CONFIG = { FLUSH_MS: 1500, IDS_MS: 5000, PER_TICK: 2, ENABLED: true };
var PERSIST = { stamp: 0, dirty: false, flushAt: 0, idsAt: 0, idsText: "", restored: false, restoring: false, closing: false, queue: [], last: null };

function persistSafe(fn, fb) { try { return fn(); } catch (e) { return fb; } }
function persistPids() { return persistSafe(function () { return api.getPlayerIds(); }, []) || []; }

PERSIST_HOOKS.changed = function () { if (!PERSIST.restoring && !PERSIST.closing) PERSIST.dirty = true; };
SP_HOOKS.changed = PERSIST_HOOKS.changed;

function persistSnapshot() {
  var m = [], s = [], id;
  for (id in ACTIVE_MACHINES) {
    var a = ACTIVE_MACHINES[id];
    if (a.dead) continue;
    m.push([a.type, a.origin[0], a.origin[1], a.origin[2], a.frame.Fx, a.frame.Fz, a.dealer || a.wantDealer ? 1 : 0]);
  }
  for (id in SP_TABLES) {
    var t = SP_TABLES[id];
    if (t.dead) continue;
    s.push([t.type, t.fr.ox, t.fr.oy, t.fr.oz, t.fr.Fx, t.fr.Fz]);
  }
  return { v: PERSIST.stamp, m: m, s: s };
}

function persistWrite(pids, text, key) {
  for (var i = 0; i < pids.length; i++) { var pid = pids[i]; persistSafe(function () { api.setPlayerDbValue(pid, key, text); }, null); }
}

function persistFlush(now) {
  if (!PERSIST_CONFIG.ENABLED || PERSIST.closing || PERSIST.restoring) return;
  if (PERSIST.dirty && now - PERSIST.flushAt >= PERSIST_CONFIG.FLUSH_MS) {
    PERSIST.dirty = false; PERSIST.flushAt = now;
    PERSIST.stamp = Math.max(now, PERSIST.stamp + 1);
    var snap = persistSnapshot();
    PERSIST.last = JSON.stringify(snap);
    persistWrite(persistPids(), PERSIST.last, PERSIST_KEY);
  }
  if (now - PERSIST.idsAt >= PERSIST_CONFIG.IDS_MS) {          // mesh ids: lets the next run clean up leftovers
    PERSIST.idsAt = now;
    var ids = [], k;
    for (k in MESH) ids.push(k);
    for (k in SP_MESH_OWNER) ids.push(k);
    var txt = JSON.stringify(ids);
    if (txt !== PERSIST.idsText) { PERSIST.idsText = txt; persistWrite(persistPids(), txt, PERSIST_IDS_KEY); }
  }
}

// newest saved list among the given players
function persistRead(pids) {
  var best = null;
  for (var i = 0; i < pids.length; i++) {
    var pid = pids[i];
    var raw = persistSafe(function () { return api.getPlayerDbValue(pid, PERSIST_KEY); }, null);
    if (!raw || typeof raw !== "string") continue;
    var d = persistSafe(function () { return JSON.parse(raw); }, null);
    if (d && typeof d.v === "number" && (!best || d.v > best.v)) { best = d; best.raw = raw; best.pid = pid; }
  }
  return best;
}

function persistCleanLeftovers(pids) {
  if (MESH_COUNT !== 0 || SP_MESH_COUNT !== 0) return 0;      // something was built already: ids may be new ones
  var done = {}, n = 0;
  for (var i = 0; i < pids.length; i++) {
    var pid = pids[i];
    var raw = persistSafe(function () { return api.getPlayerDbValue(pid, PERSIST_IDS_KEY); }, null);
    var list = persistSafe(function () { return JSON.parse(raw || "[]"); }, []) || [];
    for (var j = 0; j < list.length; j++) {
      var id = list[j];
      if (done[id]) continue;
      done[id] = true;
      persistSafe(function () { api.deleteMeshEntity(id); }, null);     // already gone: fine
      n++;
    }
  }
  return n;
}

// Called for the players present: restore once per run, and pass the newest list on to everybody
function persistLoad(joiner) {
  if (!PERSIST_CONFIG.ENABLED || PERSIST.closing) return;
  var pids = persistPids();
  if (pids.indexOf(joiner) < 0) pids.push(joiner);
  var best = persistRead(pids);
  if (!PERSIST.restored) {
    if (best && !PERSIST.dirty && PERSIST.stamp === 0) {        // nothing was placed in this run yet (a first joiner with no list does not count)
      PERSIST.restored = true;
      persistCleanLeftovers(pids);
      PERSIST.stamp = best.v;
      PERSIST.last = best.raw;
      PERSIST.restoring = true;
      PERSIST.owner = joiner;
      var i;
      for (i = 0; i < (best.m || []).length; i++) PERSIST.queue.push({ k: "m", a: best.m[i] });
      for (i = 0; i < (best.s || []).length; i++) PERSIST.queue.push({ k: "s", a: best.s[i] });
      persistWrite(pids, best.raw, PERSIST_KEY);
      return;
    }
  }
  // a player with an older (or no) list gets the current one
  if (PERSIST.last && (!best || best.v < PERSIST.stamp)) persistWrite([joiner], PERSIST.last, PERSIST_KEY);
}

function persistRestoreTick() {
  if (!PERSIST.restoring) return;
  for (var n = 0; n < PERSIST_CONFIG.PER_TICK && PERSIST.queue.length; n++) {
    var q = PERSIST.queue.shift(), a = q.a;
    if (q.k === "m") {
      var r = placeMachine(a[0], a[1], a[2], a[3], a[4], a[5]);
      if (r.machine && a[6] && !r.machine.dealer) { if (r.machine.pending) r.machine.wantDealer = true; else addDealer(r.machine); }
    } else {
      spRestoreTable(PERSIST.owner, a[0], a[1], a[2], a[3], a[4], a[5]);
    }
  }
  if (!PERSIST.queue.length) PERSIST.restoring = false;
}

var _persistTick0 = CASINO_CB.tick;
CASINO_CB.tick = function (ms) {
  _persistTick0(ms);
  var now = Date.now();
  if (!PERSIST.tickLoaded) {                        // players who were here before the first tick
    var ids = persistPids();
    if (ids.length) { PERSIST.tickLoaded = true; persistLoad(ids[0]); }
  }
  persistRestoreTick();
  persistFlush(now);
};
var _persistJoin0 = CASINO_CB.onPlayerJoin;
CASINO_CB.onPlayerJoin = function (pid) { _persistJoin0(pid); persistLoad(pid); };
// Closing: save a pending change first, then freeze the list (removing tables on close is not "removed")
function persistPrepareClose() {
  if (PERSIST.closing) return;
  if (PERSIST.dirty && !PERSIST.restoring) { PERSIST.dirty = false; PERSIST.stamp = Math.max(Date.now(), PERSIST.stamp + 1); persistWrite(persistPids(), JSON.stringify(persistSnapshot()), PERSIST_KEY); }
  PERSIST.closing = true;
  persistWrite(persistPids(), "[]", PERSIST_IDS_KEY);
}
var _persistClose0 = CASINO_CB.onClose, _persistSportsClose0 = SPORTS_CB.onClose;
CASINO_CB.onClose = function () { persistPrepareClose(); _persistClose0(); };
SPORTS_CB.onClose = function () { persistPrepareClose(); _persistSportsClose0(); };
