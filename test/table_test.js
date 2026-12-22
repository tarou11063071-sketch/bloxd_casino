// test/table_test.js - card tables with several players: seats, recruiting sign, turns, lanes, hands.
//   node build.js && node test/table_test.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const code = fs.readFileSync(path.join(__dirname, "..", "dist_world_code.js"), "utf8");
let clock = 1000000, nextId = 1;
const errors = [], apiMeshes = new Map(), db = {}, WORLD = new Map();
const positions = { p1: [0, 5, 2], p2: [1, 5, 2], p3: [-1, 5, 2], p4: [2, 5, 2] }, chat = [], pose_ = {};
const api = {
  getBlock: (x, y, z) => WORLD.get(x + "," + y + "," + z) || (y < 0 ? "Grass" : "Air"),
  setBlock: (x, y, z, n) => { if (n === "Air") WORLD.delete(x + "," + y + "," + z); else WORLD.set(x + "," + y + "," + z, n); },
  attemptCreateMeshEntity(k, o) { if (apiMeshes.size >= 400) return null; const id = "m" + nextId++; apiMeshes.set(id, { o, pos: null }); return id; },
  setPosition(id, x, y, z) { if (positions[id]) { positions[id] = [x, y, z]; return; } if (!apiMeshes.has(id)) throw new Error("setPosition on missing mesh " + id); apiMeshes.get(id).pos = [x, y, z]; },
  deleteMeshEntity(id) { if (!apiMeshes.delete(id)) throw new Error("delete missing mesh " + id); },
  setTargetedPlayerSettingForEveryone() {},
  getPlayerDbValue(p, k) { return db[p + ":" + k] === undefined ? null : db[p + ":" + k]; },
  setPlayerDbValue(p, k, v) { db[p + ":" + k] = v; },
  sendMessage(p, t) { chat.push(p + ': ' + t); }, broadcastMessage(t) { chat.push('ALL: ' + t); }, getEntityName(p) { return "Name_" + p; },
  getPlayerIds() { return Object.keys(positions); }, setClientOption() {},
  getPosition(p) { return positions[p].slice(); },
  getPlayerFacingInfo() { return { camPos: [0, 6.6, 0], dir: [0, 0, 1] }; },
  setPlayerPose(p, pose) { pose_[p] = pose; },
  playParticleEffect() {}, playSound() {}, setOtherEntitySetting() {}, getHeldItem() { return null; }, giveItem() {}
};
const FakeDate = { now() { return clock; } };          // like the game: Date.now() works, "new Date" does not
const ctx = { api, console, Math, Date: FakeDate, CASINO_DEBUG: (e) => errors.push(e.stack || String(e)) };
vm.createContext(ctx); vm.runInContext(code, ctx);
const tick = (ms) => { for (let t = 0; t < ms; t += 50) { clock += 50; ctx.tick(50); } };
const check = (c, l) => { if (!c) errors.push("CHECK FAILED: " + l); };

const M = (id) => ctx.ACTIVE_MACHINES[id];
const chips = (p) => ctx.PDATA[p].chips;
["p1", "p2", "p3", "p4"].forEach((p) => { ctx.onPlayerJoin(p); ctx.PDATA[p].chips = 100000; });
tick(100);
function find(mid, prefix) { for (const k in ctx.MESH) { const x = ctx.MESH[k]; if (x.m.id === mid && x.prompt && x.prompt.indexOf(prefix) === 0) return x; } return null; }
function press(pid, mid, prefix) { tick(300); const x = find(mid, prefix); if (!x) throw new Error("no button " + mid + " / " + prefix); ctx.pressMesh(pid, x.id); tick(50); }
const syncOk = (l) => check(ctx.MESH_COUNT === apiMeshes.size, "mesh count in sync " + l + " (" + ctx.MESH_COUNT + " / " + apiMeshes.size + ")");

// ================= BLACKJACK, 3 players =================
positions.p1 = [0, 5, 4]; ctx.playerCommand("p1", "/place bj"); tick(100);
const bj = M("bj_1"); const base = apiMeshes.size;
press("p1", "bj_1", "SEAT 2"); press("p2", "bj_1", "SEAT 3");
check(bj.seats.length === 2 && bj.seats[0].slot !== bj.seats[1].slot, "two players seated on different seats");
// really sitting: on the chair, in the sitting pose, own buttons in front of the chair
const chair = (m, slot) => ctx.tblChairPos(m, slot), at = (p, c) => Math.hypot(positions[p][0] - c[0], positions[p][2] - c[2]) < 0.1;
check(at("p1", chair(bj, 1)) && at("p2", chair(bj, 2)) && pose_.p1 === "sitting" && pose_.p2 === "sitting", "players sit on their chairs");
check(bj.seats[0].ctl.length === 9 && bj.seats[1].ctl.length === 8, "own buttons per seat (only the host has DEAL): " + bj.seats.map((s) => s.ctl.length));
check(WORLD.size > 0 && ![0, 1, 2, 3].some((i) => { const c = chair(bj, i); const b = api.getBlock(Math.floor(c[0]), 5, Math.floor(c[2])); return b !== "Air" && b !== "Red Carpet"; }), "no solid block on the chairs");
check(ctx.tblSeatOf(bj, "p1").slot === 1 && ctx.tblSeatOf(bj, "p2").slot === 2, "seat pad that was clicked is the seat");
press("p3", "bj_1", "SEAT 2");                                       // taken: nothing happens to p3
check(bj.seats.length === 2, "taken seat cannot be taken");
// recruiting: the big sign
check(bj.signIds.length === 0, "no sign before recruiting");
ctx.PDATA.p3.lang = "jp";
press("p1", "bj_1", "RECRUIT");
check(!!bj.recruit && bj.signIds.length >= 50, "recruit sign built: " + bj.signIds.length + " meshes");
check(chat.some((l) => /募集中|recruiting/.test(l) && /p3|ALL|p4/.test(l.split(":")[0])), "everybody told in chat");
check(bj.lampIds.length === 4, "4 seat lamps on the sign");
check(chat.some((l) => l.indexOf("p3: ") === 0 && /募集中/.test(l)), "message is in Japanese for a Japanese player");
syncOk("recruit");
press("p3", "bj_1", "SEAT 1");
check(bj.seats.length === 3 && !!bj.recruit, "third player joined, sign still up");
// non host cannot start
let before = chips("p2"); press("p2", "bj_1", "DEAL"); tick(500);
check(!bj.roundActive && chips("p2") === before, "only the host starts the round");
// host starts: bets are taken from everybody, sign closes
ctx.PDATA.p2.chips = 100000; before = [chips("p1"), chips("p2"), chips("p3")];
press("p1", "bj_1", "DEAL"); tick(200);
check(bj.roundActive && bj.round.length === 3 && !bj.recruit && bj.signIds.length === 0, "round started for 3 players, sign gone");
tick(4000);
check(bj.round.every((s) => s.hand.length === 2) && bj.dHand.length === 2, "everybody has 2 cards, dealer 2");
// the x positions of the 3 hands differ
const xs = bj.round.map((s) => s.objs[0].cx); check(new Set(xs.map((x) => x.toFixed(2))).size === 3, "three hands side by side " + xs.join(","));
// turn order: someone out of turn does nothing
let guard = 0;
while (bj.roundActive && guard++ < 40) {
  if (bj.phaseBJ !== "player") { tick(500); continue; }
  const cur = bj.round[bj.turnIdx], other = bj.round.find((s) => s !== cur && !s.done);
  if (other) { const n = other.hand.length; press(other.pid, "bj_1", "HIT"); check(other.hand.length === n, "out of turn HIT is ignored"); }
  const val = ctx.bjValue(cur.hand).total;
  press(cur.pid, "bj_1", val < 15 ? "HIT" : "STAND"); tick(1200);
}
tick(3000);
check(!bj.roundActive && bj.phaseBJ === "idle", "blackjack round finished");
check(bj.seats.length === 3 && bj.seats.every((s) => s.note && s.result), "seats keep their result: " + bj.seats.map((s) => s.note).join(" "));
check(["p1", "p2", "p3"].every((p, i) => chips(p) <= before[i] + 100000), "payouts are sane");
syncOk("after bj round");
// a second round with the same group, one player leaves in the middle
press("p1", "bj_1", "DEAL"); tick(4000);
ctx.onPlayerLeave("p2"); delete positions.p2;
guard = 0;
while (bj.roundActive && guard++ < 60) {
  if (bj.phaseBJ !== "player") { tick(500); continue; }
  const cur = bj.round[bj.turnIdx]; press(cur.pid, "bj_1", "STAND"); tick(1200);
}
tick(3000);
check(!bj.roundActive && !bj.seats.some((s) => s.pid === "p2"), "player who left is out, round ended");
syncOk("after leave");
// walking away frees the seats, the table clears and can sleep
positions.p1 = [200, 5, 0]; positions.p3 = [200, 5, 3]; tick(25000);
check(bj.seats.length === 0, "seats freed after walking away");
check(apiMeshes.size <= base + 2 || M("bj_1").sleeping, "table cleared its cards: " + apiMeshes.size + " vs " + base);
positions.p1 = [0, 5, 4]; positions.p3 = [-1, 5, 2]; positions.p2 = [1, 5, 2]; tick(2000);

// ================= HIGH & LOW, 2 lanes =================
ctx.playerCommand("p1", "/place highlow"); tick(100);
const hl = M("highlow_1");
press("p1", "highlow_1", "SEAT 2"); press("p2", "highlow_1", "SEAT 3");
press("p1", "highlow_1", "START"); press("p2", "highlow_1", "START");
check(hl.seats.every((s) => s.active && s.base && s.baseObj && s.nextObj), "both lanes dealt");
check(Math.abs(hl.seats[0].baseObj.cx - hl.seats[1].baseObj.cx) > 0.5, "lanes are apart");
const hlChips = chips("p1");
for (let r = 0; r < 12 && hl.roundActive; r++) {
  for (const s of hl.seats) {
    if (!s.active) continue;
    press(s.pid, "highlow_1", ctx.hlVal(s.base) >= 8 ? "LOW" : "HIGH"); tick(2500);
    if (s.active && s.streak >= 2) press(s.pid, "highlow_1", "CASH OUT");
  }
}
for (const s of hl.seats) if (s.active) press(s.pid, "highlow_1", "CASH OUT");
tick(500);
check(!hl.roundActive, "highlow lanes ended");
check(hl.seats.every((s) => s.note), "lane results noted");
syncOk("after highlow");
// start while the other lane runs
press("p1", "highlow_1", "START"); press("p2", "highlow_1", "START");
const v1 = hl.seats[0].streak; ctx.playerCommand("p1", "/lang jp");
press("p3", "highlow_1", "SEAT 1"); check(hl.seats.length === 3, "joining while lanes run is fine for High & Low");
ctx.onPlayerLeave("p2");
check(hl.seats.length === 2 && hl.roundActive, "a leaving player only drops their lane");
press("p1", "highlow_1", "CASH OUT"); tick(300);
press("p1", "highlow_1", ctx.hlVal(hl.seats[0].base) >= 8 ? "LOW" : "HIGH"); tick(2500);
tick(20000);
syncOk("highlow end");
ctx.onPlayerJoin("p2"); ctx.PDATA.p2.chips = 100000; positions.p2 = [1, 5, 2];

// ================= VIDEO POKER, 3 hands =================
ctx.playerCommand("p1", "/remove_all"); tick(100); ctx.playerCommand("p1", "/place poker"); tick(100);
const pk = M("poker_1");
press("p1", "poker_1", "SEAT 1"); press("p2", "poker_1", "SEAT 2"); press("p3", "poker_1", "SEAT 3");
press("p3", "poker_1", "RECRUIT");
check(pk.recruit && pk.signIds.length >= 50, "poker recruit sign");
press("p1", "poker_1", "RECRUIT");
check(!pk.recruit && pk.signIds.length === 0, "a seated player closes recruiting");
press("p1", "poker_1", "DEAL"); tick(3000);
check(pk.round.length === 3 && pk.round.every((s) => s.phase === "hold" && s.hand.length === 5), "3 hands dealt, all can hold");
const used = pk.round.map((s) => s.objs[0].cx.toFixed(2) + "/" + s.objs[0].cy.toFixed(2)); check(new Set(used).size === 3, "hands at different places " + used.join(" "));
// hold on the card of another seat is refused
const o = pk.round[1]; const pre = o.holds.slice(); ctx.pressMesh("p1", o.objs[0].parts[0].id); check(JSON.stringify(o.holds) === JSON.stringify(pre), "cannot hold another player's card");
tick(300); ctx.pressMesh("p1", pk.round[0].objs[2].parts[0].id); check(pk.round[0].holds[2] === true, "own card holds");
press("p1", "poker_1", "DRAW"); tick(2500);
check(pk.round[0].phase === "done" && pk.roundActive, "p1 drew, the others still play");
press("p2", "poker_1", "DRAW"); press("p3", "poker_1", "DRAW"); tick(3000);
check(!pk.roundActive && pk.round.length === 0 && pk.seats.every((s) => s.phase === "done" && s.note), "all hands settled");
syncOk("poker end");
// idle: auto draw
press("p1", "poker_1", "DEAL"); tick(3000); tick(40000);
check(!pk.roundActive, "idle players are auto-drawn");

// walk off the chair: stands up and frees the seat; in a round the seat is kept until the end
press("p1", "poker_1", "DEAL"); tick(3000);
{ const s1 = ctx.tblSeatOf(pk, "p1"), c1 = chair(pk, s1.slot); check(at("p1", c1), "p1 still sits");
  positions.p1 = [c1[0], c1[1], c1[2] + (c1[2] > pk.origin[2] ? 2 : -2)]; tick(400);
  check(pose_.p1 === "standing" && pk.seats.includes(s1), "walking off in a round: standing, seat kept");
  press("p1", "poker_1", "CHAIR " + (s1.slot + 1)); check(at("p1", c1) && pose_.p1 === "sitting", "click the chair: sits again"); tick(1000);
  for (const p of ["p1", "p2", "p3"]) if (ctx.tblSeatOf(pk, p)) press(p, "poker_1", "DRAW"); tick(3000); check(!pk.roundActive, "round over");
  positions.p1 = [c1[0], c1[1], c1[2] + (c1[2] > pk.origin[2] ? 2 : -2)]; tick(600);
  check(!ctx.tblSeatOf(pk, "p1") && pose_.p1 === "standing", "walking away = seat free");
  press("p1", "poker_1", "CHAIR " + (s1.slot + 1)); check(pose_.p1 === "sitting", "chair click sits down");
  press("p1", "poker_1", "CHAIR " + (s1.slot + 1)); check(!ctx.tblSeatOf(pk, "p1") && pose_.p1 === "standing", "second click stands up");
}

// ================= a table with seats does not sleep; without seats it can =================
check(!ctx.machineIdle(pk) || pk.seats.length === 0, "seated table is not idle");
Object.assign(positions, { p1: [300, 5, 0], p2: [300, 5, 1], p3: [300, 5, 2], p4: [300, 5, 3] }); tick(30000);
check(pk.seats.length === 0 && pk.sleeping, "after the seats expire the table sleeps");
if (errors.length) { console.error("FAILED:\n" + errors.slice(0, 20).join("\n")); process.exit(1); }
console.log("[table_test] OK");
