// ============================================================================
// 07_casino_setup.js  -  /setup_casino_tables : games inside the casino building
//                        (building itself: building/src/01_building.js)
// ============================================================================

// Spots in local block coords of the building (see building/src/01_building.js).
// ly = floor the machine stands on: 1 = 1F, -7 = basement VIP.
// Tried in this order: when the mesh room runs out the rest are skipped.
// facing = direction the machine FRONT looks toward (N = -Z = toward the entrance).
var CASINO_TABLE_SPOTS = [
  { type: "cashier",  lx: 11, ly: 1,  lz: 6,  facing: "S", where: "1F entrance cashier" },
  { type: "roulette", lx: 13, ly: 1,  lz: 8,  facing: "N", where: "1F table zone A" },
  { type: "bj",       lx: 31, ly: 1,  lz: 8,  facing: "N", where: "1F table zone B" },
  { type: "poker",    lx: 13, ly: 1,  lz: 17, facing: "N", where: "1F table zone C" },
  { type: "highlow",  lx: 31, ly: 1,  lz: 17, facing: "N", where: "1F table zone D" },
  { type: "slot",     lx: 3,  ly: 1,  lz: 12, facing: "E", where: "1F slot area (left)" },
  { type: "slot",     lx: 12, ly: -7, lz: 20, facing: "S", where: "B1 VIP table zone (left)" },
  { type: "slot",     lx: 32, ly: -7, lz: 20, facing: "S", where: "B1 VIP table zone (right)" },
  { type: "slot",     lx: 3,  ly: -7, lz: 20, facing: "E", where: "B1 VIP slots (left)" },
  { type: "slot",     lx: 41, ly: -7, lz: 20, facing: "W", where: "B1 VIP slots (right)" },
  { type: "slot",     lx: 41, ly: 1,  lz: 12, facing: "W", where: "1F slot area (right)" }
];

STR.en.bSetup = "[ CASINO ] Tables placed: {0}  skipped (mesh limit): {1}";
STR.en.bSetupSpot = "  {0} -> {1}";
STR.jp.bSetup = "[ カジノ ] 配置した台: {0}  スキップ (メッシュ上限): {1}";
STR.jp.bSetupSpot = "  {0} -> {1}";
STR.en.help3 = "/build_casino [here]  /clear_casino  /setup_casino_tables  /build_status";
STR.jp.help3 = STR.en.help3;

function removeMachinesInCasino() {
  var ids = [], n = 0;
  for (var id in ACTIVE_MACHINES) if (inCasinoBox(ACTIVE_MACHINES[id].origin)) ids.push(id);
  for (var i = 0; i < ids.length; i++) if (removeMachine(ids[i])) n++;
  return n;
}

function setupCasinoTables(pid) {
  if (BUILD_QUEUE.length) { bMsg(pid, BC_LOSE, "busy", buildPercent()); return; }
  removeMachinesInCasino();
  var o = CASINO_ORIGIN, placed = [], skipped = [];
  for (var i = 0; i < CASINO_TABLE_SPOTS.length; i++) {
    var s = CASINO_TABLE_SPOTS[i], t = TYPE_ALIAS[s.type];
    if (!t) continue;
    var f = FACING_VEC[(s.facing || "S").toUpperCase()] || FACING_VEC.S;
    var r = placeMachine(t, o.x + s.lx + 0.5, o.y + s.ly, o.z + s.lz + 0.5, f[0], f[1]);
    if (r.machine) placed.push([r.machine.id, s.where]);
    else skipped.push(MACHINE_TYPES[t].name + " (" + s.where + ")");
  }
  msgT(pid, C_WIN, "bSetup", placed.length, skipped.length);
  for (var k = 0; k < placed.length; k++) msgT(pid, C_SYS, "bSetupSpot", placed[k][0], placed[k][1]);
  if (skipped.length) msg(pid, "  - " + skipped.join(" / "), C_LOSE);
}

// the building code uses the casino language, admin list and table removal
BUILD_HOOKS.getLang = function (pid) { return P(pid).lang; };
BUILD_HOOKS.isAdmin = function (pid) { return isAdmin(pid); };
BUILD_HOOKS.onClear = function () { removeMachinesInCasino(); };

function casinoBuildCommand(pid, cmd, arg) {
  if (cmd === "setup_casino_tables") { setupCasinoTables(pid); return true; }
  return buildingCommand(pid, cmd, arg);
}
