// ============================================================================
// 09_shop_app.js  -  App "My Shop": your vending machines (fill, prices, sales, color) and land in the town
//   views: main, m (one machine), s (one slot), land. shopOpen(pid, state) opens it from the world
// ============================================================================
function shopOpen(pid, st) {
  var ph = PHONES[pid];
  if (ph && ph.pc) { closePhone(pid, true); ph = null; }
  shopApp(pid);
  if (!ph) ph = openPhone(pid, "shop"); else if (ph.app !== "shop") phoneOpenApp(pid, "shop");
  if (!PHONES[pid] || PHONES[pid].app !== "shop") return;      // the language is asked first
  PHONES[pid].appState.shop = st; phoneRenderApp(PHONES[pid]);
}
function shopApp(pid) { if (PD(pid).apps.indexOf("shop") < 0) { PD(pid).apps.push("shop"); markDirty(pid); } }      // who buys land or a machine has the app
function shopTyped(pid, w, text) {                           // the price typed into the chat
  var n = parseInt(String(text).replace(/[^0-9]/g, ""), 10), m = vmFind(w.vm), ph = PHONES[pid];
  if (m && vmMine(pid, m) && vmPrice(pid, m, w.i, n)) vmSay(pid, "Price: " + pfmt(n), "価格を " + pfmt(n) + " コインにしました", "#80ff90");
  if (ph && ph.app === "shop") phoneRenderApp(ph);
}
function shopNear(pid, m) { var p = camPos(pid); if (p && camFar(p, [m.x, m.y, m.z]) < 14) return true; vmSay(pid, "Go to the machine first.", "自販機の近くで操作してください。", "#ffd860"); return false; }

registerApp({
  id: "shop", name: "My Shop", jp: "お店", iconColor: "#c8502a", icon: [0, 0.16, 0.66, 0.24, "#ffe0b0"],
  defaultInstalled: false, price: 0,
  description: "Your vending machines and land in the town.", descJp: "自販機の管理と、町の土地の購入。",
  render: function (pid, ui) {
    var st = ui.state, t = ui.t, L = vmOf(pid), m = st.m && vmFind(st.m), back = function (to) { ui.button(0, -0.46, 0.5, 0.085, PCOL.GREY, "", "go:" + to, t("BACK", "戻る")); }, i, s, y, q, p, o;
    if ((st.view === "m" || st.view === "s") && !vmMine(pid, m)) st.view = "main";
    if (st.view === "land") {
      twLoad(); q = st.plot ? [TW_PLOTS[st.plot - 1], 0] : twNear(pid); p = q && q[0]; o = p && TW_OWN[p.n];
      ui.block(0, 0.4, 0.56, 0.1, "#3a6a2a", t("LAND", "土地"), 0.012, p ? t("LAND No. ", "土地 ") + p.n + t("", "番") : t("LAND", "土地"));
      if (!twDone()) ui.line(0, 0.2, 0.045, TW ? t("The town is being built", "町を作っている途中です") : t("No town yet (/town)", "町はまだありません (/town)"), "#ffffff");
      else if (!p) ui.line(0, 0.2, 0.045, t("All land is sold", "空いている土地はありません"), "#ffffff");
      else {
        ui.line(0, 0.29, 0.042, t("9 x 9 blocks", "9 x 9 ブロック") + (p.best ? t(", beside the square", "・広場のとなり") : ""), "#cfe8c0");
        ui.line(0, 0.21, 0.046, o ? t("Owner: ", "持ち主: ") + o[1] : t("For sale: ", "売り出し中: ") + pfmt(twPrice(p)) + coinWord(pid), o ? "#ffffff" : "#ffd860");
        if (q[1]) { var c = camPos(pid); ui.line(0, 0.13, 0.042, compassText(pid, TW.x + p.x + 4 - c[0], TW.z + p.z + 4 - c[2]) + "  " + q[1] + t(" blocks away", "ブロック先"), "#a9d4ff"); }
        if (!o) ui.button(0, 0.01, 0.56, 0.13, PD(pid).coins >= twPrice(p) ? "#25a04a" : "#6a3030", "", "buy:" + p.n, t("BUY ", "購入する ") + pfmt(twPrice(p)));
        else if (twMine(pid, p)) ui.button(0, 0.01, 0.56, 0.13, "#b04028", "", "sell:" + p.n, (st.sure ? t("SURE? SELL +", "本当に売却 +") : t("SELL +", "売却する +")) + pfmt(Math.floor(twPrice(p) * TOWN.BACK)));
      }
      ui.line(0, -0.13, 0.042, t("Your land: ", "所有中の土地: ") + (twOwned(pid).map(function (w) { return w.n; }).join(", ") || t("none", "なし")), "#ffffff");
      if (twDone()) ui.line(0, -0.21, 0.042, t("For sale: ", "販売中: ") + TW_PLOTS.filter(function (w) { return !TW_OWN[w.n]; }).length + " / " + TW_PLOTS.length, "#ffffff");
      if (st.plot && twDone()) ui.button(0, -0.34, 0.5, 0.085, PCOL.BLUE, "", "near", t("NEAREST LAND", "近くの土地を見る"));
      back("main"); return;
    }
    if (st.view === "m") {
      ui.block(0, 0.42, 0.56, 0.08, VM_COLORS[m.c][3], "", 0.012, null); ui.line(0, 0.42, 0.046, t("MACHINE ", "自販機 ") + m.id + t("", "号") + "  " + t("sold ", "販売 ") + m.t, "#ffffff");
      for (i = 0; i < 6; i++) {
        s = m.s[i];
        ui.button((i % 3 - 1) * 0.19, 0.29 - Math.floor(i / 3) * 0.16, 0.178, 0.145, !s ? "#3a3d46" : s[1] > 0 ? "#1f7a46" : "#7a2028", "", "slot:" + i, null);
        q = [(i % 3 - 1) * 0.19, 0.29 - Math.floor(i / 3) * 0.16];
        if (s) { ui.item(q[0], q[1] + 0.03, 0.06, s[0]); ui.line(q[0], q[1] - 0.042, Math.min(0.036, 0.16 / snsEm(pfmt(s[2]) + " x" + s[1])), pfmt(s[2]) + " x" + s[1], "#ffffff"); }
        else ui.line(q[0], q[1], 0.036, t("ADD", "商品を追加"), "#ffffff");
      }
      ui.button(0, -0.03, 0.56, 0.11, m.e > 0 ? PCOL.GOLD : PCOL.GREY, "", "cash", t("TAKE SALES ", "売上を受け取る ") + pfmt(m.e));
      ui.button(-0.145, -0.17, 0.27, 0.1, "#3a6ad0", "", "color", t("COLOR: ", "色: ") + t(VM_COLORS[m.c][1], VM_COLORS[m.c][2]));
      ui.button(0.145, -0.17, 0.27, 0.1, "#b04028", "", "remove", st.sure ? t("SURE?", "本当に撤去") : t("REMOVE", "撤去"));
      ui.line(0, -0.28, 0.036, t("Goods and sales come back to you", "撤去すると在庫と売上は戻ります"), "#c0c8d8");
      back("main"); return;
    }
    if (st.view === "s") {
      i = st.i; s = m.s[i];
      ui.block(0, 0.41, 0.56, 0.1, "#26262c", "", 0.012, null);
      if (s) { ui.item(-0.22, 0.41, 0.07, s[0]); ui.line(0.04, 0.41, Math.min(0.044, 0.42 / snsEm(s[0])), s[0], "#ffffff"); } else ui.line(0, 0.41, 0.042, t("Hold an item, then ADD", "商品を手に持って補充"), "#ffffff");
      ui.line(0, 0.32, 0.044, t("Stock ", "在庫 ") + (s ? s[1] : 0) + "   " + t("Price ", "価格 ") + (s ? pfmt(s[2]) : "-"), "#ffd860");
      for (q = 0; q < 3; q++) ui.button((q - 1) * 0.19, 0.22, 0.178, 0.095, "#1f7a46", "", "add:" + [1, 5, 0][q], [t("ADD 1", "補充 1個"), t("ADD 5", "補充 5個"), t("ADD ALL", "補充 全部")][q]);
      for (q = 0; q < 6; q++) ui.button((q % 3 - 1) * 0.19, 0.1 - Math.floor(q / 3) * 0.105, 0.178, 0.09, s && s[2] === VM.PRESETS[q] ? PCOL.GOLD : "#3a4a6a", "", "price:" + VM.PRESETS[q], VM.PRESETS[q] + t(" C", "コイン"));
      ui.button(0, -0.13, 0.56, 0.095, PCOL.BLUE, "", "type", t("TYPE A PRICE (chat)", "チャットで価格を入力"));
      ui.button(0, -0.25, 0.56, 0.095, "#b04028", "", "take", t("TAKE ALL OUT", "在庫を全部回収"));
      back("m"); return;
    }
    st.view = "main"; twLoad(); vmLoad();
    ui.button(0, 0.39, 0.56, 0.11, "#c8502a", "", "place", t("PUT UP A MACHINE ", "自販機を設置 ") + L.length + "/" + vmHas(pid));
    st.p = L.length > 5 && st.p ? 1 : 0;
    for (i = st.p * 5; i < 5 + st.p * 5; i++) {
      y = 0.265 - i % 5 * 0.105; s = L[i];
      if (s) ui.button(0, y, 0.56, 0.092, VM_COLORS[s.c][3], "", "open:" + s.id, t("MACHINE ", "自販機 ") + s.id + t("", "号") + "  " + t("sales ", "売上 ") + pfmt(s.e));
      else if (i === L.length) ui.line(0, y, 0.038, vmHas(pid) > L.length ? t("On your land: !vending", "自分の土地で !vending") : t("Machines: BLOZON > SHOP GOODS", "自販機は BLOZON のお店用品で販売中"), "#c0c8d8");
    }
    ui.button(0, -0.3, 0.56, 0.11, "#3a6a2a", "", "land", t("LAND IN THE TOWN", "町の土地を見る・買う"));
    if (L.length > 5) ui.button(0, -0.42, 0.56, 0.085, PCOL.GREY, "", "more", t("MORE MACHINES ", "ほかの自販機 ") + (st.p + 1) + "/2");
    ui.hud([t("My Shop", "お店")]);
  },
  onClick: function (pid, btn, ui) {
    var st = ui.state, k = btn.split(":"), n = Number(k[1]), m = st.m && vmFind(st.m), sure = st.sure;
    st.sure = null;
    if (k[0] === "go") { st.view = k[1]; return true; }
    if (k[0] === "more") { st.p = 1 - st.p; return true; }
    if (k[0] === "land" || k[0] === "near") { st.view = "land"; st.plot = null; return true; }
    if (k[0] === "buy") { twBuy(pid, TW_PLOTS[n - 1]); return true; }
    if (k[0] === "sell") { if (!sure) st.sure = 1; else twSell(pid, TW_PLOTS[n - 1]); return true; }
    if (k[0] === "place") { vmPlace(pid); return true; }
    if (k[0] === "open") { st.m = n; st.view = "m"; return true; }
    if (!vmMine(pid, m)) { st.view = "main"; return true; }
    if (k[0] === "slot") { st.i = n; st.view = "s"; return true; }
    if (k[0] === "remove" && !sure) { st.sure = 1; return true; }
    if (!shopNear(pid, m)) return true;
    if (k[0] === "cash") vmCollect(pid, m);
    else if (k[0] === "color") vmPaint(m, (m.c + 1) % VM_COLORS.length);
    else if (k[0] === "remove") { if (vmRemove(pid, m)) st.view = "main"; }
    else if (k[0] === "add") vmStock(pid, m, st.i, n);
    else if (k[0] === "price") vmPrice(pid, m, st.i, n);
    else if (k[0] === "take") vmTake(pid, m, st.i);
    else if (k[0] === "type") { PENDING_CHAT[pid] = { vm: m.id, i: st.i }; vmSay(pid, "Type the price into the chat (a number).", "チャットに価格を数字で入力してください。", "#ffd860"); }
    return true;
  }
});
