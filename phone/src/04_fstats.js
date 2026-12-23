// ============================================================================
// 04_fstats.js  -  STATS: your record (saved per player)
//   Coins earned, casino plays / win rate, biggest win, total spent, stock P/L, assets.
//   Bars: length = share of the biggest value on the screen. 14 meshes.
// ============================================================================
var STAT_WORDS = ["EARNED", "PLAYS", "WIN RATE", "MAX WIN", "SPENT", "STOCK", "ASSETS"];      // block letters
var STAT_WORDS_JP = ["カセイダ", "アソンダ", "カッタ %", "サイコウ", "ツカッタ", "カブ", "ゼンザイサン"];
registerApp({
  id: "stats", name: "Stats", jp: "ステータス", iconColor: "#5a2a9a", icon: [-0.06, -0.06, 0.4, 0.14, "#ffd040"],
  defaultInstalled: false, price: 0,
  description: "Your record: Coins earned, win rate, biggest win.", descJp: "戦績: 累計獲得コイン、勝率、最大勝利額など。",
  rows: function (pid) {
    var s = PD(pid).stats, d = PD(pid), t = function (en, jp) { return tl(pid, en, jp); };
    var plays = s.plays || 0, wins = s.wins || 0, rate = plays ? Math.round(wins / plays * 1000) / 10 : 0;
    var assets = d.coins + d.bank + PHONE_HOOKS.getChips(pid) + (typeof stockValue === "function" ? stockValue(pid) : 0);
    return [
      [t("Coins earned", "累計獲得コイン"), s.earned || 0, pfmt(s.earned || 0) + coinWord(pid), "#f0c830"],
      [t("Casino plays", "カジノ総プレイ"), plays, pfmt(plays) + t(" games", "回"), "#d83050"],
      [t("Win rate", "勝率"), rate, rate + "% (" + wins + t(" wins", "勝") + ")", "#40d070"],
      [t("Biggest win", "最大勝利額"), s.maxWin || 0, pfmt(s.maxWin || 0) + coinWord(pid), "#ff9030"],
      [t("Total spent", "総購入額"), s.spent || 0, pfmt(s.spent || 0) + coinWord(pid), "#3a8af0"],
      [t("Stock P/L", "株の損益"), Math.abs(s.stockProfit || 0), ((s.stockProfit || 0) >= 0 ? "+" : "") + pfmt(s.stockProfit || 0) + coinWord(pid), (s.stockProfit || 0) >= 0 ? "#40e080" : "#ff5050"],
      [t("Total assets", "総資産"), assets, pfmt(assets) + coinWord(pid) + "  VIP " + vipRank(pid), "#c0a0ff"]
    ];
  },
  render: function (pid, ui) {
    var rows = this.rows(pid), mx = 1;
    for (var i = 0; i < rows.length; i++) if (i !== 2) mx = Math.max(mx, rows[i][1]);
    for (var k = 0; k < rows.length; k++) {
      var r = rows[k], y = 0.42 - k * 0.12, frac = k === 2 ? r[1] / 100 : r[1] / mx;
      var w = Math.max(0.02, 0.52 * Math.min(1, frac));
      ui.block(0, y, 0.54, 0.1, "#1f1f24", r[0] + ": " + r[2], 0.012, null);
      if (lettersOn(pid)) { ui.words(-0.25, y + 0.012, 0.034, STAT_WORDS[k], "#ffffff", { align: "left", maxW: 0.27 }, STAT_WORDS_JP[k]); ui.words(0.25, y + 0.012, 0.038, k === 2 ? r[1].toFixed(0) : shortNum(r[1]), "#ffd83a", { align: "right", maxW: 0.2 }); }
      else if (labelsOn(pid)) { var a = r[0], b = r[2].replace(/ +VIP.*$| \(.*\)$/, "").replace(coinWord(pid), ""); ui.line(-0.262, y + 0.013, Math.min(0.048, 0.29 / snsEm(a)), a, "#ffffff", "left", snsEm(a)); ui.line(0.262, y + 0.013, Math.min(0.05, 0.225 / snsEm(b)), b, "#ffd860", "right", snsEm(b)); }
      ui.part(-0.26 + w / 2, y - 0.033, w, 0.022, r[3], 0.006, 0.01, r[3], r[0] + ": " + r[2]);
    }
    for (var v = 0; v < rows.length; v++) ui.sign(0.25, 0.437 - v * 0.12, 0.038, v === 2 ? String(Math.round(rows[v][1])) : shortNum(rows[v][1]), "#ffffff", { align: "right" });
    this.hudLines(pid, ui);
  },
  hudLines: function (pid, ui) {
    var rows = this.rows(pid), L = [ui.t("[ YOUR RECORD ]", "[ 戦績 ]")];
    for (var i = 0; i < rows.length; i++) L.push(rows[i][0] + ": " + rows[i][2]);
    ui.hud(L);
  },
  onTick: function (pid, ui) { this.hudLines(pid, ui); }
});
