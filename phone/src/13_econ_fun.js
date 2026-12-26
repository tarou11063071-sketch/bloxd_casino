// ============================================================================
// 13_econ_fun.js  -  What makes it exciting: treasure hunt for everybody, bonus for coming back every day, ranks
//   Treasure   every FUN.MS a box comes down outside the town, everybody gets an arrow. The first three who touch it get Coins. One of five is golden: 3 times as much
//   Bonus      the first time on a new day: more with every day in a row, the 7th is the big one, then from the start. Saved with the player (eco_life: dd, dn)
//   Rank       by what was earned with selling, requests, work and treasures (ecoL.k, not with games). A prize for each step (eco_life: rk). Shown in the list of players (key G)
// ECO.FUN = false: all of it off
// ============================================================================
var FUN = { MS: 10 * 60000, STAY: 4 * 60000, PAY: [1500, 800, 400], GOLD: 3, DAYS: [100, 200, 300, 400, 500, 700, 2000] };      // time between two boxes, how long one lies there, Coins for the first, second, third
var FUN_RANK = [[0, "Newcomer", "見習い", 0], [3000, "Citizen", "町民", 500], [15000, "Artisan", "職人", 1500], [50000, "Notable", "名士", 3000], [150000, "Rich", "富豪", 6000], [400000, "Magnate", "大富豪", 12000], [1000000, "Legend", "伝説", 30000]];      // Coins earned, name, prize
var FUN_AT = 0, FUN_BOX = null, FUN_SHOWN = {};              // when the next one comes, { p, g: golden, e: end, w: who had it, ids }, { player: arrow is shown }
function funPay(pid, n) { PD(pid).coins += n; statAdd(pid, "earned", n); savePhoneData(pid); pSound(pid, "big"); }
function funRank(pid) { return FUN_RANK[Math.min(ecoL(pid).rk || 0, FUN_RANK.length - 1)]; }
function funNext(pid) { return FUN_RANK[(ecoL(pid).rk || 0) + 1] || null; }
function funAll(en, jp) { onlineIds().forEach(function (p) { if (PPD[p] && !LANG_WAIT[p]) ecoSay(p, en, jp, "#ffe070"); }); }
function funGround(x, z) {                                   // dry ground under the sky, or null
  for (var y = TW.y + 40, b; y > TW.y - 40; y--) {
    b = blockAt(x, y, z).split("|")[0];
    if (/unloaded|water|lava|leaves|log|cactus|ice|magma/i.test(b)) return null;
    if (b && !TW_SOFT.test(b) || b === "Grass Block") return y > TW.y + 36 ? null : y + 1;
  }
  return null;
}
function funDrop(now, ids) {
  var L = ids.filter(function (p) { return PPD[p] && camPos(p) && !RTP_GO[p]; }), T = L.filter(function (p) { return tuInTown(camPos(p)); }), i, a, f, me, x, z, y, g;
  if (T.length) L = T;                                       // near those in the town, if there is somebody
  if (!L.length) return;
  me = camPos(L[Math.floor(Math.random() * L.length)]);
  for (i = 0; i < 6 && !camNearLimit(); i++) {
    a = Math.random() * 6.283; f = 45 + Math.random() * 50; x = Math.floor(me[0] + Math.cos(a) * f); z = Math.floor(me[2] + Math.sin(a) * f);
    if (tuOff(x, z) || (y = funGround(x, z)) === null) continue;
    g = Math.random() < 0.2; FUN_BOX = { p: [x + 0.5, y, z + 0.5], g: g, e: now + FUN.STAY, w: [], ids: [] }; FUN_AT = now + FUN.MS;
    if (!PHONE_CROWD) [[0.9, 0.9, 60], [0.25, 40, 200]].forEach(function (q) {      // the box and a beam of light
      var c = pColor(g ? "#ffd020" : "#40c8ff"), id = vmMesh("Box", { width: q[0], height: q[1], depth: q[0], diffuseColor: c, emissiveColor: c, hideDist: q[2] }, FUN_BOX.p, y);
      if (id !== null) { FUN_BOX.ids.push(id); EC_IDS[id] = null; vmAll(id, "canAttack", false); }
    });
    i = FUN.PAY[0] * (g ? FUN.GOLD : 1);
    funAll((g ? "GOLDEN TREASURE" : "TREASURE") + " outside the town! Follow the arrow and touch it: " + pfmt(i) + " Coins for the first.", (g ? "黄金のお宝" : "お宝") + "が町の外に出現！ 矢印を追って最初に触れた人に " + pfmt(i) + "コイン！"); return;
  }
}
function funEnd() { if (FUN_BOX) FUN_BOX.ids.forEach(function (id) { vmDrop(id); delete EC_IDS[id]; }); FUN_BOX = null; }
function funArrow(pid) {                                     // not in the tutorial: there is one arrow already
  var b = FUN_BOX && !ecoGoal(pid) && !ecoL(pid).na && FUN_BOX.w.indexOf(snsWho(pid)) < 0 ? FUN_BOX : null, k = b ? b.p.join() : "";
  if ((FUN_SHOWN[pid] || "") === k || typeof api.setDirectionArrow !== "function") return;
  FUN_SHOWN[pid] = k;
  if (b) apiTry("setDirectionArrow", pid, "fun", b.p, tl(pid, "TREASURE", "お宝"), true, { color: b.g ? "#ffd020" : "#40c8ff", fontSize: "26px", fontWeight: "700" }); else apiTry("clearDirectionArrow", pid, "fun");
}
function funTouch(ids) {
  var b = FUN_BOX, most = Math.max(1, Math.min(FUN.PAY.length, ids.length));
  ids.map(function (p) { var q = PPD[p] && camPos(p); return [p, q ? camFar(q, b.p) : 99]; }).sort(function (a, c) { return a[1] - c[1]; }).forEach(function (q) {
    var p = q[0], w = snsWho(p), n, k = b.w.length;
    if (q[1] > 2.5 || k >= most || b.w.indexOf(w) >= 0 || !ecoAlive(p)) return;
    b.w.push(w); n = FUN.PAY[k] * (b.g ? FUN.GOLD : 1); funPay(p, n); ecoCredit(p, n);
    funAll("Treasure, place " + (k + 1) + ": " + pname(p) + " +" + pfmt(n) + " Coins", "お宝 " + (k + 1) + "着: " + pname(p) + " さん +" + pfmt(n) + "コイン");
  });
  if (b.w.length >= most) funEnd();
}
function funDaily(pid) {
  var L = ecoL(pid), d = ecoDay(), i, n;
  if (L.dd >= d) return;
  L.dn = L.dd === d - 1 ? (L.dn || 0) + 1 : 1; L.dd = d; ecoLSave(pid); i = (L.dn - 1) % 7; n = FUN.DAYS[i]; funPay(pid, n);
  ecoSay(pid, "Day " + L.dn + " in a row: +" + pfmt(n) + " Coins. Tomorrow: " + pfmt(FUN.DAYS[(i + 1) % 7]), "連続ログイン" + L.dn + "日目: +" + pfmt(n) + "コイン！ 明日は " + pfmt(FUN.DAYS[(i + 1) % 7]) + "コイン", "#80ff90");
}
function funTick(now, ids) {                                 // once a second
  if (!ECO.FUN || !twDone() || !ids.length) return;
  FUN_AT = FUN_AT || now + FUN.MS / 2;
  if (FUN_BOX) { funTouch(ids); if (FUN_BOX && now > FUN_BOX.e) { if (!FUN_BOX.w.length) funAll("The treasure is gone.", "お宝は消えてしまいました。"); funEnd(); } } else if (now >= FUN_AT) funDrop(now, ids);
  ids.forEach(function (pid) {
    if (!PPD[pid] || LANG_WAIT[pid]) return;
    var q = funNext(pid), L = ecoL(pid); funDaily(pid); funArrow(pid);
    if (!q || (L.k || 0) < q[0]) return;
    L.rk = (L.rk || 0) + 1; ecoLSave(pid); funPay(pid, q[3]);
    funAll(pname(pid) + " is now: " + q[1] + "!  Prize " + pfmt(q[3]) + " Coins", pname(pid) + " さんが「" + q[2] + "」に昇格！ お祝い " + pfmt(q[3]) + "コイン");
  });
}
(function () {
  APP_REGISTRY.eco.v_fun = function (pid, ui, st, t) {
    var L = ecoL(pid), r = funRank(pid), q = funNext(pid), k = L.k || 0, n = (L.dn || 0) % 7, w = q ? Math.max(0.01, Math.min(1, (k - r[0]) / (q[0] - r[0]))) * 0.54 : 0.54, i, m = Math.max(1, Math.ceil((FUN_AT - Date.now()) / 60000));
    this.head(ui, "RANK & TREASURE", "ランクとお宝", "#a07a10", "Earn Coins and move up", "売る・依頼・仕事・お宝で稼ぐと昇格します");
    this.text(ui, 0, 0.29, 0.056, t(r[1], r[2]), "#ffe070");
    ui.block(0, 0.225, 0.54, 0.04, "#26262c", "", 0.008, null); ui.block(-0.27 + w / 2, 0.225, w, 0.04, "#25a04a", "", 0.012, null);
    this.text(ui, 0, 0.165, 0.036, q ? t("Next: ", "次は ") + t(q[1], q[2]) + t(", ", "  あと ") + pfmt(Math.max(0, q[0] - k)) + t(" to go, prize ", "  賞金 ") + pfmt(q[3]) : t("The highest rank!", "最高ランクです！"), "#ffffff");
    this.text(ui, 0, 0.09, 0.038, t("Days in a row: ", "連続ログイン: ") + (L.dn || 0) + t("", "日"), "#a9d4ff");
    for (i = 0; i < 7; i++) ui.block((i - 3) * 0.082, 0.02, 0.076, 0.07, i < (n || (L.dn ? 7 : 0)) ? "#25a04a" : "#3a3c44", FUN.DAYS[i] > 999 ? FUN.DAYS[i] / 1000 + "k" : String(FUN.DAYS[i]), 0.012);
    ui.block(0, -0.12, 0.58, 0.15, FUN_BOX ? "#a07a10" : "#26262c", "", 0.012, null);
    this.text(ui, 0, -0.09, 0.044, FUN_BOX ? t("Treasure is out there now!", "お宝が出現中！") : t("Next treasure: about ", "次のお宝: 約") + m + t(" min", "分後"), "#ffe070");
    this.text(ui, 0, -0.15, 0.034, t("Touch it first: ", "早い順に ") + FUN.PAY.join(" / ") + t(" Coins", " コイン"), "#ffffff");
    ui.button(0, -0.29, 0.58, 0.11, L.na ? "#4a4c54" : "#25a04a", "", "funar", L.na ? t("TREASURE ARROW: OFF", "お宝の矢印: オフ") : t("TREASURE ARROW: ON", "お宝の矢印: オン")); this.back(ui);
  };
  ECO_BIZ.funar = function (pid) { var L = ecoL(pid); L.na = L.na ? 0 : 1; ecoLSave(pid); funArrow(pid); };
})();
