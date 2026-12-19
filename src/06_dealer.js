// ============================================================================
// 06_dealer.js  -  Dealer NPC that stands at a table (decoration only)
// ----------------------------------------------------------------------------
//   /place_dealer           dealer at the nearest table (cashier: a clerk)
//   /remove_dealer          remove the dealer of the nearest table
//   /dealer_all             dealer at every table that has none
//   /dealer_mode mesh|mob   how dealers are made (see DEALER_CONFIG.MODE)
//   /dealer_test <MobType>  spawn one mob in front of you to test a mob type
// The dealer belongs to its table: removing the table removes the dealer.
// ============================================================================

var DEALER_CONFIG = {
  // "mesh": a person made of 9 meshes (always works, uses the shared mesh room)
  // "mob" : a game mob (no meshes). Uses MOB_TYPE; falls back to "mesh" if it fails.
  MODE: "mob",
  MOB_TYPE: "NPC",                // Bloxd NPC mob (/dealer_test <type> to try others)
  MOB_VARIATIONS: ["leo", "emma", "sanjay", "isabel", "enoch", "carmen"],  // NPC looks, chosen in turn
  MOB_NAME: "Dealer",             // name tag (ignored if the game does not support it)
  MESH_FALLBACK: false,           // true = use the 9-mesh person when the mob cannot spawn
  MOB_HOLD_MS: 1500,              // a mob is put back on its spot this often (it should not walk away)
  AUTO: false,                    // true = every new table gets a dealer automatically
  MESHES: 9,                      // meshes of one mesh dealer (budget check)
  SKIN: "#e8b894", HAIR: "#2a1a10", SUIT: "#141418", SHIRT: "#f4f4f4", TIE: "#c01820", PANTS: "#202024"
};

// Where the dealer stands, in table-local coords [lx, lz] (lz < 0 = behind the table).
// Card tables have their cards / boards in the middle, so the dealer stands at the end.
var DEALER_SPOTS = {
  roulette: [-0.85, -1.45],       // behind the wheel
  bj:       [1.9, -0.55],         // right end, next to the card shoe
  highlow:  [-1.75, -0.35],       // left end of the table
  poker:    [-1.85, -0.35],
  cashier:  [0, -0.25],           // clerk behind the counter
  bslot:    [0, -1.5]             // attendant behind the block slot
};

STR.en.dlPlaced = "Dealer placed at {0}.";
STR.en.dlRemoved = "Dealer removed from {0}.";
STR.en.dlNone = "No table with a dealer spot nearby (mesh slots have no dealer).";
STR.en.dlHas = "{0} already has a dealer.";
STR.en.dlNoDealer = "{0} has no dealer.";
STR.en.dlLimit = "Cannot place a dealer: mesh limit ({0}/{1}). Try /dealer_mode mob.";
STR.en.dlAll = "Dealers placed: {0}";
STR.en.dlMob = "Could not spawn the dealer mob \"{0}\" ({1}). Try /dealer_test <type> or /dealer_mode mesh.";
STR.en.dlMode = "Dealer mode: {0}  mob type: {1}";
STR.jp.dlPlaced = "{0} にディーラーを置きました。";
STR.jp.dlRemoved = "{0} のディーラーを外しました。";
STR.jp.dlNone = "近くにディーラーを置ける台がありません (メッシュのスロットには置けません)。";
STR.jp.dlHas = "{0} にはもうディーラーがいます。";
STR.jp.dlNoDealer = "{0} にはディーラーがいません。";
STR.jp.dlLimit = "ディーラーを置けません: メッシュ上限 ({0}/{1})。/dealer_mode mob を試してください。";
STR.jp.dlAll = "ディーラーを置いた台: {0}";
STR.jp.dlMob = "ディーラーのモブ \"{0}\" を出せませんでした ({1})。/dealer_test <種類> か /dealer_mode mesh を試してください。";
STR.jp.dlMode = "ディーラーの作り方: {0}  モブ: {1}";

// ---- Mesh dealer: legs, suit, shirt, bow tie, arms, head, hair (faces the table front)
function buildMeshDealer(m, x, z) {
  var C = DEALER_CONFIG, ids = [], add = function (id) { if (id !== null) ids.push(id); };
  var o = { mesh: true };
  add(m.box(x - 0.1, 0.42, z, 0.16, 0.84, 0.18, C.PANTS, o));             // legs
  add(m.box(x + 0.1, 0.42, z, 0.16, 0.84, 0.18, C.PANTS, o));
  add(m.box(x, 1.14, z, 0.46, 0.6, 0.24, C.SUIT, o));                     // jacket
  add(m.box(x, 1.2, z + 0.125, 0.14, 0.44, 0.02, C.SHIRT, o));            // shirt front
  add(m.box(x, 1.38, z + 0.14, 0.16, 0.06, 0.02, C.TIE, { mesh: true, emissive: C.TIE }));   // bow tie
  add(m.box(x - 0.3, 1.12, z + 0.04, 0.12, 0.56, 0.14, C.SUIT, o));       // arms (a little forward)
  add(m.box(x + 0.3, 1.12, z + 0.04, 0.12, 0.56, 0.14, C.SUIT, o));
  add(m.box(x, 1.62, z, 0.3, 0.3, 0.3, C.SKIN, o));                       // head
  add(m.box(x, 1.79, z - 0.01, 0.32, 0.07, 0.32, C.HAIR, o));             // hair
  return ids;
}

// ---- Mob dealer (optional). Returns the mob id or null.
var DEALER_VAR_I = 0;
function spawnMobDealer(type, p, name) {
  if (!type || typeof api.attemptSpawnMob !== "function") return null;
  var vs = DEALER_CONFIG.MOB_VARIATIONS || [], v = vs.length ? vs[DEALER_VAR_I++ % vs.length] : null;
  var id = null;
  if (v) id = safeCall(function () { return api.attemptSpawnMob(type, p[0], p[1], p[2], { mobVariation: v }); }, null);
  if (id === null || id === undefined) id = safeCall(function () { return api.attemptSpawnMob(type, p[0], p[1], p[2]); }, null);
  if (id === null || id === undefined) return null;
  // calm, harmless, standing still (names differ between versions: errors are ignored)
  var calm = [["attackDamage", 0], ["walkingSpeed", 0], ["runningSpeed", 0], ["baseWalkingSpeed", 0], ["baseRunningSpeed", 0]];
  for (var i = 0; i < calm.length; i++) {
    (function (k, val) { safeCall(function () { api.setMobSetting(id, k, val); }, null); })(calm[i][0], calm[i][1]);
  }
  if (name) safeCall(function () { api.setMobSetting(id, "name", name); }, null);
  return id;
}
function despawnMob(id) {
  if (id === null || id === undefined) return;
  if (typeof api.despawnMob === "function") { safeCall(function () { api.despawnMob(id); }, null); return; }
  if (typeof api.killLifeform === "function") safeCall(function () { api.killLifeform(id); }, null);
}

function addDealer(m) {
  var spot = DEALER_SPOTS[m.type];
  if (!spot || m.dealer) return { error: spot ? "has" : "spot" };
  if (DEALER_CONFIG.MODE === "mob" && DEALER_CONFIG.MOB_TYPE) {
    var p = frameToWorld(m.frame, spot[0], 0, spot[1]);
    var mid = spawnMobDealer(DEALER_CONFIG.MOB_TYPE, p, DEALER_CONFIG.MOB_NAME);
    if (mid !== null) { m.dealer = { mob: mid, pos: p, at: 0 }; return { ok: true }; }
    if (!DEALER_CONFIG.MESH_FALLBACK) return { error: "mob" };
  }
  if (reservedMeshes() + DEALER_CONFIG.MESHES > CONFIG.MESH_HARD_LIMIT) return { error: "limit" };
  var ids = buildMeshDealer(m, spot[0], spot[1]);
  if (!ids.length) return { error: "limit" };
  m.dealer = { meshes: ids };
  m.est = (m.est || 0) + ids.length;
  return { ok: true };
}

function removeDealer(m) {
  var d = m.dealer;
  if (!d) return false;
  if (d.mob !== undefined) despawnMob(d.mob);
  if (d.meshes) { for (var i = 0; i < d.meshes.length; i++) m.del(d.meshes[i]); m.est = Math.max(0, (m.est || 0) - d.meshes.length); }
  m.dealer = null;
  return true;
}

// Keep a mob dealer on its spot (called every tick from the manager)
function dealerTick(m, now) {
  var d = m.dealer;
  if (!d || d.mob === undefined || now - d.at < DEALER_CONFIG.MOB_HOLD_MS) return;
  d.at = now;
  // gone (killed / despawned)? spawn a new one on the same spot
  var alive = safeCall(function () { return api.getPosition(d.mob); }, null);
  if (!alive) {
    var mid = spawnMobDealer(DEALER_CONFIG.MOB_TYPE, d.pos, DEALER_CONFIG.MOB_NAME);
    if (mid !== null) d.mob = mid;
    return;
  }
  safeCall(function () { api.setPosition(d.mob, d.pos[0], d.pos[1], d.pos[2]); }, null);
}

// Nearest table that can have a dealer
function nearestDealerTable(pid) {
  var pos = safeCall(function () { return api.getPosition(pid); }, null);
  if (!pos) return null;
  var best = null, bd = 16 * 16;
  for (var id in ACTIVE_MACHINES) {
    var m = ACTIVE_MACHINES[id];
    if (!DEALER_SPOTS[m.type]) continue;
    var o = m.origin, dx = o[0] - pos[0], dy = o[1] - pos[1], dz = o[2] - pos[2], d2 = dx * dx + dy * dy + dz * dz;
    if (d2 < bd) { bd = d2; best = m; }
  }
  return best;
}

function reportDealer(pid, m, r) {
  if (r.ok) msgT(pid, C_WIN, "dlPlaced", m.id);
  else if (r.error === "has") msgT(pid, C_LOSE, "dlHas", m.id);
  else if (r.error === "limit") msgT(pid, C_LOSE, "dlLimit", reservedMeshes(), CONFIG.MESH_HARD_LIMIT);
  else if (r.error === "mob") msgT(pid, C_LOSE, "dlMob", DEALER_CONFIG.MOB_TYPE, CASINO_ERRORS[CASINO_ERRORS.length - 1] || "-");
  else msgT(pid, C_LOSE, "dlNone");
}

// Returns true when the command was a dealer command.
function dealerCommand(pid, cmd, arg, rawArg) {
  var m;
  switch (cmd) {
    case "place_dealer":
      m = nearestDealerTable(pid);
      if (!m) { msgT(pid, C_LOSE, "dlNone"); return true; }
      reportDealer(pid, m, addDealer(m));
      return true;
    case "remove_dealer":
      m = nearestDealerTable(pid);
      if (!m) { msgT(pid, C_LOSE, "dlNone"); return true; }
      if (removeDealer(m)) msgT(pid, C_WIN, "dlRemoved", m.id); else msgT(pid, C_LOSE, "dlNoDealer", m.id);
      return true;
    case "dealer_all": {
      var n = 0;
      for (var id in ACTIVE_MACHINES) {
        var mm = ACTIVE_MACHINES[id];
        if (!DEALER_SPOTS[mm.type] || mm.dealer) continue;
        var r = addDealer(mm);
        if (r.ok) n++;
        else if (r.error === "limit") { reportDealer(pid, mm, r); break; }
      }
      msgT(pid, C_WIN, "dlAll", n);
      return true;
    }
    case "dealer_mode":
      if (arg === "mesh" || arg === "mob") DEALER_CONFIG.MODE = arg;
      if (rawArg && arg === "mob" && rawArg.length > 4) DEALER_CONFIG.MOB_TYPE = rawArg.slice(4).trim();
      msgT(pid, C_SYS, "dlMode", DEALER_CONFIG.MODE, DEALER_CONFIG.MOB_TYPE || "-");
      return true;
    case "dealer_test": {
      var type = (rawArg || "").trim();
      var pos = safeCall(function () { return api.getPosition(pid); }, null);
      if (!type || !pos) { msg(pid, "[DEBUG] /dealer_test <MobType>", C_SYS); return true; }
      var f = playerFacing(pid);
      var mid = spawnMobDealer(type, [pos[0] + f[0] * 2, pos[1], pos[2] + f[1] * 2], DEALER_CONFIG.MOB_NAME);
      msg(pid, "[DEBUG] attemptSpawnMob(\"" + type + "\") -> " + (mid === null ? "FAILED " + (CASINO_ERRORS[CASINO_ERRORS.length - 1] || "") : mid) +
        (mid !== null ? "   use: /dealer_mode mob " + type : ""), mid === null ? C_LOSE : C_WIN);
      return true;
    }
  }
  return false;
}
