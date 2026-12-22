// ============================================================================
// 03_camera_blocks.js  -  how a block looks in a calculated photo, from near
// ----------------------------------------------------------------------------
//   camTexel     pattern of a side, 16 x 16 dots: bricks, planks, bark, leaves, grass over dirt, ore ...
//                It fades out where a block gets smaller than a few pixels, so far walls stay calm.
//   camShape     what is not a full cube: slabs, carpets, fences, torches, chests ... = boxes,
//                grass and flowers = two crossed planes with a cut-out
//   camReflect   water shows what is behind it, more at a flat angle
// ============================================================================
var CAM_TEXES = [          // [part of the name, pattern]. First match wins.
  ["grass block", "grass"], [" ore", "ore"], ["leaves", "leaf"], ["leaf", "leaf"], ["bush", "leaf"], ["bookshelf", "shelf"], ["stairs", "plank"], ["chest", "crate"], ["crate", "crate"], ["barrel", "crate"], ["workbench", "crate"], ["crafting", "crate"],
  ["cobble", "cobble"], ["messy", "cobble"], ["mossy stone", "cobble"], ["gravel", "cobble"], ["stone brick", "tiles"], ["bricks", "tiles"], ["brick", "brick"], ["tile", "tiles"], ["engraved", "metal"], ["log", "bark"], ["bark", "bark"], ["plank", "plank"], ["wood", "plank"], ["door", "plank"], ["fence", "plank"], ["slab", "stone"],
  ["hay", "stripes"], ["melon", "stripes"], ["pumpkin", "stripes"], ["cactus", "stripes"], ["block of", "metal"], ["furnace", "metal"], ["glass", "glass"], ["wool", "weave"], ["carpet", "weave"], ["bed", "weave"], ["concrete", "plain"], ["snow", "plain"], ["neon", "plain"], ["quartz", "plain"], ["marble", "stone"],
  ["sand", "soil"], ["dirt", "soil"], ["mud", "soil"], ["farmland", "soil"], ["podzol", "soil"], ["clay", "soil"], ["moss", "soil"], ["stone", "stone"], ["rock", "stone"], ["andesite", "stone"], ["diorite", "stone"], ["granite", "stone"], ["obsidian", "stone"], ["bedrock", "stone"]
];
function camNoise(a, b, c) { var n = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return n - Math.floor(n); }
function camTimes(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }
// b: block, face, p: point that was hit, at: place of the block, w: strength 0..1. -> color
function camTexel(b, face, p, at, w) {
  var base = face === "top" ? b.top : face === "bottom" ? b.bottom : b.side, k = b.tex;
  if (!k || w <= 0.02) return base;
  var side = face === "x" || face === "z", u = face === "x" ? p[2] - at[2] : p[0] - at[0], v = side ? p[1] - at[1] : p[2] - at[2];
  var x = Math.max(0, Math.min(15, Math.floor(u * 16))), y = Math.max(0, Math.min(15, Math.floor(v * 16))), s = at[0] * 3 + at[1] * 5 + at[2] * 7, n = camNoise(x, y, s), c = base, r, q;
  if (k === "grass" && side) {
    r = 12 - Math.floor(camNoise(x, 3, s) * 3.4);
    c = y > r ? camTimes(b.top, 0.84 + n * 0.24) : camTimes(b.bottom, (y === r ? 0.72 : 0.88) + n * 0.24);
  } else if (k === "grass") c = camTimes(base, 0.86 + n * 0.16 + camNoise(x >> 2, y >> 2, s) * 0.14);
  else if (k === "soil") c = camTimes(base, 0.88 + n * 0.17 + camNoise(x >> 2, y >> 1, s) * 0.09);
  else if (k === "stone") c = camTimes(base, 0.87 + camNoise(x >> 2, y >> 1, s) * 0.17 + n * 0.09);
  else if (k === "plain") c = camTimes(base, 0.985 + n * 0.03);
  else if (k === "weave") c = camTimes(base, ((x >> 1) + (y >> 1)) % 2 ? 1.03 : 0.95 + n * 0.03);
  else if (k === "leaf") c = n < 0.24 ? camTimes(base, 0.5) : camTimes(base, 0.8 + n * 0.42);
  else if (k === "ore") {
    q = camNoise(x >> 1, (y >> 1) + 9, s);
    c = q > 0.76 && x > 1 && x < 14 && y > 1 && y < 14 ? camTimes(b.gem, 0.85 + n * 0.3) : camTimes(b.rock, 0.87 + camNoise(x >> 2, y >> 1, s) * 0.17 + n * 0.09);
  } else if (k === "brick" || k === "tiles") {
    var bh = k === "brick" ? 4 : 8, bw = k === "brick" ? 8 : 16, row = Math.floor(y / bh), bx = x + (row % 2) * bw / 2;
    c = y % bh === 0 || bx % bw === 0 ? (k === "brick" ? camMix(base, [196, 188, 178], 0.6) : camTimes(base, 0.62)) : camTimes(base, 0.94 + camNoise(Math.floor(bx / bw) % 2, row, s) * 0.12 + n * 0.05);
  } else if (k === "cobble") {
    var cy = y >> 2, cx = (x + (cy % 2) * 2) % 16 >> 2, ex = (x + (cy % 2) * 2) % 4, ey = y % 4;
    c = ex === 0 || ey === 0 ? camTimes(base, 0.66 + n * 0.14) : camTimes(base, 0.9 + camNoise(cx, cy, s) * 0.26 + (ey === 3 ? 0.06 : 0));
  } else if (k === "plank") {
    r = y >> 2;
    c = camTimes(base, y % 4 === 0 ? 0.68 : (x + r * 5) % 16 === 0 ? 0.76 : 0.95 + camNoise(x >> 2, y, s) * 0.13);
  } else if (k === "bark") {
    if (side) c = camTimes(base, camNoise(x, y >> 3, 1) < 0.28 ? 0.68 : 0.92 + camNoise(x, y >> 2, s) * 0.2);
    else { r = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); c = r > 6.6 ? b.side : camTimes(base, Math.floor(r) % 2 ? 0.86 : 1.05); }
  } else if (k === "crate") c = camTimes(base, x === 0 || y === 0 || x === 15 || y === 15 ? 0.55 : side && y === 10 ? 0.5 : side && x > 6 && x < 9 && y > 7 && y < 12 ? 1.6 : y % 4 === 0 ? 0.8 : 0.96 + n * 0.1);
  else if (k === "metal") c = camTimes(base, x === 0 || y === 15 ? 1.16 : x === 15 || y === 0 ? 0.72 : x === 1 || y === 1 || x === 14 || y === 14 ? 0.93 : 0.98 + ((x + y) % 7 === 0 ? 0.1 : 0));
  else if (k === "stripes") c = camTimes(base, x % 4 === 0 ? 0.72 : 0.94 + n * 0.12);
  else if (k === "shelf" && side) {
    if (y % 8 < 2) c = camTimes(base, 0.9 + n * 0.1);
    else { q = CAM_BOOKS[Math.floor(camNoise(x >> 1, y >> 3, s) * CAM_BOOKS.length)]; c = y % 8 === 7 && camNoise(x >> 1, y >> 3, s + 5) > 0.5 ? [40, 28, 20] : camTimes(q, x % 2 ? 0.8 : 1); }
  }
  return w >= 1 ? c : camMix(base, c, w);
}
var CAM_BOOKS = [[168, 52, 46], [52, 92, 160], [60, 130, 74], [190, 150, 62], [112, 70, 140], [150, 96, 58]];

// ---- Shapes ----------------------------------------------------------------------------------
// Boxes inside the block: [x0, y0, z0, x1, y1, z1]
function camBoxesOf(n) {
  if (n.indexOf("slab") >= 0) return n.indexOf("|top") >= 0 ? [[0, 0.5, 0, 1, 1, 1]] : n.indexOf("|side") >= 0 ? null : [[0, 0, 0, 1, 0.5, 1]];
  if (n.indexOf("stairs") >= 0 || n.indexOf("trapdoor") >= 0 || n.indexOf("door") >= 0) return null;                  // which way they turn is not documented
  if (/carpet|pressure plate|\brail/.test(n)) return [[0, 0, 0, 1, 0.07, 1]];
  if (n.indexOf("torch") >= 0) return [[0.43, 0, 0.43, 0.57, 0.62, 0.57]];
  if (n.indexOf("lantern") >= 0) return [[0.28, 0, 0.28, 0.72, 0.62, 0.72]];
  if (n.indexOf("bookshelf") >= 0 || n.indexOf("bedrock") >= 0) return null;
  if (n.indexOf("chest") >= 0) return [[0.06, 0, 0.06, 0.94, 0.88, 0.94]];
  if (/(^| )bed(\||$)/.test(n)) return [[0, 0.1, 0, 1, 0.56, 1]];
  if (n.indexOf("cactus") >= 0) return [[0.07, 0, 0.07, 0.93, 1, 0.93]];
  if (/\bcake\b/.test(n)) return [[0.07, 0, 0.07, 0.93, 0.5, 0.93]];
  if (/enchanting|workbench table/.test(n)) return [[0, 0, 0, 1, 0.75, 1]];
  return null;
}
// A fence is a post with rails to its neighbors
function camFenceAt(b, x, y, z) {
  var B = [[0.37, 0, 0.37, 0.63, 1, 0.63]], N = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (var i = 0; i < 4; i++) {
    var q = camBlock(blockAt(x + N[i][0], y, z + N[i][1]));
    if (q.skip || q.unloaded || q.cross || q.clear || q.boxes && !q.fence) continue;
    for (var k = 0; k < 2; k++) B.push(N[i][0] ? [N[i][0] > 0 ? 0.6 : 0, 0.36 + k * 0.4, 0.44, N[i][0] > 0 ? 1 : 0.4, 0.54 + k * 0.4, 0.56] : [0.44, 0.36 + k * 0.4, N[i][1] > 0 ? 0.6 : 0, 0.56, 0.54 + k * 0.4, N[i][1] > 0 ? 1 : 0.4]);
  }
  return { top: b.top, side: b.side, bottom: b.bottom, tex: b.tex, clear: 0, boxes: B, fence: true };
}
// Block at a place as the rays need it
function camLoad(x, y, z) { var b = camBlock(blockAt(x, y, z)); return b.fence ? camFenceAt(b, x, y, z) : b; }

// Cut-out of a plant: is there something at (u, v)? 0 = no, 1 = green, 2 = blossom / its own color
function camPlantAt(kind, u, v, s) {
  var c = Math.floor(u * 10), h = camNoise(c, 1, s);
  if (kind === "bars") return Math.floor(u * 8) % 2 ? 2 : 0;
  if (kind === "flower") {
    var dx = u - 0.5, dy = v - 0.66;
    if (dx * dx + dy * dy < 0.034) return 2;
    if (Math.abs(dx) < 0.05 && v < 0.6) return 1;
    return v < 0.3 && Math.abs(Math.abs(dx) - v * 0.6) < 0.06 ? 1 : 0;
  }
  if (kind === "mushroom") return v > 0.3 && v < 0.6 && Math.abs(u - 0.5) < 0.27 ? 2 : v <= 0.3 && Math.abs(u - 0.5) < 0.08 ? 3 : 0;
  if (kind === "tall") return v < 0.96 && c % 2 === 0 ? 2 : v > 0.5 && camNoise(c, Math.floor(v * 8), s) > 0.6 ? 2 : 0;
  return v < 0.34 + h * 0.58 && (c % 2 === 0 || v < 0.3 + h * 0.3) ? 2 : 0;       // blades of grass
}
var CAM_STEM = [74, 128, 48];
// Ray against a shape inside block (x, y, z); t0, t1 = where the ray enters and leaves the block. { t, face, c } or null
function camShape(b, o, d, x, y, z, t0, t1) {
  var best = null, i;
  if (b.cross) {
    for (i = 0; i < 2; i++) {
      var e = i ? d[0] + d[2] : d[0] - d[2];
      if (Math.abs(e) < 1e-6) continue;
      var t = i ? (x + 1 + z - o[0] - o[2]) / e : (x - z - o[0] + o[2]) / e;
      if (t < t0 || t > t1 || best && t >= best.t) continue;
      var u = o[0] + d[0] * t - x, v = o[1] + d[1] * t - y, m = camPlantAt(b.cross, u, v, x * 3 + z * 7);
      if (m) best = { t: t, face: "plant", c: camTimes(m === 1 ? CAM_STEM : m === 3 ? [226, 216, 200] : b.top, m === 2 && b.cross !== "flower" ? 0.7 + v * 0.42 : 1) };
    }
    return best;
  }
  for (i = 0; i < b.boxes.length; i++) {
    var B = b.boxes[i], lo = -1e9, hi = 1e9, face = "x", ok = true, P = [x, y, z];
    for (var a = 0; a < 3 && ok; a++) {
      var n = P[a] + B[a] - o[a], f = P[a] + B[a + 3] - o[a];
      if (Math.abs(d[a]) < 1e-9) { if (n > 0 || f < 0) ok = false; continue; }
      n /= d[a]; f /= d[a];
      if (n > f) { var q = n; n = f; f = q; }
      if (n > lo) { lo = n; face = a === 0 ? "x" : a === 2 ? "z" : d[1] > 0 ? "bottom" : "top"; }
      hi = Math.min(hi, f);
      if (lo > hi) ok = false;
    }
    if (ok && lo >= t0 - 1e-6 && (!best || lo < best.t)) best = { t: lo, face: face };
  }
  return best;
}

// ---- Water ------------------------------------------------------------------------------------
// c = what is seen through the water, t = distance of its surface. -> with the mirror picture on it
function camReflect(job, d, t, c) {
  var p = [job.o[0] + d[0] * t, job.o[1] + d[1] * t + 0.01, job.o[2] + d[2] * t], w = 0.02 * Math.min(1, 6 / t), pass = job.pass;
  var r = camDir([0, 0, 0], [d[0] + w * Math.sin(p[0] * 5 + p[2] * 3), -d[1] + w * Math.sin(p[2] * 6 - p[0] * 2), d[2] + w * Math.sin(p[0] * 3 - p[2] * 7)]);
  if (r[1] < 0.01) r[1] = 0.01;
  var h = camRay(job, p, r, 26), m = h.block ? camBlockColor(h.block, h.face, h.t, job, h.at) : camSky(r[1], r, job.sun);
  job.pass = pass;
  return camMix(c, m, 0.05 + 0.75 * Math.pow(1 - Math.min(1, Math.abs(d[1])), 4));
}
