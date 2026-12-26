// ============================================================================
// 11_econ_arch.js  -  Architecture of the town: every building as a list of boxes [x1, y1, z1, x2, y2, z2, block]
// ----------------------------------------------------------------------------
//   base    streets, square, Trade House (sandstone hall with a portico), Town Hall (brick, clock tower), 4 houses in 4 styles, gates
//   east    avenue and Stock Exchange (columns, pediment, dome, price board)     west   avenue and Business Center (glass tower)
//   home1, home2   south: two streets with 18 plots each       way1w ... way2e   the roads from the town to these streets, 7 wide, west and east
//   park    north of the town: windmill, pond, pavilion, trees                   farm, smith, bank, south: town project
// x and z from the middle of the first street, y from the ground (0 = the ground itself, 1 = first block above it). When and in which order: 11_econ_build.js
// Rules: a plan never touches a plot. Floors are at 0, ways are 3 blocks high, the cells of markers (EC_SPOTS at) stay empty.
// ============================================================================
var EC_REV = 6;                                              // goes up when the buildings of "base" change: then a town that stands is compared with the plan and only the differences are built (11_econ_update.js)
var AR_PARTS = { east: [37, -6, 58, 32], west: [-58, -6, -37, 32], park: [-36, -28, 36, -15], home1: [-58, 59, 58, 85], home2: [-58, 86, 58, 112], way1w: [-41, 30, -35, 75], way1e: [35, 30, 41, 75], way2w: [-41, 76, -35, 101], way2e: [35, 76, 41, 101] };      // extra parts and the ground that they need: x1, z1, x2, z2
var AR_FLOWER = ["Red Tulip", "Daisy", "Orange Tulip", "Bluebell", "Pink Tulip", "Dandelion", "Allium", "White Tulip"];
function arSlab(b, top) { return b + " Slab|meta|rot1|" + (top ? "top" : "bot"); }
// All that a plan is drawn with. L: the list
function arPen(L) {
  var P = {};
  P.put = function (a, b, c, d, e, f, n) { L.push([Math.min(a, d), Math.min(b, e), Math.min(c, f), Math.max(a, d), Math.max(b, e), Math.max(c, f), n]); };
  P.dot = function (a, b, c, n) { L.push([a, b, c, a, b, c, n]); };
  P.both = function (a, b, c, d, e, f, n) { P.put(a, b, c, d, e, f, n); P.put(-a, b, c, -d, e, f, n); };      // mirrored too
  P.clear = function (x1, z1, x2, z2, h) { for (var y = 1, d = Math.max(1, Math.floor(1500 / ((x2 - x1 + 1) * (z2 - z1 + 1)))); y <= h; y += d) P.put(x1, y, z1, x2, Math.min(h, y + d - 1), z2, "Air"); };
  P.lamp = function (x, z) { P.dot(x, 1, z, "Stone Bricks"); P.put(x, 2, z, x, 3, z, "Pine Fence"); P.dot(x, 4, z, "Glow Lamp"); P.dot(x, 5, z, arSlab("Black Concrete")); };
  P.beds = function (x1, z1, x2, z2, k) { for (var x = x1, i = k || 0; x <= x2; x++) for (var z = z1; z <= z2; z++) P.dot(x, 1, z, AR_FLOWER[i++ % AR_FLOWER.length]); };
  P.ball = function (cx, cy, cz, r, n, most) { for (var y = 0; y <= r; y++) for (var z = -r; z <= r; z++) { var w = (r + 0.4) * (r + 0.4) - y * y * (most || 1) - z * z; if (w >= 0) { w = Math.floor(Math.sqrt(w)); P.put(cx - w, cy + y, cz + z, cx + w, cy + y, cz + z, n); } } };      // half a ball
  // a lot of 9 x 9: u to the side (0 .. 8), v into the depth (0 = at the street)
  P.lot = function (x, z, side) { return function (u, y, v, u2, y2, v2, n) { P.put(x + u, y, side > 0 ? z + 8 - v : z + v, x + u2, y2, side > 0 ? z + 8 - v2 : z + v2, n); }; };
  return P;
}
// Roof with a ridge into the depth. m: middle, w: half of the width, v1 .. v2: depth, y: height of the eaves. steep: one block up for each, else half a block. fill: what the triangle in front and behind is made of, f1, f2: where
function arRoof(q, m, w, v1, v2, y, roof, slab, steep, fill, f1, f2) {
  for (var d = w, k = 0, t; d >= 0; d--, k++) {
    t = steep ? y + k : y + (k >> 1);
    if (fill && t > y && d < w) { q(m - d, y, f1, m + d, t - 1, f1, fill); q(m - d, y, f2, m + d, t - 1, f2, fill); }
    [m - d, m + d].forEach(function (u, i) { if (d || !i) q(u, t, v1, u, t, v2, steep || k % 2 ? roof : arSlab(slab || roof)); });
  }
  if (steep) q(m, y + w + 1, v1, m, y + w + 1, v2, arSlab(slab || roof));
}

function arStreet(P, z, ends, w) {                             // 7 wide, from gate to gate
  var x;
  w = w || TW_X; P.put(-w, 0, z - 3, w, 0, z + 3, "Smooth Stone"); P.put(-w, 0, z - 2, w, 0, z + 2, "Gray Concrete");
  for (x = -34; x < 34; x += 5) if (x < -7 || x > 5) P.put(x, 0, z, x + 1, 0, z, "White Concrete");
  if (ends) for (x = -4; x <= 4; x += 2) P.put(x, 0, z - 2, x, 0, z + 2, "White Concrete");      // crossing to the square
  for (x = -35; x <= 35; x += 10) [z - 3, z + 3].forEach(function (s) { P.put(x, 1, s, x, 5, s, "Air"); P.lamp(x, s); });
}
// The road to the homes: s = 1 east, -1 west. k = 1: from the avenue to the first street, 2: on to the second one
function arWay(P, s, k) {
  var a = k < 2 ? 30 : 76, c = k < 2 ? 72 : 98, z, put = function (x, z, x2, z2, n) { P.put(x * s, 0, z, x2 * s, 0, z2, n); };
  put(35, a, 41, c + 3, "Smooth Stone"); put(36, a, 40, c + 4 - k, "Gray Concrete"); put(35, c - 2, 41, c + 2, "Gray Concrete");      // open to the street on both sides
  if (k < 2) { if (TW.m[s > 0 ? "east" : "west"] === 1) put(37, 29, 40, 29, "Gray Concrete"); if (TW.d === 2) put(35, 42, 35, 46, "Gray Concrete"); }
  for (z = a + 2; z < c - 7; z += 5) put(38, z, 38, z + 1, "White Concrete");
  for (z = 36; z < 41; z += 2) put(z, c - 5, z, c - 4, "White Concrete");      // crossing
  for (z = a + 5; z < c - 5; z += 10) if (z !== 45) { P.lamp(35 * s, z); P.lamp(41 * s, z); }
}
// Homes in the south: a street with 9 plots on each side
var AR_HOME_X = [-50, -34, -24, -14, -4, 6, 16, 26, 42];
function arHomes(P, z) {
  arStreet(P, z, false, 52);
  P.both(42, 1, z - 13, 49, 1, z - 13, "Maple Leaves"); P.put(-34, 1, z - 13, 34, 1, z - 13, "Maple Leaves"); for (var x = -30, i = 0; x < 34; x += 10) P.dot(x, 1, z - 13, AR_FLOWER[i++ % 8]);
  P.both(52, 1, z - 3, 52, 3, z - 3, "Stone Bricks"); P.both(52, 1, z + 3, 52, 3, z + 3, "Stone Bricks"); P.both(52, 4, z - 3, 52, 4, z - 3, "Glow Lamp"); P.both(52, 4, z + 3, 52, 4, z + 3, "Glow Lamp");
}
function arGates(P, z) {
  P.both(36, 1, z - 3, 36, 9, z + 3, "Air");
  [z - 3, z + 3].forEach(function (s) { P.both(36, 1, s, 36, 1, s, "Smooth Stone"); P.both(36, 2, s, 36, 6, s, "Stone Bricks"); P.both(36, 7, s, 36, 7, s, "Chiseled Block of Quartz"); P.both(36, 8, s, 36, 8, s, "Glow Lamp"); });
  P.both(36, 6, z - 2, 36, 6, z - 2, "Stone Bricks"); P.both(36, 6, z + 2, 36, 6, z + 2, "Stone Bricks"); P.both(36, 7, z - 2, 36, 7, z + 2, "Red Sandstone Bricks"); P.both(36, 8, z - 1, 36, 8, z + 1, "Block of Quartz"); P.both(36, 8, z, 36, 8, z, "Block of Gold"); P.both(36, 9, z, 36, 9, z, arSlab("Red Sandstone Bricks"));
}
function arSquare(P) {
  var i, z, both = P.both, put = P.put;
  P.clear(-5, 4, 5, 22, 12); put(-5, 0, 4, 5, 0, 22, "Grass Block"); put(-4, 0, 3, 4, 0, 23, "Smooth Sandstone"); both(4, 0, 4, 4, 0, 22, "Sandstone Bricks"); put(-1, 0, 3, 1, 0, 23, "Sandstone Bricks"); put(-3, 0, 10, 3, 0, 16, "Engraved Sandstone"); put(-4, 0, 13, 4, 0, 13, "Sandstone Bricks");
  // the fountain
  put(-2, 1, 11, 2, 1, 15, "Block of Quartz"); put(-1, 1, 12, 1, 1, 14, "Water"); [[-2, 11], [2, 11], [-2, 15], [2, 15]].forEach(function (c) { P.dot(c[0], 1, c[1], "Chiseled Block of Quartz"); P.dot(c[0], 2, c[1], "Lantern"); });
  put(0, 1, 13, 0, 3, 13, "Chiseled Block of Quartz"); put(-1, 4, 13, 1, 4, 13, arSlab("White Concrete")); put(0, 4, 12, 0, 4, 14, arSlab("White Concrete")); P.dot(0, 4, 13, "Block of Quartz"); P.dot(0, 5, 13, "Glow Lamp"); P.dot(0, 6, 13, "Block of Gold");
  // beds, benches, flowers along the plots
  [[-3, 6], [3, 6], [-3, 20], [3, 20]].forEach(function (t, k) { put(t[0], 0, t[1] - 1, t[0], 0, t[1] + 1, "Grass Block"); P.dot(t[0], 1, t[1], AR_FLOWER[k + 3]); P.dot(t[0], 1, t[1] - 1, AR_FLOWER[k * 2]); P.dot(t[0], 1, t[1] + 1, AR_FLOWER[k * 2 + 1]); });
  both(4, 1, 12, 4, 1, 14, arSlab("Cedar")); both(4, 1, 11, 4, 1, 11, "Cedar Fence"); both(4, 1, 15, 4, 1, 15, "Cedar Fence");
  for (z = 4, i = 0; z <= 22; z++, i++) if (z !== 13) both(5, 1, z, 5, 1, z, AR_FLOWER[i % 4]);
  // guide board (north), request board (south)
  both(3, 1, 9, 3, 4, 9, "Cedar Log"); put(-2, 1, 9, 2, 1, 9, "Smooth Stone"); put(-2, 2, 9, 2, 4, 9, "Blue Concrete"); put(-1, 2, 9, 1, 3, 9, "White Concrete"); put(0, 2, 9, 0, 3, 9, "Light Blue Neon"); put(0, 4, 9, 0, 4, 9, "Yellow Neon");
  put(-4, 5, 8, 4, 5, 10, arSlab("Cedar")); put(-3, 5, 9, 3, 5, 9, "Cedar Wood Planks"); put(-2, 6, 9, 2, 6, 9, arSlab("Cedar")); P.dot(0, 6, 9, "Glow Lamp");
  both(3, 1, 17, 3, 4, 17, "Cedar Log"); put(-2, 1, 17, 2, 1, 17, "Smooth Stone"); put(-2, 2, 17, 2, 4, 17, "Maple Wood Planks");
  [[-2, 3, "White Concrete"], [0, 4, "Yellow Concrete"], [1, 2, "White Concrete"], [2, 4, "White Concrete"], [-1, 2, "Yellow Concrete"], [0, 3, "White Concrete"]].forEach(function (n) { P.dot(n[0], n[1], 17, n[2]); });
  put(-4, 5, 16, 4, 5, 18, arSlab("Red Sandstone Bricks")); put(-3, 5, 17, 3, 5, 17, "Red Sandstone Bricks"); put(-2, 6, 17, 2, 6, 17, arSlab("Red Sandstone Bricks")); P.dot(0, 6, 17, "Glow Lamp");
}
function arTrade(P) {                                        // hall of sandstone with a portico: x -5 .. 5, z -13 .. -4
  var put = P.put, both = P.both, q = function (u, y, v, u2, y2, v2, n) { put(u, y, v, u2, y2, v2, n); };
  P.clear(-5, -13, 5, -4, 24);
  put(-5, 0, -13, 5, 0, -4, "Smooth Stone"); put(-4, 0, -12, 4, 0, -6, "Smooth Diorite"); both(3, 0, -12, 3, 0, -6, "Smooth Andesite"); put(-1, 0, -11, 1, 0, -4, "Red Wool");
  put(-5, 1, -13, 5, 7, -5, "Smooth Sandstone"); put(-5, 1, -13, 5, 1, -5, "Stone Bricks"); put(-5, 7, -13, 5, 7, -5, "Engraved Sandstone"); put(-4, 1, -12, 4, 6, -6, "Air");
  [-13, -9, -5].forEach(function (z) { both(5, 1, z, 5, 7, z, "Block of Quartz"); }); both(5, 3, -12, 5, 5, -10, "Glass"); both(5, 3, -8, 5, 5, -6, "Glass"); both(5, 3, -11, 5, 5, -11, "Sandstone Bricks"); both(5, 3, -7, 5, 5, -7, "Sandstone Bricks"); both(3, 2, -13, 3, 5, -13, "Glass"); both(1, 2, -13, 1, 5, -13, "Glass");
  both(3, 2, -5, 4, 5, -5, "Glass"); both(2, 1, -5, 2, 5, -5, "Block of Quartz"); put(-1, 1, -5, 1, 4, -5, "Air"); put(-2, 5, -5, 2, 5, -5, "Block of Gold");
  [2, 5].forEach(function (x) { both(x, 1, -4, x, 1, -4, "Chiseled Block of Quartz"); both(x, 2, -4, x, 5, -4, "Block of Quartz"); both(x, 6, -4, x, 6, -4, "Chiseled Block of Quartz"); });
  put(-5, 7, -4, 5, 7, -4, "Block of Quartz");
  arRoof(q, 0, 5, -13, -4, 8, "Red Sandstone Bricks", null, false, "Smooth Sandstone", -13, -4); put(-1, 9, -4, 1, 9, -4, "Block of Quartz"); put(0, 8, -4, 0, 9, -4, "Block of Gold");
  put(-1, 11, -10, 1, 12, -8, "Glass"); [-1, 1].forEach(function (x) { put(x, 11, -10, x, 12, -10, "Block of Quartz"); put(x, 11, -8, x, 12, -8, "Block of Quartz"); }); put(0, 11, -9, 0, 12, -9, "Glow Lamp"); put(-2, 13, -11, 2, 13, -7, arSlab("Red Sandstone Bricks")); put(-1, 13, -10, 1, 13, -8, "Red Sandstone Bricks"); put(0, 14, -9, 0, 15, -9, "Block of Gold");      // lantern on the roof
  both(3, 6, -11, 3, 6, -11, "Glow Lamp"); both(3, 6, -7, 3, 6, -7, "Glow Lamp"); put(0, 6, -9, 0, 6, -9, "Glow Lamp"); [-11, -7].forEach(function (z) { put(-4, 7, z, 4, 7, z, "Cedar Wood Planks"); });
  put(-4, 1, -10, -2, 1, -10, "Block of Gold"); put(2, 1, -10, 4, 1, -10, "Blue Concrete"); P.dot(-1, 1, -10, "Air");
  put(-4, 1, -12, -4, 2, -12, "Block of Diamond"); put(-3, 1, -12, -3, 2, -12, "Block of Gold"); put(-2, 1, -12, -2, 2, -12, "Block of Iron"); put(2, 1, -12, 4, 2, -12, "Bookshelf"); P.dot(3, 1, -12, "Crate"); P.dot(0, 1, -12, "Chiseled Block of Quartz"); P.dot(0, 2, -12, "Block of Gold");
}
function arHall(P) {                                         // brick with white stone, a clock tower over the door: x -5 .. 5, z 30 .. 40
  var put = P.put, both = P.both, i;
  P.clear(-5, 30, 5, 40, 24);
  put(-5, 0, 30, 5, 0, 40, "Smooth Stone"); put(-4, 0, 32, 4, 0, 39, "Cedar Wood Planks"); put(-1, 0, 30, 1, 0, 38, "Blue Wool");
  put(-5, 1, 31, 5, 7, 40, "Bricks"); put(-5, 1, 31, 5, 1, 40, "Smooth Stone"); put(-4, 1, 32, 4, 6, 39, "Air");
  [31, 35, 40].forEach(function (z) { both(5, 1, z, 5, 7, z, "Block of Quartz"); });
  [[32, 34], [36, 39]].forEach(function (w) { both(5, 2, w[0], 5, 6, w[1], "Bricks"); both(5, 3, w[0] + 1, 5, 5, w[1] - (w[1] > 38 ? 1 : 0), "Glass"); both(5, 6, w[0] + 1, 5, 6, w[1] - (w[1] > 38 ? 1 : 0), "Block of Quartz"); });
  [-3, 0, 3].forEach(function (x) { if (x) { put(x, 3, 40, x, 5, 40, "Glass"); put(x, 6, 40, x, 6, 40, "Block of Quartz"); } }); both(3, 2, 31, 4, 5, 31, "Glass"); both(3, 6, 31, 4, 6, 31, "Block of Quartz");
  put(-1, 1, 31, 1, 4, 31, "Air"); put(-2, 5, 31, 2, 5, 31, "Block of Quartz"); both(2, 1, 31, 2, 5, 31, "Block of Quartz");
  [2, 5].forEach(function (x) { both(x, 1, 30, x, 1, 30, "Chiseled Block of Quartz"); both(x, 2, 30, x, 5, 30, "Block of Quartz"); both(x, 6, 30, x, 6, 30, "Chiseled Block of Quartz"); });      // porch with a balcony
  put(-5, 7, 30, 5, 7, 30, "Block of Quartz"); put(-5, 8, 30, 5, 8, 40, arSlab("White Concrete")); put(-4, 8, 31, 4, 8, 39, "Gray Chalk Bricks"); put(-3, 9, 32, 3, 9, 38, "Gray Chalk Bricks"); both(4, 9, 31, 4, 9, 39, arSlab("Gray Chalk Bricks")); put(-4, 9, 39, 4, 9, 39, arSlab("Gray Chalk Bricks")); put(-3, 10, 36, 3, 10, 38, arSlab("Gray Chalk Bricks"));
  put(-1, 11, 37, 1, 11, 37, "Air"); both(5, 9, 35, 5, 9, 35, "Air");
  // the tower
  put(-2, 8, 31, 2, 14, 35, "Bricks"); [[-2, 31], [2, 31], [-2, 35], [2, 35]].forEach(function (c) { put(c[0], 8, c[1], c[0], 18, c[1], "Block of Quartz"); }); put(-2, 14, 31, 2, 14, 35, "Block of Quartz"); put(-3, 14, 30, 3, 14, 36, arSlab("White Concrete", true)); put(-2, 14, 31, 2, 14, 35, "Block of Quartz");
  [[-1, 31, 1, 31], [-1, 35, 1, 35]].forEach(function (f) { put(f[0], 10, f[1], f[2], 12, f[3], "White Concrete"); }); both(2, 10, 32, 2, 12, 34, "White Concrete");      // four clocks
  [31, 35].forEach(function (z) { put(0, 11, z, 0, 12, z, "Black Concrete"); P.dot(1, 11, z, "Black Concrete"); }); both(2, 11, 33, 2, 12, 33, "Black Concrete"); both(2, 11, 34, 2, 11, 34, "Black Concrete");
  put(-2, 15, 31, 2, 15, 35, "Air"); [[-2, 31], [2, 31], [-2, 35], [2, 35]].forEach(function (c) { put(c[0], 15, c[1], c[0], 17, c[1], "Block of Quartz"); }); [[-1, 31, 1, 31], [-1, 35, 1, 35], [-2, 32, -2, 34], [2, 32, 2, 34]].forEach(function (f) { put(f[0], 15, f[1], f[2], 15, f[3], "Cedar Fence"); }); put(0, 16, 33, 0, 16, 33, "Block of Gold"); put(0, 17, 33, 0, 17, 33, "Cedar Fence");      // the bell
  put(-3, 18, 30, 3, 18, 36, arSlab("Cyan Concrete")); for (i = 0; i < 3; i++) put(-2 + i, 18 + i * 2, 31 + i, 2 - i, 19 + i * 2, 35 - i, "Cyan Concrete"); put(0, 24, 33, 0, 25, 33, "Block of Gold");
  // inside
  both(3, 6, 33, 3, 6, 33, "Glow Lamp"); both(3, 6, 38, 3, 6, 38, "Glow Lamp"); put(0, 6, 35, 0, 6, 35, "Glow Lamp"); both(4, 1, 33, 4, 2, 38, "Bookshelf"); both(4, 1, 35, 4, 2, 36, "Air");
  put(-3, 1, 33, -3, 1, 34, "Green Concrete"); put(-3, 1, 37, -3, 1, 38, "Orange Concrete"); put(3, 1, 33, 3, 1, 34, "Yellow Concrete"); put(3, 1, 37, 3, 1, 38, "Red Concrete");
  put(-1, 1, 39, 1, 1, 39, "Chiseled Block of Quartz"); put(-1, 2, 39, 1, 2, 39, "White Concrete"); put(0, 2, 39, 0, 3, 39, "Block of Gold");
}

// ---- Houses on the 4 corners: half-timbered, log house, modern, brick -----------------------------------------------------
function arYard(q, way) { q(0, 1, 0, 8, 6, 8, "Air"); q(0, 7, 0, 8, 12, 8, "Air"); q(0, 13, 0, 8, 18, 8, "Air"); q(0, 0, 0, 8, 0, 8, "Grass Block"); q(4, 0, 0, 4, 0, 1, way); }
function arGarden(q, k) { [0, 1, 2, 6, 7, 8].forEach(function (u, i) { q(u, 1, 0, u, 1, 0, i % 5 ? AR_FLOWER[(i + k) % 8] : "Maple Leaves"); }); }
function arTudor(q) {
  arYard(q, "Stone Bricks"); arGarden(q, 0); q(1, 0, 1, 7, 0, 7, "Cedar Wood Planks"); q(1, 1, 1, 7, 7, 7, "White Concrete"); q(1, 1, 1, 7, 1, 7, "Stone Bricks"); q(2, 1, 2, 6, 7, 6, "Air");
  [[1, 1], [7, 1], [1, 7], [7, 7]].forEach(function (c) { q(c[0], 1, c[1], c[0], 7, c[1], "Cedar Log"); }); [1, 7].forEach(function (v) { q(1, 5, v, 7, 5, v, "Cedar Wood Planks"); q(4, 6, v, 4, 7, v, "Cedar Log"); }); [1, 7].forEach(function (u) { q(u, 5, 1, u, 5, 7, "Cedar Wood Planks"); q(u, 6, 4, u, 7, 4, "Cedar Log"); q(u, 2, 3, u, 3, 5, "Glass"); q(u, 6, 3, u, 7, 3, "Glass"); q(u, 6, 5, u, 7, 5, "Glass"); });
  q(2, 5, 2, 6, 5, 6, "Cedar Wood Planks"); [2, 6].forEach(function (u) { q(u, 2, 1, u, 3, 1, "Glass"); }); [2, 5].forEach(function (u) { q(u, 6, 1, u + 1, 7, 1, "Glass"); }); q(3, 1, 1, 5, 4, 1, "Cedar Wood Planks"); q(4, 1, 1, 4, 3, 1, "Air");
  arRoof(q, 4, 4, 0, 8, 7, "Dark Red Brick", "Red Sandstone Bricks", true, "White Concrete", 1, 7); q(4, 8, 1, 4, 10, 1, "Cedar Log"); q(3, 8, 1, 3, 8, 1, "Glass"); q(5, 8, 1, 5, 8, 1, "Glass");
  q(6, 8, 6, 6, 12, 6, "Bricks"); q(6, 13, 6, 6, 13, 6, arSlab("Stone Bricks")); q(4, 4, 4, 4, 4, 4, "Lantern"); q(2, 1, 6, 3, 3, 6, "Bookshelf"); q(6, 1, 6, 6, 1, 6, "Workbench"); q(5, 1, 6, 5, 1, 6, "Crate");
}
function arCabin(q) {
  arYard(q, "Stone"); arGarden(q, 3); q(1, 0, 1, 7, 0, 7, "Pine Wood Planks"); q(1, 1, 1, 7, 5, 7, "Barkless Pine Log"); q(1, 1, 1, 7, 1, 7, "Messy Stone"); q(1, 3, 1, 7, 3, 7, "Pine Wood Planks"); q(2, 1, 2, 6, 5, 6, "Air");
  [[1, 1], [7, 1], [1, 7], [7, 7]].forEach(function (c) { q(c[0], 1, c[1], c[0], 5, c[1], "Pine Log"); }); [1, 7].forEach(function (u) { q(u, 2, 3, u, 3, 5, "Glass"); }); q(2, 2, 1, 2, 3, 1, "Glass"); q(6, 2, 1, 6, 3, 1, "Glass"); q(3, 1, 1, 5, 4, 1, "Pine Wood Planks"); q(4, 1, 1, 4, 3, 1, "Air");
  arRoof(q, 4, 4, 0, 8, 6, "Pine Wood Planks", "Pine", true, "Barkless Pine Log", 1, 7); [0, 1, 2, 3].forEach(function (d) { q(d, 7 + d, 1, d, 7 + d, 7, "Grass Slab|meta|rot1|bot"); q(8 - d, 7 + d, 1, 8 - d, 7 + d, 7, "Grass Slab|meta|rot1|bot"); });      // grass grows on the roof
  q(3, 7, 1, 5, 7, 1, "Glass"); q(0, 1, 0, 0, 5, 0, "Pine Fence"); q(8, 1, 0, 8, 5, 0, "Pine Fence"); q(2, 8, 5, 3, 11, 6, "Messy Stone"); q(2, 1, 6, 3, 2, 6, "Messy Stone"); q(4, 5, 4, 4, 5, 4, "Lantern"); q(5, 1, 6, 6, 2, 6, "Bookshelf"); q(6, 1, 5, 6, 1, 5, "Workbench");
}
function arModern(q) {
  arYard(q, "Smooth Stone"); q(1, 0, 1, 7, 0, 7, "Smooth Diorite"); q(1, 1, 1, 7, 4, 7, "White Concrete"); q(2, 1, 2, 6, 4, 6, "Air"); q(1, 1, 1, 2, 4, 1, "Cedar Wood Planks"); q(5, 1, 1, 6, 4, 1, "Glass"); q(3, 1, 1, 4, 3, 1, "Air"); q(3, 1, 1, 3, 3, 1, "Cedar Wood Planks"); q(7, 2, 3, 7, 4, 5, "Glass"); q(1, 2, 3, 1, 4, 5, "Glass");
  q(0, 5, 0, 8, 5, 8, "Light Gray Concrete"); q(1, 5, 1, 7, 5, 7, "White Concrete"); q(3, 6, 2, 7, 8, 7, "White Concrete"); q(4, 6, 3, 6, 8, 6, "Air"); q(3, 6, 2, 6, 8, 2, "Glass"); q(3, 6, 3, 3, 8, 5, "Glass"); q(2, 9, 1, 8, 9, 8, "Light Gray Concrete"); q(3, 9, 2, 7, 9, 7, "White Concrete"); q(3, 10, 3, 6, 10, 5, "Blue Glass");      // upper room, sun panels
  q(1, 6, 1, 1, 6, 7, "Maple Leaves"); q(1, 6, 1, 2, 6, 1, "Maple Leaves"); q(0, 1, 0, 1, 1, 0, "Maple Leaves"); q(7, 1, 0, 8, 1, 0, "Maple Leaves"); q(5, 1, 0, 6, 1, 0, "White Tulip"); q(8, 1, 1, 8, 4, 1, "Gray Concrete"); q(0, 1, 1, 0, 1, 4, "Allium");
  q(4, 4, 4, 4, 4, 4, "Glow Lamp"); q(5, 8, 5, 5, 8, 5, "Glow Lamp"); q(2, 1, 6, 3, 2, 6, "Bookshelf"); q(5, 1, 6, 6, 1, 6, "White Wool"); q(6, 1, 5, 6, 1, 5, "White Wool");
}
function arTown(q) {
  arYard(q, "Stone Bricks"); arGarden(q, 5); q(1, 0, 1, 7, 0, 7, "Maple Wood Planks"); q(1, 1, 1, 7, 9, 7, "Bricks"); q(1, 1, 1, 7, 1, 7, "Smooth Stone"); q(2, 1, 2, 6, 9, 6, "Air"); q(1, 5, 1, 7, 5, 7, "Block of Quartz"); q(2, 5, 2, 6, 5, 6, "Maple Wood Planks");
  [[1, 1], [7, 1], [1, 7], [7, 7]].forEach(function (c) { q(c[0], 1, c[1], c[0], 9, c[1], "Block of Quartz"); }); [2, 6].forEach(function (u) { q(u, 2, 1, u, 4, 1, "Glass"); }); [2, 4, 6].forEach(function (u) { q(u, 6, 1, u, 8, 1, "Glass"); q(u, 6, 7, u, 8, 7, "Glass"); }); [1, 7].forEach(function (u) { [3, 5].forEach(function (v) { q(u, 2, v, u, 4, v, "Glass"); q(u, 6, v, u, 8, v, "Glass"); }); });
  q(3, 1, 1, 5, 4, 1, "Block of Quartz"); q(4, 1, 1, 4, 3, 1, "Air"); q(3, 5, 0, 5, 5, 0, arSlab("White Concrete")); q(3, 1, 0, 3, 4, 0, "Maple Fence"); q(5, 1, 0, 5, 4, 0, "Maple Fence");      // porch
  q(0, 10, 0, 8, 10, 8, arSlab("White Concrete")); q(1, 10, 1, 7, 11, 7, "Gray Chalk Bricks"); q(2, 12, 2, 6, 12, 6, "Gray Chalk Bricks"); [2, 4, 6].forEach(function (u) { q(u, 11, 1, u, 11, 1, "Glass"); }); q(1, 12, 1, 7, 12, 1, arSlab("Gray Chalk Bricks")); q(1, 12, 7, 7, 12, 7, arSlab("Gray Chalk Bricks")); q(1, 12, 2, 1, 12, 6, arSlab("Gray Chalk Bricks")); q(7, 12, 2, 7, 12, 6, arSlab("Gray Chalk Bricks"));
  q(6, 12, 5, 6, 14, 5, "Bricks"); q(6, 15, 5, 6, 15, 5, arSlab("Stone Bricks")); q(4, 4, 4, 4, 4, 4, "Lantern"); q(4, 9, 4, 4, 9, 4, "Glow Lamp"); q(2, 1, 6, 3, 3, 6, "Bookshelf"); q(6, 1, 6, 6, 1, 6, "Workbench");
}

// ---- Town project: farm shop, smithy, bank. The counter is at v 5, u 3 .. 5, the store room at v 6 ----------------------------
function arShell(q, wall, base, h) { q(1, 0, 1, 7, 0, 7, base); q(1, 1, 1, 7, h, 7, wall); q(1, 1, 1, 7, 1, 7, base); q(2, 1, 2, 6, h, 6, "Air"); q(3, 1, 1, 5, 3, 1, "Air"); [1, 7].forEach(function (u) { q(u, 2, 3, u, 3, 5, "Glass"); }); }
function arFarm(q) {                                         // barn with a double roof
  arYard(q, "Stone Bricks"); arShell(q, "Red Concrete", "Stone Bricks", 5); q(2, 0, 2, 6, 0, 6, "Maple Wood Planks"); q(3, 0, 0, 5, 0, 1, "Maple Wood Planks");
  [[1, 1], [7, 1], [1, 7], [7, 7]].forEach(function (c) { q(c[0], 1, c[1], c[0], 5, c[1], "White Concrete"); }); [2, 6].forEach(function (u) { q(u, 1, 1, u, 4, 1, "White Concrete"); }); q(2, 4, 1, 6, 4, 1, "White Concrete");
  [1, 7].forEach(function (v) { q(1, 6, v, 7, 7, v, "Red Concrete"); q(2, 8, v, 6, 8, v, "Red Concrete"); q(3, 9, v, 5, 9, v, "Red Concrete"); }); [0, 8].forEach(function (u) { q(u, 5, 0, u, 5, 8, "Brown Concrete"); }); [1, 7].forEach(function (u) { q(u, 6, 0, u, 7, 8, "Brown Concrete"); }); [2, 6].forEach(function (u) { q(u, 8, 0, u, 8, 8, "Brown Concrete"); }); [3, 5].forEach(function (u) { q(u, 9, 0, u, 9, 8, "Brown Concrete"); }); q(4, 10, 0, 4, 10, 8, arSlab("Brown Concrete"));
  q(3, 6, 1, 5, 8, 1, "White Concrete"); q(4, 6, 1, 4, 7, 1, "Hay Bale"); q(4, 9, 1, 4, 9, 1, "Cedar Wood Planks"); q(4, 9, 0, 4, 9, 0, "Cedar Wood Planks"); q(4, 8, 0, 4, 8, 0, "Cedar Fence");      // hatch with a beam
  q(4, 5, 4, 4, 5, 4, "Lantern"); q(2, 5, 6, 2, 5, 6, "Glow Lamp"); q(6, 5, 2, 6, 5, 2, "Glow Lamp"); q(3, 1, 5, 5, 1, 5, "Hay Bale"); q(2, 1, 6, 2, 2, 6, "Hay Bale"); q(6, 1, 6, 6, 1, 6, "Melon"); q(4, 1, 6, 4, 2, 6, "Crate"); q(3, 1, 6, 3, 1, 6, "Pumpkin");
  q(0, 1, 0, 1, 1, 0, "Hay Bale"); q(0, 2, 0, 0, 2, 0, "Pumpkin"); q(7, 1, 0, 7, 1, 0, "Melon"); q(8, 1, 0, 8, 1, 0, "Crate");
}
function arSmith(q) {                                        // dark stone, a big chimney, an open porch
  arYard(q, "Stone Bricks"); arShell(q, "Darkstone Bricks", "Stone Bricks", 5); q(3, 0, 0, 5, 0, 1, "Stone Bricks"); q(2, 0, 2, 6, 0, 6, "Smooth Andesite");
  [[1, 1], [7, 1], [1, 7], [7, 7]].forEach(function (c) { q(c[0], 1, c[1], c[0], 5, c[1], "Pine Log"); }); q(2, 4, 1, 6, 4, 1, "Orange Neon"); q(1, 5, 1, 7, 5, 1, "Pine Wood Planks"); q(2, 2, 1, 2, 3, 1, "Darkstone Bricks");
  arRoof(q, 4, 4, 0, 8, 6, "Gray Chalk Bricks", null, true, "Darkstone Bricks", 1, 7); q(4, 7, 1, 4, 8, 1, "Orange Glass"); [0, 8].forEach(function (u) { q(u, 1, 0, u, 5, 0, "Pine Log"); });
  q(6, 1, 6, 7, 12, 7, "Bricks"); q(6, 13, 6, 7, 13, 7, "Smooth Stone"); q(6, 14, 6, 7, 14, 7, "Block of Coal"); q(5, 1, 6, 6, 1, 6, "Molten Darkstone Bricks"); q(6, 2, 6, 6, 2, 6, "Orange Neon"); q(2, 1, 6, 2, 2, 6, "Block of Coal"); q(3, 1, 6, 3, 1, 6, "Block of Gold");
  q(3, 1, 5, 5, 1, 5, "Block of Iron"); q(4, 5, 4, 4, 5, 4, "Lantern"); q(2, 5, 2, 2, 5, 2, "Glow Lamp"); q(1, 1, 0, 1, 1, 0, "Block of Iron"); q(7, 1, 0, 7, 2, 0, "Pine Log");
}
function arBank(q) {                                         // small temple with a safe
  arYard(q, "Smooth Stone"); arShell(q, "Smooth Diorite", "Smooth Stone", 6); q(0, 0, 0, 8, 0, 1, "Smooth Stone"); q(2, 0, 2, 6, 0, 6, "Black Concrete"); q(4, 0, 1, 4, 0, 4, "Green Wool");
  [0, 2, 6, 8].forEach(function (u) { q(u, 1, 0, u, 1, 0, "Chiseled Block of Quartz"); q(u, 2, 0, u, 5, 0, "Block of Quartz"); q(u, 6, 0, u, 6, 0, "Chiseled Block of Quartz"); }); [[1, 1], [7, 1], [1, 7], [7, 7]].forEach(function (c) { q(c[0], 1, c[1], c[0], 6, c[1], "Block of Quartz"); }); q(2, 4, 1, 6, 4, 1, "Block of Gold");
  q(0, 7, 0, 8, 7, 8, "Block of Quartz"); arRoof(q, 4, 4, 0, 8, 8, "Green Bricks", "Green Concrete", false, "Block of Quartz", 0, 8); q(4, 8, 0, 4, 9, 0, "Block of Gold");
  q(3, 1, 5, 5, 1, 5, "Block of Gold"); q(2, 1, 6, 6, 3, 6, "Dark Green Bricks"); q(3, 1, 6, 5, 3, 6, "Block of Iron"); q(4, 2, 6, 4, 2, 6, "Block of Diamond"); q(4, 6, 4, 4, 6, 4, "Glow Lamp"); q(2, 6, 2, 2, 6, 2, "Glow Lamp"); q(6, 6, 2, 6, 6, 2, "Glow Lamp");
}

// ---- East: avenue and Stock Exchange. d: into the depth (0 = first row of columns, x 45), w: to the side of the middle (z 13) ------
function arAvenue(P, s) {                                    // joins the ends of both streets. s: 1 = east, -1 = west
  var z, put = function (a, b, c, d, e, f, n) { P.put(a * s, b, c, d * s, e, f, n); };
  put(37, 1, -3, 41, 5, 29, "Air"); put(37, 0, -3, 41, 0, 29, "Smooth Stone"); put(37, 0, -2, 40, 0, 28, "Gray Concrete"); put(37, 0, 4, 37, 0, 22, "Smooth Stone"); for (z = 5; z < 22; z += 5) put(39, 0, z, 39, 0, z + 1, "White Concrete"); for (z = 11; z <= 15; z += 2) put(38, 0, z, 40, 0, z, "White Concrete");
  [-3, 5, 21, 29].forEach(function (k) { P.lamp(41 * s, k); });
  put(37, 1, 5, 37, 1, 21, "Maple Leaves"); put(37, 1, 12, 37, 1, 14, "Air");
}
function arExchange(P) {
  var q = function (d, y, w, d2, y2, w2, n) { P.put(45 + d, y, 13 + w, 45 + d2, y2, 13 + w2, n); }, m = function (d, y, w, d2, y2, w2, n) { q(d, y, w, d2, y2, w2, n); q(d, y, -w, d2, y2, -w2, n); }, i, H;
  P.clear(42, 3, 58, 23, 24); q(-3, 0, -10, 13, 0, 10, "Smooth Stone"); q(-3, 0, -9, -1, 0, 9, "Smooth Diorite"); q(-3, 0, -1, 1, 0, 1, "Red Wool");
  m(-3, 1, 5, -2, 1, 8, "Smooth Stone"); m(-3, 1, 6, -2, 1, 7, "Grass Block"); m(-3, 2, 6, -2, 2, 7, "Red Tulip"); m(-3, 1, 3, -3, 5, 3, "Maple Fence"); m(-3, 6, 3, -3, 7, 3, "Red Wool"); m(-3, 8, 3, -3, 8, 3, "Block of Gold");      // beds and banners
  // hall
  q(2, 1, -8, 13, 4, 8, "Smooth Diorite"); q(2, 5, -8, 13, 9, 8, "Smooth Diorite"); q(2, 1, -8, 13, 1, 8, "Smooth Stone"); q(2, 9, -8, 13, 9, 8, "Engraved Diorite"); q(3, 1, -7, 12, 9, 7, "Air"); q(3, 0, -7, 12, 0, 7, "Smooth Andesite"); for (i = -6; i <= 6; i += 4) q(3, 0, i, 12, 0, i + 1, "Smooth Diorite"); q(2, 0, -1, 9, 0, 1, "Red Wool");
  [3, 6, 9, 12].forEach(function (d) { m(d, 1, 8, d, 9, 8, "Block of Quartz"); }); [4, 7, 10].forEach(function (d) { m(d, 2, 8, d + 1, 7, 8, "Glass"); }); m(2, 2, 4, 2, 7, 6, "Glass"); m(2, 1, 2, 2, 8, 2, "Block of Quartz"); q(2, 1, -1, 2, 5, 1, "Air"); q(2, 6, -2, 2, 6, 2, "Block of Gold");
  // portico with 6 columns and the triangle above
  [2, 5, 8].forEach(function (w) { m(0, 1, w, 0, 1, w, "Chiseled Block of Quartz"); m(0, 2, w, 0, 7, w, "Block of Quartz"); m(0, 8, w, 0, 8, w, "Chiseled Block of Quartz"); });
  q(0, 9, -9, 1, 9, 9, "Block of Quartz"); q(0, 10, -9, 13, 10, 9, "Smooth Stone"); q(0, 10, -9, 0, 10, 9, "Block of Quartz");
  for (i = 0; i <= 9; i++) { H = 11 + (9 - i >> 1); if (H > 11) m(0, 11, i, 0, H - 1, i, "Smooth Diorite"); m(0, H, i, 2, H, i, (9 - i) % 2 ? "Block of Quartz" : arSlab("White Concrete")); }
  q(0, 12, 0, 0, 13, 0, "Block of Gold"); m(0, 12, 1, 0, 12, 1, "Block of Gold"); m(0, 11, 2, 0, 11, 3, "Lime Neon"); m(0, 11, 4, 0, 11, 4, "Block of Gold");
  // roof, dome
  q(3, 11, -8, 13, 11, 8, "Light Gray Concrete"); m(3, 11, 9, 13, 11, 9, arSlab("White Concrete")); q(13, 11, -9, 13, 11, 9, "Block of Quartz"); P.ball(52, 12, 13, 5, "Smooth Diorite", 99); P.ball(52, 13, 13, 5, "Glass", 99); [[-5, 0], [5, 0], [0, -5], [0, 5], [-4, -3], [4, -3], [-4, 3], [4, 3]].forEach(function (c) { P.put(52 + c[0], 13, 13 + c[1], 52 + c[0], 14, 13 + c[1], "Block of Quartz"); }); P.put(49, 13, 10, 55, 14, 16, "Glow Lamp"); P.ball(52, 14, 13, 5, "Cyan Concrete"); P.put(52, 20, 13, 52, 21, 13, "Block of Quartz"); P.put(52, 22, 13, 52, 23, 13, "Block of Gold");
  // inside: lamps, price board, three counters
  [4, 7, 10].forEach(function (d) { m(d, 9, 5, d, 9, 5, "Glow Lamp"); q(d, 9, 0, d, 9, 0, "Glow Lamp"); }); [5, 9].forEach(function (d) { m(d, 1, 7, d, 8, 7, "Block of Quartz"); });
  q(12, 2, -6, 12, 8, 6, "Black Concrete"); m(12, 1, 0, 12, 1, 6, "Block of Quartz"); m(12, 2, 7, 12, 8, 7, "Block of Gold"); q(12, 9, -6, 12, 9, 6, "Block of Gold");
  [3, 4, 3, 5, 4, 6, 5, 6, 7].forEach(function (h, k) { var w = 5 - k; q(12, h - 1, w, 12, h, w, k === 2 || k === 4 || k === 6 ? "Red Neon" : "Lime Neon"); }); m(12, 2, 6, 12, 2, 6, "White Neon");
  q(9, 1, -1, 9, 1, 1, "Block of Gold"); m(9, 1, 2, 9, 1, 2, "Chiseled Block of Quartz"); q(7, 1, -6, 7, 1, -4, "Blue Concrete"); q(8, 1, -6, 8, 2, -6, "Bookshelf"); q(7, 1, 4, 7, 1, 6, "Orange Concrete"); q(8, 1, 6, 8, 2, 6, "Bookshelf");
}
function arBusiness(P) {                                     // glass tower with a lobby: x -57 .. -45, z 4 .. 22
  var q = function (d, y, w, d2, y2, w2, n) { P.put(-45 - d, y, 13 + w, -45 - d2, y2, 13 + w2, n); }, m = function (d, y, w, d2, y2, w2, n) { q(d, y, w, d2, y2, w2, n); q(d, y, -w, d2, y2, -w2, n); }, f, y;
  P.clear(-58, 3, -42, 23, 34); q(-3, 0, -10, 13, 0, 10, "Smooth Stone"); q(-3, 0, -9, -1, 0, 9, "Light Gray Concrete"); q(-3, 0, -1, 1, 0, 1, "Smooth Andesite");
  m(-3, 1, 5, -2, 1, 8, "White Concrete"); m(-3, 1, 6, -2, 1, 7, "Grass Block"); m(-3, 2, 6, -2, 2, 7, "Allium"); m(-3, 1, 3, -3, 1, 3, "White Concrete"); m(-3, 2, 3, -3, 2, 3, "Glow Lamp");
  // lobby: low and wide
  q(1, 1, -8, 13, 5, 8, "White Concrete"); q(2, 1, -7, 12, 5, 7, "Air"); q(2, 0, -7, 12, 0, 7, "Smooth Diorite"); q(1, 0, -1, 8, 0, 1, "Cyan Wool"); q(1, 1, -7, 1, 4, 7, "Light Blue Glass"); m(1, 1, 4, 1, 4, 4, "White Concrete"); m(1, 1, 2, 1, 4, 2, "Gray Concrete"); q(1, 1, -1, 1, 3, 1, "Air"); q(1, 4, -1, 1, 4, 1, "Cyan Neon"); [3, 6, 9].forEach(function (d) { m(d, 2, 8, d + 1, 4, 8, "Light Blue Glass"); });
  q(-1, 6, -9, 13, 6, 9, "Light Gray Concrete"); q(0, 6, -8, 12, 6, 8, "White Concrete"); m(-1, 1, 8, -1, 5, 8, "Gray Concrete"); m(-1, 1, 3, -1, 5, 3, "Gray Concrete");      // big canopy
  m(1, 7, 7, 12, 7, 8, "Maple Leaves"); m(0, 7, 6, 0, 7, 8, "Maple Leaves");
  // tower: floors of glass with white bands, a darker core at the side
  for (f = 0; f < 5; f++) {
    y = 7 + f * 4; q(2, y, -5, 12, y + 2, 5, f % 2 ? "Light Blue Glass" : "Cyan Glass"); q(3, y, -4, 11, y + 2, 4, "Air"); q(2, y + 3, -5, 12, y + 3, 5, "White Concrete"); q(4, y + 2, -2, 4, y + 2, 2, "Glow Lamp"); q(9, y + 2, -2, 9, y + 2, 2, "Glow Lamp");
    m(2, y, 5, 2, y + 2, 5, "White Concrete"); m(12, y, 5, 12, y + 2, 5, "White Concrete"); m(7, y, 5, 7, y + 2, 5, "White Concrete"); q(2, y, 0, 2, y + 2, 0, "White Concrete");
  }
  q(6, 7, -5, 8, 27, -5, "Gray Concrete"); q(7, 7, -5, 7, 27, -5, "Cyan Neon"); q(6, 7, 5, 8, 27, 5, "Gray Concrete"); q(7, 7, 5, 7, 27, 5, "Cyan Neon");
  q(2, 27, -5, 12, 27, 5, "Light Gray Concrete"); q(3, 27, -4, 11, 27, 4, "Grass Block"); q(2, 28, -5, 12, 28, -5, "Maple Leaves"); q(2, 28, 5, 12, 28, 5, "Maple Leaves"); q(6, 28, -2, 9, 30, 2, "Gray Concrete"); q(5, 31, -3, 10, 31, 3, "White Concrete"); q(7, 32, 0, 7, 34, 0, "Maple Fence"); q(7, 35, 0, 7, 35, 0, "Red Neon");
  // inside: three desks, waiting room
  [3, 7, 11].forEach(function (d) { m(d, 5, 5, d, 5, 5, "Glow Lamp"); q(d, 5, 0, d, 5, 0, "Glow Lamp"); }); q(9, 1, -1, 9, 1, 1, "Red Concrete"); m(9, 1, 2, 9, 1, 2, "White Concrete"); q(12, 1, -4, 12, 4, 4, "Cedar Wood Planks"); q(12, 2, -2, 12, 4, 2, "Gray Concrete"); q(12, 3, -1, 12, 3, 1, "Cyan Neon");
  q(7, 1, -6, 7, 1, -4, "Lime Concrete"); q(8, 1, -7, 9, 3, -7, "Maple Wood Planks"); q(8, 2, -7, 8, 2, -7, "White Concrete"); q(9, 3, -7, 9, 3, -7, "Yellow Concrete"); q(7, 1, 4, 7, 1, 6, "Purple Concrete"); q(8, 1, 7, 9, 2, 7, "Bookshelf"); m(3, 1, 6, 4, 1, 6, arSlab("Cedar"));
}
function arPark(P) {                                         // north: x -36 .. 36, z -28 .. -15
  var put = P.put, i, a, x, z;
  put(-15, 0, -17, 15, 0, -16, "Smooth Sandstone"); P.both(25, 0, -17, 25, 0, -14, "Smooth Sandstone"); put(-29, 0, -17, -15, 0, -16, "Smooth Sandstone"); put(15, 0, -17, 27, 0, -16, "Smooth Sandstone");
  // pond with a bridge
  [[-25, 5], [-24, 7], [-23, 8], [-22, 8], [-21, 7], [-20, 5]].forEach(function (r) { put(-r[1], 0, r[0], r[1], 0, r[0], "Water"); put(-r[1], -1, r[0], r[1], -1, r[0], "Sand"); }); [[-25, 6], [-20, 6], [-23, 9], [-22, 9]].forEach(function (r) { P.both(r[1], 0, r[0], r[1], 0, r[0], "Sand"); });
  put(-1, 0, -19, 1, 0, -18, "Smooth Sandstone"); put(-1, 0, -27, 1, 0, -26, "Smooth Sandstone"); put(-1, 1, -26, 1, 1, -19, arSlab("Cedar")); P.both(2, 1, -26, 2, 1, -19, "Cedar Fence"); [-26, -19].forEach(function (k) { P.both(2, 2, k, 2, 2, k, "Lantern"); });
  // windmill
  x = -23; z = -23; put(x - 3, 0, z - 3, x + 3, 0, z + 3, "Stone Bricks"); put(x - 2, 1, z - 2, x + 2, 3, z + 2, "Messy Stone"); put(x - 2, 4, z - 2, x + 2, 9, z + 2, "White Concrete"); put(x - 1, 1, z - 1, x + 1, 9, z + 1, "Air"); [-2, 2].forEach(function (d) { [-2, 2].forEach(function (e) { put(x + d, 4, z + e, x + d, 9, z + e, "Cedar Log"); }); }); put(x, 1, z + 2, x, 2, z + 2, "Air"); put(x - 2, 6, z - 1, x + 2, 7, z - 1, "Glass"); put(x - 1, 6, z - 1, x + 1, 7, z - 1, "Air"); P.dot(x, 5, z + 2, "Glass");
  put(x - 3, 10, z - 3, x + 3, 10, z + 3, arSlab("Cedar")); for (i = 0; i < 3; i++) put(x - 2 + i, 10 + i, z - 2 + i, x + 2 - i, 10 + i, z + 2 - i, "Dark Red Brick"); P.dot(x, 13, z, arSlab("Red Sandstone Bricks")); put(x, 8, z + 3, x, 8, z + 4, "Cedar Log"); P.dot(x, 9, z, "Lantern");
  for (i = 1; i <= 5; i++) [[i, 0], [-i, 0], [0, i], [0, -i]].forEach(function (d) { P.dot(x + d[0], 8 + d[1], z + 4, "Cedar Wood Planks"); if (i > 1) P.dot(x + d[0] + (d[1] ? (d[1] > 0 ? 1 : -1) : 0), 8 + d[1] + (d[0] ? (d[0] > 0 ? -1 : 1) : 0), z + 4, "White Wool"); });      // sails
  // pavilion
  x = 23; z = -22; put(x - 3, 0, z - 3, x + 3, 0, z + 3, "Smooth Sandstone"); put(x - 2, 0, z - 2, x + 2, 0, z + 2, "White Planks"); [[-3, -3], [3, -3], [-3, 3], [3, 3], [-3, 0], [3, 0], [0, -3]].forEach(function (c) { put(x + c[0], 1, z + c[1], x + c[0], 4, z + c[1], "Block of Quartz"); }); [[-2, -3, -1, -3], [1, -3, 2, -3], [-3, -2, -3, -1], [3, -2, 3, -1], [-3, 1, -3, 2], [3, 1, 3, 2]].forEach(function (c) { put(x + c[0], 1, z + c[1], x + c[2], 1, z + c[3], "Cherry Fence"); });
  put(x - 4, 5, z - 4, x + 4, 5, z + 4, arSlab("Cyan Concrete")); for (i = 0; i < 3; i++) put(x - 3 + i, 5 + i, z - 3 + i, x + 3 - i, 5 + i, z + 3 - i, "Cyan Concrete"); P.dot(x, 8, z, "Block of Gold"); P.dot(x, 5, z, "Glow Lamp"); put(x, 0, z + 4, x, 0, -17, "Smooth Sandstone"); put(-23, 0, -20, -23, 0, -17, "Smooth Sandstone");
  // beds, benches, lamps (no trees in the town: they are in the way)
  P.beds(-12, -18, -6, -18, 0); P.beds(6, -18, 12, -18, 4); P.beds(-20, -18, -17, -18, 2); P.beds(17, -18, 20, -18, 6); P.both(4, 1, -18, 5, 1, -18, arSlab("Cedar")); [-29, -10, 10, 28].forEach(function (k) { P.lamp(k, -15); });
  for (i = 0; i < 40; i++) { a = i * 7919 % 73 - 36; x = i * 104729 % 11 - 28; if (Math.abs(a) > 10 && Math.abs(Math.abs(a) - 23) > 6 && [-33, -13, -15, 14, 13, 32, 33, -28, 29].indexOf(a) < 0) P.dot(a, 1, x, i % 3 ? "Tall Grass" : AR_FLOWER[i % 8]); }
}

// ---- The plans ------------------------------------------------------------------------------------------------------------
var AR_LOTS = [[-34, -12, 1, arTudor, "farm", arFarm], [26, -12, 1, arCabin, "smith", arSmith], [-34, 30, -1, arModern, "bank", arBank], [26, 30, -1, arTown, "", null]];
function arPlan(name) {
  var L = [], P = arPen(L), x, z;
  if (name === "base") {
    [0, 26].forEach(function (s) { arStreet(P, s, true); }); arSquare(P); arTrade(P); arHall(P);
    AR_LOTS.forEach(function (l) { (l[4] && ecDone(l[4]) ? l[5] : l[3])(P.lot(l[0], l[1], l[2])); });
    // hedges and flowers between the plots
    P.both(6, 0, -12, 25, 0, -4, "Grass Block"); P.both(6, 0, 4, 34, 0, 22, "Grass Block"); P.both(6, 0, 30, 25, 0, 38, "Grass Block"); TW_PLOTS.forEach(function (p) { if (p.n < 9) { x = TW_OWN[p.n] ? "Lime Concrete" : "White Concrete"; z = p.z + p.d - 1; P.put(p.x, 0, p.z, p.x + p.w - 1, 0, p.z, x); P.put(p.x, 0, z, p.x + p.w - 1, 0, z, x); P.put(p.x, 0, p.z, p.x, 0, z, x); P.put(p.x + p.w - 1, 0, p.z, p.x + p.w - 1, 0, z, x); } });
    [[20, 4, 22], [25, 31, 37]].forEach(function (r) { P.both(r[0], 1, r[1], r[0], 1, r[2], "Maple Leaves"); });
    P.both(6, 1, -13, 24, 1, -13, "Maple Leaves"); P.both(26, 1, -13, 36, 1, -13, "Maple Leaves"); P.both(25, 0, -13, 25, 0, -4, "Smooth Sandstone"); if (TW.d === 2) arStreet(P, 44, false, 34);
    [0, 26].forEach(function (s) { arGates(P, s); });
  }
  if (name === "farm" || name === "smith" || name === "bank") AR_LOTS.forEach(function (l) { if (l[4] === name) l[5](P.lot(l[0], l[1], l[2])); });
  if (name === "south") { arStreet(P, 44, false, 34); P.both(35, 0, 30, 36, 0, 40, "Smooth Stone"); P.both(6, 0, 39, 34, 0, 40, "Smooth Stone"); }      // with ways from the second street
  if (name === "east") { arAvenue(P, 1); arExchange(P); }
  if (name === "west") { arAvenue(P, -1); arBusiness(P); }
  if (name === "park") arPark(P);
  if (name === "home1" || name === "home2") arHomes(P, name === "home1" ? 72 : 98);
  if (/^way/.test(name)) arWay(P, name.charAt(4) === "e" ? 1 : -1, Number(name.charAt(3)));
  return L;
}
