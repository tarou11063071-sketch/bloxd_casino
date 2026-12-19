// ============================================================================
// 04_cblozon.js  -  BLOZON: online shop, real Bloxd items for Coins
//   Download it from the Store. Buying calls api.giveItem(pid, name, amount).
//   If the game refuses an item (wrong name, full inventory), the Coins are refunded.
// ============================================================================
var BLOZON_CATS = [
  { id: "WEAPONS", color: "#c83030", items: [
    ["Iron Sword", 1, 150], ["Gold Sword", 1, 250], ["Diamond Sword", 1, 600], ["Moonstone Sword", 1, 1200], ["Bow", 1, 300]] },
  { id: "ARMOR", color: "#3a6ad0", items: [
    ["Diamond Helmet", 1, 500], ["Diamond Chestplate", 1, 800], ["Diamond Gauntlets", 1, 450], ["Diamond Leggings", 1, 700], ["Diamond Boots", 1, 450]] },
  { id: "ORES", color: "#8a8a96", items: [
    ["Iron Bar", 10, 100], ["Gold Bar", 10, 200], ["Diamond", 5, 400], ["Moonstone", 5, 800], ["Coal", 32, 60]] },
  { id: "TOOLS", color: "#2a9a50", items: [
    ["Iron Pickaxe", 1, 150], ["Diamond Pickaxe", 1, 600], ["Moonstone Pickaxe", 1, 1200], ["Diamond Axe", 1, 500]] },
  { id: "ITEMS", color: "#a040d0", items: [
    ["Arrow", 32, 100], ["Apple", 10, 50], ["Bread", 10, 60], ["Torch", 16, 40]] }
];

function blozonShort(name) {       // short text for the 3x5 box font
  var w = name.split(" ");
  return w.length > 1 ? (w[0].slice(0, 3) + " " + w[w.length - 1].slice(0, 5)) : name.slice(0, 8);
}

registerApp({
  id: "blozon", name: "BLOZON", short: "BLOZON", iconColor: "#f08a10",
  icon: [[0, 0.05, 0.7, 0.42, "#18181c"], [0, -0.22, 0.5, 0.08, "#f08a10"]],
  defaultInstalled: false, price: 0,
  description: "Online shop: real items delivered to your inventory.",
  render: function (pid, ui) {
    var st = ui.state;
    if (st.cat === undefined) st.cat = 0;
    var cat = BLOZON_CATS[st.cat];
    for (var c = 0; c < BLOZON_CATS.length; c++) {        // category tabs
      var on = c === st.cat;
      ui.button(-0.232 + c * 0.116, 0.42, 0.105, 0.07, on ? BLOZON_CATS[c].color : "#2a2a30",
        "[" + BLOZON_CATS[c].id + "]||" + BLOZON_CATS[c].id.slice(0, 3), "cat:" + c);
    }
    ui.block(0, 0.32, 0.54, 0.07, "#18181c", cat.id + "||" + cat.id, 0.012);
    for (var i = 0; i < cat.items.length; i++) {
      var it = cat.items[i], y = 0.2 - i * 0.12, can = PD(pid).coins >= it[2];
      ui.block(-0.1, y, 0.34, 0.1, "#26262c", it[0] + " x" + it[1] + "||" + blozonShort(it[0]) + " " + it[1], 0.012);
      ui.button(0.18, y, 0.17, 0.1, can ? "#f08a10" : "#6a3030",
        "BUY " + it[0] + " x" + it[1] + " - " + it[2] + " Coins||" + it[2], "buy:" + i);
    }
    var L = ["BLOZON - " + cat.id, "Coins: " + pfmt(PD(pid).coins)];
    for (var k = 0; k < cat.items.length; k++) L.push(cat.items[k][0] + " x" + cat.items[k][1] + " : " + cat.items[k][2] + " Coins");
    ui.hud(L);
  },
  onClick: function (pid, btn, ui) {
    var st = ui.state;
    if (btn.indexOf("cat:") === 0) { st.cat = Number(btn.slice(4)); return true; }
    if (btn.indexOf("buy:") !== 0) return false;
    var it = BLOZON_CATS[st.cat].items[Number(btn.slice(4))];
    if (!it) return false;
    var d = PD(pid);
    if (d.coins < it[2]) { ui.toast("Not enough Coins: " + it[0] + " costs " + it[2] + " (you have " + pfmt(d.coins) + ")", "#ff4040"); return false; }
    d.coins = d.coins - it[2];
    var ok = true;
    try { api.giveItem(pid, it[0], it[1]); } catch (e) { ok = false; }
    if (!ok) {
      d.coins = d.coins + it[2];
      ui.toast("Delivery failed for " + it[0] + " - Coins refunded", "#ff4040");
      return false;
    }
    ui.toast("[BLOZON] Delivered: " + it[0] + " x" + it[1] + " (-" + it[2] + " Coins)", "#80ff90");
    return true;
  }
});
