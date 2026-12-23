// ============================================================================
// 04_cash.js  -  CASH: diamonds and other resources of the inventory -> Coins of the phone
//   PHONE_CONFIG.CASH_ITEMS: items and prices. One way only; BLOZON sells the same things for far more.
//   Only what really left the inventory is paid.
// ============================================================================
var CASH_ROWS = 4, CASH_COUNTS = [1, 10, 64, 0];               // 0 = all
function cashHave(pid, item) {                                // null: the game does not say. Creative (endless items): nothing to sell
  var n = typeof api.getInventoryItemAmount === "function" ? psafe(function () { return api.getInventoryItemAmount(pid, item); }, null) : null;
  return typeof n === "number" && isFinite(n) ? Math.max(0, Math.floor(n)) : null;
}
function cashSell(pid, it, most) {                            // how many were sold
  var had = cashHave(pid, it[0]), n = Math.min(had || 0, most || Infinity), left;
  if (n <= 0) return 0;
  try { api.removeItemName(pid, it[0], n); } catch (e) { PHONE_ERRORS.push("cash " + it[0] + ": " + String(e && e.message || e)); }
  left = cashHave(pid, it[0]);
  n = left === null ? 0 : Math.max(0, Math.min(n, had - left));
  if (n) { PD(pid).coins += n * it[1]; statAdd(pid, "earned", n * it[1]); savePhoneData(pid); }
  return n;
}
registerApp({
  id: "cash", name: "Cash", jp: "換金", iconColor: "#157a5a", icon: [0.18, -0.16, 0.42, 0.42, "#ffcf3a"],
  defaultInstalled: true, since: 2, core: true, price: 0,
  description: "Turn diamonds and other resources into Coins.", descJp: "ダイヤなどの資源をコインに換金。",
  list: function (st) { return PHONE_CONFIG.CASH_ITEMS.slice(st.page * CASH_ROWS, (st.page + 1) * CASH_ROWS); },
  key: function (pid, st) { return this.list(st).map(function (it) { return cashHave(pid, it[0]); }).join(); },
  render: function (pid, ui) {
    var st = ui.state, t = ui.t, letters = lettersOn(pid), bg = "#26262c", pages = Math.max(1, Math.ceil(PHONE_CONFIG.CASH_ITEMS.length / CASH_ROWS));
    st.page = Math.min(st.page || 0, pages - 1); st.n = st.n || 0;
    var L = this.list(st), most = CASH_COUNTS[st.n], word = most ? t("x", "") + most + t("", "個") : t("ALL", "全部"), hud = [t("Coins: ", "コイン: ") + pfmt(PD(pid).coins)];
    st.key = this.key(pid, st);
    L.forEach(function (it, i) {
      var y = 0.385 - i * 0.168, had = cashHave(pid, it[0]) || 0, n = most ? Math.min(most, had) : had, nm = t(it[0], it[2]), one = it[1] + coinWord(pid), pay = t("[SELL] ", "[換金] ") + nm + " x" + n + " -> +" + pfmt(n * it[1]) + coinWord(pid);
      if (PHONES[pid].max >= 60) ui.block(0, y, 0.58, 0.15, bg, nm + ": " + one + t(" each, you have ", " / 1個、所持 ") + had, 0.012, null);
      if (PHONES[pid].max >= 60) ui.part(-0.222, y, 0.11, 0.11, pShade(it[3], 0.35), 0.014, 0.006, pShade(it[3], 0.25));
      if (letters) ui.words(-0.155, y, 0.036, it[0].toUpperCase(), "#ffffff", { align: "left", maxW: 0.24 }, it[2]);
      else if (labelsOn(pid)) {
        ui.line(-0.152, y + 0.044, Math.min(0.046, 0.28 / snsEm(nm)), nm, "#ffffff", "left", snsEm(nm));
        ui.line(-0.152, y - 0.005, 0.036, one, "#ffd860", "left"); ui.line(-0.152, y - 0.048, 0.036, t("You have ", "所持 ") + pfmt(had), had ? "#dfe4ec" : "#9aa0ac", "left");
      }
      ui.button(0.209, y, 0.14, 0.095, n ? PCOL.GREEN : PCOL.GREY, pay, "sell:" + (st.page * CASH_ROWS + i), t("SELL", "換金"));
      hud.push(nm + " x" + had + " : " + one);
    });
    ui.button(pages > 1 ? -0.14 : 0, -0.36, pages > 1 ? 0.27 : 0.55, 0.11, PCOL.GOLD, t("[AMOUNT] ", "[数量] ") + word + t(" (click = change)", " (クリックで変更)"), "n", ui.w("AMOUNT " + (most || "ALL"), "カズ " + (most || "ゼンブ")) || t("AMOUNT ", "数量 ") + word);
    if (pages > 1) ui.button(0.14, -0.36, 0.27, 0.11, PCOL.GREY, t("[NEXT] Page ", "[次へ] ページ ") + (st.page + 1) + "/" + pages, "page", ui.w("NEXT " + (st.page + 1) + "/" + pages, "ツギヘ " + (st.page + 1) + "/" + pages) || t("NEXT ", "次へ ") + (st.page + 1) + "/" + pages);
    if (PHONES[pid].max >= 60) L.forEach(function (it, i) { ui.item(-0.222, 0.385 - i * 0.168, 0.095, it[0]); ui.sign(0.209, 0.385 - i * 0.168, 0.04, String(it[1]), "#ffffff", { maxW: 0.14 }); });
    ui.sign(-0.14, -0.36, 0.042, most ? "x" + most : "ALL", "#2a1c06", { maxW: 0.2 }); if (pages > 1) ui.sign(0.14, -0.36, 0.04, (st.page + 1) + "/" + pages + " >", "#ffffff");
    ui.hud(hud);
  },
  onClick: function (pid, btn, ui) {
    var st = ui.state, t = ui.t, C = PHONE_CONFIG.CASH_ITEMS, it, had, n;
    if (btn === "n") { st.n = (st.n + 1) % CASH_COUNTS.length; return true; }
    if (btn === "page") { st.page = (st.page + 1) % Math.ceil(C.length / CASH_ROWS); return true; }
    if (btn.indexOf("sell:") || !(it = C[Number(btn.slice(5))])) return false;
    had = cashHave(pid, it[0]); n = cashSell(pid, it, CASH_COUNTS[st.n]);
    if (n) { ui.toast(t("Sold ", "換金: ") + t(it[0], it[2]) + " x" + n + " (+" + pfmt(n * it[1]) + coinWord(pid) + ")", "#80ff90"); pSound(pid); return true; }
    ui.toast(!had ? t("You have no " + it[0] + ".", it[2] + " を持っていません。") : t("The game did not take the item, nothing was paid.", "アイテムを受け取れなかったので、換金していません。"), "#ff8080");
    return false;
  },
  onTick: function (pid, ui) { if (ui.state.key !== this.key(pid, ui.state)) ui.refresh(); }      // mined, dropped or sold something
});
