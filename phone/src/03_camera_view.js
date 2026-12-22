// ============================================================================
// 03_camera_view.js  -  CAMERA in full view: what you see is the photo
// ----------------------------------------------------------------------------
// CAMERA puts the phone away. The whole screen is the finder, looking around works as always:
//   left click    photo (sound + a short flash, the game goes on)
//   right click   zoom 1x > 2x > ... > 1x
//   crouch        menu on the phone (cammenu): PHOTO / VIDEO, selfie, filter, timer, flash, ALBUM, HOME, CLOSE
// VIDEO: left click = record, again = stop. REC [1/8] (seconds) and a bar at the top of the screen; then it plays in full screen (03_movie.js).
// On touch screens a button PHOTO appears (client option touchscreenActionButton), a tap zooms.
// Getting hurt ends it, so the hands are free. Zoom, texts and tint come back on every way out,
// also after the code was replaced (DB_CAM_VIEW and DB_CAM_HINT).
// Style "hand" (the normal one): a phone held sideways is around the picture (03_camera_hand.js). "view": only the picture and text.
// The finder inside the phone (03_camera_ui.js) is still there: /cam_style hand | view | phone
// ============================================================================
var CAM_VIEW = {};                 // player id -> { pid, camMode, lensOn, zoom, mode, at, low, hp, count, text, was, ... }
var CAM_STYLES = ["hand", "view", "phone"], CAM_VIEW_TEXTS = ["middleTextLower", "touchscreenActionButton", "middleTextTop", "customButtons"];
var CAM_VIEW_SELFIE_FOV = 60;

function camStyle(pid) {
  var d = PD(pid);
  if (d.camStyle === undefined) { var v = dbGetP(pid, PHONE_CONFIG.DB_CAM_STYLE); d.camStyle = CAM_STYLES.indexOf(v) >= 0 ? v : PHONE_CONFIG.CAM_STYLE; }
  return d.camStyle;
}
function camStyleSet(pid, v) { PD(pid).camStyle = v; dbSetP(pid, PHONE_CONFIG.DB_CAM_STYLE, v); }

function camViewOpen(pid, opt) {
  opt = opt || {};
  if (CAM_REAL[pid]) camRealEnd(pid);
  if (CAM_VIEW[pid]) camViewClose(pid);
  if (PHONES[pid]) closePhone(pid, true);
  var now = Date.now(), V = CAM_VIEW[pid] = { pid: pid, camMode: camLensMode(pid), lensOn: false, zoom: 1, mode: "PHOTO", at: now, low: camCrouch(pid), hp: camHealth(pid), count: null, say: null, text: null, was: {} };
  psafe(function () { api.setCameraZoom(pid, camZoomBase(pid)); }, null);      // first person
  for (var i = 0; i < CAM_VIEW_TEXTS.length; i++) (function (k) { V.was[k] = psafe(function () { return api.getClientOption(pid, k); }, null); })(CAM_VIEW_TEXTS[i]);
  dbSetP(pid, PHONE_CONFIG.DB_CAM_HINT, true);
  camViewTouch(pid);
  if (opt.selfie) camViewSelfie(V, true);
  else if (opt.zoom > 1) camViewZoom(V, opt.zoom);
  if (camStyle(pid) === "hand") psafe(function () { if (camHandOpen(V)) camHandTick(V, now); }, null);
  camViewText(V, now);
  return V;
}
function camViewTouch(pid) { psafe(function () { api.setClientOption(pid, "touchscreenActionButton", camVideoOn(pid) ? tl(pid, "RECORD", "録画") : tl(pid, "PHOTO", "撮影")); }, null); }
function camCrouch(pid) { return typeof api.isPlayerCrouching === "function" && psafe(function () { return api.isPlayerCrouching(pid); }, false) === true; }
function camViewClose(pid) {
  var V = CAM_VIEW[pid];
  if (!V) return;
  delete CAM_VIEW[pid];
  recStop(pid);                                                      // the video ends here; what is there gets saved
  if (V.flash) camViewTint(V, false);
  camHandEnd(V);
  camResetView(pid);
  for (var i = 0; i < CAM_VIEW_TEXTS.length; i++) camViewOption(pid, CAM_VIEW_TEXTS[i], V.was[CAM_VIEW_TEXTS[i]]);
  dbSetP(pid, PHONE_CONFIG.DB_CAM_HINT, "");
  if (PPD[pid]) PPD[pid].hudDirty = true;
}
function camViewOption(pid, key, v) { psafe(function () { api.setClientOption(pid, key, v === null || v === undefined ? (/^middleText/.test(key) ? "" : null) : v); }, null); }
// The last run of the code ended while the camera was open
function camViewRestore(pid) {
  if (!dbGetP(pid, PHONE_CONFIG.DB_CAM_HINT)) return;
  for (var i = 0; i < CAM_VIEW_TEXTS.length; i++) camViewOption(pid, CAM_VIEW_TEXTS[i], null);
  psafe(function () { api.setClientOption(pid, "cameraTint", null); }, null);
  dbSetP(pid, PHONE_CONFIG.DB_CAM_HINT, "");
}
function camViewMenu(pid) { var V = CAM_VIEW[pid], z = V ? V.zoom : 1; camViewClose(pid); var ph = openPhone(pid, "cammenu"); if (ph) ph.appState.cammenu.zoom = z; if (ph) phoneRenderApp(ph); }

// ---- Text at the bottom of the screen: the three controls and what is set ----
function camViewText(V, now) {
  var pid = V.pid, set = camSet(pid), jp = isJP(pid), max = camMaxNow(pid), video = camVideoOn(pid), R = CAM_REC[pid], head, color = "#ffffff";
  camViewTop(V, video && (!V.ph || recShown(pid)), R);
  if (V.ph) { camHandDraw(V, now); return; }                       // everything is on the phone in the hands
  if (V.say && now >= V.say.until) V.say = null;
  if (R) { head = recActive(pid) ? tl(pid, "RECORDING   (click = stop)", "録画しています   (クリックで終わり)") : tl(pid, "Saving the video ...", "動画を保存しています ..."); color = recActive(pid) ? "#ff6060" : "#80ff90"; }
  else if (V.count) { head = video ? tl(pid, "VIDEO IN ", "録画まで ") + V.count.n + tl(pid, "   (click = stop)", "   (クリックで中止)") : tl(pid, "PHOTO IN ", "撮影まで ") + V.count.n + tl(pid, "   (click = stop)", "   (クリックで中止)"); color = "#ffd83a"; }
  else if (V.say) { head = V.say.text; color = V.say.color; }
  else head = camZoomText(V.zoom) + "   " + (V.mode === "SELFIE" ? tl(pid, "SELFIE   ", "自撮り   ") : "") + (set.filter !== "NORMAL" ? camWord(pid, set.filter) + "   " : "") + (set.timer ? tl(pid, "TIMER ", "タイマー ") + set.timer + tl(pid, "s   ", "秒   ") : "") + tl(pid, "LEFT ", "のこり ") + camLeftNow(pid) + "/" + max;
  var help = V.mode === "SELFIE" ? tl(pid, "Left click: " + (video ? "RECORD" : "PHOTO") + "    Right click: end selfie    Crouch: MENU", "左クリック: " + (video ? "録画" : "撮影") + "    右クリック: 自撮りをやめる    しゃがむ: メニュー")
                                 : tl(pid, "Left click: " + (video ? "RECORD" : "PHOTO") + "    Right click: ZOOM    Crouch: MENU", "左クリック: " + (video ? "録画" : "撮影") + "    右クリック: ズーム    しゃがむ: メニュー");
  var key = head + "|" + help + "|" + jp;
  if (V.text === key) return;
  V.text = key;
  try { api.setClientOption(pid, "middleTextLower", [{ str: head + "\n", style: { color: color, fontSize: "22px", fontWeight: "700" } }, { str: help, style: { color: "#ffffff", fontSize: "16px" } }]); }
  catch (e) { psafe(function () { api.setClientOption(pid, "middleTextLower", head + "\n" + help); }, null); }
}
// Top of the screen in VIDEO mode: [MODE: VIDEO], while recording REC [3/8] [###-----]
function camViewTop(V, video, R) {
  var pid = V.pid, on = recShown(pid), s = !video ? "" : on ? recText(R) : R ? tl(pid, "SAVING ...", "保存中 ...") : "[MODE: VIDEO]", bar = R ? "  " + recBarOf(R) : "";
  if (V.top === s + bar) return;
  V.top = s + bar;
  try { api.setClientOption(pid, "middleTextTop", s ? [{ str: s, style: { color: on ? "#ff2828" : "#ffffff", fontSize: on ? "28px" : "20px", fontWeight: "700" } }, { str: bar, style: { color: "#ff8080", fontSize: "22px", fontWeight: "700" } }] : ""); }
  catch (e) { psafe(function () { api.setClientOption(pid, "middleTextTop", s + bar); }, null); }
}
function camViewSay(V, en, jp, color, ms) { V.say = { text: tl(V.pid, en, jp), color: color || "#ffffff", until: Date.now() + (ms || 1800) }; camViewText(V, Date.now()); }

// ---- Zoom and selfie ----
function camViewZoom(V, zoom) {
  var info = psafe(function () { return api.getPlayerFacingInfo(V.pid); }, null);
  V.zoom = zoom;
  camSetView(V, zoom, info && info.dir ? info.dir.slice() : [0, 0, 1]);      // does nothing to the view when the game refuses it; the photo is magnified anyway
}
// Selfie: the camera of the game stands in front of the face
function camViewSelfie(V, on) {
  var pid = V.pid, info = psafe(function () { return api.getPlayerFacingInfo(pid); }, null), p = camPos(pid);
  if (on) {
    if (!p) return;
    var d = info && info.dir || [0, 0, 1], l = Math.sqrt(d[0] * d[0] + d[2] * d[2]);
    V.face = l > 0.01 ? [d[0] / l, d[2] / l] : [0, 1];
    if (V.lensOn) { camResetView(pid); V.lensOn = false; }
    V.zoom = 1;
    if (camViewStand(V, p, 0)) V.mode = "SELFIE";
    else camViewSay(V, "Selfie does not work here", "自撮りはここでは使えません", "#ff8080");
    return;
  }
  V.mode = "PHOTO"; V.stand = null;
  camResetView(pid);
  psafe(function () { api.setCameraDirection(pid, [V.face[0], 0, V.face[1]]); }, null);
}
function camViewStand(V, p, blend) {
  var pid = V.pid, e = [p[0], p[1] + PHONE_CONFIG.EYE_HEIGHT, p[2]], far = 0.7;
  while (far < 2.3) {                                                  // not through a wall
    var n = blockAt(Math.floor(e[0] + V.face[0] * (far + 0.4)), Math.floor(e[1]), Math.floor(e[2] + V.face[1] * (far + 0.4)));
    if (n && !/^air$|water|tall grass|flower/i.test(n)) break;
    far += 0.2;
  }
  var o = [e[0] + V.face[0] * far, e[1] + 0.08, e[2] + V.face[1] * far], dir = camDir(o, [e[0], e[1] - 0.12, e[2]]);
  dbSetP(pid, PHONE_CONFIG.DB_CAM_VIEW, "fov");
  if (!psafe(function () { api.setClientOption(pid, "gameCamera", { mode: "fixed", position: o.slice(), lookDirection: dir.slice(), fov: V.ph || camStyle(pid) === "hand" ? Math.round(handSelfieFov() * 10) / 10 : CAM_VIEW_SELFIE_FOV, blendInMs: blend }); return true; }, false)) { camResetView(pid); return false; }
  V.stand = { p: p.slice(), o: o, dir: dir };
  return true;
}

// ---- Photo ----
function camViewShoot(V, now) {
  var pid = V.pid, set = camSet(pid), max = PHONE_CONFIG.CAM_MAX_PHOTOS;
  if (V.count) { V.count = null; camSound(pid, PHONE_CONFIG.CAM_SOUND_FOCUS, 0.5, 0.8); camViewSay(V, "Timer stopped", "タイマーを止めました", "#ffb060"); return; }
  if (CAM_REC[pid]) { recStop(pid, true); camViewText(V, now); return; }
  if (camVideoOn(pid)) { if (!vidLeft(pid)) { vidRoom(pid); camViewSay(V, "VIDEO ALBUM FULL  Crouch > ALBUM > VIDEO > delete one", "動画アルバムがいっぱい  しゃがむ > アルバム > ビデオ で消せます", "#ff8080", 3500); return; } }
  else if (!camLeft(pid)) { camSound(pid, PHONE_CONFIG.CAM_SOUND_FOCUS, 0.6, 0.6); camViewSay(V, "ALBUM FULL " + max + "/" + max + "  Crouch > ALBUM > delete one", "アルバムがいっぱい " + max + "/" + max + "  しゃがむ > アルバム で消せます", "#ff8080", 3500); return; }
  if (set.timer) { V.count = { end: now + set.timer * 1000, n: set.timer }; camSound(pid, PHONE_CONFIG.CAM_SOUND_COUNT, 0.7, 1); camViewText(V, now); return; }
  camViewTake(V, now);
}
// What the camera sees now: { v, ents, p } or null
function camViewSees(V, range) {
  var pid = V.pid, selfie = V.mode === "SELFIE", info = psafe(function () { return api.getPlayerFacingInfo(pid); }, null), p = camPos(pid), v;
  if (selfie) v = camLookView(V.stand.o, V.stand.dir, 2 * Math.tan(CAM_VIEW_SELFIE_FOV * Math.PI / 360));
  else {
    if (!info || !info.dir || !p) return null;
    v = camLookView((info.camPos || [p[0], p[1] + PHONE_CONFIG.EYE_HEIGHT, p[2]]).slice(), camDir([0, 0, 0], info.dir), 2 * (V.ph ? handHalf() : Math.tan(PHONE_CONFIG.CAM_FOV * Math.PI / 360)) / V.zoom);
  }
  var ents = camEntities(v.o, range, pid);
  for (var i = 0; i < ents.length; i++) if (ents[i].self) { if (selfie) ents[i].fwd = V.face.slice(); else ents[i].hide = true; }
  return { v: v, ents: ents, p: p || v.o };
}
function camViewTake(V, now) {
  var pid = V.pid, set = camSet(pid);
  if (camVideoOn(pid)) {
    recStart(pid, function () { return CAM_VIEW[pid] === V ? camViewSees(V, PHONE_CONFIG.CAM_VIDEO_RANGE) : null; }, { filter: set.filter, mode: V.mode, zoom: V.zoom, pos: camPos(pid) || [0, 0, 0], time: now }, now);
    V.say = null; camViewText(V, now);
    return;
  }
  var S = camViewSees(V, PHONE_CONFIG.CAM_RANGE), v = S && S.v, ents = S && S.ents;
  if (!S) return;
  var job = camNewJob({ o: v.o, at: v.at, locate: v.locate, w: PHONE_CONFIG.CAM_COLS, h: PHONE_CONFIG.CAM_ROWS, range: PHONE_CONFIG.CAM_RANGE, ents: ents, flash: set.flash });
  camJobAdd(pid, job, { filter: set.filter, mode: V.mode, zoom: V.zoom, pos: S.p, time: now, real: camRealShot(v) });
  camSound(pid, PHONE_CONFIG.CAM_SOUND_SHUTTER, 1, 1);
  V.press = now + 160;
  camViewTint(V, true, set.flash ? [1, 1, 1, 0.55] : [0, 0, 0, 0.6], now);
  camViewSay(V, "PHOTO!  saving ...", "撮影しました  保存中 ...", "#80ff90", 6000);
}
function camViewTint(V, on, tint, now) {
  if (!on) { var was = V.flash.was; V.flash = null; psafe(function () { api.setClientOption(V.pid, "cameraTint", was || null); }, null); return; }
  if (!V.flash) V.flash = { was: psafe(function () { return api.getClientOption(V.pid, "cameraTint"); }, null) };
  V.flash.end = now + 100;
  psafe(function () { api.setClientOption(V.pid, "cameraTint", tint); }, null);
}

// ---- Clicks and tick. camViewClick: true = the click is used up ----
function camViewClick(pid, alt) {
  var V = CAM_VIEW[pid], now = Date.now(), d;
  if (!V) return false;
  d = PD(pid);
  if (now - V.at < 400 || now - d.lastClick < PHONE_CONFIG.CLICK_COOLDOWN_MS) return true;      // not the click that opened it
  d.lastClick = now;
  if (!alt) { camViewShoot(V, now); return true; }
  camSound(pid, PHONE_CONFIG.CAM_SOUND_FOCUS, 0.4, 1.2);
  V.say = null;
  if (V.mode === "SELFIE") camViewSelfie(V, false);
  else camViewZoom(V, camNext(CAM_ZOOMS, V.zoom));
  camViewText(V, now);
  return true;
}
function camViewTick(now) {
  for (var k in CAM_VIEW) (function (V) {
    var pid = V.pid, p = camPos(pid), hp = camHealth(pid), low = camCrouch(pid);
    if (!p) { camViewClose(pid); return; }
    if (typeof hp === "number" && typeof V.hp === "number" && hp < V.hp - 0.01) { camViewClose(pid); camSay(pid, "Closed: you got hurt.", "ダメージを受けたのでカメラを閉じました。", "#ffb060"); return; }
    V.hp = hp;
    if (low && !V.low && now - V.at > 400) { camViewMenu(pid); return; }
    V.low = low;
    if (V.flash && now >= V.flash.end) camViewTint(V, false);
    if (V.stand && camFar(p, V.stand.p) > 0.2 && !camViewStand(V, p, 120)) { V.mode = "PHOTO"; V.stand = null; }
    if (V.ph) psafe(function () { camHandTick(V, now); }, null);
    if (V.count) {
      var n = Math.ceil((V.count.end - now) / 1000);
      if (n <= 0) { V.count = null; camViewTake(V, now); }
      else if (n !== V.count.n) { V.count.n = n; camSound(pid, PHONE_CONFIG.CAM_SOUND_COUNT, 0.7, n === 1 ? 1.5 : 1); }
    }
    camViewText(V, now);
  })(CAM_VIEW[k]);
}

// ---- Menu on the phone: opened by crouching. Not an app of its own (part of CAMERA) ----
APP_REGISTRY.cammenu = {
  id: "cammenu", part: "camera", name: "CAMERA", jp: "カメラ", iconColor: "#c4cad4", price: 0,
  render: function (pid, ui) {
    var st = ui.state, t = ui.t, set = camSet(pid), max = camMaxNow(pid), left = camLeftNow(pid), video = camVideoOn(pid), B = [], k;
    if (!st.zoom) st.zoom = 1;
    var b = function (x, y, wd, h, color, text, id, name, sign) { ui.button(x, y, wd, h, color, text, id, name); B.push([x, y, h * 0.42, sign, wd * 0.85]); };
    var w = function (en, jp, kata) { return t(en, lettersOn(pid) ? kata : jp); };      // block letters have no kanji
    ui.block(0, 0.482, 0.56, 0.07, "#26262c", (video ? t("Videos left: ", "あと録画できる本数: ") : t("Photos left: ", "あと撮れる枚数: ")) + left + "/" + max, 0.012, w("LEFT ", "残り ", "ノコリ ") + left + "/" + max);
    var kind = function (x, id, on, en, jp) {
      var c = on ? (id === "video" ? "#b42a2a" : "#2a6ae0") : "#2a2f38", s = "[MODE: PHOTO / VIDEO]  " + (on ? t("now: ", "いま: ") : t("click: ", "クリックで ")) + en;
      if (textOn(pid) || lettersOn(pid)) b(x, 0.385, 0.276, 0.1, c, s, "kind:" + id, t(en, jp), en);
      else snsBtn(ui, x, 0.385, 0.276, 0.1, c, "#ffffff", en, jp, s, "kind:" + id);                                     // no words on the screen: name tags, their boxes are needed for the other buttons
    };
    kind(-0.142, "photo", !video, "PHOTO", w("PHOTO", "写真", "シャシン")); kind(0.142, "video", video, "VIDEO", w("VIDEO", "動画", "ビデオ"));
    if (video) b(0, 0.25, 0.56, 0.14, "#e01e1e", t("[RECORD] Full view", "[録画する] 画面全体がカメラになります"), "go", w("RECORD", "録画する", "ロクガ スル"), "REC");
    else b(0, 0.25, 0.56, 0.14, "#1f8a48", t("[TAKE PHOTOS] Full view", "[撮影する] 画面全体がカメラになります"), "go", w("TAKE PHOTOS", "撮影する", "サツエイ スル"), "PHOTO");
    b(-0.142, 0.095, 0.276, 0.13, "#6a3ab8", t("[SELFIE] You from the front", "[自撮り] 自分を正面から写す"), "selfie", w("SELFIE", "自撮り", "ジドリ"), "SELF");
    b(0.142, 0.095, 0.276, 0.13, "#2a6ae0", t("[ALBUM] Your photos", "[アルバム] 撮った写真を見る"), "gallery", t("ALBUM", "アルバム"), "ALBUM");
    b(-0.142, -0.055, 0.276, 0.13, PCOL.GREY, t("[FILTER] ", "[フィルター] ") + camWord(pid, set.filter), "filter", w(set.filter, "色 " + camWord(pid, set.filter), "イロ " + camWord(pid, set.filter)), set.filter);
    b(0.142, -0.055, 0.276, 0.13, PCOL.GREY, t("[ZOOM] ", "[ズーム] ") + camZoomText(st.zoom), "zoom", t("ZOOM ", "ズーム ") + camZoomText(st.zoom), camZoomText(st.zoom).toUpperCase());
    b(-0.142, -0.205, 0.276, 0.13, set.timer ? "#8a5a10" : PCOL.GREY, t("[TIMER] ", "[タイマー] ") + (set.timer ? set.timer + t(" s", " 秒") : "OFF"), "timer", t("TIMER ", "タイマー ") + (set.timer || "OFF"), "T " + (set.timer || "OFF"));
    b(0.142, -0.205, 0.276, 0.13, set.flash ? "#8a5a10" : PCOL.GREY, t("[FLASH] ", "[フラッシュ] ") + (set.flash ? "ON" : "OFF"), "flash", t("FLASH ", "フラッシュ ") + (set.flash ? "ON" : "OFF"), "F " + (set.flash ? "ON" : "OFF"));
    ui.block(0, -0.4, 0.56, 0.2, "#14161c", t("Left click = " + (video ? "record" : "photo") + ", right click = zoom, crouch = this menu", "左クリック = " + (video ? "録画" : "撮影") + "、右クリック = ズーム、しゃがむ = このメニュー"), 0.012, null);
    var H = [video ? w("LEFT CLICK: RECORD", "左クリック: 録画", "クリック ロクガ") : w("LEFT CLICK: PHOTO", "左クリック: 撮影", "クリック サツエイ"), t("RIGHT CLICK: ZOOM", "右クリック: ズーム"), t("CROUCH: MENU", "しゃがむ: このメニュー")];
    if (lettersOn(pid)) ui.label(0, -0.4, 0.5, 0.1, H[0], "#14161c", "#ffffff");
    else if (labelsOn(pid)) for (k = 0; k < 3; k++) ui.label(0, -0.338 - k * 0.062, 0.54, 0.056, H[k], "#14161c", "#ffffff");
    for (k = 0; k < B.length; k++) ui.sign(B[k][0], B[k][1], Math.min(0.06, B[k][2]), B[k][3], "#ffffff", { maxW: B[k][4] });
    ui.hud(["MODE: " + (video ? "VIDEO" : "PHOTO"), video ? t("RECORD = the whole screen is the camera", "録画する = 画面全体がカメラになります") : t("TAKE PHOTOS = the whole screen is the camera", "撮影する = 画面全体がカメラになります"), video ? t("Left click: record, again: stop", "左クリック: 録画、もう一度: 終わり") : t("Left click: photo", "左クリック: 撮影"), t("Right click: zoom", "右クリック: ズーム"), t("Crouch: this menu", "しゃがむ: このメニュー"), (video ? t("Videos left: ", "動画ののこり: ") : t("Photos left: ", "のこり: ")) + left + "/" + max]);
  },
  onClick: function (pid, btn, ui) {
    var st = ui.state, set = camSet(pid);
    if (btn === "go" || btn === "selfie") { camViewOpen(pid, { zoom: st.zoom, selfie: btn === "selfie" }); return false; }
    if (btn === "gallery") {
      if (PD(pid).apps.indexOf("gallery") < 0) { camSay(pid, "GALLERY is not installed (App Store).", "アルバムが入っていません (ストアで入手できます)。", "#ff8080"); return false; }
      PHONES[pid].appState.gallery = {};
      ui.open("gallery");
      return false;
    }
    if (btn === "kind:photo" || btn === "kind:video") PD(pid).camVideo = btn === "kind:video";
    if (btn === "zoom") st.zoom = camNext(CAM_ZOOMS, st.zoom);
    if (btn === "filter") set.filter = camNext(CAM_FILTERS, set.filter);
    if (btn === "timer") set.timer = camNext(CAM_TIMERS, set.timer);
    if (btn === "flash") set.flash = !set.flash;
    camSetSave(pid);
    return true;
  }
};
