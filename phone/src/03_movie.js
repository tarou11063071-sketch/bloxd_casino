// ============================================================================
// 03_movie.js  -  REAL VIDEO: the game itself plays a recorded video, full screen and smooth
// ----------------------------------------------------------------------------
// While a video is recorded (03_video.js), the way of the camera and of everybody in the picture is written down ten
// times a second: the "track". To watch it, the client option gameCamera flies along the same way (mode "path": the
// player's own device draws it, with every frame it can) and Person meshes with the same skins walk the same way.
// So it looks like the game looked at that moment: real blocks, light, water and sky, and nothing jumps.
//   video.real = { ms, n, cam: text, who: [{ c: skin | m: mob, i: item in the hand, j: [[sample, item]], t: text }] }
//   text = rows of whole numbers, every one as the difference to the row before (trkPack), about 2 KB for 8 seconds
// It opens and ends like a real photo (03_camera_real.js does that part: fade, who is hidden, everything back).
//   left click, crouch, walking = back      right click = pause / go on      the end = from the start again
// Limits: blocks look like now, and it works within CAM_REAL_DIST blocks of the place (else: the picture on the phone).
//   openRealVideo(playerId, video, { back: app })   for other apps too. true = it opened
// ============================================================================
var TRK_CAM = [100, 100, 100, 2000, 2000, 10], TRK_WHO = [100, 100, 100, 100, 1];      // x, y, z, heading, up / down, field of view; x, y, z, heading, flags (1 = there, 2 = the arm swings)
var TRK_JUMP = 3;                  // blocks from one sample to the next: more is a warp, not a step
var MOVIE_PATHS = [[50, "linear"], [100, "linear"], [100, null]], MOVIE_PATH = 0;      // ms between two points of the way, easing. The next one is tried when the game refuses it, after the last one the camera glides from place to place
// "frames": real photos one after another (the camera stands at every frame), "smooth": the camera flies
function movieFlow(pid) { var d = PD(pid); if (!d.movieFlow) { var s = dbGetP(pid, PHONE_CONFIG.DB_MOVIE_FLOW); d.movieFlow = s === "frames" || s === "smooth" ? s : PHONE_CONFIG.CAM_MOVIE_FLOW; } return d.movieFlow; }
function movieFlowSet(pid, s) { PD(pid).movieFlow = s; dbSetP(pid, PHONE_CONFIG.DB_MOVIE_FLOW, s); }
function movieStep() { return 1000 / PHONE_CONFIG.CAM_MOVIE_FPS; }     // ms of the video per frame
var MOVIE_NO_ANIM = false;         // the game refused the animation of arms and legs

// ---- Numbers <-> text --------------------------------------------------------------------------------
function trkPack(rows, scale) {
  var was = [], s = "", i, k;
  for (i = 0; i < rows.length; i++) for (k = 0; k < scale.length; k++) {
    var v = Math.round(rows[i][k] * scale[k]), d = v - (was[k] || 0), z = d < 0 ? -2 * d - 1 : 2 * d;
    was[k] = v;
    for (; z >= 32; z = Math.floor(z / 32)) s += CAM_LETTERS.charAt(32 + z % 32);
    s += CAM_LETTERS.charAt(z);
  }
  return s.replace(/([\w-])\1{3,63}/g, function (m, c) { return c + "*" + CAM_LETTERS.charAt(m.length - 1); });
}
function trkUnpack(s, n, scale) {                                    // null: something is wrong with it
  if (typeof s !== "string" || !(n > 0) || s.length > 40000) return null;
  s = s.replace(/([\w-])\*([\w-])/g, function (m, c, q) { var r = ""; for (var i = CAM_NO[q]; i >= 0; i--) r += c; return r; });
  var rows = [], was = [], at = 0, i, k;
  for (i = 0; i < n; i++) {
    var row = [];
    for (k = 0; k < scale.length; k++) {
      var z = 0, f = 1, c;
      do { c = CAM_NO[s.charAt(at++)]; if (c === undefined || f > 1e12) return null; z += (c % 32) * f; f *= 32; } while (c >= 32);
      was[k] = (was[k] || 0) + (z % 2 ? -(z + 1) / 2 : z / 2);
      row.push(was[k] / scale[k]);
    }
    rows.push(row);
  }
  return at === s.length ? rows : null;
}
function trkTurn(a, was) { while (a - was > Math.PI) a -= 2 * Math.PI; while (was - a > Math.PI) a += 2 * Math.PI; return a; }      // the same angle, the short way round
function trkFar(a, b) { var x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2]; return Math.sqrt(x * x + y * y + z * z); }
// The row at the time t. smooth: a curve through the samples instead of straight lines
function trkAt(rows, t, ms, smooth) {
  var n = rows.length, x = Math.max(0, Math.min(n - 1, t / ms)), i = Math.min(n - 1, Math.floor(x)), f = x - i, a = rows[i], b = rows[Math.min(n - 1, i + 1)], out = [], k;
  if (trkFar(a, b) > TRK_JUMP) return (f < 0.5 ? a : b).slice();
  var p = rows[Math.max(0, i - 1)], q = rows[Math.min(n - 1, i + 2)];
  if (trkFar(p, a) > TRK_JUMP) p = a;
  if (trkFar(b, q) > TRK_JUMP) q = b;
  for (k = 0; k < a.length; k++) out.push(smooth ? a[k] + 0.5 * f * (b[k] - p[k] + f * (2 * p[k] - 5 * a[k] + 4 * b[k] - q[k] + f * (3 * (a[k] - b[k]) + q[k] - p[k]))) : a[k] + (b[k] - a[k]) * f);
  return out;
}

// ---- Recording: R.trk = [{ t, c: camera, e: { id: [x, y, z, heading] }, s: { id: swings } }] -------------
function trkAdd(R, S, now) {                                         // S: what the camera sees now, { v, ents }
  var T = R.trk, was = T[T.length - 1], v = S.v, d = v.at(0, 0), q = { t: now - R.at, e: {}, s: R.swing }, i;
  var yaw = Math.abs(d[0]) + Math.abs(d[2]) < 1e-4 && was ? was.c[3] : Math.atan2(d[0], d[2]);
  q.c = [v.o[0], v.o[1], v.o[2], was ? trkTurn(yaw, was.c[3]) : yaw, Math.asin(Math.max(-1, Math.min(1, d[1]))), camAngle(v.at(0, -0.5), v.at(0, 0.5))];
  for (i = 0; i < S.ents.length; i++) {
    var e = S.ents[i], w = R.cast[e.id], l = was && was.e[e.id];
    if (e.hide) continue;
    if (!w) {
      if (R.castN >= 40) continue;
      R.castN++;
      w = R.cast[e.id] = { id: e.id, mob: e.mob, name: e.name, i: e.held || null, held: e.held || null, j: [], seen: 0 };
      if (!e.mob) { w.c = camSkin(e.id); }
    }
    var h = e.mob ? l ? l[3] : 0 : Math.atan2(e.fwd[0], e.fwd[1]), p = e.pos;
    if (e.mob && l && Math.abs(p[0] - l[0]) + Math.abs(p[2] - l[2]) > 0.05) h = Math.atan2(p[0] - l[0], p[2] - l[2]);      // mobs look where they walk
    q.e[e.id] = [p[0], p[1], p[2], l ? trkTurn(h, l[3]) : h];
    if ((e.held || null) !== w.held && w.j.length < 8) { w.held = e.held || null; w.j.push([q.t, w.held]); }
    var u = v.locate && v.locate([p[0], p[1] + e.tall * 0.5, p[2]]);
    if (u && Math.abs(u[0]) < 0.62 && Math.abs(u[1]) < 0.75) w.seen++;
  }
  R.swing = {};
  T.push(q);
}
// Somebody clicks (hits, digs, builds) while one records: the arm swings in the video too
function recClick(pid) { for (var k in CAM_REC) if (CAM_REC[k].pid !== pid || CAM_REC[k].meta.mode === "SELFIE") CAM_REC[k].swing[pid] = true; }
// The samples -> what is saved in the video. null: too short
function trkMake(R) {
  var T = R.trk, C = PHONE_CONFIG, ms = C.CAM_TRACK_MS, n = T.length ? Math.floor(T[T.length - 1].t / ms) + 1 : 0, at = [], cam = [], who = [], k, i, id;
  if (n < 4) return null;
  for (k = i = 0; k < n; k++) {                                      // the ticks of the game are not exactly even: put it on an even grid
    while (i < T.length - 2 && T[i + 1].t <= k * ms) i++;
    at.push([i, Math.max(0, Math.min(1, (k * ms - T[i].t) / Math.max(1, T[i + 1].t - T[i].t)))]);
  }
  var mix = function (a, b, f) { if (!a || !b) return (a || b || null) && (a || b).slice(); return trkFar(a, b) > TRK_JUMP ? (f < 0.5 ? a : b).slice() : a.map(function (v, q) { return v + (b[q] - v) * f; }); };
  for (k = 0; k < n; k++) cam.push(mix(T[at[k][0]].c, T[at[k][0] + 1].c, at[k][1]));
  cam = cam.map(function (c, q) {                                    // a steady hand: small jerks of the head go away
    var a = cam[q - 1], b = cam[q + 1];
    return !a || !b || trkFar(a, b) > TRK_JUMP ? c : c.map(function (v, z) { return z === 5 ? v : (a[z] + 2 * v + b[z]) / 4; });
  });
  var L = [], mobs = 0, people = 0;
  for (id in R.cast) if (R.cast[id].seen) L.push(R.cast[id]);
  L.sort(function (a, b) { return b.seen - a.seen; });
  for (i = 0; i < L.length; i++) {
    var w = L[i], rows = [], last = null, any = false;
    if (w.mob ? mobs >= C.CAM_REAL_MOBS : people >= C.CAM_REAL_PEOPLE) continue;
    for (k = 0; k < n; k++) {
      var a = T[at[k][0]], b = T[at[k][0] + 1], r = a.e[w.id] ? mix(a.e[w.id], b.e[w.id], at[k][1]) : at[k][1] > 0.99 ? b.e[w.id] && b.e[w.id].slice() : null, swing = 0;
      if (r) { any = true; last = r; for (var z = k ? at[k - 1][0] + 1 : 0; z <= at[k][0]; z++) if (T[z].s[w.id]) swing = 2; }
      rows.push((r || last || [0, 0, 0, 0]).slice(0, 4).concat(r ? 1 + swing : 0));
    }
    if (!any) continue;
    for (k = n - 1; k >= 0; k--) if (!rows[k][4] && !rows[k][0] && !rows[k][1] && k < n - 1) rows[k] = rows[k + 1].slice(0, 4).concat(0);      // not there yet: waits at the place where they appear
    var o = { t: trkPack(rows, TRK_WHO) };
    if (w.mob) { o.m = w.name; mobs++; } else { o.c = w.c; people++; if (w.i) o.i = w.i; if (w.j.length) o.j = w.j.map(function (q) { return [Math.round(q[0] / ms), q[1]]; }); }
    who.push(o);
  }
  return { ms: ms, n: n, cam: trkPack(cam, TRK_CAM), who: who };
}
// Saved track -> { ms, n, dur, cam: rows, who: [{ w, rows }] }. null: bad data
function trkRead(r) {
  if (!r || !(r.ms >= 20 && r.ms <= 1000) || !(r.n >= 2 && r.n <= 2000)) return null;
  var cam = trkUnpack(r.cam, r.n, TRK_CAM), who = [], i;
  if (!cam) return null;
  for (i = 0; i < cam.length; i++) if (!(cam[i][5] > 0.5 && cam[i][5] < 170)) return null;
  for (i = 0; r.who && i < r.who.length && i < 12; i++) { var rows = trkUnpack(r.who[i].t, r.n, TRK_WHO); if (rows) who.push({ w: r.who[i], rows: rows }); }
  return { ms: r.ms, n: r.n, dur: (r.n - 1) * r.ms, cam: cam, who: who };
}
function vidTrack(v) { if (v && v.track === undefined) v.track = v.real ? psafe(function () { return trkRead(v.real); }, null) : null; return v ? v.track : null; }      // read once

// ---- Playing ----------------------------------------------------------------------------------------------
function movieReach(M, p) { var d = 0; for (var i = 0; i < M.cam.length; i += 5) d = Math.max(d, camFar(p, M.cam[i])); return Math.max(d, camFar(p, M.cam[M.cam.length - 1])); }
// null = the video can be shown for real, else the reason as text
function realVideoWhyNot(pid, v) {
  var M = vidTrack(v), p = camPos(pid), far = PHONE_CONFIG.CAM_REAL_DIST;
  if (!M) return v && v.slide ? tl(pid, "A video made from photos plays on the phone only.", "写真から作った動画は、スマホの画面だけで再生します。") : tl(pid, "This video was recorded before the full screen existed.", "全画面ができる前に録画した動画なので、スマホの画面だけで再生します。");
  if (!camRealOn(pid)) return tl(pid, "Full screen is off (/photo_real on).", "全画面表示はオフです (/photo_real on)。");
  var d = p ? movieReach(M, p) : 1e9;
  return d > far ? tl(pid, "Full screen: go within " + far + " blocks of the place (now " + Math.round(d) + ").", "全画面: 撮影場所の " + far + "m 以内で見られます (今 " + Math.round(d) + "m)。") : null;
}
function movieDir(c) { var q = Math.cos(c[4]); return [camRound(Math.sin(c[3]) * q, 10000), camRound(Math.sin(c[4]), 10000), camRound(Math.cos(c[3]) * q, 10000)]; }
function moviePose(M, t) {                                           // camera at the time t: place, direction, field of view
  var c = trkAt(M.cam, t, M.ms, true), f = Math.atan(Math.tan(Math.max(0.5, Math.min(170, c[5])) * Math.PI / 360) * PHONE_CONFIG.CAM_REAL_WIDER) * 360 / Math.PI;
  return { position: [camRound(c[0], 1000), camRound(c[1], 1000), camRound(c[2], 1000)], lookDirection: movieDir(c), fov: Math.max(1, Math.min(120, camRound(f, 10))) };
}
function movieWay(M, from, rate, lead, step, easing) {               // the way as keyframes: stands still for "lead" ms, then goes
  var K = [], t, add = function (ms, t) { var q = moviePose(M, t); q.timeMs = Math.round(ms); if (easing) q.easing = easing; K.push(q); };
  if (lead > 0) add(0, from);
  for (t = from; t < M.dur; t += step) add(lead + (t - from) / rate, t);
  add(lead + (M.dur - from) / rate, M.dur);
  return K;
}
function movieStill(pid, M, t, o) { var q = moviePose(M, t); q.mode = "fixed"; q.letterbox = q.hideHud = true; for (var k in o) q[k] = o[k]; api.setClientOption(pid, "gameCamera", q); }
// Sends the camera on its way. Throws when the game takes no camera at all
function movieSend(pid, M, from, rate, lead, o) {
  for (; MOVIE_PATH < MOVIE_PATHS.length; MOVIE_PATH++) {
    try {
      var g = { mode: "path", keyframes: movieWay(M, from, rate, lead, MOVIE_PATHS[MOVIE_PATH][0], MOVIE_PATHS[MOVIE_PATH][1]), letterbox: true, hideHud: true };
      for (var k in o) g[k] = o[k];
      api.setClientOption(pid, "gameCamera", g);
      return;
    } catch (e) { PHONE_ERRORS.push("real video way " + MOVIE_PATH + ": " + String(e && e.message || e)); }
  }
  movieStill(pid, M, from, o);
}
// opt: { back: app that opens again }
function openRealVideo(pid, v, opt) {
  if (realVideoWhyNot(pid, v)) return false;
  var M = vidTrack(v), c = M.cam[0], d = PD(pid);
  opt = opt || {};
  opt.movie = M; opt.ms = Math.max(opt.ms || PHONE_CONFIG.CAM_REAL_MS, M.dur * 2);
  if (!openRealPhoto(pid, { id: v.id, filter: v.filter, mode: v.mode, real: { o: c.slice(0, 3), d: movieDir(c), f: c[5], who: [] } }, opt)) return false;
  if (!d.movieHint) { d.movieHint = true; camSay(pid, "Click = back, right click = pause", "クリック = 戻る、右クリック = 一時停止", "#80d8ff"); }
  return true;
}
function movieStart(V, now, hold) { V.movie = V.opt.movie; V.rate = PD(V.pid).vidRate === 2 ? 2 : 1; V.t0 = now + CAM_REAL_FADE + hold; V.cast = []; V.glide = 0; V.frames = movieFlow(V.pid) === "frames"; V.k = 0; V.sec = 0; }
function movieTime(V, now) { return Math.max(0, Math.min(V.movie.dur, (now - V.t0) * V.rate)); }
// The people and mobs of the video, only for the viewer (the screen is dark)
function movieCast(V) {
  for (var i = 0; i < V.movie.who.length; i++) {
    var q = V.movie.who[i], r = q.rows[0], w = q.w, a = { w: w, rows: q.rows, parts: [], there: true, item: w.i || null, anim: "", at: null, h: null };
    if (w.m) {
      var P = camMobParts(w.m);
      for (var k = 0; k < P.length; k++) {
        var b = P[k], id = camRealMesh(V, "Box", { width: 2 * b[2], height: 2 * b[3], depth: 2 * b[4], diffuseColor: pColor(b[5]), emissiveColor: pColor(pShade(b[5], 0.25)) }, [r[0], r[1] + b[1] - (PHONE_CONFIG.MESH_ANCHOR === "bottom" ? b[3] : 0), r[2]]);
        if (id !== null) a.parts.push([id, b[0], b[1] - (PHONE_CONFIG.MESH_ANCHOR === "bottom" ? b[3] : 0)]);
      }
    } else {
      var one = camRealPerson(V, w, r, r[3]);
      if (one !== null) a.parts.push([one, 0, 0]);
    }
    if (a.parts.length) V.cast.push(a);
  }
  movieScene(V, 0, 0);
}
// Everybody to where they were at the time t
function movieScene(V, t, now) {
  var M = V.movie, i, k;
  for (i = 0; i < V.cast.length; i++) {
    var a = V.cast[i], n = Math.max(0, Math.min(M.n - 1, Math.floor(t / M.ms + 0.001))), b = a.rows[n], c = a.rows[Math.min(M.n - 1, n + 1)], there = b[4] > 0, r = trkAt(a.rows, t, M.ms, false), h = r[3];
    if (there !== a.there) { a.there = there; for (k = 0; k < a.parts.length; k++) movieSee(V, a.parts[k][0], there); }
    if (!there) continue;
    var turn = a.h === null || Math.abs(h - a.h) > 0.008, go = turn || !a.at || trkFar(a.at, r) > 0.004;
    if (go) for (k = 0; k < a.parts.length; k++) moviePut(a.parts[k], r, h, turn);
    if (go) { a.at = r; a.h = h; }
    if (a.w.m) continue;
    movieHand(V, a, n);
    var speed = Math.sqrt((c[0] - b[0]) * (c[0] - b[0]) + (c[2] - b[2]) * (c[2] - b[2])) * 1000 / M.ms;
    if (b[4] >= 2 && a.hit !== n) { a.hit = n; a.busy = now + 300; a.anim = ""; movieAnim(a, "swing", V.rate); }
    if (!(now < a.busy)) movieAnim(a, speed > TRK_JUMP * 1000 / M.ms || speed < 0.7 ? "" : speed < 5 ? "walk" : "run", V.rate);
  }
}
function moviePut(p, r, h, turn) {
  psafe(function () { api.setPosition(p[0], r[0] + Math.sin(h) * p[1], r[1] + p[2], r[2] + Math.cos(h) * p[1]); }, null);
  if (turn) psafe(function () { api.setEntityRotation(p[0], 0, h, 0); }, null);
}
function movieSee(V, id, on) { psafe(function () { api.setOtherEntitySetting(V.pid, id, "canSee", on); }, null); }
function movieHand(V, a, n) {                                        // the block in the hand at the sample n
  var item = a.w.i || null, L = a.w.j || [];
  for (var i = 0; i < L.length; i++) if (L[i][0] <= n) item = L[i][1];
  if (item === a.item) return;
  a.item = item;
  camRealHand(a.parts[0][0], item);
}
// Arms and legs. s: "" (stands), "walk", "run", "swing" (once)
function movieAnim(a, s, rate) {
  if (a.anim === s || MOVIE_NO_ANIM || !PHONE_CONFIG.CAM_MOVIE_WALK) return;
  a.anim = s;
  var A = null, w = s === "run" ? 0.9 : 0.6, two = function (x) { return { timeline: [{ timeFraction: 0, rotation: [x, 0, 0] }, { timeFraction: 0.5, rotation: [-x, 0, 0] }, { timeFraction: 1, rotation: [x, 0, 0] }] }; };
  if (s === "swing") A = { animationDurationMs: 300, loop: false, nodeAnimations: { ArmRightMesh: { timeline: [{ timeFraction: 0, rotation: [0, 0, 0] }, { timeFraction: 0.4, rotation: [-1.5, 0, 0] }, { timeFraction: 1, rotation: [0, 0, 0] }] } } };
  else if (s) A = { animationDurationMs: s === "run" ? 520 : 680, loop: true, nodeAnimations: { LegLeftMesh: two(w), LegRightMesh: two(-w), ArmLeftMesh: two(-w * 0.8), ArmRightMesh: two(w * 0.8) } };
  try { api.animateEntity(a.parts[0][0], A, 0, rate); }
  catch (e) { MOVIE_NO_ANIM = true; PHONE_ERRORS.push("real video walk: " + String(e && e.message || e)); }
}
function movieTick(V, now) {
  var M = V.movie, pid = V.pid, t;
  if (V.pause !== null) return;
  t = (now - V.t0) * V.rate;
  if (t >= M.dur) { movieGo(V, 0, now); t = 0; }                      // from the start again
  else if (!V.frames && MOVIE_PATH >= MOVIE_PATHS.length && now - V.glide >= 100) { V.glide = now; psafe(function () { movieStill(pid, M, Math.min(M.dur, Math.max(0, t) + 100 * V.rate), { blendInMs: 100, hideHud: !realUiOn(V) }); }, null); }
  V.sec = Math.max(0, t);
  if (V.frames) {                                                    // the next real photo
    var k = Math.floor(V.sec / movieStep() + 0.001);
    if (k === V.k) return;
    V.k = k; t = k * movieStep(); V.sec = t;
    psafe(function () { movieStill(pid, M, t, { blendInMs: 0, hideHud: !realUiOn(V) }); }, null);
  }
  movieScene(V, Math.max(0, Math.min(M.dur, t + (t > 0 ? PHONE_CONFIG.CAM_MOVIE_LEAD_MS * V.rate : 0))), now);
}
function movieGo(V, from, now) {                                     // the camera on its way, from this time of the video on
  V.t0 = now - from / V.rate;
  if (V.frames) { V.k = -1; return; }                                // the next tick shows the frame
  var o = { blendInMs: 0, hideHud: !realUiOn(V) };
  psafe(function () { movieStill(V.pid, V.movie, from, o); movieSend(V.pid, V.movie, from, V.rate, 0, o); }, null);      // the same way twice does nothing, so another camera comes first
}
function moviePause(V, now) {
  if (V.pause !== null) { var t = V.pause; V.pause = null; V.until += now - V.stopped; movieGo(V, t, now); return; }
  V.pause = V.frames ? Math.max(0, V.k) * movieStep() : movieTime(V, now); V.stopped = now;
  if (V.ui) V.ui.now = true;
  movieShow(V, now);
}
function movieShow(V, now) {                                         // the frame where it stands
  psafe(function () { movieStill(V.pid, V.movie, V.pause, { blendInMs: 0, hideHud: !realUiOn(V) }); }, null);
  movieScene(V, V.pause, now);
  for (var i = 0; i < V.cast.length; i++) if (!V.cast[i].w.m) movieAnim(V.cast[i], "", V.rate);
}
function movieOne(V, dir, now) {                                     // one frame on or back, only while it stands
  if (V.pause === null) return;
  var n = Math.floor(V.movie.dur / movieStep() + 0.001) + 1, k = (Math.round(V.pause / movieStep()) + dir + n) % n;
  V.pause = Math.min(V.movie.dur, k * movieStep());
  movieShow(V, now);
}
function movieFlowSwitch(V, now) {
  V.frames = !V.frames;
  movieFlowSet(V.pid, V.frames ? "frames" : "smooth");
  realNote(V, V.frames ? tl(V.pid, "FRAMES: real photos one after another", "FRAMES: 本物の写真をコマで再生") : tl(V.pid, "SMOOTH: without steps", "SMOOTH: なめらかに再生"));
  if (V.pause === null) movieGo(V, movieTime(V, now), now);
}
