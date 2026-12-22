// sports/test/lobby_test.js - group play (/recruit) against a mock api.
//   node sports/build.js && node sports/test/lobby_test.js            (sports test build)
//   node build.js && node sports/test/lobby_test.js dist_world_code.js  (inside the casino build)
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const file = process.argv[2] ? path.resolve(__dirname, "..", "..", process.argv[2]) : path.join(__dirname, "..", "dist_world_code.js");
const code = fs.readFileSync(file, "utf8");
const WITH_CASINO = code.includes("CASINO_CB");
console.log("[lobby_test] " + path.relative(process.cwd(), file) + (WITH_CASINO ? "  (with casino)" : ""));
let clock = 1000000;
const meshes = new Map();
let nextId = 1;
const WORLD = new Map();
const db = {}, chat = [], hud = {};
const players = ["p1", "p2", "p3"];
const positions = { p1: [0.5, 5, 0.5], p2: [40.5, 5, 0.5], p3: [80.5, 5, 0.5] };
const facing = { p1: [0, 0, 1], p2: [0, 0, 1], p3: [0, 0, 1] };
const held = { p1: null, p2: null, p3: null }, given = [];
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
ctx.onPlayerJoin("p3"); if (ctx.PDATA && ctx.PDATA.p3) ctx.PDATA.p3.lang = "en";
const find = (type) => Object.values(ctx.SP_TABLES).find((t) => t.type === type);
const said = (p, re) => chat.some((c) => c.startsWith(p + ": ") && re.test(c));

// ---------------------------------------------------------------- recruit without a table
cmd("p1", "/recruit");
check(said("p1", /no table nearby/), "recruit without a table: told to place one");

// ---------------------------------------------------------------- ping pong 1v1
cmd("p1", "/pingpong");
const pp = find("pingpong");
cmd("p1", "/recruit");
check(said("p2", /looking for players: PING PONG \(1\/2\)/) && said("p3", /PING PONG/), "recruit is told to everyone");
positions.p2 = [3.5, 5, 6.5];
alt("p2");
check(pp.pp.p2 === "p2" && pp.lobby.players.length === 2, "p2 joins by right click (opponent fixed)");
check(!pp.lobby.open && said("p1", /recruiting closed/), "full (2/2): recruiting closes");
check(held.p2 && JSON.stringify(held.p2).includes("Paddle"), "p2 got a paddle");
positions.p3 = [2.5, 5, 6.5];
alt("p3");
check(pp.lobby.players.length === 2, "p3 can not join a closed table");
tick(1000);
check(pp.pp.p2 === "p2", "opponent stays p2 (not the player at the far end)");
cmd("p2", "/leave_sport");
check(pp.pp.p2 === null && pp.lobby.players.length === 1, "leave_sport: back to CPU");
cmd("p1", "/remove_sport");
positions.p2 = [40.5, 5, 0.5]; positions.p3 = [80.5, 5, 0.5];

// ---------------------------------------------------------------- bowling: 3 players, turns
cmd("p1", "/bowling");
const bw = find("bowling");
cmd("p1", "/recruit");
positions.p2 = [1.5, 5, 1.5]; positions.p3 = [-0.5, 5, 1.5];
alt("p2"); alt("p3");
check(bw.lobby.players.join() === "p1,p2,p3" && bw.lobby.open, "bowling: 3 joined, still recruiting (3/4)");
cmd("p1", "/recruit_stop");
check(!bw.lobby.open, "recruit_stop closes");
tick(400);
check(/Players 3\/4/.test(hud.p2) && /Turn: Name_p1/.test(hud.p2), "HUD: players and turn");
alt("p2");
check(bw.bw.state === "aim" && said("p2", /It is Name_p1's turn/), "not your turn: no roll");
let guard = 0, order = [];
while (!bw.bw.allOver && guard++ < 200) {
  const cur = ctx.spLobbyTurnPid(bw);
  if (order[order.length - 1] !== cur) order.push(cur);
  alt(cur); tick(6000);
}
check(bw.bw.allOver, "bowling: game over for everyone (" + guard + " rolls)");
check(order.slice(0, 6).join() === "p1,p2,p3,p1,p2,p3", "turn passes after every frame (" + order.slice(0, 6).join() + ")");
check(said("p3", /Result: 1\. /), "result ranking told");
check(meshes.size === 11, "bowling meshes still 11 (" + meshes.size + ")");
alt("p2");
check(!bw.bw.allOver && bw.bw.rolls.length === 0 && ctx.spLobbyTurnPid(bw) === "p1", "right click after the end: new game, p1 first");
cmd("p1", "/remove_sport");

// ---------------------------------------------------------------- darts: 2 players COUNT-UP
cmd("p1", "/darts");
const dt = find("darts");
cmd("p1", "/recruit");
positions.p2 = [1.5, 5, 0.5];
alt("p2");
check(dt.lobby.players.length === 2, "darts: p2 joined");
const board = (p) => lookAt(p, [0.5, 5 + 1.73, 0.5 + 3 + dt.dtFace]);
guard = 0; order = [];
while (!dt.dt.allOver && guard++ < 200) {
  const cur = ctx.spLobbyTurnPid(dt);
  if (order[order.length - 1] !== cur) order.push(cur);
  board(cur); alt(cur); tick(400);
  if (dt.dt.nextAt) tick(1800);
}
check(dt.dt.allOver && guard === 48, "darts: 8 rounds x 3 darts x 2 players (" + guard + ")");
check(order.slice(0, 4).join() === "p1,p2,p1,p2", "turn passes after every round");
check(said("p2", /Result: 1\. /), "darts result told");
cmd("p1", "/remove_sport");

// ---------------------------------------------------------------- billiards: miss = next player
cmd("p1", "/billiards");
const bl = find("billiards");
cmd("p1", "/recruit");
positions.p2 = [3.5, 5, 2.5];
alt("p2");
facing.p1 = [1, 0, 0];                                       // shoot sideways: nothing potted
alt("p1"); tick(8000);
check(ctx.spLobbyTurnPid(bl) === "p2", "billiards: no ball potted -> p2's turn");
const shots = bl.bl.shots;
alt("p1");
check(bl.bl.shots === shots, "billiards: p1 can not shoot on p2's turn");

// ---------------------------------------------------------------- owner leaves
ctx.onPlayerLeave("p1");
if (!ctx.SP_CONFIG.REMOVE_ON_LEAVE) {                       // casino build: placed tables stay, and can still be removed
  check(Object.keys(ctx.SP_TABLES).length > 0 && meshes.size > 0, "casino build: tables stay when the owner leaves");
  for (const id of Object.keys(ctx.SP_TABLES)) ctx.spRemoveTable(ctx.SP_TABLES[id]);
}
check(meshes.size === 0, "owner leaves: table removed");

const errs = ctx.SP_ERRORS.filter((e) => !/isPlayerCrouching/.test(e));
check(errs.length === 0, "no runtime errors " + errs.join(" | "));
check(maxCost < 20, "tick cost max " + maxCost.toFixed(2) + " ms");
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log("[lobby_test] OK");
