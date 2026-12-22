// test/dealer_test.js - furniture blocks and dealer NPC (mesh / mob) against a mock api.
//   node build.js && node test/dealer_test.js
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
  getPosition(p) { return positions[p] ? positions[p].slice() : (String(p).startsWith("mob") ? [0, 5, 0] : null); },
  getPlayerFacingInfo() { return { camPos: [0, 6.6, 0], dir: [0, 0, 1] }; },
  playParticleEffect() {}, playSound() {},
  setOtherEntitySetting() {}, getHeldItem() { return null; }, giveItem() {}
};
const FakeDate = { now() { return clock; } };          // like the game: Date.now() works, "new Date" does not
const ctx = { api, console, Math, Date: FakeDate, CASINO_DEBUG: (e) => errors.push(e.stack || String(e)) };
vm.createContext(ctx);
vm.runInContext(code, ctx);
function check(cond, label) { if (!cond) errors.push("CHECK FAILED: " + label); else console.log("ok  " + label); }
function tick(ms) { for (let t = 0; t < ms; t += 50) { clock += 50; ctx.tick(50); } }
ctx.onPlayerJoin("p1"); tick(100); ctx.PDATA.p1.lang = "en";   // the checks below read English messages
const blocks = () => [...WORLD.values()];
positions.p1 = [0.5, 5, 0.5];
ctx.playerCommand("p1", "/place bj");
const bj = ctx.ACTIVE_MACHINES.bj_1;
check(!!bj, "blackjack placed");
check(blocks().filter((b) => b === "Red Carpet").length === 7 && blocks().filter((b) => /Wool/.test(b)).length === 21, "7 x 3 table body + carpet under the chairs (real blocks)");
check(ctx.DEALER_CONFIG.MODE === "mob" && ctx.DEALER_CONFIG.MOB_TYPE === "NPC", "default dealer = NPC mob");
chat.length = 0;
ctx.playerCommand("p1", "/place_dealer");
check(!bj.dealer && chat.some((l) => l.includes("Could not spawn")), "no mob api -> clear error, no mesh fallback");
ctx.playerCommand("p1", "/dealer_mode mesh");
const before = apiMeshes.size;
ctx.playerCommand("p1", "/place_dealer");
check(apiMeshes.size === before + 9 && bj.dealer && bj.dealer.meshes.length === 9, "mesh dealer = 9 meshes");
check(chat.some((l) => l.includes("Dealer placed at bj_1")), "dealer message");
ctx.playerCommand("p1", "/place_dealer");
check(chat.some((l) => l.includes("already has a dealer")), "no second dealer");
ctx.playerCommand("p1", "/remove_dealer");
check(apiMeshes.size === before && !bj.dealer, "remove_dealer deletes its meshes");
ctx.playerCommand("p1", "/place_dealer");
ctx.playerCommand("p1", "/remove bj_1");
check(apiMeshes.size === 0, "removing the table removes the dealer");
check(blocks().filter((b) => !/Barrier/.test(b)).length === 0, "removing the table removes stools / carpet / body blocks");

// slot: no dealer spot
positions.p1 = [20.5, 5, 0.5];
ctx.playerCommand("p1", "/place slot");
chat.length = 0;
ctx.playerCommand("p1", "/place_dealer");
check(chat.some((l) => l.includes("No table with a dealer spot")), "slot has no dealer");
ctx.playerCommand("p1", "/remove_all");

// block slot: real-block reels, 6 meshes, pays out
positions.p1 = [40.5, 5, 0.5];
ctx.playerCommand("p1", "/place bslot");
const bs = ctx.ACTIVE_MACHINES.bslot_1;
check(!!bs && bs.meshCount() === 6, "block slot placed with 6 meshes");
const reelNames = ["Red Wool", "Yellow Wool", "Orange Wool", "Black Wool", "Pink Wool", "Cyan Wool"];
check(blocks().filter((b) => reelNames.includes(b)).length === 9 && blocks().includes("Block of Gold"), "3x3 reel blocks + gold frame");
db["p1:casino_chips"] = 1000; ctx.PDATA.p1 && (ctx.PDATA.p1.chips = 1000);
const chips0 = ctx.getChips ? ctx.getChips("p1") : null;
ctx.bslotSpin(bs, "p1");
check(bs.roundActive, "block slot spinning");
tick(6000);
check(!bs.roundActive && bs.lastResult && bs.reels.every((r) => r.pos === r.result), "block slot stopped on the result");
const mid = bs.reels.map((r) => ctx.api.getBlock(r.cells[1][0], r.cells[1][1], r.cells[1][2]));
check(mid.every((b, i) => b === reelNames[bs.lastResult[i]]), "payline blocks show the result");
ctx.playerCommand("p1", "/dealer_mode mesh");
chat.length = 0;
ctx.playerCommand("p1", "/place_dealer");
check(!!bs.dealer, "block slot can have an attendant");
ctx.playerCommand("p1", "/remove_all");
check(blocks().filter((b) => !/Barrier/.test(b)).length === 0 && apiMeshes.size === 0, "block slot removed cleanly");

// every type + /dealer_all
["cashier", "roulette", "bj", "highlow", "poker"].forEach((t, i) => { positions.p1 = [i * 8 + 0.5, 5, 0.5]; ctx.playerCommand("p1", "/place " + t); });
chat.length = 0;
ctx.playerCommand("p1", "/dealer_all");
const withDealer = Object.values(ctx.ACTIVE_MACHINES).filter((m) => m.dealer).length;
console.log("    " + chat.join(" | ") + "  meshes " + apiMeshes.size + " reserved " + ctx.reservedMeshes());
check(withDealer >= 4, "dealer_all placed " + withDealer + " dealers within the mesh limit");
check(apiMeshes.size <= 400, "meshes <= 400");
ctx.playerCommand("p1", "/remove_all");
check(apiMeshes.size === 0, "remove_all clean");

// mob mode
let spawned = [], despawned = [];
api.attemptSpawnMob = (type, x, y, z) => { spawned.push(type); return "mob" + spawned.length; };
api.setMobSetting = () => {};
api.despawnMob = (id) => despawned.push(id);
const moved = [];
const rawPos = api.setPosition;
api.setPosition = (id, x, y, z) => { if (String(id).startsWith("mob")) moved.push(id); else rawPos(id, x, y, z); };
ctx.playerCommand("p1", "/dealer_mode mob Villager");
check(ctx.DEALER_CONFIG.MODE === "mob" && ctx.DEALER_CONFIG.MOB_TYPE === "Villager", "dealer_mode mob <type> (case kept)");
positions.p1 = [0.5, 5, 0.5];
ctx.playerCommand("p1", "/place roulette");
const m0 = apiMeshes.size;
ctx.playerCommand("p1", "/place_dealer");
check(spawned[0] === "Villager" && apiMeshes.size === m0, "mob dealer uses no meshes");
tick(2000);
check(moved.length >= 1, "mob dealer is held on its spot");
ctx.playerCommand("p1", "/remove_all");
check(despawned.length === 1, "mob dealer despawned with the table");
chat.length = 0;
ctx.playerCommand("p1", "/dealer_test Villager");
check(chat.some((l) => l.includes("-> mob")), "dealer_test spawns a test mob");
// default NPC mob dealer
ctx.playerCommand("p1", "/dealer_mode mob NPC");
positions.p1 = [0.5, 5, 0.5];
ctx.playerCommand("p1", "/place bj");
ctx.playerCommand("p1", "/place_dealer");
check(spawned[spawned.length - 1] === "NPC", "NPC dealer spawned");
check(chat.some((l) => l.includes("-> mob")), "dealer_test spawns a test mob");

if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log("[dealer_test] OK");
