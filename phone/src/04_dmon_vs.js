// ============================================================================
// 04_dmon_vs.js  -  BLOKEMON: battles between two players of this server
// ----------------------------------------------------------------------------
//   BM_CALL[who is asked] = { from, flat, at }      BM_FIGHTS = battles that run (B with pid [a, b], act [what they chose], dl = time limit)
//   Both fight with copies of their creatures, so HP, PP and status of the real ones stay as they were.
//   Both choose, then bmTurn does everything at once; both phones show the same events.
// ============================================================================
var BM_CALL = {}, BM_FIGHTS = [], BM_TURN_MS = 30000, BM_CALL_MS = 60000;
function bmVsFree(pid) { var V = PPD[pid] && bmV(pid), G = V && appOwned(pid, "rpg") && bmG(pid); return !!G && !(V.B && V.view === "fight") && !V.lea && !/^(tale|start|evo|asked|wait)$/.test(V.view); }
function bmVsOthers(pid) { return onlineIds().filter(function (q) { return q !== pid && PPD[q]; }); }
function bmVsOpen(ui, G, V) { V.view = "vs"; V.page = 0; V.flat = V.flat === undefined ? true : V.flat; }
function bmVsStop(pid) { var V = bmV(pid), to = V.callTo, C = to && BM_CALL[to]; if (C && C.from === pid) { delete BM_CALL[to]; if (PPD[to] && bmV(to).view === "asked") bmV(to).view = "vs"; } V.callTo = null; if (V.view === "wait") V.view = "vs"; }
function bmVsCall(ui, G, V, to) {
  var pid = ui.pid, t = ui.t;
  if (BM_CALL[pid] && BM_CALL[pid].from === to) bmVsYes(ui, G, V);      // both asked each other
  else if (!to || !PPD[to] || !appOwned(to, "rpg") || !bmG(to)) V.note = t("This player has no Blokemon yet", "この人は まだ ブロモンを始めていません");
  else if (BM_CALL[to] || !bmVsFree(to)) V.note = t("This player is busy right now", "この人は いま 手が はなせません");
  else {
    BM_CALL[to] = { from: pid, flat: V.flat, at: Date.now() }; V.callTo = to; V.view = "wait"; V.at = Date.now();
    pmsg(to, "[" + tl(to, "BLOKEMON", "ブロモン") + "] " + pname(pid) + tl(to, " wants a battle! Open Blokemon on the phone and press ACCEPT.", " から対戦の申し込み! スマホの「ブロモン」を開いて「受ける」を押してください。"), "#ffd860");
    phoneNotify(to, "rpg", tl(to, "Battle request", "対戦の申し込み"), pname(pid)); gSound({ pid: to }, "jobComplete", 0.4);
  }
}
function bmVsYes(ui, G, V) {
  var pid = ui.pid, C = BM_CALL[pid], a = C && C.from;
  delete BM_CALL[pid]; V.view = "vs";
  if (!a || !PPD[a] || bmV(a).callTo !== pid || bmV(a).view !== "wait") { V.note = ui.t("The other player is gone", "相手が いなくなりました"); return; }
  bmV(a).callTo = null; bmVsStart(a, pid, C.flat);
}
function bmVsNo(pid) {
  var C = BM_CALL[pid], a = C && C.from; delete BM_CALL[pid];
  if (bmV(pid).view === "asked") bmV(pid).view = "field";
  if (a && PPD[a] && bmV(a).callTo === pid) { bmV(a).callTo = null; if (bmV(a).view === "wait") bmV(a).view = "vs"; bmV(a).note = tl(a, "The request was declined", "対戦は ことわられました"); bmVsDirty(a); }
}
function bmVsDirty(pid) { var ph = PHONES[pid]; if (ph && ph.app === "rpg" && ph.appState.rpg) ph.appState.rpg.dirty = true; }
function bmVsStart(a, b, flat) {
  var T = [a, b].map(function (p) { return bmG(p).P.map(function (u) { var q = bmOpen(JSON.parse(JSON.stringify(bmPack(u)))); if (flat) { q.l = 50; q.x = bmNeed(50); } bmFull(q); return q; }); });
  var B = bmBattle("vs", T[0], T[1], { a: 9, pid: [a, b], act: [null, null], idle: [0, 0], flat: flat, why: "" });
  B.S[0].n = pname(a); B.S[1].n = pname(b);
  bmSwap(B, 0, 0, true); bmSwap(B, 1, 0, true);
  BM_FIGHTS.push(B);
  [a, b].forEach(function (p, s) { var V = bmV(p); if (BM_CALL[p]) bmVsNo(p); bmShow(V, B, s); V.note = ""; V.callTo = null; gSound({ pid: p }, "trumpetFlare", 0.35); if (!PHONES[p] || PHONES[p].app !== "rpg") phoneNotify(p, "rpg", tl(p, "The battle begins", "対戦が はじまります"), B.S[1 - s].n); bmVsDirty(p); });
  bmVsClock(B, 0);
}
function bmVsClock(B, from) {                                 // 30 seconds to choose, after everything was shown
  var ms = 0, i;
  for (i = from; i < B.E.length; i++) ms += bmMs(B.E[i]);
  B.dl = Date.now() + ms + 600 + BM_TURN_MS;
}
function bmVsPick(pid, act) {
  var B = bmV(pid).B, s = B && B.pid ? B.pid.indexOf(pid) : -1;
  if (s < 0 || B.over !== null) return;
  B.idle[s] = 0; bmVsDo(B, s, act);
}
function bmVsDo(B, s, act) {
  var from = B.E.length, act2;
  if (B.need[0] || B.need[1]) {                               // somebody has to send a new one first
    if (!B.need[s] || act[0] !== "sw") return;
    B.act[s] = act;
    if (B.need[1 - s] && !B.act[1 - s]) return;
    act2 = B.act; B.act = [null, null]; [0, 1].forEach(function (k) { if (act2[k]) bmSwap(B, k, act2[k][1], true); }); bmVsClock(B, from);
  } else {
    if (act[0] !== "mv" && act[0] !== "sw") return;
    B.act[s] = act;
    if (!B.act[1 - s]) return;
    act2 = B.act; B.act = [null, null]; bmTurn(B, act2); bmVsClock(B, from);
    if (B.over !== null) bmVsEnd(B, B.over, "ko");
  }
  B.pid.forEach(bmVsDirty);
}
function bmVsEnd(B, win, why) {                               // the result counts once
  if (B.done) return;
  B.done = true; B.over = win; B.why = why;
  if (why !== "ko") bmSay(B, why === "gave" ? "{0} gave up!" : why === "time" ? "{0} did not choose for too long!" : "{0} left the game!", why === "gave" ? "{0}は 降参した!" : why === "time" ? "{0}は ずっと 選ばなかった!" : "{0}は いなくなった!", String(B.S[1 - win].n));
  bmSay(B, "{0} wins!", "{0}の 勝ち!", String(B.S[win].n));
  B.pid.forEach(function (p, s) { var G = PPD[p] && bmG(p); if (!G) return; if (s === win) G.w++; else G.l++; bmSave(p); bmVsDirty(p); });
  BM_FIGHTS = BM_FIGHTS.filter(function (q) { return q !== B; });
}
function bmVsTick(now) {                                      // every tick, also when the phones are closed
  var i, B, k, L = BM_FIGHTS;
  for (k in BM_CALL) if (now - BM_CALL[k].at > BM_CALL_MS) bmVsNo(k);
  for (i = 0; i < L.length; i++) {
    B = L[i];
    if (B.over === null && now > B.dl) [0, 1].forEach(function (s) {
      var u = bmMe(B.S[s]), j = 0, need = B.need[0] || B.need[1];
      if (B.over !== null || now <= B.dl || B.act[s] || need && !B.need[s]) return;
      if (++B.idle[s] >= 3) { bmVsEnd(B, 1 - s, "time"); return; }
      if (need) { while (B.S[s].T[j].h <= 0) j++; bmVsDo(B, s, ["sw", j]); }
      else { while (j < u.m.length - 1 && !(u.p[j] > 0)) j++; bmVsDo(B, s, ["mv", j]); }
    });
  }
}
function bmVsLeave(pid) {                                     // the player leaves the server: that is a loss
  BM_FIGHTS.slice().forEach(function (B) { var s = B.pid.indexOf(pid); if (s >= 0) bmVsEnd(B, 1 - s, "left"); });
  if (PPD[pid] && PPD[pid].bmv) bmVsStop(pid);
  if (PPD[pid] && PPD[pid].bm) bmSave(pid);
  if (BM_CALL[pid]) bmVsNo(pid);
}

// ---- Screens --------------------------------------------------------------------------------------------------------
var BM_VS_VIEWS = {
  vs: function (ui, G, V) {
    var t = ui.t, L = bmVsOthers(ui.pid), pages = Math.max(1, Math.ceil(L.length / 4)), i, p, y, ok;
    V.page = Math.min(V.page || 0, pages - 1); V.list = L.slice(V.page * 4, V.page * 4 + 4);
    bmTop(ui, t("Online battle", "通信対戦"), G.w + t(" won ", "勝 ") + G.l + t(" lost", "敗"));
    gb(ui, "f1", -0.148, 0.405, 0.284, 0.12, V.flat ? BM_GO : BM_GRAY, t("FLAT", "フラット対戦"), "flat:1", 0.048); gb(ui, "f0", 0.148, 0.405, 0.284, 0.12, V.flat ? BM_GRAY : BM_GO, t("FREE", "フリー対戦"), "flat:0", 0.048);
    bmText(ui, "r", 0, 0.315, 0.038, 0.58, V.flat ? t("Everybody fights with level 50", "Lv50統一: 全員 同じレベルで 戦います") : t("Everybody fights with their own level", "そのままのLv: 育てた レベルで 戦います"), "#dbe5ec");
    if (!L.length) bmLines(ui, "no", t("Nobody else is here.|Ask a friend to come to this world!", "ほかの人が いません。|同じワールドに 友だちを 呼ぼう!"), 0.05, 0.07, 0.048, 13);
    for (i = 0; i < V.list.length; i++) {
      p = V.list[i]; y = 0.225 - i * 0.137; ok = appOwned(p, "rpg") && bmG(p);
      gq(ui, "c" + i, 0, y, 0.59, 0.127, ok ? "#3a2a58" : "#17191e", 0, "call:" + i, "[" + t("ASK FOR A BATTLE", "対戦を申し込む") + "]");
      bmText(ui, "n" + i, -0.275, y + 0.026, 0.05, 0.54, snsCut(pname(p), 14), "#ffffff", "left"); bmText(ui, "s" + i, -0.275, y - 0.03, 0.036, 0.3, !ok ? t("no Blokemon yet", "まだ 始めていません") : ok.w + t(" won ", "勝 ") + ok.l + t(" lost", "敗") + t("  Badges ", "  バッジ ") + ok.b, ok ? "#ffd860" : "#aab0ba", "left");
      if (ok) bmText(ui, "g" + i, 0.28, y - 0.03, 0.038, 0.24, bmVsFree(p) ? t("ASK TO BATTLE", "対戦を申し込む") : t("busy", "いま 対戦できません"), bmVsFree(p) ? "#7be495" : "#aab0ba", "right");
    }
    bmText(ui, "h", 0, -0.335, 0.04, 0.58, V.note || t("Click a player to ask for a battle", "名前を クリックすると 申し込みます"), V.note ? "#ffd860" : "#dbe5ec");
    bmPages(ui, -0.425, V.page, pages);
    bmBack(ui);
  },
  wait: function (ui, G, V, now) {
    var t = ui.t, n = Math.floor(now / 400) % 3, i;
    bmTop(ui, t("Online battle", "通信対戦")); drawBlokemonSprite(ui, G.P[0].s, 0, 0.12, 0.32, false, { key: "wa", up: n === 1 });
    for (i = 0; i < 3; i++) gq(ui, "d" + i, -0.07 + i * 0.07, 0.06, 0.04, 0.04, i === n ? "#7be495" : "#33343a");
    bmLines(ui, "w", snsCut(pname(V.callTo), 12) + t("|has to press ACCEPT on the phone", "さんの|返事を 待っています..."), -0.07, 0.068, 0.05, 12); bmText(ui, "s", 0, -0.2, 0.042, 0.5, Math.max(0, Math.ceil((BM_CALL_MS - now + V.at) / 1000)) + t(" s", "秒"), "#ffd860");
    gb(ui, "x", 0, -0.42, 0.58, 0.12, BM_GRAY, t("STOP", "とりけす"), "stop", 0.054);
  },
  asked: function (ui, G, V, now) {
    var t = ui.t, C = BM_CALL[ui.pid], O;
    if (!C) { V.view = "field"; bmFieldView(ui, G, V, now); return; }
    O = bmG(C.from); bmTop(ui, t("Battle request!", "対戦の 申し込み!")); if (O) drawBlokemonSprite(ui, O.P[0].s, 0, 0.13, 0.32, false, { key: "wa" });
    bmText(ui, "n", 0, 0.05, 0.062, 0.57, snsCut(pname(C.from), 12), "#ffffff"); bmText(ui, "r", 0, -0.025, 0.044, 0.57, C.flat ? t("Flat battle: all Lv50", "フラット対戦 (Lv50統一)") : t("Free battle: own levels", "フリー対戦 (そのままのLv)"), "#ffd860"); bmText(ui, "s", 0, -0.085, 0.04, 0.5, Math.max(0, Math.ceil((BM_CALL_MS - now + C.at) / 1000)) + t(" s", "秒"), "#c3c8d2");
    gb(ui, "y", 0, -0.2, 0.58, 0.14, BM_GO, t("ACCEPT", "受ける"), "yes", 0.066); gb(ui, "x", 0, -0.36, 0.58, 0.12, BM_RED, t("DECLINE", "断る"), "no", 0.056);
  },
  vend: function (ui, G, V, now) {
    var t = ui.t, B = V.last, w = B.over === V.me, k = Math.floor(now / 400) % 2;
    bmText(ui, "a", 0, 0.42, 0.11, 0.57, w ? t("YOU WIN!", "あなたの勝ち!") : t("YOU LOSE", "あなたの負け"), w ? k ? "#ffe25a" : "#fff6c0" : "#a8c0e0"); bmScene(ui, 9, 0.17, 0.36, 3); drawBlokemonSprite(ui, bmMe(B.S[V.me]).s, 0, 0.02, 0.29, false, { key: "ve", up: w && k === 1 });
    bmText(ui, "v", 0, -0.075, 0.046, 0.57, t("against ", "相手: ") + snsCut(String(B.S[1 - V.me].n), 12), "#ffffff"); bmText(ui, "r", 0, -0.145, 0.05, 0.57, t("Online: ", "通算: ") + G.w + t(" won ", "勝 ") + G.l + t(" lost", "敗"), "#ffd860"); bmText(ui, "h", 0, -0.21, 0.038, 0.57, t("Your team is as it was before", "手持ちの HP・PPは 対戦前のままです"), "#7be495");
    gb(ui, "ok", 0, -0.38, 0.575, 0.13, BM_GO, "OK", "vok", 0.064);
  }
};
function bmVsClick(ui, G, V, k, p) {
  var pid = ui.pid;
  V.note = "";
  if (k === "back") V.view = "field";
  else if (k === "flat") V.flat = p[1] === "1";
  else if (k === "page") V.page = ((V.page || 0) + Number(p[1]) + Number(p[2])) % Number(p[2]);
  else if (k === "call") bmVsCall(ui, G, V, (V.list || [])[Number(p[1])]);
  else if (k === "stop") bmVsStop(pid);
  else if (k === "yes") bmVsYes(ui, G, V);
  else if (k === "no") bmVsNo(pid);
  else if (k === "vok") { V.view = "vs"; V.last = null; V.page = 0; }
}
