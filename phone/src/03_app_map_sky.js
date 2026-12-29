// ============================================================================
// 03_app_map_sky.js  -  SKY PHOTO: the map as the game itself draws it
// ----------------------------------------------------------------------------
// The camera of the game (client option gameCamera) stands high above the player and looks straight down, north (+Z) is up:
// real blocks, water, trees, shadows and people, full screen, live. One can walk meanwhile, the picture comes along.
// It is one more kind of real picture (03_camera_real.js), so the fade, the way back and every emergency exit are the same:
// a click, crouching or getting hurt ends it. J / K (buttons on touch screens) = nearer / higher.
// Only the own place has a name tag, SKY_NEAR blocks below the camera, on the line from the camera to the player: always the same size.
// The game draws only the world near the player, so far away there is just sky color.
// ============================================================================
var SKY_FOV = 70, SKY_LEAN = 0.02, SKY_NEAR = 10;             // degrees; exactly straight down has no "up"; blocks
var CAM_SKY_SCENE = { fogChunkDistanceOverride: 24 };       // no fog between the camera and the ground

function skyShot(at, ground, zoom) {                        // camera for a place: { o, d, f, tall: height above the ground }
  var tall = PHONE_CONFIG.MAP_SKY[zoom] / 2 / Math.tan(SKY_FOV * Math.PI / 360), l = Math.sqrt(1 + SKY_LEAN * SKY_LEAN);
  return { o: [camRound(at[0], 100), camRound(ground + tall, 100), camRound(at[2] - tall * SKY_LEAN, 100)], d: [0, -1 / l, SKY_LEAN / l], f: SKY_FOV, tall: tall };
}
function skyGround(x, z, y) { var q = mapColumn(Math.floor(x), Math.floor(z), Math.floor(y), null); return q && !q.empty ? q.h + 1 : y; }
function skySize(pid) { var z = PD(pid).skyZoom; return z === undefined ? 1 : z; }
function openSky(pid) {                                     // the picture follows the player
  var me = camPos(pid), s = { zoom: skySize(pid), at: 0 };
  if (!me) return false;
  s.c = [me[0], me[2]]; s.g = skyGround(me[0], me[2], me[1]);
  s.shot = skyShot(me, s.g, s.zoom);
  if (openRealPhoto(pid, { mode: "SKY", filter: "NORMAL", real: s.shot }, { live: true, sky: s, shot: true, hud: true, back: "map", ms: PHONE_CONFIG.MAP_SKY_MS })) return true;
  pmsg(pid, tl(pid, "[MAP] The game does not take this camera.", "[マップ] ゲームがこのカメラを受け付けませんでした。"), "#ff8080");
  return false;
}
function skyTop(V) {
  var s = V.opt.sky, n = PHONE_CONFIG.MAP_SKY[s.zoom];
  return tl(V.pid, "SKY PHOTO  " + n + "m   click = back", "航空写真  縦" + n + "m   クリック = 戻る");
}
function skyCamera(V, ms) {
  var s = V.opt.sky;
  s.shot = skyShot([s.c[0], 0, s.c[1]], s.g, s.zoom);
  pOpt(V.pid, "gameCamera", { mode: "fixed", position: s.shot.o.slice(), lookDirection: s.shot.d.slice(), fov: s.shot.f, letterbox: false, hideHud: false, blendInMs: ms });
}
function skyZoom(V, b) {
  var s = V.opt.sky, z = Math.max(0, Math.min(PHONE_CONFIG.MAP_SKY.length - 1, s.zoom + (b === "out" ? 1 : b === "in" ? -1 : 0)));
  if (z === s.zoom) return;
  s.zoom = PD(V.pid).skyZoom = z;
  skyCamera(V, 300); skyDraw(V);
}
// Where a name tag has to be: { p: place in the world, far: it is outside the picture }. up: this much higher on the screen (1 = half the screen)
function skySpot(s, x, y, z, up) {
  var o = s.shot.o, T = Math.tan(SKY_FOV * Math.PI / 360), deep = Math.max(1, o[1] - y), sx = (x - o[0]) / deep / T, sy = ((z - o[2]) / deep - SKY_LEAN) / T, k = Math.max(Math.abs(sx) / 1.35, Math.abs(sy) / 0.86);
  if (k > 1) { sx /= k; sy /= k; }
  sy += k > 1 ? 0 : up || 0;
  return { p: [o[0] + sx * T * SKY_NEAR, o[1] - SKY_NEAR, o[2] + (sy * T + SKY_LEAN) * SKY_NEAR], far: k > 1 };
}
function skyTag(V, spot, text, color, size) {               // name tag with a colored plate; size: part of the height of the screen
  var up = phoneTextCfg(V.pid).up, id = camRealMesh(V, "Box", { width: 0.01, height: 0.01, depth: 0.01, diffuseColor: pColor("#000000") }, [spot.p[0], spot.p[1] - up, spot.p[2]]);
  if (id === null) return null;
  var px = Math.round(size * 2 * Math.tan(SKY_FOV * Math.PI / 360) * SKY_NEAR / phoneTextCfg(V.pid).k);
  if (phoneTextCfg(V.pid).mode !== 2) pEnt(V.pid, id, "opacity", 0);      // 2: the text would go too
  tagSend(V.pid, id, [{ str: " " + text + " ", style: { color: "#ffffff", fontSize: px + "px", fontWeight: "700" } }], color);
  return id;
}
function skyDraw(V) {                                       // the tag again: another zoom, or the picture moved on
  var pid = V.pid, s = V.opt.sky, me = camPos(pid) || V.from, q;
  pDeleteList(V.ids); V.ids = [];
  q = skySpot(s, me[0], me[1], me[2], -0.08);
  s.me = skyTag(V, q, tl(pid, "You", "自分"), "#1a5fd0", 0.03); s.key = "";
  dbSetP(pid, "phone_mesh_ids", JSON.stringify(V.ids));     // a new code run can remove them
  PD(pid).savedMeshIds = null;
}
function skyTick(V, me, now) {
  var s = V.opt.sky, half = PHONE_CONFIG.MAP_SKY[s.zoom] / 2, q, k;
  if (now < s.at) return;
  s.at = now + 100;
  if (Math.abs(me[0] - s.c[0]) > half * 0.5 || Math.abs(me[2] - s.c[1]) > half * 0.5) {      // walked towards the edge: the camera glides after
    s.c = [me[0], me[2]]; s.g = skyGround(me[0], me[2], me[1]);
    skyCamera(V, 600); skyDraw(V);
    return;
  }
  q = skySpot(s, me[0], me[1], me[2], -0.08); k = q.p.map(function (v) { return Math.round(v * 50); }).join();
  if (s.me === null || k === s.key) return;
  s.key = k;
  apiTry("setPosition", s.me, q.p[0], q.p[1] - phoneTextCfg(V.pid).up, q.p[2]);
}
