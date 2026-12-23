// ============================================================================
// 03_real_ui.js  -  SNS with the REAL pictures, and the buttons on a real video
// ----------------------------------------------------------------------------
// A post with a photo or a video opens as the game itself draws it (03_camera_real.js, 03_movie.js). The post stays on
// the screen with it: name, text, IMP / LIKE / REPLY small at the top, buttons of the game (client option
// customButtons, also on touch screens) for the previous / next post, LIKE and REPLY. So one goes from picture to
// picture without the phone. Posts whose place is too far away are skipped: they are only on the phone.
// Videos: real photos one after another, CAM_MOVIE_FPS a second ("frames"), or one smooth flight ("smooth").
//   P = pause, then J / K = one frame back / on, O = frames / smooth.   Own videos show the buttons while they stand still.
//   snsRealOpen(playerId, post, { tab, order: [post ids] })   true = it opened
// ============================================================================
var REAL_BTN = "phone_real_";      // ids of the buttons start with this

function realMedia(p) { return p ? p.photo || snsVideo(p) || null : null; }
function realWhyNot(pid, x) { if (typeof realPhotoWhyNot !== "function") return "no camera"; return snsIsVideo(x) ? realVideoWhyNot(pid, x) : realPhotoWhyNot(pid, x); }
function snsRealOpen(pid, p, o) {
  var x = realMedia(p), opt;
  if (!x || realWhyNot(pid, x)) return false;
  o = o || {};
  PD(pid).snsKeep = { view: "feed", tab: o.tab || "new", idx: 0, cur: p.id, live: !!o.feed };      // the phone opens at this post afterwards
  opt = { back: "sns", hud: true, ms: PHONE_CONFIG.SNS_REAL_MS, sns: { id: p.id, tab: o.tab || "new", order: o.order || snsList(o.tab || "new").map(function (q) { return q.id; }), counted: false }, feed: !!o.feed };
  return snsIsVideo(x) ? openRealVideo(pid, x, opt) : openRealPhoto(pid, x, opt);
}
function snsRealFeed(pid, st) { return (snsRealFirst(pid) ? snsFeedReal : snsRealOpen)(pid, snsGet(st.cur), { tab: st.tab, order: snsTabList(st).map(function (q) { return q.id; }) }); }
function snsRealAfter(pid, p) { if (p && PHONE_CONFIG.SNS_REAL_AFTER_POST && snsRealFirst(pid)) return snsFeedReal(pid, p); return !!(p && PHONE_CONFIG.SNS_REAL_AFTER_POST && realMedia(p)) && snsRealOpen(pid, p); }      // just posted: this is how it looks
// The next post that can be shown for real. dir: 1 = older, -1 = newer
function snsRealMove(V, dir) {
  var s = V.opt.sns, L = s.order, i = L.indexOf(s.id), far = 0, p, x;
  for (i += dir; i >= 0 && i < L.length; i += dir) {
    p = snsGet(L[i]); x = realMedia(p);
    if (x && !realWhyNot(V.pid, x)) return snsRealOpen(V.pid, p, { tab: s.tab, order: s.order, feed: V.opt.feed });
    if (x) far++;
  }
  realNote(V, tl(V.pid, "No more real pictures here", "この先に、ここで見られる写真はありません") + (far ? tl(V.pid, " (" + far + " too far away)", "（遠い投稿 " + far + " 件）") : ""));
  return false;
}
function realNote(V, text) { V.note = { text: text, until: Date.now() + 2500 }; }

// ---- What is on the screen while a real picture is open -----------------------------------------------
function realUiOn(V) { return !!V.opt.hud || !!V.movie && V.pause !== null; }
function realButtons(V) {
  var pid = V.pid, L = [], stop = V.movie && V.pause !== null, p = V.opt.sns ? snsGet(V.opt.sns.id) : null, add = function (id, icon, key, en, jp) { L.push({ id: REAL_BTN + id, icon: icon, keycode: "Key" + key, description: tl(pid, en, en + " " + jp) }); };
  if (V.ph) return shellButtons(V);
  if (V.opt.sky) { add("in", "plus", "J", "ZOOM IN", "拡大"); add("out", "minus", "K", "ZOOM OUT", "縮小"); return L; }
  if (stop) { add("back1", "backward-step", "J", "FRAME -1", "1コマ戻る"); add("next1", "forward-step", "K", "FRAME +1", "1コマ進む"); }
  else if (p) { add("prev", "arrow-left", "J", "PREV", "前の投稿"); add("next", "arrow-right", "K", "NEXT", "次の投稿"); }
  if (V.movie) { add("pause", stop ? "play" : "pause", "P", stop ? "PLAY" : "PAUSE", stop ? "再生" : "一時停止"); add("flow", "film", "O", V.frames ? "SMOOTH" : "FRAMES", V.frames ? "なめらかにする" : "コマで見る"); }
  if (p) {
    if (p.likes.indexOf(snsWho(pid)) >= 0) add("like", "heart", "L", "UNLIKE", "いいねを取り消す"); else add("like", "heart", "L", "LIKE", "いいね");
    add("reply", "comment", "U", "REPLY", "返信");
  } else if (V.opt.own) add("post", "paper-plane", "L", "POST TO SNS", "SNSに投稿する");
  return L;
}
function realTop(V) {                                                // [head, color]
  var pid = V.pid, s = V.opt.sns, M = V.movie, out = "", all, k;
  if (V.note && Date.now() < V.note.until) return [V.note.text, "#ffd860"];
  if (V.opt.sky) return [skyTop(V), "#ffffff"];
  if (s) out = "SNS  POST " + (s.order.indexOf(s.id) + 1) + " / " + s.order.length + "   ";
  if (!M) return [out + tl(pid, "[PHOTO]   click = back", "[PHOTO]   クリック = 戻る"), "#ffffff"];
  all = Math.floor(M.dur / movieStep()) + 1; k = Math.min(all, Math.round((V.pause !== null ? V.pause : V.sec || 0) / movieStep()) + 1);
  return [out + "[VIDEO] " + movieClock(V.pause !== null ? V.pause : V.sec || 0) + " " + recBar(Math.ceil(12 * k / all), 12) + " " + movieClock(M.dur) + (V.pause !== null ? tl(pid, "   PAUSE  FRAME ", "   一時停止  コマ ") + k + " / " + all : ""), V.pause !== null ? "#ffd860" : "#ffffff"];
}
function movieClock(ms) { var s = Math.floor(ms / 1000 + 0.01); return Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2); }
function realText(V) {                                               // under it, small: name, text (3 lines at most), counts
  var pid = V.pid, p = V.opt.sns ? snsGet(V.opt.sns.id) : null, L = [], W, i, add = function (s, color, px) { L.push({ str: "\n" + s, style: { color: color, fontSize: px + "px", fontWeight: "700" } }); };
  if (!p) return [];
  add(p.name + "   IMP " + p.impressions + "   LIKE " + snsLikes(p) + (p.likes.indexOf(snsWho(pid)) >= 0 ? tl(pid, " (you too)", " (済)") : "") + "   REPLY " + p.replies.length, SNSC.name, 20);
  W = snsWrap(p.text, 36, 72);
  for (i = 0; i < W.length && i < 3; i++) if (W[i]) add(W[i], "#ffffff", 22);
  return L;
}
function realSet(V, key, val, plain) {                               // only what changed; plain: when the game refuses the colors
  var pid = V.pid, k = JSON.stringify(val);
  if (V.ui.sent[key] === k) return;
  V.ui.sent[key] = k;
  try { api.setClientOption(pid, key, val); }
  catch (e) { PHONE_ERRORS.push("real picture " + key + ": " + String(e && e.message || e)); if (plain !== undefined) psafe(function () { api.setClientOption(pid, key, plain); }, null); }
}
function realUiTick(V, now) {
  var pid = V.pid, s = V.opt.sns, p = s ? snsGet(s.id) : null, T, R;
  if (s && !p) { camRealClose(pid); return; }                        // deleted meanwhile
  if (s && !s.counted && now - V.cut >= PHONE_CONFIG.SNS_VIEW_MS) { s.counted = true; snsSeen(pid, p); }
  if (!realUiOn(V)) { realUiEnd(V); return; }
  if (!V.ui) V.ui = { sent: {}, at: 0, was: [psafe(function () { return api.getClientOption(pid, "customButtons"); }, null), psafe(function () { return api.getClientOption(pid, "middleTextTop"); }, null)] };
  if (now < V.ui.at && !V.ui.now) { if (V.ph) shellDraw(V, now); return; }
  V.ui.at = now + 500; V.ui.now = false;
  if (V.ph) shellDraw(V, now);
  realSet(V, "customButtons", realButtons(V));
  if (V.ph) return;                                                  // everything stands on the phone
  T = realTop(V); R = [{ str: T[0], style: { color: T[1], fontSize: "25px", fontWeight: "700" } }].concat(realText(V));
  realSet(V, "middleTextTop", R, R.map(function (q) { return q.str; }).join(""));
}
function realUiEnd(V) {
  var pid = V.pid, U = V.ui;
  if (!U) return;
  V.ui = null;
  realUiOff(pid, U.was[0], U.was[1]);
}
function realUiOff(pid, buttons, top) {
  psafe(function () { api.setClientOption(pid, "customButtons", buttons && buttons.length ? buttons : null); }, null);
  psafe(function () { api.setClientOption(pid, "middleTextTop", top || ""); }, null);
}

// ---- Buttons --------------------------------------------------------------------------------------------
// called by PHONE_CB.onPlayerPressedButton
function realPress(pid, b, now) {
  var V = CAM_REAL[pid], p, d = PD(pid);
  if (!V || V.step !== 1 || !V.ui || now - (V.tap2 || 0) < 150) return;
  V.tap2 = now; V.ui.now = true; V.until = Math.max(V.until, now + PHONE_CONFIG.CAM_REAL_MS);
  p = V.opt.sns ? snsGet(V.opt.sns.id) : null;
  if (V.ph) { shellPress(V, b, now); return; }
  if (V.opt.sky) { skyZoom(V, b); return; }
  if (b === "prev" || b === "next") { if (p) snsRealMove(V, b === "next" ? 1 : -1); }
  else if (b === "like") { if (p) snsLike(pid, p); }
  else if (b === "reply") { if (p) { d.snsKeep = { view: "thread", tab: V.opt.sns.tab, idx: 0, cur: p.id, post: p.id, rep: 0, real: V.opt.feed }; V.opt.feed = false; camRealClose(pid); } }
  else if (b === "post") { if (V.opt.own) { d.snsKeep = null; d.snsDraft = V.opt.own; V.opt.back = "sns"; camRealClose(pid); } }
  else if (!V.movie) return;
  else if (b === "pause") moviePause(V, now);
  else if (b === "flow") movieFlowSwitch(V, now);
  else if (b === "back1") movieOne(V, -1, now);
  else if (b === "next1") movieOne(V, 1, now);
}

// ---- On the phone: a strip on the picture says that it can be seen for real, or how far it is -----------
// Returns how many boxes and labels it needs (0 or 1 each); draw = false only counts
function realStrip(ui, x, y, w, h, m, btn, draw) {
  var pid = ui.pid, why = realWhyNot(pid, m), vid = snsIsVideo(m), o = vid ? (vidTrack(m) || { cam: [null] }).cam[0] : camRealOk(m.real) ? m.real.o : null, p, s, em, z, ww;
  if (why && (!o || !camRealOn(pid))) return 0;                      // old picture: nothing to promise
  if (!draw) return 1;
  p = why ? camPos(pid) : null;
  s = why ? ui.t("FAR ", "遠い ") + (p ? Math.round(vid ? movieReach(vidTrack(m), p) : camFar(p, o)) : "?") + "m" : vid ? ui.t("REAL VIDEO", "本物の動画を見る") : ui.t("REAL PHOTO", "本物の写真を見る");
  em = snsEm(s); z = Math.min(0.038, (w - 0.045) / em); ww = em * z + 0.03;
  ui.part(x + w / 2 - ww / 2 - 0.004, y - h / 2 + 0.031, ww, 0.054, why ? "#3a4250" : "#1f6fe0", 0.021, 0.006, why ? "#3a4250" : "#1f6fe0", why ? null : vid ? ui.t("[REAL VIDEO] Real photos, frame by frame", "[REAL VIDEO] 本物の写真のコマで動画を見る") : ui.t("[REAL PHOTO] The game's own picture", "[REAL PHOTO] 本物の写真を全画面で見る"), why ? null : btn);
  ui.line(x + w / 2 - ww / 2 - 0.004, y - h / 2 + 0.031, z, s, "#ffffff", "center", em);
  return 1;
}
