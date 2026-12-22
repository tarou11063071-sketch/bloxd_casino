// ============================================================================
// 04_bonline_games.js  -  Online casino inside the Casino app (Coins)
//   MINI SLOT  : 3 cells, 3 of a kind / 2 of a kind          RTP 97.7%
//   COIN FLIP  : HEADS / TAILS, win chance 47%, pays x2      RTP 94.0%
//   HIGH & LOW : 1..13, tie loses, step multiplier = k * 13 / winning cards,
//                k = 0.96 for the first guess, 0.995 after   RTP 96.0% .. 87% (20 guesses max)
// Each screen uses at most 20 meshes (pay tables are in the HUD).
// ============================================================================
var OG_BETS = [10, 50, 100, 500];
var OG_SYMS = [                 // name, jp, color, weight, pay 3 of a kind, pay 2 of a kind
  ["CHERRY", "チェリー", "#e02828", 6, 5, 0.4], ["LEMON", "レモン", "#f0d820", 5, 10, 0.5], ["BELL", "ベル", "#f09020", 4, 20, 0.7],
  ["BAR", "BAR", "#202024", 3, 40, 1], ["SEVEN", "セブン", "#a030e0", 2, 80, 1.5]
];
// symbol pictures: 2 parts [dx, dy, w, h, color] in cell units (-0.5 .. 0.5)
var OG_PICS = [
  [[0, -0.1, 0.56, 0.42, "#e02828"], [0.06, 0.26, 0.1, 0.3, "#28a028"]],
  [[0, 0, 0.66, 0.4, "#f0d820"], [0, 0, 0.36, 0.6, "#f0d820"]],
  [[0, 0.02, 0.5, 0.48, "#f0a020"], [0, -0.3, 0.66, 0.1, "#c87010"]],
  [[0, 0.14, 0.72, 0.2, "#202024"], [0, -0.14, 0.72, 0.2, "#202024"]],
  [[0, 0.26, 0.6, 0.14, "#a030e0"], [0.06, -0.08, 0.16, 0.5, "#a030e0"]]
];
var OG_FLIP_WIN = 0.47;
var OG_HL_MAX = 20;
var OG_SUITS = ["#d02020", "#18181c", "#d02020", "#18181c"];

// ---- shared helpers ---------------------------------------------------------
function ogGroupDel(ui, ids) { for (var i = 0; ids && i < ids.length; i++) ui.remove(ids[i]); }
function ogPanel(ui, color, title, accent) {               // background + title strip with a gold line
  ui.part(0, -0.02, 0.6, 0.92, color, -0.014, 0.004);
  ui.part(0, 0.44, 0.56, 0.07, accent, -0.004, 0.008, null, title);
  ui.label(0, 0.44, 0.56, 0.062, title, accent);
}
function ogBetBtn(ui, gs, x, y, locked) {                // one button: click = next bet
  if (gs.bet === undefined) gs.bet = 0;
  ui.button(x, y, 0.24, 0.095, locked ? PCOL.GREY : "#c8a020",
    ui.t("[BET] ", "[ベット] ") + OG_BETS[gs.bet] + coinWord(ui.pid) + ui.t(" (click = change)", " (クリックで変更)"), "bet", ui.w("BET " + OG_BETS[gs.bet], "カケ " + OG_BETS[gs.bet]));
  ui.sign(x, y, 0.045, String(OG_BETS[gs.bet]), "#2a1c06", { maxW: 0.17 });
}
function ogBetClick(btn, gs, busy) {
  if (btn !== "bet") return false;
  if (!busy) gs.bet = (gs.bet + 1) % OG_BETS.length;
  return true;
}
// block letters: the result of the last game in a few words
function ogShort(pid, s) { return !isJP(pid) ? s.replace(/Next card higher or lower/, "Higher or lower").replace(/ CORRECT\. Pot /, " OK! ").replace(/ Coins/, "") : s.replace(/を選んで投げる/, "ヲ エラブ").replace(/3つそろうと大当たり/, "3ツデ オオアタリ").replace(/次のカードは上か下か\?/, "ツギハ ウエ? シタ?").replace(/を精算しました/, " ゲット").replace(/獲得予定 /, "").replace(/負け/, "マケ"); }
function ogFooter(ui, gs, def, y) {
  ui.block(0, y, 0.54, 0.075, gs.win ? "#2a7a3a" : "#262a34", gs.msg || def, 0.012, lettersOn(ui.pid) ? ogShort(ui.pid, gs.msg || def) : undefined);
  ui.button(0, -0.44, 0.42, 0.082, PCOL.GREY, ui.t("[BACK] Online casino", "[戻る] オンラインカジノ"), "back", ui.t("BACK", "戻る"));
}
function ogTake(pid, ui, amt) {
  var d = PD(pid);
  if (d.coins < amt) { ui.toast(ui.t("Not enough Coins (", "コインが足りません (") + pfmt(d.coins) + ")", "#ff6060"); return false; }
  d.coins = d.coins - amt;
  return true;
}
function ogPay(pid, amt) { if (amt > 0) PD(pid).coins = PD(pid).coins + Math.floor(amt); }
function ogPick() {
  var t = 0, i;
  for (i = 0; i < OG_SYMS.length; i++) t += OG_SYMS[i][3];
  var r = Math.random() * t;
  for (i = 0; i < OG_SYMS.length; i++) { r -= OG_SYMS[i][3]; if (r < 0) return i; }
  return 0;
}
function ogSymName(pid, i) { return tl(pid, OG_SYMS[i][0], OG_SYMS[i][1]); }

// ---- MINI SLOT --------------------------------------------------------------
var OG_CELL_X = [-0.165, 0, 0.165], OG_CELL_Y = 0.2, OG_CELL = 0.15;
registerOnlineGame({
  id: "slot", name: "MINI SLOT", jp: "ミニスロット", sign: "SLOT", color: "#d83050",
  render: function (pid, ui, gs) {
    var t = ui.t;
    if (!gs.cells) gs.cells = [ogPick(), ogPick(), ogPick()];
    ogPanel(ui, "#5a0c18", t("MINI SLOT", "ミニスロット"), "#b01830");
    for (var l = 0; l < 3; l++) {                         // lamps: gold on a win
      var lc = gs.win ? "#fff080" : (l === 1 ? "#ffffff" : "#ff3030");
      ui.part(-0.16 + l * 0.16, 0.355, 0.04, 0.04, lc, 0.004, 0.008, lc);
    }
    ui.part(0, OG_CELL_Y, 0.53, 0.23, "#e0b030", -0.008, 0.006, "#a07810");   // gold frame
    ui.part(0, OG_CELL_Y, 0.5, 0.2, "#101014", -0.004, 0.006);                // glass
    gs.ids = [];
    for (var i = 0; i < 3; i++) gs.ids.push(this.cell(ui, gs, i));
    ogBetBtn(ui, gs, -0.14, 0.02, gs.busy);
    ui.button(0.13, 0.02, 0.26, 0.105, gs.busy ? PCOL.GREY : "#e02828", t("[SPIN] ", "[スピン] ") + OG_BETS[gs.bet] + coinWord(pid), "spin", ui.w("SPIN", "マワス"));
    ui.sign(0.13, 0.02, 0.05, "SPIN", "#ffffff");
    ogFooter(ui, gs, t("3 of a kind = BIG WIN", "3つそろうと大当たり"), -0.1);
    var pay3 = [], pay2 = [];
    for (var p = 0; p < OG_SYMS.length; p++) { pay3.push(ogSymName(pid, p) + " x" + OG_SYMS[p][4]); pay2.push(OG_SYMS[p][5]); }
    ui.hud([t("MINI SLOT", "ミニスロット"), t("Bet: ", "ベット: ") + OG_BETS[gs.bet] + "   " + t("Coins: ", "コイン: ") + pfmt(PD(pid).coins),
            t("3 same: ", "3つ: ") + pay3.join(" "), t("2 same: x", "2つ: x") + pay2.join(" / x"), gs.msg || ""]);
  },
  // one reel cell = cream background + 2 picture parts (deleted together while spinning)
  cell: function (ui, gs, i) {
    var x = OG_CELL_X[i], pic = OG_PICS[gs.cells[i]], ids = [];
    ids.push(ui.part(x, OG_CELL_Y, OG_CELL, OG_CELL * 1.15, "#f8f4e8", 0.002, 0.006, null, ogSymName(ui.pid, gs.cells[i])));
    for (var k = 0; k < pic.length; k++) {
      var q = pic[k];
      ids.push(ui.part(x + q[0] * OG_CELL, OG_CELL_Y + q[1] * OG_CELL, q[2] * OG_CELL, q[3] * OG_CELL, q[4], 0.008, 0.004));
    }
    return ids;
  },
  onClick: function (pid, btn, ui, gs) {
    var t = ui.t;
    if (ogBetClick(btn, gs, gs.busy)) return true;
    if (btn !== "spin" || gs.busy) return false;
    var bet = OG_BETS[gs.bet];
    if (!ogTake(pid, ui, bet)) return false;
    gs.busy = true; gs.win = false; gs.msg = t("Spinning...", "回転中...");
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
      if (r[0] === r[1] && r[1] === r[2]) mult = OG_SYMS[r[0]][4];
      else if (r[0] === r[1] || r[0] === r[2]) mult = OG_SYMS[r[0]][5];
      else if (r[1] === r[2]) mult = OG_SYMS[r[1]][5];
      var win = Math.floor(bet * mult);
      ogPay(pid, win);
      statGame(pid, bet, win);
      gs.busy = false; gs.win = win > 0;
      gs.msg = win > 0 ? t("WIN " + win + " Coins (x" + mult + ")", "当たり! " + win + "コイン (x" + mult + ")") : t("No win", "はずれ");
      ui.toast("[" + t("MINI SLOT", "ミニスロット") + "] " + gs.msg, win > 0 ? "#80ff90" : "#ffffff");
      if (win >= bet * 10) pSound(pid, "big");
      ui.refresh();
    };
    ui.after(130, step);
    return true;
  }
});

// ---- COIN FLIP --------------------------------------------------------------
var OG_COIN_Y = 0.2;
registerOnlineGame({
  id: "flip", name: "COIN FLIP", jp: "コインフリップ", sign: "FLIP", color: "#e0a020",
  render: function (pid, ui, gs) {
    var t = ui.t;
    if (!gs.side) gs.side = "H";
    ogPanel(ui, "#0c4a2a", t("COIN FLIP", "コインフリップ"), "#c8941c");
    ui.part(0, OG_COIN_Y - 0.13, 0.2, 0.025, "#062a18", -0.006, 0.006);           // shadow on the felt
    gs.coin = this.coin(ui, gs.face || gs.side, 1);
    ogBetBtn(ui, gs, -0.14, 0.0, gs.busy);
    ui.button(0.13, 0.0, 0.26, 0.105, gs.busy ? PCOL.GREY : "#e02828", t("[FLIP] ", "[投げる] ") + OG_BETS[gs.bet] + coinWord(pid), "flip", t("FLIP", "投げる"));
    ui.sign(0.13, 0.0, 0.05, "FLIP", "#ffffff");
    ui.button(-0.135, -0.12, 0.26, 0.105, gs.side === "H" ? "#f0c030" : "#3a3f48", t("[PICK] HEADS (x2)", "[選ぶ] 表 (x2)"), "pick:H", t("HEADS", "表"));
    ui.button(0.135, -0.12, 0.26, 0.105, gs.side === "T" ? "#c8ccd8" : "#3a3f48", t("[PICK] TAILS (x2)", "[選ぶ] 裏 (x2)"), "pick:T", t("TAILS", "裏"));
    ui.sign(-0.135, -0.12, 0.042, "HEAD", gs.side === "H" ? "#2a1c06" : "#ffffff"); ui.sign(0.135, -0.12, 0.042, "TAIL", gs.side === "T" ? "#20242c" : "#ffffff");
    ogFooter(ui, gs, t("Pick a side and FLIP", "表か裏を選んで投げる"), -0.24);
    ui.hud([t("COIN FLIP", "コインフリップ"), t("Bet: ", "ベット: ") + OG_BETS[gs.bet] + "   " + t("Side: ", "選択: ") + (gs.side === "H" ? t("HEADS", "表") : t("TAILS", "裏")),
            t("Coins: ", "コイン: ") + pfmt(PD(pid).coins), t("Win = x2", "当たり = 2倍"), gs.msg || ""]);
  },
  // coin = rim + face + emblem (4 parts). squeeze (0..1) makes it look like it is turning
  coin: function (ui, face, squeeze) {
    var gold = face === "H", s = Math.max(0.12, squeeze), ids = [];
    var rim = gold ? "#b88a10" : "#80848c", fc = gold ? "#f0c830" : "#d0d4dc", em = gold ? "#c89818" : "#9a9ea8";
    ids.push(ui.part(0, OG_COIN_Y, 0.2 * s, 0.2, rim, 0.0, 0.01, pShade(rim, 0.7)));
    ids.push(ui.part(0, OG_COIN_Y, 0.16 * s, 0.16, fc, 0.006, 0.006, pShade(fc, 0.8)));
    if (s > 0.5) {
      ids.push(ui.part(0, OG_COIN_Y - 0.012, 0.09 * s, 0.04, em, 0.01, 0.004));
      ids.push(ui.part(0, OG_COIN_Y + 0.03, gold ? 0.03 * s : 0.08 * s, gold ? 0.05 : 0.02, em, 0.01, 0.004));
    }
    return ids;
  },
  onClick: function (pid, btn, ui, gs) {
    var t = ui.t;
    if (ogBetClick(btn, gs, gs.busy)) return true;
    if (btn.indexOf("pick:") === 0) { if (!gs.busy) gs.side = btn.slice(5); return true; }
    if (btn !== "flip" || gs.busy) return false;
    var bet = OG_BETS[gs.bet];
    if (!ogTake(pid, ui, bet)) return false;
    var won = Math.random() < OG_FLIP_WIN;
    var result = won ? gs.side : (gs.side === "H" ? "T" : "H");
    gs.busy = true; gs.win = false; gs.msg = t("Flipping...", "回転中...");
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
      statGame(pid, bet, won ? bet * 2 : 0);
      gs.msg = (result === "H" ? t("HEADS", "表") : t("TAILS", "裏")) + (won ? t(" - WIN " + bet * 2 + " Coins", " - 当たり! " + bet * 2 + "コイン") : t(" - LOSE", " - はずれ"));
      ui.toast("[" + t("COIN FLIP", "コインフリップ") + "] " + gs.msg, won ? "#80ff90" : "#ffffff");
      ui.refresh();
    };
    ui.after(90, step);
    return true;
  }
});

// ---- HIGH & LOW --------------------------------------------------------------
function ogHlWins(n, dir) { return dir === "H" ? 13 - n : n - 1; }
function ogCardName(n) { return n === 1 ? "A" : n === 11 ? "J" : n === 12 ? "Q" : n === 13 ? "K" : String(n); }
registerOnlineGame({
  id: "hilo", name: "HIGH & LOW", jp: "ハイ＆ロー", sign: "HI LO", color: "#2a8ae0",
  render: function (pid, ui, gs) {
    var t = ui.t;
    if (!gs.n) { gs.n = 1 + Math.floor(Math.random() * 13); gs.suit = Math.floor(Math.random() * 4); }
    var live = !!gs.live;
    ogPanel(ui, "#0c3a5a", t("HIGH & LOW", "ハイ＆ロー"), "#1a6ab8");
    if (gs.prev) {                                         // last card (small)
      ui.part(-0.17, 0.23, 0.1, 0.14, "#e8e8e8", -0.002, 0.006, null, t("Last card: ", "前のカード: ") + ogCardName(gs.prev));
      ui.part(-0.17, 0.23, 0.04, 0.05, OG_SUITS[gs.prevSuit || 0], 0.004, 0.004);
    }
    this.card(ui, 0.05, 0.22, gs.n, gs.suit);
    for (var l = 0; l < 5; l++) {                         // streak lamps (5 = 5 or more)
      var on = live && l < gs.streak;
      ui.part(-0.1 + l * 0.05, 0.065, 0.03, 0.03, on ? "#ffe040" : "#203040", 0.004, 0.006, on ? "#ffe040" : null);
    }
    var mh = this.mult(gs, "H"), ml = this.mult(gs, "L");
    ui.button(-0.135, -0.015, 0.26, 0.1, mh ? "#28a048" : PCOL.GREY, t("[HIGH] x", "[ハイ] x") + mh, "hl:H", ui.w("HIGH X" + mh, "ウエ X" + mh));
    ui.button(0.135, -0.015, 0.26, 0.1, ml ? "#d03030" : PCOL.GREY, t("[LOW] x", "[ロー] x") + ml, "hl:L", ui.w("LOW X" + ml, "シタ X" + ml));
    ui.sign(-0.135, -0.015, 0.055, "^", "#ffffff"); ui.sign(0.135, -0.015, 0.055, "v", "#ffffff");
    if (live) {
      ui.button(0, -0.13, 0.53, 0.095, "#e0b030", t("[CASH OUT] ", "[精算] ") + Math.floor(gs.pot) + coinWord(pid), "cash", ui.w("CASH OUT " + Math.floor(gs.pot), "ウケトル " + Math.floor(gs.pot)) || t("CASH OUT +", "精算 +") + Math.floor(gs.pot));
      ui.sign(0, -0.13, 0.045, "+" + signNum(Math.floor(gs.pot)), "#2a1c06", { maxW: 0.38 });
    } else ogBetBtn(ui, gs, 0, -0.13, false);
    ogFooter(ui, gs, t("Next card higher or lower?", "次のカードは上か下か?"), -0.24);
    ui.hud([t("HIGH & LOW", "ハイ＆ロー"), t("Now: ", "今のカード: ") + ogCardName(gs.n) + "   " + t("Bet: ", "ベット: ") + OG_BETS[gs.bet],
            live ? t("Pot: ", "獲得予定: ") + Math.floor(gs.pot) + "   " + t("Streak: ", "連続: ") + gs.streak : t("Same number = lose", "同じ数字は負け"),
            t("Coins: ", "コイン: ") + pfmt(PD(pid).coins), gs.msg || ""]);
  },
  // playing card: shadow, white face, 2 corner pips, rank plate (prompt shows the rank)
  card: function (ui, x, y, n, suit) {
    var col = OG_SUITS[suit || 0], w = 0.17, h = 0.24;
    ui.part(x + 0.008, y - 0.008, w, h, "#06121c", -0.006, 0.004);
    ui.part(x, y, w, h, "#fafafa", -0.002, 0.006, "#d8d8d8");
    ui.part(x - w * 0.32, y + h * 0.36, w * 0.16, h * 0.1, col, 0.004, 0.004);
    ui.part(x + w * 0.32, y - h * 0.36, w * 0.16, h * 0.1, col, 0.004, 0.004);
    if (!ui.sign(x, y, h * 0.42, ogCardName(n), col, { display: true, maxW: w * 0.6 }).length)      // rank as a big letter
      ui.block(x, y, w * 0.6, h * 0.4, col, ui.t("CARD ", "カード ") + ogCardName(n), 0.012, null);
  },
  mult: function (gs, dir) {
    var w = ogHlWins(gs.n, dir);
    if (!w) return 0;
    var k = gs.live ? 0.995 : 0.96;
    return Math.floor(k * 13 / w * 100) / 100;
  },
  onClick: function (pid, btn, ui, gs) {
    var t = ui.t;
    if (ogBetClick(btn, gs, gs.live)) return true;
    if (btn === "cash" && gs.live) {
      var got = Math.floor(gs.pot);
      ogPay(pid, got);
      statGame(pid, gs.bet0, got);
      gs.live = false; gs.win = true; gs.msg = t("Cashed out " + got + " Coins", got + "コインを精算しました");
      ui.toast("[" + t("HIGH & LOW", "ハイ＆ロー") + "] +" + got + coinWord(pid), "#80ff90");
      return true;
    }
    if (btn.indexOf("hl:") !== 0) return false;
    var dir = btn.slice(3), m = this.mult(gs, dir);
    if (!m) { ui.toast(t("That guess can not win.", "その予想では勝てません。"), "#ff6060"); return false; }
    if (!gs.live) {
      if (!ogTake(pid, ui, OG_BETS[gs.bet])) return false;
      gs.live = true; gs.pot = OG_BETS[gs.bet]; gs.bet0 = OG_BETS[gs.bet]; gs.streak = 0;
    }
    var next = 1 + Math.floor(Math.random() * 13);
    var ok = dir === "H" ? next > gs.n : next < gs.n;
    var was = gs.n;
    gs.prev = gs.n; gs.prevSuit = gs.suit;
    gs.n = next; gs.suit = Math.floor(Math.random() * 4);
    if (ok) {
      gs.pot = gs.pot * m; gs.streak++; gs.win = true;
      gs.msg = ogCardName(was) + " -> " + ogCardName(next) + t(" CORRECT. Pot ", " 正解! 獲得予定 ") + Math.floor(gs.pot);
      if (gs.streak >= OG_HL_MAX) return this.onClick(pid, "cash", ui, gs);
    } else {
      statGame(pid, gs.bet0, 0);
      gs.live = false; gs.win = false;
      gs.msg = ogCardName(was) + " -> " + ogCardName(next) + t(" LOSE", " 負け");
      ui.toast("[" + t("HIGH & LOW", "ハイ＆ロー") + "] " + gs.msg, "#ffffff");
    }
    return true;
  }
});
