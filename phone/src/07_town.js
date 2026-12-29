// ============================================================================
// 07_town.js  -  The town near the lobby, and the land in it that players buy
// ----------------------------------------------------------------------------
// The town is built once, by itself, as soon as somebody is near TOWN.CENTER (the lobby). First the ground is looked at: where somebody has built
// something, over water or on steep ground nothing is touched, and the next place around the lobby is tried. Then it is built in small steps:
//   1. the ground of the town is made flat   2. the ground around it too: flat, then gentle slopes up or down to the land (tg...)   3. the buildings (11_econ_arch.js)
// Two streets, a square with a fountain between them, 8 big plots (14 x 19 and 19 x 9, yellow post = for sale), 36 of 9 x 9 in the south (home1, home2).
// Nobody can change blocks in the town, only the owner on the own plot. OUTSIDE everybody can put blocks and dig, except on land of others (LAND_ONLY):
// squares of 16 x 16 blocks are for sale everywhere (/land, twWild...). What may be changed where: twStop.
// Saved for the world: "town" { x, y, z, n: steps done, t: heights of the tiles, g: ground around it, e, r, m: buildings (11_econ_build.js) },
//                      "town_own" { plot or "x,z" of a square: [owner id, name, first day without land tax paid, 1 = the company may build too, height] }
// Commands: /town (where is it)   /town here (nothing was built yet: build it around me)   /land (buy, sell)
// ============================================================================
var TOWN = {
  ON: true,
  CENTER: [0, 0],               // x, z of the lobby
  PRICE: 3000, PRICE_BIG: 10000, PRICE_HOME: 2000,      // Coins; big: 14 x 19 in the middle, home: the streets in the south
  BACK: 0.5,                    // part of the price that comes back when a plot is sold
  MOST: 2,                      // plots for each player
  STEEP: 16,                    // most difference of height that is made flat
  PER_TICK: 1500,               // blocks set in one tick
  LOOK: 260,                    // blocks looked at in one tick, first every 3rd column
  LOOK_ALL: 700,                // then every single block that would be replaced
  FLAT: true,                   // the ground around the town is made flat too
  LAND_ONLY: false,             // true: blocks can only be put on land that was bought. false: everywhere outside the town, only machines and shop things need own land (VM.needLand)
  WILD_OK: [],                  // blocks that may be put everywhere all the same, for example ["Torch", "Maple Sapling"]
  BUILDERS: [],                 // names of players who may build and break everywhere (the owner of the world)
  WILD: 16, WILD_MOST: 3, WILD_ALL: 300,              // land outside: size of a square, squares for each player, for the whole world
  WILD_PRICE: [[150, 3000], [400, 2000], [1e9, 1000]]      // Coins: up to so many blocks from the town
};
var TW = null, TW_OWN = null, TW_OPS = null, TW_JOB = null, TW_AT = 0, TW_SAY = 0;
var TW_X = 36, TW_Z0 = -14, TW_Z1 = 40, TW_TILE = 9;           // size around the middle of the first street
var TW_PLOTS = [[-24, -12, 19, 9, 1], [6, -12, 19, 9, 1], [-34, 4, 14, 19, -1], [-19, 4, 14, 19, -1], [6, 4, 14, 19, -1], [21, 4, 14, 19, -1], [-24, 30, 19, 9, -1], [6, 30, 19, 9, -1]].map(function (q, i) { return { n: i + 1, x: q[0], z: q[1], w: q[2], d: q[3], side: q[4] }; });      // the big ones in the middle: x, z, width, depth, side of the street (1: at the high end). Others: 9 x 9
function twW(p) { return p.w || 9; }
function twD(p) { return p.d || 9; }
function twAt(p, x, z) { return x >= p.x && x < p.x + twW(p) && z >= p.z && z < p.z + twD(p); }      // x, z from the middle of the town
function twOld() {                                           // a town with the 20 small plots of before: their owners get the price back, goods of their shops go into their box. ecoLandBack takes the shops away
  var L = TW_PLOTS, n = 1, O = [];
  [[-12, 1, "1245"], [4, -1, "012456"], [14, 1, "012456"], [30, -1, "1245"]].forEach(function (r) { r[2].split("").forEach(function (k) { O.push({ n: n++, x: -34 + k * 10, z: r[0], side: r[1] }); }); });
  vmLoad(); TW_PLOTS = O;
  try { O.forEach(function (p) {
    var o = TW_OWN[p.n], q; if (!o) return;
    ecoLandBack(p); q = p.x === -14 || p.x === 6 ? 5000 : 3000; ecoBoxAdd(o[0], q); q = snsOnline(o[0]);
    if (q) twSay(q, "The middle of the town has big plots now. Your old plot was taken back: the full price is in your box (/box).", "町の中心が大きな区画に変わりました。前の土地の代金は全額、受取ボックスにあります (/box)。", "#80ff90");
  }); } finally { TW_PLOTS = L; }
  TW.b = TW.k = 1; twSave();
}
// Built by somebody: such a place is left alone
var TW_MADE = /plank|brick|glass|concrete|wool|chalk|chest|door|workbench|furnace|\bbed\b|bookshelf|slab|neon|lamp|lantern|torch|fence|ladder|carpet|ceramic|board|sign|protector|smooth|barrier|iron block|block of|code/i;
var TW_SOFT = /^(air|grass|)$|leaves|log|flower|tall|mushroom|cactus|bush|sapling|vine|dandelion|poppy|rose|tulip|fern|melon|pumpkin|wheat|daisy|bluebell|forget-me|allium|bluet|lily|berries|root/i;

var TW_READ = 0, TW_SINCE = 0;
function twLoad() {
  if (TW_OWN && (TW || Date.now() - TW_READ < 1000)) return;
  TW_READ = Date.now();                                      // no town: read again every second, the saved data may come late after the code was replaced
  TW = dbGetJSON(null, "town", null); TW_OWN = dbGetJSON(null, "town_own", null) || {};
  if (TW && twDone()) { twSpot(); ecoSouth(); ecoHomes(); }
}
// Who owns what. The saved list may come late after the code was replaced, or be gone: it is read again, and each owner keeps a copy ("my_land") that brings the land back.
// OWN_ID: number of this list, saved with it. A copy with another number: this is another list, the land of the copy is put into it. The copy: { id, L: land, x: { sold: 1 } }
var OWN_OK = false, OWN_ID = 0, OWN_T0 = 0, OWN_AT = 0, OWN_KEPT = {}, OWN_READ = false;
function ownRead(now) {                                      // true = the list is complete, or there is none
  var L = dbGetJSON(null, "town_own", null);
  if (!onlineIds().length) return false;                     // an empty world: it may not know its saved data yet. Never decide that there is nothing, never write
  OWN_T0 = OWN_T0 || now;
  if (L) { ownTake(L); OWN_ID = dbRaw(null, "own_id") || OWN_ID; if (!OWN_ID) dbSetP(null, "own_id", OWN_ID = now); OWN_OK = OWN_READ = true; OWN_V = OWN_V0 = Number(dbRaw(null, "own_v")) || 0; }
  else if (now - OWN_T0 > 20000) OWN_OK = true;              // goes on with an empty list, and still looks for the saved one (ownTick) until something is written
  if (OWN_OK && !OWN_ID) OWN_ID = now;
  return OWN_OK;
}
function ownTake(L) { for (var k in L) { if (TW_OWN[k] && TW_OWN[k][0] && TW_OWN[k][0] !== L[k][0]) ecoBoxAdd(TW_OWN[k][0], twPrice(twLand(k) || { n: +k })); TW_OWN[k] = L[k]; } }
// The third place: a chest in the ground under the middle of the town. Blocks stay in every world, also when the saved values are lost or could not be written.
// Its slots hold one text: number of the change | OWN_ID | the list. OWN_V: number of the change, saved as "own_v" only when the list is really there
var OWN_V = 0, OWN_V0 = 0, OWN_SEEN = false, OWN_NEW = false, OWN_LEN = 240, OWN_STATE = "-", OWN_LOOK = 0;
function ownText() {                                         // -> { v, id, L } | null
  var s = "", n = 0, q, i, L = apiTry("getStandardChestItems", [TW.x, TW.y - 4, TW.z]) || [];
  for (i = 0; i < L.length; i++) { q = L[i] && L[i].attributes && L[i].attributes.customDescription; if (typeof q === "string") s += q.slice(1, -1); }      // between two brackets: nothing is cut off at the ends
  q = s.split("|", 2); n = q[0].length + (q[1] || "").length + 2;
  try { return { v: Number(q[0]), id: Number(q[1]), L: JSON.parse(s.slice(n)) }; } catch (e) { return null; }
}
function ownWrite() {
  var s = OWN_V + "|" + OWN_ID + "|" + JSON.stringify(TW_OWN), p = [TW.x, TW.y - 4, TW.z], i, a, q;
  if (blockAt(p[0], p[1], p[2]).split("|")[0] !== "Chest") api.setBlock(p[0], p[1], p[2], "Chest");
  for (; OWN_LEN > 50; OWN_LEN >>= 1) {                      // does the game take texts so long? Else shorter ones
    if (s.length > OWN_LEN * 36) break;
    for (i = 0; i < 36; i++) { a = s.slice(i * OWN_LEN, (i + 1) * OWN_LEN); if (a) api.setStandardChestItemSlot(p, i, "Dirt", 1, null, { customDescription: "[" + a + "]" }); else api.setStandardChestItemSlot(p, i, "Air", 1, null, {}); }
    q = ownText(); if (q && q.v === OWN_V && JSON.stringify(q.L) === JSON.stringify(TW_OWN)) return "ok";
  }
  OWN_LEN = 240; return s.length > OWN_LEN * 36 ? "full" : "refused";
}
function ownChest(now) {
  var k, q;
  if (!twDone() || now < OWN_LOOK) return;
  if (typeof api.getStandardChestItems !== "function" || typeof api.setStandardChestItemSlot !== "function") {      // a game without it: only the number of the change
    if (OWN_NEW && dbFind(null, "town_own") < 0) { OWN_NEW = false; if (dbGetP(null, "town_own") === JSON.stringify(TW_OWN)) dbSetP(null, "own_v", ++OWN_V); }
    return;
  }
  k = blockAt(TW.x, TW.y - 4, TW.z).split("|")[0];
  if (!k || /unloaded/i.test(k) || typeof api.isBlockInLoadedChunk === "function" && !apiTry("isBlockInLoadedChunk", TW.x, TW.y - 4, TW.z)) return;      // nobody near
  if (!OWN_SEEN) {
    OWN_SEEN = true; q = k === "Chest" ? ownText() : null;
    if (q && q.v > OWN_V0) { ownTake(q.L); OWN_ID = q.id || OWN_ID; dbSetP(null, "own_id", OWN_ID); OWN_V = Math.max(OWN_V, q.v); ecoOwnSave(); TW_PLOTS.forEach(function (p) { if (q.L[p.n]) twMark(p); }); }
  }
  if (k !== "Chest" && Object.keys(TW_OWN).length) OWN_NEW = true;
  if (!OWN_NEW || dbFind(null, "town_own") >= 0) return;     // still being written
  OWN_NEW = false; OWN_LOOK = now + 1000; OWN_V++;
  if (dbGetP(null, "town_own") === JSON.stringify(TW_OWN)) {      // read again: was it really written?
     dbSetP(null, "own_v", OWN_V); OWN_STATE = "db ok"; } else { OWN_STATE = "db refused"; OWN_LOOK = now + 30000; }
  OWN_STATE += ", chest " + (psafe(ownWrite, null) || "refused"); if (!/chest ok/.test(OWN_STATE)) OWN_LOOK = now + 30000;
}
var OWN_WAIT = {};
function ownKeep(pid) {                                      // land belongs to the player: the copy goes along when the world gets another place to save (new code, another lobby)
  var w = snsWho(pid), b = OWN_KEPT[pid], M = {}, n = 0, c = 0, k, s, o, p, q;
  OWN_WAIT[pid] = OWN_WAIT[pid] || Date.now(); if (!PD(pid).snsId && typeof api.getPlayerDbId === "function" && Date.now() - OWN_WAIT[pid] < 10000) return;      // the id may come late
  for (k in TW_OWN) if (w !== TW_OWN[k][0] && (TW_OWN[k][0] === pid || TW_OWN[k][0] === PD(pid).snsAlt)) ownSame(TW_OWN[k][0], w);      // bought before the game told who that is
  if (!b) {
    b = dbGetJSON(pid, "my_land", null);
    if (!b && !Object.keys(TW_OWN).some(function (k) { return TW_OWN[k][0] === w; })) return;      // nothing, or it comes late
    b = b || {}; b.x = b.x || {}; OWN_KEPT[pid] = b;
    for (k in b.L) if (b.L[k][0] !== w) { ownSame(b.L[k][0], w); b.L[k][0] = w; }      // the copy is in the own data of the player: it was the same one, with another id
    if (b.L && b.id === OWN_ID) {                            // the same list, but this copy is newer (b.v): the world could not save its own the last time
      if (b.v > OWN_V0) for (k in b.L) {
        o = TW_OWN[k]; if (o ? o[0] !== w : b.L[k][2] - ecoDays() < -6) continue;      // somebody else has it now, or it was taken for the tax
        s = b.L[k]; if (o) { s[5] = o[5]; s[2] = Math.max(s[2] || 0, o[2] || 0); }
        if (JSON.stringify(s) !== JSON.stringify(o)) { TW_OWN[k] = s; n++; if (twLand(k)) twMark(twLand(k)); }
      }
      if (n) ecoOwnSave(); else b.s = JSON.stringify([b.id, b.L, b.x]);
    } else if (b.L) {
      for (k in b.x) if (TW_OWN[k] && TW_OWN[k][0] === w && !b.L[k]) { p = twLand(k); if (p) ecoLandBack(p); else delete TW_OWN[k]; ecoOwnSave(); }      // sold somewhere else
      for (k in b.L) {
        o = b.L[k]; if (TW_OWN[k] && TW_OWN[k][0] === w) continue;
        p = twLand(k) || { n: +k }; q = p;
        if (TW_OWN[k] || p.wild && !twWildFree(p)) { q = TW_PLOTS.filter(function (h) { return !p.wild && !TW_OWN[h.n] && twPrice(h) === twPrice(p); })[0]; b.x[k] = 1; }      // somebody has it: one like it, else the price
        if (q) { TW_OWN[q.n] = [w, o[1], Math.max(o[2] || 0, ecoDays()), o[3] || 0, o[4] || 0, 0, o[6] || 0, o[7] || 0]; delete b.x[q.n]; n++; if (twLand(q.n)) twMark(q); } else { ecoBoxAdd(w, twPrice(p)); c += twPrice(p); }
      }
      if (n) { ecoOwnSave(); twSay(pid, "Your land is back: " + n, "土地の所有権を復元しました: " + n + "か所", "#80ff90"); }
      if (c) twSay(pid, "Somebody has your old land. The price is in your box (/box): " + pfmt(c), "前の土地は別の人のものになっていました。代金 " + pfmt(c) + "コインを受取ボックスに入れました (/box)。", "#ffd860");
    }
  }
  for (k in TW_OWN) if (TW_OWN[k][0] === w) M[k] = TW_OWN[k];
  s = JSON.stringify([OWN_ID, M, b.x]);
  if (s !== b.s) { b.s = s; dbSetP(pid, "my_land", JSON.stringify({ id: OWN_ID, L: M, x: b.x, v: OWN_V + 1 })); }      // v: number of the change with which the world has it too
}
function ownSame(was, w) {                                   // the id of a player is another one now: land and machines
  for (var k in TW_OWN) if (TW_OWN[k][0] === was) TW_OWN[k][0] = w;
  VMS.forEach(function (m) { if (m.o === was) { m.o = w; vmDirty(m); } }); ecoOwnSave();
}
function ownSold(pid, n, yes) { ownKeep(pid); var b = OWN_KEPT[pid]; if (b) { if (yes) b.x[n] = 1; else delete b.x[n]; } }
function ownEnd(all) { if (all) dbEnd(); OWN_AT = OWN_LOOK = 0; ownTick(Date.now()); if (all) dbEnd(); }
function ownTick(now) {
  if (now < OWN_AT || !TW_OWN) return;
  OWN_AT = now + 1000; if ((OWN_OK && OWN_READ || ownRead(now)) && twDone()) { ownChest(now); onlineIds().forEach(ownKeep); }
}
function twSave() { dbSetP(null, "town", JSON.stringify(TW)); }
function twDone() { return !!TW && TW.n < 0; }
function twSpot() { if (!MAP_SPOTS.some(function (s) { return s.id === "town"; })) MAP_SPOTS.push({ id: "town", name: "Town", jp: "町", pos: [TW.x, TW.y + 1, TW.z], color: "#ffd83a" }); }
function twIn(x, y, z) { return !!TW && Math.abs(x - TW.x) <= TW_X && z - TW.z >= TW_Z0 && z - TW.z <= TW_Z1 && y >= TW.y - 6 && y <= TW.y + 40; }
function twPlotAt(x, z) {                                    // a plot of the town, or a square outside that somebody owns
  for (var i = 0; twDone() && i < TW_PLOTS.length; i++) { if (twAt(TW_PLOTS[i], x - TW.x, z - TW.z)) return TW_PLOTS[i]; }
  i = twCell(x, z);
  return TW_OWN && TW_OWN[i] ? twLand(i) : null;
}
function twMine(pid, p) { return !!p && !!TW_OWN[p.n] && (TW_OWN[p.n][0] === snsWho(pid) || coBoss(pid, coLand(p))); }      // also the land of the own company (10_econ_land.js)
function twPrice(p) {
  if (!p.wild) return p.d > 9 ? TOWN.PRICE_BIG : p.n > 27 ? TOWN.PRICE_HOME : TOWN.PRICE;
  var c = TW ? [TW.x, TW.z] : TOWN.CENTER, f = Math.max(Math.abs(p.x + TOWN.WILD / 2 - c[0]), Math.abs(p.z + TOWN.WILD / 2 - c[1]));
  return TOWN.WILD_PRICE.filter(function (q) { return f <= q[0]; })[0][1];
}
function twPost(p) { return p.wild ? [p.x + 8, (TW_OWN[p.n] || [])[4] || (TW ? TW.y + 1 : 65), p.z + 8] : [TW.x + p.x + (twW(p) > 14 ? 8 : twW(p) >> 1), TW.y + 1, TW.z + p.z + (p.side > 0 ? twD(p) - 1 : 0)]; }
// Land outside the town: squares of the world, named "x,z". { n: name, x, z: first block, wild: true }
var TW_WILD = {};
function twCell(x, z) { return Math.floor(x / TOWN.WILD) + "," + Math.floor(z / TOWN.WILD); }
function twLand(n) {                                         // number of a plot, or name of a square -> the land, or null
  if (!/,/.test(String(n))) return TW_PLOTS.filter(function (p) { return p.n === Number(n); })[0] || null;
  if (!TW_WILD[n]) { var q = String(n).split(",").map(Number); if (q.length !== 2 || !isFinite(q[0]) || !isFinite(q[1])) return null; TW_WILD[n] = { n: String(n), x: q[0] * TOWN.WILD, z: q[1] * TOWN.WILD, wild: true }; }
  return TW_WILD[n];
}
function twLands() { return TW_PLOTS.concat(Object.keys(TW_OWN || {}).filter(function (k) { return /,/.test(k); }).map(twLand)); }      // all plots, and all squares that have an owner
function twWildFree(p) {                                     // can this square be sold? Not where the town is, or may be built
  var a = p.x, b = a + TOWN.WILD - 1, c = p.z, d = c + TOWN.WILD - 1, m;
  if (TW) { m = TG.X + TG.S; return b < TW.x - m || a > TW.x + m || d < TW.z + TG.Z0 - TG.S || c > TW.z + TG.Z1 + TG.S; }
  m = TOWN.CENTER; return b < m[0] - 160 || a > m[0] + 160 || d < m[1] - 160 || c > m[1] + 160;
}
function twName(pid, p) { return p.wild ? tl(pid, "Land " + p.n, "土地 " + p.n) : tl(pid, "Plot " + p.n, "土地" + p.n + "番"); }
var TW_MAX = 360;                                            // so many blocks the game takes in one box (seen in the game 2026-12-27). It says so when it is less
function twSet(x, y, z, x2, y2, z2, name) {
  var a = x2 - x, b = y2 - y, c = z2 - z, m, r;
  if ((a + 1) * (b + 1) * (c + 1) > TW_MAX) {                // too many: two halves
    if (a >= b && a >= c) { m = x + (a >> 1); return twSet(x, y, z, m, y2, z2, name) && twSet(m + 1, y, z, x2, y2, z2, name); }
    if (c >= b) { m = z + (c >> 1); return twSet(x, y, z, x2, y2, m, name) && twSet(x, y, m + 1, x2, y2, z2, name); }
    m = y + (b >> 1); return twSet(x, y, z, x2, m, z2, name) && twSet(x, m + 1, z, x2, y2, z2, name);
  }
  r = psafe(function () {
    try { api.setBlockRect([x, y, z], [x2, y2, z2], name); } catch (e) {
      m = /(\d+) is the max/.exec(String(e && e.message || e)); if (m && +m[1] > 0 && +m[1] < TW_MAX) { TW_MAX = +m[1]; return 2; }
      if (!/\|meta\|/.test(name)) throw e; api.setBlockRect([x, y, z], [x2, y2, z2], name.split("|")[0]);      // the game does not know this turn of the block
    }
    return true;
  }, false);
  return r === 2 ? twSet(x, y, z, x2, y2, z2, name) : r;
}
// The game did not take a box: true = the same once more in the next tick, after 5 times it goes on without it
var TW_FAIL = 0;
function twAgain(what) { if (++TW_FAIL < 5) return true; TW_FAIL = 0; PHONE_ERRORS.push(what); return false; }
// Edge and post of a plot: white and yellow = for sale, green = sold
function twMark(p) {
  if (p.wild) return;
  var x = TW.x + p.x, y = TW.y, z = TW.z + p.z, o = TW_OWN[p.n], b = o ? "Lime Concrete" : "White Concrete", q = twPost(p), w = x + twW(p) - 1, d = z + twD(p) - 1;
  twSet(x, y, z, w, y, z, b); twSet(x, y, d, w, y, d, b); twSet(x, y, z, x, y, d, b); twSet(w, y, z, w, y, d, b);
  if (o) { if (/Yellow/.test(blockAt(q[0], q[1], q[2]))) twSet(q[0], q[1], q[2], q[0], q[1] + 1, q[2], "Air"); }
  else if (/^(Air|)$/.test(blockAt(q[0], q[1], q[2]))) twSet(q[0], q[1], q[2], q[0], q[1] + 1, q[2], "Yellow Concrete");
}
function twSay(pid, en, jp, color) { pmsg(pid, "[" + tl(pid, "TOWN", "町") + "] " + tl(pid, en, jp), color || "#ffd860"); }

// ---- Buying land ---------------------------------------------------------------------------------------
function twMost(wild, pid) { return (wild ? TOWN.WILD_MOST : TOWN.MOST + (pid && coOf(pid) ? ECO.PERK_LAND : 0)) + (ecoLevel() > 3 ? 1 : 0); }
function twOwned(pid) { return twLands().filter(function (p) { return twMine(pid, p); }); }      // plots first
function twCount(pid, wild) { var w = snsWho(pid); return twLands().filter(function (q) { return !q.wild === !wild && (TW_OWN[q.n] || [])[0] === w; }).length; }      // without the land of the company
function twBuy(pid, p, co) {                                 // co: a company buys it, with its own Coins
  var d = PD(pid), c = twPrice(p);
  if (!OWN_OK && !ownRead(Date.now())) { twSay(pid, "The owners are being loaded. One moment.", "持ち主の記録を読み込んでいます。少し待ってください。"); return false; }
  if (TW_OWN[p.n]) { twSay(pid, "This plot is sold.", "この土地は売却済みです。", "#ff8080"); return false; }
  if (twDone() && twSmall(pid) && twSale(pid).indexOf(p) < 0 && !(p.wild && twSale(pid).length && twSale(pid)[0].n < 21)) { twSay(pid, "Your first land is one of the small plots in the south. Follow the arrow. You can buy other land after that.", "最初の土地は、町の南側の小さな区画から選びます。矢印の方へ進んでください。ほかの土地はそのあとで買えます。", "#ffd860"); return false; }
  if (p.wild && !twWildFree(p)) { twSay(pid, "This belongs to the town.", "ここは町の土地なので買えません。", "#ff8080"); return false; }
  if (co && coLandFull(pid, co)) return false;
  if (!co && twCount(pid, p.wild) >= twMost(p.wild, pid)) { twSay(pid, "At most " + twMost(p.wild, pid) + (p.wild ? " squares outside" : " plots in the town") + " for each player.", (p.wild ? "町の外の土地は1人 " : "町の土地は1人 ") + twMost(p.wild, pid) + " つまでです。", "#ff8080"); return false; }
  if (p.wild && twLands().length - TW_PLOTS.length >= TOWN.WILD_ALL) { twSay(pid, "All land outside is sold.", "町の外の土地は売り切れました。", "#ff8080"); return false; }
  if ((co ? co.m : d.coins) < c) { twSay(pid, "Not enough Coins: " + pfmt(co ? co.m : d.coins) + " / " + pfmt(c), "コインが足りません: " + pfmt(co ? co.m : d.coins) + " / " + pfmt(c), "#ff8080"); return false; }
  if (co) { co.m -= c; co.b[1] += c; coSave(co); } else { d.coins = d.coins - c; statAdd(pid, "spent", c); }
  TW_OWN[p.n] = [co ? "@" + co.id : snsWho(pid), co ? co.n : pname(pid), ecoDays() + ECO.TAX_FREE]; if (p.wild) { c = camPos(pid); TW_OWN[p.n].push(0, c ? Math.floor(c[1]) + 1 : 65); twBorder(pid, p); }
  if (!co) ownSold(pid, p.n); ownKeep(pid); ecoOwnSave(); twMark(p); pSound(pid, "big");
  twSay(pid, twName(pid, p) + " is yours. You can build here and open your shop: vending machines and more from BLOZON.", twName(pid, p) + "を購入しました。ここに建築でき、通販で買った自販機なども置けます。", "#80ff90");
  return true;
}
function twSell(pid, p) {
  var back = Math.floor(twPrice(p) * TOWN.BACK);
  if (!twMine(pid, p)) return false;
  if ((rentOf(p) || {}).w) return ecoNo(pid, "Somebody rents it right now.", "今は借り手がいるため売れません。");
  if (VMS.some(function (m) { return (twPlotAt(m.x, m.z) || {}).n === p.n; })) { twSay(pid, "Remove your machines and shop things first.", "先に自販機などのお店の品を撤去してください。", "#ff8080"); return false; }
  var co = coLand(p); if (!co) ownSold(pid, p.n, true); delete TW_OWN[p.n]; ownKeep(pid); ecoOwnSave(); if (co) { co.m += back; co.b[0] += back; coSave(co); } else PD(pid).coins = PD(pid).coins + back; twMark(p);
  twSay(pid, twName(pid, p) + " sold: +" + pfmt(back) + " Coins", twName(pid, p) + "を売却しました: +" + pfmt(back) + "コイン", "#80ff90");
  return true;
}
// What this player can buy in the town. The first land of the tutorial: one of the small plots in the south (21 and up), as long as there is one
function twSmall(pid) { var q = ecoGoal(pid); return !!q && q[0] === "land" && !!ecoG(pid).a; }
function twSale(pid) {
  var L = TW_PLOTS.filter(function (p) { return !TW_OWN[p.n]; }), m = TW && TW.m || {}, S;
  if (!twSmall(pid)) return L;
  S = L.filter(function (p) { return p.n > 20; });
  return S.length || TOWN.FLAT && !(m.home1 && m.home2) ? S : L;      // none yet: they are still being built
}
// The plot under the feet, or the nearest one that is for sale. -> [plot, distance]
function twNear(pid) {
  var q = camPos(pid), best = null, far = 1e9, L;
  if (!q || !twDone()) return null;
  L = twSale(pid);
  var p = twPlotAt(Math.floor(q[0]), Math.floor(q[2]));
  if (p && !p.wild && (TW_OWN[p.n] || L.indexOf(p) >= 0)) return [p, 0];
  L.forEach(function (c) { var f = Math.abs(TW.x + c.x + twW(c) / 2 - q[0]) + Math.abs(TW.z + c.z + twD(c) / 2 - q[2]); if (f < far) { far = f; best = c; } });
  return best && [best, Math.round(far)];
}
// Why may this player not change this block? null: it is allowed. "town": it belongs to the town, "other": to somebody else, "free": nobody has bought it
function twBuilder(pid, p) { var o = p && TW_OWN[p.n], c, r = rentOf(p); return r && r.w ? r.w === snsWho(pid) : !!o && (twMine(pid, p) || (!!o[3] || !!coLand(p)) && !!(c = coOf(pid)) && c === coOfWho(o[0])); }      // the owner, and the company if the owner wants it
// The saved data of the town is gone (a new lobby, or lost): it is found again by its blocks (ecAdopt), at the usual places and where the players know it from ("town_at").
// Until it is clear that there is none, nothing can be broken there
var TW_KNOW = {}, TW_ROUND = 0;                              // pid -> [x, y, z, how often it was not there]
function twHint(pid) { if (!TW_KNOW[pid]) { var q = dbGetJSON(pid, "town_at", null); TW_KNOW[pid] = q && q.length > 2 ? [q[0], q[1], q[2], 0] : [0, 0, 0, 9]; } return TW_KNOW[pid]; }
function twWait(pid, x, z) {
  var q = twHint(pid), c = TOWN.CENTER;
  return q[3] < 5 && Math.abs(x - q[0]) < 90 && Math.abs(z - q[2]) < 90 || !TW_BAD[0] && Math.abs(x - c[0]) < 90 && Math.abs(z - c[1]) < 90;
}
function twAgainAt(ids, L) {                                 // one try. true = found
  var p, q, i, k, at = function (x, y, z) { return ids.some(function (w) { w = camPos(w); return w && Math.abs(w[0] - x) < 100 && Math.abs(w[2] - z - 13) < 90; }) && twLoaded(x, z, y); };
  for (i = 0; i < ids.length; i++) if ((q = twHint(ids[i]))[3] < 5 && at(q[0], q[1], q[2])) { if (ecAdopt(q[0], q[2], q[1])) return true; q[3]++; return false; }
  for (i = 0; i < L.length; i++) { k = TW_ROUND++ % L.length; p = camPos(ids[0]); if (TW_BAD[k] && at(L[k][0], Math.floor(p[1]), L[k][1])) return ecAdopt(L[k][0], L[k][1], Math.floor(p[1])); }
  return false;
}
function twStop(pid, x, y, z, put) {                         // put: name of the block that is put there, "" = taken away
  var p;
  if (!TOWN.ON || TOWN.BUILDERS.indexOf(pname(pid)) >= 0) return null;
  twLoad();
  if (!TW && twWait(pid, x, z)) return "wait";
  p = twPlotAt(x, z);
  if ((twDone() || p && p.wild) && twBuilder(pid, p)) return null;           // own land: at every height
  if (twIn(x, y, z) || p && !p.wild && y >= TW.y - 6 && y <= TW.y + 40) { if (!twDone()) return "town"; return p && TW_OWN[p.n] ? "other" : "town"; }
  if (p && p.wild) return "other";
  if (tgIn(x, y, z)) return "town";
  return put && TOWN.LAND_ONLY && TOWN.WILD_OK.indexOf(put.split("|")[0]) < 0 ? "free" : null;
}
function twView(pid) { var p = camPos(pid); return !p || twIn(p[0], p[1], p[2]) || tgIn(p[0], p[1], p[2]) ? "land" : "wild"; }      // the page of the shop app that fits to the place
var TW_WARN = {};
function twWhy(pid, x, z, why) {                          // says it, not for every click
  var now = Date.now(), p = twPlotAt(x, z), q = p || twLand(twCell(x, z)), k = why + (p ? p.n : "");
  if (TW_WARN[pid] && TW_WARN[pid][0] === k && now - TW_WARN[pid][1] < 6000) return;
  TW_WARN[pid] = [k, now];
  if (why === "other" && twMine(pid, p)) twSay(pid, "You have let this land: only the tenant builds here.", "この土地は貸し出し中です。建築できるのは借りている人だけです。", "#ff8080");
  else if (why === "other") twSay(pid, "This land belongs to " + TW_OWN[p.n][1] + ".", "ここは " + TW_OWN[p.n][1] + (coLand(p) ? " (会社) " : " さん") + "の土地です。", "#ff8080");
  else if (why === "wait") twSay(pid, "The town is being loaded. One moment.", "町を読み込んでいます。少し待ってください。", "#ffd860");
  else if (why === "town") twSay(pid, p ? "This plot is for sale. Buy it to build here: press the yellow post." : "This belongs to the town. Buy a plot (yellow post) to build.", p ? "この区画は売り出し中です。黄色い柱を押して買うと建築できます。" : "ここは町のものなので変えられません。黄色い柱の区画を買うと建築できます。", "#ff8080");
  else if (twWildFree(q)) { twSay(pid, "Nobody has bought this land. Buy it to build here: /land (16 x 16 blocks, " + pfmt(twPrice(q)) + " Coins). Digging is free.", "まだ買っていない土地には建てられません。/land で買えます (16 x 16 ブロック、" + pfmt(twPrice(q)) + "コイン)。掘るのは自由です。", "#ff8080"); twBorder(pid, q); }
  else twSay(pid, "You can only build on land that you have bought.", "自分で買った土地にだけ建築できます。", "#ff8080");
}
// ---- Fights and mobs. In the town nobody can hit another player, and no mob appears. The user of a piece of land can allow fights there: TW_OWN[n][6]
// Land outside is safe too as long as its owner has not allowed them; where nobody owns the land it is as in every world. Both players must stand where it is allowed
var PVP_IN = {}, PVP_SAY = {}, PVP_AT = 0;
function pvpTown(x, z) { return !!TW && (twIn(x, TW.y, z) || tgIn(x, TW.y, z)); }      // at every height
function pvpAt(pid) {                                      // [allowed?, land of somebody]
  var q = camPos(pid), x, z, p, o; twLoad();
  if (!TOWN.ON || !q) return [true, null];
  x = Math.floor(q[0]); z = Math.floor(q[2]); p = twPlotAt(x, z); o = p && TW_OWN[p.n];
  return [o ? !!o[6] : !pvpTown(x, z), o ? p : null];
}
function pvpHit(a, b, db) {                                // "preventDamage" or nothing. a is b when the one who did it has left (db: who that was), or did it alone
  var now = Date.now();
  if (a === b && (!db || String(db) === snsWho(b)) || pvpAt(b)[0] && (a === b || pvpAt(a)[0])) return;
  if (a !== b && now - (PVP_SAY[a] || 0) > 5000) { PVP_SAY[a] = now; twSay(a, "No PvP here.", "ここではPvPはできません。", "#ff8080"); }
  return "preventDamage";
}
function pvpMob(x, z) { twLoad(); if (TOWN.ON && !CAM_MOB && pvpTown(Math.floor(x), Math.floor(z))) return "preventSpawn"; }
function pvpSet(pid, p) {                                  // on or off: who uses the land
  if (!twUse(pid, p)) { twSay(pid, "Only on your own land.", "PvPの設定は自分の土地でだけできます。", "#ff8080"); return; }
  var o = TW_OWN[p.n], i; for (i = 3; i < 6; i++) if (o[i] === undefined) o[i] = i < 5 ? 0 : null;
  o[6] = o[6] ? 0 : 1; ecoOwnSave();
  twSay(pid, twName(pid, p) + ": PvP " + (o[6] ? "ON" : "OFF"), twName(pid, p) + "のPvP: " + (o[6] ? "オン" : "オフ"), o[6] ? "#ff9060" : "#80ff90");
}
function pvpTick(now) {                                    // says it when somebody comes to land with fights, or it is switched while they are there
  if (now - PVP_AT < 500) return;
  PVP_AT = now;
  onlineIds().forEach(function (pid) {
    var a = pvpAt(pid), n = a[0] && a[1] ? a[1].n : 0;
    if (n && n !== PVP_IN[pid]) twSay(pid, "Careful: PvP is ON on this land.", "注意: この土地ではPvPができます。", "#ff9060");
    else if (!n && PVP_IN[pid] && !a[0]) twSay(pid, "Safe again: no PvP here.", "ここからはPvPができない安全な場所です。", "#80ff90");
    PVP_IN[pid] = n;
  });
}
// Shows where a square ends: 4 lines and 4 posts for some seconds
var TW_LINES = [];
function twBorder(pid, p) {
  var q = camPos(pid), w = TOWN.WILD, o = TW_OWN[p.n], c = !o ? "#ffd83a" : o[0] === snsWho(pid) ? "#40e060" : "#ff5040", L = [], y, add = function (x, z, a, h, b) { var id = vmMesh("Box", { width: a, height: h, depth: b, diffuseColor: pColor(c), emissiveColor: pColor(c), hideDist: 60 }, [x, y, z], y); if (id !== null) { L.push(id); vmAll(id, "canAttack", false); } };
  if (!q || !p.wild || TW_LINES.some(function (l) { return l.n === p.n; })) return;
  if (TW_LINES.length > 1) twBorderEnd(0);
  y = Math.floor(q[1]) + 0.1;
  [[0, 0], [w, 0], [0, w], [w, w]].forEach(function (e) { add(p.x + e[0], p.z + e[1], 0.2, 5, 0.2); });
  if (!PHONE_CROWD) { y += 0.9; [0, w].forEach(function (e) { add(p.x + w / 2, p.z + e, w, 0.1, 0.1); add(p.x + e, p.z + w / 2, 0.1, 0.1, w); }); }
  TW_LINES.push({ n: p.n, at: Date.now(), L: L });
}
function twBorderEnd(i) { TW_LINES.splice(i, 1).forEach(function (l) { l.L.forEach(vmDrop); }); }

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
      if (TW_MADE.test(b) && !(J.own && Math.abs(dx) > 34)) { J.bad = 1; return false; }      // own: the roads of the town at the sides (south district)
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
    if (TW_MADE.test(b) && !(J.own && Math.abs(q[0] + v % w - J.x) > 34)) { J.bad = 1; return false; }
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
  return L;
}

// ---- The ground around the town ------------------------------------------------------------------------------
// Tile by tile (9 x 9): every column is looked at, then it is cut or filled. Flat up to TG.X / Z0 / Z1, then a slope that gets steeper toward the land.
// A tile with something that somebody has built is left alone (and is not protected). TW.g has a letter for each tile: 0 = to do, 1 = done, 2 = left alone
var TG = { X: 58, Z0: -28, Z1: 112, S: 14, T: 9, UP: 44, DOWN: 40, FILL: 24, CALLS: 70 }, TG_NX = Math.ceil((2 * (TG.X + TG.S) + 1) / TG.T), TG_NZ = Math.ceil((TG.Z1 - TG.Z0 + 2 * TG.S + 1) / TG.T), TG_JOB = null, TG_AT = 0, TG_L = null;
var TG_TOP = /^(Sand|Red Sand|Snow|Gravel|Grass Block|\w+ Grass Block)$/;
function tgOut(x, z) { var a = Math.max(0, Math.abs(x) - TG.X), b = Math.max(0, TG.Z0 - z, z - TG.Z1); return Math.sqrt(a * a + b * b); }      // how far outside the flat part
function tgMost(e) { return e <= 0 ? 0 : Math.max(1, Math.round(e * 0.5 + e * e / 10)); }      // so much higher or lower than the town it may be there
function tgCore(x, z) { return Math.abs(x) <= TW_X && z >= TW_Z0 && z <= TW_Z1; }
function tgTile(x, z) { var a = Math.floor((x + TG.X + TG.S) / TG.T), b = Math.floor((z - TG.Z0 + TG.S) / TG.T); return a < 0 || b < 0 || a >= TG_NX || b >= TG_NZ || tgOut(x, z) > TG.S ? -1 : b * TG_NX + a; }
function tgIn(x, y, z) { var i; return !!TW && !!TW.g && y >= TW.y - 12 && y <= TW.y + 40 && (i = tgTile(x - TW.x, z - TW.z)) >= 0 && TW.g.charAt(i) !== "2"; }
function tgFree(x1, z1, x2, z2) {                            // the state of all tiles there: "1" = all flat, "2" = one is left alone, "0" = not ready
  var x, z, r = "1", i, s;
  for (x = x1; ; x = Math.min(x2, x + TG.T)) { for (z = z1; ; z = Math.min(z2, z + TG.T)) { i = tgTile(x, z); s = tgCore(x, z) ? "1" : i < 0 ? "2" : (TW.g || "").charAt(i) || "0"; if (s === "2") return "2"; if (s === "0") r = "0"; if (z >= z2) break; } if (x >= x2) break; }
  return r;
}
function tgColumn(x, z) {                                    // [ground, top, block of the ground, height of the water] | null: somebody has built here | false: not loaded
  var y = TW.y + TG.UP, k, b, top = null, wet = null;
  for (k = 0; k < 4 && !/^(Air|)$/.test(blockAt(x, y, z).split("|")[0]); k++) y += 14;
  for (; y > TW.y - TG.DOWN; y--) {
    b = blockAt(x, y, z).split("|")[0]; TG_JOB.look++;
    if (/^unloaded$/i.test(b)) return false;
    if (TW_MADE.test(b)) return null;
    if (/water|lava/i.test(b)) { if (wet === null) wet = y; if (top === null) top = y; continue; }
    if (top === null && !/^(Air|)$/.test(b)) top = y;
    if (!TW_SOFT.test(b)) break;
  }
  return [y, top === null ? y : top, b, wet];
}
function tgWant(x, z, c) {                                   // what has to be set in a column: [from, to, block ...], x and z from the middle of the town
  var e = tgOut(x, z), m = tgMost(e), to = Math.max(TW.y - m, Math.min(TW.y + m, c[0])), wet = c[3] !== null && c[3] > to && e > 0, top = !e ? "Grass Block" : wet ? "Sand" : TG_TOP.test(c[2]) ? c[2] : "Grass Block", L = [], low = Math.max(c[0], to - TG.FILL);
  if (to === c[0] && (e || c[1] <= to && c[2] === top)) return L;                            // stays as it is
  if (!wet && c[1] > to) L.push(to + 1, c[1], "Air");
  if (to > c[0] || !e) { if (to - 1 > low) L.push(low + 1, to - 1, "Dirt"); }
  L.push(to, to, top);
  return L;
}
function tgTick(now) {                                       // true: still at work, the buildings wait
  var n = 0, i, k, x, z, q, J, s, L, r, ids;
  if (!TOWN.FLAT) return false;
  if (!TW.g || TW.g.length !== TG_NX * TG_NZ) {      // a town from before the homes in the south: only from its old southern edge on it is looked at again
    s = TW.g && TW.g.length === TG_NX * 14 ? TW.g.slice(0, TG_NX * 11) : ""; while (s.length < TG_NX * TG_NZ) s += "0"; TW.g = s; TG_L = null; twSave();
  }
  if (!TG_JOB) {
    if (TW.g.indexOf("0") < 0 || now < TG_AT) return false;
    if (!TG_L) { TG_L = []; for (i = 0; i < TW.g.length; i++) { x = -TG.X - TG.S + (i % TG_NX) * TG.T; z = TG.Z0 - TG.S + Math.floor(i / TG_NX) * TG.T; TG_L.push([i, x, z, Math.max(Math.abs(x + 4), Math.abs(z + 4 - 19))]); } TG_L.sort(function (a, b) { return a[3] - b[3]; }); }
    for (i = 0; i < TG_L.length && !TG_JOB; i++) {
      q = TG_L[i]; if (TW.g.charAt(q[0]) !== "0") continue;
      if (apiTry("isBlockInLoadedChunk", TW.x + q[1], TW.y, TW.z + q[2]) === false || apiTry("isBlockInLoadedChunk", TW.x + q[1] + 8, TW.y, TW.z + q[2] + 8) === false) continue;
      TG_JOB = { i: q[0], x: q[1], z: q[2], k: 0, C: [], L: null, look: 0 };
    }
    if (!TG_JOB) { TG_AT = now + 4000; return false; }       // nobody is near the rest: later
  }
  J = TG_JOB; J.look = 0;
  if (!J.k && [0, 1, 2, 3].some(function (c) { var p = twPlotAt(TW.x + J.x + c % 2 * 8, TW.z + J.z + (c >> 1) * 8); return p && p.wild; })) { tgEnd(J, "2"); return true; }      // land outside that somebody has bought
  while (!J.L && J.look < TOWN.LOOK_ALL && !camNearLimit()) {      // look at all 81 columns
    if (J.k === 81) { J.L = []; break; }
    x = J.x + J.k % 9; z = J.z + Math.floor(J.k / 9); J.k++;
    if (tgCore(x, z) || tgOut(x, z) > TG.S) { J.C.push(null); continue; }
    q = tgColumn(TW.x + x, TW.z + z);
    if (q === false) { TG_JOB = null; TG_AT = now + 3000; return true; }
    if (q === null) { tgEnd(J, "2"); return true; }
    J.C.push(tgWant(x, z, q));
  }
  if (!J.L) return true;
  if (J.k === 81) {                                          // the same in a row: one box
    J.k = 82;
    for (i = 0; i < 81; i = k) { s = J.C[i] && J.C[i].join(); for (k = i + 1; k % 9 && s && J.C[k] && J.C[k].join() === s; k++); for (q = J.C[i], r = 0; q && r < q.length; r += 3) for (n = q[r]; n <= q[r + 1]; n += 60) J.L.push([J.x + i % 9, n, J.z + Math.floor(i / 9), J.x + (k - 1) % 9, Math.min(q[r + 1], n + 59), q[r + 2]]); }
    onlineIds().forEach(function (p) {                       // nobody is buried or falls
      var a = camPos(p), c = a && [Math.floor(a[0]) - TW.x - J.x, Math.floor(a[2]) - TW.z - J.z], d = c && c[0] >= 0 && c[0] < 9 && c[1] >= 0 && c[1] < 9 && J.C[c[1] * 9 + c[0]];
      if (d && d.length && Math.abs(a[1] - d[d.length - 3] - 1) > 0.6) apiTry("setPosition", p, a[0], d[d.length - 3] + 1.2, a[2]);
    });
  }
  for (n = i = 0; J.L.length && n < TOWN.PER_TICK && i < TG.CALLS && !camNearLimit(); i++) { L = J.L.shift(); n += (L[3] - L[0] + 1) * (L[4] - L[1] + 1); if (!twSet(TW.x + L[0], L[1], TW.z + L[2], TW.x + L[3], L[4], TW.z + L[2], L[5]) && twAgain("ground: " + L[5])) { J.L.unshift(L); break; } TW_FAIL = 0; }
  if (!J.L.length) tgEnd(J, "1");
  return true;
}
function tgEnd(J, s) { if (s === "2" && ecOurs(J.i)) s = "1"; TG_JOB = null; TW.g = TW.g.slice(0, J.i) + s + TW.g.slice(J.i + 1); if (J.i % 6 === 0 || TW.g.indexOf("0") < 0) twSave(); }

function twStart(J) {
  var T = {}, k;
  for (k in J.T) T[k] = [J.T[k][0] - J.level, J.T[k][1] - J.level];
  TW = { x: J.x, y: J.level, z: J.z, n: 0, t: T, r: EC_REV, b: 1 }; TW_OPS = twPlan(T); twSave();
  onlineIds().forEach(function (p) { twSay(p, "A town is being built near the lobby.", "ロビーの近くに町を作っています。"); });
}
function twBuildStep() {
  var n = 0, o, v;
  if (!TW_OPS) TW_OPS = twPlan(TW.t || {});
  while (TW.n < TW_OPS.length && !camNearLimit()) {
    o = TW_OPS[TW.n]; v = (o[3] - o[0] + 1) * (o[4] - o[1] + 1) * (o[5] - o[2] + 1);
    if (n && n + v > TOWN.PER_TICK) break;
    if (apiTry("isBlockInLoadedChunk", TW.x + o[0], TW.y, TW.z + o[2]) === false || apiTry("isBlockInLoadedChunk", TW.x + o[3], TW.y, TW.z + o[5]) === false) return;      // nobody is near: later
    if (!twSet(TW.x + o[0], TW.y + o[1], TW.z + o[2], TW.x + o[3], TW.y + o[4], TW.z + o[5], o[6]) && twAgain("town: " + o[6])) break;
    n += v; TW.n++; TW_FAIL = 0;
  }
  if (TW.n < TW_OPS.length) { if (TW.n % 20 === 0) twSave(); return; }
  TW.n = -1; TW.t = null; TW_OPS = null; twSave(); TW_PLOTS.forEach(twMark); twSpot();      // it goes on with the ground around it and the buildings: ecBuildTick
}
function twTick(now) {
  if (EC_TRY) { EC_TRY = false; TW = null; }
  for (var b = TW_LINES.length; b--;) if (now - TW_LINES[b].at > 12000) twBorderEnd(b);
  if (twDone() && now > TW_AT) { TW_AT = now + 5000; onlineIds().forEach(function (w) { var q = camPos(w), h = twHint(w); if (q && twIn(q[0], TW.y, q[2]) && (h[3] > 4 || h[0] !== TW.x || h[1] !== TW.y || h[2] !== TW.z)) { TW_KNOW[w] = [TW.x, TW.y, TW.z, 0]; dbSetP(w, "town_at", JSON.stringify([TW.x, TW.y, TW.z])); } }); }
  twLoad(); ownTick(now);
  if (!TOWN.ON || twDone() || typeof api.setBlockRect !== "function") return;
  twLoad();
  if (TW) { if (!twDone()) twBuildStep(); return; }
  var ids, i, p, L;
  if (TW_JOB) {
    if (!TW_JOB.L && twLookStep(TW_JOB) || !TW_JOB.bad && twSureStep(TW_JOB)) return;
    var J = TW_JOB; TW_JOB = null; TW_AT = now + 1500;
    if (!J.bad) { twStart(J); return; }
    if (J.who) { twSay(J.who, "Not here: " + ["", "somebody has built here", "too much water", "too steep", "not loaded yet"][J.bad], "ここには作れません: " + ["", "建物があります", "水が多すぎます", "高低差が大きすぎます", "まだ読み込まれていません"][J.bad], "#ff8080"); return; }
    if (J.bad !== 4) { TW_BAD[J.k] = J.bad; TW_BAD["t" + J.k] = now; }
    return;
  }
  TW_SINCE = TW_SINCE || now; if (now < TW_AT || now - TW_SINCE < 4000) return;      // not at once: is there really none?
  TW_AT = now + 3000; ids = onlineIds(); L = twPlaces();
  if (!ids.length || !(p = camPos(ids[0]))) return;
  if (twAgainAt(ids, L)) return;
  for (i = 0; i < L.length; i++) if (!TW_BAD[i] || now - TW_BAD["t" + i] > 60000) {            // in this order: the nearest to the lobby
    for (var k = 0; k < ids.length; k++) { p = camPos(ids[k]); if (p && Math.abs(p[0] - L[i][0]) < 100 && Math.abs(p[2] - L[i][1] - 13) < 90 && twLoaded(L[i][0], L[i][1], Math.floor(p[1]))) { if (ecAdopt(L[i][0], L[i][1], Math.floor(p[1]))) return; TW_JOB = twLook(L[i][0], L[i][1], Math.floor(p[1])); TW_JOB.k = i; return; } }
  }
  if (now - TW_SAY > 300000 && TW_SAY) { TW_SAY = now; ids.forEach(function (q) { twSay(q, "No free place for the town yet. Go to the lobby (" + TOWN.CENTER.join(", ") + "), or type /town here on open ground.", "町を作る場所がまだありません。ロビー (" + TOWN.CENTER.join(", ") + ") の近くに行くか、広い場所で /town here と入力してください。"); }); }
  if (!TW_SAY) TW_SAY = now - 270000;
}
var TW_BAD = {};
function twCommand(pid, arg) {
  var p = camPos(pid);
  twLoad();
  if (arg === "check") {                                     // what is wrong? For a screenshot
    arg = ["save " + OWN_V + " " + OWN_STATE + " lobby " + (api.getLobbyName && apiTry("getLobbyName")), "town " + (TW ? [TW.x, TW.y, TW.z, TW.n] : "none"), "saved " + String(dbRaw(null, "town")).slice(0, 40), "owners " + Object.keys(TW_OWN || {}).length + ", you " + (TW_OWN ? twOwned(pid).length : "?") + (snsWho(pid) && PD(pid).snsId ? "" : " (no id)"), "part " + dbLim(), "bad " + JSON.stringify(TW_BAD).slice(0, 60), "known " + twHint(pid), "errors " + PHONE_ERRORS.length + " " + PHONE_ERRORS.slice(-2).join(" / ").slice(0, 160)].join(" | "); twSay(pid, arg, arg); return;
  }
  if (TW) { twSay(pid, (twDone() ? "The town: " : "It is being built: ") + "x " + TW.x + ", y " + (TW.y + 1) + ", z " + TW.z, (twDone() ? "町の場所: " : "作っている途中です: ") + "x " + TW.x + ", y " + (TW.y + 1) + ", z " + TW.z); return; }
  if (arg === "here" && p) { TW_JOB = twLook(Math.floor(p[0]), Math.floor(p[2]) - 13, Math.floor(p[1])); TW_JOB.who = pid; twSay(pid, "Looking at the ground...", "地面を調べています..."); return; }
  twSay(pid, "There is no town yet. /town here builds it around you (natural ground only).", "町はまだありません。/town here で今いる場所の周り (自然の地面だけ) に作れます。");
}
