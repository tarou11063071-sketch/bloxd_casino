// ============================================================================
// 04_games_slot_roulette.js  -  Slot Machine / Roulette
// ============================================================================

// ============================================================================
// SLOT MACHINE
// ----------------------------------------------------------------------------
// 3 independent reels, 6 symbols each, payline = center row.
// Symbol weights per reel (total 32):
//   CHERRY 10 / LEMON 8 / BELL 6 / BAR 4 / SEVEN 2 / DIAMOND 2
// Pays (total return x bet):
//   3x CHERRY  x4    3x LEMON x10   3x BELL x20   3x BAR x40
//   3x SEVEN   x100  3x DIAMOND x200 (JACKPOT)
//   exactly 2 CHERRY anywhere (not 3)  x2
// Exact RTP = 0.9644 (96.4%), hit rate 25.7%   (see test/rtp_check.js)
// ============================================================================
var SLOT_WEIGHTS = [10, 8, 6, 4, 2, 2];
var SLOT_PAY3 = [4, 10, 20, 40, 100, 200];
var SLOT_PAY_TWO_CHERRY = 2;
var SLOT_SYMS = [
  { name: "CHERRY",  parts: [[0, -0.03, 0.15, 0.1, "#d01010"], [0.02, 0.06, 0.03, 0.09, "#20a020"]] },
  { name: "LEMON",   parts: [[0, 0, 0.2, 0.14, "#f0e020"]] },
  { name: "BELL",    parts: [[0, 0.045, 0.08, 0.08, "#f0a010"], [0, -0.035, 0.18, 0.08, "#f0a010"]] },
  { name: "BAR",     parts: [[0, 0, 0.24, 0.1, "#202020"]] },
  { name: "SEVEN",   parts: [[0, 0.07, 0.18, 0.05, "#e01060"], [0.06, -0.02, 0.05, 0.16, "#e01060"]] },
  { name: "DIAMOND", parts: [[0, 0, 0.07, 0.2, "#20c8f0"], [0, 0, 0.18, 0.07, "#20c8f0"]] }
];

function weightedPick(weights) {
  var total = 0, i;
  for (i = 0; i < weights.length; i++) total += weights[i];
  var r = Math.random() * total;
  for (i = 0; i < weights.length; i++) { r -= weights[i]; if (r < 0) return i; }
  return weights.length - 1;
}

function slotPayMult(res) {
  var a = res[0], b = res[1], c = res[2];
  if (a === b && b === c) return SLOT_PAY3[a];
  var ch = (a === 0 ? 1 : 0) + (b === 0 ? 1 : 0) + (c === 0 ? 1 : 0);
  if (ch === 2) return SLOT_PAY_TWO_CHERRY;
  return 0;
}

var SLOT_CY = 1.62, SLOT_R = 0.28, SLOT_CZ = 0.04, SLOT_REEL_X = [-0.42, 0, 0.42];
var SLOT_STEP = Math.PI * 2 / 6;
var SLOT_SPEED = 14;            // rad/s while spinning
var SLOT_DECEL_MS = 550;        // ease-out stop time of one reel

function buildSlot(m) {
  // Cabinet
  m.box(0, 0.54, 0, 1.6, 1.08, 0.9, COL.CABINET);
  m.box(0, 1.12, 0.6, 1.6, 0.08, 0.32, COL.CABINET_DARK);                 // button shelf
  m.box(0, 1.6, -0.42, 1.6, 1.0, 0.06, COL.CABINET_DARK);                 // back wall
  m.box(-0.77, 1.6, 0, 0.06, 1.0, 0.9, COL.CABINET);                      // side L
  m.box(0.77, 1.6, 0, 0.06, 1.0, 0.9, COL.CABINET);                       // side R
  m.box(0, 2.14, 0, 1.6, 0.08, 0.9, COL.CABINET_DARK);                    // roof
  m.box(0, 0.06, 0, 1.75, 0.12, 1.0, COL.CHROME);                          // chrome plinth
  m.box(0, 2.46, 0.05, 1.4, 0.5, 0.3, COL.GOLD, { emissive: COL.GOLD_DARK }); // top sign
  drawGlyphs(m, "777", 0, 2.46, 0.215, 1.35, COL.RED);                        // "777" on the sign
  m.box(0, 2.76, 0.05, 1.0, 0.1, 0.26, COL.GOLD, { emissive: COL.GOLD_DARK });   // rounded topper (steps)
  m.box(0, 0.72, 0.47, 0.8, 0.1, 0.12, COL.CHROME);                          // coin tray
  // Front panel with a window (reels visible through the opening)
  var oh = 0.21;
  m.box(0, (SLOT_CY + oh + 2.1) / 2, 0.42, 1.5, 2.1 - SLOT_CY - oh, 0.05, COL.CABINET);
  m.box(0, (1.16 + SLOT_CY - oh) / 2, 0.42, 1.5, SLOT_CY - oh - 1.16, 0.05, COL.CABINET);
  m.box(-0.67, SLOT_CY, 0.42, 0.16, oh * 2, 0.05, COL.CABINET);
  m.box(0.67, SLOT_CY, 0.42, 0.16, oh * 2, 0.05, COL.CABINET);
  m.box(-0.21, SLOT_CY, 0.42, 0.08, oh * 2, 0.05, COL.GOLD);
  m.box(0.21, SLOT_CY, 0.42, 0.08, oh * 2, 0.05, COL.GOLD);
  m.box(0, SLOT_CY + oh + 0.02, 0.45, 1.3, 0.04, 0.03, COL.GOLD, { emissive: COL.GOLD_DARK }); // gold window trim
  m.box(0, SLOT_CY - oh - 0.02, 0.45, 1.3, 0.04, 0.03, COL.GOLD, { emissive: COL.GOLD_DARK });
  m.box(-0.61, SLOT_CY, 0.45, 0.05, 0.03, 0.02, COL.RED, { emissive: COL.RED }); // payline marks
  m.box(0.61, SLOT_CY, 0.45, 0.05, 0.03, 0.02, COL.RED, { emissive: COL.RED });

  // Reels: cream drum (hides back symbols) + symbol meshes on the drum circle
  m.reels = [];
  for (var r = 0; r < 3; r++) {
    m.box(SLOT_REEL_X[r], SLOT_CY, SLOT_CZ, 0.34, SLOT_R * 1.45, SLOT_R * 1.45, COL.CREAM);
    var reel = { angle: Math.random() * Math.PI * 2, state: "idle", parts: [], result: 0 };
    for (var s = 0; s < 6; s++) {
      var sym = SLOT_SYMS[s];
      for (var k = 0; k < sym.parts.length; k++) {
        var pp = sym.parts[k];
        var id = m.box(SLOT_REEL_X[r] + pp[0], SLOT_CY, SLOT_CZ, pp[2], pp[3], 0.04, pp[4], { emissive: shade(pp[4], 0.35) });
        if (id !== null) reel.parts.push({ id: id, sym: s, dx: pp[0], dy: pp[1] });
      }
    }
    // snap to a random symbol at start
    reel.angle = -Math.floor(Math.random() * 6) * SLOT_STEP;
    m.reels.push(reel);
    slotPlaceReel(m, r);
  }

  // Lever (right side)
  m.box(0.86, 1.4, 0.1, 0.12, 0.26, 0.22, COL.CHROME);
  m.leverRod = m.button(0.93, 1.78, 0.1, 0.05, 0.6, 0.05, COL.CHROME, "PULL LEVER (SPIN)", function (pid) { slotSpin(m, pid); });
  m.leverKnob = m.button(0.93, 2.1, 0.1, 0.15, 0.15, 0.15, COL.RED, "PULL LEVER (SPIN)", function (pid) { slotSpin(m, pid); });

  // Shelf buttons
  addBetButtons(m, -0.65, 1.2, 0.6, 0.28, simpleBetSelect(m));
  m.button(0.48, 1.2, 0.6, 0.34, 0.08, 0.22, COL.BTN_RED, "SPIN", function (pid) { slotSpin(m, pid); });

  m.furn(0, 0, 1, CONFIG.FURN.CARPET);                                        // carpet in front
  m.furn(0, 0, -1, CONFIG.FURN.BASE);                                         // service box behind

  m.lastResult = null;
  m.lastWin = 0;
  m.tick = function (now) { slotTick(m, now); };
  m.hudLines = function (pid) {
    var L = [T(pid, "game") + ": " + T(pid, "slotName") + " (" + m.id + ")",
             T(pid, "bet") + ": " + m.bet()];
    if (m.roundActive) L.push(T(pid, "slotSpin"));
    else if (m.lastResult) {
      L.push("> " + SLOT_SYMS[m.lastResult[0]].name + " | " + SLOT_SYMS[m.lastResult[1]].name + " | " + SLOT_SYMS[m.lastResult[2]].name);
      if (m.lastWin > 0) L.push("WIN " + fmtNum(m.lastWin));
    }
    L.push("3x DIAMOND x200 / 3x 7 x100");
    L.push("3x BAR x40 / BELL x20 / LEMON x10");
    L.push("3x CHERRY x4 / 2x CHERRY x2");
    return L;
  };
}

function slotPlaceReel(m, r) {
  var reel = m.reels[r];
  for (var i = 0; i < reel.parts.length; i++) {
    var p = reel.parts[i];
    var th = reel.angle + p.sym * SLOT_STEP;
    var c = Math.cos(th), s = Math.sin(th);
    m.move(p.id, SLOT_REEL_X[r] + p.dx, SLOT_CY + p.dy * Math.max(0, c) - SLOT_R * s, SLOT_CZ + SLOT_R * c);
  }
}

function slotSpin(m, pid) {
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
  m.spinStart = now;
  for (var r = 0; r < 3; r++) {
    var reel = m.reels[r];
    reel.result = weightedPick(SLOT_WEIGHTS);
    reel.state = "spin";
    reel.stopAt = now + 1100 + r * 650;          // left -> middle -> right
  }
  // Lever animation
  m.leverAnim = now;
  sfxAt(m.origin, "lever", 0.9, 0.5);
  sfxAt(m.origin, "lever", 0.9, 0.8, 140);
  m.sfxNext = now + 450;
  touchMachineHud(m);
}

function slotTick(m, now) {
  // lever
  if (m.leverAnim) {
    var lt = now - m.leverAnim, off;
    if (lt < 150) off = 0.45 * lt / 150;
    else if (lt < 450) off = 0.45 * (1 - (lt - 150) / 300);
    else { off = 0; m.leverAnim = 0; }
    if (m.leverRod !== null) m.move(m.leverRod, 0.93, 1.78 - off, 0.1);
    if (m.leverKnob !== null) m.move(m.leverKnob, 0.93, 2.1 - off, 0.1);
  }
  if (!m.roundActive) return;
  var dt = Math.min(0.1, (now - (m.lastTick || now)) / 1000);
  m.lastTick = now;
  var allDone = true;
  for (var r = 0; r < 3; r++) {
    var reel = m.reels[r];
    if (reel.state === "spin" || reel.state === "approach") {
      reel.angle += SLOT_SPEED * dt;
      var brake = SLOT_SPEED * SLOT_DECEL_MS / 2000;      // distance needed to brake
      if (reel.state === "spin" && now >= reel.stopAt) {
        // target: symbol `result` exactly at the front (angle = -k*step mod 2PI)
        var want = -reel.result * SLOT_STEP, twoPi = Math.PI * 2;
        reel.target = want + Math.ceil((reel.angle + brake - want) / twoPi) * twoPi;
        reel.state = "approach";
      }
      if (reel.state === "approach" && reel.angle >= reel.target - brake) {
        var dist = Math.max(0.01, reel.target - reel.angle);
        reel.decel = { from: reel.angle, to: reel.target, start: now, dur: 2 * dist / SLOT_SPEED * 1000 };
        reel.state = "decel";
      }
      allDone = false;
    } else if (reel.state === "decel") {
      var t = (now - reel.decel.start) / reel.decel.dur;
      if (t >= 1) {
        reel.angle = reel.decel.to;
        reel.state = "idle";
        sfxAt(m.origin, "stop", 0.95, 0.7 + 0.12 * r);
      } else {
        var e = 1 - (1 - t) * (1 - t);
        reel.angle = reel.decel.from + (reel.decel.to - reel.decel.from) * e;
        allDone = false;
      }
    }
    slotPlaceReel(m, r);
  }
  if (!allDone && now >= (m.sfxNext || 0)) { m.sfxNext = now + 105; m.sfxCnt = (m.sfxCnt || 0) + 1; sfxAt(m.origin, "tick", 0.3, 1.15 + (m.sfxCnt % 3) * 0.15); }
  if (allDone) slotFinish(m);
}

function slotFinish(m) {
  var pid = m.owner;
  var res = [m.reels[0].result, m.reels[1].result, m.reels[2].result];
  for (var r = 0; r < 3; r++) slotPlaceReel(m, r);
  var mult = slotPayMult(res);
  var pay = m.spinBet * mult;
  m.lastResult = res;
  m.lastWin = pay;
  m.roundActive = false;
  m.lastTick = 0;
  m.release();
  if (pay > 0) giveChips(pid, pay);
  if (PDATA[pid]) {
    msg(pid, "[ " + SLOT_SYMS[res[0]].name + " | " + SLOT_SYMS[res[1]].name + " | " + SLOT_SYMS[res[2]].name + " ]", C_INFO);
    reportResult(pid, m.spinBet, pay, "Slot " + m.id);
  }
  if (mult >= 100) {
    fxBurst(m, 0, 2.5, 0.4, "#ffd040", 120);
    fxBurst(m, 0, 1.6, 0.6, "#ff60c0", 80);
    broadcast("[ JACKPOT ] " + playerName(pid) + " hit 3x " + SLOT_SYMS[res[0]].name + " (x" + mult + ") = " + fmtNum(pay) + " Chips at " + m.id + "!", "#ffd040");
    sfxFanfare(m.origin, true);
  } else if (mult > 0) {
    fxBurst(m, 0, 2.0, 0.5, "#ffe060", 25);
    sfxFanfare(m.origin, false);
  }
  touchMachineHud(m);
}

// ============================================================================
// ROULETTE  (European single zero, 37 pockets)
// ----------------------------------------------------------------------------
//   RED / BLACK / ODD / EVEN : win 18/37, pays x2 (1:1)   -> RTP 36/37 = 97.3%
//   GREEN 0                  : win  1/37, pays x36 (35:1) -> RTP 36/37 = 97.3%
//   0 loses every even-money bet.
// Multiplayer: anyone can bet during the countdown (15s after the first bet,
// or earlier when a bettor presses SPIN).
// ============================================================================
var ROU_ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
var ROU_RED = { 1: 1, 3: 1, 5: 1, 7: 1, 9: 1, 12: 1, 14: 1, 16: 1, 18: 1, 19: 1, 21: 1, 23: 1, 25: 1, 27: 1, 30: 1, 32: 1, 34: 1, 36: 1 };
var ROU_COUNTDOWN_MS = 15000;
var ROU_SPIN_MS = 7000, ROU_T1 = 3600, ROU_T2 = 5200;
var ROU_CX = -0.85, ROU_CZ = 0, ROU_R_POCKET = 0.72, ROU_R_TRACK = 0.88;
var ROU_STEP = Math.PI * 2 / 37;

function rouColor(n) { return n === 0 ? "GREEN" : (ROU_RED[n] ? "RED" : "BLACK"); }
function rouPayMult(kind, n) {
  if (kind === "GREEN") return n === 0 ? 36 : 0;
  if (n === 0) return 0;
  if (kind === "RED") return ROU_RED[n] ? 2 : 0;
  if (kind === "BLACK") return ROU_RED[n] ? 0 : 2;
  if (kind === "ODD") return (n % 2 === 1) ? 2 : 0;
  if (kind === "EVEN") return (n % 2 === 0) ? 2 : 0;
  return 0;
}

function wrapPi(a) {
  var t = Math.PI * 2;
  a = a % t;
  if (a > Math.PI) a -= t;
  if (a < -Math.PI) a += t;
  return a;
}

// ---- Numbers on the wheel -----------------------------------------------------------
// 3x5 pixel digits lying flat on the pocket (read from the table front). A digit is one white
// block plus a few small blocks (in the pocket colour) that cut its holes, so a two digit
// number costs about 5 meshes. The layer is optional: it is built only while there is room
// (shedDecor() removes it when another machine needs the meshes).
var ROU_CELL = 0.014;
var ROU_DIGIT = {
  "0": ["111", "101", "101", "101", "111"], "1": ["1", "1", "1", "1", "1"],
  "2": ["111", "001", "111", "100", "111"], "3": ["111", "001", "111", "001", "111"],
  "4": ["101", "101", "111", "001", "001"], "5": ["111", "100", "111", "001", "111"],
  "6": ["111", "100", "111", "101", "111"], "7": ["111", "001", "001", "001", "001"],
  "8": ["111", "101", "111", "101", "111"], "9": ["111", "101", "111", "001", "111"]
};
var ROU_DIGIT_HOLES = {};
(function () {
  for (var d in ROU_DIGIT) {
    var inv = ROU_DIGIT[d].map(function (r) { return r.replace(/0/g, "x").replace(/1/g, "0").replace(/x/g, "1"); });
    ROU_DIGIT_HOLES[d] = bitmapRects(inv);
  }
})();
function rouNumberCost() {
  var n = 0;
  for (var k = 0; k < 37; k++) {
    var t = String(k);
    for (var i = 0; i < t.length; i++) n += 1 + ROU_DIGIT_HOLES[t.charAt(i)].length;
  }
  return n;
}
var ROU_NUM_EST = rouNumberCost();
var ROU_DISP = { x: 0.85, y: 1.33, z: -1.0 };       // big "last number" panel on the back rail

// One number lying on a pocket: white digit blocks, then the hole blocks on top of them
function rouDrawNumber(m, text, cx, cz, bg, list) {
  var c = ROU_CELL, widths = [], total = 0, i, j;
  for (i = 0; i < text.length; i++) { widths.push(ROU_DIGIT[text.charAt(i)][0].length); total += widths[i] + (i > 0 ? 1 : 0); }
  var x0 = cx - total * c / 2, z0 = cz - 2.5 * c, off = 0, id;
  for (i = 0; i < text.length; i++) {
    var d = text.charAt(i), w = widths[i];
    id = m.box(x0 + (off + w / 2) * c, 1.08, z0 + 2.5 * c, w * c, 0.008, 5 * c, "#ffffff", { emissive: "#ffffff" });
    if (id !== null) list.push(id);
    var hl = ROU_DIGIT_HOLES[d];
    for (j = 0; j < hl.length; j++) {
      var q = hl[j];
      id = m.box(x0 + (off + (q.x0 + q.x1 + 1) / 2) * c, 1.0845, z0 + (q.y0 + q.y1 + 1) / 2 * c,
                 (q.x1 - q.x0 + 1) * c, 0.003, (q.y1 - q.y0 + 1) * c, bg);
      if (id !== null) list.push(id);
    }
    off += w + 1;
  }
}
function rouNumbersOn(m) {
  if (m.numIds.length) return true;
  DECOR_BUILDING = true;
  for (var i = 0; i < 37; i++) {
    var n = ROU_ORDER[i];
    var bg = n === 0 ? COL.GREEN0 : (ROU_RED[n] ? COL.RED : COL.BLACK);
    var pa = i * ROU_STEP;
    rouDrawNumber(m, String(n), ROU_CX + ROU_R_POCKET * Math.cos(pa), ROU_CZ + ROU_R_POCKET * Math.sin(pa), bg, m.numIds);
  }
  DECOR_BUILDING = false;
  return true;
}
function rouNumbersOff(m) { m.delList(m.numIds); }

// Big number of the last spin on a coloured panel standing on the back rail (facing the players):
// white digit blocks with the holes cut by small blocks in the panel colour (about 7 meshes)
function rouShowResult(m, n) {
  m.delList(m.dispIds);
  var col = n === null ? "#2a1608" : (n === 0 ? COL.GREEN0 : (ROU_RED[n] ? COL.RED : COL.BLACK));
  m.dispIds.push(m.box(ROU_DISP.x, ROU_DISP.y, ROU_DISP.z, 0.84, 0.5, 0.05, col, { emissive: n === null ? "#2a1608" : shade(col, 0.5) }));
  if (n === null) return;
  var text = String(n), c = 0.07, i, j, id, widths = [], total = 0;
  for (i = 0; i < text.length; i++) { widths.push(ROU_DIGIT[text.charAt(i)][0].length); total += widths[i] + (i > 0 ? 1 : 0); }
  var x0 = ROU_DISP.x - total * c / 2, off = 0, zf = ROU_DISP.z + 0.04, y0 = ROU_DISP.y + 2.5 * c;
  for (i = 0; i < text.length; i++) {
    var w = widths[i], hl = ROU_DIGIT_HOLES[text.charAt(i)];
    id = m.box(x0 + (off + w / 2) * c, ROU_DISP.y, zf, w * c, 5 * c, 0.03, "#ffffff", { emissive: "#ffffff" });
    if (id !== null) m.dispIds.push(id);
    for (j = 0; j < hl.length; j++) {
      var q = hl[j];
      id = m.box(x0 + (off + (q.x0 + q.x1 + 1) / 2) * c, y0 - (q.y0 + q.y1 + 1) / 2 * c, zf + 0.012,
                 (q.x1 - q.x0 + 1) * c, (q.y1 - q.y0 + 1) * c, 0.01, col, { emissive: shade(col, 0.5) });
      if (id !== null) m.dispIds.push(id);
    }
    off += w + 1;
  }
}

function buildRoulette(m) {
  m.box(0, 0.45, 0, 3.4, 0.9, 2.2, COL.WOOD);
  m.box(0, 0.93, 0, 3.2, 0.06, 2.0, COL.FELT);
  tableRail(m, 3.2, 2.0, 1.0, 0);
  m.box(0, 1.0, -1.0, 3.36, 0.12, 0.16, "#2a140a");                          // back rail
  m.box(0.6, 1.0, -0.84, 0.9, 0.06, 0.16, "#1a1a1a");                         // dealer chip rack
  m.furn(-2, 0, 2, CONFIG.FURN.STOOL); m.furn(2, 0, 2, CONFIG.FURN.STOOL);   // stools + carpet in front
  m.furnRow(-1, 1, 0, 2, CONFIG.FURN.CARPET);
  // Wheel
  m.box(ROU_CX, 0.97, ROU_CZ, 2.05, 0.04, 2.05, COL.GOLD, { emissive: COL.GOLD_DARK });   // gold rim
  m.box(ROU_CX, 0.99, ROU_CZ, 1.95, 0.08, 1.95, COL.WOOD_DARK);
  m.box(ROU_CX, 1.02, ROU_CZ, 1.6, 0.04, 1.6, "#2a1608");
  m.box(ROU_CX, 1.12, ROU_CZ, 0.32, 0.2, 0.32, COL.GOLD, { emissive: COL.GOLD_DARK });
  m.wheelAngle = 0;
  m.pockets = [];
  // The pockets (and their numbers) stand still so that they can be read; the spokes turn and the ball
  // runs around, then drops into the pocket of the winning number.
  m.numIds = [];
  for (var i = 0; i < 37; i++) {
    var n = ROU_ORDER[i];
    var col = n === 0 ? COL.GREEN0 : (ROU_RED[n] ? COL.RED : COL.BLACK);
    var pa = i * ROU_STEP;
    m.pockets.push(m.box(ROU_CX + ROU_R_POCKET * Math.cos(pa), 1.06, ROU_CZ + ROU_R_POCKET * Math.sin(pa), 0.11, 0.03, 0.11, col));
  }
  m.numTry = 0;
  m.shed = function () { rouNumbersOff(m); };
  m.dispIds = [];
  rouShowResult(m, m.lastNum === undefined ? null : m.lastNum);
  m.knobs = [];
  for (var k = 0; k < 4; k++) m.knobs.push(m.box(ROU_CX, 1.16, ROU_CZ, 0.07, 0.06, 0.07, COL.GOLD));
  m.ball = m.box(ROU_CX + ROU_R_TRACK, 1.1, ROU_CZ, 0.08, 0.08, 0.08, COL.WHITE, { emissive: "#606060" });
  m.ballAngle = 0; m.ballR = ROU_R_TRACK;
  rouPlaceWheel(m);

  // Bet pads (flat 3D buttons on the felt)
  m.padPos = {
    GREEN: [0.85, -0.6], RED: [0.55, -0.12], BLACK: [1.15, -0.12], ODD: [0.55, 0.36], EVEN: [1.15, 0.36]
  };
  m.button(0.85, 0.98, -0.6, 1.1, 0.05, 0.32, COL.GREEN0, "BET GREEN 0 (pays 35:1)", function (pid) { rouBet(m, pid, "GREEN"); });
  m.button(0.55, 0.98, -0.12, 0.52, 0.05, 0.4, COL.RED, "BET RED (1:1)", function (pid) { rouBet(m, pid, "RED"); });
  m.button(1.15, 0.98, -0.12, 0.52, 0.05, 0.4, COL.BLACK, "BET BLACK (1:1)", function (pid) { rouBet(m, pid, "BLACK"); });
  m.button(0.55, 0.98, 0.36, 0.52, 0.05, 0.4, COL.CREAM, "BET ODD (1:1)", function (pid) { rouBet(m, pid, "ODD"); });
  m.button(1.15, 0.98, 0.36, 0.52, 0.05, 0.4, COL.BTN_GREY, "BET EVEN (1:1)", function (pid) { rouBet(m, pid, "EVEN"); });
  m.chipMarks = {};

  m.pbet = {};   // per-player bet size index
  addBetButtons(m, 0.25, 0.99, 0.8, 0.3, function (pid, idx) {
    m.pbet[pid] = idx;
    msgT(pid, C_INFO, "betSet", CONFIG.BET_STEPS[idx]);
    touchMachineHud(m);
  });
  m.button(1.45, 1.0, 0.8, 0.24, 0.1, 0.24, COL.BTN_GOLD, "SPIN NOW", function (pid) { rouSpinNow(m, pid); });

  m.phase = "open";        // open -> countdown -> spinning -> result -> open
  m.bets = {};             // pid -> {RED: n, ...}
  m.history = [];
  m.tick = function (now) { rouTick(m, now); };
  m.onPlayerLeave = function (pid) { rouLeave(m, pid); };
  m.onDestroy = function () { rouRefundAll(m); };
  m.hudLines = function (pid) {
    var idx = (m.pbet[pid] === undefined) ? CONFIG.DEFAULT_BET_INDEX : m.pbet[pid];
    var L = [T(pid, "game") + ": " + T(pid, "rouName") + " (" + m.id + ")",
             T(pid, "bet") + ": " + CONFIG.BET_STEPS[idx]];
    if (m.phase === "countdown") L.push(T(pid, "rouCountdown", Math.max(0, Math.ceil((m.deadline - Date.now()) / 1000))));
    else if (m.phase === "spinning") L.push(T(pid, "rouClosed"));
    var b = m.bets[pid];
    if (b) {
      var parts = [];
      for (var kk in b) parts.push(kk + " " + b[kk]);
      L.push("> " + parts.join(", "));
    }
    if (m.history.length) L.push("Last: " + m.history.join(" "));
    return L;
  };
}

function rouPlaceWheel(m) {
  for (var k = 0; k < m.knobs.length; k++) {
    var b = m.wheelAngle + k * Math.PI / 2;
    if (m.knobs[k] !== null) m.move(m.knobs[k], ROU_CX + 0.24 * Math.cos(b), 1.16, ROU_CZ + 0.24 * Math.sin(b));
  }
  if (m.ball !== null) {
    var y = 1.06 + 0.04 + (m.ballR - ROU_R_POCKET) * 0.12;
    m.move(m.ball, ROU_CX + m.ballR * Math.cos(m.ballAngle), y, ROU_CZ + m.ballR * Math.sin(m.ballAngle));
  }
}

function rouBet(m, pid, kind) {
  if (m.phase === "spinning" || m.phase === "result") { msgT(pid, C_LOSE, "rouClosed"); return; }
  var idx = (m.pbet[pid] === undefined) ? CONFIG.DEFAULT_BET_INDEX : m.pbet[pid];
  var amt = CONFIG.BET_STEPS[idx];
  var b = m.bets[pid] || {};
  var total = 0;
  for (var k in b) total += b[k];
  if (total + amt > CONFIG.ROULETTE_MAX_TOTAL_BET) { msgT(pid, C_LOSE, "rouMax", CONFIG.ROULETTE_MAX_TOTAL_BET); return; }
  if (!takeChips(pid, amt)) { msgT(pid, C_LOSE, "noChips"); return; }
  b[kind] = (b[kind] || 0) + amt;
  m.bets[pid] = b;
  msgT(pid, C_INFO, "rouBetPlaced", amt, kind, total + amt);
  if (!m.chipMarks[kind]) {
    var pp = m.padPos[kind];
    m.chipMarks[kind] = m.box(pp[0], 1.04, pp[1], 0.16, 0.05, 0.16, COL.GOLD, { emissive: COL.GOLD_DARK });
  }
  if (m.phase === "open") {
    m.phase = "countdown";
    m.deadline = Date.now() + ROU_COUNTDOWN_MS;
    m.lastAnnounce = 99;
  }
  sfxTo(pid, "coin", 0.6, 1);
  sfxAt(m.origin, "chip", 0.4, 1.3, 120);
  touchMachineHud(m);
}

function rouSpinNow(m, pid) {
  if (m.phase === "spinning" || m.phase === "result") { msgT(pid, C_LOSE, "rouClosed"); return; }
  if (!m.bets[pid]) { msgT(pid, C_LOSE, "rouNoBets"); return; }
  rouStartSpin(m);
}

function rouStartSpin(m) {
  m.phase = "spinning";
  m.spinStart = Date.now();
  m.winIndex = Math.floor(Math.random() * 37);
  m.wheelStart = m.wheelAngle;
  m.ballStart = m.ballAngle;
  m.ballR = ROU_R_TRACK;
  m.blendDiff = null;
  m.sfxNext = Date.now(); m.dropped = false;
  sfxAt(m.origin, "lever", 0.9, 0.55);
  touchMachineHud(m);
}

function rouTick(m, now) {
  if (!m.numIds.length && now >= m.numTry) {            // numbers on the pockets, while there is room
    m.numTry = now + 3000;
    if (MESH_COUNT + ROU_NUM_EST + 30 <= CONFIG.MESH_HARD_LIMIT) rouNumbersOn(m);
  }
  if (m.phase === "countdown") {
    var left = Math.ceil((m.deadline - now) / 1000);
    if (left !== m.lastAnnounce) {
      m.lastAnnounce = left;
      touchMachineHud(m);
      if (left > 0 && left <= 3) sfxAt(m.origin, "beep", 0.7, 1.5 + (3 - left) * 0.25);
      else if (left === 10 || left === 5) sfxAt(m.origin, "beep", 0.5, 1.2);
      if (left === 10 || left === 5 || left === 3) {
        for (var pid in m.bets) msgT(pidKey(pid), C_SYS, "rouCountdown", left);
      }
    }
    if (now >= m.deadline) rouStartSpin(m);
    return;
  }
  if (m.phase !== "spinning") {
    if (m.phase === "result" && now >= m.resultUntil) rouReset(m);
    return;
  }
  var t = now - m.spinStart;
  var ts = Math.min(t, ROU_SPIN_MS) / 1000, TT = ROU_SPIN_MS / 1000;
  // Wheel: linear deceleration to zero at the end
  var w0 = 3.2;
  m.wheelAngle = m.wheelStart + w0 * (ts - ts * ts / (2 * TT));
  var target = m.winIndex * ROU_STEP;          // the pockets stand still
  // Ball: runs the other way on the outer track, slows, drops into the pocket
  var tb = Math.min(t, ROU_T2) / 1000, TB = ROU_T2 / 1000;
  var free = m.ballStart - 11 * (tb - tb * tb / (2 * TB));
  if (t < ROU_T1) {
    m.ballAngle = free;
    m.ballR = ROU_R_TRACK;
  } else if (t < ROU_T2) {
    var raw = wrapPi(target - free);
    if (m.blendDiff === null) m.blendDiff = raw;
    else m.blendDiff += wrapPi(raw - m.blendDiff);
    var u = (t - ROU_T1) / (ROU_T2 - ROU_T1);
    var s = u * u * (3 - 2 * u);
    m.ballAngle = free + m.blendDiff * s;
    m.ballR = ROU_R_TRACK + (ROU_R_POCKET - ROU_R_TRACK) * s;
  } else {
    m.ballAngle = target;
    m.ballR = ROU_R_POCKET;
  }
  rouPlaceWheel(m);
  // ball clicks over the pockets: fast at first, slower toward the end
  if (t < ROU_T2 && now >= (m.sfxNext || 0)) { m.sfxNext = now + 60 + 260 * (t / ROU_T2) * (t / ROU_T2); sfxAt(m.origin, "tick", 0.3, 1.5 - 0.5 * (t / ROU_T2)); }
  else if (t >= ROU_T2 && !m.dropped) { m.dropped = true; sfxAt(m.origin, "drop", 0.8, 0.7); sfxAt(m.origin, "stop", 0.7, 0.9, 160); sfxAt(m.origin, "stop", 0.6, 1.1, 330); }
  if (t >= ROU_SPIN_MS) rouResolve(m);
}

function pidKey(k) {
  // object keys are strings; player ids may be numbers or strings
  var ids = safeCall(function () { return api.getPlayerIds(); }, []) || [];
  for (var i = 0; i < ids.length; i++) if (String(ids[i]) === String(k)) return ids[i];
  return k;
}

function rouResolve(m) {
  var n = ROU_ORDER[m.winIndex];
  var color = rouColor(n);
  m.history.unshift(String(n));
  if (m.history.length > 6) m.history.length = 6;
  var bigWinner = null, bigAmt = 0;
  for (var key in m.bets) {
    var pid = pidKey(key);
    var b = m.bets[key], bet = 0, pay = 0;
    for (var kind in b) { bet += b[kind]; pay += b[kind] * rouPayMult(kind, n); }
    if (!PDATA[pid]) continue;
    if (pay > 0) giveChips(pid, pay);
    msgT(pid, C_SYS, "rouResult", n, color);
    reportResult(pid, bet, pay, "Roulette " + m.id);
    if (pay - bet > bigAmt) { bigAmt = pay - bet; bigWinner = pid; }
  }
  if (bigWinner !== null) sfxFanfare(m.origin, n === 0);
  if (n === 0 && bigWinner !== null) fxBurst(m, ROU_CX, 1.4, ROU_CZ, "#20ff60", 80);
  else if (bigWinner !== null) fxBurst(m, ROU_CX, 1.4, ROU_CZ, "#ffd040", 30);
  m.lastNum = n;
  rouShowResult(m, n);
  m.phase = "result";
  m.resultUntil = Date.now() + 3500;
  touchMachineHud(m);
}

function rouClearMarks(m) {
  for (var k in m.chipMarks) m.del(m.chipMarks[k]);
  m.chipMarks = {};
}

function rouReset(m) {
  m.bets = {};
  rouClearMarks(m);
  m.phase = "open";
  touchMachineHud(m);
}

function rouLeave(m, pid) {
  var key = String(pid);
  if (!m.bets[key]) return;
  if (m.phase === "open" || m.phase === "countdown") {
    var b = m.bets[key], sum = 0;
    for (var k in b) sum += b[k];
    giveChips(pid, sum);
    delete m.bets[key];
    var any = false;
    for (var kk in m.bets) any = true;
    if (!any) rouReset(m);
  }
}

function rouRefundAll(m) {
  if (m.phase === "result") return;           // already paid
  for (var key in m.bets) {
    var pid = pidKey(key);
    var b = m.bets[key], sum = 0;
    for (var k in b) sum += b[k];
    if (PDATA[pid] && sum > 0) { giveChips(pid, sum); msgT(pid, C_SYS, "rouRefund"); }
  }
  m.bets = {};
}
