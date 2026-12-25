// phone/test/real_test.js - REAL PHOTO (fixed game camera) against a mock that checks the documented options.
//   node build.js && node test/real_test.js [other code file]
const fs = require("fs"), path = require("path"), vm = require("vm");
const code = fs.readFileSync(path.join(__dirname, "..", process.argv[2] || "dist_world_code.js"), "utf8");
let clock = 1766000000000, nextId = 1, refuse = null, badSkin = null, badPerson = false;
const errors = [], chat = [], db = {}, meshes = new Map(), hud = {}, sounds = [], opt = {}, cams = [], set = {}, crouch = {}, hp = {}, holds = {}, inHand = {};
let badHand = false;
const pos = { p1: [0.5, 5, 0.5], p2: [1.5, 5, 8.5] }, facing = { p1: [0, 0, 1], p2: [0.6, 0, -0.8], p3: [0, 0, 1], p4: [0, 0, 1] }, mobs = { m1: ["Pig", [-1.5, 5, 9.5]] };
const names = { p1: "Taro", p2: "Ken", p3: "Yui", p4: "Mio" };
const skins = { p1: { skin: "skin_0_2", head: "head_1_0", body: "body_2_3", hat: "hat_none" }, p2: { skin: "skin_0_7", head: "head_4_1", eyes: "eyes_1_1", body: "body_5_5", legs: "legs_1_2", shoes: "shoes_0_1", back: "back_secret" } };
const key = (p, id, k) => p + ">" + id + "." + k, three = (a) => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite), alive = (id) => pos[id] || mobs[id] || meshes.has(id);
const api = {
  attemptCreateMeshEntity(type, o) {
    if (type === "Person") {
      if (badPerson) throw new Error("no person");
      if (Object.values(o.textures || {}).some((t) => /_none$/.test(t) || t === badSkin)) throw new Error("skin not allowed");
    } else if (type !== "Box" || !(o.width > 0 && o.height > 0 && o.depth > 0)) throw new Error("bad mesh");
    const id = nextId++; meshes.set(id, { type, o, pos: null, everyone: true, rot: null }); return id;
  },
  setPosition(id, x, y, z) { if (![x, y, z].every(Number.isFinite)) throw new Error("NaN"); meshes.get(id).pos = [x, y, z]; }, deleteMeshEntity(id) { if (!meshes.delete(id)) throw new Error("delete missing " + id); },
  setEntityRotation(id, x, y, z) { meshes.get(id).rot = [x, y, z]; }, setTargetedPlayerSettingForEveryone(id, k, v) { if (k === "canSee") meshes.get(id).everyone = v; },
  setOtherEntitySettings(p, id, o) { for (const k in o) this.setOtherEntitySetting(p, id, k, o[k]); }, setOtherEntitySetting(p, id, k, v) { if (!pos[p] || !alive(id)) throw new Error("no entity " + id); set[key(p, id, k)] = v; }, getOtherEntitySetting: (p, id, k) => { const v = set[key(p, id, k)]; return v === undefined ? (k === "opacity" ? 1 : true) : v; },
  getPlayerDbValue: (p, k) => (db[p + k] === undefined ? null : db[p + k]), setPlayerDbValue(p, k, v) { db[p + k] = v; }, sendMessage(p, t) { chat.push(typeof t === "string" ? t : JSON.stringify(t)); }, getEntityName: (p) => names[p] || p,
  getPlayerIds: () => Object.keys(pos), getPosition(p) { if (!alive(p)) throw new Error("gone"); return (pos[p] || mobs[p][1]).slice(); }, getPlayerFacingInfo(p) { const q = pos[p]; return { camPos: [q[0], q[1] + 1.6, q[2]], dir: facing[p] }; },
  getLobbyDbValue: () => null, setLobbyDbValue() {}, getHeldItem: (p) => holds[p] || null,
  updateEntityNodeMeshAttachment(id, node, type, o) { if (badHand) throw new Error("no hand"); if (!meshes.has(id) || node !== "ArmRightMesh" || type !== "BloxdBlock" || typeof o.blockName !== "string" || !(o.size > 0)) throw new Error("bad attachment"); inHand[id] = o.blockName; },
  setBlock() {}, configureShopCategory() {}, createShopItem() {}, getItemSlot: () => ({ name: "Smartphone" }), giveItem() {}, getBlock: (x, y, z) => (y >= 5 ? "Air" : y === 4 ? "Grass Block" : "Dirt"),
  getMobIds: () => Object.keys(mobs), getEntityType: (id) => (mobs[id] ? mobs[id][0] : "Player"), getClientOption: (p, k) => (k === "playerZoom" ? 0 : opt[p + k] === undefined ? null : opt[p + k]), setCameraZoom() {}, setCameraDirection() {},
  getPlayerCosmetic(p, part) { const v = skins[p] && skins[p][part]; if (!v) throw new Error("none"); return v; }, getHealth: (p) => (hp[p] === undefined ? 100 : hp[p]), isPlayerCrouching: (p) => !!crouch[p], playSound(p, n) { sounds.push(n); },
  setClientOption(p, k, v) {
    if (!pos[p]) throw new Error("no player");
    if (k === "gameCamera") {
      if (refuse === v.mode) throw new Error("bad camera");
      if (!["default", "fixed", "follow"].includes(v.mode)) throw new Error("mode");
      if (v.mode === "fixed" && !(three(v.position) && three(v.lookDirection) && v.fov >= 1 && v.fov <= 120)) throw new Error("bad fixed camera " + JSON.stringify(v));
      const t = v.transition; if (t && !(t.outMs >= 200 && t.outMs <= 5000 && t.inMs >= 200 && t.inMs <= 5000 && (t.holdMs || 0) <= 5000 && /^#[0-9a-f]{6}$/.test(t.colour))) throw new Error("bad transition");
      cams.push(v);
    }
    if (k === "cameraTint" && v !== null && !(v.length === 4 && v.every((q) => q >= 0 && q <= 1))) throw new Error("bad tint");
    if (/ColourOverride$/.test(k) && v !== null && !/^#[0-9a-f]{6}$/.test(v)) throw new Error("bad colour " + k);
    if (k === "skyBox" && !(typeof v === "string" || v && v.type === "earth" && Object.keys(v).every((q) => ["type", "inclination", "azimuth", "turbidity", "rayleigh", "luminance"].includes(q)))) throw new Error("bad sky");
    if (k === "lightingOverride" && v !== true && v !== null) throw new Error("bad light");
    opt[p + k] = v; if (k === "RightInfoText") hud[p] = typeof v === "string" ? v : v.map((s) => s.str).join("");
  }
};
const boot = () => { const c = { api, Math, Date: { now: () => clock }, console, JSON, PHONE_DEBUG: (e) => errors.push(e.stack || String(e)) }; vm.createContext(c); vm.runInContext(code, c); c.PHONE_CONFIG.HUD_TEXT = true; c.PHONE_CONFIG.CAM_STYLE = "phone"; return c; };
db.p1phone_sns_real = "off";      // the album page on the phone (feed_test.js: the album with real pictures)
const outer = () => [].concat(...Object.values(ctx.OUTS).map((o) => o.chrome));                       // what the others see of a phone in use (03_outside.js)
const inner = () => [...meshes].filter(([id]) => !outer().includes(id)).map((q) => q[1]);              // everything else: only for its owner
let ctx = boot();
const check = (c, l) => { if (!c) errors.push("CHECK FAILED: " + l); }, near = (a, b, e) => Math.abs(a - b) <= e;
const tick = (ms) => { for (let t = 0; t < ms; t += 50) { clock += 50; ctx.tick(50); } };
const press = (b) => { tick(300); ctx.phonePressBtn("p1", b); }, cam = () => cams[cams.length - 1] || { mode: "default" }, st = () => ctx.PHONES.p1.appState.camera, last = () => ctx.getPlayerPhotos("p1")[0], saved = () => Object.keys(db).filter((k) => /^p1phone_photo_\d$/.test(k) && db[k]).map((k) => JSON.parse(ctx.dbGet("p1", k.slice(2)))).sort((a, b) => b.time - a.time);
const people = () => [...meshes.values()].filter((m) => m.type === "Person"), sees = (id) => api.getOtherEntitySetting("p1", id, "canSee"), solid = () => api.getOtherEntitySetting("p1", "p1", "opacity") === 1;
const normal = (what) => { check(cam().mode === "default" && !opt.p1cameraTint && !opt.p1lightingOverride && !opt.p1skyLightColourOverride && !opt.p1fogColourOverride && (opt.p1skyBox || "default") === "default" && !db.p1phone_cam_view && !Object.keys(ctx.CAM_REAL).length, what + ": camera and tint are normal"); check(sees("p2") && sees("m1") && solid(), what + ": everybody is visible again"); check(!people().length, what + ": the people of the photo are gone"); };
const drop = (re) => { errors.splice(0, errors.length, ...errors.filter((e) => !re.test(e))); ctx.PHONE_ERRORS.length = 0; };
db.p1phone_lang_ok = true; db.p1sns_rule = true; db.p1phone_letters = "off"; ctx.onPlayerJoin("p1"); tick(100); ctx.phoneTextCfg("p1").seen = true;
ctx.photoFitSet("p1", 0);                                   // text photo in the HUD (off at first)

// ---- after the shutter: the game's own picture, then the camera again
ctx.openPhone("p1", "camera"); tick(1200);
{
  const want = ctx.camCenterDir(ctx.PHONES.p1), v = ctx.camFinderView(ctx.PHONES.p1, st()), high = ctx.camAngle(v.at(0, -0.5), v.at(0, 0.5)); let n = 0;
  sounds.length = 0; press("shutter");
  const c = cam(); check(ctx.CAM_REAL.p1 && c.mode === "fixed", "the real picture opens at once: no waiting"); check(sounds.filter((s) => s === "cameraShutter").length === 1 && !saved().length, "sound at once, the pixels are calculated meanwhile");
  check(near(c.position[0], 0.5, 0.02) && near(c.position[1], 6.6, 0.02) && near(c.position[2], 0.5, 0.02) && ctx.camAngle(c.lookDirection, want) < 0.1, "from the eyes, where the finder looked"); check(near(c.fov, high * 1.12, 0.5), "same part of the world: " + c.fov + " / " + high.toFixed(1));
  check(c.hideHud && c.letterbox && c.transition.colour === "#ffffff", "no HUD, black bars, white fade = flash"); check(!ctx.PHONES.p1 && !meshes.size, "the phone is out of the picture");
  tick(300); check(opt.p1lightingOverride === true, "light and shadows are on"); check(!solid() && sees("p2") && sees("m1") && !people().length, "right after the shot: the world as it is, without the photographer");
  check(ctx.onPlayerDamagingOtherPlayer("p1", "p2") === "preventDamage" && ctx.onPlayerAttemptBreakBlock("p1", 0, 4, 0) === "preventChange", "clicks do nothing in the world"); check(cam().mode === "fixed", "a click right after the shot does not end it");
  while (!saved().length && n++ < 60) tick(50); check(n >= 20 && n <= 44 && chat.some((q) => /PHOTO SAVED \(1\/8\)/.test(q)) && ctx.CAM_REAL.p1, "3456 pixels in the background: " + n + " ticks, saved while the picture is open");
  tick(2300 - n * 50); check(cam().mode === "default" && cam().transition, "fades back"); tick(400); check(ctx.PHONES.p1 && ctx.PHONES.p1.app === "camera", "the camera is open again"); normal("after the shot"); check(/\u2588{96}\n/.test(hud.p1), "the finished photo is shown next to the camera"); tick(5000); check(!/\u2588/.test(hud.p1) && saved()[0].w === 72, "for some seconds");
}
{ // zoom and mode stay
  let g = 0; while (st().zoom !== 3 && g++ < 6) press("zoom"); tick(1000); press("shutter"); tick(1000); const w = cams.filter((c) => c.mode === "fixed").pop(); check(cam().mode === "fixed" && w.fov < 9, "zoom 3: narrow view " + w.fov); tick(3300);
  check(st().zoom === 3 && ctx.PHONES.p1.lens === 3 && cam().mode === "follow", "still zoomed after the photo"); press("zoom"); press("zoom"); tick(500);
  press("mode"); tick(2500); press("shutter"); tick(1100); const c = cam(); check(c.mode === "fixed" && c.position[2] > 0.8 && c.lookDirection[2] < -0.7 && solid(), "selfie: from the phone to the face, with me in it"); tick(3300); check(st().mode === "SELFIE", "still in selfie mode"); press("mode");
}

// ---- GALLERY: the people of that moment, also when they are somewhere else now
while (ctx.camSet("p1").filter !== "SEPIA") press("filter"); press("flash"); tick(600); press("shutter"); tick(4600); const P = last();
check(P.subjects.includes("Ken") && P.subjects.includes("Pig") && P.real.who.length === 2 && saved()[0].real.who.length === 2, "saved with the people " + JSON.stringify(P.real)); check(cams.filter((c) => c.mode === "fixed").pop().transition.colour === "#000000", "flash off: dark fade");
pos.p2 = [20, 5, 20]; pos.p3 = [0.5, 5, 5.5]; pos.p4 = [3, 5, 5]; set[key("p1", "p4", "canSee")] = false; mobs.m1[1] = [9, 5, 9]; mobs.m2 = ["Cow", [2, 5, 6]];
const open = () => { if (!ctx.PHONES.p1 || ctx.PHONES.p1.app !== "gallery") ctx.openPhone("p1", "gallery"); ctx.PHONES.p1.appState.gallery = { id: P.id }; ctx.phoneRenderApp(ctx.PHONES.p1); press("real"); };
{
  press("gallery"); tick(300); check(/写真をクリック = 本物の画面/.test(hud.p1), "HUD says what a click does\n" + hud.p1.replace(/\u2588/g, ""));
  const ph = ctx.PHONES.p1, w = ctx.phoneToWorld(ph.frame, 0, 0.225 * ph.S, 0.06 * ph.S); facing.p1 = ctx.camDir([0.5, 6.6, 0.5], w); tick(100); ctx.PPD.p1.lastClick = 0; ctx.phoneHandleClick("p1", null, false); facing.p1 = [0, 0, 1];      // look at the photo and click
  check(ctx.CAM_REAL.p1 && cam().mode === "fixed" && !ctx.PHONES.p1, "click on the photo"); check(sees("p3"), "nothing changes before the screen is dark"); tick(300);
  check(!sees("p2") && !sees("p3") && !sees("p4") && !sees("m1") && !sees("m2") && !solid(), "whoever is there now is hidden"); check(opt.p1cameraTint && opt.p1cameraTint[0] > opt.p1cameraTint[2], "SEPIA tint");
  const K = people()[0], id = [...meshes.keys()].find((i) => meshes.get(i) === K); check(people().length === 1 && K.o.textures.body === "body_5_5" && K.o.textures.skin === "skin_0_7" && K.pos.join() === "1.5,5,8.5", "Ken stands where he stood, with his skin " + JSON.stringify(K));
  check(near(K.rot[1], Math.atan2(0.6, -0.8), 0.02) && set[key("p1", id, "lockHeadToBody")] === true, "and looks the same way " + K.rot); check([...meshes.values()].filter((m) => m.type === "Box").length === 3, "the pig is there"); check(inner().every((m) => !m.everyone), "only the viewer sees them");
  ctx.phoneHandleClick("p1", null, false); check(ctx.CAM_REAL.p1.step === 1, "too early"); tick(600); ctx.onPlayerClick("p1", false); check(cam().mode === "default" && people().length === 1, "click: fades out first"); tick(300); normal("click"); check(sees("p3") && sees("m2") && !sees("p4"), "who was hidden before stays hidden");
  check(ctx.PHONES.p1 && ctx.PHONES.p1.app === "gallery" && ctx.PHONES.p1.appState.gallery.id === P.id, "back at the same photo");
}
// ---- the game gives real mobs: the photo shows a real pig that only the viewer sees, not one of boxes
{
  const made = {}, gone = [], put = {}, setAll = api.setTargetedPlayerSettingForEveryone, rot = api.setEntityRotation, rows = [];
  api.attemptSpawnMob = (t, x, y, z, o) => { const id = "copy" + Object.keys(made).length; made[id] = o; mobs[id] = [t, [x, y, z]]; return id; };
  api.despawnMob = (id) => { gone.push(id); delete mobs[id]; }; api.setMobSetting = (id, k, v) => { put[id + k] = v; }; api.getMobSetting = (id, k) => (k === "variation" ? "cream" : put[id + k]); api.setMobAiState = (id, s, p, o) => { put[id + "ai"] = s + o.hold; };
  api.setTargetedPlayerSettingForEveryone = function (id, k, v, n) { if (mobs[id]) { rows.push([id, k, v, n].join()); return; } return setAll.call(this, id, k, v, n); }; api.setEntityRotation = function (id, x, y, z) { if (mobs[id]) { put[id + "h"] = y; return; } return rot.call(this, id, x, y, z); };
  open(); tick(700); const id = Object.keys(made)[0]; check(Object.keys(made).length === 1 && mobs[id][0] === "Pig" && mobs[id][1].join() === "-1.5,5,9.5", "a real pig at its place"); check(![...meshes.values()].some((m) => m.type === "Box"), "no boxes");
  check(rows.includes(id + ",canSee,false,true") && rows.includes(id + ",canAttack,false,true") && sees(id) && put[id + "ai"] === "disabledtrue" && put[id + "onDeathItemDrops"].length === 0 && put[id + "metaInfo"] === "phone", "only the viewer sees it, it stands still " + rows);
  check(!sees("m1") && !ctx.camMobs().includes(id), "the mobs of now are hidden, the copy is in no other photo"); check(ctx.camRealCast([{ mob: true, id: "m1", name: "Cow", pos: [1, 2, 3], fwd: [0, 1] }], { 0: true })[0].v === "cream", "its color is remembered");
  tick(700); ctx.onPlayerClick("p1", false); tick(500); normal("real mob"); check(gone.join() === id && !mobs[id], "gone with the photo");
  open(); tick(700); const left = Object.keys(made)[1]; check(mobs[left], "open again"); const old = ctx; ctx = boot(); ctx.onPlayerJoin("p1"); tick(400); ctx.phoneTextCfg("p1").seen = true; check(!mobs[left], "a new code run removes the copy"); for (const q of [...meshes.keys()]) if (!ctx.PMESH[q]) meshes.delete(q);
  api.attemptSpawnMob = () => null; api.setTargetedPlayerSettingForEveryone = setAll; api.setEntityRotation = rot; delete api.getMobSetting;
}
// ---- SUNSET: the light of the world changes for this picture only, and comes back in every case
{
  const S = Object.assign({}, P, { filter: "SUNSET" }), warm = () => opt.p1skyLightColourOverride === "#ffb884" && opt.p1fogColourOverride === "#f0a878" && opt.p1skyBox && opt.p1skyBox.type === "earth" && !!opt.p1cameraTint;
  tick(300); if (ctx.PHONES.p1) ctx.closePhone("p1", true); ctx.openRealPhoto("p1", S); tick(900); check(warm(), "SUNSET light"); ctx.camRealEnd("p1"); normal("SUNSET closed");
  opt.p1fogColourOverride = "#123456"; ctx.openRealPhoto("p1", S); tick(900); check(warm(), "SUNSET again"); ctx.camRealEnd("p1"); check(opt.p1fogColourOverride === "#123456", "a fog of the world comes back"); opt.p1fogColourOverride = null; normal("SUNSET with fog");
  ctx.openRealPhoto("p1", S); tick(900); check(warm(), "SUNSET, then the code is run again"); ctx = boot(); ctx.onPlayerJoin("p1"); tick(400); ctx.phoneTextCfg("p1").seen = true;
  check(!opt.p1skyLightColourOverride && !opt.p1fogColourOverride && opt.p1skyBox === "default" && !opt.p1cameraTint && cam().mode === "default", "normal light after new code"); for (const id of [...meshes.keys()]) if (!ctx.PMESH[id]) meshes.delete(id);
  for (const p of ["p2", "p3", "m1", "m2"]) delete set[key("p1", p, "canSee")]; delete set[key("p1", "p1", "opacity")];
}
// ---- what somebody holds, album full, quick shots, leaving at once
{
  tick(300); ctx.closePhone("p1", true); for (const p of ctx.photosOf("p1").slice()) if (p.id !== P.id) ctx.photoDelete("p1", p.id);
  const at = pos.p2; pos.p2 = [0.5, 5, 6.5]; holds.p2 = { name: "Diamond Ore", amount: 3 }; ctx.openPhone("p1", "camera"); while (ctx.camSet("p1").filter !== "NORMAL") press("filter"); tick(1200); press("shutter"); tick(4000); const H = last(); check(H.id !== P.id && H.real.who.some((w) => w.i === "Diamond Ore"), "remembers what Ken holds " + JSON.stringify(H.real.who.map((w) => w.i)));
  holds.p2 = null; ctx.openRealPhoto("p1", H); tick(900); const K = [...meshes.keys()].find((i) => meshes.get(i).type === "Person" && (meshes.get(i).o.textures || {}).body === "body_5_5"); check(K && inHand[K] === "Diamond Ore", "Ken holds it in the picture " + inHand[K]); ctx.camRealEnd("p1"); normal("held item");
  badHand = true; ctx.openRealPhoto("p1", H); tick(900); check(ctx.CAM_REAL.p1 && people().length >= 1, "no hands: still the people"); ctx.camRealEnd("p1"); badHand = false; drop(/no hand/); pos.p2 = at;
  for (const p of ctx.photosOf("p1").slice()) if (p.id !== P.id) ctx.photoDelete("p1", p.id);
  // GALLERY right after the shot: waits for the new photo and shows it
  ctx.openPhone("p1", "camera"); tick(800); press("shutter"); ctx.camRealEnd("p1"); if (!ctx.PHONES.p1) ctx.openPhone("p1", "gallery"); else ctx.phoneOpenApp("p1", "gallery"); tick(100); const g = () => ctx.PHONES.p1.appState.gallery; check(g().id === P.id && ctx.camPending("p1") === 1, "album: the last photo first"); tick(3000); check(g().id === last().id && last().id !== P.id && ctx.photosOf("p1").length === 2, "then the new one");
  ctx.closePhone("p1", true); for (const p of ctx.photosOf("p1").slice()) if (p.id !== P.id) ctx.photoDelete("p1", p.id);
  // three shots in a row: all are saved, one after the other, the eighth place is the last
  for (let i = 0; i < 9; i++) { ctx.openPhone("p1", "camera"); tick(300); ctx.phonePressBtn("p1", "shutter"); if (ctx.CAM_REAL.p1) ctx.camRealEnd("p1"); if (ctx.PHONES.p1) ctx.closePhone("p1", true); }
  check(ctx.photosOf("p1").length + ctx.camPending("p1") === 8 && ctx.camPending("p1") > 0 && chat.some((c) => /ALBUM FULL/.test(c)), "waiting photos count: " + ctx.photosOf("p1").length + " + " + ctx.camPending("p1")); tick(20000); check(saved().length === 8 && !ctx.camPending("p1") && new Set(saved().map((p) => p.id)).size === 8, "all 8 saved " + saved().length);
  for (const p of ctx.photosOf("p1").slice()) if (p.id !== P.id) ctx.photoDelete("p1", p.id);
  // leaves / the code ends right after the shutter: the photo is there anyway
  for (const how of ["leave", "end"]) { ctx.openPhone("p1", "camera"); tick(500); ctx.phonePressBtn("p1", "shutter"); tick(100); const n0 = saved().length; if (how === "leave") { ctx.onPlayerLeave("p1"); check(saved().length === n0 + 1, "left right after the shot: saved"); ctx.onPlayerJoin("p1"); ctx.phoneTextCfg("p1").seen = true; } else { (ctx.onClose || ctx.PHONE_CB.onClose)(); check(saved().length === n0 + 1, "code ends right after the shot: saved"); } normal(how + " after the shot"); check(!meshes.size && !ctx.camPending("p1"), "nothing left " + meshes.size); tick(300); }
  for (const p of ctx.photosOf("p1").slice()) if (p.id !== P.id) ctx.photoDelete("p1", p.id); check(last().id === P.id, "the photo of Ken is still there"); tick(500);
}
// ---- every way out
const outs = {
  walking: () => { pos.p1 = [0.5, 5, 2]; tick(400); pos.p1 = [0.5, 5, 0.5]; }, crouching: () => { crouch.p1 = true; tick(400); crouch.p1 = false; }, hurt: () => { hp.p1 = 80; tick(50); check(!ctx.PHONES.p1, "hurt: hands free"); hp.p1 = undefined; }, time: () => tick(60500),
  command: () => ctx.playerCommand("p1", "/phone"), app: () => ctx.openPhone("p1", "home"), again: () => { ctx.openRealPhoto("p1", P); tick(1000); ctx.camRealClose("p1"); tick(300); }, closeAll: () => (ctx.onClose || ctx.PHONE_CB.onClose)(),
  leave: () => { ctx.onPlayerLeave("p1"); check(!Object.keys(ctx.CAM_REAL).length && !meshes.size, "left: nothing stays"); ctx.onPlayerJoin("p1"); ctx.phoneTextCfg("p1").seen = true; }, somebodyLeft: () => { const k = pos.p3; delete pos.p3; delete mobs.m2; tick(100); ctx.camRealClose("p1"); tick(300); pos.p3 = k; mobs.m2 = ["Cow", [2, 5, 6]]; },
  newCode: () => { tick(1200); ctx = boot(); tick(200); ctx.phoneTextCfg("p1").seen = true; check(!meshes.size, "new code: old meshes gone " + meshes.size); }
};
for (const k in outs) { open(); tick(900); check(cam().mode === "fixed" && people().length === 1, "open before " + k); outs[k](); normal(k); check(!ctx.PHONES.p1 || !ctx.CAM_REAL.p1, "one at a time"); tick(200); if (ctx.PHONES.p1) ctx.closePhone("p1", true); check(!meshes.size, "no mesh left after " + k + " " + meshes.size); }

// ---- too far away, old photos, switched off
{
  pos.p1 = [120.5, 5, 0.5]; open(); check(!ctx.CAM_REAL.p1 && chat.some((c) => /90m 以内/.test(c)), "too far"); tick(300); check(/今 120m/.test(hud.p1), "HUD: how far\n" + hud.p1.replace(/\u2588/g, ""));
  pos.p1 = [30.5, 5, 0.5]; ctx.closePhone("p1", true); open(); check(ctx.CAM_REAL.p1 && JSON.stringify(opt.p1minChunkAddDist) !== "[4,4]" && cam().transition.holdMs === 200, "near: nothing more is loaded"); tick(900); ctx.camRealEnd("p1");
  // 40 to 90 blocks: more of the world is loaded while the picture is open, and put back on every way out
  const chunks = () => JSON.stringify(opt.p1minChunkAddDist); opt.p1minChunkAddDist = [3, 2]; pos.p1 = [80.5, 5, 0.5]; if (ctx.PHONES.p1) ctx.closePhone("p1", true); open(); check(ctx.CAM_REAL.p1 && chunks() === "[4,4]" && cam().transition.holdMs > 1000, "far: loads more, stays dark longer " + chunks()); tick(900); ctx.camRealEnd("p1"); check(chunks() === "[3,2]", "the setting of the world comes back " + chunks());
  if (ctx.PHONES.p1) ctx.closePhone("p1", true); open(); tick(2500); ctx.onPlayerClick("p1", false); tick(500); check(!ctx.CAM_REAL.p1 && chunks() === "[3,2]", "also after a click"); ctx.closePhone("p1", true); open(); tick(900); ctx = boot(); ctx.onPlayerJoin("p1"); tick(400); ctx.phoneTextCfg("p1").seen = true; check(chunks() === "[2,2]", "new code: the game's normal value " + chunks()); for (const id of [...meshes.keys()]) meshes.delete(id);
  for (const k of ["p2", "p3", "m1", "m2"]) delete set[key("p1", k, "canSee")];
  pos.p1 = [0.5, 5, 0.5];
  ctx.playerCommand("p1", "/photo_real off"); open(); check(!ctx.CAM_REAL.p1, "/photo_real off"); ctx.phoneOpenApp("p1", "camera"); tick(800); press("shutter"); tick(1100); tick(400); check(st().review && cam().mode === "default", "off: calculated photo"); tick(4000); ctx.playerCommand("p1", "/photo_real on"); ctx.closePhone("p1", true);
}
// ---- the game refuses things
{
  badSkin = "back_secret"; open(); tick(900); check(people().length === 1 && people()[0].o.textures.body === "body_5_5" && !people()[0].o.textures.back, "a part that is not allowed is left out"); ctx.camRealEnd("p1"); badSkin = "skin_0_7"; open(); tick(900); check(people().length === 1 && !people()[0].o.textures, "standard look"); ctx.camRealEnd("p1"); badSkin = null;
  badPerson = true; open(); tick(900); check(ctx.CAM_REAL.p1 && !people().length, "no people: still the place"); ctx.camRealEnd("p1"); badPerson = false; drop(/no person/); normal("refused people");
  refuse = "fixed"; ctx.openPhone("p1", "camera"); tick(800); press("shutter"); tick(1200); check(!ctx.CAM_REAL.p1 && ctx.PHONES.p1 && ctx.PHONES.p1.app === "camera" && !db.p1phone_cam_view, "camera refused: the phone comes back"); drop(/bad camera/); press("shutter"); tick(1800); check(st().review, "from then on the calculated photo"); tick(3000); refuse = null; ctx.playerCommand("p1", "/photo_real on"); check(ctx.camRealOn("p1"), "can be tried again"); ctx.closePhone("p1", true);
}
// ---- map: SKY PHOTO, the camera high above looking down ----------------------------------------------------------------
{
  drop(/./); chat.length = 0; ctx.MAP_SPOTS.length = 0; if (!ctx.PD("p1").apps.includes("map")) ctx.PD("p1").apps.push("map"); ctx.PD("p1").pins = []; pos.p1 = [0.5, 5, 0.5]; facing.p1 = [0, 0, 1]; delete ctx.PD("p1").skyZoom;
  ctx.mapRename("p1", ctx.mapAdd("p1", 12, 5, 9), "Home"); ctx.mapRename("p1", ctx.mapAdd("p1", 300, 5, -40), "Far cave");
  const tags = () => [...meshes.entries()].map(([id, m]) => ({ id, m, t: set[key("p1", id, "nameTagInfo")] })).filter((q) => q.t).map((q) => ({ m: q.m, s: q.t.content[0].str.trim(), px: parseFloat(q.t.content[0].style.fontSize), back: q.t.backgroundColor })), top = () => opt.p1middleTextTop.map((q) => q.str).join("");
  const eye = (P) => { const c = cam(), d = c.lookDirection, l = Math.hypot(...d), f = d.map((v) => v / l), r = [Math.hypot(f[1], f[2]) && 1, 0, 0], up = [0, f[2] * -1 * r[0] * -1, 0]; const U = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]], v = P.map((q, i) => q - c.position[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], T = Math.tan(c.fov * Math.PI / 360); return [dot(v, r) / dot(v, f) / T, dot(v, U) / dot(v, f) / T]; };      // [right, up], 1 = half the height
  ctx.openPhone("p1", "map"); tick(1200); press("sky"); tick(1800);
  check(ctx.CAM_REAL.p1 && !ctx.PHONES.p1 && cam().mode === "fixed" && cam().lookDirection[1] < -0.99 && cam().lookDirection[2] > 0 && Math.abs(cam().position[0] - 0.5) < 0.1, "sky photo is open " + JSON.stringify(cam()));
  check(near(2 * (cam().position[1] - 5) * Math.tan(cam().fov * Math.PI / 360), 64, 1) && /縦64m|64m/.test(top()), "64 blocks from top to bottom " + top());
  check(opt.p1fogChunkDistanceOverride === 24 && opt.p1minChunkAddDist.join() === "4,4" && solid() && sees("p2") !== false, "no fog, more world, people stay");
  check((opt.p1customButtons || []).map((b) => b.id).join() === "phone_real_in,phone_real_out" && opt.p1customButtons.every((b) => b.description), "buttons");
  const home = tags().find((q) => q.s === "Home"), far = tags().find((q) => /^Far cave +\d+m/.test(q.s)), up = ctx.phoneTextCfg("p1").up, at = (q) => eye([q.m.pos[0], q.m.pos[1] + up, q.m.pos[2]]), real = eye([12, 5, 9]);
  check(home && far && tags().length === 3 && home.back !== "transparent", "names " + tags().map((q) => q.s)); check(near(at(home)[0], real[0], 0.02) && near(at(home)[1], real[1] + 0.075, 0.03) && real[0] > 0 && real[1] > 0, "name over the place " + at(home) + " / " + real);
  check(at(far)[0] > 1.2 && at(far)[0] < 1.45 && at(far)[1] < 0, "far away: at the edge, in its direction " + at(far)); check(inner().every((m) => m.everyone === false), "only for me"); check(meshes.size < 60, "few meshes " + meshes.size);
  const n = cams.length; pos.p1[0] += 5; tick(400); check(ctx.CAM_REAL.p1 && cams.length === n && near(at(tags().find((q) => q.px && !/Home|Far/.test(q.s)))[0], eye(pos.p1)[0], 0.02), "walking: my name moves, the camera stays"); pos.p1[0] += 40; tick(800); check(cams.length === n + 1 && Math.abs(cam().position[0] - 45.5) < 0.1 && cam().blendInMs > 0, "at the edge the camera follows");
  ctx.onPlayerPressedButton("p1", "phone_real_out"); tick(300); check(near(2 * (cam().position[1] - 5) * Math.tan(cam().fov * Math.PI / 360), 128, 1), "zoom out"); for (let i = 0; i < 6; i++) { ctx.onPlayerPressedButton("p1", "phone_real_in"); tick(200); } check(near(2 * (cam().position[1] - 5) * Math.tan(cam().fov * Math.PI / 360), 32, 1), "closest");
  ctx.camRealClick("p1", false); tick(1500); normal("after the sky photo"); check(ctx.PHONES.p1 && ctx.PHONES.p1.app === "map" && !opt.p1fogChunkDistanceOverride && opt.p1minChunkAddDist.join() === "2,2", "back on the map"); ctx.closePhone("p1", true); check(!meshes.size, "no meshes left " + meshes.size);
  ctx.openSky("p1", null); tick(1800); check(ctx.PD("p1").skyZoom === 0 && ctx.CAM_REAL.p1, "open again"); hp.p1 = 50; tick(200); check(!ctx.CAM_REAL.p1, "hurt: hands free at once"); hp.p1 = 100; ctx.closePhone("p1", true); normal("after being hurt");
  ctx.openSky("p1", null); tick(1800); const box = ctx; ctx = boot(); ctx.onPlayerJoin("p1"); tick(300); check(cam().mode === "default" && !opt.p1fogChunkDistanceOverride, "new code while it is open: normal camera"); check(!meshes.size, "and its names are gone " + meshes.size); ctx = box; delete ctx.CAM_REAL.p1; ctx.OUTS = {};
  refuse = "fixed"; ctx.openSky("p1", null); tick(300); check(!ctx.CAM_REAL.p1 && chat.length, "camera refused: says so"); refuse = null; drop(/bad camera/); ctx.CAM_REAL_REFUSED = false; ctx.closePhone("p1", true); pos.p1 = [0.5, 5, 0.5]; ctx.PD("p1").pins = [];
}
check(saved().length === ctx.photosOf("p1").length && saved().every((p) => JSON.stringify(p).length < 5000), "size per photo " + saved().map((p) => JSON.stringify(p).length)); check(!ctx.PHONE_ERRORS.length, "errors " + ctx.PHONE_ERRORS.join(" | ")); check(![...chat, ...Object.values(hud)].some((l) => /\p{Extended_Pictographic}/u.test(l)), "no emoji");
if (errors.length) { console.error("FAILED (" + errors.length + "):\n" + errors.slice(0, 25).map((e) => e.slice(0, 500)).join("\n")); process.exit(1); }
console.log("[real_test] OK");
