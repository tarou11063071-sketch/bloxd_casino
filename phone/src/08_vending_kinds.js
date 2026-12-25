// ============================================================================
// 08_vending_kinds.js  -  More things for the own shop, next to the vending machine (08_vending.js, same list VMS, m.k = number here)
//   1 showcase: one good behind glass   2 buying box: the owner buys an item from the others   3 gacha: one price, a random good out of 6 slots
//   4 sign: words above a post           5 register: right click = the sales of the whole shop at once
// The owner right clicks -> page in the app "shop". Others right click -> buy, sell, draw.
// ============================================================================
// cmd: chat command, size: wide high deep, body: blocks from the bottom (0 = the color), c: first color, most: for one player, mesh: at most, pic: picture for BLOZON
var VM_KINDS = [
  { en: "Vending Machine", jp: "自販機", cmd: "vending", price: VM.PRICE, slots: 6, size: [2, 3, 2], c: 0, mesh: VM.MESHES },
  { en: "Showcase", jp: "ショーケース", cmd: "case", price: 1200, slots: 1, size: [1, 2, 1], body: [0, "Glass"], c: 2, most: 8, mesh: 2, pic: [[0, -0.25, 0.6, 0.42, "#d0d4da"], [0, 0.2, 0.56, 0.48, "#a8dcf0"], [0, 0.16, 0.24, 0.24, "#40e0e8"]] },
  { en: "Buying Box", jp: "買取ボックス", cmd: "buybox", price: 2000, slots: 1, size: [1, 2, 1], body: [0, "Yellow Concrete"], c: 1, most: 4, mesh: 2, pic: [[0, -0.2, 0.62, 0.5, "#2a50c0"], [0, 0.16, 0.62, 0.22, "#f0c830"], [0, 0.38, 0.22, 0.2, "#c8ccd4"]] },
  { en: "Gacha Machine", jp: "ガチャ", cmd: "gacha", price: 3000, slots: 6, size: [1, 3, 1], body: [0, "Glass", 0], c: 0, most: 3, mesh: 2, pic: [[0, 0, 0.56, 0.94, "#c83030"], [0, 0.16, 0.44, 0.4, "#a8dcf0"], [0.06, 0.12, 0.16, 0.16, "#f0c830"], [-0.1, 0.18, 0.14, 0.14, "#40c060"]] },
  { en: "Shop Sign", jp: "看板", cmd: "sign", price: 500, slots: 1, size: [1, 2, 1], body: [0, 0], c: 3, most: 3, mesh: 1, pic: [[0, -0.24, 0.16, 0.46, "#8a5a30"], [0, 0.18, 0.84, 0.5, "#8a5a30"], [0, 0.18, 0.72, 0.38, "#ffe070"]] },
  { en: "Cash Register", jp: "レジ", cmd: "register", price: 1500, slots: 1, size: [1, 1, 1], body: [0], c: 3, most: 2, mesh: 2, pic: [[0, -0.2, 0.76, 0.34, "#4a5060"], [0, 0.16, 0.44, 0.3, "#8a90a0"], [0, 0.18, 0.34, 0.18, "#40c060"]] }
];
var VM_WORDS = ["いらっしゃいませ / WELCOME", "営業中 / OPEN", "セール中 / SALE", "買取中 / WE BUY", "準備中 / CLOSED"], VM_FUND = [100, 1000, 5000];

function vmTag(id, text, bg, ink, icon, size) {
  if (id === null) return;
  var st = { color: ink || "#ffffff", fontSize: size + "px", fontWeight: "700" };
  vmAll(id, "nameTagInfo", { backgroundColor: bg, content: (icon ? [{ icon: icon, style: { fontSize: size + "px" } }] : []).concat([{ str: (icon ? " " : "") + text, style: st }]) });
}
function vmGachaPrice(m) { for (var i = 0; i < m.s.length; i++) if (m.s[i]) return m.s[i][2]; return 100; }
function vmGachaLeft(m) { return m.s.reduce(function (n, s) { return n + (s ? s[1] : 0); }, 0); }
function vmBoxRoom(m) { var s = m.s[0]; return s ? Math.min(VM.STOCK - s[1], Math.floor(m.e / s[2])) : 0; }      // how many a buying box still takes

function vmShowKind(m) {                                     // the meshes of kinds 1 to 5
  var L = m.ids = [], s = m.s[0], k = m.k, a = null, b, t, n, on;
  var tap = function (id, text) { if (id === null) return; L.push(id); VM_IDS[id] = [m.id, 0]; vmTap(id, text); };
  if (k === 1) {
    on = s && s[1] > 0; t = !s ? "[EMPTY / 未設定]" : on ? "[購入 / BUY] " + s[0] + " - " + pfmt(s[2]) + " Coins (残: " + s[1] + ")" : "[SOLD OUT] " + s[0];
    if (s) { a = vmGoods(m, 0, s[0], [0.5, 1.45, -0.5, 0.5]); tap(a, t); vmTag(a, on ? pfmt(s[2]) : "SOLD OUT", on ? "rgba(10,14,20,0.75)" : "rgba(110,10,16,0.85)", on ? "#ffe070" : null, s[0], 24); }
    tap(vmBox(m, 0.5, 0.6, 0.03, 0.6, 0.2, 0.06, !s ? "#4a4c54" : on ? "#20d060" : "#701418"), t);
  } else if (k === 2) {
    n = vmBoxRoom(m); t = !s ? "[EMPTY / 未設定]" : n > 0 ? "[売る / SELL] " + s[0] + " x1 = " + pfmt(s[2]) + " Coins (あと: " + n + ")" : "[買取停止 / NOT BUYING] " + s[0];
    if (s) { a = vmGoods(m, 0, s[0], [0.5, 2.3, -0.5, 0.4]); tap(a, t); vmTag(a, n > 0 ? "買取 / BUY " + pfmt(s[2]) : "買取停止 / STOP", n > 0 ? "rgba(20,50,140,0.85)" : "rgba(60,60,66,0.85)", null, s[0], 22); }
    tap(vmBox(m, 0.5, 0.6, 0.03, 0.6, 0.2, 0.06, n > 0 ? "#40a0ff" : "#4a4c54"), t);
  } else if (k === 3) {
    n = vmGachaLeft(m); b = m.s.filter(function (q) { return q && q[1] > 0; }); s = b[0];
    t = n ? "[ガチャ / GACHA] " + pfmt(vmGachaPrice(m)) + " Coins (残: " + n + ")  " + b.map(function (q) { return q[0] + " " + Math.max(1, Math.round(q[1] / n * 100)) + "%"; }).join(", ") : "[SOLD OUT / 空っぽ]";
    if (s) { a = vmGoods(m, 0, s[0], [0.5, 1.45, -0.5, 0.5]); tap(a, t); vmTag(a, "ガチャ / GACHA " + pfmt(vmGachaPrice(m)), "rgba(120,20,90,0.85)", "#ffe070", null, 22); }
    tap(vmBox(m, 0.5, 0.6, 0.03, 0.6, 0.24, 0.06, n ? "#ff60b0" : "#4a4c54"), t);
  } else if (k === 4) {
    a = vmBox(m, 0.5, 1.5, 0.03, 0.9, 0.7, 0.06, "#ffe070"); tap(a, "[看板 / SIGN] " + m.n); vmTag(a, m.w, "rgba(10,14,20,0.85)", "#ffe070", null, Math.max(16, Math.min(34, Math.floor(420 / snsEm(m.w || " ")))));
  } else {
    tap(vmBox(m, 0.5, 1.13, -0.5, 0.7, 0.26, 0.6, "#8a90a0"), "[レジ / REGISTER] " + m.n); a = vmBox(m, 0.5, 1.42, -0.6, 0.5, 0.32, 0.08, "#30c060"); tap(a, "[レジ / REGISTER] " + m.n); vmTag(a, "レジ / REGISTER", "rgba(10,14,20,0.75)", null, null, 20);
  }
}

// ---- Right click ------------------------------------------------------------------------------------------------
function vmUse(pid, m) {
  if (m.k === 5 && vmMine(pid, m)) { if (!vmCollectAll(pid)) vmOpen(pid, m); return; }
  if (vmMine(pid, m) || m.k > 3) { vmOpen(pid, m); return; }
  if (m.k === 1) vmBuy(pid, m, 0); else if (m.k === 2) vmSellTo(pid, m); else vmDraw(pid, m);
}
function vmDraw(pid, m) {                                    // gacha: every single good has the same chance
  var n = Math.floor(Math.random() * vmGachaLeft(m)), i;
  if (!vmGachaLeft(m)) { vmNo(pid, "It is empty.", "ガチャは空っぽです。"); return; }
  if (apiTry("inventoryIsFull", pid) === true) { vmNo(pid, "Your inventory is full.", "持ち物がいっぱいです。"); return; }
  for (i = 0; i < 6; i++) if (m.s[i] && m.s[i][1] > 0) { if (n < m.s[i][1]) break; n -= m.s[i][1]; }
  vmBuy(pid, m, i);
}
function vmSellTo(pid, m) {                                  // what is held goes into the buying box, as much as the Coins in it pay for
  var s = m.s[0], h = vmHand(pid), n = vmBoxRoom(m), who = vmOwner(m), all;
  if (!s) { vmNo(pid, "Nothing is bought here yet.", "まだ買い取る品が決まっていません。"); return; }
  if (n <= 0) { vmNo(pid, "No more is bought at the moment.", "今は買取を止めています (買取資金の不足か、箱がいっぱいです)。"); return; }
  if (!h || h.name !== s[0]) { vmNo(pid, "Hold " + s[0] + " in your hand.", s[0] + " を手に持って右クリックしてください。"); return; }
  if (h.odd) { vmNo(pid, "Items with a name or an enchantment can not be sold here.", "名前や効果の付いた特別なアイテムは売れません。"); return; }
  n = vmGrab(pid, h.name, Math.min(n, h.n)); if (n <= 0) return;
  all = n * s[2]; s[1] += n; m.e -= all; m.t += n; vmDirty(m); vmBack(pid, all);
  if (VM.currencyMode !== "gold") statAdd(pid, "earned", all);
  vmSlot(m, 0); pSound(pid, "big");
  vmSay(pid, "Sold " + s[0] + " x" + n + ": +" + pfmt(all) + " Coins", s[0] + " を " + n + " 個売りました: +" + pfmt(all) + "コイン", "#80ff90");
  if (who) vmSay(who, pname(pid) + " sold you " + s[0] + " x" + n + " for " + pfmt(all) + " Coins", pname(pid) + " から " + s[0] + " を " + n + " 個、" + pfmt(all) + "コインで買い取りました", "#80ff90");
}

// ---- What the owner does -----------------------------------------------------------------------------------------
function vmWant(pid, m) {                                    // the item in the hand is the one the box buys
  var h = vmHand(pid), s = m.s[0];
  if (!h || h.odd) { vmSay(pid, "Hold the (normal) item that you want to buy.", "買い取りたいアイテム (特別でない物) を1つ手に持ってください。", "#ffd860"); return; }
  if (s && s[1] > 0 && s[0] !== h.name) { vmSay(pid, "Take the " + s[0] + " out first.", "先に " + s[0] + " を回収してください。", "#ff8080"); return; }
  m.s[0] = [h.name, s ? s[1] : 0, s ? s[2] : 10]; vmDirty(m); vmSlot(m, 0);
  vmSay(pid, "The box buys " + h.name + ". Put Coins in, they pay the sellers.", h.name + " を買い取ります。買取資金のコインを入れておいてください。", "#80ff90");
}
function vmFund(pid, m, n) {
  if (VM_FUND.indexOf(n) < 0) return;
  if (vmMoney(pid) < n) { vmNo(pid, "Not enough Coins: " + pfmt(vmMoney(pid)) + " / " + pfmt(n), "コインが足りません: " + pfmt(vmMoney(pid)) + " / " + pfmt(n)); return; }
  vmPay(pid, n); m.e += n; vmDirty(m); vmSlot(m, 0); if (VM.currencyMode !== "gold") savePhoneData(pid);
}
function vmSales(pid) { return vmOf(pid).reduce(function (n, m) { return n + (m.k === 2 ? 0 : m.e); }, 0); }
function vmCollectAll(pid) {                                 // the register: all sales, from everywhere. The Coins in buying boxes stay
  var had = vmSales(pid), n = 0;
  vmOf(pid).forEach(function (m) { if (m.k !== 2 && m.e > 0) n += vmCollect(pid, m, true); });
  if (n) { vmSay(pid, "Sales of your whole shop: +" + pfmt(n) + " Coins (fee " + pfmt(had - vmSales(pid) - n) + ")", "お店全部の売上 " + pfmt(n) + " コインを受け取りました (販売手数料 " + pfmt(had - vmSales(pid) - n) + ")", "#80ff90"); pSound(pid, "big"); }
  return n;
}
function vmWrite(pid, m, text) {
  text = snsClean(text, 24); if (!text) return;
  m.w = text; vmDirty(m); vmSlot(m, 0); vmSay(pid, "The sign says: " + text, "看板の文字: " + text, "#80ff90");
}
