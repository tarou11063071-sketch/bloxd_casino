// ============================================================================
// 04_cblozon.js  -  BLOZON: online shop, real Bloxd items for Coins
//   List of a category -> click an item -> its page with a big picture -> BUY.
//   The pictures are the game's own item icons (ui.item). Buying calls api.giveItem(pid, name, amount).
//   What the game refuses or what does not fit into the inventory is refunded.
// Prices: far above what the marketplace pays for the same thing (instant sell), so buying
// here and selling there should not pay. Keep that in mind when you change them.
// ============================================================================
var BLOZON_PRICE_RATE = 1;   // all prices times this
var BLOZON_CATS = [   // item: [Bloxd item name, amount, price, Japanese name, icon color, short names for block letters (optional)]
  { id: "WEAPONS", jp: "武器", color: "#c83030", items: [
    ["Iron Sword", 1, 1500, "鉄の剣", "#c8ccd4"], ["Gold Sword", 1, 3000, "金の剣", "#f0c830"], ["Diamond Sword", 1, 8000, "ダイヤの剣", "#40e0e8"],
    ["Moonstone Sword", 1, 20000, "ムーンストーンの剣", "#b080ff"], ["Iron Bow", 1, 4000, "鉄の弓", "#a8743c"]] },
  { id: "ARMOR", jp: "防具", color: "#3a6ad0", items: [
    ["Diamond Helmet", 1, 9000, "ダイヤのヘルメット", "#40e0e8"], ["Diamond Chestplate", 1, 15000, "ダイヤのチェストプレート", "#40e0e8"],
    ["Diamond Gauntlets", 1, 8000, "ダイヤの小手", "#40e0e8"], ["Diamond Leggings", 1, 13000, "ダイヤのレギンス", "#40e0e8"], ["Diamond Boots", 1, 8000, "ダイヤのブーツ", "#40e0e8"]] },
  { id: "ORES", jp: "鉱石", color: "#8a8a96", items: [
    ["Iron Bar", 10, 1500, "鉄インゴット", "#c8ccd4"], ["Gold Bar", 10, 2500, "金インゴット", "#f0c830"], ["Diamond", 5, 6000, "ダイヤモンド", "#40e0e8"],
    ["Moonstone", 5, 12000, "ムーンストーン", "#b080ff"], ["Coal", 32, 2000, "石炭", "#2a2a30"]] },
  { id: "TOOLS", jp: "道具", color: "#2a9a50", items: [
    ["Iron Pickaxe", 1, 2000, "鉄のツルハシ", "#c8ccd4"], ["Diamond Pickaxe", 1, 9000, "ダイヤのツルハシ", "#40e0e8"],
    ["Moonstone Pickaxe", 1, 22000, "ムーンストーンのツルハシ", "#b080ff"], ["Diamond Axe", 1, 9000, "ダイヤの斧", "#40e0e8"]] },
  { id: "ITEMS", jp: "アイテム", color: "#a040d0", items: [
    ["Arrow", 32, 1500, "矢", "#d0d0d0"], ["Apple", 10, 800, "リンゴ", "#e03030"], ["Bread", 10, 1000, "パン", "#d0a060"], ["Torch", 16, 600, "たいまつ", "#f0a020"]] },
  { id: "PC SHOP", jp: "PCショップ", color: "#2050c0", items: [["Desktop PC", 1, 1500, "デスクトップPC", "#4080ff", "d"], ["Laptop", 1, 2500, "ノートPC", "#a0a8b8", "l"]] },      // 04_epc.js. The last one: which kind
  { id: "SHOP GOODS", jp: "お店用品", color: "#c8502a", items: [["Vending Machine", 1, 4000, "自販機", "#d83030", "v"], ["Showcase", 1, 1200, "ショーケース", "#a8dcf0", "v1"], ["Buying Box", 1, 2000, "買取ボックス", "#f0c830", "v2"], ["Gacha Machine", 1, 3000, "ガチャ", "#ff60b0", "v3"]] },      // 08_vending.js, 08_vending_kinds.js
  { id: "SHOP FRONT", jp: "店先の品", color: "#8a5a30", items: [["Shop Sign", 1, 500, "看板", "#ffe070", "v4"], ["Cash Register", 1, 1500, "レジ", "#40c060", "v5"]] }
];
function blozonItemName(pid, it) { return tl(pid, it[0], it[3]); }
function blozonPrice(it, pid) { return Math.ceil(it[2] * BLOZON_PRICE_RATE * (ecoEvent().sale || 1) * (pid && coOf(pid) ? ECO.PERK_OFF : 1)); }
// Shops of the town project (10_econ_life.js): these pages come when the town has built them
var BLOZON_TOWN = [
  { id: "FARM SHOP", jp: "農園の店", color: "#5a8a2a", items: [
    ["Wheat Seeds", 16, 200, "小麦の種", "#c8b050"], ["Carrot Seeds", 16, 300, "ニンジンの種", "#f08030"], ["Corn Seeds", 16, 300, "トウモロコシの種", "#f0d040"],
    ["Fertiliser", 16, 500, "肥料", "#8a6a4a"], ["Iron Hoe", 1, 800, "鉄のクワ", "#c8ccd4"]] },
  { id: "SMITHY", jp: "鍛冶屋", color: "#5a4a4a", items: [
    ["Diamond Crossbow", 1, 12000, "ダイヤのクロスボウ", "#40e0e8"], ["Diamond Hang Glider", 1, 15000, "ダイヤのグライダー", "#40e0e8"], ["Moonstone Spear", 1, 24000, "ムーンストーンの槍", "#b080ff"],
    ["Moonstone Mace", 1, 26000, "ムーンストーンのメイス", "#b080ff"], ["Moonstone Mining Drill", 1, 60000, "ムーンストーンのドリル", "#b080ff"]] }
];
function blozonCats() { return BLOZON_CATS.concat(BLOZON_TOWN.slice(0, ecoLevel())); }
function blozonShort(ui, it) {                             // block letters: undefined = normal text
  return ui.w(it[0].replace("Diamond ", "Dia ").replace("Moonstone ", "Moon "), it[3].replace("ムーンストーンの", "ムーン ").replace("ダイヤの", "ダイヤ ").replace("チェストプレート", "プレート").replace(/の/g, " "));
}
// Give the item. Returns how many really arrived
function blozonDeliver(pid, name, amount) {
  for (var k = 0; k < VM_KINDS.length; k++) if (name === VM_KINDS[k].en) return vmGive(pid, k);
  if (name === "Desktop PC" || name === "Laptop") return pcGive(pid, name === "Laptop" ? "l" : "d");
  var count = function () { return typeof api.getInventoryItemAmount === "function" ? apiTry("getInventoryItemAmount", pid, name) : null; }, was = count(), got = null;
  try { got = api.giveItem(pid, name, amount); } catch (e) { PHONE_ERRORS.push("giveItem " + name + ": " + String(e && e.message || e)); return 0; }
  if (typeof got === "number") return Math.max(0, Math.min(amount, got));
  var now = count();                                       // no answer: look into the inventory
  return typeof was === "number" && was >= 0 && typeof now === "number" ? Math.max(0, Math.min(amount, now - was)) : amount;
}

registerApp({
  id: "blozon", name: "BLOZON", jp: "BLOZON", iconColor: "#18181c",
  icon: [0, -0.12, 0.6, 0.12, "#f08a10"],
  defaultInstalled: false, price: 0,
  description: "Online shop: real items delivered to your inventory.", descJp: "通販: 本物のアイテムが持ち物に届きます。",
  render: function (pid, ui) {
    var st = ui.state, t = ui.t;
    var L0 = blozonCats();
    if (!L0[st.cat]) st.cat = 0;
    var cat = L0[st.cat], coins = PD(pid).coins, letters = lettersOn(pid), poor = letters ? "#ffffff" : "#ff8a80";
    if (cat.items[st.item]) { this.itemRender(pid, ui, cat.items[st.item], coins); return; }
    var n = L0.length, prev = (st.cat + n - 1) % n, next = (st.cat + 1) % n;      // category: big arrows left and right
    ui.button(-0.215, 0.4, 0.12, 0.1, "#3a3a44", t("[BACK TO] ", "[前へ] ") + t(L0[prev].id, L0[prev].jp), "cat:" + prev, "<");
    ui.block(0, 0.4, 0.29, 0.1, cat.color, "BLOZON - " + t(cat.id, cat.jp) + " " + (st.cat + 1) + "/" + n, 0.012, letters ? ui.w(cat.id, cat.jp) : t(cat.id, cat.jp));
    ui.button(0.215, 0.4, 0.12, 0.1, "#3a3a44", t("[NEXT] ", "[次へ] ") + t(L0[next].id, L0[next].jp), "cat:" + next, ">");
    for (var i = 0; i < cat.items.length; i++) {
      var it = cat.items[i], y = 0.27 - i * 0.13, price = blozonPrice(it, pid), nm = blozonItemName(pid, it);
      ui.button(0, y, 0.56, 0.115, "#26262c", t("[SEE] ", "[見る] ") + nm + " x" + it[1] + " (" + price + coinWord(pid) + ")", "see:" + i, null);
      ui.part(-0.222, y, 0.098, 0.098, pShade(it[4], 0.35), 0.014, 0.006, pShade(it[4], 0.25));      // tile behind the picture
      var name = (blozonShort(ui, it) || nm) + (it[1] > 1 ? " x" + it[1] : ""), two = !letters && textEm(name) > 6.5 && /^(.+?の|\S+ )(.+)$/.exec(name);      // long names: two lines
      if (two) { ui.label(-0.024, y + 0.027, 0.297, 0.058, two[1], "#26262c", null, false, [0, y]); ui.label(-0.024, y - 0.027, 0.297, 0.058, two[2], "#26262c", null, false, [0, y]); }
      else ui.label(letters ? -0.04 : -0.024, y, letters ? 0.25 : 0.297, 0.075, name, "#26262c", null, false, [0, y]);
      ui.label(letters ? 0.177 : 0.201, y, letters ? 0.19 : 0.152, 0.08, String(price), "#26262c", coins >= price ? "#ffc040" : poor, false, [0, y]);
    }
    for (var pc = 0; pc < cat.items.length; pc++) {
      if (cat.items[pc][5]) pcPicture(ui, -0.222, 0.27 - pc * 0.13, 0.085, cat.items[pc][5]); else ui.item(-0.222, 0.27 - pc * 0.13, 0.085, cat.items[pc][0]);
      ui.sign(0.18, 0.27 - pc * 0.13, 0.045, String(blozonPrice(cat.items[pc], pid)), coins >= blozonPrice(cat.items[pc], pid) ? "#ffc040" : poor, { maxW: 0.17 });
    }
    ui.sign(-0.215, 0.4, 0.05, "<", "#ffffff"); ui.sign(0.215, 0.4, 0.05, ">", "#ffffff");
    var L = ["BLOZON - " + t(cat.id, cat.jp), t("Coins: ", "コイン: ") + pfmt(coins)];
    for (var k = 0; k < cat.items.length; k++) L.push(blozonItemName(pid, cat.items[k]) + " x" + cat.items[k][1] + " : " + pfmt(blozonPrice(cat.items[k], pid)) + coinWord(pid));
    L.push(t("Click an item to see it.", "商品をクリックすると大きく表示します。"));
    ui.hud(L);
  },
  // One item: big picture, name, amount, price, BUY
  itemRender: function (pid, ui, it, coins) {
    var t = ui.t, nm = blozonItemName(pid, it), price = blozonPrice(it, pid), own = it[5] && pcHas(pid, it[5]), can = own || coins >= price, bg = "#26262c", poor = lettersOn(pid) ? "#ffffff" : "#ff8a80";
    ui.block(0, 0.27, 0.42, 0.42, bg, nm + " x" + it[1], 0.012, null);
    ui.part(0, 0.27, 0.38, 0.38, pShade(it[4], 0.35), 0.004, 0.008, pShade(it[4], 0.25));
    ui.block(0, 0.0, 0.56, 0.1, bg, nm + " x" + it[1], 0.012, (blozonShort(ui, it) || nm) + " x" + it[1]);
    ui.block(0, -0.105, 0.56, 0.09, bg, t("Price ", "値段 ") + pfmt(price) + coinWord(pid) + t("  (you have ", "  (所持 ") + pfmt(coins) + ")", 0.012, null);
    ui.label(0, -0.105, 0.54, 0.08, lettersOn(pid) ? price + ui.w(" COINS", " コイン") : pfmt(price) + coinWord(pid), bg, can ? "#ffc040" : poor);
    ui.button(0, -0.25, 0.56, 0.15, can ? "#c86a00" : "#6a3030", t("[BUY] ", "[購入] ") + nm + " x" + it[1] + " (" + price + coinWord(pid) + ")", "buy", own ? it[5] === "d" ? t("SET IT UP HERE", "ここに設置") : t("GET THE ITEM", "アイテムを受け取る") : can ? t("BUY", "購入する") : t("NOT ENOUGH COINS", "コイン不足"));
    var put = it[5] && it[5].charAt(0) === "v" && vmHas(pid, Number(it[5].slice(1))) > vmCount(pid, Number(it[5].slice(1)));      // bought, not standing yet
    if (put) ui.button(0.145, -0.4, 0.27, 0.1, "#25a04a", "", "putv", t("PUT IT UP", "置く場所を選ぶ"));
    ui.button(put ? -0.145 : 0, -0.4, put ? 0.27 : 0.56, 0.1, PCOL.GREY, t("[BACK] List", "[戻る] 一覧"), "list", t("BACK", "戻る"));
    var k = it[5] ? Number(it[5].slice(1)) : 0, h = k > 5 && (VM_HELP[VM_KINDS[k].use] || VM_NICE);      // what it is for
    if (h) { h = t(h[0], h[1]); ui.line(0, -0.485, Math.min(0.04, 0.56 / snsEm(h)), h, "#80ff90"); }
    if (it[5]) pcPicture(ui, 0, 0.27, 0.3, it[5]); else ui.item(0, 0.27, 0.3, it[0]);
    ui.sign(0, -0.105, 0.05, String(price), can ? "#ffc040" : poor); ui.sign(0, -0.25, 0.07, "BUY", "#ffffff"); ui.sign(put ? -0.145 : 0, -0.4, 0.045, "<", "#ffffff");
    ui.hud([nm + " x" + it[1], t("Price: ", "値段: ") + pfmt(price) + coinWord(pid), t("You have: ", "所持: ") + pfmt(coins) + coinWord(pid), can ? t("BUY = delivered at once", "購入 = すぐ持ち物に届きます") : t("Not enough Coins", "コインが足りません")]);
  },
  onClick: function (pid, btn, ui) {
    var st = ui.state, t = ui.t;
    if (btn.indexOf("cat:") === 0) { st.cat = Number(btn.slice(4)); st.item = null; return true; }
    if (btn.indexOf("see:") === 0) { st.item = Number(btn.slice(4)); return true; }
    if (btn === "list") { st.item = null; return true; }
    var it = blozonCats()[st.cat].items[st.item];
    if (btn === "putv" && it && it[5]) return !vmPutStart(pid, Number(it[5].slice(1)));
    if (btn !== "buy" || !it) return false;
    if (it[5] && pcHas(pid, it[5])) { pcGive(pid, it[5]); return false; }
    var d = PD(pid), nm = blozonItemName(pid, it), price = blozonPrice(it, pid);
    if (d.coins < price) { ui.toast(t("Not enough Coins: " + nm + " costs " + pfmt(price) + " (you have " + pfmt(d.coins) + ")", "コインが足りません: " + nm + " は " + pfmt(price) + "コイン (所持 " + pfmt(d.coins) + ")"), "#ff4040"); return false; }
    d.coins = d.coins - price;
    var got = blozonDeliver(pid, it[0], it[1]), back = Math.floor(price * (it[1] - got) / it[1]);
    if (back > 0) d.coins = d.coins + back;
    if (!got) {
      ui.toast(t("Delivery failed for " + nm + " (is your inventory full?) - Coins refunded", nm + " を届けられませんでした (持ち物がいっぱい?) - コインを返しました"), "#ff4040");
      return false;
    }
    statAdd(pid, "spent", price - back);
    ui.toast("[BLOZON] " + t("Delivered: ", "お届け完了: ") + nm + " x" + got + " (-" + pfmt(price - back) + coinWord(pid) + ")" + (back ? t("  No room for the rest, refunded.", "  入りきらない分は返金しました。") : ""), "#80ff90");
    pSound(pid);
    return true;
  }
});
