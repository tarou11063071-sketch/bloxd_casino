// test/build_test.js - /build_casino, /setup_casino_tables, /clear_casino against a mock api.
//   node build.js && node test/build_test.js
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const code = fs.readFileSync(path.join(__dirname, "..", "dist_world_code.js"), "utf8");
let clock = 1000000;
const errors = [];
const apiMeshes = new Map();
let nextId = 1;
const db = {};
const chat = [];
const players = ["p1", "p2"];
const positions = { p1: [0, 5, 0], p2: [2, 5, 0] };

const WORLD = new Map();
const api = {
  getBlock: (x, y, z) => WORLD.get(x + ',' + y + ',' + z) || (y < 0 ? 'Grass' : 'Air'),
  setBlock: (x, y, z, n) => { if (n === 'Air') WORLD.delete(x + ',' + y + ',' + z); else WORLD.set(x + ',' + y + ',' + z, n); },
  attemptCreateMeshEntity(kind, opts, x) {
    if (kind !== "Box" || typeof opts.width !== "number" || x !== "") throw new Error("bad create args");
    if (apiMeshes.size >= 400) return null;
    const id = "m" + nextId++; apiMeshes.set(id, { opts, pos: null }); return id;
  },
  setPosition(id, x, y, z) {
    if (!apiMeshes.has(id)) throw new Error("setPosition on missing mesh " + id);
    if (![x, y, z].every(Number.isFinite)) throw new Error("NaN position");
    apiMeshes.get(id).pos = [x, y, z];
  },
  deleteMeshEntity(id) { if (!apiMeshes.delete(id)) throw new Error("delete missing mesh " + id); },
  setTargetedPlayerSettingForEveryone() {},
  getPlayerDbValue(p, k) { return db[p + ":" + k] === undefined ? null : db[p + ":" + k]; },
  setPlayerDbValue(p, k, v) { db[p + ":" + k] = v; },
  sendMessage(p, t) { chat.push(p + ": " + t); },
  broadcastMessage(t) { chat.push("ALL: " + t); },
  getEntityName(p) { return "Name_" + p; },
  getPlayerIds() { return players.slice(); },
  setClientOption() {},
  getPosition(p) { return positions[p].slice(); },
  getPlayerFacingInfo() { return { camPos: [0, 6.6, 0], dir: [0, 0, 1] }; },
  playParticleEffect() {}, playSound() {},
  setOtherEntitySetting() {}, getHeldItem() { return null; }, giveItem() {}
};
const FakeDate = { now() { return clock; } };          // like the game: Date.now() works, "new Date" does not
const ctx = { api, console, Math, Date: FakeDate, CASINO_DEBUG: (e) => errors.push(e.stack || String(e)) };
vm.createContext(ctx);
vm.runInContext(code, ctx);
function check(cond, label) { if (!cond) errors.push("CHECK FAILED: " + label); else console.log("ok  " + label); }

// count setBlock calls per tick
let writes = 0, maxWrites = 0;
const rawSet = api.setBlock;
api.setBlock = (x, y, z, n) => { writes++; rawSet(x, y, z, n); };
api.isBlockInLoadedChunk = () => true;
function runTicks(n) {
  let used = 0;
  for (let i = 0; i < n; i++) {
    writes = 0; clock += 50; ctx.tick(50); maxWrites = Math.max(maxWrites, writes); used++;
    if (!ctx.BUILD_QUEUE.length) break;
  }
  return used;
}
ctx.onPlayerJoin("p1");
// some terrain inside the box that must be cleared
api.setBlock(5, 22, 5, "Dirt"); api.setBlock(5, 17, 5, "Dirt");
chat.length = 0;
ctx.playerCommand("p1", "build_casino");
check(ctx.BUILD_QUEUE.length === 1, "build job queued");
const total = ctx.BUILD_QUEUE[0].total;
const ticks = runTicks(1000);
console.log("    blocks " + total + "  ticks " + ticks + "  (~" + (ticks * 0.05).toFixed(1) + " s)  max setBlock per tick " + maxWrites);
check(maxWrites <= 400, "at most 400 blocks per tick");
check(!ctx.BUILD_QUEUE.length && ctx.CASINO_BUILT, "build finished");
const prog = chat.filter((l) => l.startsWith("p1:") && /\[ (BUILD|建築) \] (25|50|75|100)%/.test(l)).map((l) => l.match(/(\d+)%/)[1]);
check(prog.join(",") === "25,50,75,100", "progress 25/50/75/100 sent (" + prog.join(",") + ")");
const B = (lx, ly, lz) => api.getBlock(lx, 20 + ly, lz);
check(B(5, 2, 5) === "Air" && B(5, -3, 5) === "Air", "terrain inside cleared (1F and B1)");
check(B(0, 1, 10) === "Block of Gold" && B(0, 8, 10) === "Dim Lamp On", "outer wall gold trim + neon line");
check(B(22, 2, 0) === "Air" && B(19, 3, 0) === "Glass", "glass arch entrance open in the middle");
check(B(22, 1, -3) === "Red Carpet", "red carpet in front");
check(B(22, 13, 14) === "Block of Iron" && B(22, 6, 14) === "Dim Lamp On" && B(27, 11, 14) === "Dim Lamp On", "chandelier");
check(B(10, 9, 36) === "Red Carpet", "2F lounge room");
check(B(22, -8, 20) === "Dim Lamp On" && B(12, -8, 20) === "Red Concrete", "B1 VIP floor (medallion, table zone)");
check(B(22, -2, 39) === "Red Carpet" && B(22, 0, 36) === "Air" && B(22, -7, 32) === "Red Carpet", "stairs down to B1 VIP");
check(B(8, -5, 10) === "Block of Gold" && B(20, -7, 4) === "Maple Wood Planks", "B1 gold pillar + VIP bar");
check(B(19, 1, 37) === "Glass" && B(25, 1, 37) === "Glass", "glass rail around the stair hole on 1F");
check(B(5, -3, 5) === "Air" && B(0, -3, 10) !== "Air", "B1 room dug out, walls keep the terrain out");
check(B(15, 9, 30) === "Red Carpet" && B(15, 2, 23) === "Red Carpet", "stairs from 1F to 2F");
check(B(20, 9, 31) === "Glass", "glass railing on 2F");
check(B(11, 1, 3) === "Block of Gold" && B(11, 2, 3) === "Glass", "cashier counter");
const used = new Set(); for (const v of WORLD.values()) used.add(v);
console.log("    block names: " + [...used].sort().join(", "));
const allowed = new Set(Object.values(ctx.BUILD_CONFIG.B).concat(["Barrier"]));
check([...used].every((n) => allowed.has(n) || n === "Dirt" || /Wool/.test(n)), "only listed block names used");

chat.length = 0;
ctx.playerCommand("p1", "setup_casino_tables");
console.log("    " + chat.join("\n    "));
console.log("    reserved meshes " + ctx.reservedMeshes() + " / " + ctx.CONFIG.MESH_HARD_LIMIT + "  per type " + Object.values(ctx.ACTIVE_MACHINES).map((m) => m.type + ":" + m.est + "/" + m.meshCount()).join(" "));
const types = Object.values(ctx.ACTIVE_MACHINES).map((m) => m.type);
check(["cashier", "roulette", "bj", "poker", "highlow", "slot"].every((t) => types.includes(t)), "cashier + 5 games placed");
check(apiMeshes.size <= 400, "meshes " + apiMeshes.size + " <= 400");
ctx.playerCommand("p1", "setup_casino_tables");
check(Object.keys(ctx.ACTIVE_MACHINES).length === types.length, "running setup again does not duplicate tables");

chat.length = 0;
ctx.playerCommand("p1", "clear_casino");
check(Object.keys(ctx.ACTIVE_MACHINES).length === 0 && apiMeshes.size === 0, "clear removes the tables and their meshes");
runTicks(1000);
let left = 0;
for (const [k, v] of WORLD) { const [x, y, z] = k.split(",").map(Number); if (y >= 12 && v !== "Dirt") left++; }
check(left === 0 && !ctx.CASINO_BUILT, "clear removes every placed block (" + left + " left)");
check(errors.length === 0 || errors.every((e) => !/Error/.test(e)), "no runtime errors");

// ---- standalone building code (building/dist_world_code.js) ----
{
  WORLD.clear(); chat.length = 0;
  const code2 = fs.readFileSync(path.join(__dirname, "..", "building", "dist_world_code.js"), "utf8");
  const ctx2 = { api, console, Math, Date: FakeDate, CASINO_DEBUG: (e) => errors.push("standalone: " + (e.stack || String(e))) };
  vm.createContext(ctx2); vm.runInContext(code2, ctx2);
  check(typeof ctx2.placeMachine === "undefined" && typeof ctx2.attemptCreateMeshEntity === "undefined", "standalone has no casino / mesh code");
  ctx2.onPlayerJoin("p1");
  ctx2.playerCommand("p1", "lang jp");
  ctx2.playerCommand("p1", "build_casino");
  let n = 0; while (ctx2.BUILD_QUEUE.length && n < 1000) { clock += 50; ctx2.tick(50); n++; }
  check(ctx2.CASINO_BUILT && WORLD.size > 10000, "standalone build finished (" + WORLD.size + " blocks, " + n + " ticks)");
  check(chat.some((l) => l.includes("[ 建築 ] 100%")) && chat.some((l) => l.includes("完成")), "standalone messages in JP");
  check(!chat.some((l) => l.includes("setup_casino_tables")), "standalone does not mention table setup");
  ctx2.playerCommand("p1", "clear_casino");
  n = 0; while (ctx2.BUILD_QUEUE.length && n < 1000) { clock += 50; ctx2.tick(50); n++; }
  check(WORLD.size === 0, "standalone clear leaves nothing");
}
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log("[build_test] OK");
