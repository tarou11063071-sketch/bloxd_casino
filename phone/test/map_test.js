// phone/test/map_test.js - the map: picture, zoom, memory of the world, marks with names, on a made-up landscape.
//   node build.js && node test/map_test.js        (FILE=... tests another file)
const fs = require("fs"), path = require("path"), vm = require("vm");
const code = fs.readFileSync(process.env.FILE || path.join(__dirname, "..", "dist_world_code.js"), "utf8");
let clock = 7000000, nextId = 1, reads = 0, near = 110, failSave = false; const errors = [], chat = [], db = {}, lobby = {}, meshes = new Map();
const pos = { p1: [0.5, 71, 0.5], p2: [30, 71, 20] }, facing = { p1: [0, 0, 1], p2: [1, 0, 0] };
// west: grass with a tower, north: a lake that gets deeper, east: a hill, south: sand; the ground is at 70
const ground = (x, z) => x > 40 ? 70 + Math.min(30, x - 40) : z < -20 ? 69 - Math.min(12, -20 - z) : 70;
const block = (x, y, z) => {
  if (!Object.values(pos).some((p) => Math.abs(p[0] - x) < near && Math.abs(p[2] - z) < near)) return "Unloaded";
  if (x >= -30 && x < -20 && z >= 0 && z < 10) return y <= 110 ? "Red Ceramic" : "Air";
  const g = ground(x, z); if (y > g) return z < -20 && x <= 40 && y <= 69 ? "Water" : y === g + 1 && (x + z) % 5 === 0 && z > 0 && z < 20 && x < 40 ? "Dandelion" : "Air";
  return y < g ? "Stone" : z > 20 ? "Sand" : "Grass Block";
};
const api = {
  attemptCreateMeshEntity(kind, o) { if (meshes.size >= 400) return null; const id = nextId++; meshes.set(id, { kind, o, set: {}, seen: new Set() }); return id; },
  setPosition(id, x, y, z) { if (pos[id]) { pos[id] = [x, y, z]; return; } if (![x, y, z].every(Number.isFinite)) throw new Error("NaN"); meshes.get(id).pos = [x, y, z]; }, setEntityRotation() {}, getEntityRotation: () => [0, 0, 0], deleteMeshEntity(id) { if (!meshes.delete(id)) throw new Error("deleted twice"); },
  setTargetedPlayerSettingForEveryone(id, k, v) { if (k === "canSee") meshes.get(id).all = v; }, setOtherEntitySettings(p, id, o) { for (const k in o) this.setOtherEntitySetting(p, id, k, o[k]); }, setOtherEntitySetting(p, id, k, v) { const m = meshes.get(id); if (!m) return; if (k === "canSee" && v) m.seen.add(p); m.set[k] = v; }, getOtherEntitySetting: () => null,
  getPlayerDbValue: (p, k) => (db[p + k] === undefined ? null : db[p + k]), setPlayerDbValue(p, k, v) { db[p + k] = v; }, getLobbyDbValue: (k) => (lobby[k] === undefined ? null : lobby[k]), setLobbyDbValue(k, v) { if (failSave) throw new Error("full"); lobby[k] = v; },
  getPlayerDbId: (p) => "DB_" + p, sendMessage(p, t) { chat.push(p + ": " + (typeof t === "string" ? t : JSON.stringify(t))); }, broadcastMessage(t) { chat.push("all: " + t); }, getEntityName: (p) => (p === "p1" ? "Taro" : "Hanako"), getPlayerIds: () => Object.keys(pos),
  getPosition: (p) => { if (!pos[p]) throw new Error("gone"); return pos[p].slice(); }, getPlayerFacingInfo: (p) => ({ camPos: [pos[p][0], pos[p][1] + 1.6, pos[p][2]], dir: facing[p] }), getHeldItem: () => null, setBlock() {}, getBlock(x, y, z) { reads++; return block(x, y, z); },
  isBlockInLoadedChunk: (x, y, z) => block(x, y, z) !== "Unloaded", configureShopCategory() {}, createShopItem() {}, getItemSlot: () => ({ name: "Smartphone", amount: 1 }), giveItem() {}, getMobIds: () => [], getHealth: () => 100, isPlayerCrouching: () => false, getClientOption: () => null,
  setCameraZoom() {}, setCameraDirection() {}, setClientOption() {}, playSound() {}, getEntityType: () => "Player"
};
let ctx; const boot = () => { meshes.clear(); ctx = { api, Math, Date: { now: () => clock }, console, JSON, PHONE_DEBUG: (e) => errors.push(e.stack || String(e)) }; vm.createContext(ctx); vm.runInContext(code, ctx); ctx.ECO.MACRO = ctx.ECO.FUN = false; };
const check = (c, l) => { if (!c) errors.push("CHECK FAILED: " + l); };
let most = 0; const tick = (ms) => { for (let t = 0; t < ms; t += 50) { clock += 50; const r = reads; ctx.tick(50); most = Math.max(most, reads - r); } };
const st = () => ctx.PHONES.p1.appState.map, ph = () => ctx.PHONES.p1, all = () => ph().content.concat(ph().chrome).map((id) => ctx.PMESH[id]);
const press = (b) => { tick(350); check(!!ph() && (b === "map" || all().some((m) => m.btnId === b)), "button " + b); ctx.phonePressBtn("p1", b); tick(100); };
const labels = () => ph().content.filter((id) => ctx.PMESH[id].isLabel && meshes.get(id).set.nameTagInfo).map((id) => { const c = meshes.get(id).set.nameTagInfo.content[0], m = ctx.PMESH[id], S = ph().S; return { s: c.str || "", x: m.lx / S, y: m.ly / S, h: parseFloat(c.style.fontSize) * ctx.phoneTextCfg("p1").k / S }; });
const text = () => labels().map((l) => l.s), said = (r) => chat.some((c) => r.test(c)), pins = () => JSON.parse(db.p1phone_pins || "[]");
const look = (x, z) => { const s = st(), b = ctx.MAP_ZOOMS[s.zoom]; return ctx.mapLook(b, Math.floor(x / b), Math.floor(z / b)); };
const say = (t) => ctx.onPlayerChat("p1", t);
const join = (mode, lang) => { for (const p of ["p1", "p2"]) { db[p + "phone_apps"] = JSON.stringify(["map", "bank", "store"]); db[p + "phone_apps_ver"] = 9; db[p + "phone_lang_ok"] = true; db[p + "sns_rule"] = true; db[p + "casino_lang"] = lang || "jp"; db[p + "phone_letters"] = mode === "label" ? "off" : mode; db[p + "phone_text"] = JSON.stringify({ on: mode === "label", k: 0.005, up: 0.455, v: 2, mode: 1, seen: 2 }); ctx.onPlayerJoin(p); } };

// ---- 1) the picture ----------------------------------------------------------------------------------------------
db.p1phone_pins = "[[12,70,8],[-14,70,3]]";                     // saved by the version before
boot(); join("label"); check(ctx.mapPins("p1").length === 2, "old pins"); ctx.PD("p1").mapZoom = 2; ctx.openPhone("p1", "map"); tick(2500);
check(ph() && ph().app === "map" && !st().scan.length && st().known === 1, "the picture is done " + (st().scan || []).length + " " + st().known);
{ const near2 = (a, b) => a && Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 40, w1 = look(0, -23), w2 = look(0, -50);
  check(near2(look(-5, -10), [111, 176, 63]) && look(-5, -10)[3] === 70, "grass " + look(-5, -10)); check(near2(look(0, 40), [227, 214, 163]), "sand " + look(0, 40));
  check(w1[2] > w1[0] + 25 && w2[2] > w2[0] + 60 && w2[0] + w2[1] + w2[2] < w1[0] + w1[1] + w1[2] - 60 && w1[3] === 69, "water, darker where it is deep " + w1 + " / " + w2);
  check(look(-26, 5)[3] === 110 && look(-26, 5)[0] > 150, "roof of the tower " + look(-26, 5)); check(look(50, 0)[3] === 80 || Math.abs(look(50, 0)[3] - 80) < 4, "height of the hill " + look(50, 0));
  const pic = ctx.mapPicture(st()), C = ctx.photoColors(pic); check(C.length === 40 * 46 && new Set(C).size > 8, "colors " + new Set(C).size);
  const flat = C[25 * 40 + 18], hill = C[23 * 40 + 34], b = ctx.camRgb(hill), g = ctx.camRgb(flat); check(Math.abs(b[1] - g[1]) > 4, "slope has light or shadow " + hill); }
check((text().includes("目印1") || text().includes("目印2")) && text().includes("北") && text().includes("20m"), "names, north, scale " + text().join("|"));
check(all().length <= 98 && !ph().overBudget, "meshes " + all().length); check(most <= 1500 + 150 + 200, "at most so many reads in a tick " + most);
{ tick(9000); const r = reads; tick(5000); check(reads - r < 400, "nothing to do: no work " + (reads - r)); const p0 = st().picAt; pos.p1[0] += 5; tick(600); check(st().picAt === p0, "small step: same picture"); pos.p1[0] += 40; tick(1500); check(st().ctr[0] > 40, "far: the map comes along"); pos.p1[0] = 0.5; tick(1500); }
check([...meshes].every(([id, m]) => [].concat(...Object.values(ctx.OUTS).map((o) => o.chrome)).includes(id) ? m.all === true && !m.seen.size : m.all === false && m.seen.size === 1), "only the owner sees it");

{ const s = st(), a = ctx.mapScreen(s, 0, 0), n = ctx.mapScreen(s, 0, 30), e = ctx.mapScreen(s, 30, 0); check(n.y > a.y && Math.abs(n.x - a.x) < 1e-9 && e.x > a.x, "+Z is up, +X at the right: as in the world, not mirrored");
  facing.p1 = [0, 0, 1]; const f = ph().frame; check(f.Rx === 1 && f.Rz === 0, "looking along +Z the right hand is +X " + f.Rx); check(["北", "東", "南", "西"].join() === [[0, 1], [1, 0], [0, -1], [-1, 0]].map((q) => ctx.COMPASS_JP[ctx.compassIdx(q[0], q[1])]).join(), "compass fits");
  const C = ctx.photoColors(ctx.mapPicture(s)), sand = ctx.camRgb(C[3 * 40 + 20]), lake = ctx.camRgb(C[42 * 40 + 20]); check(sand[0] > sand[2] + 30 && lake[2] > lake[0] + 25, "sand (+Z) above, lake (-Z) below " + sand + " / " + lake); }

// ---- 2) zoom out and in, memory ------------------------------------------------------------------------------------
{ const scales = [text().find((t) => /^\d+k?m$/.test(t))]; press("in"); press("in"); scales[0] = text().find((t) => /^\d+k?m$/.test(t)); for (let i = 0; i < 7; i++) { press("out"); tick(300); scales.push(text().find((t) => /^\d+k?m$/.test(t))); check(ph().app === "map" && !ph().overBudget && all().length <= 98, "zoom " + i); }
  check(st().zoom === 7 && scales.join() === "10m,20m,20m,50m,100m,200m,500m,1km", "scale " + scales); check(ctx.MAP_ZOOMS[7] * 40 === 5120, "5120 blocks wide"); check(st().known > 0 && st().known < 0.2, "only what was seen " + st().known);
  for (let i = 0; i < 9; i++) press("in"); check(st().zoom === 0 && text().includes("10m"), "closest"); press("out"); press("out"); }
ctx.closePhone("p1", true); for (let i = 0; i < 40; i++) { pos.p1[0] -= 16; tick(1000); }                      // a walk of 640 blocks with the phone closed
pos.p1[0] = 0.5; const known = Object.keys(ctx.MAPM[0]).length; check(known > 350, "remembers the walk " + known); most = 0; tick(8000); check(most < 700, "quiet work while walking " + most);
check(/^-?\d+,-?\d+(;-?\d+,-?\d+)+$/.test(lobby.phone_map) && Object.keys(lobby).filter((k) => /^phone_map:/.test(k)).length >= 2, "saved " + lobby.phone_map); tick(30000);
for (const k in lobby) if (/^phone_map:/.test(k)) check(lobby[k].length <= 5120, "size of a piece " + lobby[k].length);
{ const old = ctx.MAPM[0], hold = pos.p1; ctx.onClose(); near = 0; boot(); join("label"); tick(3000); const now = ctx.MAPM[0], k = Object.keys(old); check(Object.keys(now).length >= known, "comes back after a restart " + Object.keys(now).length + " / " + known);
  check(k.every((q) => now[q] && Math.abs(now[q][0] - old[q][0]) <= 4 && Math.abs(now[q][3] - old[q][3]) <= 1), "same colors and heights"); near = 110; }
failSave = true; ctx.mapField(500, 500, 70); pos.p2 = [8000, 71, 8000]; tick(12000); check(ctx.PHONE_ERRORS.length <= 4, "the game refuses: no flood of errors"); failSave = false; ctx.PHONE_ERRORS.length = 0; pos.p2 = [30, 71, 20]; tick(1000);

// ---- 3) marks: the name is typed, others do not see it -----------------------------------------------------------------
ctx.PD("p1").pins = []; ctx.mapSavePins("p1"); ctx.openPhone("p1", "map"); tick(1000); pos.p1 = [5.5, 71, -3.2]; tick(600); chat.length = 0;
press("add"); check(st().view === "name" && text().includes("チャットに名前を書いて送信") && said(/p1: \[マップ\] チャットに名前/), "asks for the name " + text().join("|"));
check(say("たろうの家 \u{1F600}") === false && !said(/all:/) && pins()[0].join() === "6,71,-3,たろうの家,0", "name saved, kind found, not in the public chat " + JSON.stringify(pins())); check(st().view === null && text().filter((t) => t === "たろうの家").length >= 2, "back on the map with its name " + text().join("|"));
check(say("hello") === undefined, "the next line is normal chat"); press("add"); check(say("cancel") === false && pins().length === 2 && pins()[1][3] === "" && say("hi") === undefined, "cancel: mark without a name"); 
press("add"); ctx.closePhone("p1", true); check(say("hi") === undefined && pins().length === 3, "phone closed: chat is normal"); ctx.openPhone("p1", "map"); tick(600);
press("add"); ctx.phoneOpenApp("p1", "bank"); check(say("hi") === undefined, "other app: chat is normal"); ctx.phoneOpenApp("p1", "map"); press("add"); check(say("   ") === false && ctx.PENDING_CHAT.p1, "empty: asks again"); check(say("あ".repeat(60)) === false && pins()[4][3].length === 12, "long name is cut " + pins()[4][3]);
press("add"); press("kind:1"); check(pins()[5].slice(3).join() === "洞窟,1" && text().includes("洞窟"), "one click name"); press("add"); press("kind:1"); check(pins()[6][3] === "洞窟2", "second cave " + pins()[6]);
press("add"); press("undo"); check(pins().length === 7 && !ctx.PENDING_CHAT.p1, "taken back"); ctx.playerCommand("p1", "/mark ひみつ基地 2"); check(pins()[7].slice(3).join() === "ひみつ基地 2,0", "/mark " + pins()[7]); check(!db.p2phone_pins, "p2 has none");
press("list"); check(text().filter((t) => /たろうの家|洞窟|目印/.test(t)).length >= 4 && text().includes("1 / 4") && text().includes("地図を細かくする"), "list " + text().join("|")); press("next"); press("next"); press("next"); press("next"); check(text().includes("4 / 4"), "last page"); press("prev"); press("back"); check(!st().view, "back to the map");
press("list"); const first = all().find((m) => /^m:p/.test(m.btnId || "")).btnId; press(first); check(st().view === "mark" && all().some((m) => m.btnId === "warp"), "place"); press("rename"); check(say("新しい名前") === false && pins()[+first.slice(3)][3] === "新しい名前" && st().view === "mark", "renamed " + JSON.stringify(pins()));
{ const n = pins().length; press("del"); check(pins().length === n && text().includes("本当に消す?"), "asks first"); press("show"); press("chip"); press("del"); press("back"); check(pins().length === n, "still there"); press("chip"); check(st().view === "mark", "place again " + st().view); press("del"); press("del"); check(pins().length === n - 1 && !pins().some((q) => q[3] === "新しい名前"), "deleted"); }
while (pins().length < 30) ctx.mapAdd("p1", 1, 2, 3); chat.length = 0; press("add"); check(pins().length === 30 && said(/いっぱい/) && st().view !== "name", "full");
ctx.PD("p1").pins = []; ctx.mapSavePins("p1");

// ---- 4) a point of the picture, warp ----------------------------------------------------------------------------------
{ ctx.phoneRenderApp(ph()); const aim = (x, y) => { const w = ctx.phoneToWorld(ph().frame, x * ph().S, y * ph().S, ctx.Z_UI * ph().S), p = pos.p1; facing.p1 = [w[0] - p[0], w[1] - p[1] - 1.6, w[2] - p[2]]; };
  const click = () => { tick(350); const r = ctx.phoneHandleClick("p1", null, true); facing.p1 = [0, 0, 1]; tick(1000); return r; };
  const b = ctx.MAP_ZOOMS[st().zoom]; ctx.MAP_SPOTS.length = 0; ctx.phoneRenderApp(ph()); const ox = st().ox, oz = st().oz; aim(0.2, 0.3); check(click(), "click on the picture"); const P = st().pick, S = 0.62 / 40;
  check(P && Math.abs(P[0] - (ox + (0.2 + 0.31) / S) * b) <= b && Math.abs(P[2] - (oz + (0.3 - 0.47 + 46 * S) / S) * b) <= b && P[1] === ground(P[0], P[2]) + 1 + (P[2] < -20 && P[0] <= 40 ? 69 - ground(P[0], P[2]) : 0), "the point under the eyes " + P); check(text().includes("選んだ場所") && Math.abs(st().ctr[0] - P[0]) < 1, "it goes to the middle");
  press("add"); say("みずうみ"); check(pins()[0].join() === P.join() + ",みずうみ,8" && !st().pick && text().includes("みずうみ"), "mark at that point " + pins()[0]); press("me"); check(!st().focus, "back to me"); press("list"); press("m:p0"); press("warp"); check(!ph() && pos.p1.join() === P.join(), "warped " + pos.p1); tick(600); check(ph() && ph().app === "map", "open again");
  for (let i = 0; i < 5; i++) press("out"); aim(0.25, 0.4); click(); check(st().pick && st().pick[1] === null, "nobody was there: no height " + st().pick); press("add"); say("いつか行く所"); chat.length = 0; const was = pos.p1.join(); press("chip"); check(text().some((t) => /Y \?/.test(t)), "unknown height is shown"); press("warp"); check(pos.p1.join() === was && said(/まだ誰も/), "no warp into the unknown"); }
ctx.PHONE_CONFIG.ALLOW_WARP = false; ctx.phoneOpenApp("p1", "map"); st().sel = "p0"; st().view = "mark"; ctx.phoneRenderApp(ph()); { const was = pos.p1.join(); press("warp"); check(pos.p1.join() === was, "warp is off"); }

// ---- 5) every text mode and language: many marks, names that can be read and do not cover each other --------------------------
pos.p1 = [0.5, 71, 0.5];
for (const lang of ["jp", "en"]) for (const mode of ["label", "off", "b1"]) for (let zoom = 0; zoom < 8; zoom++) {
  ctx.onClose(); boot(); join(mode, lang); ctx.PD("p1").pins = []; let s = 7 + zoom * 13; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, w = ctx.MAP_ZOOMS[zoom] * 40;
  for (let i = 0; i < 14; i++) ctx.mapRename("p1", ctx.mapAdd("p1", (rnd() - 0.5) * w * 1.3, 70, (rnd() - 0.5) * w * 1.3), (lang === "jp" ? ["家", "はなこの家", "洞窟の入り口", "ダイヤの鉱山のうら"] : ["Home", "Hanako's house", "Cave", "Big diamond mine"])[i % 4]);
  ctx.PD("p1").mapZoom = zoom; ctx.openPhone("p1", "map"); tick(1500); const what = lang + " " + mode + " zoom " + zoom, names = ctx.mapTargets("p1").map((t) => t.name), L = labels().filter((l) => names.includes(l.s) && l.y > -0.23);
  check(ctx.phoneBoxes(ph()) <= 98 && !ph().overBudget && meshes.size <= 398, what + ": boxes " + ctx.phoneBoxes(ph())); check(L.length >= 2, what + ": names " + L.length); check(L.every((l) => l.h >= 0.034 && Math.abs(l.x) + ctx.snsEm(l.s) * l.h / 2 <= 0.32 && l.y < 0.47), what + ": readable, inside " + JSON.stringify(L));
  for (const a of L) for (const b of L) if (a !== b) check(Math.abs(a.x - b.x) >= (ctx.snsEm(a.s) * a.h + ctx.snsEm(b.s) * b.h) / 2 - 0.001 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2, what + ": " + a.s + " covers " + b.s);
  if (mode !== "b1") for (const l of labels()) check(l.h >= 0.034, what + ": small text " + l.s + " " + l.h.toFixed(3)); check(!text().some((t) => /undefined|NaN|\[|\]/.test(t)), what + ": texts " + text().join("|"));
  if (zoom === 2) for (const v of ["list", "add"]) { press(v); check(ctx.phoneBoxes(ph()) <= 98 && !ph().overBudget, what + " " + v); if (mode === "label") for (const l of labels()) check(l.h >= 0.038, what + " " + v + ": small text " + l.s + " " + l.h.toFixed(3)); if (v === "list") press("back"); }
}
// FINER MAP: once asked where the small blocks go, then the map has them; the words stay as they were
ctx.onClose(); boot(); join("label"); ctx.openPhone("p1", "map"); tick(1500); check(ctx.mapCoarse("p1") && !ph().nBlocks, "boxes only"); press("list"); press("fine"); check(ph().app === "settings" && ph().appState.settings.view === "letters", "asks for the letters");
press("lt:b1"); tick(1500); check(ph().app === "map" && ctx.labelsOn("p1") && !ctx.mapCoarse("p1") && ph().nBlocks > 0 && ph().nBlocks <= 260 && !ph().overBudget, "finer: " + ph().app + " " + ph().nBlocks); press("list"); check(!all().some((m) => m.btnId === "fine"), "asked only once"); press("back"); press("add");
ctx.onPlayerLeave("p1"); check(!ctx.PENDING_CHAT.p1 && !ctx.MAPM_WALK.p1 && ![...Object.values(ctx.PMESH)].some((m) => m.pid === "p1"), "leaving while typing: nothing stays"); delete pos.p1; tick(500); check(!meshes.size, "no meshes left " + meshes.size);
if (errors.length) { console.log("FAILED (" + errors.length + "):\n" + [...new Set(errors)].slice(0, 30).join("\n")); process.exit(1); }
console.log("[map_test] OK");
