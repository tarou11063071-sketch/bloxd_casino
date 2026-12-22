// ============================================================================
// 04_cblozon.js  -  BLOZON: online shop, real Bloxd items for Coins
//   Download it from the Store. Buying calls api.giveItem(pid, name, amount).
//   If the game refuses an item (wrong name, full inventory), the Coins are refunded.
// ============================================================================
var BLOZON_CATS = [   // item: [Bloxd item name, amount, price, Japanese name, icon color]
  { id: "WEAPONS", jp: "武器", color: "#c83030", items: [
    ["Iron Sword", 1, 150, "鉄の剣", "#c8ccd4"], ["Gold Sword", 1, 250, "金の剣", "#f0c830"], ["Diamond Sword", 1, 600, "ダイヤの剣", "#40e0e8"],
    ["Moonstone Sword", 1, 1200, "ムーンストーンの剣", "#b080ff"], ["Bow", 1, 300, "弓", "#a8743c"]] },
  { id: "ARMOR", jp: "防具", color: "#3a6ad0", items: [
    ["Diamond Helmet", 1, 500, "ダイヤのヘルメット", "#40e0e8"], ["Diamond Chestplate", 1, 800, "ダイヤのチェストプレート", "#40e0e8"],
    ["Diamond Gauntlets", 1, 450, "ダイヤの小手", "#40e0e8"], ["Diamond Leggings", 1, 700, "ダイヤのレギンス", "#40e0e8"], ["Diamond Boots", 1, 450, "ダイヤのブーツ", "#40e0e8"]] },
  { id: "ORES", jp: "鉱石", color: "#8a8a96", items: [
    ["Iron Bar", 10, 100, "鉄インゴット", "#c8ccd4"], ["Gold Bar", 10, 200, "金インゴット", "#f0c830"], ["Diamond", 5, 400, "ダイヤモンド", "#40e0e8"],
    ["Moonstone", 5, 800, "ムーンストーン", "#b080ff"], ["Coal", 32, 60, "石炭", "#2a2a30"]] },
  { id: "TOOLS", jp: "道具", color: "#2a9a50", items: [
    ["Iron Pickaxe", 1, 150, "鉄のツルハシ", "#c8ccd4"], ["Diamond Pickaxe", 1, 600, "ダイヤのツルハシ", "#40e0e8"],
    ["Moonstone Pickaxe", 1, 1200, "ムーンストーンのツルハシ", "#b080ff"], ["Diamond Axe", 1, 500, "ダイヤの斧", "#40e0e8"]] },
  { id: "ITEMS", jp: "アイテム", color: "#a040d0", items: [
    ["Arrow", 32, 100, "矢", "#d0d0d0"], ["Apple", 10, 50, "リンゴ", "#e03030"], ["Bread", 10, 60, "パン", "#d0a060"], ["Torch", 16, 40, "たいまつ", "#f0a020"]] }
];
function blozonItemName(pid, it) { return tl(pid, it[0], it[3]); }

registerApp({
  id: "blozon", name: "BLOZON", jp: "BLOZON", iconColor: "#18181c",
  icon: [0, -0.12, 0.6, 0.12, "#f08a10"],
  defaultInstalled: false, price: 0,
  description: "Online shop: real items delivered to your inventory.", descJp: "通販: 本物のアイテムが持ち物に届きます。",
  render: function (pid, ui) {
    var st = ui.state, t = ui.t;
    if (st.cat === undefined) st.cat = 0;
    var cat = BLOZON_CATS[st.cat], coins = PD(pid).coins;
    var n = BLOZON_CATS.length, prev = (st.cat + n - 1) % n, next = (st.cat + 1) % n;      // category: big arrows left and right
    ui.button(-0.215, 0.4, 0.12, 0.1, "#3a3a44", t("[BACK TO] ", "[前へ] ") + t(BLOZON_CATS[prev].id, BLOZON_CATS[prev].jp), "cat:" + prev, "<");
    ui.block(0, 0.4, 0.29, 0.1, cat.color, "BLOZON - " + t(cat.id, cat.jp) + " " + (st.cat + 1) + "/" + n, 0.012, ui.w(cat.id, cat.jp));
    ui.button(0.215, 0.4, 0.12, 0.1, "#3a3a44", t("[NEXT] ", "[次へ] ") + t(BLOZON_CATS[next].id, BLOZON_CATS[next].jp), "cat:" + next, ">");
    for (var i = 0; i < cat.items.length; i++) {
      var it = cat.items[i], y = 0.27 - i * 0.13, can = coins >= it[2], nm = blozonItemName(pid, it);
      ui.block(-0.08, y, 0.38, 0.1, "#26262c", nm + " x" + it[1], 0.012, null);
      ui.label(-0.045, y, 0.28, 0.075, (ui.w(it[0].replace("Diamond ", "Dia ").replace("Moonstone ", "Moon "), it[3].replace("ムーンストーンの", "ムーン ").replace("ダイヤの", "ダイヤ ").replace(/の/g, " ")) || nm) + (it[1] > 1 || !lettersOn(pid) ? " x" + it[1] : ""), "#26262c");
      ui.part(-0.23, y, 0.06, 0.06, it[4], 0.006, 0.01, pShade(it[4], 0.6));
      ui.button(0.19, y, 0.15, 0.1, can ? "#f08a10" : "#6a3030",
        t("[BUY] ", "[購入] ") + nm + " x" + it[1] + " (" + it[2] + coinWord(pid) + ")", "buy:" + i, ui.w(String(it[2])));
    }
    if (!lettersOn(pid)) for (var pc = 0; pc < cat.items.length; pc++) ui.sign(0.19, 0.27 - pc * 0.13, 0.045, String(cat.items[pc][2]), "#ffffff", { maxW: 0.13, display: true });
    ui.sign(-0.215, 0.4, 0.05, "<", "#ffffff"); ui.sign(0.215, 0.4, 0.05, ">", "#ffffff");
    var L = ["BLOZON - " + t(cat.id, cat.jp), t("Coins: ", "コイン: ") + pfmt(coins)];
    for (var k = 0; k < cat.items.length; k++) L.push(blozonItemName(pid, cat.items[k]) + " x" + cat.items[k][1] + " : " + cat.items[k][2] + coinWord(pid));
    ui.hud(L);
  },
  onClick: function (pid, btn, ui) {
    var st = ui.state, t = ui.t;
    if (btn.indexOf("cat:") === 0) { st.cat = Number(btn.slice(4)); return true; }
    if (btn.indexOf("buy:") !== 0) return false;
    var it = BLOZON_CATS[st.cat].items[Number(btn.slice(4))];
    if (!it) return false;
    var d = PD(pid), nm = blozonItemName(pid, it);
    if (d.coins < it[2]) { ui.toast(t("Not enough Coins: " + nm + " costs " + it[2] + " (you have " + pfmt(d.coins) + ")", "コインが足りません: " + nm + " は " + it[2] + "コイン (所持 " + pfmt(d.coins) + ")"), "#ff4040"); return false; }
    d.coins = d.coins - it[2];
    var ok = true;
    try { api.giveItem(pid, it[0], it[1]); } catch (e) { ok = false; }
    if (!ok) {
      d.coins = d.coins + it[2];
      ui.toast(t("Delivery failed for " + nm + " - Coins refunded", nm + " を届けられませんでした - コインを返しました"), "#ff4040");
      return false;
    }
    statAdd(pid, "spent", it[2]);
    ui.toast("[BLOZON] " + t("Delivered: ", "お届け完了: ") + nm + " x" + it[1] + " (-" + it[2] + coinWord(pid) + ")", "#80ff90");
    pSound(pid);
    return true;
  }
});
