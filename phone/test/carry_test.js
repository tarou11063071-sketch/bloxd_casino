// phone/test/carry_test.js - the game carries the phone with the body (addFollowingEntityToPlayer): right place, few api calls, and the old way where it does not work
//   node build.js && node test/carry_test.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const code = fs.readFileSync(process.env.FILE || path.join(__dirname, "..", "dist_world_code.js"), "utf8");
const errors = [], check = (c, l) => { if (!c) errors.push("CHECK FAILED: " + l); };
// how: "new" = a second call gives a new place, "first" = the first place stays until it is removed, "none" = does nothing, "turn" = the place turns with the body
function world(how, opt) {
  let clock = Date.UTC(2026, 6, 1, 3, 30), next = 1, calls = {}, ctx; const db = Object.assign({ p1sns_rule: true, p1phone_lang_ok: true, p1casino_lang: "jp", p1phone_letters: "off", p1phone_lock: "off", p1phone_far: "top,0,2", p1phone_text: JSON.stringify({ on: true, k: 0.005, up: 0.455, v: 2, mode: 1, seen: 2 }) }, opt);
  const W = { pos: [0.5, 5, 0.5], dir: [0, 0, 1], up: 1.6, late: 0, meshes: new Map(), chat: [], how }, M = W.meshes;
  const at = (m) => m.f ? (W.how === "turn" ? [W.pos[0] + m.f[2], W.pos[1] + m.f[1], W.pos[2] - m.f[0]] : W.pos.map((v, i) => v + m.f[i])) : m.pos;
  const fns = {
    attemptCreateMeshEntity(kind, o) { M.set(next, { o, pos: [0, 0, 0], f: null }); return next++; }, deleteMeshEntity(id) { if (!M.delete(id)) throw new Error("delete missing"); },
    setPosition(id, x, y, z) { const m = M.get(id); if (!m.f) m.pos = [x, y, z]; },
    addFollowingEntityToPlayer(p, id, o, r) { check(p === "p1" && M.has(id) && o.length === 3 && o.every(Number.isFinite) && r === false, "arguments"); const m = M.get(id); if (W.how === "none") return; if (W.how === "first" && m.f) return; m.f = o.slice(); },
    removeFollowingEntityFromPlayer(p, id) { const m = M.get(id); if (m && m.f) { m.pos = at(m); m.f = null; } },
    setEntityRotation() {}, getPlayerDbValue: (p, k) => (db[p + k] === undefined ? null : db[p + k]), setPlayerDbValue(p, k, v) { db[p + k] = v; }, sendMessage(p, t) { W.chat.push(String(t)); }, getEntityName: () => "Taro", getPlayerIds: () => ["p1"],
    getPosition: (id) => (id === "p1" ? W.pos.slice() : at(M.get(id)).slice()), getPlayerFacingInfo: () => ({ camPos: [W.pos[0], W.pos[1] + W.up, W.pos[2] - W.late], dir: W.dir }),
    getItemSlot: () => ({ name: "Smartphone" }), getEntityType: () => "Player", getMobIds: () => [], getHealth: () => 100, getBlock: (x, y) => (y >= 5 ? "Air" : "Grass Block")
  };
  const api = new Proxy({}, { get: (t, k) => (...a) => { calls[k] = (calls[k] || 0) + 1; return fns[k] ? fns[k](...a) : null; } });
  ctx = { api, Math, Date: { now: () => clock }, console, JSON, PHONE_DEBUG: (e) => errors.push(e.stack || String(e)) }; vm.createContext(ctx); vm.runInContext(code, ctx);
  W.ctx = ctx; W.db = db; W.calls = calls; W.at = at; W.ph = () => ctx.PHONES.p1; W.tick = (n, f) => { let most = 0; for (let i = 0; i < n; i++) { clock += 50; if (f) f(i); const b = Object.assign({}, calls); ctx.tick(50); most = Math.max(most, ["setPosition", "addFollowingEntityToPlayer", "removeFollowingEntityFromPlayer", "setEntityRotation"].reduce((s, k) => s + (calls[k] || 0) - (b[k] || 0), 0)); } return most; };
  W.boxes = () => { const p = W.ph(); return p.chrome.concat(p.content).map((id) => ctx.PMESH[id]).filter((m) => !m.isLabel); };
  W.right = (what, tol) => { const p = W.ph(), e = [W.pos[0], W.pos[1] + W.up, W.pos[2]]; let worst = 0; for (const m of W.boxes()) { const q = at(M.get(m.id)), w = ctx.phoneToWorld(Object.assign({}, p.frame, { ox: e[0] + p.vec[0], oy: e[1] + p.vec[1], oz: e[2] + p.vec[2] }), m.lx, m.ly, m.lz); worst = Math.max(worst, Math.hypot(q[0] - w[0], q[1] + m.h / 2 - w[1], q[2] - w[2]), Math.hypot(q[0] - m.wx, q[1] + m.h / 2 - m.wy, q[2] - m.wz)); } check(worst < tol, W.how + " " + what + ": off by " + worst.toFixed(3)); return worst; };
  ctx.onPlayerJoin("p1"); return W;
}
const ctx_town = (c) => { c.TOWN.ON = false; c.TW = null; c.EC_SPOTS.forEach(c.ecHide); };      // the signs in the town are not part of the phone
const walk = (W, v) => () => { W.pos = W.pos.map((q, i) => q + v[i]); };
for (const how of ["new", "first"]) {
  const W = world(how), c = W.ctx; c.openPhone("p1"); const n0 = W.meshes.size; W.tick(how === "new" ? 12 : 20); check(c.PHONE_ATT === (how === "new" ? 1 : 2), how + ": found out " + c.PHONE_ATT); W.tick(3); check(W.meshes.size === c.PMESH_COUNT, how + ": the hidden mesh is gone"); W.right("standing", 0.004);
  check([...W.meshes.values()].every((m) => m.f), how + ": every mesh is carried"); const most = W.tick(60, walk(W, [0.2, 0, 0.13])); check(most === 0, how + ": calls while walking " + most); W.right("walking", 0.004);
  W.late = 0.3; check(W.tick(40, walk(W, [0, 0, 0.3])) === 0, how + ": an older place of the eyes"); W.late = 0; W.right("late", 0.004); check(W.tick(20, walk(W, [0, 0.4, 0])) === 0, how + ": jump"); W.tick(12); W.right("landed", 0.004);
  W.up = 1.3; W.tick(8); W.right("crouching", 0.004); W.dir = [1, 0, 0]; W.tick(20, walk(W, [0.2, 0, 0])); W.tick(8); W.right("turned", 0.004); { const v = W.ph().vec; check(v[0] / Math.hypot(...v) > 0.95, how + ": in front again"); }
  for (const a of ["games", "bank", "rpg", "home"]) { c.phoneOpenApp("p1", a); W.tick(12, walk(W, [0.1, 0, 0.1])); W.right(a, 0.004); check([...W.meshes.keys()].every((id) => c.PMESH[id] || c.EC_IDS[id] !== undefined), how + ": nothing left over in " + a); }
  c.playerCommand("p1", "/phone_attach off"); W.tick(8); ctx_town(c); check([...W.meshes.values()].every((m) => !m.f), "off"); W.right("off", 0.01); c.playerCommand("p1", "/phone_attach auto"); W.tick(20); check(c.PHONE_ATT > 0 && [...W.meshes.values()].every((m) => m.f), "auto again"); W.right("auto", 0.004);
  W.how = "none"; for (const m of W.meshes.values()) { m.pos = [0, 0, 0]; m.f = null; } W.tick(80); check(c.PHONE_ATT === 0, how + ": it stopped working and is given up"); W.right("back to the old way", 0.01); c.closePhone("p1", true); check(W.meshes.size === 0, "closed " + W.meshes.size);
}
for (const how of ["none", "turn"]) {
  const W = world(how), c = W.ctx; c.openPhone("p1"); W.tick(30); check(c.PHONE_ATT === 0 && W.meshes.size === c.PMESH_COUNT, how + ": not used"); W.right("standing", 0.01); W.tick(30, walk(W, [0, 0, 0.25]));
  const p = W.ph(), ahead = p.frame.oz - (W.pos[2] + p.vec[2]); check(ahead > 0.45 && ahead < 0.75, how + ": a little ahead while walking " + ahead.toFixed(2)); W.tick(2); W.right("stopped", 0.01);
  W.tick(1, () => { W.pos = [300, 5, 300]; }); W.right("warp", 0.01); W.tick(4); W.right("after the warp", 0.01); c.closePhone("p1", true); check(W.meshes.size === 0, "closed");
}
{ const W = world("new", { p1phone_attach: "off" }); W.ctx.openPhone("p1"); W.tick(40); check(W.ctx.PHONE_ATT === null && !W.calls.addFollowingEntityToPlayer, "off: not even tried"); }
{ const W = world("new"); W.ctx.openPhone("p1"); W.tick(3); W.ctx.closePhone("p1", true); check(W.meshes.size === 0, "closed while trying " + W.meshes.size); }
{ const W = world("new", { p1phone_apps: JSON.stringify(["camera", "home", "bank"]) }), c = W.ctx; c.camStyleSet("p1", "phone"); c.openPhone("p1"); W.tick(15); c.phoneOpenApp("p1", "camera"); W.tick(10, walk(W, [0.1, 0, 0])); if (W.ph() && W.ph().app === "camera") check(W.boxes().every((m) => !W.meshes.get(m.id).f), "the camera moves by itself"); c.openPhone("p1", "bank"); W.tick(10); W.right("after the camera", 0.004); }
if (errors.length) { console.log("FAILED (" + errors.length + "):\n" + [...new Set(errors)].slice(0, 30).join("\n")); process.exit(1); }
console.log("ALL CHECKS OK");
