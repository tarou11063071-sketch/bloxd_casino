// ============================================================================
// 02_phone_text.js  -  Text on the phone screen and in the right HUD
// ----------------------------------------------------------------------------
// 1) SIGNS  : big digits / letters made of boxes (2-3 boxes per letter: one filled
//             box plus holes in the color behind it). Always on. Digits, A-Z, arrows.
// 2) LABELS : real text (Japanese too): the name tag of a tiny hidden mesh on every
//             button. How big the game draws a name tag is not documented, so each
//             player fits size and height once: Settings > Text, or /phone_text.
// 3) LETTERS: words made of block meshes (BloxdBlock), A-Z / 0-9 / katakana (02_phone_font.js). The game shows the
//             nearest 100 meshes of every block name, so letters of three white blocks = 300 pieces more than the 100 boxes.
//             Where the game puts such a mesh (its bottom or its middle) is not documented, so the
//             player clicks once on the sample that can be read (openLetterCheck).
// 4) HUD    : RightInfoText as colored lines with font sizes (plain text if refused).
// ============================================================================

// ---- 1) SIGNS ----------------------------------------------------------------
// glyph = [width, [col, row (from the top), w, h, ink (1 = letter, 0 = hole)] ...], 5 rows
var PF = [0, 0, 3, 5, 1];
var PGLYPH = {
  "0": [3, PF, [1, 1, 1, 3, 0]], "1": [2, [1, 0, 1, 5, 1], [0, 0, 1, 1, 1]], "2": [3, PF, [0, 1, 2, 1, 0], [1, 3, 2, 1, 0]],
  "3": [3, PF, [0, 1, 2, 1, 0], [0, 3, 2, 1, 0]], "4": [3, [0, 0, 1, 3, 1], [1, 2, 1, 1, 1], [2, 0, 1, 5, 1]],
  "5": [3, PF, [1, 1, 2, 1, 0], [0, 3, 2, 1, 0]], "6": [3, PF, [1, 1, 2, 1, 0], [1, 3, 1, 1, 0]], "7": [3, [0, 0, 3, 1, 1], [2, 1, 1, 4, 1]],
  "8": [3, PF, [1, 1, 1, 1, 0], [1, 3, 1, 1, 0]], "9": [3, PF, [1, 1, 1, 1, 0], [0, 3, 2, 1, 0]],
  A: [3, PF, [1, 1, 1, 1, 0], [1, 3, 1, 2, 0]], B: [3, PF, [1, 1, 1, 1, 0], [1, 3, 1, 1, 0], [2, 2, 1, 1, 0]], C: [3, PF, [1, 1, 2, 3, 0]],
  D: [3, PF, [1, 1, 1, 3, 0], [2, 0, 1, 1, 0], [2, 4, 1, 1, 0]], E: [3, PF, [1, 1, 2, 1, 0], [1, 3, 2, 1, 0]], F: [3, PF, [1, 1, 2, 1, 0], [1, 3, 2, 2, 0]],
  G: [3, PF, [1, 1, 2, 1, 0], [1, 2, 1, 2, 0]], H: [3, PF, [1, 0, 1, 2, 0], [1, 3, 1, 2, 0]], I: [1, [0, 0, 1, 5, 1]],
  J: [3, [2, 0, 1, 5, 1], [0, 4, 2, 1, 1], [0, 3, 1, 1, 1]], K: [3, [0, 0, 1, 5, 1], [1, 2, 1, 1, 1], [2, 0, 1, 2, 1], [2, 3, 1, 2, 1]],
  L: [3, [0, 0, 1, 5, 1], [1, 4, 2, 1, 1]], M: [5, [0, 0, 5, 1, 1], [0, 1, 1, 4, 1], [2, 1, 1, 4, 1], [4, 1, 1, 4, 1]],
  N: [4, [0, 0, 1, 5, 1], [3, 0, 1, 5, 1], [1, 1, 1, 1, 1], [2, 2, 1, 1, 1]], O: [3, PF, [1, 1, 1, 3, 0]], P: [3, PF, [1, 1, 1, 1, 0], [1, 3, 2, 2, 0]],
  Q: [4, PF, [1, 1, 1, 3, 0], [3, 4, 1, 1, 1]], R: [3, PF, [1, 1, 1, 1, 0], [2, 2, 1, 1, 0], [1, 3, 1, 2, 0]], S: [3, PF, [1, 1, 2, 1, 0], [0, 3, 2, 1, 0]],
  T: [3, [0, 0, 3, 1, 1], [1, 1, 1, 4, 1]], U: [3, PF, [1, 0, 1, 4, 0]], V: [3, [0, 0, 1, 4, 1], [2, 0, 1, 4, 1], [1, 4, 1, 1, 1]],
  W: [5, [0, 4, 5, 1, 1], [0, 0, 1, 4, 1], [2, 0, 1, 4, 1], [4, 0, 1, 4, 1]], X: [3, [0, 0, 1, 2, 1], [2, 0, 1, 2, 1], [1, 2, 1, 1, 1], [0, 3, 1, 2, 1], [2, 3, 1, 2, 1]],
  Y: [3, [0, 0, 1, 3, 1], [2, 0, 1, 3, 1], [1, 2, 1, 3, 1]], Z: [3, PF, [0, 1, 2, 1, 0], [1, 3, 2, 1, 0]],
  x: [3, [0, 1, 1, 1, 1], [2, 1, 1, 1, 1], [1, 2, 1, 1, 1], [0, 3, 1, 1, 1], [2, 3, 1, 1, 1]],
  ":": [1, [0, 1, 1, 1, 1], [0, 3, 1, 1, 1]], ".": [1, [0, 4, 1, 1, 1]], "-": [3, [0, 2, 3, 1, 1]], "+": [3, [0, 2, 3, 1, 1], [1, 1, 1, 3, 1]],
  "=": [3, [0, 1, 3, 1, 1], [0, 3, 3, 1, 1]], "/": [3, [2, 0, 1, 2, 1], [1, 2, 1, 1, 1], [0, 3, 1, 2, 1]],
  "<": [3, [0, 2, 1, 1, 1], [1, 1, 1, 3, 1], [2, 0, 1, 5, 1]], ">": [3, [2, 2, 1, 1, 1], [1, 1, 1, 3, 1], [0, 0, 1, 5, 1]],
  "^": [5, [2, 1, 1, 1, 1], [1, 2, 3, 1, 1], [0, 3, 5, 1, 1]], "v": [5, [2, 3, 1, 1, 1], [1, 2, 3, 1, 1], [0, 1, 5, 1, 1]], " ": [1]
};
function signWidth(str) {                                  // in cells
  var w = 0;
  for (var i = 0; i < str.length; i++) w += (PGLYPH[str.charAt(i)] || PGLYPH[" "])[0] + 1;
  return Math.max(1, w - 1);
}
function signCost(str) {                                   // boxes needed
  var n = 0;
  for (var i = 0; i < str.length; i++) n += (PGLYPH[str.charAt(i)] || PGLYPH[" "]).length - 1;
  return n;
}
// 950 / 1.2K / 35K / 4.1M
function shortNum(n) {
  n = Math.floor(Math.abs(n));
  if (n < 1000) return String(n);
  var u = n < 1000000 ? [1000, "K"] : n < 1000000000 ? [1000000, "M"] : [1000000000, "B"], v = Math.floor(n / u[0] * 10) / 10;
  return (v >= 10 ? Math.floor(v) : v) + u[1];
}
// digits while they fit, short form for big amounts
function signNum(n) { return Math.abs(n) < 1000000 ? String(Math.floor(n)) : shortNum(n); }

// Draw a sign centered at (x, y), letters h high. All or nothing: [] when the budget is used up.
// opt: { align: "left" | "right", maxW, dz, display: true = shown together with labels, bg: color behind it }
// Taken from the mesh behind it: the color of the holes, the prompt and the click.
function signPlate(ph, x, y) {
  var b = null, S = ph.S;
  for (var i = 0; i < ph.content.length; i++) {
    var m = PMESH[ph.content[i]];
    if (m && m.color && !m.sign && Math.abs(m.lx - x * S) <= m.lw / 2 && Math.abs(m.ly - y * S) <= m.h / 2 && (!b || m.lz >= b.lz)) b = m;
  }
  for (i = 0; i < ph.chrome.length && !b; i++) { var c = PMESH[ph.chrome[i]]; if (c && c.btnId && Math.abs(c.lx - x * S) <= c.lw / 2 && Math.abs(c.ly - y * S) <= c.h / 2) b = c; }      // HOME, CLOSE
  return b;
}
function drawSign(ph, x, y, h, str, fg, opt) {
  str = String(str); opt = opt || {};
  var btn = signPlate(ph, x, y), ids = [], i, k, S = ph.S;
  var bg = opt.bg || (btn ? btn.color : PD(ph.pid).theme), bgGlow = opt.bg ? opt.bg : btn ? btn.glow : pShade(bg, PHONE_CONFIG.SCREEN_LIGHT);
  fg = pInk(fg, bg);
  if (textOn(ph.pid) && !opt.display) return ids;          // the label says it already
  if (labelsOn(ph.pid) && !opt.boxes && !opt.letters && ph.nLabels + (ph.labelReq || []).length < PHONE_CONFIG.MAX_LABELS - 1) {      // real digits like all the other words
    var em = snsEm(str), z = Math.min(h * 1.25, (opt.maxW || 9) / em), lid = drawLabel(ph, opt.align === "left" ? x + em * z / 2 : opt.align === "right" ? x - em * z / 2 : x, y, em * z, z, str, null, fg, true);
    if (lid !== null) { (ph.signRects || (ph.signRects = [])).push([x, y]); return [lid]; }
  }
  var asBlocks = opt.letters || lettersOn(ph.pid) && letterMode(ph.pid);
  if (asBlocks && !opt.boxes) {
    ids = drawLetters(ph, x, y, h, str, fg, { align: opt.align, maxW: opt.maxW, dz: opt.dz, btn: btn, mode: asBlocks });
    if (ids.length) { if (opt.display) (ph.signRects || (ph.signRects = [])).push([x, y]); return ids; }
  }
  var must = opt.must && ph.max >= 60;                     // important number: may go up to HARD_MESHES
  if ((must ? PHONE_CONFIG.HARD_MESHES - phoneBoxes(ph) : phoneRoom(ph)) < signCost(str)) return ids;
  var cells = signWidth(str), px = h / 5;
  if (opt.maxW && cells * px > opt.maxW) px = opt.maxW / cells;
  var cx = opt.align === "left" ? x : opt.align === "right" ? x - cells * px : x - cells * px / 2, top = y + px * 2.5, dz = Z_UI + (opt.dz || 0.017);
  for (i = 0; i < str.length; i++) {
    var g = PGLYPH[str.charAt(i)] || PGLYPH[" "];
    for (k = 1; k < g.length; k++) {
      var q = g[k], col = q[4] ? fg : bg;
      var id = privateBox(ph, cx + (q[0] + q[2] / 2) * px, top - (q[1] + q[3] / 2) * px, dz + (q[4] ? 0 : 0.007),
        q[2] * px, q[3] * px, 0.008, col, btn ? btn.prompt : null, btn ? btn.btnId : null, q[4] ? fg : bgGlow, must);
      if (id !== null) { PMESH[id].sign = true; ph.content.push(id); ids.push(id); }
    }
    cx += (g[0] + 1) * px;
  }
  if (opt.display) (ph.signRects || (ph.signRects = [])).push([x, y]);
  return ids;
}

// ---- 2) LABELS -----------------------------------------------------------------
// d.text = { on, k: blocks per font px, up: how far the text floats above its mesh (blocks),
//            mode: 1 = name tag, 2 = multilineTextBox, seen: the fit screen was shown once }
function phoneTextCfg(pid) {
  var d = PD(pid);
  if (!d.text) {
    var t = dbGetJSON(pid, "phone_text", null) || {};
    d.text = { on: typeof t.on === "boolean" ? t.on : PHONE_CONFIG.LABELS, k: t.k > 0 ? t.k : PHONE_CONFIG.LABEL_K, up: typeof t.up !== "number" ? PHONE_CONFIG.LABEL_UP : t.v === 2 ? t.up : Math.round((t.up + 0.155) * 1000) / 1000,      // v 2: older versions stood 0.155 too high
              
               mode: t.mode === 2 ? 2 : 1, seen: t.seen === 2 || t.on === true || PHONE_CONFIG.LABELS };   // 2: "true" was saved by a version whose screens stopped halfway
  }
  return d.text;
}
function savePhoneText(pid) { var t = phoneTextCfg(pid); dbSetP(pid, "phone_text", JSON.stringify({ on: t.on, k: t.k, up: t.up, v: 2, mode: t.mode, seen: t.seen ? 2 : 0 })); }
function labelsOn(pid) { return !!phoneTextCfg(pid).on || !!(PHONES[pid] && PHONES[pid].lite); }      // lite: many phones are open (02_phone_zlite.js)
function textOn(pid) { return labelsOn(pid) || lettersOn(pid); }      // words are drawn, so pictures and short marks on buttons are left out

function textEm(s) { return Math.max(0.5, snsEm(s)); }      // width in letters: Japanese 1, capitals about 0.7, others about 0.55
var LABEL_MIN = 0.032;                                    // smallest letter height (screen units)
// "[DEPOSIT] +100 (click = ...)" -> "DEPOSIT +100", or only "+100" when the button is small
function labelText(prompt, w, h) {
  var s = String(prompt).replace(/\s*\([^)]*\)/g, "").replace(/\s+/g, " ").trim(), m = /^\[([^\]]+)\]\s*(.*)$/.exec(s);
  var fit = function (t) { return Math.min(h * 0.76, w * 0.93 / textEm(t)); };
  if (m) {
    s = m[2] ? m[1] + " " + m[2] : m[1];
    if (m[2] && fit(s) < LABEL_MIN) s = m[2];
  }
  var size = fit(s);
  if (size < LABEL_MIN && size < h * 0.76) {
    while (s.length > 3 && fit(s + "..") < LABEL_MIN) s = s.slice(0, -1);
    s += ".."; size = fit(s);
  }
  return { str: s, size: size };
}
function labelColor(bg) {                                  // dark letters on a bright button
  var v = parseInt(bg.slice(1), 16);
  return (((v >> 16) & 255) * 0.3 + ((v >> 8) & 255) * 0.59 + (v & 255) * 0.11) > 125 ? "#14161c" : "#ffffff";
}
function labelInk(color) { var v = color ? pLum(color) : 0; return v > 175 ? color : v > 110 ? pMix(color, "#ffffff", 0.4) : "#ffffff"; }      // the game draws a black edge around name tags: dark letters can not be read
// The mesh that carries the text for (x, y) of the screen. pPlace puts it on the line from the eyes to that point, a bit in front,
// so the text stays on its button from every angle, and LABEL_UP lower, because a name tag floats above its mesh.
function labelHost(ph, x, y, icon, size) {
  var id = privateBox(ph, x, y, Z_UI + 0.013, 0.006, 0.006, 0.006, "#000000", null, null, null, true);
  if (id === null) return null;
  var m = PMESH[id], F, same = m.isLabel;                    // same: it was on the screen before (phoneKeep)
  m.color = null; m.back = null; m.isLabel = true; m.isIcon = !!icon; m.test = !!ph.farTest; F = labelFar(ph, size, m);
  if (!same || m.size !== size || m.F !== F) { m.size = size; m.F = F; pPlace(m, ph); }
  if (!icon) ph.nLabels++;                                 // a picture counts like a box
  ph.content.push(id);
  return id;
}
function labelSpot(m, ph) {
  var e = [ph.frame.ox - ph.vec[0], ph.frame.oy - ph.vec[1], ph.frame.oz - ph.vec[2]], x = e[0] - m.wx, y = e[1] - m.wy, z = e[2] - m.wz, far = m.F > 1;
  if (far && ph.app !== "snsreal") y += PD(ph.pid).farUp || 0;
  var f = far ? 1 - m.F : Math.min(0.5, PHONE_CONFIG.LABEL_FRONT * ph.S / (Math.sqrt(x * x + y * y + z * z) || 1));
  var c = phoneTextCfg(ph.pid);
  return [m.wx + x * f, m.wy + y * f - c.up + (ph.pc ? PC_UP : 0) - (c.mode === 2 ? 0 : PHONE_CONFIG.LABEL_RISE * m.size * ph.S * (m.F || 1)), m.wz + z * f];
}
// Sharp words. PD.far = "top": the whole phone is farther away, in front of everything. "on": only the words are far behind the screen, bigger in the same
// measure (farUp = small correction of their height). "off", or null = not asked yet
function textFar(pid) {
  var d = PD(pid), v;
  if (d.far === undefined) { v = String(dbGetP(pid, PHONE_CONFIG.DB_FAR) || "").split(","); d.farOld = v[2] !== "2"; d.far = v[0] || null; d.farUp = d.farOld ? 0 : Number(v[1]) || 0; }      // 2: the question with the green board
  return d.far;
}
function textTop(pid) { return textFar(pid) === "top"; }
function textFarSet(pid, v) { textFar(pid); PD(pid).far = v; PD(pid).farOld = false; dbSetP(pid, PHONE_CONFIG.DB_FAR, v + "," + PD(pid).farUp + ",2"); }
function farAsk(pid) { textFar(pid); return labelsOn(pid) && PD(pid).farOld && phoneTextCfg(pid).mode !== 2 && PHONE_CONFIG.TEXT_FAR > 0; }
function labelFar(ph, size, m) {                             // so many times farther away and bigger than on the phone
  var C = PHONE_CONFIG, own = APP_REGISTRY[ph.app], v = ph.vec, c = phoneTextCfg(ph.pid);
  if (ph.flat || ph.fix && !(m && m.test) || !(m && m.test) && textFar(ph.pid) !== "on" || !C.FOLLOW || c.mode === 2 || ph.app === "camhand" || own && own.aim) return 1;
  return Math.max(1, Math.min(C.TEXT_FAR / (Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1), C.TEXT_FAR_PX * c.k / (size * ph.S)));
}
// The player starts or stops walking. The step that makes the words smaller comes first, so they never flash up big
function labelFlat(ph, on, now) {
  var i, m, L = ph.content, start = !!ph.flat !== on;
  if (start) { ph.flat = on; ph.flatAt = now + 90; } else if (!ph.flatAt || now < ph.flatAt) return; else ph.flatAt = 0;
  for (i = 0; i < L.length; i++) if ((m = PMESH[L[i]]) && m.txt) {
    if (!start || on) { if (m.isIcon) iconWrite(ph, m.id, m.txt[0], m.txt[1], m.txt[2]); else labelWrite(ph, m.id, m.txt[0], m.txt[1], m.txt[2]); }
    if (!start || !on) { var F = labelFar(ph, m.txt[1], m); if (F !== m.F) { m.F = F; pPlace(m, ph); } }
  }
}
// Real picture of an item (or block) on the screen: the game's own icon as a name tag. size: screen units. Works without screen text too
function drawItemIcon(ph, x, y, size, item, color) {
  if (phoneRoom(ph) <= 0 || PMESH_COUNT >= PHONE_CONFIG.TOTAL_MESH_LIMIT) return null;
  var id = labelHost(ph, x, y, true, size);
  if (id === null) return null;
  iconWrite(ph, id, item, size, color);
  labelHide(ph, id);
  return id;
}
function iconWrite(ph, id, item, size, color) {
  PMESH[id].txt = [item, size, color];
  tagSend(ph.pid, id, [{ icon: item, style: glyphStyle(Math.max(8, Math.min(300, Math.round(size * ph.S * labelFar(ph, size, PMESH[id]) / phoneTextCfg(ph.pid).k))) + "px", color) }]);
}
function glyphStyle(px, color) { return color ? { fontSize: px, color: color } : { fontSize: px }; }
// In a name tag the game knows a sign only by its short name ("heart"); "fa-solid fa-heart" is a "?" there. Items start with a capital letter.
// Signs like on a real phone (Font Awesome, part of the game): one mesh instead of a picture made of 4 to 7 boxes. /phone_icons on | off
var GLYPH_BAD = {}, GLYPH_REFUSED = false;                                 // the game does not take them: pictures made of boxes
function glyphsOn(pid) {
  var d = PD(pid);
  if (d.glyphs === undefined) d.glyphs = dbGetP(pid, "phone_icons") !== "off";
  return d.glyphs && !GLYPH_REFUSED && labelsOn(pid) && phoneTextCfg(pid).mode !== 2;
}
function glyphSet(pid, on) { PD(pid).glyphs = on; dbSetP(pid, "phone_icons", on ? "on" : "off"); if (on) { GLYPH_REFUSED = false; GLYPH_BAD = {}; } if (PHONES[pid]) phoneReopen(pid); }
function glyphInk(pid, name) { return glyphsOn(pid) && !GLYPH_BAD[name] ? tagIcon(name) + " " : ""; }      // inside a text: costs nothing
function drawGlyph(ph, x, y, size, name, color) {
  if (!glyphsOn(ph.pid) || GLYPH_BAD[name]) return null;
  var id = drawItemIcon(ph, x, y, size, name, color || "#ffffff");
  return id;
}
var APP_GLYPH = { camera: "camera-alt", sns: "heart", map: "globe", bank: "coins", casino: "dice", store: "cart-shopping", settings: "gear", stats: "ranking-star", mail: "comment-dots", cash: "gem", blozon: "truck", games: "gamepad", rpg: "paw", shop: "store", eco: "flag" };
function appGlyph(ui, a, x, y, size) { return !!APP_GLYPH[a.id] && drawGlyph(PHONES[ui.pid], x, y, size * 0.58, APP_GLYPH[a.id]) !== null; }
// One label: a tiny hidden mesh below the text; its name tag (only for the owner) is the text.
function drawLabel(ph, x, y, w, h, text, bg, color, raw) {      // raw: the text as it is, letters h high
  if (ph.nLabels >= (ph.pc ? PC_LABELS : PHONE_CONFIG.MAX_LABELS) || phoneBoxes(ph) >= (PHONE_CROWD && !ph.lite && !ph.pc && ph.cap || PHONE_CONFIG.HARD_MESHES) || PMESH_COUNT >= PHONE_CONFIG.TOTAL_MESH_LIMIT) return null;
  var cfg = phoneTextCfg(ph.pid), L = raw ? { str: String(text), size: h } : labelText(text, w, h);
  if (!L.str) return null;
  var id = labelHost(ph, x, y, false, L.size);
  if (id === null) return null;
  labelWrite(ph, id, L.str, L.size, color);
  if (cfg.mode !== 2) labelHide(ph, id);
  return id;
}
function labelHide(ph, id) { if (!PMESH[id].op) pEnt(ph.pid, id, "opacity", 0); PMESH[id].op = true; }      // hides the mesh, not its name tag
// The text of a label, also a new one for a label that is there (size: height of the letters)
function labelWrite(ph, id, str, size, color) {
  var cfg = phoneTextCfg(ph.pid), px = Math.max(3, Math.min(300, Math.round(size * ph.S * labelFar(ph, size, PMESH[id]) / cfg.k * 10) / 10));
  var m = PMESH[id], old = m && m.size;
  if (m) { m.tall = m.size = size; m.txt = [str, size, color]; if (old !== size) pPlace(m, ph); }                    // a banner hides the words under it
  if (cfg.mode === 2) {                                   // its text is hidden together with the mesh, so no opacity 0 here
    pEnt(ph.pid, id, "multilineTextBox", {
      content: [{ str: str.replace(TAG_ICON, ""), style: { color: labelInk(color), fontSize: px + "px", fontWeight: "700" } }],
      backgroundColor: m && m.back || "transparent", animateIn: false, visibleThroughWalls: true
    });
    return;
  }
  tagSend(ph.pid, id, tagParts(str, { color: labelInk(color), fontSize: px + "px", fontWeight: "700" }), m && m.back);
}
// Pictures of the game inside a text: tagIcon("Iron Sword") is one letter that stands for the picture
var TAG_ICONS = [], TAG_ICON = /[\ue000-\uefff] ?/g;
function tagIcon(name) { var i = TAG_ICONS.indexOf(name); return String.fromCharCode(0xe000 + (i < 0 ? TAG_ICONS.push(name) - 1 : i)); }
// tagInk("#ff8060") + "text": the words after it have this color
var TAG_INKS = [];
function tagInk(color) { var i = TAG_INKS.indexOf(color); return String.fromCharCode(0xee00 + (i < 0 ? TAG_INKS.push(color) - 1 : i)); }
function tagParts(str, style) {
  var out = [], s = "", k, c;
  for (var i = 0; i <= str.length; i++) {
    var n = i < str.length ? str.charCodeAt(i) : 0xe000;
    if (n < 0xe000 || n > 0xefff) { s += str.charAt(i); continue; }
    if (s) out.push({ str: s, style: style });
    if (n >= 0xee00) { c = {}; for (k in style) c[k] = style[k]; c.color = TAG_INKS[n - 0xee00]; style = c; }
    else if (i < str.length) out.push({ icon: TAG_ICONS[n - 0xe000], style: style });
    s = "";
  }
  return out;
}
var TAG_BRIGHT = true;                                     // false: the game refused minLighting
function tagSend(pid, id, content, back) {
  content = content.filter(function (q) { return !(GLYPH_REFUSED && /^[a-z]/.test(q.icon) || GLYPH_BAD[q.icon]); });
  var o = { backgroundColor: back || "transparent", content: content }, b = PHONE_CONFIG.LABEL_BRIGHT, m = PMESH[id], s = m && JSON.stringify(o);
  if (m) { if (m.tag === s) return; m.tag = s; }             // these words are there already
  if (TAG_BRIGHT && typeof b === "number") o.minLighting = b;
  if (ENT_Q) pEnt(pid, id, "nameTagInfo", o); else tagApply(pid, id, o);
}
function tagApply(pid, id, o) {
  if (o.minLighting !== undefined) {
    try { api.setOtherEntitySetting(pid, id, "nameTagInfo", o); return; } catch (e) { if (!glyphFail(pid, id, o)) { TAG_BRIGHT = false; delete o.minLighting; } else return; }
  }
  pEnt(pid, id, "nameTagInfo", o);
}
function glyphFail(pid, id, o) {                            // was it the sign? Then the words without it, and the next screen has pictures made of boxes
  var bad = 0;
  o.content.forEach(function (q) {                           // which one? The game refuses the whole text for one sign that it does not know
    if (/^[a-z]/.test(q.icon)) try { api.setOtherEntitySetting(pid, id, "nameTagInfo", { content: [q] }); } catch (e) { bad++; GLYPH_BAD[q.icon] = true; PHONE_ERRORS.push("icon refused: " + q.icon); }
  });
  if (!bad) return false;
  if (Object.keys(GLYPH_BAD).length > 4) GLYPH_REFUSED = true;      // all of them, it seems
  o.content = o.content.filter(function (q) { return !GLYPH_BAD[q.icon]; }); pEnt(pid, id, "nameTagInfo", o);
  if (PHONES[pid]) PHONES[pid].timers.push({ at: Date.now(), fn: function () { if (PHONES[pid]) rebuildPhone(pid); } });
  return true;
}
// Lines of text get as big as the free room around them allows (not on computers and in games that draw many times a second)
function labelGrow(ph, q) {
  if (ph.pc || phoneFast(ph)) return;
  var i, j, r, o, z, x, w, k, ok;
  for (i = 0; i < q.length; i++) {
    r = q[i]; if (!r[10] || r[3] > 0.07) continue;
    for (k = 1.4; k > 1.04; k -= 0.07) {
      z = r[3] * k; w = r[2] * k; x = r[11] === "left" ? r[0] + (w - r[2]) / 2 : r[11] === "right" ? r[0] - (w - r[2]) / 2 : r[0];
      ok = z <= 0.062 && Math.abs(x) + w / 2 <= 0.29;
      for (j = 0; ok && j < q.length; j++) if (j !== i) {
        o = q[j];
        if (Math.abs(o[0] - x) < (o[2] + w) / 2 + 0.008 && Math.abs(o[1] - r[1]) < (o[3] + z) / 2 * 1.06) ok = false;
      }
      if (ok) { r[0] = x; r[2] = w; r[3] = z; break; }
    }
  }
}
// after a screen is drawn: labels for everything that asked for one
function flushLabels(ph, from) {                             // from: words in line before this one stay as they are
  if (ph.lite) { liteFlush(ph); return; }
  var q = ph.labelReq || [], sr = ph.signRects || [];
  ph.labelReq = []; labelGrow(ph, q);
  if (lettersOn(ph.pid)) {                                 // words on buttons first, then the rest while there is room
    for (var b = 0; b < q.length; b++) { var of = q[b][8] || q[b]; q[b][8] = letterPlate(ph, of[0], of[1]); }
    q = q.filter(function (r) { return r[8] && !r[9]; }).concat(q.filter(function (r) { return r[9]; }), q.filter(function (r) { return !r[8] && !r[9]; }));
  }
  for (var i = 0; i < q.length; i++) {
    var r = q[i], taken = false;
    if (r[10]) { drawLabel(ph, r[0], r[1], r[2], r[3], r[4], r[5], r[6], true); continue; }
    if (r[9]) { var pl = signPlate(ph, r[0], r[1]); ph.words.push({ x: r[0], y: r[1], h: r[3], str: letterText(r[4], isJP(ph.pid)), fg: pInk(r[6], pl ? pl.color : PD(ph.pid).theme), opt: r[9] }); continue; }
    for (var k = 0; k < sr.length; k++) if (Math.abs(sr[k][0] - r[0]) < r[2] / 2 && Math.abs(sr[k][1] - r[1]) < r[3] / 2) taken = true;
    if (taken) continue;
    if (labelsOn(ph.pid) || r[7]) { if (drawLabel(ph, r[0], r[1], r[2], r[3], r[4], r[5], r[6]) !== null && labelsOn(ph.pid)) { var pb = r[8] || r; promptShort(ph, letterPlate(ph, pb[0], pb[1])); } }
    else if (lettersOn(ph.pid)) letterLabel(ph, r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[8]);
  }
  if (lettersOn(ph.pid)) letterPlan(ph, from || 0);
}

// ---- 3) LETTERS ------------------------------------------------------------------
// mode = place + material. place "b": a mesh stands on its position (like a box), "c": its middle is there.
// material 1 = concrete, 2 = neon. d.letters: mode, "off", or null = not asked yet
var LETTER_MODES = ["b1", "c1", "b2", "c2"];
var LETTER_BLOCKS = [           // [letter color, block names]: another name when one has 96 pieces
  ["#ffffff", ["White Concrete", "White Chalk", "White Wool"], ["White Neon", "White Concrete", "White Chalk"]],
  ["#ffd83a", ["Yellow Concrete", "Yellow Chalk"], ["Yellow Neon", "Yellow Concrete"]], ["#50e070", ["Lime Concrete", "Lime Chalk"], ["Lime Neon", "Lime Concrete"]],
  ["#ff5050", ["Red Concrete", "Red Chalk"], ["Red Neon", "Red Concrete"]], ["#60c8ff", ["Light Blue Concrete", "Light Blue Chalk"], ["Light Blue Neon", "Light Blue Concrete"]],
  ["#ff9a30", ["Orange Concrete", "Orange Chalk"], ["Orange Neon", "Orange Concrete"]], ["#15161a", ["Black Concrete", "Black Chalk"], ["Black Concrete", "Black Chalk"]]
];
var LETTER_WORD = 0;            // number of the last word (its pieces go together)
var LETTERS_REFUSED = false;    // the game does not make these meshes: boxes only
function letterMode(pid) {
  var d = PD(pid);
  if (d.letters === undefined) {
    var v = dbGetP(pid, PHONE_CONFIG.DB_LETTERS);
    if (typeof v !== "string" || !v) v = apiTry("getLobbyDbValue", PHONE_CONFIG.DB_LETTERS);      // somebody else in this world answered already
    d.letters = v === "off" || LETTER_MODES.indexOf(v) >= 0 ? v : null;
  }
  return d.letters && d.letters !== "off" ? d.letters : null;
}
function lettersOn(pid) { return !LETTERS_REFUSED && !labelsOn(pid) && !!letterMode(pid); }
function letterAsk(pid) { letterMode(pid); return PD(pid).letters === null && !labelsOn(pid) && !LETTERS_REFUSED; }
function letterSet(pid, v) {
  PD(pid).letters = v; dbSetP(pid, PHONE_CONFIG.DB_LETTERS, v);
  if (v !== "off") { LETTERS_REFUSED = false; apiTry("setLobbyDbValue", PHONE_CONFIG.DB_LETTERS, v); }
}
// A letter as few overlapping strokes: { w: width, gap, ink: [[x, y, w, h] ...] }, all in parts of the letter height.
// font 1 = 7 rows (FONT7), 0 = 5 rows: about a third fewer strokes, for screens with very many words
var LETTER_INK = [{}, {}];
function letterInk(ch, font) {
  font = FONT7[ch] && (font !== 0 || !PGLYPH[ch]) ? 1 : 0;
  if (LETTER_INK[font][ch]) return LETTER_INK[font][ch];
  var R = font ? 7 : 5, W, on = [], i, x, y, w, h, left = 0, out = [], marks = 0;
  if (font) {
    var q = FONT7[ch].split("@"), rows = q[0].split(" ");
    marks = Number(q[1] || 0); W = rows[0].length;
    for (y = 0; y < R; y++) for (x = 0; x < W; x++) on.push(rows[y].charAt(x) === "#" ? 1 : 0);
  } else {
    var g = PGLYPH[ch] || PGLYPH[" "];
    W = g[0];
    for (i = 0; i < W * R; i++) on.push(0);
    for (i = 1; i < g.length; i++) for (y = 0; y < g[i][3]; y++) for (x = 0; x < g[i][2]; x++) on[(g[i][1] + y) * W + g[i][0] + x] = g[i][4];
  }
  for (i = 0; i < on.length; i++) left += on[i];
  while (left > 0) {                                       // the rectangle that covers most of what is missing
    var best = null;
    for (y = 0; y < R; y++) for (x = 0; x < W; x++) for (h = 1; y + h <= R; h++) for (w = 1; x + w <= W; w++) {
      var n = 0, ok = true;
      for (var a = 0; a < h && ok; a++) for (var b = 0; b < w; b++) { var v = on[(y + a) * W + x + b]; if (!v) { ok = false; break; } if (v === 1) n++; }
      if (ok && n && (!best || n > best[4] || n === best[4] && w * h < best[2] * best[3])) best = [x, y, w, h, n];
    }
    for (y = 0; y < best[3]; y++) for (x = 0; x < best[2]; x++) on[(best[1] + y) * W + best[0] + x] = 2;
    left -= best[4]; out.push(best.slice(0, 4));
  }
  if (marks === 2) { out.push([W + 0.6, -0.3, 0.9, 1.9], [W + 2.1, -0.3, 0.9, 1.9]); W += 3; }      // two small strokes
  if (marks === 1) { out.push([W + 0.4, -0.4, 1.9, 1.9]); W += 2.3; }                                 // small ring (a dot)
  var bold = font ? PHONE_CONFIG.LETTER_BOLD : 0.03;       // strokes a little thicker than the grid: easier to read, and corners that touch are joined
  for (i = 0; i < out.length; i++) out[i] = [(out[i][0] - bold) / R, (out[i][1] - bold) / R, (out[i][2] + bold * 2) / R, (out[i][3] + bold * 2) / R];
  return (LETTER_INK[font][ch] = { w: W / R, gap: 1 / R, ink: out });
}
function letterCost(str, font) { var n = 0; for (var i = 0; i < str.length; i++) n += letterInk(str.charAt(i), font).ink.length; return n; }
function letterWidth(str, font) {                            // for letters 1 high
  var w = 0, g = null;
  for (var i = 0; i < str.length; i++) { g = letterInk(str.charAt(i), font); w += g.w + g.gap; }
  return g ? Math.max(0.1, w - g.gap) : 0.1;
}
// Pieces that may still be made. The meshes of a lobby are shared: with several open phones everybody gets a part
function letterShare(n) { return n < 2 ? 9999 : Math.max(0, Math.floor(PHONE_CONFIG.TOTAL_MESH_LIMIT / n) - 66); }
function letterRoom(ph) {
  var C = PHONE_CONFIG, own = Math.max(C.LETTER_MESHES, Math.min(C.LETTER_MESHES_MOST, C.TOTAL_MESH_LIMIT - 10 - phoneBoxes(ph)));
  return Math.min(own - ph.nBlocks + ph.nTiles, letterShare(Object.keys(PHONES).length) - ph.nBlocks, C.TOTAL_MESH_LIMIT - PMESH_COUNT - 6);
}
function letterBlock(color, neon) {                            // names of the blocks in this color
  var c = camRgb(color), best = null, bd = 1e9, i;
  for (i = 0; i < LETTER_BLOCKS.length; i++) {
    var q = camRgb(LETTER_BLOCKS[i][0]), d = Math.pow(c[0] - q[0], 2) + Math.pow(c[1] - q[1], 2) + Math.pow(c[2] - q[2], 2);
    if (d < bd) { bd = d; best = LETTER_BLOCKS[i][neon ? 2 : 1]; }
  }
  return best;
}
function letterFree(ph, name) { return 96 - (ph.names[name] || 0); }
// One piece of a block. Sizes and place are scaled already (S). btn: { btnId, prompt } or null. -> id or null
function blockPiece(ph, name, lx, ly, lz, w, h, d, mode, btn) {
  var fr = ph.frame, side = phoneSide(ph), id = null, size = [side ? d : w, h, side ? w : d];
  try { id = api.attemptCreateMeshEntity("BloxdBlock", { blockName: name, size: size, hideDist: PHONE_CONFIG.MESH_HIDE_DIST }, ""); }
  catch (e) { LETTERS_REFUSED = true; PHONE_ERRORS.push("block letters: " + String(e && e.message || e)); }
  if (id === null || id === undefined) return null;
  PMESH_COUNT++; ph.nBlocks++; ph.names[name] = (ph.names[name] || 0) + 1;
  var p = phoneToWorld(fr, lx, ly, lz), m = PMESH[id] = { id: id, pid: ph.pid, btnId: btn ? btn.btnId : null, prompt: null, name: name, word: LETTER_WORD, sign: true, mid: mode.charAt(0) === "c",
    lx: lx, ly: ly, lz: lz, lw: w, h: h, ld: d, color: null, glow: null, wx: p[0], wy: p[1], wz: p[2], ww: size[0], wh: h, wd: size[2] };
  privateMesh(ph.pid, id, btn && btn.prompt); visNote(ph, id);
  pPlace(m, ph);
  ph.content.push(id);
  return id;
}
// One line of letters centered at (x, y), h high. All or nothing. opt: { align, maxW, dz, btn: mesh behind it, mode, font }
function drawLetters(ph, x, y, h, str, fg, opt) {
  var mode = opt.mode || letterMode(ph.pid), font = opt.font, ids = [], i, k, S = ph.S, room = letterRoom(ph), names = null, name = null, free = 0;
  if (font === undefined) font = letterCost(str, 1) <= room ? 1 : 0;
  var need = letterCost(str, font);
  if (mode && need && room >= need) names = letterBlock(fg, mode.charAt(1) === "2");
  if (!names) return ids;
  for (i = 0; i < names.length; i++) { free += Math.max(0, letterFree(ph, names[i])); if (!name && letterFree(ph, names[i]) >= need) name = names[i]; }      // the whole word in one kind of block, if possible
  if (!name && free < need) return ids;
  var width = letterWidth(str, font);
  if (opt.maxW && width * h > opt.maxW) h = opt.maxW / width;
  LETTER_WORD++;
  var cx = opt.align === "left" ? x : opt.align === "right" ? x - width * h : x - width * h / 2, top = y + h / 2, lz = (Z_UI + (opt.dz || 0.017)) * S, d = 0.008 * S;
  for (i = 0; i < str.length; i++) {
    var g = letterInk(str.charAt(i), font);
    for (k = 0; k < g.ink.length; k++) {
      for (var f = 0; f < names.length && (!name || letterFree(ph, name) < 1); f++) if (letterFree(ph, names[f]) > 0) name = names[f];
      var q = g.ink[k], id = blockPiece(ph, name, (cx + (q[0] + q[2] / 2) * h) * S, (top - (q[1] + q[3] / 2) * h) * S, lz, q[2] * h * S, q[3] * h * S, d, mode, opt.btn);
      if (id === null) return ids;
      ids.push(id);
    }
    cx += (g.w + g.gap) * h;
  }
  return ids;
}
// Text of a button in letters that exist: A-Z 0-9 katakana. English: Japanese parts become the English words they were made from
function letterText(s, jp) {
  s = String(s);
  if (jp) { var kana = kanaText(s); if (kana !== null) return kana; }
  if (/[^\x00-\x7f]/.test(s) && TL_LOG) {
    var L = TL_LOG.slice().sort(function (a, b) { return b[0].length - a[0].length; });
    for (var i = 0; i < L.length; i++) if (/[^\x00-\x7f]/.test(L[i][0]) && s.indexOf(L[i][0]) >= 0) s = s.split(L[i][0]).join(L[i][1]);
  }
  return letterClean(s);
}
function letterClean(s) {
  s = s.replace(/\s*\([^)]*\)/g, "").toUpperCase();
  var out = "";
  for (var i = 0; i < s.length; i++) { var c = s.charAt(i); out += c === "[" || c === "]" || FONT7[c] ? c : " "; }
  return out.replace(/\s+/g, " ").trim();
}
// Japanese text in katakana: kanji words by KANA_WORDS, hiragana one to one. null: there is a kanji that is not in the list
function kanaText(s) {
  s = s.replace(/\s*\([^)]*\)/g, "");
  for (var i = 0; i < KANA_KEYS.length; i++) if (s.indexOf(KANA_KEYS[i]) >= 0) s = s.split(KANA_KEYS[i]).join(KANA_WORDS[KANA_KEYS[i]]);
  var out = "";
  for (i = 0; i < s.length; i++) {
    var n = s.charCodeAt(i);
    if (n >= 0x3041 && n <= 0x3096) n += 0x60;                // hiragana -> katakana
    if (n >= 0xff01 && n <= 0xff5e) n -= 0xfee0;              // full width -> normal
    if (n >= 0x4e00 && n <= 0x9fff) return null;
    out += String.fromCharCode(n);
  }
  return letterClean(out);
}
// Words that fit into w x h: { str, size }, or null when no letter of the text can be drawn. "[DEPOSIT] +100" -> "DEPOSIT +100", "+100" or "DEPOSIT"
function letterFit(text, w, h, jp) {
  var s = letterText(text, jp), m = /^\[([^\]]*)\]\s*(.*)$/.exec(s), C = [], i, best = null, min = PHONE_CONFIG.LETTER_MIN, top = Math.min(h * PHONE_CONFIG.LETTER_FILL, PHONE_CONFIG.LETTER_BIG);
  if (m) { if (m[2]) C.push(m[1] + " " + m[2], m[2]); C.push(m[1]); } else C.push(s);
  var fit = function (t) { return Math.min(top, (w - Math.min(0.02, w * 0.1)) / letterWidth(t, 1)); };
  for (i = 0; i < C.length; i++) {
    var c = C[i].replace(/[\[\]]/g, "").trim(), f = c ? fit(c) : 0;
    if (!f) continue;
    if (f >= Math.min(Math.max(min, top * 0.62), top)) return { str: c, size: f };
    if (!best || f > best.size * 1.15) best = { str: c, size: f };
  }
  if (!best || best.size >= min) return best;
  for (var W = best.str.split(" "); W.length > 1;) {           // too long: without the last words, or as small as it has to be (every button says something)
    W.pop();
    var t = W.join(" ");
    if (/[^ .:+=\/<>-]/.test(t) && fit(t) > best.size) { best = { str: t, size: fit(t) }; if (best.size >= min) break; }
  }
  return best;
}
function letterPlate(ph, x, y) {                              // the button behind a text: its click and its prompt
  var btn = null, all = ph.chrome.concat(ph.content);
  for (var i = 0; i < all.length; i++) {
    var m = PMESH[all[i]];
    if (m && m.btnId && !m.name && Math.abs(m.lx - x * ph.S) <= m.lw / 2 && Math.abs(m.ly - y * ph.S) <= m.h / 2) btn = m;
  }
  return btn;
}
function letterLabel(ph, x, y, w, h, text, bg, color, btn) {
  var f = letterFit(text, w, h, isJP(ph.pid));
  if (!f || LETTERS_REFUSED) return;
  promptShort(ph, btn);
  ph.words.push({ x: x, y: y, h: f.size, str: f.str, fg: color ? pInk(color, bg || "#000000") : labelColor(bg || "#000000"), opt: { btn: btn } });
}
// Enough pieces for every word? If not: letters with fewer strokes, first for words that belong to no button, then for the last buttons.
// Still not enough: words that belong to no button are left out (opt.low first). What is free then goes to the first ones again
function letterPlan(ph, from) {
  var W = ph.words, neon = String(letterMode(ph.pid)).charAt(1) === "2", all = { left: letterRoom(ph) }, G = {}, i, pass;
  var group = function (w) {                                 // pieces that are left in the color of a word
    var L = letterBlock(w.fg, neon), k = L.join(), n = 0;
    if (!G[k]) { for (var j = 0; j < L.length; j++) n += letterFree(ph, L[j]); G[k] = { left: n }; }
    return G[k];
  };
  var pay = function (w, n) { all.left -= n; group(w).left -= n; }, lack = function (w) { return all.left < 0 || group(w).left < 0; };
  var more = function (w) { return letterCost(w.str, 1) - letterCost(w.str, 0); };
  for (i = 0; i < W.length; i++) { if (i >= from) W[i].opt.font = 1; pay(W[i], letterCost(W[i].str, W[i].opt.font)); }
  for (pass = 0; pass < 2; pass++) for (i = W.length - 1; i >= from; i--) if (lack(W[i]) && !!W[i].opt.btn === (pass === 1) && W[i].opt.font && more(W[i]) > 0) { W[i].opt.font = 0; pay(W[i], -more(W[i])); }
  for (pass = 0; pass < 2; pass++) for (i = W.length - 1; i >= from; i--) if (lack(W[i]) && !W[i].opt.btn && (pass || W[i].opt.low)) { pay(W[i], -letterCost(W[i].str, W[i].opt.font)); W.splice(i, 1); }
  for (i = from; i < W.length; i++) if (!W[i].opt.font && more(W[i]) >= 0 && more(W[i]) <= Math.min(all.left, group(W[i]).left)) { W[i].opt.font = 1; pay(W[i], more(W[i])); }
}
// Words that wait: some every tick, so a new screen is never one big load. into: list that gets the ids too
function letterTick(ph) {
  for (var n = 0; ph.words.length && n < PHONE_CONFIG.LETTERS_PER_TICK;) {
    var w = ph.words[0];
    if (n && n + letterCost(w.str, w.opt.font) > PHONE_CONFIG.LETTERS_PER_TICK) return;
    ph.words.shift();
    if (LETTERS_REFUSED || w.opt.btn && !PMESH[w.opt.btn.id]) continue;
    var ids = drawLetters(ph, w.x, w.y, w.h, w.str, w.fg, w.opt);
    n += ids.length;
    for (var i = 0; w.into && i < ids.length; i++) w.into.push(ids[i]);
  }
  for (; ph.tiles.length && n < PHONE_CONFIG.LETTERS_PER_TICK; n++) {      // then the pieces of a photo
    var q = ph.tiles.shift(), S = ph.S;
    if (LETTERS_REFUSED || ph.nBlocks >= PHONE_CONFIG.TOTAL_MESH_LIMIT - 10 - phoneBoxes(ph) || PMESH_COUNT >= PHONE_CONFIG.TOTAL_MESH_LIMIT - 6 || (ph.names[q.name] || 0) >= 96) continue;
    LETTER_WORD++;
    var t = blockPiece(ph, q.name, q.x * S, q.y * S, q.z * S, q.w * S, q.h * S, 0.006 * S, letterMode(ph.pid) || "b1", q);
    if (t !== null) { PMESH[t].tile = true; ph.nTiles++; if (q.into) q.into.push(t); }
  }
}
// Takes the last words of a phone away until at most `most` pieces are left (they come back with the next screen)
function letterDrop(ph, most) {
  ph.words = []; ph.tiles = [];
  for (var i = ph.content.length - 1, word = null; i >= 0; i--) {
    var m = PMESH[ph.content[i]];
    if (!m || !m.name) continue;
    if (ph.nBlocks <= most && m.word !== word) return;
    word = m.word; ph.nBlocks--; ph.names[m.name]--; if (m.tile) ph.nTiles--; pDelete(ph.content[i]); ph.content.splice(i, 1);
  }
}
function phoneMakeRoom(pid) {                                 // one more phone: smaller parts for the others
  var n = 1;
  for (var k in PHONES) if (k !== String(pid)) n++;
  for (var q in PHONES) if (q !== String(pid) && PHONES[q].nBlocks > letterShare(n)) letterDrop(PHONES[q], letterShare(n));
}
function letterGive() {                                       // no mesh left for a box: a word somewhere makes room
  var best = null;
  for (var k in PHONES) if (PHONES[k].nBlocks && (!best || PHONES[k].nBlocks > best.nBlocks)) best = PHONES[k];
  if (!best) return false;
  var W = best.words, Q = best.tiles; letterDrop(best, best.nBlocks - 1); best.words = W; best.tiles = Q;
  return true;
}

// ---- 3) HUD ----------------------------------------------------------------------
function phoneHudOn(pid) { var d = PD(pid); if (d.hudText === undefined) { var s = dbGetP(pid, PHONE_CONFIG.DB_HUD_TEXT); d.hudText = s === "on" ? true : s === "off" ? false : PHONE_CONFIG.HUD_TEXT; } return d.hudText; }
function phoneHudSet(pid, on) { PD(pid).hudText = on; PD(pid).hudGone = false; PD(pid).hudPhotoKey = null; dbSetP(pid, PHONE_CONFIG.DB_HUD_TEXT, on ? "on" : "off"); PD(pid).hudDirty = true; if (PHONES[pid]) phoneRenderApp(PHONES[pid]); }
// The box at the side stays empty: what was there goes once
function phoneHudGone(pid) { var d = PD(pid); if (d.hudGone) return; d.hudGone = true; pOpt(pid, "RightInfoText", ""); }
// Without the text at the side: one or two lines at the top of the screen, for the apps whose numbers and results are nowhere else
var INFO_Y = 0.506;
function phoneInfo(ph) {
  var pid = ph.pid, d = PD(pid), H = ph.hud || [], coins = tl(pid, "Coins ", "コイン ") + pfmt(d.coins), st = ph.appState[ph.app] || {};
  switch (ph.app) {
    case "map": return [H[0]];
    case "bank": return [tl(pid, "Wallet ", "財布 ") + pfmt(d.coins)];
    case "casino": return [st.view && st.view !== "main" ? coins : coins + tl(pid, "   Chips ", "   チップ ") + pfmt(PHONE_HOOKS.getChips(pid))];
    case "blozon": case "cash": case "shop": return [coins];
    case "stock": return PHONE_CONFIG.CALM && labelsOn(pid) ? [coins] : [coins + "   " + (H.filter(function (q) { return /損益合計|Total P/.test(q); })[0] || "").split("   ")[0]];
    case "mail": return [H[0]];
    case "calc": case "settings": case "store": case "stats": return [appName(pid, APP_REGISTRY[ph.app])];      // title, like the top line of a real app
  }
  return [];
}
var PHONE_TITLES = /^(calc|settings|store|stats)$/;
// Dark look: name of the app big at the left, what the line says at the right, like the top of a real app
function phoneHeadDraw(ph, s) {
  var app = APP_REGISTRY[ph.app], a = appName(ph.pid, app), own = PHONE_TITLES.test(ph.app), z1 = own ? 0.066 : 0.054, w = snsEm(a) * z1, room = 0.575 - w, id;
  if (own) s = ""; else s = String(s).replace(/   +/g, "  ").trim();
  if (ph.infoKey === a + s) return;
  if (!ph.infoIds) ph.infoIds = [];
  if (ph.infoIds[0] === undefined) { id = drawLabel(ph, -0.29 + w / 2, INFO_Y + 0.006, w, z1, a, null, "#ffffff", true); if (id !== null) ph.infoIds[0] = id; }
  if (ph.infoIds[1] !== undefined) { makeUI(ph).remove(ph.infoIds[1]); ph.infoIds[1] = undefined; }
  if (s) { var z2 = Math.min(0.042, room / snsEm(s)); id = drawLabel(ph, 0.29 - snsEm(s) * z2 / 2, INFO_Y + 0.003, snsEm(s) * z2, z2, s, null, "#ffd860", true); if (id !== null) ph.infoIds[1] = id; }
  ph.infoN = 1; ph.infoKey = a + s;
}
function phoneInfoDraw(ph) {
  var L, i, k, s, z, key;
  if (phoneHudOn(ph.pid) || ph.hollow || ph.pc) return;
  L = (psafe(function () { return phoneInfo(ph); }, null) || []).filter(function (q) { return !!q; });
  if (L.length > 2) L = [L[0], L.slice(1).join("   ")];
  if (PHONE_CONFIG.CALM && labelsOn(ph.pid) && L.length === 1) { phoneHeadDraw(ph, L[0]); return; }
  key = L.join("\n");
  if (key === ph.infoKey) return;
  if (!ph.infoIds) ph.infoIds = [];
  for (i = 0; i < Math.max(L.length, ph.infoIds.length); i++) {
    s = String(L[i] || "").replace(/\s+$/, ""); k = ph.infoIds[i];
    if (k !== undefined && (!s || !PMESH[k] || L.length !== ph.infoN)) { makeUI(ph).remove(k); k = undefined; ph.infoIds[i] = undefined; }
    if (!s) continue;
    z = Math.min(L.length > 1 ? 0.044 : 0.052, 0.61 / snsEm(s));
    if (k !== undefined) labelWrite(ph, k, s, z, i || PHONE_TITLES.test(ph.app) ? "#ffffff" : "#ffd860");
    else if ((k = drawLabel(ph, 0, INFO_Y + (L.length > 1 ? 0.024 - i * 0.048 : 0), 0.6, z, s, null, i || PHONE_TITLES.test(ph.app) ? "#ffffff" : "#ffd860", true)) !== null) ph.infoIds[i] = k;
  }
  ph.infoN = L.length; ph.infoKey = key;
}
var PHONE_HUD_STYLED = true;                               // set to false when the game refuses styled text
function hudLine(str, color, size, bold) {
  return { str: str + "\n", style: { color: color, fontSize: size + "px", fontWeight: bold ? "700" : "400" } };
}
// Colors by what a line says: button lines, profit / loss, titles, normal text
function hudAutoStyle(line) {
  if (line.indexOf("> ") === 0) return hudLine("  " + line.slice(2), "#8fd0ff", 15, false);
  if (/^\[ .* \]/.test(line)) return hudLine(line, "#ffd860", 17, true);
  if (/^  [.@A-Z+] /.test(line)) return hudLine(line, "#a0f0c0", 14, false);          // radar
  if (/\+\d/.test(line) && !/-\d/.test(line)) return hudLine(line, "#80f0a0", 16, false);
  if (/-\d/.test(line) && !/\+\d/.test(line)) return hudLine(line, "#ff9090", 16, false);
  return hudLine(line, "#f2f4f8", 16, false);
}
function phoneHudStyled(pid, text) {
  var L = text.split("\n"), out = [], ph = PHONES[pid], accent = "#ffffff";
  if (ph && APP_REGISTRY[ph.app]) accent = pTint(APP_REGISTRY[ph.app].iconColor);
  var ink = ph && ph.hudInk || {};
  for (var i = 0; i < L.length; i++) {
    if (i && ink[L[i]]) out.push(hudLine(L[i], ink[L[i]][0], ink[L[i]][1], true));      // colors of the app itself
    else if (ph && i === 0) out.push(hudLine(L[i], accent, 21, true));
    else if (i === (ph ? 1 : 0)) out.push(hudLine(L[i], "#ffd860", 18, true));
    else if (/^-{4,}/.test(L[i])) out.push(hudLine(L[i], "#7a8494", 13, false));
    else out.push(hudAutoStyle(L[i]));
  }
  return out;
}
function pTint(hex) {                                      // bright version of an app color (readable on the dark box)
  var v = parseInt(hex.slice(1), 16), c = [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  for (var i = 0; i < 3; i++) c[i] = Math.floor(130 + c[i] * 0.49);
  return "#" + ((1 << 24) | (c[0] << 16) | (c[1] << 8) | c[2]).toString(16).slice(1);
}
// photo: shown after the first line, as rows of colored blocks (buildPhotoRichText)
var PHONE_HUD_PHOTO = true;                                // set to false when the game refuses the photo text
function sendPhoneHud(pid, text, photo) {
  if (photo && PHONE_HUD_STYLED && PHONE_HUD_PHOTO && photoFit(pid)) {
    var d = PD(pid), key = photo.id + "|" + photo.w + "|" + photo.fav + "|" + PHOTO_FITS.indexOf(photoFit(pid)) + "|" + text;
    if (d.hudPhotoKey === key) return;                       // a long text: not sent twice
    try {
      var rows = phoneHudStyled(pid, text), out = [rows[0]].concat(buildPhotoRichText(photo, photoFit(pid)));
      for (var i = 1; i < rows.length; i++) { var s = rows[i].str.slice(0, -1), own = PHONES[pid] && PHONES[pid].hudInk && PHONES[pid].hudInk[s]; out.push(own ? rows[i] : hudLine(s, i === 1 ? "#ffffff" : "#c8d0dc", 15, i === 1)); }
      bigOpt(pid, "RightInfoText", out);
      d.hudPhotoKey = key;
      return;
    } catch (e) {
      PHONE_ERRORS.push("photo HUD: " + String(e && e.message || e));
      if (photoFit(pid).cols > 24) { PHOTO_LONG_REFUSED = true; return sendPhoneHud(pid, text, photo); }      // too long: the same photo with fewer letters
      PHONE_HUD_PHOTO = false;
    }
  }
  PD(pid).hudPhotoKey = null;
  if (PHONE_HUD_STYLED && PHONE_CONFIG.HUD_COLORS) {
    try { bigOpt(pid, "RightInfoText", phoneHudStyled(pid, text)); return; }
    catch (e) { PHONE_HUD_STYLED = false; PHONE_ERRORS.push("styled HUD: " + String(e && e.message || e)); }
  }
  pOpt(pid, "RightInfoText", text);
}

// ---- App icons: extra parts on top of the base + accent (fractions of the icon size) ----
var APP_ART = {
  camera: [[0, -0.02, 0.32, 0.32, "#1c222a"], [0, -0.02, 0.16, 0.16, "#4a90e0"], [-0.28, 0.32, 0.18, 0.1, "#ffd040"]],
  gallery: [[0.2, 0, 0.3, 0.2, "#e84a5a"], [0, -0.2, 0.2, 0.3, "#4a8af0"], [-0.2, 0, 0.3, 0.2, "#40b860"]],
  sns: [[-0.16, -0.2, 0.16, 0.16, "#ffffff"], [-0.1, 0.12, 0.16, 0.14, "#ff4060"], [0.1, 0.12, 0.16, 0.14, "#ff4060"], [0, 0.0, 0.2, 0.18, "#ff4060"]],
  map: [[0, 0.08, 0.14, 0.14, "#ffffff"], [0, -0.2, 0.1, 0.24, "#ff3838"]],
  bank: [[0, 0.24, 0.72, 0.14, "#f0d060"], [0, -0.3, 0.74, 0.12, "#f0d060"], [0, -0.02, 0.14, 0.3, "#1f8a48"]],
  casino: [[-0.14, 0.14, 0.12, 0.12, "#8a1424"], [0.14, -0.14, 0.12, 0.12, "#8a1424"], [0, 0, 0.12, 0.12, "#8a1424"]],
  store: [[0, 0.24, 0.26, 0.14, "#ffffff"], [0, 0.22, 0.14, 0.1, "#1f6ad8"]],
  settings: [[0, 0, 0.7, 0.16, "#d0d4dc"], [0, 0, 0.16, 0.7, "#d0d4dc"], [0, 0, 0.2, 0.2, "#5a606c"]],
  stock: [[-0.1, -0.12, 0.16, 0.34, "#30e070"], [-0.3, -0.2, 0.14, 0.18, "#ff5050"]],
  stats: [[-0.12, 0.16, 0.28, 0.14, "#40d070"], [0, -0.28, 0.52, 0.14, "#ff6060"]],
  mail: [[-0.14, 0.08, 0.3, 0.07, "#2a9ae0"], [0.14, 0.08, 0.3, 0.07, "#2a9ae0"], [0, 0, 0.14, 0.08, "#2a9ae0"]],
  cash: [[-0.2, 0.17, 0.24, 0.12, "#ffffff"], [-0.2, 0.05, 0.12, 0.14, "#2fb8c8"], [0.18, -0.16, 0.1, 0.24, "#a87810"]],
  calc: [[0, 0.26, 0.56, 0.2, "#c8f0d0"], [0, -0.1, 0.06, 0.36, "#3a3f48"], [0, -0.1, 0.56, 0.06, "#3a3f48"]],
  blozon: [[-0.02, 0.14, 0.44, 0.26, "#d0a060"], [-0.02, 0.14, 0.08, 0.26, "#f0e0b0"]],
  games: [[-0.18, 0, 0.18, 0.08, "#ffffff"], [-0.18, 0, 0.08, 0.18, "#ffffff"], [0.18, 0, 0.12, 0.12, "#ff5060"]],
  rpg: [[0, -0.17, 0.62, 0.28, "#fff4dc"], [0, 0, 0.7, 0.1, "#2a2a34"], [0, 0, 0.22, 0.22, "#2a2a34"], [0, 0, 0.12, 0.12, "#5ad8ff"]]
};
function drawIconArt(ui, a, x, y, size, btnId, prompt, spare) {
  var art = APP_ART[a.id];
  if (!art || phoneRoomFor(PHONES[ui.pid], labelsOn(ui.pid) ? PHONES[ui.pid].labelReq.length : 0) - (spare || 0) < art.length) return;      // the names of the apps go first
  for (var i = 0; i < art.length; i++) {
    var q = art[i];
    ui.part(x + q[0] * size, y + q[1] * size, q[2] * size, q[3] * size, q[4], 0.022 + i * 0.002, 0.012, pShade(q[4], 0.7), prompt, btnId);
  }
}
