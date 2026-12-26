// ============================================================================
// 10_econ_macro.js  -  MACRO_ECONOMY: good times, bubble, bad times, crisis; credit score, bankruptcy of players and companies
// ----------------------------------------------------------------------------
// The phase is made out of the time alone (macKind), like the stock prices: all servers of a custom game have the same one. ECO.MACRO_MS for each phase, 4 phases are one round
//   cash: CASH x, loan: interest, lv: level of all stocks (macLv, used in stockWob), sell: what the staff of companies brings in x
// Saved for the world: "eco_mac" the phase that was told last, "eco_bk" [[day, name, 1 = company], ...] the last bankruptcies
// Saved for a player (eco_life): vu: credit score 0 - 1000 (500 = new), bk: no loan and no founding until this time, bn: how often bankrupt
// ============================================================================
var MACRO_ECONOMY = [
  { en: "BOOM", jp: "好景気", cash: 1.15, loan: 0.08, lv: 1.08, sell: 1.1, color: "#1f7a46", een: "Prices and wages go up", ejp: "換金・株・売れ行きが上向き" },
  { en: "BUBBLE", jp: "バブル", cash: 1.35, loan: 0.06, lv: 1.3, sell: 1.2, color: "#a0620a", een: "Everything soars. It may burst", ejp: "何でも高騰。ただし暴落に注意" },
  { en: "RECESSION", jp: "不況", cash: 0.85, loan: 0.15, lv: 0.92, sell: 0.9, color: "#2a5a9a", een: "Cheap stocks: time to buy", ejp: "株が安い。仕込むチャンス" },
  { en: "CRISIS", jp: "恐慌", cash: 0.7, loan: 0.2, lv: 0.75, sell: 0.75, color: "#a02828", een: "Weak companies go bankrupt", ejp: "赤字の会社は倒産しやすい" }
], MAC_OFF = { en: "NORMAL", jp: "ふつう", cash: 1, lv: 1, sell: 1, color: "#3a4a6a", een: "", ejp: "" }, MAC_SAID = null;
function macSlot() { return Math.floor(Date.now() / ECO.MACRO_MS); }
function macKind(n) {
  var b = Math.floor(n / 4), k = n - b * 4, bubble = stockDice(90, b) > -0.4, crisis = bubble && stockDice(91, b) > -0.2;
  return !k ? 0 : k < 2 ? (bubble ? 1 : 0) : k < 3 ? (crisis ? 3 : 2) : crisis || stockDice(91, b) > 0.4 ? 2 : 0;
}
function macBurst(n) { return macKind(n) === 1 && stockDice(92, n) > 0.4; }      // 3 of 10 bubbles burst before they are over
function mac() { return ECO.MACRO ? MACRO_ECONOMY[macKind(macSlot())] : MAC_OFF; }
function macNext() { var n = macSlot(); return MACRO_ECONOMY[stockDice(93, n) > -0.4 ? macKind(n + 1) : (macKind(n + 1) + 1) % 4]; }      // what they say: right 7 times out of 10
function macLeft() { return Math.ceil(((macSlot() + 1) * ECO.MACRO_MS - Date.now()) / 60000); }
function macLv(n) {                                          // n: number of the 30 seconds (04_estock.js)
  if (!ECO.MACRO) return 1;
  var t = n * STOCK_TICK_MS / ECO.MACRO_MS, s = Math.floor(t), a = macBurst(s - 1) ? 0.85 : MACRO_ECONOMY[macKind(s - 1)].lv;
  return macBurst(s) && t - s > 0.7 ? 0.85 : a + (MACRO_ECONOMY[macKind(s)].lv - a) * Math.min(1, (t - s) * 2);
}
function ecoLoanRate(pid) { return (ECO.MACRO ? mac().loan - (ecoVu(pid) >= 700 ? 0.02 : 0) : ECO.LOAN_COST) * (coOf(pid) ? ECO.PERK_LOAN : 1); }
function macPct(x) { return Math.round(x * 100) + "%"; }
function macTell(en, jp) { onlineIds().forEach(function (p) { ecoSay(p, en, jp, "#ffb040"); phoneNotify(p, "eco", tl(p, "ECONOMY NEWS", "経済速報"), tl(p, en, jp).split(tl(p, ". ", "。"))[0]); pSound(p); }); }
function macTick() {
  if (!ECO.MACRO) return;
  var n = macSlot(), m = mac(), burst = macBurst(n) && Date.now() / ECO.MACRO_MS - n > 0.7, k = macKind(n) + (burst ? 10 : 0);
  if (MAC_SAID === null) MAC_SAID = dbGetJSON(null, "eco_mac", -1);
  if (MAC_SAID === k) return;
  var first = MAC_SAID < 0; MAC_SAID = k; dbSetP(null, "eco_mac", String(k)); ECO_VER++;
  if (first) return;                                         // a new world: nothing has changed
  if (burst) { ecoNews("The bubble has burst!", "バブルが崩壊、株価が急落"); macTell("The bubble has burst! Stocks fall.", "バブル崩壊！ 株価が急落しています"); return; }
  macTell(m.en + ": CASH x" + m.cash + ", loans " + macPct(m.loan) + ". " + m.een, m.jp + ": 換金 x" + m.cash + "・金利 " + macPct(m.loan) + "。" + m.ejp);
}

// ---- Credit score, bankruptcy of a player ------------------------------------------------------------------------
var ECO_VER = 0;                                             // counts up when something changes that the pages of 12_econ_app2.js show
function ecoNo(pid, en, jp) { ecoSay(pid, en, jp, "#ff8080"); return false; }
function ecoVu(pid, n) { var L = ecoL(pid), v = L.vu === undefined ? 500 : L.vu; if (n) { L.vu = v = Math.max(0, Math.min(1000, Math.round((v + n) * 10) / 10)); ecoLSave(pid); } return Math.floor(v); }
function ecoPen(pid) { return Math.max(0, Math.ceil(((ecoL(pid).bk || 0) - Date.now()) / 60000)); }      // minutes until loans and founding are possible again
function ecoPenStop(pid) { var n = ecoPen(pid); if (n) ecoNo(pid, "Not possible after a bankruptcy: " + n + " more minutes", "自己破産の直後はできません (あと " + n + "分)"); return n > 0; }
function ecoCanBroke(pid) { var d = PD(pid), L = ecoL(pid); return L.l > 0 && Math.max(0, d.coins) + d.bank + stockValue(pid) < L.l; }
function ecoBroke(pid) {
  var d = PD(pid), L = ecoL(pid);
  if (!ecoCanBroke(pid)) return ecoNo(pid, "You can still pay: wallet, bank and stocks are enough.", "財布・銀行・株を合わせれば返済できるため、申請できません。");
  L.l = 0; L.r = 0; L.vu = Math.min(100, ecoVu(pid)); L.bk = Date.now() + ECO.BROKE_MS; L.bn = (L.bn || 0) + 1; ecoLSave(pid); d.bank = 0; d.coins = Math.min(100, Math.max(0, d.coins)); savePhoneData(pid); ecoBkAdd(pname(pid), 0); pSound(pid, "big");
  ecoSay(pid, "Bankrupt: the debt is gone. No loans and no founding for " + ECO.BROKE_MS / 60000 + " minutes. Work and trade bring your credit score up again.", "自己破産が認められ、借金がなくなりました。" + ECO.BROKE_MS / 60000 + "分間はローンと会社設立ができません。働いて信用スコアを上げれば、また借りられます。", "#ffb040");
  return true;
}
function ecoBkAdd(name, co) { var L = dbGetJSON(null, "eco_bk", null) || []; L.unshift([ecoDay(), name, co]); L.length = Math.min(L.length, 8); dbSetP(null, "eco_bk", JSON.stringify(L)); }

// ---- Bankruptcy of a company (asked in coSettle) ----------------------------------------------------------------
// c.y: points. A loss: 1, wages that could not be paid: 2, a profit: back to 0. With ECO.BROKE points (one less in a crisis) and nearly no Coins left it is over
function coDanger(c) { return c.y >= ECO.BROKE - (mac() === MACRO_ECONOMY[3] ? 1 : 0) && c.m < ECO.BROKE_SAFE; }
function coBroke(c) {
  var x = c.x, o = c.o, p;
  coSubs(c).forEach(function (q) { if (q.o) { q.p = 0; coSave(q); } else coJoinUp(c, q); });
  coTell(c, c.n + " is BANKRUPT. Its assets go to the auction.", "「" + c.n + "」は倒産しました。資産は差し押さえオークションに出品されます。");
  if (c.l) coUnlist(c);
  CO.splice(CO.indexOf(c), 1); coSave(c); coList(); ecoFundAdd(c.m); c.m = 0; ecoBkAdd(c.n, 1);
  if (c.e || x) aucNew("co", [c.n, c.e, x ? x.l : 0, x ? x.m : {}, x ? x.g : {}], 1, "", "", Math.max(300, Math.round((c.e * ECO.HIRE + faWorth(c)) * 0.4)));
  if (o) twLands().forEach(function (p) { var q = TW_OWN && TW_OWN[p.n]; if (q && q[0] === o && q[3]) aucLand(p); });      // land that was open for the company
  if ((p = snsOnline(o))) ecoVu(p, -150);
  ecoNews(ecoShort(c) + " is bankrupt", "「" + ecoShort(c) + "」が倒産した"); macTell(c.n + " is bankrupt", "「" + c.n + "」が倒産しました");
}
