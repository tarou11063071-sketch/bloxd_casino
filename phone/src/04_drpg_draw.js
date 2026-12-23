// ============================================================================
// 04_drpg_draw.js  -  ABYSS QUEST: pictures made of real blocks (gk in 04_dgames.js)
// ----------------------------------------------------------------------------
//   A phone may use about 290 pieces (st.room), every block name 96. Boxes take over when there is no room, when many phones are open,
//   or when the player chose simple pictures.
//   Where the game puts a block mesh (its bottom or its middle) is not documented: the player clicks once on the picture that looks right.
// ============================================================================
var RQ_GFX = "phone_rpg_gfx";                                 // "b1" = a piece stands on its place, "c1" = its middle is there, "off" = simple pictures
var RQ_MAT = { c: " Concrete", b: " Baked Clay", h: " Chalk", n: " Neon" };
var RQ_INK = { W: ["White", "#e9ecec"], O: ["Orange", "#e07a24"], M: ["Magenta", "#b045a5"], L: ["Light Blue", "#56c0e8"], Y: ["Yellow", "#eac03d"], I: ["Lime", "#77b326"], P: ["Pink", "#e9a4b8"], G: ["Gray", "#4a4f54"], S: ["Light Gray", "#9a9a95"], C: ["Cyan", "#1e868a"], U: ["Purple", "#7a35a5"], B: ["Blue", "#3a40a0"], N: ["Brown", "#7a5030"], E: ["Green", "#5a7224"], R: ["Red", "#a52c26"], K: ["Black", "#16171c"] };
var RQ_ODD = [["Stone", "#7f868f"], ["Magma", "#d8561c"], ["Ice", "#8fd8f0"], ["Obsidian", "#241a38"], ["Block of Gold", "#ffd23a"], ["Block of Diamond", "#6fe0e0"], ["Maple Leaves", "#3a7a2a"], ["Maple Log", "#6a4a2c"], ["Mossy Stone Bricks", "#6a7a5a"], ["Block of Iron", "#d8d4cc"]];
var RQ_SHAPES = {};
function rqGfx(pid) {                                         // null = not asked yet
  var d = PD(pid), v;
  if (d.rqx === undefined) {
    v = dbGetP(pid, RQ_GFX) || letterMode(pid) || psafe(function () { return api.getLobbyDbValue(RQ_GFX); }, null);
    d.rqx = v === "off" ? v : typeof v === "string" && /^[bc]/.test(v) ? v.charAt(0) + "1" : null;
  }
  return d.rqx;
}
function rqGfxSet(pid, v) { PD(pid).rqx = v; dbSetP(pid, RQ_GFX, v); if (v !== "off") psafe(function () { api.setLobbyDbValue(RQ_GFX, v); }, null); }
function rqRoom(pid) {                                        // pieces for the pictures of one screen
  var ph = PHONES[pid], m = rqGfx(pid), C = PHONE_CONFIG;
  if (!m || m === "off" || LETTERS_REFUSED || gFew(pid)) return 0;
  return Math.min(letterShare(Object.keys(PHONES).length), C.TOTAL_MESH_LIMIT - 6 - C.HARD_MESHES - (PMESH_COUNT - phoneBoxes(ph) - ph.nBlocks));
}
function rqShape(art) {                                       // { W: half width, H: height, L: [[color, from the middle, width, from the top, height] ...] }
  var S = RQ_SHAPES[art], s = RQ_ART[art], i, c = 0;
  function n(k) { return parseInt(s.charAt(k), 36); }
  if (!S) for (S = RQ_SHAPES[art] = { W: n(0), H: n(1), L: [] }, i = 2; i < s.length;) { if (/[A-Z]/.test(s.charAt(i))) c = "KABCDEWX".indexOf(s.charAt(i++)); else { S.L.push([c, n(i), n(i + 1), n(i + 2), n(i + 3)]); i += 4; } }
  return S;
}
// A picture in w x h, x = its middle, y = where it stands. pal: 2 letters per color of the art (block color + material).
// o: dz, rows = only so many from the top (a head), max = pieces for a small picture, most = boxes for a simple one, mode, rim, flat: see token
function rqPic(ui, key, art, pal, x, y, w, h, o) {
  var S = rqShape(art), st = ui.state, H, px, L = S.L, n = 0, z, big, cap; o = o || {}; z = o.dz || 0.004;
  H = o.rows || S.H; px = Math.min(w / S.W / 2, h / H);
  if (o.rows) L = L.filter(function (q) { return q[3] < H; });
  L.forEach(function (q) { n += q[1] ? 2 : 1; });
  cap = Math.min(o.max || 99, st.room); big = cap >= Math.min(n, 18);
  if (big) { st.room -= Math.min(n, cap); paint(); }
  else st.late.push(function (left) { cap = Math.min(o.most || 14, left); if (cap > 2) paint(); });      // no room for blocks: boxes, when everything else has its place
  return px * H;
  function v(q) { return q[2] * q[4] * (q[1] ? 0.8 : 1) * (q[0] > 5 ? 5 : q[0] ? 1 : big || cap > 9 ? 0.7 : 0); }
  function token() {                                           // few boxes: a dark tile, the main color, a second one, two eyes
    var A = {}, B; L.forEach(function (q) { var c = q[0] && q[0] < 6 ? pal.substr(q[0] * 2, 2) : ""; if (c) A[c] = (A[c] || 0) + q[2] * q[4]; });
    B = Object.keys(A).sort(function (a, b) { return A[b] - A[a]; }).map(function (c) { return (/\d/.test(c) ? RQ_ODD[+c.charAt(0)] : RQ_INK[c.charAt(0)])[1]; });
    var W = S.W * 2 * px, T = H * px; gq(ui, key + "a", x, y + T / 2, W, T, o.rim || "#16161c", z); gq(ui, key + "b", x, y + T / 2, W * 0.76, T * 0.76, B[0] || "#8a8a92", z + 0.003);
    if (cap > 2 && B[1]) gq(ui, key + "c", x, y + T * 0.24, W * 0.76, T * 0.24, B[1], z + 0.006);
    if (cap > 4 && !o.flat) [-1, 1].forEach(function (k) { gq(ui, key + "e" + k, x + W * 0.17 * k, y + T * 0.62, W * 0.13, T * 0.17, "#ffffff", z + 0.006); });
  }
  function paint() {
    if (!big && cap < 9 && n > cap) { token(); return; }
    if (n > cap) {                                            // the biggest parts and the eyes
      n = cap; var P = L.slice().sort(function (a, b) { return v(b) - v(a); }).filter(function (q) { n -= q[1] ? 2 : 1; return n >= 0 && v(q); });
      L = L.filter(function (q) { return P.indexOf(q) >= 0; });
    }
    L.forEach(function (q, i) {
      var c = q[0] > 5 ? q[0] > 6 ? "Kc" : "Wc" : pal.substr(q[0] * 2, 2) || "Kc", K = /\d/.test(c) ? RQ_ODD[+c.charAt(0)] : RQ_INK[c.charAt(0)], bot = Math.min(H, q[3] + q[4]), wd = q[2] * px * (q[1] ? 1 : 2), ht = (bot - q[3]) * px, cy = y + (H - (q[3] + bot) / 2) * px, cx = q[1] ? (q[1] + q[2] / 2) * px : 0;
      if (q[0] > 5 && pal.length === 2) K = RQ_INK.K;          // a shadow: everything black
      for (var k = q[1] ? -1 : 1; k < 2; k += 2) if (big) gk(ui, key + i + (k < 0 ? "l" : "r"), x + cx * k, cy, wd, ht, K[0] + (RQ_ODD.indexOf(K) < 0 ? RQ_MAT[c.charAt(1)] : ""), z + q[0] * 0.0015, o.mode || rqGfx(ui.pid)); else gq(ui, key + i + (k < 0 ? "l" : "r"), x + cx * k, cy, wd, ht, K[1], z + i * 0.0014);
    });
  }
}
function rqLate(ui) {                                          // the pictures that are made of boxes share what is left
  var st = ui.state, ph = PHONES[ui.pid], n = PHONE_CONFIG.HARD_MESHES - 4 - phoneBoxes(ph), k, L = st.late;
  if (!L.length) return;
  for (k in st.N) if (k.charAt(0) !== "k") n++;
  st.L.forEach(function (q) { if (q[0] !== "k") n--; });
  L.forEach(function (f, i) { k = st.L.length; f(Math.floor(n / (L.length - i))); n -= st.L.length - k; });
}
var RQ_GRAY = "KcScGcShGcSc";                                 // a monster whose shield is broken
function rqHero(ui, key, u, x, y, w, h, o) { var C = RQ_CLASS[u.c]; return rqPic(ui, key, C.u, C.y[u.k ? 1 : 0], x, y, w, h, o); }
function rqHead(ui, key, u, x, y, s) { var C = RQ_CLASS[u.c]; if (ui.state.room > 26) { rqPic(ui, key, C.u, C.y[u.k ? 1 : 0].replace("Kc", "Kn"), x, y, s, s, { rows: 10, dz: 0.017 }); return true; } }
function rqMob(ui, key, k, x, y, w, h, o) { return rqPic(ui, key, RQ_FOES[k][2], o && o.pal || RQ_FOES[k][3], x, y, w, h, o); }
function rqTiles(ui, key, x, y, w, h, nx, ny, pick, dz) {     // a wall of nx x ny blocks around (x, y); pick(i, j) -> block name
  for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) gk(ui, key + i + "_" + j, x - w / 2 + (i + 0.5) * w / nx, y + h / 2 - (j + 0.5) * h / ny, w / nx, h / ny, pick(i, j), dz, rqGfx(ui.pid));
  ui.state.room -= nx * ny;
}
function rqHash(x, y) { return ((x * 73 + y * 179 + x * y * 31) % 97 + 97) % 97; }
function rqWall(A, x, y, front) { return front ? A[1][2] : A[1][rqHash(x, y) % 5 ? 0 : 1]; }
function rqGround(A, x, y) { var h = rqHash(x, y) % 20; return A[2][h < 14 ? 0 : h < 19 ? 1 : 2]; }
var RQ_THING = [["chest", "KcNcYcGcYn"], ["stairs", "KcScScScScSc"], ["spring", "KcScLn"], ["altar", "Kc9xUn"], ["shop", "KcRcWcNcOhNh"], ["event", "KcUcUh"]];
var RQ_HOUSE = ["KcGcGb0xOnNc", "KcEcIcYhOnNc", "KcBcLcWhYnNc", "KcYcWcWhLnNc"];

function rqBar(ui, key, x, y, w, k, color, h, dz, bare) {    // a bar in 20 steps: fewer changes on the screen
  k = Math.ceil(Math.max(0, Math.min(1, k)) * 20) / 20; dz = dz || 0.004;
  if (!bare) gq(ui, key + "b", x, y, w, h, "#3c3d44", dz);
  if (k > 0) gq(ui, key, x - w / 2 + w * k / 2, y, w * k, h, color === "hp" ? k > 0.5 ? "#4fce5e" : k > 0.25 ? "#f0b030" : "#ff5a50" : color, dz + 0.004);
}
function rqTop(ui, left, right, color) {                     // the line at the top: the left side gets what the right one leaves
  var s = gFit(right, 0.27, 0.046), w = snsEm(right) * s;
  gt(ui, "h1", -0.29, G_TOP, gFit(left, 0.56 - w, 0.054), left, "#ffffff", "left"); gt(ui, "h2", 0.29, G_TOP, s, right, color || "#ffd860", "right");
}
function rqLines(ui, key, L, y, dy, size, color) {           // lines of a text, all equally big
  L.forEach(function (q) { size = gFit(q, 0.58, size); }); L.forEach(function (q, i) { gt(ui, key + i, 0, y - i * dy, size, q, color); });
}
function rqLine(ui, key, y, size, text, color, w) { gt(ui, key, 0, y, gFit(text, w || 0.58, size), text, color); }
function rqBack(ui) { gb(ui, "back", 0, -0.525, 0.4, 0.07, "#2c2c31", ui.t("BACK", "戻る"), "back"); }
function rqMenu(ui, L, y, dy, h, size) { L.forEach(function (a, i) { var w = a[4] ? 0.575 : 0.284; gb(ui, a[0], a[4] ? 0 : i % 2 ? 0.148 : -0.148, y - (i >> 1) * dy, w, h, a[1], a[2], a[3] || a[0], size); }); }      // buttons, 2 in a row

// The town: sky, tower, houses, everybody who came along
function rqScene(ui, G, y, h, crowd) {
  var day = G && G.deep >= RQ_TOP, st = ui.state, full = st.room > 200, w = 0.588;
  gq(ui, "sky", 0, y, w, h, day ? "#5aa8e0" : "#1a1230", -0.006); gq(ui, "sun", 0.2, y + h * 0.3, h * 0.2, h * 0.2, day ? "#fff0a0" : "#c0502c", -0.003);
  if (full) rqTiles(ui, "gr", 0, y - h / 2 + 0.03, w, 0.06, 7, 1, function (i) { return rqHash(i, 3) % 3 ? "Grass Block" : "Messy Dirt"; }, 0.002); else gq(ui, "gr", 0, y - h / 2 + 0.03, w, 0.06, "#3f6b34", 0.002);
  rqPic(ui, "tw", "tower", "KcSbNbYnRc", 0, y - h / 2 + 0.05, 0.3, h * 0.93, { most: 24, dz: 0.001 });
  if (full && G) [0, 1, 2, 3].forEach(function (i) { if (st.room > 60 && (crowd || i % 2 < 2)) rqPic(ui, "ho" + i, "house", RQ_HOUSE[i], [-0.235, 0.235, -0.13, 0.13][i], y - h / 2 + (i < 2 ? 0.045 : 0.07), 0.11, 0.09, { dz: i < 2 ? 0.018 : 0.012 }); });
  if (G) G.P.forEach(function (u, i) { if (st.room > 40) rqHero(ui, "cr" + i, u, (i - (G.P.length - 1) / 2) * 0.09, y - h / 2 + 0.006, 0.075, 0.09, { dz: 0.03 }); });
}
