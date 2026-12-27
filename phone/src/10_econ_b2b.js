// ============================================================================
// 10_econ_b2b.js  -  Factories: production machines that stand on land for it, and contracts between players (deliver again and again for a fixed price)
// ----------------------------------------------------------------------------
// Machine: number MK_K of VM_KINDS (08_vending_kinds.js), it can only stand and work on land with the use "factory" (10_econ_use.js). m.s[0]: finished goods [name, how many, wholesale price],
//   m.s[1 ... 3]: materials [name, how many, 0], m.w: "recipe,time when it is ready" (0: stands still)
//   Everything happens at the machine: right click with materials in the hand puts them in, it starts by itself; with an empty hand: take the goods out, else the next recipe
//   Who may build on the land may use it. Others buy the goods: wholesale (mkBuy), then they are fetched or a carrier brings them
// Contract: { i, s: who sells, sn, b: who buys, bn, c: company that pays (0: the buyer), t: item, q: how many, p: Coins for all, by: who wrote it, ok, a: delivers by itself, n: how often, l: time of the last one }
//   Once in ECO.CT_MS. The goods come into the box of the buyer
// Saved for the world: "eco_ct"
// ============================================================================
var FA = [      // [goods, how many, price of one, minutes, materials, Japanese]
  ["Bread", 16, 20, 2, { Wheat: 48 }, "パン"], ["Torch", 32, 8, 2, { Coal: 8, "Maple Log": 8 }, "たいまつ"], ["Bookshelf", 4, 60, 3, { "Maple Log": 32 }, "本棚"],
  ["Iron Sword", 1, 450, 3, { "Iron Bar": 12, Coal: 8 }, "鉄の剣"], ["Iron Pickaxe", 1, 550, 3, { "Iron Bar": 14, "Maple Log": 4 }, "鉄のツルハシ"], ["Diamond Sword", 1, 1300, 5, { Diamond: 4, "Gold Bar": 4 }, "ダイヤの剣"],
  ["Diamond Pickaxe", 1, 1400, 5, { Diamond: 4, "Iron Bar": 12 }, "ダイヤのツルハシ"], ["Diamond Boots", 1, 1500, 5, { Diamond: 5, "Copper Bar": 8 }, "ダイヤのブーツ"], ["Diamond Chestplate", 1, 3000, 8, { Diamond: 10, "Gold Bar": 10 }, "ダイヤのプレート"]
], MK_K = 26;
function faOf(n) { return FA.filter(function (f) { return f[0] === n; })[0] || null; }
function faName(pid, n) { var f = faOf(n); return f ? tl(pid, n, f[5]) : ecoAskName(pid, n); }
function mkAll() { return VMS.filter(function (m) { return m.k === MK_K; }); }
function mkLand(m) { return twPlotAt(m.x, m.z); }
function mkMay(pid, m) { return twBuilder(pid, mkLand(m)); }
function mkW(m) { var q = String(m.w || "0,0").split(",").map(Number); return [FA[q[0]] ? q[0] : 0, q[1] || 0]; }
function mkSet(m, r, t) { m.w = r + "," + t; vmDirty(m); vmSlot(m, 0); }
function mkHas(m, k) { return m.s.reduce(function (n, s, i) { return n + (i && s && s[0] === k ? s[1] : 0); }, 0); }
function mkPut(m, k, n) {                                    // material k goes in -> how many
  var i, s, L = twLands().filter(function (p) { return luOf(p) === 4 && TW_OWN[p.n][0] === (TW_OWN[(mkLand(m) || {}).n] || [])[0]; }).length;
  if (!FA[mkW(m)[0]][4][k]) return 0;
  for (i = 1; i < 4 && !(m.s[i] && m.s[i][0] === k); i++);
  if (i > 3) for (i = 1; i < 3 && m.s[i] && m.s[i][1] > 0; i++);
  s = m.s[i] && m.s[i][0] === k ? m.s[i] : m.s[i] = [k, 0, 0];
  n = Math.max(0, Math.min(n, VM.STOCK + 1000 * L - s[1])); s[1] += n; vmDirty(m); return n;
}
function mkTick(now) {                                       // every second: starts and finishes by itself
  mkAll().forEach(function (m) {
    var q = mkW(m), f = FA[q[0]], s = m.s[0], k, c;
    if (luOf(mkLand(m)) !== 1) return;
    if (q[1] && now >= q[1]) {
      m.s[0] = s = [f[0], (s && s[0] === f[0] ? s[1] : 0) + f[1], s && s[0] === f[0] ? s[2] : Math.ceil(f[2] * 1.25)]; q[1] = 0; mkSet(m, q[0], 0); vmSound(m, "wood1", 0.6, 1.4); ECO_VER++;
      ecoTell((TW_OWN[mkLand(m).n] || [])[0], "FACTORY: " + f[0] + " x" + f[1] + " is ready", "工場: " + f[5] + " x" + f[1] + " が完成しました", "#80ff90");
    }
    if (q[1]) {
      k = vmPoint(m, 1, 2.2, -0.5);
      if (npcSee(k, 40)) apiTry("playParticleEffect", { dir1: [-0.3, 1, -0.3], dir2: [0.3, 2, 0.3], pos1: k, pos2: [k[0] + 0.3, k[1] + 0.5, k[2] + 0.3], texture: "generic_2", minLifeTime: 1, maxLifeTime: 2.5, minEmitPower: 1, maxEmitPower: 2, minSize: 0.2, maxSize: 0.6, manualEmitCount: 8, gravity: [0, 1, 0], colorGradients: [{ timeFraction: 0, minColor: [90, 90, 90, 0.8], maxColor: [160, 160, 160, 0.8] }], velocityGradients: [{ timeFraction: 0, factor: 1, factor2: 1 }], blendMode: 1 });
      return;
    }
    for (k in f[4]) if (mkHas(m, k) < f[4][k]) return;
    if (s && s[1] + f[1] > VM.STOCK) return;
    m.s.forEach(function (s, i) { if (i && s && f[4][s[0]]) s[1] -= f[4][s[0]]; });
    c = coOfWho((TW_OWN[mkLand(m).n] || [])[0] || ""); mkSet(m, q[0], now + Math.round(f[3] * 60000 * Math.max(0.5, 1 - (c ? c.e : 0) * 0.05)));      // the staff of a company makes it faster
  });
}
function mkRows(m) {
  var q = mkW(m), f = FA[q[0]], s = m.s[0], L = [[f[5] + " x" + f[1] + " / " + f[0], f[0]]], k;
  if (luOf(mkLand(m)) !== 1) L.push(["停止中: 用途が工場の土地で動きます / STOPPED", null, "#ff9090"]);
  else if (q[1]) L.push(["製造中 / WORKING: " + Math.max(1, Math.ceil((q[1] - Date.now()) / 60000)) + " min", null, "#80ff90"]);
  else { for (k in f[4]) L.push([mkHas(m, k) + " / " + f[4][k], k, "#ffffff"]); }
  if (s && s[1] > 0) L.push(["完成品 / READY: " + s[1], null, "#ffb040"]);
  return L;
}
function mkClick(pid, m) {
  var h = vmHand(pid), q = mkW(m), f = FA[q[0]], s = m.s[0], n;
  if (!mkMay(pid, m)) { ecoOpen(pid, "eco", { view: "whole" }); return; }
  if (h && !h.odd && f[4][h.name]) {
    n = vmGrab(pid, h.name, Math.min(h.n, VM.STOCK)); s = mkPut(m, h.name, n); if (s < n) blozonDeliver(pid, h.name, n - s);
    vmSlot(m, 0); vmSound(m, "wood1", 0.6, 1); vmSay(pid, h.name + " +" + s, faName(pid, h.name) + " を " + s + " 個入れました", "#80ff90"); return;
  }
  if (s && s[1] > 0) { vmTake(pid, m, 0); return; }
  if (q[1]) { vmSay(pid, "It is working.", "製造中です。完成するまで待ってください。", "#ffd860"); return; }
  for (n = 1; n < 4; n++) { if (!vmTake(pid, m, n)) return; m.s[n] = 0; }      // the materials come back, then the next recipe
  n = (q[0] + 1) % FA.length; m.s[0] = 0; mkSet(m, n, 0); pSound(pid); f = FA[n];
  vmSay(pid, "Makes " + f[0] + " x" + f[1] + " now. Put in: " + Object.keys(f[4]).map(function (k) { return k + " x" + f[4][k]; }).join(", "), f[5] + " x" + f[1] + " を作ります。材料を手に持って右クリック: " + Object.keys(f[4]).map(function (k) { return faName(pid, k) + " x" + f[4][k]; }).join("、"), "#ffd860");
}
function mkGoods() { return mkAll().filter(function (m) { return m.s[0] && m.s[0][1] > 0 && mkLand(m); }); }
function mkBatch(m) { return Math.min(m.s[0][1], faOf(m.s[0][0])[1]); }
function mkBuy(pid, m) {                                     // wholesale: so many as the machine makes at once. They wait there
  var s = m && m.k === MK_K && m.s[0], n = s && s[1] > 0 ? mkBatch(m) : 0, p = n * (s && s[2]), g = {}, L = m && mkLand(m), o;
  if (!n || !L || shFull(pid) || !ecoPay(pid, p)) return false;
  o = (TW_OWN[L.n] || [])[0]; s[1] -= n; m.t += n; vmDirty(m); vmSlot(m, 0); savePhoneData(pid); g[s[0]] = n; shNew(pid, g, L.n, 0); pSound(pid, "big");
  acGive(/^@/.test(o) ? o : m.o, null, p, pname(pid) + " bought " + s[0] + " x" + n, pname(pid) + " さんが " + faName(vmOwner(m) || pid, s[0]) + " x" + n + " を仕入れ");
  ecoSay(pid, faName(pid, s[0]) + " x" + n + " waits in the factory. Fetch it or ask a carrier (/ship).", faName(pid, s[0]) + " x" + n + " を仕入れました。工場へ取りに行くか、運送屋に頼んでください (/ship)。", "#80ff90"); return true;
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
