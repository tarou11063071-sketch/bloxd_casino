// ============================================================================
// 04_dgames.js  -  GAMES app: list, records, medals, missions, ranking, matches (the games are in 04_dgames_*.js)
// ----------------------------------------------------------------------------
//   pgame({ id, en, jp, color, art, how: [[en, jp], [en, jp]], medals: [3 scores], coins(score), start(ui, st), frame(ui, st, now), click(ui, st, btn, now), live })
//   frame() says every tick what is on the screen (gq = box, gk = block, gt = text, gb = button, gz = clickable area). Only what is different from
//   the tick before is sent to the game, so a moving ball costs one call.
//   gEnd(ui, score, message)   the game is over: record, medal, Coins, mission, ranking
//   Coins of the games are capped at GAMES_DAILY_CAP per player per day, 3 missions a day give GAMES_MISSION_COINS each.
// ============================================================================
var GAMES_DAILY_CAP = 300, GAMES_MISSION_COINS = 50, GAMES_TURN_MS = 40000, GAMES_AWAY_MS = 25000, GAMES_INVITE_MS = 60000;
var GAMES_DB = "phone_games", GAMES_DB_RANK = "phone_game_rank";
var PGAMES = [], PGAME = {}, GAME_RANK = null, GAME_WAIT = {}, GAME_OF = {};
var MEDALS = ["#c8794a", "#c9d2dc", "#ffcf3a"];
function pgame(g) { PGAMES.push(g); PGAME[g.id] = g; }

// ---- Drawing: a list of what is there, compared with the last one ---------------------------------------
function gq(ui, key, x, y, w, h, color, dz, btn, tip) { ui.state.L.push(["q", "q" + key, x, y, w, h, color, dz || 0, btn || null, tip || null]); }
function gt(ui, key, x, y, size, text, color, align) {
  text = String(text); if (!text) return;
  var w = snsEm(text) * size;
  ui.state.L.push(["t", "t" + key, align === "left" ? x + w / 2 : align === "right" ? x - w / 2 : x, y, w, size, color || "#ffffff", text]);
}
function gFit(text, w, size) { return Math.min(size, w / Math.max(0.5, snsEm(String(text)))); }
function gb(ui, key, x, y, w, h, color, text, btn, size) {
  gq(ui, key, x, y, w, h, color, 0, btn, "[" + String(text).replace(TAG_ICON, "") + "]");
  gt(ui, key, x, y, gFit(text, w - 0.03, Math.min(size || 0.052, h * 0.66)), text, "#ffffff");
}
// a real block of the game, stretched to w x h (up to 96 of one name). mode: what the player sees right, "b1" or "c1" (blockPiece)
function gk(ui, key, x, y, w, h, block, dz, mode) { ui.state.L.push(["k", "k" + key, x, y, w, h, block, dz || 0, mode]); }
function gz(ui, x, y, w, h, btn) { ui.state.Z.push([x, y, w, h, btn]); }
function gBegin(st) { st.L = []; st.Z = []; }
function gFlush(ui) {
  var st = ui.state, ph = PHONES[ui.pid], N = st.N, now = {}, i, q, o, id, C = PHONE_CONFIG, S = ph.S, made = 0;
  for (i = 0; i < st.L.length; i++) now[st.L[i][1]] = true;
  for (i in N) if (!now[i]) { ui.remove(N[i].id); delete N[i]; }      // first make room
  for (i = 0; i < st.L.length; i++) {
    q = st.L[i]; o = N[q[1]];
    if (o && !PMESH[o.id]) o = null;
    if (q[0] === "q") {
      if (o && o.w === q[4] && o.h === q[5] && o.c === q[6] && o.z === q[7] && o.b === q[8]) { if (o.x !== q[2] || o.y !== q[3]) ui.move(o.id, o.x = q[2], o.y = q[3]); continue; }
      if (o) ui.remove(o.id);
      id = ui.part(q[2], q[3], q[4], q[5], q[6], q[7], q[8] && !q[7] ? 0.025 : 0.008, q[6], q[9], q[8]);      // buttons are thick: the bright edge around them stays behind. What stands on one needs dz 0.016 or more
      if (id === null) { delete N[q[1]]; continue; }
      if (q[8]) promptShort(ph, PMESH[id]);
      N[q[1]] = { id: id, x: q[2], y: q[3], w: q[4], h: q[5], c: q[6], z: q[7], b: q[8] };
    } else if (q[0] === "k") {
      if (o && o.w === q[4] && o.h === q[5] && o.c === q[6] && o.z === q[7]) { if (o.x !== q[2] || o.y !== q[3]) ui.move(o.id, o.x = q[2], o.y = q[3]); continue; }
      if (o) ui.remove(o.id);
      delete N[q[1]];
      if (made >= C.LETTERS_PER_TICK) { st.dirty = true; continue; }      // the rest in the next tick
      if (LETTERS_REFUSED || PMESH_COUNT >= C.TOTAL_MESH_LIMIT - 6 || letterFree(ph, q[6]) < 1) continue;
      made++; id = blockPiece(ph, q[6], q[2] * S, q[3] * S, (Z_UI + q[7]) * S, q[4] * S, q[5] * S, 0.006 * S, q[8], null);
      if (id !== null) N[q[1]] = { id: id, x: q[2], y: q[3], w: q[4], h: q[5], c: q[6], z: q[7] };
    } else {
      if (o) {
        if (o.s !== q[7] || o.h !== q[5] || o.c !== q[6]) { labelWrite(ph, o.id, q[7], q[5], q[6]); o.s = q[7]; o.h = q[5]; o.c = q[6]; }
        if (o.x !== q[2] || o.y !== q[3]) ui.move(o.id, o.x = q[2], o.y = q[3]);
        continue;
      }
      id = drawLabel(ph, q[2], q[3], q[4], q[5], q[7], null, q[6], true);
      if (id === null) delete N[q[1]]; else N[q[1]] = { id: id, x: q[2], y: q[3], h: q[5], c: q[6], s: q[7] };
    }
  }
  ph.zones = st.Z.concat([[0, 0, WALL_W, WALL_H, "z:"]]);      // a click beside a button never puts the phone away
  st.L = []; st.Z = [];
}
// Where the player looks on the screen, [x, y] or null
function gLook(pid) { var ph = PHONES[pid], g = ph && phoneGaze(pid); return g ? phoneLocalHit(ph, g.o, g.dir, Z_UI) : null; }
function gIn(h, x, y, w, ht) { return !!h && Math.abs(h[0] - x) <= w / 2 && Math.abs(h[1] - y) <= ht / 2; }
function gSound(ui, name, vol, rate) { camSound(ui.pid, name, vol || 0.3, rate || 1); }
function gRnd(n) { return Math.floor(Math.random() * n); }
function gCopy(b) { return b.slice(); }

// ---- Records -------------------------------------------------------------------------------------------
function gData(pid) {
  var d = PD(pid);
  if (!d.gm) { d.gm = dbGetJSON(pid, GAMES_DB, null) || {}; d.gm.best = d.gm.best || {}; d.gm.wins = d.gm.wins || {}; d.gm.plays = d.gm.plays || {}; }
  var day = Math.floor(Date.now() / 86400000);
  if (d.gm.day !== day) { d.gm.day = day; d.gm.done = []; }
  return d.gm;
}
function gSave(pid) { dbSetP(pid, GAMES_DB, JSON.stringify(PD(pid).gm)); }
function gMedal(g, score) { var n = 0; while (n < 3 && score >= g.medals[n]) n++; return n; }
function gMedals(pid) { var B = gData(pid).best, n = 0; for (var i = 0; i < PGAMES.length; i++) n += gMedal(PGAMES[i], B[PGAMES[i].id] || 0); return n; }
function gName(pid, g) { return tl(pid, g.en, g.jp); }
function gScore(pid, g, n) { return g.vs ? [tl(pid, "none", "なし"), tl(pid, "Easy", "弱い"), tl(pid, "Normal", "普通"), tl(pid, "Hard", "強い")][n] : pfmt(n); }
function gamesToday(pid) {
  var day = Math.floor(Date.now() / 86400000), d = PD(pid);
  if (d.gameDay === undefined) { d.gameDay = dbGetP(pid, "phone_game_day"); d.gameEarned = dbGetP(pid, "phone_game_earned") || 0; }
  if (d.gameDay !== day) { d.gameDay = day; d.gameEarned = 0; }
  return d.gameEarned;
}
function gamesReward(pid, amt) {
  var d = PD(pid), give = Math.max(0, Math.min(Math.floor(amt), GAMES_DAILY_CAP - gamesToday(pid)));
  if (!give) return 0;
  d.gameEarned += give;
  dbSetP(pid, "phone_game_day", d.gameDay); dbSetP(pid, "phone_game_earned", d.gameEarned);
  d.coins = d.coins + give; statAdd(pid, "earned", give);
  return give;
}

// ---- Missions: 3 a day, the same for everybody ------------------------------------------------------------
function gMissions(pid) {
  var day = gData(pid).day, n = PGAMES.length, out = [];
  for (var k = 0; k < 3; k++) { var g = PGAMES[(day * 4 + k * 5) % n]; out.push({ g: g, goal: g.medals[g.vs || (day + k) % 2 ? 0 : 1], done: gData(pid).done.indexOf(k) >= 0 }); }
  return out;
}
function gMissionCheck(pid, g, score) {                      // -> Coins
  var L = gMissions(pid), G = gData(pid), sum = 0;
  for (var k = 0; k < L.length; k++) if (!L[k].done && L[k].g === g && score >= L[k].goal) { G.done.push(k); sum += GAMES_MISSION_COINS; }
  if (sum) { PD(pid).coins = PD(pid).coins + sum; statAdd(pid, "earned", sum); }
  return sum;
}

// ---- Ranking of this world: 5 names per game ----------------------------------------------------------------
function gRank(id) { if (!GAME_RANK) GAME_RANK = snsRead(GAMES_DB_RANK) || {}; return GAME_RANK[id] || (GAME_RANK[id] = []); }
function gRankAdd(pid, g, score) {                           // -> place 1 ... 5, or 0
  if (!score) return 0;
  var L = gRank(g.id), who = snsWho(pid), i, was = L[0] && L[0][0], place = 0;
  for (i = 0; i < L.length; i++) if (L[i][0] === who) { if (L[i][2] >= score) return 0; L.splice(i, 1); break; }
  for (i = 0; i < L.length && L[i][2] >= score; i++) { }
  if (i >= 5) return 0;
  L.splice(i, 0, [who, pname(pid), score]); L.length = Math.min(L.length, 5); place = i + 1;
  snsSave(GAMES_DB_RANK, GAME_RANK);
  var other = place === 1 && was && was !== who ? snsOnline(was) : null;
  if (other && appOwned(other, g.app || "games")) phoneNotify(other, g.app || "games", gName(other, g), pname(pid) + tl(other, " took your 1st place", " に1位をぬかれた"));
  return place;
}

// ---- The end of a game ------------------------------------------------------------------------------------------
function gEnd(ui, score, msg, wait) {
  var st = ui.state, pid = ui.pid, g = PGAME[st.game], G = gData(pid), was = G.best[g.id] || 0, m0 = gMedal(g, was), r = st.res = { score: score, msg: msg || "" };
  if (st.view !== "play") return;
  score = r.score = Math.max(0, Math.floor(score));
  st.view = "end"; st.msg = msg || ""; st.endAt = Date.now() + (wait === undefined ? 1100 : wait);
  G.plays[g.id] = (G.plays[g.id] || 0) + 1;
  if (score > was) { G.best[g.id] = score; r.isNew = true; }
  if (g.vs && st.won) G.wins[g.id] = (G.wins[g.id] || 0) + 1;
  r.medal = gMedal(g, score); r.up = r.medal > m0;
  r.coins = gamesReward(pid, g.coins(score));
  r.full = !r.coins && Math.floor(g.coins(score)) > 0;
  r.mission = gMissionCheck(pid, g, score);
  r.place = gRankAdd(pid, g, g.vs ? st.won ? G.wins[g.id] : 0 : score);
  gSave(pid);
  gSound(ui, r.up || r.isNew ? "levelup" : st.won === false || !score ? "bass" : "harp_pling", 0.45);
}

// ---- Matches (Reversi, Four in a row): against the CPU or another player. Both phones draw the same match ----------------
function gMatch(g, a, b, level) { return { g: g, board: g.init(), p: [a, b], turn: 0, level: level || 0, last: null, over: false, win: -1, at: Date.now(), away: [0, 0] }; }
function gSide(M, pid) { return M.p[0] === pid ? 0 : 1; }
function gOther(M, pid) { return M.p[1 - gSide(M, pid)]; }
function gBegun(pid, M) {
  var ph = PHONES[pid], st = ph && ph.appState.games;
  GAME_OF[pid] = M;
  if (!st) return;
  st.game = M.g.id; st.view = "play"; st.m = M; st.won = undefined; st.score = 0; st.msg = "";
}
function gWaiting(pid, id) { var ph = pid && PHONES[pid], st = ph && ph.app === "games" && ph.appState.games; return !!st && st.view === "wait" && st.game === id; }
function gFind(ui, g) {                                      // somebody waits already? then it starts, else we wait
  var pid = ui.pid, w = GAME_WAIT[g.id], L = onlineIds(), i, d = PD(pid), now = Date.now();
  if (w !== pid && gWaiting(w, g.id)) {
    GAME_WAIT[g.id] = null;
    var M = gMatch(g, w, pid, 0); gBegun(w, M); gBegun(pid, M);
    gSound({ pid: w }, "jobComplete", 0.5); gSound(ui, "jobComplete", 0.5);
    return;
  }
  GAME_WAIT[g.id] = pid; ui.state.view = "wait";
  if (now - (d.gameCall || 0) < GAMES_INVITE_MS) return;
  d.gameCall = now;
  for (i = 0; i < L.length; i++) if (L[i] !== pid && appOwned(L[i], "games")) phoneNotify(L[i], "games", gName(L[i], g), pname(pid) + tl(L[i], " wants to play", " が対戦相手を募集中"));
}
function gMove(M, mv, now) {
  M.board = M.g.play(M.board, mv, M.turn); M.last = mv; M.at = now;
  var w = M.g.over(M.board, M.turn);
  if (w !== null) { M.over = true; M.win = w; return; }
  M.turn = 1 - M.turn;
  if (!M.g.moves(M.board, M.turn).length) M.turn = 1 - M.turn;      // no move: the other one goes on
}
// The CPU looks at one move per tick, so the server never waits for it. -> its move, or null = still thinking
function gThink(M) {
  var g = M.g, J = M.job, v;
  if (!J) { J = M.job = { L: g.moves(M.board, M.turn), i: 0, top: -1e9, best: null }; if (M.level === 1 && Math.random() < g.luck) { M.job = null; return J.L[gRnd(J.L.length)]; } }
  v = g.rate(M.board, J.L[J.i], M.turn, M.level) + Math.random() * 0.9;
  if (v > J.top) { J.top = v; J.best = J.L[J.i]; }
  if (++J.i < J.L.length) return null;
  M.job = null;
  return J.best;
}
function gMatchTick(ui, st, now) {
  var M = st.m, me = gSide(M, ui.pid), o = gOther(M, ui.pid), ph, mv, s;
  if (!M.over && o) {
    ph = PHONES[o]; s = ph && ph.app === "games" && ph.appState.games;
    if (s && s.m === M) M.away[1 - me] = 0; else if (!M.away[1 - me]) M.away[1 - me] = now;
    else if (now - M.away[1 - me] > GAMES_AWAY_MS) { M.over = true; M.win = me; M.left = true; }
  }
  if (!M.over && !o && M.turn !== me && now - M.at > 500) { mv = gThink(M); if (mv !== null) gMove(M, mv, now); else st.dirty = true; }
  if (!M.over && o && now - M.at > GAMES_TURN_MS) { mv = M.g.moves(M.board, M.turn); gMove(M, mv[gRnd(mv.length)], now); }
  if (!M.over) return;
  delete GAME_OF[ui.pid];
  st.won = M.win === me ? true : M.win < 0 ? undefined : false;
  gEnd(ui, st.won ? o ? 2 : M.level : 0, M.left ? ui.t("The other player left. You win!", "相手がいなくなった。勝ち!") : st.won ? ui.t("You win!", "あなたの勝ち!") : st.won === false ? ui.t("You lose", "あなたの負け") : ui.t("Draw", "引き分け"), 2000);
}
function gMatchHead(ui, st, now) {
  var M = st.m, me = gSide(M, ui.pid), o = gOther(M, ui.pid), left = Math.max(0, Math.ceil((GAMES_TURN_MS - (now - M.at)) / 1000));
  gHead(ui, o ? snsCut(pname(o), 9) : ui.t("CPU ", "コンピューター ") + gScore(ui.pid, M.g, M.level), "");
  gt(ui, "turn", 0, -0.27, 0.05, M.over ? st.msg : M.turn === me ? ui.t("Your turn", "あなたの番") + (o ? "  " + left : "") : o && M.away[1 - me] ? ui.t("Waiting for the other phone", "相手のスマホを待っています") : ui.t("Thinking...", "相手が考え中..."), M.over ? "#ffd860" : M.turn === me ? "#7be495" : "#c3c8d2");
}
function gMatchClick(ui, st, mv, now) { var M = st.m; if (M.over || M.turn !== gSide(M, ui.pid) || M.g.moves(M.board, M.turn).indexOf(mv) < 0) return false; gSound(ui, "wood1", 0.4); gMove(M, mv, now); return true; }

// ---- Screens --------------------------------------------------------------------------------------------------
var G_TOP = 0.505;
function gPer(pid) { return gFew(pid) ? 4 : 8; }              // games on one page
function gHead(ui, left, right, color) { gt(ui, "h1", -0.29, G_TOP, gFit(left, 0.33, 0.054), left, "#ffffff", "left"); gt(ui, "h2", 0.29, G_TOP, gFit(right, 0.29, 0.05), right, color || "#ffd860", "right"); }
function gQuit(ui) { gb(ui, "quit", 0, -0.525, 0.3, 0.066, "#2c2c31", ui.t("QUIT", "やめる"), "quit"); }
function gBack(ui) { gb(ui, "back", 0, -0.52, 0.4, 0.074, "#2c2c31", ui.t("BACK", "戻る"), "back"); }
function gFew(pid) { return PHONES[pid].max < 60; }      // many phones are open: the meshes of the world are nearly used up
function gArt(ui, key, g, x, y, s) { if (gFew(ui.pid)) return; for (var i = 0; i < g.art.length; i++) { var a = g.art[i]; gq(ui, key + "a" + i, x + a[0] * s, y + a[1] * s, a[2] * s, a[3] * s, a[4], 0.022 + i * 0.001, "play:" + g.id, "[" + gName(ui.pid, g) + "]"); } }

function gMenu(ui, st) {
  var pid = ui.pid, G = gData(pid), t = ui.t, pages = Math.ceil(PGAMES.length / gPer(pid)), i, g, x, y, b, m, nm;
  st.page = Math.min(st.page || 0, pages - 1);
  gHead(ui, t("Games", "ゲーム"), t("Medals ", "メダル ") + gMedals(pid) + "/" + PGAMES.length * 3);
  for (i = 0; i < gPer(pid); i++) {
    g = PGAMES[st.page * gPer(pid) + i];
    if (!g) break;
    x = i % 2 ? 0.148 : -0.148; y = 0.37 - Math.floor(i / 2) * 0.198; b = G.best[g.id] || 0; m = gMedal(g, b); nm = gName(pid, g);
    gq(ui, "c" + i, x, y, 0.284, 0.186, g.color, 0, "play:" + g.id, "[" + t("PLAY", "遊ぶ") + "] " + nm);
    gArt(ui, "c" + i, g, x - 0.075, y + 0.032, 0.1);
    if (m && !gFew(pid)) gq(ui, "m" + i, x + 0.108, y + 0.065, 0.036, 0.034, MEDALS[m - 1], 0.018);
    if (!gFew(pid)) gt(ui, "b" + i, x + 0.128, y + 0.018, 0.034, b ? gScore(pid, g, b) : t("NEW", "未プレイ"), b ? "#ffffff" : "#ffe37a", "right");
    gt(ui, "n" + i, x, y - 0.058, gFit(nm, 0.262, 0.046), nm, "#ffffff");
  }
  gb(ui, "mis", -0.148, -0.375, 0.284, 0.08, "#7a4a10", t("MISSIONS", "ミッション"), "missions");
  gb(ui, "rank", 0.148, -0.375, 0.284, 0.08, "#23468c", t("RANKING", "ランキング"), "ranking");
  gb(ui, "next", 0, -0.48, 0.58, 0.08, "#2c2c31", t("NEXT ", "次へ ") + (st.page + 1) + "/" + pages, "page");
}
function gTitle(ui, st) {
  var pid = ui.pid, g = PGAME[st.game], b = gData(pid).best[g.id] || 0, t = ui.t, i, m = gMedal(g, b), nm = gName(pid, g), h, wt = GAME_WAIT[g.id] !== pid && gWaiting(GAME_WAIT[g.id], g.id);
  gq(ui, "plate", 0, 0.365, 0.24, 0.22, g.color, 0); gArt(ui, "big", g, 0, 0.365, 0.2);
  gt(ui, "name", 0, 0.2, gFit(nm, 0.56, 0.085), nm, "#ffffff");
  for (i = 0; i < 2; i++) { h = tl(pid, g.how[i][0], g.how[i][1]); gt(ui, "how" + i, 0, 0.115 - i * 0.052, gFit(h, 0.59, 0.042), h, "#dbe5ec"); }
  for (i = 0; i < 3; i++) { gq(ui, "md" + i, -0.21 + i * 0.19, -0.015, 0.04, 0.038, i < m ? MEDALS[i] : "#3a3a42"); gt(ui, "mt" + i, -0.182 + i * 0.19, -0.015, g.vs ? 0.036 : 0.04, gScore(pid, g, g.medals[i]), i < m ? MEDALS[i] : "#c3c8d2", "left"); }
  gt(ui, "best", 0, -0.085, 0.046, t("Best ", "最高 ") + (b ? gScore(pid, g, b) : "-") + (g.vs ? t("   Wins ", "   勝ち ") + (gData(pid).wins[g.id] || 0) : ""), "#ffd860");
  if (g.vs) {
    for (i = 1; i <= 3; i++) gb(ui, "lv" + i, -0.195 + (i - 1) * 0.195, -0.18, 0.185, 0.09, ["#1f7a3e", "#8a6410", "#a02a34"][i - 1], gScore(pid, g, i), "cpu:" + i);
    gb(ui, "vs", 0, -0.295, 0.575, 0.1, "#2456b8", wt ? t("PLAY WITH ", "対戦する: ") + snsCut(pname(GAME_WAIT[g.id]), 9) : t("PLAY WITH SOMEBODY", "ほかの人と対戦"), "vs");
  } else gb(ui, "start", 0, -0.24, 0.575, 0.12, "#1f8a46", t("START", "スタート"), "start", 0.07);
  gb(ui, "rk", 0, -0.405, 0.4, 0.08, "#23468c", t("RANKING", "ランキング"), "ranking");
  gBack(ui);
}
function gWait(ui, st, now) {
  var g = PGAME[st.game], t = ui.t, n = Math.floor(now / 400) % 3;
  gHead(ui, gName(ui.pid, g), "");
  for (var i = 0; i < 3; i++) gq(ui, "w" + i, -0.08 + i * 0.08, 0.2, 0.05, 0.05, i === n ? "#7be495" : "#33343a");
  gt(ui, "w1", 0, 0.08, 0.05, t("Waiting for a player", "相手を待っています"), "#ffffff");
  gt(ui, "w2", 0, 0.01, 0.036, t("They press the same button to start", "相手も同じボタンを押すと始まります"), "#c3c8d2");
  gb(ui, "cpu", 0, -0.2, 0.575, 0.1, "#1f7a3e", t("PLAY THE CPU NOW", "コンピューターと遊ぶ"), "cpu:2");
  gBack(ui);
}
function gResult(ui, st) {
  var r = st.res, g = PGAME[st.game], pid = ui.pid, t = ui.t, L = [], i, best = gData(pid).best[g.id] || 0;
  gt(ui, "h1", 0, 0.44, 0.052, gName(pid, g), "#c3c8d2");
  if (g.vs) gt(ui, "big", 0, 0.29, 0.09, st.won ? t("YOU WIN", "勝ち!") : st.won === false ? t("YOU LOSE", "負け") : t("DRAW", "引き分け"), st.won ? "#ffd860" : "#ffffff");
  else { gt(ui, "sc", 0, 0.37, 0.04, t("Score", "スコア"), "#c3c8d2"); gt(ui, "big", 0, 0.27, gFit(pfmt(r.score), 0.55, 0.14), pfmt(r.score), "#ffffff"); }
  if (r.isNew) L.push([t("NEW RECORD!", "新記録!"), "#ffd860"]); else if (best && !g.vs) L.push([t("Best ", "最高 ") + pfmt(best), "#c3c8d2"]);
  if (r.up) L.push([t("New medal: ", "メダル獲得: ") + [t("bronze", "銅"), t("silver", "銀"), t("gold", "金")][r.medal - 1], MEDALS[r.medal - 1]]);
  if (r.place) L.push([t("Ranking: place ", "ランキング ") + r.place + t("", "位"), "#8fc4ff"]);
  if (r.mission) L.push([t("Mission done! +", "ミッション達成! +") + r.mission, "#ffb35a"]);
  L.push(r.coins ? ["+" + r.coins + t(" Coins  (today ", " コイン  (今日 ") + gamesToday(pid) + "/" + GAMES_DAILY_CAP + ")", "#7be495"] : r.full ? [t("Coins of today are all yours", "今日のコインはもう上限です"), "#c3c8d2"] : [r.msg, "#c3c8d2"]);
  for (i = 0; i < L.length; i++) gt(ui, "r" + i, 0, 0.14 - i * 0.066, gFit(L[i][0], 0.58, 0.048), L[i][0], L[i][1]);
  for (i = 0; i < 3 && !g.vs; i++) gq(ui, "md" + i, -0.08 + i * 0.08, -0.225, 0.052, 0.048, i < r.medal ? MEDALS[i] : "#2c2c31");
  gb(ui, "again", 0, -0.33, 0.575, 0.11, "#1f8a46", t("PLAY AGAIN", "もう一回"), "again", 0.062);
  gb(ui, "back", 0, -0.46, 0.575, 0.085, "#2c2c31", t("ALL GAMES", "ゲーム一覧"), "back");
}
function gMissionView(ui) {
  var pid = ui.pid, t = ui.t, L = gMissions(pid), best;
  gHead(ui, t("Missions", "ミッション"), t("new every day", "毎日変わります"), "#c3c8d2");
  for (var i = 0; i < 3; i++) {
    var q = L[i], y = 0.36 - i * 0.215, nm = gName(pid, q.g);
    gq(ui, "p" + i, 0, y, 0.58, 0.195, q.done ? "#173a24" : "#1f1f24", 0, "play:" + q.g.id, "[" + t("PLAY", "遊ぶ") + "] " + nm);
    gq(ui, "i" + i, -0.215, y, 0.12, 0.115, q.g.color, 0.016, "play:" + q.g.id, "[" + nm + "]"); gArt(ui, "i" + i, q.g, -0.215, y, 0.1);
    gt(ui, "n" + i, -0.135, y + 0.045, gFit(nm, 0.4, 0.05), nm, "#ffffff", "left");
    best = q.g.vs ? t("Win against the CPU: ", "コンピューターに勝つ: ") + gScore(pid, q.g, q.goal) : t("Score ", "スコア ") + pfmt(q.goal) + t(" or more", " 以上");
    gt(ui, "g" + i, -0.135, y - 0.01, gFit(best, 0.41, 0.04), best, "#c3c8d2", "left");
    gt(ui, "r" + i, -0.135, y - 0.062, 0.042, q.done ? t("DONE", "達成!") : "+" + GAMES_MISSION_COINS + t(" Coins", " コイン"), q.done ? "#7be495" : "#ffd860", "left");
  }
  gt(ui, "today", 0, -0.29, 0.04, t("Coins of the games today ", "今日のゲームのコイン ") + gamesToday(pid) + "/" + GAMES_DAILY_CAP, "#c3c8d2");
  gBack(ui);
}
function gRankView(ui, st) {
  var pid = ui.pid, t = ui.t, g = PGAMES[st.rk = ((st.rk || 0) + PGAMES.length) % PGAMES.length], L = gRank(g.id), me = snsWho(pid), nm = gName(pid, g), i, y, G = gData(pid);
  gHead(ui, t("Ranking", "ランキング"), t("this world", "このワールド"), "#c3c8d2");
  gb(ui, "p", -0.245, 0.4, 0.09, 0.085, "#2c2c31", "<", "rk:-1"); gb(ui, "n", 0.245, 0.4, 0.09, 0.085, "#2c2c31", ">", "rk:1");
  gq(ui, "gm", 0, 0.4, 0.38, 0.085, g.color, 0, "play:" + g.id, "[" + nm + "]"); gt(ui, "gm", 0, 0.4, gFit(nm, 0.35, 0.052), nm, "#ffffff");
  for (i = 0; i < 5; i++) {
    y = 0.29 - i * 0.105;
    gq(ui, "r" + i, 0, y, 0.58, 0.094, L[i] && L[i][0] === me ? "#23468c" : "#1f1f24"); gq(ui, "k" + i, -0.247, y, 0.062, 0.062, i < 3 ? MEDALS[2 - i] : "#3a3a42", 0.006);
    gt(ui, "k" + i, -0.247, y, 0.044, i + 1, "#ffffff");
    if (L[i]) { gt(ui, "w" + i, -0.195, y, gFit(snsCut(L[i][1], 11), 0.3, 0.046), snsCut(L[i][1], 11), "#ffffff", "left"); gt(ui, "s" + i, 0.275, y, 0.046, pfmt(L[i][2]) + (g.vs ? t(" wins", "勝") : ""), "#ffd860", "right"); }
    else gt(ui, "w" + i, -0.195, y, 0.04, "-", "#8a8f99", "left");
  }
  gt(ui, "me", 0, -0.29, 0.044, t("You: ", "あなた: ") + (g.vs ? (G.wins[g.id] || 0) + t(" wins", "勝") : pfmt(G.best[g.id] || 0)), "#7be495");
  gb(ui, "go", 0, -0.39, 0.4, 0.09, "#1f8a46", t("PLAY", "遊ぶ"), "play:" + g.id);
  gBack(ui);
}
function gStart(ui, id) {                                    // the game itself
  var st = ui.state, g = PGAME[id];
  if (gFew(ui.pid)) { ui.toast(ui.t("Too many phones are open in this world right now. Try again in a moment.", "今はスマホを開いている人が多すぎてゲームを表示できません。少し待ってからもう一度押してください。"), "#ffd060"); return false; }
  st.game = id; st.view = "play"; st.msg = ""; st.score = 0; st.res = null; st.won = undefined; st.m = null; st.at = Date.now(); st.last = st.at; st.fx = null;
  if (g.start) g.start(ui, st);
  return true;
}
function gDraw(ui, now) {
  var st = ui.state, v = st.view || "menu", g = PGAME[st.game];
  if (ui.pid && !PHONES[ui.pid]) return;
  st.N = st.N || {}; gBegin(st); st.dirty = false;
  if (v === "play" || v === "end") {
    if (v === "play" && st.m) gMatchTick(ui, st, now);
    g.frame(ui, st, now, Math.min(0.1, Math.max(0, (now - st.last) / 1000)));
    st.last = now;
    if (st.view === "play") gQuit(ui);
    else if (!st.m && st.msg) { gq(ui, "msg", 0, 0.08, 0.58, 0.12, "#23262e", 0.03); gt(ui, "msg", 0, 0.08, gFit(st.msg, 0.55, 0.058), st.msg, "#ffd860"); }
    if (st.view === "end" && now >= st.endAt) { st.view = "over"; gBegin(st); gResult(ui, st); }
  }
  else if (v === "over") gResult(ui, st);
  else if (v === "title") gTitle(ui, st);
  else if (v === "wait") gWait(ui, st, now);
  else if (v === "missions") gMissionView(ui);
  else if (v === "ranking") gRankView(ui, st);
  else gMenu(ui, st);
  gFlush(ui);
  st.drawn = now;
}

registerApp({
  id: "games", name: "Games", jp: "ゲーム", iconColor: "#178a8a",
  icon: [0, 0, 0.66, 0.34, "#18181c"],
  defaultInstalled: false, price: 0, realText: true, fast: true,
  description: "13 games with records, ranking and matches.", descJp: "13種類のゲーム。記録、ランキング、対戦も。",
  onNote: function (pid, ui) { if (ui.state.view === "play" || ui.state.view === "end") return; this.onEnter(PHONES[pid]); ui.state.dirty = true; },      // a click on the banner while the app is open
  onEnter: function (ph) {
    var st = ph.appState.games || (ph.appState.games = {});
    if (GAME_OF[ph.pid]) return;
    st.view = "menu";
    for (var k in GAME_WAIT) if (GAME_WAIT[k] !== ph.pid && gWaiting(GAME_WAIT[k], k)) { st.game = k; st.view = "title"; }      // somebody waits for a player: straight to that game
  },
  render: function (pid, ui) {
    var st = ui.state, M = GAME_OF[pid];
    st.N = {};                                               // the old meshes are gone
    if (M && st.m !== M) gBegun(pid, M);                      // back in a match that still runs
    psafe(function () { gDraw(ui, Date.now()); }, null);
    ui.hud([ui.t("Games", "ゲーム"), ui.t("Look at a game and click it.", "ゲームを見てクリックで遊べます。")]);
  },
  onFrame: function (pid, ui, now) {
    var st = ui.state, play = st.view === "play" || st.view === "end";
    if (!st.N || !(st.dirty || play && !st.m || now - st.drawn >= (play || st.view === "wait" ? 200 : 1000))) return;
    gDraw(ui, now);
  },
  onLeave: function (ph) {                                   // HOME, CLOSE: what was played so far counts (a match goes on for GAMES_AWAY_MS)
    var ui, st = ph.appState.games;
    if (!st || st.view !== "play" || st.m || !st.score || PHONES[ph.pid] !== ph) return;
    ui = makeUI(ph); ui.state = st; gEnd(ui, st.score, ""); st.view = "menu";
  },
  onClick: function (pid, btn, ui) {
    var st = ui.state, g = PGAME[st.game], v = st.view || "menu", now = Date.now(), M;
    st.dirty = true;
    if (btn.indexOf("play:") === 0) { st.game = btn.slice(5); st.view = "title"; }
    else if (btn === "page") st.page = ((st.page || 0) + 1) % Math.ceil(PGAMES.length / gPer(pid));
    else if (btn === "missions") st.view = "missions";
    else if (btn === "ranking") { if (v === "title") st.rk = PGAMES.indexOf(g); st.view = "ranking"; }
    else if (btn.indexOf("rk:") === 0) st.rk = (st.rk || 0) + Number(btn.slice(3));
    else if (btn === "back") st.view = v === "wait" ? "title" : "menu";
    else if (btn === "start") gStart(ui, st.game);
    else if (btn.indexOf("cpu:") === 0) { if (gStart(ui, st.game)) gBegun(pid, gMatch(g, pid, null, Number(btn.slice(4)))); }
    else if (btn === "vs") { if (gStart(ui, st.game)) { st.view = "title"; gFind(ui, g); } }
    else if (btn === "again") { if (g.vs) st.view = "title"; else gStart(ui, st.game); }
    else if (btn === "quit" && v === "play") {
      if (st.m) { M = st.m; M.over = true; M.left = true; M.win = 1 - gSide(M, pid); delete GAME_OF[pid]; st.view = "title"; }
      else if (st.score) gEnd(ui, st.score, "", 0); else st.view = "title";
    }
    else if (v === "play" && g.click) g.click(ui, st, btn, now);
    return false;
  }
});
