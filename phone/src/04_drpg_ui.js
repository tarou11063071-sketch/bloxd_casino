// ============================================================================
// 04_drpg_ui.js  -  ABYSS QUEST: screens and buttons (rules in 04_drpg.js, pictures in 04_drpg_draw.js, gq gt gb gz in 04_dgames.js)
// ============================================================================
var RQ_C = 0.0653, RQ_X = -0.2612, RQ_Y = 0.441, RQ_N = 9;        // the map on the screen: 9 x 9 cells
var RQ_GOOD = "#1f8a46", RQ_BLUE = "#2456b8", RQ_DARK = "#2c2c31", RQ_BROWN = "#7a4a10", RQ_PLUM = "#5b3a78", RQ_BACK = "#1f1f24";
function rqMoney(ui, G) { return tagIcon("Gold Coin") + pfmt(G.g) + " " + ui.t("ore ", "石") + G.o; }

function rqTitle(ui, G, V) {
  var t = ui.t;
  rqScene(ui, G, 0.275, 0.45, false);
  gt(ui, "n", 0, 0.0, gFit(t("ABYSS QUEST", "アビスクエスト"), 0.56, 0.09), t("ABYSS QUEST", "アビスクエスト"), "#ffcf3a");
  rqLine(ui, "s", -0.07, 0.042, G ? "Lv " + G.P[0].l + "   " + t("cleared ", "クリア ") + G.deep + "F   " + pfmt(G.g) + "G" : t("A tower, 6 friends, 40 floors ... and more", "40階の塔を登り、うばわれた光を取りもどせ"), "#c3c8d2");
  gb(ui, "go", 0, -0.18, 0.575, 0.12, RQ_GOOD, G ? t("CONTINUE", "つづきから") : t("START", "はじめる"), G ? "cont" : "new", 0.066);
  gb(ui, "rk", 0, -0.31, 0.575, 0.085, "#23468c", t("RANKING", "ランキング"), "rank");
  if (G) gb(ui, "nw", 0, -0.42, 0.575, 0.085, V.sure ? "#a02a34" : RQ_DARK, V.sure ? t("ERASE IT AND START AGAIN?", "本当に消して最初から?") : t("NEW GAME", "最初から"), "new");
  rqLine(ui, "f", -0.505, 0.034, t("It is saved by itself", "自動でセーブされます"), "#8a8f99");
}
function rqGfxView(ui) {                                         // which of the two pictures is in one piece?
  var t = ui.t, st = ui.state;
  rqTop(ui, t("Pictures", "絵の設定"), "");
  rqLine(ui, "a", 0.42, 0.05, t("Which knight looks right?", "きれいに見えるのはどっち?"), "#ffd860");
  [["b1", "LEFT ONE", "左の絵"], ["c1", "RIGHT ONE", "右の絵"]].forEach(function (a, i) {
    var x = i ? 0.148 : -0.148;
    gq(ui, "f" + i, x, 0.17, 0.284, 0.36, "#4a5a72", -0.003); st.room = 99; if (!LETTERS_REFUSED) rqMob(ui, "k" + i, 11, x, 0.02, 0.24, 0.3, { mode: a[0] });
    gb(ui, "b" + i, x, -0.09, 0.284, 0.11, RQ_BLUE, t(a[1], a[2]), "gfx:" + a[0]);
  });
  gb(ui, "s", 0, -0.23, 0.575, 0.1, RQ_DARK, t("NO PICTURES HERE / SIMPLE ONES", "どちらも変・簡単な絵にする"), "gfx:off");
  rqLine(ui, "b", -0.33, 0.036, t("One knight is broken: its parts are not in place", "片方は体の部品がずれています"), "#c3c8d2"); rqLine(ui, "c", -0.38, 0.036, t("You can change it in the town: OPTIONS", "あとで町の「設定」から変えられます"), "#c3c8d2");
}
function rqTownView(ui, G, V) {
  var t = ui.t, q = G.q.filter(function (a) { return a.c >= a.n; }).length;
  rqTop(ui, t("Town", "はじまりの町"), rqMoney(ui, G));
  rqScene(ui, G, 0.325, 0.29, true);
  rqMenu(ui, [["go", RQ_GOOD, tagIcon("Chunk Map") + " " + t("TO THE TOWER", "塔へ出発"), null, 1]], 0.115, 0, 0.105, 0.06);
  rqMenu(ui, [["party", RQ_BLUE, tagIcon("Iron Sword") + t(" PARTY", " 仲間")], ["bag", RQ_PLUM, tagIcon("Moonstone Orb") + t(" BAG ", " 持ち物 ") + G.bag.length], ["shop", RQ_BROWN, tagIcon("Gold Coin") + t(" SHOP", " 店")], ["quests", q ? "#1f7a3e" : "#6a4a18", tagIcon("Book") + t(" QUESTS", " 依頼") + (q ? " " + q : "")],
    ["build", "#4a5a2a", tagIcon("Iron Mace") + t(" BUILD", " 町づくり")], ["arena", "#8a2a34", tagIcon("Knight Sword") + t(" ARENA", " 闘技場")], ["relics", "#6a5a10", tagIcon("Golem Eye") + t(" RELICS", " 秘宝")], ["book", "#2a6a70", tagIcon("Name Tag") + t(" MONSTERS", " 図鑑")], ["goals", "#7a3a6a", tagIcon("fa-solid fa-trophy") + t(" TITLES", " 称号")], ["rank", "#23468c", tagIcon("fa-solid fa-crown") + t(" RANKING", " 順位")]], 0.013, 0.093, 0.085, 0.046);
  gb(ui, "opt", 0, -0.452, 0.575, 0.075, RQ_DARK, t("OPTIONS", "設定") + "  (" + rqW(ui, RQ_HARD[G.df]) + ")", "opt", 0.042);
  rqLine(ui, "in", -0.53, 0.038, V.note || t("The inn healed everybody. Cleared: ", "宿屋で全員回復  クリア: ") + G.deep + "F", V.note ? "#ffd860" : "#7be495");
}
function rqOptView(ui, G, V) {
  var t = ui.t, m = rqGfx(ui.pid);
  rqTop(ui, t("Options", "設定"), "");
  gb(ui, "mu", 0, 0.38, 0.575, 0.1, G.mus ? RQ_GOOD : RQ_DARK, t("MUSIC: ", "音楽: ") + (G.mus ? t("ON", "オン") : t("OFF", "オフ")), "music");
  gb(ui, "gx", 0, 0.26, 0.575, 0.1, RQ_BLUE, t("PICTURES: ", "絵: ") + (LETTERS_REFUSED || !m || m === "off" ? t("SIMPLE", "簡単") : t("REAL BLOCKS", "本物のブロック")), "gfxview");
  rqLine(ui, "d", 0.15, 0.044, t("How strong are the enemies?", "敵の強さ"), "#ffffff");
  RQ_HARD.forEach(function (h, i) { var ok = G.deep >= i * 20; gb(ui, "df" + i, 0, 0.07 - i * 0.115, 0.575, 0.1, G.df === i ? RQ_GOOD : ok ? RQ_BLUE : RQ_DARK, ok ? rqW(ui, h) + (i ? "  " + t("XP, gold x", "経験と金 x") + h[3] : "") : rqW(ui, h) + t(": clear ", ": ") + i * 20 + t("F", "Fをクリアすると選べる"), "hard:" + i, 0.046); });
  rqLine(ui, "e", -0.29, 0.036, t("Better equipment is found when it is hard", "むずかしいほど良い装備が出やすくなります"), "#c3c8d2");
  rqBack(ui);
}
function rqGoView(ui, G, V) {
  var t = ui.t, top = G.deep >> 2, i, n, f, P = Math.floor(top / 5) + 1, A;
  V.page = (V.page || 0) % P;
  rqTop(ui, t("Where to?", "どこから登る?"), rqW(ui, RQ_HARD[G.df]));
  for (n = 0; n < 5 && (i = top - V.page * 5 - n) >= 0; n++) {
    f = i * 4 + 1; A = RQ_AREA[rqArea(f)]; gb(ui, "f" + n, 0.045, 0.39 - n * 0.115, 0.485, 0.1, i === top ? RQ_GOOD : RQ_DARK, rqAreaName(ui, f), "f:" + f);
    if (ui.state.room > 99) { gk(ui, "w" + n, -0.245, 0.415 - n * 0.115, 0.08, 0.05, A[1][0], 0.004, rqGfx(ui.pid)); gk(ui, "g" + n, -0.245, 0.365 - n * 0.115, 0.08, 0.05, A[2][0], 0.004, rqGfx(ui.pid)); } else { gq(ui, "w" + n, -0.245, 0.415 - n * 0.115, 0.08, 0.05, A[3], 0.004); gq(ui, "g" + n, -0.245, 0.365 - n * 0.115, 0.08, 0.05, A[4], 0.004); }
  }
  if (P > 1) gb(ui, "pg", 0, -0.2, 0.575, 0.08, RQ_BLUE, t("MORE ", "ほかの場所 ") + (V.page + 1) + "/" + P, "page");
  rqLine(ui, "l1", -0.32, 0.038, t("Each area opens when its boss falls", "ボスを倒すと次の地域から始められます"), "#c3c8d2");
  rqLine(ui, "l2", -0.38, 0.038, t("If all fall, half of the gold is lost", "全滅すると持っている金が半分になります"), "#ffb35a");
  rqBack(ui);
}
function rqOff(m, r) {                                           // the corner of the map that is shown. It stays until somebody walks near the edge: few pieces have to move
  function go(o, x) { return o !== undefined && (x - o > 1 || !o) && (x - o < RQ_N - 2 || o === RQ_W - RQ_N) ? o : Math.max(0, Math.min(RQ_W - RQ_N, x - (RQ_N >> 1))); }
  m.ox = go(m.ox, r.x); m.oy = go(m.oy, r.y);
  return [m.ox, m.oy];
}
function rqFieldView(ui, G, V, now) {
  var r = G.run, A = RQ_AREA[rqArea(r.f)], N = RQ_N, C = RQ_C, m = V.map, o = rqOff(m, r), ox = o[0], oy = o[1], used = {}, x, y, w, h, i, k, q, ok, t = ui.t, n = 0, st = ui.state, mode = rqGfx(ui.pid);
  function X(a) { return RQ_X + (a - ox) * C; }
  function Y(b) { return RQ_Y - (b - oy) * C; }
  function put(a, k, f) { var e = 4.5 * C - k / 2; f(Math.max(-e, Math.min(e, X(a[0]))), Math.min(Y(a[1]) - C * 0.45, RQ_Y + C * 0.5 - k)); }      // a picture never leaves the map
  function inside(a) { return a[0] >= ox && a[0] < ox + N && a[1] >= oy && a[1] < oy + N; }
  rqTop(ui, rqAreaName(ui, r.f), rqMoney(ui, G));
  if (st.room > 170) {                                           // every cell is a real block, walls stand out
    for (y = oy; y < oy + N; y++) for (x = ox; x < ox + N; x++) { ok = m.w[y * RQ_W + x]; gk(ui, "t" + x + "_" + y, X(x), Y(y), C, C, ok ? rqGround(A, x, y) : rqWall(A, x, y, y + 1 < RQ_W && m.w[(y + 1) * RQ_W + x]), ok ? -0.004 : 0.004, mode); }
    for (y = Math.max(1, oy); y < oy + N; y++) for (x = ox; x < ox + N; x += w || 1) { for (w = 0; x + w < ox + N && m.w[y * RQ_W + x + w] && !m.w[(y - 1) * RQ_W + x + w]; w++) { } if (w) { gk(ui, "s" + x + "_" + y, X(x + (w - 1) / 2), Y(y) + C * 0.42, w * C, C * 0.16, "Black Concrete", 0, mode); n++; } }      // the shadow of a wall
    st.room -= N * N + n;
  } else {
    gq(ui, "map0", 0, RQ_Y - 4 * C, 0.588, 0.588, A[3], -0.006);
    for (y = oy; y < oy + N; y++) for (x = ox; x < ox + N; x++) {  // the floor in as few boxes as possible
      if (used[y * RQ_W + x] || !m.w[y * RQ_W + x]) continue;
      for (w = 1; x + w < ox + N && m.w[y * RQ_W + x + w] && !used[y * RQ_W + x + w]; w++) { }
      for (h = 1, ok = true; ok && y + h < oy + N; h += ok ? 1 : 0) for (i = 0; i < w; i++) if (!m.w[(y + h) * RQ_W + x + i] || used[(y + h) * RQ_W + x + i]) ok = false;
      for (i = 0; i < w * h; i++) used[(y + Math.floor(i / w)) * RQ_W + x + i % w] = 1;
      if (n < 20) gq(ui, "w" + n++, X(x + (w - 1) / 2), Y(y + (h - 1) / 2), w * C, h * C, A[4], -0.003);
    }
  }
  put([r.x, r.y], C * 1.3, function (a, b) { rqHero(ui, "p", G.P[0], a, b + (r.n % 2 ? 0 : -0.004), C * 1.15, C * 1.3, { dz: 0.03, most: 6, rim: "#ffffff" }); });
  for (i = 0; i < m.O.length; i++) if (inside(m.O[i]) && r.op.indexOf(i) < 0) { q = RQ_THING[m.O[i][2] - 1]; rqPic(ui, "o" + i, q[0], q[1], X(m.O[i][0]), Y(m.O[i][1]) - C * 0.45, C * 0.96, C * 0.94, { dz: 0.008, most: 5, flat: 1 }); }
  r.M.map(function (q, i) { return [Math.abs(q[0] - r.x) + Math.abs(q[1] - r.y), i]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).forEach(function (a) {      // the near ones first, while there is room
    i = a[1]; q = r.M[i]; if (!inside(q)) return; k = C * (rqIsBoss(q[2]) ? 2 : q[4] ? 1.6 : 1.15);
    put(q, k, function (a, b) { h = rqMob(ui, "m" + i, q[2], a, b, k, k, { dz: 0.018, max: rqIsBoss(q[2]) ? 60 : q[4] ? 36 : 28, most: 6 });
    if (q[3] || q[4]) gq(ui, "M" + i, a, Math.min(b + h + C * 0.07, RQ_Y + C * 0.5 - 0.012), 0.012, 0.024, q[4] ? "#ff9a20" : "#ff3030", 0.045); });
  });
  gz(ui, 0, RQ_Y - 4 * C, 0.588, 0.588, "z:map");
  G.P.forEach(function (u, z) {                                   // the party: name, HP, a bar
    var a = (z - (G.P.length - 1) / 2) * 0.146, s = rqStat(u), c = snsCut(rqName(ui, u), 4.6), d = u.h + "";
    gt(ui, "pn" + z, a, -0.14, gFit(c, 0.135, 0.034), c, RQ_CLASS[u.c].col); gt(ui, "ph" + z, a, -0.178, gFit(d, 0.135, 0.046), d, u.h > 0 ? "#ffffff" : "#ff8a80"); rqBar(ui, "pb" + z, a, -0.21, 0.13, u.h / s.H, "hp", 0.013);
  });
  [["left", "左", "LEFT"], ["up", "上", "UP"], ["down", "下", "DOWN"], ["right", "右", "RIGHT"]].forEach(function (a, z) { gb(ui, a[0], -0.219 + z * 0.146, -0.275, 0.138, 0.092, RQ_DARK, t(a[2], a[1]), "d:" + a[0]); });
  gb(ui, "pt", -0.148, -0.38, 0.284, 0.092, RQ_BLUE, tagIcon("Iron Sword") + t(" PARTY", " 仲間"), "party"); gb(ui, "bg", 0.148, -0.38, 0.284, 0.092, RQ_PLUM, tagIcon("Moonstone Orb") + t(" BAG", " 持ち物"), "bag");
  if (now < V.sayEnd) { gq(ui, "say", 0, -0.49, 0.58, 0.085, "#23262e"); rqLine(ui, "tip", -0.49, 0.05, V.say, V.sayC, 0.55); }
  else rqLine(ui, "tip", -0.49, 0.036, now % 12000 < 6000 ? t("Click a place on the map to walk there", "地図をクリックすると、そこまで歩きます") : t("Find the stairs. Orange mark: a fierce one", "黒い階段で次の階へ  だいだいの印はヌシ"), "#c3c8d2");
}

// ---- Battle ------------------------------------------------------------------------------------------------
function rqFoeX(i, n) { return (i - (n - 1) / 2) * (n === 3 ? 0.195 : 0.28); }
function rqPanel(ui, G, B, y, h) {                              // the party side by side: face, HP, MP, limit
  var now = Date.now(), rich = ui.state.room > 26, n = G.P.length;
  G.P.forEach(function (u, i) {
    var x = (i - (n - 1) / 2) * 0.146, s = rqStat(u), S = B.S[i], on = B.cur === i || B.need && B.need[2](u), nm = rqName(ui, u), c = "", d = u.h + "", lim = (u.lm || 0) >= 100;
    gq(ui, "pp" + i, x, y, 0.138, h, on ? "#1d5a30" : u.h <= 0 ? "#4a1418" : S.poi > 0 ? "#3a1f4a" : RQ_BACK, 0, "u:" + i, "[" + nm + "]");
    var face = rqHead(ui, "hd" + i, u, x, y + 0.026 + (B.who && B.who[0] === i && now < B.who[1] ? 0.012 : 0), 0.072);
    if (!face) { d = snsCut(nm, 4.6); gt(ui, "pn" + i, x, y + 0.055, gFit(d, 0.128, 0.036), d, RQ_CLASS[u.c].col); d = u.h + ""; }
    if (S.poi > 0) c += tagIcon("Toxin Ball"); if (S.df || S.d > 0) c += tagIcon("fa-solid fa-shield"); if (S.a > 0) c += tagIcon("fa-solid fa-angles-up"); if (S.wk > 0) c += tagIcon("fa-solid fa-arrow-down");
    if (!face) d = c + d;
    gt(ui, "ph" + i, x, y, gFit(d, 0.125, 0.044), d, u.h <= 0 ? "#ff8a80" : S.wk > 0 ? "#ffb35a" : "#ffffff"); rqBar(ui, "pb" + i, x, y - 0.029, 0.124, u.h / s.H, "hp", 0.014, 0.016);
    d = (face ? c : "") + "MP" + u.m; if (face || B.cur === i) gt(ui, "pm" + i, x, y - 0.053, gFit(d, 0.128, 0.032), d, "#8fc4ff");
    if (rich) { rqBar(ui, "pq" + i, x, y - 0.075, 0.124, u.m / Math.max(1, s.M), "#4a90ff", 0.009, 0.016, true); rqBar(ui, "pl" + i, x, y - 0.09, 0.124, (u.lm || 0) / 100, lim ? "#ffd020" : "#a07818", 0.011, 0.016, true); }
  });
}
function rqFightView(ui, G, V, now) {
  var st = ui.state, B = V.B, E = B.E, n = E.length, t = ui.t, i, e, x, y, nm, u, L, k, A = RQ_AREA[rqArea(G.run.f)], tg, w = n === 3 ? 0.185 : n === 2 ? 0.26 : B.boss ? 0.46 : 0.34;
  if (!E[B.tg] || E[B.tg].h <= 0) for (B.tg = 0; B.tg < n - 1 && E[B.tg].h <= 0; B.tg++) { }
  if (st.room > 200) rqTiles(ui, "bg", 0, 0.32, 0.588, 0.42, 7, 5, function (a, b) { return b < 3 ? rqWall(A, a + G.run.f, b, b === 2) : rqGround(A, a, b + G.run.f); }, -0.008);
  else { gq(ui, "bg", 0, 0.32, 0.588, 0.42, A[3], -0.006); gq(ui, "fl", 0, 0.18, 0.588, 0.14, A[4], -0.004); }
  for (i = 0; i < n; i++) {
    e = E[i]; x = rqFoeX(i, n); tg = B.cur >= 0 && B.tg === i && n > 1;
    if (e.h > 0) {
      y = 0.195 + (e.brk ? -0.012 : e.go2 > now ? -0.02 : Math.floor(now / 450) % (n * 2) === i ? 0.006 : 0);
      rqMob(ui, "e" + i, e.k, x + (e.hit > now ? (Math.floor(now / 60) % 2 ? 0.01 : -0.01) : 0), y, w * (e.el ? 1.1 : 1), B.boss ? 0.292 : (n === 1 ? 0.27 : n === 2 ? 0.23 : 0.2) * (e.el ? 1.1 : 1), { most: 24, pal: e.brk ? RQ_GRAY : null });
      rqBar(ui, "eh" + i, x, 0.176, n === 3 ? 0.17 : 0.24, e.h / e.H, "hp", 0.016, 0.02);
      nm = rqFoeName(ui, e); gt(ui, "en" + i, x, 0.141, gFit(nm, n === 3 ? 0.18 : 0.27, 0.04), nm, tg ? "#ffcf3a" : e.el ? "#ffb35a" : "#ffffff");
      nm = e.go ? tagIcon("fa-solid fa-warning") + t("DANGER", "危険! 防御!") : (e.brk ? t("BROKEN", "くずれた") : tagIcon("fa-solid fa-shield") + e.br) + (e.seen ? " " + t("weak ", "弱点") + (tagIcon(RQ_FLASH[e.w][0])) + rqW(ui, RQ_EL[e.w]) : ""); gt(ui, "es" + i, x, 0.518, gFit(nm, n === 3 ? 0.185 : 0.27, 0.038), nm, e.go ? "#ff6a5a" : e.brk ? "#ffb35a" : "#e6edf2");
      if (tg) gq(ui, "tg", x, 0.482, 0.034, 0.018, "#ffcf3a", 0.03);
    }
    gz(ui, x, 0.32, n === 3 ? 0.19 : 0.28, 0.4, "z:e" + i);
  }
  if (B.big > now) {                                              // a limit skill, or everything the boss has
    k = B.cut && G.P[B.cut[0]];
    if (k) { gq(ui, "cu", 0, 0.33, 0.588, 0.17, RQ_CLASS[k.c].col, 0.033); gq(ui, "cv", 0, 0.33, 0.588, 0.145, "#14101e", 0.036); st.room = Math.max(st.room, 40); rqHero(ui, "ch", k, -0.2, 0.262, 0.16, 0.135, { dz: 0.046 }); gt(ui, "cn", 0.085, 0.33, gFit(B.cut[1], 0.37, 0.075), B.cut[1], "#ffd860"); }
    else { gq(ui, "cu", 0, 0.505, 0.588, 0.03, "#ff3030", 0.033); gq(ui, "cv", 0, 0.125, 0.588, 0.03, "#ff3030", 0.033); }
  }
  gq(ui, "mb", 0, 0.107, 0.588, 0.12, "#17181d", 0.012); gq(ui, "mt", 0, 0.518, 0.588, 0.044, "#17181d", 0.012); rqLine(ui, "msg", 0.078, 0.044, B.need ? t("Who? Click a face", "だれに? 顔をクリック") : B.msg, "#ffffff", 0.56);
  rqPanel(ui, G, B, -0.06, 0.2);
  u = G.P[B.cur]; L = B.log || (B.log = []);
  if (B.msg !== L[0]) { L.unshift(B.msg); L.length = Math.min(L.length, 5); }
  if (B.auto || !u) for (i = 1; i < L.length; i++) rqLine(ui, "lg" + i, (B.auto ? -0.34 : -0.17) - i * 0.055, 0.036, L[i], ["#b8bec8", "#989ea8", "#787e88", "#5c626c"][i - 1], 0.56);
  if (B.auto) gb(ui, "au", 0, -0.29, 0.575, 0.11, "#a02a34", t("STOP AUTO", "オートを止める"), "auto");
  else if (u && B.need) gb(ui, "bk", 0, -0.5, 0.575, 0.08, RQ_DARK, t("BACK", "戻る"), "menu");
  else if (u && B.mode === "sk") {
    L = rqSkills(u); k = Math.ceil(L.length / 6); B.pg = (B.pg || 0) % k;
    L = L.slice(B.pg * 6, B.pg * 6 + 6).map(function (z) { var q = RQ_CLASS[u.c].s[z]; return ["s:" + z, u.m >= q[3] ? ["#2456b8", "#a03a20", "#2a7aa0", "#8a6a10", "#7a7040", "#5b2a78"][q[6]] : RQ_DARK, (q[6] ? tagIcon(RQ_FLASH[q[6]][0]) : "") + t(q[1], q[2]) + " " + q[3]]; });
    rqMenu(ui, L, -0.215, 0.092, 0.084, 0.042);
    if (k > 1) gb(ui, "pg", -0.148, -0.505, 0.284, 0.08, RQ_BLUE, t("MORE ", "ほか ") + (B.pg + 1) + "/" + k, "skpg"); gb(ui, "bk", k > 1 ? 0.148 : 0, -0.505, k > 1 ? 0.284 : 0.575, 0.08, "#4a4a52", t("BACK", "戻る"), "menu");
  } else if (u && B.mode === "it") rqMenu(ui, [0, 1, 2, 4, 5].map(function (z) { return ["i:" + z, G.it[z] ? RQ_BROWN : RQ_DARK, tagIcon(RQ_ITEMS[z][3]) + t(RQ_ITEMS[z][1], RQ_ITEMS[z][2]) + " x" + G.it[z]]; }).concat([["menu", "#4a4a52", t("BACK", "戻る")]]), -0.225, 0.115, 0.105, 0.044);
  else if (u) {
    rqMenu(ui, [["atk", "#a02a34", tagIcon(u.e[0] ? rqLook(u.e[0]) : "Iron Sword") + t(" ATTACK", " 攻撃")], ["skm", RQ_BLUE, tagIcon("Fireball") + t(" SKILLS", " 特技")], ["itm", RQ_BROWN, tagIcon("Instant Healing Potion") + t(" ITEMS", " 道具")], ["def", "#1f7a3e", tagIcon("fa-solid fa-shield") + t(" DEFEND", " 防御")], ["run", "#4a4a52", tagIcon("fa-solid fa-person-running") + t(" RUN", " 逃げる")], ["auto", RQ_PLUM, tagIcon("fa-solid fa-robot") + t(" AUTO", " オート")]], -0.214, 0.105, 0.097, 0.052);
    if (u.lm >= 100) gb(ui, "lim", 0, -0.524, 0.575, 0.08, "#b07a00", tagIcon("fa-solid fa-star") + " " + t(RQ_CLASS[u.c].z[0].toUpperCase(), "必殺 " + RQ_CLASS[u.c].z[1]), "lim", 0.052);
  }
  B.an = B.an.filter(function (q) { return now - q.at < 420; }); B.fx = B.fx.filter(function (q) { return now < q.end; });
  k = 23; st.L.forEach(function (q) { if (q[0] === "t") k--; });    // name tags that are left
  B.an.forEach(function (q) { if (k-- > 0) gt(ui, "an" + q.e + q.i, q.e ? rqFoeX(q.i, n) : (q.i - (G.P.length - 1) / 2) * 0.146, q.e ? 0.32 : -0.03, (q.e ? n === 3 ? 0.13 : 0.17 : 0.08) * (0.7 + Math.min(0.5, (now - q.at) / 500)), tagIcon(q.p), q.c || "#ffffff"); });
  B.fx.forEach(function (q, z) { var same = B.fx.slice(0, z).filter(function (o) { return o.e === q.e && o.i === q.i; }).length; if (k-- > 0) gt(ui, "fx" + z, (q.e ? rqFoeX(q.i, n) : (q.i - (G.P.length - 1) / 2) * 0.146) + same * 0.03, (q.e ? 0.35 + same * 0.05 : 0) + Math.max(0, 850 - (q.end - now)) * 0.00006, q.e ? 0.062 : 0.05, q.s, q.c); });
}
function rqSkills(u) { return RQ_CLASS[u.c].s.map(function (q, i) { return i; }).filter(function (i) { return rqCan(u, RQ_CLASS[u.c].s[i]); }).reverse(); }      // the newest first
function rqWonView(ui, G, V) {
  var L = V.won.slice(0, 8), t = ui.t, r = G.run;
  rqLine(ui, "v", 0.45, 0.085, r.ar ? t("ROUND ", "第") + (r.ar - 1) + t(" WON", "回戦 突破!") : t("VICTORY", "勝利!"), "#ffcf3a");
  G.P.forEach(function (u, i) { if (u.h > 0) rqHero(ui, "h" + i, u, (i - (G.P.length - 1) / 2) * 0.14, 0.265, 0.12, 0.13, { most: 9 }); }); gq(ui, "fl", 0, 0.255, 0.575, 0.018, "#ffcf3a");
  L.forEach(function (q, i) { rqLine(ui, "l" + i, 0.205 - i * 0.066, 0.046, q[0], q[1]); });
  gb(ui, "ok", 0, r.ar ? -0.39 : -0.45, 0.575, 0.11, RQ_GOOD, r.ar ? t("NEXT ROUND ", "次の相手と戦う ") + r.ar : t("OK", "進む"), "ok", 0.06);
  if (r.ar) gb(ui, "st", 0, -0.51, 0.575, 0.09, "#4a4a52", t("STOP HERE", "ここでやめる"), "arend");
}
function rqTaleView(ui, G, V) {
  var T = RQ_TALE[V.tale], L = ui.t(T[1], T[2]).split("|"), b = T[0].charAt(0) === "b", n = T[0].length;
  gq(ui, "bg", 0, 0.415, 0.588, 0.24, b ? "#2a1a2c" : "#1c2438", -0.004); gq(ui, "fl", 0, 0.305, 0.588, 0.02, "#4a4058", -0.002);
  if (b) rqMob(ui, "b", RQ_AREA[+T[0].charAt(1)][6], 0, 0.312, 0.4, 0.21); else T[0].split("").forEach(function (c, i) { rqHero(ui, "h" + i, rqAll(G).filter(function (u) { return u.c === +c; })[0] || { c: +c }, (i - (n - 1) / 2) * (n > 4 ? 0.095 : 0.14), 0.312, n > 4 ? 0.09 : 0.17, 0.19, { most: 9 }); });
  rqLines(ui, "l", L, 0.245, 0.063, 0.046, "#f4ecd8");
  gb(ui, "ok", 0, -0.47, 0.575, 0.11, RQ_GOOD, ui.t("GO ON", "つづける"), "ok", 0.06);
}
function rqEventView(ui, V) {
  var t = ui.t, E = RQ_EVENT[V.ev];
  gq(ui, "bg", 0, 0.32, 0.588, 0.36, "#1c1a2c", -0.004); gq(ui, "fl", 0, 0.16, 0.588, 0.04, "#4a4058", -0.002);
  rqPic(ui, "p", E[0], E[1], 0, 0.17, 0.3, 0.28);
  rqLines(ui, "l", t(E[2], E[3]).split("|"), 0.08, 0.075, 0.052, "#f4ecd8");
  gb(ui, "yes", 0, -0.17, 0.575, 0.12, RQ_GOOD, t(E[4], E[5]), "yes", 0.06); gb(ui, "no", 0, -0.31, 0.575, 0.12, "#4a4a52", t(E[6], E[7]), "no", 0.06);
}

// ---- Party, bag, shop ------------------------------------------------------------------------------------------
function rqPartyView(ui, G, V) {
  var t = ui.t, L = G.run ? G.P : rqAll(G);
  rqTop(ui, V.form ? t("Who fights?", "だれが戦う?") : t("Party", "仲間"), rqMoney(ui, G));
  L.forEach(function (u, z) {
    var y = 0.405 - z * 0.113, s = rqStat(u), C = RQ_CLASS[u.c], b = (V.form ? "swap:" : "m:") + z, on = z < G.P.length, a = rqName(ui, u) + "  " + rqJob(ui, u) + " Lv " + u.l, d = V.form ? on ? t("fights", "戦う") : t("waits in the town", "町で待つ") : "HP " + u.h + "/" + s.H + "  MP " + u.m + (u.p ? t("  points ", "  残り点 ") + u.p : "");
    gq(ui, "r" + z, 0, y, 0.58, 0.106, on ? V.form ? "#1d4a2c" : "#262a34" : RQ_BACK, 0, b, "[" + rqName(ui, u) + "]");
    if (ui.state.room > 40) rqHero(ui, "h" + z, u, -0.232, y - 0.05, 0.09, 0.1, { dz: 0.017 }); else gq(ui, "c" + z, -0.255, y, 0.03, 0.08, C.col, 0.018);
    gt(ui, "n" + z, -0.17, y + 0.026, gFit(a, 0.44, 0.044), a, C.col, "left"); gt(ui, "p" + z, -0.17, y - 0.024, gFit(d, 0.44, 0.038), d, u.p && !V.form ? "#ffd860" : "#dbe5ec", "left");
  });
  if (V.form) gb(ui, "ok", 0, -0.33, 0.575, 0.1, RQ_GOOD, t("DONE", "決定"), "form");
  else rqMenu(ui, [["best", RQ_GOOD, t("BEST EQUIPMENT", "さいきょう装備")], G.run ? ["cure", RQ_BLUE, t("HEAL ALL (MP)", "魔法で回復")] : ["form", RQ_BLUE, t("WHO FIGHTS", "メンバー交代")]], -0.33, 0, 0.095, 0.044);
  if (V.note) rqLine(ui, "nt", -0.43, 0.04, V.note, "#ffd860");
  rqBack(ui);
}
function rqMemberView(ui, G, V) {
  var t = ui.t, u = rqAll(G)[V.who], s = rqStat(u), C = RQ_CLASS[u.c], i, y, it, c;
  rqTop(ui, rqName(ui, u), rqJob(ui, u) + " Lv " + u.l, C.col);
  [["ST", "能力"], ["GEAR", "装備"], ["SKILLS", "特技"]].forEach(function (a, z) { gb(ui, "tb" + z, -0.195 + z * 0.195, 0.415, 0.185, 0.08, V.tab === z ? RQ_BLUE : RQ_DARK, rqW(ui, a), "tab:" + z); });
  if (V.tab === 0) {
    gq(ui, "hb", 0.2, 0.255, 0.17, 0.2, "#2a3246"); rqHero(ui, "me", u, 0.2, 0.165, 0.16, 0.18, { most: 12, dz: 0.012 });
    gt(ui, "hp", -0.28, 0.33, 0.046, "HP " + s.H + "  MP " + s.M, "#ffffff", "left"); gt(ui, "xp", -0.28, 0.27, 0.038, t("next level: ", "次のレベルまで ") + pfmt(Math.max(0, rqNeed(u.l) - u.x)), "#c3c8d2", "left");
    gt(ui, "cr", -0.28, 0.215, 0.038, t("critical ", "会心 ") + s.C + "%", "#c3c8d2", "left"); gt(ui, "pl", -0.28, 0.165, 0.038, t("points left ", "残りポイント ") + u.p, u.p ? "#ffd860" : "#c3c8d2", "left");
    [["ATK", "攻撃", s.A], ["DEF", "守り", s.D], ["MAG", "魔力", s.G], ["SPD", "速さ", s.S]].forEach(function (a, z) { y = 0.093 - z * 0.1; gq(ui, "sb" + z, u.p ? -0.075 : 0, y, u.p ? 0.43 : 0.58, 0.09, RQ_BACK); gt(ui, "sn" + z, -0.265, y, 0.052, rqW(ui, a) + "   " + a[2], "#ffffff", "left"); if (u.p) gb(ui, "sp" + z, 0.218, y, 0.138, 0.09, RQ_GOOD, "+2", "add:" + z); });
    if (u.p) gb(ui, "ap", 0, -0.305, 0.575, 0.08, RQ_PLUM, t("SHARE THEM FOR ME", "おまかせで振り分け"), "adds");
    if (!u.k) { c = u.l >= RQ_JOB; gb(ui, "jb", 0, -0.4, 0.575, 0.09, c && !G.run ? "#b07a00" : RQ_DARK, rqW(ui, C.j) + (c ? t(" 3000G (in the town)", "になる 3000G") : " Lv " + RQ_JOB), "job", 0.046); }
  } else if (V.tab === 1) for (i = 0; i < 3; i++) {
    it = u.e[i]; y = 0.25 - i * 0.24; gq(ui, "b" + i, 0, y, 0.58, 0.225, RQ_BACK); c = it ? tagIcon(rqLook(it)) + " " + rqItemName(ui, it) : t(["Weapon", "Armor", "Ring"][i], ["武器", "鎧", "指輪"][i]) + ": -";
    gt(ui, "n" + i, -0.27, y + 0.075, gFit(c, 0.54, 0.05), c, it ? RQ_RARE[it[2]] : "#8a8f99", "left");
    if (it) gt(ui, "i" + i, -0.27, y + 0.018, gFit(rqItemInfo(ui, it), 0.54, 0.038), rqItemInfo(ui, it), "#c3c8d2", "left");
    gb(ui, "c" + i, -0.19, y - 0.062, 0.18, 0.076, RQ_BLUE, t("CHANGE", "変更"), "ch:" + i);
    if (it && !G.run) { c = rqUp(G, it); if (it[4] < 10) gb(ui, "u" + i, 0.095, y - 0.062, 0.37, 0.076, G.g >= c[0] && G.o >= c[1] ? RQ_BROWN : RQ_DARK, t("UPGRADE ", "強化 ") + pfmt(c[0]) + "G " + t("ore ", "石") + c[1], "up:" + i); }
  } else C.s.concat([[0].concat(C.z.slice(0, 2), 0, C.z.slice(2))]).forEach(function (k, z) {
    var lim = z === C.s.length, has = lim || rqCan(u, k), y = 0.328 - z * 0.071, d = lim ? tagIcon("fa-solid fa-star") + " " + t("Limit: ", "必殺技: ") + t(k[1], k[2]) : (k[6] ? tagIcon(RQ_FLASH[k[6]][0]) : "") + t(k[1], k[2]) + (has ? "  " + (/[AH]/.test(k[4]) || k[4] === "b" && k[7] !== "t" ? t("all ", "全体 ") : "") + "MP " + k[3] : "  Lv " + k[0] + (k[0] > 39 && !u.k ? " " + rqW(ui, C.j) : ""));
    gq(ui, "b" + z, 0, y, 0.58, 0.066, lim ? "#3a2c08" : RQ_BACK); gt(ui, "n" + z, -0.27, y, gFit(d, 0.54, 0.042), d, lim ? "#ffd860" : has ? "#ffffff" : "#767b86", "left");
  });
  if (V.note) rqLine(ui, "nt", -0.472, 0.036, V.note, "#ffd860");
  rqBack(ui);
}
function rqBagList(G, V) { var L = []; G.bag.forEach(function (it, i) { if (!V.pick || rqFits(rqAll(G)[V.who], it, V.pick - 1)) L.push(i); }); return L.sort(function (a, b) { return rqWorth(G.bag[b]) - rqWorth(G.bag[a]); }); }
function rqBagView(ui, G, V) {
  var t = ui.t, L = rqBagList(G, V), pages = Math.max(1, Math.ceil(L.length / 4)), i, it, y, k, nm, w, old = V.pick ? rqAll(G)[V.who].e[V.pick - 1] : 0, full = V.pick || G.run;
  V.page = Math.min(V.page || 0, pages - 1);
  rqTop(ui, V.pick ? t("Choose one", "どれにする?") : t("Bag ", "持ち物 ") + G.bag.length + "/" + RQ_BAG, rqMoney(ui, G));
  for (i = 0; i < 4 && (it = G.bag[L[V.page * 4 + i]]); i++) {
    y = 0.4 - i * 0.135; w = full ? 0.58 : 0.42; nm = tagIcon(rqLook(it)) + " " + rqItemName(ui, it); gq(ui, "b" + i, full ? 0 : -0.08, y, w, 0.124, RQ_BACK, 0, V.pick ? "w:" + L[V.page * 4 + i] : null, "[" + rqItemName(ui, it) + "]");
    gt(ui, "n" + i, -0.275, y + 0.028, gFit(nm, V.pick ? 0.42 : w - 0.03, 0.046), nm, RQ_RARE[it[2]], "left"); gt(ui, "i" + i, -0.275, y - 0.03, gFit(rqItemInfo(ui, it), V.pick ? 0.42 : w - 0.03, 0.036), rqItemInfo(ui, it), "#c3c8d2", "left");
    if (V.pick) { k = Math.round((rqWorth(it) / Math.max(1, rqWorth(old)) - 1) * 100); gt(ui, "s" + i, 0.275, y, 0.044, k > 0 ? t("better", "強い") : k < 0 ? t("weaker", "弱い") : "=", k > 0 ? "#7be495" : "#ff8a80", "right"); }
    else if (!G.run) gb(ui, "s" + i, 0.213, y, 0.15, 0.124, RQ_BROWN, t("SELL ", "売る ") + rqPrice(it), "sell:" + L[V.page * 4 + i], 0.04);
  }
  if (!L.length) rqLine(ui, "no", 0.2, 0.046, t("Nothing here yet", "まだ何もありません"), "#8a8f99");
  if (pages > 1) gb(ui, "pg", 0, -0.12, 0.575, 0.075, RQ_DARK, t("NEXT ", "次へ ") + (V.page + 1) + "/" + pages, "page");
  if (!V.pick) {
    if (G.run) rqMenu(ui, [0, 1, 2, 4, 3].map(function (z) { return ["use:" + z, G.it[z] ? RQ_BROWN : RQ_DARK, tagIcon(RQ_ITEMS[z][3]) + t(RQ_ITEMS[z][1], RQ_ITEMS[z][2]) + " x" + G.it[z]]; }), -0.21, 0.085, 0.078, 0.04);
    else if (L.length) gb(ui, "all", 0, -0.24, 0.575, 0.095, "#a02a34", t("SELL ALL WORSE THAN WORN", "今の装備より弱い物を全部売る"), "sellall");
  }
  if (V.note) rqLine(ui, "nt", -0.455, 0.038, V.note, "#ffd860");
  rqBack(ui);
}
function rqShopView(ui, G, V) {
  var t = ui.t, i, y, q, c, nm, f = Math.max(1, G.run ? G.run.f : G.deep + 1);
  if (!V.offer) { V.offer = []; for (i = 0; i < 3; i++) { q = rqItem(G, f, i === 2 || G.tw[2] > gRnd(6)); if (i < 2) { q[0] = i; q[3] = i ? 0 : G.P[gRnd(G.P.length)].c; } V.offer.push(q); } }
  rqTop(ui, G.run ? t("Merchant", "旅の商人") : t("Shop", "店"), rqMoney(ui, G));
  rqMenu(ui, RQ_ITEMS.map(function (q, z) { return ["buy:" + z, G.g >= q[0] && G.it[z] < 9 ? RQ_BROWN : RQ_DARK, tagIcon(q[3]) + t(q[1], q[2]) + " " + q[0] + "G"]; }), 0.415, 0.09, 0.083, 0.04);
  rqLine(ui, "hv", 0.158, 0.036, t("You have: ", "持っている数: ") + G.it.map(function (n, z) { return tagIcon(RQ_ITEMS[z][3]) + n; }).join(" "), "#c3c8d2");
  for (i = 0; i < 3; i++) if ((q = V.offer[i])) {
    y = 0.062 - i * 0.145; c = rqPrice(q) * 4; nm = tagIcon(rqLook(q)) + " " + rqItemName(ui, q);
    gq(ui, "g" + i, 0, y, 0.58, 0.134, RQ_BACK, 0, "gear:" + i, "[" + t("BUY", "買う") + "] " + rqItemName(ui, q)); gt(ui, "gn" + i, -0.275, y + 0.03, gFit(nm, 0.37, 0.046), nm, RQ_RARE[q[2]], "left");
    gt(ui, "gi" + i, -0.275, y - 0.03, gFit(rqItemInfo(ui, q), 0.37, 0.036), rqItemInfo(ui, q), "#c3c8d2", "left"); gt(ui, "gp" + i, 0.275, y, gFit(pfmt(c) + "G", 0.17, 0.048), pfmt(c) + "G", G.g >= c ? "#ffd860" : "#8a8f99", "right");
  }
  rqLine(ui, "nt", -0.41, 0.038, V.note || t("New goods after every trip", "塔から帰るたびに品物が変わります"), V.note ? "#ffd860" : "#8a8f99");
  rqBack(ui);
}

// ---- Quests, town, relics, book, titles, arena, ranking -----------------------------------------------------------
function rqQuestText(ui, q) { return q.t === 3 ? ui.t("Defeat fierce monsters", "ヌシ(だいだいの印)を倒す") : q.t === 2 ? ui.t("Clear floor ", "") + q.k + ui.t("", "Fをクリアする") : q.t ? ui.t("Open chests", "宝箱を開ける") : ui.t("Defeat: ", "") + ui.t(RQ_FOES[q.k][0], RQ_FOES[q.k][1]) + ui.t("", "を倒す"); }
function rqQuestView(ui, G) {
  var t = ui.t;
  rqTop(ui, t("Quests", "依頼"), rqMoney(ui, G));
  G.q.forEach(function (q, i) {
    var y = 0.34 - i * 0.24, s = rqQuestText(ui, q), ok = q.c >= q.n;
    gq(ui, "b" + i, 0, y, 0.58, 0.222, ok ? "#173a24" : RQ_BACK); if (q.t) rqPic(ui, "m" + i, q.t === 1 ? "chest" : q.t === 2 ? "stairs" : "imp", q.t === 1 ? RQ_THING[0][1] : q.t === 2 ? RQ_THING[1][1] : "KcRcRbYnGc", -0.215, y - 0.015, 0.11, 0.115, { dz: 0.017, most: 6 }); else rqMob(ui, "m" + i, q.k, -0.215, y - 0.015, 0.11, 0.115, { dz: 0.017, most: 6 });
    gt(ui, "n" + i, -0.14, y + 0.07, gFit(s, 0.41, 0.046), s, "#ffffff", "left"); s = "+" + pfmt(q.g) + "G  " + t("ore +", "石 +") + q.o; gt(ui, "r" + i, -0.14, y + 0.012, 0.038, s, "#ffd860", "left"); gt(ui, "c" + i, 0.27, y + 0.012, 0.044, q.c + "/" + q.n, "#8fc4ff", "right");
    gb(ui, "k" + i, 0, y - 0.064, 0.54, 0.076, ok ? RQ_GOOD : RQ_DARK, ok ? t("TAKE THE REWARD", "ほうびを受け取る") : t("CHANGE THIS QUEST", "別の依頼にする"), "q:" + i);
  });
  rqBack(ui);
}
function rqBuildView(ui, G, V) {
  var t = ui.t;
  rqTop(ui, t("Build the town", "町づくり"), rqMoney(ui, G));
  RQ_TOWN.forEach(function (T, i) {
    var y = 0.37 - i * 0.195, l = G.tw[i], c = RQ_COST[l], s = T[0] && rqW(ui, T) + " Lv " + l, d = t(T[2], T[3]) + (l ? t(" each", " / Lvごと") : "");
    gq(ui, "b" + i, 0, y, 0.58, 0.185, RQ_BACK); rqPic(ui, "h" + i, "house", RQ_HOUSE[i], -0.205, y - 0.055, 0.14, 0.12, { dz: 0.012, most: 8 });
    gt(ui, "n" + i, -0.12, y + 0.062, 0.046, s, "#ffffff", "left"); gt(ui, "d" + i, -0.12, y + 0.014, gFit(d, 0.39, 0.036), d, "#c3c8d2", "left");
    gb(ui, "u" + i, 0.085, y - 0.047, 0.4, 0.076, c && G.g >= c[0] && G.o >= c[1] ? RQ_GOOD : RQ_DARK, c ? t("BUILD ", "建てる ") + pfmt(c[0]) + "G " + t("ore ", "石") + c[1] : t("FINISHED", "完成"), "tw:" + i, 0.042);
  });
  if (V.note) rqLine(ui, "nt", -0.44, 0.04, V.note, "#ffd860");
  rqBack(ui);
}
function rqSlots(G) { return 2 + (G.deep >= 20 ? 1 : 0) + (G.deep >= RQ_TOP ? 1 : 0); }
function rqRelicView(ui, G) {
  var t = ui.t;
  rqTop(ui, t("Relics", "秘宝"), t("in use ", "使用中 ") + G.eq.length + "/" + rqSlots(G));
  RQ_RELIC.forEach(function (R, i) {
    var y = 0.42 - i * 0.082, has = G.rel.indexOf(i) >= 0, on = rqRel(G, i), s = has ? tagIcon(R[4]) + " " + rqW(ui, R) + ": " + t(R[2], R[3]) : "???  (" + (i * 4 + 4) + "F)";
    gb(ui, "r" + i, 0, y, 0.58, 0.075, on ? RQ_GOOD : has ? "#33405a" : RQ_BACK, s, has ? "rel:" + i : "z:", 0.042);
  });
  rqLine(ui, "nt", -0.43, 0.036, t("Every boss leaves one. Click = use it or not", "ボスが1つずつ持っています。クリックで使う・外す"), "#c3c8d2");
  rqBack(ui);
}
function rqBookView(ui, G, V) {
  var t = ui.t, n = RQ_FOES.length, k, K, c, has, A, s;
  V.page = ((V.page || 0) % n + n) % n; k = RQ_ORDER[V.page]; K = RQ_FOES[k]; c = G.bk[k] || 0; has = c > 0; A = RQ_AREA.filter(function (a) { return k >= a[5] && k < a[5] + 4 || k === a[6]; })[0];
  rqTop(ui, t("Monsters ", "図鑑 ") + (V.page + 1) + "/" + n, rqKinds(G) + t(" found", " 種類"));
  if (ui.state.room > 160 && A && has) rqTiles(ui, "bg", 0, 0.28, 0.588, 0.36, 7, 4, function (a, b) { return b < 3 ? rqWall(A, a, b, b === 2) : rqGround(A, a, b); }, -0.006); else gq(ui, "bg", 0, 0.28, 0.588, 0.36, has && A ? A[3] : "#56627a", -0.006);
  rqPic(ui, "m", K[2], has ? K[3] : "Kn", 0, 0.13, 0.5, 0.31, { most: 26 });
  s = has ? t(K[0], K[1]) : "? ? ?"; rqLine(ui, "n", 0.055, 0.066, s, rqIsBoss(k) ? "#ffcf3a" : "#ffffff");
  rqLine(ui, "a", -0.01, 0.04, A ? rqW(ui, A[0]) + (rqIsBoss(k) ? t(" - boss", " のボス") : "") : t("Anywhere, very rare", "どこかにまれに出る"), "#c3c8d2");
  rqLine(ui, "b", -0.065, 0.042, has ? t("beaten: ", "倒した数: ") + c + "   " + t("weak: ", "弱点: ") + (c > 2 ? tagIcon(RQ_FLASH[+K[8]][0]) + rqW(ui, RQ_EL[+K[8]]) : t("beat 3", "3回倒すとわかる")) : t("Not beaten yet", "まだ倒していません"), "#ffd860");
  if (has) rqLine(ui, "s", -0.12, 0.038, [["HP", "HP"], ["ATK", "攻撃"], ["DEF", "守り"], ["SPD", "速さ"]].map(function (a, i) { return rqW(ui, a) + " " + Math.round(+K[4 + i] * 100); }).join("  "), "#dbe5ec");
  rqMenu(ui, [["prev", RQ_BLUE, t("BEFORE", "前へ")], ["next", RQ_BLUE, t("NEXT", "次へ")]], -0.23, 0, 0.11, 0.056);
  rqLine(ui, "z", -0.35, 0.036, t("+1% damage for every 5 kinds: now +", "5種類ごとに与えるダメージ +1%  今 +") + Math.floor(rqKinds(G) / 5) + "%", "#7be495");
  rqBack(ui);
}
var RQ_ORDER = [];                                              // area by area, the boss last
RQ_AREA.slice(0, 10).forEach(function (a) { RQ_ORDER.push(a[5], a[5] + 1, a[5] + 2, a[5] + 3, a[6]); }); RQ_ORDER.push(RQ_GOLD, RQ_MIMIC);
function rqGoalView(ui, G) {
  var t = ui.t;
  rqTop(ui, t("Titles", "称号"), "");
  RQ_GOAL.forEach(function (q, i) {
    var y = 0.42 - i * 0.082, l = G.ti[q[0]] || 0, s = t(q[1], q[2]) + "  " + pfmt(G.st[q[0]] || 0) + (l < 3 ? " / " + pfmt(q[3 + l]) : "");
    gq(ui, "b" + i, 0, y, 0.58, 0.075, RQ_BACK); gq(ui, "m" + i, -0.255, y, 0.045, 0.045, l ? MEDALS[l - 1] : "#3a3a42", 0.006); gt(ui, "n" + i, -0.215, y, gFit(s, 0.48, 0.044), s, l > 2 ? "#ffcf3a" : "#ffffff", "left");
  });
  rqLine(ui, "nt", -0.43, 0.036, t("Bronze, silver, gold: gold and ore as a prize", "銅・銀・金になるたびに金と強化石がもらえます"), "#c3c8d2");
  rqBack(ui);
}
function rqArenaView(ui, G, V) {
  var t = ui.t, a = V.arena;
  rqTop(ui, t("Arena", "闘技場"), t("best: ", "最高 ") + G.ar);
  gq(ui, "bg", 0, 0.3, 0.588, 0.34, "#3a2418", -0.004); gq(ui, "fl", 0, 0.15, 0.588, 0.05, "#c9a45a", -0.002); gq(ui, "tp", 0, 0.45, 0.588, 0.03, "#8a2a34", 0);
  G.P.slice(0, 2).forEach(function (u, i) { rqHero(ui, "h" + i, u, -0.22 + i * 0.13, 0.15, 0.13, 0.16, { most: 9 }); }); rqMob(ui, "m", RQ_AREA[rqLand(1 + Math.floor((G.ar + 1) * 1.5))][6], 0.14, 0.15, 0.28, 0.27, { most: 16 });
  rqLine(ui, "a", 0.07, 0.052, a ? t("You won ", "") + a[0] + t(" rounds!", "回戦まで勝った!") + (a[1] ? t(" New record", " 新記録!") : "") : t("How many in a row?", "何人まで勝ちぬける?"), "#ffd860");
  rqLine(ui, "b", 0.005, 0.038, t("They get stronger, every 5th is a boss", "相手は強くなり、5回戦ごとにボスが来ます"), "#ffffff"); rqLine(ui, "c", -0.045, 0.038, t("XP and gold are yours, nothing is lost", "経験と金がもらえます。負けても何も失いません"), "#ffffff");
  gb(ui, "go", 0, -0.16, 0.575, 0.12, "#a02a34", t("FIGHT", "戦う"), "arstart", 0.066); gb(ui, "rk", 0, -0.29, 0.575, 0.09, "#23468c", t("RANKING", "ランキング"), "rank:1");
  rqBack(ui);
}
function rqRankView(ui, V) {
  var t = ui.t, L = gRank(V.rk ? "rpg2" : "rpg"), i, y;
  rqTop(ui, V.rk ? t("Arena rounds", "闘技場") : t("Highest floor", "いちばん高い階"), "");
  rqMenu(ui, [["rank:0", V.rk ? RQ_DARK : RQ_BLUE, t("TOWER", "塔")], ["rank:1", V.rk ? RQ_BLUE : RQ_DARK, t("ARENA", "闘技場")]], 0.41, 0, 0.085, 0.046);
  for (i = 0; i < 5; i++) { y = 0.29 - i * 0.12; gq(ui, "r" + i, 0, y, 0.58, 0.108, RQ_BACK); gq(ui, "k" + i, -0.245, y, 0.066, 0.066, i < 3 ? MEDALS[2 - i] : "#3a3a42", 0.006); gt(ui, "k" + i, -0.245, y, 0.046, i + 1, "#ffffff"); if (L[i]) { gt(ui, "w" + i, -0.19, y, 0.046, snsCut(L[i][1], 7), "#ffffff", "left"); gt(ui, "s" + i, 0.275, y, 0.05, L[i][2] + (V.rk ? "" : "F"), "#ffd860", "right"); } }
  rqBack(ui);
}
function rqLostView(ui, V) {
  var t = ui.t;
  gq(ui, "bg", 0, 0.31, 0.588, 0.36, "#1a1014", -0.004); rqPic(ui, "g", "ghost", "KcScGhKc", 0, 0.16, 0.3, 0.27); rqLine(ui, "a", 0.08, 0.07, t("ALL HAVE FALLEN", "全滅..."), "#ff8a80");
  rqLine(ui, "b", -0.01, 0.044, V.lost[0] + "F   -" + pfmt(V.lost[1]) + "G", "#ffffff"); rqLine(ui, "c", -0.08, 0.038, t("Upgrade your equipment, break shields!", "装備を強化して、弱点で盾をくずそう"), "#c3c8d2"); rqLine(ui, "d", -0.13, 0.038, t("DEFEND when a boss gathers power", "ボスが力をためたら「防御」"), "#c3c8d2");
  gb(ui, "ok", 0, -0.45, 0.575, 0.11, RQ_GOOD, t("TO THE TOWN", "町へ戻る"), "town", 0.06);
}
function rqNextView(ui, G, V) {
  var t = ui.t, r = G.run, R = RQ_RELIC[V.newRel], A = RQ_AREA[rqArea(r.f + 1)];
  if (ui.state.room > 60) rqTiles(ui, "bg", 0, 0.4, 0.588, 0.24, 7, 3, function (a, b) { return b < 2 ? rqWall(A, a, b, b) : rqGround(A, a, b); }, -0.006); else { gq(ui, "bg", 0, 0.4, 0.588, 0.24, A[3], -0.006); gq(ui, "fl", 0, 0.31, 0.588, 0.06, A[4], -0.004); }
  G.P.forEach(function (u, i) { rqHero(ui, "h" + i, u, (i - (G.P.length - 1) / 2) * 0.13, 0.3, 0.12, 0.14, { most: 6 }); });
  rqLine(ui, "a", 0.22, 0.07, t("Floor cleared!", "ボスを倒した!"), "#ffcf3a"); rqLine(ui, "b", 0.15, 0.044, rqAreaName(ui, r.f + 1) + t(" is open", " への道が開いた"), "#ffffff");
  if (R) { gq(ui, "rb", 0, 0.045, 0.58, 0.125, "#3a2c08"); rqLine(ui, "r1", 0.075, 0.046, t("Relic: ", "秘宝: ") + tagIcon(R[4]) + " " + rqW(ui, R), "#ffd860", 0.55); rqLine(ui, "r2", 0.02, 0.038, t(R[2], R[3]), "#ffffff", 0.55); }
  gb(ui, "up", 0, -0.12, 0.575, 0.13, RQ_GOOD, t("GO ON", "先へ進む"), "down", 0.062); gb(ui, "tw", 0, -0.28, 0.575, 0.13, RQ_BLUE, t("BACK TO THE TOWN", "町へ戻る"), "town", 0.062);
}
function rqMusic(pid, song) {                                    // null = what was there before
  var V = rqV(pid);
  if (V.song === song || !V.song && !song) return;
  psafe(function () { if (!V.song) V.was = api.getClientOption(pid, "music"); api.setClientOption(pid, "music", song || V.was || null); }, null);
  V.song = song;
}
var RQ_VIEWS = { town: rqTownView, opt: rqOptView, go: rqGoView, field: rqFieldView, fight: rqFightView, won: rqWonView, tale: rqTaleView, party: rqPartyView, member: rqMemberView, bag: rqBagView, shop: rqShopView, quests: rqQuestView, build: rqBuildView, relics: rqRelicView, book: rqBookView, goals: rqGoalView, arena: rqArenaView, next: rqNextView };
function rqDraw(ui, now) {
  var pid = ui.pid, st = ui.state, G = rqG(pid), V = rqV(pid), v = V.view, r = G && G.run, t = ui.t;
  st.N = st.N || {}; st.dirty = false; st.room = rqRoom(pid); st.late = [];
  if (gFew(pid)) { gBegin(st); rqLine(ui, "f1", 0.1, 0.05, t("Too many phones are open", "開いているスマホが多すぎます"), "#ffd860"); rqLine(ui, "f2", 0.03, 0.04, t("Open it again in a moment", "少し待ってから開き直してください"), "#ffffff"); gFlush(ui); st.drawn = now; return; }
  if (v === "field" && r && V.path && now >= V.walk) { V.walk = now + 150; rqStep(ui, G, V, V.path.shift()); if (V.path && !V.path.length) V.path = null; }
  if (v === "fight") rqBattle(ui, G, V, now);
  if (v === "won" && V.auto && now - V.wonAt > 1500) rqOn(ui, G, V);
  if (!PHONES[pid]) return;
  v = V.view; r = G && G.run; gBegin(st);
  if (G) rqMusic(pid, !G.mus || !PD(pid).sound || v === "title" ? null : r ? V.B && V.B.boss ? "Epic1" : RQ_AREA[rqArea(r.f)][7] : "TownTheme");
  if (v === "gfx") rqGfxView(ui); else if (v === "event") rqEventView(ui, V); else if (v === "rank") rqRankView(ui, V); else if (v === "lost") rqLostView(ui, V);
  else if (G && RQ_VIEWS[v]) RQ_VIEWS[v](ui, G, V, now); else rqTitle(ui, G, V);
  rqLate(ui); gFlush(ui); st.drawn = now;
}
function rqOn(ui, G, V) { if (G.run && G.run.ar) { V.auto ? (rqArena(ui, G, G.run.ar), V.B.auto = true) : rqArena(ui, G, G.run.ar); } else V.view = "field"; }      // after a battle

registerApp({
  id: "rpg", name: "Abyss Quest", jp: "アビスクエスト", word: "QUEST", wordJp: "クエスト", iconColor: "#4a2a78",
  icon: [0, 0, 0.1, 0.6, "#e8ecf2"],
  defaultInstalled: false, price: 0, realText: true, fast: true,
  description: "A long RPG: 6 heroes, 40 floors, 10 bosses.", descJp: "本格RPG。6人の仲間、40階の塔、10体のボス。",
  render: function (pid, ui) {
    ui.state.N = {};
    var G = rqG(pid), V = rqV(pid);
    if (G && G.run && !V.map) V.map = rqMap(G.run.f, G.run.s);
    if (V.B) V.B.t = Math.max(V.B.t, Date.now() + 600);
    psafe(function () { rqDraw(ui, Date.now()); }, null);
    ui.hud([ui.t("Abyss Quest", "アビスクエスト"), ui.t("It is saved by itself.", "自動でセーブされます。")]);
  },
  onFrame: function (pid, ui, now) {
    var st = ui.state, V = rqV(pid), v = V.view;
    if (!st.N || !(st.dirty || V.path && now >= V.walk || now - st.drawn >= (v === "fight" ? 100 : v === "field" || v === "won" ? 400 : 1000))) return;
    rqDraw(ui, now);
  },
  onLeave: function (ph) { var V = rqV(ph.pid); V.path = null; rqSave(ph.pid); rqMusic(ph.pid, null); },
  onClick: function (pid, btn, ui) {
    var G = rqG(pid), V = rqV(pid), B = V.B, r = G && G.run, st = ui.state, p = btn.split(":"), n = Number(p[1]), t = ui.t, home = r ? "field" : "town", h, i, u, k, c, A;
    st.dirty = true; k = p[0]; V.note = "";
    if (k === "gfx") { rqGfxSet(pid, p[1]); V.view = V.after || "title"; return false; }
    if (V.view === "title") {
      if (k === "cont") V.view = home; else if (k === "rank") V.view = k;
      else if (k === "new") { if (G && !V.sure) { V.sure = true; return false; } V.sure = false; V.B = V.map = V.offer = null; G = rqNew(pid); rqEnter(ui, G, 1); rqTale(ui, G, "start", "field"); }
      if (V.view !== "title" && k !== "rank" && !rqGfx(pid) && !LETTERS_REFUSED) { V.after = V.view; V.view = "gfx"; }
      return false;
    }
    if (V.view === "rank" && k === "back" && !G) { V.view = "title"; return false; }
    if (k === "rank") { V.view = k; V.rk = n || 0; return false; }
    if (!G) { V.view = "title"; return false; }
    A = rqAll(G);
    if (k === "back") { V.view = V.view === "member" ? "party" : V.view === "bag" && V.pick ? "member" : home; V.pick = 0; V.form = 0; V.arena = null; }
    else if (k === "ok") { V.auto = false; if (V.view === "tale") V.view = V.next; else rqOn(ui, G, V); }
    else if (k === "town") { if (r) rqTown(ui, G); else V.view = "town"; }
    else if (k === "down") rqEnter(ui, G, r.f + 1);
    else if (k === "arstart") rqArena(ui, G, 1);
    else if (k === "arend") rqArenaEnd(ui, G, V);
    else if (V.view === "event") rqAnswer(ui, G, V, k === "yes");
    else if (V.view === "fight") rqFightClick(ui, G, V, B, k, n, btn);
    else if (V.view === "field" && (btn === "z:map" || k === "d")) {
      if (k === "d") { h = SN_DIR[p[1]]; V.path = []; for (i = 1; V.map.w[(r.y + h[1] * i) * RQ_W + r.x + h[0] * i]; i++) V.path.push(h); if (!V.path.length) V.path = null; }
      else if ((h = gLook(pid))) V.path = rqPath(V, r, V.map.ox + Math.round((h[0] - RQ_X) / RQ_C), V.map.oy + Math.round((RQ_Y - h[1]) / RQ_C));
      V.walk = 0;
    }
    else if (k === "gfxview") { V.view = "gfx"; V.after = "opt"; }
    else if (k === "hard") { if (G.deep >= n * 20) { G.df = n; rqSave(pid); } }
    else if (k === "form") { V.form = V.form ? 0 : 1; rqSave(pid); }
    else if (k === "swap") {
      if (n >= G.P.length) { if (G.P.length < 4) G.P.push(G.R.splice(n - G.P.length, 1)[0]); else V.note = t("4 can fight. Click one who shall wait", "戦えるのは4人。先に待つ人をクリック"); }
      else if (n && G.P.length > 1) G.R.push(G.P.splice(n, 1)[0]); else V.note = t("The hero always fights", "勇者は外せません");
    }
    else if (k === "tw") { c = RQ_COST[G.tw[n]]; if (c && G.g >= c[0] && G.o >= c[1]) { G.g -= c[0]; G.o -= c[1]; G.tw[n]++; rqSync(G); rqRest(G); gSound(ui, "jobComplete", 0.5); V.offer = null; V.note = rqW(ui, RQ_TOWN[n]) + " Lv " + G.tw[n] + "!"; rqSave(pid); } else V.note = c ? t("Not enough gold or ore", "金か強化石が足りません") : t("Finished already", "もう完成しています"); }
    else if (k === "rel") { i = G.eq.indexOf(n); if (i >= 0) G.eq.splice(i, 1); else { if (G.eq.length >= rqSlots(G)) G.eq.shift(); G.eq.push(n); } gSound(ui, "magicAccent1", 0.3); rqSave(pid); }
    else if (k === "prev" || k === "next") V.page += k === "prev" ? -1 : 1;
    else if (k === "job") { u = A[V.who]; if (u.l >= RQ_JOB && !r) { if (G.g < 3000) V.note = t("Not enough gold", "金が足りません"); else { G.g -= 3000; u.k = 1; rqRest(G); gSound(ui, "levelup", 0.5); V.note = rqJob(ui, u) + "!"; rqSave(pid); } } else V.note = r ? t("Only in the town", "町でできます") : "Lv " + RQ_JOB; }
    else if (k === "f") { V.offer = null; rqEnter(ui, G, n); }
    else if (RQ_VIEWS[k]) { V.view = k; V.page = 0; V.pick = 0; }
    else if (k === "music") { G.mus = G.mus ? 0 : 1; rqSave(pid); }
    else if (k === "m") { V.view = "member"; V.who = n; V.tab = V.tab || 0; }
    else if (k === "tab") V.tab = n;
    else if (k === "page") V.page = V.view === "bag" ? ((V.page || 0) + 1) % Math.max(1, Math.ceil(rqBagList(G, V).length / 4)) : (V.page || 0) + 1;
    else if (k === "best") { n = rqBest(G); V.note = n ? n + t(" changes made", "か所を付けかえました") : t("You wear the best already", "もう一番強い装備です"); if (n) gSound(ui, "equip_leather1", 0.5); rqSave(pid); }
    else if (k === "cure") rqCureAll(ui, G, V);
    else if (k === "add") { u = A[V.who]; if (u.p > 0) { u.p--; u.a[n]++; gSound(ui, "exp_collect", 0.3); rqSave(pid); } }
    else if (k === "adds") { rqShare(A[V.who]); rqSave(pid); }
    else if (k === "ch") { V.view = "bag"; V.pick = n + 1; V.page = 0; }
    else if (k === "w") { if (G.bag[n]) { rqWear(G, A[V.who], V.pick - 1, n); gSound(ui, "equip_leather1", 0.5); rqSave(pid); } V.pick = 0; V.view = "member"; }
    else if (k === "up") {
      i = A[V.who].e[n]; c = rqUp(G, i);
      if (i[4] < 10 && G.g >= c[0] && G.o >= c[1]) { G.g -= c[0]; G.o -= c[1]; i[4]++; gSound(ui, "rpgMetalPot1", 0.4); V.note = rqItemName(ui, i) + "!"; rqSave(pid); } else V.note = t("Not enough gold or ore", "金か強化石が足りません");
    }
    else if (k === "sell") { if (G.bag[n] && !r) { G.g += rqPrice(G.bag[n]); G.bag.splice(n, 1); gSound(ui, "coinsDrop", 0.4); rqSave(pid); } }
    else if (k === "sellall") {
      c = G.g;
      G.bag = G.bag.filter(function (it) { var keep = it[2] > 3 || !A.every(function (q) { return it[0] === 0 && it[3] !== q.c || rqWorth(q.e[it[0]]) >= rqWorth(it); }) || it[0] === 0 && !A.some(function (q) { return q.c === it[3]; }); if (!keep) G.g += rqPrice(it); return keep; });
      V.note = "+" + pfmt(G.g - c) + "G"; gSound(ui, "coinsDrop", 0.4); rqSave(pid);
    }
    else if (k === "buy") { c = RQ_ITEMS[n][0]; if (G.g >= c && G.it[n] < 9) { G.g -= c; G.it[n]++; gSound(ui, "tillPurchase", 0.4); rqSave(pid); } else V.note = G.it[n] < 9 ? t("Not enough gold", "金が足りません") : t("9 is the most", "9個までです"); }
    else if (k === "gear") { i = V.offer && V.offer[n]; c = i && rqPrice(i) * 4; if (i && G.g >= c && G.bag.length < RQ_BAG) { G.g -= c; G.bag.push(i); V.offer[n] = null; V.note = t("Bought. Wear it in PARTY", "買いました。「仲間」で付けられます"); gSound(ui, "tillPurchase", 0.4); rqSave(pid); } else if (i) V.note = G.g < c ? t("Not enough gold", "金が足りません") : t("The bag is full", "持ち物がいっぱいです"); }
    else if (k === "use") rqUseClick(ui, G, V, n);
    else if (k === "q") { u = G.q[n]; if (u.c >= u.n) { G.g += u.g; G.o += u.o; gSound(ui, "jobComplete", 0.5); } G.q.splice(n, 1); G.q.splice(n, 0, rqQuest(G)); rqSave(pid); }
    return false;
  }
});
function rqShare(u) { var W = [[0, 0, 1, 3], [2, 1, 2, 1], [2, 2, 3, 2], [0, 3, 0, 1], [0, 0, 1, 0], [2, 2, 1, 3]][u.c]; while (u.p > 0) { u.a[W[u.p % 4]]++; u.p--; } }
function rqUseClick(ui, G, V, n) {                               // an item on the way: for the one who needs it most
  var j = -1, low = 1, t = ui.t;
  if (!G.run || !G.it[n]) { V.note = t("You have none", "持っていません"); return; }
  if (n === 3) { G.it[3]--; gSound(ui, "warperPhase1", 0.4); rqTown(ui, G); return; }
  G.P.forEach(function (u, i) { var s = rqStat(u), k = n === 2 ? u.h > 0 ? 1 : 0 : n === 1 ? u.m / s.M : n === 4 ? (u.h / s.H + u.m / s.M) / 2 : u.h > 0 ? u.h / s.H : 1; if (k < low) { low = k; j = i; } });
  if (j < 0) { V.note = t("Nobody needs it now", "今は必要ありません"); return; }
  G.it[n]--; rqUse(G, null, n, j); gSound(ui, "drink", 0.4); V.note = rqName(ui, G.P[j]) + "  HP " + G.P[j].h + "  MP " + G.P[j].m; rqSave(ui.pid);
}
function rqCureAll(ui, G, V) {                                   // whoever knows a healing skill heals until all are well or the MP are gone
  var n = 0, used = 0;
  G.P.forEach(function (u) {
    var k = RQ_CLASS[u.c].s.filter(function (q) { return /h/i.test(q[4]) && rqCan(u, q); })[0], s = rqStat(u);
    while (k && u.h > 0 && u.m >= k[3] && n++ < 90) {
      var j = -1, low = 0.95; G.P.forEach(function (q, i) { var z = q.h / rqStat(q).H; if (q.h > 0 && z < low) { low = z; j = i; } });
      if (j < 0) break;
      u.m -= k[3]; used += k[3]; if (k[4] === "h") rqCure(G, null, j, s.G * k[5] + 12); else G.P.forEach(function (q, i) { rqCure(G, null, i, s.G * k[5] + 10); });
    }
  });
  V.note = used ? ui.t("Used MP: ", "使ったMP: ") + used : ui.t("No need, or no MP", "必要ないか、MPが足りません");
  if (used) { gSound(ui, "magicAccent1", 0.4); rqSave(ui.pid); }
}
function rqFightClick(ui, G, V, B, k, n, btn) {
  var i = B.cur, u = G.P[i], s;
  if (k === "auto") { B.auto = !B.auto; B.need = null; B.mode = ""; return; }
  if (btn.indexOf("z:e") === 0) { n = Number(btn.slice(3)); if (B.E[n] && B.E[n].h > 0) B.tg = n; return; }
  if (i < 0 || B.auto || !u) return;
  if (k === "menu") { B.need = null; B.mode = ""; }
  else if (k === "atk" || k === "run") rqAct(ui, G, B, i, [k], B.tg);
  else if (k === "def") rqAct(ui, G, B, i, ["df"], 0);
  else if (k === "lim") { if (u.lm >= 100) rqAct(ui, G, B, i, ["sk", -1], B.tg); }
  else if (k === "skm") { B.mode = "sk"; B.pg = 0; } else if (k === "skpg") B.pg++; else if (k === "itm") B.mode = "it";
  else if (k === "s") {
    s = RQ_CLASS[u.c].s[n];
    if (u.m < s[3]) { gSound(ui, "bass", 0.3); B.msg = ui.t("Not enough MP", "MPが足りない"); }
    else if (s[4] === "h" || s[4] === "r") B.need = ["sk", n, s[4] === "r" ? rqIsDead : rqIsUp]; else rqAct(ui, G, B, i, ["sk", n], B.tg);
  }
  else if (k === "i") { if (G.it[n] > 0) { if (n === 5) rqAct(ui, G, B, i, ["it", 5], 0); else B.need = ["it", n, n === 2 ? rqIsDead : n === 4 ? rqIsAny : rqIsUp]; } }
  else if (k === "u" && B.need && G.P[n] && B.need[2](G.P[n])) { s = B.need; B.need = null; rqAct(ui, G, B, i, [s[0], s[1]], n); }
}
function rqIsDead(u) { return u.h <= 0; }
function rqIsUp(u) { return u.h > 0; }
function rqIsAny() { return true; }
