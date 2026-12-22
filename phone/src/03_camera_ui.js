// ============================================================================
// 03_camera_ui.js  -  CAMERA: finder, focus, timer, flash, zoom lens, selfie
// ----------------------------------------------------------------------------
// The phone body has a real 3:2 hole: look through it at the world. Click while looking through
// it, or press SHUTTER. Look somewhere else and the finder comes along; let the eyes rest
// inside the finder and it centers on that spot. The buttons below the finder stay still.
//   status strip   zoom, photos left (number + bar), all settings as text in the right HUD
//   finder         4 corner brackets = edge of the photo, focus frame, 3 x 3 guide lines
//   small buttons  ZOOM  FILTER  TIMER / FLASH  GRID  MODE (PHOTO / SELFIE)
//   big buttons    last photo (GALLERY), SHUTTER, BACK. Every button has its word on it (Japanese: katakana)
// SHUTTER -> sound and flash at once -> the real picture in full screen (03_camera_real.js), while the
// photo for the album is calculated in the background (CAM_JOBS) -> PHOTO SAVED. When the real picture can
// not be shown: CAPTURING... in the finder, then the calculated photo there and in the HUD.
// ============================================================================
var CAM_LENSES = ["auto", "fov", "zoom", "off"];
var CAM_STRIP_Y = -0.515, CAM_SUB_Y = -0.058, CAM_SUB_GAP = 0.104, CAM_MAIN_Y = -0.335;
var CAM_WORDS = { NORMAL: "フツウ", MONO: "シロクロ", SEPIA: "セピア", VIVID: "アザヤカ", SUNSET: "ユウヤケ", NIGHT: "ヨル", SELFIE: "ジドリ", PHOTO: "フウケイ" };      // block letters in Japanese
function camWord(pid, w) { return isJP(pid) && CAM_WORDS[w] || w; }
var CAM_FILTER_COLORS = { SUNSET: ["#ffd070", "#f08040", "#803858"], NORMAL: ["#f05050", "#50d060", "#5080f0"], MONO: ["#f4f4f4", "#9a9a9a", "#4a4a4a"], SEPIA: ["#e8cfa0", "#b08850", "#6e4c28"], VIVID: ["#ff30a0", "#ffe020", "#20d0ff"], NIGHT: ["#a0ffb0", "#30c050", "#0c5020"] };
var CAM_DIGITS = {        // countdown: no holes, the world shows between the strokes. [col, row, w, h] in 3 x 5
  "1": [[1, 0, 1, 5]], "2": [[0, 0, 3, 1], [2, 1, 1, 1], [0, 2, 3, 1], [0, 3, 1, 1], [0, 4, 3, 1]], "3": [[2, 0, 1, 5], [0, 0, 2, 1], [0, 2, 2, 1], [0, 4, 2, 1]],
  "4": [[0, 0, 1, 3], [1, 2, 1, 1], [2, 0, 1, 5]], "5": [[0, 0, 3, 1], [0, 1, 1, 1], [0, 2, 3, 1], [2, 3, 1, 1], [0, 4, 3, 1]]
};

function camSay(pid, en, jp, color) { pmsg(pid, "[CAMERA] " + tl(pid, en, jp), color || "#ffffff"); }
function camSound(pid, name, vol, rate) { if (PD(pid).sound) psafe(function () { api.playSound(pid, name, vol, rate || 1); }, null); }
function camState(ph) { return ph.appState.camera || (ph.appState.camera = {}); }
// Settings that stay: { filter, timer, flash, grid }
function camSet(pid) {
  var d = PD(pid);
  if (!d.cam) {
    var s = dbGetJSON(pid, PHONE_CONFIG.DB_CAM_SET, null) || {};
    d.cam = { filter: CAM_FILTERS.indexOf(s.filter) >= 0 ? s.filter : "NORMAL", timer: CAM_TIMERS.indexOf(s.timer) >= 0 ? s.timer : 0, flash: s.flash !== false, grid: !!s.grid };
  }
  return d.cam;
}
function camSetSave(pid) { dbSetP(pid, PHONE_CONFIG.DB_CAM_SET, JSON.stringify(camSet(pid))); }
function camNext(list, v) { return list[(list.indexOf(v) + 1) % list.length]; }
function camPending(pid) { return CAM_JOBS[pid] ? CAM_JOBS[pid].list.length : 0; }
function camLeft(pid) { return Math.max(0, PHONE_CONFIG.CAM_MAX_PHOTOS - photosOf(pid).length - camPending(pid)); }

// ---- Photos that are calculated in the background ---------------------------------------------
var CAM_JOBS = {};                 // player id -> { pid, list: [{ job, meta }] }, oldest first
function camJobAdd(pid, job, meta) { (CAM_JOBS[pid] || (CAM_JOBS[pid] = { pid: pid, list: [] })).list.push({ job: job, meta: meta }); }
function camJobsTick(now) {
  var n = 0, k;
  for (k in CAM_JOBS) n++;
  for (k in CAM_JOBS) {
    var Q = CAM_JOBS[k], J = Q.list[0];
    if (!J.ready) { J.ready = camJobStep(J.job, PHONE_CONFIG.CAM_PIXELS_PER_TICK, PHONE_CONFIG.CAM_READS_PER_TICK, Math.max(6, PHONE_CONFIG.CAM_MS_PER_TICK / n)); continue; }      // saved in the next tick
    Q.list.shift();
    if (!Q.list.length) delete CAM_JOBS[k];
    psafe(function () { camJobShow(Q.pid, camFinish(Q.pid, J.job, J.meta), now); }, null);
  }
}
// A photo from the background is ready: the camera and the album show it
function camJobShow(pid, photo, now) {
  if (CAM_VIEW[pid]) {
    var n = photosOf(pid).length + "/" + PHONE_CONFIG.CAM_MAX_PHOTOS;
    if (photo) camViewSay(CAM_VIEW[pid], "SAVED (" + n + ")  Crouch > ALBUM", "保存しました (" + n + ")  しゃがむ > アルバム で見られます", "#80ff90", 2500);
    else camViewSay(CAM_VIEW[pid], "Could not be saved", "保存できませんでした", "#ff8080", 2500);
    return;
  }
  var ph = PHONES[pid];
  if (!photo) return;
  if (ph && ph.app === "gallery") { var g = ph.appState.gallery; if (g && g.wait) { g.wait = false; g.id = photo.id; } phoneRenderApp(ph); return; }
  PD(pid).fresh = { photo: photo, until: now + 6000 };
  if (ph && ph.app === "camera" && ph.appState.camera.g) { var ui = makeUI(ph); camDrawThumb(pid, ui); if (!ui.state.job || ui.state.job.live) camDrawStrip(pid, ui); camHud(pid, ui); }
}
// The player leaves or the code ends: finish what is there, quickly
function camJobsEnd(pid) {
  var Q = CAM_JOBS[pid];
  if (!Q) return;
  delete CAM_JOBS[pid];
  for (var i = 0; i < Q.list.length; i++) (function (J) { psafe(function () { camRush(J.job); camFinish(pid, J.job, J.meta, true); }, null); })(Q.list[i]);
}

// ---- Lens: the view of the game gets magnified ------------------------------------------------
function camLensName(pid) {
  var d = PD(pid);
  if (d.camLens === undefined) { var v = dbGetP(pid, PHONE_CONFIG.DB_CAM_LENS); d.camLens = CAM_LENSES.indexOf(v) >= 0 ? v : null; }
  return d.camLens || PHONE_CONFIG.CAM_LENS;
}
// The value that means "normal view" for api.setCameraZoom
function camZoomBase(pid) {
  if (typeof PHONE_CONFIG.CAM_ZOOM_BASE === "number") return PHONE_CONFIG.CAM_ZOOM_BASE;
  var v = psafe(function () { return api.getClientOption(pid, "playerZoom"); }, null);
  return typeof v === "number" ? v : 1;
}
function camLensMode(pid) { var m = camLensName(pid); return m !== "auto" ? m : camZoomBase(pid) < 1 ? "fov" : "zoom"; }
// Magnify the view and look along dir. Returns the magnification that was reached (1 = the view did not change).
function camSetView(ph, zoom, dir) {
  var pid = ph.pid;
  if (zoom === 1 || ph.camMode === "off") { if (ph.lensOn) camResetView(pid); ph.lensOn = false; return 1; }
  dbSetP(pid, PHONE_CONFIG.DB_CAM_VIEW, ph.camMode);
  try {
    if (ph.camMode === "fov") {
      var fov = Math.atan(Math.tan(PHONE_CONFIG.CAM_FOV * Math.PI / 360) / zoom) * 360 / Math.PI;
      api.setClientOption(pid, "gameCamera", { mode: "follow", target: pid, anchor: "eye", lookDirection: dir, playerLook: { maxYaw: 180, maxPitch: 88 }, playerFacing: "camera", fov: Math.round(fov * 10) / 10, blendInMs: 0 });
    } else {
      api.setCameraZoom(pid, zoom);
      psafe(function () { api.setCameraDirection(pid, dir); }, null);
    }
    ph.lensOn = true;
    return zoom;
  } catch (e) {                                          // the game refused it: the frame gets smaller instead
    PHONE_ERRORS.push("camera lens " + ph.camMode + ": " + String(e && e.message || e));
    ph.camMode = "off"; ph.lensOn = false;
    camResetView(pid);
    return 1;
  }
}
// Normal view again: camera left, phone closed, player left, code replaced
function camResetView(pid) {
  var how = dbGetP(pid, PHONE_CONFIG.DB_CAM_VIEW);
  if (how) {
    if (how === "real") camRealRestore(pid);
    if (how === "fov") psafe(function () { api.setClientOption(pid, "gameCamera", { mode: "default", blendInMs: 0 }); }, null);
    dbSetP(pid, PHONE_CONFIG.DB_CAM_VIEW, "");
  }
  psafe(function () { api.setCameraZoom(pid, camZoomBase(pid)); }, null);
}
function camRestoreView(pid) { camViewRestore(pid); if (dbGetP(pid, PHONE_CONFIG.DB_CAM_VIEW)) camResetView(pid); }      // the last run ended while zoomed

// ---- Where the finder looks ---------------------------------------------------------------------
function camEye(ph) { return [ph.frame.ox - ph.vec[0], ph.frame.oy - ph.vec[1], ph.frame.oz - ph.vec[2]]; }
function camHalf(ph, st) { return CAM_W / 2 / (st.mode === "SELFIE" ? 1 : st.zoom / ph.lens); }     // half of the photo width (screen units)
function camAngle(a, b) { return Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) * 180 / Math.PI; }
function camCenterDir(ph) { return camDir(camEye(ph), phoneToWorld(ph.frame, 0, CAM_Y * ph.S, Z_UI * ph.S)); }
// Unit vector eyes -> phone that puts the middle of the finder on dir
function camAimVec(ph, dir) {
  var fr = ph.frame, S = ph.S, v = ph.vec, L2 = v[0] * v[0] + v[1] * v[1] + v[2] * v[2], len = Math.sqrt(L2) || 1;
  var off = [Z_UI * S * fr.Fx, CAM_Y * S, Z_UI * S * fr.Fz], dt = dir[0] * off[0] + dir[1] * off[1] + dir[2] * off[2];
  var r = dt + Math.sqrt(Math.max(0, dt * dt - (off[0] * off[0] + off[1] * off[1] + off[2] * off[2]) + L2));
  return [(dir[0] * r - off[0]) / len, (dir[1] * r - off[1]) / len, (dir[2] * r - off[2]) / len];
}
// PHOTO: rays from the eyes through the finder. at(u, v): u, v -0.5..0.5 inside the brackets
function camFinderView(ph, st) {
  var fr = ph.frame, S = ph.S, h = camHalf(ph, st), hh = h * CAM_H / CAM_W, o = camEye(ph), copy = { S: S, frame: { ox: fr.ox, oy: fr.oy, oz: fr.oz, Fx: fr.Fx, Fz: fr.Fz, Rx: fr.Rx, Rz: fr.Rz } };
  return {
    o: o,
    at: function (u, v) { return camDir(o, phoneToWorld(copy.frame, u * 2 * h * S, (CAM_Y + v * 2 * hh) * S, Z_UI * S)); },
    locate: function (p) { var q = phoneLocalHit(copy, o, camDir(o, p), Z_UI); return q && [q[0] / (2 * h), (q[1] - CAM_Y) / (2 * hh)]; }
  };
}
// SELFIE: from the front camera of the phone back to the face
function camSelfieView(ph, st) {
  var o = phoneToWorld(ph.frame, 0, STATUS_Y * ph.S, Z_UI * ph.S), e = camEye(ph), f = camDir(o, [e[0], e[1] - 0.12, e[2]]);
  return camLookView(o, f, 2 * Math.tan(CAM_SELFIE_FOV * Math.PI / 360) / st.zoom * CAM_H / CAM_W);
}
// A camera at o that looks along f. tv = height of the picture one block away
function camLookView(o, f, tv) {
  if (Math.abs(f[0]) + Math.abs(f[2]) < 1e-4) f = camDir([0, 0, 0], [0, f[1], 0.001]);      // straight up or down
  var l = Math.sqrt(f[0] * f[0] + f[2] * f[2]) || 1, r = [f[2] / l, 0, -f[0] / l], up = [f[1] * r[2], f[2] * r[0] - f[0] * r[2], -f[1] * r[0]];
  var th = tv * CAM_W / CAM_H;
  return {
    o: o,
    at: function (u, v) { u *= th; v *= tv; return camDir([0, 0, 0], [f[0] + r[0] * u + up[0] * v, f[1] + up[1] * v, f[2] + r[2] * u + up[2] * v]); },
    locate: function (p) {
      var q = [p[0] - o[0], p[1] - o[1], p[2] - o[2]], z = q[0] * f[0] + q[1] * f[1] + q[2] * f[2];
      return z <= 0.05 ? null : [(q[0] * r[0] + q[2] * r[2]) / z / th, (q[0] * up[0] + q[1] * up[1] + q[2] * up[2]) / z / tv, 1 / z / th];
    }
  };
}

// ---- Drawing ----------------------------------------------------------------------------------------
// The screen is made of named parts, so a changed setting draws only its own part again.
function camPart(ui, name, draw) {
  var ph = PHONES[ui.pid], st = ui.state, old = st.g[name] || [];
  for (var i = 0; i < old.length; i++) ui.remove(old[i]);
  ph.words = ph.words.filter(function (w) { return w.into !== old; });
  ph.tiles = ph.tiles.filter(function (q) { return q.into !== old; });
  var n = ph.content.length, nw = ph.words.length, nt = ph.tiles.length, req = ph.labelReq, log = TL_LOG;
  ph.labelReq = [];
  if (!log) TL_LOG = [];
  if (draw) draw();
  flushLabels(ph, nw);
  TL_LOG = log;
  ph.labelReq = req;
  var made = st.g[name] = ph.content.slice(n);
  for (i = nw; i < ph.words.length; i++) ph.words[i].into = made;
  for (i = nt; i < ph.tiles.length; i++) ph.tiles[i].into = made;
  if (old.length || !draw) {                             // button texts in the HUD
    ph.screenText = [];
    for (i = 0; i < ph.content.length; i++) { var m = PMESH[ph.content[i]]; if (m && m.prompt && m.btnId) noteScreenText(ph, m.prompt); }
  }
}
// Meshes that are free for pictures on the buttons: the buttons that are still to come go first
function camSpare(ui) { var g = ui.state.g; return ui.meshesLeft() - (g.main ? 0 : 1) - (g.sub ? 0 : 6) - (g.thumb ? 0 : 2); }
function camDrawStrip(pid, ui) {
  var st = ui.state, set = camSet(pid), left = camLeftNow(pid), bg = "#0c0d10", y = CAM_STRIP_Y, max = camMaxNow(pid), y1 = y + 0.026, y2 = y - 0.026;
  camPart(ui, "strip", st.job && !st.job.live || st.review ? null : function () {      // that room is needed for the photo
    if (camSpare(ui) < 4) return;
    ui.block(0, y, 0.56, 0.105, bg, camStatus(pid, st).join(" "), 0.006, null);
    if (lettersOn(pid)) {                                                                                  // block letters: only the values, big
      if (!set.timer && st.mode !== "SELFIE") y1 = y;
      ui.label(-0.2, y1, 0.14, 0.06, camZoomText(st.zoom), bg, "#ffd83a"); ui.label(0, y1, 0.2, 0.06, camWord(pid, set.filter), bg, "#ffffff");
      ui.label(0.2, y1, 0.14, 0.06, left + "/" + max, bg, left ? "#ffffff" : "#ff5050");
      if (set.timer) ui.label(-0.18, y2, 0.18, 0.05, ui.w("TIMER ", "タイマー ") + set.timer, bg, "#ffd83a");
      if (st.mode === "SELFIE") ui.label(0.2, y2, 0.14, 0.05, camWord(pid, st.mode), bg, "#60c8ff");
      return;
    }
    ui.label(-0.19, y1, 0.17, 0.05, "ZOOM: " + camZoomText(st.zoom), bg, "#ffd040");
    ui.label(0.0, y1, 0.18, 0.05, set.filter, bg, CAM_FILTER_COLORS[set.filter][0]);
    ui.label(0.19, y1, 0.17, 0.05, "TIMER: " + (set.timer ? set.timer + "s" : "OFF"), bg, set.timer ? "#ffd040" : "#c8ccd4");
    ui.label(-0.19, y2, 0.17, 0.05, "FLASH: " + (set.flash ? "ON" : "OFF"), bg, set.flash ? "#ffd040" : "#c8ccd4");
    ui.label(0.0, y2, 0.18, 0.05, tl(pid, "LEFT", "残") + ": " + left + "/" + max, bg, left ? "#ffffff" : "#ff6060");
    ui.label(0.19, y2, 0.17, 0.05, st.mode === "SELFIE" ? st.mode : camVideoOn(pid) ? "VIDEO" : "PHOTO", bg, "#ffffff");
    if (textOn(pid)) return;
    ui.part(0, y - 0.034, 0.524, 0.012, "#3a3e46", 0.002, 0.006, "#24272d");                               // photo memory: free part
    if (left) ui.part(-0.262 * (1 - left / max), y - 0.034, 0.524 * left / max, 0.012, left > 2 ? "#40d070" : "#ff9030", 0.005, 0.006, left > 2 ? "#40d070" : "#ff9030");
    ui.sign(0.262, y1 - 0.004, 0.044, String(left), left ? "#ffffff" : "#ff6060", { align: "right", bg: bg });
    var z = camZoomText(st.zoom), o = { align: "left", bg: bg };
    if (!ui.sign(-0.262, y1 - 0.004, 0.044, z, "#ffd040", o).length) ui.sign(-0.262, y1 - 0.004, 0.044, z.slice(0, -1), "#ffd040", o);
  });
}
function camDrawFinder(pid, ui) {
  var st = ui.state, h = camHalf(PHONES[pid], st), hh = h * CAM_H / CAM_W, g = camSet(pid).grid, a = Math.min(0.07, hh * 0.6), t = 0.011, w = "#ffffff";
  camPart(ui, "finder", st.review ? null : function () {
    for (var i = 0; i < 4; i++) {
      var sx = i % 2 ? 1 : -1, sy = i < 2 ? 1 : -1;
      ui.part(sx * (h - a / 2), CAM_Y + sy * (hh - t / 2), a, t, w, 0, 0.006, w);
      ui.part(sx * (h - t / 2), CAM_Y + sy * (hh - t - (a - t) / 2), t, a - t, w, 0, 0.006, w);
    }
    for (i = 0; g && i < 4 && !(st.job && !st.job.live); i++) {
      var p = (i % 2 ? 1 : -1) / 3;
      if (i < 2) ui.part(p * h, CAM_Y, 0.004, hh * 2, "#d8dce4", -0.004, 0.003, "#d8dce4");
      else ui.part(0, CAM_Y + p * hh, h * 2, 0.004, "#d8dce4", -0.004, 0.003, "#d8dce4");
    }
  });
}
// Focus frame: white = nothing, green = player, yellow = mob
function camDrawFocus(pid, ui) {
  var st = ui.state, L = st.lock || (st.mode === "SELFIE" && st.preview), c = !L ? "#f4f6fa" : L.mob ? "#ffd020" : "#30f070", at = st.afAt || [0, 0], s = L ? 0.05 : 0.06, t = L ? 0.009 : 0.006;
  st.afSize = s;
  camPart(ui, "af", st.review || st.count || st.job && !st.job.live ? null : function () {
    ui.part(at[0], CAM_Y + at[1] + s, s * 2, t, c, 0.004, 0.006, c);
    ui.part(at[0], CAM_Y + at[1] - s, s * 2, t, c, 0.004, 0.006, c);
    ui.part(at[0] - s, CAM_Y + at[1], t, s * 2, c, 0.004, 0.006, c);
    ui.part(at[0] + s, CAM_Y + at[1], t, s * 2, c, 0.004, 0.006, c);
  });
}
function camMoveFocus(ui) {
  var st = ui.state, g = st.g.af || [], x = st.afAt[0], y = CAM_Y + st.afAt[1], s = st.afSize;
  if (g.length < 4) return;
  ui.move(g[0], x, y + s); ui.move(g[1], x, y - s); ui.move(g[2], x - s, y); ui.move(g[3], x + s, y);
}
function camDrawSub(pid, ui) {
  var st = ui.state, set = camSet(pid), t = ui.t, y = CAM_SUB_Y, on = "#4a4220", off = "#23272f", dim = "#7a808c", hot = "#ffd040", icons = !textOn(pid);
  var next = t(" click: ", " クリックで "), selfie = st.mode === "SELFIE";
  camPart(ui, "sub", st.review ? null : function () {
    var X = function (i) { return ((i % 3) - 1) * 0.188; }, Y = function (i) { return y - (i > 2 ? CAM_SUB_GAP : 0); };
    var b = function (i, id, text, name, active) { ui.button(X(i), Y(i), 0.178, 0.092, active ? on : off, text, id, name); };
    b(0, "zoom", "[ZOOM: " + camZoomText(st.zoom) + "]" + next + camZoomText(camNext(CAM_ZOOMS, st.zoom)), ui.w("ZOOM", "ズーム") || "ZOOM", st.zoom > 1);
    b(1, "filter", "[FILTER: " + set.filter + "]" + next + camNext(CAM_FILTERS, set.filter), ui.w("COLOR", "イロ") || "FILTER", set.filter !== "NORMAL");
    var nt = camNext(CAM_TIMERS, set.timer);
    b(2, "timer", "[TIMER: " + (set.timer ? set.timer + "s" : "OFF") + "]" + next + (nt ? nt + "s" : "OFF"), ui.w("TIMER", "タイマー") || "TIMER", set.timer > 0);
    b(3, "flash", "[FLASH: " + (set.flash ? "ON" : "OFF") + "]" + next + (set.flash ? "OFF" : "ON"), ui.w("FLASH", "フラッシュ") || "FLASH", set.flash);
    b(4, "grid", "[GRID: " + (set.grid ? "ON" : "OFF") + "]" + next + (set.grid ? "OFF" : "ON"), ui.w("GRID", "グリッド") || "GRID", set.grid);
    ui.button(X(5), Y(5), 0.178, 0.092, selfie ? "#2a5aa8" : off, "[SELFIE: " + (selfie ? "ON" : "OFF") + "]" + next + (selfie ? "OFF" : "ON"), "mode", ui.w("SELFIE", "ジドリ") || "SELFIE");
    if (!icons || camSpare(ui) < 16) return;
    var p = function (i, x, yy, w, h, c, dz) { ui.part(X(i) + x, Y(i) + yy, w, h, c, 0.016 + (dz || 0), 0.006, c); };
    var c = st.zoom > 1 ? hot : "#e8ecf2";
    p(0, -0.006, 0.006, 0.036, 0.036, c); p(0, -0.006, 0.006, 0.02, 0.02, st.zoom > 1 ? on : off, 0.004); p(0, 0.018, -0.018, 0.014, 0.014, c);       // magnifier
    var F = CAM_FILTER_COLORS[set.filter];
    for (var i = 0; i < 3; i++) p(1, (i - 1) * 0.02, i === 1 ? 0.008 : -0.006, 0.026, 0.026, F[i], i * 0.002);                                              // three color dots
    if (set.timer) ui.sign(X(2), y, 0.045, String(set.timer), hot);
    else { p(2, 0, 0, 0.042, 0.042, dim); p(2, 0, 0.006, 0.006, 0.018, off, 0.004); p(2, 0.006, 0, 0.018, 0.006, off, 0.004); }                       // clock
    c = set.flash ? hot : dim;
    p(3, 0.006, 0.014, 0.014, 0.024, c); p(3, 0, 0.001, 0.028, 0.01, c); p(3, -0.006, -0.013, 0.014, 0.022, c);                                             // bolt
    c = set.grid ? "#ffffff" : dim;
    p(4, -0.009, 0, 0.004, 0.046, c); p(4, 0.009, 0, 0.004, 0.046, c); p(4, 0, 0.009, 0.046, 0.004, c); p(4, 0, -0.009, 0.046, 0.004, c);              // guide lines
    if (camSpare(ui) < 8) return;                         // the guide lines need 4
    if (selfie) { p(5, 0, 0.012, 0.022, 0.022, "#ffffff"); p(5, 0, -0.016, 0.044, 0.024, "#ffffff"); }                                                      // a person
    else { p(5, 0, -0.004, 0.06, 0.04, "#ffffff"); p(5, 0, -0.004, 0.024, 0.024, off, 0.004); p(5, -0.012, 0.019, 0.02, 0.008, "#ffffff"); }                // a camera
  });
}
// Above the finder: [MODE: PHOTO / VIDEO], while recording REC [3/6] and a bar
var CAM_KIND_Y = 0.452;
function camDrawKind(pid, ui) {
  var video = camVideoOn(pid), R = CAM_REC[pid], y = CAM_KIND_Y, all = PHONE_CONFIG.CAM_VIDEO_FRAMES, st = ui.state, few = PHONES[pid].max < 60;
  st.recN = R ? R.n + (recShown(pid) ? 0 : 0.5) : null;
  camPart(ui, "kind", st.review ? null : function () {
    if (R) {
      var on = recShown(pid), s = on ? recText(R) : tl(pid, "SAVING ...", "保存中 ...");
      ui.part(0, y, 0.56, 0.088, "#1a0c0e", 0, 0.01, "#1a0c0e");
      if (!few) ui.part(-0.24, y, 0.034, 0.034, "#ff2020", 0.008, 0.008, "#ff2020");
      ui.line(-0.21, y, 0.05, s, on ? "#ff4040" : "#ffffff", "left", snsEm(s));
      s = recBar(R.n, all); ui.line(0.268, y, 0.042, s, "#ff8080", "right", snsEm(s));
      return;
    }
    if (few) { snsBtn(ui, 0, y, 0.56, 0.084, video ? "#b42a2a" : "#2a5aa8", "#ffffff", "MODE: " + (video ? "VIDEO" : "PHOTO"), video ? "動画" : "写真", "[MODE: PHOTO / VIDEO]  " + tl(pid, "click: ", "クリックで ") + (video ? "PHOTO" : "VIDEO"), video ? "kind:photo" : "kind:video"); return; }      // few boxes: one button for both
    var b = function (x, id, word, jp, on) {
      snsBtn(ui, x, y, 0.274, 0.084, on ? (id === "video" ? "#b42a2a" : "#2a5aa8") : "#23272f", on ? "#ffffff" : "#aab0bc", word, jp, "[MODE: PHOTO / VIDEO]  " + (on ? tl(pid, "now: ", "いま: ") : tl(pid, "click: ", "クリックで ")) + word, "kind:" + id);
    };
    b(-0.142, "photo", "PHOTO", "写真", !video); b(0.142, "video", "VIDEO", "動画", video);
  });
}
function camDrawShutter(pid, ui) {
  var st = ui.state, y = CAM_MAIN_Y, video = camVideoOn(pid), rec = !!CAM_REC[pid], armed = st.count || rec, c = armed ? "#f04040" : video ? "#e01e1e" : "#ffffff";
  var text = rec ? tl(pid, "[STOP] End the recording", "[STOP] 録画を終わる") : armed ? tl(pid, "[SHUTTER] Cancel the timer", "[SHUTTER] タイマーを取消") : video ? tl(pid, "[RECORD] " + PHONE_CONFIG.CAM_VIDEO_FRAMES + " frames", "[RECORD] 録画 (" + PHONE_CONFIG.CAM_VIDEO_FRAMES + " コマ)") : tl(pid, "[SHUTTER] Take a photo", "[SHUTTER] 撮影");
  var word = armed ? ui.w("STOP", "トメル") : video ? ui.w("REC", "ロクガ") : ui.w("PHOTO", "サツエイ"), name = armed ? tl(pid, "STOP", "止める") : video ? tl(pid, "REC", "録画") : tl(pid, "PHOTO", "撮影");
  camPart(ui, "shutter", function () {
    var disc = function (d, col, dz, first) {
      if (first) ui.button(0, y, d, d * 0.66, col, text, "shutter", null); else ui.part(0, y, d, d * 0.66, col, dz, 0.012, col, text, "shutter");
      if (!first || PHONES[pid].max >= 60) ui.part(0, y, d * 0.66, d, col, dz, first ? 0.025 : 0.012, first ? pShade(col, 0.75) : col, text, "shutter");
    };
    disc(0.24, "#ffffff", 0, true);
    if (camSpare(ui) >= 5) { disc(0.212, "#08090b", 0.012); disc(0.188, c, 0.018); }
    if (lettersOn(pid)) ui.words(0, y, 0.046, word, armed || video ? "#ffffff" : "#15161a", { maxW: 0.165, dz: 0.03, btn: letterPlate(PHONES[pid], 0, y) });
    else if (textOn(pid)) ui.label(0, y, 0.19, 0.06, name, c);
  });
}
function camDrawThumb(pid, ui) {
  var last = photosOf(pid)[0], x = -0.205, y = CAM_MAIN_Y + 0.022, s = 0.135, h = s * CAM_H / CAM_W, text = tl(pid, "[GALLERY] Photos: ", "[GALLERY] アルバム: ") + photosOf(pid).length + "/" + PHONE_CONFIG.CAM_MAX_PHOTOS;
  camPart(ui, "thumb", function () {
    ui.button(x, y, s + 0.014, h + 0.014, "#e8ecf2", text, "gallery", null);
    if (last && ui.meshesLeft() > 4) drawPhoto(ui, last, x, y, s, { max: Math.min(7, ui.meshesLeft() - 3), dz: 0.012, prompt: text, btn: "gallery" });
    else ui.part(x, y, s, h, "#1c2026", 0.012, 0.006, "#14171c", text, "gallery");
    ui.label(x, y - h / 2 - 0.037, 0.158, 0.055, tl(pid, "ALBUM", "アルバム"), "#07080a", "#ffffff", false, [x, y]);
  });
}
function camDrawMain(pid, ui) {
  camPart(ui, "main", function () { ui.button(0.205, CAM_MAIN_Y, 0.146, 0.12, "#4a3036", tl(pid, "[BACK] Home", "[BACK] ホームに戻る"), "back", tl(pid, "BACK", "戻る")); });
}
// In front of the finder: CAPTURING..., flash, countdown, finished photo
function camDrawOver(pid, ui) {
  var st = ui.state;
  camPart(ui, "over", function () {
    if (st.plate) ui.part(0, 0, SC_W + 0.06, SC_H + 0.1, "#ffffff", 0.06, 0.01, "#ffffff");
    else if (st.job && !st.job.live) {
      ui.block(0, CAM_Y, 0.44, 0.12, "#101216", "CAPTURING...", 0.02, null);
      ui.label(0, CAM_Y + 0.016, 0.42, 0.07, "CAPTURING...", "#101216", "#ffffff");
      ui.sign(0, CAM_Y + 0.016, 0.05, "CAPTURING", "#ffffff", { bg: "#101216", dz: 0.03, must: true });
      st.bars = 0;
    } else if (st.review) {
      ui.part(0, CAM_Y, CAM_W, CAM_H, "#ffffff", 0.004, 0.006, "#ffffff");
      drawPhoto(ui, st.review.photo, 0, CAM_Y, CAM_W - 0.015, { dz: 0.01 });
    } else if (st.count) {
      var D = CAM_DIGITS[String(st.count.n)] || [], px = 0.056;
      for (var i = 0; i < D.length; i++) ui.part((D[i][0] + D[i][2] / 2 - 1.5) * px, CAM_Y + (2.5 - D[i][1] - D[i][3] / 2) * px, D[i][2] * px, D[i][3] * px, "#ffd040", 0.012, 0.01, "#ffd040");
    }
  });
}
// Progress of CAPTURING...: one more piece per tick
function camProgress(ui, job) {
  var st = ui.state, n = Math.min(8, Math.floor(camDone(job) * 8));
  while (st.bars < n && ui.meshesLeft() > 0) { var id = ui.part(-0.182 + st.bars * 0.052, CAM_Y - 0.038, 0.048, 0.014, "#40d070", 0.03, 0.006, "#40d070"); if (id !== null) st.g.over.push(id); st.bars++; }
}
// SELFIE: the finder is a screen. Background photo of the place behind you, you and your friends as figures.
function camDrawSelfie(pid, ui) {
  var st = ui.state, pv = st.preview, ph = PHONES[pid], F = camSet(pid).filter;
  camPart(ui, "selfie", st.mode !== "SELFIE" || st.review ? null : function () {
    if (!pv) { ui.part(0, CAM_Y, CAM_W, CAM_H, "#1a1d22", -0.03, 0.006, "#101216"); return; }
    var v = camSelfieView(ph, st), near = camEntities(v.o, 12, pid), who = [], i, k, h = CAM_W / 2, hh = CAM_H / 2;
    for (i = near.length - 1; i >= 0; i--) if (!near[i].mob && !near[i].self && who.length < 3) who.push(near[i]);
    for (i = 0; i < near.length; i++) if (near[i].self) who.push(near[i]);
    var figs = 1 + who.length * 6 + 2;
    drawPhoto(ui, pv, 0, CAM_Y, CAM_W, { dz: -0.03, max: Math.max(1, Math.min(16, ui.meshesLeft() - figs)) });
    var rect = function (x, y, hw, hy, col, dz) {                                    // cut at the edge of the finder
      var x0 = Math.max(-h, x - hw), x1 = Math.min(h, x + hw), y0 = Math.max(-hh, y - hy), y1 = Math.min(hh, y + hy);
      col = camHex(camFilter(F, camRgb(col)));
      if (x1 - x0 > 0.004 && y1 - y0 > 0.004) ui.part((x0 + x1) / 2, CAM_Y + (y0 + y1) / 2, x1 - x0, y1 - y0, col, dz, 0.004, col);
    };
    for (i = 0; i < who.length; i++) {
      var e = who[i], dz = -0.018 + i * 0.003;
      for (var n = 0; n < 6; n++) {
        k = [1, 5, 6, 2, 3, 0][n];
        var q = e.parts[k], sd = q[6] || 0, p = v.locate([e.pos[0] + e.fwd[0] * q[0] + e.fwd[1] * sd, e.pos[1] + q[1], e.pos[2] + e.fwd[1] * q[0] - e.fwd[0] * sd]);
        if (!p) continue;
        rect(p[0] * CAM_W, p[1] * CAM_H, q[2] * p[2] * CAM_W, q[3] * p[2] * CAM_W, q[5], dz + n * 0.0006);
        if (e.self && k === 2) for (var s = -1; s <= 1; s += 2) rect((p[0] + s * 0.09 * p[2]) * CAM_W, p[1] * CAM_H, 0.03 * p[2] * CAM_W, 0.04 * p[2] * CAM_W, "#20242c", dz + 0.004);   // eyes
        if (e.self && k === 2) { st.afAt = [Math.max(-0.2, Math.min(0.2, p[0] * CAM_W)), Math.max(-0.12, Math.min(0.12, p[1] * CAM_H))]; }
      }
    }
  });
}
// All settings as text: [ZOOM: 1.0x] [FILTER: NORMAL] [TIMER: OFF] / [FLASH: ON] [残: 8/10]
function camStatus(pid, st) {
  var s = camSet(pid);
  return ["[ZOOM: " + camZoomText(st.zoom) + "] [FILTER: " + s.filter + "] [TIMER: " + (s.timer ? s.timer + "s" : "OFF") + "]",
          "[FLASH: " + (s.flash ? "ON" : "OFF") + "] [" + tl(pid, "LEFT", "残") + ": " + camLeftNow(pid) + "/" + camMaxNow(pid) + "] [" + st.mode + "]"];
}
function camHud(pid, ui) {
  var st = ui.state, t = ui.t, L = camStatus(pid, st), k = st.lock;
  if (CAM_REC[pid]) L.push(recShown(pid) ? recText(CAM_REC[pid]) + "  " + recBar(CAM_REC[pid].n, PHONE_CONFIG.CAM_VIDEO_FRAMES) : t("Saving the video ...", "動画を保存しています ..."));
  else if (st.job && !st.job.live) L.push("CAPTURING...");
  else if (st.count) L.push(t("TIMER: ", "タイマー: ") + st.count.n + t("  (click = cancel)", "  (クリックで取消)"));
  else L.push("AF: " + (k ? "LOCK  " + k.name + "  " + k.dist + "m" : st.mode === "SELFIE" ? t("your face", "自分の顔") : "---"));
  L.push("MODE: " + (camVideoOn(pid) ? "VIDEO" : "PHOTO"));
  L.push(camVideoOn(pid) ? t("Click the finder = record, again = stop", "ファインダーをクリック = 録画、もう一度 = 終わり") : t("Look through the finder and click = photo", "ファインダーをのぞいてクリック = 撮影"));
  L.push(t("Look past the phone = it turns there", "スマホの外を見る = そちらを向く"));
  if (camPending(pid) && !st.show) L.push(t("Saving the photo ...", "写真を保存しています ..."));
  var fresh = PD(pid).fresh;                                         // a photo from the background
  if (fresh) { PD(pid).fresh = null; if (Date.now() < fresh.until && !st.job) st.show = { photo: fresh.photo, until: Date.now() + 4500 }; }
  if (st.show) L = ["PHOTO SAVED (" + photosOf(pid).length + "/" + PHONE_CONFIG.CAM_MAX_PHOTOS + ")"].concat(photoExif(pid, st.show.photo));
  var txt = L.join("\n");
  if (txt !== st.hudText) { st.hudText = txt; ui.hud(L, st.show && st.show.photo); }
}

// ---- Focus: who is in the picture ------------------------------------------------------------------------
function camFocus(pid, ui, now) {
  var ph = PHONES[pid], st = ui.state, eye = camEye(ph), h = camHalf(ph, st), hh = h * CAM_H / CAM_W, best = null, L = [], i;
  if (now - (st.scanAt || 0) > 900) {
    st.scanAt = now;
    st.near = camEntities(eye, Math.min(45, PHONE_CONFIG.CAM_RANGE), pid).filter(function (e) { return !e.self; }).slice(0, 16);
  }
  for (i = 0; i < st.near.length; i++) {
    var e = st.near[i], p = camPos(e.id);
    if (!p) continue;
    var c = [p[0], p[1] + e.tall * 0.72, p[2]], q = phoneLocalHit(ph, eye, camDir(eye, c), Z_UI);
    if (q && Math.abs(q[0]) < h && Math.abs(q[1] - CAM_Y) < hh) L.push({ e: e, at: [q[0], q[1] - CAM_Y], c: c, score: Math.abs(q[0]) + Math.abs(q[1] - CAM_Y) });
  }
  L.sort(function (a, b) { return a.score - b.score; });
  var job = { cache: {}, ox: Math.floor(eye[0]), oy: Math.floor(eye[1]), oz: Math.floor(eye[2]), reads: 0 };
  for (i = 0; i < L.length && i < 4 && !best; i++) {                   // the one nearest to the middle that no block hides
    var d = Math.sqrt(Math.pow(L[i].c[0] - eye[0], 2) + Math.pow(L[i].c[1] - eye[1], 2) + Math.pow(L[i].c[2] - eye[2], 2));
    if (!camRay(job, eye, camDir(eye, L[i].c), Math.max(0.1, d - 0.4)).block) best = { id: L[i].e.id, name: L[i].e.name, mob: L[i].e.mob, dist: Math.round(d * 10) / 10, at: L[i].at };
  }
  var was = st.lock, m = Math.max(0, h - 0.05), n = Math.max(0, hh - 0.05);
  st.lock = best;
  st.afAt = best ? [Math.max(-m, Math.min(m, best.at[0])), Math.max(-n, Math.min(n, best.at[1]))] : [0, 0];
  if ((was ? was.id : null) !== (best ? best.id : null)) {
    camDrawFocus(pid, ui);
    if (best && now - (st.beepAt || 0) > 700) { st.beepAt = now; camSound(pid, PHONE_CONFIG.CAM_SOUND_FOCUS, 0.35, 1.6); }
  } else camMoveFocus(ui);
}

// ---- Shutter --------------------------------------------------------------------------------------------------
function camShutter(pid, ui, now) {
  var st = ui.state, set = camSet(pid);
  st.show = null;
  if (st.count) {
    st.count = null;
    camSound(pid, PHONE_CONFIG.CAM_SOUND_FOCUS, 0.5, 0.8);
    camSay(pid, "TIMER CANCELED", "TIMER CANCELED (タイマーを取り消しました)", "#ffb060");
    camDrawOver(pid, ui); camDrawShutter(pid, ui); camDrawFocus(pid, ui);
    return;
  }
  if (CAM_REC[pid]) { recStop(pid); camDrawKind(pid, ui); return; }
  if (st.job && !st.job.live) return;                               // still working on the last one
  if (st.review) camEndReview(pid, ui);
  if (camVideoOn(pid)) { if (!vidRoom(pid)) return; }
  else if (!camLeft(pid)) {
    camSay(pid, "ALBUM FULL (" + PHONE_CONFIG.CAM_MAX_PHOTOS + "/" + PHONE_CONFIG.CAM_MAX_PHOTOS + ") - delete a photo in GALLERY", "ALBUM FULL (" + PHONE_CONFIG.CAM_MAX_PHOTOS + "/" + PHONE_CONFIG.CAM_MAX_PHOTOS + ") GALLERY で写真を削除してください", "#ff8080");
    camSound(pid, PHONE_CONFIG.CAM_SOUND_FOCUS, 0.6, 0.6);
    return;
  }
  if (set.timer) { st.count = { end: now + set.timer * 1000, n: 0 }; camDrawFocus(pid, ui); camDrawShutter(pid, ui); return; }
  camTake(pid, ui, now);
}
// One frame of a video, as the finder looks now
function camFinderFrame(ph, st, sun) {
  var pid = ph.pid, selfie = st.mode === "SELFIE", v, ents, C = PHONE_CONFIG;
  if (PHONES[pid] !== ph || ph.app !== "camera") return null;
  v = selfie ? camSelfieView(ph, st) : camFinderView(ph, st);
  ents = camEntities(v.o, C.CAM_VIDEO_RANGE, pid);
  for (var i = 0; i < ents.length; i++) if (ents[i].self && !selfie) ents[i].hide = true;
  return camNewJob({ o: v.o, at: v.at, locate: v.locate, w: C.CAM_VIDEO_COLS, h: C.CAM_VIDEO_ROWS, range: C.CAM_VIDEO_RANGE, ents: ents, flash: false, sun: sun });
}
function camTake(pid, ui, now) {
  if (camVideoOn(pid)) {
    var hp = PHONES[pid], s0 = ui.state;
    if (hp.camAim) hp.camAim.rec = null;
    recStart(pid, function (sun) { return camFinderFrame(hp, s0, sun); }, { filter: camSet(pid).filter, mode: s0.mode, zoom: s0.zoom, pos: camPos(pid) || camEye(hp), time: now }, now);
    camDrawKind(pid, ui); camDrawShutter(pid, ui); camDrawFocus(pid, ui);
    return;
  }
  var ph = PHONES[pid], st = ui.state, set = camSet(pid), selfie = st.mode === "SELFIE", v = selfie ? camSelfieView(ph, st) : camFinderView(ph, st);
  var ents = camEntities(v.o, PHONE_CONFIG.CAM_RANGE, pid);
  for (var i = 0; i < ents.length; i++) if (ents[i].self && !selfie) ents[i].hide = true;
  var job = camNewJob({ o: v.o, at: v.at, locate: v.locate, w: PHONE_CONFIG.CAM_COLS, h: PHONE_CONFIG.CAM_ROWS, range: PHONE_CONFIG.CAM_RANGE, ents: ents, flash: set.flash });
  var meta = { filter: set.filter, mode: st.mode, zoom: st.zoom, pos: camPos(pid) || v.o, time: now, real: camRealShot(v) };
  camSound(pid, PHONE_CONFIG.CAM_SOUND_SHUTTER, 1, 1);
  // the real picture in full screen, at once; the camera opens again after it
  st.job = null;                                                     // the background of a selfie screen can wait
  var shot = { real: meta.real, filter: meta.filter, mode: meta.mode };
  if (openRealPhoto(pid, shot, { live: true, ms: PHONE_CONFIG.CAM_REAL_REVIEW_MS, back: "camera", cam: { zoom: st.zoom, mode: st.mode }, color: set.flash ? "#ffffff" : "#000000" }) || PHONES[pid] !== ph) { camJobAdd(pid, job, meta); return; }
  st.job = job; st.meta = meta;
  if (set.flash) st.plate = { until: now + 130 };
  camPart(ui, "strip", null);
  camDrawFinder(pid, ui); camDrawFocus(pid, ui); camDrawOver(pid, ui);
}
// The colors are ready: save, tell, show
function camFinish(pid, job, meta, quiet) {
  var photo = camMakePhoto(job, meta), ok = photoAdd(pid, photo);
  if (quiet) return photo;
  var n = photosOf(pid).length + "/" + PHONE_CONFIG.CAM_MAX_PHOTOS, who = photo.subjects.length ? tl(pid, "  with: ", "  被写体: ") + photoWho(pid, photo) : "";
  if (ok) camSay(pid, "PHOTO SAVED (" + n + ")" + who, "PHOTO SAVED (" + n + ")  写真を保存しました" + who, "#80ff90");
  else camSay(pid, "The photo could not be saved.", "写真を保存できませんでした。", "#ff8080");
  return ok ? photo : null;
}
function camEndReview(pid, ui) {
  ui.state.review = null;
  camDrawOver(pid, ui); camDrawFinder(pid, ui); camDrawSelfie(pid, ui); camDrawFocus(pid, ui); camDrawKind(pid, ui); camDrawSub(pid, ui); camDrawStrip(pid, ui);
}
function camRebuild(ph) {
  clearContent(ph);
  pDeleteList(ph.chrome);
  buildChrome(ph);
  phoneRenderApp(ph);
}
// Zoom / mode changed: new lens, phone size and frame, while the finder keeps looking at the same spot
function camApplyLens(ph, now) {
  var st = camState(ph), dir = camCenterDir(ph), eye = camEye(ph), L = camSetView(ph, st.mode === "SELFIE" ? 1 : st.zoom, dir);
  if (L !== ph.lens) {
    ph.lens = L;
    setPhoneNear(ph, ph.near);
    var u = camAimVec(ph, dir), l = Math.sqrt(ph.vec[0] * ph.vec[0] + ph.vec[1] * ph.vec[1] + ph.vec[2] * ph.vec[2]);
    ph.vec = [u[0] * l, u[1] * l, u[2] * l];
    ph.frame.ox = eye[0] + ph.vec[0]; ph.frame.oy = eye[1] + ph.vec[1]; ph.frame.oz = eye[2] + ph.vec[2];
    if (ph.camAim) ph.camAim.hold = now + 500;                      // the eyes are being turned to the finder
  }
  camRebuild(ph);
}

// The button at a point of the screen (or right next to it), or null
function camOnButton(ph, g) {
  var L = ph.content.concat(ph.chrome), S = ph.S, e = 0.02;
  for (var i = 0; i < L.length; i++) {
    var m = PMESH[L[i]];
    if (m && m.btnId && Math.abs(g[0] - m.lx / S) < m.lw / S / 2 + e && Math.abs(g[1] - m.ly / S) < m.h / S / 2 + e) return m.btnId;
  }
  return null;
}

registerApp({
  id: "camera", name: "CAMERA", jp: "カメラ", iconColor: "#c4cad4", icon: [0, -0.02, 0.5, 0.5, "#4a525e"], defaultInstalled: true, since: 1, price: 0, hollow: true, closer: true,
  description: "Photos of what you see: zoom, filters, timer, flash, selfie.", descJp: "目の前の景色を撮影。ズーム・フィルター・タイマー・フラッシュ・自撮り。",
  onEnter: function (ph) {
    var st = camState(ph);
    st.zoom = 1; st.mode = st.mode || "PHOTO"; st.near = []; st.lock = st.count = st.job = st.review = st.plate = st.preview = st.show = null; st.scanAt = 0; st.hudText = null; st.g = {};
    ph.camMode = camLensMode(ph.pid); ph.lensOn = false; ph.camAim = null;
    psafe(function () { api.setCameraZoom(ph.pid, camZoomBase(ph.pid)); }, null);          // a finder needs the first person view
  },
  onLeave: function (ph) {
    var st = camState(ph), pid = ph.pid;
    if (st.job && !st.job.live) camJobAdd(pid, st.job, st.meta);      // the photo that was being made goes on in the background
    recStop(pid);                                                     // the video ends here; what is there gets saved
    st.job = st.count = st.review = st.plate = st.show = null;
    camResetView(pid);
    ph.lensOn = false; ph.lens = 1;
    setPhoneNear(ph, ph.near);
  },
  // The finder follows the eyes: at once when they leave the phone, after a short rest when they are
  // inside the finder or on an empty part of the phone, after 3 s without a click on a small button.
  // While they are on SHUTTER it never moves.
  aim: function (ph, eye, dir, u, now) {
    var a = ph.camAim || (ph.camAim = { d: dir, at: now, chase: null, hold: 0 });
    if (now < a.hold) return u;
    if (recActive(ph.pid)) {                                          // recording: the finder turns just like the eyes, whatever they look at
      var c = camCenterDir(ph), yaw = function (d) { return Math.atan2(d[0], d[2]); }, up = function (d) { return Math.asin(Math.max(-1, Math.min(1, d[1]))); };
      if (!a.rec) a.rec = [yaw(c) - yaw(dir), up(c) - up(dir)];
      var Y = yaw(dir) + a.rec[0], P = Math.max(-1.4, Math.min(1.4, up(dir) + a.rec[1]));
      a.d = dir; a.at = now; a.chase = null;
      return camAimVec(ph, [Math.sin(Y) * Math.cos(P), Math.sin(P), Math.cos(Y) * Math.cos(P)]);
    }
    a.rec = null;
    var g = phoneLocalHit(ph, camEye(ph), dir, Z_UI), want = camAimVec(ph, dir), Z = ph.lens;
    var body = g && Math.abs(g[0]) < PH_W / 2 + 0.03 && Math.abs(g[1]) < PH_H / 2 + 0.03, win = g && Math.abs(g[0]) < CAM_W / 2 && Math.abs(g[1] - CAM_Y) < CAM_H / 2;
    var moved = camAngle(dir, a.d) * Z > 0.5, btn = body && !win && camOnButton(ph, g), wait = !btn ? 450 : btn === "shutter" ? 1e9 : 3000;
    if (moved) { a.d = dir; a.at = now; }
    if (!body) a.chase = "out";
    else if (a.chase === "rest" && moved && btn) a.chase = null;
    else if (!a.chase && now - Math.max(a.at, PD(ph.pid).lastClick || 0) >= wait && camAngle(u, want) * Z > 0.7 && camState(ph).mode === "PHOTO") a.chase = "rest";
    if (!a.chase) return u;
    var n = [u[0] + (want[0] - u[0]) * 0.5, u[1] + (want[1] - u[1]) * 0.5, u[2] + (want[2] - u[2]) * 0.5], l = Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]);
    if (l < 0.2 || camAngle(u, want) * Z < 0.6) { a.chase = null; return want; }
    return [n[0] / l, n[1] / l, n[2] / l];
  },
  render: function (pid, ui) {
    var st = ui.state;
    st.g = {}; st.hudText = null;
    ui.zone(0, CAM_Y, CAM_W, CAM_H, "shutter");
    camDrawFinder(pid, ui);
    camDrawFocus(pid, ui);
    camDrawKind(pid, ui);
    camDrawShutter(pid, ui);
    camDrawMain(pid, ui);
    camDrawSub(pid, ui);
    camDrawStrip(pid, ui);
    camDrawThumb(pid, ui);
    camDrawSelfie(pid, ui);
    if (st.plate || st.review || st.count || st.job && !st.job.live) camDrawOver(pid, ui);
    camHud(pid, ui);
  },
  onClick: function (pid, btn, ui) {
    var st = ui.state, set = camSet(pid), ph = PHONES[pid], now = Date.now();
    if (btn === "shutter") { camShutter(pid, ui, now); camHud(pid, ui); return false; }
    if (btn === "back") { ui.open("home"); return false; }
    if (btn === "gallery") {
      if (PD(pid).apps.indexOf("gallery") < 0) { camSay(pid, "GALLERY is not installed (App Store).", "GALLERY が入っていません (ストアで入手できます)。", "#ff8080"); return false; }
      ph.appState.gallery = {};                                         // starts with the newest photo
      ui.open("gallery");
      return false;
    }
    if (CAM_REC[pid] || st.job && !st.job.live) return false;         // a photo or video is being made: settings wait
    camSound(pid, PHONE_CONFIG.CAM_SOUND_FOCUS, 0.4, 1.2);
    st.show = null;
    if (st.review) camEndReview(pid, ui);
    if (btn === "kind:photo" || btn === "kind:video") {
      PD(pid).camVideo = btn === "kind:video"; st.count = null;
      camDrawKind(pid, ui); camDrawShutter(pid, ui); camDrawStrip(pid, ui); camDrawOver(pid, ui); camHud(pid, ui);
      return false;
    }
    if (btn === "mode" || btn === "zoom") {
      if (btn === "mode") { st.mode = st.mode === "SELFIE" ? "PHOTO" : "SELFIE"; st.preview = null; st.previewAt = 0; }
      else { st.zoom = camNext(CAM_ZOOMS, st.zoom); st.previewAt = 0; }
      st.job = null; st.lock = null; st.afAt = [0, 0]; st.count = null;
      camApplyLens(ph, now);
      return false;
    }
    if (btn === "filter") { set.filter = camNext(CAM_FILTERS, set.filter); st.previewAt = 0; }
    if (btn === "timer") set.timer = camNext(CAM_TIMERS, set.timer);
    if (btn === "flash") set.flash = !set.flash;
    if (btn === "grid") { set.grid = !set.grid; camDrawFinder(pid, ui); }
    camSetSave(pid);
    camDrawSub(pid, ui); camDrawStrip(pid, ui); camHud(pid, ui);
    return false;
  },
  onFrame: function (pid, ui, now) {
    var st = ui.state, ph = PHONES[pid];
    if (!st.g) return;
    var R = CAM_REC[pid], n0 = R ? R.n + (recShown(pid) ? 0 : 0.5) : null;
    if (n0 !== st.recN) { camDrawKind(pid, ui); if (!R || R.n === 1) camDrawShutter(pid, ui); camHud(pid, ui); }
    if (st.count) {
      var n = Math.ceil((st.count.end - now) / 1000);
      if (n <= 0) { st.count = null; camDrawShutter(pid, ui); camTake(pid, ui, now); camHud(pid, ui); }
      else if (n !== st.count.n) { st.count.n = n; camDrawOver(pid, ui); camSound(pid, PHONE_CONFIG.CAM_SOUND_COUNT, 0.7, n === 1 ? 1.5 : 1); camHud(pid, ui); }
    }
    if (st.show && now >= st.show.until) { st.show = null; camHud(pid, ui); }
    if (st.plate) {                                                    // the white flash is over: show the photo
      if (now < st.plate.until) return;
      st.plate = null;
      camDrawOver(pid, ui);
      if (!st.review) camEndReview(pid, ui);
      return;
    }
    if (st.job) {
      if (!st.job.ready && !camJobStep(st.job, st.job.live ? 24 : PHONE_CONFIG.CAM_PIXELS_WAIT, PHONE_CONFIG.CAM_READS_PER_TICK, PHONE_CONFIG.CAM_MS_PER_TICK)) { if (!st.job.live) camProgress(ui, st.job); return; }
      if (!st.job.live && !st.job.ready) { st.job.ready = true; return; }      // saved in the next tick
      if (st.job.live) {                                               // background of the selfie screen
        var F = camSet(pid).filter, P = camPack(st.job.out.map(function (c) { return camFilter(F, c); }));
        st.preview = { w: st.job.w, h: st.job.h, pal: P.pal, px: P.px };
        st.job = null; st.previewAt = now + 1500;
        camDrawSelfie(pid, ui); camDrawFocus(pid, ui);
        return;
      }
      var done = st.job;
      st.job = null;
      var photo = camFinish(pid, done, st.meta);
      if (photo) { st.review = { photo: photo, until: now + 1600 }; st.show = { photo: photo, until: now + 4500 }; }
      camDrawFinder(pid, ui); camDrawFocus(pid, ui); camDrawSelfie(pid, ui); camDrawSub(pid, ui); camDrawThumb(pid, ui); camDrawOver(pid, ui);
      if (!photo) camEndReview(pid, ui);
      camHud(pid, ui);
      return;
    }
    if (st.review) { if (now >= st.review.until) camEndReview(pid, ui); return; }
    if (st.mode === "SELFIE") {
      if (now >= (st.previewAt || 0) && !st.count) {
        var v = camSelfieView(ph, st);
        st.job = camNewJob({ live: true, o: v.o, at: v.at, w: 12, h: 8, range: 32, ents: [], flash: false });
      }
    } else if (now - (st.focusAt || 0) >= 200 && !st.count) { st.focusAt = now; camFocus(pid, ui, now); camHud(pid, ui); }
  }
});
