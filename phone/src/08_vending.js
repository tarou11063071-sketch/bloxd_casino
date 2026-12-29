// ============================================================================
// 08_vending.js  -  Vending machines: the body is made of blocks, the goods and the buttons of meshes
// ----------------------------------------------------------------------------
// Body 2 wide x 3 high x 2 deep, real blocks: seen from far away, 0 meshes. Front: glass (2 high) and a dark opening at the bottom.
// Meshes only while a player is within VM.NEAR blocks, looked at every VM.STREAM_MS: 6 goods + 6 buttons + 1 MANAGE = 13, and one more while something falls.
// The nearest machines come first; how many at once depends on what the open phones leave over (vmRoom).
// Putting up: PUT in the app "shop" (or in BLOZON after buying), then right click the ground of the own land (vmPutStart, 08_vending_kinds.js). Machines are bought in BLOZON (04_cblozon.js), at most VM.maxPerPlayer.
// Other things for a shop (VM_KINDS, 08_vending_kinds.js): showcase, buying box, gacha, sign, register. Same list, same saving, m.k = which kind.
// Buying: right click a green button. Everything for the owner is in the phone app "shop" (09_shop_app.js); the button MANAGE opens it.
// Saved for the world: "vm_list" = "1,2,5", "vm:<id>" = one machine. Sales wait in the machine, also while the owner is away.
// ============================================================================
var VM = {
  currencyMode: "phone",        // "phone" = Coins of the phone, "gold" = the item GOLD_ITEM of the inventory
  GOLD_ITEM: "Gold Coin",
  maxPerPlayer: 5, needLand: true, PRICE: 1000,
  NEAR: 16, STREAM_MS: 500, MESHES: 13, KEEP: 56,      // KEEP: meshes that stay free for machines while many phones are open
  FALL_MS: 600, STOCK: 999, PRICE_MOST: 1000000, PRESETS: [5, 10, 25, 50, 100, 500]
};
var VM_COLORS = [["Red Concrete", "RED", "赤", "#c83030"], ["Blue Concrete", "BLUE", "青", "#2a50c0"], ["White Concrete", "WHITE", "白", "#d0d4da"], ["Black Concrete", "BLACK", "黒", "#22242a"], ["Block of Gold", "GOLD", "ゴールド", "#e8b923"]];
var VM_TRAY = "Black Concrete", VM_FRONT = [[0, 1], [1, 0], [0, -1], [-1, 0]];
var VM_U = [0.38, 1, 1.62], VM_V = [2.42, 1.44];              // middle of the goods: from the left edge, from the ground
// m = { id, x, y, z: block at the front left at the bottom, f: front, c: color, o: owner id, n: owner, s: 6 slots [item, amount, price] or 0, e: sales, t: sold }
var VMS = [], VM_CELL = {}, VM_IDS = {}, VM_MESH = 0, VM_AT = 0, VM_FALL = [], VM_SAVE = {}, VM_LOADED = false, VM_CLICK = {}, VM_NOBLOCK = {}, VM_KEPT = "", VM_TURN = 0;

function vmSay(pid, en, jp, color) { pmsg(pid, "[" + tl(pid, "VENDING", "自販機") + "] " + tl(pid, en, jp), color); }
function vmFind(id) { for (var i = 0; i < VMS.length; i++) if (VMS[i].id === id) return VMS[i]; return null; }
function vmOf(pid) { var o = snsWho(pid); return VMS.filter(function (m) { return m.o === o; }); }
function vmOwner(m) { return snsOnline(m.o); }
function vmMine(pid, m) { return !!m && m.o === snsWho(pid); }
function vmMost(pid, k) { return k ? VM_KINDS[k].most : VM.maxPerPlayer + (ecoJob(pid) === "merchant" ? ECO.JOB_VM : 0) + (coOf(pid) ? ECO.PERK_VM + (coOf(pid).o === snsWho(pid) ? ECO.PERK_BOSS : 0) : 0); }
function vmHas(pid, k) { var d = PD(pid), q = "vm_own" + (k || ""); d.vmOwn = d.vmOwn || {}; if (d.vmOwn[q] === undefined) d.vmOwn[q] = Number(dbGetP(pid, q)) || 0; return d.vmOwn[q]; }
function vmCount(pid, k) { return vmOf(pid).filter(function (m) { return m.k === (k || 0); }).length; }
function vmName(pid, k) { return tl(pid, VM_KINDS[k || 0].en, VM_KINDS[k || 0].jp); }
function vmGive(pid, k) {                                     // bought in BLOZON -> 1 = done
  var n = vmHas(pid, k);
  if (n >= vmMost(pid, k)) { vmSay(pid, "You have " + n + " of them already, that is the most.", vmName(pid, k) + "は1人 " + n + " 個までです。", "#ff8080"); return 0; }
  shopApp(pid); PD(pid).vmOwn["vm_own" + (k || "")] = n + 1; dbSetP(pid, "vm_own" + (k || ""), n + 1);
  vmSay(pid, "Press PUT IT UP, then right click the ground of your own land.", "「置く場所を選ぶ」を押して、自分の土地の地面を右クリックすると置けます。", "#ffd860");
  return 1;
}

// ---- Money ------------------------------------------------------------------------------------------------
function vmMoney(pid) { return VM.currencyMode === "gold" ? Number(apiTry("getInventoryItemAmount", pid, VM.GOLD_ITEM)) || 0 : PD(pid).coins; }
function vmPay(pid, n) {                                     // n < 0: gets it. -> how much really moved
  var d = PD(pid), had;
  if (VM.currencyMode !== "gold") { d.coins = d.coins - n; return n; }
  if (n < 0) { had = blozonDeliver(pid, VM.GOLD_ITEM, -n); return -had; }
  apiTry("removeItemName", pid, VM.GOLD_ITEM, n); return n;
}

function vmBack(pid, n, gone) {                               // Coins back. Gold Coins that do not fit (or the player left) wait until there is room
  if (VM.currencyMode === "gold" && !gone) n += vmPay(pid, -n);
  else if (VM.currencyMode !== "gold") { vmPay(pid, -n); n = 0; }
  if (n > 0) dbSetP(pid, "vm_due", (Number(dbGetP(pid, "vm_due")) || 0) + n);
}
function vmDue(pid) {
  var n = Number(dbGetP(pid, "vm_due")) || 0, got;
  if (n <= 0 || apiTry("inventoryIsFull", pid) === true) return;
  got = -vmPay(pid, -n); if (got > 0) { dbSetP(pid, "vm_due", n - got); vmSay(pid, "Back to you: " + pfmt(got) + " Coins", pfmt(got) + " コインを返しました"); }
}

// ---- Place in the world --------------------------------------------------------------------------------
function vmAxes(m) { var F = VM_FRONT[m.f]; return { F: F, R: [-F[1], F[0]] }; }      // front, right (for who stands before it)
function vmCells(m) {                                        // [x, y, z, block]
  var A = vmAxes(m), L = [], i, j, k;
  if (m.k) return VM_KINDS[m.k].at.map(function (q) { return [m.x + A.R[0] * q[0] - A.F[0] * q[2], m.y + q[1], m.z + A.R[1] * q[0] - A.F[1] * q[2], q[3] === 1 ? m.w ? "Dim Lamp Off" : "Glow Lamp" : q[3] || VM_COLORS[m.c][0]]; });
  for (k = 0; k < 3; k++) for (i = 0; i < 2; i++) for (j = 0; j < 2; j++) L.push([m.x + A.R[0] * i - A.F[0] * j, m.y + k, m.z + A.R[1] * i - A.F[1] * j, j ? VM_COLORS[m.c][0] : k ? "Glass" : VM_TRAY]);
  return L;
}
function vmPoint(m, u, v, out) {                             // u from the left edge, v from the ground, out in front of the glass
  var A = vmAxes(m), a = u - 0.5, b = 0.5 + out;
  return [m.x + 0.5 + A.R[0] * a + A.F[0] * b, m.y + v, m.z + 0.5 + A.R[1] * a + A.F[1] * b];
}
function vmMark(m, on) { vmCells(m).forEach(function (c) { var k = c[0] + "," + c[1] + "," + c[2]; if (on) VM_CELL[k] = m.id; else delete VM_CELL[k]; }); }
function vmBuild(m) { vmCells(m).forEach(function (c) { apiTry("setBlock", c[0], c[1], c[2], c[3]); }); }
// Blocks of a machine that are missing or others (broken while the saved data was still being loaded, another copy of the world): they are set again when somebody is near
var VM_FIX = 0;
function vmRepair(now) {
  for (var P = onlineIds().map(camPos), i = 0, n = 0, m; i < VMS.length && n < 3; i++) {
    m = VMS[VM_FIX++ % VMS.length];
    if (now < (m.fix || 0) || !P.some(function (p) { return p && Math.abs(p[0] - m.x) < 48 && Math.abs(p[2] - m.z) < 48; })) continue;
    n++; m.fix = now + 5000; m.odd = m.odd || {};
    vmCells(m).forEach(function (c, j) {
      var b = blockAt(c[0], c[1], c[2]);
      if (/unloaded/i.test(b) || b.split("|")[0] === c[3].split("|")[0] || m.odd[j + b] > 3 || apiTry("isBlockInLoadedChunk", c[0], c[1], c[2]) === false) return;
      m.odd[j + b] = /^(Air|)$/.test(b) ? 0 : (m.odd[j + b] || 0) + 1; apiTry("setBlock", c[0], c[1], c[2], c[3]);      // the game has another name for it: not for ever
    });
  }
}
function vmAtBlock(x, y, z) { var id = x === undefined || x === null ? 0 : VM_CELL[Math.floor(x) + "," + Math.floor(y) + "," + Math.floor(z)]; return id ? vmFind(id) : null; }

// ---- Saving ---------------------------------------------------------------------------------------------
function vmDirty(m) { VM_SAVE[m.id] = true; }
function vmFlush() { if (VM_LOADED) for (var k in VM_SAVE) { var m = vmFind(Number(k)); delete VM_SAVE[k]; dbSetP(null, "vm:" + k, m ? JSON.stringify([m.x, m.y, m.z, m.f, m.c, m.o, m.n, m.s, m.e, m.t, m.k, m.w]) : ""); } }
function vmList() { if (VM_LOADED) dbSetP(null, "vm_list", VMS.map(function (m) { return m.id; }).join(",")); }
var VM_T0 = 0;
function vmLoad() {
  if (VM_LOADED) return;
  if (typeof dbRaw(null, "vm_list") !== "string" && (!onlineIds().length || Date.now() - (VM_T0 = VM_T0 || Date.now()) < 20000)) return;      // may come late
  var n = VMS.length, now = Date.now();
  if (now - (VM_T0 = VM_T0 || now) < 20000 && String(dbGetP(null, "vm_list") || "").split(",").some(function (id) { return id && !dbHas(null, "vm:" + id); })) return;      // the list is there, a machine of it not yet
  VM_LOADED = true;
  (dbGetJSON(null, "vm_mesh", null) || []).forEach(function (id) { if (!PMESH[id]) psafe(function () { api.deleteMeshEntity(id); }, null); });      // left from an earlier run of the code
  String(dbGetP(null, "vm_list") || "").split(",").forEach(function (id) {
    var q = id && dbGetJSON(null, "vm:" + id, null), m;
    if (!q || !q.length) return;
    if (q[10] === 26) { (q[7] || []).forEach(function (s) { if (s && s[1] > 0) ecoBoxAdd(q[5], 0, s[0], s[1]); }); vmCells({ x: q[0], y: q[1], z: q[2], f: q[3], k: 18 }).forEach(function (c) { apiTry("setBlock", c[0], c[1], c[2], "Air"); }); dbSetP(null, "vm:" + id, ""); return; }      // production machine of an older version: 2 x 2 like number 18
    m = { id: Number(id), x: q[0], y: q[1], z: q[2], f: q[3], c: q[4] || 0, o: q[5], n: q[6], s: q[7], e: q[8] || 0, t: q[9] || 0, k: VM_KINDS[q[10]] ? q[10] : 0, w: q[11] || "" };
    VMS.push(m); vmMark(m, true);
  });
  if (n) vmList();                                           // put up while the list was missing
}
function vmKeep() {                                          // ids of the meshes that exist, for the next start of the code
  if (!VM_LOADED) return;
  var s = JSON.stringify(Object.keys(VM_IDS).concat(VM_FALL.map(function (q) { return q.id; }).filter(function (i) { return i !== null; }), Object.keys(VM_PUT).map(function (p) { return VM_PUT[p].id; }).filter(function (i) { return i !== null; })));
  if (s !== VM_KEPT) { VM_KEPT = s; dbSetP(null, "vm_mesh", s); }
}

// ---- Set up, take away ------------------------------------------------------------------------------------
function vmMay(pid, k) {                                     // is there one left to put up? Says why not
  var K = VM_KINDS[k], n = vmCount(pid, k);
  if (n >= vmMost(pid, k)) { vmSay(pid, "At most " + n + " of them.", "設置できるのは1人 " + n + " 個までです。", "#ff8080"); return false; }
  if (n >= vmHas(pid, k)) { vmSay(pid, "Buy it first: phone > BLOZON > " + vmShelf(k).id + " > " + K.en + " (" + pfmt(K.price) + " Coins)", "先に" + K.jp + "を購入してください: スマホの BLOZON >「" + vmShelf(k).jp + "」(" + pfmt(K.price) + "コイン)", "#ffd860"); return false; }
  return true;
}
function vmAim(pid, k, at) {                                 // at: free block over the ground, front left. -> { m, bad: 0 | 1 blocks in the way | 2 not the own land }
  var K = VM_KINDS[k], f = phoneFacing(pid).f, me = onlineIds().map(camPos), bad = 0, i, m;
  m = { f: 0, c: K.c === undefined ? 3 : K.c, o: snsWho(pid), n: pname(pid), s: new Array(K.slots).fill(0), e: 0, t: 0, k: k, w: k === 4 ? VM_WORDS[0] : "", x: at[0], y: at[1], z: at[2] };
  for (i = 0; i < 4; i++) if (VM_FRONT[i][0] === -f[0] && VM_FRONT[i][1] === -f[1]) m.f = i;      // it looks at the player
  vmCells(m).forEach(function (c) {
    if (!VM_FREE.test(blockAt(c[0], c[1], c[2]).split("|")[0]) || me.some(function (p) { return p && Math.abs(p[0] - c[0] - 0.5) < 0.8 && Math.abs(p[2] - c[2] - 0.5) < 0.8 && p[1] > c[1] - 1.8 && p[1] < c[1] + 1; })) bad = bad || 1;
    i = twPlotAt(c[0], c[2]); if (VM.needLand && !twUse(pid, i) && !(coLand(i) && twBuilder(pid, i))) bad = 2;
  });
  return { m: m, bad: bad };
}
var VM_FREE = /^(Air|)$|tall grass|flower/i;
function vmPlace(pid, kind, at) {
  var K = VM_KINDS[kind], A, m, i, id = VM_LOADED ? 1 : 10000;                    // the numbers of the old ones are not known yet
  if (!vmMay(pid, kind)) return null;
  A = vmAim(pid, kind, at); m = A.m;
  if (A.bad === 2) { vmSay(pid, "It can only stand on your own land. /land to buy some.", K.jp + "は自分の土地にだけ置けます。土地は /land で購入できます。", "#ff8080"); return null; }
  if (A.bad) { vmSay(pid, "Something is in the way (" + K.size.join(" x ") + " must be free: wide, high, deep).", "ブロックや人がじゃまで置けません (幅" + K.size[0] + "・高さ" + K.size[1] + "・奥行" + K.size[2] + "の空きが必要です)。", "#ff8080"); return null; }
  for (i = 0; i < VMS.length; i++) id = Math.max(id, VMS[i].id + 1);
  m.id = id; VMS.push(m); vmMark(m, true); vmBuild(m); vmDirty(m); vmFlush(); vmList(); VM_AT = 0;
  if (kind > 5) vmSay(pid, K.en + " is up. " + vmHelp(kind)[0] + ".", K.jp + "を設置しました。" + vmHelp(kind)[1] + "。", "#80ff90");
  else if (kind) vmSay(pid, K.en + " " + id + " is up. Right click it to set it up.", K.jp + id + "号を設置しました。右クリックすると設定できます。", "#80ff90");
  else vmSay(pid, "Machine " + id + " is up. Right click MANAGE at the bottom right to fill it.", "自販機" + id + "号を設置しました。右下の[管理]ボタンを右クリックして商品を入れてください。", "#80ff90");
  return m;
}
function vmRemove(pid, m) {                                  // goods and sales go back to the owner first
  for (var i = 0; i < 6; i++) if (m.s[i] && m.s[i][1] > 0 && !vmTake(pid, m, i)) { vmSay(pid, "Make room in your inventory first.", "持ち物に空きを作ってから撤去してください。", "#ff8080"); return false; }
  if (m.e > 0) vmCollect(pid, m);
  if (m.e > 0) return false;
  for (i = VM_FALL.length; i--;) if (VM_FALL[i].m === m) return false;
  vmHide(m); vmMark(m, false); vmCells(m).forEach(function (c) { apiTry("setBlock", c[0], c[1], c[2], "Air"); });
  VMS.splice(VMS.indexOf(m), 1); vmDirty(m); vmFlush(); vmList();
  vmSay(pid, VM_KINDS[m.k].en + " " + m.id + " is put away. You can put it up again from the app My Shop.", VM_KINDS[m.k].jp + m.id + "号を撤去しました。「お店」アプリからまた置けます。", "#80ff90");
  return true;
}
function vmPaint(m, c) { m.c = c; vmDirty(m); vmBuild(m); }

// ---- What the owner does --------------------------------------------------------------------------------------
function vmHand(pid) {                                       // what is held: { i: place, name, n, odd: a special item }
  var i = apiTry("getSelectedInventorySlotI", pid), it = typeof i === "number" ? apiTry("getItemSlot", pid, i) : null, h = apiTry("getHeldItem", pid), a, k, odd = false;
  if (!h || !h.name) return null;
  a = it && it.attributes; for (k in a || {}) if (a[k] && (typeof a[k] !== "object" || Object.keys(a[k]).length)) odd = true;
  return { i: i, name: h.name, n: h.amount === null || h.amount === undefined ? 1 : h.amount < 0 ? VM.STOCK : h.amount, odd: odd };
}
function vmGrab(pid, name, n) {                              // out of the inventory -> only what really left it
  var was = apiTry("getInventoryItemAmount", pid, name), now; apiTry("removeItemName", pid, name, n); now = apiTry("getInventoryItemAmount", pid, name);
  return typeof was === "number" && was >= 0 && typeof now === "number" ? Math.min(n, was - now) : n;
}
function vmStock(pid, m, i, n) {                             // n items out of the hand into the slot; 0 = all
  var h = vmHand(pid), s = m.s[i];
  if (!h) { vmSay(pid, "Hold the item that you want to sell.", "売りたいアイテムを手に持ってください。", "#ffd860"); return false; }
  if (h.odd) { vmSay(pid, "Items with a name or an enchantment can not be sold here.", "名前や効果の付いた特別なアイテムは入れられません。", "#ff8080"); return false; }
  if (ecoNeedLic(h.name) && !ecoLic(pid)) { vmSay(pid, h.name + " needs a business license: Town Hall, green counter (" + pfmt(ECO.LIC) + " Coins)", h.name + " の販売には営業許可証が必要です。役場の緑のカウンターで購入できます (" + pfmt(ECO.LIC) + "コイン)", "#ff8080"); return false; }
  if (s && s[1] > 0 && s[0] !== h.name) { vmSay(pid, "This slot still has " + s[0] + ". Take it out first.", "この枠には " + s[0] + " が残っています。先に回収してください。", "#ff8080"); return false; }
  if (!s || s[0] !== h.name) s = [h.name, 0, m.k === 3 ? vmGachaPrice(m) : s ? s[2] : m.k ? npcGuide(h.name) : 10];
  n = Math.min(n || h.n, h.n, VM.STOCK - s[1]);
  if (n <= 0) { vmSay(pid, "The slot is full.", "この枠はいっぱいです。", "#ff8080"); return false; }
  n = vmGrab(pid, h.name, n); if (n <= 0) return false;
  s[1] += n; m.s[i] = s; vmDirty(m); vmSlot(m, i);
  vmSay(pid, s[0] + " +" + n + " (stock " + s[1] + ")", s[0] + " を " + n + " 個補充しました (在庫 " + s[1] + ")", "#80ff90");
  return true;
}
function vmTake(pid, m, i) {                                 // stock back into the inventory. true = the slot is empty now
  var s = m.s[i], got;
  if (!s || s[1] <= 0) return true;
  got = blozonDeliver(pid, s[0], s[1]); s[1] -= got; vmDirty(m); vmSlot(m, i);
  if (got) vmSay(pid, s[0] + " x" + got + " taken out", s[0] + " を " + got + " 個回収しました", "#80ff90");
  return s[1] <= 0;
}
function vmPrice(pid, m, i, n) {
  if (!m.s[i]) { vmSay(pid, "Put an item in first.", "先に商品を入れてください。", "#ffd860"); return false; }
  if (!(n >= 1 && n <= VM.PRICE_MOST)) { vmSay(pid, "The price must be 1 to " + pfmt(VM.PRICE_MOST), "価格は 1 から " + pfmt(VM.PRICE_MOST) + " までです。", "#ff8080"); return false; }
  m.s[i][2] = n = Math.floor(n); if (m.k === 3) m.s.forEach(function (s) { if (s) s[2] = n; });      // gacha: one price for everything
  vmDirty(m); vmSlot(m, i); return true;
}
function vmCollect(pid, m, quiet) {                          // the Coins of a buying box are the owner's own: no fee
  var fee = m.k === 2 || VM.currencyMode === "gold" || ecoJob(pid) === "merchant" || coOf(pid) ? 0 : Math.floor(m.e * ECO.VM_FEE), got = m.e > fee ? -vmPay(pid, fee - m.e) : 0;
  m.e -= got + (got ? fee : 0); vmDirty(m);
  if (got) {
    if (!quiet) vmSay(pid, (m.k === 2 ? "Back: +" : "Sales: +") + pfmt(got) + " Coins" + (fee ? " (fee " + pfmt(fee) + ")" : ""), (m.k === 2 ? "入れたコイン " : "売上 ") + pfmt(got) + " コインを受け取りました" + (fee ? " (販売手数料 " + pfmt(fee) + ")" : ""), "#80ff90"); if (!quiet) pSound(pid, "big");
    if (VM.currencyMode !== "gold") { ecoFundAdd(fee); if (m.k !== 2) ecoHold(pid, got); }
  }
  if (m.e > 0) vmSay(pid, "No room for the rest.", "残りは持ち物に入りませんでした。", "#ff8080");
  return got;
}

// ---- Buying -----------------------------------------------------------------------------------------------------
function vmSound(m, name, vol, rate) { var p = vmPoint(m, 1, 1, 0); onlineIds().forEach(function (q) { var c = camPos(q); if (c && camFar(c, p) < VM.NEAR) apiTry("playSound", q, name, vol, rate, { playerIdOrPos: p, maxHearDist: VM.NEAR }); }); }
function vmNo(pid, en, jp) { apiTry("playSound", pid, "wood1", 0.5, 0.6); vmSay(pid, en, jp, "#ff8080"); }
function vmBuy(pid, m, i) {
  var s = m.s[i], who = vmOwner(m), full;
  if (vmMine(pid, m)) { vmOpen(pid, m, i); return; }
  if (!s) { vmNo(pid, "Nothing is sold here.", "この枠には商品がありません。"); return; }
  if (s[1] <= 0) { vmNo(pid, "[SOLD OUT] " + s[0], "[SOLD OUT] " + s[0] + " は売り切れです。"); return; }
  if (vmMoney(pid) < s[2]) { vmNo(pid, "Not enough Coins: " + pfmt(vmMoney(pid)) + " / " + pfmt(s[2]), "コインが足りません: " + pfmt(vmMoney(pid)) + " / " + pfmt(s[2])); return; }
  if (VM_FALL.some(function (q) { return q.pid === pid; })) return;      // one after the other
  full = apiTry("inventoryIsFull", pid) === true && !(apiTry("getInventoryItemAmount", pid, s[0]) > 0);
  if (full) { vmNo(pid, "Your inventory is full.", "持ち物がいっぱいです。"); return; }
  vmPay(pid, s[2]); s[1]--; m.e += s[2]; m.t++; vmDirty(m); vmSlot(m, i);
  VM_FALL.push({ pid: pid, m: m, i: i, name: s[0], price: s[2], at: Date.now(), id: !m.k && VM_MESH < vmRoom() + 1 ? vmGoods(m, i, s[0]) : null });
  vmSound(m, "uiClick", 0.7, 1);
  if (who) { pmsg(who, "[" + tl(who, "VENDING", "自販機") + "] " + tl(who, pname(pid) + " bought " + s[0] + " for " + pfmt(s[2]) + " Coins!", pname(pid) + " が " + s[0] + " を " + pfmt(s[2]) + " Coins で購入しました！"), "#80ff90"); }
}
function vmFallEnd(q, undo) {
  var s = q.m.s[q.i], k = VM_FALL.indexOf(q), got;
  if (k >= 0) VM_FALL.splice(k, 1);
  if (q.id !== null) vmDrop(q.id);
  got = undo ? 0 : blozonDeliver(q.pid, q.name, 1);
  if (got) { vmSound(q.m, "wood1", 0.6, 1.3); vmSay(q.pid, q.name + " (-" + pfmt(q.price) + " Coins)", q.name + " を購入しました (-" + pfmt(q.price) + "コイン)", "#80ff90"); statAdd(q.pid, "spent", q.price); return; }
  vmBack(q.pid, q.price, undo); q.m.e = Math.max(0, q.m.e - q.price); q.m.t--;      // it did not arrive: as if nothing had happened
  if (s && s[0] === q.name) s[1]++;
  vmDirty(q.m); vmSlot(q.m, q.i);
  if (!undo) vmNo(q.pid, "No room in your inventory. Coins are back.", "持ち物に入らなかったため、コインを返しました。");
}
function vmFallTick(now) {
  for (var i = VM_FALL.length; i--;) {
    var q = VM_FALL[i], t = (now - q.at) / VM.FALL_MS, u = VM_U[q.i % 3], v = VM_V[Math.floor(q.i / 3)];
    if (t >= 1) { vmFallEnd(q); continue; }
    if (q.id === null) continue;
    var a = Math.min(1, t / 0.75), p = vmPoint(q.m, u + (0.8 - u) * a, v + (0.5 - v) * a * a, t < 0.75 ? 0.12 : 0.12 + (t - 0.75) * 1.2);      // it falls behind the glass edge and rolls out of the opening
    apiTry("setPosition", q.id, p[0], p[1] - (VM_MID() ? 0 : 0.15), p[2]);
  }
}

// ---- Meshes ------------------------------------------------------------------------------------------------------
var VM_MIDDLE = null;
function VM_MID() { if (VM_MIDDLE === null) VM_MIDDLE = String(dbGetP(null, PHONE_CONFIG.DB_LETTERS) || "").charAt(0) === "c"; return VM_MIDDLE; }      // where the game puts a block mesh: its middle or its bottom (asked by the phone)
function vmRoom() {                                          // meshes for all machines together
  var n = 0, k; for (k in PHONES) n++;
  return PHONE_CROWD || n > 3 ? VM.KEEP : Math.max(VM.KEEP, 380 - n * 98 - (PMESH_COUNT - VM_MESH > n * 98 ? 60 : 0));
}
function vmDrop(id) { if (id === null || id === undefined) return; delete VM_IDS[id]; VM_MESH--; PMESH_COUNT = Math.max(0, PMESH_COUNT - 1); return apiTry("deleteMeshEntity", id); }
function vmMesh(type, opts, p, y) {
  if (PMESH_COUNT >= PHONE_CONFIG.TOTAL_MESH_LIMIT) return null;
  var id = null;
  try { id = api.attemptCreateMeshEntity(type, opts, ""); } catch (e) { if (type === "BloxdBlock") VM_NOBLOCK[opts.blockName] = true; else phoneError(e); }
  if (id === null || id === undefined) return null;
  VM_MESH++; PMESH_COUNT++;
  apiTry("setPosition", id, p[0], y, p[2]);
  return id;
}
function vmAll(id, key, v) { apiTry("setTargetedPlayerSettingForEveryone", id, key, v, true); }
function vmBox(m, u, v, out, w, h, d, color, glow) {
  var p = vmPoint(m, u, v, out), side = m.f % 2;
  return vmMesh("Box", { width: side ? d : w, height: h, depth: side ? w : d, diffuseColor: pColor(color), emissiveColor: pColor(glow || color), hideDist: VM.NEAR + 8 }, p, p[1] - h / 2);
}
function vmGoods(m, i, name, at) {                             // the thing itself: a small block, or a card in a color when it is no block
  var u = at ? at[0] : VM_U[i % 3], v = at ? at[1] : VM_V[Math.floor(i / 3)], out = at ? at[2] : -0.4, z = at ? at[3] : 0.34, p = vmPoint(m, u, v, out), id = null, c = 0, k;
  if (!VM_NOBLOCK[name] && !VM_FLAT.test(name)) id = vmMesh("BloxdBlock", { blockName: name, size: z, hideDist: VM.NEAR + 8 }, p, p[1] - (VM_MID() ? 0 : z / 2));
  if (id !== null) return id;
  for (k = 0; k < name.length; k++) c = (c * 31 + name.charCodeAt(k)) % 997;
  return vmBox(m, u, v, out, z + 0.02, z + 0.02, 0.06, ["#3a6ad0", "#c86a30", "#3a9a60", "#8a50c0", "#c0a030", "#4a90a0"][c % 6]);
}
var VM_FLAT = / (Sword|Pickaxe|Axe|Spade|Hoe|Bow|Crossbow|Helmet|Chestplate|Gauntlets|Leggings|Boots|Bar|Coin|Potion|Spawner|Orb|Fragment)$|^(Apple|Bread|Arrow|Diamond|Moonstone|Coal|Stick|Paper|Bowl|Book)$|Raw |Cooked |Steak|Potion/;
function vmSlot(m, i) {                                      // (again) the two meshes of a slot, only while the machine is shown
  var L = m.ids, s = m.s[i], a, b, c, t, t2, f;
  if (!L) return;
  if (m.k) { vmHide(m); vmShowKind(m); return; }
  vmDrop(L[i]); vmDrop(L[6 + i]); L[i] = L[6 + i] = null;
  c = !s ? "#4a4c54" : s[1] > 0 ? "#20d060" : "#701418";
  t = !s ? "[EMPTY / 未設定]" : s[1] > 0 ? "[購入] " + s[0] + " - " + pfmt(s[2]) + " Coins (残: " + s[1] + ")" : "[SOLD OUT] " + s[0];
  if (s) {
    L[i] = a = vmGoods(m, i, s[0]);
    if (a !== null) {
      VM_IDS[a] = [m.id, i]; vmAll(a, "canAttack", false);
      t2 = s[1] > 0 ? pfmt(s[2]) : "SOLD OUT"; f = Math.min(22, Math.floor(130 / t2.length)) + "px";      // as wide as the goods stand apart
      vmAll(a, "nameTagInfo", { backgroundColor: s[1] > 0 ? "rgba(10,14,20,0.75)" : "rgba(110,10,16,0.85)", content: [{ icon: s[0], style: { fontSize: f } }, { str: " " + t2, style: { color: s[1] > 0 ? "#ffe070" : "#ffffff", fontSize: f, fontWeight: "700" } }] });
    }
  }
  L[6 + i] = b = vmBox(m, VM_U[i % 3], VM_V[Math.floor(i / 3)] - 0.36, 0.03, 0.34, 0.12, 0.06, c, s && s[1] > 0 ? "#30ff80" : !s ? "#1a1a1e" : "#a01820");
  if (b !== null) { VM_IDS[b] = [m.id, i]; vmTap(b, t); }
}
function vmTap(id, text) { vmAll(id, "canAttack", false); vmAll(id, "interactable", true); vmAll(id, "interactionPrompt", text); }
function vmShow(m) {
  if (m.k) { vmShowKind(m); return; }
  m.ids = [];
  for (var i = 0; i < 6; i++) { m.ids[i] = m.ids[6 + i] = null; }
  for (i = 0; i < 6; i++) vmSlot(m, i);
  var id = m.ids[12] = vmBox(m, 1.6, 0.42, 0.03, 0.56, 0.22, 0.06, "#e0a020", "#c08010");
  if (id !== null) { VM_IDS[id] = [m.id, -1]; vmTap(id, "[管理 / MANAGE] " + m.n); }
}
function vmHide(m) { if (!m.ids) return; m.ids.forEach(vmDrop); m.ids = null; }
function vmStream() {                                        // who is near? Only those machines have meshes
  var P = onlineIds().map(camPos).filter(function (p) { return !!p; }), L = [], room = vmRoom(), n = 0, i, k, m, f;
  if (!VMS.length) return;
  for (i = 0; i < VMS.length; i++) {
    m = VMS[i]; f = 1e9;
    for (k = 0; k < P.length; k++) f = Math.min(f, Math.abs(P[k][0] - m.x) > 20 ? 1e9 : camFar(P[k], [m.x + 0.5, m.y + 1, m.z + 0.5]));
    if (f <= VM.NEAR) L.push([m.ids ? f - 1.5 : f, m]);       // what is shown already stays a little longer
    else vmHide(m);
  }
  L.sort(function (a, b) { return a[0] - b[0]; });
  for (i = 0; i < L.length; i++) if ((n += VM_KINDS[L[i][1].k].mesh) > room) vmHide(L[i][1]);
  for (i = n = 0; i < L.length; i++) if ((n += VM_KINDS[L[i][1].k].mesh) <= room && !L[i][1].ids && PMESH_COUNT + VM.MESHES <= PHONE_CONFIG.TOTAL_MESH_LIMIT) { vmShow(L[i][1]); if (camNearLimit()) return; }
}
MESH_KEEP = function () { return VMS.length ? Math.max(VM.KEEP, VM_MESH) : VM_MESH; };
MESH_ELSE = function () { return VM_MESH; };

// ---- Clicks ----------------------------------------------------------------------------------------------------------
// [machine, slot] (slot -1 = MANAGE, null = only the body) or null. The place on the front counts, so it also works where a mesh is missing
function vmHit(pid, x, y, z, eid) {
  var q = eid !== undefined && eid !== null ? VM_IDS[eid] : null, m = q ? vmFind(q[0]) : vmAtBlock(x, y, z), g, A, o, den, t, p, u, v, i, best = null, far = 0.36;
  if (q && m) return [m, q[1]];
  if (!m) return null;
  if (m.k) {                                                 // the place that is looked at
    p = VM_KINDS[m.k].sell; g = p && phoneGaze(pid); best = 0; far = 1e9;
    if (g) p.forEach(function (w, i) { o = vmPoint(m, w[0], w[1], w[2]); o = [0, 1, 2].map(function (k) { return o[k] - g.o[k]; }); t = o[0] * g.dir[0] + o[1] * g.dir[1] + o[2] * g.dir[2]; den = o[0] * o[0] + o[1] * o[1] + o[2] * o[2] - t * t; if (den < far) { far = den; best = i; } });
    return [m, best];
  }
  g = phoneGaze(pid); if (!g) return [m, null];
  A = vmAxes(m); o = vmPoint(m, 0, 0, 0.03); den = g.dir[0] * A.F[0] + g.dir[2] * A.F[1];
  if (den > -0.05) return [m, null];                         // from the side or from behind
  t = ((o[0] - g.o[0]) * A.F[0] + (o[2] - g.o[2]) * A.F[1]) / den;
  p = [g.o[0] + g.dir[0] * t, g.o[1] + g.dir[1] * t, g.o[2] + g.dir[2] * t]; u = (p[0] - o[0]) * A.R[0] + (p[2] - o[2]) * A.R[1]; v = p[1] - m.y;
  if (t < 0 || u < 0 || u > 2 || v < 0 || v > 3) return [m, null];
  if (v < 0.75) return [m, u > 1.25 ? -1 : null];
  for (i = 0; i < 6; i++) { den = Math.max(Math.abs(u - VM_U[i % 3]), Math.abs(v - VM_V[Math.floor(i / 3)] + 0.18) * 0.8); if (den < far) { far = den; best = i; } }
  return [m, best];
}
function vmOpen(pid, m, slot) {
  if (!vmMine(pid, m)) { if (m.k) vmSay(pid, "This belongs to " + m.n + ".", "これは " + m.n + " さんの" + VM_KINDS[m.k].jp + "です。", "#ffd860"); else vmSay(pid, "This machine belongs to " + m.n + ". Right click a green button to buy.", "これは " + m.n + " さんの自販機です。緑のボタンを右クリックすると購入できます。", "#ffd860"); return; }
  shopOpen(pid, slot === undefined || slot === null || slot < 0 ? { view: "m", m: m.id } : { view: "s", m: m.id, i: slot });
}
// The yellow post of a plot that is for sale. Any button counts. Pressed again (not held) within 10 s: bought at once
var TW_PRESS = {};
function twPostAt(x, y, z) { var p = y > TW.y && y < TW.y + 3 && twPlotAt(Math.floor(x), Math.floor(z)), q = p && !p.wild && !TW_OWN[p.n] && twPost(p); return q && q[0] === Math.floor(x) && q[2] === Math.floor(z) ? p : null; }
function twPress(pid, x, y, z, eid) {
  twLoad();
  if (!twDone() || PHONES[pid] && phoneGazeOn(PHONES[pid])) return false;
  var p = typeof x === "number" ? twPostAt(x, y, z) : null, g, i, b = TW_PRESS[pid] || [0, 0, 0], now = Date.now(), c;
  if (!p && (typeof x !== "number" || eid !== undefined && eid !== null) && (g = phoneGaze(pid))) for (i = 0; i < 7 && !p; i += 0.1) p = twPostAt(g.o[0] + g.dir[0] * i, g.o[1] + g.dir[1] * i, g.o[2] + g.dir[2] * i);      // a dot or the arrow of the tutorial is in front of it
  if (!p) return false;
  TW_PRESS[pid] = [p.n, now, b[0] === p.n && now - b[1] < 300 ? b[2] : now];      // plot, last event, begin of this press
  if (TW_PRESS[pid][2] !== now) return true;                 // still the same press
  c = twPrice(p) - PD(pid).coins;
  if (b[0] === p.n && now - b[1] < 10000 && c <= 0) twBuy(pid, p);
  else twSay(pid, twName(pid, p) + ": " + pfmt(twPrice(p)) + " Coins. " + (c > 0 ? pfmt(c) + " Coins are missing." : "Press BUY on the phone, or press the post again."), twName(pid, p) + ": " + pfmt(twPrice(p)) + "コイン。" + (c > 0 ? "あと " + pfmt(c) + "コイン足りません。" : "スマホの「購入する」か、もう一度柱を押すと買えます。"), c > 0 ? "#ff8080" : "#ffd860");
  shopOpen(pid, { view: "land", plot: p.n }); return true;
}
function vmClick(pid, x, y, z, eid) {
  var ph = PHONES[pid], h, now = Date.now();
  if (ph && phoneGazeOn(ph)) return false;
  if (vmPutClick(pid)) return altEaten(pid, true);
  h = vmHit(pid, x, y, z, eid); if (!h && twPress(pid, x, y, z, eid)) return altEaten(pid, true);
  if (!h) return false;
  if (now - (VM_CLICK[pid] || 0) < 400) return altEaten(pid, true);
  VM_CLICK[pid] = now;
  if (h[0].k) vmUse(pid, h[0], h[1]);
  else if (h[1] === null) vmOpen(pid, h[0]);
  else if (h[1] < 0) vmOpen(pid, h[0]);
  else vmBuy(pid, h[0], h[1]);
  return altEaten(pid, true);
}
function vmTick(now) {
  vmLoad();
  if (VM_FALL.length) vmFallTick(now);
  vmPutTick(now); npcTick(now);
  if (now - VM_AT < VM.STREAM_MS) return;
  VM_AT = now; vmStream(); vmRepair(now); vmFlush(); vmKeep();
  if (VM.currencyMode === "gold" && ++VM_TURN % 10 === 0) onlineIds().forEach(vmDue);
}
function vmLeave(pid) { vmPutEnd(pid); for (var i = VM_FALL.length; i--;) if (VM_FALL[i].pid === pid) vmFallEnd(VM_FALL[i], true); }
function vmPicture(ui, x, y, s, k) {                         // small picture for BLOZON
  if (k > 5) {
    var K = VM_KINDS[k], a = s * 0.94 / Math.max(K.size[0], K.size[1], 2), g = K.tag;
    K.at.forEach(function (q) { ui.part(x + (q[0] + 0.5 - K.size[0] / 2) * a, y + (q[1] + 0.5 - K.size[1] / 2 + (q[2] - K.size[2] / 2) * 0.3) * a, a * (/Fence/.test(q[3]) ? 0.3 : 0.94), a * (/Slab/.test(q[3]) ? 0.5 : 0.94), q[3] === 1 ? "#ffe070" : q[3] ? camHex(camBlock(q[3]).side) : VM_COLORS[K.c][3], 0.022 - q[2] * 0.002, 0.006); });
    if (g) ui.part(x + (g[0] - K.size[0] / 2) * a, y + (g[1] - g[3] / 2 - K.size[1] / 2) * a, g[2] * a, g[3] * a, K.use === "stock" ? "#30e070" : "#ffe070", 0.028, 0.006);
    (K.sell || []).forEach(function (q, i) { ui.part(x + (q[0] - K.size[0] / 2) * a, y + (q[1] - K.size[1] / 2 - (k === 20 || k === 22 ? 0.2 : 0)) * a, q[3] * a, q[3] * a, ["#f0c830", "#e05030", "#40c060", "#3a6ad0"][i % 4], 0.028, 0.006); });
    return;
  }
  if (k) { VM_KINDS[k].pic.forEach(function (q, i) { ui.part(x + s * q[0], y + s * q[1], s * q[2], s * q[3], q[4], 0.016 + i * 0.006, 0.006, q[4]); }); return; }
  ui.part(x, y, s * 0.62, s * 0.94, "#c83030", 0.016, 0.006, "#a02020"); ui.part(x, y + s * 0.14, s * 0.48, s * 0.5, "#a8dcf0", 0.022, 0.006, "#80b8d0");
  ui.part(x, y - s * 0.32, s * 0.42, s * 0.14, "#101216", 0.022, 0.006); ui.part(x + s * 0.1, y + s * 0.14, s * 0.12, s * 0.2, "#f0c830", 0.028, 0.006, "#d0a020"); ui.part(x - s * 0.1, y + s * 0.14, s * 0.12, s * 0.2, "#40c060", 0.028, 0.006, "#30a050");
}

// ---- Into the callbacks of the phone ----------------------------------------------------------------------------------
(function () {
  var C = PHONE_CB, cmd0 = C.playerCommand, chat0 = C.onPlayerChat, try0 = C.onPlayerAttemptAltAction, alt0 = C.onPlayerAltAction, tick0 = C.tick, leave0 = C.onPlayerLeave, close0 = C.onClose, brk0 = C.onPlayerAttemptChangeBlock, click0 = C.onPlayerClick;
  var cmd = function (pid, s) {
    var q = String(s).trim().replace(/^[\/!]/, "").toLowerCase().split(/\s+/);
    if (q[0] === "pvp") { twLoad(); pvpSet(pid, pvpAt(pid)[1]); return true; }
    if (q[0] === "land" || q[0] === "shop") { twLoad(); shopOpen(pid, { view: q[0] === "land" ? twView(pid) : "main" }); return true; }
    if (q[0] === "town") { twCommand(pid, q[1]); return true; }
    return false;
  };
  var hit0 = C.onPlayerDamagingOtherPlayer;
  C.onPlayerDamagingOtherPlayer = function (a, b, n, w, part, db) { return hit0(a, b) || psafe(function () { return pvpHit(a, b, db); }, undefined); };
  C.onWorldAttemptSpawnMob = function (m, x, y, z) { return psafe(function () { return pvpMob(x, z); }, undefined); };
  C.onPlayerAttemptSpawnMob = function (pid, m, x, y, z) { return C.onWorldAttemptSpawnMob(m, x, y, z); };
  C.playerCommand = function (pid, c) { return cmd(pid, c) || cmd0(pid, c); };
  C.onPlayerChat = function (pid, msg, ch) {
    var w = PENDING_CHAT[pid];
    if (w && w.vm) { delete PENDING_CHAT[pid]; psafe(function () { shopTyped(pid, w, msg); }, null); return false; }
    if (/^!/.test(String(msg).trim()) && cmd(pid, msg)) return false;
    return chat0(pid, msg, ch);
  };
  C.onPlayerAttemptAltAction = function (pid, x, y, z, b, eid) { if (psafe(function () { return vmClick(pid, x, y, z, eid); }, false)) return "preventAction"; return try0(pid, x, y, z, b, eid); };
  C.onPlayerAltAction = function (pid, x, y, z, b, eid) { if (psafe(function () { return vmClick(pid, x, y, z, eid); }, false)) return; return alt0(pid, x, y, z, b, eid); };
  C.onPlayerClick = function (pid, alt, x, y, z, b, eid) { if (alt && VM_PUT[pid] && psafe(function () { return vmPutClick(pid); }, false) || !alt && psafe(function () { return twPress(pid, x, y, z, eid); }, false)) return; return click0(pid, alt, x, y, z, b, eid); };      // also when the click hits no block
  var stop = function (pid, x, y, z, put) {
    var why = VM_PUT[pid] && VM_PUT[pid].at && !VM_PUT[pid].bad && put || vmAtBlock(x, y, z) ? "vm" : psafe(function () { return twStop(pid, Math.floor(x), Math.floor(y), Math.floor(z), put); }, TW && twIn(x, y, z) ? "town" : null);
    if (!why && !put && !VM_LOADED && twPlotAt(Math.floor(x), Math.floor(z))) why = "wait";      // which blocks belong to machines is not known yet
    if (why && why !== "vm") psafe(function () { twWhy(pid, Math.floor(x), Math.floor(z), why); }, null);
    return !!why;
  };
  C.onPlayerAttemptBreakBlock = function (pid, x, y, z, a) { if (stop(pid, x, y, z, "")) return "preventChange"; psafe(function () { luCrop(pid, x, z, a); }, null); return brk0(pid, x, y, z, a); };
  C.onPlayerAttemptChangeBlock = function (pid, x, y, z, a, b) { return stop(pid, x, y, z, /^(Air|)$/.test(String(b || "")) ? "" : String(b)) ? "preventChange" : brk0(pid, x, y, z, a, b); };
  C.onWorldAttemptChangeBlock = function (x, y, z, a, b, who) {      // explosions, water: also only on the own land
    if (!who) return;
    return psafe(function () {
      var pid = snsOnline(who), why; x = Math.floor(x); y = Math.floor(y); z = Math.floor(z);
      why = vmAtBlock(x, y, z) ? "vm" : pid ? twStop(pid, x, y, z, "") : twIn(x, y, z) || tgIn(x, y, z) || TW_OWN && twPlotAt(x, z) ? "other" : null;
      return why ? "preventChange" : undefined;
    }, undefined);
  };
  var most = PHONE_CONFIG.MAX_PLAYERS;
  C.tick = function (ms) { var r = tick0(ms), now = Date.now(); if (most && onlineIds().length) { try { api.setMaxPlayers(Math.max(1, Math.floor(most * 0.9)), most); } catch (e) {} most = 0; } psafe(function () { vmTick(now); }, null); psafe(function () { twTick(now); pvpTick(now); }, null); return r; };
  C.onPlayerLeave = function (pid) { psafe(function () { vmLeave(pid); }, null); delete VM_CLICK[pid]; delete TW_WARN[pid]; psafe(function () { ownEnd(onlineIds().length < 2); }, null); delete OWN_KEPT[pid]; delete OWN_WAIT[pid]; return leave0(pid); };      // the world may close when the last one goes: everything is written now
  C.onClose = function () { psafe(function () { while (VM_FALL.length) vmFallEnd(VM_FALL[0], true); VMS.forEach(vmHide); Object.keys(VM_PUT).forEach(vmPutEnd); while (NPCS.length) npcEnd(NPCS.pop()); while (TW_LINES.length) twBorderEnd(0); vmFlush(); vmKeep(); ownEnd(true); if (TW && !twDone()) twSave(); }, null); return close0(); };
})();
