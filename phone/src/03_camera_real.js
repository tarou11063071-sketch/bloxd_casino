// ============================================================================
// 03_camera_real.js  -  REAL PHOTO: the game itself draws the picture
// ----------------------------------------------------------------------------
// Bloxd has no screenshot API, but the client option gameCamera can stand still at any place with
// any direction and field of view. A photo remembers exactly that, so it can be looked at again in
// full screen with the real blocks, light, water and sky: no HUD, black bars, no phone.
//   after the shutter   the place as it is, for a moment (white fade = flash)
//   from GALLERY        the people of that moment stand there again (Person meshes with their own
//                       skin parts, only for the viewer); whoever is there now is hidden meanwhile
// A click, walking, crouching, getting hurt or CAM_REAL_MS ends it. The view, the tint and everybody
// who was hidden come back on every way out, also after the code was replaced (DB_CAM_VIEW = "real").
// Limits: blocks that changed since then look like now, and the game only draws what is near the
// player, so it works within CAM_REAL_DIST blocks. Farther away the calculated photo is shown.
// Videos are shown the same way, with a camera and people that move: 03_movie.js (opt.movie).
//   openRealPhoto(playerId, photo, opt)   for other apps too. true = it opened
// ============================================================================
var CAM_REAL = {};                 // player id -> open view
var CAM_REAL_REFUSED = false;      // the game does not take this camera: calculated photos only
var CAM_REAL_FADE = 200;           // ms until the fade covers the screen (the game's shortest)
var CAM_SKIN_PARTS = ["skin", "hat", "head", "eyebrows", "eyes", "back", "body", "legs", "shoes", "hands"];
var CAM_TINTS = { MONO: [0.55, 0.55, 0.55, 0.42], SEPIA: [0.55, 0.36, 0.14, 0.36], VIVID: [1, 0.62, 0.3, 0.07], SUNSET: [1, 0.5, 0.2, 0.12], NIGHT: [0.04, 0.55, 0.12, 0.36] };     // cameraTint: r, g, b, strength (0..1)

// Filters that change the light of the world itself: client options while the picture is open
var CAM_SCENES = { SUNSET: { skyLightColourOverride: "#ffb884", fogColourOverride: "#f0a878", skyBox: { type: "earth", inclination: 0.48, azimuth: 0.25, turbidity: 12, rayleigh: 3, luminance: 1 } } };

function camRound(v, n) { return Math.round(v * n) / n; }
// What the camera needs to stand there again. v = view of the finder / the selfie camera
function camRealShot(v) {
  var d = v.at(0, 0);
  return { o: v.o.map(function (q) { return camRound(q, 100); }), d: d.map(function (q) { return camRound(q, 10000); }), f: camRound(camAngle(v.at(0, -0.5), v.at(0, 0.5)), 10) };
}
// Everybody in the picture, for later: place, heading, skin parts (players) or type (mobs)
function camRealCast(ents, seen) {
  var out = [], people = 0, beasts = 0;
  for (var i = 0; i < ents.length; i++) {
    var e = ents[i];
    if (!seen[i] || (e.mob ? beasts >= PHONE_CONFIG.CAM_REAL_MOBS : people >= PHONE_CONFIG.CAM_REAL_PEOPLE)) continue;
    var w = { p: e.pos.map(function (q) { return camRound(q, 100); }), h: camRound(Math.atan2(e.fwd[0], e.fwd[1]), 100) };
    if (e.mob) {
      w.m = e.name; beasts++;
      try { var look = api.getMobSetting(e.id, "variation", true); if (look && look !== "default") w.v = look; } catch (x) {}
    } else { w.c = camSkin(e.id); w.s = camHash(e.id); if (e.held) w.i = e.held; people++; }
    out.push(w);
  }
  return out;
}
function camSkin(id) {
  var c = {};
  if (typeof api.getPlayerCosmetic !== "function") return c;
  for (var i = 0; i < CAM_SKIN_PARTS.length; i++) {
    var v = null;
    try { v = api.getPlayerCosmetic(id, CAM_SKIN_PARTS[i]); } catch (e) {}
    if (typeof v === "string" && v && !/_none$/.test(v)) c[CAM_SKIN_PARTS[i]] = v;         // "..._none" can not be used
  }
  return c;
}
function camRealOk(r) {
  var three = function (a) { return a && a.length === 3 && isFinite(a[0]) && isFinite(a[1]) && isFinite(a[2]); };
  return !!(r && three(r.o) && three(r.d) && r.f > 0.5 && r.f < 170);
}

function camRealOn(pid) {
  var d = PD(pid);
  if (d.camReal === undefined) d.camReal = dbGetP(pid, PHONE_CONFIG.DB_PHOTO_REAL) !== "off";
  return d.camReal && !CAM_REAL_REFUSED;
}
function camRealSet(pid, on) { PD(pid).camReal = on; dbSetP(pid, PHONE_CONFIG.DB_PHOTO_REAL, on ? "on" : "off"); if (on) { CAM_REAL_REFUSED = false; MOVIE_PATH = 0; MOVIE_NO_ANIM = false; } }
function camFar(a, b) { var x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2]; return Math.sqrt(x * x + y * y + z * z); }
// null = the photo can be shown for real, else the reason as text
function realPhotoWhyNot(pid, photo) {
  if (!camRealOn(pid)) return tl(pid, "Real view is off (/photo_real on).", "本物の表示はオフです (/photo_real on)。");
  if (!photo || !camRealOk(photo.real)) return tl(pid, "This photo was taken before the real view existed.", "この写真は古い形式なので、本物の表示はできません。");
  var p = camPos(pid), d = p ? camFar(p, photo.real.o) : 1e9;
  if (d > PHONE_CONFIG.CAM_REAL_DIST) return tl(pid, "Real view: go within " + PHONE_CONFIG.CAM_REAL_DIST + " blocks of the place (now " + Math.round(d) + ").", "本物の表示: 撮影場所の " + PHONE_CONFIG.CAM_REAL_DIST + "m 以内で見られます (今 " + Math.round(d) + "m)。");
  return null;
}

// opt: { live: the place as it is now, shot: for a screenshot (no black bars), ms, back: app that opens again, cam: { zoom, mode }, color: of the fade }
function openRealPhoto(pid, photo, opt) {
  opt = opt || {};
  var old = CAM_REAL[pid] || null;                                   // from post to post: the old picture stays until the fade covers it
  if (old && !(opt.sns && old.opt.sns && old.step === 1)) { camRealEnd(pid); old = null; }
  if (!opt.movie && !opt.sky && !opt.free && realPhotoWhyNot(pid, photo)) return false;        // a video was checked by openRealVideo
  var r = photo.real, now = Date.now(), f = Math.atan(Math.tan(r.f * Math.PI / 360) * (opt.shot ? 1 : PHONE_CONFIG.CAM_REAL_WIDER)) * 360 / Math.PI;
  var from = camPos(pid), far = !!from && (opt.sky || (opt.movie ? movieReach(opt.movie, from) : camFar(from, r.o)) > PHONE_CONFIG.CAM_REAL_LOAD), chunks = null, hold = far ? PHONE_CONFIG.CAM_REAL_LOAD_MS : 200;
  closePhone(pid, true);                                             // also ends the zoom lens
  dbSetP(pid, PHONE_CONFIG.DB_CAM_VIEW, "real");
  if (old && old.chunks) { chunks = old.chunks; old.chunks = null; }
  else if (far) {                                                    // the world around the player, 4 chunks wide (default: 2)
    chunks = [apiTry("getClientOption", pid, "minChunkAddDist")];
    pOpt(pid, "minChunkAddDist", [4, 4]);
  }
  var fade = { colour: opt.color || "#000000", outMs: CAM_REAL_FADE, holdMs: hold, inMs: 350 };
  try {
    if (opt.movie && movieFlow(pid) === "frames") movieStill(pid, opt.movie, 0, { transition: fade, hideHud: !opt.hud });
    else if (opt.movie) movieSend(pid, opt.movie, 0, PD(pid).vidRate === 2 ? 2 : 1, hold + 100, { transition: fade, hideHud: !opt.hud });
    else api.setClientOption(pid, "gameCamera", {
      mode: "fixed", position: r.o.slice(), lookDirection: r.d.slice(), fov: Math.max(1, Math.min(120, camRound(opt.fov || f, 10))), letterbox: !opt.shot, hideHud: !opt.hud,
      transition: fade
    });
  } catch (e) {
    CAM_REAL_REFUSED = true;
    PHONE_ERRORS.push("real photo: " + String(e && e.message || e));
    if (old) camRealEnd(pid);
    camResetView(pid);
    if (chunks) camChunksBack(pid, chunks[0]);
    camRealBack(pid, opt);
    return false;
  }
  var hp = camHealth(pid);
  CAM_REAL[pid] = { pid: pid, photo: photo, live: !!opt.live, opt: opt, at: now, cut: now + CAM_REAL_FADE + 50, until: now + (opt.ms || PHONE_CONFIG.CAM_REAL_MS), from: old ? old.from : from, hp: hp, chunks: chunks, ids: [], mobs: [], hidden: [], step: 0, old: old, ui: old ? old.ui : null, pause: null };
  if (old) { old.ui = null; if (CAM_REAL[pid].ui) CAM_REAL[pid].ui.now = true; }
  if (opt.movie) movieStart(CAM_REAL[pid], now, hold + 100);
  return true;
}
function camHealth(pid) { return typeof api.getHealth === "function" ? apiTry("getHealth", pid) : null; }

// The fade covers the screen: change the scene
function camRealStage(V) {
  var pid = V.pid, r = V.photo.real, tint = CAM_TINTS[V.photo.filter], selfie = V.photo.mode === "SELFIE", i;
  V.step = 1;
  if (V.old) { camRealClean(V.old); V.old = null; dbSetP(pid, "phone_mesh_ids", "[]"); }
  if (tint) {
    V.tint = [apiTry("getClientOption", pid, "cameraTint")];
    pOpt(pid, "cameraTint", tint.slice());
  }
  var scene = V.opt.sky ? CAM_SKY_SCENE : CAM_SCENES[V.photo.filter];
  V.scene = [];
  for (var key in scene) (function (k) {
    var was = apiTry("getClientOption", pid, k);
    if (psafe(function () { api.setClientOption(pid, k, scene[k]); return true; }, false)) V.scene.push([k, was]);
  })(key);
  if (PHONE_CONFIG.CAM_REAL_LIGHT) {                                  // light and shadows of the game, also when the player has them off
    V.light = [apiTry("getClientOption", pid, "lightingOverride")];
    pOpt(pid, "lightingOverride", true);
  }
  // the photographer is not in the photo; later nobody of today is
  if (V.opt.sky) { skyDraw(V); return; }
  if (!V.live || !selfie) camRealHide(V, pid, "opacity", 0);
  if (V.live) { if (V.opt.shell) shellOpen(V); return; }
  var ids = onlineIds(), mobs = camMobs();
  for (i = 0; i < ids.length; i++) if (ids[i] !== pid) camRealHide(V, ids[i], "canSee", false);
  for (i = 0; i < mobs.length && i < 300; i++) { var q = camPos(mobs[i]); if (q && camFar(q, r.o) < 100) camRealHide(V, mobs[i], "canSee", false); }
  for (i = 0; r.who && i < r.who.length; i++) camRealActor(V, r.who[i]);
  if (V.movie) movieCast(V);
  if (V.opt.shell) shellOpen(V);
  dbSetP(pid, "phone_mesh_ids", JSON.stringify(V.ids));              // a new code run can remove them
  PD(pid).savedMeshIds = null;
}
function camRealHide(V, id, key, value) {
  var was = psafe(function () { return typeof api.getOtherEntitySetting === "function" ? api.getOtherEntitySetting(V.pid, id, key) : null; }, null);
  if (was === value) return;                                         // somebody else hides this one: leave it
  if (was === null || was === undefined) was = key === "opacity" ? 1 : true;
  if (psafe(function () { api.setOtherEntitySetting(V.pid, id, key, value); return true; }, false)) V.hidden.push([id, key, was]);
}
// One person (or mob) of the photo, visible only for the viewer
function camRealActor(V, w) {
  if (!w || !w.p || w.p.length !== 3) return;
  if (w.m) {
    camRealMob(V, w, w.p, w.h || 0).forEach(function (q) { moviePut(q, w.p, w.h || 0, true); });
    return;
  }
  camRealPerson(V, w, w.p, w.h || 0);
}
// A real mob of the same kind that only the viewer sees: it stands still, nobody can hit it, it drops nothing. When the game gives
// none (too many mobs, a kind this world does not allow) it is made of boxes. List of [id, forward, up, right] for moviePut
function camRealMob(V, w, p, h) {
  var id = null, L = [], k = ["canSee", "canAttack"];
  try { id = api.attemptSpawnMob(w.m, p[0], p[1], p[2], { playSoundOnSpawn: false, variation: w.v || "default", physicsOpts: { width: 0.5, height: 0.8, collidesEntities: false } }); } catch (e) {}
  if (id === null || id === undefined) {
    camMobParts(w.m).forEach(function (b) {
      var y = b[1] - (PHONE_CONFIG.MESH_ANCHOR === "bottom" ? b[3] : 0), q = camRealMesh(V, "Box", { width: 2 * b[2], height: 2 * b[3], depth: 2 * b[4], diffuseColor: pColor(b[5]), emissiveColor: pColor(pShade(b[5], 0.25)) }, [p[0], p[1] + y, p[2]]);
      if (q !== null) L.push([q, b[0], y, b[6] || 0]);
    });
    return L;
  }
  CAM_COPY[id] = true;
  V.mobs.push(id);
  k.forEach(function (q) { apiTry("setTargetedPlayerSettingForEveryone", id, q, false, true); });
  psafe(function () {
    api.setMobSetting(id, "metaInfo", "phone");                      // a new code run finds and removes it (camCopySweep)
    api.setMobSetting(id, "onDeathItemDrops", []);
    api.setMobAiState(id, "disabled", null, { hold: true });
  }, null);
  pEnt(V.pid, id, "canSee", true);
  pEnt(V.pid, id, "lockHeadToBody", true);
  return [[id, 0, 0, 0]];
}
function camCopyEnd(L) { L.forEach(function (id) { delete CAM_COPY[id]; apiTry("despawnMob", id); }); }
function camCopySweep() { camCopyEnd(camMobs().filter(function (id) { try { return api.getMobSetting(id, "metaInfo") === "phone"; } catch (e) { return false; } })); }
// A player: Person mesh with the same skin. Mesh id or null
function camRealPerson(V, w, p, h) {
  var skin = w.c || {}, basic = {}, k;
  for (k in skin) if (/^(skin|head|eyebrows|eyes|body|legs|shoes)_\d/.test(skin[k])) basic[k] = skin[k];      // parts every world may use
  var id = camRealMesh(V, "Person", { size: 1, pose: "standing", textures: skin }, p, true);
  if (id === null) id = camRealMesh(V, "Person", { size: 1, pose: "standing", textures: basic }, p, true);
  if (id === null) id = camRealMesh(V, "Person", { size: 1, pose: "standing" }, p);
  if (id === null) return null;
  pEnt(V.pid, id, "lockHeadToBody", true);                    // the body turns too
  apiTry("setEntityRotation", id, 0, h, 0);
  if (w.i) camRealHand(id, w.i);
  return id;
}
function camRealHand(id, item) {                                     // the block in the hand (tools are no blocks), null: nothing
  try { if (item) api.updateEntityNodeMeshAttachment(id, "ArmRightMesh", "BloxdBlock", { blockName: item, size: 0.3 }, [0, -0.5, 0], [0, 0, 0]); else api.updateEntityNodeMeshAttachment(id, "ArmRightMesh", null); } catch (e) {}
}
function camRealMesh(V, type, opts, p, quiet) {
  if (PMESH_COUNT >= PHONE_CONFIG.TOTAL_MESH_LIMIT) return null;
  opts.hideDist = 200;                                               // it is seen from the camera, the player may be far away
  var id = null, make = function () { return api.attemptCreateMeshEntity(type, opts, ""); };
  if (quiet) { try { id = make(); } catch (e) { return null; } } else id = psafe(make, null);
  if (id === null || id === undefined) return null;
  PMESH_COUNT++;
  PMESH[id] = { id: id, pid: V.pid, btnId: null };
  V.ids.push(id);
  apiTry("setTargetedPlayerSettingForEveryone", id, "canSee", false);
  pEnt(V.pid, id, "canSee", true);
  apiTry("setTargetedPlayerSettingForEveryone", id, "canAttack", false);
  apiTry("setPosition", id, p[0], p[1], p[2]);
  return id;
}

// Fade out; the scene is put back when the screen is dark
function camRealClose(pid) {
  var V = CAM_REAL[pid], now = Date.now();
  if (!V || V.step === 2) return;
  if (V.step === 0) { camRealEnd(pid, true); return; }
  V.step = 2; V.end = now + CAM_REAL_FADE + 50;
  if (!psafe(function () { api.setClientOption(pid, "gameCamera", { mode: "default", transition: { colour: "#000000", outMs: CAM_REAL_FADE, holdMs: 150, inMs: 250 } }); return true; }, false)) camRealEnd(pid, true);
}
// Everything back at once. again = open the app it came from
function camRealEnd(pid, again) {
  var V = CAM_REAL[pid];
  if (!V) return;
  delete CAM_REAL[pid];
  if (V.step !== 2) pOpt(pid, "gameCamera", { mode: "default", blendInMs: 0 });
  realUiEnd(V);
  camRealClean(V);
  if (V.old) camRealClean(V.old);
  dbSetP(pid, PHONE_CONFIG.DB_CAM_VIEW, "");
  if (again) camRealBack(pid, V.opt, V.photo);
}
function camRealClean(V) {                                           // light, colors, people: as before
  var pid = V.pid;
  if (V.tint) pOpt(pid, "cameraTint", V.tint[0] || null);
  for (var s = 0; V.scene && s < V.scene.length; s++) camSceneBack(pid, V.scene[s][0], V.scene[s][1]);
  if (V.chunks) camChunksBack(pid, V.chunks[0]);
  if (V.light) pOpt(pid, "lightingOverride", typeof V.light[0] === "boolean" ? V.light[0] : null);
  var here = {}, L = onlineIds().concat(V.live ? [] : camMobs()), i;
  for (i = 0; i < L.length; i++) here[L[i]] = true;
  for (i = 0; i < V.hidden.length; i++) if (here[V.hidden[i][0]]) (function (q) { pEnt(pid, q[0], q[1], q[2]); })(V.hidden[i]);
  shellEnd(V);
  camCopyEnd(V.mobs); V.mobs = [];
  if (V.ids.length) { pDeleteList(V.ids); dbSetP(pid, "phone_mesh_ids", "[]"); }
}
function camChunksBack(pid, was) { pOpt(pid, "minChunkAddDist", was && was.length === 2 ? [was[0], was[1]] : [2, 2]); }
function camSceneBack(pid, key, was) { pOpt(pid, key, was === null || was === undefined ? (key === "skyBox" ? "default" : null) : was); }
// The last run of the code ended while a real photo was open: nobody knows who was hidden, so everybody is shown
function camRealRestore(pid) {
  pOpt(pid, "gameCamera", { mode: "default", blendInMs: 0 });
  pOpt(pid, "cameraTint", null);
  if (PHONE_CONFIG.CAM_REAL_LIGHT) pOpt(pid, "lightingOverride", null);
  for (var k in CAM_SCENES.SUNSET) camSceneBack(pid, k, null);
  for (var k2 in CAM_SKY_SCENE) camSceneBack(pid, k2, null);
  camChunksBack(pid, null);
  realUiOff(pid, null, "");
  var L = onlineIds().concat(camMobs());
  for (var i = 0; i < L.length; i++) (function (id) { pEnt(pid, id, id === pid ? "opacity" : "canSee", id === pid ? 1 : true); })(L[i]);
}
function camRealBack(pid, opt, photo) {
  if (!opt.back || !appOwned(pid, opt.back)) return;
  if (opt.feed && opt.sns && snsFeedReal(pid, snsGet(opt.sns.id), opt.sns)) return;      // it was opened from the big phone: back to it
  var s = opt.sns;
  if (opt.gal && galFeed(pid, opt.gal)) return;
  if (s && s.gal && opt.back === "gallery") {                        // the page of what was on the big phone
    if (vidsOf(pid).some(function (v) { return v.id === s.id; })) { opt.back = "video"; PD(pid).vidShow = { id: s.id }; } else photo = s;
  }
  PD(pid).snsNow = true;                                             // SNS: the list at this post, not the real pictures again
  var ph = openPhone(pid, opt.back);
  PD(pid).snsNow = false;
  if (!ph) return;
  if (opt.back === "camera" && opt.cam) {                            // same zoom and mode as before
    var st = camState(ph);
    st.mode = opt.cam.mode; st.zoom = opt.cam.zoom;
    if (st.zoom !== 1 || st.mode !== "PHOTO") camApplyLens(ph, Date.now());
  } else if (opt.back === "gallery" && photo) { ph.appState.gallery = { id: photo.id }; phoneRenderApp(ph); }
}
// Click while a real photo is open. true = the click is used up
function camRealClick(pid, alt) {
  var V = CAM_REAL[pid], now = Date.now();
  if (!V) return false;
  if (V.movie && alt && V.step === 1 && !(typeof api.isMobile === "function" && psafe(function () { return api.isMobile(pid); }, false))) {      // video: right click = pause (on touch screens a tap is a right click too: it ends there)
    if (now - (V.tap || V.at) > 300) { V.tap = now; moviePause(V, now); }
    return true;
  }
  if (Date.now() - V.at > 700) camRealClose(pid);                    // not the click that opened it
  return true;
}
function camRealTick(now) {
  for (var k in CAM_REAL) {
    var V = CAM_REAL[k], pid = V.pid;
    if (V.step === 0) { if (now >= V.cut) camRealStage(V); continue; }
    if (V.step === 2) { if (now >= V.end) camRealEnd(pid, true); continue; }
    var hp = camHealth(pid), p = camPos(pid);
    if (typeof hp === "number" && typeof V.hp === "number" && hp < V.hp - 0.01) { camRealEnd(pid); continue; }      // under attack: hands free at once
    V.hp = hp;
    var low = typeof api.isPlayerCrouching === "function" && psafe(function () { return api.isPlayerCrouching(pid); }, false) === true;
    if (now >= V.until || low && now - V.at > 700 || !p || !V.opt.sky && V.from && camFar(p, V.from) > 0.8) { V.opt.feed = false; camRealClose(pid); }
    else { if (V.movie) movieTick(V, now); if (V.opt.sky) skyTick(V, p, now); realUiTick(V, now); }
  }
}
