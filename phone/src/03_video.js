// ============================================================================
// 03_video.js  -  VIDEO: recording, storage, the moving picture on the phone, slideshow
// ----------------------------------------------------------------------------
// A video is a row of small photos with one palette for all of them, and the track for the real video (03_movie.js):
//   { id, type: "video", w, h, pal, frames: [one letter per pixel, ...], spots: [areas with people, ...], fps, real: track, slide, filter, mode, zoom, subjects, dist, pos, time }
// Recording  recStart(pid, sees, meta): up to CAM_VIDEO_SECONDS, one frame every CAM_VIDEO_INTERVAL_MS. Where everybody
//            stands is remembered at once, the colors are calculated in the next ticks (same rays as a photo, fewer of them).
//            Right after the end the real video plays in full screen; the rest is calculated meanwhile.
// Player     vpStart(ui, video, ...): draws the picture with boxes and goes on by itself, from the last frame to the first.
//            Boxes of parts that do not change stay, all others are deleted (api.deleteMeshEntity) and made new.
//            It ends when its part of the screen is drawn again, on every other screen and with the phone.
// ============================================================================
var CAM_NO = {};                   // letter of a pixel -> number of its color
(function () { for (var i = 0; i < CAM_LETTERS.length; i++) CAM_NO[CAM_LETTERS.charAt(i)] = i; })();

// ---- Data ------------------------------------------------------------------------------------
function isVideo(v) { return !!v && v.type === "video"; }
function vidCopy(v) {
  return JSON.parse(JSON.stringify({ id: v.id, type: "video", w: v.w, h: v.h, pal: v.pal, frames: v.frames, spots: v.spots || null, real: v.real || undefined, fps: v.fps, slide: v.slide ? 1 : 0, filter: v.filter || "NORMAL", mode: v.mode || "PHOTO",
                                     zoom: v.zoom || 1, subjects: v.subjects || [], dist: v.dist || [], pos: v.pos || [0, 0, 0], time: v.time || 0 }));
}
// How it is saved: a pixel that is the same as in the frame before is ".", four or more equal ones in a row are letter * length
function vidCode(v) {
  var o = vidCopy(v);
  o.frames = v.frames.map(function (s, k) {
    var was = k ? v.frames[k - 1] : null, t = was ? "" : s, i, a;
    for (i = 0; was && i < s.length; ) {                             // in rows: much quicker than letter by letter
      if (s.substr(i, 8) === was.substr(i, 8)) { a = Math.min(8, s.length - i); t += "........".slice(0, a); i += a; continue; }
      t += s.charAt(i) === was.charAt(i) ? "." : s.charAt(i); i++;
    }
    return t.replace(/([\w.-])\1{3,63}/g, function (m, c) { return c + "*" + CAM_LETTERS.charAt(m.length - 1); });
  });
  o.z = 1;
  return o;
}
// Saved or new -> ready to be shown. false: something is wrong with it
function vidOk(v) {
  if (!isVideo(v) || !v.id || !(v.w > 0) || !(v.h > 0) || typeof v.pal !== "string" || !v.frames || !(v.frames.length > 0) || v.frames.length > 120) return false;
  var F = [], colors = v.pal.length / 6, k;
  for (k = 0; k < v.frames.length; k++) {
    var s = String(v.frames[k]), was = F[k - 1];
    if (v.z) {
      s = s.replace(/([\w.-])\*([\w-])/g, function (m, c, n) { var r = ""; for (var q = CAM_NO[n]; q >= 0; q--) r += c; return r; });
      if (was) s = s.replace(/\.+/g, function (m, at) { return was.substr(at, m.length); });
    }
    if (s.length !== v.w * v.h || !camLettersOk(s, colors)) return false;
    F.push(s);
  }
  v.frames = F; delete v.z;
  v.fps = v.fps > 0 ? v.fps : 1000 / PHONE_CONFIG.CAM_VIDEO_INTERVAL_MS;
  v.subjects = v.subjects || []; v.pos = v.pos || [0, 0, 0];
  if (!v.spots || v.spots.length !== F.length) v.spots = null;
  if (v.real && !vidTrack(v)) v.real = v.track = null;
  return true;
}
var VID_NEAR = 400;                // colors this near are the same in a video (20 of 255 steps in one color)
// Frames as lists of [r, g, b] -> a video. o: { fps, slide, filter, mode, zoom, subjects, dist, pos, time }
function vidMakeNew(list, w, h, o) { return { P: camPackNew([].concat.apply([], list), 8), n: list.length, w: w, h: h, o: o, F: [] }; }
function vidMakeStep(M, stop) {                                      // true = finished: M.v
  var P = M.P, size = M.w * M.h, i;
  if (!camPackStep(P, stop)) return false;
  if (!M.C) for (M.C = [], i = 0; i * 6 < P.pal.length; i++) M.C.push(camRgb("#" + P.pal.substr(i * 6, 6)));
  while (M.F.length < M.n) {                                         // nearly the color of the frame before, or of the pixel on the left: that one is used. Nobody sees it, and it saves a lot of room
    var s = P.px.substr(M.F.length * size, size), was = M.F[M.F.length - 1], t = "", l = null, c, b;
    for (i = 0; i < size; i++) {
      c = s.charAt(i); b = was && was.charAt(i);
      if (c === b || was && colorFar(M.C[CAM_NO[c]], M.C[CAM_NO[b]]) < VID_NEAR) l = b;
      else if (!(i % M.w && (c === l || colorFar(M.C[CAM_NO[c]], M.C[CAM_NO[l]]) < VID_NEAR))) l = c;
      t += l;
    }
    M.F.push(t);
    if (stop && stop()) return false;
  }
  if (!M.v) { var o = M.o; o.id = "v_" + o.time; o.w = M.w; o.h = M.h; o.pal = P.pal; o.frames = M.F; M.v = vidCopy(o); if (stop) return false; }
  return true;
}
function vidMake(list, w, h, o) { var M = vidMakeNew(list, w, h, o); vidMakeStep(M, null); return M.v; }
// One frame as a photo (right HUD, small pictures)
function vidStill(v, k) { return { id: v.id, w: v.w, h: v.h, pal: v.pal, px: v.frames[k || 0], filter: v.filter, mode: v.mode, zoom: v.zoom, subjects: v.subjects, dist: v.dist, pos: v.pos, time: v.time }; }
// The colors of a photo with w x h pixels
function vidShrink(rgb, w0, h0, w, h) {
  var out = [], x, y, a, b;
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
    var x0 = Math.floor(x * w0 / w), y0 = Math.floor(y * h0 / h), x1 = Math.max(x0 + 1, Math.floor((x + 1) * w0 / w)), y1 = Math.max(y0 + 1, Math.floor((y + 1) * h0 / h)), s = [0, 0, 0], n = 0;
    for (b = y0; b < y1; b++) for (a = x0; a < x1; a++) { var c = rgb[b * w0 + a]; s[0] += c[0]; s[1] += c[1]; s[2] += c[2]; n++; }
    out.push([s[0] / n, s[1] / n, s[2] / n]);
  }
  return out;
}
function vidThin(v) {                                                 // every second frame, when the game does not take the whole video
  var o = vidCopy(v), half = function (q, i) { return i % 2 === 0; };
  o.frames = o.frames.filter(half); o.spots = o.spots && o.spots.filter(half); o.fps = v.fps / 2;
  return o;
}
// Saves with put(video): true = saved. When it is too long: fewer frames, then less detail. The track for the real video always stays.
// Returns what was saved, or null
function vidSaveAny(v, put) {
  if (put(v)) return v;
  if (v.frames.length > 8 && put(v = vidThin(v))) return v;
  if (v.frames.length > 8 && put(v = vidThin(v))) return v;
  for (var w = 24, q; w >= 12; w -= 12) if (v.w > w && put(q = vidSmaller(v, w))) return q;
  return null;
}
function vidSmaller(v, w) {                                          // less detail, when the game does not take the whole one
  var h = Math.max(1, Math.round(w * v.h / v.w));
  var o = vidCopy(v);
  if (o.spots) o.spots = o.spots.map(function (q) { return (q || []).map(function (n, i) { return i % 2 ? Math.round(n * h / v.h) : Math.round(n * w / v.w); }); });
  return vidMake(v.frames.map(function (px) { return vidShrink(photoColors({ px: px, pal: v.pal }).map(camRgb), v.w, v.h, w, h); }), w, h, o);
}
// 2 to 6 photos -> one video, every photo is one frame. Made like a recorded one: a little with every tick (recStep)
function vidFromPhotos(pid, photos) {
  var L = photos.slice(0, PHONE_CONFIG.CAM_SLIDE_MAX), who = [], dist = [], i, k, p;
  if (L.length < 2 || CAM_REC[pid]) return false;
  for (i = 0; i < L.length; i++) for (p = L[i], k = 0; k < p.subjects.length; k++) if (who.length < 8 && who.indexOf(p.subjects[k]) < 0) { who.push(p.subjects[k]); dist.push((p.dist || [])[k] || 0); }
  CAM_REC[pid] = { pid: pid, todo: L, list: [], out: [], names: who, dist: dist, n: L.length, w: PHONE_CONFIG.CAM_VIDEO_COLS, h: PHONE_CONFIG.CAM_VIDEO_ROWS, trk: [], swing: {}, stop: true, over: true, slide: 1,
                   meta: { filter: L[0].filter, mode: "SLIDESHOW", zoom: 1, pos: L[0].pos, time: Date.now() } };
  return true;
}

// ---- Album: a few videos per player, each one in its own place -------------------------------------
function vidsOf(pid) {                                               // newest first
  var d = PD(pid);
  if (!d.videos) {
    d.videos = []; d.vidSlot = {};
    for (var i = 0; i < PHONE_CONFIG.CAM_MAX_VIDEOS; i++) {
      var v = dbGetJSON(pid, PHONE_CONFIG.DB_VIDEO + i, null);
      if (v && vidOk(v)) { d.videos.push(v); d.vidSlot[v.id] = i; }
    }
    d.videos.sort(function (a, b) { return b.time - a.time; });
  }
  return d.videos;
}
function getPlayerVideos(playerId) { return vidsOf(playerId).slice(); }
function vidLeft(pid) { return Math.max(0, PHONE_CONFIG.CAM_MAX_VIDEOS - vidsOf(pid).length); }
// What the camera shows as "left": videos in VIDEO mode, photos in PHOTO mode
function camLeftNow(pid) { return camVideoOn(pid) ? vidLeft(pid) : camLeft(pid); }
function camMaxNow(pid) { return camVideoOn(pid) ? PHONE_CONFIG.CAM_MAX_VIDEOS : PHONE_CONFIG.CAM_MAX_PHOTOS; }
function vidRoom(pid) {                                              // false: the album is full (the player is told)
  var n = PHONE_CONFIG.CAM_MAX_VIDEOS;
  if (vidLeft(pid)) return true;
  camSay(pid, "VIDEO ALBUM FULL (" + n + "/" + n + ") - delete one in GALLERY > VIDEO", "VIDEO ALBUM FULL (" + n + "/" + n + ")  アルバム > ビデオ で動画を削除してください", "#ff8080");
  camSound(pid, PHONE_CONFIG.CAM_SOUND_FOCUS, 0.6, 0.6);
  return false;
}
function vidAdd(pid, v) {                                            // false: no room, or the game does not save it
  var L = vidsOf(pid), S = PD(pid).vidSlot, used = {}, n = 0, k, q;
  if (L.length >= PHONE_CONFIG.CAM_MAX_VIDEOS) return false;
  for (k in S) used[S[k]] = true;
  while (used[n]) n++;
  q = vidSaveAny(v, function (x) { try { api.setPlayerDbValue(pid, PHONE_CONFIG.DB_VIDEO + n, JSON.stringify(vidCode(x))); return true; } catch (e) { PHONE_ERRORS.push("video: " + String(e && e.message || e)); return false; } });
  if (!q) return false;
  if (q !== v) for (k in q) v[k] = q[k];
  L.unshift(v); S[v.id] = n;
  return true;
}
function vidDelete(pid, id) {
  var L = vidsOf(pid), S = PD(pid).vidSlot;
  for (var i = 0; i < L.length; i++) if (L[i].id === id) { L.splice(i, 1); dbSetP(pid, PHONE_CONFIG.DB_VIDEO + S[id], ""); delete S[id]; return true; }
  return false;
}
// POST TO SNS with a video (03_sns.js takes PD(playerId).snsDraft when it opens)
function openSnsComposerWithVideo(playerId, video) { return openSnsComposerWithPhoto(playerId, video); }

// ---- Recording ------------------------------------------------------------------------------------
var CAM_REC = {};                  // player id -> { pid, sees, meta, at, end, n, next, look, list, out, trk, stop, over, ... }
function camVideoOn(pid) { return !!PD(pid).camVideo; }              // [MODE: PHOTO / VIDEO]
function recActive(pid) { var R = CAM_REC[pid]; return !!R && !R.stop && !R.over; }      // still recording, REC [n/8] is on the screen
function recShown(pid) { return recActive(pid); }
function recBar(k, n) { var s = "["; for (var i = 0; i < n; i++) s += i < k ? "#" : "-"; return s + "]"; }
// The second that is being recorded (1 ... 8), or how much is saved
function recPart(R) {
  var all = PHONE_CONFIG.CAM_VIDEO_SECONDS;
  return R.stop || R.over ? Math.floor(all * R.out.length / Math.max(1, R.n)) : Math.max(1, Math.min(all, Math.floor((Date.now() - R.at) / 1000) + 1));
}
function recMark(R) { return R ? recPart(R) + (R.stop || R.over ? 0.5 : 0) : null; }      // changes when REC has to be drawn again
function recText(R) { return "REC [" + recPart(R) + "/" + PHONE_CONFIG.CAM_VIDEO_SECONDS + "]"; }
function recBarOf(R) { return recBar(recPart(R), PHONE_CONFIG.CAM_VIDEO_SECONDS); }
// sees(): what the camera sees now, { v: view, ents }; null = not possible any more
function recStart(pid, sees, meta, now) {
  if (CAM_REC[pid]) return false;
  CAM_REC[pid] = { pid: pid, sees: sees, meta: meta, at: now, end: now + PHONE_CONFIG.CAM_VIDEO_SECONDS * 1000, n: 0, next: now, look: now, list: [], out: [], spots: [], names: [], dist: [], trk: [], cast: {}, castN: 0, swing: {}, stop: false, over: false, watch: true, sun: null, prev: null };
  camSound(pid, PHONE_CONFIG.CAM_SOUND_COUNT, 0.3);
  return true;
}
// watch: the player pressed the button, so the video is shown at once
function recStop(pid, watch) { var R = CAM_REC[pid]; if (R && !R.stop && !R.over) { R.stop = true; R.watch = !!watch; } }
function recTick(now) {
  var n = 0, k;
  for (k in CAM_REC) n++;
  for (k in CAM_REC) (function (R) { if (psafe(function () { recStep(R, now, n); return true; }, false) !== true) delete CAM_REC[R.pid]; })(CAM_REC[k]);
}
function recStep(R, now, players) {
  var C = PHONE_CONFIG, J, S;
  if (R.todo && (J = R.todo.shift())) { R.out.push(vidShrink(photoColors(J).map(camRgb), J.w, J.h, R.w, R.h)); return; }
  if (!R.stop && !R.over && now < R.end && (now >= R.next || now >= R.look)) {
    S = R.sees();
    if (!S) { R.stop = true; R.watch = false; }
    else {
      if (now >= R.look) { trkAdd(R, S, now); R.look = Math.max(R.look + C.CAM_TRACK_MS, now + 40); }
      if (now >= R.next) {
        J = camNewJob({ o: S.v.o, at: S.v.at, locate: S.v.locate, w: C.CAM_VIDEO_COLS, h: C.CAM_VIDEO_ROWS, range: C.CAM_VIDEO_RANGE, ents: S.ents, flash: false, sun: R.sun, prev: R.prev });
        J.quick = true; R.sun = J.sun; R.prev = J; R.list.push(J); R.n++;
        R.next = Math.max(R.next + C.CAM_VIDEO_INTERVAL_MS, now + C.CAM_VIDEO_INTERVAL_MS / 2);
      }
    }
  }
  if (!R.over && (R.stop || now >= R.end)) {                         // the end: watch it at once, the colors for the phone come meanwhile
    R.over = true;
    R.real = psafe(function () { return trkMake(R); }, null); R.trk = [];
    camSound(R.pid, C.CAM_SOUND_COUNT, 0.3, 0.8);
    if (R.watch && R.n > 1) recWatch(R);
  }
  J = R.list[0];
  if (J) {                                                           // the colors of the oldest frame that is not finished
    if (!camJobStep(J, C.CAM_VIDEO_PIXELS_PER_TICK, C.CAM_VIDEO_READS_PER_TICK, Math.max(4, C.CAM_VIDEO_MS_PER_TICK / players))) return;
    recFrame(R, J); R.list.shift();
    return;
  }
  if (R.over && (!R.mk && !(R.mk = recMake(R)) || vidMakeStep(R.mk, camSlice(PHONE_CONFIG.SLICE_MS)))) { delete CAM_REC[R.pid]; recDone(R, now); }
}
function recPreview(R) { var m = R.meta; return { id: "v_" + m.time, type: "video", real: R.real, filter: m.filter, mode: m.mode }; }      // enough for the full screen
function recWatch(R) {                                               // true = the real video plays
  var pid = R.pid, ph = PHONES[pid], v = recPreview(R);
  if (!CAM_VIEW[pid] && !(ph && ph.app === "camera")) return false;
  if (realVideoWhyNot(pid, v)) return false;
  if (CAM_VIEW[pid]) camViewClose(pid);
  return openRealVideo(pid, v, { back: "video", rec: true });
}
function recFrame(R, J) {
  var rgb = [], i, e;
  for (i = 0; i < J.out.length; i++) rgb.push(camFilter(R.meta.filter, camTone(J.out[i], (i % J.w + 0.5) / J.w - 0.5, (Math.floor(i / J.w) + 0.5) / J.h - 0.5)));
  R.out.push(rgb); R.w = J.w; R.h = J.h;
  var near = [];
  for (i = 0; i < J.ents.length && near.length < 12; i++) if (J.spots && J.spots[i]) near = near.concat(J.spots[i]);      // at most 3, the nearest ones
  R.spots.push(near);
  for (i = 0; i < J.ents.length; i++) if ((J.seen[i] || R.meta.mode === "SELFIE" && J.ents[i].self) && R.names.length < 8 && R.names.indexOf(J.ents[i].name) < 0) { e = J.ents[i]; R.names.push(e.name); R.dist.push(e.self ? 0 : Math.round(e.dist * 10) / 10); }
}
function recMake(R) {
  if (R.out.length < 2) return null;
  var m = R.meta, p = m.pos;
  return vidMakeNew(R.out, R.w, R.h, { spots: R.spots, real: R.real, fps: 1000 / (R.slide ? PHONE_CONFIG.CAM_SLIDE_MS : PHONE_CONFIG.CAM_VIDEO_INTERVAL_MS), slide: R.slide, filter: m.filter, mode: m.mode, zoom: m.zoom, subjects: R.names, dist: R.dist, pos: [Math.round(p[0]), Math.round(p[1]), Math.round(p[2])], time: m.time });
}
// All frames are there: save, tell, show it on the phone when the camera or the full screen is still open
function recDone(R, now) {
  var pid = R.pid, v = R.mk && R.mk.v, V = CAM_VIEW[pid], F = CAM_REAL[pid], ph = PHONES[pid], full = !!F && !!F.opt.rec, wait = !!ph && ph.app === "video" && ph.appState.video.wait, here = !!V || full || wait || !!ph && ph.app === "camera", max = PHONE_CONFIG.CAM_MAX_VIDEOS;
  if (!v) {
    camSay(pid, "The video was too short.", "動画が短すぎたので保存しませんでした。", "#ffb060");
    if (V) camViewSay(V, "Too short", "短すぎました", "#ffb060");
    else if (wait) { ph.appState.video.wait = false; phoneRenderApp(ph); }
    else if (here && !full) { camDrawKind(pid, makeUI(ph)); camDrawShutter(pid, makeUI(ph)); }
    return;
  }
  var ok = vidAdd(pid, v);
  if (ok) camSay(pid, "VIDEO SAVED (" + vidsOf(pid).length + "/" + max + ")  GALLERY > VIDEO", "VIDEO SAVED (" + vidsOf(pid).length + "/" + max + ")  動画を保存しました。アルバム > ビデオ で見られます", "#80ff90");
  else camSay(pid, "The video could not be saved in the album. You can still post it now.", "動画をアルバムに保存できませんでした。今なら投稿はできます。", "#ff8080");
  if (!here) return;
  PD(pid).vidShow = { id: ok ? v.id : null, draft: ok ? null : v };
  if (full) { F.opt.own = v; if (F.ui) F.ui.now = true; return; }    // the phone opens with it after the full screen
  if (wait) APP_REGISTRY.video.onEnter(ph);                          // SAVING ... is on the screen: the same app starts again with the video
  if (V) openPhone(pid, "video"); else phoneOpenApp(pid, "video");
}
// The player leaves or the code ends: keep what is there, quickly. At most 4 frames are still calculated, the others show the frame before
function recEnd(pid) {
  var R = CAM_REC[pid];
  if (!R) return;
  delete CAM_REC[pid];
  psafe(function () {
    var n = R.list.length, step = Math.ceil(n / 4);
    if (!R.over) R.real = psafe(function () { return trkMake(R); }, null);
    for (var i = 0; i < n; i++) {
      if (i % step === 0 || !R.out.length) { camRush(R.list[i]); recFrame(R, R.list[i]); }
      else { R.out.push(R.out[R.out.length - 1]); R.spots.push(R.spots[R.spots.length - 1]); }
    }
    var M = R.mk || recMake(R);
    if (M) { while (!vidMakeStep(M, null)); vidAdd(pid, M.v); }
  }, null);
}

// ---- Which box shows what, and for how long -----------------------------------------------------
// The whole video is one block of pixels: left - right, top - bottom, first - last frame. It is cut in two where the
// colors differ most, again and again. Every piece is one box of one color that stays for some frames:
// the ground stays the whole time, what moves is cut into short pieces. At most "max" boxes per frame.
// People are a second layer in front: their area is cut on its own in every frame and counts more (VID_PEOPLE),
// and the scenery behind does not look at it. So somebody who walks by stays clear, also with few boxes.
var VID_PEOPLE = 3;
var VID_CUT_TIME = 0.5;            // a cut in time costs no box, but something has to be replaced: it must be worth this many frames
function vidPlanNew(v, max) {
  var W = v.w, H = v.h, T = v.frames.length, a = W + 1, b = a * (H + 1), P = { v: v, max: max, T: T, W: W, H: H, L: [], n: [], S: [[], []], k: 0, C: [], F: [], done: false, at: [] }, i, t, y, x, q;
  for (i = 0; i * 6 < v.pal.length; i++) { var c = camRgb("#" + v.pal.substr(i * 6, 6)); P.C.push([c[0], c[1], c[2], c[0] * c[0] * 0.7 + c[1] * c[1] + c[2] * c[2] * 0.5, 1]); }
  P.spots = [];
  for (t = 0; t < T; t++) {
    var w = [], spot = max >= 12 && v.spots && v.spots[t] || [];
    for (i = 0; i < W * H; i++) w.push(1);
    for (q = 0; q + 3 < spot.length; q += 4) {
      var s = [Math.max(0, spot[q]), Math.max(0, spot[q + 1]), Math.min(W, spot[q + 2]), Math.min(H, spot[q + 3])];
      if (!(s[2] > s[0] && s[3] > s[1])) continue;
      P.spots.push([s[0], s[1], t, s[2], s[3], t + 1]);
      for (y = s[1]; y < s[3]; y++) for (x = s[0]; x < s[2]; x++) w[y * W + x] = 0.02;
    }
    P.F.push(w); P.n.push(1 + P.spots.filter(function (r) { return r[2] === t; }).length);
  }
  P.sum = function (S, k, x0, y0, t0, x1, y1, t1) {
    var s = S[k], A = t0 * b, B = t1 * b, c = y0 * a, d = y1 * a;
    return s[B + d + x1] - s[B + c + x1] - s[B + d + x0] + s[B + c + x0] - s[A + d + x1] + s[A + c + x1] + s[A + d + x0] - s[A + c + x0];
  };
  P.err = function (S, x0, y0, t0, x1, y1, t1) {                     // how far it is from one flat color
    var r = P.sum(S, 0, x0, y0, t0, x1, y1, t1), g = P.sum(S, 1, x0, y0, t0, x1, y1, t1), l = P.sum(S, 2, x0, y0, t0, x1, y1, t1);
    return P.sum(S, 3, x0, y0, t0, x1, y1, t1) - (r * r * 0.7 + g * g + l * l * 0.5) / P.sum(S, 4, x0, y0, t0, x1, y1, t1);
  };
  P.leaf = function (x0, y0, t0, x1, y1, t1, top) {                  // a piece and the best places to cut it. top: 1 = people
    var l = { x0: x0, y0: y0, t0: t0, x1: x1, y1: y1, t1: t1, top: top, g: 0, gt: 0 }, S = P.S[top], e = P.err(S, x0, y0, t0, x1, y1, t1), i, g;
    for (i = x0 + 1; i < x1; i++) { g = e - P.err(S, x0, y0, t0, i, y1, t1) - P.err(S, i, y0, t0, x1, y1, t1); if (g > l.g) { l.g = g; l.x = i; l.y = 0; } }
    for (i = y0 + 1; i < y1; i++) { g = e - P.err(S, x0, y0, t0, x1, i, t1) - P.err(S, x0, i, t0, x1, y1, t1); if (g > l.g) { l.g = g; l.y = i; l.x = 0; } }
    for (i = t0 + 1; i < t1; i++) { g = e - P.err(S, x0, y0, t0, x1, y1, i) - P.err(S, x0, y0, i, x1, y1, t1); if (g > l.gt) { l.gt = g; l.t = i; } }
    if (top) l.g *= VID_PEOPLE;
    return l;
  };
  return P;
}
// Tables: sums of everything left of, above and before a corner. k 0 - 4: scenery, 5 - 9: people (every pixel counts the same)
function vidPlanTable(P, k) {
  var a = P.W + 1, b = a * (P.H + 1), s = P.S[k > 4 ? 1 : 0][k % 5] = [], up = [], row, i, t, y, x;
  for (i = 0; i < b; i++) s.push(0);
  for (t = 0; t < P.T; t++) {
    var px = P.v.frames[t], w = k > 4 ? null : P.F[t];
    for (x = 0; x < a; x++) { up[x] = 0; s.push(0); }
    for (y = 0; y < P.H; y++) {
      s.push(0); row = 0;
      for (x = 1; x < a; x++) { i = y * P.W + x - 1; row += P.C[CAM_NO[px.charAt(i)]][k % 5] * (w ? w[i] : 1); up[x] += row; s.push(s[t * b + (y + 1) * a + x] + up[x]); }
    }
  }
}
// Goes on for about ms. true = finished: P.at[frame] = numbers of its pieces in P.L, every piece with its color c
function vidPlanStep(P, ms) {
  if (P.done) return true;
  var t0 = Date.now(), L = P.L, i, k, l, q, steps = 0, late = function () { return Date.now() - t0 >= ms || camNearLimit(); };
  for (; P.k < (P.spots.length ? 10 : 5); P.k++) { if (steps++ && late()) return false; vidPlanTable(P, P.k); }
  if (!L.length) {
    L.push(P.leaf(0, 0, 0, P.W, P.H, P.T, 0));
    for (i = 0; i < P.spots.length; i++) { q = P.spots[i]; L.push(P.leaf(q[0], q[1], q[2], q[3], q[4], q[5], 1)); }
  }
  while (true) {
    var best = 60, at = -1, time = false;
    if (++steps % 8 === 0 && late()) return false;
    for (i = 0; i < L.length; i++) {
      l = L[i];
      if (l.gt / VID_CUT_TIME > best) { best = l.gt / VID_CUT_TIME; at = i; time = true; }
      if (l.g / (l.t1 - l.t0) <= best) continue;
      for (k = l.t0; k < l.t1 && P.n[k] < P.max;) k++;
      if (k === l.t1) { best = l.g / (l.t1 - l.t0); at = i; time = false; }
    }
    if (at < 0) break;
    l = L[at];
    if (time) { L[at] = P.leaf(l.x0, l.y0, l.t0, l.x1, l.y1, l.t, l.top); q = P.leaf(l.x0, l.y0, l.t, l.x1, l.y1, l.t1, l.top); }
    else {
      for (k = l.t0; k < l.t1; k++) P.n[k]++;
      if (l.x) { L[at] = P.leaf(l.x0, l.y0, l.t0, l.x, l.y1, l.t1, l.top); q = P.leaf(l.x, l.y0, l.t0, l.x1, l.y1, l.t1, l.top); }
      else { L[at] = P.leaf(l.x0, l.y0, l.t0, l.x1, l.y, l.t1, l.top); q = P.leaf(l.x0, l.y, l.t0, l.x1, l.y1, l.t1, l.top); }
    }
    L.push(q);
  }
  for (k = 0; k < P.T; k++) P.at.push([]);
  for (i = 0; i < L.length; i++) {
    l = L[i]; q = P.S[l.top];
    var n = P.sum(q, 4, l.x0, l.y0, l.t0, l.x1, l.y1, l.t1);
    l.c = camHex([P.sum(q, 0, l.x0, l.y0, l.t0, l.x1, l.y1, l.t1) / n, P.sum(q, 1, l.x0, l.y0, l.t0, l.x1, l.y1, l.t1) / n, P.sum(q, 2, l.x0, l.y0, l.t0, l.x1, l.y1, l.t1) / n]);
    for (k = l.t0; k < l.t1; k++) P.at[k].push(i);
  }
  P.S = P.F = P.C = P.sum = P.err = P.leaf = null;                   // the big tables are not needed any more
  return (P.done = true);
}
var VID_PLANS = [];                // plans that were used last: [{ key, plan }]
var VID_PART = 8;                  // frames that are cut together. A long video is cut part by part while it plays, so it starts at once
function vidPart(v, max, n) {                                        // plan of the part n
  var a = n * VID_PART, F = v.frames.slice(a, a + VID_PART);
  return vidPlan(v.frames.length <= VID_PART ? v : { id: v.id + "/" + n, w: v.w, h: v.h, pal: v.pal, frames: F, spots: v.spots ? v.spots.slice(a, a + VID_PART) : null }, max);
}
function vidPlan(v, max) {
  var key = v.id + ":" + v.w + ":" + max + ":" + v.pal + v.frames.join(""), i;
  for (i = 0; i < VID_PLANS.length; i++) if (VID_PLANS[i].key === key) return VID_PLANS[i].plan;
  var P = vidPlanNew(v, max);
  VID_PLANS.push({ key: key, plan: P });
  if (VID_PLANS.length > 40) VID_PLANS.shift();
  return P;
}

// ---- Player -------------------------------------------------------------------------------------------
// ph.vp: the video that is playing on this phone. It has no timer of its own: vpTick looks at it every tick.
function vpStop(ph) { if (ph) ph.vp = null; }
function vpStepMs(vp) { return Math.max(100, 1000 / vp.v.fps / vp.rate); }
// (x, y): middle, h: height. o: { max: boxes for the picture, part: name of the camPart it is drawn in, prog: [x left, y, size], prompt: the picture can be clicked }
function vpStart(ui, v, x, y, h, o) {
  var ph = PHONES[ui.pid], w = h * v.w / v.h, d = PD(ui.pid), st = ui.state;
  var vp = ph.vp = { v: v, x: x, y: y, w: w, h: h, part: o.part || null, app: ph.app, k: 0, at: 0, on: {}, col: {}, part2: 0, rate: d.vidRate === 2 ? 2 : 1, paused: st.pausedId === v.id, prog: null, pos: o.prog, ready: false };
  if (!vp.paused) st.pausedId = null;
  vp.back = ui.part(x, y, w + 0.014, h + 0.014, "#0b0d12", 0.001, 0.008, "#0b0d12", o.prompt || null, o.prompt ? "vpic" : null);      // edge and back of the picture: dark, so a new box never comes out of white. A click = PAUSE / PLAY
  var badge = ui.part(x - w / 2 + 0.079, y + h / 2 - 0.033, 0.15, 0.054, "#e01e1e", 0.021, 0.006, "#e01e1e");
  if (badge !== null) ui.line(x - w / 2 + 0.079, y + h / 2 - 0.033, 0.04, "[VIDEO]", "#ffffff", "center", snsEm("[VIDEO]"));
  if (vp.back === null) { ph.vp = null; return null; }
  if (o.full) o.max -= realStrip(ui, x, y, w, h, v, "vfull", true);     // near the place: a click on the picture is the real video
  vp.max = Math.max(1, o.max - 3);      // 2 are made here, 1 is the edge around the button under the eyes
  vp.plan = vidPart(v, vp.max, 0);
  if (o.prog) { vp.prog = drawLabel(ph, x, o.prog[1], 0.2, o.prog[2], vpBar(vp), null, "#ffffff", true); vpText(ph, vp); }
  vpReady(ph, vp, Date.now());
  return vp;
}
function vpReady(ph, vp, now) {
  if (!vidPlanStep(vp.plan, PHONE_CONFIG.CAM_VIDEO_MS_PER_TICK)) return;
  vp.ready = true; vp.at = now + vpStepMs(vp);
  vpFrame(ph, vp);
}
// The boxes of the frame vp.k: old ones go first, so there are never more than vp.max. A box of the same size, place and color stays
function vpFrame(ph, vp) {
  var P = vp.plan, L = P.at[vp.k % VID_PART] || [], ui = makeUI(ph), st = ui.state, G = vp.part && st.g ? st.g[vp.part] : null, keep = {}, i, k, s = vp.w / P.W, l, id;
  for (i = 0; i < L.length; i++) {
    l = P.L[L[i]]; k = l.x0 + "," + l.y0 + "," + l.x1 + "," + l.y1 + "," + l.top;
    while (keep[k]) k += "+";                                        // two people at the same place
    keep[k] = l;
  }
  for (k in vp.on) if (!keep[k] || vp.col[k] !== keep[k].c && colorFar(camRgb(vp.col[k]), camRgb(keep[k].c)) > 30) { ui.remove(vp.on[k]); if (G && (i = G.indexOf(vp.on[k])) >= 0) G.splice(i, 1); delete vp.on[k]; delete vp.col[k]; }
  for (k in keep) if (vp.on[k] === undefined) {
    l = keep[k];
    id = ui.part(vp.x - vp.w / 2 + (l.x0 + l.x1) / 2 * s, vp.y + vp.h / 2 - (l.y0 + l.y1) / 2 * s, (l.x1 - l.x0) * s, (l.y1 - l.y0) * s, l.c, l.top ? 0.014 : 0.01, 0.006, l.c);
    if (id === null) continue;
    vp.on[k] = id; vp.col[k] = l.c;
    if (G) G.push(id);
  }
}
// [###---] 4/8s: seconds of a recorded video. A slideshow counts its photos: [#-] 1/2
function vpBar(vp) {
  var v = vp.v, n = v.frames.length, all = v.slide ? n : Math.max(1, Math.round(n / v.fps)), k = v.slide ? vp.k + 1 : Math.min(all, Math.floor(vp.k / v.fps) + 1);
  return recBar(v.slide ? k : Math.ceil(k * Math.min(6, all) / all), Math.min(6, all)) + " " + k + "/" + all + (v.slide ? "" : "s");
}
function vpText(ph, vp) {
  var s = vpBar(vp);
  if (vp.prog === null || !PMESH[vp.prog] || s === vp.shown) return;
  vp.shown = s;
  labelWrite(ph, vp.prog, s, vp.pos[2], "#ffffff");
  pMove(ph, vp.prog, vp.pos[0] + snsEm(s) * vp.pos[2] / 2, vp.pos[1], PMESH[vp.prog].lz / ph.S);
}
function vidPart2(vp, n) { if (vp.nextN !== n) { vp.nextN = n; vp.nextP = vidPart(vp.v, vp.max, n); } return vp.nextP; }
function vpTick(ph, now) {
  var vp = ph.vp;
  if (!vp) return;
  if (vp.app !== ph.app || !PMESH[vp.back]) { ph.vp = null; return; }      // its screen is gone
  if (!vp.ready) { vpReady(ph, vp, now); return; }
  var n = vp.v.frames.length, all = Math.ceil(n / VID_PART), k = (vp.k + 1) % n, part = Math.floor(k / VID_PART), P;
  if (all > 1) {                                                     // the part that comes next is cut meanwhile
    P = vidPart2(vp, (vp.part2 + 1) % all);
    if (!P.done) vidPlanStep(P, PHONE_CONFIG.CAM_VIDEO_MS_PER_TICK);
  }
  if (vp.paused || now < vp.at || n < 2) return;
  if (part !== vp.part2) {
    if (!P.done) return;                                             // not ready: the picture waits
    vp.plan = P; vp.part2 = part;
  }
  vp.k = k;
  vp.at = Math.max(vp.at + vpStepMs(vp), now + vpStepMs(vp) / 2);
  vpFrame(ph, vp); vpText(ph, vp);
}
// PAUSE / PLAY and SPEED next to the bar. y: their middle, x: left end of the first one
function vpButtons(ui, x, y, h, w1, w2) {
  var ph = PHONES[ui.pid], vp = ph.vp, t = ui.t;
  if (!vp) return;
  var b = function (cx, w, color, s, prompt, id) {                   // name tags also with block letters: "SPEED: 1x" is too long for those
    ui.button(cx, y, w, h, color, prompt, id, null);
    ui.line(cx, y, Math.min(h * 0.62, w * 0.94 / snsEm(s)), s, "#ffffff", "center", snsEm(s));
  };
  camPart(ui, "vctl", function () {
    b(x + w1 / 2, w1, vp.paused ? "#1f7a3e" : "#3a4152", vp.paused ? t("PLAY", "再生") : t("PAUSE", "停止"), vp.paused ? t("[PLAY] Go on", "[PLAY] 再生する") : t("[PAUSE] Stop the picture", "[PAUSE] 一時停止する"), "vplay");
    b(x + w1 + 0.008 + w2 / 2, w2, vp.rate > 1 ? "#8a5a10" : "#3a4152", t("SPEED ", "速さ ") + vp.rate + "x", t("[SPEED: 1x / 2x] Now: ", "[SPEED: 1x / 2x] いまの速さ: ") + vp.rate + "x", "vspeed");
  });
  vp.ctl = [x, y, h, w1, w2];
}
// Full screen (03_movie.js); afterwards the same screen of the phone is there again
function vpWatch(pid, v) {
  var ph = PHONES[pid], app = ph.app, d = PD(pid), st = ph.appState[app] || {};
  if (app === "sns" && st.view === "feed") return snsRealFeed(pid, st);      // the post stays on the screen
  if (app === "sns") d.snsKeep = { view: st.view, tab: st.tab, idx: st.idx, cur: st.cur, photo: st.photo, direct: st.direct };
  else d.vidShow = { id: st.draft ? null : v.id, draft: st.draft };
  return openRealVideo(pid, v, { back: app, own: app === "video" ? v : null });
}
// What a click on the picture does
function vpPrompt(ui, v) { var why = realVideoWhyNot(ui.pid, v); return why ? ui.t("[PAUSE / PLAY]  ", "[PAUSE / PLAY] 一時停止・再生  ") + why : ui.t("[FULL SCREEN] Watch the real video", "[FULL SCREEN] 本物の画面で動画を見る"); }
// true: the click was for the player
function vpClick(pid, btn, ui) {
  if (btn !== "vplay" && btn !== "vspeed" && btn !== "vpic" && btn !== "vfull") return false;
  var ph = PHONES[pid], vp = ph && ph.vp, now = Date.now(), why;
  if (!vp) return true;
  if (btn === "vfull" || btn === "vpic") {
    why = realVideoWhyNot(pid, vp.v);
    if (!why) { vpWatch(pid, vp.v); return true; }
    if (btn === "vfull") { camSay(pid, why, why, "#ffb060"); return true; }
  }
  if (btn !== "vspeed") { vp.paused = !vp.paused; ui.state.pausedId = vp.paused ? vp.v.id : null; }
  else PD(pid).vidRate = vp.rate = vp.rate > 1 ? 1 : 2;
  vp.at = now + vpStepMs(vp);
  if (vp.ctl) vpButtons(ui, vp.ctl[0], vp.ctl[1], vp.ctl[2], vp.ctl[3], vp.ctl[4]);
  return true;
}

// ---- Screens: videos of the player, and MAKE VIDEO from photos. Not an app of its own (part of CAMERA and GALLERY) ----
APP_REGISTRY.video = {
  id: "video", part: "camera", part2: "gallery", name: "VIDEO", jp: "ビデオ", iconColor: "#e0484e", price: 0, closer: true, realText: true,
  onEnter: function (ph) {
    var d = PD(ph.pid), w = d.vidShow || {};
    d.vidShow = null;
    ph.appState.video = { view: w.make && photosOf(ph.pid).length > 1 ? "make" : "play", id: w.id || null, draft: w.draft || null, wait: !w.id && !w.draft && !!CAM_REC[ph.pid], sel: [], pic: 0 };
  },
  index: function (L, id) { for (var i = 0; i < L.length; i++) if (L[i].id === id) return i; return 0; },
  render: function (pid, ui) {
    var st = ui.state;
    st.g = {};
    snsBox(ui, 0, -0.008, 0.622, 1.126, SNSC.bg, -0.0065);
    if (st.wait && CAM_REC[pid]) this.saving(pid, ui); else if (st.view === "make") this.make(pid, ui); else this.play(pid, ui);
  },
  // The full screen was closed before all frames were calculated
  saving: function (pid, ui) {
    var st = ui.state, t = ui.t, R = CAM_REC[pid], s = recBarOf(R);
    this.head(ui, "VIDEO", t("[BACK] Album", "[BACK] アルバムに戻る"));
    snsLine(ui, 0, 0.27, 0.05, t("SAVING THE VIDEO", "動画を保存しています"), SNSC.body, "center");
    st.mark = recMark(R);
    snsLine(ui, 0, 0.17, 0.05, s, "#80ff90", "center");
    if (!realVideoWhyNot(pid, recPreview(R))) snsBtn(ui, 0, -0.02, 0.57, 0.14, "#1f6fe0", "#ffffff", "WATCH AGAIN", "もう一度見る", t("[WATCH AGAIN] Full screen", "[WATCH AGAIN] 本物の画面でもう一度見る"), "again");
    ui.hud([t("Saving the video ...", "動画を保存しています ..."), s]);
  },
  onFrame: function (pid, ui) { var st = ui.state; if (st.wait && CAM_REC[pid] && st.mark !== recMark(CAM_REC[pid])) phoneRenderApp(PHONES[pid]); },
  head: function (ui, title, prompt) {
    snsBtn(ui, -0.205, 0.508, 0.19, 0.075, SNSC.btn, "#ffffff", "BACK", "戻る", prompt, "back");
    snsLine(ui, 0.298, 0.508, Math.min(0.05, 0.38 / snsEm(title)), title, SNSC.name, "right");
  },
  play: function (pid, ui) {
    var st = ui.state, t = ui.t, L = vidsOf(pid), i = this.index(L, st.id), v = st.draft || L[i], n = L.length, max = PHONE_CONFIG.CAM_MAX_VIDEOS, slides = photosOf(pid).length > 1, sure = v && st.sure === v.id;
    this.head(ui, v ? st.draft ? t("NOT SAVED", "未保存") : t("VIDEO ", "動画 ") + (i + 1) + " / " + n : t("VIDEO 0 / ", "動画 0 / ") + max, t("[BACK] Album", "[BACK] アルバムに戻る"));
    var make = function (y, h) { snsBtn(ui, 0, y, 0.57, h, slides ? "#6a3ab8" : SNSC.off, slides ? "#ffffff" : SNSC.offInk, "SLIDESHOW", "写真から動画を作る", t("[SLIDESHOW] Make a video from 2 - 6 photos", "[SLIDESHOW] 写真 2～6 枚から動画を作る"), "make"); };
    if (!v) {
      snsLine(ui, 0, 0.28, 0.048, t("No videos yet", "動画がまだありません"), SNSC.body, "center");
      snsLine(ui, 0, 0.19, 0.046, t("Press RECORD to start", "下のボタンで録画できます"), SNSC.dim, "center");
      snsBtn(ui, 0, 0.02, 0.57, 0.15, "#b42a2a", "#ffffff", "RECORD", "録画する", t("[RECORD] Camera in VIDEO mode", "[RECORD] カメラを録画モードで開く"), "record");
      make(-0.17, 0.13);
      ui.hud([t("No videos yet.", "動画がまだありません。"), t("CAMERA in VIDEO mode records up to " + PHONE_CONFIG.CAM_VIDEO_SECONDS + " seconds.", "カメラの録画モードで最長 " + PHONE_CONFIG.CAM_VIDEO_SECONDS + " 秒録画できます。")]);
      return;
    }
    if (!st.draft) st.id = v.id;
    var why = realVideoWhyNot(pid, v);
    snsBtn(ui, 0, -0.105, 0.57, 0.105, why ? SNSC.off : "#12805c", why ? SNSC.offInk : "#ffffff", "FULL SCREEN", why ? "近くで見られます" : "本物の画面で見る", why || t("[FULL SCREEN] The real video", "[FULL SCREEN] 本物の画面で動画を見る"), "vfull");
    snsBtn(ui, 0, -0.216, 0.57, 0.105, SNSC.post, "#ffffff", "POST TO SNS", "投稿する", t("[POST TO SNS] Use this video", "[POST TO SNS] この動画を投稿する"), "sns");
    if (n > 1 && !st.draft) {
      snsBtn(ui, -0.147, -0.313, 0.276, 0.078, SNSC.btn, "#ffffff", "PREV", "前へ", t("[PREV] Newer video", "[PREV] 新しい動画"), "newer");
      snsBtn(ui, 0.147, -0.313, 0.276, 0.078, SNSC.btn, "#ffffff", "NEXT", "次へ", t("[NEXT] Older video", "[NEXT] 古い動画"), "older");
    }
    snsBtn(ui, -0.147, -0.397, 0.276, 0.078, "#b42a2a", "#ffffff", "RECORD", "録画", t("[RECORD] Record another one", "[RECORD] もう一度録画する"), "record");
    snsBtn(ui, 0.147, -0.397, 0.276, 0.078, sure ? "#e02828" : SNSC.del, sure ? "#ffffff" : SNSC.delInk, sure ? "SURE?" : "DELETE", sure ? "本当に?" : "削除", sure ? t("[DELETE] Click again to delete", "[DELETE] もう一度クリックで削除") : t("[DELETE] This video", "[DELETE] この動画を削除"), "delete");
    make(-0.482, 0.078);
    snsLine(ui, 0, -0.03, 0.038, snsCut(snsDate(v.time, pid) + "  " + (v.slide ? t("SLIDESHOW", "写真から") : camZoomText(v.zoom)) + (v.filter !== "NORMAL" ? "  " + v.filter : ""), 15), SNSC.dim, "center");
    vpStart(ui, v, 0, 0.262, 0.37, { max: phoneRoomFor(PHONES[pid], PHONES[pid].labelReq.length + 6) - 2, prog: [SNS_X0, 0.028, 0.036], prompt: vpPrompt(ui, v) });
    vpButtons(ui, -0.052, 0.028, 0.074, 0.15, 0.185);
    var W = photoWho(pid, v), H = [t("Video ", "動画 ") + (st.draft ? "" : (i + 1) + "/" + n), snsDate(v.time, pid) + "   " + (v.slide ? v.frames.length + t(" photos", " 枚") : Math.round(v.frames.length / v.fps) + t(" seconds", " 秒"))];
    if (W) H.push(t("People: ", "写っている人: ") + W);
    H.push(t("POST TO SNS = everybody can watch it", "POST TO SNS = みんなが見られるように投稿"));
    ui.hud(H, snsHudPhoto(vidStill(v)));
  },
  // Choose 2 to 6 photos in the order they shall be shown
  make: function (pid, ui) {
    var st = ui.state, t = ui.t, L = photosOf(pid), most = PHONE_CONFIG.CAM_SLIDE_MAX, i, p, k, n;
    st.sel = st.sel.filter(function (id) { for (var q = 0; q < L.length; q++) if (L[q].id === id) return true; return false; });
    n = st.sel.length; i = st.pic = Math.max(0, Math.min(st.pic, L.length - 1)); p = L[i];
    if (!p) { st.view = "play"; this.play(pid, ui); return; }
    k = st.sel.indexOf(p.id);
    this.head(ui, t("PICKED ", "選択 ") + n + " / " + most, t("[BACK] Videos", "[BACK] 動画に戻る"));
    snsLine(ui, 0, 0.038, 0.038, snsCut(t("PHOTO ", "写真 ") + (i + 1) + " / " + L.length + "   " + snsDate(p.time, pid), 15), SNSC.dim, "center");
    snsBtn(ui, -0.147, -0.04, 0.276, 0.09, SNSC.btn, "#ffffff", "PREV", "前へ", t("[PREV] Newer photo", "[PREV] 前の写真"), "newer");
    snsBtn(ui, 0.147, -0.04, 0.276, 0.09, SNSC.btn, "#ffffff", "NEXT", "次へ", t("[NEXT] Older photo", "[NEXT] 次の写真"), "older");
    if (k >= 0) snsBtn(ui, 0, -0.162, 0.57, 0.125, SNSC.del, SNSC.delInk, "REMOVE", "選択を外す", t("[REMOVE] Not this photo", "[REMOVE] この写真を外す"), "pick");
    else snsBtn(ui, 0, -0.162, 0.57, 0.125, n < most ? "#1f7a3e" : SNSC.off, n < most ? "#ffffff" : SNSC.offInk, "ADD", "この写真を入れる", t("[ADD] This photo is number ", "[ADD] この写真を入れる: ") + (n + 1), "pick");
    snsBtn(ui, 0, -0.305, 0.57, 0.125, n > 1 ? SNSC.post : SNSC.off, n > 1 ? "#ffffff" : SNSC.offInk, "MAKE VIDEO (" + n + ")", "動画を作る (" + n + ")", n > 1 ? t("[MAKE VIDEO] From the " + n + " photos", "[MAKE VIDEO] 選んだ " + n + " 枚から動画を作る") : t("[MAKE VIDEO] Choose 2 photos or more", "[MAKE VIDEO] 写真を2枚以上選んでください"), "create");
    snsLine(ui, 0, -0.42, 0.044, t("Pick 2 - " + most + " photos in order", "見せたい順に 2～" + most + " 枚"), SNSC.gold, "center");
    if (k >= 0) { ui.part(-0.225, 0.415, 0.075, 0.062, "#1f9a4c", 0.026, 0.006, "#1f9a4c"); snsLine(ui, -0.225, 0.415, 0.042, String(k + 1), "#ffffff", "center"); }
    snsPhoto(pid, ui, p, 0, 0.262, 0.37, 16, t("This photo", "この写真"), null);
    ui.hud([t("Video from photos", "写真から動画を作る"), t("Chosen: ", "選択中: ") + n + " / " + most], snsHudPhoto(p));
  },
  onClick: function (pid, btn, ui) {
    var st = ui.state, sure = st.sure, L, i, v, k, P;
    st.sure = null;
    if (vpClick(pid, btn, ui)) return false;
    if (btn === "again") { if (CAM_REC[pid]) openRealVideo(pid, recPreview(CAM_REC[pid]), { back: "video", rec: true }); return false; }
    if (btn === "record") { PD(pid).camVideo = true; ui.open(appOwned(pid, "camera") ? "camera" : "home"); return false; }
    if (st.view === "make") {
      P = photosOf(pid);
      if (btn === "back") { st.view = "play"; return true; }
      if (btn === "newer" || btn === "older") { st.pic = (st.pic + (btn === "older" ? 1 : P.length - 1)) % P.length; return true; }
      if (btn === "pick" && P[st.pic]) {
        k = st.sel.indexOf(P[st.pic].id);
        if (k >= 0) st.sel.splice(k, 1);
        else if (st.sel.length >= PHONE_CONFIG.CAM_SLIDE_MAX) { camSay(pid, "At most " + PHONE_CONFIG.CAM_SLIDE_MAX + " photos.", "写真は " + PHONE_CONFIG.CAM_SLIDE_MAX + " 枚までです。", "#ffb060"); return false; }
        else st.sel.push(P[st.pic].id);
        return true;
      }
      if (btn !== "create") return false;
      L = st.sel.map(function (id) { for (var q = 0; q < P.length; q++) if (P[q].id === id) return P[q]; return null; }).filter(function (p) { return !!p; });
      if (L.length < 2) { camSay(pid, "Choose 2 photos or more.", "写真を2枚以上選んでください。", "#ffb060"); return false; }
      if (!vidFromPhotos(pid, L)) return false;
      st.view = "play"; st.sel = []; st.wait = true;
      return true;
    }
    L = vidsOf(pid); i = this.index(L, st.id); v = st.draft || L[i];
    if (btn === "back") { ui.open(appOwned(pid, "gallery") ? "gallery" : "home"); return false; }
    if (btn === "make") {
      if (photosOf(pid).length < 2) { camSay(pid, "You need 2 photos or more. Take some with CAMERA.", "写真が2枚以上必要です。カメラで撮影できます。", "#ffb060"); return false; }
      st.view = "make"; st.sel = []; st.pic = 0;
      return true;
    }
    if (!v) return true;
    if (btn === "newer" || btn === "older") { st.id = L[(i + (btn === "older" ? 1 : L.length - 1)) % L.length].id; return true; }
    if (btn === "sns") { psafe(function () { openSnsComposerWithVideo(pid, v); }, null); return false; }
    if (btn === "delete") {
      if (sure !== v.id) { st.sure = v.id; return true; }
      if (st.draft) st.draft = null;
      else { vidDelete(pid, v.id); st.id = L.length ? L[Math.min(i, L.length - 1)].id : null; }
      camSay(pid, "VIDEO DELETED (" + vidsOf(pid).length + "/" + PHONE_CONFIG.CAM_MAX_VIDEOS + ")", "VIDEO DELETED (" + vidsOf(pid).length + "/" + PHONE_CONFIG.CAM_MAX_VIDEOS + ")  動画を削除しました", "#ffb060");
      return true;
    }
    return false;
  }
};
