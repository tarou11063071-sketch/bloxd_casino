// ============================================================================
// 10_econ_b2b.js  -  Wholesale of the factories, and contracts between players (deliver again and again for a fixed price)
// ----------------------------------------------------------------------------
// Factory: only a use of land (10_econ_use.js). People make things there in their own way, with the workbench and so on of the game: the code does not take part in it
// Wholesale: on factory land what is in the hand can be put into it (faPut). faAll() = [land, item, how many, price of one, owner of the land]. Others buy it, then it is fetched or a carrier brings it
// Contract: { i, s: who sells, sn, b: who buys, bn, c: company that pays (0: the buyer), t: item, q: how many, p: Coins for all, by: who wrote it, ok, a: delivers by itself, n: how often, l: time of the last one }
//   Once in ECO.CT_MS. The goods come into the box of the buyer
// Saved for the world: "eco_ct", "eco_fa"
// ============================================================================
var FA_STOCK = null, FA_BATCH = 16;
function faBloz(n) { return BLOZON_CATS.concat(BLOZON_TOWN).reduce(function (r, c) { return r || c.items.filter(function (q) { return q[0] === n; })[0]; }, null); }
function faName(pid, n) { var a = ecoAskName(pid, n), b = a === n && isJP(pid) && faBloz(n); return b ? b[3] : a; }
function faAll() { return FA_STOCK || (FA_STOCK = dbGetJSON(null, "eco_fa", null) || []); }
function faSave() { ECO_VER++; dbSetP(null, "eco_fa", faAll().length ? JSON.stringify(FA_STOCK) : ""); }
function faHere(pid) { var p = luHere(pid); return p && luOf(p) === 1 && twBuilder(pid, p) ? p : null; }
function faBoss(pid, p) { return coLand(p) ? coLead(pid, coLand(p)) : twMine(pid, p); }      // may put goods into the wholesale and take them out
function faRoom(p) { var o = (TW_OWN[p.n] || [])[0]; return 2 + 2 * twLands().filter(function (q) { return luOf(q) === 4 && TW_OWN[q.n][0] === o; }).length; }      // kinds of goods, more with a warehouse
function faPut(pid, v) {                                     // what is in the hand goes into the wholesale, v Coins for one. In a company everybody may do it
  var p = faHere(pid), h = vmHand(pid), s, n;
  if (!p || !coLand(p) && !twMine(pid, p)) return ecoNo(pid, "Do that on your land with the use FACTORY (/use).", "用途が「工場」の自分か会社の土地の中で出してください (/use)。");
  if (!h || h.odd) return ecoNo(pid, "Hold the goods in your hand.", "出したい品物を手に持ってください。");
  if (!(v >= 1 && v <= VM.PRICE_MOST)) return ecoNo(pid, "The price must be 1 to " + pfmt(VM.PRICE_MOST), "値段は 1 から " + pfmt(VM.PRICE_MOST) + " までです。");
  s = faAll().filter(function (s) { return s[0] === p.n && s[1] === h.name; })[0];
  if (!s && (FA_STOCK.length > 15 || FA_STOCK.filter(function (s) { return s[0] === p.n; }).length >= faRoom(p)) || s && s[2] > 998) return ecoNo(pid, "No room for more goods. A warehouse gives more.", "卸売の置き場がいっぱいです。倉庫の土地があると増えます。");
  n = vmGrab(pid, h.name, Math.min(h.n, 999 - (s ? s[2] : 0))); if (!n) return false;
  if (!s) FA_STOCK.push(s = [p.n, h.name, 0, 0, TW_OWN[p.n][0]]); s[2] += n; s[3] = v; faSave(); pSound(pid, "big");
  ecoSay(pid, h.name + " x" + n + " is in the wholesale.", faName(pid, h.name) + " x" + n + " を卸売に出しました。", "#80ff90"); return true;
}
function faTake(pid, s) {                                    // out of the wholesale again: into the bag, from far away as goods for a carrier
  var p = s && twLand(s[0]), n, g = {}; if (!p || !faBoss(pid, p)) return false;
  if (faHere(pid) !== p) { if (shFull(pid)) return false; g[s[1]] = n = s[2]; shNew(pid, g, s[0], n * s[3]); } else n = blozonDeliver(pid, s[1], s[2]);
  s[2] -= n; if (s[2] < 1) FA_STOCK.splice(FA_STOCK.indexOf(s), 1); faSave(); return true;
}
function faBatch(s) { return Math.min(s[2], s[3] > 200 ? 1 : FA_BATCH); }
function faBuy(pid, s) {
  var n = s && s[2] > 0 ? faBatch(s) : 0, p = n * (s && s[3]), g = {};
  if (!n || shFull(pid) || !ecoPay(pid, p)) return false;
  s[2] -= n; if (s[2] < 1) FA_STOCK.splice(FA_STOCK.indexOf(s), 1); faSave(); savePhoneData(pid); g[s[1]] = n; shNew(pid, g, s[0], p); pSound(pid, "big");
  acGive(s[4], null, p, pname(pid) + " bought " + s[1] + " x" + n, pname(pid) + " さんが " + faName(snsOnline(coLandWho(s[4])) || pid, s[1]) + " x" + n + " を仕入れ");
  ecoSay(pid, s[1] + " x" + n + " waits in the factory. Fetch it or ask a carrier (/ship).", faName(pid, s[1]) + " x" + n + " を仕入れました。工場へ取りに行くか、運送屋に頼んでください (/ship)。", "#80ff90"); return true;
}
function faTick() {                                          // every second
  faAll().slice().forEach(function (s) {                     // the land has another owner or another use: the goods go back
    var p = twLand(s[0]), o = (p && TW_OWN[p.n] || [])[0], w;
    if (o === s[4] && luOf(p) === 1) return;
    FA_STOCK.splice(FA_STOCK.indexOf(s), 1); faSave(); w = coLandWho(s[4]); if (/^@/.test(w)) w = coLandWho(o || ""); if (w) { ecoBoxAdd(w, 0, s[1], s[2]); ecoTell(w, "Your factory goods are in your box (/box).", "工場の製品を受取ボックスに戻しました (/box)。"); }
  });
  onlineIds().forEach(function (p) {                         // machines of an older version are paid back
    var d = PPD[p], n; if (!d || d.vm26) return; d.vm26 = 1; n = Number(dbGetP(p, "vm_own26")) || 0;
    if (n) { dbSetP(p, "vm_own26", 0); d.coins += n * 5000; savePhoneData(p); ecoSay(p, "Production machines are gone: +" + pfmt(n * 5000) + " Coins", "製造機はなくなりました。代金 +" + pfmt(n * 5000) + "コインを返しました。", "#80ff90"); }
  });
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
function ctDeliver(q, quiet) {                               // out of the bag of the seller
  var p = snsOnline(q.s), pay = ctPayer(q), b = snsOnline(q.b), d, n, no = function (en, jp) { return quiet || !p ? false : ecoNo(p, en, jp); };
  if (!q.ok || ctWait(q)) return no("Next delivery in " + ctWait(q) + " min", "次の納品まであと " + ctWait(q) + "分です。");
  if (!p || (cashHave(p, q.t) || 0) < q.q) return no("You do not have enough of it.", "品物が足りません。");
  d = b && PPD[b]; if (pay ? pay.m < q.p : !d || ecoL(b).l > 0 || d.bank + Math.max(0, d.coins) < q.p) return no("The buyer can not pay right now.", "買い手が今は支払えません (不在・残高不足・借金中)。");
  if (ecoOdd(p, q.t, quiet)) return false; n = cashTake(p, q.t, q.q); if (n < q.q) { if (n) ecoBoxAdd(q.s, 0, q.t, n); return false; }
  if (!acTake(q.b, pay, q.p)) { ecoBoxAdd(q.s, 0, q.t, q.q); return false; }
  ecoBoxAdd(q.b, 0, q.t, q.q);
  q.n++; q.l = Date.now(); ctSave(); if (b) ecoVu(b, 1); if (p) ecoVu(p, 2);
  acGive(q.s, null, q.p + ecoCourier(p, q.p), "Contract: " + q.t + " x" + q.q, "契約の納品 " + q.t + " x" + q.q);
  ecoTell(q.b, "Contract: " + q.t + " x" + q.q + " came, -" + pfmt(q.p) + " Coins", "契約の品が届きました: " + q.t + " x" + q.q + " (-" + pfmt(q.p) + "コイン)", "#80ff90"); return true;
}
function bizTick(now) { rentTick(); ctAll().forEach(function (q) { if (q.a && q.ok && !ctWait(q)) ctDeliver(q, true); }); }      // every 20 seconds
