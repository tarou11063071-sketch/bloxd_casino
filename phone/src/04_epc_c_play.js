// ============================================================================
// 04_epc_c_play.js  -  Computer: BloxSweeper (mine sweeper) and BloxPaint Pro (pictures of 16 x 16 dots)
// ----------------------------------------------------------------------------
// Both are drawn with gq / gt / gb of 04_dgames.js: after a click only what is different is sent. few = the window leaves out what is
// only decoration, an app may use about 70 boxes and name tags then.
// ============================================================================
function pcHead(ui) { ui.state.N = {}; }                     // the screen was cleared: everything is new
function pcCell(ui, B) {                                     // the cell the player looks at. B = [left, top, size of a cell, columns, rows]
  var h = gLook(ui.pid), x = h ? Math.floor((h[0] - B[0]) / B[2]) : -1, y = h ? Math.floor((B[1] - h[1]) / B[2]) : -1;
  return x >= 0 && y >= 0 && x < B[3] && y < B[4] ? y * B[3] + x : -1;
}

// ---- BloxSweeper --------------------------------------------------------------------------------------
var SW_SIZES = [["EASY", "初級", 8, 8, 10, 20], ["NORMAL", "中級", 10, 8, 16, 50], ["HARD", "上級", 12, 8, 24, 120]];      // columns, rows, mines, Coins
function swNew(k) { var S = SW_SIZES[k], G = { k: k, w: S[2], h: S[3], mine: null, num: [], open: [], flag: [], left: S[2] * S[3] - S[4], t0: 0, end: 0, won: false, boom: -1, pay: 0, rec: false }, i; for (i = 0; i < G.w * G.h; i++) { G.num.push(0); G.open.push(false); G.flag.push(false); } return G; }
function swNear(G, i) { var L = [], x = i % G.w, y = Math.floor(i / G.w), a, b; for (b = Math.max(0, y - 1); b <= y + 1 && b < G.h; b++) for (a = Math.max(0, x - 1); a <= x + 1 && a < G.w; a++) if (a !== x || b !== y) L.push(b * G.w + a); return L; }
function swPlant(G, first) {                                 // the first click is never a mine, nor is one beside it
  var safe = swNear(G, first).concat(first), L = [], i;
  for (i = 0; i < G.w * G.h; i++) if (safe.indexOf(i) < 0) L.push(i);
  G.mine = pcMix(L).slice(0, SW_SIZES[G.k][4]);
  for (i = 0; i < G.mine.length; i++) swNear(G, G.mine[i]).forEach(function (n) { G.num[n]++; });
  G.t0 = Date.now();
}
function swOpen(G, i) {                                      // a 0 opens everything around it
  var Q = [i], c;
  if (!G.mine) swPlant(G, i);
  while (Q.length) {
    c = Q.pop();
    if (G.open[c] || G.flag[c]) continue;
    if (G.mine.indexOf(c) >= 0) { G.boom = c; G.end = Date.now(); return; }
    G.open[c] = true; G.left--;
    if (!G.num[c]) Q = Q.concat(swNear(G, c));
  }
  if (!G.left) { G.won = true; G.end = Date.now(); }
}
// Cells of one kind -> few big boxes [column, row, width, height]
function swRects(w, h, is) {
  var done = [], L = [], x, y, a, b, i, ok;
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
    if (done[y * w + x] || !is(y * w + x)) continue;
    for (a = 1; x + a < w && !done[y * w + x + a] && is(y * w + x + a);) a++;
    for (b = 1, ok = true; ok && y + b < h; b += ok ? 1 : 0) for (i = 0; ok && i < a; i++) ok = !done[(y + b) * w + x + i] && is((y + b) * w + x + i);
    for (i = 0; i < a * b; i++) done[(y + Math.floor(i / a)) * w + x + i % a] = true;
    L.push([x, y, a, b]);
  }
  return L;
}
function swBest(R, S) { return R.length < S.length ? R : S; }
pcApp("mine", "BloxSweeper", "マインスイーパー", "flag", "#3a5f9a", {
  word: "SWEEPER", wordJp: "マイン", few: true,
  render: function (pid, ui) { var st = ui.state; if (!st.G || st.G.w === undefined) st.G = swNew(0); pcHead(ui); this.draw(ui); },
  B: function (G) { return [-0.3 - G.w * 0.05, 0.4065, 0.1, G.w, G.h]; },
  time: function (G) { return !G.t0 ? 0 : Math.floor(((G.end || Date.now()) - G.t0) / 100) / 10; },
  draw: function (ui) {
    var pid = ui.pid, st = ui.state, t = ui.t, G = st.G, B = this.B(G), W = G.w, S = SW_SIZES[G.k], n = W * G.h, i, x, y, a, b, s, ink, c, R, more = G.left + S[4] > n / 2, best = PCD(pid).sw[G.k], T = netTops("sw" + G.k)[0], flags = 0, over = !!G.end;
    var hidden = function (i) { return !G.open[i]; }, open = function (i) { return G.open[i]; }, turn = function (f) { return function (i) { return f(i % G.h * W + Math.floor(i / G.h)); }; }, f = more ? open : hidden;
    var bx = -0.3, by = 0.0065, line = "#0c111b", cover = "#4a70ae", floor = "#1c2434";
    gBegin(st); st.at = Math.floor(this.time(G));
    // the board: one box in the color most cells have, few boxes for the others, lines between the cells
    gq(ui, "bd", bx, by, W * 0.1 + 0.016, 0.816, line, -0.005); gq(ui, "pl", bx, by, W * 0.1, 0.8, more ? cover : floor, -0.001);
    R = swBest(swRects(W, G.h, f), swRects(G.h, W, turn(f)).map(function (q) { return [q[1], q[0], q[3], q[2]]; }));
    for (i = 0; i < R.length; i++) gq(ui, "r" + R[i].join("."), B[0] + (R[i][0] + R[i][2] / 2) * 0.1, B[1] - (R[i][1] + R[i][3] / 2) * 0.1, R[i][2] * 0.1, R[i][3] * 0.1, more ? floor : cover, 0.003);
    if (G.boom >= 0) gq(ui, "bm", B[0] + (G.boom % W + 0.5) * 0.1, B[1] - (Math.floor(G.boom / W) + 0.5) * 0.1, 0.1, 0.1, "#c02020", 0.006);
    if (!over && st.on >= 0 && !G.open[st.on]) gq(ui, "ho", B[0] + (st.on % W + 0.5) * 0.1, B[1] - (Math.floor(st.on / W) + 0.5) * 0.1, 0.1, 0.1, st.mark ? "#b0903a" : "#86aee8", 0.006);
    for (i = 1; i < W; i++) gq(ui, "v" + i, B[0] + i * 0.1, by, 0.005, 0.8, line, 0.01);
    for (i = 1; i < G.h; i++) gq(ui, "h" + i, bx, B[1] - i * 0.1, W * 0.1, 0.005, line, 0.01);
    for (y = 0; y < G.h; y++) {                              // a row is one name tag: these letters are all as wide as a cell
      s = ""; ink = ""; a = -1; b = 0;
      for (x = 0; x < W; x++) {
        i = y * W + x; if (G.flag[i]) flags++;
        c = over && !G.won && G.mine.indexOf(i) >= 0 && !G.flag[i] ? ["＊", "#ff8a80"] : G.flag[i] ? [over && G.mine.indexOf(i) < 0 ? "Ｘ" : t("Ｆ", "旗"), "#ffe25a"] : G.open[i] && G.num[i] ? [String.fromCharCode(0xff10 + G.num[i]), MN_COLORS[G.num[i]]] : null;
        if (!c) { if (a >= 0) s += "\u3000"; continue; }
        if (a < 0) a = x;
        if (ink !== c[1]) s += tagInk(ink = c[1]);
        s += c[0]; b = s.length;
      }
      if (a >= 0) gt(ui, "n" + y, B[0] + a * 0.1, B[1] - (y + 0.5) * 0.1, 0.1, s.slice(0, b), "#ffffff", "left");
    }
    // the right side
    for (i = 0; i < 3; i++) gb(ui, "k" + i, 0.445 + i * 0.178, 0.375, 0.17, 0.08, i === G.k ? "#1f5fd0" : "#2b303c", t(SW_SIZES[i][0], SW_SIZES[i][1]), "k:" + i, 0.044);
    s = S[2] + " x " + S[3] + "   " + t("mines ", "地雷 ") + S[4] + "   " + t("pay ", "報酬 ") + this.pay(pid, G.k) + coinWord(pid); gt(ui, "si", 0.36, 0.29, gFit(s, 0.53, 0.042), s, "#c3ccd8", "left");
    gt(ui, "fl", 0.36, 0.215, 0.054, glyphInk(pid, "flag") + t("Mines left  ", "残りの地雷  ") + (S[4] - flags), "#ffe25a", "left");
    gt(ui, "tm", 0.36, 0.14, 0.054, glyphInk(pid, "stopwatch") + t("Time  ", "タイム  ") + (over ? this.time(G) : st.at) + t(" s", "秒"), "#ffffff", "left");
    s = t("Best ", "自己ベスト ") + (best ? best + t(" s", "秒") : "-") + (T ? "   " + t("1st ", "1位 ") + snsCut(T[1], 5) + " " + T[2] : ""); gt(ui, "be", 0.36, 0.07, gFit(s, 0.53, 0.042), s, "#8fe0ff", "left");
    gb(ui, "op", 0.488, -0.035, 0.256, 0.11, st.mark ? "#2b303c" : "#1f8a48", "[" + t("OPEN", "開く") + "]", "open", 0.056); gb(ui, "fg", 0.756, -0.035, 0.256, 0.11, st.mark ? "#a07818" : "#2b303c", "[" + t("FLAG", "旗") + "]", "flag", 0.056);
    gb(ui, "nw", 0.622, -0.165, 0.524, 0.1, "#3a4560", t("NEW GAME", "新しいゲーム"), "new", 0.052);
    s = !over ? [t("Look at a cell and click.", "マスを見てクリック"), t("Numbers: mines around it", "数字 = まわりの地雷の数")] : G.won ? [t("CLEARED!  ", "クリア!  ") + this.time(G) + t(" s", "秒") + (G.rec ? t("  NEW RECORD", "  新記録") : ""), G.pay ? "+" + G.pay + coinWord(pid) : t("No more Coins today", "今日のコインは上限です")] : [t("BOOM! That was a mine.", "ドカン! 地雷でした"), t("Press NEW GAME", "「新しいゲーム」で再挑戦")];
    gt(ui, "m1", 0.622, -0.275, gFit(s[0], 0.54, 0.05), s[0], over ? G.won ? "#7be495" : "#ff9a9a" : "#e8eef6"); gt(ui, "m2", 0.622, -0.345, gFit(s[1], 0.54, 0.044), s[1], G.won ? "#ffd860" : "#c3ccd8");
    gz(ui, bx, by, W * 0.1, 0.8, "cell"); gFlush(ui);
  },
  pay: function (pid, k) { return Math.round(SW_SIZES[k][5] * (1 + pcParts(pid)[1] * 0.1)); },
  onFrame: function (pid, ui) {
    var st = ui.state, G = st.G, on;
    if (!st.N || !G || G.end) return;
    on = pcCell(ui, this.B(G));
    if (on !== st.on || G.t0 && Math.floor(this.time(G)) !== st.at) { st.on = on; this.draw(ui); }
  },
  onClick: function (pid, b, ui) {
    var st = ui.state, G = st.G, i, p = PCD(pid), L;
    if (b === "new") st.G = swNew(G.k);
    else if (b.indexOf("k:") === 0) st.G = swNew(Number(b.slice(2)));
    else if (b === "open" || b === "flag") st.mark = b === "flag";
    else if (b === "cell" && !G.end && (i = pcCell(ui, this.B(G))) >= 0) {
      if (st.mark) { if (!G.open[i]) { G.flag[i] = !G.flag[i]; gSound(ui, "uiClick", 0.3); } }
      else if (!G.open[i]) swOpen(G, i);
      else {                                                 // on a number with all of its flags: opens the others around it
        L = swNear(G, i);
        if (G.num[i] && L.filter(function (n) { return G.flag[n]; }).length === G.num[i]) L.forEach(function (n) { if (!G.end && !G.open[n]) swOpen(G, n); });
      }
      if (G.won) {
        i = this.time(G); G.rec = !p.sw[G.k] || i < p.sw[G.k];
        if (G.rec) { p.sw[G.k] = i; netPut(pid, "sw" + G.k, i, true); }
        if ((G.pay = gamesReward(pid, this.pay(pid, G.k)))) pcIncome(pid, G.pay);
        pcSave(pid); savePhoneData(pid); pSound(pid, "big");
      } else if (G.end) gSound(ui, "bass", 0.5); else if (!st.mark) gSound(ui, "uiClick", 0.3);
    }
    if (PHONES[pid]) this.draw(ui);
    return false;
  }
});

// ---- BloxPaint Pro -------------------------------------------------------------------------------------
// A picture = 256 letters, A - P = the 16 colors. As a photo (artPhoto) it goes to the SNS and on the wallpapers.
var ART = 16, ART_PAL = ["#ffffff", "#b8c0cc", "#6a7280", "#14161c", "#e03030", "#ff8a1f", "#ffd83a", "#7ad63a", "#1f8a48", "#3ad0e0", "#2f7ae8", "#1f2f80", "#8a4ae0", "#ff7ac0", "#7a4a28", "#ffd0a8"];
var ART_COLORS = [["White", "白"], ["Light gray", "うす灰"], ["Gray", "灰"], ["Black", "黒"], ["Red", "赤"], ["Orange", "オレンジ"], ["Yellow", "黄"], ["Lime", "黄緑"], ["Green", "緑"], ["Aqua", "水色"], ["Blue", "青"], ["Navy", "紺"], ["Purple", "紫"], ["Pink", "ピンク"], ["Brown", "茶"], ["Skin", "はだ色"]];
var ART_NEW = "AAAAAAAA", ART_MEMO = {}, ART_MEMO_N = 0; while (ART_NEW.length < ART * ART) ART_NEW += ART_NEW;
function artOk(px) { return typeof px === "string" && px.length === ART * ART && !/[^A-P]/.test(px); }
function artData(pid) {                                      // L: saved pictures, pc / ph: the wallpapers
  var d = PD(pid), A = d.art;
  if (!A) { A = d.art = dbGetJSON(pid, PHONE_CONFIG.DB_ART, null) || {}; A.L = (Array.isArray(A.L) ? A.L : []).filter(artOk); }
  return A;
}
function artSave(pid) { dbSetP(pid, PHONE_CONFIG.DB_ART, JSON.stringify(PD(pid).art)); }
function artOff(pid, k) { if (artData(pid)[k]) { PD(pid).art[k] = ""; artSave(pid); } }      // another wallpaper was chosen in the settings
function artMost(pid) { return Math.min(8, 3 + pcParts(pid)[2]); }
function artPhoto(px) { return artOk(px) ? { id: "art" + Date.now(), w: ART, h: ART, pal: ART_PAL.join("").replace(/#/g, ""), px: px, filter: "NORMAL", mode: "ART", zoom: 1, subjects: [], pos: [0, 0, 0], time: Date.now() } : null; }
function artDim(c) { return pMix(c, "#000000", 0.42); }              // on the phone the words stand on the picture: darker, so that white is easy to read
function artWall(pid, k) { var a = artPhoto(artData(pid)[k]); if (a && k === "ph") a.pal = ART_PAL.map(artDim).join("").replace(/#/g, ""); return a; }
function artBack(a) { return artRects(a.px)[0].c; }
// The exact picture in few boxes: the color used most is one box behind everything, a color used often may go on under one used less.
// [{ x, y, w, h, c: color, k: layer }]
function artRects(px) {
  var N = {}, O, R, i, k;
  if (ART_MEMO[px]) return ART_MEMO[px];
  if (ART_MEMO_N++ > 40) { ART_MEMO = {}; ART_MEMO_N = 0; }
  for (i = 0; i < px.length; i++) N[px.charAt(i)] = (N[px.charAt(i)] || 0) + 1;
  O = Object.keys(N).sort(function (a, b) { return N[b] - N[a]; });
  R = [{ x: 0, y: 0, w: ART, h: ART, c: ART_PAL[O[0].charCodeAt(0) - 65], k: 0 }];
  for (k = 1; k < O.length; k++) (function (k) {
    var rank = function (i) { return O.indexOf(px.charAt(i)); }, turn = function (i) { return i % ART * ART + Math.floor(i / ART); }, A = artCover(rank, k), B = artCover(function (i) { return rank(turn(i)); }, k), flip = B.length < A.length;
    (flip ? B : A).forEach(function (q) { R.push({ x: q[flip ? 1 : 0], y: q[flip ? 0 : 1], w: q[flip ? 3 : 2], h: q[flip ? 2 : 3], c: ART_PAL[O[k].charCodeAt(0) - 65], k: k }); });
  })(k);
  return (ART_MEMO[px] = R);
}
function artCover(rank, k) {
  var done = [], L = [], x, y, a, b, e, i, ok, any;
  for (y = 0; y < ART; y++) for (x = 0; x < ART; x++) {
    if (done[y * ART + x] || rank(y * ART + x) !== k) continue;
    for (a = e = 1; x + e < ART && rank(y * ART + x + e) >= k; e++) if (rank(y * ART + x + e) === k && !done[y * ART + x + e]) a = e + 1;
    for (b = e = 1, ok = true; ok && y + e < ART; e++) {
      for (any = false, i = 0; ok && i < a; i++) { ok = rank((y + e) * ART + x + i) >= k; any = any || ok && rank((y + e) * ART + x + i) === k && !done[(y + e) * ART + x + i]; }
      if (ok && any) b = e + 1;
    }
    for (i = 0; i < a * b; i++) done[(y + Math.floor(i / a)) * ART + x + i % a] = true;
    L.push([x, y, a, b]);
  }
  return L;
}
var ART_B = [-0.88, 0.4165, 0.05125, ART, ART], ART_ROOM = 40;      // place of the canvas; most boxes of the picture on it
pcApp("paint", "BloxPaint Pro", "BloxPaint Pro", "palette", "#a8326a", {
  word: "PAINT", wordJp: "ペイント", few: true,
  render: function (pid, ui) { var st = ui.state; if (!artOk(st.px)) { st.px = ART_NEW; st.ink = 3; st.tool = "pen"; st.back = []; st.cur = -1; } st.down = false; pcHead(ui); this.draw(ui); },
  draw: function (ui) {
    var pid = ui.pid, st = ui.state, t = ui.t, R = artRects(st.px), A = artData(pid), s = ART_B[2], i, r, c, most = artMost(pid), room = ART_ROOM, x, y, tool = function (key, x, y, w, on, text, btn) { gb(ui, key, x, y, w, 0.1, on ? "#1f5fd0" : "#2b303c", text, btn, 0.048); };
    gBegin(st); gq(ui, "bd", -0.47, 0.0065, 0.836, 0.836, "#5b6983", -0.004);
    st.many = R.length > room; if (st.many) R = photoRects(artPhoto(st.px), room);      // more than the screen can show: neighbors get one color, but it is saved exactly
    for (i = 0; i < R.length; i++) { r = R[i]; gq(ui, "p" + [r.x, r.y, r.w, r.h].join("."), ART_B[0] + (r.x + r.w / 2) * s, ART_B[1] - (r.y + r.h / 2) * s, r.w * s, r.h * s, r.c, Math.round((r.k || 0) * 12) / 10000); }
    if (st.on >= 0) { x = ART_B[0] + (st.on % ART + 0.5) * s; y = ART_B[1] - (Math.floor(st.on / ART) + 0.5) * s; c = ART_PAL[st.tool === "eraser" ? 0 : st.ink]; gq(ui, "ho", x, y, s * 1.16, s * 1.16, pGrey(c) && camRgb(c)[0] > 150 ? "#14161c" : "#ffffff", 0.02); gq(ui, "hi", x, y, s * 0.74, s * 0.74, c, 0.023); }
    if (!st.share) {
      gq(ui, "ps", 0.067 + st.ink % 8 * 0.109, 0.362 - Math.floor(st.ink / 8) * 0.109, 0.107, 0.107, "#ffe040", -0.002);
      for (i = 0; i < 16; i++) gq(ui, "c" + i, 0.067 + i % 8 * 0.109, 0.362 - Math.floor(i / 8) * 0.109, 0.089, 0.089, ART_PAL[i], 0, "ink:" + i, "[" + t(ART_COLORS[i][0], ART_COLORS[i][1]) + "]");
      gt(ui, "cn", 0.02, 0.168, 0.044, t("Color: ", "色: ") + t(ART_COLORS[st.ink][0], ART_COLORS[st.ink][1]), "#ffffff", "left");
      tool("t0", 0.158, 0.075, 0.28, st.tool === "pen", "[" + t("PEN", "ペン") + "]", "tool:pen"); tool("t1", 0.449, 0.075, 0.28, st.tool === "eraser", "[" + t("ERASER", "消しゴム") + "]", "tool:eraser"); tool("t2", 0.74, 0.075, 0.28, st.tool === "fill", "[" + t("FILL", "塗る") + "]", "tool:fill");
      tool("t3", 0.158, -0.04, 0.28, false, "[" + t("UNDO", "戻す") + "] " + st.back.length, "undo"); tool("t4", 0.449, -0.04, 0.28, false, "[" + t("CLEAR", "全消し") + "]", "clear"); tool("t5", 0.74, -0.04, 0.28, st.line, st.line ? t("LINE: ON", "なぞり描き ON") : t("LINE: OFF", "なぞり描き OFF"), "line");
      gb(ui, "sh", 0.449, -0.175, 0.862, 0.12, "#1f8a48", t("SAVE / WALLPAPER / POST TO SNS", "保存・壁紙・SNSに投稿"), "share", 0.052);
      r = st.many ? t("Very fine picture: shown a little simpler here", "細かい絵なので少し簡単に表示しています") : st.line ? t("Click: pen down / pen up. Move your eyes to draw", "クリックでペンを下ろす・上げる。視線で線を描く") : t("Look at a dot and click", "マスを見てクリックすると塗れます");
    } else {
      for (i = 0; i < most; i++) gb(ui, "n" + i, 0.1225 + i % 4 * 0.2177, 0.37 - Math.floor(i / 4) * 0.11, 0.2077, 0.1, i === st.cur ? "#1f5fd0" : A.L[i] ? "#3a4560" : "#1c2029", A.L[i] ? t("No.", "作品 ") + (i + 1) : t("empty", "空き"), "n:" + i, 0.044);
      tool("s0", 0.23, 0.15, 0.424, false, st.cur < 0 ? t("SAVE (new)", "新しく保存") : t("SAVE No.", "上書き保存 ") + (st.cur + 1), "save"); tool("s1", 0.668, 0.15, 0.424, false, t("NEW PICTURE", "新しい絵"), "new");
      gt(ui, "sw", 0.02, 0.04, 0.04, "[" + t("SET WALLPAPER", "壁紙に設定") + "]", "#ffe25a", "left");
      tool("s2", 0.5, 0.04, 0.12, A.pc === st.px, "PC", "wall:pc"); tool("s3", 0.655, 0.04, 0.17, A.ph === st.px, t("PHONE", "スマホ"), "wall:ph"); tool("s4", 0.813, 0.04, 0.134, false, t("OFF", "解除"), "wall:");
      gb(ui, "s5", 0.23, -0.07, 0.424, 0.1, st.sure ? "#e02828" : "#5a2020", st.sure ? t("SURE?", "本当に?") : t("DELETE THIS", "この作品を削除"), "del", 0.048); gb(ui, "s7", 0.668, -0.07, 0.424, 0.1, "#1f5fd0", t("BACK TO DRAWING", "お絵かきに戻る"), "share", 0.048);
      gb(ui, "s6", 0.449, -0.2, 0.862, 0.13, "#b32860", "[" + t("POST TO SNS", "SNSに投稿") + "]", "post", 0.06);
      r = t("The post is on the phone and the PC at once", "投稿はスマホとPCのBLOXGRAMに同時に載ります");
    }
    r = st.note || r; gt(ui, "nt", 0.449, st.share ? -0.32 : -0.29, gFit(r, 0.88, 0.04), r, st.note ? "#7be495" : "#c3ccd8");
    if (!st.share) gt(ui, "nn", 0.449, -0.36, 0.04, t("Saved: ", "保存した作品: ") + A.L.length + " / " + most, "#c3ccd8");
    gz(ui, -0.47, 0.0065, 0.82, 0.82, "dot"); gFlush(ui);
  },
  dot: function (st, i) { if (i < 0) return; var c = String.fromCharCode(65 + (st.tool === "eraser" ? 0 : st.ink)); st.px = st.px.slice(0, i) + c + st.px.slice(i + 1); },
  keep: function (st) { st.back.push(st.px); if (st.back.length > 20) st.back.shift(); },      // for UNDO
  onFrame: function (pid, ui) {
    var st = ui.state, on, n, i, a, b;
    if (!st.N) return;
    on = pcCell(ui, ART_B);
    if (on === st.on) return;
    if (st.down && !st.share && on >= 0) {                   // a line from where the eyes were
      a = st.last >= 0 ? st.last : on; b = [on % ART - a % ART, Math.floor(on / ART) - Math.floor(a / ART)]; n = Math.max(1, Math.abs(b[0]), Math.abs(b[1]));
      for (i = 0; i <= n; i++) this.dot(st, Math.round(a % ART + b[0] * i / n) + ART * Math.round(Math.floor(a / ART) + b[1] * i / n));
    }
    if (on >= 0 || !st.down) st.last = on;
    st.on = on; this.draw(ui);
  },
  onClick: function (pid, b, ui) {
    var st = ui.state, A = artData(pid), p = b.split(":"), k = p[0], n = Number(p[1]), i, Q, c, to, sure = st.sure, t = ui.t;
    st.sure = false; st.note = "";
    if (k === "dot") {
      if (st.share || (i = pcCell(ui, ART_B)) < 0) { this.draw(ui); return false; }
      if (st.down) { st.down = false; return false; }
      this.keep(st);
      if (st.tool === "fill") {
        c = st.px.charAt(i); to = String.fromCharCode(65 + st.ink); Q = [i];
        while (c !== to && Q.length) { i = Q.pop(); if (st.px.charAt(i) !== c) continue; st.px = st.px.slice(0, i) + to + st.px.slice(i + 1); if (i % ART) Q.push(i - 1); if (i % ART < ART - 1) Q.push(i + 1); if (i >= ART) Q.push(i - ART); if (i < ART * (ART - 1)) Q.push(i + ART); }
      } else { this.dot(st, i); st.last = i; st.down = !!st.line; }
      gSound(ui, "uiClick", 0.2);
    }
    else if (k === "z") return false;
    else if (k === "ink") { st.ink = n; if (st.tool === "eraser") st.tool = "pen"; }
    else if (k === "tool") st.tool = p[1];
    else if (k === "undo") { if (st.back.length) st.px = st.back.pop(); }
    else if (k === "clear") { this.keep(st); st.px = ART_NEW; }
    else if (k === "line") { st.line = !st.line; st.down = false; }
    else if (k === "share") { st.share = !st.share; st.down = false; }
    else if (k === "n") { if (A.L[n]) { this.keep(st); st.px = A.L[n]; st.cur = n; } }
    else if (k === "new") { this.keep(st); st.px = ART_NEW; st.cur = -1; st.share = false; }
    else if (k === "save") {
      if (st.cur < 0 && A.L.length >= artMost(pid)) st.note = t("No room. Delete one, or upgrade the SSD.", "空きがありません。削除するか、SSDを強化してください。");
      else { if (st.cur < 0) st.cur = A.L.length; A.L[st.cur] = st.px; artSave(pid); st.note = t("Saved!", "保存しました!"); pSound(pid, "coin"); }
    }
    else if (k === "del") { if (A.L[st.cur]) { if (!sure) st.sure = true; else { A.L.splice(st.cur, 1); st.cur = -1; artSave(pid); st.note = t("Deleted.", "削除しました。"); } } }
    else if (k === "wall") { if (p[1]) A[p[1]] = st.px; else A.pc = A.ph = ""; artSave(pid); st.note = p[1] === "pc" ? t("This is the wallpaper of the PC now.", "PCの壁紙に設定しました。") : p[1] ? t("This is the wallpaper of the phone now.", "スマホの壁紙に設定しました。") : t("The normal wallpapers are back.", "元の壁紙に戻しました。"); }
    else if (k === "post" && snsPost(pid, tl(pid, "I made this! #BloxPaint", "ドット絵を描きました! #BloxPaint"), artPhoto(st.px))) st.note = t("Posted on BLOXGRAM!", "BLOXGRAMに投稿しました!");
    if (PHONES[pid]) this.draw(ui);
    return false;
  }
});
