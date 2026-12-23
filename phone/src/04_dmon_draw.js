// ============================================================================
// 04_dmon_draw.js  -  BLOKEMON: the creatures, balls, bars, panels (drawn with gq / gt / gb of 04_dgames.js: only what changed is sent)
// ============================================================================
var BM_PARTS = {}, BM_FOLK = 100;                             // BM_ART from here on: the people of the story
function bmParts(s, plain) {                                  // the picture of a species -> [[key, color, x, y, w, h, layer] ...] in units, 34 = its height. plain = only what is in BM_ART
  var id = s + (plain ? "p" : ""), A = BM_PARTS[id], q, p, i, k, c, two, L, n = function (j) { return parseInt(p.charAt(i + j), 36); };
  if (A) return A;
  A = BM_PARTS[id] = []; q = BM_ART[s].split("|"); p = q[1];
  for (i = 0; i < p.length; i += 6) {
    c = p.charAt(i).toLowerCase(); two = c !== p.charAt(i);
    c = c === "k" ? "#16161c" : c === "w" ? "#ffffff" : "#" + q[0].substr("abcdef".indexOf(c) * 6, 6);
    for (k = two ? -1 : 1; k < 2; k += 2) A.push([i / 6 + (k < 0 ? "l" : ""), c, (n(1) - 18) * k, n(2), n(3), n(4), n(5)]);
  }
  if (plain) return A;                                        // head and body: round corners, light from above, shadow below
  L = A.filter(function (q) { return q[6] > 2 && q[6] < 6 && q[2] < 4 && q[2] > -4 && q[4] > 9 && q[5] > 7; }).sort(function (a, b) { return b[4] * b[5] - a[4] * a[5]; }).slice(0, 2);
  L.forEach(function (q, i) {
    var w = q[4], h = q[5];
    q[5] = h - 3;
    A.push(["r" + i, q[1], q[2], q[3], w - 3, h, q[6] + 0.02]); if (s >= BM_FOLK) return;
    A.push(["s" + i, pShade(q[1], 0.76), q[2], q[3] - h / 2 + 1.1, w - 3, 2.2, q[6] + 0.14], ["g" + i, pShade(q[1], 1.32), q[2] - w * 0.18, q[3] + h / 2 - 1.5, w * 0.4, 1.6, q[6] + 0.14]);
  });
  return A;
}
function bmWorth(q) { return q[4] * q[5] * (q[6] % 1 ? 0.4 : 1) + (q[1] === "#16161c" && q[6] > 6 ? 60 : 0) + (q[1] === "#ffffff" && q[6] > 6 ? 16 : 0); }
function bmUnder(q, E) { return q[4] * q[5] * (E.some(function (e) { return Math.abs(e[2] - q[2]) < q[4] / 2 && Math.abs(e[3] - q[3]) < q[5] / 2; }) ? 50 : 1); }      // how big; the head behind the eyes counts more
// A creature standing on (cx, cy), scale = how high 34 units are. From behind: no face, tail and shell in front of the body.
// o: key, tint (one color for everything), up (its upper half is a little higher: it breathes), most (so many of its biggest parts), btn
function drawBlokemonSprite(t, speciesId, cx, cy, scale, isBackView, o) {
  var px, L, i, q, z, x; o = o || {}; px = scale / 34; L = bmParts(speciesId, !!(o.most || o.tint));
  if (isBackView) L = L.filter(function (q) { return q[6] < 6; });
  if (o.max && L.length > o.max) {                            // in a battle: at most so many parts, the eyes and the big ones stay
    x = L.slice().sort(function (a, b) { return bmWorth(b) - bmWorth(a); }).slice(0, o.max);
    q = x[o.max - 1]; i = String(q[0]); i = i.slice(-1) === "l" ? i.slice(0, -1) : i + "l"; if (L.some(function (p) { return p[0] + "" === i; }) && !x.some(function (p) { return p[0] + "" === i; })) x.pop();      // no half pair
    L = L.filter(function (q) { return x.indexOf(q) >= 0; });
  }
  if (o.most) {                                               // small pictures: both eyes and the biggest parts
    x = L.filter(function (q) { return q[1] === "#16161c" && q[6] > 7 && q[2] && q[5] > 1; }).slice(0, 2);
    L = x.concat(L.filter(function (q) { return x.indexOf(q) < 0 && q[6] < 8; }).sort(function (a, b) { return bmUnder(b, x) - bmUnder(a, x); }).slice(0, o.most - x.length));
    if (o.most < 4 && x.length === 2 && (q = L[2])) { px = scale * 0.8 / Math.max(q[4], q[5]); cx -= q[2] * px; cy += scale / 2 - q[3] * px; }      // only three boxes: the face alone, bigger
  }
  for (i = 0; i < L.length; i++) {
    q = L[i]; z = isBackView ? 8 - q[6] : q[6]; x = isBackView ? -q[2] : q[2];
    gq(t, (o.key || "s") + "_" + q[0], cx + x * px, cy + (q[3] + (o.up && q[3] > 13 ? 0.7 : 0)) * px, q[4] * px, q[5] * px, o.tint || q[1], 0.012 + z * 0.0042 + i * 0.00005, o.btn, o.btn ? "[OK]" : null, 0.016);
  }
}
function bmBall(ui, key, n, x, y, s, dz) {                    // a ball: colored half, white half, belt, button
  var c = n.charAt ? n : BM_ITEMS[n][6]; dz = dz || 0.03;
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
function bmWrap(text, em) {                                   // -> lines, | = a new line
  var L = [], line, put = function (w, fine) {                 // new lines at a space or a comma; inside of long Japanese parts before a new word
    if (snsEm(line + w) <= em) line += w;
    else if (!fine && snsEm(w) > em) w.replace(/([ぁ-えか-こさ-ん])(?=[ァ-ヶ一-龠「])/g, "$1\u200b").split("\u200b").forEach(function (v) { put(v, true); });
    else { if (line) L = L.concat(snsWrap(line.trim(), em, 99)); line = w; }
  };
  text.split("|").forEach(function (q) {
    line = ""; q.replace(/([、。!?])(?=[^ 、。!?」])/g, "$1\u200b").split(/(?= )|\u200b/).forEach(function (w) { put(w); });
    L = L.concat(snsWrap(line.trim(), em, 99));
  });
  return L;
}
function bmLines(ui, key, text, y, dy, size, em, color) {     // a text in the middle
  var L = bmWrap(text, em);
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
function bmPlate(ui, key, x, y, w, h, ink, left) {            // a plate with slanted ends: two halves, one a little further, and a colored edge
  var d = left ? 1 : -1;
  gq(ui, key + "1", x + 0.007, y + h / 4, w, h / 2, "#141a34", 0.066); gq(ui, key + "2", x - 0.007, y - h / 4, w, h / 2, "#1c2446", 0.0665);
  gq(ui, key + "3", x - d * (w / 2 + 0.002), y, 0.014, h, ink, 0.0685);
}
function bmPanels(ui, V, B, me, now) {                        // the foe: top right, HP in percent. You: bottom left, HP in numbers
  var D = V.D, f = D[1 - me], u = D[me], t = ui.t, run = V.q < B.E.length || now < V.next, i, n, T, k, p = V.pop;
  if (f && !f.off) {
    bmPlate(ui, "fp", 0.085, 0.487, 0.41, 0.104, "#ff3a6e", false);
    bmText(ui, "fn", -0.105, 0.513, 0.044, 0.375, bmMon(ui, f.s) + tagInk("#ffd860") + "  Lv" + f.l, "#ffffff", "left");
    k = bmEase(f, run); bmBar(ui, "fh", 0.028, 0.462, 0.27, 0.026, k / f.H, "hp", 0.074); gt(ui, "fc", 0.27, 0.462, 0.04, Math.ceil(k / f.H * 100) + "%", "#ffffff", "right");
    if (f.t) bmMark2(ui, "ft", 0.235, 0.41, f.t);
  }
  if (u && !u.off) {
    bmPlate(ui, "up", -0.085, -0.157, 0.41, 0.104, "#3a9aff", true);
    k = bmEase(u, run); bmText(ui, "un", -0.265, -0.131, 0.044, 0.375, bmMon(ui, u.s) + tagInk("#ffd860") + "  Lv" + u.l, "#ffffff", "left");
    bmBar(ui, "uh", -0.153, -0.18, 0.225, 0.026, k / u.H, "hp", 0.074); gt(ui, "uc", 0.107, -0.18, 0.038, k + "/" + u.H, "#ffffff", "right");
    if (u.t) bmMark2(ui, "ut", -0.235, -0.083, u.t);
    if (B.k !== "vs") { n = bmNeed(u.l); k = Math.max(1, Math.round((u.x - n) / (bmNeed(u.l + 1) - n) * 24)) / 24; gq(ui, "ux", -0.085 - 0.205 * (1 - k), -0.2145, 0.41 * k, 0.009, "#38c6ff", 0.0685); }
  }
  for (k = 0; k < (B.k === "wild" ? 0 : B.k === "vs" ? 2 : 1); k++) { for (T = B.S[k ? me : 1 - me].T, n = "", i = 0; i < T.length; i++) n += tagInk(T[i].h > 0 ? k ? "#5ab4ff" : "#ff8aa8" : "#5a6078") + "●"; gt(ui, "d" + k, k ? 0.29 : -0.29, k ? -0.125 : 0.49, T.length > 4 ? 0.028 : 0.036, n, "#ffffff", k ? "right" : "left"); }      // how many are left
  if (p && now - p.at < p.ms && D[p.s]) { k = p.s === me; bmPlate(ui, "ab", k ? -0.13 : 0.13, k ? 0.135 : 0.36, 0.3, 0.056, k ? "#3a9aff" : "#ff3a6e", k); bmText(ui, "ab", k ? -0.13 : 0.13, k ? 0.135 : 0.36, 0.04, 0.27, t("Ability: ", "特性: ") + bmW(t, p.x), "#ffffff"); }      // the name of an ability
}
function bmFighters(ui, V, B, me, now) {
  var beat = Math.floor(now / 650) % 2;
  [1 - me, me].forEach(function (s, k) {
    var u = V.D[s], a = V.an[s], p = a ? (now - a.at) / a.ms : 2, x = k ? -0.14 : 0.14, y = k ? -0.1 : 0.115, key = k ? "me" : "fo", i, c, sc = k ? 0.29 : 0.275, d = k ? 1 : -1, w;
    gq(ui, "pl" + k, x, y + 0.004, 0.29, 0.034, pShade(BM_LOOK[B.a][1], 0.72), 0.006);
    if (B.a > 8) gq(ui, "pm" + k, x, y - 0.014, 0.25, 0.007, k ? "#3ad0ff" : "#ff4a8a", 0.0075);      // the light of the arena
    if (a && a.k === "ball" || u && u.ball !== undefined) {
      c = a && a.k === "ball" ? (now - a.at) : 1e9; w = c > 450 && c < 450 + (a ? a.n : 0) * 550 ? Math.sin((c - 450) / 550 * 6.28) * 0.022 : 0;      // it flies, then it shakes
      bmBall(ui, "ball", u.ball !== undefined ? u.ball : a.it, x + w + (c < 300 ? (c / 300 - 1) * 0.3 : 0), y + 0.045 + (c < 300 ? Math.sin(c / 300 * 3.14) * 0.09 : 0), 0.075);
      if (c < 250 && u && !u.off) drawBlokemonSprite(ui, u.s, x, y, sc, !!k, { key: key, max: 18 });
      return;
    }
    if (!u || u.off) { bmBlink(ui, V, key, false); return; }
    if (p < 1) {
      if (a.k === "go") x += Math.sin(p * 3.14) * 0.075 * d, y += Math.sin(p * 3.14) * 0.02 * d; else if (a.k === "in") y -= (1 - p) * 0.05; else if (a.k === "fall") { y -= p * 0.06; }
    }
    drawBlokemonSprite(ui, u.s, x, y, sc, !!k, { key: key, max: 18, up: beat === k && !(p < 1) });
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
