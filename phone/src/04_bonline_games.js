// ============================================================================
// 04_bonline_games.js  -  Online casino inside the Casino app (Coins)
//   MINI SLOT  : 3 cells, 3 of a kind / 2 of a kind          RTP 97.7%
//   COIN FLIP  : HEADS / TAILS, win chance 47%, pays x2      RTP 94.0%
//   HIGH & LOW : 1..13, tie loses, step multiplier = k * 13 / winning cards,
//                k = 0.96 for the first guess, 0.995 after   RTP 96.0% .. 87% (20 guesses max)
// Graphics: picture parts (ui.part) on layers in front of the screen.
// ============================================================================
var OG_BETS = [10, 50, 100, 500];
var OG_SYMS = [                 // name, color, weight, pay 3 of a kind, pay 2 of a kind
  ["CHERRY", "#e02828", 6, 5, 0.4], ["LEMON", "#f0d820", 5, 10, 0.5], ["BELL", "#f09020", 4, 20, 0.7],
  ["BAR", "#202024", 3, 40, 1], ["SEVEN", "#a030e0", 2, 80, 1.5]
];
// symbol pictures: [dx, dy, w, h, color] in cell units (-0.5 .. 0.5)
var OG_PICS = [
  [[-0.17, -0.12, 0.3, 0.3, "#e02828"], [0.17, -0.16, 0.3, 0.3, "#c81818"], [0.02, 0.18, 0.08, 0.32, "#28a028"], [0.12, 0.3, 0.22, 0.08, "#28a028"]],
  [[0, 0, 0.62, 0.38, "#f0d820"], [0, 0, 0.36, 0.56, "#f0d820"], [0.3, 0.02, 0.1, 0.1, "#b8a010"]],
  [[0, 0.16, 0.26, 0.22, "#f0a020"], [0, -0.06, 0.46, 0.28, "#f09020"], [0, -0.26, 0.6, 0.08, "#c87010"], [0, -0.34, 0.1, 0.08, "#c87010"]],
  [[0, 0.16, 0.7, 0.18, "#202024"], [0, -0.12, 0.7, 0.18, "#202024"], [0, 0.16, 0.44, 0.05, "#f0f0f0"], [0, -0.12, 0.44, 0.05, "#f0f0f0"]],
  [[0, 0.26, 0.56, 0.14, "#a030e0"], [0.12, -0.02, 0.14, 0.32, "#a030e0"], [0.02, -0.26, 0.14, 0.26, "#a030e0"]]
];
var OG_FLIP_WIN = 0.47;
var OG_HL_MAX = 20;
var OG_SUITS = ["#d02020", "#18181c", "#d02020", "#18181c"];

ONLINE_GAMES.length = 0;        // replace the "coming soon" placeholders

// ---- shared helpers ---------------------------------------------------------
function ogGroupDel(ui, ids) { for (var i = 0; ids && i < ids.length; i++) ui.remove(ids[i]); }
function ogPanel(ui, color, trim) {                       // background + gold trim lines
  ui.part(0, -0.02, 0.6, 0.86, color, -0.014, 0.004);
  if (trim) { ui.part(0, 0.41, 0.6, 0.012, trim, -0.01, 0.004); ui.part(0, -0.45, 0.6, 0.012, trim, -0.01, 0.004); }
}
function ogHeader(ui, title, color) {       // the name is the small title at the top of the screen
  ui.part(0, 0.4, 0.54, 0.05, color, -0.004, 0.008);
  ui.part(0, 0.4, 0.5, 0.012, "#f0d060", 0.004, 0.004, "#f0d060");
}
function ogBetBtn(ui, gs, x, y, locked) {               // one button: click = next bet
  if (gs.bet === undefined) gs.bet = 0;
  ui.button(x, y, 0.2, 0.075, locked ? PCOL.GREY : "#c8a020",
    "BET " + OG_BETS[gs.bet] + " Coins (click = change)||BET " + OG_BETS[gs.bet], "bet");
}
function ogBetClick(btn, gs, busy) {
  if (btn !== "bet") return false;
  if (!busy) gs.bet = (gs.bet + 1) % OG_BETS.length;
  return true;
}
function ogFooter(ui, gs, def, defShort, y) {
  ui.block(0, y, 0.54, 0.065, gs.win ? "#2a7a3a" : "#262a34", (gs.msg || def) + "||" + (gs.short || defShort), 0.012);
  ui.button(0, -0.415, 0.24, 0.06, PCOL.GREY, "BACK||<", "back");
}
function ogTake(pid, ui, amt) {
  var d = PD(pid);
  if (d.coins < amt) { ui.toast("Not enough Coins (" + pfmt(d.coins) + ")", "#ff6060"); return false; }
  d.coins = d.coins - amt;
  return true;
}
function ogPay(pid, amt) { if (amt > 0) PD(pid).coins = PD(pid).coins + Math.floor(amt); }
function ogPick() {
  var t = 0, i;
  for (i = 0; i < OG_SYMS.length; i++) t += OG_SYMS[i][2];
  var r = Math.random() * t;
  for (i = 0; i < OG_SYMS.length; i++) { r -= OG_SYMS[i][2]; if (r < 0) return i; }
  return 0;
}

// ---- MINI SLOT --------------------------------------------------------------
var OG_CELL_X = [-0.165, 0, 0.165], OG_CELL_Y = 0.2, OG_CELL = 0.15;
registerOnlineGame({
  id: "slot", name: "MINI SLOT", color: "#d83050",
  render: function (pid, ui, gs) {
    if (!gs.cells) gs.cells = [ogPick(), ogPick(), ogPick()];
    ogPanel(ui, "#5a0c18", "#e0b030");
    ogHeader(ui, "MINI SLOT", "#b01830");
    // lamps: gold on a win, red / white while idle
    for (var l = 0; l < 7; l++) {
      var lc = gs.win ? (l % 2 ? "#fff080" : "#f0c020") : (l % 2 ? "#ffffff" : "#ff3030");
      ui.part(-0.24 + l * 0.08, 0.335, 0.035, 0.035, lc, 0.004, 0.006, lc);
    }
    // cabinet window: gold frame + dark glass
    ui.part(0, OG_CELL_Y, 0.53, 0.23, "#e0b030", -0.008, 0.006);
    ui.part(0, OG_CELL_Y, 0.5, 0.2, "#101014", -0.004, 0.006);
    ui.part(-0.272, OG_CELL_Y, 0.02, 0.04, "#ff2020", 0.006, 0.006, "#ff2020");   // payline marks
    ui.part(0.272, OG_CELL_Y, 0.02, 0.04, "#ff2020", 0.006, 0.006, "#ff2020");
    gs.ids = [];
    for (var i = 0; i < 3; i++) gs.ids.push(this.cell(ui, gs, i));
    ogBetBtn(ui, gs, -0.15, 0.03, gs.busy);
    ui.button(0.13, 0.03, 0.24, 0.09, gs.busy ? PCOL.GREY : "#e02828", "SPIN " + OG_BETS[gs.bet] + " Coins||SPIN", "spin");
    // pay table strip: small symbol + payout
    for (var p = 0; p < 5; p++) {
      var x = -0.22 + p * 0.11;
      ui.part(x, -0.11, 0.1, 0.09, "#f4f0e4", -0.002, 0.006);
      ui.part(x, -0.11, 0.055, 0.05, OG_SYMS[p][1], 0.004, 0.004);
    }
    ogFooter(ui, gs, "3 SAME = BIG WIN", "SPIN!", -0.25);
    ui.hud(["MINI SLOT", "Bet: " + OG_BETS[gs.bet] + "  Coins: " + pfmt(PD(pid).coins),
            "3x: CHERRY 5 LEMON 10 BELL 20 BAR 40 SEVEN 80", "2x: 0.4 / 0.5 / 0.7 / 1 / 1.5", gs.msg || ""]);
  },
  // one reel cell = cream background + picture parts (deleted together while spinning)
  cell: function (ui, gs, i) {
    var x = OG_CELL_X[i], pic = OG_PICS[gs.cells[i]], ids = [];
    ids.push(ui.part(x, OG_CELL_Y, OG_CELL, OG_CELL * 1.15, "#f8f4e8", 0.002, 0.006));
    for (var k = 0; k < pic.length; k++) {
      var q = pic[k];
      ids.push(ui.part(x + q[0] * OG_CELL, OG_CELL_Y + q[1] * OG_CELL, q[2] * OG_CELL, q[3] * OG_CELL, q[4], 0.008, 0.004));
    }
    return ids;
  },
  onClick: function (pid, btn, ui, gs) {
    if (ogBetClick(btn, gs, gs.busy)) return true;
    if (btn !== "spin" || gs.busy) return false;
    var bet = OG_BETS[gs.bet];
    if (!ogTake(pid, ui, bet)) return false;
    gs.busy = true; gs.win = false; gs.msg = "Spinning..."; gs.short = "...";
    gs.result = [ogPick(), ogPick(), ogPick()];
    var self = this, frames = 0;
    var step = function () {
      frames++;
      for (var i = 0; i < 3; i++) {
        var stopAt = 6 + i * 3;                       // left, middle, right
        gs.cells[i] = frames < stopAt ? Math.floor(Math.random() * OG_SYMS.length) : gs.result[i];
        if (frames <= stopAt) { ogGroupDel(ui, gs.ids[i]); gs.ids[i] = self.cell(ui, gs, i); }
      }
      if (frames < 12) { ui.after(130, step); return; }
      var r = gs.result, mult = 0;
      if (r[0] === r[1] && r[1] === r[2]) mult = OG_SYMS[r[0]][3];
      else if (r[0] === r[1] || r[0] === r[2]) mult = OG_SYMS[r[0]][4];
      else if (r[1] === r[2]) mult = OG_SYMS[r[1]][4];
      var win = Math.floor(bet * mult);
      ogPay(pid, win);
      gs.busy = false; gs.win = win > 0;
      gs.msg = win > 0 ? "WIN " + win + " Coins (x" + mult + ")" : "No win";
      gs.short = win > 0 ? "WIN " + win : "NO WIN";
      ui.toast("[MINI SLOT] " + gs.msg, win > 0 ? "#80ff90" : "#ffffff");
      ui.refresh();
    };
    ui.after(130, step);
    return true;
  }
});

// ---- COIN FLIP --------------------------------------------------------------
var OG_COIN_Y = 0.2;
registerOnlineGame({
  id: "flip", name: "COIN FLIP", color: "#e0a020",
  render: function (pid, ui, gs) {
    if (!gs.side) gs.side = "H";
    ogPanel(ui, "#0c4a2a", "#e0b030");
    ogHeader(ui, "COIN FLIP", "#b88010");
    ui.part(0, OG_COIN_Y - 0.13, 0.2, 0.025, "#062a18", -0.006, 0.006);           // shadow on the felt
    gs.coin = this.coin(ui, gs.face || gs.side, 1);
    ogBetBtn(ui, gs, -0.15, 0.0, gs.busy);
    ui.button(0.13, 0.0, 0.24, 0.085, gs.busy ? PCOL.GREY : "#e02828", "FLIP " + OG_BETS[gs.bet] + " Coins||FLIP", "flip");
    ui.button(-0.13, -0.11, 0.24, 0.085, gs.side === "H" ? "#f0c030" : "#3a3f48", "HEADS x2||HEADS", "pick:H");
    ui.button(0.13, -0.11, 0.24, 0.085, gs.side === "T" ? "#c8ccd8" : "#3a3f48", "TAILS x2||TAILS", "pick:T");
    ogFooter(ui, gs, "Pick a side and FLIP", "FLIP", -0.25);
    ui.hud(["COIN FLIP", "Bet: " + OG_BETS[gs.bet] + "  Side: " + (gs.side === "H" ? "HEADS" : "TAILS"),
            "Coins: " + pfmt(PD(pid).coins), "Win = x2", gs.msg || ""]);
  },
  // coin = rim + face + emblem. squeeze (0..1) makes it look like it is turning
  coin: function (ui, face, squeeze) {
    var gold = face === "H", s = Math.max(0.12, squeeze), ids = [];
    var rim = gold ? "#b88a10" : "#80848c", fc = gold ? "#f0c830" : "#d0d4dc", em = gold ? "#c89818" : "#9a9ea8";
    ids.push(ui.part(0, OG_COIN_Y, 0.2 * s, 0.2, rim, 0.0, 0.01));
    ids.push(ui.part(0, OG_COIN_Y, 0.14 * s, 0.22, rim, 0.0, 0.01));
    ids.push(ui.part(0, OG_COIN_Y, 0.16 * s, 0.16, fc, 0.006, 0.006));
    if (s > 0.5) {
      if (gold) {                                   // crown for HEADS
        ids.push(ui.part(0, OG_COIN_Y - 0.02, 0.09 * s, 0.035, em, 0.01, 0.004));
        ids.push(ui.part(-0.03 * s, OG_COIN_Y + 0.025, 0.02 * s, 0.04, em, 0.01, 0.004));
        ids.push(ui.part(0, OG_COIN_Y + 0.03, 0.02 * s, 0.05, em, 0.01, 0.004));
        ids.push(ui.part(0.03 * s, OG_COIN_Y + 0.025, 0.02 * s, 0.04, em, 0.01, 0.004));
      } else {                                      // ring for TAILS
        ids.push(ui.part(0, OG_COIN_Y, 0.09 * s, 0.09, em, 0.01, 0.004));
        ids.push(ui.part(0, OG_COIN_Y, 0.05 * s, 0.05, fc, 0.013, 0.004));
      }
    }
    return ids;
  },
  onClick: function (pid, btn, ui, gs) {
    if (ogBetClick(btn, gs, gs.busy)) return true;
    if (btn.indexOf("pick:") === 0) { if (!gs.busy) gs.side = btn.slice(5); return true; }
    if (btn !== "flip" || gs.busy) return false;
    var bet = OG_BETS[gs.bet];
    if (!ogTake(pid, ui, bet)) return false;
    var won = Math.random() < OG_FLIP_WIN;
    var result = won ? gs.side : (gs.side === "H" ? "T" : "H");
    gs.busy = true; gs.win = false; gs.msg = "Flipping..."; gs.short = "...";
    var self = this, frames = 0, SQ = [1, 0.6, 0.15, 0.6];
    var step = function () {
      frames++;
      ogGroupDel(ui, gs.coin);
      var last = frames >= 16;
      gs.face = last ? result : (Math.floor(frames / 2) % 2 ? "T" : "H");
      gs.coin = self.coin(ui, gs.face, last ? 1 : SQ[frames % 4]);
      if (!last) { ui.after(90, step); return; }
      gs.busy = false; gs.win = won;
      if (won) ogPay(pid, bet * 2);
      gs.msg = (result === "H" ? "HEADS" : "TAILS") + (won ? " - WIN " + bet * 2 + " Coins" : " - LOSE");
      gs.short = won ? "WIN " + bet * 2 : "LOSE";
      ui.toast("[COIN FLIP] " + gs.msg, won ? "#80ff90" : "#ffffff");
      ui.refresh();
    };
    ui.after(90, step);
    return true;
  }
});

// ---- MINI HIGH & LOW --------------------------------------------------------
function ogHlWins(n, dir) { return dir === "H" ? 13 - n : n - 1; }
function ogCardName(n) { return n === 1 ? "A" : n === 11 ? "J" : n === 12 ? "Q" : n === 13 ? "K" : String(n); }
registerOnlineGame({
  id: "hilo", name: "HIGH & LOW", color: "#2a8ae0",
  render: function (pid, ui, gs) {
    if (!gs.n) { gs.n = 1 + Math.floor(Math.random() * 13); gs.suit = Math.floor(Math.random() * 4); }
    var live = !!gs.live;
    ogPanel(ui, "#0c3a5a", "#e0b030");
    ogHeader(ui, "HIGH & LOW", "#1a6ab8");
    if (gs.prev) this.card(ui, -0.17, 0.23, 0.6, gs.prev, gs.prevSuit, false);   // last card (small)
    this.card(ui, 0.05, 0.22, 1, gs.n, gs.suit, true);
    // streak lamps
    for (var l = 0; l < 8; l++) {
      var on = live && l < gs.streak;
      ui.part(-0.175 + l * 0.05, 0.075, 0.03, 0.03, on ? "#ffe040" : "#203040", 0.004, 0.006, on ? "#ffe040" : null);
    }
    var mh = this.mult(gs, "H"), ml = this.mult(gs, "L");
    ui.button(-0.13, -0.02, 0.24, 0.085, mh ? "#28a048" : PCOL.GREY, "HIGH x" + mh + "||HIGH X" + mh, "hl:H");
    ui.button(0.13, -0.02, 0.24, 0.085, ml ? "#d03030" : PCOL.GREY, "LOW x" + ml + "||LOW X" + ml, "hl:L");
    if (live) ui.button(0, -0.12, 0.42, 0.075, "#e0b030", "CASH OUT " + Math.floor(gs.pot) + " Coins||CASH OUT " + Math.floor(gs.pot), "cash");
    else ogBetBtn(ui, gs, 0, -0.12, false);
    ogFooter(ui, gs, "Next card higher or lower?", live ? "X" + gs.streak : "?", -0.25);
    ui.hud(["HIGH & LOW", "Now: " + ogCardName(gs.n) + "   Bet: " + OG_BETS[gs.bet],
            live ? "Pot: " + Math.floor(gs.pot) + "  Streak: " + gs.streak : "Same number = lose",
            "Coins: " + pfmt(PD(pid).coins), gs.msg || ""]);
  },
  // playing card: shadow, white face, colored corner pips, big rank text
  card: function (ui, x, y, s, n, suit, big) {
    var col = OG_SUITS[suit || 0], w = 0.17 * s, h = 0.24 * s;
    ui.part(x + 0.008, y - 0.008, w, h, "#06121c", -0.006, 0.004);
    ui.part(x, y, w, h, "#fafafa", -0.002, 0.006);
    ui.part(x - w * 0.32, y + h * 0.36, w * 0.16, h * 0.1, col, 0.004, 0.004);
    ui.part(x + w * 0.32, y - h * 0.36, w * 0.16, h * 0.1, col, 0.004, 0.004);
    if (big) ui.block(x, y, w * 0.7, h * 0.42, "#fafafa", "CARD " + ogCardName(n) + "||" + ogCardName(n), 0.012);
    else ui.part(x, y, w * 0.4, h * 0.3, col, 0.004, 0.004);
  },
  mult: function (gs, dir) {
    var w = ogHlWins(gs.n, dir);
    if (!w) return 0;
    var k = gs.live ? 0.995 : 0.96;
    return Math.floor(k * 13 / w * 100) / 100;
  },
  onClick: function (pid, btn, ui, gs) {
    if (ogBetClick(btn, gs, gs.live)) return true;
    if (btn === "cash" && gs.live) {
      var got = Math.floor(gs.pot);
      ogPay(pid, got);
      gs.live = false; gs.win = true; gs.msg = "Cashed out " + got + " Coins"; gs.short = "+" + got;
      ui.toast("[HIGH & LOW] +" + got + " Coins", "#80ff90");
      return true;
    }
    if (btn.indexOf("hl:") !== 0) return false;
    var dir = btn.slice(3), m = this.mult(gs, dir);
    if (!m) { ui.toast("Can not win with that guess", "#ff6060"); return false; }
    if (!gs.live) {
      if (!ogTake(pid, ui, OG_BETS[gs.bet])) return false;
      gs.live = true; gs.pot = OG_BETS[gs.bet]; gs.streak = 0;
    }
    var next = 1 + Math.floor(Math.random() * 13);
    var ok = dir === "H" ? next > gs.n : next < gs.n;
    var was = gs.n;
    gs.prev = gs.n; gs.prevSuit = gs.suit;
    gs.n = next; gs.suit = Math.floor(Math.random() * 4);
    if (ok) {
      gs.pot = gs.pot * m; gs.streak++; gs.win = true;
      gs.msg = ogCardName(was) + " -> " + ogCardName(next) + " CORRECT. Pot " + Math.floor(gs.pot); gs.short = "OK " + Math.floor(gs.pot);
      if (gs.streak >= OG_HL_MAX) return this.onClick(pid, "cash", ui, gs);
    } else {
      gs.live = false; gs.win = false;
      gs.msg = ogCardName(was) + " -> " + ogCardName(next) + " LOSE"; gs.short = "LOSE";
      ui.toast("[HIGH & LOW] " + gs.msg, "#ffffff");
    }
    return true;
  }
});
