// ============================================================================
// 10_econ_b2b.js  -  Factories of companies, and contracts between players (deliver again and again for a fixed price)
// ----------------------------------------------------------------------------
// Factory: c.x = { l: level = lines, m: { material: n }, j: [[recipe, time when it is ready]], g: { goods: n }, p: number of the price }
//   The company buys the materials from its people (faGive), makes goods (FA) and sells them to everybody: wholesale (faBuy), or with a contract
// Contract: { i, s: who sells, sn, b: who buys, bn, c: company that pays (0: the buyer), t: item, q: how many, p: Coins for all, by: who wrote it, ok, a: delivers by itself, n: how often, l: time of the last one }
//   Once in ECO.CT_MS. Goods for a company with a factory go into it when they are materials, others into the box of the buyer
// Saved for the world: "eco_ct"
// ============================================================================
var FA = [      // [goods, how many, price of one, minutes, materials, Japanese]
  ["Bread", 16, 20, 2, { Wheat: 48 }, "パン"], ["Torch", 32, 8, 2, { Coal: 8, "Maple Log": 8 }, "たいまつ"], ["Bookshelf", 4, 60, 3, { "Maple Log": 32 }, "本棚"],
  ["Iron Sword", 1, 450, 3, { "Iron Bar": 12, Coal: 8 }, "鉄の剣"], ["Iron Pickaxe", 1, 550, 3, { "Iron Bar": 14, "Maple Log": 4 }, "鉄のツルハシ"], ["Diamond Sword", 1, 1300, 5, { Diamond: 4, "Gold Bar": 4 }, "ダイヤの剣"],
  ["Diamond Pickaxe", 1, 1400, 5, { Diamond: 4, "Iron Bar": 12 }, "ダイヤのツルハシ"], ["Diamond Boots", 1, 1500, 5, { Diamond: 5, "Copper Bar": 8 }, "ダイヤのブーツ"], ["Diamond Chestplate", 1, 3000, 8, { Diamond: 10, "Gold Bar": 10 }, "ダイヤのプレート"]
], FA_RATE = [1, 1.25, 1.5, 2];
function faOf(n) { return FA.filter(function (f) { return f[0] === n; })[0] || null; }
function faName(pid, n) { var f = faOf(n); return f ? tl(pid, n, f[5]) : ecoAskName(pid, n); }
function faHas(c) { return c.x || (c.x = { l: 0, m: {}, j: [], g: {}, p: 1 }); }
function faPrice(c, n) { return Math.ceil(faOf(n)[2] * FA_RATE[c.x.p]); }
function faWorth(c) { var n = 0, k, x = c.x; if (!x) return 0; for (k in x.m) n += ecoItem(k)[1] * x.m[k]; for (k in x.g) n += faOf(k)[2] * x.g[k]; return n + ECO.FACT[0] * x.l; }
function faUp(pid, c) {
  var l = faHas(c).l, n = ECO.FACT[l];
  if (!n) return false;
  if (!acTake("", c, n)) return ecoNo(pid, "The account needs " + pfmt(n) + " Coins.", "会社のお金が " + pfmt(n) + "コイン必要です。");
  c.x.l++; coSave(c); ecoFundAdd(n); ECO_VER++; pSound(pid, "big"); coTell(c, "FACTORY: level " + c.x.l, "工場がレベル " + c.x.l + " になりました"); return true;
}
function faGive(pid, c) {                                    // everything that the factory can use, paid out of the account
  var sum = 0, K = {}; FA.forEach(function (f) { for (var k in f[4]) K[k] = 1; });
  if (!c || !c.x || !c.x.l) return 0;
  Object.keys(K).forEach(function (k) {
    var it = ecoItem(k), n = Math.min(cashHave(pid, k) || 0, ECO.FA_MOST - (c.x.m[k] || 0)), pay;
    while (n > 0 && ecoSum(it, n, pid) > c.m) n = Math.floor(n * 0.8);
    if (!(n > 0) || ecoOdd(pid, k) || !(n = cashTake(pid, k, n))) return;
    pay = Math.min(c.m, ecoSum(it, n, pid)); ecoSoldAdd(it, n); acTake("", c, pay); c.x.m[k] = (c.x.m[k] || 0) + n; coPoints(pid, c, pay); sum += pay;
  });
  if (!sum) { ecoNo(pid, "No materials with you, or the account is empty.", "渡せる材料がないか、会社のお金が足りません。"); return 0; }
  PD(pid).coins += sum; statAdd(pid, "earned", sum); savePhoneData(pid); coHere(c, pid); coSave(c); ECO_VER++; pSound(pid, "big");
  ecoSay(pid, "The factory bought your materials: +" + pfmt(sum), "工場が材料を買い取りました: +" + pfmt(sum) + "コイン", "#80ff90"); return sum;
}
function faCan(c, i) { for (var k in FA[i][4]) if (!((c.x.m[k] || 0) >= FA[i][4][k])) return false; return true; }
function faMake(pid, c, i) {
  var x = c.x, k;
  if (!x || !x.l || !FA[i]) return false;
  if (x.j.length >= x.l) return ecoNo(pid, "All lines are busy.", "製造ラインがすべて使用中です。");
  if (!faCan(c, i)) return ecoNo(pid, "Materials are missing.", "材料が足りません。");
  for (k in FA[i][4]) if (!(x.m[k] -= FA[i][4][k])) delete x.m[k];
  x.j.push([i, Date.now() + Math.round(FA[i][3] * 60000 * Math.max(0.5, 1 - c.e * 0.05))]); coHere(c, pid); coSave(c); ECO_VER++; pSound(pid); return true;      // staff makes it faster
}
function faTick(now) {
  coAll().forEach(function (c) {
    if (!c.x) return;
    var J = c.x.j.filter(function (j) { return j[1] <= now; });
    if (!J.length) return;
    J.forEach(function (j) { var f = FA[j[0]]; c.x.g[f[0]] = (c.x.g[f[0]] || 0) + f[1]; coTell(c, "FACTORY: " + f[0] + " x" + f[1] + " is ready", "工場: " + f[5] + " x" + f[1] + " が完成しました"); });
    c.x.j = c.x.j.filter(function (j) { return j[1] > now; }); coSave(c); ECO_VER++;
  });
}
function faGoods() { var L = []; coAll().forEach(function (c) { for (var k in c.x && c.x.g) L.push([c, k, c.x.g[k]]); }); return L; }
function faOut(c, k, n) { if (!(c.x.g[k] -= n)) delete c.x.g[k]; }
function faBuy(pid, c, k) {                                  // wholesale: so many as one round of the line makes
  var n = c && c.x && c.x.g[k] ? Math.min(c.x.g[k], faOf(k)[1]) : 0, p;
  if (!n || !ecoPay(pid, p = n * faPrice(c, k))) return false;
  faOut(c, k, n); acGive("", c, p); savePhoneData(pid); ecoBoxAdd(snsWho(pid), 0, k, n); ECO_VER++; pSound(pid, "big");
  ecoSay(pid, faName(pid, k) + " x" + n + " is in your box (/box). Sell it in your shop!", faName(pid, k) + " x" + n + " を仕入れました。受取ボックス (/box) から出して、自分のお店で売れます。", "#80ff90");
  coTell(c, pname(pid) + " bought " + k + " x" + n + ": +" + pfmt(p), pname(pid) + " さんが " + faOf(k)[5] + " x" + n + " を購入: +" + pfmt(p) + "コイン", pid); return true;
}

// ---- Contracts ----------------------------------------------------------------------------------------------------------
var CTS = null;
function ctAll() { return CTS || (CTS = dbGetJSON(null, "eco_ct", null) || []); }
function ctSave() { ECO_VER++; dbSetP(null, "eco_ct", JSON.stringify(CTS)); }
function ctMine(pid) { var w = snsWho(pid); return ctAll().filter(function (q) { return q.s === w || q.b === w; }); }
function ctFind(pid, i) { return ctMine(pid).filter(function (q) { return q.i === i; })[0] || null; }
function ctNew(pid, to, sell, t, q, p) {
  var w = snsWho(pid), o = snsWho(to), c = { i: 1, t: t, q: Math.floor(q), p: Math.floor(p), by: w, c: 0, ok: 0, a: 0, n: 0, l: 0 };
  if (!t || onlineIds().indexOf(to) < 0 || o === w || !(c.q >= 1 && c.q <= ECO.REQ_MOST && c.p >= 1 && c.p <= VM.PRICE_MOST)) return null;
  if (ctMine(pid).length >= ECO.CTS || ctMine(to).length >= ECO.CTS) { ecoNo(pid, "At most " + ECO.CTS + " contracts for each player.", "契約は1人 " + ECO.CTS + " 件までです。"); return null; }
  c.s = sell ? w : o; c.b = sell ? o : w; c.sn = pname(sell ? pid : to); c.bn = pname(sell ? to : pid);
  ctAll().forEach(function (x) { c.i = Math.max(c.i, x.i + 1); }); CTS.push(c); ctSave(); pSound(pid);
  ecoSay(pid, "Offer sent to " + pname(to), pname(to) + " さんに契約を申し込みました。", "#80ff90");
  ecoSay(to, pname(pid) + " offers you a contract: " + t + " x" + c.q + " for " + pfmt(c.p) + " (/contract)", pname(pid) + " さんから納品契約の申し込み: " + faName(to, t) + " x" + c.q + "、1回 " + pfmt(c.p) + "コイン (/contract)", "#ffb040"); phoneNotify(to, "eco", tl(to, "CONTRACT", "契約の申し込み"), pname(pid)); return c;
}
function ctYes(pid, q) { if (!q || q.ok || q.by === snsWho(pid)) return false; q.ok = 1; ctSave(); pSound(pid, "big"); [q.s, q.b].forEach(function (w) { ecoTell(w, "The contract is valid: " + q.t + " x" + q.q, "契約が成立しました: " + q.t + " x" + q.q, "#80ff90"); }); return true; }
function ctStop(q) { CTS.splice(CTS.indexOf(q), 1); ctSave(); [q.s, q.b].forEach(function (w) { ecoTell(w, "The contract has ended: " + q.t, "契約が終わりました: " + q.t); }); }
function ctPayer(q) { var c = q.c && coFind(q.c); return c && c.o === q.b ? c : null; }
function ctWait(q) { return Math.max(0, Math.ceil((q.l + ECO.CT_MS - Date.now()) / 60000)); }
function ctDeliver(q, quiet) {                               // out of the bag of the seller, or out of the factory of their company
  var p = snsOnline(q.s), c = coOfWho(q.s), own = c && c.o === q.s && c.x && c.x.g[q.t] >= q.q ? c : null, pay = ctPayer(q), b = snsOnline(q.b), d, n, no = function (en, jp) { return quiet || !p ? false : ecoNo(p, en, jp); };
  if (!q.ok || ctWait(q)) return no("Next delivery in " + ctWait(q) + " min", "次の納品まであと " + ctWait(q) + "分です。");
  if (!own && (!p || (cashHave(p, q.t) || 0) < q.q)) return no("You do not have enough of it.", "品物が足りません。");
  d = b && PPD[b]; if (pay ? pay.m < q.p : !d || ecoL(b).l > 0 || d.bank + Math.max(0, d.coins) < q.p) return no("The buyer can not pay right now.", "買い手が今は支払えません (不在・残高不足・借金中)。");
  if (!own) { if (ecoOdd(p, q.t, quiet)) return false; n = cashTake(p, q.t, q.q); if (n < q.q) { if (n) ecoBoxAdd(q.s, 0, q.t, n); return false; } }
  if (!acTake(q.b, pay, q.p)) { if (!own) ecoBoxAdd(q.s, 0, q.t, q.q); return false; }
  if (own) { faOut(own, q.t, q.q); acGive("", own, q.p); }
  if (pay && pay.x && pay.x.l && ecoItem(q.t)) { pay.x.m[q.t] = (pay.x.m[q.t] || 0) + q.q; coSave(pay); } else ecoBoxAdd(q.b, 0, q.t, q.q);
  q.n++; q.l = Date.now(); ctSave(); if (b) ecoVu(b, 1); if (p) ecoVu(p, 2);
  if (own) ecoTell(q.s, "Contract: +" + pfmt(q.p) + " for the company", "契約の納品: 会社に +" + pfmt(q.p) + "コイン", "#80ff90"); else acGive(q.s, null, q.p + ecoCourier(p, q.p), "Contract: " + q.t + " x" + q.q, "契約の納品 " + q.t + " x" + q.q);
  ecoTell(q.b, "Contract: " + q.t + " x" + q.q + " came, -" + pfmt(q.p) + " Coins", "契約の品が届きました: " + q.t + " x" + q.q + " (-" + pfmt(q.p) + "コイン)", "#80ff90"); return true;
}
function bizTick(now) { faTick(now); rentTick(); ctAll().forEach(function (q) { if (q.a && q.ok && !ctWait(q)) ctDeliver(q, true); }); }      // every 20 seconds
