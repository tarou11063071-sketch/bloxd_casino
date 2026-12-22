// ============================================================================
// 06_block_slot.js  -  "Classic" slot machine built only from real blocks
//                      (no meshes: no 400 mesh limit, real hitbox)
// ----------------------------------------------------------------------------
// Layout seen from the player (local x = right, y = up), 5 wide x 5 high:
//   y4  T T T T T        T = top          R = reel window (3 x 3)
//   y3  F R R R F        F = frame        payline = middle row (y2)
//   y2  I R R R S        I = paytable     S = SPIN (lever)
//   y1  F R R R F
//   y0  F B B B F        B = bet 10 / 50 / 100 (selected one is lit)
// Symbols / pays (3 on the payline):  CHERRY x4  LEMON x10  BELL x20  BAR x40
//   SEVEN x100  DIAMOND x200, exactly 2 CHERRY on the payline x2
// Reel strip: 32 stops, weights 10/8/6/4/2/2 -> RTP 96.44% (same as the 3D slot)
// Commands: /bslot_place  /bslot_remove (near)  /bslot_list  /bslot_test
// ============================================================================

var BSLOT_CONFIG = {
  BETS: [10, 50, 100],
  STEP_MS: 100,                 // reel moves one stop every STEP_MS
  STOP_MS: [1000, 1500, 2000],  // when each reel stops
  WEIGHTS: [10, 8, 6, 4, 2, 2],
  PAY3: [4, 10, 20, 40, 100, 200],
  PAY_TWO_CHERRY: 2,
  ADMIN_NAMES: [],              // empty = everybody may place / remove
  DB_LIST: "bslot_list",        // placed slots are saved in the placer's data
  BLOCKS: {                     // block names (change here if a name does not exist)
    FRAME: "Black Wool", TOP: "White Wool", INFO: "Blue Wool", SPIN: "Red Wool",
    BET: "Green Wool", BET_ON: "Lime Wool",
    SYMS: ["Red Wool", "Yellow Wool", "Orange Wool", "Gray Wool", "Purple Wool", "Cyan Wool"]
  }
};
var BSLOT_NAMES = ["CHERRY", "LEMON", "BELL", "BAR", "SEVEN", "DIAMOND"];
var BSLOTS = [];                // { id, x, y, z, fx, fz, cells{}, reels[3], bet, busy, owner, saved[] }
var BSLOT_STRIPS = [];

(function () {                  // 3 shuffled reel strips with the weighted symbol counts
  for (var r = 0; r < 3; r++) {
    var s = [];
    for (var k = 0; k < 6; k++) for (var n = 0; n < BSLOT_CONFIG.WEIGHTS[k]; n++) s.push(k);
    for (var i = s.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = s[i]; s[i] = s[j]; s[j] = t; }
    BSLOT_STRIPS.push(s);
  }
})();

function bsWorld(sl, lx, ly) {          // local -> world block
  return [sl.x + lx * -sl.fz, sl.y + ly, sl.z + lx * sl.fx];
}
function bsSet(x, y, z, name) { psafe(function () { api.setBlock(x, y, z, name); }, null); }
function bsGet(x, y, z) { return psafe(function () { return api.getBlock(x, y, z); }, "Air"); }
function bsPut(sl, lx, ly, name, role) {
  var p = bsWorld(sl, lx, ly);
  bsSet(p[0], p[1], p[2], name);
  sl.cells[p[0] + "," + p[1] + "," + p[2]] = role;
}

function bsPayMult(res) {
  if (res[0] === res[1] && res[1] === res[2]) return BSLOT_CONFIG.PAY3[res[0]];
  var ch = (res[0] === 0) + (res[1] === 0) + (res[2] === 0);
  return ch === 2 ? BSLOT_CONFIG.PAY_TWO_CHERRY : 0;
}

function bsDrawReel(sl, r) {
  var s = BSLOT_STRIPS[r], n = s.length, pos = sl.reels[r].pos;
  for (var row = -1; row <= 1; row++) {
    var sym = s[((pos - row) % n + n) % n];          // row +1 = top shows the previous stop
    bsPut(sl, r - 1, 2 + row, BSLOT_CONFIG.BLOCKS.SYMS[sym], "reel");
  }
}
function bsDrawBets(sl) {
  for (var i = 0; i < 3; i++) bsPut(sl, i - 1, 0, i === sl.bet ? BSLOT_CONFIG.BLOCKS.BET_ON : BSLOT_CONFIG.BLOCKS.BET, "bet:" + i);
}

// old (only for a saved slot): { "x,y,z": block that was there before }. Its own blocks may still
// stand there from before the code was replaced: they are not "what was there".
function bsBuild(sl, old) {
  var B = BSLOT_CONFIG.BLOCKS, mine = [B.FRAME, B.TOP, B.INFO, B.SPIN, B.BET, B.BET_ON].concat(B.SYMS);
  sl.saved = [];
  for (var lx = -2; lx <= 2; lx++) for (var ly = 0; ly <= 4; ly++) {   // remember what was there
    var p = bsWorld(sl, lx, ly);
    var was = bsGet(p[0], p[1], p[2]);
    if (old) was = old[p.join(",")] || (mine.indexOf(String(was).split("|")[0]) >= 0 ? "Air" : was);
    sl.saved.push([p[0], p[1], p[2], was || "Air"]);
  }
  for (var x = -2; x <= 2; x++) bsPut(sl, x, 4, B.TOP, "top");
  bsPut(sl, -2, 0, B.FRAME, "frame"); bsPut(sl, 2, 0, B.FRAME, "frame");
  bsPut(sl, -2, 1, B.FRAME, "frame"); bsPut(sl, 2, 1, B.FRAME, "frame");
  bsPut(sl, -2, 3, B.FRAME, "frame"); bsPut(sl, 2, 3, B.FRAME, "frame");
  bsPut(sl, -2, 2, B.INFO, "info");
  bsPut(sl, 2, 2, B.SPIN, "spin");
  bsDrawBets(sl);
  for (var r = 0; r < 3; r++) bsDrawReel(sl, r);
}

function bsCreate(x, y, z, fx, fz, old) {
  var id = 1;
  for (var i = 0; i < BSLOTS.length; i++) if (BSLOTS[i].id >= id) id = BSLOTS[i].id + 1;
  var sl = { id: id, x: x, y: y, z: z, fx: fx, fz: fz, cells: {}, bet: 0, busy: false, owner: null,
             reels: [{ pos: Math.floor(Math.random() * 32) }, { pos: Math.floor(Math.random() * 32) }, { pos: Math.floor(Math.random() * 32) }] };
  bsBuild(sl, old);
  BSLOTS.push(sl);
  return sl;
}
function bsRemove(sl) {
  for (var i = 0; i < sl.saved.length; i++) { var s = sl.saved[i]; bsSet(s[0], s[1], s[2], s[3] || "Air"); }
  var k = BSLOTS.indexOf(sl);
  if (k >= 0) BSLOTS.splice(k, 1);
}

function bsFind(x, y, z) {
  var key = Math.floor(x) + "," + Math.floor(y) + "," + Math.floor(z);
  for (var i = 0; i < BSLOTS.length; i++) if (BSLOTS[i].cells[key]) return { sl: BSLOTS[i], role: BSLOTS[i].cells[key] };
  return null;
}

function bsInfo(sl, pid, extra) {
  var d = PD(pid);
  var lines = [tl(pid, "CLASSIC SLOT #", "ブロックスロット #") + sl.id, tl(pid, "Bet: ", "ベット: ") + BSLOT_CONFIG.BETS[sl.bet] + "   " + tl(pid, "Coins: ", "コイン: ") + Math.floor(d.coins)];
  if (extra) lines.push(extra);
  psafe(function () { api.setClientOption(pid, "RightInfoText", lines.join("\n")); }, null);
}

function bsPress(pid, sl, role) {
  if (role.indexOf("bet:") === 0) {
    if (sl.busy) return;
    sl.bet = parseInt(role.slice(4), 10);
    bsDrawBets(sl);
    bsInfo(sl, pid);
    return;
  }
  if (role === "info") {
    pmsg(pid, tl(pid, "[SLOT] 3 on the middle line: CHERRY(red) x4  LEMON(yellow) x10  BELL(orange) x20  BAR(gray) x40  SEVEN(purple) x100  DIAMOND(cyan) x200  /  2 CHERRY x2",
      "[スロット] 真ん中の列に3つ: チェリー(赤) x4  レモン(黄) x10  ベル(橙) x20  BAR(灰) x40  セブン(紫) x100  ダイヤ(水色) x200  /  チェリー2つ x2"));
    return;
  }
  if (role === "spin" || role === "reel") bsSpin(pid, sl);
}

function bsSpin(pid, sl) {
  if (sl.busy) { if (sl.owner !== pid) pmsg(pid, tl(pid, "[SLOT] Someone is playing this slot.", "[スロット] ほかの人がプレイ中です。")); return; }
  var d = PD(pid), bet = BSLOT_CONFIG.BETS[sl.bet];
  if (d.coins < bet) { pmsg(pid, tl(pid, "[SLOT] Not enough Coins (", "[スロット] コインが足りません (") + Math.floor(d.coins) + " / " + bet + ")"); return; }
  d.coins -= bet;
  sl.busy = true; sl.owner = pid; sl.start = Date.now(); sl.lastStep = 0; sl.spinBet = bet;
  for (var r = 0; r < 3; r++) {
    sl.reels[r].target = Math.floor(Math.random() * BSLOT_STRIPS[r].length);   // uniform stop -> weighted symbol
    sl.reels[r].stopped = false;
  }
  bsInfo(sl, pid, tl(pid, "Spinning...", "回転中..."));
}

function bsTick(now) {
  for (var i = 0; i < BSLOTS.length; i++) {
    var sl = BSLOTS[i];
    if (!sl.busy || now - sl.lastStep < BSLOT_CONFIG.STEP_MS) continue;
    sl.lastStep = now;
    var t = now - sl.start, done = 0;
    for (var r = 0; r < 3; r++) {
      var rl = sl.reels[r];
      if (rl.stopped) { done++; continue; }
      if (t >= BSLOT_CONFIG.STOP_MS[r]) { rl.pos = rl.target; rl.stopped = true; done++; }
      else rl.pos = (rl.pos + 1) % BSLOT_STRIPS[r].length;
      bsDrawReel(sl, r);
    }
    if (done === 3) bsFinish(sl);
  }
}

function bsFinish(sl) {
  sl.busy = false;
  var pid = sl.owner, res = [];
  for (var r = 0; r < 3; r++) res.push(BSLOT_STRIPS[r][sl.reels[r].pos]);
  var mult = bsPayMult(res), win = sl.spinBet * mult;
  var line = BSLOT_NAMES[res[0]] + " | " + BSLOT_NAMES[res[1]] + " | " + BSLOT_NAMES[res[2]];
  if (!PPD[pid]) return;                         // player left: bet is lost like a real machine
  statGame(pid, sl.spinBet, win);
  if (win > 0) {
    PD(pid).coins += win;
    pmsg(pid, "[" + tl(pid, "SLOT", "スロット") + "] " + line + tl(pid, "  WIN " + win + " Coins (x" + mult + ")", "  当たり! " + win + "コイン (x" + mult + ")"));
    if (mult >= 100) psafe(function () { api.broadcastMessage("[SLOT] " + pname(pid) + " hit " + BSLOT_NAMES[res[0]] + " x3 and won " + win + " Coins!"); }, null);
  } else pmsg(pid, "[" + tl(pid, "SLOT", "スロット") + "] " + line + tl(pid, "  no win", "  はずれ"));
  bsInfo(sl, pid, win > 0 ? tl(pid, "WIN ", "当たり ") + win : tl(pid, "no win", "はずれ"));
}

// ---- saving: the list lives in the placer's player data ----------------------
function bsSave(pid) {
  var mine = [];
  for (var i = 0; i < BSLOTS.length; i++) if (BSLOTS[i].placer === pid) mine.push([BSLOTS[i].x, BSLOTS[i].y, BSLOTS[i].z, BSLOTS[i].fx, BSLOTS[i].fz, BSLOTS[i].saved.filter(function (s) { return s[3] !== "Air"; })]);
  psafe(function () { api.setPlayerDbValue(pid, BSLOT_CONFIG.DB_LIST, JSON.stringify(mine)); }, null);
}
function bsLoad(pid) {
  var raw = psafe(function () { return api.getPlayerDbValue(pid, BSLOT_CONFIG.DB_LIST); }, null);
  var list = [];
  try { list = JSON.parse(raw || "[]") || []; } catch (e) { list = []; }
  for (var i = 0; i < list.length; i++) {
    var e = list[i];
    if (bsFind(e[0], e[1], e[2])) continue;
    var old = {}, L = e[5] || [];
    for (var k = 0; k < L.length; k++) old[L[k][0] + "," + L[k][1] + "," + L[k][2]] = L[k][3];
    var sl = bsCreate(e[0], e[1], e[2], e[3], e[4], old);
    sl.placer = pid;
  }
}

function bsAdmin(pid) {
  if (!BSLOT_CONFIG.ADMIN_NAMES.length) return true;
  return BSLOT_CONFIG.ADMIN_NAMES.indexOf(pname(pid)) >= 0;
}

function bsCommand(pid, command) {
  var raw = String(command || "").trim();
  if (raw.charAt(0) === "/") raw = raw.slice(1);
  var cmd = raw.split(/\s+/)[0].toLowerCase();
  if (cmd.indexOf("bslot") !== 0) return false;
  if (cmd !== "bslot_list" && !bsAdmin(pid)) { pmsg(pid, "[SLOT] no permission"); return true; }
  var pos = psafe(function () { return api.getPosition(pid); }, null);
  if (!pos) return true;
  if (cmd === "bslot_place") {
    var f = psafe(function () { return api.getPlayerFacingInfo(pid); }, null), dx = 0, dz = 1;
    if (f && f.dir) { if (Math.abs(f.dir[0]) > Math.abs(f.dir[2])) { dx = f.dir[0] > 0 ? 1 : -1; dz = 0; } else { dx = 0; dz = f.dir[2] > 0 ? 1 : -1; } }
    // the slot stands 3 blocks ahead and faces back toward the player
    var sl = bsCreate(Math.floor(pos[0]) + dx * 3, Math.floor(pos[1]), Math.floor(pos[2]) + dz * 3, -dx, -dz);
    sl.placer = pid;
    bsSave(pid);
    pmsg(pid, "[SLOT] Classic slot #" + sl.id + " placed. Right click the RED block to spin, GREEN blocks to change the bet, BLUE for pays.");
    return true;
  }
  if (cmd === "bslot_remove") {
    var best = null, bd = 1e9;
    for (var i = 0; i < BSLOTS.length; i++) {
      var s = BSLOTS[i], dd = Math.pow(s.x - pos[0], 2) + Math.pow(s.z - pos[2], 2);
      if (dd < bd) { bd = dd; best = s; }
    }
    if (!best || bd > 100) { pmsg(pid, "[SLOT] no slot within 10 blocks"); return true; }
    var placer = best.placer;
    bsRemove(best);
    if (placer !== undefined && PPD[placer]) bsSave(placer);
    pmsg(pid, "[SLOT] slot #" + best.id + " removed");
    return true;
  }
  if (cmd === "bslot_list") {
    var L = [];
    for (var j = 0; j < BSLOTS.length; j++) L.push("#" + BSLOTS[j].id + " (" + BSLOTS[j].x + ", " + BSLOTS[j].y + ", " + BSLOTS[j].z + ")");
    pmsg(pid, "[SLOT] " + (L.join("  ") || "none"));
    return true;
  }
  if (cmd === "bslot_test") {          // checks every block name above the player's head
    var B = BSLOT_CONFIG.BLOCKS, names = [B.FRAME, B.TOP, B.INFO, B.SPIN, B.BET, B.BET_ON].concat(B.SYMS), bad = [];
    var x = Math.floor(pos[0]), y = Math.floor(pos[1]) + 4, z = Math.floor(pos[2]);
    var old = bsGet(x, y, z);
    for (var n = 0; n < names.length; n++) { bsSet(x, y, z, names[n]); if (bsGet(x, y, z) !== names[n]) bad.push(names[n]); }
    bsSet(x, y, z, old || "Air");
    pmsg(pid, bad.length ? "[SLOT] these block names do not work: " + bad.join(", ") : "[SLOT] all block names OK");
    return true;
  }
  return false;
}

// ---- hook into the phone callbacks -------------------------------------------
(function () {
  var cmd0 = PHONE_CB.playerCommand, alt0 = PHONE_CB.onPlayerAttemptAltAction, click0 = PHONE_CB.onPlayerClick;
  var join0 = PHONE_CB.onPlayerJoin, tick0 = PHONE_CB.tick;
  PHONE_CB.blockSlotHit = hit;
  var last = {};
  function hit(pid, x, y, z) {
    if (x === undefined || x === null) return false;
    var f = bsFind(x, y, z);
    if (!f) return false;
    var now = Date.now();
    if (last[pid] && now - last[pid] < 250) return true;     // click cooldown
    last[pid] = now;
    bsPress(pid, f.sl, f.role);
    return true;
  }
  PHONE_CB.playerCommand = function (pid, c) { return bsCommand(pid, c) || cmd0(pid, c); };
  PHONE_CB.onPlayerAttemptAltAction = function (pid, x, y, z, block, eid) {
    if (hit(pid, x, y, z)) return "preventAction";
    return alt0(pid, x, y, z, block, eid);
  };
  PHONE_CB.onPlayerClick = function (pid, alt, x, y, z, block, eid) {
    if (!alt && hit(pid, x, y, z)) return;
    return click0(pid, alt, x, y, z, block, eid);
  };
  PHONE_CB.onPlayerJoin = function (pid) { var r = join0(pid); bsLoad(pid); return r; };
  PHONE_CB.onReload = bsLoad;
  PHONE_CB.tick = function (ms) { var r = tick0(ms); bsTick(Date.now()); return r; };
  // slot blocks can not be broken
  var break0 = PHONE_CB.onPlayerAttemptBreakBlock;
  PHONE_CB.onPlayerAttemptBreakBlock = PHONE_CB.onPlayerAttemptChangeBlock = function (pid, x, y, z) { return bsFind(x, y, z) ? "preventChange" : break0(pid); };
})();
