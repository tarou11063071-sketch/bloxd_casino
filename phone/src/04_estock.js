// ============================================================================
// 04_estock.js  -  MARKET (STOCK): stocks / crypto with moving prices
// ----------------------------------------------------------------------------
// Prices change every STOCK_TICK_MS (random walk, pulled back toward a middle that moves too).
// Buy / sell with wallet Coins; holdings and cost are saved per player.
// Prices are saved for the world ("eco_stock").
// Screen: 4 rows (name, trend, BUY, SELL) + price chart of the selected one = 23 meshes
// ============================================================================
var STOCKS = [
  { id: "BLX",  name: "BLOXD Inc.",      jp: "BLOXD株",       word: "BLX", color: "#2a6ae0", base: 100, vol: 0.05 },
  { id: "DIA",  name: "Diamond Coin",    jp: "ダイヤコイン",   word: "ダイヤ", color: "#30d0e0", base: 500, vol: 0.12 },
  { id: "CAS",  name: "Casino Holdings", jp: "カジノ株",       word: "カジノ", color: "#d83050", base: 200, vol: 0.07 },
  { id: "MOON", name: "Moon Token",      jp: "ムーントークン", word: "ムーン", color: "#a070ff", base: 50,  vol: 0.2 }
];
var STOCK_Y = 0.405, STOCK_ROW = 0.132;                       // first row, distance of the rows
var STOCK_TICK_MS = 30000;
var STOCK_HIST = 6;               // prices kept for the chart
var STOCK_QTYS = [1, 10, 100];
var STOCK_STATE = { prices: {}, hist: {}, mid: {}, at: 0, version: 0 };
(function () {
  for (var i = 0; i < STOCKS.length; i++) { var s = STOCKS[i]; STOCK_STATE.prices[s.id] = s.base; STOCK_STATE.hist[s.id] = [s.base]; }
})();

function stockTick(now) {
  if (!STOCK_STATE.at) { STOCK_STATE.at = now; stockLoad(); return; }
  if (now - STOCK_STATE.at < STOCK_TICK_MS) return;
  STOCK_STATE.at = now;
  for (var i = 0; i < STOCKS.length; i++) {
    var s = STOCKS[i], p = STOCK_STATE.prices[s.id];
    p = p * (1 + (Math.random() * 2 - 1) * s.vol);
    var a = STOCK_STATE.mid[s.id] = Math.max(s.base * 0.4, Math.min(s.base * 2.5, stockMid(s) * (1 + (Math.random() * 2 - 1) * s.vol * 0.3)));
    p += (a - p) * 0.03;                          // slowly back toward the middle, which moves too: a low price may stay low
    p = Math.max(1, Math.round(p));
    STOCK_STATE.prices[s.id] = p;
    var h = STOCK_STATE.hist[s.id];
    h.push(p);
    if (h.length > STOCK_HIST) h.shift();
    h = stockLong(s); h.push(p); if (h.length > STOCK_LONG) h.shift();
  }
  STOCK_STATE.version++;
  dbSetP(null, "eco_stock", JSON.stringify(STOCKS.map(function (s) { return [s.id, stockPrice(s.id), Math.round(stockMid(s))]; })));
}
function stockMid(s) { return STOCK_STATE.mid[s.id] || s.base; }
function stockLoad() {                                       // the prices of before the restart
  (dbGetJSON(null, "eco_stock", null) || []).forEach(function (q) { if (STOCK_STATE.hist[q[0]] && q[1] > 0) { STOCK_STATE.prices[q[0]] = q[1]; STOCK_STATE.hist[q[0]] = [q[1]]; STOCK_STATE.mid[q[0]] = q[2]; STOCK_PAST[q[0]] = null; } });
  STOCK_STATE.version++;
}
// The big chart of the PC: STOCK_LONG prices. At the start the market has a past too: a walk that ends at today's price
var STOCK_LONG = 25, STOCK_PAST = {};
function stockLong(s) {
  var h = STOCK_PAST[s.id], p = stockPrice(s.id), i;
  if (h) return h;
  h = STOCK_PAST[s.id] = [p];
  for (i = 1; i < STOCK_LONG; i++) { p = Math.max(1, Math.round((p + (s.base - p) * 0.03) * (1 + (Math.random() * 2 - 1) * s.vol))); h.unshift(p); }
  return h;
}
function stockPrice(id) { return STOCK_STATE.prices[id]; }
function stockChange(id) {                        // % since the last price
  var h = STOCK_STATE.hist[id];
  if (h.length < 2) return 0;
  return Math.round((h[h.length - 1] / h[h.length - 2] - 1) * 1000) / 10;
}
function stockName(pid, s) { return tl(pid, s.name, s.jp); }
function stockHold(pid, id) { var st = PD(pid).stocks; return st[id] || (st[id] = { q: 0, c: 0 }); }
function stockValue(pid) {
  var v = 0;
  for (var i = 0; i < STOCKS.length; i++) v += stockHold(pid, STOCKS[i].id).q * stockPrice(STOCKS[i].id);
  return v;
}

registerApp({
  id: "stock", name: "Market", jp: "マーケット", iconColor: "#12204a", icon: [0.12, -0.04, 0.16, 0.5, "#30e070"],
  defaultInstalled: false, price: 0,
  description: "Stocks and crypto: buy, sell, profit and loss.", descJp: "株と仮想通貨: 買う・売る・損益の確認。",
  render: function (pid, ui) {
    var st = ui.state, t = ui.t;
    if (st.sel === undefined) st.sel = 0;
    if (st.qty === undefined) st.qty = 0;
    var q = STOCK_QTYS[st.qty];
    for (var i = 0; i < STOCKS.length; i++) {
      var s = STOCKS[i], y = STOCK_Y - i * STOCK_ROW, p = stockPrice(s.id), ch = stockChange(s.id), hold = stockHold(pid, s.id);
      var up = ch >= 0, sel = st.sel === i;
      ui.button(-0.13, y, 0.3, 0.118, sel ? pShade(s.color, 1.3) : s.color,
        t("[CHART] ", "[チャート] ") + stockName(pid, s) + " " + p + " (" + (up ? "+" : "") + ch + "%)" + t("  held ", "  保有 ") + hold.q, "sel:" + i, labelsOn(pid) ? null : ui.w(s.id + " " + p, s.word + " " + p) || stockName(pid, s) + " " + p);
      if (labelsOn(pid)) { ui.label(-0.13, y + 0.028, 0.296, 0.06, stockName(pid, s), s.color, null, false, [-0.13, y]); ui.label(-0.13, y - 0.028, 0.296, 0.066, p + "  " + (up ? "+" : "") + ch + "%", s.color, up ? "#7dffa8" : "#ff9a9a", false, [-0.13, y]); }
      ui.part(0.036, y, 0.018, up ? 0.06 : 0.03, up ? "#30e070" : "#ff4040", 0.004, 0.012, up ? "#30e070" : "#ff4040");
      ui.button(0.108, y, 0.11, 0.118, "#1f8a48", t("[BUY] ", "[買う] ") + stockName(pid, s) + " x" + q + " (" + pfmt(p * q) + coinWord(pid) + ")", "buy:" + i, t("BUY", "買う"));
      ui.button(0.225, y, 0.11, 0.118, "#b83030", t("[SELL] ", "[売る] ") + stockName(pid, s) + " x" + q + " (" + pfmt(p * q) + coinWord(pid) + ")", "sell:" + i, t("SELL", "売る"));
    }
    // chart of the selected one: 6 bars, height = price
    var ss = STOCKS[st.sel], h = STOCK_STATE.hist[ss.id], mx = 1, mn = 1e9;
    for (var k = 0; k < h.length; k++) { mx = Math.max(mx, h[k]); mn = Math.min(mn, h[k]); }
    for (var b = 0; h.length > 1 && b < h.length; b++) {
      var hh = 0.04 + (mx === mn ? 0.1 : (h[b] - mn) / (mx - mn) * 0.16), last = b === h.length - 1;
      var col = b > 0 && h[b] < h[b - 1] ? "#ff5050" : "#40e080";
      ui.part(-0.22 + b * 0.088, -0.31 + hh / 2, 0.068, hh, last ? "#ffe040" : col, 0.004, 0.012, last ? "#ffe040" : col,
        stockName(pid, ss) + " " + h[b]);
    }
    ui.button(0, -0.42, 0.55, 0.09, PCOL.GOLD, t("[AMOUNT] x", "[数量] x") + q + t(" (click = change)", " (クリックで変更)"), "qty", ui.w("AMOUNT X" + q, "カズ X" + q));
    // prices on the name buttons (green = up, red = down), amount, B / S
    for (var pr = 0; pr < STOCKS.length; pr++) ui.sign(0.0, STOCK_Y - pr * STOCK_ROW, 0.05, signNum(stockPrice(STOCKS[pr].id)), "#ffffff", { align: "right", maxW: 0.22 });
    ui.sign(0, -0.42, 0.042, "x" + q, "#2a1c06", { maxW: 0.14 });
    if (ui.meshesLeft() >= STOCKS.length * 3) for (var bs = 0; bs < STOCKS.length; bs++) { ui.sign(0.108, STOCK_Y - bs * STOCK_ROW, 0.04, "+", "#ffffff"); ui.sign(0.225, STOCK_Y - bs * STOCK_ROW, 0.04, "-", "#ffffff"); }
    st.drawnVersion = STOCK_STATE.version;
    this.hudLines(pid, ui);
  },
  hudLines: function (pid, ui) {
    var t = ui.t, L = [], total = 0;
    for (var i = 0; i < STOCKS.length; i++) {
      var s = STOCKS[i], p = stockPrice(s.id), ch = stockChange(s.id), hold = stockHold(pid, s.id);
      var pl = hold.q * p - hold.c;
      total += pl;
      L.push(stockName(pid, s) + ": " + p + " (" + (ch >= 0 ? "+" : "") + ch + "%)" +
        (hold.q ? t("  held ", "  保有 ") + hold.q + t("  P/L ", "  損益 ") + (pl >= 0 ? "+" : "") + pfmt(pl) : ""));
    }
    L.push(t("Total P/L: ", "損益合計: ") + (total >= 0 ? "+" : "") + pfmt(total) + "   " + t("Value: ", "評価額: ") + pfmt(stockValue(pid)));
    L.push(t("Next price update in ", "次の値動きまで ") + Math.max(0, Math.ceil((STOCK_STATE.at + STOCK_TICK_MS - Date.now()) / 1000)) + t(" s", "秒"));
    ui.hud(L);
  },
  onClick: function (pid, btn, ui) {
    var st = ui.state, t = ui.t, d = PD(pid), q = st.all || STOCK_QTYS[st.qty];      // all: SELL ALL of the PC
    if (btn === "qty") { st.qty = (st.qty + 1) % STOCK_QTYS.length; return true; }
    if (btn.indexOf("sel:") === 0) { st.sel = Number(btn.slice(4)); return true; }
    var buy = btn.indexOf("buy:") === 0, sell = btn.indexOf("sell:") === 0;
    if (!buy && !sell) return false;
    var s = STOCKS[Number(btn.slice(buy ? 4 : 5))], p = stockPrice(s.id), hold = stockHold(pid, s.id);
    if (buy) {
      if (d.coins < p * q) { ui.toast(t("Not enough Coins (" + pfmt(p * q) + " needed).", "コインが足りません (" + pfmt(p * q) + "コイン必要)。"), "#ff8080"); return false; }
      d.coins = d.coins - p * q;
      hold.q += q; hold.c += p * q;
      ui.toast(t("Bought ", "購入: ") + stockName(pid, s) + " x" + q + " (-" + pfmt(p * q) + coinWord(pid) + ")", "#80ff90");
    } else {
      if (hold.q < q) { ui.toast(t("You hold only " + hold.q + ".", "保有は " + hold.q + " だけです。"), "#ff8080"); return false; }
      var avg = hold.c / hold.q, profit = Math.round((p - avg) * q);
      hold.c -= avg * q; hold.q -= q;
      if (hold.q === 0) hold.c = 0;
      d.coins = d.coins + p * q;
      statAdd(pid, "stockProfit", profit);
      if (profit > 0) statAdd(pid, "earned", profit);
      ui.toast(t("Sold ", "売却: ") + stockName(pid, s) + " x" + q + " (+" + pfmt(p * q) + coinWord(pid) + t(", P/L ", "、損益 ") + (profit >= 0 ? "+" : "") + pfmt(profit) + ")", profit >= 0 ? "#80ff90" : "#ffb060");
    }
    markDirty(pid);
    return true;
  },
  onTick: function (pid, ui) {
    if (ui.state.drawnVersion !== STOCK_STATE.version) ui.refresh();   // prices moved: redraw
    else this.hudLines(pid, ui);
  }
});
