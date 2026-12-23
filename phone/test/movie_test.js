// phone/test/movie_test.js - REAL VIDEO: track of camera and people, full screen, loop, pause, everything back.
//   node build.js && node test/movie_test.js        (FILE=... tests another file)
const fs = require("fs"), path = require("path"), vm = require("vm");
const code = fs.readFileSync(process.env.FILE || path.join(__dirname, "..", "dist_world_code.js"), "utf8");
let snsHud = false, clock = 1766000000000, nextId = 1, refusePath = 0, refuseCam = false, refuseAnim = false, mobile = false;
const steps = [], errors = [], chat = [], db = {}, lobby = {}, meshes = new Map(), opt = {}, cams = [], set = {}, crouch = {}, hp = {}, hand = {};
const pos = {}, facing = {}, mobs = {}, names = { p1: "Taro", p2: "Hanako", p3: "Ken", p4: "Mio" };
const three = (a) => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite), unit = (a) => three(a) && Math.abs(Math.hypot(...a) - 1) < 0.002, key = (p, id, k) => p + ">" + id + "." + k;
const NODES = ["TorsoNode", "HeadMesh", "ArmRightMesh", "ArmLeftMesh", "LegLeftMesh", "LegRightMesh"];
const api = {
  attemptCreateMeshEntity(type, o) { if (meshes.size >= 400) return null; if (type === "Box" && !(o.width > 0 && o.height > 0 && o.depth > 0)) throw new Error("bad box"); const id = nextId++; meshes.set(id, { type, o, pos: null, rot: 0, everyone: true, anim: null, node: null }); return id; },
  setPosition(id, x, y, z) { if (![x, y, z].every(Number.isFinite)) throw new Error("NaN"); meshes.get(id).pos = [x, y, z]; }, setEntityRotation(id, a, b, c) { if (![a, b, c].every(Number.isFinite)) throw new Error("NaN rotation"); meshes.get(id).rot = b; },
  deleteMeshEntity(id) { if (!meshes.delete(id)) throw new Error("delete missing " + id); },
  setTargetedPlayerSettingForEveryone(id, k, v) { if (k === "canSee") meshes.get(id).everyone = v; }, setOtherEntitySetting(p, id, k, v) { if (!pos[id] && !mobs[id] && !meshes.has(id)) throw new Error("nobody " + id); set[key(p, id, k)] = v; }, getOtherEntitySetting: (p, id, k) => (set[key(p, id, k)] === undefined ? (k === "opacity" ? 1 : k === "canSee" ? true : null) : set[key(p, id, k)]),
  animateEntity(id, a, from, speed) {
    if (refuseAnim) throw new Error("no animation"); if (meshes.get(id).type !== "Person") throw new Error("animated " + meshes.get(id).type);
    if (a) { if (!(a.animationDurationMs > 0) || !(speed > 0)) throw new Error("bad animation"); for (const n in a.nodeAnimations) { if (!NODES.includes(n)) throw new Error("node " + n); const T = a.nodeAnimations[n].timeline; if (T[0].timeFraction !== 0 || T[T.length - 1].timeFraction !== 1 || !T.every((q) => three(q.rotation))) throw new Error("bad timeline"); } }
    const N = a && a.nodeAnimations, still = !!a && Object.keys(N).every((n) => new Set(N[n].timeline.map((q) => q.rotation.join())).size === 1), m = meshes.get(id);
    m.still = still; m.anim = a ? (!a.loop ? "swing" : still || a.animationDurationMs === 3000 ? null : "walk" + a.animationDurationMs) : null; if (a) { m.head = N.HeadMesh.timeline[0].rotation[0]; m.low = !!N.TorsoNode; m.air = N.LegLeftMesh.timeline[0].rotation[0] === 0.4; m.calls = (m.calls || 0) + 1; }
  },
  updateEntityNodeMeshAttachment(id, node, type, o) { if (type !== null && !(type === "BloxdBlock" && o.blockName)) throw new Error("bad item"); meshes.get(id).node = type ? o.blockName : null; },
  getPlayerDbValue: (p, k) => (db[p + k] === undefined ? null : db[p + k]), setPlayerDbValue(p, k, v) { db[p + k] = v; }, getLobbyDbValue: (k) => (lobby[k] === undefined ? null : lobby[k]), setLobbyDbValue(k, v) { lobby[k] = v; }, getPlayerDbId: (p) => "DB_" + p,
  sendMessage(p, t) { chat.push(p + ": " + (typeof t === "string" ? t : JSON.stringify(t))); }, broadcastMessage() {}, getEntityName: (p) => names[p] || "", getPlayerIds: () => Object.keys(pos), getMobIds: () => Object.keys(mobs), getPosition(p) { const q = pos[p] || (mobs[p] && mobs[p].pos); if (!q) throw new Error("gone " + p); return q.slice(); },
  getPlayerFacingInfo: (p) => ({ camPos: [pos[p][0], pos[p][1] + 1.6, pos[p][2]], dir: facing[p] || [0, 0, 1] }), getHeldItem: (p) => (hand[p] ? { name: hand[p] } : null), setBlock() {}, configureShopCategory() {}, createShopItem() {}, getItemSlot: () => ({ name: "Smartphone" }),
  getBlock: (x, y, z) => (y < 5 ? "Grass Block" : z === 30 && y < 12 ? "Red Concrete" : "Air"), getHealth: (p) => (hp[p] === undefined ? 100 : hp[p]), isPlayerCrouching: (p) => !!crouch[p], isMobile: () => mobile, setCameraZoom() {}, getInventoryItemAmount: () => 0, removeItemName() {}, setCameraDirection() {}, playSound(p, n, v, r, o) { if (/^step_/.test(n)) { if (!(v > 0 && v <= 1) || !three(o.playerIdOrPos)) throw new Error("bad step"); steps.push([clock, p, n, v, o.playerIdOrPos]); } },
  getEntityType: (id) => (mobs[id] ? mobs[id].type : "Player"), getPlayerCosmetic: (p, part) => (part === "body" ? "body_1_" + p[1] : null), getClientOption: (p, k) => (opt[p + k] === undefined ? (k === "playerZoom" ? 0 : null) : opt[p + k]),
  setClientOption(p, k, v) {
    if (!pos[p]) throw new Error("no player");
    if (k === "gameCamera") {
      if (refuseCam && v.mode !== "default") throw new Error("no camera"); if (v.mode === "path" && refusePath > 0) { refusePath--; throw new Error("no path"); }
      if (!["default", "fixed", "path"].includes(v.mode)) throw new Error("mode " + v.mode);
      if (v.mode === "fixed" && !(three(v.position) && unit(v.lookDirection) && v.fov >= 1 && v.fov <= 120)) throw new Error("bad fixed " + JSON.stringify(v));
      if (v.mode === "path") { const K = v.keyframes; if (!(K.length >= 2 && K[0].timeMs === 0 && K.every((q, i) => three(q.position) && unit(q.lookDirection) && q.fov >= 1 && q.fov <= 120 && (!i || q.timeMs > K[i - 1].timeMs)))) throw new Error("bad path " + JSON.stringify(K.slice(0, 3))); }
      const t = v.transition; if (t && !(t.outMs >= 200 && t.inMs >= 200 && t.holdMs <= 5000)) throw new Error("bad transition");
      if (v.mode !== "default" && !((v.hideHud || v.mode === "fixed" || ctx.CAM_REAL[p] && ctx.CAM_REAL[p].opt.hud || snsHud) && v.letterbox) && !/zoom|fov/.test(db[p + "phone_cam_view"] || "")) throw new Error("bars and HUD");
      cams.push(Object.assign({ at: clock, p }, v));
    }
    opt[p + k] = v;
  }
};
process.on("uncaughtException", (e) => { console.log("STOPPED: " + e.stack.split("\n").slice(0, 3).join("\n") + "\n" + [...new Set(errors)].slice(0, 30).join("\n")); process.exit(1); });
const outer = () => [].concat(...Object.values(ctx.OUTS).map((o) => o.chrome));                       // what the others see of a phone in use (03_outside.js)
const inner = () => [...meshes].filter(([id]) => !outer().includes(id)).map((q) => q[1]);              // everything else: only for its owner
let ctx; const boot = () => { ctx = { api, Math, Date: { now: () => clock }, console, JSON, PHONE_DEBUG: (e) => errors.push(e.stack || String(e)) }; vm.createContext(ctx); vm.runInContext(code, ctx); ctx.PHONE_CONFIG.SNS_REAL_FEED = false; ctx.PHONE_CONFIG.SNS_REAL_AFTER_POST = false; ctx.PHONE_CONFIG.CAM_MOVIE_FLOW = "smooth"; };
const check = (c, l) => { if (!c) errors.push("CHECK FAILED: " + l); }, tick = (ms) => { for (let t = 0; t < ms; t += 50) { clock += 50; ctx.tick(50); } }, click = (alt, p) => ctx.onPlayerClick(p || "p1", !!alt, 0, 0, 0, null, null);
const cam = () => cams[cams.length - 1] || { mode: "none" }, real = () => ctx.CAM_REAL.p1, ph = () => ctx.PHONES.p1, press = (b) => { tick(350); ctx.phonePressBtn("p1", b); }, people = () => [...meshes.values()].filter((m) => m.type === "Person"), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), says = (r, n) => chat.slice(n || 0).some((c) => r.test(c));
const join = (p, at) => { pos[p] = at; db[p + "phone_lang_ok"] = true; db[p + "phone_letters"] = "off"; db[p + "phone_far"] = "on,0,2"; ctx.onPlayerJoin(p); tick(100); };
const normal = (what) => { check((cam() || { mode: "default" }).mode === "default" && !real() && !db.p1phone_cam_view && !opt.p1cameraTint && !opt.p1lightingOverride, what + ": normal view " + (cam() || {}).mode); for (const id of [...Object.keys(pos), ...Object.keys(mobs)]) check(id === "p1" ? api.getOtherEntitySetting("p1", id, "opacity") === 1 : api.getOtherEntitySetting("p1", id, "canSee") !== false, what + ": " + id + " is visible"); check(!people().length, what + ": the people of the video are gone"); if (!ph()) check(meshes.size === 0 && ctx.PMESH_COUNT === 0, what + ": no mesh left " + meshes.size); };
// where the camera of the player is at a time (what the game draws)
const flown = (c, t) => { const K = c.keyframes, s = t - c.at - (c.transition ? c.transition.outMs : 0); let i = 0; while (i < K.length - 2 && K[i + 1].timeMs <= s) i++; const f = Math.max(0, Math.min(1, (s - K[i].timeMs) / (K[i + 1].timeMs - K[i].timeMs))); return { p: K[i].position.map((v, q) => v + (K[i + 1].position[q] - v) * f), d: K[i].lookDirection.map((v, q) => v + (K[i + 1].lookDirection[q] - v) * f) }; };
boot(); join("p1", [0.5, 5, 0.5]); join("p2", [4, 5, 9]); join("p3", [0, 5, 60]); mobs.m1 = { type: "Pig", pos: [-3, 5, 10] }; hand.p2 = "Oak Planks";

// ---- 1) recording: a walk with a turning head, somebody runs, jumps, hits and changes the block in the hand ------------------------
const truth = [];
{
  ctx.PPD.p1.camVideo = true; ctx.openPhone("p1", "camera"); tick(600); click(); const t0 = clock;
  for (let i = 0; clock - t0 < 7900 && ctx.CAM_VIEW.p1; i++) {
    const a = 0.5 * Math.sin(i * 0.04), b = 0.1 * Math.sin(i * 0.07); facing.p1 = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)]; pos.p1 = [0.5 + i * 0.03, 5, 0.5 + i * 0.05];
    pos.p2 = [4 - (i > 40 ? (i - 40) * 0.12 : 0), 5 + (i > 60 && i < 75 ? 1.2 * Math.sin((i - 60) / 15 * Math.PI) : 0), 9 + i * 0.03]; facing.p2 = i > 110 && i < 130 ? [-0.8, 0.6, 0] : i > 40 ? [-1, 0, 0.2] : [0, 0, -1]; crouch.p2 = i > 130 && i < 145; mobs.m1.pos = [-3 + i * 0.03, 5, 10]; if (i === 80) hand.p2 = "Stone"; if (i === 100) click(false, "p2");
    truth.push({ t: clock - t0, cam: [pos.p1[0], 6.6, pos.p1[2]], dir: facing.p1.slice(), p2: pos.p2.slice() }); tick(50);
  }
  check(ctx.CAM_REC.p1 && !real(), "still recording"); tick(200); check(real() && real().movie && !ph() && !ctx.CAM_VIEW.p1, "the end: the real video starts"); check(cam().mode === "path" && cam().transition && cam().transition.outMs === 200, "a fade, then the camera flies"); check(says(/クリック = 戻る、右クリック = 一時停止/), "told how to end it");
}
// ---- 2) it looks like the moment: camera and people at the right place at the right time ---------------------------------------------
{
  const V = real(), c = cam(); tick(300); const P = people(), body = P.find((m) => m.o.textures && m.o.textures.body === "body_1_2"), pig = [...meshes.values()].filter((m) => m.type === "Box");
  check(P.length === 1 && body, "one person: who was never in the picture is not there " + P.length); check(pig.length >= 3 && pig.length < 12, "and the pig " + pig.length); check(inner().every((m) => m.everyone === false), "only the viewer sees them"); check(api.getOtherEntitySetting("p1", "p2", "canSee") === false && api.getOtherEntitySetting("p1", "p3", "canSee") === false && api.getOtherEntitySetting("p1", "m1", "canSee") === false && api.getOtherEntitySetting("p1", "p1", "opacity") === 0, "nobody of now is in the picture");
  check(body.node === "Oak Planks", "the block in the hand"); let worst = 0, worstDir = 0, off = 0, moves = 0, last = null, jump = 0, swing = false, walk = false, stone = 0, still = 0, lastY = null, up = 0, low = false, air = false; const s0 = steps.length, calls0 = body.calls || 0;
  while (clock < V.t0) tick(50);
  for (let i = 0; i < 150; i++) {
    const t = clock - V.t0, q = truth.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a)), f = flown(c, clock); worst = Math.max(worst, dist(f.p, q.cam)); worstDir = Math.max(worstDir, dist(f.d, q.dir)); const late = truth.reduce((a, b) => (Math.abs(b.t - t - 100) < Math.abs(a.t - t - 100) ? b : a)); if (i > 1) off = Math.max(off, dist(body.pos, late.p2));
    if (last && dist(last, body.pos) > 0.001) moves++; last = body.pos; jump = Math.max(jump, body.pos[1]); if (body.anim === "swing") swing = true; up = Math.min(up, body.head || 0); low = low || !!body.low; air = air || !!body.air; if (/walk/.test(body.anim || "")) walk = true; if (t < 1500 && t > 100 && !body.anim) still++; if (body.node === "Stone" && !stone) stone = t; tick(50);
  }
  check(worst < 0.15 && worstDir < 0.05, "the camera goes the same way: " + worst.toFixed(3) + " blocks, " + worstDir.toFixed(3)); check(off < 0.3, "people are where they were: " + off.toFixed(3)); check(moves > 140, "and move in every tick: " + moves); check(jump > 6, "the jump is there " + jump); check(walk && swing, "legs and arm move " + walk + swing); check(Math.abs(stone - 4000) < 200, "the block in the hand changes: " + stone);
  check(up < -0.4, "the head looks up: " + up); check(low && !body.low, "crouches for a moment"); check(air, "both feet off the ground in the jump"); check((body.calls || 0) - calls0 < 60, "few animation calls: " + ((body.calls || 0) - calls0));
  const st = steps.slice(s0); check(st.length > 12 && st.length < 80 && st.every((q) => q[1] === "p1" && q[2] === "step_grass"), "steps can be heard, only by the viewer: " + st.length + " " + [...new Set(st.map((q) => q[2]))]);
  check(c.keyframes.length > 120, "a smooth way: " + c.keyframes.length + " points"); const D = c.keyframes.slice(1).map((k, i) => dist(k.lookDirection, c.keyframes[i].lookDirection)); check(Math.max(...D) < 0.05, "no jump in the view " + Math.max(...D));
  // the end: from the start again, at once
  const n = cams.length; while (cams.length === n) { tick(50); check(clock - V.t0 < 9000, "loops") ; if (clock - V.t0 > 9000) break; } check(cams.slice(n).map((q) => q.mode).join() === "fixed,path" && cam().keyframes[0].timeMs === 0 && !cam().transition, "again, without a fade: " + cams.slice(n).map((q) => q.mode)); tick(50); check(dist(body.pos, truth[0].p2) < 0.2 && body.node === "Oak Planks", "people too");
}
// ---- 3) pause, go on, end; the video is saved meanwhile -------------------------------------------------------------------------------------
{
  tick(2000); const body = people()[0]; click(true); check(cam().mode === "fixed", "right click = the camera stands"); const at = body.pos.slice(), c = cam(); tick(1500); check(dist(at, body.pos) < 1e-6 && body.still && cam() === c, "everybody stands"); click(true); check(cam().mode === "path" && dist(cam().keyframes[0].position, c.position) < 0.01, "goes on from there"); tick(500); check(dist(at, body.pos) >= 0 && real(), "plays");
  const L = ctx.vidsOf("p1"); check(L.length === 1 && L[0].real && says(/VIDEO SAVED \(1\/4\)/), "saved while one watches"); check(JSON.stringify(L[0].real).length < 5000, "small track: " + JSON.stringify(L[0].real).length); check(L[0].real.who.length === 2 && !/Taro|Hanako/.test(JSON.stringify(L[0].real)), "two are in it");
  click(); check(cam().mode === "default" && cam().transition, "click = back"); tick(400); check(ph() && ph().app === "video" && ph().vp && ph().vp.v.id === L[0].id, "the phone shows the video"); normal("after the click");
}
// ---- 4) again from the album, twice as fast, walking / crouching / getting hurt ends it, no mesh stays ---------------------------------------
{
  press("vspeed"); press("vfull"); check(real() && real().movie, "FULL SCREEN"); const K = cam().keyframes; check(Math.abs(K[K.length - 1].timeMs - 300 - real().movie.dur / 2) < 5, "2x: half as long"); tick(3000); check(people().length === 1, "plays"); crouch.p1 = true; tick(700); crouch.p1 = false; normal("crouch"); check(ph() && ph().app === "video", "back in the album"); press("vspeed");
  press("vfull"); tick(1000); pos.p1 = [pos.p1[0] + 1.5, 5, pos.p1[2]]; tick(700); normal("walking"); press("vfull"); tick(1000); hp.p1 = 80; tick(100); check(!real() && !ph(), "hurt: hands free at once"); normal("hurt"); hp.p1 = undefined;
  ctx.openPhone("p1", "video"); press("vfull"); tick(65000); normal("the longest time"); press("vfull"); tick(1000); ctx.onPlayerLeave("p1"); const q = pos.p1; delete pos.p1; check(meshes.size === 0, "left while watching: " + meshes.size); join("p1", q); check(ctx.vidsOf("p1")[0].real && ctx.vidTrack(ctx.vidsOf("p1")[0]).n > 70, "the track is saved");
  ctx.openPhone("p1", "video"); press("vfull"); tick(1000); const left = [...meshes.keys()]; tick(1100); boot(); ctx.tick(50); tick(200); check(cam().mode === "default" && !db.p1phone_cam_view && left.every((id) => !meshes.has(id)), "code replaced while it plays: all is normal again"); mobile = true; ctx.openPhone("p1", "video"); press("vfull"); tick(1000); click(true); tick(500); normal("touch screen: a tap ends it"); mobile = false; ctx.closePhone("p1"); tick(100);
}
// ---- 5) SNS: others watch it too, far away only on the phone, back at the same post ------------------------------------------------------------
{
  snsHud = true;
  const v = ctx.vidsOf("p1")[0], P = ctx.snsPost("p1", "watch this", v); check(P && P.video.real, "the post has the track"); tick(16000); ctx.snsPost("p3", "newer post"); tick(16000); ctx.snsFlush(0); tick(1500);
  boot(); ctx.tick(50); tick(200); const Q = ctx.snsStore().posts.find((p) => p.text === "watch this"); check(ctx.vidTrack(ctx.snsVideo(Q)), "also after a restart"); ctx.PPD.p1.lang = "jp"; ctx.openPhone("p1", "sns"); tick(300); press("down"); check(ph().appState.sns.cur === Q.id && ph().vp, "the post"); press("vpic"); check(real() && real().movie, "click on the picture = full screen"); tick(2000); check(people().length === 1, "with the people"); click(); tick(500); check(ph() && ph().app === "sns" && ph().appState.sns.cur === Q.id && ph().vp, "back at the same post"); normal("SNS");
  ctx.closePhone("p1"); const q = pos.p1; pos.p1 = [60, 5, 0]; ctx.openPhone("p1", "sns"); tick(300); press("down"); press("vfull"); check(real() && cam().transition.holdMs === 1600 && opt.p1minChunkAddDist[0] === 4, "far: loads more of the world first"); const V = real(); check(cam().keyframes[1].timeMs === 1700 && Math.abs(V.t0 - V.at - 1900) < 1, "and starts after that"); tick(3000); click(); tick(500); check(opt.p1minChunkAddDist[0] === 2, "back to normal"); ctx.closePhone("p1");
  pos.p1 = [300, 5, 0]; ctx.openPhone("p1", "sns"); tick(300); press("down"); const n = cams.length; press("vpic"); check(!real() && ph().vp.paused && cams.length === n, "too far: pause on the phone"); ctx.closePhone("p1"); pos.p1 = q;
}
// ---- 6) the game refuses something: next best way --------------------------------------------------------------------------------------------------
{
  const v = ctx.vidsOf("p1")[0], go = () => ctx.openRealVideo("p1", v, { back: "video" }); refusePath = 1; check(go() && cam().mode === "path" && ctx.MOVIE_PATH === 1 && cam().keyframes.length < 100, "fewer points"); tick(1000); click(); tick(500); refusePath = 1; check(go() && !cam().keyframes[0].easing && ctx.MOVIE_PATH === 2, "without easing"); tick(1000); click(); tick(500);
  refusePath = 99; check(go() && cam().mode === "fixed", "no path at all"); const n = cams.length; tick(3000); const C = cams.slice(n); check(C.length > 20 && C.slice(2).every((q) => q.mode === "fixed" && q.blendInMs === 100), "the camera glides from place to place " + C.length); check(dist(C[2].position, C[20].position) > 0.5, "and moves"); click(); tick(500); normal("no path"); refusePath = 0; ctx.MOVIE_PATH = 0;
  refuseAnim = true; check(go(), "opens"); tick(5000); check(ctx.MOVIE_NO_ANIM && people().length === 1, "no animation: people still move"); click(); tick(500); normal("no animation"); refuseAnim = false; ctx.MOVIE_NO_ANIM = false; refuseCam = true; check(!go(), "no camera"); tick(300); refuseCam = false; normal("no camera"); check(ph() && ph().app === "video" && /オフ/.test(ctx.realVideoWhyNot("p1", v)), "the phone is back"); ctx.camRealSet("p1", true); check(ctx.MOVIE_PATH === 0, "/photo_real on tries everything again"); ctx.closePhone("p1"); ctx.PHONE_ERRORS.length = 0; errors.splice(0, errors.length, ...errors.filter((e) => !/no path|no animation|no camera/.test(e)));
}
// ---- 7) numbers <-> text, bad data, old videos, selfie ---------------------------------------------------------------------------------------------------
{
  const rows = []; for (let i = 0; i < 90; i++) rows.push([Math.sin(i) * 900, -i * 3.33, i > 40 ? 5 : 1e5, 0, 1]); const S = [100, 100, 100, 100, 1], t = ctx.trkPack(rows, S), u = ctx.trkUnpack(t, 90, S); check(u && u.every((r, i) => r.every((v, k) => Math.abs(v - rows[i][k]) <= 0.006)), "the same numbers"); check(ctx.trkUnpack(t.slice(1), 90, S) === null && ctx.trkUnpack(t, 91, S) === null && ctx.trkUnpack("???", 1, S) === null && ctx.trkUnpack(null, 1, S) === null, "bad text is refused");
  const v = JSON.parse(JSON.stringify(ctx.vidCode(ctx.vidsOf("p1")[0]))), bad = JSON.parse(JSON.stringify(v)); bad.real.cam = "abc"; check(ctx.vidOk(bad) && !bad.real && ctx.realVideoWhyNot("p1", bad), "a broken track: the video on the phone still works"); const old = JSON.parse(JSON.stringify(v)); delete old.real; check(ctx.vidOk(old) && /全画面ができる前/.test(ctx.realVideoWhyNot("p1", old)), "old video");
  ctx.PPD.p1.camVideo = true; pos.p1 = [0.5, 5, 0.5]; facing.p1 = [0, 0, 1]; ctx.camViewOpen("p1", { selfie: true }); tick(600); click(); for (let i = 0; i < 60; i++) { pos.p1 = [0.5, 5, 0.5 + i * 0.05]; tick(50); } click(); tick(500); check(real() && people().some((m) => m.o.textures.body === "body_1_1"), "selfie: the photographer is in it"); check(real() && dist(cam().keyframes[5].position, cam().keyframes[45].position) > 1, "and the camera goes along"); tick(1500); click(); tick(600); normal("selfie"); ctx.closePhone("p1");
  { const P = ctx.PHONE_CONFIG, M = ctx.vidTrack(ctx.vidsOf("p1")[0]), a = ctx.moviePose(M, 700); P.CAM_MOVIE_HAND = 0; const b = ctx.moviePose(M, 700); P.CAM_MOVIE_HAND = 1; check(dist(a.position, b.position) < 0.06 && dist(a.lookDirection, b.lookDirection) > 1e-4 && dist(a.lookDirection, b.lookDirection) < 0.02, "filmed by a hand: a little " + dist(a.lookDirection, b.lookDirection)); }
  { const w = ["Grass Block", "Oak Planks", "Sandstone", "Sand", "Air", "White Wool", "Snow", "Gravel", "Water"].map((b) => ctx.movieGround(b)).join(); check(w === "grass,wood,stone,sand,,cloth,snow,gravel,", "sound of the ground " + w); }
  { const T = [[1, 5, 1, 0.5, 1], [2, 5, 1, 0.5, 3], [3, 5, 1, 0.5, 1]], C = [[0, 6, 0, 0, 0, 60], [0, 6, 0, 0, 0, 60], [0, 6, 0, 0, 0, 60]], o = ctx.trkRead({ ms: 100, n: 3, cam: ctx.trkPack(C, [100, 100, 100, 2000, 2000, 10]), who: [{ t: ctx.trkPack(T, [100, 100, 100, 100, 1]) }] }); check(o && o.who.length === 1 && o.who[0].rows[1][4] === 3 && o.who[0].rows[1].length === 5, "a track of the older version still plays"); }
  // a warp in the middle is a cut, not a flight
  ctx.vidDelete("p1", ctx.vidsOf("p1")[0].id); ctx.PPD.p1.camVideo = true; ctx.openPhone("p1", "camera"); tick(600); click(); tick(1500); pos.p1 = [30.5, 5, 0.5]; tick(1500); click(); tick(100); const K = cam().keyframes, far = K.slice(1).map((k, i) => dist(k.position, K[i].position)); check(far.filter((x) => x > 0.5).length === 1 && Math.max(...far) > 29, "a warp is one cut " + far.filter((x) => x > 0.5)); tick(1500); click(); tick(600); ctx.closePhone("p1"); normal("warp");
  // six people and mobs at most, and closed before it was saved
  for (let i = 5; i < 14; i++) join("p" + i, [i - 9, 5, 8]); for (let i = 2; i < 8; i++) mobs["m" + i] = { type: "Cow", pos: [i - 4, 5, 6] }; pos.p1 = [0.5, 5, 0.5]; ctx.PPD.p1.camVideo = true; ctx.vidDelete("p1", ctx.vidsOf("p1")[0].id); ctx.PHONE_CONFIG.CAM_VIDEO_PIXELS_PER_TICK = 40; ctx.openPhone("p1", "camera"); tick(600); click(); tick(2500); click(); tick(400); check(people().length === ctx.PHONE_CONFIG.CAM_REAL_PEOPLE && meshes.size < 60, "at most 6 people " + people().length + " " + meshes.size); tick(700); click(); tick(500);
  check(ctx.CAM_REC.p1 && ph() && ph().app === "video" && ph().appState.video.wait, "closed early: SAVING"); press("again"); check(real(), "WATCH AGAIN"); tick(1000); click(); tick(500); check(ph() && ph().appState.video.wait, "still saving"); for (let i = 0; i < 400 && ctx.CAM_REC.p1; i++) tick(50); check(!ctx.CAM_REC.p1 && ph().app === "video" && !ph().appState.video.wait && ph().vp && ph().vp.v.id === ctx.vidsOf("p1")[0].id, "then the video is there"); normal("saved"); ctx.closePhone("p1"); check(meshes.size === 0, "all gone");
}
check(!(ctx.PHONE_ERRORS || []).length, "PHONE_ERRORS " + (ctx.PHONE_ERRORS || []).slice(0, 3)); check(!/[\u{1F000}-\u{1FFFF}]/u.test(chat.join()), "no emoji");
if (errors.length) { const U = [...new Set(errors)]; console.log(U.length + " different errors\n" + U.slice(0, 30).join("\n")); process.exit(1); }
console.log("[movie_test] OK");
