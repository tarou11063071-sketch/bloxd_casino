// ============================================================================
// 10_econ.js  -  The economy: moving prices, request board, land tax, pick-up box, goals for beginners
// ----------------------------------------------------------------------------
//   Prices     ecoPrice / ecoSum: the more is sold of a thing, the less it brings (10% for each step, 30% at the lowest), slowly up again. Every day has its event (ECO_EVENTS).
//   Requests   the town asks for 3 things every day (each player can do each once), players ask for things and pay in advance
//   Land tax   for each plot and day, from the bank or the wallet. Only days on which somebody plays count. Not paid for long: the land is for sale again
//   Box        what waits for a player: delivered things, Coins that come back. Also while they are away
//   Goals      8 steps for beginners, with an arrow to the place
// Saved for the world: "eco_mkt" { item: [sold, time] }, "eco_days" [last day, count], "eco_rl" "1,2", "eco_r:<id>" = one request, "eco_box:<who>" { c: Coins, i: { item: n } }
// Saved for a player: "eco_day" [day, [done ...]], "eco_guide" { s: step, f: { flag: 1 }, a: arrow }
// Jobs, license, coins lost at death, town project, loans: 10_econ_life.js. Companies, shares, news: 10_econ_corp.js. The buildings: 11_econ_build.js, the app: 12_econ_app.js
// ============================================================================
var ECO = {
  DROP: 10, LOW: 50, HIGH: 200, // demand: % less for each step of CASH_ITEMS that is sold, lowest and highest % (0.5x - 2.0x)
  RARE: 3, RARE_UP: 2,          // nobody sells it for so many UP_MS: it gets rare, 10% more for each 2 UP_MS
  MACRO: true, MACRO_MS: 12 * 60000,      // MACRO_ECONOMY (10_econ_macro.js), so long is one phase
  RENT_MOST: 5000, RENTS: 2, RENT_LATE: 2,      // rent: Coins a day at most, lands for one player, days that may stay unpaid
  AUC_MS: 10 * 60000, AUC_ALL: 12, AUC_MINE: 2,      // auction: time, all lots, lots of one player
  USE: 100, CROPS: 200, SHIP: 0.1, SHIP_MS: 180000, SHIPS: 12,      // Coins for another use of land, more crops a day, part for the carrier, how long until the one of the town comes, most goods on the way
  CTS: 5, CT_MS: 10 * 60000,    // contracts of one player, time between two deliveries
  BROKE: 3, BROKE_SAFE: 3000, BROKE_MS: 15 * 60000,      // company: bad statements in a row and Coins that save it; player: time without loans
  UP_MS: 20 * 60000,            // one step up again after this time
  FUN: true,                    // bonus for every day, ranks (13_econ_fun.js)
  EVENTS: true,                 // something special every day (ECO_EVENTS)
  TAX: 100, TAX_WILD: 50,       // Coins a day for a plot in the town, for a square outside (0 = no tax)
  TAX_FREE: 7,                  // days without tax after buying
  TAX_LATE: 7,                  // so many days may stay unpaid
  TAX_AHEAD: 30,                // most days paid in advance
  REQ_FEE: 0.05,                // of the pay, for putting up a request
  REQ_MINE: 3, REQ_ALL: 40, REQ_DAYS: 7, REQ_MOST: 999,
  TOWN_RATE: 1.5,               // the town pays so much more than CASH
  JOB_COST: 2000,               // Coins for changing the job (the first one is free)
  JOB_SELL: 1.2, JOB_REQ: 1.3, JOB_VM: 3,      // miner and farmer: CASH, courier: requests, merchant: more machines
  JOB_REQ_DAY: 1000,            // most extra Coins a day for requests of players (friends could pay each other)
  VM_FEE: 0.05,                 // of the sales of vending machines, not for merchants
  LIC: 10000,                   // business license
  DEATH: 0.1, BAG_MS: 300000,   // part of the wallet that is dropped at death (0 = off), and how long it lies there
  LOAN_FIRST: 500, LOAN_MOST: 10000, LOAN_COST: 0.1, LOAN_PART: 0.3,      // interest once, and the part of what is earned that is kept back
  CO_COST: 3000, BUY_MIN: 10000, CO_MEN: 8, CO_ALL: 30,      // company: founding, people, companies
  CO_RATE: [100, 90, 80, 60],   // goods for the company: so much % of the price goes to the worker at once
  CO_DAY: 2000,                 // most extra Coins a day that the town pays for the goods of one player
  HIRE: 1000, WAGE: 100, MAKE: 200,      // staff: Coins for one, wage a day, what one brings in on a normal day
  STAFF: 3, STAFF_MAN: 2, STAFF_LIST: 5, // most staff: 3, +2 for each player of the company, +5 on the stock market
  CO_TAX: 0.1,                  // of the profit
  IPO_DAYS: 3, IPO_NET: 20000, IPO_FEE: 5000,      // to get on the stock market: statements, what the company owns, fee
  SUB_COST: 2000, SUBS: 3, SUB_PART: 0.5, BUY: 1.2,      // group: founding a subsidiary, most of them, part of their profit for the parent, price for a company: 1.2 times its value
  CO_LAND: 4, PERK_OFF: 0.85, PERK_LAND: 2, PERK_TAX: 0.5, PERK_VM: 2, PERK_BOSS: 3, PERK_DAY: 500, PERK_LOAN: 0.5, CO_START: 1000, CO_TEXT: 70,      // who is in a company: BLOZON 15% off, 2 more plots, half the land tax, more machines (president: 3 more), Coins a day for working, half the interest, no fee on sales; Coins in the account of a new company
  SHARES: 100, FOUNDER: 50, FLOAT: 30, EACH: 10,   // shares: all, of the founder, for players, most for one player (the other 20: investors of the town)
  DEPTH: 300, BACK: 0.2, CO_DIV: [0, 10, 30, 50],  // how little a deal moves the price, part of the profit that supports the price, dividends to choose from
  SEED: 4711,                   // chance of the stock prices: any whole number, the same in all servers (another number = other prices)
  FAR: 3,                       // shares of companies of other servers sell for so many times what was paid at most
  STOCK_FEE: 0.01, STOCK_MOST: 30000,    // fee for buying and selling; most of one stock for each player, in Coins at its normal price
  FUND: [20000, 50000, 100000, 200000],      // town project: Coins for farm shop, smithy, bank, south district
  DAY_SHIFT: 9 * 3600000        // a new day starts at midnight in Japan
};
function ecoSay(pid, en, jp, color) { pmsg(pid, "[" + tl(pid, "TOWN LIFE", "くらし") + "] " + tl(pid, en, jp), color || "#ffd860"); }
function ecoDay() { return Math.floor((Date.now() + ECO.DAY_SHIFT) / 86400000); }
function ecoItem(name) { return PHONE_CONFIG.CASH_ITEMS.filter(function (it) { return it[0] === name; })[0] || null; }
function ecoName(pid, name) { var it = ecoItem(name); return it ? tl(pid, name, it[2]) : name; }

// ---- Prices ---------------------------------------------------------------------------------------------
var ECO_MKT = null;
function ecoMkt() { return ECO_MKT || (ECO_MKT = dbGetJSON(null, "eco_mkt", null) || {}); }
function ecoSold(it, exact) { var q = ecoMkt()[it[0]], h = q ? (Date.now() - q[1]) / ECO.UP_MS : 0, n = q ? Math.max(0, q[0] - h * it[4]) : 0; if (q && !n && ECO.MACRO) n = Math.max(-it[4] * (ECO.HIGH - 100) / ECO.DROP, Math.min(0, q[0]) - Math.max(0, h - Math.max(0, q[0] / it[4]) - ECO.RARE) / ECO.RARE_UP * it[4]); return exact ? n : Math.ceil(n); }
function ecoSoldAdd(it, n) { ecoMkt()[it[0]] = [Math.round(Math.min(ecoSold(it, true) + n, it[4] * (100 - ECO.LOW) / ECO.DROP + it[4]) * 100) / 100, Date.now()]; dbSetP(null, "eco_mkt", JSON.stringify(ECO_MKT)); }
function ecoPctAt(it, sold) { return Math.max(ECO.LOW, Math.min(ECO.HIGH, 100 - ECO.DROP * Math.floor(sold / it[4]))); }
function ecoPct(it) { return ecoPctAt(it, ecoSold(it)); }
// What is special today. it: these things bring x times the price, town: the town pays x times, sale: BLOZON is cheaper, tax: no land tax
var ECO_EVENTS = [
  { id: "iron", en: "Iron shortage: iron brings 2x", jp: "鉄不足: 鉄の換金が2倍", it: ["Iron Bar", "Raw Iron"], x: 2 },
  { id: "fest", en: "Town festival: requests pay 1.5x", jp: "町のお祭り: 町の依頼が1.5倍", town: 1.5 },
  { id: "coal", en: "Cold wave: coal brings 2x", jp: "寒波: 石炭の換金が2倍", it: ["Coal"], x: 2 },
  { id: "sale", en: "Big sale: BLOZON 20% off", jp: "大売り出し: BLOZONが2割引", sale: 0.8 },
  { id: "crop", en: "Harvest festival: crops bring 2x", jp: "収穫祭: 作物の換金が2倍", it: ["Wheat", "Carrot", "Corn"], x: 2 },
  { id: "gem", en: "Jewel boom: gems bring 1.5x", jp: "宝石ブーム: 宝石の換金が1.5倍", it: ["Diamond", "Moonstone"], x: 1.5 },
  { id: "tax", en: "Tax holiday: no land tax today", jp: "免税の日: 今日は土地税なし", tax: 1 },
  { id: "build", en: "Building boom: logs, copper 2x", jp: "建築ブーム: 原木と銅が2倍", it: ["Maple Log", "Copper Bar"], x: 2 }
];
function ecoDice(day, k) { var h = (day * 7919 + k * 104729) % 1000003; return (h * 31 + Math.floor(h / 7)) % 1009; }      // looks like chance, always the same for a day
function ecoEventOn(day) { return ECO.EVENTS ? ECO_EVENTS[day % 2 * 4 + ecoDice(day, 1) % 4] : {}; }      // never the same twice in a row
function ecoEvent() { return ecoEventOn(ecoDay()); }
function ecoForecast() { var d = ecoDay() + 1; return ECO.EVENTS ? ecoDice(d, 2) % 10 < 7 ? ecoEventOn(d) : ECO_EVENTS[ecoDice(d, 3) % ECO_EVENTS.length] : {}; }      // what the news say about tomorrow: right 7 times out of 10
function ecoHot(it) { var e = ecoEvent(); return !!e.it && e.it.indexOf(it[0]) >= 0; }
function ecoAt(it, sold, pid) { return Math.max(1, Math.min(ecoCap(it), Math.round(mac().cash * it[1] * ecoPctAt(it, sold) / 100 * (ecoHot(it) ? ecoEvent().x : 1) * ecoJobSell(pid, it[0])))); }
var ECO_CAPS = null;
function ecoCap(it) {                                        // never more than BLOZON asks for it, also with a sale and 15% off for companies
  if (!ECO_CAPS) { ECO_CAPS = {}; BLOZON_CATS.concat(BLOZON_TOWN).forEach(function (c) { c.items.forEach(function (q) { ECO_CAPS[q[0]] = Math.min(ECO_CAPS[q[0]] || 1e9, Math.floor(q[2] * BLOZON_PRICE_RATE / q[1] * 0.66)); }); }); }
  return ECO_CAPS[it[0]] || 1e9;
}
function ecoPrice(it, pid) { return ecoAt(it, ecoSold(it), pid); }
function ecoSum(it, n, pid) {                                 // for n of them: the price drops on the way
  var s = ecoSold(it), sum = 0, k;
  while (n > 0) { k = ecoPctAt(it, s) <= ECO.LOW ? n : Math.min(n, Math.max(1, Math.ceil((Math.floor(s / it[4]) + 1) * it[4] - s))); sum += k * ecoAt(it, s, pid); s += k; n -= k; }
  return sum;
}
function ecoPctText(pid, it) { var p = ecoPct(it); return p !== 100 ? tl(pid, "  Price now " + p + "%", "  今の相場 " + p + "%") : ""; }

// ---- Pick-up box -------------------------------------------------------------------------------------------
function ecoBox(who) { var b = dbGetJSON(null, "eco_box:" + who, null) || {}; b.c = b.c || 0; b.i = b.i || {}; return b; }
function ecoBoxSave(who, b) { dbSetP(null, "eco_box:" + who, b.c || Object.keys(b.i).length ? JSON.stringify(b) : ""); }
function ecoBoxAdd(who, coins, name, n) { var b = /^@/.test(who) && coOfWho(who); if (b) { b.m += coins; coSave(b); return; } b = ecoBox(who); b.c += coins; if (n > 0) b.i[name] = (b.i[name] || 0) + n; ecoBoxSave(who, b); }
function ecoBoxCount(who) { var b = ecoBox(who); return Object.keys(b.i).length + (b.c ? 1 : 0); }
function ecoBoxTake(pid) {
  var who = snsWho(pid), b = ecoBox(who), k, got, all = 0, L = [];
  if (b.c) { PD(pid).coins += b.c; L.push(pfmt(b.c) + coinWord(pid)); b.c = 0; }
  for (k in b.i) { got = blozonDeliver(pid, k, b.i[k]); if (got) L.push(ecoName(pid, k) + " x" + got); b.i[k] -= got; if (b.i[k] <= 0) delete b.i[k]; else all++; }
  ecoBoxSave(who, b); savePhoneData(pid);
  if (L.length) { ecoSay(pid, "Received: " + L.join(", "), "受け取りました: " + L.join("、"), "#80ff90"); pSound(pid, "big"); }
  if (all) ecoSay(pid, "Your inventory is full, the rest stays in the box.", "持ち物がいっぱいです。残りは受取ボックスに入れたままです。", "#ff8080");
  return L.length;
}

// ---- Requests of the town --------------------------------------------------------------------------------------
var ECO_WANTS = [[["Coal", 64], ["Wheat", 64], ["Maple Log", 4], ["Carrot", 48], ["Corn", 48]], [["Raw Iron", 32], ["Copper Bar", 32], ["Iron Bar", 24]], [["Gold Bar", 16], ["Raw Gold", 24], ["Diamond", 6]]];      // easy, medium, hard
var ECO_FIRST = ["Maple Log", 4];                             // the easy one for a player whose tutorial has not come past the request yet: every day the same
function ecoEasy(pid) { var g = ECO_FIRST && pid && ecoG(pid); return !!g && !!g.a && ECO_GOALS.slice(g.s).some(function (q) { return q[0] === "req"; }); }
function ecoTown(pid) {                                      // today: [item, how many, pay]
  var d = ecoDay(), f = ecoEasy(pid);
  return ECO_WANTS.map(function (L, i) { var q = f && !i ? ECO_FIRST : L[(d * (i + 1) + i) % L.length], it = ecoItem(q[0]); return [q[0], q[1], Math.ceil(Math.max(q[1] * ecoPrice(it, pid) * 1.1, it[1] * q[1] * ECO.TOWN_RATE * (ecoHot(it) ? ecoEvent().x : 1) * (ecoEvent().town || 1) * (ecoJob(pid) === "courier" ? ECO.JOB_REQ : 1)) / 10) * 10]; });
}
function ecoTownDone(pid) {
  var d = PD(pid);
  if (!d.ecoDay) d.ecoDay = dbGetJSON(pid, "eco_day", null) || [0, []];
  if (d.ecoDay[0] !== ecoDay()) d.ecoDay = [ecoDay(), []];
  return d.ecoDay[1];
}
function ecoTownGive(pid, i) {
  var q = ecoTown(pid)[i], done = ecoTownDone(pid), had, n;
  if (!q || done.indexOf(i) >= 0) return false;
  had = cashHave(pid, q[0]) || 0;
  if (had < q[1]) { ecoSay(pid, "Not enough yet: " + q[0] + " " + had + " / " + q[1], "まだ足りません: " + ecoName(pid, q[0]) + " " + had + " / " + q[1], "#ff8080"); return false; }
  if (ecoOdd(pid, q[0])) return false;
  n = cashTake(pid, q[0], q[1]);
  if (n < q[1]) { if (n) ecoBoxAdd(snsWho(pid), 0, q[0], n); ecoSay(pid, "The game did not take the items. What was taken is in your box.", "アイテムを受け取れませんでした。取り出された分は受取ボックスに入っています。", "#ff8080"); return false; }
  done.push(i); dbSetP(pid, "eco_day", JSON.stringify(PD(pid).ecoDay)); PD(pid).coins += q[2]; statAdd(pid, "earned", q[2]); ecoCredit(pid, q[2]); savePhoneData(pid); pSound(pid, "big"); coTown(pid, q[2]);
  ecoSay(pid, "Request done: +" + pfmt(q[2]) + " Coins", "依頼達成: +" + pfmt(q[2]) + "コイン", "#80ff90"); ecoDid(pid, "req");
  return true;
}
function ecoOdd(pid, name, quiet) {                                 // things with a name or an enchantment are not given away by mistake
  for (var i = 0, it, a, k; i < PHONE_CONFIG.INVENTORY_SLOTS; i++) {
    it = apiTry("getItemSlot", pid, i); a = it && it.name === name && it.attributes;
    for (k in a || {}) if (a[k] && (typeof a[k] !== "object" || Object.keys(a[k]).length)) { if (!quiet) ecoSay(pid, "You carry a special " + name + " (name or enchantment). Put it away first.", "名前や効果の付いた " + ecoName(pid, name) + " を持っています。先にチェストなどへしまってください。", "#ff8080"); return true; }
  }
  return false;
}

// ---- Requests of players ------------------------------------------------------------------------------------------
// r = { id, o: owner, n: name, t: item, q: wanted, d: delivered, p: Coins for one, e: last day }
var ECO_REQ = null;
function ecoReqs() {
  if (ECO_REQ) return ECO_REQ;
  ECO_REQ = [];
  String(dbGetP(null, "eco_rl") || "").split(",").forEach(function (id) { var q = id && dbGetJSON(null, "eco_r:" + id, null); if (q && q.length) ECO_REQ.push({ id: Number(id), o: q[0], n: q[1], t: q[2], q: q[3], d: q[4], p: q[5], e: q[6] }); });
  return ECO_REQ;
}
function ecoReqSave(r) { dbSetP(null, "eco_r:" + r.id, ECO_REQ.indexOf(r) < 0 ? "" : JSON.stringify([r.o, r.n, r.t, r.q, r.d, r.p, r.e])); dbSetP(null, "eco_rl", ECO_REQ.map(function (q) { return q.id; }).join(",")); }
function ecoReqFind(id) { return ecoReqs().filter(function (r) { return r.id === id; })[0] || null; }
function ecoReqMine(pid) { var w = snsWho(pid); return ecoReqs().filter(function (r) { return r.o === w; }); }
function ecoReqCost(q, p) { return q * p + Math.ceil(q * p * ECO.REQ_FEE); }
function ecoReqNew(pid, name, q, p) {
  var L = ecoReqs(), d = PD(pid), c, id = 1, r;
  q = Math.floor(q); p = Math.floor(p); c = ecoReqCost(q, p);
  if (!name || !(q >= 1 && q <= ECO.REQ_MOST) || !(p >= 1 && p <= VM.PRICE_MOST)) return null;
  if (ecoLoanStop(pid)) return null;
  if (ecoReqMine(pid).length >= ECO.REQ_MINE) { ecoSay(pid, "At most " + ECO.REQ_MINE + " requests at once.", "同時に出せる依頼は " + ECO.REQ_MINE + " 件までです。", "#ff8080"); return null; }
  if (L.length >= ECO.REQ_ALL) { ecoSay(pid, "The board is full.", "依頼ボードがいっぱいです。", "#ff8080"); return null; }
  if (d.coins < c) { ecoSay(pid, "Not enough Coins: " + pfmt(d.coins) + " / " + pfmt(c), "コインが足りません: " + pfmt(d.coins) + " / " + pfmt(c), "#ff8080"); return null; }
  L.forEach(function (x) { id = Math.max(id, x.id + 1); });
  d.coins = d.coins - c; statAdd(pid, "spent", c - q * p); ecoFundAdd(c - q * p); savePhoneData(pid);
  r = { id: id, o: snsWho(pid), n: pname(pid), t: name, q: q, d: 0, p: p, e: ecoDay() + ECO.REQ_DAYS }; L.push(r); ecoReqSave(r); pSound(pid);
  ecoSay(pid, "Your request is on the board. What is delivered comes into your box, also while you are away.", "依頼を出しました。届いた品は、留守の間でも受取ボックスに入ります。", "#80ff90");
  onlineIds().forEach(function (x) { if (x !== pid) ecoSay(x, r.n + " wants " + name + " x" + q + ", " + pfmt(p) + " Coins each. /req", r.n + " さんの依頼: " + ecoName(x, name) + " x" + q + "、1個 " + pfmt(p) + "コイン (/req)", "#a9d4ff"); });
  return r;
}
function ecoReqEnd(r) {                                      // taken off the board: what is not used goes back
  var left = (r.q - r.d) * r.p, L = ecoReqs(), i = L.indexOf(r);
  if (i < 0) return;
  L.splice(i, 1); ecoReqSave(r); if (left > 0) ecoBoxAdd(r.o, left);
}
function ecoReqGive(pid, r) {
  var had, n, pay, who;
  if (!r || ecoReqs().indexOf(r) < 0) { ecoSay(pid, "This request is over.", "この依頼は終了しました。", "#ff8080"); return 0; }
  if (r.o === snsWho(pid)) { ecoSay(pid, "This is your own request.", "自分の依頼には納品できません。", "#ff8080"); return 0; }
  had = cashHave(pid, r.t) || 0;
  if (!had) { ecoSay(pid, "You have no " + r.t + ".", ecoName(pid, r.t) + " を持っていません。", "#ff8080"); return 0; }
  if (ecoOdd(pid, r.t)) return 0;
  n = cashTake(pid, r.t, r.q - r.d);
  if (!n) return 0;
  pay = n * r.p; pay += ecoCourier(pid, pay); r.d += n; ecoBoxAdd(r.o, 0, r.t, n); PD(pid).coins += pay; statAdd(pid, "earned", pay); savePhoneData(pid);
  if (r.d >= r.q) ecoReqEnd(r); else ecoReqSave(r);
  pSound(pid, "big"); ecoSay(pid, "Delivered: " + r.t + " x" + n + " (+" + pfmt(pay) + " Coins)", "納品しました: " + ecoName(pid, r.t) + " x" + n + " (+" + pfmt(pay) + "コイン)", "#80ff90"); ecoDid(pid, "req");
  if ((who = snsOnline(r.o))) { ecoSay(who, pname(pid) + " delivered " + r.t + " x" + n + ". It is in your box: /box", pname(pid) + " さんが " + ecoName(who, r.t) + " を " + n + " 個納品しました。受取ボックスに入っています (/box)", "#80ff90"); pSound(who); }
  return n;
}

// ---- Land tax -----------------------------------------------------------------------------------------------------------
var ECO_DAYS = null;
function ecoDays() { if (!ECO_DAYS) ECO_DAYS = dbGetJSON(null, "eco_days", null) || [0, 0]; return ECO_DAYS[1]; }      // number of days on which somebody played
function ecoPaid(p) { return TW_OWN[p.n][2] - ecoDays(); }      // days that are paid; below 0: owed
function ecoOwnSave() {
  OWN_NEW = true; if (!OWN_READ) ownRead(Date.now());        // the saved list first, else it would be lost
  if (!OWN_OK || !OWN_READ && !Object.keys(TW_OWN).length) return;
  if (!OWN_READ) dbSetP(null, "own_id", OWN_ID);
  OWN_READ = true; dbSetP(null, "town_own", JSON.stringify(TW_OWN));
}
function ecoTax(p) { var o = TW_OWN && TW_OWN[p.n]; return (p.wild ? ECO.TAX_WILD : ECO.TAX) * (o && coOfWho(o[0]) ? ECO.PERK_TAX : 1) * (luOf(p) === 5 ? 0.5 : 1); }
function ecoTaxPay(pid, p, days) {                           // -> days that were paid. Bank first
  var co = coLand(p), d = co ? { bank: co.m, coins: 0 } : PD(pid), one = ecoTax(p), n = one ? Math.min(days, Math.floor((d.bank + d.coins) / one)) : days, c = n * one, b = Math.min(d.bank, c);
  if (n <= 0) return 0;
  if (co) { co.m -= c; co.b[1] += c; coSave(co); } else { d.bank -= b; if (c > b) d.coins = d.coins - (c - b); statAdd(pid, "spent", c); savePhoneData(pid); }
  TW_OWN[p.n][2] += n; ecoFundAdd(c); ecoOwnSave();
  return n;
}
function ecoTaxAhead(pid, p) {
  var n = Math.min(7, ECO.TAX_AHEAD - ecoPaid(p)), k;
  if (n <= 0) { ecoSay(pid, "Paid for the longest time already.", "これ以上は前払いできません (最大" + ECO.TAX_AHEAD + "日分)。"); return 0; }
  k = ecoTaxPay(pid, p, n);
  if (k) ecoSay(pid, "Land tax: " + k + " days paid (-" + pfmt(k * ecoTax(p)) + " Coins)", "土地税を " + k + " 日分前払いしました (-" + pfmt(k * ecoTax(p)) + "コイン)", "#80ff90");
  else ecoSay(pid, "Not enough Coins.", "コインが足りません。", "#ff8080");
  return k;
}
function ecoTaxTick() {
  if (!TW_OWN || !ECO.TAX) return;
  twLands().forEach(function (p) {
    var o = TW_OWN[p.n], pid, n, k;
    if (!o) return;
    if (!o[0]) { if (!aucAll().some(function (l) { return l.x === p.n; })) aucNew("land", p.n, 1, "", "", Math.floor(twPrice(p) / 2)); return; }      // waits for the auction
    if (typeof o[2] !== "number") { o[2] = ecoDays() + ECO.TAX_FREE; ecoOwnSave(); }      // bought before there was a tax
    n = 1 - ecoPaid(p); pid = snsOnline(coLandWho(o[0]));     // days to pay, today too
    if (n <= 0) return;
    if (coLand(p) && !pid) n -= ecoTaxPay(null, p, n);        // a company pays also when its president is away
    else if (pid && PD(pid)) {
      k = ecoTaxPay(pid, p, n); n -= k;
      if (k) ecoSay(pid, "Land tax for " + twName(pid, p) + ": -" + pfmt(k * ecoTax(p)) + " Coins", twName(pid, p) + "の土地税: -" + pfmt(k * ecoTax(p)) + "コイン");
      if (n > 0 && n <= ECO.TAX_LATE && PD(pid).ecoWarn !== ecoDays() + ":" + p.n) { PD(pid).ecoWarn = ecoDays() + ":" + p.n; ecoSay(pid, "You can not pay the land tax of " + twName(pid, p) + ". It goes to the auction in " + (ECO.TAX_LATE + 1 - n) + " day(s).", twName(pid, p) + "の土地税が払えません。あと " + (ECO.TAX_LATE + 1 - n) + " 日で差し押さえになります。", "#ff8080"); }
    }
    if (n > ECO.TAX_LATE) aucLand(p);
  });
}
function ecoShopBack(p, who) {                               // the machines there (who: only those of this player) are taken away. Goods and sales go into the box of their owner
  VMS.slice().forEach(function (m) {
    if ((twPlotAt(m.x, m.z) || {}).n !== p.n || who && m.o !== who) return;
    for (var i = VM_FALL.length; i--;) if (VM_FALL[i].m === m) vmFallEnd(VM_FALL[i], true);
    m.s.forEach(function (s) { if (s && s[1] > 0) ecoBoxAdd(m.o, 0, s[0], s[1]); });
    if (m.e > 0) { if (VM.currencyMode === "gold") ecoBoxAdd(m.o, 0, VM.GOLD_ITEM, m.e); else ecoBoxAdd(m.o, m.e); }
    vmHide(m); vmMark(m, false); vmCells(m).forEach(function (c) { apiTry("setBlock", c[0], c[1], c[2], "Air"); });
    VMS.splice(VMS.indexOf(m), 1); vmDirty(m); vmFlush(); vmList();
  });
}
function ecoLandBack(p) { ecoShopBack(p); delete TW_OWN[p.n]; ecoOwnSave(); twMark(p); }

// ---- Goals for beginners ----------------------------------------------------------------------------------------------------
// [flag, English, Japanese, Coins, place (11_econ_build.js), what to do in English, in Japanese]
var ECO_GOALS = [
  ["visit", "Go to the town", "町へ行く", 100, "guide", "Follow the arrow to the blue guide board in the square.", "矢印の方向へ進み、広場の青い案内板まで行きます。"],
  ["sell", "Sell something", "資源を売る", 200, "cash", "Dig ores or cut trees, then right click the gold counter in the Trade House.", "鉱石や原木を集めて、交易所の金色のカウンターを右クリックします。"],
  ["job", "Choose a job", "職業を選ぶ", 100, "job", "Right click the green counter in the Town Hall. The first job is free.", "役場の緑のカウンターを右クリック。最初の1回は無料です。"],
  ["req", "Do a request", "依頼を1つ達成する", 2000, "req", "The town wants 3 things every day. It pays 1.5 times the price.", "町は毎日3つの品をほしがっています。換金の1.5倍もらえます。"],
  ["land", "Buy your land", "自分の土地を買う", 300, "land", "Press a yellow post of the small plots in the south (2,000 Coins). Shops need your own land.", "町の南側の小さな区画で、黄色い柱を押して購入 (2,000コイン)。お店を開くには自分の土地が必要です。"],
  ["shop", "Open your shop", "お店を開く", 500, "shop", "You get a vending machine for free. Phone > My Shop > MACHINE, then right click your land.", "自販機を1台無料でもらえます。スマホの「お店」アプリで「自販機を設置」を押して、自分の土地の地面を右クリックします。"],
  ["stock", "Buy a stock", "株を買ってみる", 500, "xch", "Stock Exchange (east): buy 1 stock. It can go up and down.", "東の証券取引所で、株を1つ買ってみましょう。上がることも下がることもあります。"],
  ["co", "There are companies", "会社のしくみを知る", 0, "", "Players can found a company, hire people and list it on the stock exchange. Whenever you like: Business Center in the west.", "会社を作ったり、求人に応募して働いたり、株を上場したりできます。やりたくなったら西のビジネスセンターへ。"],
  ["rtp", "Travel with RTP", "RTPで冒険に出る", 500, "rtp", "Click the code block in the square. It brings you to a random place.", "広場のコードブロックをクリック。遠くのランダムな場所へ移動します。"]
];
function ecoG(pid) { var d = PD(pid), g = d.ecoG; if (!g) { g = d.ecoG = dbGetJSON(pid, "eco_guide", null) || {}; g.s = g.s || 0; g.f = g.f || {}; if (g.a === undefined) g.a = 1; if (!g.o) { g.o = 1; if (g.s === 7) g.s = 6; delete g.f.co; } } return g; }      // o: "stock" and "co" have changed places
function ecoGSave(pid) { dbSetP(pid, "eco_guide", JSON.stringify(ecoG(pid))); }
function ecoGoal(pid) { return ECO_GOALS[ecoG(pid).s] || null; }
function ecoDid(pid, flag) { var g = ecoG(pid); if (g.f[flag] || g.s >= ECO_GOALS.length) return; g.f[flag] = 1; ecoGSave(pid); }
function ecoGoalTick(pid) {
  var g = ecoG(pid), q = ecoGoal(pid), p, ph = PHONES[pid], at;
  if (!q) return;
  if (q[0] === "visit" && twDone() && (p = camPos(pid)) && twIn(p[0], p[1], p[2])) g.f.visit = 1;
  if (q[0] === "land" && TW_OWN && twOwned(pid).length || q[0] === "shop" && vmOf(pid).some(function (m) { return m.k === 2 || vmSells(m.k); }) || q[0] === "stock" && stockValue(pid) > 0) g.f[q[0]] = 1;
  if (q[0] === "co" && !ph) { g.w = g.w || Date.now(); if (Date.now() - g.w > 12000) g.f.co = 1; }      // only told: it goes on by itself
  if (q[0] === "land" && !g.m) {                             // did the request when it still paid 300: the rest, so that the first land can be bought
    g.m = 1; ecoGSave(pid); PD(pid).coins += 1700; statAdd(pid, "earned", 1700); savePhoneData(pid); pSound(pid, "big");
    ecoSay(pid, "The prize for the request is higher now: +" + pfmt(1700) + " Coins", "依頼達成の報酬が増えました: +" + pfmt(1700) + "コイン", "#80ff90");
  }
  if (q[0] === "shop" && !g.f.shop && !g.v && twDone()) {     // the first machine is a gift, once for each player
    g.v = 1; ecoGSave(pid);
    if (!vmHas(pid) && vmGive(pid, 0)) { ecoSay(pid, "You got a vending machine! It is free.", "自販機を1台ゲットしました！ (無料)", "#80ff90"); pSound(pid, "big"); }
  }
  if (!g.f[q[0]]) return;
  if (q[0] === "req") g.m = 1;
  g.s++; ecoGSave(pid); PD(pid).coins += q[3]; statAdd(pid, "earned", q[3]); savePhoneData(pid); pSound(pid, "big");
  ecoSay(pid, "GOAL " + g.s + "/" + ECO_GOALS.length + " DONE: " + q[1] + (q[3] ? "  +" + pfmt(q[3]) + " Coins" : ""), "目標 " + g.s + "/" + ECO_GOALS.length + " 達成: " + q[2] + (q[3] ? "  +" + pfmt(q[3]) + "コイン" : ""), "#80ff90");
  if ((q = ecoGoal(pid))) ecoGoalSay(pid); else ecoSay(pid, "TUTORIAL COMPLETE! New requests come every day.", "チュートリアル完了！ すべての目標を達成しました。依頼は毎日新しくなります。", "#80ff90");
  if (ph && ph.app === "eco" && ph.appState.eco && ph.appState.eco.view === "main") phoneRenderApp(ph);
}
function ecoGoalSay(pid) { var q = ecoGoal(pid); if (q) ecoSay(pid, "NEXT GOAL: " + q[1] + ". " + q[5], "次の目標: " + q[2] + "。" + q[6]); }

function ecoNewDay(ids) {                                    // the first look at a new day
  var e = ecoEvent(), k;
  twLoad();
  if (e.tax && TW_OWN) { for (k in TW_OWN) if (typeof TW_OWN[k][2] === "number") TW_OWN[k][2]++; ecoOwnSave(); }
  coTick();
  ids.forEach(function (pid) { if (PPD[pid]) ecoEventSay(pid); });
}
function ecoEventSay(pid) { var e = ecoEvent(); if (e.en) ecoSay(pid, "TODAY: " + e.en, "今日のできごと 【" + e.jp + "】", "#a9d4ff"); }

// ---- Time ---------------------------------------------------------------------------------------------------------------------
var ECO_AT = 0, ECO_SLOW = 0;
function ecoTick(now) {
  if (now - ECO_AT < 1000) return;
  ECO_AT = now;
  var ids = onlineIds(), d = ecoDay();
  if (!ids.length) return;
  ecoDays();
  if (ECO_DAYS[0] !== d) { ECO_DAYS = [d, ECO_DAYS[1] + 1]; dbSetP(null, "eco_days", JSON.stringify(ECO_DAYS)); ECO_SLOW = 0; ecoNewDay(ids); }
  lbTick(ids); shTick(now); macTick(); aucTick(now); funTick(ids);
  ids.forEach(function (pid) { if (PPD[pid]) { if (!LANG_WAIT[pid]) ecoGoalTick(pid); ecoArrow(pid); ecoSalary(pid); } });
  if (now - ECO_SLOW < 20000) return;
  ECO_SLOW = now; ecoTaxTick(); coTick(); bizTick(now);
  PHONE_CONFIG.CASH_ITEMS.forEach(function (it) { if (!ecoMkt()[it[0]]) ECO_MKT[it[0]] = [0, now]; });      // from now on it can get rare
  ecoReqs().slice().forEach(function (r) { if (d > r.e) { ecoReqEnd(r); var w = snsOnline(r.o); if (w) ecoSay(w, "A request ran out, the Coins are in your box.", "依頼の期限が切れました。残りのコインは受取ボックスにあります。"); } });
}
