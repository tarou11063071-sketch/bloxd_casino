// test/cull_test.js - view culling: only tables near a player / in the view have meshes.
//   node build.js && node test/cull_test.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const code = fs.readFileSync(path.join(__dirname, "..", "dist_world_code.js"), "utf8");
let clock = 1000000, nextId = 1;
const errors = [], apiMeshes = new Map(), db = {}, WORLD = new Map();
const positions = { p1: [0, 5, 0] }, facing = {};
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
  getPlayerFacingInfo(p) { const q = positions[p]; return { camPos: [q[0], q[1] + 1.6, q[2]], dir: facing[p] || [0, 0, 1] }; },
  playParticleEffect() {}, playSound() {}, setOtherEntitySetting() {}, getHeldItem() { return null; }, giveItem() {}
};
const FakeDate = { now() { return clock; } };          // like the game: Date.now() works, "new Date" does not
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
// 4) hysteresis: at 68 blocks (64 < d <= 72) an awake machine does not go to sleep
positions.p1 = [100, 5, -68]; tick(1500);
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
// 10) more tables around the player than the room can hold: the ones in the view have meshes
{
  positions.p1 = [0, 5, 0]; facing.p1 = [0, 0, 1];
  const dirs = { S: [0, 1], N: [0, -1], E: [1, 0], W: [-1, 0] }, group = {};
  for (const k in dirs) { group[k] = []; for (let i = 0; i < 4; i++) {
    const [dx, dz] = dirs[k], side = (i - 1.5) * 7;
    const r = ctx.placeMachine("slot", dx * 24 + dz * side, 5, dz * 24 + dx * side, -dx, -dz);
    check(!!r.machine, "placed " + k + i); group[k].push(r.machine);
  } }
  const awake = (k) => group[k].filter((m) => !m.sleeping).length, sync = () => ctx.MESH_COUNT === apiMeshes.size && ctx.MESH_COUNT <= 395;
  const look = (k) => { facing.p1 = [dirs[k][0], 0, dirs[k][1]]; };
  for (const k of ["S", "E", "N", "W", "S"]) { look(k); let ms = 0; while (awake(k) < 4 && ms < 5000) { tick(50); ms += 50; }
    check(awake(k) === 4 && ms <= 2500, "looking " + k + ": all 4 there after " + ms + " ms"); check(sync(), "within the limit " + ctx.MESH_COUNT); }
  check(Object.keys(group).reduce((n, k) => n + awake(k), 0) === 5, "room used: 4 in view + 1 behind");
  const before = nextId; tick(5000); check(nextId === before, "standing still: nothing is rebuilt (" + (nextId - before) + ")");
  // two players looking different ways: both views count
  positions.p2 = [0, 5, 0]; facing.p2 = [0, 0, -1]; ctx.onPlayerJoin("p2"); tick(3000);
  check(awake("S") >= 2 && awake("N") >= 2 && awake("S") + awake("N") === 5 && sync(), "two views share the room " + awake("S") + "+" + awake("N"));
  delete positions.p2; ctx.onPlayerLeave("p2"); tick(3000);
  // sports tables take part: nobody near -> asleep when the room is short, back when looked at
  positions.p1 = [0, 5, -40]; look("S"); ctx.playerCommand("p1", "/billiards"); tick(200);
  const t = Object.values(ctx.SP_TABLES)[0]; check(t && t.meshes.length > 20, "billiards placed in a full room");
  positions.p1 = [0, 5, 45]; tick(4000); check(t.asleep && !t.meshes.length && sync(), "billiards behind the player asleep");
  look("N"); positions.p1 = [0, 5, 0]; tick(3000); check(sync(), "in sync"); positions.p1 = [0, 5, -34]; tick(3000); check(!t.asleep && t.meshes.length > 20 && sync(), "billiards back");
  // every mesh in use: a new table is still placed, and appears when there is room
  positions.p1 = [0, 5, 0]; const hold = []; for (const id in ctx.ACTIVE_MACHINES) if (!M(id).sleeping) { M(id).owner = "x"; hold.push(M(id)); }
  const pend = ctx.placeMachine("bj", 0, 5, 12, 0, -1).machine; check(pend && pend.sleeping && pend.pending && sync(), "full: placed asleep");
  tick(1000); check(pend.pending, "waits"); hold.forEach((m) => { m.owner = null; }); look("S"); tick(3000);
  check(!pend.sleeping && !pend.pending && pend.solid && pend.solid.length > 0, "built when there was room");
  ctx.playerCommand("p1", "/mesh_test"); check(ctx.MESH_TEST.length === 153, "/mesh_test " + ctx.MESH_TEST.length); tick(61000); check(!ctx.MESH_TEST.length, "test boxes go away");
  ctx.playerCommand("p1", "/remove_all"); ctx.spRemoveTable(t); tick(100); check(apiMeshes.size === 0, "all gone " + apiMeshes.size);
}
if (errors.length) { console.error("FAILED:\n" + errors.slice(0, 15).join("\n")); process.exit(1); }
console.log("[cull_test] OK");
