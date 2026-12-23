// phone/test/hand_test.js - the camera as a phone in the hands: frame = photo, follow, controls, clean up.
//   node build.js && node test/hand_test.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const code = fs.readFileSync(path.join(__dirname, "..", "dist_world_code.js"), "utf8");
let clock = 1766000000000, nextId = 1, errors = [], db = {}, opt = {}, optLog = [], sounds = [], meshes = new Map(), WORLD = new Map(), refuse = {}, crouch = false, hp = 100, most = 0;
let pos = { p1: [0.5, 5, 0.5], p2: [40.5, 5, 40.5] }, facing = { p1: [0, 0, 1], p2: [0, 0, -1] };
const api = {
  attemptCreateMeshEntity(kind, o) { const id = nextId++; if (![o.width, o.height, o.depth].every((v) => v > 0)) throw new Error("bad size"); meshes.set(id, { kind, o, pos: null, rot: [0, 0, 0], set: {}, hidden: false }); most = Math.max(most, meshes.size); return id; },
  setPosition(id, x, y, z) { if (![x, y, z].every(Number.isFinite)) throw new Error("NaN"); meshes.get(id).pos = [x, y, z]; },
  setEntityRotation(id, x, y, z) { if (refuse.turn) throw new Error("no rotation"); if (![x, y, z].every(Number.isFinite)) throw new Error("NaN"); meshes.get(id).rot = [x, y, z]; }, getEntityRotation: (id) => meshes.get(id).rot,
  deleteMeshEntity(id) { if (!meshes.delete(id)) throw new Error("delete missing " + id); },
  setTargetedPlayerSettingForEveryone(id, k, v) { if (k === "canSee" && meshes.has(id)) meshes.get(id).hidden = v === false; }, setOtherEntitySettings(p, id, o) { for (const k in o) this.setOtherEntitySetting(p, id, k, o[k]); }, setOtherEntitySetting(p, id, k, v) { if (meshes.has(id)) meshes.get(id).set[p + k] = v; }, getOtherEntitySetting: () => null,
  getPlayerDbValue: (p, k) => (db[p + k] === undefined ? null : db[p + k]), setPlayerDbValue(p, k, v) { db[p + k] = v; }, getLobbyDbValue: () => null, setLobbyDbValue() {}, sendMessage() {}, broadcastMessage() {},
  getEntityName: (p) => (p === "p2" ? "Hanako" : "Taro"), getPlayerIds: () => Object.keys(pos), getPosition: (p) => pos[p].slice(), getPlayerFacingInfo: (p) => ({ camPos: [pos[p][0], pos[p][1] + 1.6, pos[p][2]], dir: facing[p] }),
  getHeldItem: () => null, setBlock() {}, configureShopCategory() {}, createShopItem() {}, getItemSlot: () => ({ name: "Smartphone" }), getBlock: (x, y, z) => WORLD.get(x + "," + y + "," + z) || (y >= 5 ? "Air" : "Grass Block"),
  getMobIds: () => [], getHealth: () => hp, isPlayerCrouching: () => crouch, getClientOption: (p, k) => (k === "playerZoom" ? 0 : k in opt ? opt[k] : null), setCameraZoom() {}, setCameraDirection() {},
  setClientOption(p, k, v) { if (refuse[k]) throw new Error("refused " + k); if (p === "p1") { opt[k] = v; optLog.push(k); } }, playSound(p, n) { sounds.push(n); }
};
let ctx;
const boot = () => { ctx = { api, Math, Date: { now: () => clock }, console, JSON, PHONE_DEBUG: (e) => errors.push(e.stack || String(e)) }; vm.createContext(ctx); vm.runInContext(code, ctx); return ctx; };
const check = (c, l) => { if (!c) errors.push("CHECK FAILED: " + l); };
const tick = (ms) => { for (let t = 0; t < ms; t += 50) { clock += 50; ctx.tick(50); } };
const V = () => ctx.CAM_VIEW.p1, H = () => V().ph, all = () => H().chrome.concat(H().content), D = () => ctx.PPD.p1;
const text = () => all().filter((id) => ctx.PMESH[id].isLabel).map((id) => meshes.get(id).set.p1nameTagInfo.content[0].str).join(" | ");
const click = (alt) => { tick(350); if (alt) ctx.onPlayerAltAction("p1", 0, 0, 0, null, null); else ctx.onPlayerClick("p1", false, 0, 0, 0, null, null); };
const key = (b) => { tick(200); ctx.onPlayerPressedButton("p1", "phone_cam_" + b); };
const clean = () => !V() && !opt.touchscreenActionButton && !opt.customButtons && !opt.cameraTint && (!opt.gameCamera || opt.gameCamera.mode === "default") && [...meshes.keys()].every((id) => ctx.PMESH[id] && ctx.PMESH[id].pid === "p1" && ctx.PHONES.p1);
const norm = (v) => { const l = Math.hypot(...v); return v.map((q) => q / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// where a corner of a mesh is on the screen: x, y as tangents (cx = 1: the side toward the left of the player, the front looks at him). The mesh is turned like the game does it: first x, then y (left-handed)
const seen = (id, cx, cy) => {
  const m = meshes.get(id), M = ctx.PMESH[id], a = -m.rot[0], b = m.rot[1],      // the game turns the other way round x (seen in a picture of the game, 2026-12-23)
     x = cx * m.o.width / 2, y = cy * m.o.height / 2, z = m.o.depth / 2, y1 = y * Math.cos(a) - z * Math.sin(a), z1 = y * Math.sin(a) + z * Math.cos(a);
  const p = [m.pos[0] + x * Math.cos(b) + z1 * Math.sin(b), m.pos[1] + (M.mid ? 0 : m.o.height / 2) + y1, m.pos[2] - x * Math.sin(b) + z1 * Math.cos(b)], c = ctx.camViewSees(V(), 1).v, o = c.o, f = norm(V().mode === "SELFIE" ? V().stand.dir : facing.p1), r = norm([f[2], 0, -f[0]]), u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]], q = p.map((v, i) => v - o[i]), d = dot(q, f);
  return { x: dot(q, r) / d, y: dot(q, u) / d, d, p, c };
};
const open = (what) => { tick(300); ctx.openPhone("p1", "camera"); tick(400); check(V() && H(), "camera is in the hands " + (what || "")); };
db = { p1phone_lang_ok: true, p1phone_letters: "off", p2phone_lang_ok: true, p2phone_letters: "off" };
boot(); ctx.onPlayerJoin("p1"); ctx.onPlayerJoin("p2"); D().lang = "jp"; tick(200);

// ---- 1) the hole of the phone = the photo, from every angle and with every lens; nobody else sees it
open();
check(all().every((id) => meshes.get(id).hidden && meshes.get(id).set.p1canSee === true && meshes.get(id).set.p2canSee === undefined), "only the owner sees it");
check(all().length < 75, "few meshes " + all().length); check(ctx.onPlayerAttemptBreakBlock("p1") === "preventChange", "nothing breaks");
const edges = (what) => {
  const h = ctx.handHalf(), w = h * 1.5, k = H().k, glass = H().chrome.map((id) => ctx.PMESH[id]).filter((m) => m.color === "#07080a"), at = (x, y) => glass.find((m) => Math.sign(Math.round(m.lx / H().S * 100) * x || 1) === 1 && Math.abs(m.lx / H().S - x) < 0.35 && Math.abs(m.ly / H().S - y) < 0.12);
  const top = at(0.08, h), bottom = at(0.08, -h), left = at(-w - 0.1, 0), right = at(w + 0.18, 0);
  const near = (a, b, l) => check(Math.abs(a - b) < 0.012 * k, what + ": " + l + " " + a.toFixed(4) + " / " + b.toFixed(4));
  near(seen(top.id, 0, -1).y, h * k, "upper edge"); near(seen(bottom.id, 0, 1).y, -h * k, "lower edge"); near(Math.abs(seen(left.id, -1, 0).x), w * k, "left edge a"); near(Math.abs(seen(right.id, 1, 0).x), w * k, "right edge");
  for (const id of [top.id, left.id]) { const s = seen(id, id === top.id ? 0 : -1, id === top.id ? -1 : 0), q = s.c.locate(s.p); check(q && Math.abs((id === top.id ? q[1] : Math.abs(q[0])) - 0.5) < 0.012, what + ": the photo ends at the frame " + JSON.stringify(q)); }
};
for (const f of [[0, 0, 1], [1, 0, 0], [0.5, 0.45, 0.7], [-0.6, -0.7, -0.3], [0.1, 0.95, -0.2], [-0.8, 0.1, 0.4]]) { facing.p1 = norm(f); tick(200); edges("view " + f); }
{ for (let i = 0; i < 400; i++) { facing.p1 = norm([-0.8 + i * 0.001, 0.1, 0.4]); tick(50); } edges("turned very slowly"); }
facing.p1 = [0, 1, 0]; tick(100); facing.p1 = [0, -1, 0]; tick(100); facing.p1 = [0, 0, 1]; tick(200);
for (let i = 1; i < 5; i++) { click(true); tick(100); check(V().zoom === ctx.CAM_ZOOMS[i] && text().includes(ctx.CAM_ZOOMS[i].toFixed(1) + "x"), "zoom " + text()); edges("zoom " + V().zoom); }
click(true); tick(100); check(V().zoom === 1 && opt.gameCamera.mode === "default", "once around");
// walking: it stays in front, a wall brings it closer (same look)
for (let i = 0; i < 20; i++) { pos.p1 = [0.5, 5, 0.5 + i * 0.2]; tick(50); } tick(200); edges("after walking");
WORLD.set("0,6,5", "Stone"); pos.p1 = [0.5, 5, 4.4]; tick(400); check(H().near && H().D < 0.5, "wall: closer " + H().D); edges("at a wall"); WORLD.clear(); tick(1200); check(!H().near, "free again"); pos.p1 = [0.5, 5, 0.5]; tick(300);

// ---- 2) photo: shutter, pressed button, small picture; the text for the first seconds
ctx.camViewClose("p1"); open(); check(/左クリック: 撮影/.test(text()) && /しゃがむ/.test(text()), "help " + text()); tick(7000); check(!/左クリック/.test(text()), "help goes away " + text());
{ const s0 = JSON.stringify(V().key.shutter), t0 = V().key.thumb; click(false); check(sounds.includes(ctx.PHONE_CONFIG.CAM_SOUND_SHUTTER) && opt.cameraTint, "shutter"); tick(50); check(V().key.shutter !== undefined && JSON.stringify(V().key.shutter) !== s0, "the button goes in"); tick(300); check(JSON.stringify(V().key.shutter) === s0 && !opt.cameraTint, "and out");
  tick(6000); check(V().key.thumb !== t0 && V().g.thumb.length > 3, "the last photo is there"); const p = ctx.photosOf("p1")[0]; check(p && Math.abs(p.real.f - 2 * Math.atan(ctx.handHalf()) * 180 / Math.PI) < 0.3, "photo = the hole " + JSON.stringify(p && p.real)); }
// ---- 3) focus: a face, not through a wall; else the square in the middle for a moment
pos.p2 = [1.5, 5, 6.5]; tick(500); check(V().face2 && V().face2.id === "p2" && /Hanako/.test(text()), "square on the face " + text());
{ const m = V().g.focus.map((id) => ctx.PMESH[id]).filter((q) => !q.isLabel), x = m.reduce((s, q) => s + q.wx, 0) / m.length, y = m.reduce((s, q) => s + q.wy, 0) / m.length, z = m.reduce((s, q) => s + q.wz, 0) / m.length, a = norm([x - 0.5, y - 6.6, z - 0.5]), b = norm([1, 0, 6]); check(Math.abs(a[0] - b[0]) < 0.02, "at the right place " + a + " / " + b); }
for (let x = -2; x < 4; x++) for (let y = 5; y < 9; y++) WORLD.set(x + "," + y + ",4", "Stone"); tick(500); check(!V().face2, "not through a wall"); WORLD.clear(); pos.p2 = [40.5, 5, 40.5]; tick(500); check(!V().face2 && !/Hanako/.test(text()), "gone");
facing.p1 = norm([0.5, 0, 1]); tick(350); const sq = () => V().sq.filter((id) => !ctx.PMESH[id].hid).length, ids0 = V().sq.join(); check(sq() === 11, "focus in the middle " + sq()); tick(1500); check(!sq() && V().sq.join() === ids0, "disappears, the same meshes stay"); facing.p1 = [0, 0, 1];

// ---- 4) the buttons of the game, timer, selfie, video, menu
check(opt.customButtons.length === 7 && opt.customButtons.every((b) => /^Key[A-Z]$/.test(b.keycode) && b.description && b.icon) && new Set(opt.customButtons.map((b) => b.keycode)).size === 7, "7 buttons with a text");
key("filter"); check(ctx.camSet("p1").filter === "MONO" && text().includes(ctx.camWord("p1", "MONO")), "FILTER " + text()); key("flash"); check(ctx.camSet("p1").flash === false, "FLASH");
key("timer"); check(ctx.camSet("p1").timer === 3 && /3秒/.test(text()), "TIMER"); click(false); tick(100); check(V().count && V().g.count.length === 1, "big number"); tick(3300); check(!V().count, "photo after it"); tick(6000); check(ctx.photosOf("p1").length === 2, "saved"); while (ctx.camSet("p1").timer) key("timer");
key("selfie"); tick(200); check(V().mode === "SELFIE" && opt.gameCamera.mode === "fixed" && opt.gameCamera.fov > ctx.CAM_VIEW_SELFIE_FOV, "SELFIE"); edges("selfie"); { const s = seen(H().chrome[0], 0, 0); check(s.d > 0.2 && s.d < 1.5, "the phone is in front of the camera " + s.d); }
click(false); tick(6000); { const p = ctx.photosOf("p1")[0]; check(p.mode === "SELFIE" && Math.abs(p.real.f - ctx.CAM_VIEW_SELFIE_FOV) < 1, "selfie as before " + p.real.f); } key("selfie"); check(V().mode === "PHOTO", "back");
key("kind"); check(D().camVideo && opt.touchscreenActionButton === "録画", "VIDEO"); click(false); tick(2200); check(ctx.recActive("p1") && /00:03/.test(text()) && opt.customButtons === null, "recording " + text()); key("kind"); check(D().camVideo, "no change while recording"); click(false); tick(9000); check(ctx.vidsOf("p1").length === 1, "video saved"); if (ctx.CAM_REAL.p1) ctx.camRealEnd("p1"); ctx.closePhone("p1", true); D().camVideo = false; check(clean(), "clean after the video");
open(); key("album"); check(!V() && ctx.PHONES.p1.app === "gallery", "ALBUM"); ctx.closePhone("p1", true); check(!meshes.size, "nothing left"); open(); key("close"); check(clean() && !ctx.PHONES.p1, "CLOSE");
open(); crouch = true; tick(100); crouch = false; check(!V() && ctx.PHONES.p1.app === "cammenu", "crouch: menu"); ctx.closePhone("p1", true); check(clean(), "clean");
for (const lang of ["en", "jp"]) { D().lang = lang; open(lang); check(!/undefined|NaN/.test(text()), "texts " + text()); ctx.camViewClose("p1"); }

// ---- 5) every way out gives everything back
for (const way of ["hurt", "phone", "leave", "close", "reload"]) {
  open(way); click(true); tick(1100);
  if (way === "hurt") { hp = 80; tick(100); hp = 100; }
  if (way === "phone") { ctx.playerCommand("p1", "/phone"); ctx.closePhone("p1", true); }
  if (way === "leave") { ctx.onPlayerLeave("p1"); check(clean(), "leave"); ctx.onPlayerJoin("p1"); }
  if (way === "close") ctx.onClose();
  if (way === "reload") { boot(); ctx.onPlayerJoin("p1"); ctx.onPlayerJoin("p2"); check(!meshes.size, "old meshes are swept " + meshes.size); }
  check(clean() && !meshes.size, "clean: " + way + " " + meshes.size + " " + JSON.stringify(opt.customButtons)); tick(300);
}
// ---- 6) refused things: the plain camera instead; other styles; tilt
refuse = { customButtons: true }; open("without buttons"); click(false); tick(6000); refuse = {}; ctx.camViewClose("p1"); errors = errors.filter((e) => !/refused customButtons/.test(e));
ctx.playerCommand("p1", "/cam_tilt 0"); open(); facing.p1 = norm([0, 0.5, 1]); tick(100); check(all().every((id) => Math.abs(meshes.get(id).rot[0]) < 1e-9), "/cam_tilt 0: upright"); ctx.playerCommand("p1", "/cam_tilt 1"); open(); check(all().every((id) => Math.abs(meshes.get(id).rot[0] - H().tilt) < 1e-6) && H().tilt > 0.4, "/cam_tilt 1"); ctx.playerCommand("p1", "/cam_tilt -1"); facing.p1 = [0, 0, 1];
ctx.playerCommand("p1", "/phone_turn 90"); ctx.openPhone("p1", "camera"); tick(200); check(V() && !V().ph && !!opt.middleTextLower, "4 directions only: the plain camera"); ctx.camViewClose("p1"); ctx.playerCommand("p1", "/phone_turn 360");
for (const s of ["view", "phone"]) { ctx.playerCommand("p1", "/cam_style " + s); ctx.openPhone("p1", "camera"); tick(300); check(s === "view" ? V() && !V().ph : ctx.PHONES.p1 && ctx.PHONES.p1.hollow, "/cam_style " + s); ctx.camViewClose("p1"); ctx.closePhone("p1", true); } ctx.playerCommand("p1", "/cam_style hand"); open("again"); ctx.camViewClose("p1"); check(!meshes.size, "nothing left at the end");

if (errors.length) { console.log("FAILED:\n" + [...new Set(errors)].slice(0, 30).join("\n")); process.exit(1); }
console.log("hand_test: all passed, most meshes " + most);
