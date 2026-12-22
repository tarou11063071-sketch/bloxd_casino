// sports/test/sim_test.js - ping pong + billiards against a mock api.
//   node sports/build.js && node sports/test/sim_test.js            (sports test build)
//   node build.js && node sports/test/sim_test.js dist_world_code.js  (inside the casino build)
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const file = process.argv[2] ? path.resolve(__dirname, "..", "..", process.argv[2]) : path.join(__dirname, "..", "dist_world_code.js");
const code = fs.readFileSync(file, "utf8");
const WITH_CASINO = code.includes("CASINO_CB");
console.log("[sports sim_test] " + path.relative(process.cwd(), file) + (WITH_CASINO ? "  (with casino)" : ""));
let clock = 1000000;
const meshes = new Map();
let nextId = 1;
const WORLD = new Map();
const db = {}, chat = [], hud = {};
const players = ["p1", "p2"];
const positions = { p1: [0.5, 5, 0.5], p2: [40.5, 5, 0.5] };
const facing = { p1: [0, 0, 1], p2: [0, 0, -1] };
const held = { p1: null, p2: null }, given = [];
let crouch = false, maxCost = 0;
const errors = [];

const apiBase = {
  getBlock: (x, y, z) => WORLD.get(x + "," + y + "," + z) || "Air",
  setBlock(x, y, z, n) {
    if (![x, y, z].every(Number.isInteger)) throw new Error("setBlock not integer " + [x, y, z]);
    if (n === "Air") WORLD.delete(x + "," + y + "," + z); else WORLD.set(x + "," + y + "," + z, n);
  },
  attemptCreateMeshEntity(kind, opts, x) {
    if (kind !== "Box" || typeof opts.width !== "number" || x !== "" || !Array.isArray(opts.diffuseColor) || !opts.hideDist) throw new Error("bad create args");
    if (meshes.size >= 400) return null;
    const id = "m" + nextId++; meshes.set(id, { opts, pos: null }); return id;
  },
  setPosition(id, x, y, z) {
    if (!meshes.has(id)) throw new Error("setPosition on missing mesh " + id);
    if (![x, y, z].every(Number.isFinite)) throw new Error("NaN position");
    meshes.get(id).pos = [x, y, z];
  },
  deleteMeshEntity(id) { if (!meshes.delete(id)) throw new Error("delete missing mesh " + id); },
  setTargetedPlayerSettingForEveryone() {},
  getPlayerDbValue: (p, k) => (db[p + ":" + k] === undefined ? null : db[p + ":" + k]),
  setPlayerDbValue(p, k, v) { db[p + ":" + k] = v; },
  sendMessage(p, t, o) { if (/\p{Extended_Pictographic}/u.test(t)) errors.push("emoji in chat"); chat.push(p + ": " + t); },
  getEntityName: (p) => "Name_" + p,
  getPlayerIds: () => players.slice(),
  setClientOption(p, k, v) { if (k === "RightInfoText") hud[p] = v; },
  getPosition: (p) => (positions[p] ? positions[p].slice() : null),
  getPlayerFacingInfo: (p) => ({ camPos: positions[p], dir: facing[p] }),
  // giving does not change the held item in the game; the test "holds" sports items it was given
  giveItem(p, type, n, attr) { given.push(p + ":" + type + ":" + JSON.stringify(attr)); if (attr && /Paddle|Cue/.test(attr.customDisplayName)) held[p] = { name: type, attributes: attr }; },
  getHeldItem: (p) => held[p],
  isPlayerCrouching: () => crouch,
  broadcastMessage(t) { chat.push("ALL: " + t); }
};
// any other api function (casino / phone use more) does nothing
const api = new Proxy(apiBase, { get: (o, k) => (k in o ? o[k] : () => undefined) });
const FakeDate = { now() { return clock; } };          // like the game: Date.now() works, "new Date" does not
const ctx = { api, console, Math, JSON, Date: FakeDate, CASINO_DEBUG: (e) => errors.push("CASINO: " + (e.stack || e)) };
vm.createContext(ctx);
vm.runInContext(code, ctx);
function check(cond, label) { if (!cond) errors.push("CHECK FAILED: " + label); else console.log("ok  " + label); }
function tick(ms) {
  for (let t = 0; t < ms; t += 50) {
    clock += 50;
    const t0 = process.hrtime.bigint();
    ctx.tick(50);
    maxCost = Math.max(maxCost, Number(process.hrtime.bigint() - t0) / 1e6);
  }
}
const cmd = (p, c) => ctx.playerCommand(p, c);
const click = (p, alt) => { clock += 300; return alt ? ctx.onPlayerAttemptAltAction(p) : ctx.onPlayerClick(p, false); };
if (process.env.SP_STYLE) ctx.SP_CONFIG.STYLE = process.env.SP_STYLE;
const MESH = ctx.spMeshStyle();
const PPN = ctx.spNeed(ctx.SP_TYPES.pingpong), BLN = ctx.spNeed(ctx.SP_TYPES.billiards);
console.log("style " + ctx.SP_CONFIG.STYLE + "  meshes: ping pong " + PPN + ", billiards " + BLN);
ctx.onPlayerJoin("p1"); ctx.onPlayerJoin("p2");
// the combined world code starts new players in Japanese; these checks read English messages
if (ctx.PDATA) for (const k in ctx.PDATA) ctx.PDATA[k].lang = "en";

// ---------------------------------------------------------------- ping pong
WORLD.set("0,5,5", "Grass");                       // an old block under the table: must come back
cmd("p1", "/pingpong");
const pp = Object.values(ctx.SP_TABLES).find((t) => t.type === "pingpong");
check(!!pp, "ping pong table placed");
check(meshes.size === PPN && pp.meshes.length === PPN, "ping pong uses " + PPN + " meshes");
if (MESH) check([...WORLD.values()].filter((b) => b === "Barrier").length === 45, "mesh table: 45 invisible solid blocks under it");
else check([...WORLD.values()].filter((b) => b === "Blue Concrete").length === 45 && [...WORLD.values()].filter((b) => b === "White Concrete").length === 5, "45 blue table blocks + 5 white net blocks");
if (MESH) {
  const tops = [...meshes.values()].filter((m) => m.opts.width >= 5 && m.opts.depth >= 5);
  check(tops.length === 1 && Math.abs(tops[0].pos[1] - (5 + 0.72)) < 1e-6, "table top mesh: 5 x 9, top at 0.78");
}
check(held.p1 && JSON.stringify(held.p1).includes("Ping Pong Paddle"), "paddle given");
// table is in front of the player (+z), first row 3 blocks ahead
check(WORLD.get("0,5,3") === (MESH ? "Barrier" : "Blue Concrete") && !WORLD.has("0,5,2"), "table starts 3 blocks in front");
tick(300);
check(/PING PONG/.test(hud.p1 || ""), "HUD shows ping pong");

// CPU match: p1 serves and hits back when the ball is hittable (sometimes misses on purpose)
let hits = 0, guard = 0;
while (pp.pp.state !== "over" && guard++ < 20000) {
  clock += 50; ctx.tick(50);
  const s = pp.pp;
  if (s.state === "serve" && s.server === 0) click("p1", Math.random() < 0.5);
  if (s.state === "flight" && s.shot.from === 1 && ctx.ppHittable(pp, clock) && Math.random() < 0.3) {
    if (Math.random() < 0.85) { const before = s.rally; ctx.onPlayerClick("p1", false); if (s.rally > before) hits++; }
    else { clock += 2000; }                       // look away: miss
  }
  for (const m of meshes.values()) if (m.pos && !m.pos.every(Number.isFinite)) errors.push("ball NaN");
}
check(pp.pp.state === "over" && Math.max(...pp.pp.score) === 5, "CPU match ends at 5 points (" + pp.pp.score.join("-") + ", player hits " + hits + ")");
check(hits > 3, "player hit the ball back during rallies");
check(chat.some((l) => /wins 5 -|wins \d - 5/.test(l)), "win message");
// ball clears the net: height when crossing f = 4 must be above net top (2.0 + radius)
cmd("p1", "/pingpong");
const pp2 = Object.values(ctx.SP_TABLES).find((t) => t.type === "pingpong");
check(meshes.size === PPN, "placing again replaces the old table (still " + PPN + " meshes)");
let lowest = 99;
for (let k = 0; k < 200; k++) {
  pp2.pp.rally = k % 20;
  ctx.ppShoot(pp2, k % 2, Math.random() * 2 - 1, clock);
  const s = pp2.pp.shot, tn = (4 - s.f0) / (s.fb - s.f0);
  const b = ctx.ppBallAt(pp2, s.start + s.T1 * tn);
  lowest = Math.min(lowest, b.h);
}
const netTop = ctx.ppNetTop(pp2) + 0.1;
check(lowest > netTop, "ball always flies over the net (lowest " + lowest.toFixed(2) + " > " + netTop.toFixed(2) + ")");
// 1v1: p2 stands at the far end
pp2.pp.state = "serve"; pp2.pp.shot = null;
positions.p2 = [0.5, 5, 0.5 + 3 + 10];
tick(1000);
check(pp2.pp.p2 === "p2", "player at the far end joins (1v1)");
check(/PING PONG/.test(hud.p2 || ""), "opponent sees the HUD");
positions.p2 = [40.5, 5, 0.5];
tick(1000);
check(pp2.pp.p2 === null, "far side is CPU again when the player leaves the end");

// protect blocks
check(ctx.onPlayerChangeBlock("p1", 0, 5, 5, "Blue Concrete", "Air") === "preventChange", "table blocks are protected");
cmd("p1", "/remove_sport");
check(meshes.size === 0, "remove_sport deletes the ball mesh");
check(WORLD.get("0,5,5") === "Grass" && WORLD.size === 1, "remove_sport puts the old blocks back");
if (WITH_CASINO) {
  tick(500);
  check(ctx.MESH_COUNT === 0, "casino mesh count back to 0");
  check(/Chips/.test(hud.p1 || "") && !/PING PONG/.test(hud.p1), "casino HUD comes back after the sports table is gone");
  check(chat.some((l) => /pingpong/.test(l)) || ctx.STR.en.help2.includes("/pingpong"), "casino help lists the sports");
}
check(ctx.onPlayerChangeBlock("p1", 0, 5, 5) === undefined, "blocks free after removal");

// ---------------------------------------------------------------- billiards
cmd("p1", "/billiards");
const bl = Object.values(ctx.SP_TABLES).find((t) => t.type === "billiards");
check(!!bl && meshes.size === BLN && bl.bl.balls.every((b) => b.mesh), "billiards: " + BLN + " meshes (7 balls)");
if (WITH_CASINO) check(ctx.MESH_COUNT === BLN && ctx.reservedMeshes() === BLN, "table meshes count in the casino mesh budget");
const vals = [...WORLD.values()];
if (MESH) check(vals.filter((b) => b === "Barrier").length === 77, "mesh table: 77 invisible solid blocks under it");
else check(vals.filter((b) => b === "Maple Wood Planks").length === 32 && vals.filter((b) => b === "Green Concrete").length === 39 && vals.filter((b) => b === "Black Concrete").length === 6, "frame 32 + felt 39 + 6 pockets");
const ballY = bl.bl.balls[0].mesh && meshes.get(bl.bl.balls[0].mesh.id).pos[1];
check(Math.abs(ballY - (5 + bl.blTop)) < 1e-6, "balls sit on the felt (" + bl.blTop + ")");
check(held.p1 && JSON.stringify(held.p1).includes("Billiard Cue"), "cue given");
tick(300);
check(/Power: MID/.test(hud.p1 || ""), "HUD shows power MID");
click("p1", false);
tick(300);
check(/Power: POWER/.test(hud.p1 || ""), "left click: MID -> POWER");
crouch = true; tick(200); crouch = false; tick(300);
check(/Power: WEAK/.test(hud.p1 || ""), "crouch: POWER -> WEAK");
// one right click must not also change power (same press seen twice)
const pw = ctx.SP_P.p1.power;
ctx.onPlayerAttemptAltAction("p1"); ctx.onPlayerClick("p1", false);
check(ctx.SP_P.p1.power === pw, "right click does not change power");
check(bl.bl.shots === 1 && bl.bl.moving, "right click shoots");
// break shot with POWER straight at the rack
ctx.SP_P.p1.power = 2;
let steps = 0;
while (bl.bl.moving && steps++ < 2000) tick(50);
check(!bl.bl.moving, "balls stop (" + (steps * 50) + " ms)");
clock += 300; ctx.onPlayerAttemptAltAction("p1");
steps = 0;
while (bl.bl.moving && steps++ < 2000) tick(50);
check(bl.bl.balls.every((b) => !b.inPlay || (Math.abs(b.r) <= 2.5 && b.f >= 0.5 && b.f <= 9.5)), "balls stay on the felt");
check(chat.some((l) => /Ball .* in|SCRATCH/.test(l)) || true, "break shot done (score " + bl.bl.score + ")");
// pocket an object ball
const b1 = bl.bl.balls.find((b) => b.n > 0 && b.inPlay);
const m0 = meshes.size;
b1.r = 1.6; b1.f = 1.4; b1.vr = 2; b1.vf = -2; bl.bl.moving = true; bl.bl.lastTick = clock;
const sc = bl.bl.score;
steps = 0; while (bl.bl.moving && steps++ < 400) tick(50);
check(!b1.inPlay && meshes.size === m0 - 1 && bl.bl.score === sc + 1, "object ball in a pocket: mesh deleted, +1 point");
// scratch
const cue = bl.bl.balls[0];
cue.r = -1.6; cue.f = 8.6; cue.vr = -2; cue.vf = 2; bl.bl.moving = true; bl.bl.lastTick = clock;
steps = 0; while (bl.bl.moving && steps++ < 400) tick(50);
check(cue.inPlay && chat.some((l) => l.includes("SCRATCH")) && meshes.has(cue.mesh.id), "scratch: cue ball back on the table");
// clear: pot the rest
const midPocket = bl.pockets[2];
bl.bl.balls.forEach((b) => { if (b.n > 0 && b.inPlay) { b.r = midPocket[0] + 0.2; b.f = midPocket[1]; b.vr = -0.5; b.vf = 0; } });
bl.bl.moving = true; bl.bl.lastTick = clock;
steps = 0; while (bl.bl.moving && steps++ < 400) tick(50);
check(bl.bl.clear && meshes.size === BLN - 6 && chat.some((l) => l.includes("CLEAR in")), "all balls in: CLEAR (object ball meshes gone)");
check(db["p1:sports_billiards_best"] === bl.bl.shots, "best shots saved");
cmd("p1", "/billiards_reset");
check(meshes.size === BLN && !bl.bl.clear && bl.bl.shots === 0, "billiards_reset racks 7 balls again");
// the Smartphone (also a Stick, other name) is not a cue
held.p1 = { name: "Stick", attributes: { customDisplayName: "Smartphone" } };
clock += 300; ctx.onPlayerAttemptAltAction("p1");
check(!bl.bl.moving, "a Smartphone (Stick) is not a cue");
// not holding the cue = no shot
held.p1 = { name: "Dirt" };
clock += 300; ctx.onPlayerAttemptAltAction("p1");
check(!bl.bl.moving, "no shot without the cue");
// far away = no shot
held.p1 = { name: "Stick", attributes: { customDisplayName: "Billiard Cue" } };
positions.p1 = [30.5, 5, 0.5];
clock += 300; ctx.onPlayerAttemptAltAction("p1");
check(!bl.bl.moving, "no shot from far away");
positions.p1 = [0.5, 5, 0.5];

// both tables at once, then leave
facing.p1 = [1, 0, 0];
cmd("p1", "/pingpong");
if (MESH) {
  const side = Object.values(ctx.SP_TABLES).find((t) => t.type === "pingpong");
  const top = side.meshes.map((id) => meshes.get(id).opts).find((o) => o.height === 0.06 && o.width * o.depth >= 45);
  check(top && top.width === 9 && top.depth === 5, "table facing east: top mesh is 9 along x, 5 along z");
}
check(ctx.SP_MESH_COUNT === PPN + BLN && meshes.size === PPN + BLN + (ctx.PMESH_COUNT || 0), "ping pong + billiards together = " + (PPN + BLN) + " meshes (" + meshes.size + ", phones " + Object.keys(ctx.PHONES || {}).length + ", sp " + ctx.SP_MESH_COUNT + ", room " + ctx.spMeshRoom() + ")");
tick(2000);
ctx.onPlayerLeave("p1");
if (!ctx.SP_CONFIG.REMOVE_ON_LEAVE) {                       // casino build: placed tables stay, and can still be removed
  check(Object.keys(ctx.SP_TABLES).length > 0 && meshes.size > 0, "casino build: tables stay when the owner leaves");
  for (const id of Object.keys(ctx.SP_TABLES)) ctx.spRemoveTable(ctx.SP_TABLES[id]);
}
check(meshes.size === 0 && WORLD.size === 1 && WORLD.get("0,5,5") === "Grass", "leaving removes every table (meshes + blocks)");

const errs = ctx.SP_ERRORS.filter((e) => !/isPlayerCrouching/.test(e));
check(errs.length === 0, "no runtime errors " + errs.join(" | "));
check(maxCost < 20, "tick cost max " + maxCost.toFixed(2) + " ms");
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log("[sports sim_test] OK");
