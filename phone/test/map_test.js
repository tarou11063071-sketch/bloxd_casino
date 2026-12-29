// phone/test/map_test.js - the map: one page with a button for the photo from above, nothing else.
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
const say = (t) => ctx.onPlayerChat("p1", t);
const join = (mode, lang) => { for (const p of ["p1", "p2"]) { db[p + "phone_apps"] = JSON.stringify(["map", "bank", "store"]); db[p + "phone_apps_ver"] = 9; db[p + "phone_lang_ok"] = true; db[p + "sns_rule"] = true; db[p + "casino_lang"] = lang || "jp"; db[p + "phone_letters"] = mode === "label" ? "off" : mode; db[p + "phone_text"] = JSON.stringify({ on: mode === "label", k: 0.005, up: 0.455, v: 2, mode: 1, seen: 2 }); ctx.onPlayerJoin(p); } };

// ---- 1) one page: the photo and how wide it is, no drawn map, no marks -------------------------------------------
db.p1phone_pins = "[[12,70,8],[-14,70,3]]";                     // saved by the version before
const ids = () => [...new Set(all().map((m) => m.btnId).filter((b) => b && b.slice(0, 2) !== "__"))].sort().join();
for (const lang of ["jp", "en"]) for (const mode of ["label", "b1"]) {
  boot(); join(mode, lang); reads = 0; tick(3000); check(!reads, "walking around: the ground is not read " + reads);
  ctx.openPhone("p1", "map"); tick(2500); const what = lang + " " + mode + ": ";
  check(ph() && ph().app === "map" && ids() === "size:0,size:1,size:2,size:3,sky", what + "only the photo " + ids()); check(!ph().overBudget && (mode === "b1" || meshes.size <= 45), what + "meshes " + meshes.size); check(reads < 60, what + "the ground is not read before " + reads);
  if (mode === "label") for (const l of labels().filter((q) => q.s)) check(Math.abs(l.x) <= 0.31 && Math.abs(l.y) < 0.62 && (lang === "jp" || !/[\u3040-\u9fff]/.test(l.s)), what + "text " + l.s);
  press("size:3"); check(ctx.PD("p1").skyZoom === 3, "wider"); press("size:0"); check(ctx.PD("p1").skyZoom === 0, "nearer");
  let n = 0; ctx.openSky = () => { n++; return true; }; press("sky"); check(n === 1, what + "the photo is asked for");
  for (const b of ["add", "list", "map", "warp", "in", "out"]) { const at = pos.p1.join(); tick(350); ctx.phonePressBtn("p1", b); tick(100); check(pos.p1.join() === at && ph() && n === 1, "gone: " + b); }
  check(say("hello") === undefined, "chat is normal"); ctx.closePhone("p1", true); tick(300);
}
check(db.p1phone_pins === "[[12,70,8],[-14,70,3]]", "old marks are not touched");
// ---- 2) the column of ground under the camera ------------------------------------------------------------------
{ const H = (x, z) => { const q = ctx.mapColumn(x, z, 71, null); return q && q.h; }; check(H(-5, -10) === 70 && H(-26, 5) === 110 && H(0, -23) === 69 && H(50, 0) === 80 && H(5000, 0) === null, "heights " + [H(-5, -10), H(-26, 5), H(0, -23), H(50, 0), H(5000, 0)]); }
ctx.openPhone("p1", "map"); tick(500); ctx.onPlayerLeave("p1"); delete pos.p1; tick(500); check(!meshes.size, "no meshes left " + meshes.size);
if (errors.length) { console.log("FAILED (" + errors.length + "):\n" + [...new Set(errors)].slice(0, 30).join("\n")); process.exit(1); }
console.log("[map_test] OK");
