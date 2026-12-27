// ============================================================================
// 08_vending_kinds.js  -  More things for the own shop, next to the vending machine (08_vending.js, same list VMS, m.k = number here)
//   1 showcase: one good behind glass   2 buying box: the owner buys an item from the others   3 gacha: one price, a random good out of 6 slots
//   4 sign: words above a post           5 register: right click = the sales of the whole shop at once
//   20 to 25: shelves with goods in the open (sell: their places [from the left, up, out, size]): hold an item, right click a place = it stands there. NPCs carry the goods to the register
//   6 to 11: more for the shop           12 to 19: for the building of a company (use: what a right click does, vmDo; the words on them: vmRows)
// The owner right clicks -> page in the app "shop". Others right click -> buy, sell, draw.
// ============================================================================
// size: wide high deep, body: blocks from the bottom, or at: [to the right, up, to the back, block] (0 = the color, 1 = the lamp of the shop), c: first color, none = it has no color. most: for one player, mesh: at most, pic: picture for BLOZON (without: made from the blocks)
// tag: the plates with words: [from the left, up, wide, high, size of the words]. col: color in BLOZON
function vmFill(w, h, j, b) { for (var L = [], i = 0; i < w * h; i++) L.push([i % w, Math.floor(i / w), j, b]); return L; }
function vmPlaces(w, v, h, out, z) { for (var L = [], i = 0; i < w * h; i++) L.push([i % w + 0.5, v + h - 1 - Math.floor(i / w), out, z]); return L; }      // from the top left
function vmSells(k) { return k < 2 || k === 3 || !!VM_KINDS[k].sell; }
var VM_CHAIR = "Black Concrete Slab|meta|rot1|bot";
var VM_KINDS = [
  { en: "Vending Machine", jp: "自販機", price: VM.PRICE, slots: 6, size: [2, 3, 2], c: 0, mesh: VM.MESHES },
  { en: "Showcase", jp: "ショーケース", price: 1200, slots: 1, size: [1, 2, 1], body: [0, "Glass"], c: 2, most: 8, mesh: 2, pic: [[0, -0.25, 0.6, 0.42, "#d0d4da"], [0, 0.2, 0.56, 0.48, "#a8dcf0"], [0, 0.16, 0.24, 0.24, "#40e0e8"]] },
  { en: "Buying Box", jp: "買取ボックス", price: 2000, slots: 1, size: [1, 2, 1], body: [0, "Yellow Concrete"], c: 1, most: 4, mesh: 2, pic: [[0, -0.2, 0.62, 0.5, "#2a50c0"], [0, 0.16, 0.62, 0.22, "#f0c830"], [0, 0.38, 0.22, 0.2, "#c8ccd4"]] },
  { en: "Gacha Machine", jp: "ガチャ", price: 3000, slots: 6, size: [1, 3, 1], body: [0, "Glass", 0], c: 0, most: 3, mesh: 2, pic: [[0, 0, 0.56, 0.94, "#c83030"], [0, 0.16, 0.44, 0.4, "#a8dcf0"], [0.06, 0.12, 0.16, 0.16, "#f0c830"], [-0.1, 0.18, 0.14, 0.14, "#40c060"]] },
  { en: "Shop Sign", jp: "看板", price: 500, slots: 1, size: [1, 2, 1], body: [0, 0], c: 3, most: 3, mesh: 1, pic: [[0, -0.24, 0.16, 0.46, "#8a5a30"], [0, 0.18, 0.84, 0.5, "#8a5a30"], [0, 0.18, 0.72, 0.38, "#ffe070"]] },
  { en: "Cash Register", jp: "レジ", price: 1500, slots: 1, size: [1, 1, 1], body: [0], c: 3, most: 2, mesh: 2, pic: [[0, -0.2, 0.76, 0.34, "#4a5060"], [0, 0.16, 0.44, 0.3, "#8a90a0"], [0, 0.18, 0.34, 0.18, "#40c060"]] },
  { en: "Price Board", jp: "値段ボード", price: 800, size: [1, 2, 1], body: [0, 0], c: 3, most: 3, mesh: 4, use: "goods", tag: [0.5, 1.82, 0.9, 0.36, 24], col: "#3a4a6a" },
  { en: "Open Lamp", jp: "営業ランプ", price: 600, size: [1, 2, 1], body: [0, 1], c: 2, most: 1, mesh: 1, use: "open", tag: [0.5, 0.75, 0.86, 0.34, 26], col: "#ffe070" },
  { en: "Crates", jp: "木箱の山", price: 400, size: [2, 2, 1], at: vmFill(2, 1, 0, "Crate").concat([[0, 1, 0, "Crate"]]), most: 6, mesh: 0, col: "#a9803f" },
  { en: "Potted Plant", jp: "観葉植物", price: 300, size: [1, 2, 1], body: ["Bricks", "Maple Leaves"], most: 8, mesh: 0, col: "#4f8f35" },
  { en: "Bench", jp: "ベンチ", price: 400, size: [2, 1, 1], at: vmFill(2, 1, 0, "Maple Slab|meta|rot1|bot"), most: 6, mesh: 0, col: "#b08a50" },
  { en: "Street Lamp", jp: "街灯", price: 500, size: [1, 4, 1], body: ["Cedar Fence", "Cedar Fence", "Cedar Fence", "Glow Lamp"], most: 6, mesh: 0, col: "#ffd860" },
  { en: "Reception Desk", jp: "受付カウンター", price: 3000, size: [3, 1, 1], at: [[0, 0, 0, "Block of Quartz"], [1, 0, 0, 0], [2, 0, 0, "Block of Quartz"]], c: 1, most: 2, mesh: 2, use: "info", txt: "受付 / RECEPTION", tag: [1.5, 0.8, 1.4, 0.3, 28], col: "#e8e4dc" },
  { en: "Company Sign", jp: "社名の大看板", price: 2500, size: [3, 2, 1], at: vmFill(3, 2, 0, 0), c: 1, most: 3, mesh: 1, use: "info", tag: [1.5, 1.5, 2.7, 1, 60], col: "#2a50c0" },
  { en: "Stock Monitor", jp: "株価モニター", price: 4000, size: [3, 2, 1], at: vmFill(3, 2, 0, "Black Concrete"), most: 3, mesh: 3, use: "stock", tag: [1.5, 1.8, 2.7, 0.5, 34], col: "#30e070" },
  { en: "President Desk", jp: "社長デスク", price: 5000, size: [3, 1, 2], at: vmFill(3, 1, 0, "Cedar Wood Planks").concat([[1, 0, 1, VM_CHAIR]]), most: 2, mesh: 1, use: "co", txt: "社長室 / PRESIDENT", tag: [1.5, 0.75, 1.3, 0.3, 26], col: "#74553a" },
  { en: "Meeting Table", jp: "会議テーブル", price: 3500, size: [3, 1, 4], at: vmFill(3, 1, 0, VM_CHAIR).concat(vmFill(3, 1, 1, "Block of Quartz"), vmFill(3, 1, 2, "Block of Quartz"), vmFill(3, 1, 3, VM_CHAIR)), most: 3, mesh: 0, col: "#c8ccd4" },
  { en: "Company Trophy", jp: "会社のトロフィー", price: 8000, size: [1, 2, 1], body: ["Block of Quartz", "Gold Trophy"], most: 1, mesh: 2, use: "rank", tag: [0.5, 0.85, 0.9, 0.3, 24], col: "#f0c830" },
  { en: "Company Safe", jp: "会社の金庫", price: 6000, size: [2, 2, 1], at: vmFill(2, 2, 0, "Block of Iron"), most: 1, mesh: 1, use: "money", txt: "金庫 / SAFE", tag: [1, 1.25, 0.8, 0.5, 28], col: "#a0a4ac" },
  { en: "File Shelf", jp: "資料の棚", price: 1200, size: [2, 3, 1], at: vmFill(2, 3, 0, "Bookshelf"), most: 4, mesh: 1, use: "books", txt: "決算書 / BOOKS", tag: [1, 1.7, 1.2, 0.3, 24], col: "#a07a48" },
  { en: "Goods Shelf", jp: "商品棚", price: 1800, size: [2, 2, 1], at: vmFill(2, 2, 0, "Maple Slab|meta|rot1|bot"), most: 6, sell: vmPlaces(2, 0.72, 2, -0.45, 0.42), col: "#b08a50" },
  { en: "Produce Stand", jp: "野菜・果物の台", price: 1500, size: [3, 1, 1], at: vmFill(3, 1, 0, "Crate"), most: 4, sell: vmPlaces(3, 1.24, 1, -0.45, 0.46), col: "#4f8f35" },
  { en: "Cold Case", jp: "冷蔵ケース", price: 3500, size: [2, 3, 1], at: vmFill(2, 1, 0, "White Concrete").concat([1, 2].reduce(function (L, h) { return L.concat([[0, h, 0, "Glass"], [1, h, 0, "Glass"]]); }, [])), most: 4, sell: vmPlaces(2, 1.45, 2, -0.45, 0.42), col: "#a8dcf0" },
  { en: "Weapon Wall", jp: "武器の壁掛け", price: 2500, size: [3, 2, 1], at: vmFill(3, 2, 0, "Cedar Wood Planks"), most: 3, sell: vmPlaces(3, 1.3, 1, 0.22, 0.46), col: "#8a5a3a" },
  { en: "Sale Wagon", jp: "特売ワゴン", price: 1000, size: [2, 1, 1], at: vmFill(2, 1, 0, 0), c: 0, most: 4, sell: vmPlaces(2, 1.24, 1, -0.45, 0.46), col: "#c83030" },
  { en: "Display Stand", jp: "展示台", price: 900, size: [1, 1, 1], body: ["Block of Quartz"], most: 8, sell: vmPlaces(1, 1.3, 1, -0.5, 0.56), col: "#e8e4dc" },
  { en: "Production Machine", jp: "製造機", price: 5000, slots: 4, size: [2, 2, 1], at: [[0, 0, 0, "Furnace"], [1, 0, 0, "Workbench"], [0, 1, 0, "Block of Iron"], [1, 1, 0, "Block of Iron"]], most: 4, mesh: 4, use: "make", tag: [1, 1.85, 1.9, 0.34, 26], col: "#6a3a90" }
];
VM_KINDS.forEach(function (K) { K.slots = K.slots || (K.sell || [1]).length; K.mesh = K.mesh || (K.sell || []).length; K.at = K.at || (K.body || []).map(function (b, h) { return [0, h, 0, b]; }); });
// The shelves of BLOZON for them: [English, Japanese, color, numbers]
[["SHOP FRONT", "", "", [6, 7, 25]], ["SHELVES", "売り場の棚", "#a0562a", [20, 21, 22, 23, 24]], ["SHOP DECOR", "店の飾り", "#4a8a3a", [8, 9, 10, 11]], ["OFFICE", "本社用品", "#2a5ac0", [12, 13, 14, 15]], ["OFFICE 2", "本社用品 2", "#5a4aa0", [16, 17, 18, 19]], ["FACTORY", "工場の機械", "#6a3a90", [26]]].forEach(function (q) {
  var L = q[3].map(function (k) { var K = VM_KINDS[k]; return [K.en, 1, K.price, K.jp, K.col, "v" + k]; }), c = BLOZON_CATS.filter(function (w) { return w.id === q[0]; })[0];
  if (c) c.items = c.items.concat(L); else BLOZON_CATS.push({ id: q[0], jp: q[1], color: q[2], items: L });
});
function vmShelf(k) { return BLOZON_CATS.filter(function (c) { return c.items.some(function (q) { return q[5] === "v" + (k || ""); }); })[0]; }
// What it is for: [English, Japanese]. "" = only nice to look at
var VM_HELP = {
  goods: ["It shows your goods and their prices", "お店の商品と値段を自動で表示します"], open: ["Right click: open / closed (no customers)", "右クリックで営業中と準備中を切り替え"],
  info: ["Right click: about your company, apply", "右クリックで会社の紹介と応募の画面"], stock: ["Right click: the stock market", "株価を表示。右クリックで株の売買"],
  make: ["Hold materials, right click: it works", "材料を持って右クリックで製造が始まります"],
  co: ["Right click: the page of the company", "会社の人が右クリックで会社の画面"], rank: ["It shows the rank of your company", "会社ランキングの順位を表示します"],
  money: ["Right click: Coins of the company", "会社の人が右クリックで会社のお金"], books: ["Right click: statements of the company", "会社の人が右クリックで決算書"]
}, VM_PUTS = ["Hold goods, right click a place on it", "商品を手に持って右クリックで並べます"], VM_NICE = ["More customers come to nice shops", "飾るほどNPCのお客さんが増えます"];
var VM_WORDS = ["いらっしゃいませ / WELCOME", "営業中 / OPEN", "セール中 / SALE", "買取中 / WE BUY", "準備中 / CLOSED"], VM_FUND = [100, 1000, 5000];

function vmHelp(k) { var K = VM_KINDS[k]; return K.sell ? VM_PUTS : VM_HELP[K.use] || VM_NICE; }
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
  var tap = function (id, text, i) { if (id === null) return; L.push(id); VM_IDS[id] = [m.id, i || 0]; vmTap(id, text); };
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
  } else if (VM_KINDS[k].sell) {
    VM_KINDS[k].sell.forEach(function (w, i) {
      s = m.s[i]; on = s && s[1] > 0;
      if (!s) { tap(vmBox(m, w[0], w[1] - w[3] / 2 + 0.04, w[2], 0.36, 0.05, 0.36, "#8a8f98"), "[商品を並べる / PUT GOODS]", i); return; }
      a = vmGoods(m, i, s[0], w); tap(a, on ? "[購入 / BUY] " + s[0] + " - " + pfmt(s[2]) + " Coins (残: " + s[1] + ")" : "[SOLD OUT] " + s[0], i); vmTag(a, on ? pfmt(s[2]) : "SOLD OUT", on ? "rgba(10,14,20,0.75)" : "rgba(110,10,16,0.85)", on ? "#ffe070" : null, s[0], 18);
    });
  } else if (k > 5) {
    b = VM_KINDS[k]; t = vmRows(m); m.key = JSON.stringify(t); n = b.tag;
    t.forEach(function (r, i) { a = vmBox(m, n[0], n[1] - i * (n[3] + 0.04), 0.03, n[2], n[3], 0.06, "#20242c"); tap(a, "[" + b.jp + " / " + b.en.toUpperCase() + "] " + m.n); vmTag(a, r[0], "rgba(10,14,20,0.85)", r[2] || "#ffe070", r[1], Math.max(14, Math.min(n[4], Math.floor(n[2] * 330 / (snsEm(r[0]) + (r[1] ? 1.3 : 0)))))); });
  } else {
    n = npcLine(m); t = n ? "[会計する / CHECK OUT] " + n : "[レジ / REGISTER] " + m.n;
    tap(vmBox(m, 0.5, 1.13, -0.5, 0.7, 0.26, 0.6, "#8a90a0"), t); a = vmBox(m, 0.5, 1.42, -0.6, 0.5, 0.32, 0.08, n ? "#ffb020" : "#30c060"); tap(a, t); vmTag(a, n ? "会計待ち / WAITING: " + n : "レジ / REGISTER", "rgba(10,14,20,0.75)", n ? "#ffe070" : null, null, 20);
  }
}

function vmRows(m) {                                         // the words on kinds 6 and up: [text, item in front of it, color]
  var K = VM_KINDS[m.k], u = K.use, c = u && coOfWho(m.o), n = c ? c.n : m.n, L = [], S, i, x;
  if (u === "goods") {
    VMS.forEach(function (q) { if (q.o === m.o && q.k !== 3 && vmSells(q.k)) q.s.forEach(function (s) { if (s && s[1] > 0 && !L.some(function (w) { return w[1] === s[0]; })) L.push([pfmt(s[2]), s[0]]); }); });
    return L.length ? L.slice(0, 4) : [["商品なし / NO GOODS"]];
  }
  if (u === "make") return mkRows(m);
  if (u === "open") return [m.w ? ["準備中 / CLOSED", null, "#ff9090"] : ["営業中 / OPEN", null, "#80ff90"]];
  if (u === "stock") {
    S = stockAll();
    for (i = 0; i < 3; i++) { x = S[(Math.floor(Date.now() / 10000) * 3 + i) % S.length]; u = stockChange(x.id); L.push([x.jp + " / " + x.id + "  " + pfmt(stockPrice(x.id)) + "  " + (u < 0 ? "" : "+") + u + "%", null, u < 0 ? "#ff8080" : "#80ff90"]); }
    return L;
  }
  if (u === "rank") return c ? [[n], ["第" + (coRank().indexOf(c) + 1) + "位 / RANK " + (coRank().indexOf(c) + 1), null, "#ffffff"]] : [["会社なし / NO COMPANY"]];
  return u === "info" ? (K.txt ? [[K.txt, null, "#ffffff"]] : []).concat([[n]]) : K.txt ? [[K.txt]] : [];
}
function vmLive() { VMS.forEach(function (m) { if (m.ids && VM_KINDS[m.k].use && JSON.stringify(vmRows(m)) !== m.key) { vmHide(m); vmShowKind(m); } }); }      // prices, stocks and ranks change

// ---- Putting up: a plate on the ground shows where, right click puts it there ------------------------------------------
var VM_PUT = {}, VM_PUT_MS = 180000;                         // { player: { k, until, at: block, bad, id: mesh of the plate, look } }
function vmPutStart(pid, k) {
  vmLoad(); twLoad();
  if (!vmMay(pid, k)) return false;
  vmPutEnd(pid); VM_PUT[pid] = { k: k, until: Date.now() + VM_PUT_MS, at: null, bad: 2, id: null, look: 0 };
  closePhone(pid, true);
  vmSay(pid, "Look at the ground of your own land and right click the green place. Opening the phone = stop.", "自分の土地の地面を見て、緑の所を右クリックすると" + VM_KINDS[k].jp + "を置けます。スマホを開くとやめます。", "#ffd860");
  return true;
}
function vmPutEnd(pid) { var q = VM_PUT[pid]; if (q) { vmDrop(q.id); delete VM_PUT[pid]; } }
function vmPutSpot(pid) {                                    // free block over the ground that is looked at, or null
  var g = phoneGaze(pid), last = "", i, x, y, z;
  if (!g) return null;
  for (i = 2; i < 45; i++) {                                 // up to 9 blocks far
    x = Math.floor(g.o[0] + g.dir[0] * i * 0.2); y = Math.floor(g.o[1] + g.dir[1] * i * 0.2); z = Math.floor(g.o[2] + g.dir[2] * i * 0.2);
    if (last === x + "," + y + "," + z) continue;
    last = x + "," + y + "," + z;
    if (!VM_FREE.test(blockAt(x, y, z).split("|")[0])) return [x, y + 1, z];
  }
  return null;
}
function vmPutLook(pid) {                                    // looks again, moves the plate
  var q = VM_PUT[pid], at = vmPutSpot(pid), A = at && vmAim(pid, q.k, at), K = VM_KINDS[q.k], key, p;
  q.at = at; q.bad = A ? A.bad : 2;
  if (!at) { vmDrop(q.id); q.id = null; q.key = ""; return; }
  key = q.bad + ""; p = vmPoint(A.m, K.size[0] / 2, 0.04, -K.size[2] / 2);
  if (q.id === null || q.key !== key) {
    vmDrop(q.id); q.key = key; q.id = vmMesh("Box", { width: K.size[0], height: 0.12, depth: K.size[2], diffuseColor: pColor(q.bad ? "#ff4040" : "#30ff70"), emissiveColor: pColor(q.bad ? "#c02020" : "#20c050") }, p, p[1]);
    if (q.id === null) return;
    vmAll(q.id, "canSee", false); pEnt(pid, q.id, "canSee", true); pEnt(pid, q.id, "canAttack", false);
    pEnt(pid, q.id, "nameTagInfo", { backgroundColor: "rgba(10,14,20,0.85)", content: [{ str: q.bad === 2 ? VM_KINDS[q.k].use === "make" ? tl(pid, "Only on land with the use FACTORY", "用途が「工場」の自分の土地だけ") : tl(pid, "Not your land", "自分の土地ではありません") : q.bad ? tl(pid, "Something is in the way", "じゃまな物があります") : tl(pid, "Right click: put it here", "右クリックでここに置く"), style: { color: q.bad ? "#ff9090" : "#80ffa0", fontSize: "26px", fontWeight: "700" } }] });
  } else apiTry("setPosition", q.id, p[0], p[1], p[2]);
}
function vmPutTick(now) {
  for (var pid in VM_PUT) {
    var q = VM_PUT[pid];
    if (PHONES[pid] || now > q.until) { vmPutEnd(pid); vmSay(pid, "Stopped. Start again in the app My Shop.", "設置をやめました。「お店」アプリからやり直せます。", "#c0c8d8"); continue; }
    if (now - q.look >= 150) { q.look = now; vmPutLook(pid); }
  }
}
function vmPutClick(pid) {                                   // true = the click was for this. Where it can not stand everything works as always
  var q = VM_PUT[pid], now = Date.now();
  if (!q) return false;
  vmPutLook(pid);
  if (!q.at || q.bad) return false;
  if (now - (VM_CLICK[pid] || 0) < 400) return true;
  VM_CLICK[pid] = now;
  if (vmPlace(pid, q.k, q.at)) { vmPutEnd(pid); pSound(pid, "big"); }
  return true;
}

// ---- Right click ------------------------------------------------------------------------------------------------
function vmUse(pid, m, i) {
  var h, s = m.s[i], c;
  if (m.k === 5 && npcScan(pid, m)) return;                  // a customer waits: whoever stands at the register does it
  if (VM_KINDS[m.k].sell) {
    h = vmHand(pid); c = coOfWho(m.o);
    if (h && !h.odd && (!s || s[1] <= 0 || s[0] === h.name) && (vmMine(pid, m) || c && coOf(pid) && coOf(pid).id === c.id)) vmStock(pid, m, i, 0); else vmBuy(pid, m, i);      // the people of the company help
    return;
  }
  if (m.k > 5) { vmDo(pid, m); return; }
  if (m.k === 5 && vmMine(pid, m)) { if (!vmCollectAll(pid)) vmOpen(pid, m); return; }
  if (vmMine(pid, m) || m.k > 3) { vmOpen(pid, m); return; }
  if (m.k === 1) vmBuy(pid, m, 0); else if (m.k === 2) vmSellTo(pid, m); else vmDraw(pid, m);
}
function vmDo(pid, m) {                                      // kinds 6 and up
  var u = VM_KINDS[m.k].use, c = coOfWho(m.o), me = coOf(pid);
  if (u === "open" && vmMine(pid, m)) {
    m.w = m.w ? "" : "1"; vmDirty(m); vmBuild(m); vmSlot(m, 0); pSound(pid);
    if (m.w) vmSay(pid, "Closed. No customers come until you open again.", "準備中にしました。営業中に戻すまでNPCのお客さんは来ません。", "#ffd860"); else vmSay(pid, "Open! Customers are welcome.", "営業中にしました。お客さんが来ます。", "#80ff90");
  } else if (u === "make") mkClick(pid, m);
  else if (u === "stock") ecoOpen(pid, u);
  else if (u === "rank") ecoOpen(pid, "eco", { view: u });
  else if (!u || u === "goods" || u === "open") vmOpen(pid, m);
  else if (!c) { if (vmMine(pid, m)) ecoOpen(pid, "eco", { view: "co" }); else vmOpen(pid, m); }
  else if (u === "info") ecoOpen(pid, "eco", { view: u, info: c.id, from: "board" });
  else if (me && me.id === c.id) ecoOpen(pid, "eco", { view: u });
  else vmNo(pid, "Only for the people of " + c.n + ".", c.n + " の人だけが使えます。");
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
