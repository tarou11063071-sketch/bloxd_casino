// ============================================================================
// 10_econ_world.js  -  One stock market for all servers of a custom game
// ----------------------------------------------------------------------------
// Servers can not talk to each other: only the data of a player is the same everywhere (api.setPlayerDbValue). So
//   Town stocks       are made out of the time alone (stockAt, 04_estock.js): the same price on every server at the same moment
//   Listed companies  every server writes a report about its companies, players carry the newest reports along ("eco_xm") and bring them to the server they join.
//                     Price = value in the report x a movement made out of the time: with the same report the price is the same everywhere
//   Shares of a company of another server are bought from the exchange: they are in d.stocks["X" + key] { q, c, y: dividends seen }. They sell for ECO.FAR times what was paid at most,
//   so nobody can make Coins for friends by pushing up a company. Dividends and the end of a company come with the reports (xmPay)
// report: [key "server_company_start", name, business, value of a share, time (number of the 30 seconds), president, dividends of one share so far, 1 = not listed any more (value: paid for a share)]
// Saved for the world: "eco_sid" the name of this server, "eco_x" the reports
// ============================================================================
var XM = null, XM_SID = null, XM_ROW = {}, XM_ALL = 24, XM_BAG = 12, XM_OLD = 20160;      // reports of a server, of a player, 7 days
function xmAll() { if (!XM) { XM = {}; (dbGetJSON(null, "eco_x", null) || []).forEach(function (q) { XM[q[0]] = q; }); } return XM; }
function xmSid() { if (!XM_SID && !(XM_SID = dbGetP(null, "eco_sid"))) { XM_SID = "s" + Math.random().toString(36).slice(2, 9); dbSetP(null, "eco_sid", XM_SID); } return XM_SID; }
function xmKey(c) { c.l.i = c.l.i || stockNow(); return xmSid() + "_" + c.id + "_" + c.l.i; }
function xmOwn(q) { return q[0].indexOf(xmSid() + "_") === 0; }
function xmWob(key, n) { for (var i = 0, z = 7; i < key.length; i++) z = (z * 31 + key.charCodeAt(i)) % 1000003; return stockWob(z * 10 + 1000, 0.008, n); }
function coWob(c) { return xmWob(xmKey(c), stockNow()); }
function xmHeld(q) { return onlineIds().some(function (p) { return stockHold(p, "X" + q[0]).q > 0; }); }
function xmStocks() {                                        // for the list of stocks: companies of other servers, and an own one while somebody there has shares from elsewhere
  var A = xmAll(), L = [], k, q;
  for (k in A) { q = A[k]; if (!q[7] && (!xmOwn(q) || xmHeld(q))) L.push({ id: "X" + k, name: "Other: " + q[1], jp: "他鯖:" + q[1], word: q[1], color: coKind({ k: q[2] }).color, base: q[3], vol: 0.02, x: q }); }
  L.forEach(function (s) { var k = stockNow() + "|" + s.base; if (XM_ROW[s.id] !== k) { XM_ROW[s.id] = k; STOCK_STATE.hist[s.id] = stockRow(s, STOCK_HIST); } });
  return L;
}
function xmReport(c, end) {                                  // end: Coins for a share when it leaves the market
  var k = xmKey(c), l = c.l; xmAll()[k] = [k, c.n, c.k, end === undefined ? l.v : end, stockNow(), c.o || (coUp(c) || c).o, Math.round((l.y || 0) * 100) / 100, end === undefined ? 0 : 1];
  if (end !== undefined) xmSave();
}
function xmRank() { var A = xmAll(); return Object.keys(A).map(function (k) { return A[k]; }).sort(function (a, b) { return b[4] + b[7] * 9999 - a[4] - a[7] * 9999; }); }
function xmBag(pid) {                                        // what this player carries along: first what belongs to the own shares
  var L = xmRank(), own = L.filter(function (q) { return stockHold(pid, "X" + q[0]).q > 0; });
  dbSetP(pid, "eco_xm", JSON.stringify(own.concat(L.filter(function (q) { return own.indexOf(q) < 0; }).slice(0, XM_BAG))));
}
function xmSave() {
  xmRank().forEach(function (q, i) { if ((i >= XM_ALL || stockNow() - q[4] > XM_OLD) && !xmHeld(q)) delete XM[q[0]]; });
  dbSetP(null, "eco_x", JSON.stringify(xmRank())); onlineIds().forEach(xmBag);
}
function xmTick() { coAll().forEach(function (c) { if (c.l) xmReport(c); }); onlineIds().forEach(xmPay); if (STOCK_STATE.version % 10 === 0) xmSave(); }
function xmJoin(pid) {                                       // the reports that the player brings
  var A = xmAll(), n = 0;
  (dbGetJSON(pid, "eco_xm", null) || []).forEach(function (q) {
    var o = q && A[q[0]];
    if (!q || q.length < 8 || o && (o[7] || o[4] >= q[4] + q[7])) return;
    A[q[0]] = q; n++; if (!o && !q[7] && !xmOwn(q)) ecoNews("Other server: " + q[1], "他鯖の「" + ecoShort({ n: q[1] }) + "」の株が買える");
  });
  if (n) { STOCK_STATE.version++; onlineIds().forEach(xmPay); xmSave(); } else xmPay(pid);
}
function xmPay(pid) {                                        // dividends, and the Coins for shares of a company that is gone
  var S = PD(pid).stocks, k, h, q, n, any;
  for (k in S) {
    if (k.charAt(0) !== "X" || !(q = xmAll()[k.slice(1)])) continue;
    h = S[k]; n = Math.floor(h.q * (q[6] - h.y) + 0.001);
    if (n > 0) { h.y = q[6]; any = 1; PD(pid).coins += n; coSay(pid, "Dividend of " + q[1] + ": +" + pfmt(n), "他鯖の「" + q[1] + "」の配当: +" + pfmt(n) + "コイン", "#80ff90"); }
    if (q[7]) { n = Math.floor(Math.min(h.q * q[3], h.c * ECO.FAR)); any = 1; delete S[k]; PD(pid).coins += n; coSay(pid, q[1] + " left the market. Paid out: " + pfmt(n), "他鯖の「" + q[1] + "」が上場をやめ、株が払い戻されました: +" + pfmt(n) + "コイン"); }
  }
  if (any) savePhoneData(pid);
}
