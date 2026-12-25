// ============================================================================
// 11_econ_build.js  -  Buildings of the economy in the town, what is right clicked there, signs, arrows
// ----------------------------------------------------------------------------
//   Trade House (north of the square): gold counter = CASH, blue counter = BLOZON      Town Hall (south): jobs, land tax, box, companies, town project
//   Square: blue guide board, request board      Gates at the ends of the streets
//   Town project (10_econ_life.js): farm shop, smithy and bank take the place of three empty houses, then the south district with a street and 7 plots
// Built in small steps like the town, also in worlds whose town stands already. Only blocks of the town are replaced; the south district is only built
// on natural ground where nobody has built. TW.e: stages done, TW.i: step in the stage, TW.d: 1 = south district is being built, 2 = done, 3 = no room for it
// x and z from the middle of the first street, y from the ground
// ============================================================================
var EC_STAGE = ["base", "farm", "smith", "bank", "south"], EC_OPS = null, EC_LOOK = null, EC_T = 0;
var EC_SOUTH = [41, 58];                                     // z of the south district
function ecShell(put, x, z, side, c, h) {                     // house of 9 x 9 with a wide door. c: { w: wall, p: corners, f: floor, r: roof, t: trim, k: counter }
  var f = side > 0 ? z + 7 : z + 1, i, e, k = side > 0 ? z + 3 : z + 5, b = side > 0 ? z + 2 : z + 6;
  put(x, 1, z, x + 8, 12, z + 8, "Air"); put(x, 0, z, x + 8, 0, z + 8, "Stone Bricks"); put(x + 2, 0, z + 2, x + 6, 0, z + 6, c.f); put(x + 3, 0, f, x + 5, 0, f, c.f);
  put(x + 1, 1, z + 1, x + 7, h, z + 7, c.w); put(x + 1, 1, z + 1, x + 7, 1, z + 7, "Stone Bricks"); put(x + 2, 1, z + 2, x + 6, h, z + 6, "Air");
  for (i = 0; i < 4; i++) { e = [x + (i % 2 ? 7 : 1), i > 1 ? z + 7 : z + 1]; put(e[0], 1, e[1], e[0], h, e[1], c.p); }
  put(x + 3, 1, f, x + 5, 3, f, "Air"); put(x + 2, 4, f, x + 6, 4, f, c.t);
  [x + 1, x + 7].forEach(function (w) { put(w, 2, z + 3, w, 3, z + 5, "Glass"); });
  put(x + 4, h, z + 4, x + 4, h, z + 4, "Glow Lamp"); put(x + 2, h, z + 2, x + 2, h, z + 2, "Glow Lamp"); put(x + 6, h, z + 6, x + 6, h, z + 6, "Glow Lamp");
  put(x + 3, 1, k, x + 5, 1, k, c.k);
  return { f: f, k: k, b: b };
}
function ecPlan(stage, T) {
  var L = [], x, z, q, k, i, put = function (a, b, c, d, e, f, n) { L.push([a, b, c, d, e, f, n]); }, both = function (a, b, c, d, e, f, n) { put(a, b, c, d, e, f, n); put(-d, b, c, -a, e, f, n); };      // both: mirrored too
  if (stage === "base") {
    // Trade House
    for (i = 1; i < 24; i += 8) put(-5, i, -13, 5, i + 7, -4, "Air");
    put(-5, 0, -13, 5, 0, -4, "Stone Bricks"); put(-4, 0, -12, 4, 0, -6, "Sandstone Bricks"); put(-1, 0, -11, 1, 0, -4, "Red Concrete");
    put(-5, 1, -13, 5, 6, -5, "White Concrete"); put(-5, 1, -13, 5, 1, -5, "Stone Bricks"); put(-4, 1, -12, 4, 6, -6, "Air");
    both(5, 1, -13, 5, 6, -13, "Block of Quartz"); both(5, 1, -5, 5, 6, -5, "Block of Quartz"); both(5, 3, -11, 5, 4, -10, "Glass"); both(5, 3, -8, 5, 4, -7, "Glass"); both(3, 2, -5, 4, 4, -5, "Glass");
    put(-1, 1, -5, 1, 3, -5, "Air"); put(-2, 4, -5, 2, 4, -5, "Block of Gold");
    both(5, 1, -4, 5, 5, -4, "Block of Quartz"); both(2, 1, -4, 2, 5, -4, "Block of Quartz"); put(-5, 6, -4, 5, 6, -4, "Block of Quartz");
    put(-5, 7, -13, 5, 7, -4, "White Concrete"); put(-3, 8, -5, 3, 8, -4, "White Concrete"); put(-1, 9, -5, 1, 9, -4, "Block of Gold");
    put(-3, 8, -12, 3, 8, -7, "Block of Quartz"); put(-2, 7, -11, 2, 8, -8, "Air"); put(-2, 9, -11, 2, 9, -8, "Glass"); put(-1, 10, -10, 1, 10, -9, "Block of Gold");
    both(3, 6, -11, 3, 6, -11, "Glow Lamp"); both(3, 6, -7, 3, 6, -7, "Glow Lamp"); put(0, 8, -9, 0, 8, -9, "Glow Lamp");
    put(-4, 1, -10, -2, 1, -10, "Block of Gold"); put(2, 1, -10, 4, 1, -10, "Blue Concrete");
    put(-4, 1, -12, -4, 2, -12, "Block of Diamond"); put(-3, 1, -12, -3, 2, -12, "Block of Gold"); put(-2, 1, -12, -2, 2, -12, "Block of Iron");
    put(2, 1, -12, 4, 2, -12, "Bookshelf"); put(3, 1, -12, 3, 1, -12, "Crate"); put(0, 1, -12, 0, 1, -12, "Block of Quartz"); put(0, 2, -12, 0, 2, -12, "Block of Gold");
    // Town Hall
    for (i = 1; i < 24; i += 8) put(-5, i, 30, 5, i + 7, 40, "Air");
    put(-5, 0, 30, 5, 0, 40, "Stone Bricks"); put(-4, 0, 32, 4, 0, 39, "White Planks"); put(-1, 0, 30, 1, 0, 38, "Blue Concrete");
    put(-5, 1, 31, 5, 6, 40, "Bricks"); put(-5, 1, 31, 5, 1, 40, "Stone Bricks"); put(-4, 1, 32, 4, 6, 39, "Air");
    both(5, 1, 31, 5, 6, 31, "Block of Quartz"); both(5, 1, 40, 5, 6, 40, "Block of Quartz"); both(5, 3, 33, 5, 4, 34, "Glass"); both(5, 3, 37, 5, 4, 38, "Glass"); both(3, 2, 31, 4, 4, 31, "Glass");
    put(-1, 1, 31, 1, 3, 31, "Air"); put(-2, 4, 31, 2, 4, 31, "Block of Quartz"); both(5, 1, 30, 5, 6, 30, "Block of Quartz"); both(2, 1, 30, 2, 6, 30, "Block of Quartz");
    put(-5, 7, 30, 5, 7, 40, "Block of Quartz"); put(-4, 8, 31, 4, 8, 39, "Blue Concrete"); put(-3, 9, 32, 3, 9, 38, "Blue Concrete"); put(-2, 10, 34, 2, 10, 37, "Blue Concrete");
    put(-2, 8, 31, 2, 13, 35, "Bricks"); both(2, 8, 31, 2, 13, 31, "Block of Quartz"); both(2, 8, 35, 2, 13, 35, "Block of Quartz");
    put(-1, 10, 31, 1, 12, 31, "White Concrete"); put(0, 11, 31, 0, 12, 31, "Black Concrete"); put(1, 11, 31, 1, 11, 31, "Black Concrete");      // the clock
    put(-3, 14, 30, 3, 14, 36, "Block of Quartz"); put(-2, 15, 31, 2, 15, 35, "Blue Concrete"); put(-1, 16, 32, 1, 16, 34, "Blue Concrete"); put(0, 17, 33, 0, 19, 33, "Block of Gold");
    both(3, 6, 33, 3, 6, 33, "Glow Lamp"); both(3, 6, 38, 3, 6, 38, "Glow Lamp"); put(0, 6, 35, 0, 6, 35, "Glow Lamp");
    both(4, 1, 33, 4, 2, 38, "Bookshelf"); both(4, 1, 35, 4, 2, 36, "Air");
    put(-3, 1, 33, -3, 1, 34, "Green Concrete"); put(-3, 1, 37, -3, 1, 38, "Orange Concrete"); put(3, 1, 33, 3, 1, 34, "Yellow Concrete"); put(3, 1, 37, 3, 1, 38, "Red Concrete");
    put(-1, 1, 39, 1, 1, 39, "Block of Quartz"); put(-1, 2, 39, 1, 2, 39, "White Concrete"); put(0, 2, 39, 0, 3, 39, "Block of Gold");
    // boards in the square
    both(2, 1, 9, 2, 4, 9, "Maple Log"); put(-1, 1, 9, 1, 1, 9, "Stone Bricks"); put(-1, 2, 9, 1, 4, 9, "Blue Concrete"); put(0, 2, 9, 0, 3, 9, "White Concrete"); put(0, 4, 9, 0, 4, 9, "Yellow Concrete");
    put(-3, 5, 8, 3, 5, 10, "Maple Wood Planks"); put(-2, 6, 9, 2, 6, 9, "Maple Wood Planks"); put(0, 6, 9, 0, 6, 9, "Glow Lamp");
    both(3, 1, 17, 3, 4, 17, "Maple Log"); put(-2, 1, 17, 2, 1, 17, "Stone Bricks"); put(-2, 2, 17, 2, 4, 17, "Maple Wood Planks");
    [[-2, 3, "White Concrete"], [0, 4, "Yellow Concrete"], [1, 2, "White Concrete"], [2, 4, "White Concrete"], [-1, 2, "Yellow Concrete"], [0, 3, "White Concrete"]].forEach(function (n) { put(n[0], n[1], 17, n[0], n[1], 17, n[2]); });
    put(-4, 5, 16, 4, 5, 18, "Red Concrete"); put(-3, 6, 17, 3, 6, 17, "Red Concrete"); put(0, 6, 17, 0, 6, 17, "Glow Lamp");
    ecGates(both, [0, 26]);
  }
  if (stage === "farm") {
    x = -34; z = -12; q = ecShell(put, x, z, 1, { w: "Red Concrete", p: "White Concrete", f: "Maple Wood Planks", t: "White Concrete", k: "Hay Bale" }, 5);
    put(x, 6, z, x + 8, 6, z + 8, "White Concrete"); put(x + 1, 7, z, x + 7, 8, z + 8, "Brown Concrete"); put(x + 2, 9, z, x + 6, 9, z + 8, "Brown Concrete"); put(x + 3, 10, z, x + 5, 10, z + 8, "Brown Concrete");      // roof of a barn
    put(x + 3, 7, z + 8, x + 5, 8, z + 8, "Red Concrete"); put(x + 4, 7, z + 8, x + 4, 8, z + 8, "White Concrete");
    put(x + 2, 1, q.b, x + 2, 2, q.b, "Hay Bale"); put(x + 6, 1, q.b, x + 6, 1, q.b, "Melon"); put(x + 4, 1, q.b, x + 4, 2, q.b, "Crate"); put(x + 1, 1, z + 8, x + 2, 1, z + 8, "Hay Bale"); put(x + 7, 1, z + 8, x + 7, 1, z + 8, "Melon");
  }
  if (stage === "smith") {
    x = 26; z = -12; q = ecShell(put, x, z, 1, { w: "Darkstone Bricks", p: "Maple Log", f: "Stone Bricks", t: "Orange Neon", k: "Block of Iron" }, 5);
    put(x, 6, z, x + 8, 6, z + 8, "Gray Concrete"); put(x + 1, 7, z + 1, x + 7, 7, z + 7, "Gray Concrete"); put(x + 2, 8, z + 2, x + 6, 8, z + 6, "Gray Concrete");
    put(x + 6, 7, z + 2, x + 7, 11, z + 3, "Bricks"); put(x + 6, 11, z + 2, x + 7, 11, z + 3, "Block of Coal");      // chimney
    put(x + 5, 1, q.b, x + 6, 1, q.b, "Molten Darkstone Bricks"); put(x + 2, 1, q.b, x + 2, 2, q.b, "Block of Coal"); put(x + 3, 1, q.b, x + 3, 1, q.b, "Block of Gold");
  }
  if (stage === "bank") {
    x = -34; z = 30; q = ecShell(put, x, z, -1, { w: "White Concrete", p: "Block of Quartz", f: "Black Concrete", t: "Block of Gold", k: "Block of Gold" }, 6);
    [x + 1, x + 7].forEach(function (c) { put(c, 1, z, c, 6, z, "Block of Quartz"); }); put(x, 7, z, x + 8, 7, z + 8, "Block of Quartz"); put(x + 1, 8, z + 1, x + 7, 8, z + 7, "Green Concrete"); put(x + 2, 9, z + 2, x + 6, 9, z + 6, "Green Concrete"); put(x + 4, 10, z + 4, x + 4, 11, z + 4, "Block of Gold");
    put(x + 3, 1, q.b, x + 5, 3, q.b, "Block of Iron"); put(x + 4, 2, q.b, x + 4, 2, q.b, "Block of Diamond");      // the safe
  }
  if (stage === "south") {
    for (z = EC_SOUTH[0]; z <= EC_SOUTH[1]; z += TW_TILE) for (x = -TW_X; x <= TW_X; x += TW_TILE) {
      q = T[(x + TW_X) / TW_TILE + "," + (z - EC_SOUTH[0]) / TW_TILE] || [0, 0]; k = Math.min(TW_X, x + TW_TILE - 1); i = Math.min(EC_SOUTH[1], z + TW_TILE - 1);
      q = twHeights(q[0], q[1]); put(x, 1, z, k, q[1], i, "Air"); put(x, q[0], z, k, -1, i, "Dirt"); put(x, 0, z, k, 0, i, "Grass Block");
    }
    put(-TW_X, 0, 41, TW_X, 0, 47, "Stone Bricks"); put(-TW_X, 0, 42, TW_X, 0, 46, "Gray Concrete");
    for (x = -34; x < 34; x += 5) put(x, 0, 44, x + 1, 0, 44, "White Concrete");
    for (x = -35; x <= 35; x += 10) [41, 47].forEach(function (s) { put(x, 1, s, x, 3, s, "Black Concrete"); put(x, 4, s, x, 4, s, "Lantern"); });
    both(35, 0, 30, 36, 0, 40, "Stone Bricks"); both(6, 0, 39, 36, 0, 40, "Stone Bricks");      // ways from the second street
    ecGates(both, [44]);
  }
  return L;
}
function ecGates(both, streets) { streets.forEach(function (z) { both(36, 1, z - 3, 36, 7, z - 3, "Stone Bricks"); both(36, 1, z + 3, 36, 7, z + 3, "Stone Bricks"); both(36, 7, z - 2, 36, 7, z + 2, "Red Concrete"); both(36, 8, z - 1, 36, 8, z + 1, "Block of Gold"); }); }
function ecoSouth() {                                        // the south district belongs to the town: protected, and its plots
  if (!TW || !(TW.d === 1 || TW.d === 2)) return;
  TW_Z1 = EC_SOUTH[1];
  if (TW.d === 2 && TW_PLOTS.length === 20) for (var k = 0; k < 7; k++) TW_PLOTS.push({ n: 21 + k, x: -34 + k * 10, z: 48, side: -1, best: false });
}
function ecDone(name) { return twDone() && (TW.e || 0) > EC_STAGE.indexOf(name); }
function ecBuildTick(now) {
  if (!TOWN.ON || !twDone() || typeof api.setBlockRect !== "function") return;
  var s = TW.e || 0, name = EC_STAGE[s], n = 0, o, v, k, T = null;
  if (!name || s > ecoLevel()) return;
  if (name === "south" && TW.d !== 1) {                      // is there room? Only natural ground, about as high as the town
    if (now < EC_T) return;
    if (!EC_LOOK) {
      EC_T = now + 5000;
      if (!onlineIds().some(function (p) { var q = camPos(p); return q && Math.abs(q[0] - TW.x) < 60 && Math.abs(q[2] - TW.z - 40) < 60; })) return;
      EC_LOOK = twLook(TW.x, TW.z, TW.y); EC_LOOK.z0 = EC_SOUTH[0]; EC_LOOK.z1 = EC_SOUTH[1]; EC_LOOK.fix = TW.y; EC_T = 0;
    }
    if (!EC_LOOK.L && twLookStep(EC_LOOK) || !EC_LOOK.bad && twSureStep(EC_LOOK)) return;
    o = EC_LOOK; EC_LOOK = null; EC_T = now + 5000;
    if (o.bad === 4) return;                                 // not loaded: again later
    if (o.bad) { TW.d = 3; TW.e = s + 1; twSave(); onlineIds().forEach(function (p) { ecoSay(p, "There is no room for the south district (buildings, water or steep ground), but everybody may own 3 plots now.", "南側に建物・水・高低差があるため南地区は作れませんでした。土地は1人3つまで買えるようになりました。"); }); return; }
    T = {}; for (k in o.T) T[k] = [o.T[k][0] - TW.y, o.T[k][1] - TW.y];
    TW.d = 1; TW.t = T; TW.i = 0; ecoSouth(); twSave();
  }
  if (!EC_OPS) EC_OPS = ecPlan(name, TW.t || {});
  TW.i = TW.i || 0;
  while (TW.i < EC_OPS.length && !camNearLimit()) {
    o = EC_OPS[TW.i]; v = (o[3] - o[0] + 1) * (o[4] - o[1] + 1) * (o[5] - o[2] + 1);
    if (n && n + v > TOWN.PER_TICK) break;
    if (apiTry("isBlockInLoadedChunk", TW.x + o[0], TW.y, TW.z + o[2]) === false || apiTry("isBlockInLoadedChunk", TW.x + o[3], TW.y, TW.z + o[5]) === false) return;
    if (!twSet(TW.x + o[0], TW.y + o[1], TW.z + o[2], TW.x + o[3], TW.y + o[4], TW.z + o[5], o[6])) PHONE_ERRORS.push("town: " + o[6]);
    n += v; TW.i++;
  }
  if (TW.i < EC_OPS.length) { if (TW.i % 20 === 0) twSave(); return; }
  EC_OPS = null; TW.i = 0; TW.t = null; TW.e = s + 1; if (name === "south") { TW.d = 2; ecoSouth(); TW_PLOTS.slice(20).forEach(twMark); }
  twSave();
  onlineIds().forEach(function (p) {
    if (!s) ecoSay(p, "The Trade House, the Town Hall and the boards in the square are open. /guide shows you around.", "町に交易所・役場・案内板・依頼ボードができました。/guide で案内します。", "#80ff90");
    else ecoSay(p, ECO_STAGES[s - 1][0] + " is open!", "「" + ECO_STAGES[s - 1][1] + "」が完成しました！", "#80ff90");
  });
}

// ---- What can be right clicked ------------------------------------------------------------------------------------
// box: blocks that count, at: its marker, app / st: what opens, far: from how far the marker is seen (big: the sign of a building)
var EC_SPOTS = [
  { id: "guide", box: [-2, 1, 9, 2, 4, 9], at: [0.5, 5.3, 7.7], en: "GUIDE", jp: "案内板", color: "#3a7aff", app: "eco", st: { view: "main" }, far: 30, stand: [0.5, 1, 7.5] },
  { id: "req", box: [-3, 1, 17, 3, 4, 17], at: [0.5, 5.3, 19.3], en: "REQUESTS", jp: "依頼ボード", color: "#e04040", app: "eco", st: { view: "req" }, far: 30, stand: [0.5, 1, 19.5] },
  { id: "cash", box: [-4, 1, -12, -2, 2, -10], at: [-2.5, 2.3, -9.5], en: "CASH", jp: "換金", color: "#f0c020", app: "cash", far: 13, stand: [-2.5, 1, -8.5] },
  { id: "blozon", box: [2, 1, -12, 4, 2, -10], at: [3.5, 2.3, -9.5], en: "SHOP", jp: "通販", color: "#4080ff", app: "blozon", far: 13, stand: [3.5, 1, -8.5] },
  { id: "job", box: [-4, 1, 33, -3, 2, 34], at: [-2.5, 2.3, 34], en: "JOBS", jp: "職業・許可証", color: "#40c060", app: "eco", st: { view: "job" }, far: 13, stand: [-1.5, 1, 34] },
  { id: "tax", box: [-4, 1, 37, -3, 2, 38], at: [-2.5, 2.3, 38], en: "LAND", jp: "土地・税", color: "#f08030", app: "eco", st: { view: "tax" }, far: 13, stand: [-1.5, 1, 38] },
  { id: "box", box: [3, 1, 33, 4, 2, 34], at: [3.5, 2.3, 34], en: "BOX", jp: "受取", color: "#f0d840", app: "eco", st: { view: "box" }, far: 13, stand: [2.5, 1, 34] },
  { id: "co", box: [3, 1, 37, 4, 2, 38], at: [3.5, 2.3, 38], en: "COMPANY", jp: "会社", color: "#e04848", app: "eco", st: { view: "co" }, far: 13, stand: [2.5, 1, 38] },
  { id: "fund", box: [-1, 1, 39, 1, 3, 39], at: [0.5, 4.2, 39], en: "PROJECT", jp: "町の事業", color: "#f0f0f0", app: "eco", st: { view: "fund" }, far: 13, stand: [0.5, 1, 37.5] },
  { id: "farm", need: "farm", box: [-32, 1, -10, -28, 2, -9], at: [-29.5, 2.3, -8.5], en: "FARM SHOP", jp: "農園の店", color: "#70c040", app: "blozon", cat: 0, far: 20, stand: [-29.5, 1, -7] },
  { id: "smith", need: "smith", box: [28, 1, -10, 32, 2, -9], at: [30.5, 2.3, -8.5], en: "SMITHY", jp: "鍛冶屋", color: "#ff8030", app: "blozon", cat: 1, far: 20, stand: [30.5, 1, -7] },
  { id: "bank", need: "bank", box: [-32, 1, 35, -28, 3, 36], at: [-29.5, 2.3, 35.5], en: "BANK", jp: "銀行・借金", color: "#f0c020", app: "eco", st: { view: "loan" }, far: 20, stand: [-29.5, 1, 33.5] },
  { id: "house", big: 1, at: [0.5, 10.3, -3.5], en: "TRADE HOUSE", jp: "交易所", color: "#f0c020", far: 60 },
  { id: "hall", big: 1, at: [0.5, 7.6, 29.2], en: "TOWN HALL", jp: "役場", color: "#4080ff", far: 60 }
];
var EC_IDS = {}, EC_AT = 0, EC_KEPT = "", EC_LOADED = false;      // EC_IDS: { mesh: spot, null = a bag of Coins }
function ecSpot(id) { return EC_SPOTS.filter(function (s) { return s.id === id; })[0]; }
function ecOpenNow(s) { return ecDone(s.need || "base"); }
function ecTag(id, text, color, px) { vmAll(id, "nameTagInfo", { backgroundColor: "rgba(10,14,20,0.75)", content: [{ str: text, style: { color: color, fontSize: px + "px", fontWeight: "700" } }] }); }
function ecHide(s) { if (s.mesh === undefined || s.mesh === null) return; delete EC_IDS[s.mesh]; vmDrop(s.mesh); s.mesh = null; }
function ecStream() {                                        // markers only where somebody is near
  var P = twDone() ? onlineIds().map(camPos).filter(function (p) { return !!p; }) : [], n = 0;
  EC_SPOTS.forEach(function (s) {
    var at = twDone() && [TW.x + s.at[0], TW.y + s.at[1], TW.z + s.at[2]], near = ecOpenNow(s) && P.some(function (p) { return camFar(p, at) < s.far; }) && (!PHONE_CROWD || ++n <= 4), w = s.big ? 0.12 : 0.24;
    if (!near) { ecHide(s); return; }
    if (s.mesh !== undefined && s.mesh !== null) return;
    s.mesh = vmMesh("Box", { width: w, height: w, depth: w, diffuseColor: pColor(s.color), emissiveColor: pColor(s.color), hideDist: s.far + 6 }, at, at[1]);
    if (s.mesh === null) return;
    EC_IDS[s.mesh] = s; ecTag(s.mesh, s.jp + " / " + s.en, "#ffffff", s.big ? 30 : 18); vmAll(s.mesh, "canAttack", false);
    if (!s.big) vmTap(s.mesh, "[開く / OPEN] " + s.jp);
  });
  var k = JSON.stringify(Object.keys(EC_IDS)); if (k !== EC_KEPT) { EC_KEPT = k; dbSetP(null, "eco_mesh", k); }
}
function ecoOpen(pid, app, st) {
  var ph = PHONES[pid];
  if (ph && ph.pc) { closePhone(pid, true); ph = null; }
  if (PD(pid).apps.indexOf(app) < 0) { PD(pid).apps.push(app); markDirty(pid); }
  if (!ph) openPhone(pid, app); else if (ph.app !== app) phoneOpenApp(pid, app);
  ph = PHONES[pid];
  if (!ph || ph.app !== app) return;                         // the language is asked first
  if (st) { ph.appState[app] = st; phoneRenderApp(ph); }
}
function ecoUse(pid, s) {
  ecoOpen(pid, s.app, s.cat !== undefined ? { cat: BLOZON_CATS.length + s.cat, item: null } : s.st ? JSON.parse(JSON.stringify(s.st)) : null);
  if (ECO_GO[pid] === s.id) ecoGo(pid, null);
}
function ecClick(pid, x, y, z, eid) {
  var ph = PHONES[pid], now = Date.now(), s = null;
  if (ph && phoneGazeOn(ph)) return false;
  if (eid !== undefined && eid !== null) s = EC_IDS[eid];
  else if (twDone() && typeof x === "number") {
    x = Math.floor(x) - TW.x; y = Math.floor(y) - TW.y; z = Math.floor(z) - TW.z;
    s = EC_SPOTS.filter(function (q) { var b = q.box; return b && x >= b[0] && y >= b[1] && z >= b[2] && x <= b[3] && y <= b[4] && z <= b[5] && ecOpenNow(q); })[0];
  }
  if (!s || s.big) return false;
  if (now - (VM_CLICK[pid] || 0) < 400) return true;
  VM_CLICK[pid] = now; ecoUse(pid, s);
  return true;
}

// ---- Arrow to a place ------------------------------------------------------------------------------------------------
var ECO_GO = {}, ECO_ARROW = {};                             // chosen by the player: { player: place }, what is shown now
function ecoPlace(pid, id) {                                 // -> [x, y, z] or null
  var s = ecSpot(id), p, q;
  if (!twDone()) return TW ? [TW.x, TW.y + 1, TW.z] : null;
  if (s && s.stand && ecOpenNow(s)) return [TW.x + s.stand[0], TW.y + s.stand[1] + 1, TW.z + s.stand[2]];
  if (id === "land") { p = twOwned(pid)[0] || null; if (!p) { TW_PLOTS.forEach(function (w) { if (!p && !TW_OWN[w.n]) p = w; }); q = twNear(pid); if (q && !TW_OWN[q[0].n]) p = q[0]; } if (!p) return null; q = twPost(p); return [q[0] + 0.5, q[1] + 1, q[2] + 0.5]; }
  if (id === "shop") return vmHas(pid) ? ecoPlace(pid, "land") : ecoPlace(pid, "blozon");
  return [TW.x, TW.y + 1, TW.z];
}
function ecoPlaceName(pid, id) { var s = ecSpot(id); return s ? tl(pid, s.en, s.jp) : id === "land" ? tl(pid, "LAND", "土地") : tl(pid, "SHOP", "お店"); }
function ecoGo(pid, id) { if (id) ECO_GO[pid] = id; else delete ECO_GO[pid]; ecoArrow(pid); }
function ecoArrow(pid) {
  var q = ecoGoal(pid), id = ECO_GO[pid] || (q && ecoG(pid).a ? q[4] : null), p = null, me = camPos(pid), name = "", k, b = ECO_BAGS.filter(function (x) { return x.o === snsWho(pid); })[0];
  if (ECO_GO[pid] && me && (p = ecoPlace(pid, id)) && camFar(me, p) < 3) { delete ECO_GO[pid]; ecoSay(pid, "You are there. Right click the block.", "到着しました。目の前のブロックを右クリックしてください。", "#80ff90"); id = q && ecoG(pid).a ? q[4] : null; p = null; }
  if (b) { p = [b.x, b.y + 0.5, b.z]; name = tl(pid, "Your Coins", "落としたコイン"); }
  else if (id) { p = p || ecoPlace(pid, id); name = ecoPlaceName(pid, id); }
  k = p ? p.map(Math.round).join() + name : "";
  if (typeof api.setDirectionArrow !== "function" || (ECO_ARROW[pid] || "") === k) return;
  ECO_ARROW[pid] = k;
  if (p) apiTry("setDirectionArrow", pid, "eco", p, name, true, { color: b ? "#ff8080" : "#ffd83a", fontSize: "16px" }); else apiTry("clearDirectionArrow", pid, "eco");
}

// ---- Into the callbacks of the phone ----------------------------------------------------------------------------------------
(function () {
  var C = PHONE_CB, cmd0 = C.playerCommand, chat0 = C.onPlayerChat, try0 = C.onPlayerAttemptAltAction, alt0 = C.onPlayerAltAction, tick0 = C.tick, leave0 = C.onPlayerLeave, close0 = C.onClose, join0 = C.onPlayerJoin;
  var VIEWS = { guide: "main", goal: "main", help: "how", req: "req", request: "req", job: "job", tax: "tax", box: "box", company: "co", loan: "loan", project: "fund" };
  var cmd = function (pid, s) {
    var q = String(s).trim().replace(/^[\/!]/, "").toLowerCase().split(/\s+/)[0];
    if (!VIEWS.hasOwnProperty(q)) return false;
    twLoad(); vmLoad(); ecoOpen(pid, "eco", { view: VIEWS[q] }); return true;
  };
  var hello = function (pid) { psafe(function () { twLoad(); vmLoad(); ecoEventSay(pid); ecoGoalSay(pid); if (ecoBoxCount(snsWho(pid))) ecoSay(pid, "Something waits in your box: /box", "受取ボックスに品物が届いています (/box)", "#80ff90"); }, null); };
  C.playerCommand = function (pid, c) { return cmd(pid, c) || cmd0(pid, c); };
  C.onPlayerChat = function (pid, msg, ch) {
    var w = PENDING_CHAT[pid];
    if (w && w.eco) { delete PENDING_CHAT[pid]; psafe(function () { ecoTyped(pid, w, msg); }, null); return false; }
    if (/^!/.test(String(msg).trim()) && cmd(pid, msg)) return false;
    return chat0(pid, msg, ch);
  };
  C.onPlayerAttemptAltAction = function (pid, x, y, z, b, eid) { if (psafe(function () { return ecClick(pid, x, y, z, eid); }, false)) return "preventAction"; return try0(pid, x, y, z, b, eid); };
  C.onPlayerAltAction = function (pid, x, y, z, b, eid) { if (psafe(function () { return ecClick(pid, x, y, z, eid); }, false)) return; return alt0(pid, x, y, z, b, eid); };
  C.onPlayerJoin = function (pid) { var r = join0(pid); hello(pid); return r; };
  C.onAttemptKillPlayer = function (pid) { psafe(function () { ecoDying(pid); }, null); };
  C.onMobKilledPlayer = function (mob, pid) { psafe(function () { ecoDeath(pid, (ECO_DYING[pid] || {}).p); }, null); };
  C.onPlayerKilledOtherPlayer = function (by, pid) { psafe(function () { ecoDeath(pid, (ECO_DYING[pid] || {}).p); }, null); };
  C.tick = function (ms) {
    var r = tick0(ms), now = Date.now();
    psafe(function () {
      if (!EC_LOADED) { EC_LOADED = true; (dbGetJSON(null, "eco_mesh", null) || []).forEach(function (id) { if (!PMESH[id] && !VM_IDS[id] && !EC_IDS[id]) try { api.deleteMeshEntity(id); } catch (e) {} }); }      // left from an earlier run of the code
      ecBuildTick(now);
    }, null);
    if (now - EC_AT >= 250) { EC_AT = now; psafe(function () { var ids = onlineIds(); ecoBagTick(now, ids); ecStream(); }, null); }
    psafe(function () { ecoTick(now); }, null);
    return r;
  };
  C.onPlayerLeave = function (pid) { delete ECO_GO[pid]; delete ECO_ARROW[pid]; delete ECO_DYING[pid]; delete CO_INV[pid]; return leave0(pid); };
  C.onClose = function () { psafe(function () { ecoBagsBack(); EC_SPOTS.forEach(ecHide); dbSetP(null, "eco_mesh", "[]"); if (TW && twDone() && (TW.i || TW.d === 1)) twSave(); }, null); return close0(); };
})();
