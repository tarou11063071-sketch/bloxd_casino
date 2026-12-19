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
// MAP  (real mini map: top blocks around the player + main spots)
// ============================================================================
var MAP_CY = 0.08, MAP_SIZE = 0.54;          // board center y / size (screen units)
var MAP_ZOOMS = [24, 64, 160];               // radius in blocks
var MAP_MAX_BLOCK_READS = 1500;              // per draw (keeps the tick light)
var MAP_CACHE = {};                          // pid -> { key, grid, at }

function blockAt(x, y, z) {
  var b = psafe(function () { return api.getBlock(x, y, z); }, null);
  if (b === null || b === undefined) b = psafe(function () { return api.getBlock([x, y, z]); }, null);
  if (b && typeof b === "object") b = b.name || b.id || "";
  return typeof b === "string" ? b : "";
}

function blockColor(name) {
  var n = String(name).toLowerCase();
  if (!n || n === "air") return null;
  if (n.indexOf("water") >= 0) return "#2f6fd6";
  if (n.indexOf("lava") >= 0) return "#f05a14";
  if (n.indexOf("grass") >= 0 || n.indexOf("leaves") >= 0 || n.indexOf("moss") >= 0) return "#4c9a3c";
  if (n.indexOf("sand") >= 0) return "#e0d09a";
  if (n.indexOf("snow") >= 0 || n.indexOf("ice") >= 0 || n.indexOf("white") >= 0) return "#eef2f6";
  if (n.indexOf("dirt") >= 0 || n.indexOf("mud") >= 0) return "#8a5a34";
  if (n.indexOf("log") >= 0 || n.indexOf("plank") >= 0 || n.indexOf("wood") >= 0) return "#a8743c";
  if (n.indexOf("stone") >= 0 || n.indexOf("cobble") >= 0 || n.indexOf("rock") >= 0) return "#8a8c90";
  if (n.indexOf("brick") >= 0 || n.indexOf("red") >= 0) return "#b0483a";
  if (n.indexOf("gold") >= 0 || n.indexOf("yellow") >= 0) return "#e8c040";
  if (n.indexOf("glass") >= 0) return "#b8e0f0";
  if (n.indexOf("black") >= 0 || n.indexOf("coal") >= 0 || n.indexOf("obsidian") >= 0) return "#2a2a30";
  return "#9a9488";
}

// Sample the top block color of a g x g grid around (cx, cz).
function sampleMap(pid, cx, cy, cz, radius, g) {
  var key = [Math.round(cx), Math.round(cz), radius, g].join(",");
  var c = MAP_CACHE[pid];
  if (c && c.key === key && Date.now() - c.at < 5000) return c.grid;
  var grid = [], reads = 0, cell = radius * 2 / g, last = "#4c9a3c";
  for (var r = 0; r < g; r++) {
    var row = [];
    for (var k = 0; k < g; k++) {
      var wx = Math.floor(cx - radius + (k + 0.5) * cell), wz = Math.floor(cz - radius + (r + 0.5) * cell);
      var col = null;
      for (var y = Math.floor(cy) + 8; y >= Math.floor(cy) - 12 && reads < MAP_MAX_BLOCK_READS; y--) {
        reads++;
        col = blockColor(blockAt(wx, y, wz));
        if (col) break;
      }
      if (!col) col = reads >= MAP_MAX_BLOCK_READS ? last : "#20242c";
      last = col;
      row.push(col);
    }
    grid.push(row);
  }
  MAP_CACHE[pid] = { key: key, grid: grid, at: Date.now() };
  return grid;
}

// Merge equal neighbours in each row into one box. Returns [{r, k0, n, col}]
function mapRuns(grid) {
  var runs = [];
  for (var r = 0; r < grid.length; r++) {
    var k = 0;
    while (k < grid[r].length) {
      var n = 1;
      while (k + n < grid[r].length && grid[r][k + n] === grid[r][k]) n++;
      runs.push({ r: r, k0: k, n: n, col: grid[r][k] });
      k += n;
    }
  }
  return runs;
}

function mapToScreen(me, pos, radius) {
  var half = MAP_SIZE / 2;
  var x = (pos[0] - me[0]) / radius * half, y = -(pos[2] - me[2]) / radius * half;   // north (-Z) is up
  var inside = Math.abs(x) <= half - 0.03 && Math.abs(y) <= half - 0.03;
  x = Math.max(-half + 0.03, Math.min(half - 0.03, x));
  y = Math.max(-half + 0.03, Math.min(half - 0.03, y));
  return { x: x, y: MAP_CY + y, inside: inside };
}

// Pins: places a player saved (max MAP_MAX_PINS), kept in the player data.
var MAP_MAX_PINS = 3;
var MAP_PIN_COLORS = ["#ffd020", "#ff60c0", "#60e0ff"];
function mapPins(pid) {
  var d = PD(pid);
  if (!d.pins) {
    var raw = dbGetP(pid, "phone_pins"), list = [];
    try { list = JSON.parse(raw || "[]") || []; } catch (e) { list = []; }
    d.pins = list;
  }
  return d.pins;
}
function mapSavePins(pid) { dbSetP(pid, "phone_pins", JSON.stringify(mapPins(pid))); }
// every place the map knows: fixed spots, then this player's pins
function mapTargets(pid) {
  var L = [];
  for (var i = 0; i < MAP_SPOTS.length; i++) L.push({ key: "s" + i, name: MAP_SPOTS[i].name, pos: MAP_SPOTS[i].pos, color: MAP_SPOTS[i].color });
  var pins = mapPins(pid);
  for (var k = 0; k < pins.length; k++) L.push({ key: "p" + k, name: "PIN " + (k + 1), pos: pins[k], color: MAP_PIN_COLORS[k], pin: true });
  return L;
}
function mapDist(me, pos) { var dx = pos[0] - me[0], dz = pos[2] - me[2]; return Math.round(Math.sqrt(dx * dx + dz * dz)); }

registerApp({
  id: "map", name: "Map", iconColor: "#3aa860", icon: [[0, 0.12, 0.3, 0.34, "#e03030"]], defaultInstalled: true, price: 0, core: true,
  description: "Mini map: terrain, players, spots and your pins. Guide, distance and warp.",
  render: function (pid, ui) {
    var st = ui.state;
    if (!st.mode) st.mode = "INFO";
    if (st.zoom === undefined) st.zoom = 1;
    var radius = MAP_ZOOMS[st.zoom];
    var me = psafe(function () { return api.getPosition(pid); }, null) || [0, 0, 0];
    st.center = [me[0], me[2]];
    var targets = mapTargets(pid), others = [];
    var ids = psafe(function () { return api.getPlayerIds(); }, []) || [];
    for (var o = 0; o < ids.length; o++) {
      if (ids[o] === pid) continue;
      var op = psafe(function () { return api.getPosition(ids[o]); }, null);
      if (op && mapDist(me, op) <= radius) others.push({ id: ids[o], pos: op });
    }
    ui.block(0, MAP_CY, MAP_SIZE + 0.03, MAP_SIZE + 0.03, "#0c0e12", null, 0.008);     // frame
    // terrain: as fine as the mesh budget allows (markers / buttons / text reserved)
    var reserve = targets.length * 2 + others.length + 60;
    var budget = ui.meshesLeft() - reserve, runs = null, g = 0;
    var sizes = [12, 9, 6, 4];
    for (var si = 0; si < sizes.length; si++) {
      g = sizes[si];
      runs = mapRuns(sampleMap(pid, me[0], me[1], me[2], radius, g));
      if (runs.length <= budget) break;
    }
    var cs = MAP_SIZE / g;
    for (var i = 0; i < runs.length && ui.meshesLeft() > reserve; i++) {
      var ru = runs[i];
      ui.block(-MAP_SIZE / 2 + (ru.k0 + ru.n / 2) * cs, MAP_CY + MAP_SIZE / 2 - (ru.r + 0.5) * cs, ru.n * cs, cs, ru.col, null, 0.012);
    }
    // other players (blue)
    for (var q = 0; q < others.length && q < 8; q++) {
      var pp = mapToScreen(me, others[q].pos, radius);
      ui.part(pp.x, pp.y, 0.03, 0.03, "#2060ff", 0.01, 0.006, "#2060ff");
    }
    // spots and pins (the guide target gets a white ring)
    for (var s = 0; s < targets.length; s++) {
      var tg = targets[s], p = mapToScreen(me, tg.pos, radius), dist = mapDist(me, tg.pos);
      if (st.guide === tg.key) ui.part(p.x, p.y, 0.075, 0.075, "#ffffff", 0.004, 0.006, "#ffffff");
      ui.button(p.x, p.y, p.inside ? 0.055 : 0.04, p.inside ? 0.055 : 0.04, tg.color,
        tg.name + " " + dist + "m" + (st.mode === "WARP" ? " [ WARP ]" : " [ GUIDE ]") + "||", "spot:" + tg.key);
    }
    // you: red dot + white tip in the facing direction
    ui.part(0, MAP_CY, 0.035, 0.035, "#ff2020", 0.02, 0.008, "#ff2020");
    var f = psafe(function () { return api.getPlayerFacingInfo(pid); }, null);
    if (f && f.dir) {
      var l = Math.sqrt(f.dir[0] * f.dir[0] + f.dir[2] * f.dir[2]) || 1;
      ui.part(f.dir[0] / l * 0.035, MAP_CY - f.dir[2] / l * 0.035, 0.02, 0.02, "#ffffff", 0.024, 0.008, "#ffffff");
    }
    ui.block(0, MAP_CY + MAP_SIZE / 2 - 0.02, 0.04, 0.04, "#ffffff", "North||N", 0.02);   // north mark
    // guide line under the map
    var gt = null;
    for (var t = 0; t < targets.length; t++) if (targets[t].key === st.guide) gt = targets[t];
    var info = gt ? (gt.name + " " + mapDist(me, gt.pos) + "M " + compassDir(gt.pos[0] - me[0], gt.pos[2] - me[2]))
                  : (Math.round(me[0]) + " " + Math.round(me[1]) + " " + Math.round(me[2]));
    ui.block(0, -0.24, 0.54, 0.06, gt ? "#4a3a10" : "#202630", (gt ? "Guide: " : "Position: ") + info + "||" + info, 0.012);
    ui.button(-0.19, -0.33, 0.16, 0.07, st.mode === "WARP" ? PCOL.PURPLE : PCOL.BLUE, "MODE: " + st.mode + " (click = change)||" + st.mode, "mode");
    ui.button(0, -0.33, 0.16, 0.07, PCOL.GREY, "ZOOM " + radius + "m||" + radius + "M", "zoom");
    ui.button(0.19, -0.33, 0.16, 0.07, "#c8a020", "PIN HERE (save this place)||PIN", "pin");
    ui.button(-0.1, -0.415, 0.2, 0.06, "#803030", "CLEAR PINS||CLEAR", "clear");
    ui.button(0.12, -0.415, 0.2, 0.06, "#303848", "STOP GUIDE||STOP", "noguide");
    st.drawnAt = [me[0], me[2]]; st.drawnTime = Date.now();
    this.hudLines(pid, ui);
  },
  hudLines: function (pid, ui) {
    var st = ui.state, me = psafe(function () { return api.getPosition(pid); }, null) || [0, 0, 0];
    var L = ["Mode: " + st.mode + "   Zoom: " + MAP_ZOOMS[st.zoom] + "m",
             "You: " + Math.round(me[0]) + ", " + Math.round(me[1]) + ", " + Math.round(me[2])];
    var targets = mapTargets(pid);
    for (var i = 0; i < targets.length; i++) {
      var tg = targets[i], dx = tg.pos[0] - me[0], dz = tg.pos[2] - me[2];
      L.push((st.guide === tg.key ? "> " : "") + tg.name + ": " + mapDist(me, tg.pos) + "m " + compassDir(dx, dz));
    }
    ui.hud(L);
  },
  onClick: function (pid, btn, ui) {
    var st = ui.state;
    if (btn === "mode") { st.mode = st.mode === "INFO" ? "WARP" : "INFO"; return true; }
    if (btn === "zoom") { st.zoom = (st.zoom + 1) % MAP_ZOOMS.length; return true; }
    if (btn === "noguide") { st.guide = null; return true; }
    if (btn === "pin") {
      var me0 = psafe(function () { return api.getPosition(pid); }, null);
      if (!me0) return false;
      var pins = mapPins(pid);
      if (pins.length >= MAP_MAX_PINS) pins.shift();
      pins.push([Math.round(me0[0]), Math.round(me0[1]), Math.round(me0[2])]);
      mapSavePins(pid);
      ui.toast("Pin saved: " + pins[pins.length - 1].join(", "), "#ffe080");
      return true;
    }
    if (btn === "clear") { PD(pid).pins = []; mapSavePins(pid); st.guide = null; ui.toast("Pins cleared"); return true; }
    if (btn.indexOf("spot:") === 0) {
      var key = btn.slice(5), tg = null, targets = mapTargets(pid);
      for (var i = 0; i < targets.length; i++) if (targets[i].key === key) tg = targets[i];
      if (!tg) return false;
      if (st.mode === "WARP") {
        ui.toast("Warping to " + tg.name + "...", "#c0a0ff");
        warpPlayer(pid, tg.pos, "map");
        return false;
      }
      st.guide = st.guide === key ? null : key;
      var me = psafe(function () { return api.getPosition(pid); }, null) || [0, 0, 0];
      ui.toast(tg.name + ": " + mapDist(me, tg.pos) + " blocks " + compassDir(tg.pos[0] - me[0], tg.pos[2] - me[2]) +
        "  (" + tg.pos.join(", ") + ")" + (st.guide ? "  - guide ON" : "  - guide OFF"));
      return true;
    }
    return false;
  },
  // redraw while walking (every 2 s at most, when moved far enough for this zoom)
  onTick: function (pid, ui, now) {
    var st = ui.state, me = psafe(function () { return api.getPosition(pid); }, null);
    this.hudLines(pid, ui);
    if (!me || !st.drawnAt || (now || Date.now()) - st.drawnTime < 2000) return;
    var dx = me[0] - st.drawnAt[0], dz = me[2] - st.drawnAt[1];
    if (Math.sqrt(dx * dx + dz * dz) >= MAP_ZOOMS[st.zoom] / 8) ui.refresh();
    else if (st.guide) {
      var tgs = mapTargets(pid);
      for (var i = 0; i < tgs.length; i++) if (tgs[i].key === st.guide && mapDist(me, tgs[i].pos) <= 3) {
        ui.toast("Arrived: " + tgs[i].name, "#80ff90"); st.guide = null; ui.refresh();
      }
    }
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
      ui.block(0, y, 0.54, 0.06, pShade(color, 0.6), label + "||" + label.split(" ")[0], 0.012);
      ui.button(-0.18, y - 0.1, 0.16, 0.08, color, label + " +100", dir + ":100");
      ui.button(0, y - 0.1, 0.16, 0.08, color, label + " +500", dir + ":500");
      ui.button(0.18, y - 0.1, 0.16, 0.08, pShade(color, 0.8), label + " ALL", dir + ":all");
    };
    row(0.38, "DEPOSIT (wallet -> bank)", PCOL.GREEN, "dep");
    row(0.12, "WITHDRAW (bank -> wallet)", PCOL.ORANGE, "wd");
    ui.block(0, -0.14, 0.54, 0.06, pShade(PCOL.PURPLE, 0.6), "SEND (bank -> player's bank)||SEND TO", 0.012);
    var tg = sendTargets(pid), tname = tg.length ? pname(tg[st.target % tg.length]) : "nobody online";
    ui.button(-0.17, -0.25, 0.2, 0.08, PCOL.CYAN, "TO: " + tname + " (click = next player)||" + tname, "target");
    ui.button(0.03, -0.25, 0.16, 0.08, PCOL.GOLD, "AMOUNT: " + SEND_AMOUNTS[st.amtIdx] + " (click = change)||" + SEND_AMOUNTS[st.amtIdx], "amount");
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
function casinoGame(st) {
  if (!st.view || st.view.indexOf("g:") !== 0) return null;
  for (var i = 0; i < ONLINE_GAMES.length; i++) if ("g:" + ONLINE_GAMES[i].id === st.view) return ONLINE_GAMES[i];
  return null;
}
registerOnlineGame({ id: "slots", name: "Online Slots", color: "#d83050", comingSoon: true });
registerOnlineGame({ id: "crash", name: "Crash", color: "#e07020", comingSoon: true });
registerOnlineGame({ id: "hilo", name: "High & Low", color: "#2a8ae0", comingSoon: true });

registerApp({
  id: "casino", name: "Casino", iconColor: "#c8a020", icon: [[0, 0, 0.66, 0.66, "#f0c830"], [0, 0, 0.28, 0.28, "#c01828"]], defaultInstalled: true, price: 0, core: true,
  description: "Chips, jackpot, VIP rank and online games.",
  title: function (st) { var g = casinoGame(st); return g ? g.name : "CASINO"; },
  render: function (pid, ui) {
    var st = ui.state;
    var og = casinoGame(st);
    if (og) { st.gs = st.gs || {}; og.render(pid, ui, st.gs[og.id] || (st.gs[og.id] = {})); return; }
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
    ui.block(0, 0.41, 0.54, 0.09, "#a01828", "JACKPOT " + pfmt(jp), 0.014);
    ui.block(-0.14, 0.28, 0.25, 0.09, "#6a3ac0", "CHIPS " + pfmt(chips), 0.014);
    ui.block(0.14, 0.28, 0.25, 0.09, "#303848", "VIP " + vip, 0.014);
    // exchange 1 Coin = 1 Chip
    var ex = [["c2h:100", "+100 CHIPS"], ["c2h:500", "+500 CHIPS"], ["c2h:all", "ALL CHIPS"],
              ["h2c:100", "+100 COINS"], ["h2c:500", "+500 COINS"], ["h2c:all", "ALL COINS"]];
    for (var e = 0; e < ex.length; e++) {
      ui.button(((e % 3) - 1) * 0.18, 0.13 - Math.floor(e / 3) * 0.12, 0.16, 0.08,
        e < 3 ? PCOL.GOLD : PCOL.PURPLE, ex[e][1], ex[e][0]);
    }
    ui.button(0, -0.16, 0.5, 0.08, "#c88a10", "[ CASINO WARP ]", "warp");
    ui.button(0, -0.29, 0.5, 0.08, "#d83050", "[ ONLINE CASINO ]||ONLINE CASINO", "online");
    this.hudLines(pid, ui);
  },
  hudLines: function (pid, ui) {
    if (ui.state.view === "online" || casinoGame(ui.state)) return;
    ui.hud(["Chips: " + pfmt(PHONE_HOOKS.getChips(pid)), "JACKPOT: " + pfmt(PHONE_HOOKS.getJackpot()), "VIP: " + vipRank(pid)]);
  },
  onClick: function (pid, btn, ui) {
    var og = casinoGame(ui.state);
    if (og) {
      var gs = ui.state.gs[og.id];
      if (btn === "back") { if (gs.busy) return false; ui.state.view = "online"; return true; }
      return og.onClick(pid, btn, ui, gs);
    }
    if (btn.indexOf("c2h:") === 0 || btn.indexOf("h2c:") === 0) {
      var toChips = btn.indexOf("c2h:") === 0, d = PD(pid);
      var have = toChips ? d.coins : PHONE_HOOKS.getChips(pid);
      var amt = btn.slice(4) === "all" ? have : Number(btn.slice(4));
      if (amt <= 0 || have < amt) { ui.toast(toChips ? "Not enough Coins." : "Not enough Chips.", "#ff8080"); return false; }
      if (toChips) { d.coins = d.coins - amt; PHONE_HOOKS.setChips(pid, PHONE_HOOKS.getChips(pid) + amt); }
      else { PHONE_HOOKS.setChips(pid, PHONE_HOOKS.getChips(pid) - amt); d.coins = d.coins + amt; }
      ui.toast((toChips ? "Coins -> Chips: " : "Chips -> Coins: ") + pfmt(amt), "#80ff90");
      return true;                 // redraw: the CHIPS text shows the new value
    }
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
      if (g.comingSoon || !g.render) { ui.toast(g.name + " - COMING SOON", "#ffd060"); return false; }
      ui.state.view = "g:" + g.id;
      return true;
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
