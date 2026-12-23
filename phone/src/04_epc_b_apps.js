// ============================================================================
// 04_epc_b_apps.js  -  Apps of the computer: Trade Pro, Work Terminal, Crypto Miner, PC Upgrade, Files & Settings
//                    (BloxTube Studio and BLOXGRAM Web: 04_epc_a_tube.js)
// Room for an app: x -0.9 .. 0.9, y -0.415 .. 0.43. ui.state.g = its parts for camPart
// ============================================================================

// ---- Trade Pro: the stocks of the phone with a big chart ---------------------------------------------
pcApp("trade", "Trade Pro", "トレードPro", "gauge-high", "#123a6a", {
  word: "TRADE", wordJp: "トレード",
  render: function (pid, ui) {
    var st = ui.state, t = ui.t, i, s, y, ch, q, hold, c;
    st.sel = st.sel || 0; st.qty = st.qty || 0; q = STOCK_QTYS[st.qty];
    for (i = 0; i < STOCKS.length; i++) {
      s = STOCKS[i]; y = 0.335 - i * 0.155; ch = stockChange(s.id); hold = stockHold(pid, s.id);
      ui.button(-0.66, y, 0.46, 0.142, st.sel === i ? "#24508c" : "#1c2029", "[" + stockName(pid, s) + "]", "sel:" + i, null);
      pcT(ui, -0.87, y + 0.034, 0.044, stockName(pid, s), "#ffffff", "left", 0.42);
      pcT(ui, -0.87, y - 0.03, 0.05, pfmt(stockPrice(s.id)) + "  " + tagInk(ch < 0 ? "#ff8a8a" : "#6df0a0") + (ch < 0 ? "" : "+") + ch + "%", "#ffffff", "left", 0.42);
    }
    s = STOCKS[st.sel]; hold = stockHold(pid, s.id); c = Math.round(hold.q * stockPrice(s.id) - hold.c);
    pcPart(ui, 0.24, 0.095, 1.3, 0.62, "#0f131b");
    pcT(ui, -0.4, -0.255, 0.046, t("You have ", "保有 ") + pfmt(hold.q) + "   " + t("Profit ", "損益 ") + tagInk(c < 0 ? "#ff8a8a" : "#6df0a0") + (c < 0 ? "-" : "+") + pfmt(Math.abs(c)), "#ffffff", "left", 0.75);
    pcBtn(ui, -0.66, -0.345, 0.46, 0.1, "#7a5a10", t("AMOUNT x", "数量 x") + q, "qty");
    pcBtn(ui, -0.26, -0.345, 0.3, 0.1, "#1f8a48", t("BUY ", "買う ") + pfmt(q * stockPrice(s.id)), "buy:" + st.sel);
    pcBtn(ui, 0.06, -0.345, 0.3, 0.1, "#b83030", t("SELL", "売る") + " x" + q, "sell:" + st.sel);
    pcBtn(ui, 0.38, -0.345, 0.3, 0.1, "#7a2a50", t("SELL ALL", "全部売る"), "all");
    pcBtn(ui, 0.725, -0.345, 0.35, 0.1, "#2b303c", st.line ? t("CANDLES", "棒グラフ") : t("LINE", "折れ線"), "line");
    this.chart(ui);
  },
  chart: function (ui) {
    var st = ui.state, t = ui.t, s = STOCKS[st.sel], h = stockLong(s), n = st.line ? 17 : 24, hi, lo, i, a, b, x, w = 1.08 / n, Y, last;
    h = h.slice(-n - 1); hi = Math.max.apply(null, h); lo = Math.min.apply(null, h); st.ver = STOCK_STATE.version; last = h[h.length - 1];
    Y = function (v) { return -0.17 + (hi === lo ? 0.2 : (v - lo) / (hi - lo) * 0.46); };
    camPart(ui, "chart", function () {
      pcPart(ui, 0.17, Y(last), 1.12, 0.004, "#ffd860", 0);
      for (i = 1; i < h.length; i++) {
        a = Y(h[i - 1]); b = Y(h[i]); x = -0.37 + (i - 0.5) * w;
        if (!st.line) pcPart(ui, x, (a + b) / 2, w * 0.7, Math.max(0.008, Math.abs(a - b)), b < a ? "#ff5050" : "#30d880", 0.004);
        else { pcPart(ui, x, b, w + 0.006, 0.01, "#5ab8ff", 0.006); if (i > 1 && Math.abs(a - b) > 0.01) pcPart(ui, x - w / 2, (a + b) / 2, 0.008, Math.abs(a - b), "#5ab8ff", 0.006); }
      }
      pcT(ui, 0.87, 0.3, 0.036, pfmt(hi), "#c3ccd8", "right"); pcT(ui, 0.87, -0.175, 0.036, pfmt(lo), "#c3ccd8", "right");
      if (Y(last) < 0.25 && Y(last) > -0.13) pcT(ui, 0.87, Y(last), 0.042, pfmt(last), "#ffd860", "right");
      pcT(ui, -0.38, 0.365, 0.046, stockName(ui.pid, s) + "  " + pfmt(last), "#ffffff", "left", 0.8);
    });
    this.next(ui);
  },
  next: function (ui) {
    var s = Math.max(0, Math.ceil((STOCK_STATE.at + STOCK_TICK_MS - Date.now()) / 1000)), st = ui.state;
    if (st.sec !== s || !st.g.next) camPart(ui, "next", function () { pcT(ui, 0.87, 0.365, 0.04, glyphInk(ui.pid, "stopwatch") + ui.t("LIVE  next price ", "LIVE  次の値動き ") + s + ui.t(" s", "秒"), "#8fe0ff", "right"); });
    st.sec = s;
  },
  onTick: function (pid, ui) { if (ui.state.ver !== STOCK_STATE.version) ui.refresh(); else this.next(ui); },
  onClick: function (pid, b, ui) {
    var st = ui.state, s = STOCKS[st.sel], h = stockHold(pid, s.id), v;
    if (b === "line") { st.line = !st.line; return true; }
    if (b !== "all") return APP_REGISTRY.stock.onClick(pid, b, ui);
    if (!h.q) return false;
    st.all = h.q; v = APP_REGISTRY.stock.onClick(pid, "sell:" + st.sel, ui); st.all = 0;
    return v;
  }
});

// ---- Work Terminal: three small jobs for Coins --------------------------------------------------------
// st.job: 0 = decrypt (type the code), 1 = debug (find the wrong line), 2 = unlock (guess the pins, higher / lower)
var PC_JOBS = [["ENTER THE CODE", "暗号コード入力", "code", 40, "Type the code with the keys", "表示されたコードを順番に押す"], ["FIX THE BUG", "バグ修正", "bug", 50, "Click the line with the mistake", "間違いのある行をクリック"], ["UNLOCK", "セキュリティ解除", "lock-open", 60, "Find 3 numbers: higher or lower", "3つの数字を大小ヒントで当てる"]];
var PC_BUGS = [["coins = coins + 10;", "coins = coins + ;"], ["if (hp < 1) { die(); }", "if (hp < 1 { die(); }"], ["say(\"hello\");", "say(\"hello);"], ["let speed = 5;", "let speed == 5;"], ["for (i = 0; i < 9; i++)", "for (i = 0; i < 9; i--)"], ["return true;", "retrun true;"], ["list[0] = \"sword\";", "list[0 = \"sword\";"], ["door.open();", "door.open(;"]];
var PC_WORK_WAIT = 60000, PC_WORK_TIME = [25, 25, 60];       // a pause after every job; seconds for a job
function pcMix(L) { for (var i = L.length - 1; i > 0; i--) { var k = Math.floor(Math.random() * (i + 1)), q = L[i]; L[i] = L[k]; L[k] = q; } return L; }
pcApp("work", "Work Terminal", "ワークターミナル", "terminal", "#0c3018", {
  word: "WORK", wordJp: "お仕事",
  render: function (pid, ui) {
    var st = ui.state, t = ui.t, i, J, w = Math.ceil(((PD(pid).workAt || 0) - Date.now()) / 1000), k, c;
    pcPart(ui, 0, 0.005, 1.8, 0.84, "#020402");
    st.wait = w > 0;
    if (st.job === undefined || st.job === null) {
      pcT(ui, -0.86, 0.36, 0.05, "C:\\WORK> " + (w > 0 ? t("next job in ", "次の仕事まで ") + w + t(" s", "秒") : t("choose a job", "仕事を選んでください")), "#40ff80");
      if (st.msg) pcT(ui, -0.86, 0.28, 0.046, "> " + st.msg, "#ffe070", "left", 1.7);
      for (i = 0; i < 3; i++) {
        J = PC_JOBS[i];
        pcBtn(ui, -0.55, 0.13 - i * 0.19, 0.62, 0.13, w > 0 ? "#26302a" : "#0f5a2c", glyphInk(pid, J[2]) + t(J[0], J[1]), "job:" + i);
        pcT(ui, -0.2, 0.155 - i * 0.19, 0.044, t(J[4], J[5]), "#a8ffc4", "left", 1.05);
        pcT(ui, -0.2, 0.1 - i * 0.19, 0.044, t("Pay ", "報酬 ") + Math.round(J[3] * pcPay(pid)) + coinWord(pid), "#ffd860");
      }
      return;
    }
    J = PC_JOBS[st.job]; k = st.job;
    pcT(ui, -0.86, 0.36, 0.05, "C:\\WORK> " + t(J[0], J[1]) + "   " + (st.round + 1) + " / 3", "#40ff80");
    pcT(ui, -0.86, 0.285, 0.044, t(J[4], J[5]), "#a8ffc4");
    this.clock(ui);
    if (k === 1) for (i = 0; i < 4; i++) { ui.button(0, 0.18 - i * 0.12, 1.66, 0.11, "#0b1a10", "[" + (i + 1) + "]", "b:" + i, null); pcT(ui, -0.79, 0.18 - i * 0.12, 0.056, (i + 1) + "   " + st.lines[i], "#60ff98", "left", 1.55); }
    else {
      pcT(ui, -0.86, 0.17, 0.12, k ? st.got + "_" : st.code, "#ffffff", "left", 0.8);
      pcT(ui, -0.86, 0.02, 0.07, k ? st.hint || "?" : "> " + st.got + "_", "#40ff80", "left", 0.8);
      if (k) pcT(ui, -0.86, -0.1, 0.05, t("Tries left: ", "残り回数: ") + st.tries, "#ffd860");
      c = k ? 3 : 4;
      for (i = 0; i < st.keys.length; i++) pcBtn(ui, 0.24 + i % c * 0.18, 0.16 - Math.floor(i / c) * 0.15, 0.165, 0.135, "#12401f", st.keys[i], "k:" + st.keys[i], "#ffffff");
    }
    pcBtn(ui, -0.62, -0.33, 0.48, 0.1, "#5a2020", t("GIVE UP", "やめる"), "quit");
  },
  clock: function (ui) {
    var st = ui.state, s = Math.max(0, Math.ceil((st.end - Date.now()) / 1000));
    if (s === st.sec && st.g.time) return;
    st.sec = s;
    camPart(ui, "time", function () { pcT(ui, 0.86, 0.36, 0.05, glyphInk(ui.pid, "stopwatch") + s + ui.t(" s", "秒"), s < 6 ? "#ff8080" : "#40ff80", "right"); });
  },
  deal: function (st) {                                      // one round
    var i, n, A = "0123456789ABCDEF".split("");
    st.got = ""; st.hint = "";
    if (st.job === 0) { A = pcMix(A).slice(0, 12); n = 4 + st.round; st.code = ""; for (i = 0; i < n; i++) st.code += A[Math.floor(Math.random() * 12)]; st.keys = A; }
    else if (st.job === 1) { A = pcMix(PC_BUGS.map(function (q, k) { return k; })).slice(0, 4); st.bad = Math.floor(Math.random() * 4); st.lines = A.map(function (k, i) { return PC_BUGS[k][i === st.bad ? 1 : 0]; }); }
    else { st.keys = "123456789".split(""); st.pin = 1 + Math.floor(Math.random() * 9); st.tries = 4; }
  },
  done: function (pid, st, won) {
    var J = PC_JOBS[st.job], n = Math.round(J[3] * pcPay(pid));
    st.job = null; PD(pid).workAt = Date.now() + (won ? PC_WORK_WAIT : PC_WORK_WAIT / 4);
    st.msg = won ? tl(pid, "Job done! +", "仕事完了! +") + n + coinWord(pid) : tl(pid, "Job failed. Try again soon.", "失敗しました。少し待って再挑戦できます。");
    if (won) pcEarn(pid, n, "Job done!", "仕事完了!");
  },
  onTick: function (pid, ui, now) {
    var st = ui.state;
    if (st.job === undefined || st.job === null) { if (st.wait) ui.refresh(); return; }
    if (now >= st.end) { this.done(pid, st, false); ui.refresh(); } else this.clock(ui);
  },
  onClick: function (pid, b, ui) {
    var st = ui.state, v = b.slice(2), n = Number(v), ok;
    if (b.indexOf("job:") === 0) { if ((PD(pid).workAt || 0) > Date.now()) return false; st.job = Number(b.slice(4)); st.round = 0; st.msg = ""; st.end = Date.now() + PC_WORK_TIME[st.job] * 1000; this.deal(st); return true; }
    if (st.job === undefined || st.job === null) return false;
    if (b === "quit") { this.done(pid, st, false); return true; }
    if (st.job === 0) { ok = st.code.charAt(st.got.length) === v; if (!ok) st.end -= 3000; else st.got += v; if (st.got !== st.code) return true; }
    else if (st.job === 1) { if (n !== st.bad) { this.done(pid, st, false); return true; } }
    else if (n !== st.pin) {
      st.got = v; st.hint = n < st.pin ? tl(pid, v + ": higher!", v + " より大きい") : tl(pid, v + ": lower!", v + " より小さい");
      if (--st.tries < 1) this.done(pid, st, false);
      return true;
    }
    if (++st.round > 2) this.done(pid, st, true); else this.deal(st);
    return true;
  }
});

// ---- Crypto Miner: fills a store while the player is in the world, faster with the PC open ------------------
pcApp("mine", "Crypto Miner", "マイニング", "gem", "#4a2a80", {
  word: "MINER", wordJp: "採掘",
  render: function (pid, ui) {
    var p = PCD(pid), t = ui.t, h = pcHash(pid), i, C;
    C = [[t("Hash rate", "ハッシュレート"), h + " MH/s"], [t("Usage", "稼働率"), p.on ? "100%" : "0%"], [t("Per minute", "1分の収益"), (h / 10).toFixed(1) + coinWord(pid)], [t("Total mined", "累計収益"), pfmt(Math.floor(p.mined + p.pool)) + coinWord(pid)]];
    for (i = 0; i < 4; i++) { pcPart(ui, -0.675 + i * 0.45, 0.31, 0.43, 0.2, "#1b1f29"); pcT(ui, -0.675 + i * 0.45, 0.36, 0.042, C[i][0], "#c3ccd8", "center", 0.4); pcT(ui, -0.675 + i * 0.45, 0.275, 0.066, C[i][1], i > 1 ? "#ffd860" : "#8fe0ff", "center", 0.4); }
    pcT(ui, -0.88, 0.13, 0.048, t("Mining store", "採掘コインの保管"));
    pcPart(ui, 0, 0.04, 1.76, 0.07, "#1b1f29"); this.bar(ui);
    pcBtn(ui, -0.45, -0.14, 0.84, 0.13, p.on ? "#8a2a2a" : "#1f8a48", glyphInk(pid, p.on ? "pause" : "play") + (p.on ? t("STOP MINING", "採掘を止める") : t("START MINING", "採掘を始める")), "on");
    pcBtn(ui, 0.45, -0.14, 0.84, 0.13, "#8a6a10", glyphInk(pid, "coins") + t("COLLECT TO THE BANK", "銀行へ受け取る"), "take");
    pcT(ui, 0, -0.27, 0.042, t("It goes on while the PC is closed, half as fast. Better parts: more Coins.", "PCを閉じても半分の速さで続きます。パーツ強化で収益が増えます。"), "#c3ccd8", "center", 1.75);
    if (!h) pcT(ui, 0, -0.345, 0.046, t("You need your own PC for this.", "自分のPCを買うと採掘できます。"), "#ffb060", "center", 1.7);
  },
  bar: function (ui) {
    var p = PCD(ui.pid), m = pcRoom(ui.pid), k = p.pool / m, st = ui.state, s = p.pool.toFixed(1) + " / " + m;
    if (st.shown === s && st.g.bar) return;
    st.shown = s;
    camPart(ui, "bar", function () { if (k > 0.01) pcPart(ui, -0.87 + 0.87 * k, 0.04, 1.74 * k, 0.054, k < 1 ? "#7a50e0" : "#e08a20", 0.004); pcT(ui, 0.88, 0.13, 0.048, s + (k < 1 ? "" : ui.t("  FULL", "  満タン")), "#ffd860", "right"); });
  },
  onTick: function (pid, ui) { this.bar(ui); },
  onClick: function (pid, b) {
    var p = PCD(pid), n = Math.floor(p.pool);
    if (b === "on") { if (pcHash(pid)) p.on = p.on ? 0 : 1; }
    else if (n < 1) { pcSay(pid, "Nothing to collect yet.", "まだ受け取れるコインがありません。"); return false; }
    else { p.pool -= n; p.mined += n; pcEarn(pid, n, "Mining:", "マイニング:"); }
    pcSave(pid);
    return true;
  }
});

// ---- PC Upgrade ----------------------------------------------------------------------------------------
pcApp("parts", "PC Upgrade", "パーツ強化", "wrench", "#8a4a10", {
  word: "PARTS", wordJp: "パーツ",
  render: function (pid, ui) {
    var t = ui.t, st = ui.state, k = st.kind = st.kind && pcHas(pid, st.kind) ? st.kind : pcKind(pid), u = pcParts(pid, k), m = pcMax(k), i, j, P, y, cost, own = pcHas(pid, k);
    pcBtn(ui, -0.59, 0.375, 0.58, 0.085, k === "d" ? "#1f5fd0" : "#2b303c", t("DESKTOP PC  max Lv5", "デスクトップ 最大Lv5"), "kind:d"); pcBtn(ui, 0.01, 0.375, 0.58, 0.085, k === "l" ? "#1f5fd0" : "#2b303c", t("LAPTOP  max Lv3", "ノートPC 最大Lv3"), "kind:l");
    if (!own) { pcT(ui, 0, 0.05, 0.06, t("Not bought yet. On the phone: BLOZON > PC SHOP", "未購入です。スマホの BLOZON「PCショップ」で買えます。"), "#ffd860", "center", 1.7); return; }
    for (i = 0; i < 4; i++) {
      P = PC_PARTS[i]; y = 0.235 - i * 0.165; cost = P[2] * PC_COST[u[i]];
      pcPart(ui, 0, y, 1.78, 0.15, "#1b1f29");
      pcT(ui, -0.86, y + 0.03, 0.056, glyphInk(pid, P[1]) + P[0] + "  Lv" + u[i], "#ffffff");
      pcT(ui, -0.86, y - 0.035, 0.042, t(P[3], P[4]), "#c3ccd8", "left", 0.8);
      pcPart(ui, 0.21, y, 0.38, 0.05, "#0b0c10", 0); if (u[i]) pcPart(ui, 0.02 + 0.19 * u[i] / m, y, 0.38 * u[i] / m, 0.05, i === 3 ? PC_RGB[u[3]] : "#30a0ff", 0.004);
      pcBtn(ui, 0.66, y, 0.44, 0.11, u[i] >= m ? "#2b303c" : PD(pid).coins >= cost ? "#1f8a48" : "#5a3030", u[i] >= m ? t("MAX", "最大") : t("UPGRADE ", "強化 ") + pfmt(cost), "up:" + i);
    }
  },
  onClick: function (pid, b, ui) {
    var st = ui.state, k = st.kind, u = pcParts(pid, k), i = Number(b.slice(3)), d = PD(pid), cost;
    if (b.indexOf("kind:") === 0) { st.kind = b.slice(5); if (!pcHas(pid, st.kind)) { pcBuyFirst(pid); st.kind = k; } return true; }
    if (!pcHas(pid, k) || !PC_PARTS[i] || u[i] >= pcMax(k)) return false;
    cost = PC_PARTS[i][2] * PC_COST[u[i]];
    if (d.coins < cost) { pcSay(pid, "Not enough Coins in the wallet: " + pfmt(cost), "財布のコインが足りません: " + pfmt(cost), "#ff8080"); return false; }
    d.coins -= cost; statAdd(pid, "spent", cost); u[i]++; pcSave(pid); pSound(pid, "big");
    pcSay(pid, PC_PARTS[i][0] + " is Lv" + u[i] + " now!", PC_PARTS[i][0] + " が Lv" + u[i] + " になりました!", "#80ff90");
    if (k === "d" && i === 3) pcModel(pid);
    if (i === 3) { rebuildPhone(pid); return false; }
    return true;
  }
});

// ---- Files & Settings: photos and videos of the phone, look of the desktop, place of the desktop PC ---------------
function pcMedia(pid) { return snsVideos(pid).concat(snsPhotos(pid)).sort(function (a, b) { return (b.time || 0) - (a.time || 0); }); }      // the camera of the phone, newest first
function pcShow(ui, m, x, y, h, keep) {                      // a photo or a playing video. keep: name tags that are still to come. The buttons of a video are under it
  var pid = ui.pid, ph = PHONES[pid], z = y - h / 2 - 0.055;
  if (!snsIsVideo(m)) { snsPhoto(pid, ui, m, x, y, h, keep + 4, realPhotoWhyNot(pid, m) || ui.t("[REAL PHOTO] Full screen", "[REAL PHOTO] 本物の画面を全画面で見る"), "photo"); return; }
  vpStart(ui, m, x, y, h, { max: phoneRoomFor(ph, ph.labelReq.length + keep + 6) - 3, prog: [x - 0.36, z, 0.04], prompt: vpPrompt(ui, m), full: true });
  vpButtons(ui, x - 0.03, z, 0.075, 0.17, 0.21);
}
function pcShowClick(pid, b, ui, m) {                        // true: the click was for the picture
  if (b !== "photo") return vpClick(pid, b, ui);
  var why = realPhotoWhyNot(pid, m);
  if (why) pcSay(pid, why, why, "#ffb060"); else openRealPhoto(pid, m, { back: PHONES[pid].app });
  return true;
}
function pcTabs(ui, L, on) { for (var i = 0, w = 1.78 / L.length; i < L.length; i++) pcBtn(ui, -0.89 + w * (i + 0.5), 0.385, w - 0.015, 0.075, L[i][0] === on ? "#1f5fd0" : "#2b303c", L[i][1], "tab:" + L[i][0]); }
pcApp("files", "Files & Settings", "ファイルと設定", "folder-open", "#8a6a10", {
  word: "FILES", wordJp: "ファイル",
  render: function (pid, ui) {
    var st = ui.state, t = ui.t, p = PCD(pid), L = pcMedia(pid), i, m, n = L.length, s;
    st.tab = st.tab || "files";
    pcTabs(ui, [["files", glyphInk(pid, "folder-image") + t("PHOTOS AND VIDEOS", "写真と動画")], ["set", glyphInk(pid, "gear") + t("SETTINGS", "PC設定")]], st.tab);
    if (st.tab === "files") {
      st.k = Math.max(0, Math.min(st.k || 0, n - 1)); m = L[st.k];
      if (!m) { pcT(ui, 0, 0.05, 0.06, t("No photos or videos yet. Take some with the phone.", "写真も動画もまだありません。スマホで撮影してください。"), "#c3ccd8", "center", 1.7); return; }
      for (i = Math.floor(st.k / 5) * 5; i < n && i < Math.floor(st.k / 5) * 5 + 5; i++) pcBtn(ui, -0.6, 0.265 - i % 5 * 0.105, 0.56, 0.092, i === st.k ? "#24508c" : "#1c2029", glyphInk(pid, snsIsVideo(L[i]) ? "film" : "image") + phoneDate(L[i].time, pid).slice(5), "f:" + i);
      pcBtn(ui, -0.745, -0.3, 0.27, 0.1, "#3a4150", t("PREV", "前へ"), "f:" + (st.k - 1)); pcBtn(ui, -0.455, -0.3, 0.27, 0.1, "#3a4150", t("NEXT", "次へ"), "f:" + (st.k + 1));
      pcT(ui, -0.6, -0.39, 0.04, (st.k + 1) + " / " + n, "#c3ccd8", "center");
      pcShow(ui, m, 0.3, 0.045, 0.52, 0);
      return;
    }
    pcT(ui, -0.88, 0.285, 0.048, t("Wallpaper", "壁紙"));
    for (i = 0; i < 4; i++) pcBtn(ui, -0.66 + i * 0.44, 0.195, 0.42, 0.1, PC_WALLS[i][2], (i === p.wall ? glyphInk(pid, "check") : "") + t(PC_WALLS[i][0], PC_WALLS[i][1]), "wall:" + i);
    pcT(ui, -0.88, 0.085, 0.048, t("Task bar", "タスクバーの色"));
    for (i = 0; i < 4; i++) pcBtn(ui, -0.66 + i * 0.44, -0.005, 0.42, 0.1, PC_BARS[i][2], (i === p.bar ? glyphInk(pid, "check") : "") + t(PC_BARS[i][0], PC_BARS[i][1]), "bar:" + i);
    pcT(ui, -0.88, -0.115, 0.048, t("Desktop PC: ", "デスクトップPC: ") + (!p.d ? t("not bought", "未購入") : p.at ? t("stands at ", "設置場所 ") + p.at.slice(0, 3).map(Math.floor).join(", ") : t("put away", "撤去中")), "#ffffff", "left", 1.7);
    if (p.d) { pcBtn(ui, -0.44, -0.225, 0.86, 0.12, "#1f8a48", t("SET UP AGAIN", "置き直す"), "place"); if (p.at) pcBtn(ui, 0.44, -0.225, 0.86, 0.12, "#8a2a2a", t("PUT AWAY", "撤去する"), "gone"); }
    s = pcSpecs(pid, PHONES[pid].pc); pcT(ui, 0, -0.345, 0.042, s, "#c3ccd8", "center", 1.7);
  },
  onClick: function (pid, b, ui) {
    var st = ui.state, p = PCD(pid), k = Number(b.split(":")[1]), n = pcMedia(pid).length;
    if (b.indexOf("tab:") === 0) st.tab = b.slice(4);
    else if (b.indexOf("f:") === 0) st.k = (k + n) % n;
    else if (b.indexOf("wall:") === 0) { p.wall = k; pcSave(pid); if (p.at) pcModel(pid); }
    else if (b.indexOf("bar:") === 0) { p.bar = k; pcSave(pid); }
    else if (b === "place") { closePhone(pid, true); pcSay(pid, "Look at a desk or a free floor and type /pc place", "置きたい机や床を見て /pc place と入力してください", "#ffd860"); return false; }
    else if (b === "gone") { pcRemove(pid); if (PHONES[pid] && PHONES[pid].pc === "d" && !pcNear(pid, 9)) { closePhone(pid, true); return false; } }
    else { pcShowClick(pid, b, ui, pcMedia(pid)[st.k]); return false; }
    return true;
  }
});
function pcSpecs(pid, kind) { var u = pcParts(pid, kind); return (kind === "d" ? tl(pid, "Desktop PC", "デスクトップPC") : tl(pid, "Laptop", "ノートPC")) + "   CPU Lv" + u[0] + "   GPU Lv" + u[1] + "   SSD Lv" + u[2] + "   RGB Lv" + u[3]; }
