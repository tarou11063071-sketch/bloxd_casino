// ============================================================================
// 09_shop_app.js  -  App "My Shop": your vending machines (fill, prices, sales, color) and land in the town
//   views: main, m (one machine), s (one slot), land (plots of the town), wild (squares outside). shopOpen(pid, state) opens it from the world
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
  if (m && w.txt) { if (vmMine(pid, m) && !/^(cancel|キャンセル)$/i.test(String(text).trim())) vmWrite(pid, m, text); }
  else if (m && vmMine(pid, m) && vmPrice(pid, m, w.i, n)) vmSay(pid, "Price: " + pfmt(n), "価格を " + pfmt(n) + " コインにしました", "#80ff90");
  if (ph && ph.app === "shop") phoneRenderApp(ph);
}
function shopNear(pid, m) { var p = camPos(pid); if (p && camFar(p, [m.x, m.y, m.z]) < 14) return true; vmSay(pid, "Go there first.", "その品の近くで操作してください。", "#ffd860"); return false; }

registerApp({
  id: "shop", name: "My Shop", jp: "お店", iconColor: "#c8502a", icon: [0, 0.16, 0.66, 0.24, "#ffe0b0"],
  defaultInstalled: false, price: 0,
  description: "Your vending machines and your land.", descJp: "自販機の管理と、土地の購入。",
  render: function (pid, ui) {
    var st = ui.state, t = ui.t, L = vmOf(pid), m = st.m && vmFind(st.m), back = function (to) { ui.button(0, -0.46, 0.5, 0.085, PCOL.GREY, "", "go:" + to, t("BACK", "戻る")); }, i, s, y, q, p, o, at, x;
    if ((st.view === "m" || st.view === "s") && !vmMine(pid, m)) st.view = "main";
    if (st.view === "land") {
      twLoad(); q = st.plot ? [twLand(st.plot), 0] : twNear(pid); p = q && q[0]; o = p && TW_OWN[p.n];
      ui.block(0, 0.4, 0.56, 0.1, "#3a6a2a", t("LAND", "土地"), 0.012, p ? t("LAND No. ", "土地 ") + p.n + t("", "番") : t("LAND", "土地"));
      if (!twDone()) ui.line(0, 0.2, 0.045, TW ? t("The town is being built", "町を作っている途中です") : t("No town yet (/town)", "町はまだありません (/town)"), "#ffffff");
      else if (!p) ui.line(0, 0.2, 0.045, t("All land is sold", "空いている土地はありません"), "#ffffff");
      else {
        ui.line(0, 0.29, 0.042, twW(p) + " x " + twD(p) + t(" blocks", " ブロック") + (p.d > 9 ? t(", big plot", "・大きな区画") : ""), "#cfe8c0");
        ui.line(0, 0.21, 0.046, o ? t("Owner: ", "持ち主: ") + o[1] : t("For sale: ", "売り出し中: ") + pfmt(twPrice(p)) + coinWord(pid), o ? "#ffffff" : "#ffd860");
        if (q[1]) { var c = camPos(pid); ui.line(0, 0.13, 0.042, compassText(pid, TW.x + p.x + twW(p) / 2 - c[0], TW.z + p.z + twD(p) / 2 - c[2]) + "  " + q[1] + t(" blocks away", "ブロック先"), "#a9d4ff"); }
        if (!o) this.buy(pid, ui, p, 0.01, 0.13);
        else if (twMine(pid, p)) this.mine(ui, p, st, 0.035); else if (rentOf(p)) ui.button(0, 0.01, 0.56, 0.11, "#3a6a2a", "", "torent", t("FOR RENT: ", "賃貸: 1日 ") + pfmt(rentOf(p).p));
      }
      ui.line(0, -0.15, 0.04, t("Your plots: ", "所有中の区画: ") + (twOwned(pid).filter(function (w) { return !w.wild; }).map(function (w) { return w.n; }).join(", ") || t("none", "なし")), "#ffffff");
      if (twDone()) ui.line(0, -0.21, 0.04, t("For sale: ", "販売中: ") + TW_PLOTS.filter(function (w) { return !TW_OWN[w.n]; }).length + " / " + TW_PLOTS.length, "#ffffff");
      if (st.plot && twDone()) ui.button(-0.145, -0.33, 0.27, 0.085, PCOL.BLUE, "", "near", t("NEAREST", "近くの区画"));
      ui.button(st.plot && twDone() ? 0.145 : 0, -0.33, st.plot && twDone() ? 0.27 : 0.56, 0.085, "#8a6a20", "", "wild", t("LAND OUTSIDE", "町の外の土地"));
      back("main"); return;
    }
    if (st.view === "wild") {                                  // 9 squares around the player, north at the top. The one in the middle: where the player stands
      twLoad(); at = camPos(pid) || [0, 0, 0]; if (!st.at) st.at = twCell(Math.floor(at[0]), Math.floor(at[2]));
      q = twLand(st.at); p = twLand(st.cell || st.at); o = TW_OWN[p.n];
      ui.block(0, 0.42, 0.56, 0.08, "#8a6a20", t("LAND OUTSIDE", "町の外の土地"), 0.012, t("LAND OUTSIDE THE TOWN", "町の外の土地"));
      ui.line(0, 0.352, 0.033, t("Blocks: free. Shops, protection: buy", "ブロックは自由。お店と保護には購入が必要"), "#cfd6e4");
      for (i = 0; i < 9; i++) {
        s = twLand((q.x / TOWN.WILD + i % 3 - 1) + "," + (q.z / TOWN.WILD + 1 - Math.floor(i / 3))); y = TW_OWN[s.n];
        ui.button((i % 3 - 1) * 0.128, 0.27 - Math.floor(i / 3) * 0.106, 0.12, 0.098, s.n === p.n ? "#d0a020" : y ? (twMine(pid, s) ? "#25a04a" : "#a03028") : twWildFree(s) ? "#4a5a48" : "#2a4a8a", "", "cell:" + s.n, y ? (twMine(pid, s) ? t("MINE", "自分") : t("SOLD", "他の人")) : twWildFree(s) ? (i === 4 ? t("HERE", "ここ") : t("FREE", "空き")) : t("TOWN", "町"));
      }
      s = o ? t("Owner: ", "持ち主: ") + o[1] : twWildFree(p) ? t("16 x 16 blocks: ", "16 x 16 ブロック: ") + pfmt(twPrice(p)) + coinWord(pid) : t("This belongs to the town", "ここは町の土地です");
      ui.line(0, -0.03, Math.min(0.044, 0.56 / snsEm(s)), s, o ? "#ffffff" : "#ffd860");
      if (o && twMine(pid, p)) this.mine(ui, p, st, -0.122);
      else if (!o && twWildFree(p)) this.buy(pid, ui, p, -0.125, 0.115);
      ui.button(-0.145, -0.255, 0.27, 0.085, "#3a6ad0", "", "line", t("SHOW THE EDGE", "境界を見る")); ui.button(0.145, -0.255, 0.27, 0.085, "#3a6a2a", "", "land", t("TOWN PLOTS", "町の区画"));
      ui.line(0, -0.335, 0.036, t("Yours outside: ", "町の外の所有数: ") + twOwned(pid).filter(function (w) { return w.wild; }).length + " / " + twMost(true) + t("   tax ", "   税 ") + ECO.TAX_WILD + t(" a day", " / 日"), "#ffffff");
      back("main"); return;
    }
    if (st.view === "m") {
      ui.block(0, 0.42, 0.56, 0.08, VM_COLORS[m.c][3], "", 0.012, null); x = vmName(pid, m.k) + " " + m.id + t("", "号") + (m.k !== 2 && !vmSells(m.k) ? "" : "  " + (m.k === 2 ? t("bought ", "買取 ") : t("sold ", "販売 ")) + m.t); ui.line(0, 0.42, Math.min(0.046, 0.53 / snsEm(x)), x, VM_COLORS[m.c][0] === "White Concrete" || m.c === 4 ? "#101216" : "#ffffff");
      if (!vmSells(m.k)) this.kind(ui, pid, m);
      else for (i = 0; i < m.s.length; i++) {
        s = m.s[i];
        q = m.s.length < 2 ? [0, 0.21] : [(i % 3 - 1) * 0.19, 0.29 - Math.floor(i / 3) * 0.16];
        ui.button(q[0], q[1], 0.178, 0.145, !s ? "#3a3d46" : s[1] > 0 ? "#1f7a46" : "#7a2028", "", "slot:" + i, null);
        if (s) { ui.item(q[0], q[1] + 0.03, 0.06, s[0]); ui.line(q[0], q[1] - 0.042, Math.min(0.036, 0.16 / snsEm(pfmt(s[2]) + " x" + s[1])), pfmt(s[2]) + " x" + s[1], "#ffffff"); }
        else ui.line(q[0], q[1], 0.036, t("ADD", "商品を追加"), "#ffffff");
      }
      if (m.k === 3) ui.line(0, 0.045, 0.036, t("One price, a random good: ", "1回の値段は共通: ") + pfmt(vmGachaPrice(m)) + coinWord(pid), "#ffd860");
      if (vmSells(m.k)) ui.button(0, -0.03, 0.56, 0.11, m.e > 0 ? PCOL.GOLD : PCOL.GREY, "", "cash", t("TAKE SALES ", "売上を受け取る ") + pfmt(m.e));
      if (VM_KINDS[m.k].c !== undefined) ui.button(-0.145, -0.17, 0.27, 0.1, "#3a6ad0", "", "color", t("COLOR: ", "色: ") + t(VM_COLORS[m.c][1], VM_COLORS[m.c][2]));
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
      if (s) { x = t("NPC customers pay about ", "NPCのお客さんが買う目安: ") + pfmt(npcGuide(s[0])) + coinWord(pid); ui.line(0, -0.345, Math.min(0.038, 0.56 / snsEm(x)), x, "#80ff90"); }
      back("m"); return;
    }
    if (st.view === "goods") {                                 // everything besides the machine: click = put it up in front of you
      x = t("Press, then right click your land", "押したら、自分の土地の地面を右クリック"); ui.line(0, 0.42, 0.56 / snsEm(x), x, "#ffd860");
      q = Math.ceil((VM_KINDS.length - 1) / 6); st.g = (st.g || 0) % q;
      for (i = st.g * 6 + 1; i < VM_KINDS.length && i < st.g * 6 + 7; i++) { y = 0.33 - (i - 1) % 6 * 0.1; ui.button(0, y, 0.56, 0.09, vmHas(pid, i) > vmCount(pid, i) ? "#25a04a" : "#3a3d46", "", "put:" + i, vmName(pid, i) + "  " + (vmHas(pid, i) ? t("placed ", "設置 ") + vmCount(pid, i) + "/" + vmHas(pid, i) : pfmt(VM_KINDS[i].price) + coinWord(pid))); }
      s = npcDay(pid); x = t("NPC customers today: ", "今日のNPCのお客さん: ") + pfmt(s[1]) + " / " + pfmt(npcMost(pid)); ui.line(0, -0.24, Math.min(0.04, 0.56 / snsEm(x)), x, "#80ff90");
      s = npcMood(Date.now()); ui.line(0, -0.29, 0.036, t("The street now: ", "いまの客足: ") + t(s[1], s[2]), "#ffd860");
      ui.button(0, -0.36, 0.56, 0.08, PCOL.BLUE, "", "page", t("MORE THINGS ", "ほかの品 ") + (st.g + 1) + "/" + q);
      back("main"); return;
    }
    st.view = "main"; twLoad(); vmLoad();
    ui.button(-0.145, 0.39, 0.27, 0.11, "#c8502a", "", "place", t("MACHINE ", "自販機を設置 ") + vmCount(pid) + "/" + vmHas(pid)); ui.button(0.145, 0.39, 0.27, 0.11, "#7a4aa0", "", "go:goods", t("OTHER THINGS", "ほかの品を置く"));
    q = Math.max(1, Math.ceil(L.length / 5)); st.p = (st.p || 0) % q;
    for (i = st.p * 5; i < 5 + st.p * 5; i++) {
      y = 0.265 - i % 5 * 0.105; s = L[i];
      if (s) ui.button(0, y, 0.56, 0.092, VM_COLORS[s.c][3], "", "open:" + s.id, vmName(pid, s.k) + " " + s.id + t("", "号") + (s.k !== 2 && !vmSells(s.k) ? "" : "  " + (s.k === 2 ? t("Coins ", "資金 ") : t("sales ", "売上 ")) + pfmt(s.e)));
      else if (i === L.length) ui.line(0, y, 0.038, vmHas(pid) > vmCount(pid) ? t("Press MACHINE to put it up", "「自販機を設置」で置けます") : t("Buy them: BLOZON > SHOP GOODS", "BLOZON の「お店用品」で販売中"), "#c0c8d8");
    }
    ui.button(-0.145, -0.3, 0.27, 0.11, "#3a6a2a", "", "land", t("TOWN PLOTS", "町の区画")); ui.button(0.145, -0.3, 0.27, 0.11, "#8a6a20", "", "wild", t("LAND OUTSIDE", "町の外の土地"));
    if (L.length > 5) ui.button(0, -0.42, 0.56, 0.085, PCOL.GREY, "", "more", t("MORE ", "次のページ ") + (st.p + 1) + "/" + q);
    ui.hud([t("My Shop", "お店")]);
  },
  kind: function (ui, pid, m) {                                // the page of a buying box, a sign, a register
    var t = ui.t, s = m.s[0], i, x;
    if (m.k === 2) {
      x = s ? s[0] + "  " + pfmt(s[2]) + coinWord(pid) : t("Hold the item, then SET", "買い取りたい品を手に持って「決める」"); ui.line(0, 0.345, Math.min(0.044, 0.56 / snsEm(x)), x, "#ffd860");
      ui.button(-0.145, 0.265, 0.27, 0.085, "#1f7a46", "", "want", t("SET THE ITEM", "手の品に決める")); ui.button(0.145, 0.265, 0.27, 0.085, PCOL.BLUE, "", "type", t("TYPE A PRICE", "価格を入力"));
      for (i = 0; i < 6; i++) ui.button((i - 2.5) * 0.0945, 0.17, 0.088, 0.08, s && s[2] === VM.PRESETS[i] ? PCOL.GOLD : "#3a4a6a", "", "price:" + VM.PRESETS[i], String(VM.PRESETS[i]));
      x = t("Coins in it ", "買取資金 ") + pfmt(m.e) + "   " + t("Goods ", "買った数 ") + (s ? s[1] : 0); ui.line(0, 0.1, Math.min(0.04, 0.56 / snsEm(x)), x, "#ffffff");
      for (i = 0; i < 3; i++) ui.button((i - 1) * 0.19, 0.03, 0.178, 0.08, "#8a6a20", "", "fund:" + VM_FUND[i], "+" + pfmt(VM_FUND[i]));
      ui.button(-0.145, -0.065, 0.27, 0.08, "#1f7a46", "", "take", t("TAKE GOODS", "品を回収")); ui.button(0.145, -0.065, 0.27, 0.08, PCOL.GOLD, "", "cash", t("TAKE COINS", "資金を戻す"));
    } else if (m.k === 4) {
      ui.line(0, 0.345, Math.min(0.044, 0.56 / snsEm(m.w)), m.w, "#ffd860");
      for (i = 0; i < VM_WORDS.length; i++) ui.button(0, 0.275 - i * 0.073, 0.56, 0.066, m.w === VM_WORDS[i] ? PCOL.GOLD : "#3a4a6a", "", "word:" + i, VM_WORDS[i]);
      ui.button(0, -0.082, 0.56, 0.066, PCOL.BLUE, "", "write", t("TYPE YOUR OWN (chat)", "チャットで好きな文字を入力"));
    } else if (m.k > 5) {
      i = vmHelp(m.k); [i, i === VM_NICE ? ["", ""] : VM_NICE].forEach(function (q, k) { x = t(q[0], q[1]); if (x) ui.line(0, 0.25 - k * 0.09, Math.min(0.04, 0.56 / snsEm(x)), x, k ? "#80ff90" : "#ffffff"); });
      if (VM_KINDS[m.k].use === "make" && s) ui.button(0, 0.05, 0.56, 0.1, PCOL.BLUE, "", "type", t("PRICE FOR ONE: ", "卸売の値段 (1個): ") + pfmt(s[2]));
    } else {
      ui.line(0, 0.3, 0.044, t("Sales of your whole shop", "お店全部の売上"), "#ffffff"); ui.line(0, 0.2, 0.07, pfmt(vmSales(pid)) + coinWord(pid), "#ffd860");
      ui.button(0, 0.05, 0.56, 0.12, vmSales(pid) ? PCOL.GOLD : PCOL.GREY, "", "all", t("TAKE EVERYTHING", "全部受け取る")); x = t("NPCs in line: right click = 10% tip", "客が並んだら右クリックで会計 (チップ10%)"); ui.line(0, -0.05, Math.min(0.036, 0.56 / snsEm(x)), x, "#c0c8d8");
    }
  },
  mine: function (ui, p, st, y) {                              // own land: sell it, give it to the company or let the company build there
    var o = TW_OWN[p.n], t = ui.t, c = coLand(p), u = LAND_USE[luOf(p)], b = function (i, row, col, id, s) { ui.button((i - 1) * 0.194, y + row, 0.184, 0.068, col, "", id + ":" + p.n, s); };
    b(0, 0.037, "#b04028", "sell", st.sure ? t("SURE?", "本当に?") : t("SELL ", "売却 ") + Math.floor(twPrice(p) * TOWN.BACK));
    b(1, 0.037, c ? "#4a4c54" : "#2a5ac0", "firm", c ? t("TO ME", "個人に戻す") : t("TO FIRM", "会社の土地"));
    b(2, 0.037, u[2], "use", luOf(p) ? t("", "用途:") + t(u[0], u[1]) : t("SET USE", "用途を選ぶ"));
    b(0, -0.037, "#a0562a", "rset", o[5] && o[5].w ? t("RENTED", "貸出中") : t("RENT OUT", "賃貸に出す"));
    b(1, -0.037, o[6] ? "#c03028" : "#4a4c54", "pvp", o[6] ? t("PVP: ON", "PvP: オン") : t("PVP: OFF", "PvP: オフ"));
    if (!c) b(2, -0.037, o[3] ? "#25704a" : "#4a4c54", "team", o[3] ? t("STAFF: ON", "社員建築: オン") : t("STAFF: OFF", "社員建築: オフ"));
  },
  buy: function (pid, ui, p, y, h) {                         // the president chooses who pays
    var c = coOf(pid), t = ui.t, n = twPrice(p), b = !!c && c.o === snsWho(pid);
    ui.button(b ? -0.145 : 0, y, b ? 0.27 : 0.56, h, PD(pid).coins >= n ? "#25a04a" : "#6a3030", "", "buy:" + p.n, t("BUY ", "購入する ") + pfmt(n));
    if (b) ui.button(0.145, y, 0.27, h, c.m >= n ? "#2a5ac0" : "#6a3030", "", "buy:" + p.n + ":co", t("COMPANY BUYS", "会社で購入"));
  },
  onClick: function (pid, btn, ui) {
    var st = ui.state, k = btn.split(":"), n = Number(k[1]), m = st.m && vmFind(st.m), sure = st.sure, p, c;
    st.sure = null;
    if (k[0] === "go") { st.view = k[1]; return true; }
    if (k[0] === "more") { st.p = (st.p || 0) + 1; return true; }
    if (k[0] === "land" || k[0] === "near") { st.view = "land"; st.plot = null; return true; }
    if (k[0] === "wild") { st.view = "wild"; st.at = st.cell = null; return true; }
    if (k[0] === "cell") { st.cell = k[1]; return true; }
    if (k[0] === "line") { twBorder(pid, twLand(st.cell || st.at)); vmSay(pid, "Look at the lines around the land (12 seconds).", "土地の周りの線を見てください (12秒間)。", "#ffd860"); return false; }
    if (k[0] === "torent") { ecoOpen(pid, "eco", ecoFirst(pid, {}, "rent")); return false; }
    if (k[0] === "pvp") { pvpSet(pid, twLand(k[1])); return true; }
    if (k[0] === "use") { ecoOpen(pid, "eco", { view: "use", land: k[1] }); return false; }
    if (k[0] === "firm") { coLandSet(pid, twLand(k[1])); return true; }
    if (k[0] === "team") { p = twLand(k[1]); if (twMine(pid, p)) { TW_OWN[p.n][3] = TW_OWN[p.n][3] ? 0 : 1; ecoOwnSave(); } return true; }
    if (k[0] === "buy") { p = twLand(k[1]); c = coOf(pid); if (k[2] && !(c && c.o === snsWho(pid))) return true; if (p && twBuy(pid, p, k[2] && c)) { closePhone(pid, true); return false; } return true; }      // closed: a phone in front of the eyes takes the clicks, nothing could be built
    if (k[0] === "rset") { ecoOpen(pid, "eco", { view: (rentOf(twLand(k[1])) || {}).w ? "rent" : "rset", land: k[1] }); return false; }
    if (k[0] === "sell") { if (!sure) st.sure = 1; else twSell(pid, twLand(k[1])); return true; }
    if (k[0] === "page") { st.g = (st.g || 0) + 1; return true; }
    if (k[0] === "place") return !vmPutStart(pid, 0);
    if (k[0] === "put") return !(VM_KINDS[n] && vmPutStart(pid, n));
    if (k[0] === "open") { st.m = n; st.view = "m"; return true; }
    if (!vmMine(pid, m)) { st.view = "main"; return true; }
    if (k[0] === "slot") { st.i = n; st.view = "s"; return true; }
    if (k[0] === "remove" && !sure) { st.sure = 1; return true; }
    if (!shopNear(pid, m)) return true;
    if (m.k === 2 || m.k === MK_K || m.k === 1 && st.view === "m") st.i = 0;
    if (k[0] === "want") { if (m.k === 2) vmWant(pid, m); return true; }
    if (k[0] === "fund") { if (m.k === 2) vmFund(pid, m, n); return true; }
    if (k[0] === "all") { if (m.k === 5) vmCollectAll(pid); return true; }
    if (k[0] === "word") { if (m.k === 4 && VM_WORDS[n]) vmWrite(pid, m, VM_WORDS[n]); return true; }
    if (k[0] === "write") { PENDING_CHAT[pid] = { vm: m.id, txt: 1 }; vmSay(pid, "Type the words of the sign into the chat (24 letters, \"cancel\" = stop). Bad words can get you banned.", "看板の文字をチャットに入力してください (24文字まで、やめるときは「キャンセル」)。不適切な言葉はBANされる可能性があります。", "#ffd860"); return true; }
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
