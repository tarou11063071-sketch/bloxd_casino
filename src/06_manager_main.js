// ============================================================================
// 06_manager_main.js  -  ACTIVE_MACHINES manager, place / remove, commands,
//                        engine callbacks (tick, join, leave, click ...)
// ============================================================================

var ACTIVE_MACHINES = {};      // id -> Machine
var PERSIST_HOOKS = { changed: null };    // glue/persist.js: called when a machine is placed or removed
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
  if (reservedMeshes() + def.est > CONFIG.MESH_HARD_LIMIT) makeRoomForMachine(def.est, ox, oy, oz);
  if (reservedMeshes() + def.est > CONFIG.MESH_HARD_LIMIT) return { error: "limit" };
  var n = (MACHINE_COUNTERS[type] || 0) + 1;
  while (ACTIVE_MACHINES[type + "_" + n]) n++;
  MACHINE_COUNTERS[type] = n;
  var id = type + "_" + n;
  var m = new Machine(type, id, makeFrame(ox, oy, oz, fx, fz));
  m.origin = [ox, oy, oz];
  ACTIVE_MACHINES[id] = m;
  m.building = true;
  var ok = safeCall(function () { def.build(m); return true; }, false);
  m.building = false;
  m.est = Math.max(m.meshCount(), def.est - (m.blocksSaved || 0));
  if (!ok || m.meshCount() === 0) {
    removeMachine(id);
    return { error: ok ? "create" : "build" };
  }
  if (CONFIG.COLLISION && !m.noCollision) addCollision(m);
  if (DEALER_CONFIG.AUTO && DEALER_SPOTS[type]) addDealer(m);
  if (PERSIST_HOOKS.changed) safeCall(PERSIST_HOOKS.changed, null);
  return { machine: m };
}

// ---- Distance culling: only machines near a player have meshes ---------------------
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
  if (!m.sleeping || m.dead) return false;
  var def = MACHINE_TYPES[m.type];
  if (MESH_COUNT + (m.est || def.est) > CONFIG.MESH_HARD_LIMIT) shedDecor();
  if (MESH_COUNT + (m.est || def.est) > CONFIG.MESH_HARD_LIMIT) return false;
  m.sleeping = false;
  m.meshes = {};
  m.queue = [];
  m.roundActive = false;
  m.building = true;
  var ok = safeCall(function () { def.build(m); return true; }, false);
  m.building = false;
  if (ok && m.dealer && m.dealer.meshes && DEALER_SPOTS[m.type]) {       // mesh dealer: built again too
    var ds = DEALER_SPOTS[m.type];
    m.dealer.meshes = safeCall(function () { return buildMeshDealer(m, ds[0], ds[1]); }, []) || [];
  }
  if (!ok || m.meshCount() === 0) {                            // could not build: stay asleep, try later
    for (var k in m.meshes) deleteBoxMesh(m.meshes[k]);
    m.meshes = {};
    m.sleeping = true;
    return false;
  }
  return true;
}
function machineDistance(m, plist) {
  var best = 1e9, o = m.origin;
  for (var i = 0; i < plist.length; i++) {
    var p = plist[i], dx = o[0] - p[0], dy = o[1] - p[1], dz = o[2] - p[2];
    var d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d < best) best = d;
  }
  return best;
}
function playerPositions() {
  var ids = safeCall(function () { return api.getPlayerIds(); }, []) || [], out = [];
  for (var i = 0; i < ids.length; i++) {
    var pid = ids[i];
    var p = safeCall(function () { return api.getPosition(pid); }, null);
    if (p) out.push(p);
  }
  return out;
}
// A new machine needs `need` meshes: put the idle machines farthest from the new spot to sleep
function makeRoomForMachine(need, ox, oy, oz) {
  if (!CONFIG.CULL) return;
  var list = [];
  for (var id in ACTIVE_MACHINES) {
    var m = ACTIVE_MACHINES[id];
    if (m.sleeping || !machineIdle(m)) continue;
    var dx = m.origin[0] - ox, dy = m.origin[1] - oy, dz = m.origin[2] - oz;
    list.push({ m: m, d: dx * dx + dy * dy + dz * dz });
  }
  list.sort(function (a, b) { return b.d - a.d; });
  for (var i = 0; i < list.length && reservedMeshes() + need > CONFIG.MESH_HARD_LIMIT; i++) sleepMachine(list[i].m);
}
var _cullAt = 0;
function cullTick(now) {
  if (now - _cullAt < CONFIG.CULL_CHECK_MS) return;
  _cullAt = now;
  var plist = playerPositions(), wake = [], id, m;
  for (id in ACTIVE_MACHINES) {
    m = ACTIVE_MACHINES[id];
    if (m.dead) continue;
    if (!CONFIG.CULL) { if (m.sleeping) wake.push({ m: m, d: 0 }); continue; }
    var d = machineDistance(m, plist);
    if (m.sleeping) { if (d <= CONFIG.CULL_DIST) wake.push({ m: m, d: d }); }
    else if (d > CONFIG.CULL_DIST + CONFIG.CULL_HYST) sleepMachine(m);
  }
  wake.sort(function (a, b) { return a.d - b.d; });
  var left = CONFIG.CULL ? CONFIG.CULL_WAKE_PER_CHECK : 1e9;
  for (var i = 0; i < wake.length && left > 0; i++) if (wakeMachine(wake[i].m)) left--;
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
      if (cur && cur !== "Air" && cur !== 0) continue;          // never replace real blocks
      if (tryCollisionBlock(x, by, z)) m.solid.push([x, by, z]);
    }
}
function clearCollision(m) {
  var s = m.solid || [];
  for (var i = 0; i < s.length; i++) {
    var c = s[i];
    safeCall(function () { api.setBlock(c[0], c[1], c[2], "Air"); }, null);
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
  var adminCmds = { place: 1, remove: 1, remove_near: 1, remove_all: 1,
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
      msg(pid, "[CULL] " + (CONFIG.CULL ? "ON" : "OFF") + "  distance " + CONFIG.CULL_DIST + "  asleep " + nsl + "/" + nall +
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

var _tickBusy = false;
CASINO_CB.tick = function (ms) {
  if (_tickBusy) return;
  _tickBusy = true;
  var now = Date.now();
  safeCall(function () {
    if (!_fixedPlaced) {
      placeFixedMachines();
      var ids = safeCall(function () { return api.getPlayerIds(); }, []) || [];
      for (var i = 0; i < ids.length; i++) if (!PDATA[ids[i]]) loadPlayer(ids[i]);
    }
    buildTick();                                         // BUILD_QUEUE: 400 blocks per tick
    for (var id in ACTIVE_MACHINES) {
      var m = ACTIVE_MACHINES[id];
      m.runQueue(now);
      if (!m.dead && !m.sleeping && m.tick) m.tick(now);
      if (!m.dead && m.dealer) dealerTick(m, now);
    }
    cullTick(now);
    sfxTick(now);
    flushHuds(now);
    flushDirtyPlayers(now);
  }, null);
  _tickBusy = false;
};

CASINO_CB.onClose = function () {
  removeAllMachines();
  for (var pid in PDATA) savePlayer(pid);
};
