// ============================================================================
// 04_games_zblock_slot.js -  Block Slot: a slot machine made of real blocks
// ----------------------------------------------------------------------------
// Reels are 3x3 real blocks (middle row = payline) that change while spinning.
// Same symbols, weights and pays as the mesh slot (RTP 96.4%).
// Only the bet / SPIN buttons are meshes (6 meshes).
//   Local layout (dz = 0 is the machine block row, front = +dz):
//     y5      lamp . lamp           (lamps at x -1 / 1)
//     y4  G  G  G  G  G             G = gold frame
//     y3  G  r  r  r  G             r = reel blocks (top row)
//     y2  R  r  r  r  R             R = payline marks (red) / middle row
//     y1  G  r  r  r  G             bottom row
//     y0  B  B  B  B  B             B = base   (+ shelf at dz = 1 with buttons)
// ============================================================================
var BLOCK_SLOT_CONFIG = {
  SYMBOL_BLOCKS: ["Red Wool", "Yellow Wool", "Orange Wool", "Black Wool", "Pink Wool", "Cyan Wool"],  // CHERRY LEMON BELL BAR SEVEN DIAMOND
  FRAME: "Block of Gold", PAYLINE: "Red Concrete", BASE: "Black Concrete", LAMP: "Dim Lamp On",
  STEP_MS: 100,                   // one reel step while spinning
  SLOW_ADD_MS: 45,                // each step after the stop time is this much slower
  STOP_MS: [1200, 1800, 2400]     // reels stop left -> middle -> right
};
STR.en.bslotName = "Block Slot";
STR.jp.bslotName = "ブロックスロット";

// Place a block that belongs to the machine. force = may overwrite (own reel cells).
function bslotSet(m, dx, dy, dz, name, force) {
  var p = frameToWorld(m.frame, dx, dy, dz);
  var c = [Math.floor(p[0]), Math.floor(p[1] + 0.01), Math.floor(p[2])];
  if (!force) {
    var cur = safeCall(function () { return api.getBlock(c[0], c[1], c[2]); }, "Air");
    if (cur && cur !== "Air" && cur !== 0 && !isOwnOldBlock(m, c, cur, [name].concat(BLOCK_SLOT_CONFIG.SYMBOL_BLOCKS))) return null;   // never replace the world
    if (!CELL_OWNER[c.join(",")]) ownCell(m, m.blocks || (m.blocks = []), c);
  }
  safeCall(function () { api.setBlock(c[0], c[1], c[2], name); }, null);
  return c;
}

function bslotShow(m, r) {
  var reel = m.reels[r], S = BLOCK_SLOT_CONFIG.SYMBOL_BLOCKS;
  for (var row = 0; row < 3; row++) {          // row 0 = bottom, 1 = payline, 2 = top
    var cell = reel.cells[row];
    if (!cell) continue;
    var sym = ((reel.pos + 1 - row) % 6 + 6) % 6;
    if (reel.shown[row] === sym) continue;
    reel.shown[row] = sym;
    safeCall(function () { api.setBlock(cell[0], cell[1], cell[2], S[sym]); }, null);
  }
}

function buildBlockSlot(m) {
  var C = BLOCK_SLOT_CONFIG, x, y;
  m.noCollision = true;                          // real blocks already
  for (x = -2; x <= 2; x++) { bslotSet(m, x, 0, 0, C.BASE); bslotSet(m, x, 4, 0, C.FRAME); bslotSet(m, x, 0, 1, C.BASE); }
  for (y = 1; y <= 3; y++) { var side = (y === 2) ? C.PAYLINE : C.FRAME; bslotSet(m, -2, y, 0, side); bslotSet(m, 2, y, 0, side); }
  bslotSet(m, -1, 5, 0, C.LAMP); bslotSet(m, 1, 5, 0, C.LAMP);
  m.reels = [];
  for (var r = 0; r < 3; r++) {
    var reel = { pos: Math.floor(Math.random() * 6), state: "idle", result: 0, cells: [], shown: [-1, -1, -1], next: 0, stepMs: C.STEP_MS };
    for (var row = 0; row < 3; row++) reel.cells.push(bslotSet(m, r - 1, row + 1, 0, C.SYMBOL_BLOCKS[0]));
    m.reels.push(reel);
    bslotShow(m, r);
  }
  // buttons on the shelf (top of the dz = 1 base row is local y = 1)
  addBetButtons(m, -1.7, 1.04, 1.0, 0.32, simpleBetSelect(m));
  m.button(1.1, 1.05, 1.0, 0.6, 0.1, 0.4, COL.BTN_RED, "SPIN", function (pid) { bslotSpin(m, pid); });
  m.furn(0, 0, 2, CONFIG.FURN.CARPET);

  m.lastResult = null;
  m.lastWin = 0;
  m.tick = function (now) { bslotTick(m, now); };
  m.hudLines = function (pid) {
    var L = [T(pid, "game") + ": " + T(pid, "bslotName") + " (" + m.id + ")", T(pid, "bet") + ": " + m.bet()];
    if (m.roundActive) L.push(T(pid, "slotSpin"));
    else if (m.lastResult) {
      L.push("> " + SLOT_SYMS[m.lastResult[0]].name + " | " + SLOT_SYMS[m.lastResult[1]].name + " | " + SLOT_SYMS[m.lastResult[2]].name);
      if (m.lastWin > 0) L.push("WIN " + fmtNum(m.lastWin));
    }
    L.push("CYAN=DIAMOND x200 / PINK=7 x100");
    L.push("BLACK=BAR x40 / ORANGE=BELL x20");
    L.push("YELLOW=LEMON x10 / RED=CHERRY x4, 2x x2");
    return L;
  };
}

function bslotSpin(m, pid) {
  if (m.roundActive) {
    if (m.owner !== pid) msgT(pid, C_LOSE, "busy", playerName(m.owner));
    return;
  }
  var bet = m.bet();
  if (!takeChips(pid, bet)) { msgT(pid, C_LOSE, "noChips"); return; }
  m.owner = pid;
  m.roundActive = true;
  m.spinBet = bet;
  var now = Date.now();
  for (var r = 0; r < 3; r++) {
    var reel = m.reels[r];
    reel.result = weightedPick(SLOT_WEIGHTS);
    reel.state = "spin";
    reel.stepMs = BLOCK_SLOT_CONFIG.STEP_MS;
    reel.next = now;
    reel.stopAt = now + BLOCK_SLOT_CONFIG.STOP_MS[r];
  }
  sfxAt(m.origin, "lever", 0.9, 0.5);
  sfxAt(m.origin, "lever", 0.9, 0.8, 140);
  touchMachineHud(m);
}

function bslotTick(m, now) {
  if (!m.roundActive) return;
  var allDone = true;
  for (var r = 0; r < 3; r++) {
    var reel = m.reels[r];
    if (reel.state === "idle") continue;
    allDone = false;
    if (now < reel.next) continue;
    if (now >= reel.stopAt) {
      if (reel.pos === reel.result && reel.stepMs > BLOCK_SLOT_CONFIG.STEP_MS) {   // slowed down and on target
        reel.state = "idle";
        sfxAt(m.origin, "stop", 0.95, 0.7 + 0.12 * r);
        continue;
      }
      reel.stepMs += BLOCK_SLOT_CONFIG.SLOW_ADD_MS;
    }
    reel.pos = (reel.pos + 1) % 6;
    reel.next = now + reel.stepMs;
    if (now - (m.sfxLast || 0) > 90) { m.sfxLast = now; sfxAt(m.origin, "tick", 0.3, 1.2 + r * 0.15); }
    bslotShow(m, r);
  }
  if (allDone) bslotFinish(m);
}

function bslotFinish(m) {
  var pid = m.owner;
  var res = [m.reels[0].result, m.reels[1].result, m.reels[2].result];
  var mult = slotPayMult(res);
  var pay = m.spinBet * mult;
  m.lastResult = res;
  m.lastWin = pay;
  m.roundActive = false;
  m.release();
  if (pay > 0) giveChips(pid, pay);
  if (PDATA[pid]) {
    msg(pid, "[ " + SLOT_SYMS[res[0]].name + " | " + SLOT_SYMS[res[1]].name + " | " + SLOT_SYMS[res[2]].name + " ]", C_INFO);
    reportResult(pid, m.spinBet, pay, "Block Slot " + m.id);
  }
  if (mult >= 100) {
    fxBurst(m, 0, 4.5, 0.6, "#ffd040", 120);
    broadcast("[ JACKPOT ] " + playerName(pid) + " hit 3x " + SLOT_SYMS[res[0]].name + " (x" + mult + ") = " + fmtNum(pay) + " Chips at " + m.id + "!", "#ffd040");
    sfxFanfare(m.origin, true);
  } else if (mult > 0) {
    fxBurst(m, 0, 3.0, 0.6, "#ffe060", 25);
    sfxFanfare(m.origin, false);
  }
  touchMachineHud(m);
}
