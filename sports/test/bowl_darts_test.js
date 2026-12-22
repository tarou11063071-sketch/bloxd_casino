// sports/test/bowl_darts_test.js - bowling + darts against a mock api.
//   node sports/build.js && node sports/test/bowl_darts_test.js            (sports test build)
//   node build.js && node sports/test/bowl_darts_test.js dist_world_code.js  (inside the casino build)
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const file = process.argv[2] ? path.resolve(__dirname, "..", "..", process.argv[2]) : path.join(__dirname, "..", "dist_world_code.js");
const code = fs.readFileSync(file, "utf8");
const WITH_CASINO = code.includes("CASINO_CB");
console.log("[bowl_darts_test] " + path.relative(process.cwd(), file) + (WITH_CASINO ? "  (with casino)" : ""));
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
  giveItem(p, type, n, attr) { given.push(p + ":" + type + ":" + JSON.stringify(attr)); if (attr && /Paddle|Cue|Bowling Ball|Dart/.test(attr.customDisplayName)) held[p] = { name: type, attributes: attr }; },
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
apiBase.getPlayerFacingInfo = (p) => ({ camPos: [positions[p][0], positions[p][1] + 1.6, positions[p][2]], dir: facing[p] });   // eye height
ctx.onPlayerJoin("p1"); ctx.onPlayerJoin("p2");
// the combined world code starts new players in Japanese; these checks read English messages
if (ctx.PDATA) for (const k in ctx.PDATA) ctx.PDATA[k].lang = "en";
const lookAt = (p, tgt) => { const c = [positions[p][0], positions[p][1] + 1.6, positions[p][2]]; const d = [tgt[0] - c[0], tgt[1] - c[1], tgt[2] - c[2]]; const l = Math.hypot(...d); facing[p] = d.map((v) => v / l); };
const alt = (p) => { clock += 300; return ctx.onPlayerAttemptAltAction(p); };
const left = (p) => { clock += 300; ctx.onPlayerClick(p, false); };

// ---------------------------------------------------------------- bowling: score rules
const S = (r) => ctx.bwScore(r);
check(S([10, 10, 10, 10, 10, 10, 10]) === 150, "5 frames all strikes = 150");
check(S([9, 1, 5, 0, 0, 0, 0, 0, 0, 0]) === 20, "spare: 10 + next roll");
check(S([10, 3, 4, 0, 0, 0, 0, 0, 0]) === 24, "strike: 10 + next 2 rolls");
check(S([0, 0, 0, 0, 0, 0, 0, 0, 9, 1, 10]) === 20, "last frame spare + bonus roll");

// ---------------------------------------------------------------- bowling: lane
WORLD.set("0,5,10", "Grass");
cmd("p1", "/bowling");
const bw = Object.values(ctx.SP_TABLES).find((t) => t.type === "bowling");
check(!!bw && meshes.size === 11, "bowling: 10 pins + 1 ball = 11 meshes");
const v = [...WORLD.values()];
check(v.filter((b) => b === "Maple Wood Planks").length === 54 && v.filter((b) => b === "Gray Concrete").length === 36 && v.filter((b) => b === "Black Concrete").length === 10, "lane 54 maple + 36 gray gutter + 10 back wall blocks");
check(held.p1 && JSON.stringify(held.p1).includes("Bowling Ball"), "ball item given");
tick(300);
check(/BOWLING/.test(hud.p1 || "") && /Power: MID/.test(hud.p1), "HUD shows bowling, power MID");
left("p1"); tick(250);
check(/Power: POWER/.test(hud.p1), "left click: power MID -> POWER");
facing.p1 = [0, -0.9, 0.43]; left("p1"); tick(250);
check(/Curve: LEFT/.test(hud.p1), "left click looking down: curve -> LEFT");
facing.p1 = [0, -0.9, 0.43]; left("p1"); left("p1"); tick(250);
check(/Curve: STRAIGHT/.test(hud.p1), "curve back to STRAIGHT");
// straight POWER roll from the middle
facing.p1 = [0, 0, 1];
alt("p1");
check(bw.bw.state === "roll", "right click rolls the ball");
let steps = 0, maxMesh = 0;
while (bw.bw.state === "roll" && steps++ < 400) { tick(50); maxMesh = Math.max(maxMesh, meshes.size); }
check(bw.bw.rolls.length === 1 && bw.bw.rolls[0] >= 5, "straight roll knocks pins down (" + bw.bw.rolls[0] + ")");
check(maxMesh <= 11, "never more than 11 meshes while pins fall");
console.log("    " + chat.filter((l) => /BOWLING/.test(l)).slice(-2).join(" | "));
// gutter: stand at the edge and curve out
positions.p1 = [0.5 - 1.2, 5, 0.5];                          // r = +1.2 (R = -x when facing +z)
bw.bw.curve = 2;
alt("p1");
steps = 0; while (bw.bw.state === "roll" && steps++ < 400) tick(50);
check(bw.bw.rolls[bw.bw.rolls.length - 1] === 0 && chat.some((l) => /Gutter/.test(l)), "curve into the gutter = 0 pins (" + bw.bw.rolls.join(",") + ")");
bw.bw.curve = 0; positions.p1 = [0.5, 5, 0.5];
// play the whole game with random aims
steps = 0;
while (!bw.bw.over && steps++ < 60) {
  facing.p1 = [(Math.random() - 0.5) * 0.15, 0, 1];
  alt("p1");
  let g = 0; while (bw.bw.state === "roll" && g++ < 400) tick(50);
}
const sc = ctx.bwScore(bw.bw.rolls);
check(bw.bw.over && sc >= 0 && sc <= 150 && chat.some((l) => /Game over. Score/.test(l)), "5-frame game ends (rolls " + bw.bw.rolls.join(",") + " = " + sc + ")");
check(db["p1:sports_bowling_best"] === sc, "best score saved");
check(meshes.size === 11, "after the game a full rack is back (11 meshes)");
alt("p1");
check(!bw.bw.over && bw.bw.rolls.length === 0, "right click after game over = new game");
cmd("p1", "/remove_sport");
check(meshes.size === 0 && WORLD.size === 1 && WORLD.get("0,5,10") === "Grass", "remove_sport: bowling meshes and blocks gone, old block back");

// ---------------------------------------------------------------- darts: score rules
const D = (x, y) => ctx.dtScoreAt(x, y);
check(D(0, 0).pts === 50 && D(0, 0.05).pts === 25, "inner bull 50 / outer bull 25");
check(D(0, 0.2).label === "TRIPLE 20" && D(0, 0.2).pts === 60, "triple 20 = 60");
check(D(0, 0.33).label === "DOUBLE 20" && D(0, -0.33).label === "DOUBLE 3", "double 20 top, double 3 bottom");
check(D(0.12, 0).label === "SINGLE 6" && D(-0.12, 0).label === "SINGLE 11", "single 6 right, 11 left");
check(D(0, 0.4).pts === 0, "outside the double ring = 0");

// ---------------------------------------------------------------- darts: machine
positions.p1 = [0.5, 5, 0.5]; facing.p1 = [0, 0, 1];
const w0 = WORLD.size;
cmd("p1", "/darts");
const dt = Object.values(ctx.SP_TABLES).find((t) => t.type === "darts");
check(!!dt && meshes.size === 21 && WORLD.size === w0 && dt.blocks.length === 0, "dart machine: 21 meshes, no blocks");
check(held.p1 && JSON.stringify(held.p1).includes("Dart"), "darts given");
const center = [0.5, 5 + 1.73, 0.5 + 3 + dt.dtFace];
lookAt("p1", center);
for (let i = 0; i < 3; i++) { alt("p1"); tick(400); }
check(dt.dt.darts.length >= 2 && meshes.size <= 24, "3 darts thrown, they stick (meshes " + meshes.size + ")");
check(dt.dt.inRound.length === 3, "round of 3 darts counted");
console.log("    " + chat.filter((l) => /DARTS/.test(l)).slice(-3).join(" | "));
tick(1700);
check(meshes.size === 21 && dt.dt.round === 2 && dt.dt.inRound.length === 0, "darts pulled out, next round");
tick(300);
check(/DARTS/.test(hud.p1) && /COUNT-UP/.test(hud.p1) && /Round 2\/8/.test(hud.p1), "HUD: mode, round, darts left");
// finish COUNT-UP (8 rounds)
steps = 0;
while (!dt.dt.over && steps++ < 60) { alt("p1"); tick(500); }
check(dt.dt.over && dt.dt.total > 0 && chat.some((l) => /COUNT-UP finished/.test(l)), "COUNT-UP ends after 8 rounds (" + dt.dt.total + ")");
// 301
cmd("p1", "/darts_mode 301");
check(dt.dt.mode === "301" && dt.dt.left === 301 && !dt.dt.over, "darts_mode 301: new game from 301");
steps = 0; let minLeft = 301;
while (!dt.dt.over && steps++ < 200) { alt("p1"); tick(500); minLeft = Math.min(minLeft, dt.dt.left); }
check(minLeft >= 0, "301: never below 0 (bust rule), left " + dt.dt.left + (dt.dt.over ? " finished" : ""));
cmd("p1", "/darts_mode countup");
check(dt.dt.mode === "COUNT-UP", "darts_mode countup");
// not facing the board = no throw
facing.p1 = [0, 0, -1]; alt("p1"); tick(400);
check(dt.dt.inRound.length === 0, "looking away: no throw");
// facing east: machine turns with the player
cmd("p1", "/remove_sport");
check(meshes.size === 0 && WORLD.size === 1, "remove_sport: dart machine meshes gone");
facing.p1 = [1, 0, 0];
cmd("p1", "/darts");
const dt2 = Object.values(ctx.SP_TABLES).find((t) => t.type === "darts");
lookAt("p1", [0.5 + 3 + dt2.dtFace, 5 + 1.73, 0.5]);
alt("p1"); tick(400);
check(dt2.dt.inRound.length === 1 && dt2.dt.inRound[0] > 0, "east-facing machine: throw hits the board (" + dt2.dt.inRound[0] + ")");
cmd("p1", "/bowling");
check(meshes.size === dt2.meshes.length + 11, "darts + bowling together (" + meshes.size + ")");
ctx.onPlayerLeave("p1");
if (!ctx.SP_CONFIG.REMOVE_ON_LEAVE) {                       // casino build: placed tables stay, and can still be removed
  check(Object.keys(ctx.SP_TABLES).length > 0 && meshes.size > 0, "casino build: tables stay when the owner leaves");
  for (const id of Object.keys(ctx.SP_TABLES)) ctx.spRemoveTable(ctx.SP_TABLES[id]);
}
check(meshes.size === 0 && WORLD.size === 1, "leaving removes bowling + darts");

const errs = ctx.SP_ERRORS.filter((e) => !/isPlayerCrouching/.test(e));
check(errs.length === 0, "no runtime errors " + errs.join(" | "));
check(maxCost < 20, "tick cost max " + maxCost.toFixed(2) + " ms");
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log("[bowl_darts_test] OK");
