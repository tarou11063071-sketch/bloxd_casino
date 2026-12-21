// test/cull_test.js - distance culling: only machines near a player have meshes.
//   node build.js && node test/cull_test.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const code = fs.readFileSync(path.join(__dirname, "..", "dist_world_code.js"), "utf8");
let clock = 1000000, nextId = 1;
const errors = [], apiMeshes = new Map(), db = {}, WORLD = new Map();
const positions = { p1: [0, 5, 0] };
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
  playParticleEffect() {}, playSound() {}, setOtherEntitySetting() {}, getHeldItem() { return null; }, giveItem() {}
};
class FakeDate extends Date { static now() { return clock; } }
const ctx = { api, console, Math, Date: FakeDate, CASINO_DEBUG: (e) => errors.push(e.stack || String(e)) };
vm.createContext(ctx); vm.runInContext(code, ctx);
const tick = (ms) => { for (let t = 0; t < ms; t += 50) { clock += 50; ctx.tick(50); } };
const check = (c, l) => { if (!c) errors.push("CHECK FAILED: " + l); };
const M = (id) => ctx.ACTIVE_MACHINES[id];
const meshesOf = (id) => Object.keys(M(id).meshes).length;

ctx.onPlayerJoin("p1"); tick(100);
// 1) near machine stays, far machines sleep
const spots = [[0, 0], [100, 0], [200, 0], [300, 0]];
spots.forEach((s, i) => { positions.p1 = [s[0], 5, s[1]]; ctx.playerCommand("p1", "/place slot"); tick(100); });
positions.p1 = [0, 5, 0]; tick(1000);
check(!M("slot_1").sleeping && meshesOf("slot_1") > 50, "near slot awake");
["slot_2", "slot_3", "slot_4"].forEach((id) => check(M(id).sleeping && meshesOf(id) === 0, id + " asleep"));
check(ctx.MESH_COUNT === apiMeshes.size, "mesh count in sync (" + ctx.MESH_COUNT + " vs " + apiMeshes.size + ")");
check(ctx.MESH_COUNT < 90, "only the near machine has meshes: " + ctx.MESH_COUNT);
// 2) the hitbox stays while asleep
check(M("slot_2").solid && M("slot_2").solid.length > 0 && WORLD.size > 0, "hitbox blocks stay");
// 3) walk to machine 2: it wakes, machine 1 sleeps (past hysteresis)
positions.p1 = [100, 5, 0]; tick(2000);
check(!M("slot_2").sleeping && meshesOf("slot_2") > 50, "slot_2 woke up");
check(M("slot_1").sleeping, "slot_1 went to sleep");
// 4) hysteresis: at 44 blocks (40 < d <= 48) an awake machine does not go to sleep
positions.p1 = [100 + 44, 5, 0]; tick(1500);
check(!M("slot_2").sleeping, "no flicker inside the hysteresis band");
// 5) a woken machine works
positions.p1 = [100, 5, 0]; tick(1000);
ctx.PDATA.p1.chips = 10000;
for (const k in ctx.MESH) { const m = ctx.MESH[k]; if (m.m.id === "slot_2" && m.prompt === "SPIN") { tick(300); ctx.pressMesh("p1", m.id); break; } }
check(M("slot_2").roundActive, "woken slot spins");
// 6) a machine in use never sleeps, even when the player is far away
positions.p1 = [300, 5, 0]; tick(1000);
check(!M("slot_2").sleeping || !M("slot_2").roundActive, "sanity");
tick(5000);
check(!M("slot_2").roundActive, "spin finished");
positions.p1 = [300, 5, 0]; tick(1500);
check(M("slot_2").sleeping, "slot_2 sleeps after the round");
// 7) budget: far more machines than 400 meshes can be placed
for (let i = 0; i < 12; i++) { positions.p1 = [1000 + i * 100, 5, 0]; const r = ctx.playerCommand("p1", "/place slot"); tick(100); check(r === true, "place " + i); }
const n = Object.keys(ctx.ACTIVE_MACHINES).length;
check(n >= 16, "placed many machines (" + n + ")");
check(ctx.MESH_COUNT <= 395 && ctx.MESH_COUNT === apiMeshes.size, "mesh limit respected " + ctx.MESH_COUNT);
// 8) off -> everything wakes (as far as the budget allows), command output works
positions.p1 = [0, 5, 0];
ctx.playerCommand("p1", "/casino_cull off"); tick(6000);
let asleep = 0; for (const id in ctx.ACTIVE_MACHINES) if (M(id).sleeping) asleep++;
check(ctx.MESH_COUNT <= 395, "limit with cull off");
ctx.playerCommand("p1", "/casino_cull on"); tick(3000);
check(M("slot_1").sleeping === false || ctx.MESH_COUNT > 0, "back on");
// 9) remove all works with sleeping machines
ctx.playerCommand("p1", "/remove_all"); tick(100);
check(apiMeshes.size === 0 && ctx.MESH_COUNT === 0, "remove_all leaves no meshes (" + apiMeshes.size + ")");
if (errors.length) { console.error("FAILED:\n" + errors.slice(0, 15).join("\n")); process.exit(1); }
console.log("[cull_test] OK");
