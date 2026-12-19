// ============================================================================
// 02_phone_os.js  -  App registry, private meshes, phone open / close / render,
//                    UI object for apps, click handling, HUD
// ============================================================================

// ---- App registry (plugin style) -------------------------------------------
// registerApp({
//   id, name, iconColor, defaultInstalled, price (Coins, 0 = free), core (cannot be removed),
//   description,
//   render(playerId, ui)              draw the app (ui.button / ui.block / ui.hud)
//   onClick(playerId, btnId, ui)      return true to redraw the app meshes
//   onTick(playerId, ui, now)         optional, called about twice per second while open
// })
var APP_REGISTRY = {};
var APP_ORDER = [];
function registerApp(def) {
  if (!def || !def.id || APP_REGISTRY[def.id]) return;
  APP_REGISTRY[def.id] = def;
  APP_ORDER.push(def.id);
}

// ---- Colors ----------------------------------------------------------------
function pColor(hex) {
  var v = parseInt(hex.slice(1), 16);
  var r = (v >> 16) & 255, g = (v >> 8) & 255, b = v & 255;
  if (PHONE_CONFIG.COLOR_FORMAT === "hex") return hex;
  if (PHONE_CONFIG.COLOR_FORMAT === "rgb01") return [r / 255, g / 255, b / 255];
  return [r, g, b];
}
function pShade(hex, f) {
  var v = parseInt(hex.slice(1), 16);
  var r = Math.min(255, Math.floor(((v >> 16) & 255) * f)), g = Math.min(255, Math.floor(((v >> 8) & 255) * f)), b = Math.min(255, Math.floor((v & 255) * f));
  return "#" + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

// ---- Phone state ---------------------------------------------------------------
// PHONES[pid] = { pid, frame, origin, chrome: [ids], content: [ids], app, appState: {},
//                 timers: [{at, fn}], hud: [lines] }
var PHONES = {};
// PMESH[id] = { id, pid, btnId, wx, wy, wz, ww, wh, wd }
var PMESH = {};
var PMESH_COUNT = 0;
var PMESH_FAILED = 0;            // meshes the game did not create (see /phone_max)

// Local frame: lx = right (as the owner sees it), ly = up, lz = toward the owner
function phoneFrame(cx, cy, cz, fx, fz) {
  return { ox: cx, oy: cy, oz: cz, Fx: fx, Fz: fz, Rx: -fz, Rz: fx };
}
function phoneToWorld(fr, lx, ly, lz) {
  return [fr.ox + lx * fr.Rx + lz * fr.Fx, fr.oy + ly, fr.oz + lx * fr.Rz + lz * fr.Fz];
}

// ---- Box text: 3x5 pixel font built from small boxes ------------------------
// Each glyph: 5 rows of 3 pixels ("1" = on). Adjacent pixels merge into one box.
var BOX_FONT_SRC = {
  "0":"111101101101111","1":"010010010010010","2":"111001111100111","3":"111001111001111",
  "4":"101101111001001","5":"111100111001111","6":"111100111101111","7":"111001010010010",
  "8":"111101111101111","9":"111101111001111","A":"010101111101101","B":"110101110101110",
  "C":"011100100100011","D":"110101101101110","E":"111100110100111","F":"111100110100100",
  "G":"011100101101011","H":"101101111101101","I":"111010010010111","J":"001001001101010",
  "K":"101101110101101","L":"100100100100111","M":"101111111101101","N":"110101101101101",
  "O":"010101101101010","P":"110101110100100","Q":"010101101110011","R":"110101110101101",
  "S":"011100010001110","T":"111010010010010","U":"101101101101111","V":"101101101101010",
  "W":"101101111111101","X":"101101010101101","Y":"101101010010010","Z":"111001010100111",
  "+":"000010111010000","-":"000000111000000","=":"000111000111000",".":"000000000000010",
  ",":"000000000010100",":":"000010000010000","/":"001001010100100","%":"101001010100101",
  ">":"100010001010100","<":"001010100010001","?":"111001010000010","!":"010010010000010",
  "[":"110100100100110","]":"011001001001011","(":"010100100100010",")":"010001001001010",
  "$":"011110010011110","*":"000101010101000","#":"101111101111101","'":"010010000000000"
};
var BOX_FONT = {};   // char -> list of [x, y, w, h] in pixels (y = row from top)
// Fewest boxes per glyph: boxes may overlap (same color), picked greedily.
(function () {
  for (var ch in BOX_FONT_SRC) {
    var s = BOX_FONT_SRC[ch], all = [], need = {}, left = 0, out = [], r0, c0, r1, c1, r, c;
    for (r0 = 0; r0 < 5; r0++) for (c0 = 0; c0 < 3; c0++) for (r1 = r0; r1 < 5; r1++) for (c1 = c0; c1 < 3; c1++) {
      var ok = true;
      for (r = r0; r <= r1 && ok; r++) for (c = c0; c <= c1; c++) if (s.charAt(r * 3 + c) !== "1") { ok = false; break; }
      if (ok) all.push([c0, r0, c1 - c0 + 1, r1 - r0 + 1]);
    }
    for (var i = 0; i < 15; i++) if (s.charAt(i) === "1") { need[i] = true; left++; }
    while (left > 0) {
      var best = null, bn = -1;
      for (var k = 0; k < all.length; k++) {
        var R = all[k], n = 0;
        for (r = R[1]; r < R[1] + R[3]; r++) for (c = R[0]; c < R[0] + R[2]; c++) if (need[r * 3 + c]) n++;
        if (n > bn) { bn = n; best = R; }
      }
      out.push(best);
      for (r = best[1]; r < best[1] + best[3]; r++) for (c = best[0]; c < best[0] + best[2]; c++) if (need[r * 3 + c]) { need[r * 3 + c] = false; left--; }
    }
    BOX_FONT[ch] = out;
  }
})();

// [pixel, depth] for /phone_texttest rows 1-4 (local units, x SCALE in the world)
var PHONE_TEXT_SIZES = [[0.014, 0.006], [0.022, 0.014], [0.032, 0.022], [0.045, 0.03]];
function boxTextClean(t) {
  t = String(t).toUpperCase();
  var o = "";
  for (var i = 0; i < t.length; i++) { var ch = t.charAt(i); if (ch === " " || BOX_FONT[ch]) o += ch; }
  return o.replace(/\s+/g, " ").trim();
}
// Auto short label: "+500" / "ALL" style amount if present, else the first word.
function boxShortLabel(p) {
  var words = String(p).replace(/\(.*?\)|\[.*?\]/g, " ").split(/\s+/), first = "";
  for (var i = 0; i < words.length; i++) {
    var w = words[i];
    if (!w) continue;
    if (!first) first = w;
    if (/^[+\-]\d/.test(w) || w === "ALL") return w;
  }
  return first;
}
function boxTextCost(t) {
  t = boxTextClean(t);
  var n = 0;
  for (var i = 0; i < t.length; i++) if (BOX_FONT[t.charAt(i)]) n += BOX_FONT[t.charAt(i)].length;
  return n;
}
function pLum(color) {
  var c = String(color).replace("#", "");
  if (c.length < 6) return 0;
  return (parseInt(c.substr(0, 2), 16) * 0.3 + parseInt(c.substr(2, 2), 16) * 0.59 + parseInt(c.substr(4, 2), 16) * 0.11) / 255;
}
// Draw text centered at (x, y) on the plane z, fitting inside maxW x maxH.
// Clicks on the text go to btnId. Returns the number of boxes made.
// Text is queued and drawn a few labels per tick: making 100+ meshes in one tick
// can make the game drop some of them (parts of the phone not shown).
function drawBoxText(ph, text, x, y, z, maxW, maxH, bg, btnId, prompt) {
  if (!ph.inChrome) noteScreenText(ph, prompt || text, btnId);
  if (!PHONE_CONFIG.BOX_TEXT) return 0;
  (ph.textQ || (ph.textQ = [])).push([text, x, y, z, maxW, maxH, bg, btnId, prompt, !!ph.inChrome]);
  return 0;
}
function flushBoxText(ph, n) {
  while (ph.textQ && ph.textQ.length && n-- > 0) {
    var a = ph.textQ.shift(), keep = ph.inChrome;
    ph.inChrome = a[9];
    drawBoxTextNow(ph, a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7], a[8]);
    ph.inChrome = keep;
  }
}
var PHONE_TEXT_SKIPPED = 0;
function drawBoxTextNow(ph, text, x, y, z, maxW, maxH, bg, btnId, prompt) {
  if (!PHONE_CONFIG.BOX_TEXT) return 0;
  var t = boxTextClean(text);
  if (!t) return 0;
  var px = PHONE_CONFIG.TEXT_PIXEL;
  var maxPx = Math.min(maxW / (t.length * 4 - 1), (maxH || 1) / 5);
  if (px > maxPx) px = Math.max(PHONE_CONFIG.TEXT_PIXEL_MIN, maxPx);
  if (px > maxPx && maxPx >= PHONE_CONFIG.TEXT_PIXEL_MIN * 0.8) px = maxPx;   // a little smaller beats a cut word ("ALL" -> "AL")
  var full = t;
  while (t.length > 1 && (t.length * 4 - 1) * px > maxW) {
    var sp = t.lastIndexOf(" ");
    t = sp > 0 ? t.slice(0, sp) : t.slice(0, -1);        // drop whole words first
  }
  t = t.trim();
  // A cut number would read as another number ("+500" -> "+5"): leave it to the HUD.
  var tw = t.split(" "), fw = full.split(" ")[tw.length - 1] || "";
  if (tw[tw.length - 1] !== fw && /\d/.test(fw)) { PHONE_TEXT_SKIPPED++; return 0; }
  var cost = boxTextCost(t);
  var left = Math.min(PHONE_CONFIG.MAX_MESHES - ph.chrome.length - ph.content.length,
    PHONE_CONFIG.TOTAL_MESH_LIMIT - PMESH_COUNT - ((typeof MESH_COUNT === "number") ? MESH_COUNT : 0));
  if (cost > left - PHONE_CONFIG.TEXT_RESERVE) { PHONE_TEXT_SKIPPED++; if (typeof PHONE_DEBUG_TEXT === "function") PHONE_DEBUG_TEXT(t, cost, left); return 0; }
  var color = pLum(bg || "#000000") > 0.55 ? "#101014" : "#ffffff";
  var x0 = x - (t.length * 4 - 1) * px / 2, yTop = y + 2.5 * px, n = 0;
  z += PHONE_CONFIG.TEXT_DEPTH / 2;                        // z = front face of what is behind
  var list = ph.inChrome ? ph.chrome : ph.content;
  ph.noLabel = true;
  for (var i = 0; i < t.length; i++) {
    var g = BOX_FONT[t.charAt(i)];
    if (!g) continue;
    for (var k = 0; k < g.length; k++) {
      var r = g[k];
      var id = privateBox(ph, x0 + (i * 4 + r[0] + r[2] / 2) * px, yTop - (r[1] + r[3] / 2) * px, z,
        r[2] * px, r[3] * px, PHONE_CONFIG.TEXT_DEPTH, color, prompt || null, btnId || null, color);
      if (id !== null) { list.push(id); n++; }
    }
  }
  ph.noLabel = false;
  return n;
}

// Create one private mesh: hidden for everyone, visible only for the owner.
function privateBox(ph, lx, ly, lz, w, h, d, color, prompt, btnId, emissive) {
  if (ph.chrome.length + ph.content.length >= PHONE_CONFIG.MAX_MESHES) return null;
  var others = (typeof MESH_COUNT === "number") ? MESH_COUNT : 0;        // casino meshes (combined build)
  if (PMESH_COUNT + others >= PHONE_CONFIG.TOTAL_MESH_LIMIT) return null;
  var S = PHONE_CONFIG.SCALE;
  lx *= S; ly *= S; lz *= S; w *= S; h *= S; d *= S;
  var fr = ph.frame;
  var side = Math.abs(fr.Fx) > 0.5;          // front faces along X -> swap width / depth
  var ww = side ? d : w, wd = side ? w : d;
  var opts = {
    width: ww, height: h, depth: wd,
    diffuseColor: pColor(color),
    emissiveColor: pColor(emissive || pShade(color, PHONE_CONFIG.SELF_LIGHT)),
    hideDist: PHONE_CONFIG.MESH_HIDE_DIST
  };
  var rawPrompt = prompt;
  if (prompt && prompt.indexOf("||") >= 0) prompt = prompt.split("||")[0];
  if (prompt) prompt = ptr(ph.pid, prompt);
  if (prompt) { opts.interactable = true; opts.interactionPrompt = prompt; }
  var id = psafe(function () { return api.attemptCreateMeshEntity("Box", opts, ""); }, null);
  if (id === null || id === undefined) { PMESH_FAILED++; return null; }     // the game refused this mesh
  PMESH_COUNT++;
  var pid = ph.pid;
  if (PHONE_CONFIG.PRIVATE) {
    psafe(function () { api.setTargetedPlayerSettingForEveryone(id, "canSee", false); }, null);
    psafe(function () { api.setOtherEntitySetting(pid, id, "canSee", true); }, null);
  }
  psafe(function () { api.setTargetedPlayerSettingForEveryone(id, "canAttack", false); }, null);
  if (prompt && PHONE_CONFIG.TEXT_LABELS && !ph.noLabel && (btnId || ph.labelNext)) addLabelAnchor(ph, lx / S, ly / S, prompt);
  if (prompt && !ph.noLabel && !ph.inChrome && (btnId || ph.labelNext)) noteScreenText(ph, prompt, btnId);
  var wantText = rawPrompt && PHONE_CONFIG.BOX_TEXT && !ph.noLabel && (btnId || ph.labelNext);
  // interactable / interactionPrompt are already in the create options: fewer setting calls per mesh
  var p = phoneToWorld(fr, lx, ly, lz);
  var y = PHONE_CONFIG.MESH_ANCHOR === "bottom" ? p[1] - h / 2 : p[1];
  psafe(function () { api.setPosition(id, p[0], y, p[2]); }, null);
  PMESH[id] = { id: id, pid: pid, btnId: btnId || null, lx: lx, ly: ly, lz: lz, h: h,
                wx: p[0], wy: p[1], wz: p[2], ww: ww, wh: h, wd: wd };
  if (wantText) {
    var short = rawPrompt.indexOf("||") >= 0 ? rawPrompt.split("||")[1] : boxShortLabel(rawPrompt);
    (ph.inChrome ? ph.chrome : ph.content).push(id);           // keep order: base first
    drawBoxText(ph, short, lx / S, ly / S, lz / S + d / S / 2 + PHONE_CONFIG.TEXT_LIFT, w / S * 0.95, h / S * 0.9, color, btnId, prompt);
    var L = ph.inChrome ? ph.chrome : ph.content;
    var at = L.indexOf(id); if (at >= 0) L.splice(at, 1);       // caller pushes it again
  }
  return id;
}

// Screen text for the HUD (RightInfoText): no meshes, so it always shows.
// Buttons get "> " in front. Same text twice is kept once.
function noteScreenText(ph, text, btnId) {
  if (!PHONE_CONFIG.HUD_SCREEN_TEXT || !text) return;
  var t = String(text).replace(/\s+/g, " ").trim();
  if (!t) return;
  var L = ph.screenText || (ph.screenText = []);
  if (L.length >= PHONE_CONFIG.HUD_SCREEN_LINES) return;
  var line = (btnId ? "> " : "") + t;
  if (L.indexOf(line) < 0) L.push(line);
}

// Short text shown on the mesh (name tag) for the owner only.
function phoneLabelText(prompt) {
  var t = String(prompt).split(" - ")[0].replace(/\s*\(.*?\)\s*/g, " ").replace(/\s*\[.*?\]\s*/g, " ").trim();
  if (t.length > PHONE_CONFIG.LABEL_MAX_CHARS) t = t.slice(0, PHONE_CONFIG.LABEL_MAX_CHARS - 1) + ".";
  return t;
}
function setPhoneLabel(pid, id, prompt, color) {
  var info = {
    backgroundColor: "#00000000",
    content: [{ str: phoneLabelText(prompt), style: { color: color || "#ffffff", fontSize: PHONE_CONFIG.LABEL_FONT_SIZE, fontWeight: "bold" } }]
  };
  psafe(function () { api.setTargetedPlayerSettingForEveryone(id, "nameTagInfo", null); }, null);
  psafe(function () { api.setOtherEntitySetting(pid, id, "nameTagInfo", info); }, null);
}

// A tiny mesh hidden behind the screen, lowered by LABEL_OFFSET_Y, that carries the
// name tag: the text then appears right on the button at (x, y).
function addLabelAnchor(ph, x, y, text) {
  var S = PHONE_CONFIG.SCALE;
  ph.noLabel = true;
  var aid = privateBox(ph, x, y - PHONE_CONFIG.LABEL_OFFSET_Y / S, Z_SCREEN - 0.03, 0.01, 0.01, 0.01, "#101012", null, null, "#000000");
  ph.noLabel = false;
  if (aid === null) return;
  (ph.inChrome ? ph.chrome : ph.content).push(aid);
  setPhoneLabel(ph.pid, aid, text, "#ffffff");
}

// Some per-player settings can get lost when many meshes are made in one tick
// (parts of the phone not shown). While a phone is open, its meshes get
// "visible for the owner" sent again, a few per tick, round and round.
function refreshPhoneVisibility(ph, n) {
  if (!PHONE_CONFIG.PRIVATE) return;
  var all = ph.chrome.concat(ph.content);
  if (!all.length) return;
  for (var i = 0; i < n; i++) {
    ph.visIdx = ((ph.visIdx || 0) + 1) % all.length;
    var id = all[ph.visIdx], pid = ph.pid;
    psafe(function () { api.setOtherEntitySetting(pid, id, "canSee", true); }, null);
  }
}

function pMove(ph, id, lx, ly, lz) {
  var m = PMESH[id];
  if (!m) return;
  var S = PHONE_CONFIG.SCALE;
  var p = phoneToWorld(ph.frame, lx * S, ly * S, lz * S);
  m.lx = lx; m.ly = ly; m.lz = lz; m.wx = p[0]; m.wy = p[1]; m.wz = p[2];
  var y = PHONE_CONFIG.MESH_ANCHOR === "bottom" ? p[1] - m.h / 2 : p[1];
  psafe(function () { api.setPosition(id, p[0], y, p[2]); }, null);
}

function pDelete(id) {
  if (id === null || id === undefined) return;
  delete PMESH[id];
  psafe(function () { api.deleteMeshEntity(id); }, null);
  PMESH_COUNT = Math.max(0, PMESH_COUNT - 1);
}
function pDeleteList(list) {
  for (var i = 0; i < list.length; i++) pDelete(list[i]);
  list.length = 0;
}

// ---- Geometry (local units, phone center = 0,0) -----------------------------
var PH_W = 0.72, PH_H = 1.36, PH_D = 0.06;          // body
var SC_W = 0.62, SC_H = 1.18;                        // screen
var Z_SCREEN = 0.035, Z_UI = 0.052;                  // front planes
// App content area: x -0.28..0.28, y -0.48..0.48

// ---- UI object handed to apps -----------------------------------------------
function makeUI(ph) {
  var pid = ph.pid;
  return {
    pid: pid,
    state: ph.appState[ph.app] || (ph.appState[ph.app] = {}),
    // clickable box. btnId is passed to app.onClick
    button: function (x, y, w, h, color, prompt, btnId) {
      var id = privateBox(ph, x, y, Z_UI, w, h, 0.025, color, prompt, btnId, pShade(color, 0.75));
      if (id !== null) ph.content.push(id);
      return id;
    },
    // decoration. prompt (optional) shows text on hover
    // labeled = true: also show the prompt as text (e.g. board posts)
    block: function (x, y, w, h, color, prompt, depth, labeled) {
      ph.labelNext = (labeled !== false);       // blocks with a prompt show it as text
      var id = privateBox(ph, x, y, Z_UI - 0.004, w, h, depth || 0.018, color, prompt || null, null);
      ph.labelNext = false;
      if (id !== null) ph.content.push(id);
      return id;
    },
    // picture part without text or click: dz = layer offset in front of the UI plane
    part: function (x, y, w, h, color, dz, depth, emissive) {
      ph.noLabel = true;
      var id = privateBox(ph, x, y, Z_UI + (dz || 0), w, h, depth || 0.006, color, null, null, emissive);
      ph.noLabel = false;
      if (id !== null) ph.content.push(id);
      return id;
    },
    move: function (id, x, y) { pMove(ph, id, x, y, PMESH[id] ? PMESH[id].lz / PHONE_CONFIG.SCALE : Z_UI); },
    remove: function (id) {
      var i = ph.content.indexOf(id);
      if (i >= 0) ph.content.splice(i, 1);
      pDelete(id);
    },
    hud: function (lines) { ph.hud = lines || []; PD(pid).hudDirty = true; },
    after: function (ms, fn) { ph.timers.push({ at: Date.now() + ms, fn: fn }); },
    refresh: function () { phoneRenderApp(ph); },
    open: function (appId) { phoneOpenApp(pid, appId); },
    toast: function (text, color) { pmsg(pid, "[PHONE] " + text, color); },
    meshesLeft: function () { return PHONE_CONFIG.MAX_MESHES - ph.chrome.length - ph.content.length; }
  };
}

// ---- Open / close ------------------------------------------------------------
function phoneFacing(pid) {
  var info = psafe(function () { return api.getPlayerFacingInfo(pid); }, null);
  var d = (info && info.dir) || [0, 0, 1];
  var f = Math.abs(d[0]) > Math.abs(d[2]) ? [d[0] > 0 ? 1 : -1, 0] : [0, d[2] >= 0 ? 1 : -1];
  return { f: f, cam: info && info.camPos };
}

function openPhone(pid, appId) {
  if (PHONES[pid]) closePhone(pid, true);
  var pos = psafe(function () { return api.getPosition(pid); }, null);
  if (!pos) return null;
  var fi = phoneFacing(pid);
  var eye = fi.cam || [pos[0], pos[1] + PHONE_CONFIG.EYE_HEIGHT, pos[2]];
  var cx = eye[0] + fi.f[0] * PHONE_CONFIG.DISTANCE;
  var cz = eye[2] + fi.f[1] * PHONE_CONFIG.DISTANCE;
  var cy = eye[1] + PHONE_CONFIG.Y_OFFSET;
  var ph = {
    pid: pid, frame: phoneFrame(cx, cy, cz, -fi.f[0], -fi.f[1]), origin: [pos[0], pos[1], pos[2]],
    chrome: [], content: [], app: "home", appState: {}, timers: [], hud: [], screenId: null
  };
  PHONES[pid] = ph;
  buildChrome(ph);
  phoneOpenApp(pid, appId || "home");
  return ph;
}

function buildChrome(ph) {
  var theme = PD(ph.pid).theme;
  var add = function (id) { if (id !== null) ph.chrome.push(id); return id; };
  ph.inChrome = true;
  var bd = PH_D * PHONE_CONFIG.BODY_DEPTH;                                  // thicker body grows backward
  add(privateBox(ph, 0, 0, PH_D / 2 - bd / 2, PH_W, PH_H, bd, PCOL.BEZEL, null, null, "#1a1a1e"));    // body / bezel
  ph.screenId = add(privateBox(ph, 0, 0, Z_SCREEN, SC_W, SC_H, 0.012, theme, null, null, pShade(theme, PHONE_CONFIG.SCREEN_LIGHT))); // wallpaper
  add(privateBox(ph, 0, 0.555, Z_UI, 0.2, 0.05, 0.02, PCOL.NOTCH, "Camera", null, "#000000"));     // dynamic island (camera)
  add(privateBox(ph, 0.21, 0.555, Z_UI, 0.07, 0.03, 0.015, "#40d060", "Battery 100%", null));      // battery
  add(privateBox(ph, PH_W / 2 + 0.012, 0.25, 0, 0.025, 0.16, 0.04, "#2a2a30", null, null, "#101014")); // side button
  add(privateBox(ph, 0, -0.545, Z_UI, 0.24, 0.03, 0.02, PCOL.HOME_BAR, "HOME", "__home"));         // home bar
  add(privateBox(ph, -0.22, 0.555, Z_UI, 0.07, 0.05, 0.025, PCOL.CLOSE, "CLOSE [X]", "__close"));  // close X
  ph.inChrome = false;
}

function closePhone(pid, silent) {
  var ph = PHONES[pid];
  if (!ph) return;
  if (typeof finishPendingDownload === "function") finishPendingDownload(ph);
  pDeleteList(ph.content);
  pDeleteList(ph.chrome);
  ph.timers = [];
  delete PHONES[pid];
  var d = PPD[pid];
  if (d) d.hudDirty = true;
  if (!silent) pmsg(pid, "[PHONE] closed");
}

function togglePhone(pid) {
  if (PHONES[pid]) closePhone(pid);
  else openPhone(pid, "home");
}

// Rebuild everything at the same spot (theme change)
function rebuildPhone(pid) {
  var ph = PHONES[pid];
  if (!ph) return;
  var app = ph.app, states = ph.appState;
  pDeleteList(ph.content);
  pDeleteList(ph.chrome);
  buildChrome(ph);
  ph.appState = states;
  phoneOpenApp(pid, app);
}

// ---- App switching / rendering ----------------------------------------------
function phoneOpenApp(pid, appId) {
  var ph = PHONES[pid];
  if (!ph) return;
  if (typeof finishPendingDownload === "function") finishPendingDownload(ph);
  if (appId !== "home" && (!APP_REGISTRY[appId] || PD(pid).apps.indexOf(appId) < 0)) appId = "home";
  ph.app = appId;
  ph.timers = [];
  phoneRenderApp(ph);
}

function phoneRenderApp(ph) {
  ph.textQ = [];
  ph.screenText = [];
  pDeleteList(ph.content);                 // app switch: old app meshes are always removed
  var ui = makeUI(ph);
  var ttl = ph.app === "home" ? "" : (APP_REGISTRY[ph.app] ? (APP_REGISTRY[ph.app].short || APP_REGISTRY[ph.app].name) : "");
  var appDef = APP_REGISTRY[ph.app];
  if (appDef && appDef.title) ttl = appDef.title(ph.appState[ph.app] || {});      // app can change / hide its title
  if (ttl) drawBoxText(ph, ttl, 0, 0.5, Z_UI + PHONE_CONFIG.TEXT_LIFT, 0.4, 0.06, "#000000");
  if (ph.app === "home") renderHome(ph, ui);
  else {
    var app = APP_REGISTRY[ph.app];
    psafe(function () { app.render(ph.pid, ui); }, null);
  }
  if (PHONE_CONFIG.TITLE_LABEL && ph.chrome.length) {
    var title = ph.app === "home" ? "Home" : (APP_REGISTRY[ph.app] ? APP_REGISTRY[ph.app].name : ph.app);
    setPhoneLabel(ph.pid, ph.chrome[0], ptr(ph.pid, title), "#ffffff");
  }
  PD(ph.pid).hudDirty = true;
}

// Home screen: installed apps only, 3 column grid
function renderHome(ph, ui) {
  var apps = PD(ph.pid).apps;
  var list = [];
  for (var i = 0; i < APP_ORDER.length; i++) if (apps.indexOf(APP_ORDER[i]) >= 0) list.push(APP_REGISTRY[APP_ORDER[i]]);
  var cols = 3, size = 0.15, gapX = 0.19, gapY = 0.22, top = 0.4;
  var newest = ph.appState.home && ph.appState.home.highlight;
  for (var k = 0; k < list.length && k < 15; k++) {
    var a = list[k];
    var x = ((k % cols) - 1) * gapX, y = top - Math.floor(k / cols) * gapY;
    if (newest === a.id) ui.block(x, y, size + 0.04, size + 0.04, "#fff4a0", null, 0.01);   // "NEW" glow
    ph.noLabel = true;
    ui.button(x, y, size, size, a.iconColor, a.name, "__app:" + a.id);
    ph.noLabel = false;
    drawBoxText(ph, a.short || a.name, x, y - size / 2 - 0.04, Z_UI + PHONE_CONFIG.TEXT_LIFT, gapX * 0.98, 0.06, "#000000", "__app:" + a.id, a.name);
    // icon picture: parts [dx, dy, w, h, color] in icon units (-0.5 .. 0.5)
    var pic = a.icon || [];
    ph.noLabel = true;               // the icon base already carries the app name
    for (var q = 0; q < pic.length && q < PHONE_CONFIG.ICON_PICTURE_PARTS && ui.meshesLeft() > 0; q++) {
      var pp = pic[q];
      var id = privateBox(ph, x + pp[0] * size, y + pp[1] * size, Z_UI + 0.016, pp[2] * size, pp[3] * size, 0.008, pp[4], a.name, "__app:" + a.id);
      if (id !== null) ph.content.push(id);
    }
    ph.noLabel = false;
  }
  var names = [];
  for (var n = 0; n < list.length; n++) names.push(list[n].name);
  ui.hud(["Home", "Apps: " + list.length, names.join(", ")]);
}

// ---- Clicks -------------------------------------------------------------------
function phonePress(pid, id) {
  var m = PMESH[id];
  var ph = PHONES[pid];
  if (!m || !ph || m.pid !== pid || !m.btnId) return false;
  var d = PD(pid), now = Date.now();
  if (now - d.lastClick < PHONE_CONFIG.CLICK_COOLDOWN_MS) return true;   // anti double fire
  d.lastClick = now;
  var b = m.btnId;
  if (b === "__close") { closePhone(pid); return true; }
  if (b === "__home") { if (ph.appState.home) ph.appState.home.highlight = null; phoneOpenApp(pid, "home"); return true; }
  if (b.indexOf("__app:") === 0) { phoneOpenApp(pid, b.slice(6)); return true; }
  var app = APP_REGISTRY[ph.app];
  if (!app || !app.onClick) return true;
  var ui = makeUI(ph);
  var redraw = psafe(function () { return app.onClick(pid, b, ui); }, false);
  if (redraw && PHONES[pid] === ph) phoneRenderApp(ph);
  d.hudDirty = true;
  return true;
}

function pRayBox(o, dir, c, hx, hy, hz) {
  var tmin = -1e9, tmax = 1e9, mn = [c[0] - hx, c[1] - hy, c[2] - hz], mx = [c[0] + hx, c[1] + hy, c[2] + hz];
  for (var a = 0; a < 3; a++) {
    if (Math.abs(dir[a]) < 1e-9) { if (o[a] < mn[a] || o[a] > mx[a]) return -1; continue; }
    var t1 = (mn[a] - o[a]) / dir[a], t2 = (mx[a] - o[a]) / dir[a];
    if (t1 > t2) { var t = t1; t1 = t2; t2 = t; }
    if (t1 > tmin) tmin = t1;
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return -1;
  }
  return tmax < 0 ? -1 : Math.max(0, tmin);
}

// Ray-pick a button of THIS player's phone (others cannot see it, so never theirs)
function phonePick(pid) {
  var ph = PHONES[pid];
  if (!ph) return null;
  var info = psafe(function () { return api.getPlayerFacingInfo(pid); }, null);
  if (!info || !info.dir) return null;
  var o = info.camPos;
  if (!o) { var p = psafe(function () { return api.getPosition(pid); }, null); if (!p) return null; o = [p[0], p[1] + PHONE_CONFIG.EYE_HEIGHT, p[2]]; }
  var dl = Math.sqrt(info.dir[0] * info.dir[0] + info.dir[1] * info.dir[1] + info.dir[2] * info.dir[2]) || 1;
  var dir = [info.dir[0] / dl, info.dir[1] / dl, info.dir[2] / dl];
  var best = null, bt = PHONE_CONFIG.RAY_MAX_DIST;
  var all = ph.content.concat(ph.chrome);
  for (var i = 0; i < all.length; i++) {
    var m = PMESH[all[i]];
    if (!m || !m.btnId) continue;
    var t = pRayBox(o, dir, [m.wx, m.wy, m.wz], m.ww / 2 + 0.01, m.wh / 2 + 0.01, m.wd / 2 + 0.03);
    if (t >= 0 && t < bt) { bt = t; best = m.id; }
  }
  return best;
}

function heldIsPhone(pid) {
  var it = psafe(function () { return api.getHeldItem(pid); }, null);
  if (!it) return false;
  // the custom name can sit in different fields: search the whole item object
  var text = psafe(function () { return JSON.stringify(it); }, "") || "";
  for (var k = 0; k < PHONE_CONFIG.ITEM_NAMES.length; k++) if (text.indexOf(PHONE_CONFIG.ITEM_NAMES[k]) >= 0) return true;
  return false;
}

// Main click entry. altClick: right click / tap (toggles the phone item).
function phoneHandleClick(pid, targetId, altClick) {
  if (PHONES[pid]) {
    if (targetId !== undefined && targetId !== null && PMESH[targetId] && PMESH[targetId].pid === pid && PMESH[targetId].btnId) {
      return phonePress(pid, targetId);
    }
    var id = phonePick(pid);
    if (id !== null) return phonePress(pid, id);
  }
  if (altClick && heldIsPhone(pid)) {
    var d = PD(pid), now = Date.now();
    if (now - d.lastClick < PHONE_CONFIG.CLICK_COOLDOWN_MS) return true;
    d.lastClick = now;
    togglePhone(pid);
    return true;
  }
  return false;
}

// ---- HUD ----------------------------------------------------------------------
function phoneHudText(pid) {
  var d = PD(pid), ph = PHONES[pid];
  var lines = [];
  if (ph) {
    var name = ph.app === "home" ? "Home" : (APP_REGISTRY[ph.app] ? APP_REGISTRY[ph.app].name : ph.app);
    lines.push("[ PHONE ] " + name);
    lines.push("Coins: " + pfmt(d.coins) + "   Bank: " + pfmt(d.bank));
    lines.push("----------");
    for (var i = 0; i < ph.hud.length; i++) lines.push(ph.hud[i]);
    var st = ph.screenText || [];
    if (st.length) {
      lines.push("---- " + "Screen" + " ----");
      for (var s2 = 0; s2 < st.length; s2++) lines.push(st[s2]);
    }
    for (var j = 0; j < lines.length; j++) lines[j] = ptr(pid, lines[j]);
  } else {
    if (!PHONE_CONFIG.SHOW_HUD_WHEN_CLOSED) return "";
    lines.push("Coins: " + pfmt(d.coins));
    lines.push("Bank: " + pfmt(d.bank));
    lines.push("/phone to open");
    for (var j2 = 0; j2 < lines.length; j2++) lines[j2] = ptr(pid, lines[j2]);
  }
  return lines.join("\n");
}

var _phoneHudAt = 0;
function flushPhoneHud(now) {
  if (now - _phoneHudAt < 250) return;
  _phoneHudAt = now;
  for (var k in PPD) {
    var d = PPD[k];
    if (!d.hudDirty) continue;
    d.hudDirty = false;
    var txt = phoneHudText(d.pid);
    if (txt === "" && !PHONE_CONFIG.SHOW_HUD_WHEN_CLOSED) continue;    // another script owns the HUD
    psafe(function () { api.setClientOption(d.pid, "RightInfoText", txt); }, null);
  }
}
