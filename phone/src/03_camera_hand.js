// ============================================================================
// 03_camera_hand.js  -  CAMERA in the hands: a phone held sideways, its screen is the finder
// ----------------------------------------------------------------------------
// Style "hand" of 03_camera_view.js (the controls are the same: left click = photo, right click = zoom, crouch = menu).
// A phone made of boxes stands in front of the eyes with a real hole; exactly what is inside the hole gets in the photo.
//   left strip    front camera, time, FLASH, TIMER, FILTER, photos left
//   right strip   VIDEO / PHOTO / SELFIE, round shutter (red for videos), the last photo
//   picture       grid, zoom row, yellow square: the focus after the view rests, or the face of somebody
// Buttons of the game (client option customButtons, also on touch screens): J photo / video, K selfie, L filter, U flash, O timer, P album, H close.
// All lengths are tangents: 1 = 45 degrees off the middle of the view, so the phone looks equally big with every lens.
// V.ph is a small phone object for the mesh functions of 02_phone_os.js; it is not in PHONES. frame.up: it also leans with the eyes.
// ============================================================================
var CAM_KEY = "phone_cam_";        // ids of the buttons start with this
var HAND_L = 0.3, HAND_R = 0.36, HAND_EDGE = 0.055, HAND_RIM = 0.03;      // black strips left / right, black edge above / below, metal

function handHalf() { return Math.tan(PHONE_CONFIG.CAM_FOV * Math.PI / 360) * PHONE_CONFIG.CAM_HAND_FILL; }      // half height of the hole
function camLean(pid) {            // how the boxes lean when you look up or down: -1, 1 = the other way round, 0 = they stay upright (/cam_tilt)
  var v = PD(pid).lean;
  if (v === undefined) { v = dbGetP(pid, PHONE_CONFIG.DB_CAM_LEAN); v = PD(pid).lean = v === 1 || v === 0 ? v : -1; }      // -1: measured in a picture of the game
  return v;
}
function handSelfieFov() { return 2 * Math.atan(Math.tan(CAM_VIEW_SELFIE_FOV * Math.PI / 360) / PHONE_CONFIG.CAM_HAND_FILL) * 180 / Math.PI; }      // the hole shows CAM_VIEW_SELFIE_FOV of it
function handSet(ph, eye, dir) {   // the phone in front of the eyes, square to the view
  var l = Math.sqrt(dir[0] * dir[0] + dir[2] * dir[2]), fx = l > 0.02 ? -dir[0] / l : ph.frame.Fx, fz = l > 0.02 ? -dir[2] / l : ph.frame.Fz, D = ph.D + Z_UI * ph.S, fr = ph.frame;
  phoneTurnTo(ph, fx, fz);
  fr.up = [-dir[1], Math.max(l, 0.0001)];                            // sine and cosine of the lean
  ph.tilt = Math.asin(Math.max(-1, Math.min(1, dir[1])));
  ph.vec = [dir[0] * D, dir[1] * D, dir[2] * D];
  fr.ox = eye[0] + ph.vec[0]; fr.oy = eye[1] + ph.vec[1]; fr.oz = eye[2] + ph.vec[2];
}
function handLook(V) {             // { eye, dir } of the camera
  if (V.mode === "SELFIE" && V.stand) return { eye: V.stand.o, dir: V.stand.dir };
  var info = psafe(function () { return api.getPlayerFacingInfo(V.pid); }, null), p = camPos(V.pid);
  if (!p) return null;
  return { eye: (info && info.camPos || [p[0], p[1] + PHONE_CONFIG.EYE_HEIGHT, p[2]]).slice(), dir: camDir([0, 0, 0], info && info.dir || [0, 0, 1]) };
}
function handBlocked(ph, eye, f) {    // something solid where it would be: it comes closer (looks the same)
  var D = PHONE_CONFIG.CAM_HAND_DIST * f, h = handHalf(), S = D * ph.k, fr = ph.frame, u = [ph.vec[0], ph.vec[1], ph.vec[2]], l = Math.sqrt(u[0] * u[0] + u[1] * u[1] + u[2] * u[2]) || 1;
  var at = { ox: eye[0] + u[0] / l * D, oy: eye[1] + u[1] / l * D, oz: eye[2] + u[2] / l * D, Fx: fr.Fx, Fz: fr.Fz, Rx: fr.Rx, Rz: fr.Rz, up: fr.up };
  for (var i = 0; i < 9; i++) {
    var q = phoneToWorld(at, (i % 3 - 1) * (h * 1.5 + 0.3) * S, (Math.floor(i / 3) - 1) * (h + 0.08) * S, 0), n = blockAt(Math.floor(q[0]), Math.floor(q[1]), Math.floor(q[2]));
    if (n && !/^air$|water|tall grass|flower|carpet/i.test(n)) return true;
  }
  return false;
}
function handFit(ph, eye, selfie) {      // like phoneFit: farther away and bigger when there is room, the words are sharper then. SELFIE: the player is behind it
  var L = selfie || !sharpFree(ph.pid, eye, PHONE_CONFIG.SHARP_FAR) ? [1] : sharpSteps(ph.pid, PHONE_CONFIG.CAM_HAND_DIST);
  if (!selfie && textTop(ph.pid)) return PHONE_CONFIG.TEXT_TOP / PHONE_CONFIG.CAM_HAND_DIST;
  for (var i = 0; i < L.length; i++) if (!handBlocked(ph, eye, L[i]) && !(L[i] > 1 && handBlocked(ph, eye, L[i] / 2))) return L[i];
  return PHONE_CONFIG.CAM_HAND_NEAR;
}
function camHandOpen(V) {
  var L = handLook(V), pid = V.pid, turn = phoneTurn(pid);
  if (!L || turn === "90") return false;                              // the game turns no meshes here
  V.ph = { pid: pid, frame: phoneFrame(0, 0, 0, 0, -1), free: turn === "360b" ? -1 : 1, yaw: 0, tilt: 0, vec: [0, 0, 1], S: 1, D: 1, k: 1, lens: 1, big: 1, near: false, fit: 1, nearAt: 0, lean: camLean(pid), app: "camhand", appState: {}, zones: [],
    nLabels: 0, nBlocks: 0, nTiles: 0, names: {}, words: [], tiles: [], labelReq: [], signRects: [], max: PHONE_CONFIG.MAX_MESHES, chrome: [], content: [], lit: null, timers: [], hud: [], screenText: [] };
  V.g = {}; V.key = {}; V.rest = Date.now(); V.helpEnd = Date.now() + PHONE_CONFIG.CAM_HAND_HELP_MS; V.at0 = null;
  phoneMakeRoom(pid);
  camHandFit(V, L, true);
  return true;
}
function camHandEnd(V) {
  if (!V.ph) return;
  clearContent(V.ph); pDeleteList(V.ph.chrome);
  V.ph = null;
}
// Size for the lens and the room in front of the eyes; the meshes are made again when it changed
function camHandFit(V, L, now) {
  var ph = V.ph, selfie = V.mode === "SELFIE", k = (selfie ? Math.tan(handSelfieFov() * Math.PI / 360) / Math.tan(PHONE_CONFIG.CAM_FOV * Math.PI / 360) : 1) / (V.lensOn ? V.zoom : 1), D, S, f;
  ph.k = k; ph.lens = V.lensOn ? V.zoom : 1;
  handSet(ph, L.eye, L.dir);
  if (now || Date.now() - ph.nearAt > (ph.near ? 1000 : 250)) {
    ph.nearAt = Date.now(); f = handFit(ph, L.eye, selfie);
    if (f <= ph.fit) ph.upAt = 0; else if (!ph.upAt) ph.upAt = Date.now();
    if (now || f < ph.fit || ph.near || ph.upAt && Date.now() - ph.upAt >= PHONE_CONFIG.SHARP_UP_MS) { ph.fit = f; ph.near = f < 1; ph.upAt = 0; }
  }
  D = PHONE_CONFIG.CAM_HAND_DIST * ph.fit; S = D * k;
  if (!now && Math.abs(S - ph.S) < 1e-6 && Math.abs(D - ph.D) < 1e-6) return;
  ph.D = D; ph.S = S;
  handSet(ph, L.eye, L.dir);
  clearContent(ph); pDeleteList(ph.chrome); V.g = {}; V.key = {};
  camHandBody(V);
}

// ---- The body: metal around black glass around the hole ----
function camHandBody(V) {
  var ph = V.ph, pid = V.pid, fr = frameDef(PD(pid).frame), h = handHalf(), w = h * 1.5, i, r = 0.05;
  var x0 = -w - HAND_L, x1 = w + HAND_R, y1 = h + HAND_EDGE, cx = (x0 + x1) / 2, W = x1 - x0;
  var box = function (x, y, z, wd, ht, d, c, glow) { var id = privateBox(ph, x, y, z, wd, ht, d, c, null, null, glow); if (id !== null) ph.chrome.push(id); return id; };
  var metal = pShade(fr.metal, fr.glow), glass = "#07080a", dark = "#020203";
  ph.inChrome = true; ph.metal = fr.metal; ph.edge = fr.edge;
  for (i = -1; i <= 1; i += 2) {
    box(cx, i * (y1 + HAND_RIM / 2), 0.02, W - r * 2, HAND_RIM, 0.06, fr.metal, metal);
    box(i < 0 ? x0 - HAND_RIM / 2 : x1 + HAND_RIM / 2, 0, 0.02, HAND_RIM, y1 * 2 - r * 2, 0.06, fr.metal, metal);
    box(x0 + r / 2, i * (y1 - r / 2), 0.02, r + 0.004, r + 0.004, 0.056, fr.metal, metal);                     // rounded corners
    box(x1 - r / 2, i * (y1 - r / 2), 0.02, r + 0.004, r + 0.004, 0.056, fr.metal, metal);
    box(cx, i * (h + HAND_EDGE / 2), 0.03, W - r * 2, HAND_EDGE, 0.05, glass, dark);
  }
  box(-w - HAND_L / 2, 0, 0.03, HAND_L, y1 * 2 - r * 2, 0.05, glass, dark);
  box(w + HAND_R / 2, 0, 0.03, HAND_R, y1 * 2 - r * 2, 0.05, glass, dark);
  box(cx + W * 0.24, y1 + HAND_RIM + 0.008, 0.02, 0.2, 0.018, 0.03, fr.edge, pShade(fr.edge, fr.glow));      // buttons on the edge
  box(cx - W * 0.2, y1 + HAND_RIM + 0.008, 0.02, 0.28, 0.018, 0.03, fr.edge, pShade(fr.edge, fr.glow));
  box(x0 + 0.045, 0, Z_UI, 0.045, 0.16, 0.012, "#000000", "#000000"); box(x0 + 0.045, 0.045, Z_UI + 0.008, 0.02, 0.02, 0.006, "#203a70", "#1c3468");      // front camera
  box(x0 + 0.045, -0.045, Z_UI + 0.008, 0.012, 0.012, 0.006, "#30e070", "#30e070");                                                    // green dot: the camera is on
  ph.inChrome = false;
  handPart(V, "grid", function (ui) {
    for (i = -1; i <= 1; i += 2) { handSoft(V, ui.part(i * w / 3, 0, 0.0035, h * 2, "#ffffff", 0, 0.002, "#ffffff"), 0.3); handSoft(V, ui.part(0, i * h / 3, w * 2, 0.0035, "#ffffff", 0, 0.002, "#ffffff"), 0.3); }
  });
  handSquareNew(V);
}
function handSoft(V, id, a) { if (id !== null) pEnt(V.pid, id, "opacity", a); }
function handPart(V, name, draw) {   // one part of the screen, drawn again alone
  var ph = V.ph, ui = makeUI(ph), old = V.g[name] || [], n, i;
  for (i = 0; i < old.length; i++) ui.remove(old[i]);
  n = ph.content.length;
  if (draw) draw(ui);
  flushLabels(ph);
  V.g[name] = ph.content.slice(n);
}
function handIf(V, name, key, draw) { if (V.key[name] === key) return; V.key[name] = key; handPart(V, name, draw); }      // only when it changed
function handRound(ui, x, y, s, color, dz) {                       // a disc of three boxes
  ui.part(x, y, s, s * 0.44, color, dz, 0.006, color); ui.part(x, y, s * 0.44, s, color, dz, 0.006, color); ui.part(x, y, s * 0.76, s * 0.76, color, dz, 0.006, color);
}

// ---- What is on it. Called with every tick, draws only what changed ----
function camHandDraw(V, now) {
  var pid = V.pid, set = camSet(pid), video = camVideoOn(pid), R = CAM_REC[pid], on = recActive(pid), selfie = V.mode === "SELFIE", h = handHalf(), w = h * 1.5, sx = w + HAND_R / 2, lx = -w - 0.118, last = photosOf(pid)[0], T = function (en, jp) { return tl(pid, en, jp); };
  var yellow = "#ffd60a", white = "#ffffff", soft = "#dfe4ea", press = now < (V.press || 0), pop = now < (V.pop || 0), blink = on && Math.floor(now / 500) % 2, i;
  handIf(V, "shutter", [video, on, press].join(), function (ui) {
    handRound(ui, sx, 0, 0.23, white, 0); handRound(ui, sx, 0, 0.2, "#07080a", 0.006);
    if (on) ui.part(sx, 0, 0.085, 0.085, "#ff3b30", 0.012, 0.006, "#ff3b30"); else handRound(ui, sx, 0, press ? 0.13 : 0.165, video ? "#ff3b30" : white, 0.012);
  });
  handIf(V, "modes", [video, selfie, on, isJP(pid)].join(), function (ui) {
    if (on) return;
    var M = [[T("VIDEO", "ビデオ"), video && !selfie], [T("PHOTO", "写真"), !video && !selfie], [T("SELFIE", "自撮り"), selfie]];
    for (i = 0; i < 3; i++) ui.line(sx, h - 0.03 - i * 0.105, M[i][1] ? 0.074 : 0.06, M[i][0], M[i][1] ? yellow : white);
  });
  handIf(V, "thumb", (last ? last.id : "") + pop + on, function (ui) {
    if (on) return;
    var s = pop ? 0.27 : 0.21, y = -h + 0.1;
    ui.part(sx, y, s + 0.014, s * 2 / 3 + 0.014, white, 0, 0.006, pop ? white : "#c8ccd4");
    if (last) drawPhoto(ui, last, sx, y, s, { max: 16, dz: 0.008 }); else ui.part(sx, y, s, s * 2 / 3, "#1c1e24", 0.008, 0.006, "#1c1e24");
  });
  handIf(V, "zoom", [V.zoom, selfie].join(), function (ui) {
    if (selfie) return;
    var y = -h + 0.08, n = CAM_ZOOMS.length;
    handSoft(V, ui.part(0, y, n * 0.19 + 0.01, 0.11, "#101216", 0, 0.004, "#101216"), 0.68);
    for (i = 0; i < n; i++) { var me = CAM_ZOOMS[i] === V.zoom; ui.line((i - (n - 1) / 2) * 0.19, y, me ? 0.074 : 0.058, me ? camZoomText(V.zoom) : String(CAM_ZOOMS[i]), me ? yellow : white); }
  });
  var L = [[h - 0.02, phoneClock(pid), 0.07, white]], left = camLeftNow(pid), info = function (y, name, value, color) { L.push([y, name, 0.046, soft], [y - 0.068, value, 0.062, color]); };
  info(h - 0.16, T("FLASH", "フラッシュ"), set.flash ? "ON" : "OFF", set.flash ? yellow : white); info(h - 0.36, T("TIMER", "タイマー"), set.timer ? set.timer + T("s", "秒") : "OFF", set.timer ? yellow : white);
  info(-h + 0.45, T("FILTER", "フィルター"), camWord(pid, set.filter), set.filter !== "NORMAL" ? yellow : white); info(-h + 0.25, T("LEFT", "のこり"), left + "/" + camMaxNow(pid), left ? white : "#ff6060");
  handIf(V, "info", L.map(function (q) { return q[1]; }).join("|"), function (ui) { for (i = 0; i < L.length; i++) ui.line(lx, L[i][0], Math.min(L[i][2], 0.225 / snsEm(L[i][1])), L[i][1], L[i][3]); });
  handIf(V, "rec", R ? on ? recPart(R) + "," + blink : "save" : "", function (ui) {
    if (!R) return;
    var s = on ? "00:" + two(recPart(R)) : T("SAVING", "保存中");
    ui.part(0, h - 0.07, 0.42, 0.11, on ? "#e0201c" : "#2c2e34", 0, 0.006, on ? "#e0201c" : "#2c2e34");
    if (on && !blink) handRound(ui, -0.15, h - 0.07, 0.046, white, 0.006);
    ui.line(on ? 0.035 : 0, h - 0.07, 0.08, s, white);
  });
  handIf(V, "count", V.count ? V.count.n : "", function (ui) { if (V.count) ui.line(0, 0.02, 0.42, String(V.count.n), white); });
  if (V.say && now >= V.say.until) V.say = null;
  var say = V.say && !R ? V.say : null, help = now < V.helpEnd && !R && !V.count && !say;
  handIf(V, "say", say ? say.text : help ? "help" + video + selfie : "", function (ui) {
    var plate = function (y, wd, ht) { handSoft(V, ui.part(0, y, wd, ht, "#101216", 0, 0.004, "#101216"), 0.75); };      // dark behind the words: readable in front of the sky
    if (say) { var z = Math.min(0.07, w * 1.8 / snsEm(say.text)); plate(h - 0.075, z * snsEm(say.text) + 0.08, 0.115); ui.line(0, h - 0.075, z, say.text, say.color); return; }
    if (!help) return;
    var h1 = T("Left click: " + (video ? "RECORD" : "PHOTO") + "   Right click: " + (selfie ? "BACK" : "ZOOM"), "左クリック: " + (video ? "録画" : "撮影") + "   右クリック: " + (selfie ? "自撮りをやめる" : "ズーム")), z1 = Math.min(0.064, w * 1.8 / snsEm(h1));
    plate(-h + 0.245, z1 * snsEm(h1) + 0.08, 0.2);
    ui.line(0, -h + 0.29, z1, h1, white); ui.line(0, -h + 0.2, 0.062, T("Crouch: MENU", "しゃがむ: メニュー"), white);
  });
  camHandButtons(V, on || !!R);
}
function camHandButtons(V, busy) {
  var pid = V.pid, B = [], video = camVideoOn(pid), add = function (id, icon, key, en, jp) { B.push({ id: CAM_KEY + id, icon: icon, keycode: "Key" + key, description: tl(pid, en, jp) }); }, k;
  if (!busy) {
    add("kind", video ? "camera-alt" : "video", "J", video ? "PHOTO" : "VIDEO", video ? "写真にする" : "ビデオにする"); add("selfie", "arrows-rotate", "K", V.mode === "SELFIE" ? "BACK CAMERA" : "SELFIE", V.mode === "SELFIE" ? "外側カメラ" : "自撮り");
    add("filter", "palette", "L", "FILTER", "フィルター"); add("flash", "bolt", "U", "FLASH", "フラッシュ"); add("timer", "stopwatch", "O", "TIMER", "タイマー"); add("album", "image", "P", "ALBUM", "アルバム"); add("close", "xmark", "H", "CLOSE", "閉じる");
  }
  k = JSON.stringify(B);
  if (V.btns === k) return;
  V.btns = k;
  pOpt(pid, "customButtons", B.length ? B : null);
}
function camHandPress(pid, b, now) {
  var V = CAM_VIEW[pid], set = camSet(pid);
  if (!V || !V.ph || CAM_REC[pid] || now - (V.key2 || 0) < 150) return;
  V.key2 = now; V.count = null;
  if (b === "close") { camViewClose(pid); return; }
  if (b === "album") { openPhone(pid, appOwned(pid, "gallery") ? "gallery" : "home"); return; }
  camSound(pid, PHONE_CONFIG.CAM_SOUND_FOCUS, 0.3);
  if (b === "kind") { PD(pid).camVideo = !camVideoOn(pid); camViewTouch(pid); }
  else if (b === "selfie") camViewSelfie(V, V.mode !== "SELFIE");
  else if (b === "filter") set.filter = camNext(CAM_FILTERS, set.filter);
  else if (b === "flash") set.flash = !set.flash;
  else if (b === "timer") set.timer = camNext(CAM_TIMERS, set.timer);
  camSetSave(pid);
  camHandTick(V, now);
}

// ---- Every tick: the phone stays in front of the eyes, the focus looks for something ----
function camHandTick(V, now) {
  var ph = V.ph, L, p, v, eye, fr, a;
  if (!ph) return;
  L = handLook(V);
  if (!L) return;
  camHandFit(V, L, false);
  eye = L.eye;
  if (V.mode !== "SELFIE") {                                          // meshes arrive later than the player walks: a little ahead
    p = V.at0; v = p && now > p.t && now - p.t < 200 && camFar(eye, p.p) < 1.5 ? PHONE_CONFIG.CAM_HAND_LEAD_MS / (now - p.t) : 0;
    V.at0 = { t: now, p: eye.slice() };
    if (v) eye = [eye[0] + (eye[0] - p.p[0]) * v, eye[1] + (eye[1] - p.p[1]) * v * 0.5, eye[2] + (eye[2] - p.p[2]) * v];
  }
  handSet(ph, eye, L.dir);
  fr = V.sent || [0, 0, 0, 0, 0];                                    // where the meshes are now
  a = Math.abs(Math.sin((fr[3] - ph.yaw) / 2)) + Math.abs(fr[4] - ph.tilt);
  if (!V.sent || a > 0.0015 || Math.abs(fr[0] - ph.frame.ox) + Math.abs(fr[1] - ph.frame.oy) + Math.abs(fr[2] - ph.frame.oz) > 0.002 / ph.lens) { V.sent = [ph.frame.ox, ph.frame.oy, ph.frame.oz, ph.yaw, ph.tilt]; pReposition(ph); }
  if (camAngle(L.dir, V.dir0 || [0, 0, 0]) > 0.8) { V.dir0 = L.dir.slice(); V.rest = now; V.locked = 0; }
  camHandFocus(V, now);
  camHandDraw(V, now);
  refreshPhoneVisibility(ph, PHONE_CONFIG.VIS_REFRESH_PER_TICK);
}
// The yellow square: on the face nearest to the middle, else in the middle for a moment after the view rests
function camHandFocus(V, now) {
  var h = handHalf(), w = h * 1.5, S, i, best = null, job, s;
  if (V.mode !== "SELFIE" && now - (V.scan || 0) >= 200) {
    V.scan = now; S = camViewSees(V, 32);
    for (i = 0; S && i < S.ents.length; i++) {
      var e = S.ents[i], c = camPos(e.id), q;
      if (e.self || !c) continue;
      c = [c[0], c[1] + e.tall * 0.86, c[2]]; q = S.v.locate(c);
      if (!q || Math.abs(q[0]) > 0.46 || Math.abs(q[1]) > 0.44) continue;
      if (!best || Math.abs(q[0]) + Math.abs(q[1]) < best.n) best = { n: Math.abs(q[0]) + Math.abs(q[1]), c: c, id: e.id, name: e.name, x: q[0] * w * 2, y: q[1] * h * 2, s: Math.max(0.09, Math.min(0.5, 0.75 * q[2] * w * 2)), d: camFar(S.v.o, c), o: S.v.o };
    }
    if (best) { job = { cache: {}, ox: Math.floor(best.o[0]), oy: Math.floor(best.o[1]), oz: Math.floor(best.o[2]), reads: 0 }; if (camRay(job, best.o, camDir(best.o, best.c), Math.max(0.1, best.d - 0.4)).block) best = null; }
    V.face2 = best;
  } else if (V.mode === "SELFIE") V.face2 = null;
  best = V.count ? null : V.face2;                                   // the big number is in front
  handIf(V, "face", best ? [best.id, Math.round(best.x * 60), Math.round(best.y * 60), Math.round(best.s * 25)].join() : "", function (ui) { if (best) ui.line(best.x, best.y - best.s / 2 - 0.045, 0.054, best.name, "#ffd60a"); });
  if (best) { handSquare(V, best.s, best.x, best.y); return; }
  if (!V.locked && now - V.rest > 250) V.locked = now;
  s = !V.locked || V.count || now - V.locked > 1300 ? 0 : now - V.locked < 60 ? 0.36 : now - V.locked < 120 ? 0.3 : 0.25;
  handSquare(V, s, 0, 0, true);
}
// Four yellow corners and the line with the sun (brightness). Made once and only moved: a new mesh stands crooked in the game for a moment
function handSquareNew(V) {
  handPart(V, "focus", function (ui) {
    var c = "#ffd60a", i, t = 0.006, l = 0.055, L = V.sq = [];
    for (i = 0; i < 8; i++) L.push(ui.part(0, 0, i < 4 ? l : t, i < 4 ? t : l, c, 0.004, 0.003, c));
    L.push(ui.part(0, 0, 0.004, 0.25, c, 0.004, 0.003, c), ui.part(0, 0, 0.03, 0.014, c, 0.006, 0.006, c), ui.part(0, 0, 0.014, 0.03, c, 0.006, 0.006, c));
  });
  V.sqKey = ""; V.sqOn = null; handSquare(V, 0, 0, 0);
}
function handSquare(V, s, x, y, sun) {                               // s = 0: away
  var k = s ? [s.toFixed(2), x.toFixed(2), y.toFixed(2), !!sun].join() : "off", i, m, on, a = s / 2, b = a - 0.0275, u, v, S = V.ph.S;
  if (V.sqKey === k) return;
  V.sqKey = k;
  for (i = 0; i < V.sq.length; i++) {
    m = PMESH[V.sq[i]]; on = !!s && (i < 8 || !!sun);
    if (!m) continue;
    u = i & 1 ? 1 : -1; v = i & 2 ? 1 : -1;
    if (on) pMove(V.ph, m.id, i < 8 ? x + u * (i < 4 ? b : a) : x + a + 0.03, i < 8 ? y + v * (i < 4 ? a : b) : y, m.lz / S);
    if (m.hid !== !on) { m.hid = !on; bannerSee(V.pid, m.id, on); }
  }
}
