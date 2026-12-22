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
  if (give > 0) { d.coins = d.coins + give; statAdd(pid, "earned", give); }
  ui.toast(give > 0 ? ui.t("Reward: +" + give + " Coins (today " + d.gameEarned + " / " + GAMES_DAILY_CAP + ")", "報酬: +" + give + "コイン (今日 " + d.gameEarned + " / " + GAMES_DAILY_CAP + ")")
                    : ui.t("Daily reward limit reached (" + GAMES_DAILY_CAP + " Coins). Play for fun!", "今日の報酬は上限です (" + GAMES_DAILY_CAP + "コイン)。遊ぶのは自由です!"), give > 0 ? "#80ff90" : "#ffd060");
  return give;
}

registerApp({
  id: "games", name: "Games", jp: "ゲーム", iconColor: "#178a8a",
  icon: [0, 0, 0.66, 0.34, "#18181c"],
  defaultInstalled: false, price: 0,
  description: "Mini games: TAP RUSH, MEMORY, GUESS. Small Coin rewards.", descJp: "ミニゲーム: タップラッシュ・メモリー・数当て。少しコインがもらえる。",
  render: function (pid, ui) {
    var st = ui.state;
    if (st.game === "TAP RUSH") return this.tapRender(pid, ui, st);
    if (st.game === "MEMORY") return this.memRender(pid, ui, st);
    if (st.game === "GUESS") return this.guessRender(pid, ui, st);
    var t = ui.t;
    var list = [["TAP RUSH", "#d83050", t("TAP RUSH - hit the lit square", "タップラッシュ - 光ったマスを押す")],
                ["MEMORY", "#2a6ae0", t("MEMORY - repeat the colors", "メモリー - 色の順番を覚える")],
                ["GUESS", "#20a060", t("GUESS - find the number", "数当て - 1から100の数を当てる")]];
    for (var i = 0; i < list.length; i++) {
      ui.part(0, 0.3 - i * 0.2, 0.52, 0.17, "#20242c", -0.006, 0.004);
      ui.button(0, 0.3 - i * 0.2, 0.48, 0.135, list[i][1], t("[PLAY] ", "[遊ぶ] ") + list[i][2], "play:" + list[i][0], ui.w(list[i][0], ["タップラッシュ", "メモリー", "カズアテ"][i]) || list[i][2].split(" - ")[0]);
    }
    ui.sign(0, 0.3, 0.05, "TAP", "#ffffff"); ui.sign(0, 0.1, 0.05, "MEMORY", "#ffffff"); ui.sign(0, -0.1, 0.05, "1-100", "#ffffff");
    var d = PD(pid);
    ui.hud([t("GAMES", "ゲーム"), t("Rewards today: ", "今日の報酬: ") + (d.gameEarned || 0) + " / " + GAMES_DAILY_CAP + coinWord(pid),
            t("TAP RUSH: 2 per hit", "タップラッシュ: 1回 2コイン"), t("MEMORY: 10 per level", "メモリー: 1レベル 10コイン"), t("GUESS: 70 - 10 per try", "数当て: 70 - 1回ごとに10")]);
  },
  back: function (ui) { ui.button(0, -0.44, 0.42, 0.082, PCOL.GREY, ui.t("[BACK] Games", "[戻る] ゲーム"), "back", ui.t("BACK", "戻る")); },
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
    var lit = st.run && st.lit === i, x = -0.17 + (i % 3) * 0.17, y = 0.25 - Math.floor(i / 3) * 0.16, col = lit ? "#ffe040" : "#2a303c", C = st.caps || (st.caps = {});
    var id = ui.button(x, y, 0.158, 0.146, col, (lit ? ui.t("[HIT!]", "[押す!]") : "[ " + (i + 1) + " ]"), "tap:" + i, lettersOn(ui.pid) ? null : undefined);
    C[i] = ui.cap(C[i], x, y, 0.158, lit ? 0.09 : 0.08, lit ? ui.t("TAP!", "オス!") : String(i + 1), col);
    return id;
  },
  tapRender: function (pid, ui, st) {
    ui.part(0, 0.09, 0.55, 0.52, "#101420", -0.008, 0.004);
    st.cells = []; st.caps = {};
    for (var i = 0; i < 9; i++) st.cells.push(this.tapCell(ui, st, i));
    var t = ui.t;
    if (!st.run) ui.button(0, -0.235, 0.5, 0.1, "#d83050", t("[START] 20 seconds", "[スタート] 20秒"), "start", t("START", "スタート")), ui.sign(0, -0.235, 0.05, "START", "#ffffff");
    ui.block(0, -0.34, 0.54, 0.075, "#262a34", st.msg || t("Hit the yellow square", "黄色のマスを押そう"), 0.012);
    this.back(ui);
    ui.hud([t("TAP RUSH", "タップラッシュ"), st.run ? this.tapHud(ui, st) : t("20 seconds. 2 Coins per hit.", "20秒間。1回 2コイン。"), st.msg || ""]);
  },
  tapHud: function (ui, st) {
    return ui.t("Hits: ", "ヒット: ") + st.hits + "   " + ui.t("Time: ", "残り: ") + Math.max(0, Math.ceil((st.end - Date.now()) / 1000)) + ui.t(" s", "秒");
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
      st.run = true; st.hits = 0; st.lit = -1; st.end = Date.now() + 20000; st.msg = null;
      var token = st.token = Math.random();
      var loop = function () {
        if (st.token !== token || !st.run) return;
        if (Date.now() >= st.end) {
          st.run = false;
          st.msg = ui.t("Time up! " + st.hits + " hits", "終了! " + st.hits + "ヒット");
          gamesReward(pid, ui, st.hits * 2);
          ui.refresh();
          return;
        }
        self.tapMove(ui, st);
        ui.hud([ui.t("TAP RUSH", "タップラッシュ"), self.tapHud(ui, st)]);
        ui.after(650, loop);
      };
      ui.refresh();
      ui.after(300, loop);
      return false;
    }
    if (btn.indexOf("tap:") === 0 && st.run) {
      if (Number(btn.slice(4)) === st.lit) { st.hits++; this.tapMove(ui, st); }
      ui.hud([ui.t("TAP RUSH", "タップラッシュ"), this.tapHud(ui, st)]);
    }
    return false;
  },

  // ---- MEMORY: 4 pads flash an order, repeat it -------------------------------
  memPad: function (ui, i, lit) {
    var c = GAMES_PADS[i][lit ? 1 : 0], x = -0.125 + (i % 2) * 0.25, y = 0.3 - Math.floor(i / 2) * 0.22, C = ui.state.caps || (ui.state.caps = {});
    var id = ui.button(x, y, 0.235, 0.205, c, ui.t("[PAD] ", "[パッド] ") + (i + 1), "pad:" + i, lettersOn(ui.pid) ? null : undefined);
    C[i] = ui.cap(C[i], x, y, 0.2, 0.13, String(i + 1), pFace(c));
    return id;
  },
  memRender: function (pid, ui, st) {
    ui.part(0, 0.19, 0.52, 0.46, "#101420", -0.008, 0.004);
    st.pads = []; st.caps = {};
    for (var i = 0; i < 4; i++) st.pads.push(this.memPad(ui, i, false));
    var t = ui.t;
    if (!st.run) ui.button(0, -0.13, 0.5, 0.1, "#2a6ae0", t("[START]", "[スタート]"), "start", t("START", "スタート")), ui.sign(0, -0.13, 0.05, "START", "#ffffff");
    ui.block(0, -0.26, 0.54, 0.075, "#262a34", st.msg || t("Watch, then repeat", "光る順番を覚えて同じように押す"), 0.012);
    this.back(ui);
    ui.hud([t("MEMORY", "メモリー"), st.run ? t("Level ", "レベル ") + st.seq.length : t("10 Coins per level", "1レベル 10コイン"), st.msg || ""]);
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
      if (k >= st.seq.length) { st.input = true; ui.hud([ui.t("MEMORY", "メモリー"), ui.t("Level ", "レベル ") + st.seq.length, ui.t("Your turn!", "あなたの番!")]); return; }
      self.memFlash(ui, st, st.seq[k++], 380);
      ui.after(600, next);
    };
    ui.hud([ui.t("MEMORY", "メモリー"), ui.t("Level ", "レベル ") + st.seq.length, ui.t("Watch...", "よく見て...")]);
    ui.after(500, next);
  },
  memClick: function (pid, btn, ui, st) {
    if (btn === "start" && !st.run) {
      st.run = true; st.seq = [Math.floor(Math.random() * 4)]; st.msg = null;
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
      st.msg = ui.t("Wrong! Cleared " + lv + " levels", "ちがいます! " + lv + "レベルまでクリア");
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
    var t = ui.t;
    ui.block(0, 0.3, 0.3, 0.14, "#0c1810", t("Your guess: ", "予想: ") + st.val, 0.014);
    ui.block(0, 0.17, 0.54, 0.06, "#202630", t("Between " + st.lo + " and " + st.hi, st.lo + " から " + st.hi + " の間"), 0.012);
    var steps = [-10, -1, 1, 10];
    for (var i = 0; i < 4; i++) ui.button(-0.2025 + i * 0.135, 0.055, 0.125, 0.1, "#3a3f48", "[" + (steps[i] > 0 ? "+" : "") + steps[i] + "]", "step:" + steps[i]);
    ui.button(0, -0.07, 0.53, 0.105, "#20a060", t("[GUESS] try " + (st.tries + 1) + " of 7", "[決定] " + (st.tries + 1) + "回目 / 7回"), "guess", t("GUESS", "決定"));
    // tries left as lamps
    for (var lp = 0; lp < 7; lp++) ui.part(-0.15 + lp * 0.05, -0.17, 0.03, 0.03, lp < 7 - st.tries ? "#40e060" : "#303640", 0.004, 0.006);
    ui.block(0, -0.27, 0.54, 0.075, "#262a34", st.msg || t("Find the number", "数を当てよう"), 0.012);
    this.back(ui);
    ui.sign(0, 0.3, 0.1, String(st.val), "#60ff90", { display: true });
    for (var sg = 0; sg < 4; sg++) ui.sign(-0.2025 + sg * 0.135, 0.055, 0.042, (steps[sg] > 0 ? "+" : "") + steps[sg], "#ffffff", { maxW: 0.095 });
    ui.sign(0, -0.07, 0.05, "OK", "#ffffff"); ui.sign(0, 0.17, 0.038, st.lo + "-" + st.hi, "#c8d0e0", { display: true });
    ui.hud([t("GUESS", "数当て"), t("Range: ", "範囲: ") + st.lo + " - " + st.hi, t("Tries left: ", "残り回数: ") + (7 - st.tries), st.msg || ""]);
  },
  guessClick: function (pid, btn, ui, st) {
    if (btn.indexOf("step:") === 0) { st.val = Math.max(1, Math.min(100, st.val + Number(btn.slice(5)))); return true; }
    if (btn !== "guess") return false;
    st.tries++;
    if (st.val === st.secret) {
      var r = Math.max(0, 70 - (st.tries - 1) * 10);
      st.msg = ui.t("Correct! " + st.secret + " in " + st.tries + " tries", "正解! " + st.secret + " (" + st.tries + "回目)");
      gamesReward(pid, ui, r);
      st.run = false;
      return true;
    }
    if (st.val < st.secret) { st.lo = Math.max(st.lo, st.val + 1); st.msg = ui.t(st.val + " is too LOW", st.val + " より大きい"); }
    else { st.hi = Math.min(st.hi, st.val - 1); st.msg = ui.t(st.val + " is too HIGH", st.val + " より小さい"); }
    if (st.tries >= 7) { st.msg = ui.t("Out of tries. It was " + st.secret, "残念! 答えは " + st.secret); st.run = false; ui.toast(st.msg); }
    return true;
  }
});
