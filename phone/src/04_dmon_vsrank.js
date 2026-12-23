// ============================================================================
// 04_dmon_vsrank.js  -  BLOKEMON: ranked battles: tiers, points, looking for somebody, both teams on one screen, the result
// ----------------------------------------------------------------------------
//   G.rk = { p points: 100 for every step, m rating in the master class, s wins in a row, w l, b best step }      step 0 beginner, 1 - 4 5 - 8 9 - 12 the three ball classes (rank 4 -> 1), 13 master
//   A win: +30 and up to +20 for wins in a row. A loss: -15, but never down to a lower class; beginners lose nothing. Master class: rating like in chess.
//   Nobody else there: a player of the computer comes (its name says CPU): fewer points, and no rating.
// ============================================================================
var BM_CLASS = [["Beginner Class", "ビギナー級", "#8a94a8"], ["Blo Ball Class", "ブロボール級", "#e07a24"], ["Silver Ball Class", "シルバーボール級", "#c3ccd8"], ["Gold Ball Class", "ゴールドボール級", "#ffd23a"], ["Master Class", "マスター級", "#b04af0"]], BM_RANKDB = "phone_rpg_rank", BM_TOPS = null;
function bmR(G) { return G.rk && G.rk.p >= 0 ? G.rk : (G.rk = { p: 0, m: 1500, s: 0, w: 0, l: 0, b: 0 }); }
function bmTier(R) { var L = Math.min(13, Math.floor(R.p / 100)), c = L ? Math.floor((L + 3) / 4) : 0; return { L: L, c: c, no: L && L < 13 ? 4 - (L - 1) % 4 : 0, g: L > 12 ? 100 : R.p % 100, m: L > 12 ? R.m : 0 }; }
function bmTierName(ui, q) { return bmW(ui.t, BM_CLASS[q.c]) + (q.no ? ui.t(" Rank ", " ランク") + q.no : "") + (q.m ? "  " + q.m : ""); }
function bmRankEnd(B, s, G, won) {                            // the points of side s
  var R = bmR(G), was = bmTier(R), p = R.p, m = R.m, e, o = B.tier[1 - s];
  if (won) { R.w++; R.s++; } else { R.l++; R.s = 0; }
  if (was.L > 12) { if (!B.cpu) { e = 1 / (1 + Math.pow(10, ((o.m || 1400) - R.m) / 400)); R.m = Math.max(1000, Math.round(R.m + 32 * ((won ? 1 : 0) - e))); } }
  else if (won) R.p = Math.min(1300, R.p + (B.cpu ? 20 : 30) + Math.min(20, (R.s - 1) * 5));
  else if (was.L) R.p = Math.max((was.c * 4 - 3) * 100, R.p - (B.cpu ? 8 : 15));
  R.b = Math.max(R.b || 0, bmTier(R).L);
  B.res[s] = { was: was, now: bmTier(R), d: was.L > 12 ? R.m - m : R.p - p, s: R.s };
  bmTopAdd(pname(B.pid[s]), R);
}
function bmTopAdd(name, R) {                                  // the list of this server: 10 names
  var L = bmTops().filter(function (q) { return q[0] !== name; });
  L.push([name, R.p, R.m]); L.sort(function (a, b) { return b[1] - a[1] || b[2] - a[2]; }); BM_TOPS = L.slice(0, 10); snsSave(BM_RANKDB, BM_TOPS);
}
function bmTops() { if (!BM_TOPS) { BM_TOPS = snsRead(BM_RANKDB); if (!Array.isArray(BM_TOPS)) BM_TOPS = []; } return BM_TOPS; }
// ---- Looking for an opponent ------------------------------------------------------------------------------------------------
function bmQueueIn(ui, G, V) {
  if (G.P.length < 3) { V.note = ui.t("You need 3 Blokemon for this", "ブロモンが 3体 いります"); return; }
  bmQueueOut(ui.pid); BM_QUEUE.push({ pid: ui.pid, at: Date.now() }); V.search = true; V.view = "wait"; V.at = Date.now(); gSound(ui, "magicAccent1", 0.3);
}
function bmQueueOut(pid) { BM_QUEUE = BM_QUEUE.filter(function (q) { return q.pid !== pid; }); }
function bmQueueTick(now) {
  var Q = BM_QUEUE = BM_QUEUE.filter(function (q) { return PPD[q.pid] && bmV(q.pid).view === "wait" && bmG(q.pid); }), a = Q[0], best = null, d = 1e9;
  if (!a) return;
  Q.slice(1).forEach(function (q) { var k = Math.abs(bmR(bmG(q.pid)).p - bmR(bmG(a.pid)).p); if (k < d) { d = k; best = q; } });
  if (best) bmPickStart(a.pid, best.pid, "rank"); else if (now - a.at > BM_ALONE_MS) bmPickStart(a.pid, null, "rank");
}
// ---- The computer as an opponent -----------------------------------------------------------------------------------------------
var BM_GOOD = [1, 3, 5, 6, 7, 8, 10, 11, 12, 15, 17, 18, 34, 36];
function bmCpu(L) {                                           // { n name, T 6 creatures of level 50, smart }: stronger with every step
  var T = [], S = [], i, u, s, q = BM_NAMES[bmRand(BM_NAMES.length)], want = 300 + L * 17, had = {};
  for (i = 0; i < BM_ALL; i++) if (!BM_DEX[i].ev && !bmLegend(i)) S.push(i);
  if (L < 4) for (i = 0; i < BM_ALL; i++) if (BM_DEX[i].ev) S.push(i);
  S.sort(function (a, b) { return Math.abs(bmTotal(BM_DEX[a]) - want) - Math.abs(bmTotal(BM_DEX[b]) - want) + Math.random() * 90 - 45; });
  while (T.length < 6) {
    s = S.shift(); u = bmMix(bmMake(s, 50, bmBest(s, 50, true)));
    if (L > 2 && Math.random() < L / 12) { i = BM_GOOD[bmRand(BM_GOOD.length)]; if (!had[i]) { u.o = i; had[i] = 1; if (i === 3 || i === 2) u.o = BM_DEX[s].b[1] > BM_DEX[s].b[3] ? 2 : 3; } }
    bmFull(u); T.push(u);
  }
  return { n: "CPU " + q[0], T: T, smart: Math.min(0.95, 0.35 + L * 0.05) };
}
function bmFits(u, e) { var k = 0; u.m.forEach(function (id) { var m = BM_MOVES[id]; if (m.pow) k = Math.max(k, bmEff(m.ty, e.s) * m.pow * (BM_DEX[u.s].ty.indexOf(m.ty) >= 0 ? 1.5 : 1)); }); BM_DEX[e.s].ty.forEach(function (ty) { k -= bmEff(ty, u.s) * 40; }); return k; }      // how good u is against e
function bmCpuPick(T, O) { return T.map(function (u, i) { return [i, O.reduce(function (a, e) { return a + bmFits(u, e); }, 0) + Math.random() * 120]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 3).map(function (q) { return q[0]; }); }
function bmCpuNext(B) { var e = bmMe(B.S[0]), best = -1, top = -1e9; B.S[1].T.forEach(function (u, i) { var k = u.h > 0 && i !== B.S[1].i ? bmFits(u, e) : -1e9; if (k > top) { top = k; best = i; } }); return best; }
// ---- Choosing 3 of both teams -------------------------------------------------------------------------------------------------------
function bmPickClick(ui, V, k, n) {
  var P = V.pk, s = V.me, L, i;
  if (!P || P.ok[s]) return;
  L = P.sel[s];
  if (k === "pk") { i = L.indexOf(n); if (i >= 0) L.splice(i, 1); else if (P.T[s][n] && L.length < bmPickNeed(P, s)) L.push(n); gSound(ui, "exp_collect", 0.25); return; }
  if (L.length < bmPickNeed(P, s)) { V.note = ui.t("Choose " + bmPickNeed(P, s) + " in order", bmPickNeed(P, s) + "体を 順番に 選んでね"); return; }
  P.ok[s] = 1; gSound(ui, "jobComplete", 0.35); P.pid.forEach(bmVsDirty); if (P.ok[1 - s]) bmPickGo(P);
}
function bmBand(ui, key, y, h, c, c2, d) { gq(ui, key + "1", 0.012 * d, y + h / 4, 0.6, h / 2, c, 0.004); gq(ui, key + "2", -0.012 * d, y - h / 4, 0.6, h / 2, c2, 0.0045); }
function bmSplash(ui, V, B, me, now) {                        // who fights against whom
  var t = ui.t, k = Math.floor(now / 200) % 2, r = B.mode === "rank";
  [1 - me, me].forEach(function (s, i) {
    var y = i ? -0.27 : 0.31;
    bmBand(ui, "b" + i, y, 0.42, i ? "#1c3a9a" : "#a01c4a", i ? "#2450c8" : "#c8285e", i ? 1 : -1); drawBlokemonSprite(ui, B.S[s].T[0].s, i ? -0.165 : 0.165, y - 0.16, 0.27, !!i, { key: "s" + i, max: 24 });
    bmText(ui, "n" + i, i ? 0.135 : -0.135, y + 0.075, 0.056, 0.29, snsCut(String(B.S[s].n), 12), "#ffffff"); if (r && B.tier[s].no + B.tier[s].m) bmText(ui, "q" + i, i ? 0.135 : -0.135, y - 0.065, 0.044, 0.29, B.tier[s].m ? t("Rating ", "レート ") + B.tier[s].m : t("Rank ", "ランク") + B.tier[s].no, "#ffffff");
    bmText(ui, "r" + i, i ? 0.135 : -0.135, y, 0.042, 0.29, r ? bmW(t, BM_CLASS[B.tier[s].c]) : B.mode === "flat" ? t("Flat, Lv50", "フラット Lv50") : t("Free", "フリー"), "#ffe25a");
  });
  gq(ui, "vs", 0, 0.02, 0.2, 0.1, k ? "#7a3af0" : "#5a24c0", 0.05); gt(ui, "vs", 0, 0.02, 0.1, "VS", "#ffffff");
}
BM_VS_VIEWS.vs = function (ui, G, V) {                        // the front desk
  var t = ui.t, R = bmR(G), q = bmTier(R), c = BM_CLASS[q.c][2];
  bmTop(ui, t("Online battle", "通信対戦"), R.w + t(" won ", "勝 ") + R.l + t(" lost", "敗"));
  gq(ui, "ca", 0, 0.315, 0.594, 0.31, "#c8f03a", 0.001); gq(ui, "cb", 0, 0.315, 0.58, 0.296, "#2a2c78", 0.006); gq(ui, "cc", 0, 0.4, 0.58, 0.126, "#3a3ea0", 0.008); bmBall(ui, "bd", c, -0.2, 0.355, 0.13, 0.02);
  bmText(ui, "t1", -0.105, 0.42, 0.036, 0.38, t("Your rank", "あなたの ランク"), "#c8f03a", "left"); bmText(ui, "t2", -0.105, 0.365, 0.05, 0.38, bmTierName(ui, q), "#ffffff", "left");
  bmBar(ui, "g", 0, 0.265, 0.53, 0.026, q.g / 100, "#c8f03a", 0.012);
  bmText(ui, "t3", 0, 0.212, 0.038, 0.55, q.L > 12 ? t("Rating ", "レート ") + R.m : t("Next rank: ", "つぎの ランクまで ") + (100 - q.g) + t(" points", "ポイント") + (R.s > 1 ? t("   Streak ", "   連勝 ") + R.s : ""), "#ffffff");
  gq(ui, "re", 0, 0.045, 0.594, 0.154, "#c8f03a", -0.002); gb(ui, "ra", 0, 0.045, 0.58, 0.14, "#5a2ac0", t("RANKED BATTLE", "ランクバトル"), "rank", 0.07);
  gb(ui, "fr", 0, -0.115, 0.58, 0.115, BM_BLUE, t("BATTLE A FRIEND", "フレンド対戦"), "friends", 0.056); gb(ui, "rl", 0, -0.245, 0.58, 0.1, BM_TEAL, t("RANKING", "ランキング"), "ranks", 0.054);
  bmLines(ui, "n", V.note || t("Everybody Lv50, 3 against 3.|Climb up to the Master Class!", "全員 Lv50の 3対3!|マスター級を めざそう!"), -0.375, 0.052, 0.038, 15.6, V.note ? "#ffd860" : "#dbe5ec"); bmBack(ui);
};
BM_VS_VIEWS.ranks = function (ui, G) {
  var t = ui.t, L = bmTops(), me = pname(ui.pid), i, q;
  bmTop(ui, t("Ranking", "ランキング"), t("this server", "このサーバー"));
  if (!L.length) bmLines(ui, "no", t("Nobody yet. Be the first!", "まだ だれも いません。|一番のりを めざそう!"), 0.1, 0.07, 0.05, 12);
  for (i = 0; i < Math.min(8, L.length); i++) {
    q = L[i]; gq(ui, "c" + i, 0, 0.42 - i * 0.108, 0.59, 0.098, q[0] === me ? "#1f5a3a" : i < 3 ? "#3a3ea0" : BM_CARD, 0.002);
    bmText(ui, "a" + i, -0.28, 0.42 - i * 0.108, 0.046, 0.255, (i + 1) + ". " + snsCut(q[0], 7), i < 3 ? "#ffe25a" : "#ffffff", "left"); bmText(ui, "b" + i, 0.283, 0.42 - i * 0.108, 0.036, 0.29, bmW(t, BM_CLASS[bmTier({ p: q[1] }).c]) + " " + (q[1] < 1300 ? bmTier({ p: q[1] }).no || "" : q[2]), "#ffffff", "right");
  }
  bmBack(ui);
};
BM_VS_VIEWS.pick = function (ui, G, V, now) {                 // both teams: yours on the left with what they hold, the other one on the right with its types
  var t = ui.t, P = V.pk, s = V.me, i, u, y, n, M, F, need, ok, room, per, k, c;
  if (!P) { V.view = "vs"; BM_VS_VIEWS.vs(ui, G, V); return; }
  M = P.T[s]; F = P.T[1 - s]; need = bmPickNeed(P, s); ok = P.ok[s];
  room = 66 - M.length * 2 - F.length - M.filter(function (u) { return u.o; }).length; per = Math.min(6, Math.floor(room / (M.length + F.length))); k = per < 6 && room - per * (M.length + F.length) >= F.length ? 1 : 0;      // as many boxes for the pictures as fit
  gt(ui, "h1", -0.29, 0.518, 0.042, t("Choose " + need, need + "体を 選ぼう"), "#ffffff", "left"); bmText(ui, "h2", 0.29, 0.518, 0.042, 0.26, snsCut(P.n[1 - s], 10), "#ff9ab8", "right");
  gq(ui, "fb", 0.185, 0.128, 0.222, 0.69, "#8a1c48", 0.001);
  for (i = 0; i < 6; i++) {
    y = 0.415 - i * 0.115; u = M[i];
    if (u) {
      n = P.sel[s].indexOf(i); c = n >= 0 ? "#2f62e8" : "#1c2a6a";
      gq(ui, "c" + i, -0.115, y, 0.36, 0.106, c, 0, ok ? null : "pk:" + i, "[" + bmMon(ui, u.s) + "]"); drawBlokemonSprite(ui, u.s, -0.245, y - 0.045, 0.092, false, { key: "i" + i, most: per, btn: ok ? null : "pk:" + i });
      bmText(ui, "n" + i, -0.198, y + (u.o || n >= 0 ? 0.024 : 0), 0.042, 0.255, bmMon(ui, u.s), "#ffffff", "left"); if (u.o) bmText(ui, "o" + i, -0.198, y - 0.025, 0.032, 0.219, bmW(t, BM_HELD[u.o].n), "#ffe25a", "left");
      if (n >= 0) gt(ui, "x" + i, 0.04, y - 0.022, 0.06, n + 1, "#c8f03a");
    }
    u = F[i]; if (!u) continue;
    drawBlokemonSprite(ui, u.s, 0.125, y - 0.045, 0.092, false, { key: "f" + i, most: per + k }); bmText(ui, "t" + i, 0.178, y, 0.048, 0.115, BM_DEX[u.s].ty.map(function (k) { return tagInk(BM_TYPES[k][3]) + t(BM_TYPES[k][0].slice(0, 3), "無草炎水電岩飛毒超竜".charAt(k)); }).join(" "), "#ffffff", "left");
  }
  n = Math.max(0, Math.ceil((P.dl - now) / 1000));
  bmText(ui, "tm", 0, -0.262, 0.046, 0.58, ok ? t("Waiting for the other player... ", "相手の 選出を 待っています... ") + n : V.note || t("Time ", "のこり時間 ") + n + t(" s", "秒"), n < 11 ? "#ff8a8a" : "#ffe25a");
  gb(ui, "go", 0, -0.375, 0.58, 0.13, ok ? BM_GRAY : P.sel[s].length < need ? "#3a3f5a" : "#c0245c", ok ? t("READY!", "準備OK!") : t("START WITH THESE ", "これで 決定 ") + P.sel[s].length + "/" + need, "pkgo", 0.058);
  bmText(ui, "h", 0, -0.485, 0.036, 0.58, t("The first one you click fights first", "クリックした 順番に 戦います"), "#dbe5ec");
};
BM_VS_VIEWS.vend = function (ui, G, V, now) {                 // the result
  var t = ui.t, B = V.last, w, k = Math.floor(now / 400) % 2, r, y, p, q;
  if (!B) { V.view = "vs"; BM_VS_VIEWS.vs(ui, G, V); return; }
  w = B.over === V.me; r = B.res && B.res[V.me];
  bmBand(ui, "b", 0.33, 0.36, w ? "#1c3a9a" : "#6a2050", w ? "#2a58d8" : "#8a2a64", 1); drawBlokemonSprite(ui, bmMe(B.S[V.me]).s, 0.175, 0.18, 0.22, false, { key: "ve", up: w && k === 1, max: 24 });
  bmText(ui, "a", -0.135, 0.37, 0.12, 0.3, w ? "WON!" : "LOST...", w ? k ? "#ffe25a" : "#fff6a0" : "#c8b0d8"); bmText(ui, "v", -0.135, 0.27, 0.042, 0.3, "VS " + snsCut(String(B.S[1 - V.me].n), 12), "#ffffff");
  if (r) {
    p = Math.min(1, Math.max(0, (now - V.at - 500) / 900)); q = p < 0.5 ? r.was : r.now; y = q.g / 100;
    gq(ui, "ca", 0, -0.005, 0.594, 0.27, "#c8f03a", 0.001); gq(ui, "cb", 0, -0.005, 0.58, 0.256, "#2a2c78", 0.006); bmBall(ui, "bd", BM_CLASS[q.c][2], -0.215, 0.05, 0.1, 0.02);
    bmText(ui, "t2", -0.14, 0.05, 0.048, 0.42, bmTierName(ui, q), "#ffffff", "left"); bmBar(ui, "g", 0, -0.035, 0.53, 0.026, y, "#c8f03a", 0.012);
    bmText(ui, "t3", 0, -0.09, 0.042, 0.55, (r.d >= 0 ? "+" : "") + r.d + t(" points", "ポイント") + (r.s > 1 ? "   " + r.s + t(" wins in a row!", "連勝中!") : ""), r.d >= 0 ? "#c8f03a" : "#ff9ab8");
    if (r.now.L > r.was.L) bmText(ui, "up", 0, -0.18, 0.052, 0.57, t("RANK UP!", "ランクアップ!"), k ? "#ffe25a" : "#ffffff");
  } else bmText(ui, "r", 0, 0.05, 0.05, 0.57, t("Online: ", "通算: ") + G.w + t(" won ", "勝 ") + G.l + t(" lost", "敗"), "#ffd860");
  bmText(ui, "h", 0, -0.245, 0.036, 0.57, t("Your team is as it was before", "手持ちの HP・PPは 対戦前のままです"), "#7be495");
  if (r) gb(ui, "ag", 0, -0.345, 0.58, 0.105, "#5a2ac0", t("NEXT RANKED BATTLE", "つづけて ランクバトル"), "rank", 0.052);
  gb(ui, "ok", 0, -0.465, 0.58, 0.105, BM_GO, "OK", "vok", 0.058);
};
