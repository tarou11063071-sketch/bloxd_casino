// ============================================================================
// 13_econ_tutor.js  -  The tutorial: shows step by step where to go and what to press
//   tuNow(pid): the step of the moment, found out from what the player has and where he stands (nothing is remembered, so nobody gets stuck)
//   In the world: the arrow of the game (ecoArrow), a big arrow over the place, yellow dots that run toward it. At the side of the screen: what to do.
//   On the phone: a yellow frame and an arrow at the button that has to be pressed.
//   /tutorial = on or off   /tutorial skip = next goal (without its Coins)
// ============================================================================
var TU = {}, TU_OLD = [], TU_DOTS = 6, TU_INK = "#ffe030", TU_NEAR = 5;     // TU: { player: { S: step, ids, to: place, hud } }
function tuEarn(pid, need, why, whyJp) {                     // Coins are missing: sell something, or go and get something
  var it = PHONE_CONFIG.CASH_ITEMS.filter(function (q) { return cashHave(pid, q[0]) > 0; })[0], n = Math.max(0, need - Math.floor(PD(pid).coins)), i, S;
  if (it) {
    i = PHONE_CONFIG.CASH_ITEMS.indexOf(it);
    S = tuAt(pid, "cash", "Sell " + it[0] + " at the gold counter", "金色のカウンターで「" + it[2] + "」を売ろう", [["cash", "sell:" + i, Math.floor(i / CASH_ROWS)], ["cash", "page"], ["eco", "app:cash"]]);
  } else { S = tuGather(pid, "Maple Log"); S.en = "Collect Maple Logs to sell"; S.jp = "「メープルの原木」を集めて売ろう"; }
  if (need) { S.en2 = why + ": " + pfmt(n) + " Coins more"; S.jp2 = whyJp + "まで、あと " + pfmt(n) + "コイン"; }
  return S;
}
function tuAt(pid, id, en, jp, press) { var p = ecoPlace(pid, id); return { at: p, name: ecoPlaceName(pid, id), en: en, jp: jp, press: press, open: true }; }
function tuFind(pid) {
  var g = ecoG(pid), q = ecoGoal(pid), k, L, D, i, n, free, L0;
  if (LANG_WAIT[pid]) return { at: null, en: "Choose your language", jp: "言語を選んでください / Choose your language", en2: "/lang jp = 日本語    /lang en = English", jp2: "/lang jp = 日本語    /lang en = English", press: [] };
  if (!q || !g.a || !TOWN.ON) return null;
  if (!twDone()) return TW ? { at: null, en: "The town is being built. Please wait", jp: "町を作っています。少し待ってね", press: [] } : null;
  k = q[0];
  if (k === "visit") return { at: ecoPlace(pid, "guide"), name: tl(pid, "TOWN", "町"), en: "Walk to the yellow arrow", jp: "黄色い矢印の場所まで歩こう", press: [] };
  if (k === "sell") return tuEarn(pid, 0);
  if (k === "job") return tuAt(pid, "job", "Choose a job (Miner is easy)", "好きな職業を選ぼう (鉱夫がおすすめ)", [["eco", "job:miner"], ["eco", "go:job"]]);
  if (k === "req") {
    L = ecoTown(pid); D = ecoTownDone(pid); if (ecoEasy(pid) && D.indexOf(0) < 0) L = [L[0]];
    for (i = 0; i < L.length; i++) if (D.indexOf(i) < 0 && cashHave(pid, L[i][0]) >= L[i][1]) return tuAt(pid, "req", "Give " + L[i][0] + " to the town", "「" + ecoName(pid, L[i][0]) + "」を町に納品しよう", [["eco", "town:" + i], ["eco", "tab:0", 1], ["eco", "go:req"]]);
    for (n = i = 0; i < L.length; i++) if (D.indexOf(i) < 0 && (D.indexOf(n) >= 0 || (cashHave(pid, L[i][0]) || 0) / L[i][1] > (cashHave(pid, L[n][0]) || 0) / L[n][1])) n = i;
    L0 = cashHave(pid, L[n][0]) || 0;
    return Object.assign(tuGather(pid, L[n][0]), { en: "Collect " + L[n][0] + ": " + L0 + " / " + L[n][1], jp: "「" + ecoName(pid, L[n][0]) + "」を集めよう: " + L0 + " / " + L[n][1], en2: "The town pays " + pfmt(L[n][2]) + " Coins for it", jp2: "町が " + pfmt(L[n][2]) + "コインで買ってくれます" });
  }
  if (k === "land") {
    free = twSale(pid);
    if (!free.length && twSmall(pid) && !((TW.m || {}).home1 && TW.m.home2)) return { at: [TW.x, TW.y + 1, TW.z + 55], en: "Small plots are being built in the south", jp: "南側に小さな土地を準備中です。少し待ってね", press: [] };
    if (!free.length) return { at: null, en: "Go outside and type /land", jp: "町の外で /land と入力して土地を買おう", press: [["shop", "buy:"], ["shop", "wild"]] };
    n = Math.min.apply(null, free.map(twPrice));
    if (PD(pid).coins < n) return tuEarn(pid, n, "Your own land", "自分の土地");
    return tuAt(pid, "land", free[0].n > 20 ? "Buy a small plot in the south (yellow post)" : "Buy the land at the yellow post", free[0].n > 20 ? "南側の小さな土地を買おう (黄色い柱)" : "黄色い柱の土地を買おう", [["shop", "buy:"], ["shop", "land"], ["eco", "land"], ["eco", "go:tax"]]);
  }
  if (k === "shop") {
    L = VM_PUT[pid] ? tuAt(pid, "land", "Right click the ground of your land", "自分の土地の地面を右クリックして置こう", []) : tuAt(pid, "land", "You got a vending machine! Put it on your land", "自販機をゲット！自分の土地に置こう", [["shop", "place"], ["shop", "go:main"]]);
    L.open = false; if (!VM_PUT[pid]) { L.tip = "Phone > My Shop > MACHINE"; L.tipJp = "スマホの「お店」>「自販機を設置」"; }
    return L;
  }
  if (k === "co") return { at: null, en: "There are companies, too!", jp: "「会社」というシステムもあります", en2: "Found one, work in one, or list it. Business Center (west)", jp2: "会社を作る・働く・上場する。場所は西のビジネスセンター", press: [] };
  if (k === "stock") {
    L = stockAll().slice().sort(function (a, b) { return stockPrice(a.id) - stockPrice(b.id); })[0]; n = stockPrice(L.id) * 2;
    if (PD(pid).coins < n) return tuEarn(pid, n, "A stock", "株");
    return tuAt(pid, "xch", "Buy one stock", "株を1つ買ってみよう", [["stock", "buy:"], ["eco", "app:stock"]]);
  }
  if (k === "rtp") {
    if (RTP_GO[pid]) return { at: null, en: "On the way ...", jp: "移動しています…", press: [] };
    L = tuAt(pid, "rtp", "The last step: click the code block", "最後は広場のコードブロックでRTPをしよう", []);
    L.tip = "Click the code block"; L.tipJp = "コードブロックをクリック"; L.en2 = "RTP brings you to a random place far away"; L.jp2 = "遠くのランダムな場所へ移動します"; return L;
  }
  return null;
}
function tuState(pid, app) {                                 // the app opens where the step is: page of the goods
  var S = tuNow(pid), q = S && S.press[0];
  if (q && app === "cash" && q[0] === "cash") return { page: q[2], n: CASH_COUNTS.length - 1 };
  return null;
}
function tuNow(pid) {
  var S = psafe(function () { return tuFind(pid); }, null), me = camPos(pid), ph = PHONES[pid], g = ecoG(pid);
  if (!S) return null;
  S.near = !!S.at && !!me && camFar(me, S.at) < TU_NEAR;
  S.tap = !!ph && !ph.pc && S.press.some(function (q) { return q[0] === ph.app; });
  S.key = g.s + S.en + S.near + S.tap + !S.at + (S.en2 || "") + (S.tip || "") + (S.name || "");
  return S;
}
// ---- At the side of the screen -------------------------------------------------------------------------------------
function tuHud(pid, S) {
  var T = TU[pid], q = S && ecoGoal(pid), t = function (a, b) { return tl(pid, a, b); }, L, how, o, was = T.hud || "";
  if (!S || phoneHudOn(pid) && PHONES[pid]) { if (T.hud !== "") { T.hud = ""; if (!S) pOpt(pid, "RightInfoText", ""); } return; }
  if (was === S.key) return;
  phoneHudGone(pid); T.hud = S.key;
  how = S.tap ? t("Press the button in the yellow frame", "黄色い枠のボタンを押そう") : S.tip && (S.near || !S.at) ? t(S.tip, S.tipJp) : !S.at ? "" : S.near ? S.open ? t("Right click the counter or post", "目の前の台や柱を右クリック") : "" : t("Follow the yellow arrow", "黄色い矢印と点の方へ進もう");
  o = function (s, c, z) { L.push({ str: s + "\n", style: { color: c, fontSize: z + "px", fontWeight: "700" } }); }; L = [];
  o(t("TUTORIAL ", "チュートリアル ") + (ecoG(pid).s + 1) + " / " + ECO_GOALS.length + "  " + t(q[1], q[2]), "#ffffff", 18);
  o(t(S.en, S.jp), TU_INK, 24); if (S.en2) o(t(S.en2, S.jp2), "#a9e0ff", 19); if (how) o(how, "#8dffa8", 20);
  if (!LANG_WAIT[pid]) o((q[3] ? t("Prize: ", "報酬: ") + pfmt(q[3]) + coinWord(pid) : t("Goes on by itself", "自動で次へ進みます")) + t("   off: /tutorial", "   消す: /tutorial"), "#d8dee8", 14);
  try { api.setClientOption(pid, "RightInfoText", L); } catch (e) { pOpt(pid, "RightInfoText", L.map(function (l) { return l.str; }).join("")); }
}
// ---- In the world: arrow and dots, only for this player. Not while the phone is open: its boxes come first -----------------------
function tuIds() { var L = []; for (var k in TU) L = L.concat(TU[k].ids || []); return L.concat(TU_OLD.map(function (q) { return q[0]; })).filter(function (i) { return i !== null; }); }
function tuHide(pid) { var T = TU[pid]; if (T && T.ids) { T.ids.forEach(tuDrop); T.ids = null; } }
function tuDrop(id) {                                        // out of sight first: also when the game does not take it away at once (then again and again)
  if (id === null) return;
  vmAll(id, "canSee", false); apiTry("setPosition", id, 0, -90, 0);
  var r = vmDrop(id); if (r === false || r === null) TU_OLD.push([id, 0]);
}
function tuEnd(pid) { tuHide(pid); delete TU[pid]; }
function tuBox(pid, p, w, h, tag) {
  var id = vmMesh("Box", { width: w, height: h, depth: w, diffuseColor: pColor(TU_INK), emissiveColor: pColor(TU_INK), hideDist: 140 }, p, p[1]);
  TU[pid].ids.push(id); if (id === null) return;             // remembered before anything else can go wrong
  apiTry("setTargetedPlayerSettingForEveryone", id, "canSee", false); pEnt(pid, id, "canSee", true); pEnt(pid, id, "canAttack", false);
  if (tag) tuTag(pid, id, tag);
}
function tuTag(pid, id, tag) {
  pEnt(pid, id, "nameTagInfo", { backgroundColor: "rgba(10,14,20,0.8)", content: [{ str: tag, style: { color: TU_INK, fontSize: "34px", fontWeight: "700" } }] });
}
function tuShow(pid, S, to, own) {
  var T = TU[pid] || (TU[pid] = {}), ph = PHONES[pid], p, k = S && S.press.length ? S.key : "", name = own || S && S.name || "", key = to ? to.map(Math.round).join() + name : "";
  tuHud(pid, S);
  if (S && !LANG_WAIT[pid] && ecoGoal(pid)[0] === "sell" && !ecoG(pid).k && twDone()) {      // something to sell for the first time
    ecoG(pid).k = 1; ecoGSave(pid); var n = apiTry("giveItem", pid, "Coal", 10); if (n !== 0) ecoSay(pid, "A gift: 10 Coal. Sell it at the gold counter!", "プレゼント: 石炭10個。金色のカウンターで売ってみよう！", "#80ff90");
  }
  if (ph && !ph.pc && T.k !== k && /^(eco|cash|shop|blozon|stock)$/.test(ph.app)) { T.k = k; phoneRenderApp(ph); }      // another button is the next one
  T.k = k;
  if (!to || ph || twDone() && (p = camPos(pid)) && twUse(pid, twPlotAt(Math.floor(p[0]), Math.floor(p[2]))) || PMESH_COUNT > PHONE_CONFIG.TOTAL_MESH_LIMIT - 120) { tuHide(pid); return; }
  if (T.ids && T.to === key) return;
  T.to = key; T.at = to; T.up = S && S.at === to && S.up || 0;      // over a tree, not in its leaves
  if (T.ids && T.ids[3] !== null && T.name && name) { if (T.name !== name) tuTag(pid, T.ids[3], T.name = name); tuPlace(pid, Date.now()); return; }      // the same boxes go to the next place
  tuHide(pid); T.ids = []; T.name = name;
  [[0.25, 0.25], [0.65, 0.25], [1.05, 0.25], [0.35, 0.8]].forEach(function (q, i) { tuBox(pid, [to[0], to[1] + T.up + 2 + i * 0.25, to[2]], q[0], q[1], i === 3 ? name : ""); });      // a thick arrow that points down
  for (var i = 0; i < TU_DOTS; i++) tuBox(pid, to, 0.22, 0.22, "");
  tuPlace(pid, Date.now());
}
function tuPlace(pid, now) {
  var T = TU[pid], me = camPos(pid), a = T.at, i, d, k, x, up = Math.abs(now % 1000 - 500) / 1000;
  if (!T.ids || !me) return;
  for (i = 0; i < 4; i++) if (T.ids[i] !== null) apiTry("setPosition", T.ids[i], a[0], a[1] + T.up + 1.4 + up + i * 0.25, a[2]);
  d = Math.max(0.1, Math.sqrt((a[0] - me[0]) * (a[0] - me[0]) + (a[2] - me[2]) * (a[2] - me[2])));
  for (i = 0; i < TU_DOTS; i++) {                            // from the feet toward the place, again and again
    k = 1.5 + i * 1.5 + now % 1000 / 1000 * 1.5; x = Math.min(1, k / d);
    if (T.ids[4 + i] !== null) apiTry("setPosition", T.ids[4 + i], me[0] + (a[0] - me[0]) * x, me[1] + 0.25 + Math.max(-k, Math.min(k, a[1] - me[1])) * x, me[2] + (a[2] - me[2]) * x);
  }
}
function tuMove(now) { TU_OLD = TU_OLD.filter(function (q) { return apiTry("deleteMeshEntity", q[0]) === false && ++q[1] < 40; }); for (var k in TU) if (TU[k].ids) tuPlace(k, now); }
// ---- On the phone ---------------------------------------------------------------------------------------------------------
function tuMark(ph, ui) {
  if (ph.pc || ph.app === "settings") return;
  var S = tuNow(ph.pid), i, k, m, q, best = null;
  for (i = 0; S && i < S.press.length && !best; i++) {
    q = S.press[i]; if (q[0] !== ph.app) continue;
    if (q[2] !== undefined && ph.app === "cash" && (ui.state.page || 0) !== q[2]) continue;
    for (k = 0; k < ph.content.length && !best; k++) { m = PMESH[ph.content[k]]; if (m && m.btnId && (m.btnId === q[1] || /:$/.test(q[1]) && m.btnId.indexOf(q[1]) === 0)) best = m; }
  }
 
  if (!best) return;
  var s = ph.S, x = best.lx / s, y = best.ly / s, w = best.lw / s, h = best.h / s, b = 0.009, z = 0.016;
  [[x, y + h / 2, w + b * 2, b], [x, y - h / 2, w + b * 2, b], [x - w / 2, y, b, h], [x + w / 2, y, b, h]].forEach(function (r) { ui.part(r[0], r[1], r[2], r[3], TU_INK, z, 0.006, TU_INK); });
  ui.line(Math.min(0.25, x + w / 2 - 0.035), y + h / 2 + 0.022, 0.07, "▼", TU_INK);
}
function tuCommand(pid, arg) {
  var g = ecoG(pid), q = ecoGoal(pid);
  if (!q) { ecoSay(pid, "You have finished the tutorial. /help explains everything.", "チュートリアルは終わっています。遊び方は /help で見られます。", "#80ff90"); return; }
  if (arg === "skip") { if (q[0] === "req") g.m = 1; g.s++; g.a = 1; ecoGSave(pid); if (ecoGoal(pid)) ecoGoalSay(pid); }
  else { g.a = arg === "on" ? 1 : arg === "off" ? 0 : g.a ? 0 : 1; ecoGSave(pid); if (g.a) ecoGoalSay(pid); else ecoSay(pid, "The tutorial is off. /tutorial shows it again.", "チュートリアルを消しました。/tutorial でまた表示します。"); }
  ecoArrow(pid);
}
