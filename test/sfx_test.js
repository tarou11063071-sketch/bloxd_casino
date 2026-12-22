// test/sfx_test.js - sound effects: slot lever / reel ticks / stops / coins / fanfare, roulette, distance, on/off.
//   node build.js && node test/sfx_test.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const code = fs.readFileSync(path.join(__dirname, "..", "dist_world_code.js"), "utf8");
let clock = 1000000, nextId = 1;
const errors = [], apiMeshes = new Map(), db = {}, WORLD = new Map();
const positions = { p1: [0, 5, 0], p2: [200, 5, 0] }, sounds = [];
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
const ctx = { api, console, Math, Date: FakeDate, CASINO_DEBUG: (e) => errors.push(e.stack || String(e)) };
vm.createContext(ctx); vm.runInContext(code, ctx);
const tick = (ms) => { for (let t = 0; t < ms; t += 50) { clock += 50; ctx.tick(50); } };
const check = (c, l) => { if (!c) errors.push("CHECK FAILED: " + l); };
const M = (id) => ctx.ACTIVE_MACHINES[id];
const meshesOf = (id) => Object.keys(M(id).meshes).length;

ctx.onPlayerJoin("p1"); ctx.onPlayerJoin("p2"); tick(100);
ctx.playerCommand("p1", "/place slot"); tick(100);
const m = ctx.ACTIVE_MACHINES.slot_1; ctx.PDATA.p1.chips = 100000;
const press = (prompt) => { tick(300); for (const k in ctx.MESH) { const x = ctx.MESH[k]; if (x.m.id === "slot_1" && x.prompt === prompt) { ctx.pressMesh("p1", x.id); return; } } throw new Error("no button " + prompt); };
sounds.length = 0;
press("SPIN"); tick(6000);
const mine = sounds.filter((s) => s.p === "p1");
check(sounds.every((s) => s.p === "p1"), "far player p2 hears nothing");
check(mine.filter((s) => s.n === "click" && s.r === 0.5).length >= 1, "lever sound");
check(mine.filter((s) => s.n === "click" && s.r > 1.1).length >= 8, "reel ticks while spinning: " + mine.filter((s) => s.r > 1.1).length);
check(mine.filter((s) => s.n === "click" && s.r > 0.69 && s.r < 1).length >= 3, "three reel stop sounds");
check(mine.every((s) => s.v > 0 && s.v <= 2), "volumes in range");
// result sounds: force win / loss
for (let i = 0; i < 40; i++) { sounds.length = 0; press("SPIN"); tick(6000); const won = m.lastWin > 0; const c = sounds.filter((s) => s.n === "coin").length, l = sounds.filter((s) => s.n === "hit").length;
  if (won) { check(c >= 3, "coin cascade on win " + c); check(sounds.some((s) => s.n === "levelup"), "fanfare on win"); }
  else check(l >= 1 && c === 0, "soft lose sound only (" + l + "/" + c + ")"); }
// distance falloff: nearer = louder
sounds.length = 0; positions.p2 = [3, 5, 0]; ctx.sfxAt(m.origin, "tick", 0.6, 1); positions.p2 = [12, 5, 0]; ctx.sfxAt(m.origin, "tick", 0.6, 1);
const vs = sounds.filter((s) => s.p === "p2").map((s) => s.v); check(vs.length === 2 && vs[0] > vs[1], "quieter with distance " + vs);
positions.p2 = [200, 5, 0];
// roulette
ctx.playerCommand("p1", "/remove_all"); positions.p1 = [0, 5, 0]; ctx.playerCommand("p1", "/place roulette"); tick(100);
sounds.length = 0;
for (const k in ctx.MESH) { const x = ctx.MESH[k]; if (x.m.type === "roulette" && x.prompt && x.prompt.indexOf("BET RED") === 0) { tick(300); ctx.pressMesh("p1", x.id); break; } }
tick(16000); tick(8000);
check(sounds.some((s) => s.n === "coin" && s.r === 1), "roulette bet sound");
check(sounds.filter((s) => s.n === "click" && s.r >= 1.5).length >= 3, "roulette countdown beeps");
check(sounds.filter((s) => s.n === "click" && s.r < 1.5 && s.r >= 1).length >= 8, "ball ticks");
check(sounds.some((s) => s.n === "hit" && s.r === 0.7), "ball drop");
// off
ctx.playerCommand("p1", "/casino_sound off"); sounds.length = 0; ctx.sfxAt(m.origin, "win", 1, 1); ctx.sfxTo("p1", "coin", 1, 1);
check(sounds.length === 0, "off is silent");
ctx.playerCommand("p1", "/casino_sound on"); ctx.playerCommand("p1", "/casino_sound set win bell"); ctx.sfxTo("p1", "win", 1, 1);
check(sounds.length === 1 && sounds[0].n === "bell", "name can be changed");
ctx.playerCommand("p1", "/casino_sound test pop 1.2"); check(sounds[sounds.length - 1].n === "pop", "test plays a name");
if (errors.length) { console.error("FAILED:\n" + errors.slice(0, 15).join("\n")); process.exit(1); }
console.log("[sfx_test] OK");
