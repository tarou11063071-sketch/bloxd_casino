// ============================================================================
// 07_building.js  -  Luxury 2-floor casino building (auto build) and
//                    automatic table placement inside it
// ----------------------------------------------------------------------------
//   /build_casino [here]   build at CASINO_ORIGIN (here = at your feet)
//   /clear_casino          remove the building (blocks it placed become Air)
//   /setup_casino_tables   place the cashier and all games at their spots
//   /build_status          progress of the running job
//
// Blocks are never placed in one go: every block goes into BUILD_QUEUE and
// tick() places BUILD_PER_TICK (400) of them per tick (5000 ms timeout safe).
//
// Local coordinates (lx, ly, lz) start at CASINO_ORIGIN:
//   lx 0..44  (width 45)    lz 0..44 (depth 45)    ly 0..15 (height 16)
//   The entrance is on the lz = 0 side (world -Z, "north"). Inside you walk +Z.
//   ly 0 = 1F floor, ly 8 = 2F floor (back part, lz 31..43), ly 15 = roof.
//   Extra: front plaza lz -8..-1, roof sign up to ly 24.
// ============================================================================

const CASINO_ORIGIN = { x: 0, y: 20, z: 0 };

var BUILD_CONFIG = {
  PER_TICK: 400,                  // blocks per tick
  W: 45, D: 45, H: 16,            // building size
  PLAZA: 8,                       // front plaza depth (lz -PLAZA..-1)
  TOP: 25,                        // ly 0..TOP-1 is the whole job box (roof sign included)
  RETRY_PASSES: 3,                // blocks in not-loaded chunks are tried again this many times
  SIGN_TEXT: "CASINO",
  SIGN_MIRROR: false,             // true if the roof sign reads backwards in game
  // Block names (change here if one does not exist in your Bloxd version)
  B: {
    AIR: "Air", BLACK: "Black Concrete", RED: "Red Concrete", WHITE: "White Concrete",
    GRAY: "Gray Concrete", LGRAY: "Light Gray Concrete", YELLOW: "Yellow Concrete",
    GOLD: "Block of Gold", IRON: "Block of Iron", LAMP: "Dim Lamp On", GLASS: "Glass",
    RCARPET: "Red Carpet", BCARPET: "Black Carpet", WOOD: "Maple Wood Planks",
    BRICK: "Dark Red Brick", STONE: "Stone", SHELF: "Bookshelf"
  }
};

// ---- Spots for /setup_casino_tables (local block coords, floor ly the machine stands on)
// Tried in this order: when the mesh room runs out the rest are skipped.
// facing = direction the machine FRONT looks toward (N = -Z = toward the entrance).
var CASINO_TABLE_SPOTS = [
  { type: "cashier",  lx: 11, ly: 1, lz: 6,  facing: "S", where: "1F entrance cashier" },
  { type: "roulette", lx: 13, ly: 1, lz: 8,  facing: "N", where: "1F table zone A" },
  { type: "bj",       lx: 31, ly: 1, lz: 8,  facing: "N", where: "1F table zone B" },
  { type: "poker",    lx: 13, ly: 1, lz: 17, facing: "N", where: "1F table zone C" },
  { type: "highlow",  lx: 31, ly: 1, lz: 17, facing: "N", where: "1F table zone D" },
  { type: "slot",     lx: 3,  ly: 1, lz: 12, facing: "E", where: "1F slot area (left)" },
  { type: "slot",     lx: 7,  ly: 9, lz: 41, facing: "N", where: "2F VIP room (left)" },
  { type: "slot",     lx: 37, ly: 9, lz: 41, facing: "N", where: "2F VIP room (right)" },
  { type: "slot",     lx: 41, ly: 1, lz: 12, facing: "W", where: "1F slot area (right)" },
  { type: "slot",     lx: 3,  ly: 1, lz: 20, facing: "E", where: "1F slot area (left)" },
  { type: "slot",     lx: 41, ly: 1, lz: 20, facing: "W", where: "1F slot area (right)" }
];

// ---- Strings ------------------------------------------------------------------
STR.en.bStart = "[ BUILD ] Building the casino at {0} ({1} blocks)...";
STR.en.bClearStart = "[ BUILD ] Clearing the casino ({0} blocks)...";
STR.en.bProgress = "[ BUILD ] {0}% ({1}/{2})";
STR.en.bDone = "[ BUILD ] Casino finished. /setup_casino_tables places the games.";
STR.en.bClearDone = "[ BUILD ] Casino removed.";
STR.en.bBusy = "[ BUILD ] A build job is running ({0}%). Wait until it ends.";
STR.en.bIdle = "[ BUILD ] No build job is running.";
STR.en.bSkipped = "[ BUILD ] {0} block(s) could not be placed (chunk not loaded). Stand closer and run the command again.";
STR.en.bBadName = "[ BUILD ] Unknown block name(s): {0}  (edit BUILD_CONFIG.B)";
STR.en.bSetup = "[ CASINO ] Tables placed: {0}  skipped (mesh limit): {1}";
STR.en.bSetupSpot = "  {0} -> {1}";
STR.en.bNoBuild = "[ CASINO ] Build the casino first (/build_casino), or wait until it is finished.";
STR.jp.bStart = "[ 建築 ] カジノを {0} に建築します ({1} ブロック)...";
STR.jp.bClearStart = "[ 建築 ] カジノを撤去します ({0} ブロック)...";
STR.jp.bProgress = "[ 建築 ] {0}% ({1}/{2})";
STR.jp.bDone = "[ 建築 ] カジノが完成しました。/setup_casino_tables でゲーム台を配置できます。";
STR.jp.bClearDone = "[ 建築 ] カジノを撤去しました。";
STR.jp.bBusy = "[ 建築 ] 建築作業中です ({0}%)。終わるまでお待ちください。";
STR.jp.bIdle = "[ 建築 ] 実行中の建築作業はありません。";
STR.jp.bSkipped = "[ 建築 ] {0} ブロックを置けませんでした (チャンク未読み込み)。近くでもう一度実行してください。";
STR.jp.bBadName = "[ 建築 ] 存在しないブロック名: {0}  (BUILD_CONFIG.B を修正)";
STR.jp.bSetup = "[ カジノ ] 配置した台: {0}  スキップ (メッシュ上限): {1}";
STR.jp.bSetupSpot = "  {0} -> {1}";
STR.jp.bNoBuild = "[ カジノ ] 先に /build_casino で建築してください (完成するまでお待ちください)。";

function bcastT(color, key) {
  var args = Array.prototype.slice.call(arguments, 2);
  var ids = safeCall(function () { return api.getPlayerIds(); }, []) || [];
  for (var i = 0; i < ids.length; i++) msgT.apply(null, [ids[i], color, key].concat(args));
}

// ============================================================================
// Blueprint: one palette index per cell of the job box.
//   0 = leave the world as it is, other = index into pal (pal[1] = Air)
// ============================================================================
function makeBlueprint() {
  var C = BUILD_CONFIG, B = C.B;
  var W = C.W, D = C.D, P = C.PLAZA, TOP = C.TOP, DD = D + P;
  var cells = new Array(W * DD * TOP);
  for (var q = 0; q < cells.length; q++) cells[q] = 0;
  var pal = [null], palIdx = {};
  function pi(name) { if (palIdx[name] === undefined) { palIdx[name] = pal.length; pal.push(name); } return palIdx[name]; }
  pi(B.AIR);
  function set(lx, ly, lz, name) {
    if (lx < 0 || lx >= W || ly < 0 || ly >= TOP || lz < -P || lz >= D) return;
    cells[(ly * DD + (lz + P)) * W + lx] = pi(name);
  }
  function get(lx, ly, lz) {
    if (lx < 0 || lx >= W || ly < 0 || ly >= TOP || lz < -P || lz >= D) return null;
    var v = cells[(ly * DD + (lz + P)) * W + lx];
    return v ? pal[v] : null;
  }
  function box(x0, y0, z0, x1, y1, z1, name) {
    for (var y = Math.min(y0, y1); y <= Math.max(y0, y1); y++)
      for (var z = Math.min(z0, z1); z <= Math.max(z0, z1); z++)
        for (var x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) set(x, y, z, name);
  }
  var x, y, z, i, d;
  var MX = W - 1, MZ = D - 1, RY = C.H - 1;          // 44, 44, 15

  // ---- 1. Inside air (clears terrain) ------------------------------------------
  box(0, 1, 0, MX, TOP - 1, MZ, B.AIR);

  // ---- 2. 1F floor: black / red diamond tiles with gold lines ---------------------
  for (z = 0; z <= MZ; z++) for (x = 0; x <= MX; x++) {
    d = Math.abs(x - 22) + Math.abs(z - 14);
    set(x, 0, z, d % 6 === 0 ? B.GOLD : (Math.floor(d / 6) % 2 ? B.RED : B.BLACK));
  }
  // table zones A-D: red floor with gold border, lamps at the corners
  var zones = [[13, 8], [31, 8], [13, 17], [31, 17]];
  for (i = 0; i < zones.length; i++) {
    var zx = zones[i][0], zz = zones[i][1];
    for (z = zz - 3; z <= zz + 3; z++) for (x = zx - 4; x <= zx + 4; x++) {
      var edge = (z === zz - 3 || z === zz + 3 || x === zx - 4 || x === zx + 4);
      var corner = (z === zz - 3 || z === zz + 3) && (x === zx - 4 || x === zx + 4);
      set(x, 0, z, corner ? B.LAMP : edge ? B.GOLD : B.RED);
    }
  }
  // slot areas along the left and right walls
  for (z = 4; z <= 28; z++) {
    for (x = 1; x <= 5; x++) { set(x, 0, z, B.BLACK); set(MX - x, 0, z, B.BLACK); }
    set(6, 0, z, z % 4 === 0 ? B.LAMP : B.GOLD); set(MX - 6, 0, z, z % 4 === 0 ? B.LAMP : B.GOLD);
  }
  // red carpet from the door to the chandelier
  box(20, 1, 1, 24, 1, 4, B.RCARPET);
  box(21, 1, 5, 23, 1, 11, B.RCARPET);

  // ---- 3. Outer walls (black, gold base, red bands, neon line, windows) ---------
  for (y = 0; y <= RY; y++) {
    for (i = 0; i <= MX; i++) {
      wallCell(i, y, 0, i); wallCell(i, y, MZ, i);
      wallCell(0, y, i, i); wallCell(MX, y, i, i);
    }
  }
  function wallCell(wx, wy, wz, along) {
    var name = B.BLACK, seg = along % 9, corner = (wx === 0 || wx === MX) && (wz === 0 || wz === MZ);
    if (wy === 0) name = B.BLACK;
    else if (wy === 1 || wy === 9) name = B.GOLD;                       // gold trims at both floors
    else if (wy === 7 || wy === 14) name = B.RED;                       // red bands
    else if (wy === 8) name = B.LAMP;                                   // neon light line
    else if (wy === RY) name = B.BLACK;
    else if (corner || seg === 0) name = (wy === 4 || wy === 12) ? B.LAMP : B.RED;   // red pilasters with lamps
    else if (seg >= 3 && seg <= 6 && ((wy >= 3 && wy <= 5) || (wy >= 10 && wy <= 12))) name = B.GLASS;
    set(wx, wy, wz, name);
  }

  // ---- 4. Entrance: glass arch with gold frame, canopy, gold columns -------------
  for (y = 1; y <= 7; y++) for (x = 18; x <= 26; x++) {
    var open = (x >= 20 && x <= 24 && y <= 5) || (x >= 21 && x <= 23 && y === 6);
    var name = open ? B.AIR : (x === 18 || x === 26 || y === 7) ? B.GOLD : B.GLASS;
    set(x, y, 0, name);
  }
  box(16, 8, -4, 28, 8, -1, B.BLACK);                                  // canopy
  for (x = 16; x <= 28; x++) { set(x, 8, -4, B.GOLD); set(x, 9, -4, x % 2 ? B.LAMP : B.GOLD); }
  set(22, 8, -2, B.LAMP); set(19, 8, -2, B.LAMP); set(25, 8, -2, B.LAMP);
  box(17, 1, -4, 17, 7, -4, B.GOLD); box(27, 1, -4, 27, 7, -4, B.GOLD);   // columns

  // ---- 5. Front plaza with a red carpet --------------------------------------------
  for (z = -P; z <= -1; z++) for (x = 8; x <= 36; x++) {
    set(x, 0, z, (x + z) % 2 ? B.GRAY : B.LGRAY);
    for (y = 1; y <= 7; y++) if (get(x, y, z) === null) set(x, y, z, B.AIR);
  }
  for (z = -P; z <= -1; z++) { set(19, 0, z, B.GOLD); set(25, 0, z, B.GOLD); }
  box(20, 1, -P, 24, 1, -1, B.RCARPET);
  for (z = -P; z <= -1; z += 2) { set(9, 1, z, B.LAMP); set(35, 1, z, B.LAMP); }   // light posts
  for (z = -P; z <= -1; z += 2) { set(9, 2, z, B.GOLD); set(35, 2, z, B.GOLD); }

  // ---- 6. Cashier counter (gold + glass) left of the entrance ----------------------
  box(8, 1, 3, 14, 1, 3, B.GOLD); box(8, 2, 3, 14, 2, 3, B.GLASS);
  box(14, 1, 1, 14, 1, 3, B.GOLD); box(14, 2, 1, 14, 2, 3, B.GLASS);
  box(8, 1, 1, 13, 1, 2, B.BLACK);                                     // staff floor
  set(8, 3, 3, B.LAMP); set(14, 3, 3, B.LAMP);
  box(1, 4, 1, 15, 4, 1, B.YELLOW);                                    // sign strip above
  for (x = 2; x <= 14; x += 3) set(x, 4, 1, B.LAMP);

  // ---- 7. 2F VIP floor (lz 31..43) with lamps underneath ---------------------------
  box(1, 8, 31, MX - 1, 8, MZ - 1, B.WOOD);
  for (z = 33; z <= MZ - 1; z += 4) for (x = 3; x <= MX - 3; x += 6) set(x, 8, z, B.LAMP);
  for (x = 1; x <= MX - 1; x++) set(x, 8, 31, B.GOLD);                // gold edge
  for (i = 0; i < 3; i++) { var cx = [8, 22, 36][i]; box(cx, 1, 31, cx, 7, 31, B.GOLD); }   // columns
  // glass railing over the atrium (openings where the stairs arrive)
  for (x = 1; x <= MX - 1; x++) if (!((x >= 14 && x <= 17) || (x >= 27 && x <= 30))) set(x, 9, 31, B.GLASS);
  // VIP rooms: red carpet inside a gold border
  var vip = [[2, 12], [32, 42]];
  for (i = 0; i < 2; i++) {
    for (z = 33; z <= 43; z++) for (x = vip[i][0]; x <= vip[i][1]; x++) {
      var e2 = (z === 33 || z === 43 || x === vip[i][0] || x === vip[i][1]);
      if (e2) set(x, 8, z, B.GOLD); else set(x, 9, z, B.RCARPET);
    }
    var gx = vip[i][0] === 2 ? vip[i][1] : vip[i][0];                  // low glass wall toward the bar side
    for (z = 34; z <= 42; z++) if (z !== 37 && z !== 38) set(gx, 9, z, B.GLASS);
    set(gx, 10, 34, B.LAMP); set(gx, 10, 42, B.LAMP);
  }
  // bar counter with shelves (bottles) and stools
  box(17, 9, 41, 27, 9, 41, B.WOOD); box(17, 10, 41, 27, 10, 41, B.IRON);
  box(17, 9, 43, 27, 11, 43, B.SHELF);
  for (x = 17; x <= 27; x += 2) set(x, 12, 43, B.LAMP);
  for (x = 18; x <= 26; x += 2) set(x, 9, 39, B.IRON);
  // sofas facing the railing
  box(18, 9, 35, 26, 9, 35, B.RED); box(18, 10, 36, 26, 10, 36, B.BRICK); box(18, 9, 36, 26, 9, 36, B.BRICK);
  set(18, 10, 35, B.BRICK); set(26, 10, 35, B.BRICK);
  box(20, 9, 33, 24, 9, 33, B.GLASS);                                  // low glass table
  set(22, 10, 33, B.LAMP);

  // ---- 8. Grand stairs left and right (red carpet, glass side rails) -------------
  var flights = [[14, 17], [27, 30]];
  for (i = 0; i < 2; i++) {
    var a = flights[i][0], b = flights[i][1];
    for (var s = 0; s < 8; s++) {
      z = 23 + s;
      for (y = 1; y <= 1 + s; y++) box(a - 1, y, z, b + 1, y, z, B.BRICK);
      box(a, 2 + s, z, b, 2 + s, z, B.RCARPET);
      set(a - 1, 2 + s, z, B.GLASS); set(b + 1, 2 + s, z, B.GLASS);
    }
    set(a - 1, 2, 22, B.GOLD); set(b + 1, 2, 22, B.GOLD);               // newel posts
    set(a - 1, 3, 22, B.LAMP); set(b + 1, 3, 22, B.LAMP);
    box(a, 9, 31, b, 9, 32, B.RCARPET);                                 // carpet on the landing
  }

  // ---- 9. Roof with skylight and a lit gold parapet --------------------------------
  for (z = 0; z <= MZ; z++) for (x = 0; x <= MX; x++) {
    var rd = Math.sqrt((x - 22) * (x - 22) + (z - 14) * (z - 14));
    set(x, RY, z, rd <= 4.5 ? B.GLASS : B.BLACK);
    if (x === 0 || z === 0 || x === MX || z === MZ) set(x, RY + 1, z, (x + z) % 4 === 0 ? B.LAMP : B.GOLD);
  }

  // ---- 10. Chandelier (gold rings, lamps, glass) above the atrium center ---------
  box(22, 12, 14, 22, RY - 1, 14, B.IRON);                            // chain
  var rings = [[11, 5, B.GOLD, true], [10, 4, B.GLASS, false], [9, 3, B.GOLD, true], [8, 2, B.GLASS, false], [7, 1, B.GOLD, true]];
  for (i = 0; i < rings.length; i++) {
    var ry = rings[i][0], rr = rings[i][1];
    for (z = 14 - rr - 1; z <= 14 + rr + 1; z++) for (x = 22 - rr - 1; x <= 22 + rr + 1; x++) {
      var dist = Math.sqrt((x - 22) * (x - 22) + (z - 14) * (z - 14));
      if (Math.abs(dist - rr) > 0.5) continue;
      var lamp = rings[i][3] && (x === 22 || z === 14 || Math.abs(x - 22) === Math.abs(z - 14));
      set(x, ry, z, lamp ? B.LAMP : rings[i][2]);
    }
    set(22, ry, 14, B.IRON);
  }
  set(22, 6, 14, B.LAMP); set(22, 5, 14, B.GOLD);                     // bottom drop

  // ---- 11. Roof sign frame with "CASINO" -------------------------------------------
  var SX0 = 8, SX1 = 36, SY0 = RY + 1, SY1 = RY + 9, SZ = 1;
  for (y = SY0; y <= SY1; y++) for (x = SX0; x <= SX1; x++) {
    var border = (x === SX0 || x === SX1 || y === SY0 || y === SY1);
    set(x, y, SZ, border ? ((x + y) % 3 === 0 ? B.LAMP : B.GOLD) : B.BLACK);
  }
  for (x = SX0 + 2; x <= SX1 - 2; x += 6) box(x, RY + 1, SZ + 1, x, SY1 - 1, SZ + 1, B.IRON);   // supports
  drawSignText(C.SIGN_TEXT, SX0 + 1, SX1 - 1, SY0 + 2, SZ, set, B.RED, B.LAMP);

  return { cells: cells, pal: pal, W: W, DD: DD, P: P, TOP: TOP };
}

// 5-row pixel letters for the roof sign ("1" = block)
var SIGN_FONT = {
  C: ["111", "100", "100", "100", "111"], A: ["010", "101", "111", "101", "101"],
  S: ["111", "100", "111", "001", "111"], I: ["111", "010", "010", "010", "111"],
  N: ["1001", "1101", "1011", "1001", "1001"], O: ["111", "101", "101", "101", "111"],
  V: ["101", "101", "101", "101", "010"], P: ["111", "101", "111", "100", "100"],
  " ": ["0", "0", "0", "0", "0"]
};
function drawSignText(text, x0, x1, yBottom, z, set, color, edge) {
  var t = String(text).toUpperCase(), w = 0, k, g;
  for (k = 0; k < t.length; k++) { g = SIGN_FONT[t.charAt(k)]; if (g) w += g[0].length + 1; }
  w -= 1;
  var x = x0 + Math.floor((x1 - x0 + 1 - w) / 2);
  for (k = 0; k < t.length; k++) {
    g = SIGN_FONT[t.charAt(k)];
    if (!g) continue;
    for (var r = 0; r < 5; r++) for (var c = 0; c < g[r].length; c++) {
      if (g[r].charAt(c) !== "1") continue;
      var px = x + c;
      if (BUILD_CONFIG.SIGN_MIRROR) px = x0 + x1 - px;
      set(px, yBottom + 4 - r, z, color);
    }
    x += g[0].length + 1;
  }
  // underline of lamps
  for (var u = x0 + 1; u <= x1 - 1; u += 2) set(u, yBottom - 1, z, edge);
}

// ============================================================================
// BUILD_QUEUE: jobs of block writes, worked off BUILD_CONFIG.PER_TICK per tick
// ============================================================================
var BUILD_QUEUE = [];          // [{ kind, list: [x, y, z, palIdx, ...], pal, i, total, ... }]
var CASINO_BUILT = false;      // true once a build job finished (until /clear_casino)
var BUILD_LAST = null;         // origin of the last finished build

function buildJobCells(bp, mapToAir) {
  var list = [], o = CASINO_ORIGIN;
  for (var ly = 0; ly < bp.TOP; ly++)                // bottom up: floors before what stands on them
    for (var zi = 0; zi < bp.DD; zi++)
      for (var lx = 0; lx < bp.W; lx++) {
        var v = bp.cells[(ly * bp.DD + zi) * bp.W + lx];
        if (!v) continue;
        list.push(o.x + lx, o.y + ly, o.z + zi - bp.P, mapToAir ? 1 : v);
      }
  return list;
}

function startBuildJob(pid, kind) {
  if (BUILD_QUEUE.length) { msgT(pid, C_LOSE, "bBusy", buildPercent()); return false; }
  var bp = makeBlueprint();
  var list = buildJobCells(bp, kind === "clear");
  var job = { kind: kind, pid: pid, list: list, pal: bp.pal, i: 0, total: list.length / 4,
              done: 0, nextPct: 25, retry: [], pass: 0, bad: {}, skipped: 0 };
  BUILD_QUEUE.push(job);
  var o = CASINO_ORIGIN;
  if (kind === "clear") {
    removeMachinesInCasino();
    CASINO_BUILT = false;
    bcastT(C_SYS, "bClearStart", fmtNum(job.total));
  } else {
    bcastT(C_SYS, "bStart", o.x + ", " + o.y + ", " + o.z, fmtNum(job.total));
  }
  return true;
}

function buildPercent() {
  var j = BUILD_QUEUE[0];
  return j ? Math.floor(j.done * 100 / Math.max(1, j.total)) : 100;
}

var _hasLoadedCheck = null;
function blockLoaded(x, y, z) {
  if (_hasLoadedCheck === null) _hasLoadedCheck = (typeof api.isBlockInLoadedChunk === "function");
  if (!_hasLoadedCheck) return true;
  var r = safeCall(function () { return api.isBlockInLoadedChunk(x, y, z); }, true);
  return r !== false;
}

// One write. Returns true when done (or given up), false = try again later.
function buildWrite(job, x, y, z, v) {
  var name = job.pal[v];
  if (!blockLoaded(x, y, z)) return false;
  if (name === "Air") {
    var cur = safeCall(function () { return api.getBlock(x, y, z); }, null);
    if (cur === "Air") return true;
  }
  try { api.setBlock(x, y, z, name); }
  catch (e) {
    var t = String(e && e.message || e);
    if (/load/i.test(t)) return false;
    job.bad[name] = true;
  }
  return true;
}

function buildTick() {
  var job = BUILD_QUEUE[0];
  if (!job) return;
  var budget = BUILD_CONFIG.PER_TICK, L = job.list;
  while (budget > 0 && job.i < L.length) {
    var x = L[job.i], y = L[job.i + 1], z = L[job.i + 2], v = L[job.i + 3];
    job.i += 4; budget--;
    if (buildWrite(job, x, y, z, v)) job.done++;
    else job.retry.push(x, y, z, v);
  }
  while (job.nextPct <= 100 && job.done * 100 >= job.nextPct * job.total && job.nextPct < 100) {
    bcastT(C_INFO, "bProgress", job.nextPct, fmtNum(job.done), fmtNum(job.total));
    job.nextPct += 25;
  }
  if (job.i < L.length) return;
  // end of a pass: blocks in chunks that were not loaded get more passes
  if (job.retry.length && job.pass < BUILD_CONFIG.RETRY_PASSES) {
    job.list = job.retry; job.retry = []; job.i = 0; job.pass++;
    return;
  }
  job.skipped = job.retry.length / 4;
  BUILD_QUEUE.shift();
  bcastT(C_INFO, "bProgress", 100, fmtNum(job.done), fmtNum(job.total));
  if (job.kind === "clear") { CASINO_BUILT = false; bcastT(C_WIN, "bClearDone"); }
  else { CASINO_BUILT = true; BUILD_LAST = { x: CASINO_ORIGIN.x, y: CASINO_ORIGIN.y, z: CASINO_ORIGIN.z }; bcastT(C_WIN, "bDone"); }
  if (job.skipped) bcastT(C_LOSE, "bSkipped", job.skipped);
  var bad = Object.keys(job.bad);
  if (bad.length) bcastT(C_LOSE, "bBadName", bad.join(", "));
}

// ---- Machines inside the casino box -----------------------------------------
function inCasinoBox(p) {
  var o = CASINO_ORIGIN, C = BUILD_CONFIG;
  return p[0] >= o.x - 1 && p[0] <= o.x + C.W + 1 && p[2] >= o.z - C.PLAZA - 1 && p[2] <= o.z + C.D + 1 &&
         p[1] >= o.y - 1 && p[1] <= o.y + C.TOP;
}
function removeMachinesInCasino() {
  var ids = [], n = 0;
  for (var id in ACTIVE_MACHINES) if (inCasinoBox(ACTIVE_MACHINES[id].origin)) ids.push(id);
  for (var i = 0; i < ids.length; i++) if (removeMachine(ids[i])) n++;
  return n;
}

// ---- /setup_casino_tables ---------------------------------------------------------
function setupCasinoTables(pid) {
  if (BUILD_QUEUE.length) { msgT(pid, C_LOSE, "bBusy", buildPercent()); return; }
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

// ---- Commands (called from handleCommand) -------------------------------------------
function buildingCommand(pid, cmd, arg) {
  switch (cmd) {
    case "build_casino": {
      if (BUILD_QUEUE.length) { msgT(pid, C_LOSE, "bBusy", buildPercent()); return true; }
      if (arg === "here") {
        var p = safeCall(function () { return api.getPosition(pid); }, null);
        if (p) {
          CASINO_ORIGIN.x = Math.floor(p[0]) - Math.floor(BUILD_CONFIG.W / 2);   // you stand in the middle of the front plaza
          CASINO_ORIGIN.y = Math.floor(p[1]) - 1;                                // floor = the block under your feet
          CASINO_ORIGIN.z = Math.floor(p[2]) + 2;                                // entrance just in front of you
        }
      }
      startBuildJob(pid, "build");
      return true;
    }
    case "clear_casino":
      startBuildJob(pid, "clear");
      return true;
    case "setup_casino_tables":
      setupCasinoTables(pid);
      return true;
    case "build_status":
      if (BUILD_QUEUE.length) msgT(pid, C_INFO, "bProgress", buildPercent(), fmtNum(BUILD_QUEUE[0].done), fmtNum(BUILD_QUEUE[0].total));
      else msgT(pid, C_SYS, "bIdle");
      return true;
  }
  return false;
}
