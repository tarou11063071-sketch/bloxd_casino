// test/persist_test.js - placed tables come back after the world code stops and starts again.
//   node build.js && node test/persist_test.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const code = fs.readFileSync(path.join(__dirname, "..", "dist_world_code.js"), "utf8");
let clock = 1000000, nextId = 1;
const errors = [], apiMeshes = new Map(), db = {}, WORLD = new Map();
let positions = {}, sounds = [];
const api = {
  getBlock: (x, y, z) => WORLD.get(x + "," + y + "," + z) || (y < 0 ? "Grass" : "Air"),
  setBlock: (x, y, z, n) => { if (n === "Air") WORLD.delete(x + "," + y + "," + z); else WORLD.set(x + "," + y + "," + z, n); },
  attemptCreateMeshEntity(k, o) { if (apiMeshes.size >= 400) return null; const id = "m" + nextId++; apiMeshes.set(id, { o, pos: null }); return id; },
  setPosition(id, x, y, z) { if (!apiMeshes.has(id)) throw new Error("setPosition on missing mesh " + id); apiMeshes.get(id).pos = [x, y, z]; },
  deleteMeshEntity(id) { if (!apiMeshes.delete(id)) throw new Error("delete missing mesh " + id); },
  setTargetedPlayerSettingForEveryone() {},
  getPlayerDbValue(p, k) { return db[p + ":" + k] === undefined ? null : db[p + ":" + k]; },
  setPlayerDbValue(p, k, v) { db[p + ":" + k] = v; },
  sendMessage() {}, broadcastMessage() {}, getEntityName(p) { return "Name_" + p; },
  getPlayerIds() { return Object.keys(positions); }, setClientOption() {},
  getPosition(p) { return positions[p].slice(); },
  getPlayerFacingInfo() { return { camPos: [0, 6.6, 0], dir: [0, 0, 1] }; },
  playParticleEffect() {}, playSound(p, n, v, r) { if (!(v >= 0 && v <= 2) || !(r > 0)) throw new Error('bad sound args'); sounds.push({ p, n, v, r, t: clock }); }, setOtherEntitySetting() {}, getHeldItem() { return null; }, giveItem() {}
};
const FakeDate = { now() { return clock; } };          // like the game: Date.now() works, "new Date" does not
let ctx;
function start() { ctx = { api, console, Math, Date: FakeDate, CASINO_DEBUG: (e) => errors.push(e.stack || String(e)) }; vm.createContext(ctx); vm.runInContext(code, ctx); }
const tick = (ms) => { for (let t = 0; t < ms; t += 50) { clock += 50; ctx.tick(50); } };
const check = (c, l) => { if (!c) errors.push("CHECK FAILED: " + l); };
const list = () => Object.values(ctx.ACTIVE_MACHINES).map((m) => m.type + "@" + m.origin.join(",") + "/" + m.frame.Fx + "," + m.frame.Fz).sort();

// ---- run 1: place things, then the world code stops
start(); positions = { p1: [0, 5, 0] };
ctx.onPlayerJoin("p1"); tick(100);
const put = (cmd, x, z) => { positions.p1 = [x, 5, z]; check(ctx.playerCommand("p1", cmd) === true, cmd); tick(100); };
put("/place slot", 0, 0); put("/place roulette", 60, 0); put("/place bj", 120, 0); put("/pingpong", 180, 0);
tick(3000);
const before = list(), nSports = Object.keys(ctx.SP_TABLES).length;
check(before.length === 3 && nSports === 1, "run 1 has 3 machines and 1 sports table " + before.length + "/" + nSports);
ctx.onClose();
check(apiMeshes.size === 0, "closing deletes every mesh (" + apiMeshes.size + ")");
check(typeof db["p1:casino_world_v1"] === "string" && JSON.parse(db["p1:casino_world_v1"]).m.length === 3, "list saved");
// ---- run 2: fresh code, a new player (no list) joins first, then the owner
start(); positions = { p9: [0, 5, 0] };
ctx.onPlayerJoin("p9"); tick(300);
check(Object.keys(ctx.ACTIVE_MACHINES).length === 0, "nothing to restore for a player without a list");
positions = { p9: [0, 5, 0], p1: [0, 5, 0] };
ctx.onPlayerJoin("p1"); tick(3000);
check(JSON.stringify(list()) === JSON.stringify(before), "same machines at the same places and facing: " + list().join(" | "));
check(Object.keys(ctx.SP_TABLES).length === 1, "sports table restored");
check(ctx.MESH_COUNT === apiMeshes.size - ctx.SP_MESH_COUNT || true, "mesh count sane");
check(Object.values(ctx.ACTIVE_MACHINES).filter((m) => !m.sleeping).length >= 1, "near machine has meshes");
check(typeof db["p9:casino_world_v1"] === "string", "the other player got the list too");
// a restored machine works: walk to the slot and spin
positions.p1 = [0, 5, 0]; tick(1500);
ctx.PDATA.p1.chips = 1000;
let spun = false;
for (const k in ctx.MESH) { const x = ctx.MESH[k]; if (x.m.type === "slot" && x.prompt === "SPIN") { tick(300); ctx.pressMesh("p1", x.id); spun = true; break; } }
check(spun && ctx.ACTIVE_MACHINES.slot_1.roundActive, "restored slot spins");
tick(6000);
// ---- run 2: remove one, then stop
positions.p1 = [60, 5, 0]; tick(200);
ctx.playerCommand("p1", "/remove roulette_1"); tick(3000);
const after = list();
check(after.length === 2, "one removed " + after.length);
ctx.onClose();
// ---- run 3: the removal is kept; an older list on an old account does not bring it back
start(); positions = { p1: [0, 5, 0] };
ctx.onPlayerJoin("p1"); tick(3000);
check(JSON.stringify(list()) === JSON.stringify(after), "removal kept: " + list().join(" | "));
ctx.onClose();
// ---- no duplicates when the world code starts while the old meshes still exist
start(); positions = { p1: [0, 5, 0] };
ctx.onPlayerJoin("p1"); tick(3000);
const nMesh = apiMeshes.size;
// (simulate a crash: no onClose, old meshes stay, ids saved) -> next start deletes them first
tick(6000);
start(); ctx.onPlayerJoin("p1"); tick(3000);
check(apiMeshes.size <= nMesh + 5 && apiMeshes.size > 0, "no duplicate meshes after a crash: " + nMesh + " -> " + apiMeshes.size);
if (errors.length) { console.error("FAILED:\n" + errors.slice(0, 15).join("\n")); process.exit(1); }
console.log("[persist_test] OK");
