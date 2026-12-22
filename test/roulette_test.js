// test/roulette_test.js - numbers on the roulette pockets (optional layer), result panel, Japanese prompts.
//   node build.js && node test/roulette_test.js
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
const FakeDate = { now() { return clock; } };          // like the game: Date.now() works, "new Date" does not
const ctx = { api, console, Math, Date: FakeDate, CASINO_DEBUG: (e) => errors.push(e.stack || String(e)) };
vm.createContext(ctx); vm.runInContext(code, ctx);
const tick = (ms) => { for (let t = 0; t < ms; t += 50) { clock += 50; ctx.tick(50); } };
const check = (c, l) => { if (!c) errors.push("CHECK FAILED: " + l); };

ctx.onPlayerJoin("p1"); tick(100);
check(ctx.PDATA.p1.lang === "jp", "new players start in Japanese");
ctx.PDATA.p1.chips = 100000;
ctx.playerCommand("p1", "/place roulette"); tick(100);
const m = ctx.ACTIVE_MACHINES.roulette_1;
check(!!m, "roulette placed");
tick(3500);   // the numbers are built a moment after the table
check(m.numIds.length >= 100, "numbers are drawn on the pockets (" + m.numIds.length + " meshes)");
const first = ctx.ROU_ORDER;
check(Object.keys(m.meshes).length <= 75 + ctx.ROU_NUM_EST, "mesh count " + Object.keys(m.meshes).length + " within base est + numbers " + ctx.ROU_NUM_EST);

// the numbers sit on the pockets and the pockets stand still
const pos0 = m.pockets.map((id) => apiMeshes.get(id).pos.join(","));
const find = (pref) => { for (const k in ctx.MESH) { const x = ctx.MESH[k]; if (x.m.id === "roulette_1" && x.prompt && x.prompt.indexOf(pref) === 0) return x; } return null; };
tick(300); ctx.pressMesh("p1", find("BET RED").id);
tick(16000); tick(9000);
check(m.phase === "result" || m.phase === "open", "spin finished (" + m.phase + ")");
check(m.pockets.every((id, i) => apiMeshes.get(id).pos.join(",") === pos0[i]), "pockets did not move");
const n = first[m.winIndex];
check(m.lastNum === n, "last number stored " + m.lastNum + " vs " + n);
check(m.dispIds.length >= 3, "result panel shows the number (" + m.dispIds.length + " meshes)");
const bp = apiMeshes.get(m.ball).pos, pp = apiMeshes.get(m.pockets[m.winIndex]).pos;
check(Math.hypot(bp[0] - pp[0], bp[2] - pp[2]) < 0.02, "ball lies on the winning pocket");

// Japanese prompts, English key kept
const red = find("BET RED");
check(red && apiMeshes.get(red.id).o.interactionPrompt.indexOf("赤に賭ける") === 0, "BET RED shows Japanese: " + (red && apiMeshes.get(red.id).o.interactionPrompt));
const spin = find("SPIN NOW");
check(spin && /今すぐ回す/.test(apiMeshes.get(spin.id).o.interactionPrompt), "SPIN NOW shows Japanese");
check(ctx.promptJp("BET 100") === "ベット額を 100 にする (BET 100)", "BET n");
check(ctx.promptJp("COINS -> CHIPS  +500").indexOf("コインをチップに交換") === 0, "cashier");
check(ctx.promptJp("A of Spades  [ HOLD ]") === "スペードの A  [ キープ (HOLD) ]", "poker card " + ctx.promptJp("A of Spades  [ HOLD ]"));
check(ctx.promptJp("something else") === "something else", "unknown text unchanged");
ctx.CONFIG.PROMPT_JP = false; check(ctx.promptJp("SPIN") === "SPIN", "PROMPT_JP=false keeps English"); ctx.CONFIG.PROMPT_JP = true;

// numbers give way when meshes run short
let extra = 0; while (apiMeshes.size < 395 - 20) { api.attemptCreateMeshEntity("Box", {}); extra++; }
ctx.MESH_COUNT = apiMeshes.size;
const got = ctx.createBoxMesh(1, 1, 1, "#ffffff", "#ffffff", null);
for (let i = 0; i < 30; i++) ctx.createBoxMesh(1, 1, 1, "#ffffff", "#ffffff", null);
check(m.numIds.length === 0, "numbers removed when the mesh room is needed");
check(Object.keys(m.meshes).length > 60, "the table itself stays");

if (errors.length) { console.log("FAILED:\n" + errors.join("\n")); process.exit(1); }
console.log("[roulette_test] OK  (numbers " + ctx.ROU_NUM_EST + " meshes)");
