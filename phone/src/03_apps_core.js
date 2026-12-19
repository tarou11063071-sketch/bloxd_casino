// ============================================================================
// 03_apps_core.js  -  Core apps: Map / Bank / Casino / Board
// ============================================================================

// Re-open a phone after a teleport (the phone must move with the player)
var PENDING_REOPEN = {};      // pid -> { at, app }
function warpPlayer(pid, pos, appAfter) {
  if (!PHONE_CONFIG.ALLOW_WARP) { pmsg(pid, "[PHONE] Warp is disabled on this server.", "#ff8080"); return; }
  closePhone(pid, true);
  psafe(function () { api.setPosition(pid, pos[0], pos[1], pos[2]); }, null);
  PENDING_REOPEN[pid] = { at: Date.now() + 400, app: appAfter || "home", pid: pid };
}

function compassDir(dx, dz) {               // N = -Z
  var a = Math.atan2(dx, -dz) * 180 / Math.PI;
  var names = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return names[((Math.round(a / 45) % 8) + 8) % 8];
}

// ============================================================================
// MAP
// ============================================================================
var MAP_BOARD_Y = 0.12, MAP_BOARD = 0.5;

function mapProject(pos) {
  var minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
  for (var i = 0; i < MAP_SPOTS.length; i++) {
    var p = MAP_SPOTS[i].pos;
    minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minZ = Math.min(minZ, p[2]); maxZ = Math.max(maxZ, p[2]);
  }
  var span = Math.max(maxX - minX, maxZ - minZ, 1);
  var cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2, half = MAP_BOARD / 2 - 0.05;
  var x = (pos[0] - cx) / span * 2 * half, y = -(pos[2] - cz) / span * 2 * half;
  return [Math.max(-half, Math.min(half, x)), MAP_BOARD_Y + Math.max(-half, Math.min(half, y))];
}

registerApp({
  id: "map", name: "Map", iconColor: "#3aa860", icon: [[0, -0.18, 0.9, 0.14, "#d8c890"], [0, 0.12, 0.3, 0.34, "#e03030"]], defaultInstalled: true, price: 0, core: true,
  description: "Mini map of the main spots. Check distance or warp.",
  render: function (pid, ui) {
    var st = ui.state;
    if (!st.mode) st.mode = "INFO";
    ui.block(0, MAP_BOARD_Y, MAP_BOARD + 0.04, MAP_BOARD + 0.04, "#18402a", null, 0.01);   // frame
    ui.block(0, MAP_BOARD_Y, MAP_BOARD, MAP_BOARD, "#2f6a3c", null, 0.014);               // land
    ui.block(0, MAP_BOARD_Y, MAP_BOARD, 0.02, "#a89a78", null, 0.016);                    // roads
    ui.block(0, MAP_BOARD_Y, 0.02, MAP_BOARD, "#a89a78", null, 0.016);
    for (var i = 0; i < MAP_SPOTS.length; i++) {
      var s = MAP_SPOTS[i], xy = mapProject(s.pos);
      ui.button(xy[0], xy[1], 0.075, 0.075, s.color, s.name + (st.mode === "WARP" ? "  [ WARP ]" : "  [ INFO ]"), "spot:" + i);
    }
    var me = psafe(function () { return api.getPosition(pid); }, null) || [0, 0, 0];
    var mxy = mapProject(me);
    st.marker = ui.block(mxy[0], mxy[1], 0.035, 0.035, "#ff3030", "You", 0.03);
    ui.button(0, -0.27, 0.42, 0.09, st.mode === "WARP" ? PCOL.PURPLE : PCOL.BLUE, "MODE: " + st.mode + " (click to switch)", "mode");
    ui.block(0, -0.4, 0.42, 0.05, "#e0e0e0", "Red dot = you. Top = North", 0.01);
    this.hudLines(pid, ui);
  },
  hudLines: function (pid, ui) {
    var me = psafe(function () { return api.getPosition(pid); }, null) || [0, 0, 0];
    var L = ["Mode: " + ui.state.mode, "You: " + Math.round(me[0]) + ", " + Math.round(me[1]) + ", " + Math.round(me[2])];
    for (var i = 0; i < MAP_SPOTS.length; i++) {
      var p = MAP_SPOTS[i].pos, dx = p[0] - me[0], dz = p[2] - me[2];
      L.push(MAP_SPOTS[i].name + ": " + Math.round(Math.sqrt(dx * dx + dz * dz)) + "m " + compassDir(dx, dz));
    }
    ui.hud(L);
  },
  onClick: function (pid, btn, ui) {
    if (btn === "mode") { ui.state.mode = ui.state.mode === "INFO" ? "WARP" : "INFO"; return true; }
    if (btn.indexOf("spot:") === 0) {
      var s = MAP_SPOTS[Number(btn.slice(5))];
      if (!s) return false;
      if (ui.state.mode === "WARP") {
        ui.toast("Warping to " + s.name + "...", "#c0a0ff");
        warpPlayer(pid, s.pos, "map");
      } else {
        var me = psafe(function () { return api.getPosition(pid); }, null) || [0, 0, 0];
        var dx = s.pos[0] - me[0], dz = s.pos[2] - me[2];
        ui.toast(s.name + ": " + Math.round(Math.sqrt(dx * dx + dz * dz)) + " blocks " + compassDir(dx, dz) +
          "  (" + s.pos.join(", ") + ")");
      }
    }
    return false;
  },
  onTick: function (pid, ui) {            // keep the red "You" dot live
    if (ui.state.marker !== undefined && PMESH[ui.state.marker]) {
      var me = psafe(function () { return api.getPosition(pid); }, null);
      if (me) { var xy = mapProject(me); ui.move(ui.state.marker, xy[0], xy[1]); }
    }
    this.hudLines(pid, ui);
  }
});

// ============================================================================
// BANK
// ============================================================================
var SEND_AMOUNTS = [100, 500, 1000, 5000];

function bankMove(pid, dir, amt) {
  var d = PD(pid);
  var have = dir === "dep" ? d.coins : d.bank;
  var n = amt < 0 ? have : amt;
  if (n <= 0 || have < n) { pmsg(pid, "[BANK] Not enough " + (dir === "dep" ? "Coins in your wallet." : "money in the bank."), "#ff8080"); return; }
  if (dir === "dep") { d.coins -= n; d.bank += n; } else { d.bank -= n; d.coins += n; }
  markDirty(pid);
  pmsg(pid, "[BANK] " + (dir === "dep" ? "Deposited " : "Withdrew ") + pfmt(n) + " Coins.", "#80ff90");
}

function sendTargets(pid) {
  var ids = onlineIds(), out = [];
  for (var i = 0; i < ids.length; i++) if (String(ids[i]) !== String(pid)) out.push(ids[i]);
  return out;
}

registerApp({
  id: "bank", name: "Bank", iconColor: "#2a9a50", icon: [[0, 0.27, 0.8, 0.16, "#f0f0f0"], [0, -0.1, 0.62, 0.42, "#f0f0f0"]], defaultInstalled: true, price: 0, core: true,
  description: "Deposit, withdraw and send Coins.",
  render: function (pid, ui) {
    var st = ui.state;
    if (st.amtIdx === undefined) st.amtIdx = 0;
    if (st.target === undefined) st.target = 0;
    var row = function (y, label, color, dir) {
      ui.block(0, y, 0.54, 0.06, pShade(color, 0.6), label, 0.012);
      ui.button(-0.18, y - 0.1, 0.16, 0.08, color, label + " +100", dir + ":100");
      ui.button(0, y - 0.1, 0.16, 0.08, color, label + " +500", dir + ":500");
      ui.button(0.18, y - 0.1, 0.16, 0.08, pShade(color, 0.8), label + " ALL", dir + ":all");
    };
    row(0.38, "DEPOSIT (wallet -> bank)", PCOL.GREEN, "dep");
    row(0.12, "WITHDRAW (bank -> wallet)", PCOL.ORANGE, "wd");
    ui.block(0, -0.14, 0.54, 0.06, pShade(PCOL.PURPLE, 0.6), "SEND (bank -> player's bank)", 0.012);
    var tg = sendTargets(pid), tname = tg.length ? pname(tg[st.target % tg.length]) : "nobody online";
    ui.button(-0.17, -0.25, 0.2, 0.08, PCOL.CYAN, "TO: " + tname + " (click = next player)", "target");
    ui.button(0.03, -0.25, 0.16, 0.08, PCOL.GOLD, "AMOUNT: " + SEND_AMOUNTS[st.amtIdx] + " (click = change)", "amount");
    ui.button(0.2, -0.25, 0.14, 0.08, PCOL.PURPLE, "SEND " + SEND_AMOUNTS[st.amtIdx] + " to " + tname, "send");
    this.hudLines(pid, ui);
  },
  hudLines: function (pid, ui) {
    var d = PD(pid), tg = sendTargets(pid);
    ui.hud(["Wallet: " + pfmt(d.coins), "Bank:   " + pfmt(d.bank),
            "Send to: " + (tg.length ? pname(tg[ui.state.target % tg.length]) : "-"),
            "Amount: " + SEND_AMOUNTS[ui.state.amtIdx]]);
  },
  onClick: function (pid, btn, ui) {
    var st = ui.state;
    var parts = btn.split(":");
    if (parts[0] === "dep" || parts[0] === "wd") {
      bankMove(pid, parts[0], parts[1] === "all" ? -1 : Number(parts[1]));
      this.hudLines(pid, ui);
      return false;
    }
    if (btn === "target") { st.target = (st.target + 1) % Math.max(1, sendTargets(pid).length); return true; }
    if (btn === "amount") { st.amtIdx = (st.amtIdx + 1) % SEND_AMOUNTS.length; return true; }
    if (btn === "send") {
      var tg = sendTargets(pid);
      if (!tg.length) { ui.toast("Nobody else is online.", "#ff8080"); return false; }
      var to = tg[st.target % tg.length], amt = SEND_AMOUNTS[st.amtIdx], d = PD(pid);
      if (d.bank < amt) { ui.toast("Not enough money in the bank.", "#ff8080"); return false; }
      var td = PD(to);
      d.bank -= amt; td.bank += amt;
      markDirty(pid); markDirty(to);
      ui.toast("Sent " + pfmt(amt) + " Coins to " + pname(to) + ".", "#80ff90");
      pmsg(to, "[BANK] " + pname(pid) + " sent you " + pfmt(amt) + " Coins (bank).", "#80ff90");
      this.hudLines(pid, ui);
    }
    return false;
  }
});

// ============================================================================
// CASINO  (info + sub menu, ready for future online games)
// ============================================================================
// registerOnlineGame({ id, name, color, comingSoon, open(pid, ui) })
var ONLINE_GAMES = [];
function registerOnlineGame(g) { ONLINE_GAMES.push(g); }
registerOnlineGame({ id: "slots", name: "Online Slots", color: "#d83050", comingSoon: true });
registerOnlineGame({ id: "crash", name: "Crash", color: "#e07020", comingSoon: true });
registerOnlineGame({ id: "hilo", name: "High & Low", color: "#2a8ae0", comingSoon: true });

registerApp({
  id: "casino", name: "Casino", iconColor: "#c8a020", icon: [[0, 0, 0.66, 0.66, "#f0c830"], [0, 0, 0.28, 0.28, "#c01828"]], defaultInstalled: true, price: 0, core: true,
  description: "Chips, jackpot, VIP rank and online games.",
  render: function (pid, ui) {
    var st = ui.state;
    if (st.view === "online") {
      ui.block(0, 0.4, 0.54, 0.07, PCOL.GOLD, "ONLINE CASINO", 0.012);
      for (var i = 0; i < ONLINE_GAMES.length && i < 6; i++) {
        var g = ONLINE_GAMES[i];
        ui.button(0, 0.26 - i * 0.12, 0.5, 0.09, g.color, g.name + (g.comingSoon ? " (COMING SOON)" : ""), "game:" + i);
      }
      ui.button(0, -0.4, 0.3, 0.07, PCOL.GREY, "BACK", "back");
      ui.hud(["Online Casino", "Games: " + ONLINE_GAMES.length, "More games coming soon"]);
      return;
    }
    var chips = PHONE_HOOKS.getChips(pid), jp = PHONE_HOOKS.getJackpot(), vip = vipRank(pid);
    ui.block(0, 0.38, 0.54, 0.12, "#a01828", "JACKPOT " + pfmt(jp), 0.014);
    ui.block(0, 0.38, 0.4, 0.05, PCOL.GOLD, "JACKPOT " + pfmt(jp), 0.02);
    ui.block(-0.14, 0.2, 0.25, 0.12, "#6a3ac0", "CHIPS " + pfmt(chips), 0.014);
    ui.block(0.14, 0.2, 0.25, 0.12, "#303848", "VIP " + vip, 0.014);
    ui.button(0, 0.0, 0.5, 0.11, PCOL.GOLD, "[ CASINO WARP ]", "warp");
    ui.button(0, -0.15, 0.5, 0.11, "#d83050", "[ ONLINE CASINO (COMING SOON) ]", "online");
    this.hudLines(pid, ui);
  },
  hudLines: function (pid, ui) {
    if (ui.state.view === "online") return;
    ui.hud(["Chips: " + pfmt(PHONE_HOOKS.getChips(pid)), "JACKPOT: " + pfmt(PHONE_HOOKS.getJackpot()), "VIP: " + vipRank(pid)]);
  },
  onClick: function (pid, btn, ui) {
    if (btn === "online") { ui.state.view = "online"; return true; }
    if (btn === "back") { ui.state.view = "main"; return true; }
    if (btn === "warp") {
      for (var i = 0; i < MAP_SPOTS.length; i++) if (MAP_SPOTS[i].id === "casino") { warpPlayer(pid, MAP_SPOTS[i].pos, "casino"); return false; }
      ui.toast("No casino spot set in MAP_SPOTS.", "#ff8080");
      return false;
    }
    if (btn.indexOf("game:") === 0) {
      var g = ONLINE_GAMES[Number(btn.slice(5))];
      if (!g) return false;
      if (g.comingSoon || !g.open) { ui.toast(g.name + " - COMING SOON", "#ffd060"); return false; }
      return g.open(pid, ui);
    }
    return false;
  },
  onTick: function (pid, ui) { this.hudLines(pid, ui); }
});

// ============================================================================
// BOARD  (shared message board)
// ============================================================================
var BOARD_LAST_POST = {};     // pid -> time
var PENDING_CHAT = {};        // pid -> true while waiting for a typed post

function cleanText(t) {
  t = String(t || "");
  // remove emoji / pictographs and control characters; keep it short
  t = t.replace(/[\uD800-\uDFFF]/g, "").replace(/[\u2600-\u27BF\uFE0F]/g, "").replace(/[\u0000-\u001F]/g, " ").trim();
  return t.slice(0, 80);
}

function boardPost(pid, text) {
  var now = Date.now();
  text = cleanText(text);
  if (!text) { pmsg(pid, "[BOARD] Empty message.", "#ff8080"); return false; }
  if (now - (BOARD_LAST_POST[pid] || 0) < PHONE_CONFIG.BOARD_POST_COOLDOWN_MS) { pmsg(pid, "[BOARD] Please wait a few seconds.", "#ff8080"); return false; }
  BOARD_LAST_POST[pid] = now;
  SERVER_DATA.board.unshift({ author: pname(pid), text: text, time: now });
  if (SERVER_DATA.board.length > PHONE_CONFIG.BOARD_MAX_POSTS) SERVER_DATA.board.length = PHONE_CONFIG.BOARD_MAX_POSTS;
  pmsg(pid, "[BOARD] Posted.", "#80ff90");
  // refresh everyone who is reading the first page
  for (var k in PHONES) {
    var ph = PHONES[k];
    if (ph.app === "board" && !(ph.appState.board && ph.appState.board.page)) phoneRenderApp(ph);
  }
  return true;
}

function authorColor(name) {
  var h = 0;
  for (var i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) & 0xffff;
  var pal = ["#3a6ae0", "#2aa060", "#c06a20", "#a03ab0", "#20a0b0", "#b03a4a"];
  return pal[h % pal.length];
}

registerApp({
  id: "board", name: "Board", iconColor: "#e07a30", icon: [[0, 0, 0.62, 0.74, "#fafafa"], [0, 0.1, 0.42, 0.07, "#707070"]], defaultInstalled: true, price: 0, core: true,
  description: "Server message board.",
  render: function (pid, ui) {
    var st = ui.state;
    if (!st.page) st.page = 0;
    var posts = SERVER_DATA.board, start = st.page * 5;
    for (var i = 0; i < 5; i++) {
      var p = posts[start + i];
      if (p) ui.block(0, 0.4 - i * 0.1, 0.54, 0.08, authorColor(p.author), p.author + ": " + p.text, 0.014, true);
      else ui.block(0, 0.4 - i * 0.1, 0.54, 0.08, "#2a3040", "(empty)", 0.008);
    }
    var pr = PHONE_CONFIG.BOARD_PRESETS;
    for (var k = 0; k < pr.length && k < 4; k++) {
      ui.button((k % 2 ? 0.135 : -0.135), -0.13 - Math.floor(k / 2) * 0.1, 0.25, 0.08, PCOL.BLUE, "POST: " + pr[k], "preset:" + k);
    }
    ui.button(-0.21, -0.36, 0.12, 0.08, PCOL.GREY, "PREV PAGE", "prev");
    ui.button(-0.07, -0.36, 0.12, 0.08, PCOL.GREY, "NEXT PAGE", "next");
    ui.button(0.07, -0.36, 0.12, 0.08, PCOL.CYAN, "REFRESH", "refresh");
    ui.button(0.21, -0.36, 0.12, 0.08, PENDING_CHAT[pid] ? PCOL.RED : PCOL.GREEN, "WRITE (type your post in chat)", "write");
    this.hudLines(pid, ui);
  },
  hudLines: function (pid, ui) {
    var posts = SERVER_DATA.board, st = ui.state, L = ["Page " + (st.page + 1) + "/" + Math.max(1, Math.ceil(posts.length / 5))];
    for (var i = 0; i < 5; i++) {
      var p = posts[st.page * 5 + i];
      if (p) L.push("> " + p.author + ": " + p.text);
    }
    if (!posts.length) L.push("No posts yet.");
    if (PENDING_CHAT[pid]) L.push("[ Type your post in chat ]");
    ui.hud(L);
  },
  onClick: function (pid, btn, ui) {
    var st = ui.state, maxPage = Math.max(0, Math.ceil(SERVER_DATA.board.length / 5) - 1);
    if (btn.indexOf("preset:") === 0) { boardPost(pid, PHONE_CONFIG.BOARD_PRESETS[Number(btn.slice(7))]); st.page = 0; return true; }
    if (btn === "prev") { st.page = Math.max(0, st.page - 1); return true; }
    if (btn === "next") { st.page = Math.min(maxPage, st.page + 1); return true; }
    if (btn === "refresh") return true;
    if (btn === "write") {
      if (PENDING_CHAT[pid]) { delete PENDING_CHAT[pid]; ui.toast("Write cancelled."); }
      else { PENDING_CHAT[pid] = true; ui.toast("Type your post in chat now (it will not be sent to chat).", "#ffd060"); }
      return true;
    }
    return false;
  }
});
