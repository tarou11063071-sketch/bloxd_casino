// ============================================================================
// 04_dgames.js  -  GAMES app: mini games (download from the Store, free)
//   TAP RUSH : hit the lit square, 20 seconds          reward 2 Coins / hit
//   MEMORY   : repeat the color order, it gets longer  reward 10 Coins / level
//   GUESS    : find the number 1..100 in 7 tries       reward 70 - 10 per try
//   Rewards are capped at GAMES_DAILY_CAP Coins per player per day.
// ============================================================================
var GAMES_DAILY_CAP = 300;
var GAMES_PADS = [["#d83030", "#ff8080"], ["#28a048", "#80ff90"], ["#2a6ae0", "#90c0ff"], ["#e0b020", "#fff080"]];

function gamesReward(pid, ui, amt) {
  var day = Math.floor(Date.now() / 86400000), d = PD(pid);
  if (d.gameDay === undefined) { d.gameDay = dbGetP(pid, "phone_game_day"); d.gameEarned = dbGetP(pid, "phone_game_earned") || 0; }
  if (d.gameDay !== day) { d.gameDay = day; d.gameEarned = 0; }
  var give = Math.max(0, Math.min(amt, GAMES_DAILY_CAP - d.gameEarned));
  d.gameEarned += give;
  dbSetP(pid, "phone_game_day", day); dbSetP(pid, "phone_game_earned", d.gameEarned);
  if (give > 0) d.coins = d.coins + give;
  ui.toast(give > 0 ? "Reward: +" + give + " Coins (today " + d.gameEarned + " / " + GAMES_DAILY_CAP + ")"
                    : "Daily reward limit reached (" + GAMES_DAILY_CAP + " Coins). Play for fun!", give > 0 ? "#80ff90" : "#ffd060");
  return give;
}

registerApp({
  id: "games", name: "Games", short: "GAMES", iconColor: "#20a0a0",
  icon: [[0, 0, 0.7, 0.4, "#18181c"], [-0.18, 0, 0.08, 0.22, "#f0f0f0"], [-0.18, 0, 0.22, 0.08, "#f0f0f0"], [0.18, 0.05, 0.1, 0.1, "#ff4040"]],
  defaultInstalled: false, price: 0,
  description: "Mini games: TAP RUSH, MEMORY, GUESS. Small Coin rewards.",
  title: function (st) { return st.game ? st.game : "GAMES"; },
  render: function (pid, ui) {
    var st = ui.state;
    if (st.game === "TAP RUSH") return this.tapRender(pid, ui, st);
    if (st.game === "MEMORY") return this.memRender(pid, ui, st);
    if (st.game === "GUESS") return this.guessRender(pid, ui, st);
    var list = [["TAP RUSH", "#d83050", "Hit the lit square"], ["MEMORY", "#2a6ae0", "Repeat the colors"], ["GUESS", "#20a060", "Find the number"]];
    for (var i = 0; i < list.length; i++) {
      ui.part(0, 0.3 - i * 0.2, 0.52, 0.17, "#20242c", -0.006, 0.004);
      ui.button(0, 0.32 - i * 0.2, 0.46, 0.1, list[i][1], list[i][0] + " - " + list[i][2] + "||" + list[i][0], "play:" + list[i][0]);
    }
    var d = PD(pid);
    ui.hud(["GAMES", "Rewards today: " + (d.gameEarned || 0) + " / " + GAMES_DAILY_CAP + " Coins", "TAP RUSH: 2 / hit", "MEMORY: 10 / level", "GUESS: 70 - 10 per try"]);
  },
  back: function (ui) { ui.button(0, -0.415, 0.24, 0.06, PCOL.GREY, "BACK||<", "back"); },
  onClick: function (pid, btn, ui) {
    var st = ui.state;
    if (btn === "back") { st.game = null; st.run = false; return true; }
    if (btn.indexOf("play:") === 0) { st.game = btn.slice(5); st.run = false; st.msg = null; return true; }
    if (st.game === "TAP RUSH") return this.tapClick(pid, btn, ui, st);
    if (st.game === "MEMORY") return this.memClick(pid, btn, ui, st);
    if (st.game === "GUESS") return this.guessClick(pid, btn, ui, st);
    return false;
  },

  // ---- TAP RUSH: 3 x 3, one lit square moves every 650 ms ----------------------
  tapCell: function (ui, st, i) {
    var lit = st.run && st.lit === i;
    return ui.button(-0.16 + (i % 3) * 0.16, 0.25 - Math.floor(i / 3) * 0.16, 0.14, 0.14,
      lit ? "#ffe040" : "#2a303c", (lit ? "HIT!" : "miss") + "||", "tap:" + i);
  },
  tapRender: function (pid, ui, st) {
    ui.part(0, 0.09, 0.52, 0.52, "#101420", -0.008, 0.004);
    st.cells = [];
    for (var i = 0; i < 9; i++) st.cells.push(this.tapCell(ui, st, i));
    if (!st.run) ui.button(0, -0.24, 0.4, 0.08, "#d83050", "START (20 seconds)||START", "start");
    ui.block(0, -0.33, 0.54, 0.06, "#262a34", (st.msg || "Hit the yellow square") + "||" + (st.short || "TAP RUSH"), 0.012);
    this.back(ui);
    ui.hud(["TAP RUSH", st.run ? "Hits: " + st.hits + "   Time: " + Math.max(0, Math.ceil((st.end - Date.now()) / 1000)) + " s" : "20 seconds. 2 Coins per hit.", st.msg || ""]);
  },
  tapMove: function (ui, st) {
    var old = st.lit, n = Math.floor(Math.random() * 8);
    st.lit = n >= old ? n + 1 : n;
    if (old >= 0) { ui.remove(st.cells[old]); st.cells[old] = this.tapCell(ui, st, old); }
    ui.remove(st.cells[st.lit]); st.cells[st.lit] = this.tapCell(ui, st, st.lit);
  },
  tapClick: function (pid, btn, ui, st) {
    var self = this;
    if (btn === "start" && !st.run) {
      st.run = true; st.hits = 0; st.lit = -1; st.end = Date.now() + 20000; st.msg = null; st.short = null;
      var token = st.token = Math.random();
      var loop = function () {
        if (st.token !== token || !st.run) return;
        if (Date.now() >= st.end) {
          st.run = false;
          st.msg = "Time up! " + st.hits + " hits"; st.short = st.hits + " HITS";
          gamesReward(pid, ui, st.hits * 2);
          ui.refresh();
          return;
        }
        self.tapMove(ui, st);
        ui.hud(["TAP RUSH", "Hits: " + st.hits + "   Time: " + Math.ceil((st.end - Date.now()) / 1000) + " s"]);
        ui.after(650, loop);
      };
      ui.refresh();
      ui.after(300, loop);
      return false;
    }
    if (btn.indexOf("tap:") === 0 && st.run) {
      if (Number(btn.slice(4)) === st.lit) { st.hits++; this.tapMove(ui, st); }
      ui.hud(["TAP RUSH", "Hits: " + st.hits + "   Time: " + Math.ceil((st.end - Date.now()) / 1000) + " s"]);
    }
    return false;
  },

  // ---- MEMORY: 4 pads flash an order, repeat it -------------------------------
  memPad: function (ui, i, lit) {
    var c = GAMES_PADS[i];
    return ui.button(-0.1 + (i % 2) * 0.2, 0.27 - Math.floor(i / 2) * 0.2, 0.18, 0.18, lit ? c[1] : c[0], "PAD " + (i + 1) + "||", "pad:" + i);
  },
  memRender: function (pid, ui, st) {
    ui.part(0, 0.17, 0.44, 0.44, "#101420", -0.008, 0.004);
    st.pads = [];
    for (var i = 0; i < 4; i++) st.pads.push(this.memPad(ui, i, false));
    if (!st.run) ui.button(0, -0.13, 0.4, 0.08, "#2a6ae0", "START||START", "start");
    ui.block(0, -0.26, 0.54, 0.06, "#262a34", (st.msg || "Watch, then repeat") + "||" + (st.short || "MEMORY"), 0.012);
    this.back(ui);
    ui.hud(["MEMORY", st.run ? "Level " + st.seq.length : "10 Coins per level", st.msg || ""]);
  },
  memFlash: function (ui, st, i, ms) {
    var self = this;
    ui.remove(st.pads[i]); st.pads[i] = self.memPad(ui, i, true);
    ui.after(ms, function () { if (st.pads) { ui.remove(st.pads[i]); st.pads[i] = self.memPad(ui, i, false); } });
  },
  memShow: function (ui, st) {
    var self = this, k = 0;
    st.input = false; st.pos = 0;
    var next = function () {
      if (!st.run) return;
      if (k >= st.seq.length) { st.input = true; ui.hud(["MEMORY", "Level " + st.seq.length, "Your turn!"]); return; }
      self.memFlash(ui, st, st.seq[k++], 380);
      ui.after(600, next);
    };
    ui.hud(["MEMORY", "Level " + st.seq.length, "Watch..."]);
    ui.after(500, next);
  },
  memClick: function (pid, btn, ui, st) {
    if (btn === "start" && !st.run) {
      st.run = true; st.seq = [Math.floor(Math.random() * 4)]; st.msg = null; st.short = null;
      ui.refresh();
      this.memShow(ui, st);
      return false;
    }
    if (btn.indexOf("pad:") !== 0 || !st.run || !st.input) return false;
    var i = Number(btn.slice(4));
    this.memFlash(ui, st, i, 200);
    if (i !== st.seq[st.pos]) {
      var lv = st.seq.length - 1;
      st.run = false; st.input = false;
      st.msg = "Wrong! Cleared " + lv + " levels"; st.short = "LEVEL " + lv;
      gamesReward(pid, ui, lv * 10);
      ui.after(400, function () { ui.refresh(); });
      return false;
    }
    st.pos++;
    if (st.pos >= st.seq.length) { st.seq.push(Math.floor(Math.random() * 4)); this.memShow(ui, st); }
    return false;
  },

  // ---- GUESS: number 1..100, HIGHER / LOWER hints, 7 tries ---------------------
  guessRender: function (pid, ui, st) {
    if (!st.run) { st.run = true; st.secret = 1 + Math.floor(Math.random() * 100); st.val = 50; st.tries = 0; st.lo = 1; st.hi = 100; }
    ui.block(0, 0.3, 0.3, 0.14, "#0c1810", "GUESS " + st.val + "||" + st.val, 0.014);
    ui.block(0, 0.17, 0.54, 0.06, "#202630", "Between " + st.lo + " and " + st.hi + "||" + st.lo + " - " + st.hi, 0.012);
    var steps = [-10, -1, 1, 10];
    for (var i = 0; i < 4; i++) ui.button(-0.195 + i * 0.13, 0.05, 0.115, 0.08, "#3a3f48", (steps[i] > 0 ? "+" : "") + steps[i], "step:" + steps[i]);
    ui.button(0, -0.07, 0.4, 0.09, "#20a060", "GUESS (try " + (st.tries + 1) + " of 7)||GUESS", "guess");
    // tries left as lamps
    for (var t = 0; t < 7; t++) ui.part(-0.15 + t * 0.05, -0.17, 0.03, 0.03, t < 7 - st.tries ? "#40e060" : "#303640", 0.004, 0.006);
    ui.block(0, -0.27, 0.54, 0.06, "#262a34", (st.msg || "Find the number") + "||" + (st.short || "?"), 0.012);
    this.back(ui);
    ui.hud(["GUESS", "Range: " + st.lo + " - " + st.hi, "Tries left: " + (7 - st.tries), st.msg || ""]);
  },
  guessClick: function (pid, btn, ui, st) {
    if (btn.indexOf("step:") === 0) { st.val = Math.max(1, Math.min(100, st.val + Number(btn.slice(5)))); return true; }
    if (btn !== "guess") return false;
    st.tries++;
    if (st.val === st.secret) {
      var r = Math.max(0, 70 - (st.tries - 1) * 10);
      st.msg = "Correct! " + st.secret + " in " + st.tries + " tries"; st.short = "OK " + st.secret;
      gamesReward(pid, ui, r);
      st.run = false;
      return true;
    }
    if (st.val < st.secret) { st.lo = Math.max(st.lo, st.val + 1); st.msg = st.val + " is too LOW"; st.short = "HIGHER"; }
    else { st.hi = Math.min(st.hi, st.val - 1); st.msg = st.val + " is too HIGH"; st.short = "LOWER"; }
    if (st.tries >= 7) { st.msg = "Out of tries. It was " + st.secret; st.short = "IT WAS " + st.secret; st.run = false; ui.toast(st.msg); }
    return true;
  }
});
