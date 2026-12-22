// phone/test/camera_test.js - CAMERA + GALLERY against a mock Bloxd api with a small landscape.
//   node build.js && node test/camera_test.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const code = fs.readFileSync(path.join(__dirname, "..", "dist_world_code.js"), "utf8");
let clock = 1766000000000, nextId = 1, reads = 0, gameZoom = 0, refuseCamera = false, refusePhoto = false, blockError = false;
const errors = [], chat = [], db = {}, meshes = new Map(), hud = {}, rich = {}, sounds = [], view = { zoom: [], cam: null }, WORLD = new Map(), mobs = {};
const pos = { p1: [0.5, 5, 0.5] }, facing = { p1: [0, 0, 1], p2: [0, 0, -1], p3: [0, 0, 1] };
const names = { p1: "Taro", p2: "Ken", p3: "Yui" };
let ctx;
const api = {
  attemptCreateMeshEntity(kind, o) { const id = nextId++; meshes.set(id, { o, pos: null, everyone: true, seenBy: new Set(), set: {} }); return id; },
  setPosition(id, x, y, z) { if (![x, y, z].every(Number.isFinite)) throw new Error("NaN"); meshes.get(id).pos = [x, y, z]; },
  deleteMeshEntity(id) { if (!meshes.delete(id)) throw new Error("delete missing " + id); },
  setTargetedPlayerSettingForEveryone(id, k, v) { if (k === "canSee") meshes.get(id).everyone = v; },
  setOtherEntitySetting(p, id, k, v) { const m = meshes.get(id); if (k === "canSee" && v) m.seenBy.add(p); else m.set[k] = v; },
  getPlayerDbValue: (p, k) => (db[p + k] === undefined ? null : db[p + k]), setPlayerDbValue(p, k, v) { if (typeof v !== "string" && typeof v !== "number" && typeof v !== "boolean") throw new Error("bad db value"); db[p + k] = v; },
  sendMessage(p, t) { chat.push(p + ": " + (typeof t === "string" ? t : JSON.stringify(t))); }, getEntityName: (p) => names[p] || p,
  getPlayerIds: () => Object.keys(pos), getPosition(p) { return (pos[p] || mobs[p][1]).slice(); },
  getPlayerFacingInfo(p) { const q = pos[p]; if (!q) throw new Error("no player"); return { camPos: [q[0], q[1] + 1.6, q[2]], dir: facing[p] }; },
  getHeldItem: () => null, setBlock() {}, configureShopCategory() {}, createShopItem() {}, getItemSlot: () => ({ name: "Smartphone" }), giveItem() {},
  getBlock(x, y, z) { reads++; if (blockError) throw new Error("chunk"); const w = WORLD.get(x + "," + y + "," + z); return w || (y >= 5 ? "Air" : y === 4 ? "Grass Block" : "Dirt"); },
  getMobIds: () => Object.keys(mobs), getEntityType: (id) => (mobs[id] ? mobs[id][0] : "Player"),
  getClientOption: (p, k) => (k === "playerZoom" ? gameZoom : null), setCameraZoom(p, z) { view.zoom.push(z); }, setCameraDirection(p, d) { facing[p] = d.slice(); },
  setClientOption(p, k, v) {
    if (k === "gameCamera") {
      if (refuseCamera) throw new Error("bad camera");
      if (v.mode !== "default" && !(v.mode === "follow" && v.target === p && v.anchor === "eye" && v.fov > 1 && v.fov < 170)) throw new Error("bad gameCamera");
      view.cam = v; if (v.lookDirection) facing[p] = v.lookDirection.slice();
    }
    if (k !== "RightInfoText") return;
    if (typeof v !== "string") {
      if (refusePhoto && v.length > 40) throw new Error("too long");
      if (!v.every((s) => typeof s.str === "string" && /^#[0-9a-f]{6}$/.test(s.style.color) && /^\d+px$/.test(s.style.fontSize))) throw new Error("bad HUD");
      rich[p] = v; v = v.map((s) => s.str).join("");
    } else rich[p] = null;
    hud[p] = v;
  },
  playSound(p, n) { sounds.push(n); }
};
const boot = () => { const c = { api, Math, Date: { now: () => clock }, console, JSON, PHONE_DEBUG: (e) => errors.push(e.stack || String(e)) }; vm.createContext(c); vm.runInContext(code, c); return c; };
const check = (c, l) => { if (!c) errors.push("CHECK FAILED: " + l); };
let most = 0;
const count = () => { const p = ctx.PHONES.p1; return p ? p.chrome.length + p.content.length : 0; };
const tick = (ms) => { for (let t = 0; t < ms; t += 50) { clock += 50; ctx.tick(50); most = Math.max(most, count()); } };
const st = () => ctx.PHONES.p1.appState.camera, ids = () => ctx.PHONES.p1.content.concat(ctx.PHONES.p1.chrome);
const press = (b) => { tick(300); check(ids().some((id) => ctx.PMESH[id].btnId === b), "button exists: " + b); ctx.phonePressBtn("p1", b); };
const snap = () => { press("shutter"); tick(1050); }, last = () => ctx.getPlayerPhotos("p1")[0];
const rgb = (h) => ctx.camRgb(h), near = (a, b, e) => Math.abs(a - b) <= e;
const norm = () => { const z = view.zoom[view.zoom.length - 1]; return (!view.cam || view.cam.mode === "default") && z === gameZoom && !db.p1phone_cam_view; };
const clear = (n) => { ctx.PPD.p1.photos = []; ctx.photosSave("p1"); };
const box = (x0, x1, y0, y1, z0, z1, b) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) WORLD.set(x + "," + y + "," + z, b); };
const toZoom = (z) => { let g = 0; while (st().zoom !== z && g++ < 6) press("zoom"); tick(1200); };

// ---- installed on old phones too, once
db.p1phone_apps = JSON.stringify(["map", "bank", "casino", "board", "store", "settings"]);
ctx = boot(); ctx.onPlayerJoin("p1"); tick(100); ctx.phoneTextCfg("p1").seen = true;
ctx.playerCommand("p1", "/photo_real off");      // here: the calculated photo; the real view has its own test (real_test.js)
check(ctx.PPD.p1.apps.includes("camera") && ctx.PPD.p1.apps.includes("gallery") && ctx.APP_REGISTRY.camera && ctx.APP_REGISTRY.gallery, "apps added to an old phone");

// ---- finder: a real hole, brackets = edge of the photo
box(4, 8, 5, 8, 12, 15, "Maple Wood Planks"); box(-9, -5, 7, 10, 16, 20, "Maple Leaves"); box(-7, -7, 5, 6, 18, 18, "Maple Log"); box(-20, 20, 5, 9, 40, 41, "Stone");
ctx.openPhone("p1", "home"); tick(300); press("__app:camera"); tick(1500);
{
  const ph = ctx.PHONES.p1, eye = [0.5, 6.6, 0.5], v = ctx.camFinderView(ph, st());
  const hits = (d) => ids().filter((id) => { const m = ctx.PMESH[id]; return ctx.pRayBox(eye, d, [m.wx, m.wy, m.wz], m.ww / 2, m.wh / 2, m.wd / 2) >= 0; });
  for (const [a, b] of [[0, 0], [0.2, 0.2], [-0.3, 0.1], [0.4, -0.2], [0.05, -0.35], [-0.42, 0.25]]) check(!hits(v.at(a, b)).length, "finder is see-through at " + a + "," + b);
  check(ctx.camAngle(v.at(0, 0), facing.p1) < 1, "finder is centered on the view");
  for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) check(hits(v.at(a * 0.497, b * 0.495)).length > 0 && hits(v.at(a * 0.44, b * 0.42)).length === 0, "bracket at the photo edge " + a + b);
  const w = ctx.camAngle(v.at(-0.5, 0), v.at(0.5, 0)), h = ctx.camAngle(v.at(0, -0.5), v.at(0, 0.5));
  check(w > 22 && w < 40 && near(w / h, 1.5, 0.05), "3:2 view, " + w.toFixed(1) + " x " + h.toFixed(1) + " degrees");
  check(Math.abs(v.locate([0.5 + 3, 6.6, 20.5])[0]) < 0.5 && v.locate([0.5, 6.6, -20]) === null, "locate");
}
check(/\[ZOOM: 1\.0x\] \[FILTER: NORMAL\] \[TIMER: OFF\]/.test(hud.p1) && /\[FLASH: ON\] \[残: 8\/8\]/.test(hud.p1), "status text\n" + hud.p1);

// ---- capture: 4 - 6 ticks, CAPTURING, then sound + flash + message
{
  tick(300); sounds.length = chat.length = 0; ctx.phoneHandleClick("p1", null, false);           // click through the finder
  check(st().job && !sounds.includes("cameraShutter") && !chat.length, "nothing is announced before the photo is ready");
  tick(50); check(ids().some((id) => (meshes.get(id).o.interactionPrompt || "").includes("CAPTURING...")) && /CAPTURING\.\.\./.test(ctx.PHONES.p1.hud.join("\n")), "CAPTURING... is shown");
  let n = 1; const px = [st().job.i]; let r = reads, worst = 0;
  while (st().job && n < 30) { r = reads; tick(50); worst = Math.max(worst, reads - r); n++; if (st().job) px.push(st().job.i); }
  check(n >= 10 && n <= 14, "1536 pixels in " + n + " ticks"); check(px.every((v, i) => v - (px[i - 1] || 0) <= 128), "at most 128 pixels per tick " + px);
  check(worst <= 6100, "getBlock calls per tick " + worst);
  check(sounds.filter((s) => s === "cameraShutter").length === 1 && chat.some((c) => /PHOTO SAVED \(1\/8\)/.test(c)), "shutter sound and message when it is ready");
  const white = () => ids().some((id) => { const o = meshes.get(id).o; return o.width > 0.9 && o.height > 1.7 && o.diffuseColor.join() === "255,255,255"; });
  check(white(), "white flash"); tick(200); check(!white(), "flash is over"); tick(300);
  check(st().review && (hud.p1.match(/\u2588/g) || []).length === 24 * 16 * 2, "the photo in the HUD: 24 x 16"); tick(5000);
  check(!st().review && !/\u2588/.test(hud.p1), "back to the finder");
}
const P = last();
{ // an old photo (24 x 16) still works; data that is too long is saved with less detail
  const h = ctx.photoHalf(P), old = { id: "old", w: 24, h: 16, pal: h.pal, px: h.px, filter: "NORMAL", mode: "PHOTO", zoom: 1, subjects: [], dist: [], pos: [0, 5, 0], time: 1, fav: false };
  check(ctx.photoOk(old) && ctx.buildPhotoRichText(old).map((q) => q.str).join("").split("\n")[0].length === 48 && /older|before/.test(ctx.realPhotoWhyNot("p1", old)) === false && ctx.realPhotoWhyNot("p1", old), "old photo");
  const set = api.setPlayerDbValue, keep = ctx.PPD.p1.photos.slice(); api.setPlayerDbValue = (p, k, v) => { if (k === "phone_photos_hd" && v.length > 3500) throw new Error("too long"); set(p, k, v); };
  const big = JSON.parse(JSON.stringify(P)); check(ctx.photoAdd("p1", big) && big.w === 24 && big.px.length === 384, "too long to save: less detail"); api.setPlayerDbValue = set; ctx.PPD.p1.photos = keep; ctx.photosSave("p1"); ctx.PHONE_ERRORS.length = 0; errors.splice(0, errors.length, ...errors.filter((e) => !/too long/.test(e)));
}
check(P.w === 48 && P.h === 32 && P.px.length === 1536 && ctx.photoColors(P).length === 1536 && ctx.photoColors(P).every((c) => /^#[0-9a-f]{6}$/.test(c)), "1536 pixels");
check(P.pal.length / 6 <= 56 && P.pal.length / 6 >= 8, "palette of " + P.pal.length / 6);
check(db.p1phone_photos_hd.length < 2600 && JSON.parse(db.p1phone_photos_hd)[0].id === P.id, "saved with " + db.p1phone_photos_hd.length + " characters");
{ // what is in the picture: grass below, sky on top, the wall of planks on one side only
  const c = ctx.photoColors(P).map(rgb), at = (x, y) => c[y * 48 + x], g = at(24, 31), s = at(24, 0);
  check(g[1] > g[0] && g[1] > g[2] + 30, "grass at the bottom " + g); check(s[2] > 215 && s[2] > s[0], "sky at the top " + s);
  let planks = [0, 0]; for (let y = 0; y < 32; y++) for (let x = 0; x < 48; x++) { const q = at(x, y); if (q[0] > q[2] + 30 && q[0] > q[1] + 10) planks[x < 24 ? 0 : 1]++; }
  check(Math.max(...planks) > 60 && Math.min(...planks) === 0, "planks on one side " + planks);
}

// ---- light, sky, haze, colors
{
  const g = ctx.PHONE_CONFIG.CAM_GRAIN; ctx.PHONE_CONFIG.CAM_GRAIN = 0; WORLD.set("30,20,30", "Stone");
  const job = (o) => ctx.camNewJob({ o, range: 60, ents: [], flash: false, w: 1, h: 1 }), stone = ctx.camBlock("Stone").top;
  for (const [o, k, f] of [[[30.5, 23.5, 30.5], 1.15, "top"], [[27.5, 20.5, 30.5], 0.95, "side x"], [[30.5, 20.5, 33.5], 0.85, "side z"], [[30.5, 17.5, 30.5], 0.7, "bottom"]]) {
    const q = ctx.camSample(job(o), ctx.camDir(o, [30.5, 20.5, 30.5])).c, fog = 0.35 * 2.5 / 60, want = stone[0] * k * (1 - fog) + ctx.CAM_SKY_LOW[0] * fog;
    check(near(q[0], want, 0.6), f + " " + q[0].toFixed(1) + " = " + want.toFixed(1));
  }
  const lo = ctx.camSky(0.01), mid = ctx.camSky(0.4), hi = ctx.camSky(1); check(lo[0] > mid[0] + 40 && mid[0] > hi[0] + 40 && hi[2] > hi[0] + 100 && lo[0] > 210, "sky: pale at the horizon, deep blue on top");
  const c = ctx.camShadeAt([0, 0, 0], 1, 60, { range: 60 }); check(near(c[0], ctx.CAM_SKY_LOW[0] * 0.35, 0.5), "35 % haze at 60 blocks"); check(ctx.camShadeAt([0, 0, 0], 1, 20, { range: 60 })[0] < c[0] / 2, "less haze nearby");
  ctx.PHONE_CONFIG.CAM_GRAIN = g;
  const col = (n) => ctx.camHex(ctx.camBlock(n).top);
  check(new Set(["Grass Block", "Dirt", "Stone", "Messy Stone", "Brick", "Maple Wood Planks", "Maple Leaves", "Water", "Sand", "Snow", "Red Wool", "Blue Concrete", "Gold Ore", "Diamond Ore", "Block of Gold", "Red Tulip", "Lava", "Obsidian"].map(col)).size === 18, "every kind of block has its own color");
  check(ctx.camBlock("Glass").clear > 0.5 && ctx.camBlock("Air").skip && ctx.camBlock("Unloaded").unloaded, "glass, air, unloaded");
}

// ---- people and mobs
{
  pos.p2 = [0.5, 5, 8.5]; clear(); const E = ctx.camEntities([0.5, 6.6, 0.5], 60, "p1"), shirt = E.find((e) => e.id === "p2").parts[1][5]; snap();
  const near3 = (c, h) => { const a = rgb(c), b = rgb(h); return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 60; };
  const n1 = ctx.photoColors(last()).filter((c) => near3(c, shirt)).length;
  check(last().subjects.join() === "Ken" && near(last().dist[0], 8, 0.4) && n1 >= 18, "Ken is in the photo: " + last().subjects + " " + last().dist + " shirt pixels " + n1);
  tick(5000); toZoom(2); check(ctx.PHONES.p1.lens === 2 && view.cam.mode === "follow" && view.cam.fov < 45, "zoom 2: the view is magnified"); snap(); tick(3000);
  check(last().zoom === 2, "zoom is saved");
  const v1 = ctx.camAngle(ctx.camFinderView(ctx.PHONES.p1, st()).at(-0.5, 0), ctx.camFinderView(ctx.PHONES.p1, st()).at(0.5, 0)); toZoom(5);
  const v2 = ctx.camAngle(ctx.camFinderView(ctx.PHONES.p1, st()).at(-0.5, 0), ctx.camFinderView(ctx.PHONES.p1, st()).at(0.5, 0)); check(near(v1 / v2, 2.5, 0.1), "angle gets smaller with zoom " + v1.toFixed(1) + " " + v2.toFixed(1));
  toZoom(1); check(view.cam.mode === "default" && ctx.PHONES.p1.lens === 1, "zoom 1 = normal view");
  // focus: green on a player, yellow on a mob, nothing behind a wall
  const af = () => st().g.af.map((id) => meshes.get(id).o.diffuseColor.join())[0];
  tick(1200); check(st().lock && st().lock.name === "Ken" && af() === "48,240,112", "focus frame is green"); const y = ctx.PMESH[st().g.af[1]].wy; check(y < 6.5, "frame is on the person");
  box(-2, 2, 5, 8, 5, 5, "Stone"); tick(1500); check(!st().lock && af() === "244,246,250", "hidden behind a wall: white"); clear(); snap(); check(!last().subjects.length, "not in the photo behind a wall"); tick(5000);
  for (const k of [...WORLD.keys()]) if (/,5$/.test(k)) WORLD.delete(k);
  delete pos.p2; mobs.m1 = ["Pig", [0.5, 5, 7.5]]; tick(1500); check(st().lock && st().lock.mob && af() === "255,208,32", "yellow on a mob"); snap(); check(last().subjects.join() === "Pig", "mob in the photo"); tick(5000); delete mobs.m1;
}

// ---- filters
{
  clear(); const spread = (c) => Math.max(...c) - Math.min(...c), avg = (p) => { let s = 0; for (const c of ctx.photoColors(p)) s += spread(rgb(c)); return s / ctx.photoColors(p).length; };
  snap(); const base = avg(last()); tick(5000);
  for (const f of ["MONO", "SEPIA", "VIVID", "NIGHT"]) {
    press("filter"); snap(); const p = last(), C = ctx.photoColors(p).map(rgb); check(p.filter === f, "filter " + f);
    if (f === "MONO") check(C.every((c) => spread(c) <= 1), "MONO is gray"); if (f === "SEPIA") check(C.every((c) => c[0] >= c[1] && c[1] > c[2]), "SEPIA is brown");
    if (f === "VIVID") check(avg(p) > base * 1.2, "VIVID " + avg(p).toFixed(0) + " > " + base.toFixed(0)); if (f === "NIGHT") check(C.every((c) => c[1] > c[0] && c[1] > c[2]), "NIGHT is green");
    tick(5000);
  }
  press("filter"); check(JSON.parse(db.p1phone_cam_set).filter === "NORMAL", "settings saved");
}

// ---- timer, cancel, flash off, grid
{
  clear(); press("timer"); press("flash"); press("grid"); check(st().g.finder.length === 12, "3 x 3 guide lines"); sounds.length = 0; tick(300); ctx.phonePressBtn("p1", "shutter");
  const seen = []; for (let i = 0; i < 100 && !ctx.photosOf("p1").length; i++) { tick(50); if (st().count && seen[seen.length - 1] !== st().count.n) seen.push(st().count.n); }
  check(seen.join() === "3,2,1" && sounds.filter((s) => s === "beep").length === 3 && ctx.photosOf("p1").length === 1, "3, 2, 1, photo: " + seen); check(!st().plate, "no flash when it is off"); tick(5000);
  press("shutter"); tick(1100); check(st().count && st().count.n === 2, "counting"); press("shutter"); tick(4000); check(!st().count && ctx.photosOf("p1").length === 1 && chat.some((c) => /TIMER CANCELED/.test(c)), "timer canceled");
  press("timer"); press("timer"); press("flash"); press("grid"); check(ctx.camSet("p1").timer === 0, "timer OFF -> 3s -> 5s -> OFF");
}

// ---- 8 photos, not more; reload from the data; broken data
{
  clear(); for (let i = 0; i < 9; i++) { snap(); tick(1800); }
  check(ctx.photosOf("p1").length === 8 && chat.some((c) => /ALBUM FULL \(8\/8\)/.test(c)), "at most 8 photos"); check(db.p1phone_photos_hd.length < 21000, "8 photos: " + db.p1phone_photos_hd.length + " characters");
  const all = JSON.stringify(ctx.photosOf("p1")); ctx.PPD.p1.photos = null; check(JSON.stringify(ctx.photosOf("p1")) === all, "same after loading");
  const keep = db.p1phone_photos_hd;
  for (const bad of ["{", "[1,null]", JSON.stringify([{ id: "x", w: 24, h: 16, pal: "ff0000", px: "B".repeat(384) }]), "5"]) { db.p1phone_photos_hd = bad; ctx.PPD.p1.photos = null; check(ctx.photosOf("p1").length === 0, "broken data is ignored " + bad.slice(0, 9)); }
  db.p1phone_photos_hd = keep; ctx.PPD.p1.photos = null;
}

// ---- rich text, gallery
{
  const p = last(), R = ctx.buildPhotoRichText(p), T = R.map((q) => q.str).join("").split("\n"); check(T.length === 17 && T.slice(0, 16).every((r) => r === "\u2588".repeat(48)), "16 rows of 24 square pixels");
  const one = ctx.buildPhotoRichText(p, { chars: 1, size: 18 }); check(one.map((q) => q.str).join("").split("\n")[0] === "\u2588".repeat(48) && one[0].style.fontSize === "18px", "1 block per pixel");
  let i = 0; const C = ctx.photoColors(ctx.photoHalf(p)); check(R.every((q) => { for (const ch of q.str) if (ch !== "\n") { if (C[i >> 1] !== q.style.color) return false; i++; } return true; }) && i === 768, "colors of the text = colors of the photo");
  press("gallery"); tick(400); const G = () => ctx.PHONES.p1.appState.gallery; check(ctx.PHONES.p1.app === "gallery" && G().id === p.id && norm(), "GALLERY shows the newest photo");
  check(/写真 1\/8/.test(hud.p1) && /\u2588{48}\n/.test(hud.p1) && /ZOOM: 1\.0x   FILTER: NORMAL/.test(hud.p1) && /座標: X \d+  Y \d+  Z \d+/.test(hud.p1) && /写っている人: /.test(hud.p1) && /20\d\d\/\d\d\/\d\d \d\d:\d\d/.test(hud.p1), "photo and data in the HUD\n" + hud.p1.replace(/\u2588/g, ""));
  check(hud.p1.split("\n").findIndex((l) => /\u2588/.test(l)) === 1, "photo right after the first line");
  press("older"); tick(300); check(G().id === ctx.photosOf("p1")[1].id && /写真 2\/8/.test(hud.p1), "NEXT"); press("newer"); press("newer"); check(G().id === ctx.photosOf("p1")[7].id, "PREV goes round"); press("older");
  press("fav"); check(JSON.parse(db.p1phone_photos_hd)[0].fav === true, "FAV saved");
  press("view"); tick(300); check(ctx.photoFitNo("p1") === 1 && rich.p1.some((q) => q.style.fontSize === "7px" && /\u2588/.test(q.str)) && /\u2588{96}\n/.test(hud.p1), "VIEW: all 48 x 32 pixels"); while (ctx.photoFitNo("p1") !== 8) press("view"); tick(300); check(!/\u2588/.test(hud.p1) && /写真 1\/8/.test(hud.p1), "VIEW off: no text photo"); ctx.playerCommand("p1", "/photo_text 1"); check(ctx.photoFitNo("p1") === 0 && db.p1phone_photo_fit2 === 0, "/photo_text");
  chat.length = 0; press("sns"); check(ctx.PPD.p1.snsDraft === ctx.photosOf("p1")[0] && chat.some((c) => /SNS/.test(c)), "SNS: waits for the app");
  let got = null; ctx.PHOTO_HOOKS.share.push((pid, ph) => { got = [pid, ph.id]; }); press("sns"); check(got && got[0] === "p1" && got[1] === ctx.photosOf("p1")[0].id, "SNS hook"); ctx.PHOTO_HOOKS.share.length = 0;
  const first = ctx.photosOf("p1")[0].id; press("delete"); check(ctx.photosOf("p1").length === 8, "DELETE asks once"); press("fav"); press("delete"); check(ctx.photosOf("p1").length === 8, "another button takes the question back"); press("delete"); check(ctx.photosOf("p1").length === 7 && ctx.photosOf("p1")[0].id !== first && JSON.parse(db.p1phone_photos_hd).length === 7, "deleted");
  refusePhoto = true; press("older"); tick(400); check(!/\u2588/.test(hud.p1) && /写真/.test(hud.p1), "the game refuses the text photo: the rest of the HUD stays"); refusePhoto = false; ctx.PHONE_HUD_PHOTO = true; ctx.PHONE_ERRORS.length = 0;
  press("camera"); check(ctx.PHONES.p1.app === "camera", "CAMERA button"); tick(500);
}

// ---- every button can be pressed by looking at it, also while zoomed; looking around moves the finder
for (const z of [1, 3]) {
  toZoom(z); const eye = [0.5, 6.6, 0.5], home = facing.p1.slice(), hitBtn = [], real = ctx.phonePressBtn; ctx.phonePressBtn = (p, b) => { hitBtn.push(b); return true; };
  for (const b of ["zoom", "filter", "timer", "flash", "grid", "shutter", "gallery", "mode", "back", "__home", "__close"]) {
    const m = ctx.PMESH[ids().find((id) => ctx.PMESH[id].btnId === b)], d = ctx.camDir(eye, [m.wx, m.wy, m.wz]);
    for (let i = 1; i <= 5; i++) { facing.p1 = [0, 1, 2].map((k) => home[k] + (d[k] - home[k]) * i / 5); tick(50); }
    tick(900); hitBtn.length = 0; ctx.phoneHandleClick("p1", null, false); check(hitBtn[0] === b, "look at " + b + " and click (zoom " + z + "): " + hitBtn); facing.p1 = home.slice(); tick(600);
  }
  ctx.phonePressBtn = real; facing.p1 = ctx.camDir([0, 0, 0], [0.5, 0.3, 0.8]); tick(1500); check(ctx.camAngle(ctx.camCenterDir(ctx.PHONES.p1), facing.p1) * z < 3, "finder follows the eyes (zoom " + z + ")"); facing.p1 = [0, 0, 1]; tick(1500);
}
toZoom(1);

// turning a little up or down: the eyes land on the phone itself, but not on a button
for (const f of [[0.1, 0.4, 1], [0, -0.28, 1], [0.2, 0.05, 1]]) { facing.p1 = [0, 0, 1]; tick(1500); facing.p1 = ctx.camDir([0, 0, 0], f); tick(2500); check(ctx.camAngle(ctx.camCenterDir(ctx.PHONES.p1), facing.p1) < 2 || ctx.camOnButton(ctx.PHONES.p1, ctx.phoneLocalHit(ctx.PHONES.p1, [0.5, 6.6, 0.5], facing.p1, 0.052)), "finder comes to " + f); }
facing.p1 = [0, 0, 1]; tick(1500);
{ const m = ctx.PMESH[ids().find((id) => ctx.PMESH[id].btnId === "shutter")], s = ctx.PMESH[ids().find((id) => ctx.PMESH[id].btnId === "timer")], u = () => ctx.PHONES.p1.vec.join(), eye = [0.5, 6.6, 0.5];
  facing.p1 = ctx.camDir(eye, [m.wx, m.wy, m.wz]); tick(200); let v = u(); tick(8000); check(u() === v, "never moves away from under SHUTTER"); facing.p1 = ctx.camDir(eye, [s.wx, s.wy, s.wz]); tick(200); v = u(); tick(2000); check(u() === v, "small button: waits"); tick(3000); check(u() !== v, "small button: comes along after 3 s"); facing.p1 = [0, 0, 1]; tick(3500); }

// ---- the view is normal again after every way out, nothing is left
{
  const outs = { home: () => ctx.phonePressBtn("p1", "__home"), back: () => ctx.phonePressBtn("p1", "back"), close: () => ctx.phonePressBtn("p1", "__close"), command: () => ctx.playerCommand("p1", "/phone"), leave: () => ctx.onPlayerLeave("p1"), closeAll: () => (ctx.onClose || ctx.PHONE_CB.onClose)() };
  for (const k in outs) for (const lens of ["auto", "zoom", "off"]) {
    if (!ctx.PPD.p1) ctx.onPlayerJoin("p1"); ctx.phoneTextCfg("p1").seen = true; ctx.playerCommand("p1", "/cam_lens " + lens); if (!ctx.PHONES.p1) ctx.openPhone("p1", "camera"); else ctx.phoneOpenApp("p1", "camera"); tick(600); toZoom(3);
    if (lens === "zoom") check(view.zoom[view.zoom.length - 1] === 3 && ctx.PHONES.p1.lens === 3, "/cam_lens zoom uses setCameraZoom"); if (lens === "off") check(ctx.PHONES.p1.lens === 1 && norm(), "/cam_lens off leaves the view alone");
    clear(); ctx.phonePressBtn("p1", "shutter"); tick(100); if (ctx.PPD.p1) ctx.PPD.p1.lastClick = 0; outs[k](); check(norm(), "normal view after " + k + " / " + lens); if (ctx.PPD.p1) check(ctx.photosOf("p1").length === 1, "photo kept after " + k);
    tick(300); if (ctx.PHONES.p1) { check(ctx.PHONES.p1.app === "home" && ctx.PHONES.p1.S === 1, "home, normal size"); ctx.closePhone("p1", true); }
    check(meshes.size === 0 && !Object.keys(ctx.PMESH).length, "no mesh left after " + k + " / " + lens + ": " + meshes.size);
  }
  gameZoom = 1; if (!ctx.PPD.p1) ctx.onPlayerJoin("p1"); ctx.playerCommand("p1", "/cam_lens auto"); ctx.openPhone("p1", "camera"); tick(300); check(ctx.camLensMode("p1") === "zoom", "normal zoom 1: setCameraZoom is the lens"); toZoom(5); ctx.closePhone("p1", true); check(view.zoom[view.zoom.length - 1] === 1, "back to 1"); gameZoom = 0;
  refuseCamera = true; ctx.openPhone("p1", "camera"); tick(300); toZoom(2); check(ctx.PHONES.p1.lens === 1 && ctx.camHalf(ctx.PHONES.p1, st()) < 0.15, "gameCamera refused: the frame gets smaller"); refuseCamera = false; ctx.closePhone("p1", true); ctx.PHONE_ERRORS.length = 0; errors.splice(0, errors.length, ...errors.filter((e) => !/^Error: bad camera/.test(e)));
  // the code is replaced while zoomed
  ctx.openPhone("p1", "camera"); tick(300); toZoom(3); tick(3200); check(view.cam.mode === "follow", "zoomed"); ctx = boot(); tick(200); check(norm() && meshes.size === 0, "new code: normal view, old meshes gone " + [norm(), meshes.size, JSON.stringify(view.cam), view.zoom.slice(-3), db.p1phone_cam_view]);
}

// ---- selfie, privacy, budget, labels, small budget, unloaded world, errors
{
  ctx.phoneTextCfg("p1").seen = true; clear(); pos.p3 = [-0.6, 5, -1.2]; ctx.openPhone("p1", "camera"); tick(500); press("mode"); tick(2500); check(st().mode === "SELFIE" && st().preview, "selfie preview"); snap();
  check(last().mode === "SELFIE" && last().subjects.join() === "Taro,Yui", "selfie: me first, then friends " + last().subjects); tick(5000); press("mode"); delete pos.p3;
  for (const on of [false, true]) { ctx.phoneTextCfg("p1").on = on; ctx.phoneRenderApp(ctx.PHONES.p1); press("grid"); press("timer"); clear(); snap(); tick(8000); press("grid"); press("mode"); tick(2500); snap(); tick(8000); press("gallery"); tick(300); check(![...meshes.values()].some((m) => m.everyone || m.seenBy.size !== 1 || !m.seenBy.has("p1")), "private"); press("camera"); tick(300); press("mode"); while (ctx.camSet("p1").timer) press("timer"); }
  ctx.phoneTextCfg("p1").on = false; ctx.playerCommand("p1", "/phone_max 35"); for (const a of ["camera", "gallery"]) { ctx.phoneOpenApp("p1", "home"); ctx.phoneOpenApp("p1", a); check(count() <= 35 && !ctx.PHONES.p1.overBudget, "35 meshes: " + a + " " + count()); } ctx.playerCommand("p1", "/phone_max 90");
  ctx.phoneOpenApp("p1", "camera"); tick(300); clear(); box(-30, 30, 0, 20, 3, 60, "Unloaded"); snap(); check(ctx.photosOf("p1").length === 1, "unloaded chunks"); tick(3000); blockError = true; snap(); check(ctx.photosOf("p1").length === 2, "getBlock fails: still a photo"); blockError = false; tick(3000); errors.splice(0, errors.length, ...errors.filter((e) => !/^Error: chunk/.test(e))); check(ctx.PHONE_ERRORS.length <= 60, "error list stays short " + ctx.PHONE_ERRORS.length); ctx.PHONE_ERRORS.length = 0;
  const o1 = ctx.onPlayerDamagingOtherPlayer, o2 = ctx.onPlayerAttemptChangeBlock; check(o1 && o1("p1", "p2") === "preventDamage" && o2 && o2("p1", 0, 0, 0, "Air", "Stone") === "preventChange", "no fighting or breaking with the camera"); tick(6000);
  ctx.closePhone("p1", true); check(o1("p1", "p2") === undefined && meshes.size === 0, "normal again " + [o1("p1", "p2"), meshes.size]);
}
check(most <= 98, "meshes per phone " + most);
check(![...chat, ...Object.values(hud)].some((l) => /\p{Extended_Pictographic}/u.test(l)), "no emoji");
check(!ctx.PHONE_ERRORS.length, "errors " + ctx.PHONE_ERRORS.join(" | "));
if (errors.length) { console.error("FAILED (" + errors.length + "):\n" + errors.slice(0, 25).map((e) => e.slice(0, 500)).join("\n")); process.exit(1); }
console.log("[camera_test] OK - most meshes " + most);
