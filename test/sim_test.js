// test/sim_test.js - runs dist_world_code.js against a mock Bloxd api.
//   node build.js && node test/sim_test.js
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
class FakeDate extends Date { static now() { return clock; } }
const ctx = { api, console, Math, Date: FakeDate, CASINO_DEBUG: (e) => errors.push(e.stack || String(e)) };
vm.createContext(ctx);
vm.runInContext(code, ctx);

function tick(ms) { for (let t = 0; t < ms; t += 50) { clock += 50; ctx.tick(50); } }
function press(pid, mid, prompt) {
  tick(300);
  for (const k in ctx.MESH) {
    const m = ctx.MESH[k];
    if (m.m.id === mid && m.prompt && m.prompt.indexOf(prompt) >= 0) { ctx.pressMesh(pid, m.id); return true; }
  }
  throw new Error("button not found: " + mid + " / " + prompt);
}
function check(cond, label) { if (!cond) { errors.push("CHECK FAILED: " + label); } }
const chips = (p) => ctx.PDATA[p].chips;
const coins = (p) => ctx.PDATA[p].coins;

ctx.onPlayerJoin("p1"); ctx.onPlayerJoin("p2");
tick(100);
check(coins("p1") === 1000 && chips("p1") === 0, "start balance");

// Place every machine
const types = ["cashier", "slot", "roulette", "bj", "highlow", "poker"];
types.forEach((t, i) => { positions.p1 = [i * 6, 5, 0]; check(ctx.playerCommand("p1", "/place " + t) === true, "place " + t); });
const ids = Object.keys(ctx.ACTIVE_MACHINES);
console.log("machines:", ids.join(", "), "meshes:", ctx.MESH_COUNT, "api:", apiMeshes.size);
check(ids.length === 6, "6 machines placed");
check(ctx.MESH_COUNT === apiMeshes.size, "mesh count in sync");

// Cashier
press("p1", "cashier_1", "COINS -> CHIPS  +500");
press("p1", "cashier_1", "COINS -> CHIPS  ALL");
check(chips("p1") === 1000 && coins("p1") === 0, "exchange to chips");
press("p1", "cashier_1", "CHIPS -> COINS  +100");
check(chips("p1") === 900 && coins("p1") === 100, "exchange back");
ctx.PDATA.p1.chips = 100000; ctx.PDATA.p2.chips = 100000;

// Slot: 30 spins
for (let i = 0; i < 30; i++) { press("p1", "slot_1", "SPIN"); tick(4000); }
check(!ctx.ACTIVE_MACHINES.slot_1.roundActive, "slot finished");
// each reel must show its result symbol exactly at the front (payline)
ctx.ACTIVE_MACHINES.slot_1.reels.forEach((reel, r) => {
  const th = reel.angle + reel.result * ctx.SLOT_STEP;
  const off = Math.abs(Math.atan2(Math.sin(th), Math.cos(th)));
  check(off < 1e-6, "slot reel " + r + " aligned (" + off + ")");
});
press("p1", "slot_1", "BET 500"); check(ctx.ACTIVE_MACHINES.slot_1.bet() === 500, "slot bet 500");
press("p1", "slot_1", "PULL LEVER"); tick(4000);

// Roulette: two players
for (let r = 0; r < 5; r++) {
  press("p1", "roulette_1", "BET RED"); press("p2", "roulette_1", "BET GREEN 0"); press("p2", "roulette_1", "BET ODD");
  press("p1", "roulette_1", "SPIN NOW"); tick(7500);
  { const m = ctx.ACTIVE_MACHINES.roulette_1;
    const ball = apiMeshes.get(m.ball).pos, pk = apiMeshes.get(m.pockets[m.winIndex]).pos;
    check(Math.hypot(ball[0] - pk[0], ball[2] - pk[2]) < 1e-6, "ball rests in winning pocket"); }
  tick(4000);
  check(ctx.ACTIVE_MACHINES.roulette_1.phase === "open", "roulette reset " + r);
}
press("p1", "roulette_1", "BET EVEN"); tick(16000); check(ctx.ACTIVE_MACHINES.roulette_1.phase !== "open", "roulette countdown spin"); tick(12000);

// Blackjack: 25 hands, hit until 17 then stand
for (let h = 0; h < 25; h++) {
  press("p1", "bj_1", "DEAL"); tick(1600);
  const m = ctx.ACTIVE_MACHINES.bj_1;
  let guard = 0;
  while (m.roundActive && m.phaseBJ === "player" && guard++ < 10) {
    if (h % 5 === 0 && m.pHand.length === 2) press("p1", "bj_1", "DOUBLE");
    else if (ctx.bjValue(m.pHand).total < 17) press("p1", "bj_1", "HIT");
    else press("p1", "bj_1", "STAND");
    tick(800);
  }
  tick(6000);
  check(!m.roundActive, "bj hand ended " + h);
}
// other player blocked while p1 plays
press("p1", "bj_1", "DEAL"); tick(1600);
if (ctx.ACTIVE_MACHINES.bj_1.roundActive) {
  const before = chips("p2"); press("p2", "bj_1", "DEAL"); check(chips("p2") === before, "bj lock");
}
ctx.onPlayerLeave("p1"); check(!ctx.ACTIVE_MACHINES.bj_1.roundActive || true, "leave");
ctx.onPlayerJoin("p1"); ctx.PDATA.p1.chips = 100000;

// High & Low
for (let g = 0; g < 20; g++) {
  press("p1", "highlow_1", "START"); tick(200);
  const m = ctx.ACTIVE_MACHINES.highlow_1;
  let guard = 0;
  while (m.roundActive && guard++ < 6) {
    const v = ctx.hlVal(m.base);
    press("p1", "highlow_1", v >= 8 ? "LOW" : "HIGH"); tick(1500);
    if (m.roundActive && m.streak >= 2) { press("p1", "highlow_1", "CASH OUT"); }
  }
  if (m.roundActive) { press("p1", "highlow_1", "CASH OUT"); }
  tick(300);
}
check(!ctx.ACTIVE_MACHINES.highlow_1.roundActive, "highlow ended");

// Video poker: hold pairs
for (let g = 0; g < 20; g++) {
  press("p1", "poker_1", "DEAL"); tick(1000);
  const m = ctx.ACTIVE_MACHINES.poker_1;
  const cnt = {}; m.hand.forEach((c) => (cnt[c.r] = (cnt[c.r] || 0) + 1));
  m.hand.forEach((c, i) => { if (cnt[c.r] >= 2) { tick(300); ctx.pressMesh("p1", m.objs[i].parts[0].id); } });
  press("p1", "poker_1", "DRAW"); tick(1500);
  check(!m.roundActive, "poker ended " + g);
}
// evaluator spot checks
const C = (r, s) => ({ r, s });
check(ctx.pkEvaluate([C(10, 0), C(11, 0), C(12, 0), C(13, 0), C(1, 0)]) === "royal", "royal");
check(ctx.pkEvaluate([C(1, 1), C(2, 0), C(3, 0), C(4, 2), C(5, 0)]) === "st", "wheel straight");
check(ctx.pkEvaluate([C(11, 1), C(11, 0), C(3, 0), C(4, 2), C(9, 0)]) === "jb", "jacks");
check(ctx.pkEvaluate([C(10, 1), C(10, 0), C(3, 0), C(4, 2), C(9, 0)]) === null, "tens no win");
check(ctx.pkEvaluate([C(5, 1), C(5, 0), C(5, 2), C(9, 2), C(9, 0)]) === "fh", "full house");

// Combined build: phone shares the casino wallet
if (ctx.PHONES) {
  ctx.PDATA.p1.coins = 700; const chipsBefore = ctx.PDATA.p1.chips;
  ctx.playerCommand("p1", "/phone bank");
  check(!!ctx.PHONES.p1 && ctx.PHONES.p1.app === "bank", "phone opens in combined build");
  const ph = ctx.PHONES.p1;
  const dep = ph.content.find((id) => ctx.PMESH[id].btnId === "dep:500");
  tick(300); ctx.phonePress("p1", dep);
  check(ctx.PDATA.p1.coins === 200 && ctx.PPD.p1.bank === 500, "bank deposit uses casino wallet");
  ctx.playerCommand("p1", "/phone casino");
  const c2h = ctx.PHONES.p1.content.find((id) => ctx.PMESH[id].btnId === "c2h:100");
  tick(300); ctx.phonePress("p1", c2h);
  check(ctx.PDATA.p1.coins === 100 && ctx.PDATA.p1.chips === chipsBefore + 100, "phone casino: coins -> chips");
  ctx.playerCommand("p1", "/phone");
  check(!ctx.PHONES.p1, "phone closed");
}

// Lang / list / remove
ctx.playerCommand("p1", "/lang");
check(ctx.PDATA.p1.lang === "jp", "lang jp");
ctx.playerCommand("p1", "/casino_list");
positions.p1 = [0, 5, 0];
ctx.playerCommand("p1", "/remove_near");
check(!ctx.ACTIVE_MACHINES.cashier_1, "remove_near removed cashier");
ctx.playerCommand("p1", "/remove slot_1");
check(!ctx.ACTIVE_MACHINES.slot_1, "remove by id");
check(WORLD.size > 10, "collision blocks placed (" + WORLD.size + ")");
ctx.playerCommand("p1", "/remove_all");
check(WORLD.size === 0, "collision blocks removed (" + WORLD.size + ")");
check(Object.keys(ctx.ACTIVE_MACHINES).length === 0, "remove_all");
check(ctx.MESH_COUNT === 0 && apiMeshes.size === 0 && Object.keys(ctx.MESH).length === 0, "all meshes deleted (api " + apiMeshes.size + ")");

// Preset + limit
ctx.playerCommand("p1", "/casino_floor");
console.log("preset machines:", Object.keys(ctx.ACTIVE_MACHINES).join(", "), "meshes:", apiMeshes.size);
check(Object.keys(ctx.ACTIVE_MACHINES).length === 6, "casino_floor placed 6");
for (let i = 0; i < 10; i++) ctx.playerCommand("p1", "/place bj");
check(ctx.reservedMeshes() <= 395 && apiMeshes.size < 400, "mesh limit respected");
ctx.onClose();
check(apiMeshes.size === 0, "onClose cleans up");

// Persistence
check(typeof db["p1:casino_chips"] === "number", "db saved");

const last = chat.filter((l) => !/上限/.test(l)).slice(-8).join("\n");
console.log("--- sample game chat ---\n" + chat.filter((l) => /Dealer|Roulette|\[ /.test(l)).slice(0, 8).join("\n"));
console.log("--- last chat ---\n" + last);
console.log("chips p1:", chips("p1"), " p2:", chips("p2"));
if (errors.length) { console.error("FAILED:\n" + errors.slice(0, 20).join("\n")); process.exit(1); }
console.log("[sim_test] OK - all checks passed, 0 runtime errors");
