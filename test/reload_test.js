// test/reload_test.js - the world code is replaced while people play: onClose is NOT called,
// old meshes and blocks stay in the world. Every table must stand and work again.
//   node build.js && node test/reload_test.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const script = new vm.Script(fs.readFileSync(path.join(__dirname, "..", "dist_world_code.js"), "utf8"));
const errors = [];
// opt: wait = ms between the last table and the save, budget = api calls per callback before the
// game stops it (like the real stop: try / catch does not help), noIds / noRect: api that does not help
function run(name, opt) {
  let clock = 5000000, next = -1, calls = 0, limit = 0, c, stops = 0;
  const M = new Map(), db = {}, pos = { p1: [0, 5, 0] }, W = new Map(), poses = {};
  const check = (ok, l) => { if (!ok) errors.push(name + ": " + l); };
  const key = (x, y, z) => x + "," + y + "," + z;
  const A = {
    attemptCreateMeshEntity(k, o) { if (M.size >= 400) return null; const id = String(next--); M.set(id, { o, p: null }); return id; },
    setPosition(id, x, y, z) { if (pos[id]) pos[id] = [x, y, z]; else if (M.has(id)) M.get(id).p = [x, y, z]; },
    deleteMeshEntity(id) { return M.delete(id); }, setTargetedPlayerSettingForEveryone() {}, setOtherEntitySetting() {},
    getPlayerDbValue(p, k) { return k === "casino_world_ids" && opt.noIds ? null : db[p + k] === undefined ? null : db[p + k]; }, setPlayerDbValue(p, k, v) { db[p + k] = v; },
    sendMessage() {}, broadcastMessage() {}, getEntityName: (p) => p, getPlayerIds: () => Object.keys(pos), getPosition: (p) => pos[p].slice(), playParticleEffect() {}, setPlayerPose(p, v) { poses[p] = v; },
    getPlayerFacingInfo: (p) => ({ camPos: [pos[p][0], 6.6, pos[p][2]], dir: [0, 0, 1] }), getHeldItem: () => null,
    setBlock(x, y, z, n) { if (n === "Air") W.delete(key(x, y, z)); else W.set(key(x, y, z), n); }, getBlock: (x, y, z) => W.get(key(x, y, z)) || (y < 5 ? "Stone" : "Air"),
    giveItem() {}, setClientOption() {}, playSound() {},
    getEntitiesInRect(a, b) { if (opt.noRect) throw new Error("no such api"); return [...Object.keys(pos), ...[...M].filter(([, m]) => m.p && m.p.every((v, j) => v >= a[j] && v <= b[j])).map((e) => e[0])]; }
  };
  const api = {};
  for (const k in A) api[k] = (...a) => { if (limit && ++calls > limit) for (;;) {} return A[k](...a); };
  const start = () => { c = vm.createContext({ api, Math, JSON, Date: { now: () => clock }, CASINO_DEBUG: (e) => errors.push(name + ": " + (e.stack || e)) }); script.runInContext(c); };
  const tickScript = new vm.Script("tick(50)");
  const tick = (ms) => { for (let i = 0; i < ms; i += 50) { clock += 50; calls = 0;
    if (!limit) { c.tick(50); continue; }
    try { tickScript.runInContext(c, { timeout: 60 }); } catch (e) { if (e.code !== "ERR_SCRIPT_EXECUTION_TIMEOUT") throw e; stops++; } } };
  const list = () => Object.values(c.ACTIVE_MACHINES).map((m) => m.type + "@" + m.origin).concat(Object.values(c.SP_TABLES).map((t) => t.type + "@" + [t.fr.ox, t.fr.oy, t.fr.oz])).sort().join(" ");
  const dead = () => [...M.keys()].filter((i) => !c.MESH[i] && !c.SP_MESH_OWNER[i]).length;
  start(); c.onPlayerJoin("p1"); tick(200);
  let x = 0;
  W.set("210,5,8", "Oak Log");                                              // somebody's block where the bowling lane goes
  for (const s of ["/place slot", "/place bslot", "/place roulette", "/place bj", "/place highlow", "/pingpong", "/billiards", "/bowling", "/darts"]) { pos.p1 = [x + 0.5, 5, 0.5]; c.playerCommand("p1", s); tick(opt.wait || 300); x += 30; }
  pos.p1 = [15, 5, -3]; tick(opt.wait || 6000);
  const before = list(); check(before.split(" ").length === 9, "9 tables placed: " + before);
  for (let round = 1; round <= 2; round++) {                                // the code is saved again, twice
    start(); limit = opt.budget || 0; tick(9000); limit = 0; tick(500);
    check(list() === before, "round " + round + ": same tables\n  " + before + "\n  " + list());
    if (!(opt.noIds && opt.noRect)) check(dead() === 0, "round " + round + ": dead meshes " + dead());
  }
  if (opt.budget) check(stops > 0, "the game stopped a callback at least once");
  check(poses.p1 === "standing", "nobody stays in the sitting pose");
  // they work: 3D slot and block slot spin, reels made of blocks move
  const play = (type, prompt) => { const m = Object.values(c.ACTIVE_MACHINES).find((q) => q.type === type); pos.p1 = [m.origin[0], 5, m.origin[2] - 3]; tick(2500); c.PDATA.p1.chips = 5000;
    const b = Object.values(c.MESH).find((q) => q.m === m && prompt.test(q.prompt || "")); check(b, type + " has its button"); if (b) { c.onPlayerAttemptAltAction("p1", 0, 0, 0, "Air", b.id); tick(100); check(m.roundActive, type + " spins"); } return m; };
  play("slot", /^SPIN/); tick(7000);
  const bs = play("bslot", /SPIN/); check(bs.reels.every((r) => r.cells.every(Boolean)), "block slot owns its reel blocks");
  const look = () => bs.reels.map((r) => r.cells.map((q) => q && W.get(q.join()))).join(); const l0 = look(); tick(500); check(look() !== l0, "block slot reels turn"); tick(6000);
  // everything can still be removed without a trace, and the other block is back
  c.playerCommand("p1", "/remove_all"); c.playerCommand("p1", "/remove_sport all"); tick(1000);
  check(W.size === 1 && W.get("210,5,8") === "Oak Log", "no blocks left behind " + W.size + " " + [...new Set(W.values())]);
  if (opt.noIds && opt.noRect) return;
  check(M.size === 0, "no meshes left " + M.size);
  for (let i = 0; i < 5; i++) A.setPosition(A.attemptCreateMeshEntity("Box", {}), pos.p1[0] + i, 5, 0);
  c.playerCommand("p1", "/casino_clean"); check(M.size === 0 || opt.noRect, "/casino_clean " + M.size);
  start(); tick(2000); check(list() === "", "removed tables stay removed " + list());
}
run("normal", {});
run("saved right after placing", { wait: 50 });
run("callbacks stopped", { budget: 450 });
run("stopped + right after placing", { budget: 450, wait: 50 });
run("ids not saved", { noIds: true });
run("no area search", { noRect: true });
if (errors.length) { console.error("FAILED:\n" + errors.slice(0, 15).join("\n").slice(0, 4000)); process.exit(1); }
console.log("[reload_test] OK");
