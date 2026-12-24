// ============================================================================
// 03_camera_engine.js  -  HD PHOTO ENGINE (used by CAMERA, GALLERY and a later SNS app)
// ----------------------------------------------------------------------------
// Bloxd has no screenshot API. A calculated photo is 72 x 48 = 3456 pixels: one ray per pixel goes from
// the eyes through the finder, block by block, until it meets a block, a player or a mob; pixels on an
// edge get two rays more, so edges are smooth. Block patterns, plants, slabs, water: 03_camera_blocks.js
// The finder is a real 3:2 hole in the phone, so the photo shows what is seen through it.
//   side of the block  top 1.15, side X 0.95, side Z 0.85, bottom 0.70
//   sky                deep blue at the top -> nearly white at the horizon (angle of the ray)
//   haze               far blocks fade into the sky: 35 % at 60 blocks
//   players and mobs   boxes for head, body, arms, legs and the thing in the hand; names -> subjects
//   glass and water    let the color behind shine through; water is a mirror at a flat angle
//   sun                a second ray to the sun = shadows of trees, houses, people; darker corners
// The shutter is there at once: the photo is calculated in the background (CAM_JOBS), some pixels per
// tick; brakes for slow moments: CAM_READS_PER_TICK, CAM_MS_PER_TICK.
// The game's own picture in full screen (the better one, when the player is near): 03_camera_real.js
//
// Saved photo (about 4.5 KB): PD(pid).photos, newest first <-> player data "phone_photo_0" ... "_7", one photo each
// (photos of older versions: JSON list in "phone_photos_hd")
//   { id, w: 72, h: 48, pal: "rrggbbrrggbb..." (palette), px: "aab..." (one letter per pixel = place
//     in the palette), filter, mode, zoom, subjects: [names], dist: [blocks], pos: [x, y, z], time, fav,
//     real: { o: [camera], d: [direction], f: height of the view in degrees, who: [{ p, h, c: skin parts | m: mob }] } }
//
// For other apps:  getPlayerPhotos(playerId)  buildPhotoRichText(photo)  photoColors(photo)
//   drawPhoto(ui, photo, x, y, w, opt)  openRealPhoto(playerId, photo)
//   openSnsComposerWithPhoto(playerId, photo)  PHOTO_HOOKS { saved, deleted, share }
// ============================================================================
var CAM_FILTERS = ["NORMAL", "MONO", "SEPIA", "VIVID", "SUNSET", "NIGHT"];
var CAM_ZOOMS = [1, 1.5, 2, 3, 5];
var CAM_TIMERS = [0, 3, 5];
var CAM_SELFIE_FOV = 46;                    // degrees at 1.0x

// ---- Colors ------------------------------------------------------------------------
function camRgb(hex) { var v = parseInt(hex.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; }
function camHex(c) {
  var r = Math.max(0, Math.min(255, Math.round(c[0]))), g = Math.max(0, Math.min(255, Math.round(c[1]))), b = Math.max(0, Math.min(255, Math.round(c[2])));
  return "#" + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}
function camMix(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }

// Dye colors (wool, concrete, clay, glass, carpet ...); longer names first
var CAM_DYES = [["light blue", "#4fb6e6"], ["light gray", "#a9acb2"], ["light grey", "#a9acb2"], ["white", "#eef0f2"], ["gray", "#5b6066"], ["grey", "#5b6066"],
  ["black", "#1f1f25"], ["brown", "#7a4c2c"], ["red", "#b7302c"], ["orange", "#f0801e"], ["yellow", "#f5cd2e"], ["lime", "#7dc920"], ["green", "#4d7b26"],
  ["cyan", "#1c929a"], ["blue", "#3b49b2"], ["purple", "#8035b5"], ["magenta", "#c54dbd"], ["pink", "#f1a1b9"]];
// Wood: leaves, planks, log
var CAM_WOODS = {
  "autumn maple": ["#d9772b", "#b98a54", "#74553a"], "autumn aspen": ["#e2b340", "#d8c48a", "#d9d5c6"], maple: ["#5c9a34", "#b98a54", "#74553a"], pine: ["#2f6a3b", "#7b5733", "#5a4028"],
  spruce: ["#2f6a3b", "#7b5733", "#5a4028"], plum: ["#80497e", "#8c5663", "#5c3c44"], cedar: ["#3f703c", "#b1643b", "#6e4a34"], aspen: ["#80b24b", "#d8c48a", "#d9d5c6"],
  jungle: ["#3c8b2b", "#a97948", "#6a5030"], elm: ["#4f8a34", "#9a7048", "#6a4c34"], palm: ["#6fae3a", "#c89a60", "#8a6a48"], pear: ["#8abb48", "#d0a070", "#84603e"],
  cherry: ["#f2a7c9", "#e1aaa2", "#6b3c3c"], mango: ["#5b9b34", "#d89a4a", "#7a5636"], oak: ["#4f8f35", "#b08a50", "#6b5232"], birch: ["#7dab4a", "#d6c588", "#dcdad0"]
};
// Metals and gems: "Block of X", "X Ore", "X Block"
var CAM_GEMS = [["coal", "#26262a"], ["iron", "#d8d8dc"], ["copper", "#c8744a"], ["gold", "#f5cd3a"], ["diamond", "#5be3e0"], ["emerald", "#2fd062"], ["lapis", "#2c50c9"], ["moonstone", "#8f9cf5"],
  ["lunite", "#d6dcff"], ["comet", "#6fd3ff"], ["voltite", "#f0e040"], ["uranium", "#66e044"], ["ruby", "#e03050"], ["amethyst", "#9a5fd8"], ["quartz", "#ece6de"], ["titanium", "#9aa4b0"]];
// Everything else: [part of the name, color, kind]. First match wins, so special names come first.
// kind: "g" = glows (no shadow), "p" = plant (half see-through), a number = see-through glass / water
var CAM_BLOCKS = [
  ["lava", "#f4661c", "g"], ["magma", "#c4501e", "g"], ["fire", "#ff9a2a", "g"], ["torch", "#ffd070", "g"], ["lantern", "#ffd98a", "g"], ["lamp", "#ffe6a8", "g"], ["glow", "#ffe89a", "g"], ["beacon", "#a8f4ff", "g"], ["portal", "#8a3ad8", "g"],
  ["water", "#2f6fd6", 0.22], ["cloud", "#f7fafc"],
  ["mossy", "#6f8361"], ["ice", "#a9d2f5"], ["snow", "#f4f8fb"], ["red sandstone", "#ba652f"], ["red sand", "#c36c32"], ["sandstone", "#d9c68f"], ["sand", "#e3d6a3"],
  ["grass block", "#6fb03f"], ["farmland", "#6b492d"], ["mud", "#5b4537"], ["dirt", "#8b6341"], ["podzol", "#6d4c2a"], ["gravel", "#8d857f"],
  ["mushroom block", "#b0483a"], ["mushroom", "#b9563f", "p"], ["cactus", "#4d8c3b"], ["pumpkin", "#d9801e"], ["melon", "#6b9b2d"], ["hay", "#cba932"], ["moss", "#64883a"], ["bamboo", "#8fae3c", "p"],
  ["dandelion", "#f5d63a", "p"], ["poppy", "#d8342c", "p"], ["rose", "#d8342c", "p"], ["tulip", "#e8703a", "p"], ["daisy", "#f2f2ea", "p"], ["orchid", "#4fb6e6", "p"], ["flower", "#e87ab0", "p"], ["sunflower", "#f5c62e", "p"],
  ["wheat", "#d3b445", "p"], ["seeds", "#6fae3a", "p"], ["crop", "#8aae3c", "p"], ["fern", "#4f8f3a", "p"], ["vine", "#4a8432", "p"], ["grass", "#64a23d", "p"], ["sapling", "#5c9a34", "p"], ["bush", "#4f8a35", "p"], ["kelp", "#3c7a4a", "p"], ["coral", "#e0607a"], ["cobweb", "#e6e9ec", "p"],
  ["obsidian", "#1d1731"], ["bedrock", "#3b3b40"], ["darkstone", "#4b4b54"], ["blackstone", "#2c2930"], ["yellowstone", "#cbb344"], ["deepslate", "#46464c"], ["andesite", "#8b8d8b"], ["diorite", "#c9c9ca"], ["granite", "#9d6b59"], ["limestone", "#cfc7ae"], ["marble", "#e8e6e2"], ["basalt", "#4a4a50"],
  ["stone brick", "#7b7c7f"], ["messy stone", "#7d7d80"], ["cobble", "#7d7d80"], ["smooth stone", "#a1a3a7"], ["stone", "#898b8f"], ["rock", "#85868a"], ["brick", "#9b5344"], ["baked clay", "#96603f"], ["terracotta", "#96603f"], ["clay", "#a3a9b5"], ["concrete", "#9c9fa3"],
  ["bookshelf", "#a07a48"], ["chest", "#a9772f"], ["crate", "#a9803f"], ["barrel", "#8a6238"], ["workbench", "#a06f42"], ["crafting", "#a06f42"], ["furnace", "#6d6d71"], ["anvil", "#48484e"], ["enchanting", "#7a2a3a"], ["board", "#b28c5a"], ["sign", "#b28c5a"], ["ladder", "#a8844e", "p"], ["rail", "#8a7a66", "p"], ["bed", "#c23a3a"], ["tnt", "#d8402c"], ["sponge", "#cdc44a"], ["slime", "#7cc85a"], ["honey", "#eda32a"], ["bone", "#e3dfc8"], ["bread", "#c08a44"], ["cake", "#f3ece2"], ["code", "#3a4a7a"], ["press", "#8a8c90"],
  ["glass", "#d3ebf5", 0.72], ["wool", "#eceef0"], ["iron bars", "#a8acb2", "p"], ["chain", "#70747c", "p"], ["fence", "#a57c4a"], ["door", "#9a7142"], ["wood", "#a57c4a"], ["log", "#74553a"], ["plank", "#b08a50"], ["leaves", "#4f8f35"], ["leaf", "#4f8f35"]
];
var CAM_BLOCK_CACHE = {};
var CAM_EMPTY = { skip: true };
// Block name -> { top, side, bottom: [r,g,b], glow, clear: 0..1 (how much of the color behind shows) }, or skip = air
function camBlock(name) {
  var c = CAM_BLOCK_CACHE[name];
  if (c) return c;
  var n = String(name).toLowerCase(), i, col = null, kind = null, k, gem = null, rock = null;
  if (!n || n === "air" || n.indexOf("invisible") >= 0 || n.indexOf("barrier") >= 0) return (CAM_BLOCK_CACHE[name] = CAM_EMPTY);
  if (n === "unloaded") return (CAM_BLOCK_CACHE[name] = { unloaded: true });
  var side = null, bottom = null, dye = null, dyed = /wool|concrete|clay|terracotta|glass|carpet|chalk|paint|bed$|banner|balloon|plastic|tile|neon/.test(n);
  for (i = 0; dyed && i < CAM_DYES.length && !dye; i++) if (n.indexOf(CAM_DYES[i][0]) >= 0) dye = camRgb(CAM_DYES[i][1]);
  if (dye) {
    col = /clay|terracotta/.test(n) ? camMix(dye, camRgb("#96603f"), 0.42) : /concrete/.test(n) ? camMix(dye, [0, 0, 0], 0.06) : dye;
    if (n.indexOf("glass") >= 0) kind = 0.55;
    if (n.indexOf("neon") >= 0) kind = "g";
  }
  if (!col && (/ ore|^block of| block$|^raw /.test(n))) {
    for (i = 0; i < CAM_GEMS.length && !col; i++) if (n.indexOf(CAM_GEMS[i][0]) >= 0) {
      col = camRgb(CAM_GEMS[i][1]);
      if (n.indexOf(" ore") >= 0) { gem = col; rock = camRgb(n.indexOf("dark") >= 0 ? "#4b4b54" : "#898b8f"); col = camMix(rock, gem, 0.3); }
    }
  }
  if (!col && /leaves|leaf|plank|log|wood|sapling|door|fence|stairs|slab|trapdoor|bark/.test(n)) {
    for (k in CAM_WOODS) if (!col && n.indexOf(k) >= 0) {
      var w = CAM_WOODS[k], leaf = /leaves|leaf|sapling/.test(n), log = /log|bark/.test(n);
      col = camRgb(leaf ? w[0] : log ? w[2] : w[1]);
      if (log && n.indexOf("bark") < 0) { side = col; bottom = col = camRgb(w[1]); }
      if (n.indexOf("sapling") >= 0) kind = "p";
    }
  }
  for (i = 0; !col && i < CAM_BLOCKS.length; i++) if (n.indexOf(CAM_BLOCKS[i][0]) >= 0) { col = camRgb(CAM_BLOCKS[i][1]); kind = CAM_BLOCKS[i][2] || null; }
  for (i = 0; !col && i < CAM_DYES.length; i++) if (n.indexOf(CAM_DYES[i][0]) >= 0) col = camRgb(CAM_DYES[i][1]);
  if (!col) {                                                     // unknown block: a calm color of its own (always the same)
    var h = 7;
    for (i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) % 9973;
    col = [120 + h % 50, 116 + (h >> 3) % 46, 108 + (h >> 6) % 50];
  }
  if (n.indexOf("grass block") >= 0) { side = [118, 126, 66]; bottom = camRgb("#8b6341"); }
  c = { top: col, side: side || col, bottom: bottom || col, glow: kind === "g", clear: typeof kind === "number" ? kind : 0, tex: null, gem: gem, rock: rock };
  for (i = 0; i < CAM_TEXES.length && !c.tex; i++) if (n.indexOf(CAM_TEXES[i][0]) >= 0) c.tex = CAM_TEXES[i][1];
  if (c.tex === "ore" && !gem) c.tex = "stone";
  if (kind === "p") c.cross = /bars|chain|ladder/.test(n) ? "bars" : /mushroom/.test(n) ? "mushroom" : /bamboo|vine|kelp|cobweb/.test(n) ? "tall" : /flower|poppy|rose|tulip|daisy|orchid|dandelion|peony|lily|bell/.test(n) ? "flower" : "grass";
  else if (!c.clear) c.boxes = camBoxesOf(n);
  if (/fence/.test(n) && n.indexOf("gate") < 0) c.fence = true;
  if (n.indexOf("water") >= 0) c.water = true;
  return (CAM_BLOCK_CACHE[name] = c);
}

// ---- Sky, light, haze ------------------------------------------------------------------
var CAM_SKY_LOW = [222, 238, 248], CAM_SKY_MID = [128, 186, 238], CAM_SKY_HIGH = [48, 112, 204];
var CAM_LIGHT = { top: 1.15, bottom: 0.7, x: 0.95, z: 0.85, plant: 1.05 };      // finder: only by the side of the block that was hit
// Photo: light of the sky from everywhere (a little blue) + light of the sun (warm), where nothing is in its way
var CAM_SKYLIGHT = { top: 0.6, x: 0.66, z: 0.66, bottom: 0.46, plant: 0.66 };
function camLight(face, sun, f) {                                   // sun: 0..1 = how directly the sun shines on it, f: darker corners
  var s = CAM_SKYLIGHT[face], q = sun * 0.74;
  return [(s * 0.91 + q * 1.1) * f, (s * 0.99 + q * 1.0) * f, (s * 1.13 + q * 0.84) * f];
}
var CAM_FOG = 0.35;                                                 // part of the sky color at CAM_RANGE
function camSky(dy, d, sun) {                                       // dy = height of the direction (-1..1); d: whole direction, for clouds and the light around the sun
  var a = Math.asin(Math.max(0, Math.min(1, dy))) * 2 / Math.PI;    // 0 = horizon, 1 = straight up
  var c = a < 0.3 ? camMix(CAM_SKY_LOW, CAM_SKY_MID, a / 0.3) : camMix(CAM_SKY_MID, CAM_SKY_HIGH, Math.min(1, (a - 0.3) / 0.55));
  if (!d) return c;
  sun = sun || CAM_SUN;
  var s = d[0] * sun[0] + d[1] * sun[1] + d[2] * sun[2], k = PHONE_CONFIG.CAM_CLOUDS ? camCloud(d) : null;
  if (k) c = camMix(c, [255 - k[1] * 46, 255 - k[1] * 38, 255 - k[1] * 26], k[0]);
  return s > 0.8 ? camMix(c, [255, 250, 232], Math.pow(s, 40) * 0.5 + (s > 0.9985 ? 0.5 : 0)) : c;      // glow around the sun, the sun itself
}
// Clouds: soft noise on a plane high above. -> null or [how much of the sky is hidden, how dark: thick clouds are gray below]
function camPuff(x, y) {                                             // smooth noise 0..1
  var a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  return (camNoise(a, b, 9) * (1 - u) + camNoise(a + 1, b, 9) * u) * (1 - v) + (camNoise(a, b + 1, 9) * (1 - u) + camNoise(a + 1, b + 1, 9) * u) * v;
}
function camCloud(d) {
  if (d[1] < 0.03) return null;
  var x = d[0] / (d[1] + 0.12) * 1.5 + 3.7, y = d[2] / (d[1] + 0.12) * 1.5 + 8.1, n = camPuff(x, y) * 0.54 + camPuff(x * 2.1, y * 2.1) * 0.26 + camPuff(x * 4.3, y * 4.3) * 0.13 + camPuff(x * 9, y * 9) * 0.07;
  var k = Math.max(0, Math.min(1, (n - 0.5) / 0.2)) * Math.min(1, (d[1] - 0.03) / 0.12);
  return k > 0 ? [k * k * (3 - 2 * k) * 0.92, Math.max(0, Math.min(1, (n - 0.6) / 0.25))] : null;
}
// light: number, or [r, g, b]
function camShadeAt(c, light, t, job) {
  var L = typeof light === "number" ? [light, light, light] : light, f = job.flash && t < 10 ? 0.14 * (1 - t / 10) : 0;             // the flash reaches near things
  c = [Math.min(255, c[0] * (L[0] + f)), Math.min(255, c[1] * (L[1] + f)), Math.min(255, c[2] * (L[2] + f))];
  return camMix(c, CAM_SKY_LOW, CAM_FOG * Math.min(1, t / job.range));
}

// Like a lens and film: a little more contrast, natural colors (very strong ones are calmed down), corners a little darker. u, v: -0.5..0.5
function camTone(c, u, v) {
  var l = c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114, k = 1 - PHONE_CONFIG.CAM_VIGNETTE * Math.pow((u * u + v * v) * 2, 1.4), hi = Math.max(c[0], c[1], c[2], 1), s = 1.08 - 0.5 * Math.max(0, 1 - Math.min(c[0], c[1], c[2]) / hi - 0.5), out = [0, 0, 0];
  for (var i = 0; i < 3; i++) { var q = Math.max(0, Math.min(1, (l + (c[i] - l) * s) / 255)); out[i] = (q + (q * q * (3 - 2 * q) - q) * 0.3) * 255 * k; }
  return out;
}

// ---- Filters (applied to the finished colors, before saving) ---------------------------
function camFilter(name, c) {
  var l = c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114;
  if (name === "MONO") { l = 128 + (l - 128) * 1.12; return [l, l, l]; }
  if (name === "SEPIA") return [l * 0.98 + 14, l * 0.84 + 6, l * 0.62];          // old paper
  if (name === "VIVID") { var v = [0, 0, 0]; for (var i = 0; i < 3; i++) v[i] = 128 + (l + (c[i] - l) * 1.65 - 128) * 1.1; return v; }
  if (name === "SUNSET") return [c[0] * 1.02 + 26, c[1] * 0.8 + 12, c[2] * 0.58 + 10];      // low, warm light
  if (name === "NIGHT") return [l * 0.18, 34 + l * 0.86, l * 0.26 + 6];
  return c;
}

// ---- Players and mobs as boxes -----------------------------------------------------------
// part = [center offset forward, center height, half width, half height, half length, color, offset to the right]
// people: 0 leg, 1 body, 2 head, 3 hair, 4 leg, 5 and 6 arms, 7 thing in the hand
function camHash(s) { var h = 5; s = String(s); for (var i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) % 65521; return h; }
var CAM_SHIRTS = ["#d84a3a", "#3a7ad8", "#38a858", "#e0a030", "#8a4ac8", "#28a8a8", "#e070a0", "#5a6270", "#c8c8cc", "#384a7a"];
var CAM_HAIRS = ["#3a2a1e", "#1e1a1a", "#7a5030", "#c89a50", "#5a3428"];
function camPersonParts(id, face, hair, shirt, legs) {
  var h = typeof id === "number" ? id : camHash(id);
  legs = legs || "#2f3f66"; shirt = shirt || CAM_SHIRTS[h % CAM_SHIRTS.length];
  return [[0, 0.36, 0.115, 0.36, 0.13, legs, -0.12], [0, 1.05, 0.24, 0.34, 0.14, shirt, 0],
          [0.02, 1.58, 0.23, 0.2, 0.23, face || "#eebd96", 0], [0, 1.76, 0.25, 0.07, 0.26, hair || CAM_HAIRS[(h >> 4) % CAM_HAIRS.length], 0],
          [0, 0.36, 0.115, 0.36, 0.13, legs, 0.12], [0, 1.04, 0.085, 0.33, 0.1, pShade(shirt, 0.92), -0.33], [0, 1.04, 0.085, 0.33, 0.1, pShade(shirt, 0.92), 0.33]];
}
// The thing a player holds: a block is a small cube, a tool a stick with its metal
function camHeldPart(name) {
  var n = String(name).toLowerCase(), c = camBlock(name), i;
  if (c.skip) return null;
  if (!/sword|axe|shovel|hoe|bow|rod|stick|gun|spear|knife/.test(n)) return [0.2, 0.78, 0.11, 0.11, 0.11, camHex(c.top), 0.33];
  for (i = 0; i < CAM_GEMS.length; i++) if (n.indexOf(CAM_GEMS[i][0]) >= 0) return [0.34, 0.9, 0.03, 0.05, 0.3, CAM_GEMS[i][1], 0.33];
  return [0.34, 0.9, 0.03, 0.05, 0.3, n.indexOf("stone") >= 0 ? "#8a8c90" : "#8a6238", 0.33];
}
// four-legged: body color, head color, leg color, size, tall
function camBeastParts(body, head, legs, s) {
  return [[-0.1 * s, 0.62 * s, 0.28 * s, 0.26 * s, 0.45 * s, body], [0.48 * s, 0.86 * s, 0.2 * s, 0.2 * s, 0.2 * s, head], [0, 0.18 * s, 0.24 * s, 0.18 * s, 0.4 * s, legs]];
}
var CAM_MOBS = [            // [part of the type name, parts]
  ["pig", camBeastParts("#f0a0a8", "#f4b0b6", "#d88890", 0.95)], ["cow", camBeastParts("#5a4030", "#4a3428", "#d8d0c4", 1.25)], ["sheep", camBeastParts("#f0efe8", "#d9c0a4", "#cdb49a", 1.1)],
  ["horse", camBeastParts("#8a5c34", "#7a5030", "#4a3424", 1.5)], ["deer", camBeastParts("#a8733f", "#a8733f", "#7a5434", 1.35)], ["wolf", camBeastParts("#a8a8ac", "#b8b8bc", "#8a8a90", 0.95)], ["wildcat", camBeastParts("#c89a50", "#d0a45c", "#a87c3c", 0.8)],
  ["bear", camBeastParts("#5c3e2a", "#5c3e2a", "#46301f", 1.5)], ["stag", camBeastParts("#a8733f", "#a8733f", "#7a5434", 1.4)], ["gorilla", camBeastParts("#2e2e34", "#3a3a40", "#26262c", 1.5)],
  ["golem", [[0, 0.5, 0.35, 0.5, 0.25, "#77787c"], [0, 1.5, 0.6, 0.55, 0.35, "#8a8c90"], [0.05, 2.3, 0.3, 0.27, 0.3, "#9a9ca0"]]],
  ["frost", camPersonParts("frost", "#a8d8f0", "#e8f6ff", "#6aa8d0", "#4a7aa8")], ["skeleton", camPersonParts("skeleton", "#e4e2d8", "#d4d2c8", "#c8c6bc", "#b8b6ac")], ["knight", camPersonParts("knight", "#7a9a6a", "#8a8e96", "#8a8e96", "#5a5e66")],
  ["zombie", camPersonParts("zombie", "#6a9a5a", "#3c5a34", "#3a7a8a", "#3a4a7a")], ["draugr", camPersonParts("draugr", "#7a9a6a", "#4a4a40", "#5a5046", "#46403a")], ["", camBeastParts("#a08468", "#b0947a", "#7a6450", 1.05)]
];
function camMobParts(type) { var n = String(type).toLowerCase(); for (var i = 0; i < CAM_MOBS.length; i++) if (n.indexOf(CAM_MOBS[i][0]) >= 0) return CAM_MOBS[i][1]; }

// Where somebody is and looks. Inside one tick the game is asked only once (TICK_MEMO), many parts of the phone need it
var TICK_MEMO = null;
function tickMemo(kind, id, ask) {
  var k = kind + id, v;
  if (TICK_MEMO && TICK_MEMO[k] !== undefined) return TICK_MEMO[k];
  try { v = ask(id) || null; } catch (e) { v = null; }              // null: somebody who just left
  if (TICK_MEMO) TICK_MEMO[k] = v;
  return v;
}
function camPos(id) { return tickMemo("p", id, function (q) { return api.getPosition(q); }); }
function camSee(id) { return tickMemo("d", id, function (q) { return api.getPlayerFacingInfo(q); }); }
// All mobs of the world, without the ones that only stand in a real photo (CAM_COPY)
var CAM_COPY = {};
function camMobs() { return (apiTry("getMobIds") || []).filter(function (id) { return !CAM_COPY[id]; }); }
// Everybody near a point: [{ id, name, mob, pos, fwd: [x, z], parts, tall }], nearest first
function camEntities(center, range, self) {
  var out = [], i, ids = onlineIds();
  var add = function (id, mob) {
    var p = camPos(id);
    if (!p) return;
    var dx = p[0] - center[0], dy = p[1] + 0.9 - center[1], dz = p[2] - center[2], d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d > range) return;
    var f = mob ? null : camSee(id), fx = 0, fz = 1, l;
    if (f && f.dir) { l = Math.sqrt(f.dir[0] * f.dir[0] + f.dir[2] * f.dir[2]) || 1; fx = f.dir[0] / l; fz = f.dir[2] / l; }
    var type = mob ? apiTry("getEntityType", id) : null;
    if (mob) { try { l = api.getEntityRotation(id)[1]; if (isFinite(l)) { fx = Math.sin(l); fz = Math.cos(l); } } catch (e) {} }
    var parts = mob ? camMobParts(type || "") : camPersonParts(id), tall = 0, held = mob || typeof api.getHeldItem !== "function" ? null : apiTry("getHeldItem", id);
    held = held && held.name && !/smartphone|^phone/i.test(held.name) ? String(held.name) : null;
    var thing = held && camHeldPart(held);
    if (thing) parts.push(thing);
    for (var k = 0; k < parts.length; k++) tall = Math.max(tall, parts[k][1] + parts[k][3]);
    out.push({ id: id, name: mob ? String(type || pname(id)) : pname(id), mob: mob, self: id === self, pos: p, fwd: [fx, fz], up: f && f.dir ? f.dir[1] : 0, held: held, parts: parts, tall: tall, dist: d });
  };
  for (i = 0; i < ids.length; i++) add(ids[i], false);
  var mobs = camMobs();
  for (i = 0; i < mobs.length && i < 300; i++) add(mobs[i], true);
  out.sort(function (a, b) { return a.dist - b.dist; });
  return out;
}
// Ray against the boxes of one player / mob: { t, c } or null
function camHitEntity(e, o, d) {
  var best = null, F = e.fwd, x = o[0] - e.pos[0], y = o[1] - e.pos[1], z = o[2] - e.pos[2], m = e.tall / 2, s = -(x * d[0] + (y - m) * d[1] + z * d[2]);
  var ax = x + d[0] * s, ay = y - m + d[1] * s, az = z + d[2] * s;
  if (ax * ax + ay * ay + az * az > e.tall * e.tall * 0.55) return null;       // far off
  // the ray as the body sees it: [right, up, forward]
  var O = [x * F[1] - z * F[0], y, x * F[0] + z * F[1]], D = [d[0] * F[1] - d[2] * F[0], d[1], d[0] * F[0] + d[2] * F[1]];
  for (var i = 0; i < e.parts.length; i++) {
    var q = e.parts[i], t = pRayBox(O, D, [q[6] || 0, q[1], q[0]], q[2], q[3], q[4]);
    if (t >= 0 && (!best || t < best.t)) best = { t: t, part: i, c: q[5], light: 1, q: q };
  }
  if (best) {                                                         // light by the side of the box
    var X = O[0] + D[0] * best.t - (best.q[6] || 0), Y = O[1] + D[1] * best.t, Z = O[2] + D[2] * best.t - best.q[0], h = Y - best.q[1];
    var up = Math.abs(h) > best.q[3] - 0.002, over = !up && Math.abs(X) > best.q[2] - 0.002;
    best.light = up ? (h > 0 ? 1.12 : 0.7) : over ? 0.86 : Z > 0 ? 1.02 : 0.9;
    X = X > 0 ? 1 : -1; Z = Z > 0 ? 1 : -1;                              // side of the body as a direction in the world
    best.n = up ? [0, h > 0 ? 1 : -1, 0] : over ? [F[1] * X, 0, -F[0] * X] : [F[0] * Z, 0, F[1] * Z]; best.y = Y;
    if (!e.mob && (best.part === 5 || best.part === 6) && Y < 0.86) best.c = e.parts[2][5];        // hands
    if (!e.mob && (best.part === 0 || best.part === 4) && Y < 0.13) best.c = "#2b2b30";            // shoes
  }
  // the face is only on the front of the head; from behind there is hair
  if (best && !e.mob && best.part === 2) {
    if (d[0] * e.fwd[0] + d[2] * e.fwd[1] > 0.2) best.c = e.parts[3][5];
    else {                                                            // eyes
      var hx = o[0] + d[0] * best.t - e.pos[0], hz = o[2] + d[2] * best.t - e.pos[2], hy = o[1] + d[1] * best.t - e.pos[1] - e.parts[2][1];
      var side = Math.abs(hx * e.fwd[1] - hz * e.fwd[0]), front = hx * e.fwd[0] + hz * e.fwd[1];
      if (front > 0.18 && side > 0.055 && side < 0.145 && Math.abs(hy - 0.01) < 0.045) best.c = "#2a2a34";
    }
  }
  return best;
}

// ---- Rays --------------------------------------------------------------------------------
// Walks from block to block (never skips one, never reads one twice) until something solid.
// Returns { t, face, block, at, c: color of a plant } or { t: range } for the sky; list of see-through blocks in job.pass.
function camRay(job, o, d, range) {
  var x = Math.floor(o[0]), y = Math.floor(o[1]), z = Math.floor(o[2]);
  var sx = d[0] > 0 ? 1 : -1, sy = d[1] > 0 ? 1 : -1, sz = d[2] > 0 ? 1 : -1, INF = 1e9;
  var ix = Math.abs(d[0]) < 1e-9 ? INF : 1 / Math.abs(d[0]), iy = Math.abs(d[1]) < 1e-9 ? INF : 1 / Math.abs(d[1]), iz = Math.abs(d[2]) < 1e-9 ? INF : 1 / Math.abs(d[2]);
  var tx = ix === INF ? INF : (sx > 0 ? x + 1 - o[0] : o[0] - x) * ix, ty = iy === INF ? INF : (sy > 0 ? y + 1 - o[1] : o[1] - y) * iy, tz = iz === INF ? INF : (sz > 0 ? z + 1 - o[2] : o[2] - z) * iz;
  var t = 0, face = "x", last = null, cache = job.cache;
  job.pass = [];
  while (true) {
    if (tx <= ty && tx <= tz) { x += sx; t = tx; tx += ix; face = "x"; }
    else if (ty <= tz) { y += sy; t = ty; ty += iy; face = sy > 0 ? "bottom" : "top"; }
    else { z += sz; t = tz; tz += iz; face = "z"; }
    if (t > range) return { t: range, block: null };
    var key = (x - job.ox + 200) * 262144 + (y - job.oy + 200) * 512 + (z - job.oz + 200), b = cache[key];
    if (b === undefined) { job.reads++; b = cache[key] = camLoad(x, y, z); }
    if (b.skip) { last = null; continue; }
    if (b.unloaded) return { t: range, block: null };        // not loaded: looks like the sky behind it
    if (b.clear) {
      if (b !== last && job.pass.length < 3) job.pass.push([b, face, t]);
      last = b;
      continue;
    }
    if (b.boxes || b.cross) {
      var q = camShape(b, o, d, x, y, z, t, Math.min(tx, ty, tz));
      last = null;
      if (!q) continue;
      if (q.t > range) return { t: range, block: null };
      return { t: q.t, face: q.face, block: b, at: [x, y, z], c: q.c };
    }
    return { t: t, face: face, block: b, at: [x, y, z] };
  }
}
// Blocks of one kind are not all equally bright, so a wall or a hill does not turn into one flat area.
function camGrain(p, face) {
  var n = (p[0] * 73 + p[1] * 151 + p[2] * 283 + (p[0] * p[2] + p[1] * 7) * 31) % 17;
  return 1 + PHONE_CONFIG.CAM_GRAIN * ((n < 0 ? n + 17 : n) / 8 - 1) * (face === "top" ? 0.7 : 1);
}
// p: point that was hit (for the pattern), own: color of its own (plants)
function camBlockColor(b, face, t, job, at, dark, p, own) {
  var c = own || (p && at ? camTexel(b, face, p, at, Math.max(0, Math.min(1, (0.42 - job.step * t) / 0.3))) : face === "top" ? b.top : face === "bottom" ? b.bottom : b.side);
  if (b.glow) return camShadeAt(c, 1.15, t * 0.4, job);
  var g = at ? camGrain(at, face) : 1;
  return camShadeAt(dark ? camTimes(c, g) : c, dark || CAM_LIGHT[face] * g, t, job);
}
// One ray -> color; who = index of the player / mob that was hit, or -1
function camSample(job, d) {
  var i, near = null, who = -1;
  for (i = 0; i < job.ents.length; i++) {
    if (job.ents[i].hide) continue;
    var h = camHitEntity(job.ents[i], job.o, d);
    if (h && (!near || h.t < near.t)) { near = h; who = i; }
  }
  var hit = camRay(job, job.o, d, near ? Math.min(job.range, near.t) : job.range), c;
  if (near && !hit.block) c = camShadeAt(camRgb(near.c), job.live ? near.light : camBodyLight(job, d, near), near.t, job);
  else {
    who = -1;
    c = hit.block ? camBlockColor(hit.block, hit.face, hit.t, job, hit.at, job.live || hit.block.glow ? null : camShadow(job, d, hit), job.live ? null : [job.o[0] + d[0] * hit.t, job.o[1] + d[1] * hit.t, job.o[2] + d[2] * hit.t], hit.c) : camSky(d[1], d, job.sun);
  }
  for (i = job.pass.length - 1; i >= 0; i--) {
    var p = job.pass[i], k = p[0].clear;
    if (p[0].tex === "glass" && !job.live && job.step * p[2] < 0.25) {     // glass: clear, with a light frame
      var X = job.o[0] + d[0] * p[2], Y = job.o[1] + d[1] * p[2], Z = job.o[2] + d[2] * p[2], U = p[1] === "x" ? Z : X, V = p[1] === "top" || p[1] === "bottom" ? Z : Y;
      U = Math.abs(U - Math.floor(U) - 0.5); V = Math.abs(V - Math.floor(V) - 0.5);
      k = Math.max(U, V) > 0.44 ? 0.35 : Math.min(0.93, k + 0.12);
    }
    c = camMix(camBlockColor(p[0], p[1], p[2], job), c, k);
    if (p[0].water && p[1] === "top" && !job.live) c = camReflect(job, d, p[2], c);
  }
  return { c: c, who: who };
}

// ---- Shadows: a second ray from the spot to the sun, and darker corners where blocks meet ----
var CAM_SUN = [0.447, 0.805, 0.39];
// Like a photographer: the sun is behind the camera, to the side. Fronts are bright and shadows can be seen
function camSunFor(f) {
  var a = Math.atan2(-f[0], -f[2]) + 0.87, c = 0.67;
  return [Math.sin(a) * c, Math.sqrt(1 - c * c), Math.cos(a) * c];
}
function camSolid(job, x, y, z) {
  var key = (x - job.ox + 200) * 262144 + (y - job.oy + 200) * 512 + (z - job.oz + 200), b = job.cache[key];
  if (b === undefined) { job.reads++; b = job.cache[key] = camLoad(x, y, z); }
  return !b.skip && !b.clear && !b.unloaded && !b.glow && !b.boxes && !b.cross;
}
function camShadow(job, d, hit) {
  var p = [job.o[0] + d[0] * hit.t, job.o[1] + d[1] * hit.t, job.o[2] + d[2] * hit.t], a = hit.face === "x" ? 0 : hit.face === "z" ? 2 : 1, n = hit.face === "plant" ? 1 : d[a] > 0 ? -1 : 1, f = 1, i, k, S = job.sun || CAM_SUN, sun = n * S[a];
  if (n * S[a] > 0 && PHONE_CONFIG.CAM_SHADOW > 0) {
    var s = p.slice(), pass = job.pass, dark = false;
    s[a] += n * 0.01;
    dark = !!camRay(job, s, S, PHONE_CONFIG.CAM_SHADOW).block;
    job.pass = pass;
    for (i = 0; !dark && i < job.ents.length; i++) { var e = job.ents[i]; if (Math.abs(e.pos[0] - p[0]) < 3 && Math.abs(e.pos[2] - p[2]) < 3 && camHitEntity(e, s, S)) dark = true; }
    if (dark) sun = 0;
  }
  if (hit.t < 40 && hit.face !== "plant") for (i = 0; i < 3; i++) if (i !== a) for (k = -1; k <= 1; k += 2) {
    var q = hit.at.slice(), u = p[i] - hit.at[i];
    q[a] += n; q[i] += k;
    var near = k < 0 ? 1 - u : u;                                    // 1 = right at that edge
    if (near > 0.35 && camSolid(job, q[0], q[1], q[2])) f *= 1 - 0.3 * (near - 0.35) * (near - 0.35) / 0.4225;
  }
  return camLight(hit.face, Math.max(0, hit.face === "plant" ? sun * 0.9 : sun), f);
}
// People and mobs: the same light. They are in the shade of blocks, and a little darker near the ground
function camBodyLight(job, d, h) {
  var p = [job.o[0] + d[0] * h.t + h.n[0] * 0.02, job.o[1] + d[1] * h.t + 0.02, job.o[2] + d[2] * h.t + h.n[2] * 0.02], S = job.sun || CAM_SUN, sun = h.n[0] * S[0] + h.n[1] * S[1] + h.n[2] * S[2], pass = job.pass;
  if (sun > 0 && PHONE_CONFIG.CAM_SHADOW > 0 && camRay(job, p, S, PHONE_CONFIG.CAM_SHADOW).block) sun = 0;
  job.pass = pass;
  return camLight(h.n[1] > 0 ? "top" : h.n[1] < 0 ? "bottom" : "x", Math.max(0, sun), 0.8 + 0.2 * Math.min(1, h.y / 0.5));
}

// ---- One photo ------------------------------------------------------------------------------
// opt: { o: ray start, at(u, v) -> direction (u, v: -0.5..0.5, v up), locate(pos) -> [u, v], w, h, range, ents, flash }
function camNewJob(opt) {
  var q = opt.prev, near = q && Math.abs(q.ox - opt.o[0]) < 60 && Math.abs(q.oy - opt.o[1]) < 60 && Math.abs(q.oz - opt.o[2]) < 60;      // the next frame of a video knows the blocks already
  opt.cache = near ? q.cache : {}; opt.ox = near ? q.ox : Math.floor(opt.o[0]); opt.oy = near ? q.oy : Math.floor(opt.o[1]); opt.oz = near ? q.oz : Math.floor(opt.o[2]); opt.prev = null;
  opt.reads = 0; opt.i = 0; opt.out = []; opt.seen = {}; opt.pass = []; opt.range = Math.min(opt.range, 150); opt.edges = null; opt.all = opt.w * opt.h;
  var a = opt.at(0, 0), b = opt.at(1 / opt.w, 0); opt.sun = opt.sun || camSunFor(a);                    // step = width of a pixel, one block away
  opt.step = Math.sqrt(Math.pow(a[0] - b[0], 2) + Math.pow(a[1] - b[1], 2) + Math.pow(a[2] - b[2], 2)) || 0.01;
  return opt;
}
function camNearLimit() { return typeof api.isNearInterrupt === "function" && psafe(function () { return api.isNearInterrupt(); }, false) === true; }
// Works on the photo for one tick. true = finished: job.out = [r,g,b] per pixel, job.seen = { index: true }
function camJobStep(job, maxPixels, maxReads, maxMs) {
  var w = job.w, h = job.h, all = w * h, t0 = Date.now(), r0 = job.reads, end = Math.min(all, job.i + maxPixels), s;
  while (job.i < end) {
    var col = job.i % w, row = Math.floor(job.i / w);
    try { s = camSample(job, job.at((col + 0.5) / w - 0.5, 0.5 - (row + 0.5) / h)); }
    catch (e) { s = { c: CAM_SKY_LOW, who: -1 }; }                   // one bad pixel must not cost the photo
    if (s.who >= 0) { job.seen[s.who] = true; if (job.quick) camSpot(job, s.who, col, row); }
    job.out[job.i] = s.c;
    job.i++;
    if (job.i < all && (job.reads - r0 >= maxReads || Date.now() - t0 >= maxMs || (job.i % 8 === 0 && camNearLimit()))) return false;
  }
  if (job.i < all) return false;
  if (!camSmooth(job, t0, r0, maxPixels, maxReads, maxMs)) return false;
  // somebody small and far away can slip between the rays: look at them directly
  for (var e = 0; job.locate && e < job.ents.length; e++) {
    var en = job.ents[e];
    if (en.hide || job.seen[e]) continue;
    var at = [en.pos[0], en.pos[1] + en.tall * 0.6, en.pos[2]], p = job.locate(at);
    if (!p || Math.abs(p[0]) >= 0.5 || Math.abs(p[1]) >= 0.5) continue;
    var q = camSample(job, camDir(job.o, at));
    if (q.who !== e) continue;                                       // behind a wall
    job.seen[e] = true;
    var k = Math.floor((0.5 - p[1]) * h) * w + Math.floor((p[0] + 0.5) * w);
    job.out[k] = camMix(job.out[k], q.c, 0.7);
  }
  return true;
}
// Video: the area of the frame where somebody is, so the small picture on the phone can show people best. job.spots: who -> [x0, y0, x1, y1]
function camSpot(job, who, x, y) {
  var S = job.spots || (job.spots = {}), q = S[who];
  if (!q) S[who] = [x, y, x + 1, y + 1];
  else { q[0] = Math.min(q[0], x); q[2] = Math.max(q[2], x + 1); q[3] = y + 1; }
}
// Pixels that differ much from a neighbor get two rays more: smooth edges
function camSmooth(job, t0, r0, maxPixels, maxReads, maxMs) {
  var w = job.w, h = job.h, C = job.out, i, k, x, y, n;
  if (job.live || job.quick || !PHONE_CONFIG.CAM_SMOOTH) return true;
  if (!job.first) { job.first = C.slice(); job.edges = []; job.e = job.look = 0; return false; }      // goes on with the next tick
  if (job.look < w * h) {
    for (n = 0; job.look < w * h; job.look++) {
      if (++n % 64 === 0 && (Date.now() - t0 >= maxMs || camNearLimit())) return false;
      i = job.look;
      x = i % w; y = Math.floor(i / w);
      var N = [x ? i - 1 : i, x < w - 1 ? i + 1 : i, y ? i - w : i, y < h - 1 ? i + w : i], big = 0;
      for (k = 0; k < 4; k++) { var q = C[N[k]]; big = Math.max(big, Math.abs(q[0] - C[i][0]) + Math.abs(q[1] - C[i][1]) * 2 + Math.abs(q[2] - C[i][2])); }
      if (big > 90) job.edges.push(i);
    }
    job.all += job.edges.length;
    return !job.edges.length;                                         // the rays start with the next tick
  }
  for (n = 0; job.e < job.edges.length && n < maxPixels; n += 2) {
    i = job.edges[job.e++]; x = i % w; y = Math.floor(i / w);
    try {
      var a = camSample(job, job.at((x + 0.22) / w - 0.5, 0.5 - (y + 0.72) / h)).c, b = camSample(job, job.at((x + 0.74) / w - 0.5, 0.5 - (y + 0.26) / h)).c, c = C[i];
      C[i] = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
    } catch (e) {}
    if (job.reads - r0 >= maxReads || Date.now() - t0 >= maxMs || (n % 16 === 14 && camNearLimit())) break;
  }
  return job.e >= job.edges.length;
}
// 0..1
function camDone(job) { return Math.min(1, (job.i + (job.e || 0)) / job.all); }
// No time left (the player leaves): one ray for 3 x 3 pixels
function camRush(job) {
  for (; job.i < job.w * job.h; job.i++) {
    var x = job.i % job.w, y = Math.floor(job.i / job.w), up = y % 3 ? job.out[job.i - job.w] : null, s = up || (x % 3 ? job.out[job.i - 1] : null);
    if (!s) try { var q = camSample(job, job.at((x + 1.5) / job.w - 0.5, 0.5 - (y + 1.5) / job.h)); s = q.c; if (q.who >= 0) job.seen[q.who] = true; } catch (e) { s = CAM_SKY_LOW; }
    job.out.push(s);
  }
}
function camDir(a, b) {
  var d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]) || 1;
  return [d[0] / l, d[1] / l, d[2] / l];
}
// Finished colors -> palette and letters (filter applied here). true = ready
function camPrep(job, filter, stop) {
  var L = job.rgb || (job.rgb = []), n = 0, i;
  while ((i = L.length) < job.out.length) {
    L.push(camFilter(filter, camTone(job.out[i], (i % job.w + 0.5) / job.w - 0.5, (Math.floor(i / job.w) + 0.5) / job.h - 0.5)));
    if (++n % 32 === 0 && stop && stop()) return false;
  }
  if (!job.pack) job.pack = camPackNew(L);
  return camPackStep(job.pack, stop);
}
function camMakePhoto(job, o) {
  var names = [], dist = [], i, P;
  camPrep(job, o.filter, null); P = job.pack;
  var put = function (e) { if (names.length < 8 && names.indexOf(e.name) < 0) { names.push(e.name); dist.push(e.self ? 0 : Math.round(e.dist * 10) / 10); } };
  if (o.mode === "SELFIE") {                                       // yourself, then friends within 5 blocks
    for (i = 0; i < job.ents.length; i++) if (job.ents[i].self) put(job.ents[i]);
    for (i = 0; i < job.ents.length; i++) if (!job.ents[i].mob && job.ents[i].dist <= PHONE_CONFIG.CAM_SELFIE_NEAR) put(job.ents[i]);
  }
  for (i = 0; i < job.ents.length; i++) if (job.seen[i]) put(job.ents[i]);
  P = { id: "p_" + o.time, w: job.w, h: job.h, pal: P.pal, px: P.px, filter: o.filter, mode: o.mode, zoom: o.zoom, subjects: names, dist: dist,
           pos: [Math.round(o.pos[0]), Math.round(o.pos[1]), Math.round(o.pos[2])], time: o.time, fav: false };
  if (o.real) {                                                      // for the real view: place, direction, everybody in it
    var seen = {};
    for (i = 0; i < job.ents.length; i++) if (job.seen[i] || o.mode === "SELFIE" && job.ents[i].self) seen[i] = true;
    P.real = { o: o.real.o, d: o.real.d, f: o.real.f, who: camRealCast(job.ents, seen) };
  }
  return P;
}

// ---- Palette: all colors -> at most CAM_PALETTE colors + one letter per pixel ----------------------
var CAM_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
// The game stops a tick that takes too long, and what it was doing is gone without an error. So everything long goes on in small parts:
// stop() = true: the time of this tick is used up, go on with the next one. stop = null: all at once
function camSlice(ms) { var t0 = Date.now(); return function () { return Date.now() - t0 >= ms || camNearLimit(); }; }
// q: colors nearer than this are looked at as one
function camPackNew(rgb, q) { return { rgb: rgb, q: q || 4, step: 0, n: 0, at: {}, U: [], K: [], no: [], used: 0, pal: "", px: "" }; }
function camPackStep(P, stop) {                                      // true = finished: P.pal, P.px
  var U = P.U, w = 0, i, k, a, c, b, best, max = Math.max(2, Math.min(64, PHONE_CONFIG.CAM_PALETTE)), over = function (n) { return ++w % n === 0 && stop && stop(); };
  if (P.step === 0) {                                                // U: the different colors [r, g, b, how many]
    for (; P.n < P.rgb.length; P.n++) {
      if (over(64)) return false;
      c = P.rgb[P.n].map(function (v) { return Math.max(0, Math.min(255, v)); });
      k = Math.floor(c[0] / P.q) * 4096 + Math.floor(c[1] / P.q) * 64 + Math.floor(c[2] / P.q); i = P.at[k];
      if (i === undefined) { i = P.at[k] = U.length; U.push([0, 0, 0, 0]); }
      a = U[i]; a[0] += c[0]; a[1] += c[1]; a[2] += c[2]; a[3]++; P.K[P.n] = i;
    }
    P.box = [U.map(function (q) { return [q[0] / q[3], q[1] / q[3], q[2] / q[3], q[3]]; })]; P.all = P.box[0]; P.W = [camWide(P.all)]; P.step = 1;
  }
  for (; P.step === 1; ) {                                           // the group with the widest range of colors is split, until there are enough groups
    for (i = 1, k = 0; i < P.box.length; i++) if (P.W[i][0] > P.W[k][0]) k = i;
    if (P.box.length >= max || P.W[k][0] <= 3) {
      P.C = P.box.map(camMean); P.sum = P.C.map(function () { return [0, 0, 0, 0]; }); P.near = []; P.n = 0; P.step = 2; break;
    }
    a = P.W[k][1]; c = P.W[k][2]; b = P.box[k];
    P.box[k] = b.filter(function (q) { return q[a] <= c; }); b = b.filter(function (q) { return q[a] > c; });
    P.W[k] = camWide(P.box[k]); P.box.push(b); P.W.push(camWide(b));
    if (stop && stop()) return false;
  }
  if (P.step === 2) {                                                // every color goes to the nearest one of the palette
    for (; P.near.length < P.all.length; P.near.push(best)) {
      if (over(8)) return false;
      c = P.all[P.near.length]; best = 0;
      for (i = 0, b = 1e9; i < P.C.length; i++) { k = colorFar(c, P.C[i]); if (k < b) { b = k; best = i; } }
      a = P.sum[best]; for (i = 0; i < 3; i++) a[i] += c[i] * c[3]; a[3] += c[3];
    }
    P.step = 3;
  }
  while (P.px.length < P.K.length) {
    if (over(128)) return false;
    k = P.near[P.K[P.px.length]];
    if (P.no[k] === undefined) { c = P.sum[k]; P.pal += camHex([c[0] / c[3], c[1] / c[3], c[2] / c[3]]).slice(1); P.no[k] = P.used++; }
    P.px += CAM_LETTERS.charAt(P.no[k]);
  }
  return true;
}
function camWide(b) {                                                // [widest range, which of r g b, its middle]
  var best = [-1, 0, 0], a, n, lo, hi;
  for (a = 0; a < 3; a++) {
    for (n = 0, lo = 255, hi = 0; n < b.length; n++) { if (b[n][a] < lo) lo = b[n][a]; if (b[n][a] > hi) hi = b[n][a]; }
    if (hi - lo > best[0]) best = [hi - lo, a, (lo + hi) / 2];
  }
  return best;
}
function camMean(b) { var s = [0, 0, 0, 0], i, q; for (i = 0; i < b.length; i++) { q = b[i]; s[0] += q[0] * q[3]; s[1] += q[1] * q[3]; s[2] += q[2] * q[3]; s[3] += q[3]; } return [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; }
function camPack(rgb) { var P = camPackNew(rgb); camPackStep(P, null); return P; }
function camLettersOk(s, colors) { return new RegExp("^[" + CAM_LETTERS.slice(0, Math.floor(colors)).replace("-", "\\-") + "]+$").test(s); }      // only letters that have a color
function photoOk(p) {
  if (!p || !p.id || !(p.w > 0) || !(p.h > 0) || typeof p.pal !== "string" || typeof p.px !== "string" || p.px.length !== p.w * p.h) return false;
  if (p.pal.length < 6 || !camLettersOk(p.px, p.pal.length / 6)) return false;
  p.subjects = p.subjects || []; p.pos = p.pos || [0, 0, 0];
  if (p.real && !camRealOk(p.real)) delete p.real;
  return true;
}
// All pixels of a photo: ["#rrggbb", ...], row by row from the top left
function photoColors(photo) {
  var out = [];
  for (var i = 0; i < photo.px.length; i++) out.push("#" + photo.pal.substr(CAM_LETTERS.indexOf(photo.px.charAt(i)) * 6, 6));
  return out;
}

// ---- Photo as text: h rows of w colored full blocks ------------------------------------------------
// A letter is about twice as high as wide, so 2 blocks side by side make one square pixel.
// How the HUD spaces its lines is not documented: every player can choose what looks right.
// cols = pixels per row that are shown: 48 = 48 x 32 pixels = 3072 letters, 72 = everything (6912 letters).
var PHOTO_FITS = [{ chars: 2, size: 7, cols: 48 }, { chars: 2, size: 5, cols: 72 }, { chars: 2, size: 9, cols: 48 }, { chars: 1, size: 9, cols: 48 }, { chars: 1, size: 7, cols: 72 },
                  { chars: 2, size: 14, cols: 24 }, { chars: 2, size: 18, cols: 24 }, { chars: 1, size: 18, cols: 24 }, null];   // null = no text photo
var PHOTO_FIT_SMALL = 5, PHOTO_LONG_REFUSED = false;      // the game refused the long text: this one is tried next
function photoFitNo(pid) {
  var d = PD(pid);
  if (d.photoFit === undefined) { var v = dbGetP(pid, PHONE_CONFIG.DB_PHOTO_FIT), own = typeof v === "number" && v >= 0 && v < PHOTO_FITS.length; d.photoFit = own ? Math.floor(v) : PHONE_CONFIG.CAM_TEXT_FIT; d.photoFitOwn = own; }
  if (!d.photoFitOwn && PHONES[pid] && PHONES[pid].app === "sns" && PHOTO_FITS[PHONE_CONFIG.SNS_PHOTO_TEXT]) return PHONE_CONFIG.SNS_PHOTO_TEXT;      // a post with a photo: shown there too
  return d.photoFit;
}
function photoFit(pid) { var f = PHOTO_FITS[photoFitNo(pid)]; return f && f.cols > 24 && PHOTO_LONG_REFUSED ? PHOTO_FITS[PHOTO_FIT_SMALL] : f; }
function photoFitSet(pid, n) { PD(pid).photoFit = n; PD(pid).photoFitOwn = true; dbSetP(pid, PHONE_CONFIG.DB_PHOTO_FIT, n); PD(pid).hudDirty = true; }
// Rich text for RightInfoText, messages ...: [{ str, style: { color, fontSize } }]. Neighbours of one color share an entry.
// opt (optional): { chars: blocks per pixel, size: font size in px, cols: most pixels per row }
function buildPhotoRichText(photo, opt) {
  opt = opt || PHOTO_FITS[PHONE_CONFIG.CAM_TEXT_FIT] || PHOTO_FITS[0];
  if (opt.cols && photo.w > opt.cols) photo = photoSmall(photo, opt.cols);
  var C = photoColors(photo).map(camRgb), out = [], one = opt.chars === 1 ? "\u2588" : "\u2588\u2588", size = Math.round(opt.size * (opt.cols || photo.w) / photo.w) + "px", tol = opt.exact ? 0 : PHONE_CONFIG.CAM_TEXT_MERGE;
  for (var y = 0; y < photo.h; y++) for (var x = 0; x < photo.w;) {
    var s = [0, 0, 0], n = 0, str = "", c = C[y * photo.w + x];         // neighbors that look the same share one entry: a short text for the game
    while (x < photo.w) {
      var q = C[y * photo.w + x];
      if (n && Math.abs(q[0] - c[0]) + Math.abs(q[1] - c[1]) * 1.6 + Math.abs(q[2] - c[2]) * 0.8 > tol) break;
      s = [s[0] + q[0], s[1] + q[1], s[2] + q[2]]; n++; x++; str += one;
      c = [s[0] / n, s[1] / n, s[2] / n];
    }
    out.push({ str: str + (x === photo.w ? "\n" : ""), style: { color: camHex(c), fontSize: size } });
  }
  return out;
}

// The same photo with fewer pixels: every new pixel is the average of its area
var PHOTO_SMALL = {}, PHOTO_SMALL_N = 0;
function photoSmall(photo, cols) {
  var of = cols + photo.pal + photo.px;
  if (PHOTO_SMALL[of]) return PHOTO_SMALL[of];
  var C = photoColors(photo).map(camRgb), w = cols, h = Math.max(1, Math.round(cols * photo.h / photo.w)), out = [], fx = photo.w / w, fy = photo.h / h, x, y, a, b;
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
    var q = [0, 0, 0], sum = 0;
    for (b = Math.floor(y * fy); b < Math.min(photo.h, (y + 1) * fy - 1e-6); b++) for (a = Math.floor(x * fx); a < Math.min(photo.w, (x + 1) * fx - 1e-6); a++) {
      var k = (Math.min(a + 1, (x + 1) * fx) - Math.max(a, x * fx)) * (Math.min(b + 1, (y + 1) * fy) - Math.max(b, y * fy)), c = C[b * photo.w + a];
      q = [q[0] + c[0] * k, q[1] + c[1] * k, q[2] + c[2] * k]; sum += k;
    }
    out.push([q[0] / sum, q[1] / sum, q[2] / sum]);
  }
  var P = camPack(out);
  if (++PHOTO_SMALL_N > 12) { PHOTO_SMALL = {}; PHOTO_SMALL_N = 0; }
  return (PHOTO_SMALL[of] = { w: w, h: h, pal: P.pal, px: P.px });
}

// ---- Photo store ------------------------------------------------------------------------------
// PHOTO_HOOKS.saved / .deleted / .share: functions (pid, photo).
var PHOTO_HOOKS = { saved: [], deleted: [], share: [] };
function photosOf(pid) {                                           // newest first
  var d = PD(pid);
  if (!d.photos) {
    var raw = dbGetJSON(pid, PHONE_CONFIG.DB_PHOTOS, []), out = [], i;      // older versions: all in one
    d.photoSlot = {};
    for (i = 0; raw && i < raw.length; i++) if (photoOk(raw[i])) out.push(raw[i]);
    for (i = 0; i < PHONE_CONFIG.CAM_MAX_PHOTOS; i++) {
      var p = dbGetJSON(pid, PHONE_CONFIG.DB_PHOTO + i, null);
      if (p && photoOk(p)) { out.push(p); d.photoSlot[p.id] = i; }
    }
    d.photos = out.sort(function (a, b) { return b.time - a.time; });
  }
  return d.photos;
}
function getPlayerPhotos(playerId) { return photosOf(playerId).slice(); }
// POST TO SNS: the photo goes to the screen NEW POST of the app "sns" (03_sns.js), or to PHOTO_HOOKS.share.push(fn).
// Without such an app it waits in PD(playerId).snsDraft. true = somebody took it.
function openSnsComposerWithPhoto(playerId, photo) {
  var ph = PHONES[playerId], d = PD(playerId);
  if (!photo) return false;
  d.snsDraft = photo;
  if (PHOTO_HOOKS.share.length) { photoCall("share", playerId, photo); return true; }
  if (APP_REGISTRY.sns && d.apps.indexOf("sns") >= 0) {
    if (ph && ph.app !== "sns") phoneOpenApp(playerId, "sns"); else openPhone(playerId, "sns");      // its onEnter takes the photo
    return true;
  }
  pmsg(playerId, "[SNS] " + tl(playerId, "There is no SNS app. The photo is ready to be posted.", "SNS アプリがありません。写真は投稿待ちとして選択しました。"), "#8fd0ff");
  return false;
}
// photo: only this one changed (each one has its own place). Without: the list of older versions
function photosSave(pid, photo) {
  var L = photosOf(pid), S = PD(pid).photoSlot, key = PHONE_CONFIG.DB_PHOTOS, val = photo;
  if (photo && S[photo.id] !== undefined) key = PHONE_CONFIG.DB_PHOTO + S[photo.id];
  else val = L.filter(function (p) { return S[p.id] === undefined; });
  try { dbPut(pid, key, JSON.stringify(val)); return true; }
  catch (e) { PHONE_ERRORS.push("photos: " + String(e && e.message || e)); return false; }
}
function photoAdd(pid, photo) {
  var L = photosOf(pid);
  if (L.length >= PHONE_CONFIG.CAM_MAX_PHOTOS) return false;
  var slots = PD(pid).photoSlot, used = {}, n = 0, k, ok;
  for (k in slots) used[slots[k]] = true;
  while (used[n]) n++;
  L.unshift(photo); slots[photo.id] = n;
  ok = photosSave(pid, photo);
  if (!ok) { L.shift(); delete slots[photo.id]; return false; }
  photoCall("saved", pid, photo);
  return true;
}
function photoDelete(pid, id) {
  var L = photosOf(pid);
  for (var i = 0; i < L.length; i++) if (L[i].id === id) {
    var p = L.splice(i, 1)[0], S = PD(pid).photoSlot;
    if (S[id] !== undefined) { dbSetP(pid, PHONE_CONFIG.DB_PHOTO + S[id], ""); delete S[id]; } else photosSave(pid);
    photoCall("deleted", pid, p); return true; }
  return false;
}
function photoCall(kind, pid, photo) { var H = PHOTO_HOOKS[kind]; for (var i = 0; i < H.length; i++) (function (fn) { psafe(function () { fn(pid, photo); }, null); })(H[i]); }
function photoWho(pid, p) {
  var L = [];
  for (var i = 0; i < p.subjects.length; i++) L.push(p.subjects[i] + (p.dist && p.dist[i] > 0 ? " (" + p.dist[i] + "m)" : ""));
  return L.join(", ");
}
function camZoomText(z) { return (z % 1 ? z : z + ".0") + "x"; }

// ---- Drawing a photo with few boxes --------------------------------------------------------------
// The picture is cut in two where the colors differ most, again and again, until max rectangles
// are there. Flat areas stay one box, details get small ones. [{ x, y, w, h, c }] (pixels, y from the top)
function photoRects(photo, max) {
  var key = photo.pal + photo.px + max;
  if (PHOTO_RECTS[key]) return PHOTO_RECTS[key];
  var C = photoColors(photo), W = photo.w, H = photo.h, w1 = W + 1, S = [], x, y, k, i;
  for (i = 0; i < w1 * (H + 1); i++) S.push([0, 0, 0, 0]);          // sums over the area left of / above a corner
  for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
    var c = camRgb(C[y * W + x]), a = S[y * w1 + x], b = S[y * w1 + x + 1], d = S[(y + 1) * w1 + x], q = S[(y + 1) * w1 + x + 1];
    for (k = 0; k < 3; k++) q[k] = b[k] + d[k] - a[k] + c[k];
    q[3] = b[3] + d[3] - a[3] + c[0] * c[0] * 0.7 + c[1] * c[1] + c[2] * c[2] * 0.5;
  }
  var sum = function (x, y, w, h, k) { return S[(y + h) * w1 + x + w][k] - S[y * w1 + x + w][k] - S[(y + h) * w1 + x][k] + S[y * w1 + x][k]; };
  var err = function (x, y, w, h) {                                  // how far the area is from one flat color
    var r = sum(x, y, w, h, 0), g = sum(x, y, w, h, 1), b = sum(x, y, w, h, 2);
    return sum(x, y, w, h, 3) - (r * r * 0.7 + g * g + b * b * 0.5) / (w * h);
  };
  var leaf = function (x, y, w, h) {
    var L = { x: x, y: y, w: w, h: h, gain: 0 }, e = err(x, y, w, h), g, i;
    for (i = 1; i < w; i++) { g = e - err(x, y, i, h) - err(x + i, y, w - i, h); if (g > L.gain) { L.gain = g; L.v = i; L.u = 0; } }
    for (i = 1; i < h; i++) { g = e - err(x, y, w, i) - err(x, y + i, w, h - i); if (g > L.gain) { L.gain = g; L.u = i; L.v = 0; } }
    return L;
  };
  var R = [leaf(0, 0, W, H)];
  while (R.length < max) {
    var m = 0;
    for (i = 1; i < R.length; i++) if (R[i].gain > R[m].gain) m = i;
    var l = R[m];
    if (l.gain < 60) break;
    if (l.v) R.splice(m, 1, leaf(l.x, l.y, l.v, l.h), leaf(l.x + l.v, l.y, l.w - l.v, l.h));
    else R.splice(m, 1, leaf(l.x, l.y, l.w, l.u), leaf(l.x, l.y + l.u, l.w, l.h - l.u));
  }
  for (i = 0; i < R.length; i++) { var r = R[i], n = r.w * r.h; r.c = camHex([sum(r.x, r.y, r.w, r.h, 0) / n, sum(r.x, r.y, r.w, r.h, 1) / n, sum(r.x, r.y, r.w, r.h, 2) / n]); }
  if (++PHOTO_RECTS_N > 60) { PHOTO_RECTS = {}; PHOTO_RECTS_N = 0; }
  return (PHOTO_RECTS[key] = R);
}
var PHOTO_RECTS = {}, PHOTO_RECTS_N = 0;
// ---- Photo tiles: thin pieces of real blocks, so a wall has the game's own planks and a tree its leaves -----
var PHOTO_TILE_NAMES = ["Light Blue Concrete", "Light Blue Chalk", "Light Blue Wool", "Blue Concrete", "Cyan Concrete", "Light Gray Concrete", "Light Gray Wool", "Gray Concrete", "Gray Wool", "Black Ceramic", "Brown Concrete", "Brown Wool", "Red Ceramic", "Red Wool",
  "Orange Ceramic", "Yellow Ceramic", "Lime Ceramic", "Lime Wool", "Green Concrete", "Green Wool", "Purple Concrete", "Magenta Concrete", "Pink Concrete", "Pink Wool", "White Ceramic", "Packed Snow", "Red Baked Clay", "Baked Clay",
  "Maple Wood Planks", "Pine Wood Planks", "Cedar Wood Planks", "Aspen Wood Planks", "Jungle Wood Planks", "Cherry Wood Planks", "Plum Wood Planks", "Maple Log", "Pine Log", "Cherry Log", "Maple Leaves", "Pine Leaves", "Cedar Leaves", "Aspen Leaves", "Jungle Leaves",
  "Cherry Leaves", "Autumn Maple Leaves", "Stone", "Messy Stone", "Smooth Stone", "Mossy Stone", "Dirt", "Sand", "Red Sand", "Smooth Sandstone", "Smooth Granite", "Smooth Diorite", "Smooth Andesite", "Block of Quartz"];
var PHOTO_TILE_NEAR = {}, PHOTO_TILE_NEAR_N = 0;
// Nearest block to a color: { name, d: how far off (0 = same) }. Thin and small pieces get plain blocks only: a pattern squeezed into them looks like noise
function photoTile(r, any) {                                         // any: patterns in small pieces too (leaves on the map)
  var big = any || Math.min(r.w, r.h) >= 6 && r.w * r.h >= 56 && Math.max(r.w, r.h) <= Math.min(r.w, r.h) * 2.5, key = r.c + (big ? "+" : "");
  if (PHOTO_TILE_NEAR[key]) return PHOTO_TILE_NEAR[key];
  if (++PHOTO_TILE_NEAR_N > 3000) { PHOTO_TILE_NEAR = {}; PHOTO_TILE_NEAR_N = 0; }
  var c = camRgb(r.c), best = null;
  for (var i = 0; i < PHOTO_TILE_NAMES.length; i++) {
    if (!big && !/Concrete|Chalk|Wool|Ceramic/.test(PHOTO_TILE_NAMES[i])) continue;
    var q = camBlock(PHOTO_TILE_NAMES[i]).side, d = Math.sqrt(colorFar(c, q));
    if (!best || d < best.d) best = { name: PHOTO_TILE_NAMES[i], d: d };
  }
  return (PHOTO_TILE_NEAR[key] = best);
}
function photoTilesOn(pid) {
  var d = PD(pid);
  if (d.tiles === undefined) d.tiles = dbGetP(pid, PHONE_CONFIG.DB_TILES) !== "off";
  return d.tiles && !LETTERS_REFUSED && !!letterMode(pid);      // with name tags too, when it is known where the game puts such a piece
}
function colorFar(c, q) { var r = c[0] - q[0], g = c[1] - q[1], b = c[2] - q[2]; return r * r * 0.7 + g * g + b * b * 0.5; }
// Pieces of blocks that go on top of the "boxes" boxes of a photo: only where a block comes closer to the photo than the box below it
function photoFine(photo, boxes, most, near) {                      // near: how far off the color of a block may be
  var key = photo.pal + photo.px + "f" + boxes + "," + most + "," + near;
  if (PHOTO_RECTS[key]) return PHOTO_RECTS[key];
  var C = photoColors(photo), W = photo.w, B = photoRects(photo, boxes), R = photoRects(photo, boxes + most * 2), P = [], L = [], i, x, y, r;
  for (i = 0; i < B.length; i++) { r = B[i]; r.rgb = camRgb(r.c); for (y = r.y; y < r.y + r.h; y++) for (x = r.x; x < r.x + r.w; x++) P[y * W + x] = r.rgb; }
  for (i = 0; i < R.length; i++) {
    r = R[i];
    var t = photoTile(r, !!near), q = camBlock(t.name), gain = q.tex && t.d < 24 && Math.min(r.w, r.h) >= 6 ? r.w * r.h * 120 : 0;      // a real pattern is worth something too
    for (y = r.y; y < r.y + r.h; y++) for (x = r.x; x < r.x + r.w; x++) { var c = camRgb(C[y * W + x]); gain += colorFar(c, P[y * W + x]) - colorFar(c, q.side); }
    if (gain > 150 && t.d < (near || (gain > r.w * r.h * 1600 ? 45 : 33))) L.push({ x: r.x, y: r.y, w: r.w, h: r.h, name: t.name, gain: gain });
  }
  L.sort(function (a, b) { return b.gain - a.gain; });
  PHOTO_RECTS_N++;
  return (PHOTO_RECTS[key] = L.slice(0, most));
}
// opt: { max: most boxes, dz: layer, prompt, btn }. Returns the mesh ids.
// opt.tiles: phone that may use block pieces too (they come in the next ticks), opt.keep: pieces the words of the screen need,
// opt.pieces: most pieces, opt.near: see photoFine
function drawPhoto(ui, photo, x, y, w, opt) {
  opt = opt || {};
  var s = w / photo.w, h = s * photo.h, max = Math.max(1, Math.min(opt.max || 99, ui.meshesLeft())), ids = [], ph = opt.tiles, more = 0;
  if (ph && photoTilesOn(ph.pid)) more = Math.max(0, Math.min(PHONE_CONFIG.PHOTO_TILES, opt.pieces || 999, PHONE_CONFIG.TOTAL_MESH_LIMIT - PMESH_COUNT - max - (opt.keep || 0) - 6, letterShare(Object.keys(PHONES).length) - (opt.keep || 0)));
  var A = photo.mode === "ART" && artOk(photo.px) ? artRects(photo.px) : null; if (A && A.length > max) A = null;      // a picture of BloxPaint: exact, when there is room
  var R = A || photoRects(photo, max), F = more > 0 && !A ? photoFine(photo, max, more, opt.near) : [];
  for (var k = 0; k < F.length; k++) {
    var q = F[k];
    ph.tiles.push({ name: q.name, x: x - w / 2 + (q.x + q.w / 2) * s, y: y + h / 2 - (q.y + q.h / 2) * s, z: Z_UI + (opt.dz || 0) + 0.005, w: q.w * s, h: q.h * s, btnId: opt.btn || null, prompt: opt.prompt || null });
  }
  for (var i = 0; i < R.length; i++) {
    var r = R[i], id = ui.part(x - w / 2 + (r.x + r.w / 2) * s, y + h / 2 - (r.y + r.h / 2) * s, r.w * s, r.h * s, r.c, (opt.dz || 0) + (r.k || 0) * 0.0003, 0.006, r.c, opt.prompt, opt.btn);
    if (id !== null) ids.push(id);
  }
  return ids;
}
