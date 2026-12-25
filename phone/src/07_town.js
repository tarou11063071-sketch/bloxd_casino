// ============================================================================
// 07_town.js  -  The town near the lobby, and the land in it that players buy
// ----------------------------------------------------------------------------
// The town is built once, by itself, as soon as somebody is near TOWN.CENTER (the lobby). First the ground is looked at: where somebody has built
// something, over water or on steep ground nothing is touched, and the next place around the lobby is tried. Then it is built in small steps.
// Two streets, a square with a fountain between them, 6 houses, 20 plots of 9 x 9 blocks (yellow post = for sale).
// Nobody can change blocks in the town, only the owner on the own plot. A shop (vending machines, 08_vending.js) needs a plot.
// Saved for the world: "town" { x, y, z, n: steps done, t: heights of the tiles, e: steps of the new buildings (11_econ_build.js) }, "town_own" { plot: [owner id, name, first day without land tax paid] }
// Commands: /town (where is it)   /town here (nothing was built yet: build it around me)   /land (buy, sell)
// ============================================================================
var TOWN = {
  ON: true,
  CENTER: [0, 0],               // x, z of the lobby
  PRICE: 3000, PRICE_BEST: 5000,      // Coins; best = beside the square
  BACK: 0.5,                    // part of the price that comes back when a plot is sold
  MOST: 2,                      // plots for each player
  STEEP: 16,                    // most difference of height that is made flat
  PER_TICK: 1500,               // blocks set in one tick
  LOOK: 260,                    // blocks looked at in one tick, first every 3rd column
  LOOK_ALL: 700                 // then every single block that would be replaced
};
var TW = null, TW_OWN = null, TW_OPS = null, TW_JOB = null, TW_AT = 0, TW_SAY = 0;
var TW_X = 36, TW_Z0 = -14, TW_Z1 = 40, TW_TILE = 9;           // size around the middle of the first street
var TW_ROWS = [[-12, 1, "h..H..h"], [4, -1, "...S..."], [14, 1, "...S..."], [30, -1, "h..B..h"]];      // first z, side of the street (1: at the high end), what stands there: . = plot
var TW_PLOTS = [];
(function () {
  TW_ROWS.forEach(function (r) { for (var k = 0; k < 7; k++) if (r[2].charAt(k) === ".") TW_PLOTS.push({ n: TW_PLOTS.length + 1, x: -34 + k * 10, z: r[0], side: r[1], best: k === 2 || k === 4 }); });
})();
// Built by somebody: such a place is left alone
var TW_MADE = /plank|brick|glass|concrete|wool|chalk|chest|door|workbench|furnace|\bbed\b|bookshelf|slab|neon|lamp|lantern|torch|fence|ladder|carpet|ceramic|board|sign|protector|smooth|barrier|iron block|block of|code/i;
var TW_SOFT = /^(air|)$|leaves|log|flower|tall|mushroom|cactus|bush|sapling|vine|dandelion|poppy|rose|tulip|fern|melon|pumpkin|wheat/i;

function twLoad() {
  if (TW_OWN) return;
  TW = dbGetJSON(null, "town", null); TW_OWN = dbGetJSON(null, "town_own", null) || {};
  if (TW && twDone()) { twSpot(); ecoSouth(); }
}
function twSave() { dbSetP(null, "town", JSON.stringify(TW)); }
function twDone() { return !!TW && TW.n < 0; }
function twSpot() { if (!MAP_SPOTS.some(function (s) { return s.id === "town"; })) MAP_SPOTS.push({ id: "town", name: "Town", jp: "町", pos: [TW.x, TW.y + 1, TW.z], color: "#ffd83a" }); }
function twIn(x, y, z) { return !!TW && Math.abs(x - TW.x) <= TW_X && z - TW.z >= TW_Z0 && z - TW.z <= TW_Z1 && y >= TW.y - 6 && y <= TW.y + 40; }
function twPlotAt(x, z) {
  if (!twDone()) return null;
  for (var i = 0; i < TW_PLOTS.length; i++) { var p = TW_PLOTS[i], a = x - TW.x - p.x, b = z - TW.z - p.z; if (a >= 0 && a < 9 && b >= 0 && b < 9) return p; }
  return null;
}
function twMine(pid, p) { return !!p && !!TW_OWN[p.n] && TW_OWN[p.n][0] === snsWho(pid); }
function twPrice(p) { return p.best ? TOWN.PRICE_BEST : TOWN.PRICE; }
function twPost(p) { return [TW.x + p.x + 4, TW.y + 1, TW.z + p.z + (p.side > 0 ? 8 : 0)]; }
function twSet(x, y, z, x2, y2, z2, name) { return psafe(function () { api.setBlockRect([x, y, z], [x2, y2, z2], name); return true; }, false); }
// Edge and post of a plot: white and yellow = for sale, green = sold
function twMark(p) {
  var x = TW.x + p.x, y = TW.y, z = TW.z + p.z, o = TW_OWN[p.n], b = o ? "Lime Concrete" : "White Concrete", q = twPost(p);
  twSet(x, y, z, x + 8, y, z, b); twSet(x, y, z + 8, x + 8, y, z + 8, b); twSet(x, y, z, x, y, z + 8, b); twSet(x + 8, y, z, x + 8, y, z + 8, b);
  if (o) { if (/Yellow/.test(blockAt(q[0], q[1], q[2]))) twSet(q[0], q[1], q[2], q[0], q[1] + 1, q[2], "Air"); }
  else if (/^(Air|)$/.test(blockAt(q[0], q[1], q[2]))) twSet(q[0], q[1], q[2], q[0], q[1] + 1, q[2], "Yellow Concrete");
}
function twSay(pid, en, jp, color) { pmsg(pid, "[" + tl(pid, "TOWN", "町") + "] " + tl(pid, en, jp), color || "#ffd860"); }

// ---- Buying land ---------------------------------------------------------------------------------------
function twMost() { return TOWN.MOST + (ecoLevel() > 3 ? 1 : 0); }
function twOwned(pid) { return TW_PLOTS.filter(function (p) { return twMine(pid, p); }); }
function twBuy(pid, p) {
  var d = PD(pid), c = twPrice(p);
  if (TW_OWN[p.n]) { twSay(pid, "This plot is sold.", "この土地は売却済みです。", "#ff8080"); return false; }
  if (twOwned(pid).length >= twMost()) { twSay(pid, "At most " + twMost() + " plots for each player.", "土地は1人 " + twMost() + " つまでです。", "#ff8080"); return false; }
  if (d.coins < c) { twSay(pid, "Not enough Coins: " + pfmt(d.coins) + " / " + pfmt(c), "コインが足りません: " + pfmt(d.coins) + " / " + pfmt(c), "#ff8080"); return false; }
  d.coins = d.coins - c; statAdd(pid, "spent", c);
  TW_OWN[p.n] = [snsWho(pid), pname(pid), ecoDays() + ECO.TAX_FREE]; dbSetP(null, "town_own", JSON.stringify(TW_OWN)); twMark(p); pSound(pid, "big");
  twSay(pid, "Plot " + p.n + " is yours. You can build here and put up vending machines (!vending).", "土地" + p.n + "番を購入しました。ここに建築でき、自販機も置けます (!vending)。", "#80ff90");
  return true;
}
function twSell(pid, p) {
  var back = Math.floor(twPrice(p) * TOWN.BACK);
  if (!twMine(pid, p)) return false;
  if (VMS.some(function (m) { return twPlotAt(m.x, m.z) === p; })) { twSay(pid, "Remove your vending machines first.", "先に自販機を撤去してください。", "#ff8080"); return false; }
  delete TW_OWN[p.n]; dbSetP(null, "town_own", JSON.stringify(TW_OWN)); PD(pid).coins = PD(pid).coins + back; twMark(p);
  twSay(pid, "Plot " + p.n + " sold: +" + pfmt(back) + " Coins", "土地" + p.n + "番を売却しました: +" + pfmt(back) + "コイン", "#80ff90");
  return true;
}
// The plot under the feet, or the nearest one that is for sale. -> [plot, distance]
function twNear(pid) {
  var q = camPos(pid), best = null, far = 1e9;
  if (!q || !twDone()) return null;
  var p = twPlotAt(Math.floor(q[0]), Math.floor(q[2]));
  if (p) return [p, 0];
  TW_PLOTS.forEach(function (c) { var f = Math.abs(TW.x + c.x + 4.5 - q[0]) + Math.abs(TW.z + c.z + 4.5 - q[2]); if (!TW_OWN[c.n] && f < far) { far = f; best = c; } });
  return best && [best, Math.round(far)];
}
// false: this player may not change this block
function twMay(pid, x, y, z) {
  if (!TOWN.ON || !twIn(x, y, z) || !twDone() && !TW_OPS) return true;
  return y >= TW.y - 2 && twMine(pid, twPlotAt(x, z));
}

// ---- Looking for a place ---------------------------------------------------------------------------------
function twPlaces() {
  var c = TOWN.CENTER, L = [];
  [[0, 0], [0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(function (q) { L.push([c[0] + q[0] * 84, c[1] - 13 + q[1] * 66]); });
  return L;
}
function twLoaded(x, z, y) {
  for (var i = 0; i < 9; i++) if (apiTry("isBlockInLoadedChunk", x + (i % 3 - 1) * TW_X, y, z + [TW_Z0, 13, TW_Z1][Math.floor(i / 3)]) === false) return false;
  return true;
}
function twLook(x, z, y) { return { x: x, z: z, i: 0, y: y + 14, H: [], wet: 0, T: {}, bad: 0, z0: TW_Z0, z1: TW_Z1 }; }      // z0, z1: from, to. fix: the ground must be at this height (11_econ_build.js)
// Looks at every 3rd column. true = still busy. J.bad: why not here (1 built, 2 water, 3 steep, 4 not loaded)
function twLookStep(J) {
  var nx = Math.floor(TW_X * 2 / 3) + 1, nz = Math.floor((J.z1 - J.z0) / 3) + 1, n = 0, dx, dz, x, z, y, b, top, k;
  while (J.i < nx * nz && n < TOWN.LOOK && !camNearLimit()) {
    dx = -TW_X + J.i % nx * 3; dz = J.z0 + Math.floor(J.i / nx) * 3; x = J.x + dx; z = J.z + dz; top = null; y = J.y + 9;
    for (k = 0; k < 6 && !/^(Air|)$/.test(blockAt(x, y, z).split("|")[0]); k++) { y += 10; n++; }      // under a roof of earth: higher up
    for (k = 0; k < 90; k++, y--) {
      b = blockAt(x, y, z).split("|")[0]; n++;
      if (/^unloaded$/i.test(b)) { J.bad = 4; return false; }
      if (TW_MADE.test(b)) { J.bad = 1; return false; }
      if (top === null && !/^(Air|)$/.test(b)) top = y;
      if (!TW_SOFT.test(b)) break;
    }
    if (k >= 90) { J.bad = 4; return false; }
    if (/water|lava/i.test(b)) J.wet++;
    J.H.push(y); J.y = y; k = Math.floor((dx + TW_X) / TW_TILE) + "," + Math.floor((dz - J.z0) / TW_TILE);
    b = J.T[k] || (J.T[k] = [y, top]); b[0] = Math.min(b[0], y); b[1] = Math.max(b[1], top);
    J.i++;
  }
  if (J.i < nx * nz) return true;
  J.H.sort(function (a, b) { return a - b; });
  if (J.wet > J.H.length * 0.25) J.bad = 2;
  else if (J.H[Math.floor(J.H.length * 0.95)] - J.H[Math.floor(J.H.length * 0.05)] > TOWN.STEEP) J.bad = 3;
  J.level = J.H[Math.floor(J.H.length / 2)]; J.L = [];
  if (J.fix !== undefined) { if (Math.abs(J.level - J.fix) > TOWN.STEEP / 2) J.bad = J.bad || 3; J.level = J.fix; }
  if (!J.bad) for (k in J.T) { b = k.split(","); y = twHeights(J.T[k][0] - J.level, J.T[k][1] - J.level); J.L.push([J.x - TW_X + b[0] * TW_TILE, J.level + y[0], J.z + J.z0 + b[1] * TW_TILE, Math.min(J.x + TW_X, J.x - TW_X + b[0] * TW_TILE + 8), J.level + y[1], Math.min(J.z + J.z1, J.z + J.z0 + b[1] * TW_TILE + 8)]); }
  return false;
}
function twHeights(low, top) { return [Math.max(-20, Math.min(-2, low - 1)), Math.max(12, Math.min(40, top + 8))]; }      // what is replaced in a tile: from, to
// Is there really nothing that somebody has built? true = still busy
function twSureStep(J) {
  var n = 0, q, v, b, w, h, d;
  while (J.L.length && n < TOWN.LOOK_ALL && !camNearLimit()) {
    q = J.L[0]; w = q[3] - q[0] + 1; h = q[4] - q[1] + 1; d = q[5] - q[2] + 1; v = J.v || 0;
    b = blockAt(q[0] + v % w, q[1] + Math.floor(v / w / d), q[2] + Math.floor(v / w) % d).split("|")[0]; n++;
    if (/^unloaded$/i.test(b)) { J.bad = 4; return false; }
    if (TW_MADE.test(b)) { J.bad = 1; return false; }
    J.v = v + 1; if (J.v >= w * h * d) { J.v = 0; J.L.shift(); }
  }
  return J.L.length > 0;
}

// ---- The plan: a list of [x1, y1, z1, x2, y2, z2, block], x and z from the middle, y from the ground --------
function twPlan(T) {
  var L = [], k, i, r, x, z, q, put = function (x, y, z, x2, y2, z2, b) { L.push([x, y, z, x2, y2, z2, b]); };
  for (z = TW_Z0; z <= TW_Z1; z += TW_TILE) for (x = -TW_X; x <= TW_X; x += TW_TILE) {      // flat ground, tile by tile
    q = T[(x + TW_X) / TW_TILE + "," + (z - TW_Z0) / TW_TILE] || [0, 0]; k = Math.min(TW_X, x + TW_TILE - 1); i = Math.min(TW_Z1, z + TW_TILE - 1);
    q = twHeights(q[0], q[1]); put(x, 1, z, k, q[1], i, "Air");
    put(x, q[0], z, k, -1, i, "Dirt"); put(x, 0, z, k, 0, i, "Grass Block");
  }
  [0, 26].forEach(function (z) {                             // streets
    put(-TW_X, 0, z - 3, TW_X, 0, z + 3, "Stone Bricks"); put(-TW_X, 0, z - 2, TW_X, 0, z + 2, "Gray Concrete");
    for (x = -34; x < 34; x += 5) put(x, 0, z, x + 1, 0, z, "White Concrete");
    for (x = -35; x <= 35; x += 10) [z - 3, z + 3].forEach(function (s) { put(x, 1, s, x, 3, s, "Black Concrete"); put(x, 4, s, x, 4, s, "Lantern"); });
  });
  put(-4, 0, 3, 4, 0, 23, "Sandstone Bricks"); put(-4, 0, 3, -4, 0, 23, "Stone Bricks"); put(4, 0, 3, 4, 0, 23, "Stone Bricks");      // the square
  put(-2, 1, 11, 2, 1, 15, "Stone Bricks"); put(-1, 1, 12, 1, 1, 14, "Water"); put(0, 1, 13, 0, 3, 13, "White Concrete"); put(0, 4, 13, 0, 4, 13, "Lantern");
  [[-3, 6], [3, 6], [-3, 20], [3, 20]].forEach(function (t) { put(t[0] - 1, 4, t[1] - 1, t[0] + 1, 5, t[1] + 1, "Maple Leaves"); put(t[0], 6, t[1], t[0], 6, t[1], "Maple Leaves"); put(t[0], 1, t[1], t[0], 4, t[1], "Maple Log"); });
  var W = [["White Concrete", "Maple Wood Planks", "Red Concrete"], ["Yellow Chalk", "Pine Wood Planks", "Brown Concrete"], ["Light Blue Concrete", "White Planks", "Blue Concrete"], ["Bricks", "Cedar Wood Planks", "Gray Concrete"]], h = 0;
  for (r = 0; r < TW_ROWS.length; r++) for (k = 0; k < 7; k++) {
    q = TW_ROWS[r][2].charAt(k);
    if (q === "h") twHouse(put, -34 + k * 10, TW_ROWS[r][0], TW_ROWS[r][1], W[h++], 4);
    if (q === "H") twHouse(put, -34 + k * 10, TW_ROWS[r][0], TW_ROWS[r][1], ["White Concrete", "Sandstone Bricks", "Yellow Concrete"], 6);
    if (q === "B") twHouse(put, -34 + k * 10, TW_ROWS[r][0], TW_ROWS[r][1], ["Black Concrete", "White Planks", "Orange Concrete"], 6);
  }
  return L;
}
function twHouse(put, x, z, side, c, h) {                     // c: [wall, floor and corners, roof]
  var f = side > 0 ? z + 7 : z + 1, i, e, zi = [z + 1, z + 7], ins = side > 0 ? z + 3 : z + 5;
  put(x + 1, 0, z + 1, x + 7, 0, z + 7, c[1]); put(x + 1, 1, z + 1, x + 7, h, z + 7, c[0]); put(x + 2, 1, z + 2, x + 6, h, z + 6, "Air");
  for (i = 0; i < 4; i++) { e = [x + (i % 2 ? 7 : 1), zi[i >> 1]]; put(e[0], 1, e[1], e[0], h, e[1], c[1]); }
  put(x + 4, 1, f, x + 4, 2, f, "Air");                        // way in
  [x + 1, x + 7].forEach(function (w) { put(w, 2, z + 3, w, h - 1, z + 5, "Glass"); });
  put(x + 2, 2, f, x + 2, h - 1, f, "Glass"); put(x + 6, 2, f, x + 6, h - 1, f, "Glass");
  put(x, h + 1, z, x + 8, h + 1, z + 8, c[2]); put(x + 1, h + 2, z + 1, x + 7, h + 2, z + 7, c[2]); put(x + 2, h + 3, z + 2, x + 6, h + 3, z + 6, c[2]);
  put(x + 4, h, z + 4, x + 4, h, z + 4, "Lantern"); put(x + 2, 1, ins, x + 2, 1, ins, "Bookshelf"); put(x + 6, 1, ins, x + 6, 1, ins, "Workbench");
}
function twStart(J) {
  var T = {}, k;
  for (k in J.T) T[k] = [J.T[k][0] - J.level, J.T[k][1] - J.level];
  TW = { x: J.x, y: J.level, z: J.z, n: 0, t: T }; TW_OPS = twPlan(T); twSave();
  onlineIds().forEach(function (p) { twSay(p, "A town is being built near the lobby.", "ロビーの近くに町を作っています。"); });
}
function twBuildStep() {
  var n = 0, o, v;
  if (!TW_OPS) TW_OPS = twPlan(TW.t || {});
  while (TW.n < TW_OPS.length && !camNearLimit()) {
    o = TW_OPS[TW.n]; v = (o[3] - o[0] + 1) * (o[4] - o[1] + 1) * (o[5] - o[2] + 1);
    if (n && n + v > TOWN.PER_TICK) break;
    if (apiTry("isBlockInLoadedChunk", TW.x + o[0], TW.y, TW.z + o[2]) === false || apiTry("isBlockInLoadedChunk", TW.x + o[3], TW.y, TW.z + o[5]) === false) return;      // nobody is near: later
    if (!twSet(TW.x + o[0], TW.y + o[1], TW.z + o[2], TW.x + o[3], TW.y + o[4], TW.z + o[5], o[6])) PHONE_ERRORS.push("town: " + o[6]);
    n += v; TW.n++;
  }
  if (TW.n < TW_OPS.length) { if (TW.n % 20 === 0) twSave(); return; }
  TW.n = -1; TW.t = null; TW_OPS = null; twSave(); TW_PLOTS.forEach(twMark); twSpot();
  onlineIds().forEach(function (p) { twSay(p, "The town is ready. Yellow posts: land for sale. Right click a post, or /land", "町が完成しました。黄色い柱の土地が売り出し中です。柱を右クリックするか /land で購入できます。", "#80ff90"); });
}
function twTick(now) {
  if (!TOWN.ON || twDone() || typeof api.setBlockRect !== "function") return;
  twLoad();
  if (TW) { if (!twDone()) twBuildStep(); return; }
  var ids, i, p, L;
  if (TW_JOB) {
    if (!TW_JOB.L && twLookStep(TW_JOB) || !TW_JOB.bad && twSureStep(TW_JOB)) return;
    var J = TW_JOB; TW_JOB = null; TW_AT = now + 1500;
    if (!J.bad) { twStart(J); return; }
    if (J.who) { twSay(J.who, "Not here: " + ["", "somebody has built here", "too much water", "too steep", "not loaded yet"][J.bad], "ここには作れません: " + ["", "建物があります", "水が多すぎます", "高低差が大きすぎます", "まだ読み込まれていません"][J.bad], "#ff8080"); return; }
    if (J.bad !== 4) TW_BAD[J.k] = J.bad;
    return;
  }
  if (now < TW_AT) return;
  TW_AT = now + 3000; ids = onlineIds(); L = twPlaces();
  if (!ids.length || !(p = camPos(ids[0]))) return;
  for (i = 0; i < L.length; i++) if (!TW_BAD[i]) {            // in this order: the nearest to the lobby
    for (var k = 0; k < ids.length; k++) { p = camPos(ids[k]); if (p && Math.abs(p[0] - L[i][0]) < 100 && Math.abs(p[2] - L[i][1] - 13) < 90 && twLoaded(L[i][0], L[i][1], Math.floor(p[1]))) { TW_JOB = twLook(L[i][0], L[i][1], Math.floor(p[1])); TW_JOB.k = i; return; } }
  }
  if (now - TW_SAY > 300000 && TW_SAY) { TW_SAY = now; ids.forEach(function (q) { twSay(q, "No free place for the town yet. Go to the lobby (" + TOWN.CENTER.join(", ") + "), or type /town here on open ground.", "町を作る場所がまだありません。ロビー (" + TOWN.CENTER.join(", ") + ") の近くに行くか、広い場所で /town here と入力してください。"); }); }
  if (!TW_SAY) TW_SAY = now - 270000;
}
var TW_BAD = {};
function twCommand(pid, arg) {
  var p = camPos(pid);
  twLoad();
  if (TW) { twSay(pid, (twDone() ? "The town: " : "It is being built: ") + "x " + TW.x + ", y " + (TW.y + 1) + ", z " + TW.z, (twDone() ? "町の場所: " : "作っている途中です: ") + "x " + TW.x + ", y " + (TW.y + 1) + ", z " + TW.z); return; }
  if (arg === "here" && p) { TW_JOB = twLook(Math.floor(p[0]), Math.floor(p[2]) - 13, Math.floor(p[1])); TW_JOB.who = pid; twSay(pid, "Looking at the ground...", "地面を調べています..."); return; }
  twSay(pid, "There is no town yet. /town here builds it around you (72 x 55 blocks, natural ground only).", "町はまだありません。/town here で今いる場所の周り (72 x 55 ブロック、自然の地面だけ) に作れます。");
}
