// phone/test/sharp_test.js - words far behind the screen (labelFar): they look exactly like words on the phone, but have more dots
//   node build.js && node test/sharp_test.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const code = fs.readFileSync(process.env.FILE || path.join(__dirname, "..", "dist_world_code.js"), "utf8");
let clock = Date.UTC(2026, 6, 1, 3, 30), nextId = 1, errors = [], chat = [], db = {}, meshes = new Map(), wall = null, log = null;
const pos = { p1: [0.5, 5, 0.5] }, facing = { p1: [0, 0, 1] };
const api = new Proxy({
  attemptCreateMeshEntity(kind, o) { const id = nextId++; meshes.set(id, { kind, o, set: {} }); return id; }, deleteMeshEntity(id) { if (!meshes.delete(id)) throw new Error("delete missing"); },
  setPosition(id, x, y, z) { const m = meshes.get(id); m.pos = [x, y, z]; if (log && m.set.nameTagInfo) log.push([id, look(m)]); }, setOtherEntitySettings(p, id, o) { for (const k in o) this.setOtherEntitySetting(p, id, k, o[k]); }, setOtherEntitySetting(p, id, k, v) { if (k === "lobbyLeaderboardValues") return; const m = meshes.get(id); m.set[k] = v; if (log && k === "nameTagInfo" && m.pos) log.push([id, look(m)]); },
  getPlayerDbValue: (p, k) => (db[p + k] === undefined ? null : db[p + k]), setPlayerDbValue(p, k, v) { db[p + k] = v; }, sendMessage(p, t) { chat.push(String(t)); }, getEntityName: () => "Taro", getPlayerIds: () => ["p1"], getPosition: (p) => pos[p].slice(),
  getPlayerFacingInfo: (p) => ({ camPos: [pos[p][0], pos[p][1] + 1.6, pos[p][2]], dir: facing[p] }), getItemSlot: () => ({ name: "Smartphone" }), getEntityType: () => "Player", getMobIds: () => [], getHealth: () => 100, getEntityRotation: () => [0, 0, 0], isNearInterrupt: () => false,
  getBlock: (x, y, z) => (wall && wall(x, y, z) ? "Stone" : y >= 5 ? "Air" : "Grass Block")
}, { get: (t, k) => t[k] || (() => null) });
const eye = () => [pos.p1[0], pos.p1[1] + 1.6, pos.p1[2]], sub = (a, b) => a.map((v, i) => v - b[i]), len = (a) => Math.hypot(...a);
const spot = (id) => { const g = meshes.get(id), m = ctx.PMESH[id]; return [g.pos[0], g.pos[1] + g.o.height / 2 + 0.455 + 0.42 * parseFloat(g.set.nameTagInfo.content[0].style.fontSize) * 0.005, g.pos[2]]; };      // the middle of the words: measured in screenshots
const look = (m) => { const d = len(sub([m.pos[0], m.pos[1] + m.o.height / 2 + 0.455 + 0.42 * parseFloat(m.set.nameTagInfo.content[0].style.fontSize) * 0.005, m.pos[2]], eye())); return parseFloat(m.set.nameTagInfo.content[0].style.fontSize) * 0.005 / d; };      // height of the letters as an angle
let ctx; const boot = () => { ctx = { api, Math, Date: { now: () => clock }, console, JSON, PHONE_DEBUG: (e) => errors.push(e.stack || String(e)) }; vm.createContext(ctx); vm.runInContext(code, ctx); };
const check = (c, l) => { if (!c) errors.push("CHECK FAILED: " + l); }, tick = (ms) => { for (let t = 0; t < ms; t += 50) { clock += 50; ctx.tick(50); } };
const ph = () => ctx.PHONES.p1, labels = () => ph().content.map((id) => ctx.PMESH[id]).filter((m) => m.isLabel), press = (b) => { tick(400); check(ph().content.some((id) => ctx.PMESH[id].btnId === b), "button " + b); ctx.phonePressBtn("p1", b); };
const join = (o) => { db = Object.assign({ p1sns_rule: true, p1phone_lang_ok: true, p1casino_lang: "jp", p1phone_letters: "off", p1phone_lock: "off", p1phone_text: JSON.stringify({ on: true, k: 0.005, up: 0.455, v: 2, mode: 1, seen: 2 }) }, o); if (ctx) ctx.onClose && ctx.onClose(); boot(); ctx.onPlayerJoin("p1"); tick(200); };
const place = (what, how) => {                                // every word is on its button, as big as it should be. how: "far" words, "top" phone, "" as before
  const L = labels(), own = ctx.PHONES.p1.chrome.concat(ph().content); check(L.length > 3, what + ": words " + L.length);
  for (const m of L) {
    const g = meshes.get(m.id), e = eye(), a = sub(spot(m.id), e), w = sub([m.wx, m.wy, m.wz], e), dot = a.reduce((s, v, i) => s + v * w[i], 0) / len(a) / len(w);
    const size = m.txt[1] * ph().S / len(w), is = look(g);
    check(dot > 1 - 2e-6, what + ": beside its button by " + Math.acos(Math.min(1, dot)).toFixed(4)); check(Math.abs(is / size - 1) < 0.12, what + ": size " + (is / size).toFixed(2) + " " + m.txt[0]);
    check(how ? len(a) > (how === "top" ? 1.9 : 2.4) && g.o.hideDist > 5 : len(a) < 2.6, what + ": distance " + len(a).toFixed(2)); check(how !== "top" || m.F === 1, what + ": on the phone");
  }
  check(own.every((id) => (meshes.get(id).set.zIndex === 1) === (how === "top")), what + ": in front of everything");
};
const small = () => Math.min(...labels().filter((m) => !m.isIcon).map((m) => parseFloat(meshes.get(m.id).set.nameTagInfo.content[0].style.fontSize))), biggest = () => Math.max(...labels().filter((m) => !m.isIcon).map((m) => parseFloat(meshes.get(m.id).set.nameTagInfo.content[0].style.fontSize)));

// ---- 1) asked once -----------------------------------------------------------------------------------------------
join({}); ctx.openPhone("p1"); tick(300);
check(ph().app === "settings" && ph().appState.settings.view === "sharp" && chat.some((c) => /枠の中/.test(c)), "asked at the first start");
{
  const far = labels().filter((m) => m.F > 1), top = ph().content.filter((id) => meshes.get(id).set.zIndex === 1); check(far.length === 1 && far[0].txt[0] === "くっきり文字 123", "only the sample is far away: " + far.map((m) => m.txt[0]));
  check(top.length === 2 && top.includes(far[0].id), "board and words in front of everything " + top.length); const e = eye(), b = ctx.PMESH[top.find((id) => id !== far[0].id)], c = sub([b.wx, b.wy, b.wz], e), a = sub(spot(far[0].id), e), dot = a.reduce((s, v, i) => s + v * c[i], 0) / len(a) / len(c);
  check(len(c) > 3 && dot > 1 - 1e-5, "the board is behind the phone, below the words " + len(c).toFixed(2) + " " + Math.acos(dot).toFixed(4)); const p = [0, 1, 2].map((i) => e[i] + c[i] * ph().S / 1), h = ctx.phoneLocalHit(ph(), e, c.map((v) => v / len(c)), 0.052); check(h && Math.abs(h[0]) < 0.01 && Math.abs(h[1] - 0.27) < 0.02, "in the white frame " + h);
  check(Math.abs(b.lw / ph().S / (len(c) / len(sub([ph().frame.ox, ph().frame.oy, ph().frame.oz], e))) - 0.54) < 0.05, "as wide as the frame");
}
{ const y = () => meshes.get(labels().find((m) => m.F > 1).id).pos[1], y0 = y(); press("sh:up"); tick(300); check(y() > y0 + 0.004, "UP goes up"); press("sh:down"); tick(300); check(Math.abs(y() - y0) < 1e-6, "DOWN goes down"); press("sh:down"); }
press("sh:on"); tick(300); check(ph().app === "home" && db.p1phone_far === "on,0.01,2", "ONLY WORDS: home, saved " + db.p1phone_far); check(labels().every((m) => m.F > 1), "every word far"); ctx.closePhone("p1", true);
boot(); ctx.onPlayerJoin("p1"); ctx.openPhone("p1"); tick(300); check(ph().app === "home" && labels().every((m) => m.F > 1) && ctx.PPD.p1.farUp === 0.01, "not asked again"); ctx.closePhone("p1", true);
join({ p1phone_far: "on,-0.03" }); ctx.openPhone("p1"); tick(300); check(ph().appState.settings.view === "sharp" && ctx.PPD.p1.farUp === 0, "answered in the version before: asked once more"); press("sh:top"); tick(300); check(ph().app === "home" && db.p1phone_far === "top,0,2", "GREEN: " + db.p1phone_far); place("home top", "top"); ctx.closePhone("p1", true);
join({}); ctx.openPhone("p1", "store"); tick(300); check(ph().app === "store" && labels().every((m) => m.F === 1), "an app that is opened directly: not asked, words as before"); place("before", ""); ctx.closePhone("p1", true); ctx.openPhone("p1"); tick(300); press("sh:off"); tick(300);
check(db.p1phone_far.indexOf("off") === 0 && ph().app === "home" && labels().every((m) => m.F === 1), "NO WORDS: as before");
ctx.playerCommand("p1", "/phone_sharp check"); tick(300); check(ph().appState.settings.view === "sharp", "command"); press("sh:top"); tick(300); check(ph().app === "settings", "changed"); place("changed", "top"); press("letters"); press("lt:sharp"); tick(200); check(ph().appState.settings.view === "sharp", "Settings > Text"); ctx.closePhone("p1", true);
ctx.openPhone("p1"); tick(300); check(ph().content.filter((id) => ctx.PMESH[id].btnId === "__app:map" && ctx.PMESH[id].prompt).every((id) => meshes.get(id).set.interactionPrompt === "OK"), "every part of an icon says only OK");
{ const L = labels(), c = L.find((m) => /^\d+:\d+$/.test(m.txt[0]) && m.txt[1] > 0.1), d = L.find((m) => /曜日/.test(m.txt[0])), S = ph().S; check(c && d && c.ly / S + c.txt[1] * 0.45 < d.ly / S - d.txt[1] * 0.4, "the clock does not cover the date"); }

// ---- 2) every angle, with and without room, every app ---------------------------------------------------------------
for (const how of ["far", "top"]) {
  join({ p1phone_far: (how === "far" ? "on" : "top") + ",0,2", p1phone_apps: JSON.stringify(ctx.APP_ORDER) });
  for (const near of [false, true]) {
    wall = near ? (x, y, z) => Math.hypot(x, z) > 0.9 && y < 9 : null;      // somebody stands in a tiny room
    for (const app of ctx.APP_ORDER) { if (/^(camera|cammenu)$/.test(app)) continue; facing.p1 = [0, 0, 1]; ctx.closePhone("p1", true); ctx.openPhone("p1", app); tick(1500); if (!ph()) continue; check(!near || how === "top" || ph().near, app + ": no room"); place(app + (near ? " near" : "") + " " + how, how); check(biggest() <= 300, app + ": font " + biggest()); }
    ctx.closePhone("p1", true); ctx.openPhone("p1", "store"); for (let i = 0; i < 24; i++) { const a = i * 0.9, h = Math.sin(i * 0.7) * 0.5; facing.p1 = [Math.cos(h) * Math.sin(a), Math.sin(h), Math.cos(h) * Math.cos(a)]; for (let k = 0; k < 26; k++) { tick(50); if (k > 1) check(small() > 17, "turning: still sharp " + small()); } place("turn " + i + how, how); }
  }
  wall = null; facing.p1 = [0, 0, 1]; ctx.closePhone("p1", true); ctx.openPhone("p1", "store"); tick(4000);

  // ---- 3) walking. top: nothing changes. far: back on the phone, and no word flashes up big
  const normal = {}, ids = ph().content.join(); for (const m of labels()) normal[m.id] = look(meshes.get(m.id)); log = [];
  ctx.PHONE_CONFIG.FOLLOW_LEAD = 0;                             // the phone goes a little ahead of a walking player (carry_test.js): not measured here
  for (let i = 0; i < 20; i++) { pos.p1[0] += 0.2; tick(50); if (how === "top") check(small() > 17, "walks: still sharp"); } place("walks " + how, how === "top" ? "top" : ""); check(how === "far" || ph().content.join() === ids, "nothing was drawn anew"); tick(500); place("stands " + how, how); tick(300);
  check(log.length > 20 && log.every(([id, a]) => !normal[id] || a < normal[id] * 1.3), "never bigger than normal: " + Math.max(...log.map(([id, a]) => a / (normal[id] || 1))).toFixed(2)); log = null;
  pos.p1[0] += 0.2; tick(50); ctx.phoneRenderApp(ph()); tick(150); place("new screen while walking " + how, how === "top" ? "top" : ""); tick(1000); place("and then " + how, how);
  clock += 60000; tick(1500); place("clock " + how, how);      // words that change
}
// a wall in front of the phone: a click goes to the button, the block stays
{ const m = ctx.PMESH[ph().content.find((id) => ctx.PMESH[id].btnId === "view")], d = sub([m.wx, m.wy, m.wz], eye()), l = len(d); wall = (x, y, z) => z === 1 && y < 9; facing.p1 = d.map((v) => v / l); tick(500); check(ctx.onPlayerAttemptChangeBlock("p1", 0, 5, 1, "Stone", "Air") === "preventChange", "no block breaks behind the phone"); ctx.PPD.p1.lastClick = 0; ctx.onPlayerClick("p1", false, 0, 5, 1, "Stone", null); tick(200); check(ph().appState.store.view === "manage", "click through a wall"); }
ctx.TOWN.ON = false; facing.p1 = [0, -0.99, 0.1]; ctx.PHONE_CONFIG.FOLLOW = false; tick(100); check(ctx.onPlayerAttemptChangeBlock("p1", 0, 4, 0, "Stone", "Air") !== "preventChange", "beside the phone blocks break"); ctx.PHONE_CONFIG.FOLLOW = true; wall = null;

ctx.closePhone("p1", true); ctx.EC_SPOTS.forEach(ctx.ecHide); check(!meshes.size, "no meshes left " + meshes.size);
if (errors.length) { console.log("FAILED (" + errors.length + "):\n" + [...new Set(errors)].slice(0, 25).join("\n").slice(0, 5000)); process.exit(1); }
console.log("[sharp_test] OK");
