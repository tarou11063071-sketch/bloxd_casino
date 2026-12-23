// ============================================================================
// 04_dmon_ui.js  -  BLOKEMON: screens and buttons
// ============================================================================
var BM_GO = "#1f8a46", BM_BLUE = "#2456b8", BM_GRAY = "#2c2c31", BM_BROWN = "#7a4a10", BM_PLUM = "#5b3a78", BM_RED = "#a02a34", BM_TEAL = "#14707a", BM_CARD = "#1f2229";
var BM_BATTLE_SONG = "Epic1", BM_SONGS = ["TownTheme", "The Suspense Ambient", "Shuffling Crypt", "TownTheme", "Molten Rift", "The Suspense Ambient", "snowflake-Ethereal-Space", "Molten Rift", "snowflake-Ethereal-Space"];

// ---- Title, story, first partner -----------------------------------------------------------------------------------------
function bmTitleView(ui, G, V, now) {
  var t = ui.t, L = G ? G.P.slice(0, 1).map(function (u) { return u.s; }) : [], s = L.length ? L[0] : Math.floor(now / 2600) % 3 * 3;
  bmScene(ui, 0, 0.13, 0.38, 2); gq(ui, "tb", 0, 0.425, 0.61, 0.21, "#1a2a5c", 0); gq(ui, "tl", 0, 0.315, 0.61, 0.012, "#ff9a40", 0.006);
  bmText(ui, "ti", 0, 0.455, 0.13, 0.57, t("BLOKEMON", "ブロモン"), "#ffe25a"); bmText(ui, "ts", 0, 0.36, 0.042, 0.55, t("Catch, raise, battle: 60 kinds", "つかまえて 育てて 対戦! 全60種"), "#ffffff");
  drawBlokemonSprite(ui, s, 0, 0.0, 0.3, false, { key: "ti", up: Math.floor(now / 650) % 2 === 1 });
  if (G) gb(ui, "go", 0, -0.17, 0.575, 0.13, BM_GO, t("CONTINUE", "つづきから"), "cont", 0.068);
  gb(ui, "new", 0, G ? -0.33 : -0.22, 0.575, G ? 0.1 : 0.14, G ? BM_GRAY : BM_GO, V.sure === "new" ? t("REALLY? Everything is lost", "本当に? 今の記録は消えます") : t("NEW GAME", "はじめから"), "new", 0.056);
  if (G) bmText(ui, "in", 0, -0.445, 0.042, 0.57, t("Badges ", "バッジ ") + G.b + "/8   " + t("Book ", "図鑑 ") + bmCount(G, 2) + "/60", "#ffd860");
}
function bmTaleView(ui, G, V) {
  var T = BM_TALES[V.tale], q = T[(V.page || 0) + 1], s = V.tale === "rival" ? [3, 6, 0][G.st] : V.tale === "start" ? [9, 14, 47][V.page || 0] : V.tale === "league" ? 26 : 57;
  bmScene(ui, V.tale === "end" ? 8 : V.tale === "league" ? 9 : 0, 0.3, 0.48, 3); drawBlokemonSprite(ui, V.tale === "rival" ? 61 : 60, -0.14, 0.1, 0.34, false, { key: "ta" }); drawBlokemonSprite(ui, s, 0.16, 0.1, 0.24, false, { key: "tm" });
  bmBox(ui, "tb", 0, -0.18, 0.58, 0.36); bmText(ui, "tw", -0.27, -0.045, 0.046, 0.5, bmW(ui.t, T[0]), "#ffd860", "left");
  bmW(ui.t, q).split("|").forEach(function (l, i, L) { bmText(ui, "l" + i, 0, -0.125 - i * 0.07, L.reduce(function (a, z) { return gFit(z, 0.55, a); }, 0.05), 0.55, l, "#ffffff"); });
  gb(ui, "ok", 0, -0.46, 0.575, 0.12, BM_GO, ui.t("NEXT", "つぎへ"), "ok", 0.062);
}
function bmStarterView(ui, G, V, now) {
  var t = ui.t, c = V.pick;
  bmTop(ui, t("Choose your partner", "相棒を えらぼう"));
  [0, 3, 6].forEach(function (s, i) {
    var y = 0.335 - i * 0.255, D = BM_DEX[s];
    gq(ui, "c" + i, 0, y, 0.59, 0.24, c === i ? "#1c4a34" : BM_CARD, 0, "pick:" + i, "[" + bmMon(ui, s) + "]"); gq(ui, "cp" + i, -0.18, y, 0.2, 0.21, "#a8d8ec", 0.016, "pick:" + i, "[OK]");
    drawBlokemonSprite(ui, s, -0.18, y - 0.098, 0.2, false, { key: "st" + i, up: c === i && Math.floor(now / 500) % 2 === 1, btn: "pick:" + i });
    bmText(ui, "n" + i, -0.06, y + 0.045, 0.056, 0.34, bmMon(ui, s), "#ffffff", "left"); bmText(ui, "t" + i, -0.06, y - 0.025, 0.046, 0.33, bmTypes(ui, s), "#ffffff", "left");
  });
  bmLines(ui, "d", c >= 0 ? bmW(t, BM_DEX[c * 3].d) : t("Look at one and click it", "見て クリックしてください"), -0.345, 0.052, 0.04, 14, "#dbe5ec");
  if (c >= 0) gb(ui, "ok", 0, -0.46, 0.575, 0.12, BM_GO, bmMon(ui, c * 3) + t(": I choose you!", " に決めた!"), "ok", 0.056);
}
// ---- The area ---------------------------------------------------------------------------------------------------------------
function bmFieldView(ui, G, V, now) {
  var t = ui.t, a = G.a, A = BM_AREAS[a], L = bmWild(a), u = G.P.filter(function (q) { return q.h > 0; })[0] || G.P[0], w = L[Math.floor(now / 6000) % L.length][0], beat = Math.floor(now / 700) % 2, i, y = function (r) { return -0.088 - r * 0.099; }, h = 0.09, left = Math.max(0, 3 - G.tr[a]), gym;
  bmTop(ui, bmW(t, A.n), t("Badges ", "バッジ ") + G.b + "/8");
  bmText(ui, "mo", -0.29, 0.462, 0.044, 0.28, bmG0(G.m), "#ffe25a", "left"); bmText(ui, "bk", 0.29, 0.462, 0.04, 0.27, t("Book ", "図鑑 ") + bmCount(G, 2) + "/60", "#c3c8d2", "right");
  for (i = 0; i < 6; i++) if (G.P[i]) bmBar(ui, "ph" + i, -0.248 + i * 0.099, 0.414, 0.09, 0.024, G.P[i].h / bmMax(G.P[i]), "hp");
  bmScene(ui, a, 0.197, 0.37, 3);
  drawBlokemonSprite(ui, u.s, -0.15, 0.035, 0.235, false, { key: "ld", up: beat === 0 }); drawBlokemonSprite(ui, w, 0.165, 0.06, 0.2, false, { key: "wd", up: beat === 1, most: 13 });
  bmText(ui, "nt", 0, -0.013, 0.042, 0.59, V.note || (left && a < 8 ? t(left + " trainers to beat before the gym", "ジムまで あと" + left + "人の トレーナーに勝とう") : a === G.b && a < 8 ? t("The gym is open!", "ジムに 挑戦できます!") : a === 8 ? t("Legends live here...", "伝説のブロモンの けはいがする...") : t("Lv ", "野生のレベル ") + A.l.join("-") + t(" wild ones", "")), V.note ? "#ffd860" : "#dbe5ec");
  gym = bmLeagueHere(G) ? t("LEAGUE", "ブロモンリーグ") : a < G.b ? t("GYM AGAIN", "ジムと再戦") : t("GYM", "ジムに挑戦");
  gb(ui, "w", -0.148, y(0), 0.284, h, BM_GO, t("SEARCH GRASS", "くさむらを探索"), "grass"); gb(ui, "t", 0.148, y(0), 0.284, h, BM_RED, t("TRAINER", "トレーナー戦"), "trainer");
  gb(ui, "g", -0.17, y(1), 0.24, h, bmLeagueHere(G) || bmGymOpen(G) ? "#8a5a00" : BM_GRAY, gym, "gym"); gb(ui, "c", 0.126, y(1), 0.328, h, "#a83a6a", t("BLOKEMON CENTER", "ブロモンセンター"), "center");
  gb(ui, "s", -0.148, y(2), 0.284, h, BM_BLUE, t("SHOP", "ショップ"), "shop"); gb(ui, "v", 0.148, y(2), 0.284, h, BM_PLUM, t("ONLINE", "通信対戦"), "vs");
  gb(ui, "p", -0.148, y(3), 0.284, h, BM_TEAL, t("< AREA", "まえのエリア"), "walk:-1"); gb(ui, "n", 0.148, y(3), 0.284, h, a < bmOpenTo(G) ? BM_TEAL : BM_GRAY, t("NEXT AREA >", "つぎのエリアへ"), "walk:1");
  gb(ui, "m", 0, y(4), 0.58, h, "#3a4658", t("MY TEAM / BOOK", "手持ち / 図鑑"), "team");
}
// ---- The battle ---------------------------------------------------------------------------------------------------------------
function bmLeft(B, now) { return B.k === "vs" ? "  " + Math.max(0, Math.min(30, Math.ceil((B.dl - now) / 1000))) : ""; }      // seconds to choose
function bmFightView(ui, G, V, now) {
  var B = V.B, t = ui.t, me = V.me, busy = V.q < B.E.length || now < V.next, u = bmMe(B.S[me]), i, m, x, y, wait = B.k === "vs" && !busy && (B.act[me] || B.need[1 - me] && !B.need[me]), s, left;
  bmScene(ui, B.a, 0.225, 0.655, 2); bmFighters(ui, V, B, me, now); bmPanels(ui, V, B, me, now);
  if (busy || wait || B.over !== null) {
    bmBox(ui, "mg", 0, -0.33, 0.586, 0.4);
    s = wait ? t("Waiting for the choice of the other player...", "相手の選択を|待っています...") : V.msg ? bmTxt(ui, B, V.msg, me) : "";
    bmLines(ui, "ms", s, wait ? -0.29 : -0.32, 0.075, 0.056, 10.4);
    if (wait) bmText(ui, "tm", 0, -0.45, 0.044, 0.5, t("Time", "のこり") + bmLeft(B, now) + t(" s", "秒"), "#ffd860");
    else if (busy) bmText(ui, "sk", 0, -0.495, 0.034, 0.5, t("click = faster", "クリックで 早送り"), "#aab4c0");
    return;
  }
  left = bmLeft(B, now);
  if (V.sub === "sw") return;                                   // drawn by bmTeamView
  bmBox(ui, "mg", 0, -0.175, 0.586, 0.105);
  bmText(ui, "ms", 0, -0.175, 0.05, 0.56, V.sub === "mv" ? t("Which move?", "どの技を 使う?") + left : V.sure === "giveup" ? t("Click again to give up", "もう一度押すと 降参します") : t("What will " + bmMon(ui, u.s) + " do?", bmMon(ui, u.s) + "は どうする?") + left, "#ffffff");
  if (V.sub === "mv") {
    for (i = 0; i < 4; i++) {
      m = BM_MOVES[u.m[i]]; x = i % 2 ? 0.148 : -0.148; y = -0.3 - (i >> 1) * 0.117;
      gq(ui, "m" + i, x, y, 0.284, 0.108, m ? u.p[i] ? BM_TYPES[m.ty][2] : "#3a3a40" : BM_CARD, 0, m ? "mv:" + i : null, m ? "[" + bmW(t, m.n) + "]" : null);
      if (!m) continue;
      bmText(ui, "m" + i, x, y + 0.021, 0.046, 0.265, bmW(t, m.n), "#ffffff"); bmText(ui, "p" + i, x, y - 0.028, 0.037, 0.265, bmW(t, BM_TYPES[m.ty]) + "  " + u.p[i] + "/" + m.pp, "#fff2cc");
    }
    bmBack(ui); return;
  }
  gb(ui, "f", -0.148, -0.315, 0.284, 0.13, BM_RED, t("FIGHT", "たたかう"), "fight", 0.058); gb(ui, "b", 0.148, -0.315, 0.284, 0.13, B.k === "vs" ? BM_GRAY : "#8a5a00", B.k === "vs" ? t("GIVE UP", "降参") : t("BAG", "バッグ"), B.k === "vs" ? "giveup" : "bag", 0.058);
  gb(ui, "k", -0.148, -0.46, 0.284, 0.13, BM_GO, t("TEAM", "ブロモン"), "swap", 0.058); gb(ui, "r", 0.148, -0.46, 0.284, 0.13, BM_BLUE, t("RUN", "にげる"), "run", 0.058);
}
// ---- Team, one creature, book, boxes --------------------------------------------------------------------------------------------
// why: "team" menu, "sw" who fights next, "use" who gets the item V.use
function bmTeamView(ui, G, V, now) {
  var t = ui.t, B = V.B, why = V.view === "fight" ? V.sub : V.view, T = B ? B.S[V.me].T : G.P, must = B && why === "sw" && B.need[V.me], left = B ? bmLeft(B, now) : "", i, u, y, on;
  bmTop(ui, why === "sw" ? t("Who fights?", "だれを 出す?") + left : why === "use" ? t("Use it on whom?", "だれに 使う?") : t("My team", "手持ち") + " " + T.length + "/6", why === "use" ? t(BM_ITEMS[V.use][1], BM_ITEMS[V.use][2]) + " x" + G.it[V.use] : V.note || "");
  for (i = 0; i < 6; i++) {
    u = T[i]; y = 0.415 - i * 0.137; on = B && B.S[V.me].i === i;
    if (!u) { gq(ui, "c" + i, 0, y, 0.59, 0.127, "#17191e"); continue; }
    gq(ui, "c" + i, 0, y, 0.59, 0.127, u.h <= 0 ? "#4a1f26" : on ? "#1f5a3a" : BM_CARD, 0, "u:" + i, "[" + bmMon(ui, u.s) + "]");
    drawBlokemonSprite(ui, u.s, -0.227, y - 0.052, 0.108, false, { key: "i" + i, most: T.length > 5 ? 5 : T.length > 4 ? 6 : 8, btn: "u:" + i });
    bmText(ui, "n" + i, -0.165, y + 0.03, 0.046, 0.45, bmMon(ui, u.s) + tagInk("#ffe25a") + "  Lv" + u.l, "#ffffff", "left");
    bmBar(ui, "h" + i, -0.05, y - 0.026, 0.23, 0.02, u.h / bmMax(u), "hp", 0.017);
    bmText(ui, "p" + i, 0.285, y - 0.026, 0.038, 0.2, (u.t ? tagInk("#ffb0a0") + bmW(t, BM_STATUS[u.t]) + " " + tagInk("#ffffff") : "") + u.h + "/" + bmMax(u), "#ffffff", "right");
  }
  if (why === "team") {
    gb(ui, "dx", -0.197, -0.43, 0.185, 0.095, BM_PLUM, t("BOOK", "図鑑"), "dex"); gb(ui, "bg", 0, -0.43, 0.185, 0.095, "#8a5a00", t("BAG", "バッグ"), "bag"); gb(ui, "op", 0.197, -0.43, 0.185, 0.095, BM_GRAY, t("OTHER", "その他"), "other");
  }
  if (!must) bmBack(ui); else if (B.k === "vs") gb(ui, "back", 0, -0.47, 0.58, 0.09, BM_GRAY, V.sure === "giveup" ? t("REALLY GIVE UP?", "本当に 降参する?") : t("GIVE UP", "降参"), "giveup", 0.05);
}
function bmStatLines(ui, u, x, y, dy) {                       // the six values, what the nature raises is red, what it lowers is blue
  var S = bmStats(u), N = BM_NATURES[u.n];
  S.forEach(function (v, i) { bmText(ui, "sv" + i, x + (i % 2) * 0.17, y - (i >> 1) * dy, 0.038, 0.155, bmW(ui.t, BM_SHORT[i]) + " " + v, i && N[2] === i ? "#ff9a80" : i && N[3] === i ? "#80b8ff" : "#ffffff", "left"); });
}
function bmNatInk(ui, n) { var q = BM_NATURES[n]; return q[2] ? tagInk("#ff9a80") + bmW(ui.t, BM_SHORT[q[2]]) + ui.t("+10% ", " +10%  ") + tagInk("#80b8ff") + bmW(ui.t, BM_SHORT[q[3]]) + ui.t("-10%", " -10%") : ui.t("no change", "補正なし"); }
function bmHim(G, V) { return (V.box ? G.X : G.P)[V.who]; }
function bmOneView(ui, G, V, now) {
  var u = bmHim(G, V), t = ui.t, i, m, x, y, n;
  gq(ui, "bg", -0.17, 0.325, 0.25, 0.3, BM_LOOK[G.a][0], 0.001); drawBlokemonSprite(ui, u.s, -0.17, 0.195, 0.25, false, { key: "on", up: Math.floor(now / 650) % 2 === 1 });
  bmTop(ui, bmMon(ui, u.s), "Lv" + u.l, "#ffe25a");
  bmText(ui, "ty", -0.03, 0.452, 0.04, 0.32, bmTypes(ui, u.s), "#ffffff", "left"); bmText(ui, "na", -0.03, 0.402, 0.038, 0.32, t("Nature: ", "性格: ") + bmW(t, BM_NATURES[u.n]), "#ffd860", "left");
  bmStatLines(ui, u, -0.03, 0.345, 0.05);
  n = bmNeed(u.l); gt(ui, "xt", -0.03, 0.197, 0.034, u.l < BM_TOP ? t("next Lv: ", "つぎのLvまで ") + pfmt(bmNeed(u.l + 1) - u.x) : "MAX", "#a8dcff", "left"); bmBar(ui, "xb", 0, 0.158, 0.58, 0.012, (u.x - n) / (bmNeed(u.l + 1) - n), "#38b6ff");
  for (i = 0; i < 4; i++) {
    m = BM_MOVES[u.m[i]]; x = i % 2 ? 0.148 : -0.148; y = 0.09 - (i >> 1) * 0.1;
    gq(ui, "m" + i, x, y, 0.284, 0.09, m ? BM_TYPES[m.ty][2] : BM_CARD, 0, "moves:" + i, "[" + t("CHANGE MOVES", "技を変更") + "]");
    bmText(ui, "m" + i, x, y, 0.042, 0.268, m ? bmW(t, m.n) + " " + tagInk("#fff2cc") + u.p[i] + (snsEm(bmW(t, m.n) + u.p[i] + m.pp) > 9 ? "" : "/" + m.pp) : t("(empty)", "(あき)"), "#ffffff");
  }
  if (V.note) bmText(ui, "nt", 0, -0.085, 0.038, 0.58, V.note, "#ffd860");
  gb(ui, "a", -0.148, -0.175, 0.284, 0.115, "#a83a6a", t("CHANGE NATURE", "性格を変更"), "nature", 0.05); gb(ui, "b", 0.148, -0.175, 0.284, 0.115, BM_BLUE, t("CHANGE MOVES", "技を変更"), "moves", 0.05);
  if (V.box) { gb(ui, "c", -0.148, -0.305, 0.284, 0.115, BM_GO, t("TO MY TEAM", "手持ちに入れる"), "take", 0.05); gb(ui, "d", 0.148, -0.305, 0.284, 0.115, BM_RED, V.sure === "free" ? t("REALLY?", "本当に にがす?") : t("LET IT GO", "にがす"), "free", 0.05); }
  else { gb(ui, "c", -0.148, -0.305, 0.284, 0.115, BM_GO, t("FIRST IN TEAM", "先頭にする"), "first", 0.05); gb(ui, "d", 0.148, -0.305, 0.284, 0.115, BM_BROWN, t("TO THE BOX", "ボックスへ"), "put", 0.05); }
  gb(ui, "e", 0, -0.42, 0.58, 0.085, BM_GRAY, t("NEXT ONE", "つぎの ブロモン"), "whonext", 0.046);
  bmBack(ui);
}
function bmNatureView(ui, G, V) {
  var u = bmHim(G, V), t = ui.t, per = 5, pages = Math.ceil(BM_NATURES.length / per), i, n, y;
  bmTop(ui, t("Change nature", "性格を変更"), t("free", "無料"), "#7be495");
  gq(ui, "bg", -0.2, 0.36, 0.18, 0.2, BM_LOOK[G.a][0], 0.001); drawBlokemonSprite(ui, u.s, -0.2, 0.272, 0.17, false, { key: "na" });
  bmText(ui, "nm", -0.09, 0.44, 0.044, 0.38, t("Now: ", "いまの性格: ") + bmW(t, BM_NATURES[u.n]), "#ffd860", "left"); bmStatLines(ui, u, -0.09, 0.385, 0.05);
  for (i = 0; i < per; i++) {
    n = V.page * per + i; y = 0.195 - i * 0.117;
    if (!BM_NATURES[n]) break;
    gq(ui, "c" + i, 0, y, 0.59, 0.107, u.n === n ? "#1f5a3a" : BM_CARD, 0, "nat:" + n, "[" + bmW(t, BM_NATURES[n]) + "]");
    bmText(ui, "n" + i, -0.28, y, 0.046, 0.21, bmW(t, BM_NATURES[n]), "#ffffff", "left"); bmText(ui, "e" + i, 0.285, y, 0.038, 0.33, bmNatInk(ui, n), "#ffffff", "right");
  }
  bmPages(ui, -0.425, V.page, pages); bmBack(ui);
}
function bmPages(ui, y, n, all) {                             // the page before, the next page
  if (all < 2) return;
  gb(ui, "p1", -0.2, y, 0.18, 0.085, BM_BLUE, ui.t("BEFORE", "まえ"), "page:-1:" + all, 0.046); gb(ui, "p2", 0.097, y, 0.386, 0.085, BM_BLUE, ui.t("NEXT PAGE ", "つぎのページ ") + (n + 1) + "/" + all, "page:1:" + all, 0.046);
}
function bmMoveInfo(ui, m) { var t = ui.t; return m.k === "x" ? t("status", "変化") : (m.k === "p" ? t("phys ", "物理 ") : t("spec ", "特殊 ")) + t("pow", "威力") + (m.pow > 1 ? m.pow : "?"); }
function bmMoveHint(ui, m) {                                 // what a move does besides damage
  var t = ui.t, f = m.fx, c = f.charAt(0), v = f.slice(1), q = f.split(":"), i, out;
  if (!f) return m.k === "x" ? "" : t("damage only", "追加効果なし");
  if ("PZBS".indexOf(c) >= 0) return bmW(t, BM_STATUS["PZBS".indexOf(c) + 1]) + " " + v + "%";
  if (q[0].indexOf("/") > 0) return t("attacks, SPD+2 defenses-1", "攻撃 特攻 速さ+2 防御 特防-1");
  if (c === "u" || c === "d" || c === "o") { out = ""; for (i = 1; i < q[0].length; i += 2) out += (out ? " " : "") + bmW(t, BM_SHORT[" adces".indexOf(q[0].charAt(i))]) + (c === "u" ? "+" : "-") + q[0].charAt(i + 1); return (c === "d" ? t("foe ", "相手の ") : t("own ", "自分の ")) + out + (q[1] ? " " + q[1] + "%" : ""); }
  if (f === "w0") return t("cures its status", "状態異常を 治す");
  i = "RLNsTDMCX".indexOf(c); if (i >= 0) return [t("5 turns: half physical damage", "5ターン 物理ダメージ半分"), t("5 turns: half special damage", "5ターン 特殊ダメージ半分"), t("5 turns: no status", "5ターン 状態異常を 防ぐ"), t("a double takes the hits", "HPを使い みがわりを出す"), t("5 turns: slower acts first", "5ターン おそい方が 先に動く"), t("half HP, ATK to the top", "HPを半分使い 攻撃が最大に"), t("any move at random", "どれかの技が ランダムに出る"), t("copies the foe's changes", "相手の 能力変化を コピー"), t("swaps changes: ", "能力変化を 入れかえ: ") + (v === "13" ? t("ATKs", "攻撃") : v === "24" ? t("DEFs", "防御") : t("all", "全部"))][i];
  if (c === "t") return v + t(" hits", "回 当たる"); if (c === "j") return t("always ", "いつも ") + v + t(" damage", "ダメージ");
  i = "vibeaAH".indexOf(c); if (i >= 0) return [t("halves the HP", "相手のHPを 半分にする"), t("strong with few HP", "HPが 少ないほど 強い"), t("rests a turn after it", "つぎのターン 動けない"), t("you faint too", "自分も たおれる"), t("1 turn to gather power", "1ターン ためて 攻撃"), t("hides, then hits", "1ターン かくれて 攻撃"), t("weaker with few HP", "HPが へると 弱くなる")][i];
  if (c === "w") return t("cures, HP +", "状態異常を 治す HP+") + v + "%";
  i = "glnzy".indexOf(c); if (i >= 0) return [t("blocks attacks for a turn", "1ターン 攻撃を 防ぐ"), t("takes HP every turn", "毎ターン HPを うばう"), t("resets all stat changes", "能力の変化を 元に戻す"), t("full HP, sleeps 2 turns", "全回復して 2ターン ねむる"), t("x2 on a sick foe", "状態異常の 相手に 2倍")][i];
  return c === "q" ? t("acts first", "先に 攻撃できる") : c === "c" ? t("many critical hits", "急所に 当たりやすい") : c === "f" ? t("flinch ", "ひるみ ") + v + "%" : c === "r" ? t("hurts itself ", "反動 ") + v + "%" : c === "k" ? t("drains HP", "HPを すいとる") : c === "h" ? t("heals ", "HP回復 ") + v + "%" : t("2-5 hits", "2-5回 当たる");
}
function bmMovesView(ui, G, V) {
  var u = bmHim(G, V), t = ui.t, P = bmPool(u).filter(function (q) { q = BM_MOVES[q[0]]; return (!V.kind || q.k === V.kind) && (V.ty === undefined || q.ty === V.ty); }), per = 4, pages = Math.ceil(P.length / per), i, m, x, y, q, on;
  V.page = Math.max(0, Math.min(V.page || 0, pages - 1));
  bmTop(ui, V.note ? tagInk("#ffd860") + V.note : t("Moves of ", "技を変更: ") + tagInk("#ffe25a") + bmMon(ui, u.s));
  for (i = 0; i < 4; i++) {
    m = BM_MOVES[u.m[i]]; x = i % 2 ? 0.148 : -0.148; y = 0.425 - (i >> 1) * 0.098;
    if (V.slot === i) gq(ui, "sl", x, y, 0.296, 0.097, "#ffffff", -0.002);
    gq(ui, "m" + i, x, y, 0.28, 0.084, m ? BM_TYPES[m.ty][2] : "#3a3a42", 0, "slot:" + i, "[" + (m ? bmW(t, m.n) : "-") + "]"); bmText(ui, "m" + i, x, y, 0.044, 0.265, m ? bmW(t, m.n) : t("(empty)", "(あき)"), "#ffffff");
  }
  gb(ui, "fk", -0.148, 0.237, 0.284, 0.07, V.kind ? BM_GO : BM_GRAY, t("KIND: ", "種類: ") + (V.kind === "p" ? t("PHYS", "物理") : V.kind === "s" ? t("SPEC", "特殊") : V.kind ? t("STATUS", "変化") : t("ALL", "全部")), "kind", 0.044);      // every click: the next one
  gb(ui, "ft", 0.148, 0.237, 0.284, 0.07, V.ty === undefined ? BM_GRAY : BM_TYPES[V.ty][2], t("TYPE: ", "タイプ: ") + (V.ty === undefined ? t("ALL", "全部") : bmW(t, BM_TYPES[V.ty])), "kty", 0.044);
  for (i = 0; i < per; i++) {
    q = P[V.page * per + i]; y = 0.127 - i * 0.138;
    if (!q) break;
    m = BM_MOVES[q[0]]; on = u.m.indexOf(m.id) >= 0;
    gq(ui, "c" + i, 0, y, 0.59, 0.131, on ? "#1f5a3a" : BM_CARD, 0, "learn:" + m.id, "[" + bmW(t, m.n) + "]"); gq(ui, "k" + i, -0.277, y, 0.02, 0.12, BM_TYPES[m.ty][3], 0.015, "learn:" + m.id, "[OK]");
    bmText(ui, "n" + i, -0.255, y + 0.042, 0.045, 0.54, bmW(t, m.n) + "  " + tagInk(BM_TYPES[m.ty][3]) + bmW(t, BM_TYPES[m.ty]) + (on ? tagInk("#9cf0b4") + t("  (in use)", "  使用中") : ""), "#ffffff", "left");
    bmText(ui, "t" + i, -0.255, y - 0.001, 0.038, 0.54, bmMoveInfo(ui, m) + (m.acc ? t(" acc", " 命中") + m.acc : "") + " PP" + m.pp, "#dbe5ec", "left");
    bmText(ui, "e" + i, -0.255, y - 0.041, 0.038, 0.54, tagInk("#ffe08a") + bmMoveHint(ui, m) + "  " + tagInk("#9ad0ff") + (q[1] ? "Lv" + q[1] : t("machine", "マシン")), "#dbe5ec", "left");
  }
  bmPages(ui, -0.43, V.page, pages); bmBack(ui);
}
function bmBoxView(ui, G, V) {
  var t = ui.t, pages = Math.max(1, Math.ceil(G.X.length / 8)), i, u, n, x, y;
  V.page = Math.min(V.page || 0, pages - 1);
  bmTop(ui, t("Computer: box", "パソコン: ボックス"), G.X.length + "/" + BM_BOX);
  if (!G.X.length) bmLines(ui, "no", t("The box is empty.|When your team is full, new ones come here.", "ボックスは からっぽです。|手持ちが6体のとき、つかまえた|ブロモンが ここに入ります。"), 0.15, 0.065, 0.044, 14);
  for (i = 0; i < 8; i++) {
    n = V.page * 8 + i; u = G.X[n]; x = i % 2 ? 0.148 : -0.148; y = 0.39 - (i >> 1) * 0.182;
    if (!u) break;
    gq(ui, "c" + i, x, y, 0.284, 0.172, BM_TYPES[BM_DEX[u.s].ty[0]][2], 0, "x:" + n, "[" + bmMon(ui, u.s) + "]"); drawBlokemonSprite(ui, u.s, x - 0.075, y - 0.078, 0.108, false, { key: "i" + i, most: 5, btn: "x:" + n });
    bmText(ui, "n" + i, x, y + 0.055, 0.044, 0.268, bmMon(ui, u.s), "#ffffff"); gt(ui, "l" + i, x + 0.06, y - 0.03, 0.044, "Lv" + u.l, "#ffe25a");
  }
  bmText(ui, "h", 0, -0.33, 0.036, 0.58, V.note || t("Click one: look, change, put into the team", "クリック: くわしく見る・手持ちに入れる"), "#dbe5ec");
  bmPages(ui, -0.42, V.page, pages); bmBack(ui);
}
function bmDexView(ui, G, V, now) {
  var t = ui.t, s = V.dex, D = BM_DEX[s], k = Number(G.dx.charAt(s)), no = ("00" + (s + 1)).slice(-3), W = bmWhere(s), e;
  bmTop(ui, t("Book", "図鑑") + " No." + no, t("caught ", "捕獲 ") + bmCount(G, 2) + " / " + t("seen ", "発見 ") + bmCount(G, 1));
  gq(ui, "bg", 0, 0.29, 0.59, 0.36, BM_LOOK[W.length ? W[0] : 0][0], 0.001); gq(ui, "bf", 0, 0.14, 0.59, 0.06, BM_LOOK[W.length ? W[0] : 0][1], 0.005);
  drawBlokemonSprite(ui, s, 0, 0.13, 0.32, V.back, { key: "dx", tint: k ? null : "#141418", up: k > 0 && Math.floor(now / 650) % 2 === 1 });
  bmText(ui, "nm", 0, 0.068, 0.056, 0.57, k ? bmMon(ui, s) : "? ? ?", "#ffffff"); if (k) bmText(ui, "ty", 0, 0.008, 0.042, 0.5, bmTypes(ui, s), "#ffffff");
  e = k > 1 ? bmW(t, D.d) : k ? t("Catch it to read more.", "つかまえると 説明が 読めます。") : t("Not found yet.", "まだ 見つけていません。");
  bmLines(ui, "de", e, -0.08, 0.052, t(0.037, 0.042), t(15.4, 13.6), "#ffffff");
  bmText(ui, "ev", 0, -0.166, 0.038, 0.58, k && D.ev ? t("Evolves at Lv ", "進化: レベル ") + D.ev : k ? t("Does not evolve", "これ以上 進化しない") : "", "#7be495");
  bmText(ui, "wh", 0, -0.212, 0.038, 0.58, W.length ? t("Lives: ", "すみか: ") + W.slice(0, 3).map(function (a) { return a > bmOpenTo(G) ? "???" : bmW(t, BM_AREAS[a].n); }).filter(function (q, i, L) { return L.indexOf(q) === i; }).join(", ") : t("Only by evolution", "進化で あらわれる"), "#ffd860");
  gb(ui, "a", -0.222, -0.3, 0.135, 0.11, BM_BLUE, "-10", "dx:-10", 0.05); gb(ui, "b", -0.074, -0.3, 0.135, 0.11, BM_BLUE, "<", "dx:-1", 0.06); gb(ui, "c", 0.074, -0.3, 0.135, 0.11, BM_BLUE, ">", "dx:1", 0.06); gb(ui, "d", 0.222, -0.3, 0.135, 0.11, BM_BLUE, "+10", "dx:10", 0.05);
  gb(ui, "t", 0, -0.42, 0.58, 0.09, BM_GRAY, V.back ? t("SHOW THE FRONT", "前から見る") : t("SHOW THE BACK", "後ろから見る"), "turn", 0.046); bmBack(ui);
}
function bmOtherView(ui, G, V) {
  var t = ui.t, h = G.hf[0];
  bmTop(ui, t("Other", "その他"));
  [0, 4].forEach(function (k) { if (k < Math.max(1, G.b)) bmText(ui, "a" + k, 0, k ? 0.39 : 0.445, 0.044, 0.57, (k ? "" : t("Badges: ", "バッジ: ")) + (G.b ? BM_BADGES.slice(k, Math.min(k + 4, G.b)).map(function (q) { return bmW(t, q); }).join("  ") : "-"), "#ffd860"); });
  bmText(ui, "b", 0, 0.33, 0.044, 0.57, t("League wins: ", "殿堂入り: ") + G.lg + t("", "回") + (h ? "   " + phoneDate(h.t, ui.pid).slice(0, 10) : ""), "#ffffff"); bmText(ui, "c", 0, 0.27, 0.044, 0.57, t("Online: ", "通信対戦: ") + G.w + t(" won ", "勝 ") + G.l + t(" lost", "敗"), "#ffffff");
  gb(ui, "mu", 0, 0.14, 0.58, 0.12, BM_BLUE, t("MUSIC: ", "音楽: ") + (G.mu ? "ON" : "OFF"), "music", 0.054); gb(ui, "ha", 0, 0.0, 0.58, 0.12, h ? "#8a5a00" : BM_GRAY, t("HALL OF FAME", "殿堂入りの記録"), "hall", 0.054);
  gb(ui, "ne", 0, -0.14, 0.58, 0.12, BM_RED, V.sure === "new" ? t("REALLY? Everything is lost", "本当に? 今の記録は消えます") : t("START AGAIN", "はじめから やり直す"), "new", 0.05); bmText(ui, "s", 0, -0.26, 0.04, 0.57, V.note || t("The game is saved by itself", "自動で セーブされています"), "#7be495"); bmBack(ui);
}
// ---- Center, shop, bag -----------------------------------------------------------------------------------------------------------
function bmCenterView(ui, G, V, now) {
  var t = ui.t;
  bmTop(ui, t("Blokemon Center", "ブロモンセンター"));
  gq(ui, "wa", 0, 0.29, 0.61, 0.34, "#f4d8e2", -0.003); gq(ui, "fl", 0, 0.13, 0.61, 0.05, "#c06a88", 0.003); gq(ui, "cr", 0, 0.39, 0.12, 0.036, "#e03a5a", 0.004); gq(ui, "cq", 0, 0.39, 0.036, 0.12, "#e03a5a", 0.0045);
  G.P.slice(0, 2).forEach(function (u, i) { drawBlokemonSprite(ui, u.s, i ? 0.17 : -0.17, 0.12, 0.22, false, { key: "ce" + i, up: Math.floor(now / 500) % 2 === i }); });
  bmText(ui, "n", 0, 0.06, 0.044, 0.58, V.note || t("Welcome! What can I do for you?", "ようこそ! ご用は なんですか?"), V.note ? "#7be495" : "#ffffff");
  gb(ui, "a", 0, -0.045, 0.58, 0.125, "#a83a6a", t("HEAL EVERYBODY", "全回復"), "heal", 0.062); gb(ui, "b", 0, -0.185, 0.58, 0.125, BM_BLUE, t("TRAINING: NATURE / MOVES", "育成・調整 (性格 / 技)"), "team", 0.054); gb(ui, "c", 0, -0.325, 0.58, 0.125, BM_TEAL, t("COMPUTER (BOX)", "パソコン (ボックス)"), "box", 0.054); bmBack(ui);
}
function bmGoods(ui, G, V, shop) {                            // the 8 items, for sale or in the bag
  var t = ui.t, i, I, x, y, b = V.B, c, ok;
  for (i = 0; i < 8; i++) {
    I = BM_ITEMS[i]; c = I[3].charAt(0); x = i % 2 ? 0.148 : -0.148; y = 0.375 - (i >> 1) * 0.165; ok = shop ? G.m >= I[0] * (V.many || 1) : G.it[i] > 0 && (b ? c !== "o" || b.k === "wild" : c !== "o");
    gq(ui, "c" + i, x, y, 0.284, 0.155, ok ? BM_CARD : "#17181c", 0, (shop ? "buy:" : "use:") + i, "[" + t(I[1], I[2]) + "]"); bmItemArt(ui, "a" + i, i, x - 0.1, y - 0.022, 0.06);
    bmText(ui, "n" + i, x, y + 0.045, 0.042, 0.27, t(I[1], I[2]), ok ? "#ffffff" : "#aab0ba"); bmText(ui, "p" + i, x + 0.13, y - 0.027, 0.04, 0.17, (shop ? tagInk("#ffe25a") + bmG0(I[0] * (V.many || 1)) + tagInk("#dbe5ec") + "  " : "") + "x" + G.it[i], "#ffffff", "right");
  }
}
function bmShopView(ui, G, V) {
  var t = ui.t;
  bmTop(ui, t("Shop", "ショップ"), bmG0(G.m), "#ffe25a"); bmGoods(ui, G, V, true);
  bmText(ui, "nt", 0, -0.235, 0.042, 0.58, V.note || t("Click = buy", "クリックで 買う"), V.note ? "#ffd860" : "#dbe5ec");
  [1, 5, 10].forEach(function (n, i) { gb(ui, "q" + i, -0.197 + i * 0.197, -0.33, 0.185, 0.1, (V.many || 1) === n ? BM_GO : BM_GRAY, "x" + n, "many:" + n, 0.056); }); bmBack(ui);
}
function bmBagView(ui, G, V) {
  var t = ui.t;
  bmTop(ui, t("Bag", "バッグ"), V.B && V.view === "fight" ? t("one item per turn", "1ターンに 1つ") : "", "#c3c8d2"); bmGoods(ui, G, V, false);
  if (V.note) bmText(ui, "nt", 0, -0.25, 0.042, 0.58, V.note, "#ffd860"); else bmLines(ui, "nt", t("Balls catch wild ones: make them weak first.|Potions heal your team.", "ボールは 野生のブロモンに。|弱らせてから 投げよう!|くすりは 手持ちに 使えます。"), -0.31, 0.058, 0.042, 15, "#dbe5ec");
  bmBack(ui);
}
// ---- What happens after a battle -----------------------------------------------------------------------------------------------------
function bmCaughtView(ui, G, V, now) {
  var q = V.item, s = q[1], t = ui.t;
  bmTop(ui, q[3] ? t("New in the book!", "図鑑に 登録しました!") : t("Caught!", "つかまえた!")); bmScene(ui, G.a, 0.27, 0.42, 3); drawBlokemonSprite(ui, s, 0, 0.1, 0.34, false, { key: "ca", up: Math.floor(now / 400) % 2 === 1 });
  bmText(ui, "n", 0, 0.0, 0.066, 0.57, bmMon(ui, s), "#ffffff"); bmText(ui, "t", 0, -0.065, 0.046, 0.5, bmTypes(ui, s), "#ffffff"); bmLines(ui, "d", bmW(t, BM_DEX[s].d), -0.16, 0.055, 0.044, 13, "#ffffff");
  bmText(ui, "w", 0, -0.275, 0.042, 0.57, q[2] === "party" ? t("It joins your team.", "手持ちに 加わった!") : q[2] ? t("It was sent to the box.", "ボックスに 送られた!") : t("The box is full. It went home.", "ボックスが いっぱい! にがしてしまった..."), "#7be495"); gb(ui, "ok", 0, -0.42, 0.575, 0.13, BM_GO, t("OK", "OK"), "ok", 0.064);
}
function bmWonView(ui, G, V) {
  var q = V.item, t = ui.t;
  bmText(ui, "w", 0, 0.36, 0.12, 0.56, t("YOU WIN!", "勝利!"), "#ffe25a"); bmBox(ui, "b", 0, 0.14, 0.57, 0.22); bmText(ui, "n", -0.26, 0.205, 0.044, 0.5, bmW(t, q[1]), "#ffd860", "left"); bmLines(ui, "s", bmW(t, q[2]), 0.115, 0.058, 0.05, 11.4);
  bmText(ui, "m", 0, -0.09, 0.064, 0.55, "+" + bmG0(q[3]), "#7be495"); gb(ui, "ok", 0, -0.32, 0.575, 0.14, BM_GO, t("OK", "OK"), "ok", 0.064);
}
function bmBadgeView(ui, G, V, now) {
  var a = V.item[1], c = BM_TYPES[BM_AREAS[a].ty], t = ui.t, k = Math.floor(now / 300) % 2 ? 1 : 1.08;
  gq(ui, "a", 0, 0.27, 0.2 * k, 0.3 * k, c[3], 0.004); gq(ui, "b", 0, 0.27, 0.3 * k, 0.2 * k, c[3], 0.005); gq(ui, "c", 0, 0.27, 0.18, 0.18, c[2], 0.012); gq(ui, "d", 0, 0.27, 0.07, 0.07, "#ffffff", 0.018);
  bmText(ui, "n", 0, 0.03, 0.068, 0.57, bmW(t, BM_BADGES[a]) + t(" Badge", "バッジ"), "#ffffff"); bmText(ui, "s", 0, -0.05, 0.044, 0.57, t("Badge " + (a + 1) + " of 8!", "8個のうち " + (a + 1) + "個目の バッジ!"), "#ffd860"); if (a < 7) bmText(ui, "o", 0, -0.12, 0.042, 0.57, t("Open now: ", "行けるように なった: ") + bmW(t, BM_AREAS[a + 1].n), "#7be495");
  gb(ui, "ok", 0, -0.32, 0.575, 0.14, BM_GO, t("OK", "OK"), "ok", 0.064);
}
function bmEvoView(ui, G, V, now) {                          // its outline blinks between both shapes, then the new one is there
  var q = V.item, t = ui.t, p = now - V.at, done = p > 2700, s = done || Math.floor(p / Math.max(130, 420 - p / 9)) % 2 ? q[2] : q[1];
  if (done && !V.item.said) { V.item.said = true; gSound(ui, "trumpetFlare", 0.4); }
  gq(ui, "bg", 0, 0.2, 0.61, 0.62, done ? "#3a4a8a" : "#181a2e", -0.004); gq(ui, "gl", 0, 0.2, 0.4, 0.44, done ? "#5a78c8" : "#262a4a", -0.001);
  drawBlokemonSprite(ui, s, 0, 0.0, 0.38, false, { key: "ev", tint: done ? null : "#f4f8ff" });
  bmLines(ui, "m", done ? t(bmMon(ui, q[1]) + " became " + bmMon(ui, q[2]) + "!", bmMon(ui, q[1]) + "は|" + bmMon(ui, q[2]) + "に 進化した!") : t("What? " + bmMon(ui, q[1]) + " is evolving!", "おや? " + bmMon(ui, q[1]) + "の|ようすが...!"), -0.2, 0.07, 0.056, 10.6);
  if (done) gb(ui, "ok", 0, -0.42, 0.575, 0.13, BM_GO, "OK", "ok", 0.064);
}
function bmLostView(ui, G, V) {
  var t = ui.t;
  bmText(ui, "a", 0, 0.3, 0.08, 0.57, t("Your team fainted", "全員 たおれてしまった..."), "#ff9a90"); bmLines(ui, "b", t("You ran to the Center. Everybody is healed.", "いそいで センターへ 運んだ。|みんな 元気になった!"), 0.12, 0.065, 0.046, 12.4); bmText(ui, "c", 0, -0.02, 0.05, 0.5, "-" + bmG0(V.item[1]), "#ffd860");
  bmText(ui, "d", 0, -0.1, 0.038, 0.58, t("Tip: use moves of the right type", "ヒント: 相性のよい技で 戦おう"), "#c3c8d2"); gb(ui, "ok", 0, -0.32, 0.575, 0.14, BM_GO, "OK", "ok", 0.064);
}
function bmLeagueView(ui, G, V) {
  var t = ui.t, n = G.le || 1, q = BM_LEAGUE[n - 1].split("|"), i;
  bmTop(ui, t("Blokemon League", "ブロモンリーグ"), n + "/5"); bmScene(ui, 9, 0.29, 0.36, 3); drawBlokemonSprite(ui, bmTeam(G, q[2])[0].s, 0, 0.14, 0.27, false, { key: "le" });
  for (i = 0; i < 5; i++) gq(ui, "d" + i, -0.12 + i * 0.06, 0.075, 0.045, 0.026, i < n - 1 ? "#7be495" : i === n - 1 ? "#ffe25a" : "#3a3f48", 0.004);
  bmText(ui, "a", 0, 0.015, 0.05, 0.57, V.note || t("Next: " + q[0], "つぎの相手: " + q[1]), V.note ? "#ffd860" : "#ffffff");
  gb(ui, "f", 0, -0.09, 0.58, 0.13, BM_RED, t("BATTLE", "戦う"), "lgo", 0.064); gb(ui, "t", -0.148, -0.225, 0.284, 0.115, BM_TEAL, t("TEAM", "手持ち"), "team", 0.054); gb(ui, "b", 0.148, -0.225, 0.284, 0.115, "#8a5a00", t("BAG", "バッグ"), "bag", 0.054);
  bmText(ui, "h", 0, -0.32, 0.036, 0.58, t("5 battles. Leaving = start from the first", "5連戦。やめると 最初からです"), "#dbe5ec"); gb(ui, "x", 0, -0.42, 0.58, 0.09, BM_GRAY, G.le ? V.sure === "leave" ? t("REALLY LEAVE?", "本当に やめる?") : t("LEAVE THE LEAGUE", "リーグを やめる") : t("BACK", "戻る"), "leave", 0.05);
}
function bmHallView(ui, G, V, now) {                          // the winners one after another, like a film
  var h = G.hf[V.hi || 0], t = ui.t, n = Math.floor((now - V.at) / 1900) % h.T.length, q = h.T[n], k = Math.floor(now / 250) % 2;
  bmText(ui, "a", 0, 0.49, 0.07, 0.57, t("HALL OF FAME", "殿堂入り!"), k ? "#ffe25a" : "#fff6c0"); bmScene(ui, 9, 0.24, 0.4, 3); drawBlokemonSprite(ui, q[0], 0, 0.08, 0.34, false, { key: "ha", up: k === 1 });
  bmText(ui, "n", 0, 0.0, 0.056, 0.57, bmMon(ui, q[0]) + "  Lv" + q[1], "#ffffff");
  h.T.forEach(function (z, i) { gq(ui, "d" + i, -0.15 + i * 0.06, -0.055, 0.045, 0.026, i === n ? "#ffe25a" : BM_TYPES[BM_DEX[z[0]].ty[0]][2], 0.004); });
  bmText(ui, "c", 0, -0.125, 0.046, 0.57, t("Champion ", "チャンピオン ") + snsCut(pname(ui.pid), 12), "#ffd860"); bmText(ui, "d", 0, -0.19, 0.04, 0.57, t("Win No. ", "") + h.n + t("", "回目  ") + "  " + phoneDate(h.t, ui.pid), "#dbe5ec");
  if (V.item && V.item[0] === "hall" && G.lg === 1) bmText(ui, "e", 0, -0.25, 0.042, 0.57, t("Game clear! Thank you for playing!", "ゲームクリア! 遊んでくれて ありがとう!"), "#7be495");
  gb(ui, "ok", 0, -0.4, 0.575, 0.13, BM_GO, "OK", "ok", 0.064);
}

// ---- Which screen, music, the app ---------------------------------------------------------------------------------------------------------
var BM_VIEWS = { field: bmFieldView, team: bmTeamView, use: bmTeamView, one: bmOneView, nature: bmNatureView, moves: bmMovesView, box: bmBoxView, dex: bmDexView, other: bmOtherView, center: bmCenterView, shop: bmShopView, bag: bmBagView, caught: bmCaughtView, won: bmWonView, badge: bmBadgeView, evo: bmEvoView, lost: bmLostView, league: bmLeagueView, hall: bmHallView };
function bmMusic(pid, song) {                                 // null = what was there before
  var V = bmV(pid);
  if (V.song === song || !V.song && !song) return;
  psafe(function () { if (!V.song) V.was = api.getClientOption(pid, "music"); api.setClientOption(pid, "music", song || V.was || null); }, null);
  V.song = song;
}
function bmDraw(ui, now) {
  var pid = ui.pid, st = ui.state, G = bmG(pid), V = bmV(pid), v, t = ui.t;
  st.N = st.N || {}; st.dirty = false;
  if (gFew(pid)) { gBegin(st); bmText(ui, "f1", 0, 0.1, 0.05, 0.57, t("Too many phones are open", "開いているスマホが多すぎます"), "#ffd860"); bmText(ui, "f2", 0, 0.03, 0.04, 0.57, t("Open it again in a moment", "少し待ってから開き直してください"), "#ffffff"); gFlush(ui); st.drawn = now; return; }
  if (G && BM_CALL[pid] && /^(title|field|center|shop|team|vs|other|dex|box|bag)$/.test(V.view)) V.view = "asked";
  if (V.view === "fight" && V.B) bmPlay(ui, G, V, now);
  if (!PHONES[pid]) return;
  v = V.view; gBegin(st);
  if (!G && !/^(start|tale)$/.test(v)) v = V.view = "title";
  if (G) bmMusic(pid, !G.mu || !PD(pid).sound || v === "title" ? null : V.B && V.B.k !== "wild" || V.lea ? BM_BATTLE_SONG : BM_SONGS[G.a]);
  if (v === "tale") bmTaleView(ui, G, V); else if (v === "start") bmStarterView(ui, G, V, now); else if (v === "title") bmTitleView(ui, G, V, now);
  else if (BM_VS_VIEWS[v]) BM_VS_VIEWS[v](ui, G, V, now);
  else if (v === "fight" && V.B) { if (V.B.over === null && !(V.q < V.B.E.length || now < V.next) && !(V.B.k === "vs" && V.B.act[V.me]) && /^(sw|bag|use)$/.test(V.sub)) (V.sub === "bag" ? bmBagView : bmTeamView)(ui, G, V, now); else bmFightView(ui, G, V, now); }
  else (BM_VIEWS[v] || bmFieldView)(ui, G, V, now);
  gFlush(ui); st.drawn = now;
  if (V.bl && V.view === "fight") { bmBlink(ui, V, "fo", V.bl[1 - V.me]); bmBlink(ui, V, "me", V.bl[V.me]); }
}
registerApp({
  id: "rpg", name: "Blokemon", jp: "ブロモン", word: "BLOKEMON", wordJp: "ブロモン", iconColor: "#e07a24",
  icon: [0, 0.19, 0.62, 0.26, "#ff9a40"],
  defaultInstalled: false, price: 0, realText: true, fast: true,
  description: "Catch, raise and battle 60 kinds.", descJp: "つかまえて育てて対戦! 全60種",
  onNote: function (pid, ui) { ui.state.dirty = true; },
  render: function (pid, ui) {
    var V = bmV(pid);
    ui.state.N = {}; V.off = {}; bmCatchUp(ui, V);
    psafe(function () { bmDraw(ui, Date.now()); }, null);
    ui.hud([ui.t("Blokemon", "ブロモン"), ui.t("It is saved by itself.", "自動でセーブされます。")]);
  },
  onFrame: function (pid, ui, now) {
    var st = ui.state, V = bmV(pid), v = V.view, B = V.B, run = v === "fight" && B && (V.q < B.E.length || now < V.next);
    if (st.run !== run) { st.run = run; st.dirty = true; }      // the buttons are there at once
    if (!st.N || !(st.dirty || now - st.drawn >= (run || v === "evo" && now - V.at < 3000 ? 100 : v === "fight" || v === "badge" || v === "hall" || v === "title" || v === "wait" ? 300 : v === "nature" || v === "moves" || v === "shop" || v === "bag" ? 1500 : 650))) return;
    bmDraw(ui, now);
  },
  onLeave: function (ph) { var V = bmV(ph.pid); if (V.view === "wait") bmVsStop(ph.pid); bmSave(ph.pid); bmMusic(ph.pid, null); },
  onClick: function (pid, btn, ui) { ui.state.dirty = true; bmClick(pid, btn, ui); return false; }
});
function bmClick(pid, btn, ui) {
  var G = bmG(pid), V = bmV(pid), v = V.view, p = btn.split(":"), k = p[0], n = Number(p[1]), t = ui.t, u, i, sure = V.sure;
  V.sure = null;
  if (v === "fight" && V.B) { bmFightClick(ui, G, V, k, n, sure); return; }
  V.note = "";
  if (k === "new") { if (G && sure !== "new") { V.sure = "new"; return; } V.view = "tale"; V.tale = "start"; V.page = 0; V.pick = -1; V.todo = []; V.lea = false; return; }
  if (v === "title") { if (k === "cont") { V.view = "field"; if (G.le) { V.lea = true; V.view = "league"; } } return; }
  if (v === "tale") {
    if (k !== "ok") return;
    if (++V.page < BM_TALES[V.tale].length - 1) return;
    V.page = 0;
    if (V.tale === "start") V.view = "start";
    else if (V.tale === "rival") bmStart(ui, G, V, "trainer", [bmMake([3, 6, 0][G.st], 5)], { who: BM_REN, kind: "rival", smart: 0.3, prize: 500, bye: ["What? I lost?! I will train!", "なに! 負けた!? もっと特訓だ!"] });
    else bmNext(ui, G, V);
    return;
  }
  if (v === "start") {
    if (k === "pick") { V.pick = n; bmCry(ui, n * 3); }
    else if (k === "ok" && V.pick >= 0) { G = bmNew(pid, V.pick); bmSave(pid); V.B = null; V.view = "tale"; V.tale = "rival"; V.page = 0; gSound(ui, "jobComplete", 0.4); }
    return;
  }
  if (!G) { V.view = "title"; return; }
  if (BM_VS_VIEWS[v]) { bmVsClick(ui, G, V, k, p, sure); return; }
  if (k === "ok") { if (v === "evo" && Date.now() - V.at < 2700) return; if (v === "hall" && !(V.item && V.item[0] === "hall")) { V.view = "other"; return; } V.item = null; bmNext(ui, G, V); return; }
  if (/^(caught|won|badge|evo|lost|hall)$/.test(v)) return;
  if (k === "back") {
    V.page = 0;
    V.view = v === "nature" || v === "moves" ? "one" : v === "one" ? V.box ? "box" : "team" : v === "use" ? "bag" : v === "bag" || v === "dex" || v === "other" ? "team" : v === "box" ? "center" : V.lea ? "league" : "field";
  }
  else if (k === "grass") bmGrass(ui, G, V);
  else if (k === "trainer") bmTrainer(ui, G, V);
  else if (k === "gym") bmGym(ui, G, V);
  else if (k === "walk") bmWalk(ui, G, V, n);
  else if (k === "lgo") bmLeague(ui, G, V);
  else if (k === "leave") { if (G.le && sure !== "leave") { V.sure = "leave"; return; } G.le = 0; V.lea = false; V.view = "field"; bmSave(pid); }
  else if (k === "center" || k === "shop" || k === "team" || k === "bag" || k === "other" || k === "box" || k === "dex") { V.view = k; V.page = 0; V.box = k === "box"; if (k === "dex" && V.dex === undefined) V.dex = G.P[0].s; }
  else if (k === "vs") bmVsOpen(ui, G, V);
  else if (k === "heal") { G.P.forEach(bmFull); V.note = t("Everybody is well again!", "みんな 元気に なりました!"); gSound(ui, "magicAccent1", 0.45); bmSave(pid); }
  else if (k === "many") V.many = n;
  else if (k === "buy") {
    i = V.many || 1; u = BM_ITEMS[n];
    if (G.it[n] + i > 99) V.note = t("You cannot carry more", "これ以上 持てません"); else if (G.m < u[0] * i) V.note = t("Not enough G", "お金が 足りません");
    else { G.m -= u[0] * i; G.it[n] += i; V.note = t(u[1], u[2]) + " +" + i; gSound(ui, "tillPurchase", 0.35); bmSave(pid); }
  }
  else if (k === "use") {
    if (!(G.it[n] > 0)) V.note = t("You have none", "持っていません"); else if (n < 3) V.note = t(BM_ITEMS[n][4], BM_ITEMS[n][5]); else { V.use = n; V.view = "use"; }
  }
  else if (k === "u" && v === "use") {
    if (G.it[V.use] > 0 && bmItem(G.P[n], V.use)) { G.it[V.use]--; gSound(ui, "drink", 0.4); bmSave(pid); if (!G.it[V.use]) V.view = "bag"; } else { V.note = t("It would do nothing", "使っても 効果がありません"); V.view = "bag"; }
  }
  else if (k === "u" && G.P[n]) { V.view = "one"; V.who = n; V.box = false; }
  else if (k === "x" && G.X[n]) { V.view = "one"; V.who = n; V.box = true; }
  else if (k === "page") V.page = ((V.page || 0) + n + Number(p[2])) % Number(p[2]);
  else if (k === "dx") { V.dex = (V.dex + n + 60) % 60; V.back = false; if (G.dx.charAt(V.dex) > 0) bmCry(ui, V.dex); }
  else if (k === "turn") V.back = !V.back;
  else if (k === "music") { G.mu = G.mu ? 0 : 1; bmSave(pid); }
  else if (k === "hall") { if (G.hf.length) { V.view = "hall"; V.item = null; V.hi = 0; V.at = Date.now(); } else V.note = t("Win the league first", "まず リーグで 優勝しよう"); }
  else if (bmHim(G, V)) bmOneClick(ui, G, V, k, n, sure);
}
function bmOneClick(ui, G, V, k, n, sure) {
  var u = bmHim(G, V), t = ui.t, i;
  if (k === "nature") { V.view = k; V.page = Math.floor(u.n / 5); }
  else if (k === "moves") { V.view = k; V.page = 0; V.kind = ""; V.ty = undefined; V.slot = Math.min(n || 0, u.m.length); }
  else if (k === "nat" && BM_NATURES[n]) { bmKeep(u, function () { u.n = n; }); gSound(ui, "magicAccent1", 0.35); bmSave(ui.pid); }
  else if (k === "kind") { i = ["", "p", "s", "x"]; V.kind = i[(i.indexOf(V.kind || "") + 1) % 4]; V.page = 0; }
  else if (k === "kty") { i = [undefined]; bmPool(u).forEach(function (q) { q = BM_MOVES[q[0]].ty; if (i.indexOf(q) < 0) i.push(q); }); i.sort(function (a, b) { return a - b; }); i.unshift(i.pop()); V.ty = i[(i.indexOf(V.ty) + 1) % i.length]; V.page = 0; }
  else if (k === "slot") V.slot = Math.min(n, u.m.length);
  else if (k === "learn") {
    if (!bmPool(u).some(function (q) { return q[0] === n; })) return;
    i = u.m.indexOf(n);
    if (i === V.slot) V.note = t("It is there already", "もう そこに あります");
    else if (i >= 0) { if (V.slot < u.m.length) { u.m[i] = u.m[V.slot]; u.m[V.slot] = n; k = u.p[i]; u.p[i] = u.p[V.slot]; u.p[V.slot] = k; V.note = t("Places changed", "場所を 入れかえました"); } else V.note = t("It knows this move", "もう おぼえています"); }
    else { u.m[V.slot] = n; u.p[V.slot] = BM_MOVES[n].pp; V.note = t("Learned ", "おぼえた: ") + bmW(t, BM_MOVES[n].n) + "!"; gSound(ui, "exp_collect", 0.4); }
    bmSave(ui.pid);
  }
  else if (k === "whonext") V.who = (V.who + 1) % (V.box ? G.X : G.P).length;
  else if (k === "first") { G.P.splice(V.who, 1); G.P.unshift(u); V.who = 0; V.note = t("It fights first now", "先頭に なりました"); bmSave(ui.pid); }
  else if (k === "put") {
    if (G.le) V.note = t("Not during the league", "リーグの間は できません");
    else if (!G.P.some(function (q) { return q !== u && q.h > 0; })) V.note = t("Somebody healthy has to stay", "元気なブロモンが いなくなります");
    else if (G.X.length >= BM_BOX) V.note = t("The box is full", "ボックスが いっぱいです");
    else { G.X.push(G.P.splice(V.who, 1)[0]); V.view = "team"; gSound(ui, "chestClose", 0.3); bmSave(ui.pid); }
  }
  else if (k === "take") { if (G.le) V.note = t("Not during the league", "リーグの間は できません"); else if (G.P.length > 5) V.note = t("Your team is full (6)", "手持ちは 6体までです"); else { G.P.push(G.X.splice(V.who, 1)[0]); V.view = "box"; gSound(ui, "chestOpen", 0.3); bmSave(ui.pid); } }
  else if (k === "free") { if (sure !== "free") { V.sure = "free"; return; } G.X.splice(V.who, 1); V.view = "box"; bmSave(ui.pid); }
}
function bmFightClick(ui, G, V, k, n, sure) {
  var B = V.B, now = Date.now(), S = B.S[V.me], u = bmMe(S), t = ui.t;
  if (V.q < B.E.length || now < V.next) { V.next = now; return; }      // faster
  if (B.over !== null || B.k === "vs" && B.act[V.me]) return;
  V.note = "";
  if (B.need[V.me] && k !== "u" && k !== "giveup") return;
  if (k === "fight") { if (u.p.some(function (q) { return q > 0; })) V.sub = "mv"; else bmAct0(ui, G, V, ["mv", 0]); }
  else if (k === "swap") { V.sub = "sw"; }
  else if (k === "bag" && B.k !== "vs") V.sub = "bag";
  else if (k === "back") V.sub = V.sub === "use" ? "bag" : "cmd";
  else if ((k === "giveup" || k === "run") && B.k === "vs") { if (sure !== "giveup") { V.sure = "giveup"; return; } bmVsEnd(B, 1 - V.me, "gave"); }
  else if (k === "run") {
    if (B.k === "wild") bmAct0(ui, G, V, ["run"]); else bmSay(B, "You cannot run from this battle!", "この戦いからは にげられない!");
  }
  else if (k === "mv" && V.sub === "mv" && u.m[n] !== undefined) { if (u.p[n] > 0) bmAct0(ui, G, V, ["mv", n]); else gSound(ui, "bass", 0.2); }
  else if (k === "u" && V.sub === "sw") { if (S.T[n] && S.T[n].h > 0 && n !== S.i) bmAct0(ui, G, V, ["sw", n]); else V.note = n === S.i ? t("is fighting", "もう 戦っています") : t("cannot fight", "戦えません"); }
  else if (k === "use" && V.sub === "bag") {
    if (!(G.it[n] > 0)) V.note = t("You have none", "持っていません");
    else if (n < 3) { if (B.k !== "wild") V.note = t("Not in a battle with a trainer", "トレーナー戦では 使えません"); else if (G.P.length > 5 && G.X.length >= BM_BOX) V.note = t("The box is full", "ボックスが いっぱいです"); else bmAct0(ui, G, V, ["it", n, 0]); }
    else { V.use = n; V.sub = "use"; }
  }
  else if (k === "u" && V.sub === "use") {
    u = S.T[n];
    if (u && bmItem(bmOpen(bmPack(u)), V.use)) { gSound(ui, "drink", 0.4); bmAct0(ui, G, V, ["it", V.use, n]); } else { V.note = t("It would do nothing", "使っても 効果がありません"); V.sub = "bag"; }
  }
}
