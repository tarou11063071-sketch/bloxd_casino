// ============================================================================
// 06_manager_main.js  -  ACTIVE_MACHINES manager, place / remove, commands,
//                        engine callbacks (tick, join, leave, click ...)
// ============================================================================

var ACTIVE_MACHINES = {};      // id -> Machine
var PERSIST_HOOKS = { changed: null, sweep: null };    // glue/persist.js: called when a machine is placed or removed
var MACHINE_COUNTERS = {};     // type -> last number used

// est = reserved mesh budget per machine (static meshes + worst-case cards)
// Static mesh counts: slot 71, roulette 65 (+ 8 for the result panel; the numbers on the pockets are optional, see ROU_NUM_EST), bj 37, highlow 66, poker 26, cashier 19 (card tables also: 9 per card, the recruiting sign about 65).
// Card tables reserve room for typical card counts (about 9 meshes per card).
var MACHINE_TYPES = {
  slot:     { build: buildSlot,      est: 71, name: "Slot Machine" },
  bslot:    { build: buildBlockSlot, est: 8,  name: "Block Slot" },          // real-block reels, 6 meshes
  roulette: { build: buildRoulette,  est: 75, name: "Roulette" },          // + 5 chip markers
  bj:       { build: buildBlackjack, est: 40 + 3 * CARD_MESH_EST, grid: true, name: "Blackjack" },        // + the recruiting sign (about 65) while it is up
  highlow:  { build: buildHighLow,   est: 70 + 2 * CARD_MESH_EST, grid: true, name: "High & Low" },
  poker:    { build: buildPoker,     est: 30 + 5 * CARD_MESH_EST, grid: true, name: "Video Poker" },
  cashier:  { build: buildCashier,   est: 19, name: "Cashier" }
};
var TYPE_ALIAS = {
  slot: "slot", slots: "slot", bslot: "bslot", blockslot: "bslot", block_slot: "bslot", roulette: "roulette", rou: "roulette",
  bj: "bj", blackjack: "bj", highlow: "highlow", hl: "highlow", high_low: "highlow",
  poker: "poker", videopoker: "poker", vp: "poker", cashier: "cashier", exchange: "cashier"
};

function reservedMeshes() {
  var n = 0;
  for (var id in ACTIVE_MACHINES) {
    var am = ACTIVE_MACHINES[id];
    if (!am.sleeping) n += am.est || MACHINE_TYPES[am.type].est;      // sleeping machines have no meshes
  }
  return n;
}

// fx, fz = cardinal direction the machine FRONT looks toward
function placeMachine(type, ox, oy, oz, fx, fz) {
  var def = MACHINE_TYPES[type];
  if (!def) return { error: "type" };
  if (def.grid) { ox = Math.floor(ox) + 0.5; oz = Math.floor(oz) + 0.5; }     // body = whole blocks: keep it on the block grid
  if (Math.max(MESH_COUNT, reservedMeshes()) + def.est > CONFIG.MESH_HARD_LIMIT) makeRoomForMachine(def.est, ox, oy, oz);
  var full = reservedMeshes() + def.est > CONFIG.MESH_HARD_LIMIT;
  if (full && !CONFIG.CULL) return { error: "limit" };
  var n = (MACHINE_COUNTERS[type] || 0) + 1;
  while (ACTIVE_MACHINES[type + "_" + n]) n++;
  MACHINE_COUNTERS[type] = n;
  var id = type + "_" + n;
  var m = new Machine(type, id, makeFrame(ox, oy, oz, fx, fz));
  m.origin = [ox, oy, oz];
  m.restored = RESTORE_MODE;
  ACTIVE_MACHINES[id] = m;
  if (full) {                                              // everything else is in use: placed asleep, built as soon as there is room
    m.sleeping = true; m.pending = true; m.est = def.est;
    if (PERSIST_HOOKS.changed) safeCall(PERSIST_HOOKS.changed, null);
    return { machine: m };
  }
  m.building = m.partial = true;                           // partial stays true when the game stops the callback halfway
  var ok = safeCall(function () { def.build(m); return true; }, false);
  m.building = false;
  m.est = Math.max(m.meshCount(), def.est - (m.blocksSaved || 0));
  if (!ok || m.meshCount() === 0) {
    m.partial = false;
    removeMachine(id);
    return { error: ok ? "create" : "build" };
  }
  finishMachine(m);
  m.partial = false;
  if (PERSIST_HOOKS.changed) safeCall(PERSIST_HOOKS.changed, null);
  return { machine: m };
}

function finishMachine(m) {                                 // once, after the first build
  m.pending = false;
  if (CONFIG.COLLISION && !m.noCollision) addCollision(m);
  if ((DEALER_CONFIG.AUTO || m.wantDealer) && DEALER_SPOTS[m.type]) addDealer(m);
  m.wantDealer = false;
  m.finished = true;
}
// The game stops a callback that takes too long. A machine that was being built then is
// taken down and built again later, one machine at a time.
function repairHalfBuilt(now) {
  for (var id in ACTIVE_MACHINES) {
    var m = ACTIVE_MACHINES[id];
    if (!m.partial || m.dead) continue;
    m.building = m.partial = false;
    for (var k in m.meshes) deleteBoxMesh(m.meshes[k]);
    m.meshes = {};
    m.queue = [];
    if (m.dealer && m.dealer.meshes) m.dealer.meshes = [];
    m.sleeping = true;
    m.pending = !m.finished;
    m.stops = (m.stops || 0) + 1;
    m.retryAt = now + (m.stops > 3 ? 5000 : 200);
    CONFIG.CULL_WAKE_PER_CHECK = 1;
  }
}

// ---- View culling: meshes go to the tables that players look at -----------------------
// Sleep = delete the meshes (the hitbox blocks, furniture and the dealer stay); wake = build again.
// Only idle machines sleep, so no game state is lost (a rebuilt machine starts a fresh round).
function machineIdle(m) {
  if (m.dead || m.type === "bslot") return false;           // block slot has real blocks, nothing to save
  if (m.owner !== null && m.owner !== undefined) return false;
  if (m.roundActive || m.queue.length) return false;
  if (m.phase && m.phase !== "open") return false;          // roulette countdown / spin / result
  if (m.bets) for (var k in m.bets) return false;
  if (m.seats && m.seats.length) return false;              // card tables with seated players
  return true;
}
function sleepMachine(m) {
  if (m.sleeping || !machineIdle(m)) return false;
  for (var k in m.meshes) deleteBoxMesh(m.meshes[k]);
  m.meshes = {};
  m.sleeping = true;
  return true;
}
function wakeMachine(m) {
  if (!m.sleeping || m.dead || (m.retryAt && Date.now() < m.retryAt)) return false;
  var def = MACHINE_TYPES[m.type];
  if (MESH_COUNT + (m.est || def.est) > CONFIG.MESH_HARD_LIMIT) shedDecor();
  if (MESH_COUNT + (m.est || def.est) > CONFIG.MESH_HARD_LIMIT) return false;
  m.sleeping = false;
  m.meshes = {};
  m.queue = [];
  m.roundActive = false;
  m.building = m.partial = true;                           // partial stays true when the game stops the callback halfway
  var ok = safeCall(function () { def.build(m); return true; }, false);
  m.building = false;
  if (ok && m.pending && m.meshCount()) { m.est = Math.max(m.meshCount(), def.est - (m.blocksSaved || 0)); finishMachine(m); }
  else if (ok && m.dealer && m.dealer.meshes && DEALER_SPOTS[m.type]) {       // mesh dealer: built again too
    var ds = DEALER_SPOTS[m.type];
    m.dealer.meshes = safeCall(function () { return buildMeshDealer(m, ds[0], ds[1]); }, []) || [];
  }
  m.partial = false;
  if (!ok || m.meshCount() === 0) {                            // could not build: stay asleep, try later
    for (var k in m.meshes) deleteBoxMesh(m.meshes[k]);
    m.meshes = {};
    m.sleeping = true;
    return false;
  }
  return true;
}
// Everybody's eyes: [{ p: position, dx, dz: horizontal view direction, any: looking straight up / down }]
function playerViews() {
  var ids = safeCall(function () { return api.getPlayerIds(); }, []) || [], out = [];
  for (var i = 0; i < ids.length; i++) {
    var pid = ids[i], v = null;
    var p = safeCall(function () { return api.getPosition(pid); }, null);
    if (!p) continue;
    var info = safeCall(function () { return api.getPlayerFacingInfo(pid); }, null), d = info && (info.dir || info.moveDir);
    var l = d ? Math.sqrt(d[0] * d[0] + d[2] * d[2]) : 0;
    v = { p: p, dx: l ? d[0] / l : 0, dz: l ? d[2] / l : 0, any: l < 0.25 };
    out.push(v);
  }
  return out;
}
var CULL_HALF_WIDTH = 4;                                    // half size of a table, for its angle in the view
// Who needs these meshes most? { cls: 1 = in view, 2 = near but behind, 3 = too far, d: distance,
//   s: score in that view (distance, a little more toward the edge of the view) }
function viewRank(pos, views, far) {
  var best = { cls: 3, d: 1e9, s: 1e9 };
  for (var i = 0; i < views.length; i++) {
    var v = views[i], dx = pos[0] - v.p[0], dy = pos[1] - v.p[1], dz = pos[2] - v.p[2];
    var d = Math.sqrt(dx * dx + dy * dy + dz * dz), h = Math.sqrt(dx * dx + dz * dz), cls = 3, ang = 0;
    if (d <= far) {
      cls = 2;
      if (v.any || h < CULL_HALF_WIDTH) cls = 1;
      else {
        ang = Math.acos(Math.max(-1, Math.min(1, (dx * v.dx + dz * v.dz) / h))) * 180 / Math.PI;
        if (ang <= CONFIG.CULL_VIEW_DEG + Math.atan(CULL_HALF_WIDTH / h) * 180 / Math.PI) cls = 1;
      }
    }
    if (cls < best.cls || (cls === best.cls && d + ang * 0.25 < best.s)) best = { cls: cls, d: d, s: d + ang * 0.25 };
  }
  return best;
}
// Other scripts (sports tables) add their things here: function -> list of
// { o: object (viewAt is kept on it), pos, sleeping, count: meshes now, cost, pinned: blocks, sleep(), wake() }
var CULL_EXTRA = [];
function cullItems() {
  var L = [], id;
  for (id in ACTIVE_MACHINES) {
    (function (m) {
      if (m.dead) return;
      var n = m.meshCount(), extra = m.numIds ? m.numIds.length : 0;       // numbers of the roulette: only when there is room
      L.push({ o: m, pos: m.origin, sleeping: !!m.sleeping, count: n, cost: m.sleeping ? (m.est || MACHINE_TYPES[m.type].est) : Math.max(m.est || 0, n - extra),
               pinned: CONFIG.CULL_NEAR, busy: !m.sleeping && !machineIdle(m),
               sleep: function () { return sleepMachine(m); }, wake: function () { return wakeMachine(m); } });
    })(ACTIVE_MACHINES[id]);
  }
  for (var i = 0; i < CULL_EXTRA.length; i++) L = L.concat(safeCall(CULL_EXTRA[i], []) || []);
  return L;
}
// A machine needs `need` meshes now: tables nobody looks at go to sleep first, then the farthest ones
function freeMeshes(need, ox, oy, oz, except, used) {
  if (used() + need <= CONFIG.MESH_HARD_LIMIT) return true;
  if (!CONFIG.CULL) return false;
  var L = cullItems(), views = playerViews(), i;
  L = L.filter(function (c) { return !c.sleeping && !c.busy && c.o !== except; });
  for (i = 0; i < L.length; i++) {
    var dx = L[i].pos[0] - ox, dy = L[i].pos[1] - oy, dz = L[i].pos[2] - oz;
    L[i].key = viewRank(L[i].pos, views, CONFIG.CULL_DIST).cls * 1e6 + Math.sqrt(dx * dx + dy * dy + dz * dz);
  }
  L.sort(function (a, b) { return b.key - a.key; });
  for (i = 0; i < L.length && used() + need > CONFIG.MESH_HARD_LIMIT; i++) {
    if (L[i].key < 2e6 && shedDecor() && used() + need <= CONFIG.MESH_HARD_LIMIT) break;     // before a table in view goes: the optional numbers
    L[i].sleep();
  }
  return used() + need <= CONFIG.MESH_HARD_LIMIT;
}
function makeRoomForMachine(need, ox, oy, oz) { freeMeshes(need, ox, oy, oz, null, function () { return Math.max(MESH_COUNT, reservedMeshes()); }); }

var _cullAt = 0, CULL_STAT = { view: 0, waiting: 0 };
function cullTick(now) {
  if (now - _cullAt < CONFIG.CULL_CHECK_MS) return;
  _cullAt = now;
  var L = cullItems(), views = playerViews(), i, c, counted = 0, wake = [], left = CONFIG.CULL_WAKE_PER_CHECK;
  CULL_STAT = { view: 0, waiting: 0 };
  if (!CONFIG.CULL) { for (i = 0; i < L.length; i++) if (L[i].sleeping) L[i].wake(); return; }
  for (i = 0; i < L.length; i++) {
    c = L[i];
    counted += c.count;
    var rk = viewRank(c.pos, views, CONFIG.CULL_DIST + (c.sleeping ? 0 : CONFIG.CULL_HYST));
    if (rk.cls === 1) { c.o.viewAt = now; CULL_STAT.view++; }
    else if (rk.cls === 2 && now - (c.o.viewAt || 0) < 1500) rk.cls = 1;                 // looked away a moment ago
    if (c.busy || rk.d <= c.pinned) rk.cls = 0;
    c.cls = rk.cls;
    c.key = rk.s;
  }
  // Several players: everybody's best table first, then everybody's second best ... (fair shares)
  if (views.length > 1) {
    for (i = 0; i < L.length; i++) L[i].key = 1e6;
    for (var v = 0; v < views.length; v++) {
      var mine = [], one = [views[v]];
      for (i = 0; i < L.length; i++) {
        var r1 = viewRank(L[i].pos, one, CONFIG.CULL_DIST + CONFIG.CULL_HYST);
        if (r1.cls < 3) mine.push({ c: L[i], s: r1.cls * 1e4 + r1.s - (L[i].sleeping ? 0 : 4) });
      }
      mine.sort(function (a, b) { return a.s - b.s; });
      for (i = 0; i < mine.length; i++) mine[i].c.key = Math.min(mine[i].c.key, i * 10);
    }
  }
  for (i = 0; i < L.length; i++) L[i].key += L[i].cls * 1e7 - (L[i].sleeping ? 0 : 4);      // equal: the one that stands there stays
  L.sort(function (a, b) { return a.key - b.key; });
  var room = CONFIG.MESH_HARD_LIMIT - Math.max(0, MESH_COUNT - counted), used = 0;
  for (i = 0; i < L.length; i++) {
    c = L[i];
    var keep = c.busy || (c.cls < 3 && used + c.cost <= room);
    if (keep) used += c.cost;
    if (keep && c.sleeping) wake.push(c);
    else if (!keep && !c.sleeping) c.sleep();
    if (!keep && c.cls < 2) CULL_STAT.waiting++;
  }
  for (i = 0; i < wake.length && left > 0; i++) if (wake[i].wake()) left--;
}

// ---- /mesh_test: how many meshes does ONE player see? ------------------------------------
// The docs say: only the nearest 100 of one kind (kind = "Box", or the block name of a BloxdBlock).
// 150 boxes (10 rows of 15) and three BloxdBlock samples stand in front of the player for 60 s.
var MESH_TEST = [];
function meshTestEnd() {
  for (var i = 0; i < MESH_TEST.length; i++) {
    (function (t) { if (t.box) deleteBoxMesh(t.id); else safeCall(function () { api.deleteMeshEntity(t.id); }, null); })(MESH_TEST[i]);
  }
  MESH_TEST = [];
}
function meshTest(pid) {
  meshTestEnd();
  var pos = safeCall(function () { return api.getPosition(pid); }, null);
  if (!pos) return 0;
  makeRoomForMachine(155, pos[0], pos[1], pos[2]);
  var f = playerFacing(pid), rx = -f[1], rz = f[0], COL = ["#e04040", "#f0f0f0"], names = ["White Wool", "Red Wool", "White Concrete"], n = 0;
  var put = function (id, r, y, box) {
    var x = pos[0] + f[0] * 6 + rx * r, z = pos[2] + f[1] * 6 + rz * r;
    MESH_TEST.push({ id: id, box: box, at: Date.now() });
    safeCall(function () { api.setPosition(id, x, y, z); }, null);
  };
  for (var row = 0; row < 10; row++) for (var c = 0; c < 15; c++) {
    var id = createBoxMesh(0.25, 0.25, 0.25, COL[row % 2]);
    if (id !== null) { n++; put(id, (c - 7) * 0.4, pos[1] + 0.3 + row * 0.35, true); }
  }
  for (var k = 0; k < names.length; k++) {
    (function (nm, i) {
      var b = safeCall(function () { return api.attemptCreateMeshEntity("BloxdBlock", { blockName: nm, size: [0.8, 0.4, 0.1] }, ""); }, null);
      if (b !== null && b !== undefined) put(b, (i - 1) * 1.2, pos[1] + 4.1, false);
    })(names[k], k);
  }
  return n;
}

// ---- Hitbox: meshes have no collision, so solid invisible blocks fill each body cell
var COLLISION_BLOCK = null;
function tryCollisionBlock(x, y, z) {
  var list = COLLISION_BLOCK ? [COLLISION_BLOCK] : CONFIG.COLLISION_BLOCKS;
  for (var i = 0; i < list.length; i++) {
    var name = list[i];
    safeCall(function () { api.setBlock(x, y, z, name); }, null);
    var got = safeCall(function () { return api.getBlock(x, y, z); }, null);
    if (got === name || (got && got !== "Air" && got !== 0)) { COLLISION_BLOCK = name; return true; }
  }
  return false;
}
function addCollision(m) {
  m.solid = [];
  var oy = Math.floor(m.frame.oy), done = {}, top = oy, cells = [];
  // footprint: every block cell the body touches (so the hitbox matches the look)
  for (var k in m.meshes) {
    var inf = MESH[m.meshes[k]];
    if (!inf || inf.h < 0.1) continue;
    top = Math.max(top, Math.ceil(inf.wy + inf.h / 2 - 0.05));
    if (inf.onPress) continue;
    var e = CONFIG.COLLISION_EDGE;
    for (var bx = Math.floor(inf.wx - inf.ww / 2 + e); bx <= Math.floor(inf.wx + inf.ww / 2 - e); bx++)
      for (var bz = Math.floor(inf.wz - inf.wd / 2 + e); bz <= Math.floor(inf.wz + inf.wd / 2 - e); bz++) {
        if (done[bx + "," + bz]) continue;
        // keep the front free: blocks there would catch the clicks meant for the buttons
        var fr = m.frame, dx = bx + 0.5 - fr.ox, dz = bz + 0.5 - fr.oz;
        if (dx * fr.Fx + dz * fr.Fz > CONFIG.COLLISION_FRONT) continue;
        done[bx + "," + bz] = true; cells.push([bx, bz]);
      }
  }
  // column from the floor up to the top + COLLISION_ABOVE: too high to jump onto
  var yMax = Math.max(top, oy + 1) + CONFIG.COLLISION_ABOVE;
  for (var i = 0; i < cells.length; i++)
    for (var by = oy; by < yMax; by++) {
      var x = cells[i][0], z = cells[i][1];
      var cur = safeCall(function () { return api.getBlock(x, by, z); }, "Air");
      if (cur && cur !== "Air" && cur !== 0) {                  // never replace real blocks
        if (isOwnOldBlock(m, [x, by, z], cur, CONFIG.COLLISION_BLOCKS)) ownCell(m, m.solid, [x, by, z]);
        continue;
      }
      if (tryCollisionBlock(x, by, z)) ownCell(m, m.solid, [x, by, z]);
    }
}
function clearCollision(m) {
  var s = m.solid || [];
  for (var i = 0; i < s.length; i++) {
    var c = s[i];
    safeCall(function () { api.setBlock(c[0], c[1], c[2], "Air"); }, null);
    freeCell(m, c);
  }
  m.solid = [];
}

function removeMachine(id) {
  var m = ACTIVE_MACHINES[id];
  if (!m) return false;
  // refund the running single-player bet (roulette refunds in its onDestroy)
  if (m.roundActive && m.owner !== null) {
    var refund = (m.type === "slot" || m.type === "bslot") ? m.spinBet : m.curBet;
    if (refund) giveChips(m.owner, refund);
  }
  clearCollision(m);
  m.destroy();
  delete ACTIVE_MACHINES[id];
  if (PERSIST_HOOKS.changed) safeCall(PERSIST_HOOKS.changed, null);
  for (var pid in PDATA) {
    if (PDATA[pid].activeMachine === id) { PDATA[pid].activeMachine = null; PDATA[pid].hudDirty = true; }
  }
  return true;
}

function removeAllMachines() {
  var n = 0;
  for (var id in ACTIVE_MACHINES) { removeMachine(id); n++; }
  MACHINE_COUNTERS = {};
  return n;
}

// ---- Player position / facing helpers ---------------------------------------
function playerFacing(pid) {
  var info = safeCall(function () { return api.getPlayerFacingInfo(pid); }, null);
  var d = (info && (info.dir || info.moveDir)) || [0, 0, 1];
  if (Math.abs(d[0]) > Math.abs(d[2])) return [d[0] > 0 ? 1 : -1, 0];
  return [0, d[2] >= 0 ? 1 : -1];
}
function rot90(v, turns) {
  var x = v[0], z = v[1];
  for (var i = 0; i < ((turns || 0) % 4 + 4) % 4; i++) { var t = x; x = -z; z = t; }
  return [x, z];
}
function snapHalf(v) { return Math.round(v * 2) / 2; }

// Place relative to a player: forward / right in blocks, turn in 90 deg steps
function placeForPlayer(pid, type, forward, right, turn) {
  var pos = safeCall(function () { return api.getPosition(pid); }, null);
  if (!pos) return { error: "pos" };
  var f = playerFacing(pid);             // player look direction
  var rgt = [f[1], -f[0]];              // same "right" as the machine local lx axis
  var ox = snapHalf(pos[0] + f[0] * forward + rgt[0] * right);
  var oz = snapHalf(pos[2] + f[1] * forward + rgt[1] * right);
  var front = rot90([-f[0], -f[1]], turn);   // machine front faces the player
  return placeMachine(type, ox, pos[1], oz, front[0], front[1]);
}

function nearestMachine(pid, maxDist) {
  var pos = safeCall(function () { return api.getPosition(pid); }, null);
  if (!pos) return null;
  var best = null, bd = maxDist * maxDist;
  for (var id in ACTIVE_MACHINES) {
    var o = ACTIVE_MACHINES[id].origin;
    var dx = o[0] - pos[0], dy = o[1] - pos[1], dz = o[2] - pos[2];
    var d2 = dx * dx + dy * dy + dz * dz;
    if (d2 < bd) { bd = d2; best = id; }
  }
  return best;
}

var FACING_VEC = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };   // N = -Z
var _fixedPlaced = false;
function placeFixedMachines() {
  _fixedPlaced = true;
  for (var i = 0; i < FIXED_MACHINES.length; i++) {
    var e = FIXED_MACHINES[i];
    var t = TYPE_ALIAS[e.type];
    var f = FACING_VEC[(e.facing || "S").toUpperCase()] || FACING_VEC.S;
    if (t && e.pos) placeMachine(t, e.pos[0], e.pos[1], e.pos[2], f[0], f[1]);
  }
}

// ---- Commands -------------------------------------------------------------
function isAdmin(pid) {
  if (!CONFIG.ADMIN_NAMES || CONFIG.ADMIN_NAMES.length === 0) return true;
  var name = playerName(pid);
  for (var i = 0; i < CONFIG.ADMIN_NAMES.length; i++) if (CONFIG.ADMIN_NAMES[i] === name) return true;
  return false;
}

function reportPlace(pid, type, res) {
  if (res.machine) { msgT(pid, C_WIN, "placed", MACHINE_TYPES[type].name, res.machine.id); return true; }
  if (res.error === "limit") msgT(pid, C_LOSE, "placeFail", reservedMeshes(), CONFIG.MESH_HARD_LIMIT);
  if (CASINO_ERRORS.length) msg(pid, "[DEBUG] " + CASINO_ERRORS[CASINO_ERRORS.length - 1] + "  (/casino_errors)", C_LOSE);
  if (res.error !== "limit") msg(pid, "[DEBUG] " + (res.error === "create" ? "attemptCreateMeshEntity returned no mesh" : "build failed: " + res.error) + "  -> try /casino_test", C_LOSE);
  return false;
}

function handleCommand(pid, command) {
  var raw = String(command || "").trim();
  if (raw.charAt(0) === "/") raw = raw.slice(1);
  var parts = raw.split(/\s+/);
  var cmd = (parts[0] || "").toLowerCase();
  var arg = (parts[1] || "").toLowerCase();
  var adminCmds = { place: 1, remove: 1, remove_near: 1, remove_all: 1, casino_clean: 1,
                    build_casino: 1, clear_casino: 1, setup_casino_tables: 1,
                    place_dealer: 1, remove_dealer: 1, dealer_all: 1, dealer_mode: 1, dealer_test: 1 };
  var i;

  // preset commands
  for (i = 0; i < PRESET_MACHINES.length; i++) {
    if (PRESET_MACHINES[i].command.toLowerCase() === cmd) {
      if (!isAdmin(pid)) { msgT(pid, C_LOSE, "noPerm"); return true; }
      var list = PRESET_MACHINES[i].machines, placed = 0;
      for (var j = 0; j < list.length; j++) {
        var e = list[j], t = TYPE_ALIAS[e.type];
        if (!t) continue;
        var r = placeForPlayer(pid, t, e.forward || 0, e.right || 0, e.turn || 0);
        if (r.machine) placed++;
        else if (r.error === "limit") { reportPlace(pid, t, r); break; }
      }
      msgT(pid, C_WIN, "presetDone", PRESET_MACHINES[i].command, placed);
      return true;
    }
  }

  if (adminCmds[cmd] && !isAdmin(pid)) { msgT(pid, C_LOSE, "noPerm"); return true; }
  if (casinoBuildCommand(pid, cmd, arg)) return true;    // building + 07_casino_setup.js
  if (dealerCommand(pid, cmd, arg, raw.slice(parts[0].length).trim())) return true;   // 06_dealer.js

  switch (cmd) {
    case "place": {
      var type = TYPE_ALIAS[arg];
      if (!type) { msgT(pid, C_LOSE, "unknownType"); return true; }
      reportPlace(pid, type, placeForPlayer(pid, type, CONFIG.PLACE_DISTANCE, 0, 0));
      return true;
    }
    case "remove": {
      var id = parts[1] || "";
      if (removeMachine(id)) msgT(pid, C_WIN, "removed", id);
      else msgT(pid, C_LOSE, "notFound", id);
      return true;
    }
    case "remove_near": {
      var near = nearestMachine(pid, 16);
      if (near && removeMachine(near)) msgT(pid, C_WIN, "removed", near);
      else msgT(pid, C_LOSE, "noneNear");
      return true;
    }
    case "remove_all": {
      msgT(pid, C_WIN, "removedAll", removeAllMachines());
      return true;
    }
    case "casino_sound": {               // on | off | vol <0-2> | test <name> [rate] | set <kind> <name> | list
      var sa = parts[1] || "";
      if (sa === "on") CONFIG.SFX = true;
      else if (sa === "off") CONFIG.SFX = false;
      else if (sa === "vol" && parseFloat(parts[2]) >= 0 && parseFloat(parts[2]) <= 2) CONFIG.SFX_VOLUME = parseFloat(parts[2]);
      else if (sa === "test" && parts[2]) {
        var was = CONFIG.SFX; CONFIG.SFX = true;
        safeCall(function () { api.playSound(pid, parts[2], 0.8 * CONFIG.SFX_VOLUME, parseFloat(parts[3]) || 1); }, null);
        CONFIG.SFX = was;
        msg(pid, "[SOUND] test '" + parts[2] + "'  (silence = this name does not exist)", C_SYS);
        return true;
      } else if (sa === "set" && parts[2] && parts[3]) SFX_NAMES[parts[2]] = parts[3];
      var nl = [];
      for (var sk in SFX_NAMES) nl.push(sk + "=" + SFX_NAMES[sk]);
      msg(pid, "[SOUND] " + (CONFIG.SFX ? "ON" : "OFF") + "  vol " + CONFIG.SFX_VOLUME + "  " + nl.join(" ") +
        "   (/casino_sound on|off|vol 0-2|test <name> [rate]|set <kind> <name>)", C_SYS);
      return true;
    }
    case "casino_cull": {                // only machines near a player have meshes: on | off | <distance>
      var cv = parseFloat(arg);
      if (arg === "off") CONFIG.CULL = false;
      else if (arg === "on") CONFIG.CULL = true;
      else if (cv >= 10 && cv <= 200) { CONFIG.CULL = true; CONFIG.CULL_DIST = cv; }
      var nsl = 0, nall = 0;
      for (var ck in ACTIVE_MACHINES) { nall++; if (ACTIVE_MACHINES[ck].sleeping) nsl++; }
      if (CULL_STAT.waiting) msg(pid, "[CULL] " + CULL_STAT.waiting + (P(pid).lang === "jp" ? " 台が視界の中にありますが、上限のため表示を待っています" : " table(s) in view wait for free meshes"), C_LOSE);
      msg(pid, "[CULL] in view " + CULL_STAT.view + "  " + (CONFIG.CULL ? "ON" : "OFF") + "  distance " + CONFIG.CULL_DIST + "  asleep " + nsl + "/" + nall +
        "  meshes " + MESH_COUNT + "/" + CONFIG.MESH_HARD_LIMIT + "   (/casino_cull on|off|10-200)", C_SYS);
      return true;
    }
    case "casino_sit": {                 // card tables: really sit on the chair (position + pose)
      if (arg === "on" || arg === "off") SEAT_CONFIG.SIT = arg === "on";
      if (!SEAT_CONFIG.SIT) for (var tk in ACTIVE_MACHINES) if (ACTIVE_MACHINES[tk].seats) tblAllStand(ACTIVE_MACHINES[tk]);
      msg(pid, "[SEAT] sitting on chairs " + (SEAT_CONFIG.SIT ? "ON" : "OFF") + "   (/casino_sit on|off)", C_SYS);
      return true;
    }
    case "casino_list": {
      var ids = [];
      for (var k in ACTIVE_MACHINES) ids.push(k);
      msgT(pid, C_SYS, "list", ids.length, MESH_COUNT, CONFIG.MESH_HARD_LIMIT, ids.join(", ") || "-");
      return true;
    }
    case "lang": {
      var d = P(pid);
      d.lang = (arg === "jp" || arg === "ja") ? "jp" : (arg === "en") ? "en" : (d.lang === "en" ? "jp" : "en");
      d.dirty = true; d.hudDirty = true;
      msgT(pid, C_SYS, "langSet");
      return true;
    }
    case "balance": {
      var b = P(pid);
      msgT(pid, C_SYS, "balance", fmtNum(b.coins), fmtNum(b.chips));
      return true;
    }
    case "casino_errors": {
      if (!CASINO_ERRORS.length) msg(pid, "[DEBUG] no errors", C_SYS);
      for (var ei = 0; ei < CASINO_ERRORS.length; ei++) msg(pid, "[DEBUG] " + CASINO_ERRORS[ei], C_LOSE);
      return true;
    }
    case "casino_test": {
      // 3 boxes above the player, one per color format: left hex / middle rgb01 / right rgb255
      var tp = safeCall(function () { return api.getPosition(pid); }, null);
      msg(pid, "[TEST] position: " + JSON.stringify(tp), C_SYS);
      var fmts = ["hex", "rgb01", "rgb255"], cols = ["#ff2020", "#20ff20", "#2060ff"];
      var keep = CONFIG.COLOR_FORMAT;
      for (var fi = 0; fi < 3; fi++) {
        CONFIG.COLOR_FORMAT = fmts[fi];
        var topts = { width: 1, height: 1, depth: 1, diffuseColor: meshColor(cols[fi]), emissiveColor: meshColor(cols[fi]), hideDist: CONFIG.MESH_HIDE_DIST };
        var tid = null, terr = "";
        try { tid = api.attemptCreateMeshEntity("Box", topts, ""); } catch (e1) { terr = String(e1 && e1.message || e1); }
        if (tid !== null && tid !== undefined && tp) {
          try { api.setPosition(tid, tp[0] - 2 + fi * 2, tp[1] + 3, tp[2]); } catch (e2) { terr += " setPosition: " + String(e2 && e2.message || e2); }
        }
        msg(pid, "[TEST] " + fmts[fi] + " (" + ["red", "green", "blue"][fi] + ") -> id " + JSON.stringify(tid) + (terr ? " ERROR: " + terr : ""), terr ? C_LOSE : C_SYS);
      }
      CONFIG.COLOR_FORMAT = keep;
      // size check: white 1x1x1 cube centered in the block 2 blocks in front of you
      if (tp) {
        var f2 = playerFacing(pid);
        var sid = createBoxMesh(1, 1, 1, "#ffffff", "#c0c0c0", null);
        if (sid !== null) {
          var bx = Math.floor(tp[0] + f2[0] * 2) + 0.5, bz = Math.floor(tp[2] + f2[1] * 2) + 0.5, by = Math.floor(tp[1]) + 0.5;
          safeCall(function () { api.setPosition(sid, bx, (CONFIG.MESH_ANCHOR === "bottom") ? by - 0.5 : by, bz); }, null);
          msg(pid, "[TEST] White cube in front of you should fill exactly ONE block on the ground. Bigger -> /casino_scale 0.5   Floating half a block / sunk half -> /casino_anchor", C_SYS);
        }
      }
      msg(pid, "[TEST] Look up. If only one color is visible, run /casino_color <hex|rgb01|rgb255>", C_SYS);
      return true;
    }
    case "casino_color": {
      if (arg !== "hex" && arg !== "rgb01" && arg !== "rgb255") { msg(pid, "/casino_color <hex|rgb01|rgb255>  now: " + CONFIG.COLOR_FORMAT, C_SYS); return true; }
      CONFIG.COLOR_FORMAT = arg;
      msg(pid, "COLOR_FORMAT = " + arg + "  (re-place machines: /remove_all then /place ...)", C_WIN);
      return true;
    }
    case "casino_scale": {
      var sv = parseFloat(arg);
      if (!(sv > 0)) { msg(pid, "/casino_scale <number>  now: " + CONFIG.MESH_SIZE_SCALE, C_SYS); return true; }
      CONFIG.MESH_SIZE_SCALE = sv;
      msg(pid, "MESH_SIZE_SCALE = " + sv + "  (re-place machines: /remove_all then /place ...)", C_WIN);
      return true;
    }
    case "casino_clean": {               // meshes that no table owns (left by an older world code), 100 blocks around
      var cp = safeCall(function () { return api.getPosition(pid); }, null);
      var cn = cp && PERSIST_HOOKS.sweep ? PERSIST_HOOKS.sweep([cp[0] - 100, cp[1] - 100, cp[2] - 100], [cp[0] + 100, cp[1] + 100, cp[2] + 100]) : 0;
      msg(pid, P(pid).lang === "jp" ? "[MESH] 持ち主のいない古いメッシュを " + cn + " 個消しました (周り100ブロック)" : "[MESH] removed " + cn + " leftover meshes (100 blocks around)", C_WIN);
      return true;
    }
    case "mesh_test": {                  // 150 boxes in front of you for 60 s: how many can you see?
      if (arg === "off") { meshTestEnd(); return true; }
      var mt = meshTest(pid);
      msg(pid, P(pid).lang === "jp" ? "[MESH] 前に " + mt + " 個の箱 (横15 x 縦10) と、上に板3枚を60秒出しました。全部見えるかを確認してください。 (/mesh_test off で消す)"
        : "[MESH] " + mt + " boxes (15 x 10) and 3 plates above them for 60 s: can you see all of them? (/mesh_test off)", C_SYS);
      return true;
    }
    case "mesh_limit": {
      // test how many meshes the game really allows: raise the script limits, then /place more
      var nl = parseInt(arg, 10);
      if (nl >= 50 && nl <= 5000) {
        var phoneShare = (typeof PHONE_CONFIG === "object") ? 60 : 0;
        CONFIG.MESH_HARD_LIMIT = nl - phoneShare;
        if (typeof PHONE_CONFIG === "object") PHONE_CONFIG.TOTAL_MESH_LIMIT = nl;
      }
      msg(pid, "[MESH] limit " + CONFIG.MESH_HARD_LIMIT + " (casino)  used " + MESH_COUNT +
        "   usage: /mesh_limit 1000 then /place slot again and again; when machines stop appearing, that is the game limit", C_SYS);
      return true;
    }
    case "casino_anchor": {
      if (arg !== "center" && arg !== "bottom") { msg(pid, "/casino_anchor <center|bottom>  now: " + CONFIG.MESH_ANCHOR, C_SYS); return true; }
      CONFIG.MESH_ANCHOR = arg;
      msg(pid, "MESH_ANCHOR = " + arg, C_WIN);
      return true;
    }
    case "casino":
    case "casino_help": {
      msgT(pid, C_SYS, "help1");
      msgT(pid, C_SYS, "help2");
      msgT(pid, C_SYS, "help3");
      msgT(pid, C_SYS, "help4");
      return true;
    }
  }
  return false;
}

// Callbacks are collected here; glue/*.js connects them to the engine.
var CASINO_CB = {};

// ============================================================================
// Engine callbacks
// ============================================================================
CASINO_CB.onPlayerJoin = function (playerId) {
  loadPlayer(playerId);
  updateHud(playerId);
  msgT(playerId, C_SYS, "help1");
};

CASINO_CB.onPlayerLeave = function (playerId) {
  for (var id in ACTIVE_MACHINES) {
    var m = ACTIVE_MACHINES[id];
    if (m.onPlayerLeave) safeCall(function () { m.onPlayerLeave(playerId); }, null);
  }
  savePlayer(playerId);
  delete PDATA[playerId];
};

CASINO_CB.playerCommand = function (playerId, command) {
  return handleCommand(playerId, command);
};

// Right click (main path). Returning "preventAction" stops block placing.
CASINO_CB.onPlayerAttemptAltAction = function (playerId, x, y, z, block, targetEId) {
  if (handleInteract(playerId, targetEId)) return "preventAction";
};
CASINO_CB.onPlayerAltAction = function (playerId, x, y, z, block, targetEId) {
  handleInteract(playerId, targetEId);
};
// Any click / tap: ray-pick fallback (cooldown prevents double handling)
CASINO_CB.onPlayerClick = function (playerId, wasAltClick, x, y, z, block, targetEId) {
  handleInteract(playerId, targetEId);
};
// Left click on a mesh: treat as a press and cancel the damage
CASINO_CB.onPlayerDamagingMeshEntity = function (playerId, damagedId) {
  if (MESH[damagedId]) {
    handleInteract(playerId, damagedId);
    return "preventDamage";
  }
};

var _tickBusy = false, _tickBusyAt = 0;
CASINO_CB.tick = function (ms) {
  var now = Date.now();
  if (_tickBusy && now - _tickBusyAt < 500) return;      // still set after that: the game stopped the last tick halfway
  _tickBusy = true; _tickBusyAt = now;
  RESTORE_MODE = false;
  repairHalfBuilt(now);
  safeCall(function () {
    if (!_fixedPlaced) {
      placeFixedMachines();
      var ids = safeCall(function () { return api.getPlayerIds(); }, []) || [];
      for (var i = 0; i < ids.length; i++) if (!PDATA[ids[i]]) { loadPlayer(ids[i]); tblPose(ids[i], "standing"); }   // was on a chair when the code was replaced
    }
    buildTick();                                         // BUILD_QUEUE: 400 blocks per tick
    for (var id in ACTIVE_MACHINES) {
      var m = ACTIVE_MACHINES[id];
      m.runQueue(now);
      if (!m.dead && !m.sleeping && m.tick) m.tick(now);
      if (!m.dead && m.dealer) dealerTick(m, now);
    }
    if (MESH_TEST.length && now - MESH_TEST[0].at > 60000) meshTestEnd();
    cullTick(now);
    sfxTick(now);
    flushHuds(now);
    flushDirtyPlayers(now);
  }, null);
  _tickBusy = false;
};

CASINO_CB.onClose = function () {
  meshTestEnd();
  removeAllMachines();
  for (var pid in PDATA) savePlayer(pid);
};
