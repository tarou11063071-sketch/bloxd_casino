// ============================================================================
// 04_dmon_draw.js  -  BLOKEMON: the creatures, balls, bars, panels (drawn with gq / gt / gb of 04_dgames.js: only what changed is sent)
// ============================================================================
var BM_PARTS = {};
function bmParts(s) {                                         // the picture of a species -> [[key, color, x, y, w, h, layer] ...] in units, 34 = its height
  var A = BM_PARTS[s], q, p, i, k, c, two, n = function (j) { return parseInt(p.charAt(i + j), 36); };
  if (A) return A;
  A = BM_PARTS[s] = []; q = BM_ART[s].split("|"); p = q[1];
  for (i = 0; i < p.length; i += 6) {
    c = p.charAt(i).toLowerCase(); two = c !== p.charAt(i);
    c = c === "k" ? "#16161c" : c === "w" ? "#ffffff" : "#" + q[0].substr("abcdef".indexOf(c) * 6, 6);
    for (k = two ? -1 : 1; k < 2; k += 2) A.push([i / 6 + (k < 0 ? "l" : ""), c, (n(1) - 18) * k, n(2), n(3), n(4), n(5)]);
  }
  return A;
}
// A creature standing on (cx, cy), scale = how high 34 units are. From behind: no face, tail and shell in front of the body.
// o: key, tint (one color for everything), up (its upper half is a little higher: it breathes), most (so many of its biggest parts), btn
function drawBlokemonSprite(t, speciesId, cx, cy, scale, isBackView, o) {
  var px = scale / 34, L = bmParts(speciesId), i, q, z, x; o = o || {};
  if (isBackView) L = L.filter(function (q) { return q[6] < 6; });
  if (o.most) {                                               // small pictures: both eyes and the biggest parts
    x = L.filter(function (q) { return q[1] === "#16161c" && q[6] > 7 && q[2] && q[5] > 1; }).slice(0, 2);
    L = x.concat(L.filter(function (q) { return x.indexOf(q) < 0 && q[6] < 8; }).sort(function (a, b) { return b[4] * b[5] - a[4] * a[5]; }).slice(0, o.most - x.length));
  }
  for (i = 0; i < L.length; i++) {
    q = L[i]; z = isBackView ? 8 - q[6] : q[6]; x = isBackView ? -q[2] : q[2];
    gq(t, (o.key || "s") + "_" + q[0], cx + x * px, cy + (q[3] + (o.up && q[3] > 13 ? 0.7 : 0)) * px, q[4] * px, q[5] * px, o.tint || q[1], 0.012 + z * 0.0042 + i * 0.00005, o.btn, o.btn ? "[OK]" : null, 0.016);
  }
}
function bmBall(ui, key, n, x, y, s, dz) {                    // a ball: colored half, white half, belt, button
  var c = BM_ITEMS[n][6]; dz = dz || 0.03;
  gq(ui, key + "a", x, y, s * 0.72, s, c, dz); gq(ui, key + "b", x, y, s, s * 0.7, c, dz + 0.001);
  gq(ui, key + "c", x, y - s * 0.26, s * 0.84, s * 0.42, "#fff4dc", dz + 0.005); gq(ui, key + "d", x, y, s * 1.02, s * 0.14, "#2a2a34", dz + 0.009); gq(ui, key + "e", x, y, s * 0.26, s * 0.26, "#5ad8ff", dz + 0.013);
}
function bmItemArt(ui, key, n, x, y, s) {                     // small picture of an item: 2 - 4 boxes
  var I = BM_ITEMS[n], k = I[3].charAt(0);
  if (k === "o") { gq(ui, key + "a", x, y, s, s, I[6], 0.018); gq(ui, key + "b", x, y - s * 0.27, s, s * 0.46, "#fff4dc", 0.022); gq(ui, key + "c", x, y, s * 0.34, s * 0.3, "#2a2a34", 0.026); }
  else if (k === "h") { gq(ui, key + "a", x, y - s * 0.12, s * 0.72, s * 0.76, I[6], 0.018); gq(ui, key + "b", x, y + s * 0.38, s * 0.32, s * 0.24, "#e8edf2", 0.022); }
  else { gq(ui, key + "a", x, y, s * 0.66, s * 0.9, I[6], 0.018); gq(ui, key + "b", x, y, s * (k === "c" ? 0.5 : 0.3), s * (k === "c" ? 0.18 : 0.5), "#ffffff", 0.022); if (k === "c") gq(ui, key + "c", x, y, s * 0.18, s * 0.5, "#ffffff", 0.0225); }
}
function bmBar(ui, key, x, y, w, h, k, color, dz) {           // in 24 steps: fewer changes on the screen. color "hp" = green, yellow, red
  k = k > 0 ? Math.max(1, Math.round(Math.min(1, k) * 24)) / 24 : 0; dz = dz || 0.012;
  gq(ui, key + "b", x, y, w, h, "#3c4350", dz);
  if (k > 0) gq(ui, key, x - w / 2 + w * k / 2, y, w * k, h, color === "hp" ? k > 0.5 ? "#30d060" : k > 0.21 ? "#f0c020" : "#e03838" : color, dz + 0.005);
}
function bmText(ui, key, x, y, size, w, text, color, align) { gt(ui, key, x, y, gFit(text, w, size), text, color, align); }
function bmLines(ui, key, text, y, dy, size, em, color) {     // a text in the middle, wrapped, | = a new line
  var L = [], line, put = function (w, fine) {                 // new lines at a space or a comma; inside of long Japanese parts before a new word
    if (snsEm(line + w) <= em) line += w;
    else if (!fine && snsEm(w) > em) w.replace(/([ぁ-えか-こさ-ん])(?=[ァ-ヶ一-龠「])/g, "$1\u200b").split("\u200b").forEach(function (v) { put(v, true); });
    else { if (line) L = L.concat(snsWrap(line.trim(), em, 99)); line = w; }
  };
  text.split("|").forEach(function (q) {
    line = ""; q.replace(/([、。!?])(?=[^ 、。!?」])/g, "$1\u200b").split(/(?= )|\u200b/).forEach(function (w) { put(w); });
    L = L.concat(snsWrap(line.trim(), em, 99));
  });
  L.forEach(function (q, i) { bmText(ui, key + i, 0, y + ((L.length - 1) / 2 - i) * dy, size, 0.57, q, color || "#ffffff"); });
  return L.length;
}
function bmBox(ui, key, x, y, w, h) { gq(ui, key + "f", x, y, w + 0.014, h + 0.014, "#ffffff", 0.002); gq(ui, key + "p", x, y, w, h, "#141820", 0.007); }      // dark panel with a white edge
function bmBack(ui, word) { gb(ui, "back", 0, -0.53, 0.4, 0.072, "#2c2c31", word || ui.t("BACK", "戻る"), "back", 0.046); }
function bmTop(ui, left, right, color) {
  var s = right ? gFit(right, 0.27, 0.044) : 0, w = right ? snsEm(right) * s + 0.02 : 0;
  gt(ui, "h1", -0.29, 0.518, gFit(left, 0.575 - w, 0.054), left, "#ffffff", "left"); if (right) gt(ui, "h2", 0.29, 0.518, s, right, color || "#ffd860", "right");
}
function bmTypes(ui, s) { return BM_DEX[s].ty.map(function (k) { return tagInk(BM_TYPES[k][3]) + bmW(ui.t, BM_TYPES[k]); }).join(" "); }
function bmMon(ui, s) { return bmW(ui.t, BM_DEX[s].n); }
function bmG0(n) { return pfmt(n) + "G"; }
function bmScene(ui, a, y, h, most) {                         // sky, ground and a few things of an area
  var K = BM_LOOK[a];
  gq(ui, "sky", 0, y, 0.61, h, K[0], -0.004); gq(ui, "gnd", 0, y - h * 0.33, 0.61, h * 0.34, K[1], 0.0005);
  K.slice(2, 2 + most).forEach(function (q, i) { var w = q[3] * 0.61, b = q[4] * h * 0.9; gq(ui, "sc" + i, q[1] * 0.61, y - h * 0.16 + q[2] * h * 0.9, w, b, q[0], -0.001 + i * 0.0004); });
}
// The mark of a status: a small colored plate with its name
function bmMark2(ui, key, x, y, t) { var q = BM_STATUS[t]; if (!q) return; gq(ui, key, x, y, 0.105, 0.038, q[2], 0.066); bmText(ui, key, x, y, 0.034, 0.094, bmW(ui.t, q), "#ffffff"); }
// Hides the parts of a creature for a moment (it blinks) without deleting them
function bmBlink(ui, V, key, off) {
  var N = ui.state.N, k, m;
  V.off = V.off || {};
  if (!!V.off[key] === !!off) return;
  V.off[key] = off;
  for (k in N) if (k.indexOf("q" + key + "_") === 0 && (m = PMESH[N[k].id])) { m.hid = !!off; bannerSee(ui.pid, m.id, !off); }
}

// ---- The battle, the same for wild ones, trainers and other players ------------------------------------------------------
function bmEase(q, run) {                                     // HP go down (or up) on the screen in a few steps
  var d = q.h - q.y;
  return q.y = !run || !(Math.abs(d) > q.H / 12) ? q.h : Math.round(q.y + d / 2);
}
function bmPanels(ui, V, B, me, now) {
  var D = V.D, f = D[1 - me], u = D[me], t = ui.t, run = V.q < B.E.length || now < V.next, i, n, T, k;
  if (f && !f.off) {
    gq(ui, "fp", -0.125, 0.473, 0.35, 0.15, "#141820", 0.066);
    bmText(ui, "fn", -0.29, 0.522, 0.046, 0.33, bmMon(ui, f.s), "#ffffff", "left"); bmText(ui, "fl", -0.29, 0.476, 0.037, 0.33, "Lv" + f.l + " " + bmTypes(ui, f.s), "#ffffff", "left");
    if (f.t) bmMark2(ui, "ft", 0.0, 0.376, f.t);
    bmBar(ui, "fh", -0.125, 0.43, 0.325, 0.022, bmEase(f, run) / f.H, "hp", 0.074);
  }
  if (u && !u.off) {
    gq(ui, "up", 0.125, -0.017, 0.35, 0.17, "#141820", 0.066);
    k = bmEase(u, run); bmText(ui, "un", -0.04, 0.041, 0.046, 0.33, bmMon(ui, u.s), "#ffffff", "left"); gt(ui, "ul", -0.04, -0.004, 0.038, "Lv" + u.l, "#ffffff", "left"); gt(ui, "uh", 0.292, -0.004, 0.038, "HP " + k + "/" + u.H, "#ffffff", "right");
    if (u.t) bmMark2(ui, "ut", 0.248, 0.09, u.t);
    bmBar(ui, "uh", 0.125, -0.044, 0.325, 0.022, k / u.H, "hp", 0.074);
    if (B.k !== "vs") { n = bmNeed(u.l); bmBar(ui, "ux", 0.125, -0.074, 0.325, 0.011, (u.x - n) / (bmNeed(u.l + 1) - n), "#38b6ff", 0.074); }
  }
  for (k = 0; k < (B.k === "wild" ? 0 : B.k === "vs" ? 2 : 1); k++) for (T = B.S[k ? me : 1 - me].T, i = 0; i < T.length; i++) gq(ui, "d" + k + i, (k ? -0.03 : -0.284) + i * 0.032, k ? -0.077 : 0.38, 0.022, 0.022, (T[i].h > 0 ? "#ffcf40" : "#59606c"), 0.074);      // how many are left
}
function bmFighters(ui, V, B, me, now) {
  var beat = Math.floor(now / 650) % 2;
  [1 - me, me].forEach(function (s, k) {
    var u = V.D[s], a = V.an[s], p = a ? (now - a.at) / a.ms : 2, x = k ? -0.145 : 0.155, y = k ? -0.08 : 0.165, key = k ? "me" : "fo", i, c, sc = k ? 0.28 : 0.265, d = k ? 1 : -1, w;
    gq(ui, "pl" + k, x, y + 0.004, 0.27, 0.03, pShade(BM_LOOK[B.a][1], 0.72), 0.006);
    if (a && a.k === "ball" || u && u.ball !== undefined) {
      c = a && a.k === "ball" ? (now - a.at) : 1e9; w = c > 450 && c < 450 + (a ? a.n : 0) * 550 ? Math.sin((c - 450) / 550 * 6.28) * 0.022 : 0;      // it flies, then it shakes
      bmBall(ui, "ball", u.ball !== undefined ? u.ball : a.it, x + w + (c < 300 ? (c / 300 - 1) * 0.3 : 0), y + 0.045 + (c < 300 ? Math.sin(c / 300 * 3.14) * 0.09 : 0), 0.075);
      if (c < 250 && u && !u.off) drawBlokemonSprite(ui, u.s, x, y, sc, !!k, { key: key });
      return;
    }
    if (!u || u.off) { bmBlink(ui, V, key, false); return; }
    if (p < 1) {
      if (a.k === "go") x += Math.sin(p * 3.14) * 0.075 * d, y += Math.sin(p * 3.14) * 0.02 * d; else if (a.k === "in") y -= (1 - p) * 0.05; else if (a.k === "fall") { y -= p * 0.06; }
    }
    drawBlokemonSprite(ui, u.s, x, y, sc, !!k, { key: key, up: beat === k && !(p < 1) });
    if (p < 1 && a.k === "hit") V.bl[s] = Math.floor((now - a.at) / 100) % 2 === 0; else V.bl[s] = false;
    a = V.fx[s];
    if (a && now >= a.at && now - a.at < a.ms) { p = (now - a.at) / a.ms; for (i = 0; i < 4; i++) { w = 0.03 + p * 0.09; gq(ui, "fx" + k + i, x + (i % 2 ? w : -w), y + 0.13 + (i > 1 ? w : -w) + (a.up || 0) * p * 0.05, 0.034, 0.034, a.c, 0.062); } }
  });
}
function bmTxt(ui, B, e, me) {
  return bmW(ui.t, e.x).replace(/\{(\d)\}/g, function (_, i) {
    var a = e.a[i];
    if (Array.isArray(a)) return typeof a[0] === "number" ? ui.t(a[1], a[2]) : bmW(ui.t, a);
    if (a && a.s !== undefined) return (a.side === me ? "" : B.k === "wild" ? ui.t("wild ", "野生の ") : ui.t("foe ", "相手の ")) + bmMon(ui, a.s);
    return String(a);
  }).replace(/^[a-z]/, function (c) { return c.toUpperCase(); });
}
