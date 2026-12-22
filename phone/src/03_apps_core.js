// ============================================================================
// 03_apps_core.js  -  Core apps: Map (mini map) / Bank / Casino / Board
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
function compassIdx(dx, dz) {               // N = -Z
  var a = Math.atan2(dx, -dz) * 180 / Math.PI;
  return ((Math.round(a / 45) % 8) + 8) % 8;
}
function compassDir(dx, dz) { return COMPASS_EN[compassIdx(dx, dz)]; }
function compassText(pid, dx, dz) { var i = compassIdx(dx, dz); return isJP(pid) ? COMPASS_JP[i] + " (" + COMPASS_EN[i] + ")" : COMPASS_EN[i]; }

// ============================================================================
// MAP  -  pseudo mini map: 5 x 5 grid around the player, updated while walking
// ----------------------------------------------------------------------------
// Center cell = you (glowing cyan, yellow tip = where you look). Terrain colors
// come from the top block of each cell. Spots (lobby, casino, bank ...) are
// glowing markers; the selected target outside the grid sits on its edge (smaller). Blue = players.
// The right HUD shows a text radar (@ = you, C = casino, B = bank, P = player),
// your facing, X Y Z and the nearest spot. Bottom buttons: target, WARP, ZOOM, PIN.
// Meshes: board 1 + grid lines 4 + terrain rows 5..8 + you 2 + markers + buttons 4 <= 24
// ============================================================================
var MAP_GRID = 5;                            // cells per side
var MAP_CY = 0.17, MAP_SIZE = 0.5;           // board center y / size (screen units)
var MAP_ZOOMS = [4, 8, 16, 32];              // blocks per cell
var MAP_RADAR = 9;                           // HUD radar cells per side
var MAP_MAX_PINS = 2;
var MAP_CACHE = {};                          // pid -> { key, grid }

function blockAt(x, y, z) {
  var b = psafe(function () { return api.getBlock(x, y, z); }, null);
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
// Top block color of each cell (center column), cached until the player changes cell.
function sampleMap(pid, cellX, cellZ, cy, bpc) {
  var key = [cellX, cellZ, bpc].join(",");
  var c = MAP_CACHE[pid];
  if (c && c.key === key) return c.grid;
  var grid = [], h = (MAP_GRID - 1) / 2;
  for (var r = 0; r < MAP_GRID; r++) {
    var row = [];
    for (var k = 0; k < MAP_GRID; k++) {
      var wx = Math.floor((cellX + k - h + 0.5) * bpc), wz = Math.floor((cellZ + r - h + 0.5) * bpc), col = null;
      for (var y = Math.floor(cy) + 8; y >= Math.floor(cy) - 12 && !col; y--) col = blockColor(blockAt(wx, y, wz));
      row.push(col || "#20242c");
    }
    grid.push(row);
  }
  MAP_CACHE[pid] = { key: key, grid: grid };
  return grid;
}
// Equal neighbours in a row merge into one box. Rare colors are folded into the most
// common one until the runs fit the mesh budget. Returns [{r, k0, n, col}]
function mapRuns(grid, budget) {
  var g = grid.map(function (row) { return row.slice(); });
  for (var guard = 0; guard < 30; guard++) {
    var runs = [];
    for (var r = 0; r < g.length; r++) {
      var k = 0;
      while (k < g[r].length) {
        var n = 1;
        while (k + n < g[r].length && g[r][k + n] === g[r][k]) n++;
        runs.push({ r: r, k0: k, n: n, col: g[r][k] });
        k += n;
      }
    }
    if (runs.length <= budget) return runs;
    var cnt = {}, most = null, least = null;
    for (var a = 0; a < g.length; a++) for (var b = 0; b < g[a].length; b++) cnt[g[a][b]] = (cnt[g[a][b]] || 0) + 1;
    for (var col in cnt) { if (!most || cnt[col] > cnt[most]) most = col; if (!least || cnt[col] < cnt[least]) least = col; }
    if (most === least) return runs;
    for (var a2 = 0; a2 < g.length; a2++) for (var b2 = 0; b2 < g[a2].length; b2++) if (g[a2][b2] === least) g[a2][b2] = most;
  }
  return runs;
}

// Pins: places a player saved, kept in the player data
function mapPins(pid) {
  var d = PD(pid);
  if (!d.pins) d.pins = dbGetJSON(pid, "phone_pins", []);
  return d.pins;
}
function mapSavePins(pid) { dbSetP(pid, "phone_pins", JSON.stringify(mapPins(pid))); }
// every place the map knows: fixed spots, then this player's pins
function mapTargets(pid) {
  var L = [];
  for (var i = 0; i < MAP_SPOTS.length; i++) {
    var s = MAP_SPOTS[i];
    L.push({ key: "s" + i, name: spotName(pid, s), letter: s.letter, pos: s.pos, color: s.color });
  }
  var pins = mapPins(pid);
  for (var k = 0; k < pins.length; k++) L.push({ key: "p" + k, name: tl(pid, "PIN ", "ピン") + (k + 1), letter: "+", pos: pins[k], color: "#ff60c0", pin: true });
  return L;
}
function mapDist(me, pos) { var dx = pos[0] - me[0], dz = pos[2] - me[2]; return Math.round(Math.sqrt(dx * dx + dz * dz)); }
function mapMe(pid) { return psafe(function () { return api.getPosition(pid); }, null) || [0, 0, 0]; }
function mapOthers(pid) {
  var out = [], ids = onlineIds();
  for (var o = 0; o < ids.length; o++) {
    if (ids[o] === pid) continue;
    var op = psafe(function () { return api.getPosition(ids[o]); }, null);
    if (op) out.push({ id: ids[o], pos: op });
  }
  return out;
}
// world -> screen on the grid (center cell = the player's cell). clamp: stay on the board edge
function mapScreen(st, pos) {
  var bpc = MAP_ZOOMS[st.zoom], cs = MAP_SIZE / MAP_GRID, half = MAP_SIZE / 2 - cs * 0.3;
  var x = (pos[0] / bpc - (st.cell[0] + 0.5)) * cs, y = -(pos[2] / bpc - (st.cell[1] + 0.5)) * cs;
  var inside = Math.abs(x) <= half && Math.abs(y) <= half;
  return { x: Math.max(-half, Math.min(half, x)), y: MAP_CY + Math.max(-half, Math.min(half, y)), inside: inside };
}
function mapFacing(pid) {
  var f = psafe(function () { return api.getPlayerFacingInfo(pid); }, null);
  if (!f || !f.dir) return [0, -1];
  var l = Math.sqrt(f.dir[0] * f.dir[0] + f.dir[2] * f.dir[2]) || 1;
  return [f.dir[0] / l, f.dir[2] / l];
}

registerApp({
  id: "map", name: "Map", jp: "マップ", iconColor: "#2f9a58", icon: [0, 0.08, 0.34, 0.34, "#ff3838"], defaultInstalled: true, price: 0, core: true,
  description: "Live mini map, radar, warp and pins.", descJp: "リアルタイムのミニマップ、レーダー、ワープ、ピン。",
  render: function (pid, ui) {
    var st = ui.state, t = ui.t;
    if (st.zoom === undefined) st.zoom = 1;
    if (st.target === undefined) st.target = 0;
    var bpc = MAP_ZOOMS[st.zoom], me = mapMe(pid), cs = MAP_SIZE / MAP_GRID, h = (MAP_GRID - 1) / 2;
    st.cell = [Math.floor(me[0] / bpc), Math.floor(me[2] / bpc)];
    var targets = mapTargets(pid), others = mapOthers(pid);
    // board + vertical grid lines (rows have gaps: horizontal lines)
    ui.block(0, MAP_CY, MAP_SIZE + 0.03, MAP_SIZE + 0.03, "#0a0c10", t("Mini map (top = North)", "ミニマップ (上が北)"), 0.008, null);
    for (var v = 1; v < MAP_GRID; v++) ui.part(-MAP_SIZE / 2 + v * cs, MAP_CY, 0.006, MAP_SIZE, "#0a0c10", 0.016, 0.004, "#000000");
    // budget: you 2 + buttons 4 are kept; spots on the grid (and the target, also when
    // outside) next; players if room is left; terrain rows get the rest (5 at least)
    var free = ui.meshesLeft() - 6, shownT = [], shownOthers = [];
    for (var s0 = 0; s0 < targets.length; s0++) if (s0 === st.target % targets.length || mapScreen(st, targets[s0].pos).inside) shownT.push(s0);
    for (var q = 0; q < others.length && shownOthers.length < 3 && free - shownT.length - shownOthers.length > MAP_GRID; q++) {
      if (mapScreen(st, others[q].pos).inside) shownOthers.push(others[q]);
    }
    var runs = mapRuns(sampleMap(pid, st.cell[0], st.cell[1], me[1], bpc), Math.max(MAP_GRID, Math.min(MAP_GRID * MAP_GRID, free - shownT.length - shownOthers.length - (ui.meshesLeft() > 40 ? 24 : 0))));
    for (var i = 0; i < runs.length; i++) {
      var ru = runs[i];
      ui.part(-MAP_SIZE / 2 + (ru.k0 + ru.n / 2) * cs, MAP_CY + MAP_SIZE / 2 - (ru.r + 0.5) * cs, ru.n * cs, cs * 0.9, ru.col, 0.004, 0.01, pShade(ru.col, 0.45));
    }
    // spots and pins: glowing raised markers (outside the grid: smaller, on the edge)
    for (var si = 0; si < shownT.length; si++) {
      var s = shownT[si], tg = targets[s], p = mapScreen(st, tg.pos), sz = p.inside ? cs * 0.62 : cs * 0.36;
      var sel = st.target === s;
      ui.part(p.x, p.y, sz, sz, sel ? "#ffffff" : tg.color, 0.02, sel ? 0.03 : 0.02, sel ? "#ffffff" : tg.color,
        tg.name + " " + mapDist(me, tg.pos) + "m", null);
    }
    // other players (blue)
    st.otherIds = [];
    for (var o = 0; o < shownOthers.length; o++) {
      var op = mapScreen(st, shownOthers[o].pos);
      st.otherIds.push({ pid: shownOthers[o].id, mesh: ui.part(op.x, op.y, cs * 0.3, cs * 0.3, "#3a70ff", 0.026, 0.016, "#3a70ff", pname(shownOthers[o].id)) });
    }
    // you: glowing cyan cell + yellow tip toward the facing direction
    var mp = mapScreen(st, me);
    st.meId = ui.part(mp.x, mp.y, cs * 0.55, cs * 0.55, "#40f0ff", 0.03, 0.02, "#40f0ff", t("You", "自分"));
    var fd = mapFacing(pid);
    st.tipId = ui.part(mp.x + fd[0] * cs * 0.42, mp.y - fd[1] * cs * 0.42, cs * 0.22, cs * 0.22, "#ffe040", 0.04, 0.012, "#ffe040");
    // buttons
    var tgt = targets[st.target % targets.length];
    ui.button(-0.15, -0.205, 0.27, 0.095, tgt.color, t("[TARGET] ", "[目的地] ") + tgt.name + t(" (click = next)", " (クリックで切替)"), "target", ui.w("TO " + tgt.name, tgt.name + "ヘ"));
    ui.button(0.15, -0.205, 0.27, 0.095, PCOL.PURPLE, t("[WARP] ", "[ワープ] ") + tgt.name, "warp", ui.w("WARP", "ワープ"));
    ui.button(-0.15, -0.32, 0.27, 0.095, PCOL.GREY, t("[ZOOM] 1 cell = ", "[ズーム] 1マス = ") + bpc + t(" blocks", "ブロック"), "zoom", ui.w("ZOOM X" + bpc, "ズーム X" + bpc));
    ui.button(0.15, -0.32, 0.27, 0.095, "#c04890", t("[PIN] Save this place", "[ピン] 現在地を登録"), "pin", ui.w("SAVE PIN", "ピン トウロク"));
    ui.sign(-0.15, -0.205, 0.05, tgt.letter || "+", labelColor(tgt.color));
    ui.sign(0.15, -0.205, 0.04, "WARP", "#ffffff");
    ui.sign(0.15, -0.32, 0.04, "+", "#ffffff");
    ui.sign(-0.15, -0.32, 0.04, "x" + bpc, "#ffffff");
    st.drawnCell = st.cell.join(","); st.drawnAt = Date.now();
    this.hudLines(pid, ui);
  },
  // HUD: facing, X Y Z, text radar, nearest spot, target
  hudLines: function (pid, ui) {
    var st = ui.state, t = ui.t, me = mapMe(pid), fd = mapFacing(pid), targets = mapTargets(pid);
    var L = [t("Facing: ", "向き: ") + compassText(pid, fd[0], fd[1]) + "   X " + Math.round(me[0]) + "  Y " + Math.round(me[1]) + "  Z " + Math.round(me[2])];
    // radar covers the same area as the 3D grid
    var n = MAP_RADAR, c = (n - 1) / 2, cell = MAP_ZOOMS[st.zoom] * MAP_GRID / n, rows = [];
    for (var r = 0; r < n; r++) { var row = []; for (var k = 0; k < n; k++) row.push("."); rows.push(row); }
    var put = function (pos, ch, clamp) {
      var gx = Math.round((pos[0] - me[0]) / cell) + c, gz = Math.round((pos[2] - me[2]) / cell) + c;
      if (!clamp && (gx < 0 || gz < 0 || gx >= n || gz >= n)) return;
      gx = Math.max(0, Math.min(n - 1, gx)); gz = Math.max(0, Math.min(n - 1, gz));
      if (rows[gz][gx] === "." || ch !== "P") rows[gz][gx] = ch;
    };
    var others = mapOthers(pid);
    for (var o = 0; o < others.length; o++) put(others[o].pos, "P", false);
    for (var s = 0; s < targets.length; s++) put(targets[s].pos, targets[s].letter, true);
    rows[c][c] = "@";
    L.push(t("[ RADAR ]  top = North", "[ レーダー ]  上が北"));
    for (var r2 = 0; r2 < n; r2++) L.push("  " + rows[r2].join(" "));
    var leg = "@=" + t("you", "自分");
    for (var s2 = 0; s2 < MAP_SPOTS.length; s2++) leg += " " + MAP_SPOTS[s2].letter + "=" + spotName(pid, MAP_SPOTS[s2]);
    L.push(leg + " P=" + t("player", "プレイヤー") + " +=" + t("pin", "ピン"));
    var near = null;
    for (var i = 0; i < targets.length; i++) if (!targets[i].pin && (!near || mapDist(me, targets[i].pos) < mapDist(me, near.pos))) near = targets[i];
    if (near) L.push(t("Nearest: ", "最寄り: ") + near.name + " " + mapDist(me, near.pos) + "m " + compassText(pid, near.pos[0] - me[0], near.pos[2] - me[2]));
    var tg = targets[st.target % targets.length];
    L.push(t("Target: ", "目的地: ") + tg.name + " " + mapDist(me, tg.pos) + "m " + compassText(pid, tg.pos[0] - me[0], tg.pos[2] - me[2]));
    ui.hud(L);
  },
  onClick: function (pid, btn, ui) {
    var st = ui.state, targets = mapTargets(pid);
    if (btn === "target") { st.target = (st.target + 1) % targets.length; return true; }
    if (btn === "zoom") { st.zoom = (st.zoom + 1) % MAP_ZOOMS.length; return true; }
    if (btn === "warp") {
      var tg = targets[st.target % targets.length];
      ui.toast(ui.t("Warping to ", "ワープします: ") + tg.name, "#c0a0ff");
      warpPlayer(pid, tg.pos, "map");
      return false;
    }
    if (btn === "pin") {
      var me = mapMe(pid), pins = mapPins(pid);
      if (pins.length >= MAP_MAX_PINS) pins.shift();
      pins.push([Math.round(me[0]), Math.round(me[1]), Math.round(me[2])]);
      mapSavePins(pid);
      ui.toast(ui.t("Pin saved: ", "ピンを登録しました: ") + pins[pins.length - 1].join(", "), "#ffe080");
      st.target = mapTargets(pid).length - 1;
      return true;
    }
    return false;
  },
  // every 0.5 s: you / players move on the grid; a new cell redraws the terrain
  onTick: function (pid, ui, now) {
    var st = ui.state;
    if (!st.cell) return;
    var me = mapMe(pid), bpc = MAP_ZOOMS[st.zoom], cs = MAP_SIZE / MAP_GRID;
    if ([Math.floor(me[0] / bpc), Math.floor(me[2] / bpc)].join(",") !== st.drawnCell && now - st.drawnAt > 600) { ui.refresh(); return; }
    var mp = mapScreen(st, me), fd = mapFacing(pid);
    if (st.meId) ui.move(st.meId, mp.x, mp.y);
    if (st.tipId) ui.move(st.tipId, mp.x + fd[0] * cs * 0.42, mp.y - fd[1] * cs * 0.42);
    var here = onlineIds();
    for (var i = 0; st.otherIds && i < st.otherIds.length; i++) {
      if (here.indexOf(st.otherIds[i].pid) < 0) continue;      // left the game
      var op = psafe(function () { return api.getPosition(st.otherIds[i].pid); }, null);
      if (op) { var sp = mapScreen(st, op); ui.move(st.otherIds[i].mesh, sp.x, sp.y); }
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
    // balance card: gold card with a dark stripe
    ui.block(0, 0.385, 0.55, 0.2, "#e0b85a", t("Wallet ", "財布 ") + pfmt(d.coins) + t("  /  Bank ", "  /  銀行 ") + pfmt(d.bank), 0.016, null);
    ui.part(0, 0.468, 0.55, 0.024, "#3a2a10", 0.006, 0.004);
    var row = function (y, en, jp, color, dir) {
      var sg = dir === "dep" ? "+" : "-";
      ui.button(-0.185, y, 0.175, 0.105, color, t(en, jp) + " +100", dir + ":100", sg + "100");
      ui.button(0, y, 0.175, 0.105, color, t(en, jp) + " +500", dir + ":500", sg + "500");
      ui.button(0.185, y, 0.175, 0.105, pShade(color, 0.75), t(en, jp) + t(" ALL", " 全部"), dir + ":all", lettersOn(pid) ? t("ALL", "全部") : sg + t("ALL", "全部"));
    };
    row(0.155, "[DEPOSIT]", "[預ける]", PCOL.GREEN, "dep");
    row(-0.025, "[WITHDRAW]", "[引き出す]", PCOL.ORANGE, "wd");
    ui.block(0, -0.145, 0.55, 0.012, pShade(PCOL.PURPLE, 0.8), t("Send (bank -> player's bank)", "送金 (銀行 -> 相手の銀行)"), 0.01, null);
    var tg = sendTargets(pid), tname = tg.length ? pname(tg[st.target % tg.length]) : t("nobody online", "オンラインの人なし");
    ui.button(0, -0.235, 0.55, 0.09, PCOL.CYAN, t("[TO] ", "[送り先] ") + tname + t(" (click = next)", " (クリックで切替)"), "target", tg.length ? ui.w("TO " + tname, tname + "ヘ") : ui.w("NOBODY ONLINE", "アイテガ イナイ"));
    ui.button(-0.14, -0.345, 0.27, 0.105, PCOL.GOLD, t("[AMOUNT] ", "[金額] ") + SEND_AMOUNTS[st.amtIdx] + t(" (click = change)", " (クリックで変更)"), "amount", lettersOn(pid) ? String(SEND_AMOUNTS[st.amtIdx]) : undefined);
    ui.button(0.14, -0.345, 0.27, 0.105, PCOL.PURPLE, t("[SEND] ", "[送金] ") + SEND_AMOUNTS[st.amtIdx] + coinWord(pid) + " -> " + tname, "send", t("SEND", "送金"));
    // card: bank balance (big); arrows and amounts on the buttons
    ui.sign(0.25, 0.4, 0.08, signNum(d.bank), "#2a1c06", { align: "right", maxW: 0.36, display: true });
    ui.sign(-0.185, 0.155, 0.045, "+100", "#ffffff", { maxW: 0.13 }); ui.sign(0, 0.155, 0.045, "+500", "#ffffff", { maxW: 0.13 });
    ui.sign(-0.185, -0.025, 0.045, "-100", "#ffffff", { maxW: 0.13 }); ui.sign(0, -0.025, 0.045, "-500", "#ffffff", { maxW: 0.13 });
    ui.sign(0.14, -0.345, 0.04, ">", "#ffffff");
    ui.sign(-0.14, -0.345, 0.042, String(SEND_AMOUNTS[st.amtIdx]), "#2a1c06", { maxW: 0.14 });
    ui.sign(0, -0.235, 0.042, "TO", "#0a3038");
    if (lettersOn(pid)) ui.words(-0.25, 0.4, 0.046, "BANK", "#15161a", { align: "left" }, "ギンコウ"); else ui.sign(-0.25, 0.4, 0.055, "BANK", "#4a3408", { align: "left", display: true, maxW: 0.11 });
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
      pSound(to);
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
    ui.sign(0, 0.426, 0.068, signNum(jp), "#ffe080", { display: true });                  // jackpot
    if (lettersOn(pid)) { ui.words(-0.14, 0.304, 0.03, "CHIPS", "#ffd83a", {}, "チップ"); ui.words(-0.14, 0.262, 0.038, signNum(chips), "#ffffff", { maxW: 0.22 }); }
    else ui.sign(-0.14, 0.28, 0.045, signNum(chips), "#ffffff", { display: true, maxW: 0.22 });  // chips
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

// ============================================================================
// BOARD  (shared message board)
// ============================================================================
var BOARD_LAST_POST = {};     // pid -> time
var PENDING_CHAT = {};        // pid -> "board" | { mailTo } while waiting for typed text

function cleanText(t) {
  t = String(t || "");
  // remove emoji / pictographs and control characters; keep it short
  t = t.replace(/[\uD800-\uDFFF]/g, "").replace(/[\u2600-\u27BF\uFE0F]/g, "").replace(/[\u0000-\u001F]/g, " ").trim();
  return t.slice(0, 80);
}

function boardPost(pid, text) {
  var now = Date.now();
  text = cleanText(text);
  if (!text) { pmsg(pid, tl(pid, "[BOARD] Empty message.", "[掲示板] 内容が空です。"), "#ff8080"); return false; }
  if (now - (BOARD_LAST_POST[pid] || 0) < PHONE_CONFIG.BOARD_POST_COOLDOWN_MS) { pmsg(pid, tl(pid, "[BOARD] Please wait a few seconds.", "[掲示板] 数秒待ってください。"), "#ff8080"); return false; }
  BOARD_LAST_POST[pid] = now;
  SERVER_DATA.board.unshift({ author: pname(pid), text: text, time: now });
  if (SERVER_DATA.board.length > PHONE_CONFIG.BOARD_MAX_POSTS) SERVER_DATA.board.length = PHONE_CONFIG.BOARD_MAX_POSTS;
  pmsg(pid, tl(pid, "[BOARD] Posted.", "[掲示板] 投稿しました。"), "#80ff90");
  for (var k in PHONES) {                    // refresh everyone reading the first page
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
  id: "board", name: "Board", jp: "掲示板", iconColor: "#d86a20", icon: [0, 0, 0.56, 0.66, "#fafafa"], defaultInstalled: true, price: 0, core: true,
  description: "Server message board.", descJp: "サーバーの掲示板。",
  render: function (pid, ui) {
    var st = ui.state, t = ui.t;
    if (!st.page) st.page = 0;
    var posts = SERVER_DATA.board, start = st.page * 5;
    for (var i = 0; i < 5; i++) {
      var p = posts[start + i], y = 0.4 - i * 0.1;
      if (p) { ui.block(0.02, y, 0.5, 0.08, "#f4f0e6", p.author + ": " + p.text, 0.012); ui.part(-0.25, y, 0.03, 0.08, authorColor(p.author), 0.0, 0.016); }
      else ui.block(0, y, 0.54, 0.08, "#2a3040", t("(empty)", "(なし)"), 0.008, i ? undefined : ui.w("NO POSTS YET", "トウコウ ナシ"));
    }
    var pr = PHONE_CONFIG.BOARD_PRESETS;
    for (var k = 0; k < pr.length && k < 4; k++) {
      ui.button((k % 2 ? 0.14 : -0.14), -0.13 - Math.floor(k / 2) * 0.105, 0.27, 0.092, PCOL.BLUE, t("[POST] ", "[投稿] ") + t(pr[k][0], pr[k][1]), "preset:" + k, ui.w(pr[k][2], pr[k][3]));
    }
    ui.button(-0.188, -0.345, 0.174, 0.092, PCOL.GREY, t("[PREV] Page", "[前へ] ページ"), "prev", t("PREV", "前へ"));
    ui.button(0, -0.345, 0.174, 0.092, PCOL.GREY, t("[NEXT] Page", "[次へ] ページ"), "next", t("NEXT", "次へ"));
    ui.button(0.188, -0.345, 0.174, 0.092, PCOL.CYAN, t("[REFRESH]", "[更新]"), "refresh", ui.w("RELOAD", "更新"));
    ui.button(0, -0.452, 0.55, 0.092, PENDING_CHAT[pid] ? PCOL.RED : PCOL.GREEN,
      PENDING_CHAT[pid] ? t("[CANCEL] Writing", "[取消] 書き込み") : t("[WRITE] Type your post in chat", "[書く] チャットに入力して投稿"), "write", PENDING_CHAT[pid] ? t("CANCEL", "取消") : t("WRITE", "書く"));
    ui.sign(-0.188, -0.345, 0.045, "<", "#ffffff"); ui.sign(0, -0.345, 0.045, ">", "#ffffff");
    for (var w = 0; w < pr.length && w < 4; w++) if (pr[w][2]) ui.sign(w % 2 ? 0.14 : -0.14, -0.13 - Math.floor(w / 2) * 0.105, 0.04, pr[w][2], "#ffffff", { maxW: 0.22 });
    ui.sign(0.188, -0.345, 0.04, "NEW", "#0a3038", { maxW: 0.1 });
    ui.sign(0, -0.452, 0.045, PENDING_CHAT[pid] ? "x" : "+", "#ffffff");
    this.hudLines(pid, ui);
  },
  hudLines: function (pid, ui) {
    var posts = SERVER_DATA.board, st = ui.state, t = ui.t;
    var L = [t("Page ", "ページ ") + (st.page + 1) + "/" + Math.max(1, Math.ceil(posts.length / 5))];
    for (var i = 0; i < 5; i++) { var p = posts[st.page * 5 + i]; if (p) L.push(p.author + ": " + p.text); }
    if (!posts.length) L.push(t("No posts yet.", "まだ投稿はありません。"));
    if (PENDING_CHAT[pid]) L.push(t("[ Type your post in chat ]", "[ チャットに投稿内容を入力してください ]"));
    ui.hud(L);
  },
  onClick: function (pid, btn, ui) {
    var st = ui.state, t = ui.t, maxPage = Math.max(0, Math.ceil(SERVER_DATA.board.length / 5) - 1);
    if (btn.indexOf("preset:") === 0) { var pr = PHONE_CONFIG.BOARD_PRESETS[Number(btn.slice(7))]; boardPost(pid, t(pr[0], pr[1])); st.page = 0; return true; }
    if (btn === "prev") { st.page = Math.max(0, st.page - 1); return true; }
    if (btn === "next") { st.page = Math.min(maxPage, st.page + 1); return true; }
    if (btn === "refresh") return true;
    if (btn === "write") {
      if (PENDING_CHAT[pid]) { delete PENDING_CHAT[pid]; ui.toast(t("Write cancelled.", "書き込みを取り消しました。")); }
      else { PENDING_CHAT[pid] = "board"; ui.toast(t("Type your post in chat now (it is not sent to chat).", "チャットに入力した内容が投稿されます (チャットには流れません)。"), "#ffd060"); }
      return true;
    }
    return false;
  }
});
