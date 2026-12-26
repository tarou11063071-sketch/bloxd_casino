// ============================================================================
// 10_econ_auction.js  -  Renting out land, BloxAuction (seized land, assets of bankrupt companies, things of players)
// ----------------------------------------------------------------------------
// Rent: TW_OWN[n][5] = { p: Coins a day, w: who rents it, n: name, d: day until which it is paid }. Who rents may build there and put up machines, the owner not until it ends
//   Paid each day on which somebody plays (like the land tax), bank first. After ECO.RENT_LATE unpaid days it ends by itself
// Auction: lots { i, k: "land" | "co" | "item", x: number of the land | [name, staff, level, materials, goods] | item, q: how many, o: who sells ("" = the town), n: name, m: first price,
//   b: highest bid, w: who, v: name, e: ms that are left (only while somebody plays) }. The bid is taken at once and comes back when somebody bids more
// Saved for the world: "eco_auc"
// ============================================================================
function acTake(who, c, n, loan) {                           // Coins of a company, or of a player who is here (bank first). loan: also with a debt
  var p, d, b;
  if (c) { if (c.m < n) return false; c.m -= n; c.b[1] += n; coSave(c); return true; }
  p = snsOnline(who); d = p && PPD[p];
  if (!d || !loan && ecoL(p).l > 0 || d.bank + Math.max(0, d.coins) < n) return false;
  b = Math.min(d.bank, n); d.bank -= b; if (n > b) d.coins = d.coins - (n - b);
  statAdd(p, "spent", n); savePhoneData(p); return true;
}
function acGive(who, c, n, en, jp) {
  var p = who && snsOnline(who);
  if (c) { c.m += n; c.b[0] += n; coSave(c); } else if (!who) ecoFundAdd(n);
  else if (p && PPD[p]) { PPD[p].bank += n; statAdd(p, "earned", n); savePhoneData(p); } else ecoBoxAdd(who, n);
  if (p) { ecoSay(p, en + ": +" + pfmt(n) + " Coins", jp + ": +" + pfmt(n) + "コイン", "#80ff90"); pSound(p); }
}
function ecoTell(who, en, jp, color) { var p = who && snsOnline(who); if (p) ecoSay(p, en, jp, color); }

// ---- Rent ----------------------------------------------------------------------------------------------------
function rentOf(p) { return p && TW_OWN[p.n] && TW_OWN[p.n][5] || null; }
function twUse(pid, p) { var r = rentOf(p); return r && r.w ? r.w === snsWho(pid) : twMine(pid, p); }      // may this player use the land now?
function rentMine(pid) { var w = snsWho(pid); return twLands().filter(function (p) { var r = rentOf(p); return !!r && r.w === w; }); }
function rentSave() { ECO_VER++; ecoOwnSave(); }
function rentSet(pid, p, n) {                                // 0: not for rent
  var r = rentOf(p), o = p && TW_OWN[p.n];
  if (!twMine(pid, p)) return false;
  if (r && r.w) return ecoNo(pid, "Somebody rents it right now.", "今は借り手がいるため変更できません。");
  o[3] = o[3] || 0; if (o[4] === undefined) o[4] = 0;
  o[5] = n >= 1 ? { p: Math.min(ECO.RENT_MOST, Math.floor(n)) } : null; rentSave();
  if (o[5]) ecoSay(pid, twName(pid, p) + " is for rent: " + pfmt(o[5].p) + " Coins a day", twName(pid, p) + "を賃貸に出しました: 1日 " + pfmt(o[5].p) + "コイン", "#80ff90");
  return true;
}
function rentTake(pid, p) {
  var r = rentOf(p), w = snsWho(pid);
  if (!r || r.w || TW_OWN[p.n][0] === w || ecoLoanStop(pid)) return false;
  if (rentMine(pid).length >= ECO.RENTS) return ecoNo(pid, "You can rent " + ECO.RENTS + " at most.", "借りられるのは " + ECO.RENTS + " つまでです。");
  if (!acTake(w, null, r.p)) return ecoNo(pid, "Not enough Coins.", "コインが足りません。");
  r.w = w; r.n = pname(pid); r.d = ecoDays() + 1; rentSave(); acGive(TW_OWN[p.n][0], null, r.p, "Rent from " + r.n, r.n + " さんから家賃"); ecoDid(pid, "land"); pSound(pid, "big");
  ecoSay(pid, "You rent " + twName(pid, p) + " now. Build here and put up your machines. The rent is paid by itself.", twName(pid, p) + "を借りました。建築や自販機の設置ができます。家賃は毎日自動で支払われます。", "#80ff90");
  return true;
}
function rentEnd(p) {
  var r = rentOf(p), en = "The rent of land " + p.n + " has ended", jp = "土地 " + p.n + " の賃貸契約が終わりました";
  if (!r || !r.w) return;
  ecoShopBack(p, r.w); ecoTell(r.w, en + ". Your goods are in the box.", jp + "。お店の中身は受取ボックスにあります。"); ecoTell(TW_OWN[p.n][0], en, jp);
  TW_OWN[p.n][5] = { p: r.p }; rentSave();
}
function rentTick() {
  if (!TW_OWN) return;
  twLands().forEach(function (p) {
    var r = rentOf(p), n, q, x = 0;
    if (!r || !r.w) return;
    n = ecoDays() - r.d + 1; q = snsOnline(r.w);
    while (n > 0 && acTake(r.w, null, r.p, true)) { n--; r.d++; x += r.p; }
    if (x) { rentSave(); acGive(TW_OWN[p.n][0], null, x, "Rent from " + r.n, r.n + " さんから家賃"); ecoVu(q, 2); ecoSay(q, "Rent: -" + pfmt(x) + " Coins", "家賃を支払いました: -" + pfmt(x) + "コイン"); }
    if (n > ECO.RENT_LATE) { if (q) ecoVu(q, -50); rentEnd(p); }
    else if (n > 0 && q && r.t !== ecoDays()) { r.t = ecoDays(); ecoNo(q, "You can not pay the rent. It ends in " + (ECO.RENT_LATE + 1 - n) + " day(s).", "家賃が払えません。あと " + (ECO.RENT_LATE + 1 - n) + " 日で契約解除になります。"); }
  });
}

// ---- Auction ------------------------------------------------------------------------------------------------------
var AUC = null, AUC_AT = 0, AUC_SAVE = 0;
function aucAll() { return AUC || (AUC = dbGetJSON(null, "eco_auc", null) || []); }
function aucSave() { ECO_VER++; AUC_SAVE = Date.now(); dbSetP(null, "eco_auc", JSON.stringify(AUC)); }
function aucFind(i) { return aucAll().filter(function (l) { return l.i === i; })[0] || null; }
function aucName(pid, l) { return l.k === "item" ? faName(pid, l.x) + " x" + l.q : l.k === "co" ? tl(pid, "Firm ", "倒産: ") + l.x[0] : twName(pid, twLand(l.x)); }
function aucIcon(l) { return l.k === "item" ? l.x : l.k === "co" ? "Bricks" : "Maple Log"; }
function aucNext(l) { return l.b ? Math.ceil(l.b * 1.1) : l.m; }      // the bid that the button makes
function aucTime(pid, l) { var s = Math.ceil(l.e / 10000) * 10; return s > 60 ? Math.ceil(s / 60) + tl(pid, " min", "分") : s + tl(pid, " s", "秒"); }
function aucNew(k, x, q, who, name, m) {
  var L = aucAll(), l = { i: 1, k: k, x: x, q: q, o: who, n: name, m: m, b: 0, w: "", v: "", e: ECO.AUC_MS };
  L.forEach(function (a) { l.i = Math.max(l.i, a.i + 1); }); L.push(l); aucSave();
  onlineIds().forEach(function (p) { ecoSay(p, "AUCTION: " + aucName(p, l) + " from " + pfmt(m) + " Coins (/auction)", "オークション出品: " + aucName(p, l) + "、" + pfmt(m) + "コインから (/auction)", "#ffb040"); phoneNotify(p, "eco", tl(p, "AUCTION", "オークション"), aucName(p, l)); });
  return l;
}
function aucLand(p) {                                        // the land is taken away and sold to who pays most
  var o = TW_OWN[p.n]; rentEnd(p); ecoShopBack(p);
  ecoTell(o[0], "Land " + p.n + " was seized and goes to the auction. Goods of your shop are in your box.", "土地 " + p.n + " が差し押さえられ、オークションに出品されました。お店の品の中身は受取ボックスにあります。", "#ff8080");
  TW_OWN[p.n] = ["", "AUCTION", 0, 0, o[4] || 0]; ecoOwnSave(); aucNew("land", p.n, 1, "", "", Math.floor(twPrice(p) / 2));
}
function aucSell(pid, m) {                                   // what is held in the hand
  var h = vmHand(pid), w = snsWho(pid), n;
  if (!h || h.odd) return ecoNo(pid, "Hold a normal item in your hand.", "出品する物を手に持ってください (名前・効果付きは不可)。");
  if (aucAll().length >= ECO.AUC_ALL || AUC.filter(function (l) { return l.o === w; }).length >= ECO.AUC_MINE) return ecoNo(pid, "Too many lots at the moment.", "今はこれ以上出品できません (1人 " + ECO.AUC_MINE + " 件まで)。");
  if (!(m >= 1 && m <= VM.PRICE_MOST)) return false;
  n = cashTake(pid, h.name, h.n); if (!n) return false;
  aucNew("item", h.name, n, w, pname(pid), Math.floor(m)); pSound(pid, "big"); return true;
}
function aucBack(l) { var p = snsOnline(l.w); if (p) { PD(p).coins += l.b; savePhoneData(p); } else ecoBoxAdd(l.w, l.b); return p; }
function aucBid(pid, l) {
  var w = snsWho(pid), n, p, c;
  if (!l || aucAll().indexOf(l) < 0) return ecoNo(pid, "This auction is over.", "このオークションは終了しました。");
  n = aucNext(l);
  if (l.o === w || l.w === w) return ecoNo(pid, l.w === w ? "You have the highest bid already." : "This is your own.", l.w === w ? "すでにあなたが最高入札者です。" : "自分の出品には入札できません。");
  if (ecoLoanStop(pid)) return false;
  if (l.k === "co" && (!(c = coOf(pid)) || c.o !== w)) return ecoNo(pid, "Only the president of a company can buy this.", "会社の資産を買えるのは、会社の社長だけです。");
  if (l.k === "land" && (p = twLand(l.x)) && twOwned(pid).filter(function (q) { return !q.wild === !p.wild; }).length + AUC.filter(function (q) { return q.k === "land" && q.w === w && !twLand(q.x).wild === !p.wild; }).length >= twMost(p.wild, pid)) return ecoNo(pid, "You have the most land already.", "所有できる土地の数が上限です。");
  if (!ecoPay(pid, n, true)) return false;
  if (l.w && (p = aucBack(l))) { ecoNo(p, pname(pid) + " bid more: " + aucName(p, l) + ". Your Coins are back.", pname(pid) + " さんが " + aucName(p, l) + " に高い値を付けました。入札金は返金されました。"); phoneNotify(p, "eco", tl(p, "OUTBID", "競り負け中"), aucName(p, l)); }
  l.b = n; l.w = w; l.v = pname(pid); l.e = Math.max(l.e, 30000); savePhoneData(pid); aucSave(); pSound(pid);      // a late bid: 30 seconds for the others
  ecoSay(pid, "Your bid: " + pfmt(n), pfmt(n) + "コインで入札しました。", "#80ff90"); return true;
}
function aucEnd(l) {
  var p = l.k === "land" ? twLand(l.x) : null, w = l.w, c, k, o, fee;
  AUC.splice(AUC.indexOf(l), 1);
  if (p) {
    o = TW_OWN[p.n]; if (w) TW_OWN[p.n] = [w, l.v, ecoDays() + ECO.TAX_FREE, 0, o && o[4] || 0]; else delete TW_OWN[p.n];
    ecoOwnSave(); twMark(p);
  } else if (l.k === "item") ecoBoxAdd(w || l.o, 0, l.x, l.q);
  else if (w) {
    c = coOfWho(w); if (!c || c.o !== w) { aucBack(l); w = ""; }
    else { c.e = Math.min(coStaffMost(c), c.e + l.x[1]); if (l.x[2]) { faHas(c); c.x.l = Math.max(c.x.l, l.x[2]); for (k in l.x[3]) c.x.m[k] = (c.x.m[k] || 0) + l.x[3][k]; for (k in l.x[4]) c.x.g[k] = (c.x.g[k] || 0) + l.x[4][k]; } coSave(c); }
  }
  aucSave();
  if (w) {
    if ((k = snsOnline(w))) { statAdd(k, "spent", l.b); ecoSay(k, "You won: " + aucName(k, l), "落札しました: " + aucName(k, l) + (l.k === "item" ? " (受取ボックス /box)" : ""), "#80ff90"); pSound(k, "big"); }
    fee = l.o ? Math.ceil(l.b * ECO.REQ_FEE) : 0; ecoFundAdd(fee); acGive(l.o, null, l.b - fee, "Sold at the auction", "オークションの落札代金");
  } else ecoTell(l.o, "Nobody wanted it. It is back in your box.", "入札がなかったため、出品した品は受取ボックスに戻りました。");
}
function aucTick(now) {
  var L = aucAll(), ms = Math.min(5000, now - AUC_AT); AUC_AT = now;
  L.slice().forEach(function (l) { l.e -= ms; if (l.e <= 0) aucEnd(l); });
  if (L.length && now - AUC_SAVE > 30000) aucSave();
}
