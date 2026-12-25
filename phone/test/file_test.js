// phone/test/file_test.js - SAVE in GALLERY: a photo as a real JPEG file, and the full screen view for a screenshot
//   node phone/test/file_test.js [file name of the build]
const fs = require("fs"), path = require("path"), vm = require("vm");
const code = fs.readFileSync(path.join(__dirname, "..", process.argv[2] || "dist_world_code.js"), "utf8");
let clock = 1766000000000, t0 = performance.now(), nextId = 1, refuseShop = false, nearLimit = false, reads = 0;
const meshes = new Map(), db = {}, chat = [], errors = [], shop = {}, opened = [], view = {}, WORLD = new Map(), logs = [], hud = {};
const pos = { p1: [0.5, 5, 0.5], p2: [0.5, 5, 7.5] }, facing = { p1: [0, 0, 1], p2: [0, 0, -1] };
const api = {
  attemptCreateMeshEntity(kind, o) { if (kind === "Box" && !(o.width > 0 && o.height > 0 && o.depth > 0)) throw new Error("bad mesh"); const id = nextId++; meshes.set(id, { kind, o }); return id; },
  setPosition(id) { if (!meshes.has(id)) throw new Error("gone"); }, setEntityRotation() {}, getEntityRotation: () => [0, 0, 0], deleteMeshEntity(id) { if (!meshes.delete(id)) throw new Error("delete missing " + id); },
  setTargetedPlayerSettingForEveryone() {}, setOtherEntitySettings(p, id, o) { for (const k in o) this.setOtherEntitySetting(p, id, k, o[k]); }, setOtherEntitySetting() {}, getOtherEntitySetting: () => null, getPlayerCosmetic: (p, k) => k + "_0_1", updateEntityNodeMeshAttachment() {}, getHealth: () => 100,
  getPlayerDbValue: (p, k) => (db[p + k] === undefined ? null : db[p + k]), setPlayerDbValue(p, k, v) { db[p + k] = v; }, getLobbyDbValue: () => null, setLobbyDbValue() {},
  sendMessage(p, t) { chat.push(p + ": " + t); }, getEntityName: (p) => ({ p1: "Taro", p2: "Ken" }[p] || p), getPlayerIds: () => Object.keys(pos), getPosition: (p) => pos[p].slice(), getMobIds: () => [], getEntityType: () => "Player",
  getPlayerFacingInfo: (p) => ({ camPos: [pos[p][0], pos[p][1] + 1.6, pos[p][2]], dir: facing[p] }), getHeldItem: () => null, getItemSlot: () => ({ name: "Smartphone" }), giveItem() {}, setBlock() {}, playSound() {}, setCameraZoom() {}, setCameraDirection() {},
  getBlock(x, y, z) { reads++; return WORLD.get(x + "," + y + "," + z) || (y >= 5 ? "Air" : y === 4 ? "Grass Block" : "Dirt"); },
  getClientOption: (p, k) => (k === "playerZoom" ? 0 : null), setClientOption(p, k, v) { if (k === "gameCamera") view.cam = v; if (k === "RightInfoText") hud[p] = typeof v === "string" ? v : v.map((s) => s.str).join(""); },
  isNearInterrupt: () => nearLimit && Math.random() < 0.3,
  configureShopCategory(k, o) { if (!o.customTitle) throw new Error("no title"); }, createShopItem() {}, configureShopCategoryForPlayer(p, k, o) { shop[p + k] = o; },
  createShopItemForPlayer(p, c, k, o) { if (refuseShop) throw new Error("too long"); if (o.userInput.type !== "text") throw new Error("bad input"); shop[p] = [c, k, o]; }, openShop(p, toggle, cat) { if (toggle) throw new Error("no toggle"); opened.push([p, cat]); }, resetShopItemForPlayer(p, c, k) { if (shop[p] && shop[p][1] === k) delete shop[p]; }
};
// the clock runs while the code works, so the limits per tick are tested too
const now = () => clock + (performance.now() - t0), ctx = { api, Math, Date: { now }, console: { log: (t) => logs.push(t) }, JSON, PHONE_DEBUG: (e) => errors.push(e.stack || String(e)) };
vm.createContext(ctx); vm.runInContext(code, ctx); ctx.PHONE_CONFIG.LABELS = false; ctx.PHONE_CONFIG.HUD_TEXT = true; ctx.PHONE_CONFIG.CAM_STYLE = "phone";
const check = (c, l) => { if (!c) errors.push("CHECK FAILED: " + l); };
let slow = 0;
const tick = (n) => { for (let i = 0; i < n; i++) { clock += 50; t0 = performance.now(); ctx.tick(50); slow = Math.max(slow, performance.now() - t0); clock += performance.now() - t0; t0 = performance.now(); } };
const ids = () => ctx.PHONES.p1.content.concat(ctx.PHONES.p1.chrome), has = (b) => ids().some((id) => ctx.PMESH[id] && ctx.PMESH[id].btnId === b);
const press = (b) => { tick(8); check(ctx.PHONES.p1 && has(b), "button exists: " + b); ctx.phonePressBtn("p1", b); tick(1); };
const box = (x0, x1, y0, y1, z0, z1, b) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) WORLD.set(x + "," + y + "," + z, b); };

// ---- a small JPEG reader: Huffman, zigzag, inverse transform, 4:2:0. Independent of the writer in the phone
function readJpeg(b) {
  let i = 2, w, h, qt = {}, hf = {}, comp;
  check(b[0] === 0xff && b[1] === 0xd8 && b[b.length - 2] === 0xff && b[b.length - 1] === 0xd9, "start and end of the file");
  for (;;) {
    const m = b[i + 1], l = b[i + 2] * 256 + b[i + 3], d = b.slice(i + 4, i + 2 + l); i += 2 + l;
    if (m === 0xdb) for (let k = 0; k < d.length; k += 65) qt[d[k]] = d.slice(k + 1, k + 65);
    if (m === 0xc0) { h = d[1] * 256 + d[2]; w = d[3] * 256 + d[4]; comp = [0, 1, 2].map((c) => ({ s: d[7 + c * 3], q: d[8 + c * 3], dc: 0 })); }
    if (m === 0xc4) for (let k = 0; k < d.length;) { const t = {}; let c = 0, v = k + 17; for (let n = 1; n <= 16; n++) { for (let j = 0; j < d[k + n]; j++) t[n + ":" + c++] = d[v++]; c <<= 1; } hf[d[k]] = t; k = v; }
    if (m === 0xda) break;
  }
  let bit = 0, cur = 0;
  const next = () => { if (!bit) { cur = b[i++]; if (cur === 0xff) check(b[i++] === 0, "0 after ff"); bit = 8; } return (cur >> --bit) & 1; };
  const code = (t) => { let c = 0; for (let n = 1; n <= 16; n++) { c = c * 2 + next(); if (t[n + ":" + c] !== undefined) return t[n + ":" + c]; } throw new Error("bad code"); };
  const val = (n) => { let v = 0; for (let k = 0; k < n; k++) v = v * 2 + next(); return n && v < 1 << (n - 1) ? v - (1 << n) + 1 : v; };
  const zig = []; for (let s = 0; s < 15; s++) for (let k = 0; k <= s; k++) { const y = s % 2 ? k : s - k, x = s - y; if (x < 8 && y < 8) zig.push(y * 8 + x); }
  const cs = []; for (let x = 0; x < 8; x++) for (let u = 0; u < 8; u++) cs.push(Math.cos((2 * x + 1) * u * Math.PI / 16) * (u ? 0.5 : Math.SQRT1_2 / 2));
  const block = (c) => {
    const F = new Array(64).fill(0), q = qt[c.q], out = []; c.dc += val(code(hf[0])); F[0] = c.dc * q[0];
    for (let k = 1; k < 64; k++) { const s = code(hf[16]); if (!s) break; if (s === 0xf0) { k += 15; continue; } k += s >> 4; F[zig[k]] = val(s & 15) * q[k]; }
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { let s = 0; for (let v = 0; v < 8; v++) for (let u = 0; u < 8; u++) if (F[v * 8 + u]) s += F[v * 8 + u] * cs[x * 8 + u] * cs[y * 8 + v]; out.push(s); }
    return out;
  };
  const px = new Array(w * h);
  for (let my = 0; my < h; my += 16) for (let mx = 0; mx < w; mx += 16) {
    const Y = [0, 1, 2, 3].map(() => block(comp[0])), B = block(comp[1]), R = block(comp[2]);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (my + y < h && mx + x < w) {
      const l = Y[(y >> 3) * 2 + (x >> 3)][(y & 7) * 8 + (x & 7)] + 128, k = (y >> 1) * 8 + (x >> 1);
      px[(my + y) * w + mx + x] = [l + 1.402 * R[k], l - 0.344136 * B[k] - 0.714136 * R[k], l + 1.772 * B[k]];
    }
  }
  return { w, h, px };
}
const off = (a, b) => Math.sqrt(a.reduce((s, c, i) => s + (c[0] - b[i][0]) ** 2 + (c[1] - b[i][1]) ** 2 + (c[2] - b[i][2]) ** 2, 0) / a.length / 3);

// ---- the writer: smooth and hard pictures, sizes that are no multiple of 16, all qualities
for (const [w, h, q, max] of [[48, 32, 90, 6], [50, 35, 60, 9], [17, 9, 30, 22], [16, 16, 95, 9]]) {
  const px = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px.push([x * 255 / w, y * 255 / h, 60 + 40 * Math.sin((x + y) / 9)].map(Math.round));
  const J = ctx.jpgStart(w, h, q), n = px.map((c) => c[0] * 65536 + c[1] * 256 + c[2]); let g = 0; while (!ctx.jpgRows(J, n) && g++ < 99);
  const r = readJpeg(J.out), e = off(px, r.px);
  check(r.w === w && r.h === h && e < max, "JPEG " + w + " x " + h + " quality " + q + ": off by " + e.toFixed(1));
  check(ctx.bytesToText(J.out) === Buffer.from(J.out).toString("base64"), "base64");
}
{ // stopped by the game in the middle of a row of blocks: the same file in the end
  const px = [], w = 64, h = 48; for (let i = 0; i < w * h; i++) px.push((i * 7919) % 16777216); const A = ctx.jpgStart(w, h, 60), B = ctx.jpgStart(w, h, 60); while (!ctx.jpgRows(A, px)); let k = 0, end = false, calls = 0; const put = ctx.jpgPut;
  while (!end && k++ < 30) { calls = 0; ctx.jpgPut = (J, c, n) => { if (k % 2 && ++calls > 150) throw new Error("stopped"); put(J, c, n); }; try { end = ctx.jpgRows(B, px); } catch (e) {} } ctx.jpgPut = put;
  check(end && A.out.join() === B.out.join(), "stopped in the middle, same file");
}
for (const n of [0, 1, 2, 3, 4]) check(ctx.bytesToText([1, 2, 3, 250].slice(0, n)) === Buffer.from([1, 2, 3, 250].slice(0, n)).toString("base64"), "base64 of " + n);

// ---- a photo, then SAVE
box(-4, -2, 5, 8, 9, 11, "Red Wool"); box(3, 6, 5, 9, 14, 18, "Maple Wood Planks"); box(-20, 20, 5, 9, 40, 41, "Stone");
db.p1phone_lang_ok = db.p2phone_lang_ok = true; db.p1sns_rule = db.p2sns_rule = true; db.p1phone_letters = "b1"; ctx.onPlayerJoin("p1"); ctx.onPlayerJoin("p2"); ctx.phoneTextCfg("p1").seen = true; ctx.snsRealFirstSet("p1", false); tick(2);      // the album page on the phone
ctx.openPhone("p1", "camera"); tick(20); press("shutter"); tick(160); if (ctx.CAM_REAL.p1) ctx.camRealEnd("p1", true); tick(10);
const P = ctx.getPlayerPhotos("p1")[0]; check(P && P.real && P.real.who.length === 1 && P.real.who[0].s === ctx.camHash("p2"), "a photo with Ken in it");
ctx.closePhone("p1", true); ctx.openPhone("p1", "gallery"); tick(30); check(!/\u2588/.test(hud.p1), "no text photo in the HUD unless it is asked for");
press("menu"); tick(10); press("save"); check(has("shot") && has("file") && has("small") && has("back") && !has("fav"), "SAVE screen"); tick(20); check(/PrintScreen/.test(hud.p1) && /IMAGE FILE/.test(hud.p1), "how to do it is in the HUD");
tick(20); check(ids().length < 398 && ctx.phoneBoxes(ctx.PHONES.p1) <= 98, "mesh limits");
// 1) the image file
slow = 0; press("file"); check(ctx.PHOTO_FILES.p1.step === "rays" && has("stop") && has("shot") && !has("file"), "it starts"); let n = 0, seen = new Set();
delete pos.p2; delete facing.p2;                              // Ken leaves: he is still in the picture
while (ctx.PHOTO_FILES.p1 && ctx.PHOTO_FILES.p1.step !== "done" && n++ < 3000) { tick(1); seen.add(ctx.PHONES.p1.appState.gallery.barText); if (n === 5) { check(ctx.photoFileDone(ctx.PHOTO_FILES.p1) > 0, "progress"); } }
const F = ctx.PHOTO_FILES.p1, S = ctx.PHONE_CONFIG.SAVE_SIZES;
console.log("image file: " + n + " ticks, slowest tick " + slow.toFixed(0) + " ms, " + F.url.length + " letters, quality " + F.quality);
check(F.step === "done" && F.url.length <= S[0][2] && F.url.length > S[0][2] * 0.4, "finished, short enough: " + F.url.length); check(seen.size > 3, "the number of the progress moves"); check(slow < 160, "no tick takes long: " + slow.toFixed(0) + " ms");
check(shop.p1 && shop.p1[2].userInput.initialValue === F.url && opened.length === 1 && opened[0][1] === "phone_photo" && shop.p1[2].cost === 0, "the text field is open"); check(has("copy"), "COPY IMAGE");
const img = readJpeg([...Buffer.from(F.url.split(",")[1], "base64")]); check(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(F.url) && img.w === S[0][0] && img.h === S[0][1], "a real JPEG file");
{                                                            // the same picture as the small photo, only finer
  const C = ctx.photoColors(P).map(ctx.camRgb), small = []; const fx = img.w / P.w, fy = img.h / P.h;
  for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) { const s = [0, 0, 0]; let k = 0; for (let b = Math.ceil(y * fy); b < (y + 1) * fy; b++) for (let a = Math.ceil(x * fx); a < (x + 1) * fx; a++) { const c = img.px[b * img.w + a]; s[0] += c[0]; s[1] += c[1]; s[2] += c[2]; k++; } small.push(s.map((v) => v / k)); }
  const e = off(C, small), mirror = off(C, small.map((c, i) => small[i - i % P.w + P.w - 1 - i % P.w])); check(e < 24 && mirror > e * 1.5, "it shows the same as the photo: " + e.toFixed(1) + " (mirrored " + mirror.toFixed(1) + ")");
  const shirt = ctx.camRgb(ctx.camPersonParts("p2")[1][5]); check(img.px.some((c) => Math.hypot(c[0] - shirt[0], c[1] - shirt[1], c[2] - shirt[2]) < 60), "Ken is in the picture although he left");
}
press("copy"); check(opened.length === 2, "opened again"); ctx.playerCommand("p1", "/photo_log"); check(logs.length === 1 && logs[0] === F.url, "/photo_log");
ctx.onPlayerBoughtShopItem("p1", "phone_photo", "image_file"); check(!shop.p1 && !ctx.PHOTO_FILES.p1, "DONE takes the field away");
// 2) small file, stopped, started again; the game does not take the text
press("back"); check(has("fav"), "BACK"); press("save"); press("small"); tick(2); press("stop"); check(!ctx.PHOTO_FILES.p1 && has("small"), "STOP"); refuseShop = true; nearLimit = true; press("small"); n = 0; const er = ctx.PHONE_ERRORS.length;
while (ctx.PHOTO_FILES.p1.step !== "done" && n++ < 3000) tick(1); check(ctx.PHOTO_FILES.p1.url.length <= S[1][2] && !shop.p1 && ctx.PHONE_ERRORS.length === er + 1 && has("copy") && /SCREENSHOT|スクリーンショット/.test(chat[chat.length - 1]), "refused: told, and COPY can be tried again"); refuseShop = false; nearLimit = false; press("copy"); check(shop.p1, "works later");
// 3) the screenshot: full screen, no HUD, no bars, long; a click ends it
press("shot"); tick(20); check(view.cam.mode === "fixed" && view.cam.hideHud === true && view.cam.letterbox === false && !ctx.PHONES.p1 && Math.abs(view.cam.fov - P.real.f) < 0.11, "clean full screen view"); tick(1500); check(ctx.CAM_REAL.p1, "still there after 75 seconds");
ctx.onPlayerClick("p1", false); tick(30); check(!ctx.CAM_REAL.p1 && view.cam.mode === "default" && ctx.PHONES.p1 && ctx.PHONES.p1.app === "gallery", "a click ends it, back in GALLERY");
// 4) far away: the small photo enlarged, no blocks are read; no screenshot there
pos.p1 = [300, 5, 0]; ctx.closePhone("p1", true); ctx.openPhone("p1", "gallery"); tick(10); press("menu"); press("save"); check(has("copy") && has("file") && !has("small"), "BIG FILE after a small one"); press("shot"); check(!ctx.CAM_REAL.p1, "too far for the real view"); reads = 0; press("file"); check(/遠い|far away/.test(chat[chat.length - 1]), "says that it is far"); n = 0; while (ctx.PHOTO_FILES.p1.step !== "done" && n++ < 3000) tick(1);
check(reads < 200, "nothing is calculated far away: " + reads); const big = readJpeg([...Buffer.from(ctx.PHOTO_FILES.p1.url.split(",")[1], "base64")]); check(big.w === S[0][0] && off(ctx.photoColors(P).map(ctx.camRgb), ctx.photoColors(P).map((c, i) => big.px[Math.floor((Math.floor(i / P.w) + 0.5) * big.h / P.h) * big.w + Math.floor((i % P.w + 0.5) * big.w / P.w)])) < 30, "enlarged");
// 5) leaving cleans up
press("small"); tick(3); ctx.onPlayerLeave("p1"); tick(5); check(!shop.p1 && !ctx.PHOTO_FILES.p1 && !meshes.size, "nothing is left after leaving: " + meshes.size);
check(!chat.concat(Object.values(hud)).some((l) => /\p{Extended_Pictographic}/u.test(l)), "no emoji");
if (errors.length) { console.error("FAILED (" + errors.length + "):\n" + errors.slice(0, 12).join("\n")); process.exit(1); }
console.log("[file_test] OK");
