// ============================================================================
// 04_estock.js  -  MARKET (STOCK): stocks that move with the economy of the world, and the companies of players
// ----------------------------------------------------------------------------
// Prices change every STOCK_TICK_MS: a random walk, pulled back toward a middle that moves too, times stockFact (10_econ_corp.js): the event of
// the day, how much of a thing was sold (CASH), how busy BLOZON, the casino and the land office are. News are in the price at once.
// Buy / sell with wallet Coins, fee ECO.STOCK_FEE for the town. Holdings and cost are saved per player, those of companies with the company.
// Prices are saved for the world ("eco_stock"). stockAll(): the stocks of the town, then the companies on the market (coStocks)
// Screen: 4 rows on a page (name, trend, BUY, SELL) + price chart of the selected one = 23 meshes
// ============================================================================
// ev: events that are good for it, it: things whose price counts, flow: [what is counted in a day, so much is busy, reason]
var STOCKS = [
  { id: "BLX",  name: "BLOXD Inc.",      jp: "BLOXD株",       word: "BLX", color: "#2a6ae0", base: 100, vol: 0.04, ev: ["sale"], flow: ["shop", 30000, "BLOZON sells well", "通販がよく売れている"], en1: "Runs the shop BLOZON", jp1: "通販BLOZONの会社" },
  { id: "DIA",  name: "Diamond Coin",    jp: "ダイヤコイン",   word: "ダイヤ", color: "#30d0e0", base: 500, vol: 0.08, ev: ["gem"], it: ["Diamond", "Moonstone"], en1: "Follows the price of gems", jp1: "宝石の値段と連動" },
  { id: "CAS",  name: "Casino Holdings", jp: "カジノ株",       word: "カジノ", color: "#d83050", base: 200, vol: 0.06, ev: ["fest"], flow: ["plays", 200, "the casino is full", "カジノがにぎわっている"], en1: "Owns the casino", jp1: "カジノの運営会社" },
  { id: "MOON", name: "Moon Token",      jp: "ムーントークン", word: "ムーン", color: "#a070ff", base: 50,  vol: 0.18, en1: "Pure chance, very wild", jp1: "理由なく大きく動く。運まかせ" },
  { id: "MINE", name: "Town Mining",     jp: "町鉱業",         word: "鉱業", color: "#5a6a82", base: 120, vol: 0.04, ev: ["iron", "coal"], it: ["Iron Bar", "Raw Iron", "Coal", "Copper Bar"], en1: "Digs iron, coal and copper", jp1: "鉄・石炭・銅を掘る会社" },
  { id: "FARM", name: "Harvest Foods",   jp: "収穫フーズ",     word: "食品", color: "#4a8a2a", base: 80,  vol: 0.04, ev: ["crop"], it: ["Wheat", "Carrot", "Corn"], en1: "Grows wheat, carrots, corn", jp1: "小麦・ニンジン・トウモロコシ" },
  { id: "LAND", name: "Town Estate",     jp: "町不動産",       word: "不動産", color: "#a0622a", base: 300, vol: 0.03, ev: ["build", "tax"], it: ["Maple Log"], flow: ["land", 4, "land sells well", "土地がよく売れている"], en1: "Builds and sells land", jp1: "土地と建築の会社" }
];
var STOCK_Y = 0.405, STOCK_ROW = 0.132, STOCK_PAGE = 4;       // first row, distance of the rows, rows on a page
var STOCK_TICK_MS = 30000;
var STOCK_HIST = 6;               // prices kept for the chart
var STOCK_QTYS = [1, 10, 100];
var STOCK_STATE = { prices: {}, hist: {}, mid: {}, fact: {}, at: 0, version: 0 };
(function () {
  for (var i = 0; i < STOCKS.length; i++) { var s = STOCKS[i]; STOCK_STATE.prices[s.id] = s.base; STOCK_STATE.hist[s.id] = [s.base]; }
})();
function stockAll() { return STOCKS.concat(coStocks()); }
function stockFind(id) { return stockAll().filter(function (s) { return s.id === id; })[0] || null; }

function stockTick(now) {
  if (!STOCK_STATE.at) { STOCK_STATE.at = now; stockLoad(); return; }
  if (now - STOCK_STATE.at < STOCK_TICK_MS) return;
  STOCK_STATE.at = now;
  for (var i = 0; i < STOCKS.length; i++) {
    var s = STOCKS[i], p = STOCK_STATE.prices[s.id], f = stockFact(s)[0];
    p = p * f / (STOCK_STATE.fact[s.id] || f) * (1 + (Math.random() * 2 - 1) * s.vol); STOCK_STATE.fact[s.id] = f;      // news are in the price at once
    var a = STOCK_STATE.mid[s.id] = Math.max(s.base * 0.4, Math.min(s.base * 2.5, stockMid(s) * (1 + (Math.random() * 2 - 1) * s.vol * 0.3)));
    p += (a * f - p) * 0.03;                      // slowly back toward the middle, which moves too: a low price may stay low
    stockPut(s.id, Math.max(1, Math.round(p)));
  }
  coStockTick();
  STOCK_STATE.version++;
  dbSetP(null, "eco_stock", JSON.stringify(STOCKS.map(function (s) { return [s.id, stockPrice(s.id), Math.round(stockMid(s)), Math.round(STOCK_STATE.fact[s.id] * 1000) / 1000]; })));
}
function stockPut(id, p) {                                   // a new price
  var h = STOCK_STATE.hist[id];
  STOCK_STATE.prices[id] = p; h.push(p); if (h.length > STOCK_HIST) h.shift();
  if ((h = STOCK_PAST[id])) { h.push(p); if (h.length > STOCK_LONG) h.shift(); }
}
function stockMid(s) { return STOCK_STATE.mid[s.id] || s.base; }
function stockLoad() {                                       // the prices of before the restart
  (dbGetJSON(null, "eco_stock", null) || []).forEach(function (q) { if (STOCK_STATE.hist[q[0]] && q[1] > 0) { STOCK_STATE.prices[q[0]] = q[1]; STOCK_STATE.hist[q[0]] = [q[1]]; STOCK_STATE.mid[q[0]] = q[2]; if (q[3] > 0) STOCK_STATE.fact[q[0]] = q[3]; STOCK_PAST[q[0]] = null; } });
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
function stockPrice(id) { var p = STOCK_STATE.prices[id], c; return p === undefined && /^C\d/.test(id) && (c = coFind(Number(id.slice(1)))) && c.l ? coPrice(c) : p; }
function stockChange(id) {                        // % since the last price
  var h = STOCK_STATE.hist[id];
  if (h.length < 2) return 0;
  return Math.round((h[h.length - 1] / h[h.length - 2] - 1) * 1000) / 10;
}
function stockName(pid, s) { return tl(pid, s.name, s.jp); }
function stockWhy(pid, s) { var f = stockFact(s); return tl(pid, f[1], f[2]); }      // why it moves today
function stockHold(pid, id) {                                // { q: shares, c: what they cost }
  var st, c, h;
  if (/^C\d/.test(id)) { c = coFind(Number(id.slice(1))); h = c && c.l && c.l.h[snsWho(pid)]; return { q: h ? h[1] : 0, c: h ? h[2] : 0 }; }
  st = PD(pid).stocks; return st[id] || (st[id] = { q: 0, c: 0 });
}
function stockValue(pid) { var v = 0; stockAll().forEach(function (s) { v += stockHold(pid, s.id).q * stockPrice(s.id); }); return v; }
function stockMost(s) { return s.co ? ECO.EACH : Math.max(10, Math.floor(ECO.STOCK_MOST / s.base / 10) * 10); }      // so many for one player
function stockSum(s, q) { var v = stockPrice(s.id) * Math.abs(q), l = s.co && s.co.l; if (l) v = q > 0 ? Math.ceil(l.v * q * ECO.DEPTH / (ECO.DEPTH - q)) : Math.floor(l.v * -q * ECO.DEPTH / (ECO.DEPTH - q)); return [v, Math.max(1, Math.ceil(v * ECO.STOCK_FEE))]; }      // [Coins, fee]; q < 0: sells
// q > 0: buys, q < 0: sells. -> [done, English, Japanese]
function stockDeal(pid, s, q) {
  var d = PD(pid), n = Math.abs(q), hold = stockHold(pid, s.id), v = stockSum(s, q), all = q > 0 ? v[0] + v[1] : v[0] - v[1], no, profit, nm = stockName(pid, s), C = coinWord(pid);
  if (q < 0 && hold.q < n) return [false, "You hold only " + hold.q + ".", "保有は " + hold.q + " だけです。"];
  if (s.co && (no = coDeal(pid, s.co, q, v[0]))) return no;
  if (q > 0) {
    if (hold.q + n > stockMost(s)) return [false, "At most " + stockMost(s) + " of this for each player.", "この銘柄は1人 " + stockMost(s) + " 株までです。"];
    if (d.coins < all) return [false, "Not enough Coins (" + pfmt(all) + " needed).", "コインが足りません (" + pfmt(all) + "コイン必要)。"];
    d.coins -= all;
    if (s.co) coDealDo(pid, s.co, q, v[0]); else { hold.q += n; hold.c += v[0]; }
  } else {
    profit = Math.round(all - hold.c / hold.q * n);
    if (s.co) coDealDo(pid, s.co, q, v[0]); else { hold.c -= hold.c / hold.q * n; hold.q -= n; if (hold.q === 0) hold.c = 0; }
    d.coins += all; statAdd(pid, "stockProfit", profit); if (profit > 0) statAdd(pid, "earned", profit);
  }
  ecoFundAdd(v[1]); ecoDid(pid, "stock"); if (s.co) savePhoneData(pid); else markDirty(pid);
  return q > 0 ? [true, "Bought " + nm + " x" + n + " (-" + pfmt(all) + C + ", fee " + v[1] + ")", "購入: " + nm + " x" + n + " (-" + pfmt(all) + C + "、手数料 " + v[1] + ")"]
    : [true, "Sold " + nm + " x" + n + " (+" + pfmt(all) + C + ", P/L " + (profit >= 0 ? "+" : "") + pfmt(profit) + ")", "売却: " + nm + " x" + n + " (+" + pfmt(all) + C + "、損益 " + (profit >= 0 ? "+" : "") + pfmt(profit) + ")"];
}

registerApp({
  id: "stock", name: "Market", jp: "マーケット", iconColor: "#12204a", icon: [0.12, -0.04, 0.16, 0.5, "#30e070"],
  defaultInstalled: false, price: 0,
  description: "Stocks and companies: buy, sell, profit and loss.", descJp: "株と上場企業: 買う・売る・損益の確認。",
  pick: function (st, i) { var L = stockAll(); return st.ids && stockFind(st.ids[i]) || L[i] || L[0]; },      // the stock that was shown with this number
  render: function (pid, ui) {
    var st = ui.state, t = ui.t, L = stockAll(), pages = Math.ceil(L.length / STOCK_PAGE), k, i, s, y, p, ch, hold, up, sel;
    if (st.sel === undefined) st.sel = 0;
    if (st.qty === undefined) st.qty = 0;
    if (st.sel >= L.length) st.sel = 0;
    st.ids = L.map(function (x) { return x.id; }); st.page = Math.floor(st.sel / STOCK_PAGE);
    var q = STOCK_QTYS[st.qty], a = st.page * STOCK_PAGE;
    for (k = 0; k < STOCK_PAGE && a + k < L.length; k++) {
      i = a + k; s = L[i]; y = STOCK_Y - k * STOCK_ROW; p = stockPrice(s.id); ch = stockChange(s.id); hold = stockHold(pid, s.id);
      up = ch >= 0; sel = st.sel === i;
      ui.button(-0.13, y, 0.3, 0.118, sel ? pShade(s.color, 1.3) : s.color,
        t("[CHART] ", "[チャート] ") + stockName(pid, s) + " " + p + " (" + (up ? "+" : "") + ch + "%)" + t("  held ", "  保有 ") + hold.q, "sel:" + i, labelsOn(pid) ? null : ui.w(s.id + " " + p, s.word + " " + p) || stockName(pid, s) + " " + p);
      if (labelsOn(pid)) { ui.label(-0.13, y + 0.028, 0.296, 0.06, stockName(pid, s), s.color, null, false, [-0.13, y]); ui.label(-0.13, y - 0.028, 0.296, 0.066, p + "  " + (up ? "+" : "") + ch + "%", s.color, up ? "#7dffa8" : "#ff9a9a", false, [-0.13, y]); }
      ui.part(0.036, y, 0.018, up ? 0.06 : 0.03, up ? "#30e070" : "#ff4040", 0.004, 0.012, up ? "#30e070" : "#ff4040");
      ui.button(0.108, y, 0.11, 0.118, "#1f8a48", t("[BUY] ", "[買う] ") + stockName(pid, s) + " x" + q + " (" + pfmt(stockSum(s, q)[0]) + coinWord(pid) + ")", "buy:" + i, t("BUY", "買う"));
      ui.button(0.225, y, 0.11, 0.118, "#b83030", t("[SELL] ", "[売る] ") + stockName(pid, s) + " x" + q + " (" + pfmt(stockSum(s, -q)[0]) + coinWord(pid) + ")", "sell:" + i, t("SELL", "売る"));
    }
    var info = PHONES[pid].max >= 60 && !PHONES[pid].lite && !lettersOn(pid), bw = info ? 0.186 : 0.27, bx = info ? 0.195 : 0.145, lab = labelsOn(pid);      // room for the button of the explanation
    if (info) ui.button(0, -0.42, bw, 0.09, "#3a7aff", t("[HOW TO] What is a stock?", "[説明] 株の買い方"), "how", t("HOW TO", "説明"));
    ui.button(-bx, -0.42, bw, 0.09, PCOL.GOLD, t("[AMOUNT] x", "[数量] x") + q + t(" (click = change)", " (クリックで変更)"), "qty", lab ? t("AMOUNT x", "数 x") + q : ui.w("AMOUNT X" + q, "カズ X" + q));
    ui.button(bx, -0.42, bw, 0.09, "#3a4a6a", t("[NEXT] More stocks", "[次へ] ほかの銘柄"), "page", lab ? t("NEXT ", "次へ ") + (st.page + 1) + "/" + pages : ui.w("NEXT " + (st.page + 1) + "/" + pages, "ツギ " + (st.page + 1) + "/" + pages));
    // the selected one: why it moves, and a chart of 6 bars, height = price
    s = L[st.sel]; var h = STOCK_STATE.hist[s.id], mx = 1, mn = 1e9;
    if (labelsOn(pid) && (PHONES[pid].max >= 60 || PHONES[pid].lite)) { k = t("Today: ", "今日: ") + stockWhy(pid, s); ui.line(0, -0.082, Math.min(0.036, 0.57 / snsEm(k)), k, "#a9d4ff"); }
    for (k = 0; k < h.length; k++) { mx = Math.max(mx, h[k]); mn = Math.min(mn, h[k]); }
    for (var b = 0; h.length > 1 && b < h.length && ui.meshesLeft() > 0; b++) {
      var hh = 0.04 + (mx === mn ? 0.1 : (h[b] - mn) / (mx - mn) * 0.16), last = b === h.length - 1;
      var col = b > 0 && h[b] < h[b - 1] ? "#ff5050" : "#40e080";
      ui.part(-0.22 + b * 0.088, -0.325 + hh / 2, 0.068, hh, last ? "#ffe040" : col, 0.004, 0.012, last ? "#ffe040" : col,
        stockName(pid, s) + " " + h[b]);
    }
    k = Math.min(STOCK_PAGE, L.length - a);
    for (i = 0; i < k; i++) ui.sign(0.0, STOCK_Y - i * STOCK_ROW, 0.05, signNum(stockPrice(L[a + i].id)), "#ffffff", { align: "right", maxW: 0.22 });      // price on the name button (green = up, red = down)
    ui.sign(-bx, -0.42, 0.042, "x" + q, "#2a1c06", { maxW: 0.14 });
    if (ui.meshesLeft() >= k * 3) for (var bs = 0; bs < k; bs++) { ui.sign(0.108, STOCK_Y - bs * STOCK_ROW, 0.04, "+", "#ffffff"); ui.sign(0.225, STOCK_Y - bs * STOCK_ROW, 0.04, "-", "#ffffff"); }
    st.drawnVersion = STOCK_STATE.version;
    this.hudLines(pid, ui);
  },
  hudLines: function (pid, ui) {
    var t = ui.t, L = [], total = 0, a = (ui.state.page || 0) * STOCK_PAGE;
    stockAll().forEach(function (s, i) {
      var p = stockPrice(s.id), ch = stockChange(s.id), hold = stockHold(pid, s.id), pl = hold.q * p - hold.c;
      total += pl;
      if (i >= a && i < a + STOCK_PAGE) L.push(stockName(pid, s) + ": " + p + " (" + (ch >= 0 ? "+" : "") + ch + "%)" +
        (hold.q ? t("  held ", "  保有 ") + hold.q + t("  P/L ", "  損益 ") + (pl >= 0 ? "+" : "") + pfmt(pl) : ""));
    });
    L.push(t("Total P/L: ", "損益合計: ") + (total >= 0 ? "+" : "") + pfmt(total) + "   " + t("Value: ", "評価額: ") + pfmt(stockValue(pid)));
    L.push(t("Next price update in ", "次の値動きまで ") + Math.max(0, Math.ceil((STOCK_STATE.at + STOCK_TICK_MS - Date.now()) / 1000)) + t(" s", "秒"));
    ui.hud(L);
  },
  onClick: function (pid, btn, ui) {
    var st = ui.state, q = st.all || STOCK_QTYS[st.qty], r;      // all: SELL ALL of the PC
    if (btn === "qty") { st.qty = (st.qty + 1) % STOCK_QTYS.length; return true; }
    if (btn === "how") { ecoOpen(pid, "eco", { view: "how", how: 7 }); return false; }
    if (btn === "page") { st.sel = (Math.floor(st.sel / STOCK_PAGE) + 1) * STOCK_PAGE; if (st.sel >= stockAll().length) st.sel = 0; return true; }
    if (btn.indexOf("sel:") === 0) { st.sel = Number(btn.slice(4)); return true; }
    var buy = btn.indexOf("buy:") === 0, sell = btn.indexOf("sell:") === 0;
    if (!buy && !sell) return false;
    r = stockDeal(pid, this.pick(st, Number(btn.slice(buy ? 4 : 5))), buy ? q : -q);
    ui.toast(ui.t(r[1], r[2]), !r[0] ? "#ff8080" : buy || !/-/.test(r[1].split("P/L")[1] || "") ? "#80ff90" : "#ffb060");
    return r[0];
  },
  onTick: function (pid, ui) {
    if (ui.state.drawnVersion !== STOCK_STATE.version) ui.refresh();   // prices moved: redraw
    else this.hudLines(pid, ui);
  }
});
