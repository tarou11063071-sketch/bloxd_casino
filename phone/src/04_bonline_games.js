// ============================================================================
// 04_bonline_games.js  -  Online casino inside the Casino app (Coins)
//   MINI SLOT  : 3 cells, 3 of a kind / 2 of a kind          RTP 97.7%
//   COIN FLIP  : HEADS / TAILS, win chance 47%, pays x2      RTP 94.0%
//   HIGH & LOW : 1..13, tie loses, step multiplier = k * 13 / winning cards,
//                k = 0.96 for the first guess, 0.995 after   RTP 96.0% .. 87% (20 guesses max)
// ============================================================================
var OG_BETS = [10, 50, 100, 500];
var OG_SYMS = [                 // name, color, weight, pay 3 of a kind, pay 2 of a kind
  ["CHERRY", "#e02828", 6, 5, 0.4], ["LEMON", "#f0d820", 5, 10, 0.5], ["BELL", "#f09020", 4, 20, 0.7],
  ["BAR", "#202024", 3, 40, 1], ["SEVEN", "#a030e0", 2, 80, 1.5]
];
var OG_FLIP_WIN = 0.47;
var OG_HL_MAX = 20;

ONLINE_GAMES.length = 0;        // replace the "coming soon" placeholders

function ogBetRow(ui, gs, y, locked) {
  if (gs.bet === undefined) gs.bet = 0;
  for (var i = 0; i < OG_BETS.length; i++) {
    var on = i === gs.bet;
    ui.button(-0.195 + i * 0.13, y, 0.115, 0.07, on ? PCOL.GOLD : "#3a3f48",
      "BET " + OG_BETS[i] + " Coins" + (locked ? " (locked)" : "") + "||" + OG_BETS[i], "bet:" + i);
  }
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
function ogBetClick(btn, gs, busy) {
  if (btn.indexOf("bet:") !== 0) return false;
  if (!busy) gs.bet = Number(btn.slice(4));
  return true;
}

// ---- MINI SLOT --------------------------------------------------------------
registerOnlineGame({
  id: "slot", name: "MINI SLOT", color: "#d83050",
  render: function (pid, ui, gs) {
    if (!gs.cells) gs.cells = [ogPick(), ogPick(), ogPick()];
    ui.block(0, 0.4, 0.54, 0.07, "#d83050", "MINI SLOT||MINI SLOT", 0.012);
    ui.block(0, 0.22, 0.52, 0.22, "#101014", null, 0.01);
    gs.ids = [];
    for (var i = 0; i < 3; i++) gs.ids.push(this.cell(ui, gs, i));
    ogBetRow(ui, gs, 0.02, gs.busy);
    ui.button(0, -0.12, 0.4, 0.09, gs.busy ? PCOL.GREY : PCOL.RED, "SPIN " + OG_BETS[gs.bet] + " Coins||SPIN", "spin");
    ui.block(0, -0.25, 0.54, 0.07, "#303848", (gs.msg || "3 SAME = BIG WIN") + "||" + (gs.short || "SPIN!"), 0.012);
    ui.button(0, -0.4, 0.3, 0.07, PCOL.GREY, "BACK", "back");
    ui.hud(["MINI SLOT", "Bet: " + OG_BETS[gs.bet] + "  Coins: " + pfmt(PD(pid).coins),
            "3x: CHERRY 5 LEMON 10 BELL 20 BAR 40 SEVEN 80", "2x: 0.4 / 0.5 / 0.7 / 1 / 1.5", gs.msg || ""]);
  },
  cell: function (ui, gs, i) {
    var s = OG_SYMS[gs.cells[i]];
    return ui.block(-0.17 + i * 0.17, 0.22, 0.14, 0.17, s[1], s[0], 0.014, false);     // no text: it changes while spinning
  },
  onClick: function (pid, btn, ui, gs) {
    if (ogBetClick(btn, gs, gs.busy)) return true;
    if (btn !== "spin" || gs.busy) return false;
    var bet = OG_BETS[gs.bet];
    if (!ogTake(pid, ui, bet)) return false;
    gs.busy = true; gs.msg = "Spinning..."; gs.short = "...";
    gs.result = [ogPick(), ogPick(), ogPick()];
    var self = this, frames = 0;
    var step = function () {
      frames++;
      for (var i = 0; i < 3; i++) {
        var stopAt = 6 + i * 3;                       // left, middle, right
        if (frames < stopAt) gs.cells[i] = Math.floor(Math.random() * OG_SYMS.length);
        else gs.cells[i] = gs.result[i];
        if (frames <= stopAt) { ui.remove(gs.ids[i]); gs.ids[i] = self.cell(ui, gs, i); }
      }
      if (frames < 12) { ui.after(130, step); return; }
      var r = gs.result, mult = 0;
      if (r[0] === r[1] && r[1] === r[2]) mult = OG_SYMS[r[0]][3];
      else if (r[0] === r[1] || r[0] === r[2]) mult = OG_SYMS[r[0]][4];
      else if (r[1] === r[2]) mult = OG_SYMS[r[1]][4];
      var win = Math.floor(bet * mult);
      ogPay(pid, win);
      gs.busy = false;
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
registerOnlineGame({
  id: "flip", name: "COIN FLIP", color: "#e0a020",
  render: function (pid, ui, gs) {
    if (!gs.side) gs.side = "H";
    ui.block(0, 0.4, 0.54, 0.07, "#e0a020", "COIN FLIP||COIN FLIP", 0.012);
    gs.coin = this.coin(ui, gs.face || "H");
    ogBetRow(ui, gs, 0.02, gs.busy);
    ui.button(-0.13, -0.11, 0.24, 0.09, gs.side === "H" ? PCOL.GOLD : "#3a3f48", "HEADS x2||HEADS", "pick:H");
    ui.button(0.13, -0.11, 0.24, 0.09, gs.side === "T" ? "#b8bcc8" : "#3a3f48", "TAILS x2||TAILS", "pick:T");
    ui.button(0.2, 0.22, 0.12, 0.09, gs.busy ? PCOL.GREY : PCOL.RED, "FLIP " + OG_BETS[gs.bet] + " Coins||FLIP", "flip");
    ui.block(0, -0.25, 0.54, 0.07, "#303848", (gs.msg || "Pick a side and FLIP") + "||" + (gs.short || "FLIP"), 0.012);
    ui.button(0, -0.4, 0.3, 0.07, PCOL.GREY, "BACK", "back");
    ui.hud(["COIN FLIP", "Bet: " + OG_BETS[gs.bet] + "  Side: " + (gs.side === "H" ? "HEADS" : "TAILS"),
            "Coins: " + pfmt(PD(pid).coins), "Win = x2", gs.msg || ""]);
  },
  coin: function (ui, face) {
    return ui.block(0, 0.22, 0.2, 0.2, face === "H" ? "#f0c830" : "#c0c4cc", face === "H" ? "HEADS" : "TAILS", 0.03, false);
  },
  onClick: function (pid, btn, ui, gs) {
    if (ogBetClick(btn, gs, gs.busy)) return true;
    if (btn.indexOf("pick:") === 0) { if (!gs.busy) gs.side = btn.slice(5); return true; }
    if (btn !== "flip" || gs.busy) return false;
    var bet = OG_BETS[gs.bet];
    if (!ogTake(pid, ui, bet)) return false;
    var won = Math.random() < OG_FLIP_WIN;
    var result = won ? gs.side : (gs.side === "H" ? "T" : "H");
    gs.busy = true; gs.msg = "Flipping..."; gs.short = "...";
    var self = this, frames = 0;
    var step = function () {
      frames++;
      ui.remove(gs.coin);
      gs.face = frames < 10 ? (frames % 2 ? "T" : "H") : result;
      gs.coin = self.coin(ui, gs.face);
      if (frames < 10) { ui.after(120, step); return; }
      gs.busy = false;
      if (won) ogPay(pid, bet * 2);
      gs.msg = (result === "H" ? "HEADS" : "TAILS") + (won ? " - WIN " + bet * 2 + " Coins" : " - LOSE");
      gs.short = won ? "WIN " + bet * 2 : "LOSE";
      ui.toast("[COIN FLIP] " + gs.msg, won ? "#80ff90" : "#ffffff");
      ui.refresh();
    };
    ui.after(120, step);
    return true;
  }
});

// ---- MINI HIGH & LOW --------------------------------------------------------
function ogHlWins(n, dir) { return dir === "H" ? 13 - n : n - 1; }
registerOnlineGame({
  id: "hilo", name: "HIGH & LOW", color: "#2a8ae0",
  render: function (pid, ui, gs) {
    if (!gs.n) gs.n = 1 + Math.floor(Math.random() * 13);
    var live = !!gs.live;
    ui.block(0, 0.4, 0.54, 0.07, "#2a8ae0", "HIGH & LOW||HIGH LOW", 0.012);
    ui.block(0, 0.24, 0.2, 0.2, "#f4f4f4", "NOW " + gs.n + "||" + gs.n, 0.014);
    ogBetRow(ui, gs, 0.05, live);
    var mh = this.mult(gs, "H"), ml = this.mult(gs, "L");
    ui.button(-0.13, -0.07, 0.24, 0.09, mh ? PCOL.GREEN : PCOL.GREY, "HIGH x" + mh + "||HIGH", "hl:H");
    ui.button(0.13, -0.07, 0.24, 0.09, ml ? PCOL.RED : PCOL.GREY, "LOW x" + ml + "||LOW", "hl:L");
    if (live) ui.button(0, -0.18, 0.4, 0.08, PCOL.GOLD, "CASH OUT " + Math.floor(gs.pot) + " Coins||CASH " + Math.floor(gs.pot), "cash");
    ui.block(0, -0.28, 0.54, 0.06, "#303848", (gs.msg || "Next card higher or lower?") + "||" + (gs.short || (live ? "STREAK " + gs.streak : "GUESS")), 0.012);
    ui.button(0, -0.4, 0.3, 0.07, PCOL.GREY, "BACK", "back");
    ui.hud(["HIGH & LOW", "Now: " + gs.n + "   Bet: " + OG_BETS[gs.bet],
            live ? "Pot: " + Math.floor(gs.pot) + "  Streak: " + gs.streak : "Same number = lose",
            "Coins: " + pfmt(PD(pid).coins), gs.msg || ""]);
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
      gs.live = false; gs.msg = "Cashed out " + got + " Coins"; gs.short = "+" + got;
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
    gs.n = next;
    if (ok) {
      gs.pot = gs.pot * m; gs.streak++;
      gs.msg = was + " -> " + next + " CORRECT. Pot " + Math.floor(gs.pot); gs.short = "OK " + Math.floor(gs.pot);
      if (gs.streak >= OG_HL_MAX) return this.onClick(pid, "cash", ui, gs);
    } else {
      gs.live = false;
      gs.msg = was + " -> " + next + " LOSE"; gs.short = "LOSE";
      ui.toast("[HIGH & LOW] " + gs.msg, "#ffffff");
    }
    return true;
  }
});
