// phone/test/camera_test.js - CAMERA + GALLERY against a mock Bloxd api with a small landscape.
//   node build.js && node test/camera_test.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const code = fs.readFileSync(path.join(__dirname, "..", "dist_world_code.js"), "utf8");
let clock = 1766000000000, nextId = 1, reads = 0, gameZoom = 0, refuseCamera = false, refusePhoto = false, blockError = false;
const errors = [], chat = [], db = {}, meshes = new Map(), hud = {}, rich = {}, sounds = [], view = { zoom: [], cam: null }, WORLD = new Map(), mobs = {}, holds = {};
const pos = { p1: [0.5, 5, 0.5] }, facing = { p1: [0, 0, 1], p2: [0, 0, -1], p3: [0, 0, 1] };
const names = { p1: "Taro", p2: "Ken", p3: "Yui" };
let ctx;
const api = {
  attemptCreateMeshEntity(kind, o) { const id = nextId++; meshes.set(id, { kind, o, pos: null, everyone: true, seenBy: new Set(), set: {} }); return id; },
  setPosition(id, x, y, z) { if (![x, y, z].every(Number.isFinite)) throw new Error("NaN"); meshes.get(id).pos = [x, y, z]; },
  setEntityRotation(id, x, y, z) { if (![x, y, z].every(Number.isFinite) || x || z) throw new Error("bad rotation"); meshes.get(id).rot = y; }, getEntityRotation: (id) => [0, meshes.get(id).rot || 0, 0],
  deleteMeshEntity(id) { if (!meshes.delete(id)) throw new Error("delete missing " + id); },
  setTargetedPlayerSettingForEveryone(id, k, v) { if (k === "canSee") meshes.get(id).everyone = v; },
  setOtherEntitySettings(p, id, o) { for (const k in o) this.setOtherEntitySetting(p, id, k, o[k]); }, setOtherEntitySetting(p, id, k, v) { if (k === "lobbyLeaderboardValues") return; const m = meshes.get(id); if (k === "canSee" && v) m.seenBy.add(p); else m.set[k] = v; },
  getPlayerDbValue: (p, k) => (db[p + k] === undefined ? null : db[p + k]), setPlayerDbValue(p, k, v) { if (typeof v !== "string" && typeof v !== "number" && typeof v !== "boolean") throw new Error("bad db value"); db[p + k] = v; },
  sendMessage(p, t) { chat.push(p + ": " + (typeof t === "string" ? t : JSON.stringify(t))); }, getEntityName: (p) => names[p] || p,
  getPlayerIds: () => Object.keys(pos), getPosition(p) { return (pos[p] || mobs[p][1]).slice(); },
  getPlayerFacingInfo(p) { const q = pos[p]; if (!q) throw new Error("no player"); return { camPos: [q[0], q[1] + 1.6, q[2]], dir: facing[p] }; },
  getLobbyDbValue: () => null, setLobbyDbValue() {}, getHeldItem: (p) => holds[p] || null, setBlock() {}, configureShopCategory() {}, createShopItem() {}, getItemSlot: () => ({ name: "Smartphone" }), giveItem() {},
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
      if (refusePhoto && v.length > refusePhoto) throw new Error("too long");
      if (!v.every((s) => typeof s.str === "string" && /^#[0-9a-f]{6}$/.test(s.style.color) && /^\d+px$/.test(s.style.fontSize))) throw new Error("bad HUD");
      rich[p] = v; v = v.map((s) => s.str).join("");
    } else rich[p] = null;
    hud[p] = v;
  },
  playSound(p, n) { sounds.push(n); }
};
const boot = () => { const c = { api, Math, Date: { now: () => clock }, console, JSON, PHONE_DEBUG: (e) => errors.push(e.stack || String(e)) }; vm.createContext(c); vm.runInContext(code, c); c.PHONE_CONFIG.LABELS = false; c.PHONE_CONFIG.HUD_TEXT = true; c.PHONE_CONFIG.CAM_STYLE = "phone"; return c; };
const check = (c, l) => { if (!c) errors.push("CHECK FAILED: " + l); };
let most = 0;
const count = () => { const p = ctx.PHONES.p1; return p ? p.chrome.length + p.content.length - p.nBlocks : 0; };        // Box meshes
const tick = (ms) => { for (let t = 0; t < ms; t += 50) { clock += 50; ctx.tick(50); most = Math.max(most, count()); } };
const st = () => ctx.PHONES.p1.appState.camera, ids = () => ctx.PHONES.p1.content.concat(ctx.PHONES.p1.chrome);
const there = (b) => ids().some((id) => ctx.PMESH[id].btnId === b);
const walk = (b) => { for (let g = 0; g < 3 && ctx.PHONES.p1 && ctx.PHONES.p1.app === "gallery" && !there(b); g++) { const n = there("menu") ? "menu" : there("back") ? "back" : "album"; if (!there(n)) return; ctx.phonePressBtn("p1", n); tick(300); } };      // album: photo page <-> MENU <-> SAVE
const press = (b) => { tick(300); walk(b); check(ids().some((id) => ctx.PMESH[id].btnId === b), "button exists: " + b); ctx.phonePressBtn("p1", b); };
const snap = () => { press("shutter"); let g = 0; while (st().job && !st().job.live && g++ < 60) tick(50); check(g < 40 && !st().job, "a photo in " + g + " ticks"); }, last = () => ctx.getPlayerPhotos("p1")[0];
const rgb = (h) => ctx.camRgb(h), near = (a, b, e) => Math.abs(a - b) <= e;
const norm = () => { const z = view.zoom[view.zoom.length - 1]; return (!view.cam || view.cam.mode === "default") && z === gameZoom && !db.p1phone_cam_view; };
const clear = () => { for (const p of ctx.photosOf("p1").slice()) ctx.photoDelete("p1", p.id); };
const saved = () => Object.keys(db).filter((k) => /^p1phone_photo_\d$/.test(k) && db[k]).map((k) => JSON.parse(ctx.dbGet("p1", k.slice(2)))).sort((a, b) => b.time - a.time), size = () => Object.keys(db).filter((k) => /^p1phone_photo_\d$/.test(k)).map((k) => db[k].length);
const box = (x0, x1, y0, y1, z0, z1, b) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) WORLD.set(x + "," + y + "," + z, b); };
const toZoom = (z) => { let g = 0; while (st().zoom !== z && g++ < 6) press("zoom"); tick(1200); };

// ---- installed on old phones too, once
db.p1phone_lang_ok = true; db.p1sns_rule = true; db.p1phone_letters = "off"; db.p1phone_apps = JSON.stringify(["map", "bank", "casino", "store", "settings"]);
ctx = boot(); ctx.onPlayerJoin("p1"); tick(100); ctx.phoneTextCfg("p1").seen = true;
check(ctx.photoFitNo("p1") === 8, "no text photo in the HUD at first"); ctx.playerCommand("p1", "/photo_text 1"); chat.length = 0;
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

// ---- capture: sound and flash at once, CAPTURING... while it is calculated, then the message
{
  tick(300); sounds.length = chat.length = 0; ctx.phoneHandleClick("p1", null, false);           // click through the finder
  const white = () => ids().some((id) => { const o = meshes.get(id).o; return o.width > 0.6 && o.height > 1.2 && o.emissiveColor.join() === "255,255,255"; });
  check(st().job && sounds.filter((s) => s === "cameraShutter").length === 1 && !chat.length && white(), "sound and flash at once, the message comes with the photo"); let n = 0; while (white() && n++ < 9) tick(50); check(n <= 4, "flash is over " + n);
  tick(50); n++; check(ids().some((id) => (ctx.PMESH[id].prompt || "").includes("CAPTURING...")) && /CAPTURING\.\.\./.test(ctx.PHONES.p1.hud.join("\n")), "CAPTURING... is shown");
  const px = [st().job.i]; let r = reads, worst = 0;
  while (st().job && n < 60) { r = reads; tick(50); worst = Math.max(worst, reads - r); n++; if (st().job) px.push(st().job.i); }
  check(n >= 14 && n <= 30, "3456 pixels in " + n + " ticks"); check(px.every((v, i) => v - (i ? px[i - 1] : 0) <= 300 * (i ? 1 : 5)), "at most 300 pixels per tick " + px);
  check(worst <= 6200, "getBlock calls per tick " + worst);
  check(sounds.filter((s) => s === "cameraShutter").length === 1 && chat.some((c) => /PHOTO SAVED \(1\/8\)/.test(c)), "one sound, message when it is ready");
  tick(300);
  check(st().review && (hud.p1.match(/\u2588/g) || []).length === 48 * 32 * 2, "the photo in the HUD: 48 x 32 = 3072 characters"); tick(5000);
  check(!st().review && !/\u2588/.test(hud.p1), "back to the finder");
}
const P = last();
{ // an old photo (24 x 16) still works; data that is too long is saved in parts
  const h = ctx.photoSmall(P, 24), old = { id: "old", w: 24, h: 16, pal: h.pal, px: h.px, filter: "NORMAL", mode: "PHOTO", zoom: 1, subjects: [], dist: [], pos: [0, 5, 0], time: 1, fav: false };
  check(ctx.photoOk(old) && ctx.buildPhotoRichText(old).map((q) => q.str).join("").split("\n")[0].length === 48 && /older|before/.test(ctx.realPhotoWhyNot("p1", old)) === false && ctx.realPhotoWhyNot("p1", old), "old photo");
  const set = api.setPlayerDbValue, n0 = ctx.photosOf("p1").length; for (const lim of [3000, 400]) { api.setPlayerDbValue = (p, k, v) => { if (/^phone_photo_/.test(k) && v.length > lim) throw new Error("too long"); set(p, k, v); };
  const big = JSON.parse(JSON.stringify(P)); big.id = "big" + lim; check(ctx.photoAdd("p1", big) && big.w === P.w, "added"); tick(1500); check(!ctx.DB_QUEUE.length && saved().some((q) => q.id === big.id && q.w === P.w && q.px === P.px), "too long to save: in smaller parts, same detail " + lim); api.setPlayerDbValue = set; ctx.photoDelete("p1", big.id); }
  check(ctx.photosOf("p1").length === n0 && saved().length === n0, "deleted again");
  // photos of the version before: one list, still there next to the new ones; deleting one works in both places
  db.p1phone_photos_hd = JSON.stringify([old]); ctx.PPD.p1.photos = null; check(ctx.photosOf("p1").map((q) => q.id).join() === P.id + ",old", "old album is still there"); ctx.photoDelete("p1", "old"); check(db.p1phone_photos_hd === "[]" && saved().length === 1, "old photo deleted"); ctx.PPD.p1.photos = null; check(ctx.photosOf("p1").length === 1, "stays deleted"); ctx.PHONE_ERRORS.length = 0; errors.splice(0, errors.length, ...errors.filter((e) => !/too long/.test(e)));
}
check(P.w === 72 && P.h === 48 && P.px.length === 3456 && ctx.photoColors(P).length === 3456 && ctx.photoColors(P).every((c) => /^#[0-9a-f]{6}$/.test(c)), "3456 pixels");
check(P.pal.length / 6 <= 64 && P.pal.length / 6 >= 24, "palette of " + P.pal.length / 6);
check(size()[0] < 5000 && saved()[0].id === P.id, "saved with " + size() + " characters");
{ // what is in the picture: grass below, sky on top, the wall of planks on one side only
  const c = ctx.photoColors(P).map(rgb), at = (x, y) => c[y * 72 + x], g = at(36, 46), s = at(36, 0);
  check(g[1] > g[0] && g[1] > g[2] + 30, "grass at the bottom " + g); check(s[2] > 215 && s[2] > s[0], "sky at the top " + s);
  let planks = [0, 0]; const shades = new Set(); for (let y = 0; y < 48; y++) for (let x = 0; x < 72; x++) { const q = at(x, y); if (q[0] > q[2] + 30 && q[0] > q[1] + 10) { planks[x < 36 ? 0 : 1]++; shades.add(q.join()); } }
  check(Math.max(...planks) > 140 && Math.min(...planks) <= 40, "planks on one side " + planks); check(shades.size >= 4, "boards of the planks can be seen: " + shades.size + " browns");
}

// ---- light, sky, haze, colors
{
  const g = ctx.PHONE_CONFIG.CAM_GRAIN; ctx.PHONE_CONFIG.CAM_GRAIN = 0; WORLD.set("30,20,30", "Gray Concrete");
  const job = (o) => ctx.camNewJob({ o, range: 60, ents: [], flash: false, w: 1, h: 1, at: (x, y) => [x, y, 1] }), stone = ctx.camBlock("Gray Concrete").top;
  // photo: light of the sky (bluish) + light of the sun (warm), which stands behind the camera, to one side
  const S = ctx.camSunFor([0, 0, 1]), seen = {}; check(S[1] > 0.6 && S[2] < -0.3 && Math.abs(S[0]) > 0.4 && near(Math.hypot(...S), 1, 0.001), "the sun is behind the camera " + S);
  for (const [o, n, face, f] of [[[30.5, 23.5, 30.5], [0, 1, 0], "top", "top"], [[27.5, 20.5, 30.5], [-1, 0, 0], "x", "left"], [[33.5, 20.5, 30.5], [1, 0, 0], "x", "right"], [[30.5, 20.5, 27.5], [0, 0, -1], "z", "front"], [[30.5, 20.5, 33.5], [0, 0, 1], "z", "back"], [[30.5, 17.5, 30.5], [0, -1, 0], "bottom", "bottom"]]) {
    const j = job(o); j.sun = S; const q = ctx.camSample(j, ctx.camDir(o, [30.5, 20.5, 30.5])).c, fog = 0.35 * 2.5 / 60, sun = Math.max(0, n[0] * S[0] + n[1] * S[1] + n[2] * S[2]), L = ctx.camLight(face, sun, 1);
    for (let i = 0; i < 3; i++) check(near(q[i], stone[i] * L[i] * (1 - fog) + ctx.CAM_SKY_LOW[i] * fog, 0.6), f + " " + q.map((v) => v.toFixed(1))); seen[f] = q.map((v, i) => v / stone[i]);
  }
  check(seen.top[0] > seen.back[0] * 1.3 && seen.front[0] > seen.back[0] * 1.2 && seen.back[0] > seen.bottom[0], "sunny sides are clearly brighter"); check(seen.back[2] > seen.back[0] * 1.15 && seen.front[2] / seen.front[0] < seen.back[2] / seen.back[0], "shade is bluish, sun is warm");
  { // clouds: only in the photo, the same place every time, never below the horizon; the sun itself is the brightest
    let clouds = 0; for (let i = 0; i < 900; i++) { const a = i * 0.7, h = 0.05 + (i % 30) / 32, w = Math.sqrt(1 - h * h), d = [Math.sin(a) * w, h, Math.cos(a) * w], q = ctx.camSky(h, d, S); if (near(q[0], ctx.camSky(h)[0], 6)) continue; clouds++; check(ctx.camSky(h, d, S).join() === q.join() && q.every((v) => v >= 0 && v <= 255.001), "cloud color " + q); }
    check(clouds > 90 && clouds < 720, "some clouds, not everywhere: " + clouds + " of 900"); check(ctx.camSky(S[1], S, S).every((v, i) => v > 225), "the sun " + ctx.camSky(S[1], S, S));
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
  check(last().subjects.join() === "Ken" && near(last().dist[0], 8, 0.4) && n1 >= 40, "Ken is in the photo: " + last().subjects + " " + last().dist + " shirt pixels " + n1);
  tick(5000); toZoom(2); check(ctx.PHONES.p1.lens === 2 && view.cam.mode === "follow" && view.cam.fov < 45, "zoom 2: the view is magnified"); snap(); tick(3000);
  check(last().zoom === 2, "zoom is saved");
  const v1 = ctx.camAngle(ctx.camFinderView(ctx.PHONES.p1, st()).at(-0.5, 0), ctx.camFinderView(ctx.PHONES.p1, st()).at(0.5, 0)); toZoom(5);
  const v2 = ctx.camAngle(ctx.camFinderView(ctx.PHONES.p1, st()).at(-0.5, 0), ctx.camFinderView(ctx.PHONES.p1, st()).at(0.5, 0)); check(near(v1 / v2, 2.5, 0.1), "angle gets smaller with zoom " + v1.toFixed(1) + " " + v2.toFixed(1));
  toZoom(1); check(view.cam.mode === "default" && ctx.PHONES.p1.lens === 1, "zoom 1 = normal view");
  // focus: green on a player, yellow on a mob, nothing behind a wall
  const af = () => st().g.af.map((id) => meshes.get(id).o.emissiveColor.join())[0];
  tick(1200); check(st().lock && st().lock.name === "Ken" && af() === "48,240,112", "focus frame is green"); const y = ctx.PMESH[st().g.af[1]].wy; check(y < 6.57, "frame is on the person");
  box(-2, 2, 5, 8, 5, 5, "Stone"); tick(1500); check(!st().lock && af() === "244,246,250", "hidden behind a wall: white"); clear(); snap(); check(!last().subjects.length, "not in the photo behind a wall"); tick(5000);
  for (const k of [...WORLD.keys()]) if (/,5$/.test(k)) WORLD.delete(k);
  delete pos.p2; mobs.m1 = ["Pig", [0.5, 5, 7.5]]; tick(1500); check(st().lock && st().lock.mob && af() === "255,208,32", "yellow on a mob"); snap(); check(last().subjects.join() === "Pig", "mob in the photo"); tick(5000); delete mobs.m1;
}

// ---- filters
{
  clear(); const spread = (c) => Math.max(...c) - Math.min(...c), avg = (p) => { let s = 0; for (const c of ctx.photoColors(p)) s += spread(rgb(c)); return s / ctx.photoColors(p).length; };
  snap(); const base = avg(last()); tick(5000);
  for (const f of ["MONO", "SEPIA", "VIVID", "SUNSET", "NIGHT"]) {
    press("filter"); snap(); const p = last(), C = ctx.photoColors(p).map(rgb); check(p.filter === f, "filter " + f);
    if (f === "MONO") check(C.every((c) => spread(c) <= 1), "MONO is gray"); if (f === "SEPIA") check(C.every((c) => c[0] >= c[1] && c[1] > c[2]), "SEPIA is brown");
    if (f === "VIVID") check(avg(p) > base * 1.2, "VIVID " + avg(p).toFixed(0) + " > " + base.toFixed(0)); if (f === "SUNSET") check(C.reduce((n, c) => n + c[0] - c[2], 0) / C.length > 20, "SUNSET is warm"); if (f === "NIGHT") check(C.every((c) => c[1] > c[0] && c[1] > c[2]), "NIGHT is green");
    tick(5000);
  }
  press("filter"); check(JSON.parse(db.p1phone_cam_set).filter === "NORMAL", "settings saved");
}

// ---- timer, cancel, flash off, grid
{
  clear(); press("timer"); press("flash"); press("grid"); check(st().g.finder.length === 12, "3 x 3 guide lines " + st().g.finder.length + " " + JSON.stringify(ctx.camSet("p1"))); sounds.length = 0; tick(300); ctx.phonePressBtn("p1", "shutter");
  const seen = []; for (let i = 0; i < 100 && !ctx.photosOf("p1").length; i++) { tick(50); if (st().count && seen[seen.length - 1] !== st().count.n) seen.push(st().count.n); }
  check(seen.join() === "3,2,1" && sounds.filter((s) => s === "wood1").length === 3 && !sounds.includes("beep") && ctx.photosOf("p1").length === 1, "3, 2, 1, photo: " + seen); check(!st().plate, "no flash when it is off"); tick(5000);
  press("shutter"); tick(1100); check(st().count && st().count.n === 2, "counting"); press("shutter"); tick(4000); check(!st().count && ctx.photosOf("p1").length === 1 && chat.some((c) => /TIMER CANCELED/.test(c)), "timer canceled");
  press("timer"); press("timer"); press("flash"); press("grid"); check(ctx.camSet("p1").timer === 0, "timer OFF -> 3s -> 5s -> OFF");
}

// ---- 8 photos, not more; reload from the data; broken data
{
  clear(); for (let i = 0; i < 9; i++) { if (i < 8) snap(); else press("shutter"); tick(1800); }
  check(ctx.photosOf("p1").length === 8 && chat.some((c) => /ALBUM FULL \(8\/8\)/.test(c)), "at most 8 photos"); check(saved().length === 8 && size().every((n) => n < 5000), "8 photos: " + size() + " characters");
  const all = JSON.stringify(ctx.photosOf("p1")); ctx.PPD.p1.photos = null; check(JSON.stringify(ctx.photosOf("p1")) === all, "same after loading");
  const keep = db.p1phone_photo_3;
  for (const bad of ["{", "[1,null]", JSON.stringify([{ id: "x", w: 24, h: 16, pal: "ff0000", px: "B".repeat(384) }]), "5"]) { db.p1phone_photo_3 = bad; ctx.PPD.p1.photos = null; check(ctx.photosOf("p1").length === 7, "broken data is ignored, the others stay " + bad.slice(0, 9)); }
  db.p1phone_photo_3 = keep; ctx.PPD.p1.photos = null;
}

// ---- rich text, gallery
{
  const p = last(), E = { chars: 2, size: 7, cols: 48, exact: true }, R = ctx.buildPhotoRichText(p, E), M = ctx.buildPhotoRichText(p), T = M.map((q) => q.str).join("").split("\n"); check(T.length === 33 && T.slice(0, 32).every((r) => r === "\u2588".repeat(96)) && M[0].style.fontSize === "7px", "32 rows of 48 square pixels"); check(M.length < R.length * 0.85, "similar neighbors share an entry: " + M.length + " of " + R.length);
  const one = ctx.buildPhotoRichText(p, { chars: 1, size: 18 }); check(one.map((q) => q.str).join("").split("\n")[0] === "\u2588".repeat(72) && one[0].style.fontSize === "18px", "1 block per pixel");
  let i = 0; const C = ctx.photoColors(ctx.photoSmall(p, 48)); check(R.every((q) => { for (const ch of q.str) if (ch !== "\n") { if (C[i >> 1] !== q.style.color) return false; i++; } return true; }) && i === 3072, "colors of the text = colors of the photo");
  press("gallery"); tick(400); const G = () => ctx.PHONES.p1.appState.gallery; check(ctx.PHONES.p1.app === "gallery" && G().id === p.id && norm(), "GALLERY shows the newest photo");
  check(/写真 1\/8/.test(hud.p1) && /\u2588{96}\n/.test(hud.p1) && /ZOOM: 1\.0x   FILTER: NORMAL/.test(hud.p1) && /座標: X \d+  Y \d+  Z \d+/.test(hud.p1) && /写っている人: /.test(hud.p1) && /20\d\d\/\d\d\/\d\d \d\d:\d\d/.test(hud.p1), "photo and data in the HUD\n" + hud.p1.replace(/\u2588/g, ""));
  check(hud.p1.split("\n").findIndex((l) => /\u2588/.test(l)) === 1, "photo right after the first line");
  press("older"); tick(300); check(G().id === ctx.photosOf("p1")[1].id && /写真 2\/8/.test(hud.p1), "NEXT"); press("newer"); press("newer"); check(G().id === ctx.photosOf("p1")[7].id, "PREV goes round"); press("older");
  press("fav"); check(saved()[0].fav === true, "FAV saved");
  ctx.playerCommand("p1", "/photo_text 2"); tick(300); check(ctx.photoFitNo("p1") === 1 && rich.p1.some((q) => q.style.fontSize === "5px" && /\u2588/.test(q.str)) && /\u2588{144}\n/.test(hud.p1), "/photo_text 2: all 72 x 48 pixels, 6912 characters"); ctx.playerCommand("p1", "/photo_text 9"); tick(300); check(!/\u2588/.test(hud.p1) && /写真 1\/8/.test(hud.p1), "/photo_text 9: no text photo"); ctx.playerCommand("p1", "/photo_text 1"); check(ctx.photoFitNo("p1") === 0 && db.p1phone_photo_fit4 === 0, "/photo_text");
  chat.length = 0; press("sns"); { const S = ctx.PHONES.p1.appState.sns; check(ctx.PHONES.p1.app === "sns" && S.view === "photo" && S.photo.id === ctx.photosOf("p1")[0].id && !ctx.PPD.p1.snsDraft, "POST TO SNS: the photo is in NEW POST"); } ctx.phoneOpenApp("p1", "gallery");
  let got = null; ctx.PHOTO_HOOKS.share.push((pid, ph) => { got = [pid, ph.id]; }); press("sns"); check(got && got[0] === "p1" && got[1] === ctx.photosOf("p1")[0].id, "SNS hook"); ctx.PHOTO_HOOKS.share.length = 0;
  const first = ctx.photosOf("p1")[0].id; press("delete"); check(ctx.photosOf("p1").length === 8, "DELETE asks once"); press("fav"); press("delete"); check(ctx.photosOf("p1").length === 8, "another button takes the question back"); press("delete"); check(ctx.photosOf("p1").length === 7 && ctx.photosOf("p1")[0].id !== first && saved().length === 7 && !saved().some((q) => q.id === first), "deleted");
  refusePhoto = 300; press("older"); tick(400); check(/\u2588{48}\n/.test(hud.p1) && !/\u2588{49}/.test(hud.p1), "the game refuses the long text: 24 x 16"); ctx.PHOTO_LONG_REFUSED = false; ctx.PHONE_ERRORS.length = 0;
  refusePhoto = 40; press("older"); tick(400); check(!/\u2588/.test(hud.p1) && /写真/.test(hud.p1), "the game refuses the text photo: the rest of the HUD stays"); refusePhoto = false; ctx.PHONE_HUD_PHOTO = true; ctx.PHOTO_LONG_REFUSED = false; ctx.PHONE_ERRORS.length = 0;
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
    clear(); ctx.phonePressBtn("p1", "shutter"); tick(100); if (ctx.PPD.p1) ctx.PPD.p1.lastClick = 0; outs[k](); check(norm(), "normal view after " + k + " / " + lens); const S = saved().length; if (k === "leave" || k === "closeAll") check(S === 1, "photo saved at once: " + k); tick(2600); check(saved().length === 1 && !Object.keys(ctx.CAM_JOBS).length, "photo kept after " + k);
    tick(300); if (ctx.PHONES.p1) { check(ctx.PHONES.p1.app === "home" && ctx.PHONES.p1.S === ctx.PHONES.p1.fit && ctx.PHONES.p1.fit >= 1, "home, normal size"); ctx.closePhone("p1", true); }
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
// ---- what a block looks like: patterns, slabs, plants, water, glass, the thing in a hand
{
  WORLD.clear(); const o = [100.5, 6.6, 100.5], job = () => ctx.camNewJob({ o, range: 60, ents: [], flash: false, w: 72, h: 48, at: (x, y) => ctx.camDir([0, 0, 0], [x, y, 1]) });
  const look = (to, j) => ctx.camSample(j || job(), ctx.camDir(o, to)).c, set = (b, x, y, z) => WORLD.set(x + "," + y + "," + z, b), diff = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
  const wall = (b) => { box(98, 103, 5, 9, 103, 103, b); const s = new Set(), j = job(); for (let i = 0; i < 400; i++) s.add(look([99.5 + (i % 20) * 0.11, 5.6 + Math.floor(i / 20) * 0.1, 103], j).map((v) => Math.round(v / 6)).join()); box(98, 103, 5, 9, 103, 103, "Air"); return s.size; };
  const flat = wall("White Concrete"); for (const b of ["Brick", "Maple Wood Planks", "Cobblestone", "Maple Log", "Diamond Ore", "Bookshelf", "Maple Leaves"]) { const n = wall(b); check(n > flat, b + " has a pattern: " + n + " colors, plain: " + flat); }
  const far = (z) => { box(60, 140, 5, 40, z, z, "Brick"); const j = job(), L = []; for (let i = 0; i < 60; i++) L.push(look([90 + i * 0.37, 12, z], j)); box(60, 140, 5, 40, z, z, "Air"); return Math.max(...L.map((c) => diff(c, L[0]))); }; check(far(103) > 40 && far(150) < 25, "patterns are calm far away " + far(103).toFixed(0) + " / " + far(150).toFixed(0));
  // slab: lower half only, the ray above it goes on
  const sky = look([100.5, 6.75, 103]); set("Stone Slab", 100, 6, 103); check(diff(look([100.5, 6.25, 103]), sky) > 60 && diff(look([100.5, 6.75, 103]), sky) < 12, "slab: half a block"); set("Air", 100, 6, 103);
  // flower: blossom, stem, and nothing beside it; grass: blades and gaps
  const no = look([100.08, 6.9, 103.02]); set("Red Tulip", 100, 6, 103); const T = look([100.5, 6.66, 103.5]); check(T[0] > T[1] + 60 && diff(look([100.08, 6.9, 103.02]), no) < 3, "flower: a blossom and air around it " + T.map(Math.round)); set("Air", 100, 6, 103);
  const row = () => { const j = job(), L = []; for (let i = 0; i < 40; i++) L.push(look([100.03 + i * 0.024, 6.62, 103.5], j)); return L; }, R0 = row(); set("Tall Grass", 100, 6, 103); const R1 = row(), hit = R1.filter((c, i) => diff(c, R0[i]) > 20).length, gap = 40 - hit; check(hit > 5 && gap > 5, "grass: blades and gaps " + hit + " / " + gap); set("Air", 100, 6, 103);
  // water mirrors a red wall behind it at a flat angle, not when you look down
  box(90, 110, 4, 4, 101, 125, "Water"); const w0 = look([100.5, 4.99, 118]); box(90, 110, 5, 14, 126, 126, "Red Wool"); const w1 = look([100.5, 4.99, 118]); check(w1[0] - w1[2] > w0[0] - w0[2] + 25, "water shows the red wall " + w0.map(Math.round) + " -> " + w1.map(Math.round)); const d0 = look([100.5, 4.99, 101.2]); check(Math.abs((d0[0] - d0[2])) < 160 && diff(d0, w1) > 20, "looking down: into the water"); WORLD.clear();
  // people: arms at both sides, the block in the right hand
  pos.p2 = [100.5, 5, 104.5]; facing.p2 = [0, 0, -1]; const seen = (h) => { holds.p2 = h; const E = ctx.camEntities(o, 60, "p1"), j = job(); j.ents = E; const C = []; for (let y = 5.05; y < 7; y += 0.07) for (let x = 99.8; x < 101.2; x += 0.07) { const s = ctx.camSample(j, ctx.camDir(o, [x, y, 104.4])); if (s.who >= 0) C.push(s.c); } return [C, E[0]]; };
  const [A, EA] = seen(null), [B, EB] = seen({ name: "Block of Diamond", amount: 1 }), [, ES] = seen({ name: "Diamond Sword", amount: 1 }), [, EP] = seen({ name: "Smartphone", amount: 1 }); const cyan = (C) => C.filter((c) => c[2] > 150 && c[1] > 150 && c[0] < 140).length;
  check(EA.parts.length === 7 && EB.parts.length === 8 && ES.parts.length === 8 && EP.parts.length === 7, "arms and hand " + [EA, EB, ES, EP].map((e) => e.parts.length)); check(cyan(B) > cyan(A) + 3, "the diamond block in the hand can be seen " + cyan(A) + " -> " + cyan(B)); holds.p2 = null; delete pos.p2;
}

// ---- the same screens with block letters: words are there, Box meshes stay below 98, nothing is left
{
  box(4, 8, 5, 8, 12, 15, "Maple Wood Planks"); facing.p1 = [0, 0, 1]; ctx.playerCommand("p1", "/photo_real off"); ctx.playerCommand("p1", "/phone_letters b1"); if (ctx.PHONES.p1) ctx.closePhone("p1", true); check(ctx.lettersOn("p1"), "letters on"); clear();
  const blocks = () => ids().filter((id) => meshes.get(id).kind === "BloxdBlock"), sound = (w) => { const n = {}; for (const id of blocks()) { const b = meshes.get(id).o.blockName; n[b] = (n[b] || 0) + 1; } check(blocks().length === ctx.PHONES.p1.nBlocks && blocks().length <= 330 && Object.values(n).every((v) => v <= 100) && meshes.size <= 398 && meshes.size === ctx.PMESH_COUNT && count() <= 98 && !ctx.PHONES.p1.overBudget, w + ": letters " + blocks().length + " boxes " + count() + " " + JSON.stringify(n)); };
  ctx.openPhone("p1", "camera"); tick(1500); sound("camera"); check(blocks().length > 100, "camera words " + blocks().length); for (const b of ["zoom", "filter", "timer", "timer", "timer", "flash", "flash", "grid", "grid"]) { press(b); tick(300); sound("after " + b); }
  toZoom(1); press("shutter"); tick(300); check(st().job, "CAPTURING"); sound("capturing"); tick(2000); check(st().review, "finished"); sound("review"); tick(3000); sound("camera again"); const n0 = blocks().length; press("filter"); press("filter"); press("filter"); press("filter"); press("filter"); tick(400); check(Math.abs(blocks().length - n0) < 40, "no letters pile up " + n0 + " -> " + blocks().length);
  press("mode"); tick(3000); sound("selfie"); press("mode"); tick(1500); press("gallery"); tick(500); sound("gallery"); for (const b of ["real", "newer", "older", "menu", "__home", "__close"]) check(blocks().some((id) => ctx.PMESH[id].btnId === b && ctx.PMESH[id].sign && !ctx.PMESH[id].tile), "album: a text on " + b); check(blocks().length > 80, "gallery words " + blocks().length);
  // photo from pieces of real blocks: many, in front of the photo only, a click on one = click on the photo, off = gone
  const tiles = () => blocks().filter((id) => ctx.PMESH[id].tile), T = tiles(), ph = ctx.PHONES.p1; check(T.length > 60 && T.length === ph.nTiles && T.length <= 300, "photo pieces " + T.length + " / " + ph.nTiles);
  check(T.every((id) => { const m = ctx.PMESH[id], S = ph.S; return Math.abs(m.lx) + m.lw / 2 <= 0.301 * S && Math.abs(m.ly - 0.225 * S) + m.h / 2 <= 0.201 * S && m.btnId === "photo" && !!meshes.get(id).set.interactionPrompt; }), "pieces stay inside the photo and can be clicked");
  const F = ctx.photoFine(ctx.photosOf("p1").find((p) => p.id === ph.appState.gallery.id) || ctx.photosOf("p1")[0], 60, 170), names = new Set(fs.readFileSync(__dirname + "/../../phone/src/03_camera_engine.js", "utf8").match(/PHOTO_TILE_NAMES = \[([^\]]*)\]/)[1].match(/"[^"]+"/g).map((q) => q.slice(1, -1))); check(F.every((q) => names.has(q.name)), "known blocks only");
  ctx.playerCommand("p1", "/photo_tiles off"); tick(500); check(!tiles().length && ph.nTiles === 0, "/photo_tiles off"); sound("gallery without pieces"); ctx.playerCommand("p1", "/photo_tiles on"); tick(500); check(tiles().length === T.length, "/photo_tiles on"); press("fav"); tick(300); press("delete"); tick(300); sound("gallery buttons"); press("delete"); tick(300); sound("empty album"); ctx.closePhone("p1", true); check(!meshes.size && ctx.PMESH_COUNT === 0, "nothing left " + meshes.size);
}
check(most <= 98, "meshes per phone " + most);
check(![...chat, ...Object.values(hud)].some((l) => /\p{Extended_Pictographic}/u.test(l)), "no emoji");
check(!ctx.PHONE_ERRORS.length, "errors " + ctx.PHONE_ERRORS.join(" | "));
if (errors.length) { console.error("FAILED (" + errors.length + "):\n" + errors.slice(0, 25).map((e) => e.slice(0, 500)).join("\n")); process.exit(1); }
console.log("[camera_test] OK - most meshes " + most);
