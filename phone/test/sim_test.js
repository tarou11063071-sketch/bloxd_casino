// phone/test/sim_test.js - runs dist_world_code.js against a mock Bloxd api.
//   node build.js && node test/sim_test.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const code = fs.readFileSync(path.join(__dirname, "..", "dist_world_code.js"), "utf8");
let clock = 5000000;
const errors = [], chat = [], db = {};
const meshes = new Map(); let nextId = 1;
const pos = { p1: [0, 5, 0], p2: [3, 5, 0] };
const facing = { p1: [0, 0, 1], p2: [1, 0, 0] };
let held = { p1: null, p2: null };
const given = [];
const shop = { items: [] };
const WORLD = new Map();
const dropped = {};
const api = {
  attemptCreateMeshEntity(kind, o, x) {
    if (kind !== "Box" || x !== "" || typeof o.width !== "number") throw new Error("bad create args");
    const id = nextId++; meshes.set(id, { o, pos: null, everyone: true, seenBy: new Set() }); return id;
  },
  setPosition(id, x, y, z) {
    if (pos[id]) { pos[id] = [x, y, z]; return; }
    if (!meshes.has(id)) throw new Error("setPosition missing " + id);
    if (![x, y, z].every(Number.isFinite)) throw new Error("NaN");
    meshes.get(id).pos = [x, y, z];
  },
  deleteMeshEntity(id) { if (!meshes.delete(id)) throw new Error("delete missing " + id); },
  setTargetedPlayerSettingForEveryone(id, k, v) { if (k === "canSee") meshes.get(id).everyone = v; },
  setOtherEntitySetting(p, id, k, v) { if (k === "canSee" && v) meshes.get(id).seenBy.add(p); },
  getPlayerDbValue(p, k) { return db[p + k] === undefined ? null : db[p + k]; },
  setPlayerDbValue(p, k, v) { db[p + k] = v; },
  sendMessage(p, t) { chat.push(p + ": " + t); },
  getEntityName(p) { return "Name_" + p; },
  getPlayerIds() { return Object.keys(pos).filter((k) => k[0] === "p"); },
  getPosition(p) { return pos[p].slice(); },
  getPlayerFacingInfo(p) { const q = pos[p]; return { camPos: [q[0], q[1] + 1.6, q[2]], dir: facing[p] }; },
  getHeldItem(p) { return held[p]; },
  setBlock(x, y, z, n) { WORLD.set(x + "," + y + "," + z, n); },
  getBlock(x, y, z) { const w = WORLD.get(x + "," + y + "," + z); if (w) return w; if (y > 5) return "Air"; if (x > 10 && x < 20) return "Water"; return z < -10 ? "Sand" : "Grass"; },
  configureShopCategory(c, o) { shop.cat = [c, o]; }, createShopItem(c, k, it) { shop.items.push(k); },
  getItemSlot(p, i) { const mine = given.filter((g) => g[0] === p && !dropped[p]); const g = mine[i]; return g ? { name: g[1], amount: 1, attributes: { customDisplayName: g[2] } } : null; },
  giveItem(p, type, n, attr) { if (type === "Stick") throw new Error("unknown item"); given.push([p, type, attr && attr.customDisplayName]); }, setClientOption() {}
};
class FakeDate extends Date { static now() { return clock; } }
const ctx = { PHONE_DEBUG_TEXT: (t, c, l) => { if (ctx.__dbg) console.log("[skip]", t, c, l); }, api, Math, Date: FakeDate, console, JSON, PHONE_DEBUG: (e) => errors.push(e.stack || String(e)) };
vm.createContext(ctx); vm.runInContext(code, ctx); ctx.PHONE_CONFIG.PRIVATE = true;   // test the private mode too
const tick = (ms) => { for (let t = 0; t < ms; t += 50) { clock += 50; ctx.tick(50); } };
const check = (c, l) => { if (!c) errors.push("CHECK FAILED: " + l); };
function press(pid, prompt) {
  tick(300);
  const ph = ctx.PHONES[pid];
  if (!ph) throw new Error("phone closed for " + pid + " pressing " + prompt);
  for (const id of ph.content.concat(ph.chrome)) {
    const m = meshes.get(id);
    if (m && m.o.interactionPrompt && m.o.interactionPrompt.indexOf(prompt) >= 0 && ctx.PMESH[id].btnId) { ctx.phoneHandleClick(pid, id, true); return; }
  }
  throw new Error("button not found: " + prompt + " in app " + ph.app);
}
function phoneMeshes(pid) { const ph = ctx.PHONES[pid]; return ph ? ph.chrome.length + ph.content.length : 0; }
function privacyOk() {
  for (const [id, m] of meshes) {
    const owner = ctx.PMESH[id] && ctx.PMESH[id].pid;
    if (m.everyone !== false || m.seenBy.size !== 1 || !m.seenBy.has(owner)) return false;
  }
  return true;
}
let maxMeshes = 0;
const trackMax = () => { maxMeshes = Math.max(maxMeshes, phoneMeshes("p1")); };

ctx.onPlayerJoin("p1"); ctx.onPlayerJoin("p2"); tick(100);
check(given.length === 2 && given[0][1] === "Paper" && given[0][2] === "Smartphone", "first join gives Smartphone (fallback type) " + JSON.stringify(given));
ctx.playerCommand("p1", "/phone_item"); check(given.length === 2, "/phone_item: already has one");
ctx.onPlayerJoin("p1"); check(given.length === 2, "rejoin with phone: no new one");
ctx.playerCommand("p1", "/phone_item force"); check(given.length === 3, "/phone_item force gives another");
dropped.p2 = true; tick(31000); check(given.filter((g) => g[0] === "p2").length === 2, "lost phone is given again");
dropped.p2 = false; tick(31000); check(given.filter((g) => g[0] === "p2").length === 2, "no extra phone while holding one");
check(ctx.PPD.p1.coins === 1000 && ctx.PPD.p1.apps.join() === "map,bank,casino,board,store,settings", "defaults " + ctx.PPD.p1.apps.join());

// open with /phone
ctx.playerCommand("p1", "/phone"); trackMax();
check(!!ctx.PHONES.p1, "phone open");
check(privacyOk(), "only owner can see meshes");
tick(600); const homeIcons = ctx.PHONES.p1.content.length;
check(homeIcons >= 18, "6 icons with picture + label on home (" + homeIcons + ")");
// phone is in front (+z) of p1
const bezel = meshes.get(ctx.PHONES.p1.chrome[0]).pos;
check(bezel[2] > 0.4 && Math.abs(bezel[0]) < 0.01, "phone in front of player " + bezel);

// every app
for (const app of ["Map", "Bank", "Casino", "Board", "Store"]) {
  press("p1", app); trackMax(); tick(600); trackMax();
  check(ctx.PHONES.p1.app === app.toLowerCase(), "open " + app);
  check(privacyOk(), "privacy in " + app);
  press("p1", "HOME");
}
// bank
press("p1", "Bank");
press("p1", "DEPOSIT (wallet -> bank) +500");
check(ctx.PPD.p1.coins === 500 && ctx.PPD.p1.bank === 500, "deposit");
press("p1", "WITHDRAW (bank -> wallet) +100");
check(ctx.PPD.p1.bank === 400, "withdraw");
press("p1", "SEND 100");
check(ctx.PPD.p1.bank === 300 && ctx.PPD.p2.bank === 100, "send to p2");
press("p1", "DEPOSIT (wallet -> bank) ALL"); check(ctx.PPD.p1.coins === 0, "deposit all");
press("p1", "HOME");
// map info + warp
press("p1", "Map"); trackMax(); press("p1", "Casino 40m");
check(ctx.PHONES.p1.content.length > 15, "mini map terrain drawn (" + ctx.PHONES.p1.content.length + ")");
press("p1", "ZOOM"); press("p1", "MODE: INFO"); press("p1", "Casino 40m [ WARP ]");
check(!ctx.PHONES.p1, "phone closed for warp"); tick(600);
check(pos.p1[0] === 40 && ctx.PHONES.p1 && ctx.PHONES.p1.app === "map", "warped and reopened on map");
press("p1", "HOME");
// casino submenu
press("p1", "Casino"); press("p1", "ONLINE CASINO"); check(ctx.PHONES.p1.appState.casino.view === "online", "online view");
// online games
ctx.PPD.p1.coins = 100000;
press("p1", "MINI SLOT"); check(ctx.PHONES.p1.appState.casino.view === "g:slot", "mini slot open");
ctx.__dbg = 1; ctx.PHONE_TEXT_SKIPPED = 0; ctx.phoneRenderApp(ctx.PHONES.p1); tick(3000); console.log("[cnt] slot", phoneMeshes("p1"), "skipped", ctx.PHONE_TEXT_SKIPPED); press("p1", "BET 10 "); press("p1", "BET 50 "); press("p1", "SPIN 100"); tick(3000);
check(!ctx.PHONES.p1.appState.casino.gs.slot.busy && /WIN|No win/.test(ctx.PHONES.p1.appState.casino.gs.slot.msg), "mini slot result");
press("p1", "BACK"); press("p1", "COIN FLIP"); ctx.__dbg = 1; ctx.PHONE_TEXT_SKIPPED = 0; ctx.phoneRenderApp(ctx.PHONES.p1); tick(3000); console.log("[cnt] flip", phoneMeshes("p1"), "skipped", ctx.PHONE_TEXT_SKIPPED); press("p1", "TAILS"); press("p1", "FLIP"); tick(2000);
check(/HEADS|TAILS/.test(ctx.PHONES.p1.appState.casino.gs.flip.msg), "coin flip result");
press("p1", "BACK"); press("p1", "HIGH & LOW");
ctx.__dbg = 1; ctx.PHONE_TEXT_SKIPPED = 0; ctx.phoneRenderApp(ctx.PHONES.p1); tick(3000); console.log("[cnt] hilo", phoneMeshes("p1"), "skipped", ctx.PHONE_TEXT_SKIPPED); { const g = ctx.PHONES.p1.appState.casino.gs.hilo; g.n = 1; ctx.phoneRenderApp(ctx.PHONES.p1); press("p1", "HIGH x");
  check(g.live || /LOSE/.test(g.msg), "high low guess"); if (g.live) { press("p1", "CASH OUT"); check(!g.live, "cash out"); } }
check(ctx.PPD.p1.coins > 99000, "online coins sane " + ctx.PPD.p1.coins);
ctx.PPD.p1.coins = 0;
press("p1", "BACK"); press("p1", "BACK"); press("p1", "HOME");
// board
press("p1", "Board"); press("p1", "POST: Hello everyone!");
check(ctx.SERVER_DATA.board.length === 1, "preset post");
press("p1", "WRITE"); check(ctx.onPlayerChat("p1", "Meet at the plaza") === false, "chat captured");
tick(100);
check(ctx.SERVER_DATA.board.length === 1, "cooldown blocks fast post");
tick(5000); press("p1", "WRITE"); ctx.onPlayerChat("p1", "Meet at the plaza"); check(ctx.SERVER_DATA.board[0].text === "Meet at the plaza", "typed post");
check(ctx.onPlayerChat("p1", "normal chat") === undefined, "normal chat untouched");
press("p1", "NEXT PAGE"); press("p1", "REFRESH"); press("p1", "HOME");
// store: install calculator and theme
press("p1", "Store"); press("p1", "GET Calculator"); trackMax();
tick(1600); trackMax();
check(ctx.PPD.p1.apps.indexOf("calc") >= 0 && ctx.PHONES.p1.app === "home", "calc installed, back home");
check(ctx.PHONES.p1.content.some((id) => (meshes.get(id).o.interactionPrompt || "") === "Calculator"), "calc icon on home");
press("p1", "Store"); press("p1", "GET Theme");     // 100 coins, wallet is 0
check(ctx.PPD.p1.apps.indexOf("theme") < 0, "theme needs coins");
ctx.PPD.p1.coins = 500; press("p1", "GET Theme"); tick(300); press("p1", "HOME");   // leave mid download
check(ctx.PPD.p1.apps.indexOf("theme") >= 0 && ctx.PPD.p1.coins === 400, "paid download completes when leaving store");
// calculator
press("p1", "Calculator");
["1", "2", "+", "3", "0", "x", "2", "="].forEach((k) => press("p1", k === "x" ? "x" : k));
check(ctx.PHONES.p1.appState.calc.disp === "84", "12+30=42, x2 = 84 (" + ctx.PHONES.p1.appState.calc.disp + ")");
["C", "9", "/", "4", "="].forEach((k) => press("p1", k));
check(ctx.PHONES.p1.appState.calc.disp === "2.25", "9 / 4 = 2.25 (" + ctx.PHONES.p1.appState.calc.disp + ")");
["C", "5", "/", "0", "="].forEach((k) => press("p1", k));
check(ctx.PHONES.p1.appState.calc.disp === "ERR", "divide by zero");
press("p1", "STATISTICS"); press("p1", "HOME");
// map pins + guide
press("p1", "Map"); press("p1", "PIN HERE");
check(ctx.PPD.p1.pins.length === 1, "pin saved");
press("p1", "PIN 1"); check(ctx.PHONES.p1.appState.map.guide === "p0", "guide to pin");
press("p1", "CLEAR PINS"); check(ctx.PPD.p1.pins.length === 0 && !ctx.PHONES.p1.appState.map.guide, "pins cleared");
press("p1", "HOME");
// GAMES app
press("p1", "Store"); press("p1", "GET Games"); tick(1600);
check(ctx.PPD.p1.apps.indexOf("games") >= 0, "games installed");
press("p1", "Games"); press("p1", "TAP RUSH");
press("p1", "START");
{ const st = ctx.PHONES.p1.appState.games; let hits = 0;
  for (let i = 0; i < 30 && st.run; i++) { tick(300); if (st.lit >= 0 && st.run) { press("p1", "HIT!"); hits++; } }
  tick(21000); check(!st.run && st.hits > 0, "tap rush finished with hits " + st.hits); }
press("p1", "BACK"); press("p1", "GUESS");
{ const st = ctx.PHONES.p1.appState.games; const secret = st.secret;
  press("p1", "+1"); st.val = secret;
  const before = ctx.PPD.p1.coins; press("p1", "GUESS (try"); check(/Correct/.test(st.msg) && ctx.PPD.p1.coins === before + 70, "guess correct reward " + st.msg + " " + (ctx.PPD.p1.coins - before)); }
press("p1", "BACK"); press("p1", "MEMORY"); press("p1", "START");
{ const st = ctx.PHONES.p1.appState.games; tick(2000); check(st.input, "memory waits for input");
  press("p1", "PAD " + (st.seq[0] + 1)); tick(2500); check(st.seq.length === 2 && st.run, "memory level 2");
  press("p1", "PAD " + (((st.seq[0] + 1) % 4) + 1)); tick(800); check(!st.run, "memory wrong ends"); }
press("p1", "HOME");
// BLOZON shop
press("p1", "Store"); press("p1", "GET BLOZON"); tick(1600);
check(ctx.PPD.p1.apps.indexOf("blozon") >= 0, "blozon installed");
press("p1", "BLOZON"); ctx.PPD.p1.coins = 1000;
press("p1", "BUY Diamond Sword"); check(given.some((g) => g[1] === "Diamond Sword") && ctx.PPD.p1.coins === 400, "blozon buy");
press("p1", "BUY Moonstone Sword"); check(ctx.PPD.p1.coins === 400, "blozon not enough coins");
press("p1", "[ARMOR]"); check(ctx.PHONES.p1.appState.blozon.cat === 1, "blozon category");
press("p1", "HOME");
// theme
press("p1", "Theme"); press("p1", "WALLPAPER: Sunset");
check(ctx.PPD.p1.theme === "#c8502a" && ctx.PHONES.p1, "theme changed, phone rebuilt");
check(privacyOk(), "privacy after rebuild");
press("p1", "HOME");
// manage: remove calculator
press("p1", "Store"); press("p1", "SHOW: MANAGE"); press("p1", "REMOVE Calculator");
check(ctx.PPD.p1.apps.indexOf("calc") < 0, "calc removed");
press("p1", "HOME");
// close button
press("p1", "CLOSE"); check(!ctx.PHONES.p1, "close button");
check(meshes.size === 0, "no mesh leak after close (" + meshes.size + ")");
// item toggle
held.p1 = { name: "Book", attributes: { customDisplayName: "Smartphone" } };
tick(300); ctx.onPlayerAttemptAltAction("p1", 0, 0, 0, "", undefined); ctx.onPlayerClick("p1", true);  // same click twice
check(!!ctx.PHONES.p1, "item opens phone once (cooldown dedup)");
// ray pick (no entity id given): aim at the top-left icon -> Map
{ const m = ctx.PMESH[ctx.PHONES.p1.content.find((id) => ctx.PMESH[id].btnId)], e = [pos.p1[0], pos.p1[1] + 1.6, pos.p1[2]];
  facing.p1 = [m.wx - e[0], m.wy - e[1], m.wz - e[2]]; tick(300);
  ctx.onPlayerAttemptAltAction("p1", 0, 0, 0, "", undefined);
  check(ctx.PHONES.p1.app === "map", "ray pick opened Map (" + ctx.PHONES.p1.app + ")");
  facing.p1 = [0, 0, 1]; }
// distance auto close
pos.p1 = [pos.p1[0] + 6, 5, 0]; tick(600);
check(!ctx.PHONES.p1 && meshes.size === 0, "auto close by distance");
// two phones, leave cleans
ctx.playerCommand("p1", "/phone"); ctx.playerCommand("p2", "/phone");
check(privacyOk(), "two private phones");
const p2bez = meshes.get(ctx.PHONES.p2.chrome[0]).pos;
check(p2bez[0] > 3.4, "p2 phone in front along +x " + p2bez);
ctx.onPlayerLeave("p2"); check(!ctx.PHONES.p2, "leave closes");
ctx.onClose(); check(meshes.size === 0, "onClose cleans all");
check(typeof db["p1phone_apps"] === "string", "apps persisted");
// reload persisted apps
ctx.onPlayerLeave("p1"); ctx.onPlayerJoin("p1");
check(ctx.PPD.p1.apps.indexOf("theme") >= 0 && ctx.PPD.p1.theme === "#c8502a", "persistence reload");

check(shop.items.join() === "lang_en,lang_jp", "language shop items created");
ctx.playerCommand("p1", "/phone"); ctx.onPlayerBoughtShopItem("p1", "settings", "lang_jp");
check(ctx.PPD.p1.lang === "jp", "shop sets jp");
{ const ph = ctx.PHONES.p1; const prompts = ph.content.concat(ph.chrome).map((id) => meshes.get(id).o.interactionPrompt).filter(Boolean);
  check(prompts.indexOf("マップ") >= 0 && prompts.indexOf("ホーム") >= 0, "phone UI in Japanese " + prompts.join("|")); }
check(ctx.ptr("p1", "Maple Map") === "Maple マップ", "whole word translation");
ctx.playerCommand("p1", "/lang en"); check(ctx.PPD.p1.lang === "en", "/lang en");
ctx.playerCommand("p1", "/phone");
// ---- block slot
{
  ctx.playerCommand("p1", "/bslot_place");
  const sl = ctx.BSLOTS[0];
  check(sl && Object.keys(sl.cells).length === 25, "block slot built");
  ctx.PPD.p1.coins = 100000;
  const spin = Object.keys(sl.cells).find((k) => sl.cells[k] === "spin").split(",").map(Number);
  const bet2 = Object.keys(sl.cells).find((k) => sl.cells[k] === "bet:2").split(",").map(Number);
  tick(300); ctx.onPlayerAttemptAltAction("p1", bet2[0], bet2[1], bet2[2], "x", null);
  check(sl.bet === 2, "bslot bet select");
  let spent = 0, won = 0;
  for (let i = 0; i < 40; i++) {
    const before = ctx.PPD.p1.coins;
    tick(300); ctx.onPlayerAttemptAltAction("p1", spin[0], spin[1], spin[2], "x", null);
    check(sl.busy, "bslot spinning " + i + " coins " + ctx.PPD.p1.coins);
    tick(2300);
    check(!sl.busy, "bslot stopped");
    spent += 100; won += ctx.PPD.p1.coins - before + 100;
  }
  const res = [0, 1, 2].map((r) => ctx.BSLOT_STRIPS[r][sl.reels[r].pos]);
  const mid = [0, 1, 2].map((r) => WORLD.get(ctx.bsWorld(sl, r - 1, 2).join(",")));
  check(mid.join() === res.map((k) => ctx.BSLOT_CONFIG.BLOCKS.SYMS[k]).join(), "bslot payline shows result");
  console.log("bslot 40 spins: spent", spent, "won", won);
  ctx.playerCommand("p1", "/bslot_remove");
  check(ctx.BSLOTS.length === 0, "bslot removed");
}
check(maxMeshes <= ctx.PHONE_CONFIG.MAX_MESHES, "max meshes per phone " + maxMeshes);
console.log("max meshes per phone:", maxMeshes);
console.log("--- sample chat ---\n" + chat.filter((l) => l.startsWith("p1")).slice(-6).join("\n"));
if (errors.length) { console.error("FAILED:\n" + errors.slice(0, 15).join("\n")); process.exit(1); }
console.log("[sim_test] OK - all checks passed, 0 runtime errors");
