// ============================================================================
// 03_apps_core.js  -  Core apps: Bank / Casino (the map is in 03_app_map.js)
// ============================================================================

// Re-open a phone after a teleport (the phone must move with the player)
var PENDING_REOPEN = {};      // pid -> { at, app }
function warpPlayer(pid, pos, appAfter) {
  if (!PHONE_CONFIG.ALLOW_WARP) { pmsg(pid, tl(pid, "[PHONE] Warp is off on this server.", "[スマホ] このサーバーではワープできません。"), "#ff8080"); return; }
  closePhone(pid, true);
  psafe(function () { api.setPosition(pid, pos[0], pos[1], pos[2]); }, null);
  PENDING_REOPEN[pid] = { at: Date.now() + 400, app: appAfter || "home", pid: pid };
}

var COMPASS_EN = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
var COMPASS_JP = ["北", "北東", "東", "南東", "南", "南西", "西", "北西"];
function compassIdx(dx, dz) {               // N = +Z, E = +X: who looks along +Z has +X at the right hand
  var a = Math.atan2(dx, dz) * 180 / Math.PI;
  return ((Math.round(a / 45) % 8) + 8) % 8;
}
function compassDir(dx, dz) { return COMPASS_EN[compassIdx(dx, dz)]; }
function compassText(pid, dx, dz) { var i = compassIdx(dx, dz); return isJP(pid) ? COMPASS_JP[i] + " (" + COMPASS_EN[i] + ")" : COMPASS_EN[i]; }

function blockAt(x, y, z) {
  var b = psafe(function () { return api.getBlock(x, y, z); }, null);
  if (b && typeof b === "object") b = b.name || b.id || "";
  return typeof b === "string" ? b : "";
}

// ============================================================================
// BANK
// ============================================================================
var SEND_AMOUNTS = [100, 500, 1000, 5000];

function bankMove(pid, dir, amt) {
  var d = PD(pid);
  var have = dir === "dep" ? d.coins : d.bank;
  var n = amt < 0 ? have : amt;
  if (n <= 0 || have < n) { pmsg(pid, dir === "dep" ? tl(pid, "[BANK] Not enough Coins in your wallet.", "[銀行] 財布のコインが足りません。") : tl(pid, "[BANK] Not enough money in the bank.", "[銀行] 銀行の残高が足りません。"), "#ff8080"); return; }
  if (dir === "dep") { d.coins -= n; d.bank += n; } else { d.bank -= n; d.coins += n; }
  markDirty(pid);
  pmsg(pid, dir === "dep" ? tl(pid, "[BANK] Deposited " + pfmt(n) + " Coins.", "[銀行] " + pfmt(n) + "コインを預けました。")
                          : tl(pid, "[BANK] Withdrew " + pfmt(n) + " Coins.", "[銀行] " + pfmt(n) + "コインを引き出しました。"), "#80ff90");
}

function sendTargets(pid) {
  var ids = onlineIds(), out = [];
  for (var i = 0; i < ids.length; i++) if (String(ids[i]) !== String(pid)) out.push(ids[i]);
  return out;
}

registerApp({
  id: "bank", name: "Bank", jp: "銀行", iconColor: "#1f8a48", icon: [0, -0.02, 0.62, 0.3, "#f0d060"], defaultInstalled: true, price: 0, core: true,
  description: "Deposit, withdraw and send Coins.", descJp: "コインの預け入れ・引き出し・送金。",
  render: function (pid, ui) {
    var st = ui.state, t = ui.t, d = PD(pid);
    if (st.amtIdx === undefined) st.amtIdx = 0;
    if (st.target === undefined) st.target = 0;
    // balance card: gold card with a dark stripe (dark look: a blue card with real text)
    var calm = PHONE_CONFIG.CALM && labelsOn(pid);
    if (calm) {
      ui.block(0, 0.375, 0.58, 0.19, "#1c56b8", null, 0.016, null); ui.part(0, 0.314, 0.58, 0.068, "#174a9c", 0.006, 0.004, "#174a9c"); ui.part(0.222, 0.424, 0.07, 0.05, "#e8c45a", 0.008, 0.004, "#e8c45a");
      ui.line(-0.265, 0.428, 0.04, t("Balance", "口座残高"), "#dbe8ff", "left"); ui.line(-0.265, 0.346, Math.min(0.08, 0.52 / snsEm(pfmt(d.bank))), pfmt(d.bank), "#ffffff", "left", snsEm(pfmt(d.bank)));
    } else {
    ui.block(0, 0.385, 0.55, 0.2, "#e0b85a", t("Wallet ", "財布 ") + pfmt(d.coins) + t("  /  Bank ", "  /  銀行 ") + pfmt(d.bank), 0.016, null);
    ui.part(0, 0.468, 0.55, 0.024, "#3a2a10", 0.006, 0.004); }
    var row = function (y, en, jp, color, dir) {
      var sg = dir === "dep" ? "+" : "-";
      ui.button(-0.185, y, 0.175, 0.105, color, t(en, jp) + " +100", dir + ":100", sg + "100");
      ui.button(0, y, 0.175, 0.105, color, t(en, jp) + " +500", dir + ":500", sg + "500");
      ui.button(0.185, y, 0.175, 0.105, pShade(color, 0.75), t(en, jp) + t(" ALL", " 全部"), dir + ":all", lettersOn(pid) ? t("ALL", "全部") : sg + t("ALL", "全部"));
    };
    row(0.155, "[DEPOSIT]", "[預ける]", PCOL.GREEN, "dep");
    row(-0.025, "[WITHDRAW]", "[引き出す]", PCOL.ORANGE, "wd");
    ui.block(0, -0.145, 0.55, calm ? 0.004 : 0.012, calm ? "#3a3a42" : pShade(PCOL.PURPLE, 0.8), t("Send (bank -> player's bank)", "送金 (銀行 -> 相手の銀行)"), 0.01, null);
    var tg = sendTargets(pid), tname = tg.length ? pname(tg[st.target % tg.length]) : t("nobody online", "オンラインの人なし");
    ui.button(0, -0.235, 0.55, 0.09, PCOL.CYAN, t("[TO] ", "[送り先] ") + tname + t(" (click = next)", " (クリックで切替)"), "target", tg.length ? ui.w("TO " + tname, tname + "ヘ") : ui.w("NOBODY ONLINE", "アイテガ イナイ"));
    ui.button(-0.14, -0.345, 0.27, 0.105, PCOL.GOLD, t("[AMOUNT] ", "[金額] ") + SEND_AMOUNTS[st.amtIdx] + t(" (click = change)", " (クリックで変更)"), "amount", lettersOn(pid) ? String(SEND_AMOUNTS[st.amtIdx]) : undefined);
    ui.button(0.14, -0.345, 0.27, 0.105, PCOL.PURPLE, t("[SEND] ", "[送金] ") + SEND_AMOUNTS[st.amtIdx] + coinWord(pid) + " -> " + tname, "send", t("SEND", "送金"));
    // card: bank balance (big); arrows and amounts on the buttons
    if (!calm) ui.sign(0.25, 0.4, 0.08, signNum(d.bank), "#2a1c06", { align: "right", maxW: 0.36, display: true });
    ui.sign(-0.185, 0.155, 0.045, "+100", "#ffffff", { maxW: 0.13 }); ui.sign(0, 0.155, 0.045, "+500", "#ffffff", { maxW: 0.13 });
    ui.sign(-0.185, -0.025, 0.045, "-100", "#ffffff", { maxW: 0.13 }); ui.sign(0, -0.025, 0.045, "-500", "#ffffff", { maxW: 0.13 });
    ui.sign(0.14, -0.345, 0.04, ">", "#ffffff");
    ui.sign(-0.14, -0.345, 0.042, String(SEND_AMOUNTS[st.amtIdx]), "#2a1c06", { maxW: 0.14 });
    ui.sign(0, -0.235, 0.042, "TO", "#0a3038");
    if (lettersOn(pid)) ui.words(-0.25, 0.4, 0.046, "BANK", "#15161a", { align: "left" }, "ギンコウ"); else if (!calm) ui.sign(-0.25, 0.4, 0.055, "BANK", "#4a3408", { align: "left", display: true, maxW: 0.11 });
    ui.words(-0.25, 0.316, 0.038, "WALLET", "#15161a", { align: "left" }, "サイフ"); ui.words(0.25, 0.316, 0.038, signNum(d.coins), "#15161a", { align: "right", maxW: 0.3 });
    ui.caption(0, 0.241, 0.042, "DEPOSIT", "預ける", "#70f090", "アズケル"); ui.caption(0, 0.061, 0.042, "WITHDRAW", "引き出す", "#ffb060", "ヒキダス");
    this.hudLines(pid, ui);
  },
  hudLines: function (pid, ui) {
    var d = PD(pid), tg = sendTargets(pid), t = ui.t;
    ui.hud([t("Wallet: ", "財布: ") + pfmt(d.coins), t("Bank: ", "銀行: ") + pfmt(d.bank),
            t("Send to: ", "送り先: ") + (tg.length ? pname(tg[ui.state.target % tg.length]) : "-") + "   " + t("Amount: ", "金額: ") + SEND_AMOUNTS[ui.state.amtIdx]]);
  },
  onClick: function (pid, btn, ui) {
    var st = ui.state, t = ui.t;
    var parts = btn.split(":");
    if (parts[0] === "dep" || parts[0] === "wd") { bankMove(pid, parts[0], parts[1] === "all" ? -1 : Number(parts[1])); return true; }
    if (btn === "target") { st.target = (st.target + 1) % Math.max(1, sendTargets(pid).length); return true; }
    if (btn === "amount") { st.amtIdx = (st.amtIdx + 1) % SEND_AMOUNTS.length; return true; }
    if (btn === "send") {
      var tg = sendTargets(pid);
      if (!tg.length) { ui.toast(t("Nobody else is online.", "他にオンラインの人がいません。"), "#ff8080"); return false; }
      var to = tg[st.target % tg.length], amt = SEND_AMOUNTS[st.amtIdx], d = PD(pid);
      if (d.bank < amt) { ui.toast(t("Not enough money in the bank.", "銀行の残高が足りません。"), "#ff8080"); return false; }
      var td = PD(to);
      d.bank -= amt; td.bank += amt;
      markDirty(pid); markDirty(to);
      ui.toast(t("Sent " + pfmt(amt) + " Coins to " + pname(to) + ".", pname(to) + " さんに " + pfmt(amt) + "コインを送金しました。"), "#80ff90");
      pmsg(to, tl(to, "[BANK] " + pname(pid) + " sent you " + pfmt(amt) + " Coins.", "[銀行] " + pname(pid) + " さんから " + pfmt(amt) + "コインが届きました。"), "#80ff90");
      pSound(to); phoneNotify(to, "bank", tl(to, "Bank", "銀行"), pname(pid) + tl(to, " sent you ", " さんから ") + pfmt(amt) + tl(to, " Coins", " コイン"));
      return true;
    }
    return false;
  }
});

// ============================================================================
// CASINO  (chips, jackpot, VIP, online games)
// ============================================================================
// registerOnlineGame({ id, name, jp, color, render(pid, ui, gs), onClick(pid, btn, ui, gs) })
var ONLINE_GAMES = [];
function registerOnlineGame(g) { ONLINE_GAMES.push(g); }
function casinoGame(st) {
  if (!st.view || st.view.indexOf("g:") !== 0) return null;
  for (var i = 0; i < ONLINE_GAMES.length; i++) if ("g:" + ONLINE_GAMES[i].id === st.view) return ONLINE_GAMES[i];
  return null;
}

registerApp({
  id: "casino", name: "Casino", jp: "カジノ", iconColor: "#8a1424", icon: [0, 0, 0.5, 0.5, "#f0c830"], defaultInstalled: true, price: 0, core: true,
  description: "Chips, jackpot, VIP rank and online games.", descJp: "チップ両替、ジャックポット、VIPランク、オンラインカジノ。",
  render: function (pid, ui) {
    var st = ui.state, t = ui.t;
    var og = casinoGame(st);
    if (og) { st.gs = st.gs || {}; og.render(pid, ui, st.gs[og.id] || (st.gs[og.id] = {})); return; }
    if (st.view === "online") {
      ui.block(0, 0.4, 0.54, 0.08, "#5a0c18", t("ONLINE CASINO", "オンラインカジノ"), 0.012);
      ui.part(0, 0.355, 0.5, 0.01, "#f0d060", 0.004, 0.004, "#f0d060");
      for (var i = 0; i < ONLINE_GAMES.length && i < 4; i++) {
        var g = ONLINE_GAMES[i], gy = 0.24 - i * 0.14, gname = t(g.name, g.jp);
        ui.button(0, gy, 0.5, 0.11, g.color, t("[PLAY] ", "[遊ぶ] ") + gname, "game:" + i, null);
        ui.label(0.035, gy, 0.4, 0.1, gname, pFace(g.color));
        ui.part(-0.21, gy, 0.05, 0.05, "#ffffff", 0.016, 0.008, "#ffffff", t("[PLAY] ", "[遊ぶ] ") + gname, "game:" + i);
      }
      ui.button(0, -0.4, 0.42, 0.085, PCOL.GREY, t("[BACK] Casino", "[戻る] カジノ"), "back", t("BACK", "戻る"));
      ui.sign(0, 0.405, 0.045, "CASINO", "#ffe080");
      for (var gs2 = 0; gs2 < ONLINE_GAMES.length && gs2 < 4; gs2++) if (ONLINE_GAMES[gs2].sign) ui.sign(0.03, 0.24 - gs2 * 0.14, 0.05, ONLINE_GAMES[gs2].sign, labelColor(ONLINE_GAMES[gs2].color), { maxW: 0.36 });
      var names = [];
      for (var n = 0; n < ONLINE_GAMES.length; n++) names.push(t(ONLINE_GAMES[n].name, ONLINE_GAMES[n].jp));
      ui.hud([t("Online Casino (Coins)", "オンラインカジノ (コインで遊ぶ)"), names.join(" / ")]);
      return;
    }
    var chips = PHONE_HOOKS.getChips(pid), jp = PHONE_HOOKS.getJackpot(), vip = vipRank(pid);
    ui.block(0, 0.42, 0.55, 0.11, "#a01828", t("JACKPOT ", "ジャックポット ") + pfmt(jp), 0.014, null);
    ui.part(0, 0.372, 0.5, 0.01, "#f0d060", 0.006, 0.004, "#f0d060");
    ui.block(-0.14, 0.28, 0.25, 0.09, "#5a2ab0", t("CHIPS ", "チップ ") + pfmt(chips), 0.014, null);
    ui.block(0.14, 0.28, 0.25, 0.09, "#262a34", "VIP " + vip, 0.014, ui.w("VIP " + vip.charAt(0), "VIP " + vip.charAt(0)));
    var ex = [["c2h:100", "+100"], ["c2h:500", "+500"], ["c2h:all", t(" ALL", " 全部")],
              ["h2c:100", "+100"], ["h2c:500", "+500"], ["h2c:all", t(" ALL", " 全部")]];
    for (var e = 0; e < ex.length; e++) {
      var lab = e < 3 ? t("[COINS -> CHIPS] ", "[コイン -> チップ] ") : t("[CHIPS -> COINS] ", "[チップ -> コイン] ");
      ui.button(((e % 3) - 1) * 0.185, 0.125 - Math.floor(e / 3) * 0.165, 0.175, 0.095, e < 3 ? PCOL.GOLD : PCOL.PURPLE, lab + ex[e][1], ex[e][0], e % 3 < 2 ? ex[e][1] : t("ALL", "全部"));
    }
    ui.caption(0, 0.203, 0.038, "BUY CHIPS", "チップを買う", "#ffd83a", "チップヲ カウ"); ui.caption(0, 0.041, 0.038, "SELL CHIPS", "チップを売る", "#ffffff", "チップヲ ウル");
    ui.button(0, -0.175, 0.55, 0.1, "#c88a10", t("[WARP] Casino", "[ワープ] カジノへ"), "warp", ui.w("WARP", "カジノヘ"));
    ui.button(0, -0.3, 0.55, 0.1, "#d83050", t("[OPEN] Online casino", "[開く] オンラインカジノ"), "online", ui.w("PLAY", "アソブ"));
    if (PHONE_CONFIG.CALM && labelsOn(pid)) {
      ui.line(-0.255, 0.426, 0.038, t("Jackpot", "ジャックポット"), "#ffd9de", "left"); ui.sign(0.255, 0.426, 0.06, pfmt(jp), "#ffe080", { display: true, align: "right", maxW: 0.24 });
      ui.line(-0.255, 0.28, 0.038, t("Chips", "チップ"), "#e4d8ff", "left"); ui.sign(-0.025, 0.28, 0.04, pfmt(chips), "#ffffff", { display: true, align: "right", maxW: 0.11 });
    } else { ui.sign(0, 0.426, 0.068, signNum(jp), "#ffe080", { display: true });                  // jackpot
    if (lettersOn(pid)) { ui.words(-0.14, 0.304, 0.03, "CHIPS", "#ffd83a", {}, "チップ"); ui.words(-0.14, 0.262, 0.038, signNum(chips), "#ffffff", { maxW: 0.22 }); }
    else ui.sign(-0.14, 0.28, 0.045, signNum(chips), "#ffffff", { display: true, maxW: 0.22 }); }  // chips
    ui.sign(0.14, 0.28, 0.04, "VIP", "#ffd860");
    ui.sign(0.185, 0.125, 0.042, "ALL", "#2a1c06"); ui.sign(0.185, -0.04, 0.042, "ALL", "#ffffff");
    ui.sign(0, -0.3, 0.042, "ONLINE", "#ffffff"); ui.sign(0, -0.175, 0.042, "GO", "#ffffff");
    this.hudLines(pid, ui);
  },
  hudLines: function (pid, ui) {
    if (ui.state.view === "online" || casinoGame(ui.state)) return;
    var t = ui.t;
    ui.hud([t("Chips: ", "チップ: ") + pfmt(PHONE_HOOKS.getChips(pid)), t("JACKPOT: ", "ジャックポット: ") + pfmt(PHONE_HOOKS.getJackpot()),
            "VIP: " + vipRank(pid), t("1 Coin = 1 Chip", "1コイン = 1チップ")]);
  },
  onClick: function (pid, btn, ui) {
    var t = ui.t, og = casinoGame(ui.state);
    if (og) {
      var gs = ui.state.gs[og.id];
      if (btn === "back") { if (gs.busy) return false; ui.state.view = "online"; return true; }
      return og.onClick(pid, btn, ui, gs);
    }
    if (btn.indexOf("c2h:") === 0 || btn.indexOf("h2c:") === 0) {
      var toChips = btn.indexOf("c2h:") === 0, d = PD(pid);
      var have = toChips ? d.coins : PHONE_HOOKS.getChips(pid);
      var amt = btn.slice(4) === "all" ? have : Number(btn.slice(4));
      if (amt <= 0 || have < amt) { ui.toast(toChips ? t("Not enough Coins.", "コインが足りません。") : t("Not enough Chips.", "チップが足りません。"), "#ff8080"); return false; }
      if (toChips) { d.coins = d.coins - amt; PHONE_HOOKS.setChips(pid, PHONE_HOOKS.getChips(pid) + amt); }
      else { PHONE_HOOKS.setChips(pid, PHONE_HOOKS.getChips(pid) - amt); d.coins = d.coins + amt; }
      ui.toast((toChips ? t("Coins -> Chips: ", "コイン -> チップ: ") : t("Chips -> Coins: ", "チップ -> コイン: ")) + pfmt(amt), "#80ff90");
      return true;
    }
    if (btn === "online") { ui.state.view = "online"; return true; }
    if (btn === "back") { ui.state.view = "main"; return true; }
    if (btn === "warp") {
      for (var i = 0; i < MAP_SPOTS.length; i++) if (MAP_SPOTS[i].id === "casino") { warpPlayer(pid, MAP_SPOTS[i].pos, "casino"); return false; }
      ui.toast(t("No casino spot in MAP_SPOTS.", "MAP_SPOTS にカジノがありません。"), "#ff8080");
      return false;
    }
    if (btn.indexOf("game:") === 0) {
      var g = ONLINE_GAMES[Number(btn.slice(5))];
      if (!g) return false;
      ui.state.view = "g:" + g.id;
      return true;
    }
    return false;
  },
  onTick: function (pid, ui) { this.hudLines(pid, ui); }
});

// ---- For apps where people write (DM, SNS) ----
var PENDING_CHAT = {};        // pid -> { mailTo } | { sns } | { mark } while waiting for typed text

function cleanText(t) {
  t = String(t || "");
  // remove emoji / pictographs and control characters; keep it short
  t = t.replace(/[\uD800-\uDFFF]/g, "").replace(/[\u2600-\u27BF\uFE0F]/g, "").replace(/[\u0000-\u001F]/g, " ").trim();
  return t.slice(0, 80);
}

function authorColor(name) {
  var h = 0;
  for (var i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) & 0xffff;
  var pal = ["#3a6ae0", "#2aa060", "#c06a20", "#a03ab0", "#20a0b0", "#b03a4a"];
  return pal[h % pal.length];
}
