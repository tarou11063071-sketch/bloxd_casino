// ============================================================================
// 10_econ_corp.js  -  Companies: people, staff, daily statement, shares on the stock market; what moves the stocks; news
// ----------------------------------------------------------------------------
//   People   players: president (founder), managers (may take in people), staff. Hiring notice -> application -> accepted. Wage for each, once a day from the account
//   Work     coWork: goods for the company. The worker gets c.r % of the price at once, the company the rest and an extra from the town (CO_KINDS x)
//   Staff    hired workers (no players): cost a wage a day and bring in something; how much depends on the business, the event of the day, the team and the mood of the market
//   Books    coSettle: once for each day on which somebody of the company played: income - wages - tax = profit
//   Shares   coIpo: 100 shares = the whole company. 50 founder, 20 town investors, 30 for players. The price goes toward coValue (what it owns + what it earns)
//            Coins that sellers get come from buyers and from the company, never out of nothing (l.r, half of c.m)
//   Stocks   stockFact: the event of the day moves the stocks of 04_estock.js; for companies of players also how much of their goods was sold
// Numbers: ECO in 10_econ.js. Saved for the world: "co_l" "1,2", "co:<id>" [name, owner, name of the owner, Coins, base wage, [[who, name, role, wage, work today, work in all] ...], { the rest }],
//   "eco_news" [[day, English, Japanese] ...]
// ============================================================================
// x: extra from the town for goods, it: goods of the business (null = all), ev: events that are good for it
var CO_KINDS = [
  { id: "mine", en: "Mining", jp: "鉱業", color: "#5a6a82", item: "Iron Pickaxe", x: 0.15, ev: ["iron", "coal", "gem"], it: ["Iron Bar", "Raw Iron", "Coal", "Copper Bar", "Gold Bar", "Raw Gold", "Diamond", "Moonstone"], den: "Buys ores and bars", djp: "鉱石と金属をあつかう" },
  { id: "farm", en: "Farming", jp: "農業", color: "#4a8a2a", item: "Wheat", x: 0.25, ev: ["crop"], it: ["Wheat", "Carrot", "Corn", "Maple Log"], den: "Buys crops and logs", djp: "作物と原木をあつかう" },
  { id: "build", en: "Construction", jp: "建設業", color: "#a0622a", item: "Bricks", x: 0.2, ev: ["build", "tax"], it: ["Maple Log", "Copper Bar", "Iron Bar", "Coal"], den: "Buys logs, copper, iron, coal", djp: "原木・銅・鉄・石炭をあつかう" },
  { id: "shop", en: "Trade", jp: "商社", color: "#2a5ac0", item: "Gold Coin", x: 0.08, ev: ["sale", "fest"], it: null, den: "Buys everything, small extra", djp: "何でもあつかう (上乗せは少なめ)" },
  { id: "move", en: "Transport", jp: "運送業", color: "#7a3a8a", item: "Arrow", x: 0.05, ev: ["fest"], it: null, den: "+30% for requests of the town", djp: "町の依頼を達成すると会社に +30%" }
];
var CO = null, CO_INV = {};                                  // CO_INV: { player: id of the company that invites }
var CO_ROLE = [["Staff", "社員"], ["Manager", "部長"], ["President", "社長"]];

// ---- News --------------------------------------------------------------------------------
var ECO_NEWS = null;
function ecoNewsAll() { return ECO_NEWS || (ECO_NEWS = dbGetJSON(null, "eco_news", null) || []); }
function ecoShort(c) { return snsEm(c.n) > 6 ? snsCut(c.n, 6) : c.n; }      // long names do not fit into a line of news
function ecoNews(en, jp) { var L = ecoNewsAll(); L.unshift([ecoDay(), en, jp]); L.length = Math.min(L.length, 5); dbSetP(null, "eco_news", JSON.stringify(L)); }
function ecoMood() {                                         // 0.8 (bad times) .. 1.2 (good times): all stocks of the town together
  var L = STOCKS.filter(function (s) { return s.ev; }), n = 0; L.forEach(function (s) { n += stockPrice(s.id) / s.base; });
  return Math.max(0.8, Math.min(1.2, n / L.length));
}
function ecoIndex() { var n = 0; STOCKS.forEach(function (s) { n += stockPrice(s.id) / s.base; }); return Math.round(n / STOCKS.length * 1000); }
// What moves a stock (or a business) today: [factor, reason in English, in Japanese]
function stockFact(s, e) {
  var f = 1, best = 0, why = ["as usual", "いつもどおり"], n, add = function (k, en, jp) { f *= k; if (Math.abs(k - 1) > best) { best = Math.abs(k - 1); why = [en, jp]; } };
  if (s.x && s.base) return [1, "Other server. Sells for " + ECO.FAR + "x your price at most", "他鯖の企業。売値は買値の" + ECO.FAR + "倍まで"];
  e = e || ecoEvent();
  if (s.ev && e.id && s.ev.indexOf(e.id) >= 0) add(1.2, e.en.split(":")[0], e.jp.split(":")[0]);
  if (s.it) { n = 0; s.it.forEach(function (q) { var it = ecoItem(q); n += it ? ecoPct(it) : 100; }); n /= s.it.length; if (n < 99) add(0.75 + n / 400, "too much was sold", "売られすぎで値下がり"); }
  return [f, why[0], why[1]];
}

// ---- The list ---------------------------------------------------------------------------------------------------
// c.n name, o owner, on name of the owner, m Coins, s base wage, w people [who, name, role, own wage or null, work today, work in all]
// k: business, e: staff, h: hiring notice, r: part of the worker in %, a: applications, b: [income, wages] of today, g: statements [day, income, costs, tax, profit], t: how many there were
// d: day of the open books, u: who was there, z: work of the founder [today, in all]
// l: null, or shares { p: first price, v: price now, r: Coins of the buyers, s: shares sold, d: dividend in %, h: { who: [name, shares, cost] }, w: bad days, i: when it was listed, y: dividends of one share so far }
function coFill(c) {
  c.k = c.k || 0; c.v = c.v || 0; c.e = c.e || 0; c.h = c.h || 0; c.r = c.r || ECO.CO_RATE[0]; c.a = c.a || []; c.b = c.b || [0, 0]; c.g = c.g || []; c.t = c.t || 0; c.d = c.d || ecoDay(); c.u = c.u || []; c.z = c.z || [0, 0]; c.l = c.l || null; c.p = c.p || 0; c.f = c.f || null; c.x = c.x || null; c.y = c.y || 0; c.i = c.i || "";      // i: what the company writes about itself

  c.w.forEach(function (q) { q[2] = q[2] || 0; if (q[3] === undefined) q[3] = null; q[4] = q[4] || 0; q[5] = q[5] || 0; });
  return c;
}
function coAll() {
  if (CO) return CO;
  CO = [];
  String(dbGetP(null, "co_l") || "").split(",").forEach(function (id) { var q = id && dbGetJSON(null, "co:" + id, null), c, k; if (!q || !q.length) return; c = { id: Number(id), n: q[0], o: q[1], on: q[2], m: q[3], s: q[4], w: q[5] || [] }; for (k in q[6] || {}) c[k] = q[6][k]; CO.push(coFill(c)); });
  return CO;
}
function coSave(c) { dbSetP(null, "co:" + c.id, CO.indexOf(c) < 0 ? "" : JSON.stringify([c.n, c.o, c.on, c.m, c.s, c.w, { k: c.k, e: c.e, h: c.h, r: c.r, a: c.a, b: c.b, g: c.g, t: c.t, d: c.d, u: c.u, z: c.z, l: c.l, p: c.p, f: c.f, x: c.x, y: c.y, i: c.i, v: c.v }])); }
function coList() { dbSetP(null, "co_l", CO.map(function (c) { return c.id; }).join(",")); }
function coFind(id) { return coAll().filter(function (c) { return c.id === id; })[0] || null; }
function coOfWho(w) { if (/^@/.test(w)) return coFind(Number(w.slice(1))); return coAll().filter(function (c) { return c.o === w || c.w.some(function (q) { return q[0] === w; }); })[0] || null; }
function coOf(pid) { return coOfWho(snsWho(pid)); }
function coBoss(pid, c) { var w = snsWho(pid), u; return !!c && (c.o === w || !!(u = coUp(c)) && u.o === w); }      // the president, and the one of the parent company
function coMan(who, c) { return c.w.filter(function (q) { return q[0] === who; })[0] || null; }
function coRole(who, c) { var q; return c.o === who ? 2 : (q = coMan(who, c)) ? q[2] : -1; }
function coLead(pid, c) { return !!c && (coRole(snsWho(pid), c) > 0 || coBoss(pid, c)); }      // may take in people
function coRoleName(pid, r) { return tl(pid, CO_ROLE[r][0], CO_ROLE[r][1]); }
function coKind(c) { return CO_KINDS[c.k] || CO_KINDS[0]; }
function coTell(c, en, jp, not) { c.w.map(function (q) { return q[0]; }).concat([c.o || (coUp(c) || c).o]).forEach(function (w) { var p = snsOnline(w); if (p && p !== not) coSay(p, en, jp); }); }
function coSay(pid, en, jp, color) { pmsg(pid, "[" + tl(pid, "COMPANY", "会社") + "] " + tl(pid, en, jp), color || "#ffd860"); }
function coRank() { return coAll().slice().sort(function (a, b) { return coNet(b) - coNet(a); }); }
function coNet(c) { return c.m + (c.e * ECO.HIRE + coLands(c).reduce(function (n, p) { return n + twPrice(p); }, 0)) / 2 + coSubs(c).reduce(function (n, q) { return n + coNet(q) / 2; }, 0); }        // what the company owns: Coins, and the staff, the land and the subsidiaries for half

// ---- Founding, account, people --------------------------------------------------------------------------------------
function coNew(pid, name, kind, up) {                        // up: the parent company, it pays for its subsidiary
  var L = coAll(), id = 1, c;
  name = cleanText(name).slice(0, 12);
  if (!name || (up ? !coBoss(pid, up) || up.p || coSubs(up).length >= ECO.SUBS : coOf(pid))) return null;
  if (L.some(function (q) { return q.n === name; })) { coSay(pid, "This name is taken.", "その名前はもう使われています。", "#ff8080"); return null; }
  if (L.length >= ECO.CO_ALL) { coSay(pid, "There are too many companies.", "会社の数が上限です。", "#ff8080"); return null; }
  if (up) { if (up.m < ECO.SUB_COST) { coSay(pid, "The account needs " + pfmt(ECO.SUB_COST) + " Coins.", "会社のお金が " + pfmt(ECO.SUB_COST) + "コイン必要です。", "#ff8080"); return null; } up.m -= ECO.SUB_COST; up.b[1] += ECO.SUB_COST; coSave(up); }
  else if (ecoPenStop(pid) || !ecoPay(pid, ECO.CO_COST)) return null;
  ecoFundAdd(up ? ECO.SUB_COST : ECO.CO_COST); savePhoneData(pid); L.forEach(function (q) { id = Math.max(id, q.id + 1); });
  c = coFill({ id: id, n: name, o: up ? "" : snsWho(pid), on: up ? up.n : pname(pid), m: up ? 0 : ECO.CO_START, s: 0, w: [], k: kind || 0, p: up ? up.id : 0 }); L.push(c); coSave(c); coList(); pSound(pid, "big"); ecoDid(pid, "co");
  coSay(pid, "Founded: " + name + ". " + (up ? "" : "The town gives " + ECO.CO_START + " Coins to start with. ") + "Next: put Coins into the account, then hire staff.", "「" + name + "」を設立しました。" + (up ? "" : "町から設立祝い金 " + ECO.CO_START + "コインが会社に入りました。") + "次は「お金」で入金して、「従業員」を雇いましょう。", "#80ff90");
  ecoNews(ecoShort(c) + " was founded", "「" + ecoShort(c) + "」が設立された");
  return c;
}
function coMove(pid, c, n) {                                 // n > 0: into the account, n < 0: out of it (only the founder, and not when others own shares)
  if (!c) return false;
  var u = coUp(c);
  if (u && (u.o === snsWho(pid) || n < 0)) {                 // between parent and subsidiary, never into a wallet
    if (u.o !== snsWho(pid) || n < 0 && c.l) { coSay(pid, "Only the parent company takes Coins out.", "お金を引き出せるのは親会社だけです (上場中は配当のみ)。", "#ff8080"); return false; }
    n = n > 0 ? Math.min(n, u.m) : -Math.min(-n, c.m); if (!n) return false; u.m -= n; c.m += n; coSave(u); coSave(c); pSound(pid); return true;
  }
  if (n > 0) { if (ecoLoanStop(pid) || !ecoPay(pid, n, true)) return false; c.m += n; coTell(c, pname(pid) + " put in " + pfmt(n) + " Coins", pname(pid) + " さんが " + pfmt(n) + "コインを入金しました", pid); }
  else {
    if (!coBoss(pid, c)) return false;
    if (c.l) { coSay(pid, "A listed company belongs to all shareholders: Coins come out as dividends.", "上場した会社のお金は株主みんなのものです。引き出せませんが、配当で受け取れます。", "#ff8080"); return false; }
    n = -Math.min(-n, c.m); if (!n) return false;
    c.m += n; PD(pid).coins -= n; coTell(c, pname(pid) + " took out " + pfmt(-n) + " Coins", pname(pid) + " さんが " + pfmt(-n) + "コインを引き出しました", pid);
  }
  coSave(c); savePhoneData(pid); pSound(pid);
  return true;
}
function coFull(pid, c) { if (c.w.length + 1 < ECO.CO_MEN) return false; coSay(pid, "At most " + ECO.CO_MEN + " people.", "会社は最大 " + ECO.CO_MEN + " 人までです。", "#ff8080"); return true; }
function coInvite(pid, c, to) {
  if (!coLead(pid, c) || onlineIds().indexOf(to) < 0 || coOf(to) || coFull(pid, c)) return false;
  CO_INV[to] = c.id; coSay(pid, "Invited: " + pname(to), pname(to) + " さんを招待しました。", "#80ff90"); pSound(to);
  coSay(to, pname(pid) + " invites you to the company " + c.n + ". Join: /company", pname(pid) + " さんから会社「" + c.n + "」に招待されました。参加するには /company", "#80ff90");
  return true;
}
function coAdd(who, name, c) {
  coAll().forEach(function (q) { var n = q.a.length; q.a = q.a.filter(function (x) { return x[0] !== who; }); if (q.a.length !== n) coSave(q); });
  c.w.push([who, name, 0, null, 0, 0]); coSave(c); coTell(c, name + " is in the company now", name + " さんが入社しました");
  var p = snsOnline(who); if (p) { delete CO_INV[p]; ecoDid(p, "co"); pSound(p, "big"); }
}
function coJoin(pid) {
  var c = coFind(CO_INV[pid]);
  delete CO_INV[pid];
  if (!c || coOf(pid) || c.w.length + 1 >= ECO.CO_MEN) return false;
  coAdd(snsWho(pid), pname(pid), c);
  return true;
}
function coApply(pid, c) {                                   // answers a hiring notice
  var w = snsWho(pid), p;
  if (!c || !c.h || coOf(pid)) return false;
  if (c.a.some(function (q) { return q[0] === w; })) { coSay(pid, "You have applied already. Wait for the answer.", "応募済みです。返事を待ちましょう。"); return false; }
  if (c.a.length >= 5 || c.w.length + 1 >= ECO.CO_MEN) { coSay(pid, "They have no room right now.", "今は空きがありません。", "#ff8080"); return false; }
  c.a.push([w, pname(pid)]); coSave(c); coSay(pid, "Applied at " + c.n + ".", "「" + c.n + "」に応募しました。採用されるとお知らせが届きます。", "#80ff90");
  c.w.filter(function (q) { return q[2] > 0; }).map(function (q) { return q[0]; }).concat([c.o]).forEach(function (x) { if ((p = snsOnline(x))) { coSay(p, pname(pid) + " would like to work for you: /company > PEOPLE", pname(pid) + " さんから応募がありました。会社 > 採用 で返事をしましょう。", "#80ff90"); pSound(p); } });
  return true;
}
function coAnswer(pid, c, i, yes) {
  var q = c && c.a[i], p;
  if (!q || !coLead(pid, c) || yes && coFull(pid, c)) return false;
  c.a.splice(i, 1); p = snsOnline(q[0]);
  if (yes && coOfWho(q[0])) { coSave(c); coSay(pid, q[1] + " works for another company now.", q[1] + " さんはもう別の会社に入っています。"); return false; }
  if (yes) coAdd(q[0], q[1], c); else coSave(c);
  if (p) coSay(p, yes ? "You work for " + c.n + " now! See /company" : c.n + " said no this time.", yes ? "「" + c.n + "」に採用されました！ /company で仕事を確認しましょう。" : "「" + c.n + "」は今回は見送りでした。", yes ? "#80ff90" : "#ffd860");
  return true;
}
// How people are paid. c.v: the way of the company (0 - 3), c.s: how much; q[6], q[3]: own way and amount of one person (null: as the company)
// The Coins always come out of the account; when it is empty nothing is paid. Name, name, unit, unit, first amount, most, explanation
var CO_WAGE = [["By the day", "日給", " a day", " / 日", 100, 100000, "Once on every day they play", "遊んだ日に1回、銀行に入る"],
  ["By the hour", "時給", " an hour", " / 時間", 60, 20000, "Every 10 minutes they play", "遊んでいる間、10分ごとに入る"],
  ["By the work", "歩合給", "% of the work", "% (納品額の)", 10, 100, "Out of the company's part of it", "納品のたびに、会社の取り分から出る"],
  ["Part of the profit", "利益分配", "% of the profit", "% (利益の)", 10, 100, "With the statement, if there is one", "決算が黒字の日に、利益から分ける"]];
var CO_CLOCK = {};                                           // player: [paid until, seen last]
function coWay(c, q) { return q && q[6] !== null && q[6] !== undefined ? q[6] : c.v; }
function coWage(c, q) { return q && q[3] !== null ? q[3] : Math.min(CO_WAGE[coWay(c, q)][5], Math.round(c.s * (q && q[2] ? 1.5 : 1))); }      // a manager gets 1.5 times the base wage
function coWageText(pid, c, q) { var w = CO_WAGE[coWay(c, q)]; return pfmt(coWage(c, q)) + tl(pid, w[2], w[3]); }
function coWageSet(pid, c, q, way, n) {                      // q: one person, or nothing: all. way null: as the company again
  if (!coBoss(pid, c)) return false;
  if (n !== null) n = Math.max(0, Math.min(CO_WAGE[way][5], Math.floor(n) || 0));
  if (q) { q[6] = way; q[3] = n; } else { c.v = way; c.s = n; c.w.forEach(function (p) { if (p[6] === null || p[6] === undefined) p[3] = null; }); }
  coSave(c); ECO_VER++;
  c.w.forEach(function (p) { var o = snsOnline(p[0]); if (o && (!q || q === p)) coSay(o, "Your wage now: " + coWageText(o, c, p), "給料が変わりました: " + tl(o, CO_WAGE[coWay(c, p)][0], CO_WAGE[coWay(c, p)][1]) + " " + coWageText(o, c, p)); });
  return true;
}
function coPay(pid, c, n) {                                  // into the bank, as much as the company has
  n = Math.floor(Math.min(n, c.m)); if (!(n > 0)) return 0;
  c.m -= n; c.b[1] += n; coSave(c); PD(pid).bank += n; statAdd(pid, "earned", n); savePhoneData(pid);
  coSay(pid, "Your salary from " + c.n + ": +" + pfmt(n) + " Coins (bank)", "「" + c.n + "」からの給料: +" + pfmt(n) + "コイン (銀行に入金)", "#80ff90"); return n;
}
function coRoleSet(pid, c, q) {
  if (!coBoss(pid, c) || !q) return false;
  q[2] = q[2] ? 0 : 1; coSave(c); coTell(c, q[1] + ": " + CO_ROLE[q[2]][0], q[1] + " さんは" + CO_ROLE[q[2]][1] + "になりました");
  return true;
}
function coBonus(pid, c, q, n) {
  var p;
  if (!coBoss(pid, c) || !q) return false;
  if (c.m < n) { coSay(pid, "Not enough Coins in the account.", "共同口座のコインが足りません。", "#ff8080"); return false; }
  if (ecoLoanStop(pid)) return false;
  c.m -= n; c.b[1] += n; coSave(c); ecoBoxAdd(q[0], n); p = snsOnline(q[0]); coSay(pid, "Bonus for " + q[1] + ": " + pfmt(n), q[1] + " さんにボーナス " + pfmt(n) + "コインを渡しました。", "#80ff90");
  if (p) { coSay(p, "A bonus of " + pfmt(n) + " Coins! It is in your box: /box", "ボーナス " + pfmt(n) + "コインが届きました！ 受取ボックスにあります (/box)", "#80ff90"); pSound(p, "big"); }
  return true;
}
function coOut(who, c) {                                     // leaves, or is sent away
  var q = coMan(who, c);
  if (!q) return false;
  coTell(c, q[1] + " left the company", q[1] + " さんが退社しました"); c.w.splice(c.w.indexOf(q), 1); coSave(c); coLands(c).forEach(function (p) { ecoShopBack(p, who); });
  return true;
}
function coEnd(pid, c) {                                     // the Coins go to the founder, or to all who own shares
  if (!coBoss(pid, c)) return false;
  var u = coUp(c);
  if (u && u.o !== snsWho(pid)) { c.o = ""; c.on = u.n; coSave(c); return true; }      // the president of a subsidiary only leaves
  coSubs(c).forEach(function (q) { if (q.o) { q.p = 0; coSave(q); } else coEnd(pid, q); });
  coTell(c, "The company " + c.n + " is closed", "会社「" + c.n + "」は解散しました"); ecoNews(ecoShort(c) + " was closed", "「" + ecoShort(c) + "」が解散した");
  if (c.l) { coLands(c).forEach(function (p) { c.m += Math.floor(twPrice(p) * TOWN.BACK); rentEnd(p); ecoLandBack(p); }); coUnlist(c); }      // the shareholders get their part of the land
  coLandTo(c, u ? "@" + u.id : snsWho(pid), u ? u.n : pname(pid));
  CO.splice(CO.indexOf(c), 1); coSave(c); coList(); if (u) { u.m += c.m; coSave(u); } else PD(pid).coins += c.m; c.m = 0; savePhoneData(pid);
  return true;
}
function ecoSalary(pid) {                                    // once a day, when somebody of the company plays
  var L = ecoL(pid), c = coOf(pid), now = Date.now(), T = CO_CLOCK[pid], q, n, w;
  if (!c) return;
  if (coHere(c, pid)) coSave(c);
  if (!(q = coMan(snsWho(pid), c))) return;
  n = coWage(c, q); w = coWay(c, q);
  if (w === 1) {                                             // the clock stands still while the player is away
    if (!T || now - T[1] > 60000) T = CO_CLOCK[pid] = [now, now];
    T[1] = now; if (now - T[0] >= 600000) { T[0] = now; if (coPay(pid, c, n / 6)) pSound(pid); }
  } else delete CO_CLOCK[pid];
  if (w || L.s === ecoDay() || !n || c.m < n) return;        // later, when there are Coins again
  L.s = ecoDay(); ecoLSave(pid); coPay(pid, c, n); pSound(pid);
}

// ---- Work: goods for the company ---------------------------------------------------------------------------------------
function coGoods(c) { var k = coKind(c); return PHONE_CONFIG.CASH_ITEMS.filter(function (it) { return !k.it || k.it.indexOf(it[0]) >= 0; }); }
function coDone(pid, c) { var w = snsWho(pid), q = coMan(w, c); return q ? q[4] : c.z[0]; }      // work of today, in Coins
function coPoints(pid, c, n) { var q = coMan(snsWho(pid), c); if (q) { q[4] += n; q[5] += n; } else { c.z[0] += n; c.z[1] += n; } }
function coWorth(pid, c, it, n) {                            // [part of the worker, part of the company]
  var all = ecoSum(it, n, pid), x = coKind(c).x, more = Math.max(0, Math.min(Math.floor(all * x), ECO.CO_DAY - Math.floor(coDone(pid, c) * x))), me = Math.floor(all * c.r / 100);
  return [me, all - me + more];
}
function coWork(pid, c, it, most) {
  var n, q, w;
  if (!c || !it || coRole(snsWho(pid), c) < 0) return 0;
  if (!(cashHave(pid, it[0]) > 0)) { coSay(pid, "You have no " + it[0] + ".", it[2] + " を持っていません。", "#ff8080"); return 0; }
  if (ecoOdd(pid, it[0])) return 0;
  n = cashTake(pid, it[0], most); if (!n) return 0;
  q = coWorth(pid, c, it, n); ecoSoldAdd(it, n); coPoints(pid, c, q[0] + q[1]); c.m += q[1]; c.b[0] += q[1]; coHere(c, pid); coSave(c);
  PD(pid).coins += q[0]; statAdd(pid, "earned", q[0]); ecoCredit(pid, q[0]); savePhoneData(pid); ecoDid(pid, "sell"); pSound(pid, "big");
  if ((w = coMan(snsWho(pid), c)) && coWay(c, w) === 2) coPay(pid, c, Math.min(q[1], (q[0] + q[1]) * coWage(c, w) / 100));
  if (ecoL(pid).w !== ecoDay()) { ecoL(pid).w = ecoDay(); ecoLSave(pid); PD(pid).coins += ECO.PERK_DAY; statAdd(pid, "earned", ECO.PERK_DAY); savePhoneData(pid); coSay(pid, "Work bonus of today: +" + ECO.PERK_DAY + " Coins", "今日の出勤手当: +" + ECO.PERK_DAY + "コイン", "#80ff90"); }
  coSay(pid, "Work done: " + it[0] + " x" + n + ". You +" + pfmt(q[0]) + ", company +" + pfmt(q[1]), "納品しました: " + it[2] + " x" + n + "。自分 +" + pfmt(q[0]) + "、会社 +" + pfmt(q[1]), "#80ff90");
  return n;
}
function coTown(pid, pay) {                                  // transport: a request of the town was done by somebody of the company
  var c = coOf(pid), n = Math.floor(pay * 0.3);
  if (!c || coKind(c).id !== "move" || !n) return;
  c.m += n; c.b[0] += n; coPoints(pid, c, pay); coHere(c, pid); coSave(c); coSay(pid, "The company got +" + pfmt(n) + " for this request.", "この依頼で会社に +" + pfmt(n) + "コイン入りました。", "#80ff90");
}

// ---- Staff --------------------------------------------------------------------------------------------------------------
function coStaffMost(c) { return ECO.STAFF + ECO.STAFF_MAN * (c.w.length + 1) + (c.l ? ECO.STAFF_LIST : 0); }
function coTeam(c) { return Math.min(1.2, 0.8 + 0.1 * c.u.length); }      // more people of the company there: the staff works better
function coMake(c, e, day) { return ECO.MAKE * mac().sell * stockFact(coKind(c), e)[0] * coTeam(c) * ecoMood() * (0.9 + (c.id * 37 + day * 53) % 21 / 100); }      // one worker brings in so much in a day
function coHire(pid, c, n) {
  if (!coBoss(pid, c)) return false;
  if (n < 0) { if (!c.e) return false; c.e--; coSave(c); return true; }
  if (c.e >= coStaffMost(c)) { coSay(pid, "At most " + coStaffMost(c) + " now. More people in the company or shares on the market: more staff.", "今雇えるのは " + coStaffMost(c) + " 人までです。社員が増えるか上場すると、もっと雇えます。", "#ff8080"); return false; }
  if (c.m < ECO.HIRE) { coSay(pid, "The account needs " + pfmt(ECO.HIRE) + " Coins.", "共同口座に " + pfmt(ECO.HIRE) + "コイン必要です。先に入金してください。", "#ff8080"); return false; }
  c.m -= ECO.HIRE; c.b[1] += ECO.HIRE; ecoFundAdd(ECO.HIRE); c.e++; coSave(c); pSound(pid);
  return true;
}

// ---- Books: once for each day on which somebody of the company was there ------------------------------------------------------
function coHere(c, pid) { var w = snsWho(pid); if (c.u.indexOf(w) >= 0) return false; c.u.push(w); return true; }
function coSettle(c, day) {
  var wage = c.e * ECO.WAGE, make = Math.round(c.e * coMake(c, ecoEventOn(day), day)), n, inn, out, tax, net, L = c.l, all = 0, k, h, d, low = 0, parts = 0;
  if (c.m + make < wage) { low = 2; n = Math.min(c.e, Math.ceil((wage - c.m - make) / ECO.WAGE)); c.e -= n; wage = Math.max(0, c.m + make); coTell(c, "No Coins for the wages: " + n + " of the staff left", "給料が払えず、従業員が " + n + " 人やめました"); }
  inn = c.b[0] + make; out = c.b[1] + wage; tax = Math.max(0, Math.round((inn - out) * ECO.CO_TAX)); c.m += make - wage; tax = Math.min(tax, Math.max(0, c.m)); c.m -= tax; ecoFundAdd(tax); net = inn - out - tax;
  c.w.forEach(function (q) {                                 // who gets a part of the profit: together never more than the profit
    if (coWay(c, q) !== 3 || net <= 0) return;
    n = Math.min(c.m, net - parts, Math.floor(net * coWage(c, q) / 100)); if (!(n > 0)) return;
    parts += n; c.m -= n; ecoBoxAdd(q[0], n); k = snsOnline(q[0]); if (k) coSay(k, "Your part of the profit of " + c.n + ": +" + pfmt(n) + " Coins (/box)", "「" + c.n + "」の利益分配: +" + pfmt(n) + "コイン (受取ボックス /box)", "#80ff90");
  });
  out += parts; net -= parts;
  if (L && net > 0) {                                        // a part of the profit supports the price, a part goes to all who own shares
    n = Math.min(c.m, Math.floor(net * ECO.BACK)); L.r += n; c.m -= n; d = Math.min(c.m, Math.floor(net * L.d / 100));
    if (d > 0) {
      L.y = (L.y || 0) + d / ECO.SHARES;                     // for those who bought on another server
      n = Math.floor(d * ECO.FOUNDER / ECO.SHARES); if (n) { all += n; if (coUp(c)) coGive(c, n); else { ecoBoxAdd(c.o, n); coPaid(c, c.o, n); } }
      for (k in L.h) { h = Math.floor(d * L.h[k][1] / ECO.SHARES); if (h) { ecoBoxAdd(k, h); all += h; coPaid(c, k, h); } }
      c.m -= all + Math.floor(d * (ECO.SHARES - ECO.FOUNDER - ECO.FLOAT) / ECO.SHARES);
    }
  }
  if (coUp(c) && net > 0 && (n = Math.min(c.m, Math.floor(net * ECO.SUB_PART)))) { c.m -= n; coGive(c, n); }      // for the parent company
  c.g.push([day, inn, out, tax, net]); if (c.g.length > 7) c.g.shift(); c.t++; c.b = [0, 0]; c.u = []; c.z[0] = 0; c.w.forEach(function (q) { q[4] = 0; });
  coTell(c, "Statement: income " + pfmt(inn) + " - costs " + pfmt(out) + " - tax " + pfmt(tax) + " = profit " + (net < 0 ? "-" : "") + pfmt(Math.abs(net)), "決算: 収入 " + pfmt(inn) + " - 費用 " + pfmt(out) + " - 税 " + pfmt(tax) + " = 利益 " + (net < 0 ? "-" : "") + pfmt(Math.abs(net)));
  if (L) {
    ecoNews(ecoShort(c) + (net < 0 ? ": loss " : ": profit ") + pfmt(Math.abs(net)), "「" + ecoShort(c) + "」の決算: " + (net < 0 ? "赤字 " : "黒字 ") + pfmt(Math.abs(net)));
    L.w = coNet(c) < ECO.IPO_NET * 0.15 ? (L.w || 0) + 1 : 0;
    if (L.w >= 3) { coTell(c, "The company has too little left and leaves the stock market", "会社の資産が少なすぎるため、上場廃止になりました"); ecoNews(ecoShort(c) + " left the stock market", "「" + ecoShort(c) + "」が上場廃止になった"); coUnlist(c); }
  }
  c.y = net < 0 || low ? c.y + (low || 1) : 0;
  if (coDanger(c)) { coBroke(c); return; }
  if (c.y > 1 && c.m < ECO.BROKE_SAFE) coTell(c, "DANGER: one more loss and the company is bankrupt. Put Coins into the account!", "危険: 次も赤字だと倒産します。会社のお金を増やしましょう！");
  coSave(c);
}
function coPaid(c, who, n) { var p = snsOnline(who); if (p) { coSay(p, "Dividend of " + c.n + ": +" + pfmt(n) + " Coins (/box)", "「" + c.n + "」の配当: +" + pfmt(n) + "コイン (受取ボックス /box)", "#80ff90"); pSound(p); } }
function coTick() {                                       // every 20 seconds, and when a new day starts
  var d = ecoDay(), on = coAll().filter(function (c) { return c.u.length; }).map(function (c) { return c.id; });
  coAll().slice().forEach(function (c) {
    if (CO.indexOf(c) >= 0 && c.d !== d) { if (c.u.length || on.indexOf(c.p) >= 0) coSettle(c, c.d); c.d = d; coSave(c); }
  });
}

// ---- Shares --------------------------------------------------------------------------------------------------------------------
function coAvg(c) { var L = c.g.slice(-5), n = 0; L.forEach(function (q) { n += q[4]; }); return L.length ? n / L.length : 0; }      // profit of a day
function coValue(c) { return Math.max(1, (coNet(c) + 8 * Math.max(0, coAvg(c))) / ECO.SHARES * (1 + (stockFact(coKind(c))[0] - 1) * 0.6)); }      // what one share is worth: 1/100 of what the company owns, and 8 days of profit
function coIpoList(c) {                                      // [done, English, Japanese] ... what is needed
  var p = 0; c.g.slice(-3).forEach(function (q) { p += q[4]; });
  return [[c.t >= ECO.IPO_DAYS, "Statements: " + c.t + " / " + ECO.IPO_DAYS + " days", "決算: " + c.t + " / " + ECO.IPO_DAYS + " 日分"], [coNet(c) >= ECO.IPO_NET, "Owns " + pfmt(coNet(c)) + " / " + pfmt(ECO.IPO_NET), "会社の資産: " + pfmt(coNet(c)) + " / " + pfmt(ECO.IPO_NET)],
    [c.t > 0 && p > 0, "Profit in the last 3 days: " + (p < 0 ? "-" : "") + pfmt(Math.abs(p)), "最近3日の利益: " + (p < 0 ? "-" : "") + pfmt(Math.abs(p))], [c.m >= ECO.IPO_FEE, "Fee: " + pfmt(ECO.IPO_FEE) + " Coins", "上場の手数料: " + pfmt(ECO.IPO_FEE) + "コイン"]];
}
function coIpo(pid, c) {
  if (!coBoss(pid, c) || c.l || !coIpoList(c).every(function (q) { return q[0]; })) return false;
  c.m -= ECO.IPO_FEE; ecoFundAdd(ECO.IPO_FEE); c.b[1] += ECO.IPO_FEE;
  var p = Math.max(1, Math.round(coValue(c))), n;
  c.l = { p: p, v: p, r: 0, s: 0, d: ECO.CO_DIV[1], h: {}, w: 0 }; c.l.v = p / coWob(c); xmReport(c); n = p * (ECO.SHARES - ECO.FOUNDER - ECO.FLOAT); c.m += n; c.b[0] += n; coSave(c); coPrice(c, true); xmSave(); STOCK_STATE.version++; pSound(pid, "big");
  coTell(c, "The investors of the town paid " + pfmt(n) + " Coins for 20 shares", "町の投資家が20株を " + pfmt(n) + "コインで買い、会社のお金が増えました");
  ecoNews(ecoShort(c) + " is on the market: " + pfmt(p), "「" + ecoShort(c) + "」が上場した: 1株 " + pfmt(p));
  onlineIds().forEach(function (x) { coSay(x, c.n + " is on the stock market now! First price: " + pfmt(p) + " Coins. " + ECO.FLOAT + " shares are for sale (app Market).", "「" + c.n + "」が上場しました！ 1株 " + pfmt(p) + "コイン、" + ECO.FLOAT + "株が売り出し中です (マーケットのアプリ)。", "#80ff90"); });
  return true;
}
function coUnlist(c) {                                       // every share is paid out: 1/100 of the account
  var one = Math.floor(c.m / ECO.SHARES), k, p, n;
  for (k in c.l.h) { n = one * c.l.h[k][1]; c.m -= n; if (n) ecoBoxAdd(k, n); p = snsOnline(k); if (p) coSay(p, "Your shares of " + c.n + " were paid out: " + pfmt(n) + " Coins (/box)", "「" + c.n + "」の株は 1株 " + pfmt(one) + "コインで払い戻されました: " + pfmt(n) + "コイン (/box)"); }
  n = one * (ECO.SHARES - ECO.FOUNDER - ECO.FLOAT); c.m -= n; ecoFundAdd(n + c.l.r); xmReport(c, one); c.l = null; delete STOCK_STATE.prices["C" + c.id]; STOCK_STATE.version++;
}
function coPrice(c, first) {                                 // the price as a whole number, for the list of the market
  var id = "C" + c.id, p = Math.max(1, Math.round(c.l.v * coWob(c))), h = STOCK_STATE.hist[id];
  STOCK_STATE.prices[id] = p; if (first || !h) { STOCK_STATE.hist[id] = [p]; STOCK_PAST[id] = [p]; }
  return p;
}
function coStockTick() {                                     // slowly toward what the share is worth, a little up and down
  coAll().forEach(function (c) {
    if (!c.l) return;
    var l = c.l; coPrice(c);
    l.v = Math.max(1, Math.round((l.v + (coValue(c) - l.v) * 0.05) * 100) / 100);
    stockPut("C" + c.id, coPrice(c)); if (STOCK_STATE.version % 10 === 0) coSave(c);
  });
}
function coStocks() {                                        // for the list of stocks (04_estock.js)
  return coAll().filter(function (c) { return c.l; }).map(function (c) { var id = "C" + c.id; if (!STOCK_STATE.prices[id]) coPrice(c); return { id: id, name: c.n, jp: c.n, word: c.n, color: coKind(c).color, base: c.l.p, vol: 0.02, co: c, ev: coKind(c).ev, it: coKind(c).it }; });
}
function coDeal(pid, c, q, v) {                              // q > 0: buys, < 0: sells, v: Coins. -> null, or why not [false, English, Japanese]
  var l = c.l, who = snsWho(pid), h = l.h[who];
  if (q > 0) {
    if (coRole(who, c) >= 0 || coBoss(pid, c)) return [false, "People of the company can not buy its shares (insider trading).", "自分の会社の株は買えません (インサイダー取引の禁止)。"];
    if ((h ? h[1] : 0) + q > ECO.EACH) return [false, "At most " + ECO.EACH + " shares of a company for each player.", "会社の株は1人 " + ECO.EACH + " 株までです。"];
    if (l.s + q > ECO.FLOAT) return [false, l.s >= ECO.FLOAT ? "Sold out: wait until somebody sells." : "Only " + (ECO.FLOAT - l.s) + " shares are left.", l.s >= ECO.FLOAT ? "売り切れです。だれかが売るのを待ちましょう。" : "残りは " + (ECO.FLOAT - l.s) + " 株です。"];
    return null;
  }
  return v > l.r + Math.floor(Math.max(0, c.m) / 2) ? [false, "No buyers for so many right now. Try fewer.", "今はその数の買い手がいません。少ない数で試してください。"] : null;
}
function coDealDo(pid, c, q, v) {                            // after coDeal: the shares change hands, the price moves a little
  var l = c.l, who = snsWho(pid), h = l.h[who] || (l.h[who] = [pname(pid), 0, 0]), n = Math.abs(q);
  l.v = Math.round(l.v * Math.pow(ECO.DEPTH / (ECO.DEPTH - q), 2) * 100) / 100; l.s += q;
  if (q > 0) { h[1] += n; h[2] += v; c.m += Math.floor(v / 2); l.r += Math.ceil(v / 2); }      // one half is new money for the company
  else { h[2] = Math.round(h[2] * (1 - n / h[1])); h[1] -= n; n = Math.min(l.r, v); l.r -= n; c.m -= v - n; if (h[1] <= 0) delete l.h[who]; }
  coPrice(c); STOCK_STATE.version++; coSave(c);
}
