// ============================================================================
// 13_econ_fun.js  -  What makes it exciting: bonus for coming back every day, ranks
//   Bonus      the first time on a new day: more with every day in a row, the 7th is the big one, then from the start. Saved with the player (eco_life: dd, dn)
//   Rank       by what was earned with selling, requests and work (ecoL.k, not with games). A prize for each step (eco_life: rk). Shown in the list of players (key G)
// ECO.FUN = false: all of it off
// ============================================================================
var FUN = { DAYS: [100, 200, 300, 400, 500, 700, 2000] };      // Coins for the first to the seventh day in a row
var FUN_RANK = [[0, "Newcomer", "見習い", 0], [3000, "Citizen", "町民", 500], [15000, "Artisan", "職人", 1500], [50000, "Notable", "名士", 3000], [150000, "Rich", "富豪", 6000], [400000, "Magnate", "大富豪", 12000], [1000000, "Legend", "伝説", 30000]];      // Coins earned, name, prize
function funPay(pid, n) { PD(pid).coins += n; statAdd(pid, "earned", n); savePhoneData(pid); pSound(pid, "big"); }
function funRank(pid) { return FUN_RANK[Math.min(ecoL(pid).rk || 0, FUN_RANK.length - 1)]; }
function funNext(pid) { return FUN_RANK[(ecoL(pid).rk || 0) + 1] || null; }
function funAll(en, jp) { onlineIds().forEach(function (p) { if (PPD[p] && !LANG_WAIT[p]) ecoSay(p, en, jp, "#ffe070"); }); }
function funDaily(pid) {
  var L = ecoL(pid), d = ecoDay(), i, n;
  if (L.dd >= d) return;
  L.dn = L.dd === d - 1 ? (L.dn || 0) + 1 : 1; L.dd = d; ecoLSave(pid); i = (L.dn - 1) % 7; n = FUN.DAYS[i]; funPay(pid, n);
  ecoSay(pid, "Day " + L.dn + " in a row: +" + pfmt(n) + " Coins. Tomorrow: " + pfmt(FUN.DAYS[(i + 1) % 7]), "連続ログイン" + L.dn + "日目: +" + pfmt(n) + "コイン！ 明日は " + pfmt(FUN.DAYS[(i + 1) % 7]) + "コイン", "#80ff90");
}
function funTick(ids) {                                 // once a second
  if (!ECO.FUN || !twDone() || !ids.length) return;
  ids.forEach(function (pid) {
    if (!PPD[pid] || LANG_WAIT[pid]) return;
    var q = funNext(pid), L = ecoL(pid); funDaily(pid);
    if (!q || (L.k || 0) < q[0]) return;
    L.rk = (L.rk || 0) + 1; ecoLSave(pid); funPay(pid, q[3]);
    funAll(pname(pid) + " is now: " + q[1] + "!  Prize " + pfmt(q[3]) + " Coins", pname(pid) + " さんが「" + q[2] + "」に昇格！ お祝い " + pfmt(q[3]) + "コイン");
  });
}
(function () {
  APP_REGISTRY.eco.v_fun = function (pid, ui, st, t) {
    var L = ecoL(pid), r = funRank(pid), q = funNext(pid), k = L.k || 0, n = (L.dn || 0) % 7, w = q ? Math.max(0.01, Math.min(1, (k - r[0]) / (q[0] - r[0]))) * 0.54 : 0.54, i;
    this.head(ui, "RANK & BONUS", "ランクとボーナス", "#a07a10", "Earn Coins and move up", "売る・依頼・仕事で稼ぐと昇格します");
    this.text(ui, 0, 0.29, 0.056, t(r[1], r[2]), "#ffe070");
    ui.block(0, 0.225, 0.54, 0.04, "#26262c", "", 0.008, null); ui.block(-0.27 + w / 2, 0.225, w, 0.04, "#25a04a", "", 0.012, null);
    this.text(ui, 0, 0.165, 0.036, q ? t("Next: ", "次は ") + t(q[1], q[2]) + t(", ", "  あと ") + pfmt(Math.max(0, q[0] - k)) + t(" to go, prize ", "  賞金 ") + pfmt(q[3]) : t("The highest rank!", "最高ランクです！"), "#ffffff");
    this.text(ui, 0, 0.09, 0.038, t("Days in a row: ", "連続ログイン: ") + (L.dn || 0) + t("", "日"), "#a9d4ff");
    for (i = 0; i < 7; i++) ui.block((i - 3) * 0.082, 0.02, 0.076, 0.07, i < (n || (L.dn ? 7 : 0)) ? "#25a04a" : "#3a3c44", FUN.DAYS[i] > 999 ? FUN.DAYS[i] / 1000 + "k" : String(FUN.DAYS[i]), 0.012);
    this.back(ui);
  };
})();
