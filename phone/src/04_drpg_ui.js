// ============================================================================
// 04_drpg_ui.js  -  ABYSS QUEST: screens and buttons (rules in 04_drpg.js, drawing tools gq gt gb gz in 04_dgames.js)
// ============================================================================
var RQ_C = 0.053, RQ_X = -0.265, RQ_Y = 0.445, RQ_N = 11;         // the map on the screen: 11 x 11 cells
function rqSprite(ui, key, art, C, x, y, s, most) {              // C = [main, second, third]
  var A = RQ_ART[art], n = Math.min(most || 99, A.length / 5), i, a;
  for (i = 0; i < n; i++) { a = i * 5; gq(ui, key + i, x + A[a] * s / 100, y + A[a + 1] * s / 100, A[a + 2] * s / 100, A[a + 3] * s / 100, [C[0], C[1], "#ffffff", "#101014", C[2] || C[1]][A[a + 4]], 0.004 + i * 0.0015); }
}
function rqBar(ui, key, x, y, w, k, color, h, bare) {                  // a bar in 20 steps: fewer changes on the screen
  k = Math.ceil(Math.max(0, Math.min(1, k)) * 20) / 20;
  if (!bare) gq(ui, key + "b", x, y, w, h || 0.014, "#33343a", 0.004);
  if (k > 0) gq(ui, key, x - w / 2 + w * k / 2, y, w * k, h || 0.014, color === "hp" ? k > 0.5 ? "#4fce5e" : k > 0.25 ? "#f0b030" : "#ff5a50" : color, bare ? 0.018 : 0.008);
}
function rqLine(ui, key, y, size, text, color, w) { gt(ui, key, 0, y, gFit(text, w || 0.58, size), text, color); }
function rqBack(ui) { gb(ui, "back", 0, -0.525, 0.4, 0.07, "#2c2c31", ui.t("BACK", "戻る"), "back"); }

function rqTower(ui, x, y, s) {                                  // the picture of the title and the town
  gq(ui, "sky", 0, y, 0.588, s * 1.05, "#1a1230", -0.004); gq(ui, "sun", x + 0.17, y + s * 0.3, s * 0.2, s * 0.2, "#d85a3a", 0);
  gq(ui, "t1", x, y - s * 0.12, s * 0.34, s * 0.8, "#3a2f55", 0.002); gq(ui, "t2", x, y + s * 0.32, s * 0.46, s * 0.09, "#4d4070", 0.004);
  gq(ui, "t3", x - s * 0.17, y + s * 0.4, s * 0.1, s * 0.09, "#4d4070", 0.004); gq(ui, "t4", x + s * 0.17, y + s * 0.4, s * 0.1, s * 0.09, "#4d4070", 0.004);
  gq(ui, "t5", x, y + s * 0.14, s * 0.08, s * 0.13, "#ffcf3a", 0.006); gq(ui, "t6", x, y - s * 0.4, s * 0.15, s * 0.22, "#120c20", 0.006); gq(ui, "gr", 0, y - s * 0.49, 0.588, s * 0.07, "#24402c", 0.008);
}
function rqTitle(ui, G, V) {
  var t = ui.t;
  rqTower(ui, 0, 0.27, 0.42);
  gt(ui, "n", 0, 0.0, gFit(t("ABYSS QUEST", "アビスクエスト"), 0.56, 0.09), t("ABYSS QUEST", "アビスクエスト"), "#ffcf3a");
  rqLine(ui, "s", -0.07, 0.042, G ? "Lv " + G.P[0].l + "   " + t("cleared ", "クリア ") + G.deep + "F   " + pfmt(G.g) + "G" : t("A tower. 4 friends. 20 floors ... and more", "塔を登り、魔王から太陽を取りもどせ"), "#c3c8d2");
  gb(ui, "go", 0, -0.18, 0.575, 0.12, "#1f8a46", G ? t("CONTINUE", "つづきから") : t("START", "はじめる"), G ? "cont" : "new", 0.066);
  gb(ui, "rk", 0, -0.31, 0.575, 0.085, "#23468c", t("RANKING", "ランキング"), "rank");
  if (G) gb(ui, "nw", 0, -0.42, 0.575, 0.085, V.sure ? "#a02a34" : "#2c2c31", V.sure ? t("ERASE IT AND START AGAIN?", "本当に消して最初から?") : t("NEW GAME", "最初から"), "new");
  rqLine(ui, "f", -0.505, 0.034, t("It is saved by itself", "自動でセーブされます"), "#8a8f99");
}
function rqTownView(ui, G) {
  var t = ui.t, q = G.q.filter(function (a) { return a.c >= a.n; }).length;
  gHead(ui, t("Town", "はじまりの町"), pfmt(G.g) + "G");
  rqTower(ui, 0.02, 0.32, 0.3);
  gb(ui, "go", 0, 0.085, 0.575, 0.12, "#1f8a46", t("TO THE TOWER", "塔へ出発"), "go", 0.062);
  gb(ui, "pt", 0, -0.035, 0.575, 0.095, "#2456b8", t("PARTY AND EQUIPMENT", "仲間と装備"), "party");
  gb(ui, "sh", -0.148, -0.145, 0.28, 0.095, "#7a4a10", t("SHOP", "店"), "shop"); gb(ui, "bg", 0.148, -0.145, 0.28, 0.095, "#5b3a78", t("BAG ", "持ち物 ") + G.bag.length, "bag");
  gb(ui, "qu", -0.148, -0.255, 0.28, 0.095, q ? "#1f7a3e" : "#6a4a18", t("QUESTS", "依頼") + (q ? " (" + q + ")" : ""), "quests"); gb(ui, "rk", 0.148, -0.255, 0.28, 0.095, "#23468c", t("RANKING", "ランキング"), "rank");
  gb(ui, "mu", 0, -0.36, 0.575, 0.08, "#2c2c31", t("MUSIC: ", "音楽: ") + (G.mus ? t("ON", "オン") : t("OFF", "オフ")), "music");
  rqLine(ui, "in", -0.445, 0.038, t("The inn healed everybody", "宿屋で全員が元気になった"), "#7be495");
  rqLine(ui, "or", -0.5, 0.038, t("Ore ", "強化石 ") + G.o + "   " + t("cleared ", "クリア ") + G.deep + "F", "#c3c8d2");
}
function rqGoView(ui, G) {
  var t = ui.t, top = G.deep >> 2, i, f, n = 0;
  gHead(ui, t("Where to?", "どこから登る?"), "");
  for (i = top; i >= 0 && n < 6; i--, n++) { f = i * 4 + 1; gb(ui, "f" + n, 0, 0.39 - n * 0.12, 0.575, 0.105, i === top ? "#1f8a46" : "#2c2c31", rqAreaName(ui, f), "f:" + f); }
  if (n < 5) { rqLine(ui, "l1", -0.36, 0.038, t("Each area opens when its boss falls", "ボスを倒すと次の地域から始められます"), "#c3c8d2"); }
  rqLine(ui, "l2", -0.42, 0.038, t("If all fall, half of the gold is lost", "全滅すると持っている金が半分になります"), "#ffb35a");
  rqBack(ui);
}
function rqFieldView(ui, G, V, now) {
  var r = G.run, A = RQ_AREA[rqArea(r.f)], N = RQ_N, m = V.map, ox = Math.max(0, Math.min(RQ_W - N, r.x - 5)), oy = Math.max(0, Math.min(RQ_W - N, r.y - 5)), used = {}, x, y, w, h, i, k, q, ok, t = ui.t, n = 0;
  function X(a) { return RQ_X + (a - ox) * RQ_C; }
  function Y(b) { return RQ_Y - (b - oy) * RQ_C; }
  function inside(a) { return a[0] >= ox && a[0] < ox + N && a[1] >= oy && a[1] < oy + N; }
  gHead(ui, rqAreaName(ui, r.f), pfmt(G.g) + "G");
  gq(ui, "map0", 0, RQ_Y - 5 * RQ_C, 0.588, 0.588, A[2], -0.006);
  for (y = oy; y < oy + N; y++) for (x = ox; x < ox + N; x++) {    // the floor in as few boxes as possible
    if (used[y * RQ_W + x] || !m.w[y * RQ_W + x]) continue;
    for (w = 1; x + w < ox + N && m.w[y * RQ_W + x + w] && !used[y * RQ_W + x + w]; w++) { }
    for (h = 1, ok = true; ok && y + h < oy + N; h += ok ? 1 : 0) for (i = 0; i < w; i++) if (!m.w[(y + h) * RQ_W + x + i] || used[(y + h) * RQ_W + x + i]) ok = false;
    for (i = 0; i < w * h; i++) used[(y + Math.floor(i / w)) * RQ_W + x + i % w] = 1;
    if (n < 24) gq(ui, "w" + n++, X(x + (w - 1) / 2), Y(y + (h - 1) / 2), w * RQ_C, h * RQ_C, A[3], -0.003);
  }
  for (i = 0; i < m.O.length; i++) {
    q = m.O[i]; if (!inside(q) || r.op.indexOf(i) >= 0) continue; k = q[2];
    gq(ui, "o" + i, X(q[0]), Y(q[1]), 0.038, k === 1 ? 0.03 : 0.038, ["#a8692a", "#0c0c12", "#4ab0f0", "#c79bff", "#e05a8a"][k - 1], 0.001);
    if (k < 3) gq(ui, "O" + i, X(q[0]), Y(q[1]), k === 2 ? 0.02 : 0.014, k === 1 ? 0.012 : 0.02, ["#ffcf3a", "#ffffff"][k - 1], 0.004);
  }
  for (i = 0; i < r.M.length; i++) {
    q = r.M[i]; if (!inside(q)) continue; k = RQ_FOES[q[2]]; h = q[2] >= 20 && q[2] < 25 ? 0.062 : 0.04;
    gq(ui, "m" + i, X(q[0]), Y(q[1]), h, h, k[3], 0.006); gq(ui, "M" + i, X(q[0]), Y(q[1]) + 0.006, h * 0.6, 0.009, q[3] || h > 0.05 ? "#ff3030" : "#101014", 0.009);
  }
  gq(ui, "p1", X(r.x), Y(r.y) - 0.008, 0.032, 0.03, "#2a6ae0", 0.01); gq(ui, "p2", X(r.x), Y(r.y) + 0.014, 0.024, 0.02, "#ffd8b0", 0.012); gq(ui, "p3", X(r.x), Y(r.y) + 0.025, 0.028, 0.01, "#8a4a20", 0.014);
  gz(ui, 0, RQ_Y - 5 * RQ_C, 0.588, 0.588, "z:map");
  G.P.forEach(function (u, z) {                                   // the party: name HP MP, a bar under it
    var a = z % 2 ? 0.148 : -0.148, b = -0.165 - (z >> 1) * 0.066, s = rqStat(u), c = rqName(ui, u) + " " + u.h + "/" + s.H + "  MP" + u.m;
    gt(ui, "pn" + z, a, b, gFit(c, 0.28, 0.034), c, u.h > 0 ? "#ffffff" : "#ff8a80"); rqBar(ui, "pb" + z, a, b - 0.027, 0.27, u.h / s.H, "hp", 0.01);
  });
  [["left", "左", "LEFT"], ["up", "上", "UP"], ["down", "下", "DOWN"], ["right", "右", "RIGHT"]].forEach(function (a, z) { gb(ui, a[0], -0.219 + z * 0.146, -0.345, 0.138, 0.085, "#2c2c31", t(a[2], a[1]), "d:" + a[0]); });
  gb(ui, "pt", -0.148, -0.44, 0.28, 0.08, "#2456b8", t("PARTY", "仲間と装備"), "party"); gb(ui, "bg", 0.148, -0.44, 0.28, 0.08, "#5b3a78", t("BAG", "持ち物"), "bag");
  if (now < V.sayEnd) { gq(ui, "say", 0, -0.52, 0.58, 0.066, "#23262e"); rqLine(ui, "tip", -0.52, 0.046, V.say, V.sayC, 0.55); }
  else rqLine(ui, "tip", -0.52, 0.034, now % 12000 < 6000 ? t("Click a place on the map to walk there", "地図をクリックすると、そこまで歩きます") : t("brown chest, black stairs, blue spring, eyes: monster", "茶=宝箱 黒=階段 青=泉 目がある=魔物"), "#c3c8d2");
}
function rqPanel(ui, G, B, y0, btn) {                            // the party, 2 x 2: name, HP, MP
  G.P.forEach(function (u, i) {
    var x = i % 2 ? 0.148 : -0.148, y = y0 - (i >> 1) * 0.092, s = rqStat(u), S = B && B.S[i], nm = rqName(ui, u), on = B && (B.cur === i || B.need && B.need[2](u)), f = "", c = "#ffffff";
    gq(ui, "pp" + i, x, y, 0.284, 0.084, on ? "#1d4a2c" : u.h > 0 ? "#1f1f24" : "#3a1418", btn ? 0 : -0.002, btn ? btn + i : null, "[" + nm + "]");
    if (S) { if (S.poi > 0) { c = "#c79bff"; } else if (S.wk > 0) c = "#ffb35a"; if (S.df) f = ui.t(" DEF", " 防"); else if (S.a > 0) f = ui.t(" ATK+", " 攻+"); else if (S.d > 0) f = ui.t(" DEF+", " 守+"); }
    gt(ui, "pn" + i, x - 0.132, y + 0.02, 0.034, snsCut(nm, 5.6) + f, u.h > 0 ? c : "#ff8a80", "left");
    nm = "HP " + u.h + "/" + s.H + "  MP " + u.m; gt(ui, "ph" + i, x, y - 0.02, gFit(nm, 0.27, 0.034), nm, "#dbe5ec");
    rqBar(ui, "pb" + i, x + 0.087, y + 0.02, 0.09, u.h / s.H, "hp", 0.016, true);
  });
}
function rqFightView(ui, G, V, now) {                            // first words and buttons, then the monsters with as many parts as there is room for
  var st = ui.state, B = V.B, E = B.E, n = E.length, ph = PHONES[ui.pid], most, L = rqAlive(E).length, base = phoneBoxes(ph) - Object.keys(st.N).length;
  rqFightWords(ui, G, V, now);
  most = Math.floor((PHONE_CONFIG.HARD_MESHES - 5 - base - st.L.length) / Math.max(1, L));
  E.forEach(function (e, i) { var K = RQ_FOES[e.k]; if (e.h > 0) rqSprite(ui, "e" + i, K[2], e.brk ? ["#8a8f99", "#5a5f6c", "#c3c8d2"] : [K[3], K[4], K[5]], (i - (n - 1) / 2) * (n === 3 ? 0.195 : 0.28), (B.boss ? 0.33 : 0.31) + (e.brk ? -0.02 : Math.floor(now / 400 + i) % 2 * 0.006), B.boss ? 0.31 : n === 1 ? 0.24 : n === 2 ? 0.2 : 0.165, most); });
}
function rqFightWords(ui, G, V, now) {
  var B = V.B, E = B.E, n = E.length, t = ui.t, i, e, x, nm, K, u, L, k, A = RQ_AREA[rqArea(G.run.f)], tg;
  if (!E[B.tg] || E[B.tg].h <= 0) for (B.tg = 0; B.tg < n - 1 && E[B.tg].h <= 0; B.tg++) { }
  gq(ui, "bg", 0, 0.32, 0.588, 0.42, A[2], -0.006); gq(ui, "fl", 0, 0.17, 0.588, 0.12, A[3], -0.004);
  for (i = 0; i < n; i++) {
    e = E[i]; K = RQ_FOES[e.k]; x = (i - (n - 1) / 2) * (n === 3 ? 0.195 : 0.28); tg = B.cur >= 0 && B.tg === i && n > 1;
    if (e.h > 0) {
      rqBar(ui, "eh" + i, x, 0.175, n === 3 ? 0.17 : 0.24, e.h / e.H, "hp", 0.012);
      nm = rqFoeName(ui, e); gt(ui, "en" + i, x, 0.145, gFit(nm, n === 3 ? 0.18 : 0.27, 0.038), nm, tg ? "#ffcf3a" : "#ffffff");
      nm = (e.brk ? t("BROKEN", "くずれた") : t("Shield ", "盾") + e.br) + (e.seen ? t(" weak: ", " 弱点") + rqW(ui, RQ_EL[e.w]) : ""); gt(ui, "es" + i, x, 0.518, gFit(nm, n === 3 ? 0.185 : 0.27, 0.034), nm, e.brk ? "#ffb35a" : "#c3c8d2");
      if (tg) gq(ui, "tg", x, 0.485, 0.03, 0.02, "#ffcf3a", 0.012);
    }
    gz(ui, x, 0.32, n === 3 ? 0.19 : 0.28, 0.4, "z:e" + i);
  }
  B.fx = B.fx.filter(function (q) { return now < q.end; });
  B.fx.forEach(function (q, z) { var same = B.fx.slice(0, z).filter(function (o) { return o.e === q.e && o.i === q.i; }).length; gt(ui, "fx" + z, q.e ? (q.i - (n - 1) / 2) * (n === 3 ? 0.195 : 0.28) + same * 0.03 : (q.i % 2 ? 0.148 : -0.148), (q.e ? 0.35 + same * 0.05 : 0.0 - (q.i >> 1) * 0.092) + Math.max(0, 850 - (q.end - now)) * 0.00005, 0.056, q.s, q.c); });
  gq(ui, "mb", 0, 0.078, 0.588, 0.062, "#17181d", -0.002); rqLine(ui, "msg", 0.078, 0.042, B.need ? t("Who? Click a name", "だれに? 名前をクリック") : B.msg, "#ffffff", 0.56);
  rqPanel(ui, G, B, -0.005, "u:");
  if (B.cur < 0 || B.auto) { if (B.auto) gb(ui, "au", 0, -0.29, 0.575, 0.11, "#a02a34", t("STOP AUTO", "オートを止める"), "auto"); return; }
  u = G.P[B.cur];
  if (B.need) gb(ui, "bk", 0, -0.5, 0.575, 0.08, "#2c2c31", t("BACK", "戻る"), "menu");
  else if (B.mode === "sk") {
    L = RQ_CLASS[u.c].s; k = 0;
    for (i = 0; i < L.length; i++) if (L[i][0] <= u.l) { nm = t(L[i][1], L[i][2]) + " " + L[i][3]; gb(ui, "s" + i, k % 2 ? 0.148 : -0.148, -0.195 - (k >> 1) * 0.088, 0.284, 0.08, u.m >= L[i][3] ? ["#2456b8", "#a03a20", "#2a7aa0", "#8a6a10", "#7a7040", "#5b2a78"][L[i][6]] : "#2c2c31", nm, "s:" + i, 0.04); k++; }
    gb(ui, "bk", k % 2 ? 0.148 : 0, k % 2 ? -0.195 - (k >> 1) * 0.088 : -0.535, k % 2 ? 0.284 : 0.4, k % 2 ? 0.08 : 0.07, "#4a4a52", t("BACK", "戻る"), "menu", 0.04);
  } else if (B.mode === "it") {
    for (i = 0; i < 3; i++) gb(ui, "i" + i, 0, -0.2 - i * 0.095, 0.575, 0.086, G.it[i] ? "#7a4a10" : "#2c2c31", t(RQ_ITEMS[i][1], RQ_ITEMS[i][2]) + " x" + G.it[i], "i:" + i);
    gb(ui, "bk", 0, -0.5, 0.575, 0.08, "#4a4a52", t("BACK", "戻る"), "menu");
  } else [["atk", "ATTACK", "攻撃", "#a02a34"], ["skm", "SKILLS", "特技", "#2456b8"], ["itm", "ITEMS", "道具", "#7a4a10"], ["def", "DEFEND", "防御", "#1f7a3e"], ["run", "RUN", "逃げる", "#4a4a52"], ["auto", "AUTO", "オート", "#5b3a78"]].forEach(function (a, z) { gb(ui, a[0], (z % 2 ? 0.148 : -0.148), -0.215 - (z >> 1) * 0.118, 0.284, 0.108, a[3], t(a[1], a[2]), a[0], 0.054); });
}
function rqWonView(ui, G, V) {
  var L = V.won.slice(0, 9);
  rqLine(ui, "v", 0.42, 0.09, ui.t("VICTORY", "勝利!"), "#ffcf3a");
  L.forEach(function (q, i) { rqLine(ui, "l" + i, 0.3 - i * 0.068, 0.046, q[0], q[1]); });
  gb(ui, "ok", 0, -0.45, 0.575, 0.11, "#1f8a46", ui.t("OK", "進む"), "ok", 0.06);
}
function rqTaleView(ui, V) {
  var L = rqW(ui, RQ_TALE[V.tale])[0].split("|");
  L.forEach(function (q, i) { rqLine(ui, "l" + i, 0.4 - i * 0.075, 0.046, q, "#f4ecd8"); });
  gb(ui, "ok", 0, -0.45, 0.575, 0.11, "#1f8a46", ui.t("GO ON", "つづける"), "ok", 0.06);
}
function rqPartyView(ui, G, V) {
  var t = ui.t, i;
  gHead(ui, t("Party", "仲間"), pfmt(G.g) + "G " + t("ore ", "石") + G.o);
  G.P.forEach(function (u, z) {
    var y = 0.385 - z * 0.145, s = rqStat(u), C = RQ_CLASS[u.c], nm = rqName(ui, u), b = "m:" + z;
    gq(ui, "r" + z, 0, y, 0.58, 0.132, "#1f1f24", 0, b, "[" + nm + "]"); gq(ui, "c" + z, -0.265, y, 0.022, 0.1, C.col, 0.018);
    gt(ui, "n" + z, -0.24, y + 0.032, 0.046, nm, "#ffffff", "left"); gt(ui, "l" + z, 0.28, y + 0.032, 0.04, rqW(ui, C.n) + " Lv " + u.l, C.col, "right");
    gt(ui, "hp" + z, -0.24, y - 0.03, 0.036, "HP " + u.h + "/" + s.H + "  MP " + u.m, "#c3c8d2", "left"); if (u.p) gt(ui, "p" + z, 0.28, y - 0.03, 0.036, t("points ", "残り点 ") + u.p, "#ffd860", "right");
  });
  gb(ui, "best", 0, -0.225, 0.575, 0.095, "#1f8a46", t("BEST EQUIPMENT FOR ALL", "全員にさいきょう装備"), "best");
  if (G.run) { gb(ui, "cure", 0, -0.33, 0.575, 0.095, "#2456b8", t("HEAL EVERYBODY (MP)", "魔法でまとめて回復"), "cure"); }
  if (V.note) rqLine(ui, "nt", -0.43, 0.038, V.note, "#ffd860");
  rqBack(ui);
}
function rqMemberView(ui, G, V) {
  var t = ui.t, u = G.P[V.who], s = rqStat(u), C = RQ_CLASS[u.c], i, y, it, c;
  gHead(ui, rqName(ui, u), rqW(ui, C.n) + " Lv " + u.l, C.col);
  [["ST", "能力"], ["GEAR", "装備"], ["SKILLS", "特技"]].forEach(function (a, z) { gb(ui, "tb" + z, -0.195 + z * 0.195, 0.415, 0.185, 0.08, V.tab === z ? "#2456b8" : "#2c2c31", rqW(ui, a), "tab:" + z); });
  if (V.tab === 0) {
    gt(ui, "hp", -0.28, 0.32, 0.044, "HP " + s.H + "   MP " + s.M, "#ffffff", "left"); gt(ui, "xp", -0.28, 0.255, 0.038, t("next level: ", "次のレベルまで ") + pfmt(rqNeed(u.l) - u.x) + " XP", "#c3c8d2", "left");
    gt(ui, "cr", -0.28, 0.195, 0.038, t("critical ", "会心 ") + s.C + "%   " + t("points left ", "残りポイント ") + u.p, u.p ? "#ffd860" : "#c3c8d2", "left");
    [["ATK", "攻撃", s.A], ["DEF", "守り", s.D], ["MAG", "魔力", s.G], ["SPD", "速さ", s.S]].forEach(function (a, z) { y = 0.105 - z * 0.108; gq(ui, "sb" + z, u.p ? -0.075 : 0, y, u.p ? 0.43 : 0.58, 0.096, "#1f1f24"); gt(ui, "sn" + z, -0.265, y, 0.05, rqW(ui, a), "#ffffff", "left"); gt(ui, "sv" + z, 0.12, y, 0.05, a[2], "#ffd860", "right"); if (u.p) gb(ui, "sp" + z, 0.218, y, 0.138, 0.096, "#1f8a46", "+2", "add:" + z); });
    if (u.p) gb(ui, "ap", 0, -0.4, 0.575, 0.085, "#5b3a78", t("SHARE THEM FOR ME", "おまかせで振り分け"), "adds");
  } else if (V.tab === 1) for (i = 0; i < 3; i++) {
    it = u.e[i]; y = 0.25 - i * 0.24; gq(ui, "b" + i, 0, y, 0.58, 0.225, "#1f1f24");
    gt(ui, "n" + i, -0.27, y + 0.075, it ? gFit(rqItemName(ui, it), 0.54, 0.046) : 0.046, it ? rqItemName(ui, it) : t(["Weapon", "Armor", "Ring"][i], ["武器", "鎧", "指輪"][i]) + ": -", it ? RQ_RARE[it[2]] : "#8a8f99", "left");
    if (it) gt(ui, "i" + i, -0.27, y + 0.018, gFit(rqItemInfo(ui, it), 0.54, 0.038), rqItemInfo(ui, it), "#c3c8d2", "left");
    gb(ui, "c" + i, -0.19, y - 0.062, 0.18, 0.076, "#2456b8", t("CHANGE", "変更"), "ch:" + i);
    if (it && !G.run) { c = rqUp(it); if (it[4] < 10) gb(ui, "u" + i, 0.095, y - 0.062, 0.37, 0.076, G.g >= c[0] && G.o >= c[1] ? "#7a4a10" : "#2c2c31", t("UPGRADE ", "強化 ") + pfmt(c[0]) + "G " + t("ore ", "石") + c[1], "up:" + i); }
  } else C.s.forEach(function (k, z) {
    var has = k[0] <= u.l, nm = t(k[1], k[2]), y = 0.315 - z * 0.103;
    gq(ui, "b" + z, 0, y, 0.58, 0.094, "#1f1f24"); gt(ui, "n" + z, -0.27, y, gFit(nm, 0.3, 0.044), nm, has ? "#ffffff" : "#6a6f7a", "left");
    gt(ui, "i" + z, 0.27, y, 0.036, has ? (k[6] ? rqW(ui, RQ_EL[k[6]]) + " " : "") + (k[4] === "A" || k[4] === "H" || k[4] === "b" && k[7] !== "t" ? t("all ", "全体 ") : "") + "MP " + k[3] : "Lv " + k[0], has ? "#8fc4ff" : "#6a6f7a", "right");
  });
  if (V.note) rqLine(ui, "nt", -0.47, 0.036, V.note, "#ffd860");
  rqBack(ui);
}
function rqBagList(G, V) { var L = []; G.bag.forEach(function (it, i) { if (!V.pick || rqFits(G.P[V.who], it, V.pick - 1)) L.push(i); }); return L.sort(function (a, b) { return rqWorth(G.bag[b]) - rqWorth(G.bag[a]); }); }
function rqBagView(ui, G, V) {
  var t = ui.t, L = rqBagList(G, V), pages = Math.max(1, Math.ceil(L.length / 4)), i, it, y, old = V.pick ? G.P[V.who].e[V.pick - 1] : 0;
  V.page = Math.min(V.page || 0, pages - 1);
  gHead(ui, V.pick ? t("Choose one", "どれにする?") : t("Bag ", "持ち物 ") + G.bag.length + "/" + RQ_BAG, pfmt(G.g) + "G");
  for (i = 0; i < 4 && (it = G.bag[L[V.page * 4 + i]]); i++) {
    y = 0.4 - i * 0.135; gq(ui, "b" + i, V.pick || G.run ? 0 : -0.08, y, V.pick || G.run ? 0.58 : 0.42, 0.124, "#1f1f24", 0, V.pick ? "w:" + L[V.page * 4 + i] : null, "[" + rqItemName(ui, it) + "]");
    gt(ui, "n" + i, -0.275, y + 0.028, gFit(rqItemName(ui, it), 0.4, 0.044), rqItemName(ui, it), RQ_RARE[it[2]], "left"); gt(ui, "i" + i, -0.275, y - 0.03, gFit(rqItemInfo(ui, it), 0.4, 0.036), rqItemInfo(ui, it), "#c3c8d2", "left");
    if (V.pick) { k = Math.round((rqWorth(it) / Math.max(1, rqWorth(old)) - 1) * 100); gt(ui, "s" + i, 0.27, y, 0.05, k > 0 ? t("better", "強い") : k < 0 ? t("weaker", "弱い") : "=", k > 0 ? "#7be495" : "#ff8a80", "right"); }
    else if (!G.run) gb(ui, "s" + i, 0.213, y, 0.15, 0.124, "#7a4a10", t("SELL ", "売る ") + rqPrice(it), "sell:" + L[V.page * 4 + i], 0.04);
  }
  var k;
  if (!L.length) rqLine(ui, "no", 0.2, 0.046, t("Nothing here yet", "まだ何もありません"), "#8a8f99");
  if (pages > 1) gb(ui, "pg", 0, -0.12, 0.575, 0.075, "#2c2c31", t("NEXT ", "次へ ") + (V.page + 1) + "/" + pages, "page");
  if (!V.pick) {
    if (G.run) for (i = 0; i < 4; i++) gb(ui, "it" + i, i % 2 ? 0.148 : -0.148, -0.22 - (i >> 1) * 0.1, 0.284, 0.09, G.it[i] ? "#7a4a10" : "#2c2c31", t(RQ_ITEMS[i][1], RQ_ITEMS[i][2]) + " x" + G.it[i], "use:" + i, 0.04);
    else if (L.length) gb(ui, "all", 0, -0.24, 0.575, 0.095, "#a02a34", t("SELL ALL WORSE THAN WORN", "今の装備より弱い物を全部売る"), "sellall");
  }
  if (V.note) rqLine(ui, "nt", -0.43, 0.04, V.note, "#ffd860");
  rqBack(ui);
}
function rqShopView(ui, G, V) {
  var t = ui.t, i, y, q, c, f = Math.max(1, G.run ? G.run.f : G.deep + 1);
  if (!V.offer) { V.offer = []; for (i = 0; i < 3; i++) { q = rqItem(f, i === 2); if (i < 2) { q[0] = i; q[3] = i ? 0 : G.P[gRnd(G.P.length)].c; } V.offer.push(q); } }
  gHead(ui, G.run ? t("Merchant", "旅の商人") : t("Shop", "店"), pfmt(G.g) + "G");
  for (i = 0; i < 4; i++) { q = RQ_ITEMS[i]; y = 0.4 - (i >> 1) * 0.125; gb(ui, "b" + i, i % 2 ? 0.148 : -0.148, y, 0.284, 0.112, G.g >= q[0] && G.it[i] < 9 ? "#7a4a10" : "#2c2c31", t(q[1], q[2]) + " " + q[0] + "G", "buy:" + i, 0.04); }
  gt(ui, "hv", 0, 0.188, gFit(G.it.join(" "), 0.5, 0.036), t("You have: ", "持っている数: ") + G.it.join(" / "), "#c3c8d2");
  for (i = 0; i < 3; i++) if ((q = V.offer[i])) {
    y = 0.082 - i * 0.145; c = rqPrice(q) * 4;
    gq(ui, "g" + i, 0, y, 0.58, 0.134, "#1f1f24", 0, "gear:" + i, "[" + t("BUY", "買う") + "] " + rqItemName(ui, q)); gt(ui, "gn" + i, -0.275, y + 0.03, gFit(rqItemName(ui, q), 0.37, 0.046), rqItemName(ui, q), RQ_RARE[q[2]], "left");
    gt(ui, "gi" + i, -0.275, y - 0.03, gFit(rqItemInfo(ui, q), 0.37, 0.036), rqItemInfo(ui, q), "#c3c8d2", "left"); gt(ui, "gp" + i, 0.275, y, gFit(pfmt(c) + "G", 0.17, 0.048), pfmt(c) + "G", G.g >= c ? "#ffd860" : "#8a8f99", "right");
  }
  rqLine(ui, "nt", -0.4, 0.038, V.note || t("New goods after every trip", "塔から帰るたびに品物が変わります"), V.note ? "#ffd860" : "#8a8f99");
  rqBack(ui);
}
function rqQuestText(ui, q) { return q.t === 2 ? ui.t("Clear floor ", "") + q.k + ui.t("", "Fをクリアする") : q.t ? ui.t("Open chests", "宝箱を開ける") : ui.t("Defeat: ", "") + ui.t(RQ_FOES[q.k][0], RQ_FOES[q.k][1]) + ui.t("", "を倒す"); }
function rqQuestView(ui, G) {
  var t = ui.t;
  gHead(ui, t("Quests", "依頼"), pfmt(G.g) + "G");
  G.q.forEach(function (q, i) {
    var y = 0.34 - i * 0.24, s = rqQuestText(ui, q), ok = q.c >= q.n;
    gq(ui, "b" + i, 0, y, 0.58, 0.222, ok ? "#173a24" : "#1f1f24"); gt(ui, "n" + i, -0.27, y + 0.07, gFit(s, 0.54, 0.046), s, "#ffffff", "left");
    gt(ui, "r" + i, -0.27, y + 0.01, 0.038, "+" + pfmt(q.g) + "G  " + t("ore +", "強化石 +") + q.o, "#ffd860", "left"); gt(ui, "c" + i, 0.27, y + 0.01, 0.044, q.c + "/" + q.n, "#8fc4ff", "right");
    gb(ui, "k" + i, 0, y - 0.062, 0.54, 0.076, ok ? "#1f8a46" : "#2c2c31", ok ? t("TAKE THE REWARD", "ほうびを受け取る") : t("CHANGE THIS QUEST", "別の依頼にする"), "q:" + i);
  });
  rqBack(ui);
}
function rqRankView(ui) {
  var t = ui.t, L = gRank("rpg"), i, y;
  gHead(ui, t("Highest floor", "いちばん高い階"), "");
  for (i = 0; i < 5; i++) { y = 0.38 - i * 0.12; gq(ui, "r" + i, 0, y, 0.58, 0.108, "#1f1f24"); gq(ui, "k" + i, -0.245, y, 0.066, 0.066, i < 3 ? MEDALS[2 - i] : "#3a3a42", 0.006); gt(ui, "k" + i, -0.245, y, 0.046, i + 1, "#ffffff"); if (L[i]) { gt(ui, "w" + i, -0.19, y, 0.046, snsCut(L[i][1], 7), "#ffffff", "left"); gt(ui, "s" + i, 0.275, y, 0.05, L[i][2] + "F", "#ffd860", "right"); } }
  rqBack(ui);
}
function rqMusic(pid, song) {                                    // null = what was there before
  var V = rqV(pid);
  if (V.song === song || !V.song && !song) return;
  psafe(function () { if (!V.song) V.was = api.getClientOption(pid, "music"); api.setClientOption(pid, "music", song || V.was || null); }, null);
  V.song = song;
}
function rqDraw(ui, now) {
  var pid = ui.pid, st = ui.state, G = rqG(pid), V = rqV(pid), v = V.view, r = G && G.run, t = ui.t;
  st.N = st.N || {}; st.dirty = false;
  if (gFew(pid)) { gBegin(st); rqLine(ui, "f1", 0.1, 0.05, t("Too many phones are open", "開いているスマホが多すぎます"), "#ffd860"); rqLine(ui, "f2", 0.03, 0.04, t("Open it again in a moment", "少し待ってから開き直してください"), "#ffffff"); gFlush(ui); st.drawn = now; return; }
  if (v === "field" && r && V.path && now >= V.walk) { V.walk = now + 150; rqStep(ui, G, V, V.path.shift()); if (V.path && !V.path.length) V.path = null; }
  if (v === "fight") rqBattle(ui, G, V, now);
  if (v === "won" && V.auto && now - V.wonAt > 1500) { V.view = "field"; }
  if (!PHONES[pid]) return;
  v = V.view; r = G && G.run; gBegin(st);
  if (G) rqMusic(pid, !G.mus || !PD(pid).sound || v === "title" ? null : r ? RQ_SONG[V.B && V.B.boss ? 7 : 1 + rqArea(r.f)] : RQ_SONG[0]);
  if (v === "town") rqTownView(ui, G); else if (v === "go") rqGoView(ui, G); else if (v === "field") rqFieldView(ui, G, V, now); else if (v === "fight") rqFightView(ui, G, V, now);
  else if (v === "won") rqWonView(ui, G, V); else if (v === "tale") rqTaleView(ui, V); else if (v === "party") rqPartyView(ui, G, V); else if (v === "member") rqMemberView(ui, G, V);
  else if (v === "bag") rqBagView(ui, G, V); else if (v === "shop") rqShopView(ui, G, V); else if (v === "quests") rqQuestView(ui, G); else if (v === "rank") rqRankView(ui);
  else if (v === "lost") {
    rqSprite(ui, "g", "ghost", ["#c3c8d2", "#8a8f99", ""], 0, 0.3, 0.26); rqLine(ui, "a", 0.08, 0.07, t("ALL HAVE FALLEN", "全滅..."), "#ff8a80");
    rqLine(ui, "b", -0.01, 0.044, V.lost[0] + "F   -" + pfmt(V.lost[1]) + "G", "#ffffff"); rqLine(ui, "c", -0.08, 0.038, t("Upgrade your equipment, break shields!", "装備を強化して、弱点で盾をくずそう"), "#c3c8d2");
    gb(ui, "ok", 0, -0.45, 0.575, 0.11, "#1f8a46", t("TO THE TOWN", "町へ戻る"), "town", 0.06);
  } else if (v === "next") {
    rqLine(ui, "a", 0.3, 0.07, t("Floor cleared!", "ボスを倒した!"), "#ffcf3a"); rqLine(ui, "b", 0.2, 0.044, rqAreaName(ui, r.f + 1) + t(" is open", " への道が開いた"), "#ffffff");
    gb(ui, "up", 0, 0, 0.575, 0.13, "#1f8a46", t("GO ON", "先へ進む"), "down", 0.062); gb(ui, "tw", 0, -0.16, 0.575, 0.13, "#2456b8", t("BACK TO THE TOWN", "町へ戻る"), "town", 0.062);
  } else rqTitle(ui, G, V);
  gFlush(ui); st.drawn = now;
}

registerApp({
  id: "rpg", name: "Abyss Quest", jp: "アビスクエスト", word: "QUEST", wordJp: "クエスト", iconColor: "#4a2a78",
  icon: [0, 0, 0.1, 0.6, "#e8ecf2"],
  defaultInstalled: false, price: 0, realText: true, fast: true,
  description: "A long RPG: 4 heroes, 20 floors, bosses.", descJp: "本格RPG。4人の仲間と20階の塔、ボス、装備集め。",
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
    var G = rqG(pid), V = rqV(pid), B = V.B, r = G && G.run, st = ui.state, p = btn.split(":"), n = Number(p[1]), t = ui.t, home = r ? "field" : "town", h, i, u, k, c;
    st.dirty = true; k = p[0]; V.note = "";
    if (V.view === "title") {
      if (k === "cont") V.view = home; else if (k === "rank") { V.view = "rank"; }
      else if (k === "new") { if (G && !V.sure) { V.sure = true; return false; } V.sure = false; V.B = V.map = V.offer = null; G = rqNew(pid); rqEnter(ui, G, 1); rqTale(ui, G, "start", "field"); }
      return false;
    }
    if (!G) { V.view = "title"; return false; }
    if (k === "back") { V.view = V.view === "member" ? "party" : V.view === "bag" && V.pick ? "member" : home; V.pick = 0; }
    else if (k === "ok") V.view = V.view === "tale" ? V.next : "field";
    else if (k === "town") rqTown(ui, G);
    else if (k === "down") rqEnter(ui, G, r.f + 1);
    else if (V.view === "fight") rqFightClick(ui, G, V, B, k, n, btn);
    else if (V.view === "field" && (btn === "z:map" || k === "d")) {
      if (k === "d") { h = SN_DIR[p[1]]; V.path = []; for (i = 1; V.map.w[(r.y + h[1] * i) * RQ_W + r.x + h[0] * i]; i++) V.path.push(h); if (!V.path.length) V.path = null; }
      else if ((h = gLook(pid))) V.path = rqPath(V, r, Math.max(0, Math.min(RQ_W - RQ_N, r.x - 5)) + Math.round((h[0] - RQ_X) / RQ_C), Math.max(0, Math.min(RQ_W - RQ_N, r.y - 5)) + Math.round((RQ_Y - h[1]) / RQ_C));
      V.walk = 0;
    }
    else if (k === "go" || k === "party" || k === "bag" || k === "shop" || k === "quests" || k === "rank") { V.view = k; V.page = 0; V.pick = 0; }
    else if (k === "f") { V.offer = null; rqEnter(ui, G, n); }
    else if (k === "music") { G.mus = G.mus ? 0 : 1; rqSave(pid); }
    else if (k === "m") { V.view = "member"; V.who = n; V.tab = V.tab || 0; }
    else if (k === "tab") V.tab = n;
    else if (k === "page") V.page = ((V.page || 0) + 1) % Math.max(1, Math.ceil(rqBagList(G, V).length / 4));
    else if (k === "best") { n = rqBest(G); V.note = n ? n + t(" changes made", "か所を付けかえました") : t("You wear the best already", "もう一番強い装備です"); if (n) gSound(ui, "equip_leather1", 0.5); rqSave(pid); }
    else if (k === "cure") rqCureAll(ui, G, V);
    else if (k === "add") { u = G.P[V.who]; if (u.p > 0) { u.p--; u.a[n]++; gSound(ui, "exp_collect", 0.3); rqSave(pid); } }
    else if (k === "adds") { rqShare(G.P[V.who]); rqSave(pid); }
    else if (k === "ch") { V.view = "bag"; V.pick = n + 1; V.page = 0; }
    else if (k === "w") { if (G.bag[n]) { rqWear(G, G.P[V.who], V.pick - 1, n); gSound(ui, "equip_leather1", 0.5); rqSave(pid); } V.pick = 0; V.view = "member"; }
    else if (k === "up") {
      i = G.P[V.who].e[n]; c = rqUp(i);
      if (i[4] < 10 && G.g >= c[0] && G.o >= c[1]) { G.g -= c[0]; G.o -= c[1]; i[4]++; gSound(ui, "rpgMetalPot1", 0.4); V.note = rqItemName(ui, i) + "!"; rqSave(pid); } else V.note = t("Not enough gold or ore", "金か強化石が足りません");
    }
    else if (k === "sell") { if (G.bag[n] && !r) { G.g += rqPrice(G.bag[n]); G.bag.splice(n, 1); gSound(ui, "coinsDrop", 0.4); rqSave(pid); } }
    else if (k === "sellall") {
      c = G.g;
      G.bag = G.bag.filter(function (it) { var keep = it[2] > 3 || !G.P.every(function (q) { return it[0] === 0 && it[3] !== q.c || rqWorth(q.e[it[0]]) >= rqWorth(it); }) || it[0] === 0 && !G.P.some(function (q) { return q.c === it[3]; }); if (!keep) G.g += rqPrice(it); return keep; });
      V.note = "+" + pfmt(G.g - c) + "G"; gSound(ui, "coinsDrop", 0.4); rqSave(pid);
    }
    else if (k === "buy") { c = RQ_ITEMS[n][0]; if (G.g >= c && G.it[n] < 9) { G.g -= c; G.it[n]++; gSound(ui, "tillPurchase", 0.4); rqSave(pid); } else V.note = G.it[n] < 9 ? t("Not enough gold", "金が足りません") : t("9 is the most", "9個までです"); }
    else if (k === "gear") { i = V.offer && V.offer[n]; c = i && rqPrice(i) * 4; if (i && G.g >= c && G.bag.length < RQ_BAG) { G.g -= c; G.bag.push(i); V.offer[n] = null; V.note = t("Bought. Wear it in PARTY", "買いました。「仲間と装備」で付けられます"); gSound(ui, "tillPurchase", 0.4); rqSave(pid); } else if (i) V.note = G.g < c ? t("Not enough gold", "金が足りません") : t("The bag is full", "持ち物がいっぱいです"); }
    else if (k === "use") rqUseClick(ui, G, V, n);
    else if (k === "q") { u = G.q[n]; if (u.c >= u.n) { G.g += u.g; G.o += u.o; gSound(ui, "jobComplete", 0.5); } G.q.splice(n, 1, null); G.q = G.q.filter(Boolean); G.q.splice(n, 0, rqQuest(G)); rqSave(pid); }
    return false;
  }
});
function rqShare(u) { var W = [[0, 0, 1, 3], [2, 1, 2, 1], [2, 2, 3, 2], [0, 3, 0, 1]][u.c]; while (u.p > 0) { u.a[W[u.p % 4]]++; u.p--; } }
function rqUseClick(ui, G, V, n) {                               // an item on the way: for the one who needs it most
  var j = -1, low = 1, t = ui.t;
  if (!G.run || !G.it[n]) { V.note = t("You have none", "持っていません"); return; }
  if (n === 3) { G.it[3]--; gSound(ui, "warperPhase1", 0.4); rqTown(ui, G); return; }
  G.P.forEach(function (u, i) { var s = rqStat(u), k = n === 2 ? u.h > 0 ? 1 : 0 : n ? u.m / s.M : u.h > 0 ? u.h / s.H : 1; if (k < low) { low = k; j = i; } });
  if (j < 0) { V.note = t("Nobody needs it now", "今は必要ありません"); return; }
  G.it[n]--; rqUse(G, null, n, j); gSound(ui, "drink", 0.4); V.note = rqName(ui, G.P[j]) + "  HP " + G.P[j].h + "  MP " + G.P[j].m; rqSave(ui.pid);
}
function rqCureAll(ui, G, V) {                                   // the priest heals until all are well or the MP are gone
  var u = G.P[1], n = 0, m = u.m, s = rqStat(u);
  while (u.h > 0 && u.m >= 4 && n++ < 60) { var j = -1, low = 0.95; G.P.forEach(function (q, i) { var k = q.h / rqStat(q).H; if (q.h > 0 && k < low) { low = k; j = i; } }); if (j < 0) break; u.m -= 4; rqCure(G, null, j, s.G * 2.2 + 12); }
  V.note = m > u.m ? ui.t("Used MP: ", "使ったMP: ") + (m - u.m) : ui.t("No need, or no MP", "必要ないか、MPが足りません");
  if (m > u.m) { gSound(ui, "magicAccent1", 0.4); rqSave(ui.pid); }
}
function rqFightClick(ui, G, V, B, k, n, btn) {
  var i = B.cur, u = G.P[i], s, L = B.E.length;
  if (k === "auto") { B.auto = !B.auto; B.need = null; B.mode = ""; return; }
  if (btn.indexOf("z:e") === 0) { n = Number(btn.slice(3)); if (B.E[n] && B.E[n].h > 0) { B.tg = n; } return; }
  if (i < 0 || B.auto || !u) return;
  if (k === "menu") { B.need = null; B.mode = ""; }
  else if (k === "atk" || k === "run") rqAct(ui, G, B, i, [k], B.tg);
  else if (k === "def") rqAct(ui, G, B, i, ["df"], 0);
  else if (k === "skm") B.mode = "sk"; else if (k === "itm") B.mode = "it";
  else if (k === "s") {
    s = RQ_CLASS[u.c].s[n];
    if (u.m < s[3]) { gSound(ui, "bass", 0.3); B.msg = ui.t("Not enough MP", "MPが足りない"); }
    else if (s[4] === "h" || s[4] === "r") B.need = ["sk", n, s[4] === "r" ? rqIsDead : rqIsUp]; else rqAct(ui, G, B, i, ["sk", n], B.tg);
  }
  else if (k === "i") { if (G.it[n] > 0) B.need = ["it", n, n === 2 ? rqIsDead : rqIsUp]; }
  else if (k === "u" && B.need && G.P[n] && B.need[2](G.P[n])) { s = B.need; B.need = null; rqAct(ui, G, B, i, [s[0], s[1]], n); }
}
function rqIsDead(u) { return u.h <= 0; }
function rqIsUp(u) { return u.h > 0; }
