// ============================================================================
// 03_real_phone.js  -  SNS as on a real phone: the REAL picture inside the screen of the phone
// ----------------------------------------------------------------------------
// This is how SNS opens (each player: /sns_real on | off). The camera of the game stands where the photo was taken
// (03_camera_real.js) and a big phone made of boxes stands in front of it, with a hole exactly as big as the photo: what is
// in the hole is the world itself. Name, LIKE, REPLY, views and the text are real text around it.
//   photo      the real picture              video  its first real frame, O plays it in full screen
//   text only  the text on a colored card    far away / old photo: the photo made of boxes, on the same phone
// Buttons of the game (03_real_ui.js): J / K = previous / next post, L = LIKE, U = REPLY, O = bigger / play, P = + POST, H = close.
// A click = back to the SNS app on the phone in the hand (tabs, delete). Damage, crouching and walking end it as every real picture.
// V.ph is a small phone object like the one of 03_camera_hand.js. Lengths: 1 = 1 / 0.66 of the width of the photo.
//   snsFeedReal(playerId, post, { tab, order })   true = it opened
// ============================================================================
var SHELL_W = 0.66, SHELL_H = 0.44, SHELL_X = 0.355, SHELL_TOP = 0.478, SHELL_END = -0.86;      // the hole; half the width, upper and lower end of the glass (the lower end is outside the view)
var SHELL_BG = "#07080b", SHELL_DIM = "#b9c2cf", SHELL_CARDS = ["#3b2a86", "#a32a5e", "#11647a", "#8a3d12", "#1f6a3b", "#274a9c"];
var SHELL_HEART = [[-0.25, 0.22, 0.42, 0.36], [0.25, 0.22, 0.42, 0.36], [0, 0.02, 0.92, 0.3], [0, -0.2, 0.56, 0.24], [0, -0.38, 0.22, 0.2]];

function snsRealFirst(pid) {                                 // SNS opens with the real pictures
  var d = PD(pid);
  if (d.snsReal === undefined) d.snsReal = dbGetP(pid, PHONE_CONFIG.DB_SNS_REAL) || null;
  return (d.snsReal ? d.snsReal === "on" : PHONE_CONFIG.SNS_REAL_FEED) && shellCan(pid);
}
function snsRealFirstSet(pid, on) { PD(pid).snsReal = on ? "on" : "off"; dbSetP(pid, PHONE_CONFIG.DB_SNS_REAL, on ? "on" : "off"); }
function shellCan(pid) { return camRealOn(pid) && phoneTurn(pid) !== "90" && !PHONE_TURN_REFUSED && PHONE_CONFIG.TOTAL_MESH_LIMIT - PMESH_COUNT + (PHONES[pid] ? phoneBoxes(PHONES[pid]) : 0) >= 80; }

// What the camera needs for a post: { shot: like a photo, kind: "photo" / "video" / "" = nothing real to see }
function shellShot(pid, p) {
  var x = realMedia(p), M, c, who = [], i, r, info, at;
  if (x && !realWhyNot(pid, x)) {
    if (!snsIsVideo(x)) return { kind: "photo", shot: x };
    M = vidTrack(x); c = M.cam[0];
    for (i = 0; i < M.who.length; i++) { r = M.who[i].rows[0]; if (r[4] > 0) who.push({ p: r.slice(0, 3), h: r[3], c: M.who[i].w.c, m: M.who[i].w.m, i: M.who[i].w.i }); }
    return { kind: "video", shot: { id: x.id, filter: x.filter, mode: x.mode, real: { o: c.slice(0, 3), d: movieDir(c), f: c[5], who: who } } };
  }
  at = camPos(pid); info = camSee(pid);
  if (!at) return null;
  return { kind: "", shot: { id: "sns" + p.id, filter: "NORMAL", mode: "TEXT", real: { o: (info && info.camPos || [at[0], at[1] + PHONE_CONFIG.EYE_HEIGHT, at[2]]).slice(), d: camDir([0, 0, 0], info && info.dir || [0, 0, 1]), f: 58, who: [] } } };
}
function shellFov(f) { return Math.min(120, Math.atan(Math.tan(f * Math.PI / 360) / PHONE_CONFIG.SNS_REAL_FILL) * 360 / Math.PI); }
function snsFeedReal(pid, p, o) {
  if (!p || !shellCan(pid)) return false;
  o = o || {};
  var tab = o.tab || "new";
  PD(pid).snsKeep = { view: "feed", tab: tab, idx: 0, cur: p.id, live: true };
  return shellGo(pid, p, "sns", { id: p.id, tab: tab, order: o.order || snsList(tab).map(function (r) { return r.id; }), counted: false });
}
function shellGo(pid, p, back, s) {
  var q = shellShot(pid, p);
  return !!q && openRealPhoto(pid, q.shot, { back: back, hud: true, shot: true, free: true, live: !q.kind, shell: q.kind || "text", fov: shellFov(q.shot.real.f), ms: PHONE_CONFIG.SNS_REAL_MS, sns: s });
}
// The album opens the same way: photos and videos, newest first. Each one looks like a post for the functions here (s.gal = true)
function shellPost(pid, s) { return s.gal ? galPost(pid, s.id) : snsGet(s.id); }
function galAll(pid) { return photosOf(pid).concat(vidsOf(pid)).sort(function (a, b) { return b.time - a.time; }); }
function galPost(pid, id) {
  var L = galAll(pid), i;
  for (i = 0; i < L.length; i++) if (L[i].id === id) return { id: id, photo: isVideo(L[i]) ? null : L[i], video: isVideo(L[i]) ? L[i] : null, vok: true };
  return null;
}
function galFeed(pid, id) {                                  // true = it opened
  var L = galAll(pid), p = galPost(pid, id) || L[0] && galPost(pid, L[0].id);
  return !!p && snsRealFirst(pid) && shellGo(pid, p, "gallery", { id: p.id, gal: true, order: L.map(function (x) { return x.id; }), counted: true });
}
// One post further. A post without a real picture needs no other camera: only the screen changes
function shellMove(V, dir) {
  var s = V.opt.sns, L = s.order, i = L.indexOf(s.id) + dir, p, x;
  while (i >= 0 && i < L.length && !(s.gal ? galPost(V.pid, L[i]) : snsGet(L[i]))) i += dir;   // deleted meanwhile
  if (i < 0 || i >= L.length) { realNote(V, dir > 0 ? tl(V.pid, "This is the last one", "これが最後です") : tl(V.pid, "This is the first one", "これが最初です")); return; }
  p = s.gal ? galPost(V.pid, L[i]) : snsGet(L[i]); x = realMedia(p);
  if (x && !realWhyNot(V.pid, x)) { if (s.gal) galFeed(V.pid, p.id); else snsFeedReal(V.pid, p, s); return; }
  s.id = p.id; s.counted = false; V.cut = Date.now(); V.heart = 0; V.note = null;
  if (!s.gal) PD(V.pid).snsKeep = { view: "feed", tab: s.tab, idx: 0, cur: p.id, live: true };
}

// ---- The phone in front of the camera ----------------------------------------------------------------
function shellBlocked(ph, eye, dir, D, k) {                  // something solid where it would be
  handSet(ph, eye, dir);
  var S = D * k, l, n, q, u = ph.vec, f, fr = ph.frame;
  l = Math.sqrt(u[0] * u[0] + u[1] * u[1] + u[2] * u[2]) || 1;
  for (n = 0; n < 18; n++) {
    f = n < 9 ? 1 : 0.55;
    q = phoneToWorld({ ox: eye[0] + u[0] / l * D * f, oy: eye[1] + u[1] / l * D * f, oz: eye[2] + u[2] / l * D * f, Fx: fr.Fx, Fz: fr.Fz, Rx: fr.Rx, Rz: fr.Rz, up: fr.up }, (n % 3 - 1) * 0.38 * S * f, [-0.55, 0, 0.5][Math.floor(n / 3) % 3] * S * f, 0);
    var b = blockAt(Math.floor(q[0]), Math.floor(q[1]), Math.floor(q[2]));
    if (b && !/^air$|water|tall grass|flower|carpet/i.test(b)) return true;
  }
  return false;
}
function shellDist(V, ph, eye, dir, k) {                     // as far away as there is room (sharper words), but in front of everybody in the picture
  if (textTop(V.pid)) return PHONE_CONFIG.TEXT_TOP;
  var L = [1.3, 0.9, 0.6, 0.42], near = 99, who = V.photo.real.who || [], i;
  for (i = 0; i < who.length; i++) if (who[i].p) near = Math.min(near, camFar(eye, [who[i].p[0], who[i].p[1] + 1, who[i].p[2]]) - 0.7);
  if (V.live && !sharpFree(V.pid, eye, 2)) near = 0.6;
  for (i = 0; i < L.length; i++) if (L[i] <= near && !shellBlocked(ph, eye, dir, L[i], k)) return L[i];
  return 0.3;
}
function shellOpen(V) {
  var pid = V.pid, r = V.photo.real, k = 2 * Math.tan(r.f * Math.PI / 360) / SHELL_H, D;      // k: size of the phone per block of distance, so that the hole is the photo
  V.ph = { pid: pid, frame: phoneFrame(0, 0, 0, 0, -1), free: phoneTurn(pid) === "360b" ? -1 : 1, yaw: 0, tilt: 0, vec: [0, 0, 1], S: 1, D: 1, lens: 1, big: 1, near: false, fit: 1, lean: camLean(pid), hideDist: 400, app: "snsreal", appState: {}, zones: [],
    nLabels: 0, nBlocks: 0, nTiles: 0, names: {}, words: [], tiles: [], labelReq: [], signRects: [], max: PHONE_CONFIG.MAX_MESHES, chrome: [], content: [], lit: null, timers: [], hud: [], screenText: [] };
  V.g = {}; V.key = {}; V.heart = 0;
  phoneMakeRoom(pid);
  D = shellDist(V, V.ph, r.o, r.d, k);
  V.ph.D = D; V.ph.S = D * k;
  handSet(V.ph, r.o, r.d);
  shellBody(V);
  shellDraw(V, Date.now());
}
function shellIds(V) { return V && V.ph ? V.ph.chrome.concat(V.ph.content) : []; }
function shellEnd(V) { if (!V.ph) return; clearContent(V.ph); pDeleteList(V.ph.chrome); V.ph = null; }
function shellBody(V) {
  var ph = V.ph, fr = frameDef(PD(V.pid).frame), rimC = pMix(fr.metal, "#c4cad4", 0.55), hw = SHELL_W / 2, hh = SHELL_H / 2, i, e, side = SHELL_X - hw, rim = 0.014, back = "#222836";
  var box = function (x, y, z, w, h, d, c) { var id = privateBox(ph, x, y, z, w, h, d, c, null, null, c); if (id !== null) ph.chrome.push(id); };
  if (PHONE_CONFIG.SNS_REAL_DARK) {                          // the room around the phone is dark: only the picture in it counts
    for (i = -1; i <= 1; i += 2) { box(i * (SHELL_X + rim + 2), -0.1, -0.02, 4, 2.2, 0.02, back); box(i * (SHELL_X + rim - 0.035), SHELL_TOP - 0.02, -0.02, 0.07, 0.09, 0.02, back); }      // the small ones: behind the round corners
    box(0, SHELL_TOP + rim + 0.3, -0.02, (SHELL_X + rim) * 2, 0.6, 0.02, back);
  }
  // thin boxes: the walls of the hole would cover the edge of the picture
  for (e = 1; e >= 0; e--) {                                 // above the picture: metal, then glass, with round corners in three steps
    var x = (SHELL_X + e * rim) * 2, t = SHELL_TOP + e * rim, z = e ? 0.046 : 0.048, c = e ? rimC : SHELL_BG, y0 = hh;
    box(0, (y0 + t - 0.05) / 2, z, x, t - 0.05 - y0, 0.006, c); box(0, t - 0.034, z, x - 0.036, 0.0322, 0.006, c); box(0, t - 0.009, z, x - 0.1, 0.0182, 0.006, c);
  }
  for (i = -1; i <= 1; i += 2) {
    box(i * (SHELL_X + rim / 2), (hh + SHELL_END) / 2, 0.046, rim, hh - SHELL_END, 0.006, rimC);
    box(i * (hw + side / 2), 0, 0.048, side, SHELL_H + 0.004, 0.006, SHELL_BG);                                          // glass beside the picture
  }
  box(0, (SHELL_END - hh) / 2, 0.048, SHELL_X * 2, -hh - SHELL_END, 0.006, SHELL_BG);                                        // glass below
  box(SHELL_X + rim + 0.006, 0.12, 0.044, 0.012, 0.13, 0.006, rimC); box(-SHELL_X - rim - 0.006, 0.1, 0.044, 0.012, 0.2, 0.006, rimC);      // side buttons
  box(0, 0.436, Z_UI, 0.15, 0.036, 0.008, "#000000"); box(0.046, 0.436, Z_UI + 0.006, 0.016, 0.016, 0.004, "#203a70");      // camera
  for (i = 0; i < 3; i++) box(0.178 + i * 0.016, 0.428 + i * 0.004, Z_UI, 0.01, 0.01 + i * 0.008, 0.008, "#f0f0f4");
  box(0.27, 0.436, Z_UI, 0.062, 0.03, 0.006, "#e8e8ec"); box(0.27, 0.436, Z_UI + 0.004, 0.052, 0.02, 0.006, "#40e070");
}
function pMix(a, b, k) { var x = camRgb(a), y = camRgb(b); return camHex([0, 1, 2].map(function (i) { return Math.round(x[i] + (y[i] - x[i]) * k); })); }
function shellHeart(ui, x, y, s, color, dz) { for (var i = 0; i < SHELL_HEART.length; i++) { var q = SHELL_HEART[i]; ui.part(x + q[0] * s, y + q[1] * s, q[2] * s, q[3] * s, color, dz || 0, 0.004, color); } }
function shellPlate(V, ui, y, s, size, color) {              // words on the picture, with something dark behind
  var em = snsEm(s); size = Math.min(size, (SHELL_W - 0.08) / em);
  handSoft(V, ui.part(0, y, em * size + 0.05, size * 1.7, "#101216", 0.004, 0.004, "#101216"), 0.8);
  ui.line(0, y, size, s, color || "#ffffff", "center", em);
}
// What is on it. Called with every tick, makes only the parts again that changed
function shellDraw(V, now) {
  var pid = V.pid, s = V.opt.sns, p = shellPost(pid, s), T = function (en, jp) { return tl(pid, en, jp); }, x = realMedia(p), why = x ? realWhyNot(pid, x) : null, kind, L, liked, n = s.order.indexOf(s.id) + 1, X0 = -SHELL_W / 2 + 0.012, X1 = SHELL_W / 2 - 0.012, i;
  if (!V.ph || !p) return;
  kind = !x ? "text" : why || V.photo.id !== x.id ? "far" : snsIsVideo(x) ? "video" : "photo"; V.kind = kind;
  liked = s.gal ? !!x.fav : p.likes.indexOf(snsWho(pid)) >= 0;
  handIf(V, "time", phoneClock(pid), function (ui) { ui.line(X0 + 0.02, 0.436, 0.036, phoneClock(pid), "#ffffff", "left"); });
  handIf(V, "head", [s.tab, n, s.order.length].join(), function (ui) {
    ui.line(X0, 0.367, 0.054, s.gal ? T("ALBUM", "アルバム") : "SNS", "#ffffff", "left");
    ui.line(X1, 0.367, 0.036, (s.gal ? "" : s.tab === "hot" ? T("HOT", "人気") : s.tab === "views" ? T("VIEWS", "閲覧") : T("NEW", "新着")) + "  " + n + " / " + s.order.length, SHELL_DIM, "right");
    ui.part(0, 0.329, SHELL_X * 2 - 0.02, 0.002, "#2a2f38", 0, 0.003, "#2a2f38");
  });
  if (s.gal) galWords(V, x, liked, X0, X1, T);
  else handIf(V, "name", String(p.id), function (ui) {
    var x = X0 + 0.04, y = 0.274, nm = snsCut(p.name, 9.5);
    ui.part(x, y, 0.08, 0.058, "#e0357c", 0, 0.004, "#e0357c"); ui.part(x, y, 0.058, 0.08, "#e0357c", 0, 0.004, "#e0357c");      // ring
    ui.part(x, y, 0.06, 0.06, authorColor(p.name), 0.006, 0.004, authorColor(p.name));
    ui.part(x, y + 0.01, 0.022, 0.022, "#f4f6fa", 0.012, 0.004, "#f4f6fa"); ui.part(x, y - 0.017, 0.04, 0.018, "#f4f6fa", 0.012, 0.004, "#f4f6fa");
    ui.line(x + 0.054, y, Math.min(0.044, 0.33 / snsEm(nm)), nm, "#ffffff", "left"); ui.line(X1, y, 0.034, snsDate(p.time, pid), SHELL_DIM, "right");
  });
  handIf(V, "body", p.id + kind, function (ui) {             // on the picture, or in place of it
    var c, z;
    if (kind === "photo") return;
    if (kind === "video") {
      handSoft(V, ui.part(0, 0, 0.16, 0.12, "#101216", 0, 0.004, "#101216"), 0.7);
      for (i = 0; i < 5; i++) ui.part(-0.022 + i * 0.012, 0, 0.0125, 0.07 - i * 0.014, "#ffffff", 0.006, 0.004, "#ffffff");      // triangle
      shellPlate(V, ui, -0.17, T("Press O: PLAY", "O で再生"), 0.042); return;
    }
    if (kind === "far") {
      c = snsStill(x); if (c.mode === "ART") ui.part(0, 0, SHELL_W, SHELL_H, "#101216", -0.007, 0.004, "#101216");      // a square picture of BloxPaint
      drawPhoto(ui, c, 0, 0, Math.min(SHELL_W, SHELL_H * c.w / c.h), { max: Math.max(12, Math.min(44, phoneRoomFor(V.ph, 14) - 12)), dz: -0.004 });
      var o = snsIsVideo(x) ? (vidTrack(x) || { cam: [null] }).cam[0] : camRealOk(x.real) ? x.real.o : null, me = camPos(pid);
      if (o && me) shellPlate(V, ui, -0.18, T("Real picture: " + Math.round(camFar(me, o)) + "m away", "本物は " + Math.round(camFar(me, o)) + "m 先で見られます"), 0.036, "#ffe070"); return;
    }
    c = SHELL_CARDS[p.id % SHELL_CARDS.length];
    ui.part(0, 0.11, SHELL_W, 0.22, c, -0.004, 0.006, c); ui.part(0, -0.11, SHELL_W, 0.2204, pShade(c, 0.78), -0.004, 0.006, pShade(c, 0.78));
    L = snsWrap(snsTextOf(p, T), 9.5, 19); if (L.length > 5) L = snsFit(snsTextOf(p, T), 9); z = 0.075;      // few words: big letters
    for (i = 0; i < L.length; i++) z = Math.min(z, (SHELL_W - 0.05) / Math.max(1, snsEm(L[i])));
    z = Math.min(z, 0.4 / (L.length * 1.32));
    for (i = 0; i < L.length; i++) ui.line(0, ((L.length - 1) / 2 - i) * z * 1.32, z, L[i], "#ffffff");
  });
  if (!s.gal) handIf(V, "acts", [p.id, liked, snsLikes(p), p.replies.length, p.impressions, isJP(pid)].join(), function (ui) {
    var y = -0.262, c = liked ? "#ff3b5c" : "#ffffff", a, s1 = T("LIKE ", "いいね ") + snsLikes(p), s2 = T("REPLY ", "返信 ") + p.replies.length, s3 = T("VIEWS ", "閲覧 ") + p.impressions, e1 = snsEm(s1), e2 = snsEm(s2), e3 = snsEm(s3), z = Math.min(0.039, 0.49 / (e1 + e2 + e3)), gap = (SHELL_W - 0.024 - 0.11 - (e1 + e2 + e3) * z) / 2;
    shellHeart(ui, X0 + 0.024, y, 0.046, c);
    ui.line(X0 + 0.054, y, z, s1, c, "left", e1);
    a = X0 + 0.054 + e1 * z + gap + 0.022; ui.part(a, y + 0.004, 0.044, 0.03, "#ffffff", 0, 0.004, "#ffffff"); ui.part(a - 0.01, y - 0.015, 0.012, 0.012, "#ffffff", 0, 0.004, "#ffffff");
    ui.line(a + 0.032, y, z, s2, "#ffffff", "left", e2);
    ui.line(X1, y, z, s3, SHELL_DIM, "right", e3);
  });
  if (!s.gal) handIf(V, "text", p.id + kind + isJP(pid), function (ui) {
    var tg = snsTags(p, pid).replace(snsDate(p.time, pid), "").trim(), y = -0.322, W = kind === "text" ? [] : snsFit(p.text, 2);
    for (i = 0; i < W.length; i++) if (W[i]) { ui.line(X0, y, Math.min(0.041, (SHELL_W - 0.024) / snsEm(W[i])), W[i], "#ffffff", "left"); y -= 0.05; }
    if (tg) ui.line(X0, y, Math.min(0.036, (SHELL_W - 0.024) / snsEm(tg)), tg, "#7db8ff", "left"); else y += 0.05;
    if (y > -0.4) ui.line(0, -0.446, 0.034, T("K: next   J: back   Click: menu", "K 次へ / J 前へ / クリック メニュー"), SHELL_DIM);
  });
  handIf(V, "heart", now < V.heart ? now < V.heart - 550 ? 0.13 : 0.2 : 0, function (ui) { if (now < V.heart) shellHeart(ui, 0, 0, now < V.heart - 550 ? 0.13 : 0.2, "#ff3b5c", 0.02); });
  handIf(V, "note", V.note && now < V.note.until ? V.note.text : "", function (ui) { if (V.note && now < V.note.until) shellPlate(V, ui, 0.17, V.note.text, 0.042, "#ffe070"); });
  refreshPhoneVisibility(V.ph, PHONE_CONFIG.VIS_REFRESH_PER_TICK);
}
// Album: day, zoom and color, place, people
function galWords(V, x, fav, X0, X1, T) {
  handIf(V, "gal", [x.id, fav, isJP(V.pid)].join(), function (ui) {
    var w = photoWho(V.pid, x), at = "X " + x.pos[0] + "  Y " + x.pos[1] + "  Z " + x.pos[2];
    ui.line(X0, 0.274, 0.044, phoneDate(x.time, V.pid), "#ffffff", "left");
    ui.line(X1, 0.274, 0.036, isVideo(x) ? T("VIDEO", "動画") : camZoomText(x.zoom) + "  " + camWord(V.pid, x.filter), SHELL_DIM, "right");
    shellHeart(ui, X0 + 0.024, -0.262, 0.046, fav ? "#ff3b5c" : "#6a7280"); ui.line(X0 + 0.07, -0.262, 0.038, at, "#ffffff", "left");
    if (w) { w = snsCut(T("With: ", "写っている人: ") + w, 17); ui.line(X0, -0.325, 0.036, w, "#7db8ff", "left"); }
    ui.line(0, -0.446, 0.034, T("K: next   J: back   Click: menu", "K 次へ / J 前へ / クリック メニュー"), SHELL_DIM);
  });
}
function shellButtons(V) {
  var pid = V.pid, gal = V.opt.sns.gal, p = shellPost(pid, V.opt.sns), L = [], add = function (id, icon, key, en, jp) { L.push({ id: REAL_BTN + id, icon: icon, keycode: "Key" + key, description: tl(pid, en, jp) }); };
  add("next", "caret-down", "K", "NEXT", gal ? "次の写真" : "次の投稿"); add("prev", "caret-up", "J", "BACK", gal ? "前の写真" : "前の投稿");
  if (gal) { if (p && p.photo) add("like", "heart", "L", "FAVORITE", "お気に入り"); add("reply", "camera-alt", "U", "CAMERA", "カメラ"); }
  else if (p && p.likes.indexOf(snsWho(pid)) >= 0) add("like", "heart", "L", "UNLIKE", "いいねを取り消す"); else add("like", "heart", "L", "LIKE", "いいね");
  if (!gal) add("reply", "comment-dots", "U", "REPLY", "返信");
  if (V.kind === "video") add("big", "play", "O", "PLAY", "再生"); else if (V.kind === "photo") add("big", "expand", "O", "BIGGER", "大きく見る");
  add("new", "plus", "P", "+ POST", gal ? "SNSに投稿する" : "投稿する"); add("exit", "xmark", "H", "CLOSE", "閉じる");
  return L;
}
function shellPress(V, b, now) {
  var pid = V.pid, s = V.opt.sns, p = shellPost(pid, s), d = PD(pid), x = realMedia(p);
  if (!p) return;
  if (b === "next" || b === "prev") { camSound(pid, PHONE_CONFIG.SOUND_CLICK, 0.35); shellMove(V, b === "next" ? 1 : -1); }
  else if (s.gal && b !== "exit") {
    if (b === "like") { if (p.photo) { x.fav = !x.fav; photosSave(pid, x); } }
    else if (b === "big") { if (p.video) openRealVideo(pid, x, { back: "video", gal: s.id }); else openRealPhoto(pid, x, { back: "gallery", gal: s.id }); }
    else if (b === "new") { d.snsKeep = null; d.snsDraft = x; V.opt.back = "sns"; camRealClose(pid); }
    else if (b === "reply") { V.opt.back = "camera"; camRealClose(pid); }
  }
  else if (b === "like") { if (snsLike(pid, p)) V.heart = now + 700; }
  else if (b === "big") { if (V.kind === "video" || V.kind === "photo") snsRealOpen(pid, p, { tab: s.tab, order: s.order, feed: true }); }
  else if (b === "reply") { d.snsKeep = { view: "thread", tab: s.tab, idx: 0, cur: p.id, post: p.id, rep: 0, real: true }; camRealClose(pid); }
  else if (b === "new") { d.snsKeep = { view: "compose", tab: s.tab, idx: 0, cur: p.id, real: true }; camRealClose(pid); }
  else if (b === "exit") { V.opt.back = null; d.snsKeep = null; camRealClose(pid); }
}
