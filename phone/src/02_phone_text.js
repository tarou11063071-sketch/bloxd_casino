// ============================================================================
// 02_phone_text.js  -  Text on the phone screen and in the right HUD
// ----------------------------------------------------------------------------
// 1) SIGNS  : big digits / letters made of boxes (2-3 boxes per letter: one filled
//             box plus holes in the color behind it). Always on. Digits, A-Z, arrows.
// 2) LABELS : real text (Japanese too): the name tag of a tiny hidden mesh on every
//             button. How big the game draws a name tag is not documented, so each
//             player fits size and height once: Settings > Text, or /phone_text.
// 3) HUD    : RightInfoText as colored lines with font sizes (plain text if refused).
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
function drawSign(ph, x, y, h, str, fg, opt) {
  str = String(str); opt = opt || {};
  var btn = null, ids = [], i, k, S = ph.S;
  for (i = 0; i < ph.content.length; i++) {
    var m = PMESH[ph.content[i]];
    if (m && m.color && !m.sign && Math.abs(m.lx - x * S) <= m.lw / 2 && Math.abs(m.ly - y * S) <= m.h / 2 && (!btn || m.lz >= btn.lz)) btn = m;
  }
  var bg = opt.bg || (btn ? btn.color : PD(ph.pid).theme), bgGlow = opt.bg ? opt.bg : btn ? btn.glow : pShade(bg, PHONE_CONFIG.SCREEN_LIGHT);
  if (labelsOn(ph.pid) && !opt.display) return ids;        // the label says it already
  var must = opt.must && ph.max >= 60;                     // important number: may go up to HARD_MESHES
  if ((must ? PHONE_CONFIG.HARD_MESHES - ph.chrome.length - ph.content.length : phoneRoom(ph)) < signCost(str)) return ids;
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
    d.text = { on: typeof t.on === "boolean" ? t.on : PHONE_CONFIG.LABELS, k: t.k > 0 ? t.k : PHONE_CONFIG.LABEL_K, up: typeof t.up === "number" ? t.up : PHONE_CONFIG.LABEL_UP,
               mode: t.mode === 2 ? 2 : 1, seen: t.seen === 2 || t.on === true || PHONE_CONFIG.LABELS };   // 2: "true" was saved by a version whose screens stopped halfway
  }
  return d.text;
}
function savePhoneText(pid) { var t = phoneTextCfg(pid); dbSetP(pid, "phone_text", JSON.stringify({ on: t.on, k: t.k, up: t.up, mode: t.mode, seen: t.seen ? 2 : 0 })); }
function labelsOn(pid) { return !!phoneTextCfg(pid).on; }

function textEm(s) {                                      // width in letters: Japanese 1, others about 0.58
  var w = 0;
  for (var i = 0; i < s.length; i++) w += s.charCodeAt(i) > 0x2e7f ? 1 : 0.58;
  return Math.max(0.5, w);
}
var LABEL_MIN = 0.026;                                    // smallest letter height (screen units)
// "[DEPOSIT] +100 (click = ...)" -> "DEPOSIT +100", or only "+100" when the button is small
function labelText(prompt, w, h) {
  var s = String(prompt).replace(/\s*\([^)]*\)/g, "").replace(/\s+/g, " ").trim(), m = /^\[([^\]]+)\]\s*(.*)$/.exec(s);
  var fit = function (t) { return Math.min(h * 0.68, w * 0.92 / textEm(t)); };
  if (m) {
    s = m[2] ? m[1] + " " + m[2] : m[1];
    if (m[2] && fit(s) < LABEL_MIN) s = m[2];
  }
  var size = fit(s);
  if (size < LABEL_MIN && size < h * 0.68) {
    while (s.length > 3 && fit(s + "..") < LABEL_MIN) s = s.slice(0, -1);
    s += ".."; size = fit(s);
  }
  return { str: s, size: size };
}
function labelColor(bg) {                                  // dark letters on a bright button
  var v = parseInt(bg.slice(1), 16);
  return (((v >> 16) & 255) * 0.3 + ((v >> 8) & 255) * 0.59 + (v & 255) * 0.11) > 150 ? "#14161c" : "#ffffff";
}
// One label: a tiny hidden mesh below the text; its name tag (only for the owner) is the text.
function drawLabel(ph, x, y, w, h, text, bg, color) {
  if (ph.nLabels >= PHONE_CONFIG.MAX_LABELS || ph.chrome.length + ph.content.length >= PHONE_CONFIG.HARD_MESHES || PMESH_COUNT >= PHONE_CONFIG.TOTAL_MESH_LIMIT) return null;
  var cfg = phoneTextCfg(ph.pid), L = labelText(text, w, h), S = ph.S;
  if (!L.str) return null;
  var id = privateBox(ph, x, y - cfg.up / S, Z_UI + 0.05, 0.006, 0.006, 0.006, "#000000", null, null, null, true);
  if (id === null) return null;
  PMESH[id].color = null;
  ph.nLabels++;
  ph.content.push(id);
  var px = Math.max(3, Math.min(300, Math.round(L.size * S / cfg.k * 10) / 10));
  if (cfg.mode === 2) {                                   // its text is hidden together with the mesh, so no opacity 0 here
    psafe(function () {
      api.setOtherEntitySetting(ph.pid, id, "multilineTextBox", {
        content: [{ str: L.str, style: { color: color || labelColor(bg), fontSize: px + "px", fontWeight: "700" } }],
        backgroundColor: "transparent", animateIn: false, visibleThroughWalls: true
      });
    }, null);
    return id;
  }
  psafe(function () {
    api.setOtherEntitySetting(ph.pid, id, "nameTagInfo", {
      backgroundColor: "transparent",
      content: [{ str: L.str, style: { color: color || labelColor(bg), fontSize: px + "px", fontWeight: "700" } }]
    });
  }, null);
  psafe(function () { api.setOtherEntitySetting(ph.pid, id, "opacity", 0); }, null);   // hides the mesh, not its name tag
  return id;
}
// after a screen is drawn: labels for everything that asked for one
function flushLabels(ph) {
  var q = ph.labelReq || [], sr = ph.signRects || [];
  ph.labelReq = [];
  for (var i = 0; i < q.length; i++) {
    var r = q[i], taken = false;
    for (var k = 0; k < sr.length; k++) if (Math.abs(sr[k][0] - r[0]) < r[2] / 2 && Math.abs(sr[k][1] - r[1]) < r[3] / 2) taken = true;
    if (!taken && (labelsOn(ph.pid) || r[7])) drawLabel(ph, r[0], r[1], r[2], r[3], r[4], r[5], r[6]);
  }
}

// ---- 3) HUD ----------------------------------------------------------------------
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
  for (var i = 0; i < L.length; i++) {
    if (ph && i === 0) out.push(hudLine(L[i], accent, 21, true));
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
    try {
      var rows = phoneHudStyled(pid, text), out = [rows[0]].concat(buildPhotoRichText(photo, photoFit(pid)));
      for (var i = 1; i < rows.length; i++) out.push(hudLine(rows[i].str.slice(0, -1), i === 1 ? "#ffffff" : "#c8d0dc", 15, i === 1));
      api.setClientOption(pid, "RightInfoText", out);
      return;
    } catch (e) { PHONE_HUD_PHOTO = false; PHONE_ERRORS.push("photo HUD: " + String(e && e.message || e)); }
  }
  if (PHONE_HUD_STYLED && PHONE_CONFIG.HUD_COLORS) {
    try { api.setClientOption(pid, "RightInfoText", phoneHudStyled(pid, text)); return; }
    catch (e) { PHONE_HUD_STYLED = false; PHONE_ERRORS.push("styled HUD: " + String(e && e.message || e)); }
  }
  psafe(function () { api.setClientOption(pid, "RightInfoText", text); }, null);
}

// ---- App icons: extra parts on top of the base + accent (fractions of the icon size) ----
var APP_ART = {
  camera: [[0, -0.02, 0.32, 0.32, "#1c222a"], [0, -0.02, 0.16, 0.16, "#4a90e0"], [-0.28, 0.32, 0.18, 0.1, "#ffd040"]],
  gallery: [[0.2, 0, 0.3, 0.2, "#e84a5a"], [0, -0.2, 0.2, 0.3, "#4a8af0"], [-0.2, 0, 0.3, 0.2, "#40b860"]],
  map: [[0, 0.08, 0.14, 0.14, "#ffffff"], [0, -0.2, 0.1, 0.24, "#ff3838"]],
  bank: [[0, 0.24, 0.72, 0.14, "#f0d060"], [0, -0.3, 0.74, 0.12, "#f0d060"], [0, -0.02, 0.14, 0.3, "#1f8a48"]],
  casino: [[-0.14, 0.14, 0.12, 0.12, "#8a1424"], [0.14, -0.14, 0.12, 0.12, "#8a1424"], [0, 0, 0.12, 0.12, "#8a1424"]],
  board: [[0, 0.16, 0.4, 0.07, "#d86a20"], [0, 0, 0.4, 0.07, "#d86a20"], [-0.06, -0.16, 0.28, 0.07, "#d86a20"]],
  store: [[0, 0.24, 0.26, 0.14, "#ffffff"], [0, 0.22, 0.14, 0.1, "#1f6ad8"]],
  settings: [[0, 0, 0.7, 0.16, "#d0d4dc"], [0, 0, 0.16, 0.7, "#d0d4dc"], [0, 0, 0.2, 0.2, "#5a606c"]],
  stock: [[-0.1, -0.12, 0.16, 0.34, "#30e070"], [-0.3, -0.2, 0.14, 0.18, "#ff5050"]],
  stats: [[-0.12, 0.16, 0.28, 0.14, "#40d070"], [0, -0.28, 0.52, 0.14, "#ff6060"]],
  mail: [[-0.14, 0.08, 0.3, 0.07, "#2a9ae0"], [0.14, 0.08, 0.3, 0.07, "#2a9ae0"], [0, 0, 0.14, 0.08, "#2a9ae0"]],
  calc: [[0, 0.26, 0.56, 0.2, "#c8f0d0"], [0, -0.1, 0.06, 0.36, "#3a3f48"], [0, -0.1, 0.56, 0.06, "#3a3f48"]],
  blozon: [[-0.02, 0.14, 0.44, 0.26, "#d0a060"], [-0.02, 0.14, 0.08, 0.26, "#f0e0b0"]],
  games: [[-0.18, 0, 0.18, 0.08, "#ffffff"], [-0.18, 0, 0.08, 0.18, "#ffffff"], [0.18, 0, 0.12, 0.12, "#ff5060"]]
};
function drawIconArt(ui, a, x, y, size, btnId, prompt) {
  var art = APP_ART[a.id];
  if (!art || ui.meshesLeft() < art.length) return;
  for (var i = 0; i < art.length; i++) {
    var q = art[i];
    ui.part(x + q[0] * size, y + q[1] * size, q[2] * size, q[3] * size, q[4], 0.022 + i * 0.002, 0.012, pShade(q[4], 0.7), prompt, btnId);
  }
}
