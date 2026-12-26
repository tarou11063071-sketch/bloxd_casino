// phone/test/cash_test.js - own money of the phone, the map in the store, DM and CASH on every phone, resources -> Coins.
//   node build.js && node test/cash_test.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const code = fs.readFileSync(path.join(__dirname, "..", "dist_world_code.js"), "utf8");
let clock = 1766000000000, nextId = 1, errors = [], chat = [], db = {}, opt = {}, optLog = [], sounds = [], meshes = new Map(), WORLD = new Map();
let pos = { p1: [0.5, 5, 0.5] }, facing = { p1: [0, 0, 1] }, crouch = false, hp = 100, refuse = {}, MAX = 999, inv = {}, noRemove = false, endless = false;
const TAG_UP = 0.455;                                      // how far a name tag floats above its mesh in the game
const api = {
  attemptCreateMeshEntity(kind, o) { const id = nextId++; meshes.set(id, { kind, o, pos: null, set: {} }); return id; },
  setPosition(id, x, y, z) { if (![x, y, z].every(Number.isFinite)) throw new Error("NaN"); meshes.get(id).pos = [x, y, z]; },
  setEntityRotation() {}, getEntityRotation: () => [0, 0, 0], deleteMeshEntity(id) { if (!meshes.delete(id)) throw new Error("delete missing " + id); },
  setTargetedPlayerSettingForEveryone() {}, setOtherEntitySettings(p, id, o) { for (const k in o) this.setOtherEntitySetting(p, id, k, o[k]); }, setOtherEntitySetting(p, id, k, v) { if (meshes.has(id)) meshes.get(id).set[k] = v; }, getOtherEntitySetting: () => null,
  getPlayerDbValue: (p, k) => (db[p + k] === undefined ? null : db[p + k]), setPlayerDbValue(p, k, v) { db[p + k] = v; }, getLobbyDbValue: () => null, setLobbyDbValue() {},
  sendMessage(p, t) { chat.push(typeof t === "string" ? t : JSON.stringify(t)); }, broadcastMessage() {}, getEntityName: () => "Taro", getPlayerIds: () => Object.keys(pos), getPosition: (p) => pos[p].slice(),
  getPlayerFacingInfo: (p) => ({ camPos: [pos[p][0], pos[p][1] + 1.6, pos[p][2]], dir: facing[p] }), getHeldItem: () => null, setBlock() {}, configureShopCategory() {}, createShopItem() {},
  getItemSlot: () => ({ name: "Smartphone" }), getBlock: (x, y, z) => WORLD.get(x + "," + y + "," + z) || (y >= 5 ? "Air" : "Grass Block"), getMobIds: () => [], getHealth: () => hp, isPlayerCrouching: () => crouch,
  getClientOption: (p, k) => (k === "playerZoom" ? 0 : k in opt ? opt[k] : null), setCameraZoom() {}, setCameraDirection(p, d) { facing[p] = d.slice(); },
  setClientOption(p, k, v) { if (refuse[k]) throw new Error("refused " + k); if (k === "gameCamera" && v.mode === "fixed") { if (![...v.position, ...v.lookDirection, v.fov].every(Number.isFinite)) throw new Error("bad camera"); } opt[k] = v; optLog.push([k, v]); },
  playSound(p, n) { sounds.push(n); },
  getInventoryItemAmount(p, n) { if (refuse.inventory) throw new Error("no inventory"); return endless ? -1 : inv[n] || 0; },
  giveItem(p, n, a) { if (refuse[n]) throw new Error("unknown item " + n); const add = Math.max(0, Math.min(a, MAX - (inv[n] || 0))); inv[n] = (inv[n] || 0) + add; return add; },
  removeItemName(p, n, a) { if (noRemove) throw new Error("locked"); inv[n] = Math.max(0, (inv[n] || 0) - a); }
};
let ctx;
const boot = () => { ctx = { api, Math, Date: { now: () => clock }, console, JSON, PHONE_DEBUG: (e) => errors.push(e.stack || String(e)) }; vm.createContext(ctx); vm.runInContext(code, ctx); ctx.PHONE_CONFIG.HUD_TEXT = true; ctx.PHONE_CONFIG.CAM_STYLE = "view"; return ctx; };
const check = (c, l) => { if (!c) errors.push("CHECK FAILED: " + l); };
const tick = (ms) => { for (let t = 0; t < ms; t += 50) { clock += 50; ctx.tick(50); } };
const ph = () => ctx.PHONES.p1, press = (b) => { tick(350); check(ph() && ph().content.concat(ph().chrome).some((id) => ctx.PMESH[id].btnId === b), "button " + b + " in " + (ph() && ph().app)); ctx.phonePressBtn("p1", b); };
const D = () => ctx.PPD.p1, tags = () => ph().content.filter((id) => ctx.PMESH[id].isLabel).map((id) => ({ id, m: ctx.PMESH[id], at: meshes.get(id).pos, c: (meshes.get(id).set.nameTagInfo || {}).content[0] }));
const say = (r) => chat.some((c) => r.test(c)), words = () => tags().map((t) => t.c.str).join("|"), save = () => ctx.savePhoneData("p1"), again = () => { save(); ctx.onClose(); db = Object.assign({}, db); boot(); ctx.onPlayerJoin("p1"); ctx.phoneTextCfg("p1").on = true; tick(200); };
const start = (more) => { if (ctx) ctx.closePhone("p1", true); db = Object.assign({ p1sns_rule: true, p1phone_lang_ok: true, p1phone_letters: "off", p1casino_lang: "jp" }, more); inv = {}; chat.length = 0; boot(); ctx.ECO.EVENTS = ctx.ECO.MACRO = ctx.ECO.FUN = false; ctx.onPlayerJoin("p1"); ctx.phoneTextCfg("p1").on = true; tick(300); };
let grounds = 0; { const g = api.getBlock; api.getBlock = (x, y, z) => { grounds++; return g(x, y, z); }; }

// ---- 1) a new phone: DM and CASH are there, the map is not
start(); check(["mail", "cash"].every((a) => D().apps.includes(a) && ctx.APP_REGISTRY[a].core) && !D().apps.includes("map"), "first apps " + D().apps); check(ctx.homeGrid("p1").length === 6, "one page of icons " + ctx.homeGrid("p1").length);
grounds = 0; for (let i = 0; i < 40; i++) { pos.p1[0] += 1; tick(50); } check(grounds === 0, "nobody has the map: the ground is not read " + grounds);
ctx.playerCommand("p1", "/phone map"); check(!ph() && say(/ストアで入手できます: 500コイン/), "/phone map tells where to buy it"); chat.length = 0; ctx.playerCommand("p1", "/mark home"); check(!db.p1phone_pins && say(/ストア/), "/mark too");
// ---- 2) buying it
D().coins = 499; ctx.openPhone("p1", "store"); tick(400); check(/500/.test(words()) && /マップ/.test(words()), "price in the store " + words()); press("get:map"); check(D().coins === 499 && !D().apps.includes("map"), "too expensive"); tick(3000); check(!D().apps.includes("map"), "still not");
D().coins = 700; press("get:map"); check(D().coins === 200, "paid"); ctx.phonePressBtn("p1", "get:map"); check(D().coins === 200, "only once"); tick(3000); check(D().apps.includes("map") && ph().app === "home", "installed"); ctx.playerCommand("p1", "/phone map"); check(ph().app === "map", "opens"); ctx.closePhone("p1", true);
grounds = 0; for (let i = 0; i < 40; i++) { pos.p1[0] += 1; tick(50); } check(grounds > 0, "now the ground is read");
ctx.playerCommand("p1", "/mark home"); again(); check(D().apps.includes("map") && ctx.mapPins("p1").length === 1, "still there after a restart");
ctx.openPhone("p1", "store"); press("view"); press("remove:map"); check(!D().apps.includes("map") && ctx.homeApps("p1").every((a) => a), "removed"); again(); ctx.openPhone("p1", "store"); tick(400); check(!/500/.test(words()), "paid before: no price " + words()); press("get:map"); tick(3000); check(D().coins === 200 && D().apps.filter((a) => /map/.test(a)).join() === "map" && ctx.mapPins("p1").length === 1, "back for nothing, with its marks " + D().coins + " " + D().apps);
ctx.playerCommand("p1", "/phone_reset"); check(D().apps.includes("map"), "/phone_reset keeps what was bought");
// ---- 3) phones of the version before
start({ p1phone_apps: JSON.stringify(["map", "bank", "casino", "board", "store", "settings", "calc"]), p1phone_apps_ver: 1, p1phone_pins: "[[1,2,3,\"x\"]]" }); check(!D().apps.includes("map") && ["mail", "cash", "calc", "sns"].every((a) => D().apps.includes(a)) && ctx.mapPins("p1").length === 1, "map to buy, marks are kept " + D().apps); D().apps.push("map"); again(); check(D().apps.includes("map"), "taken away only once");
// ---- 4) resources -> Coins
start(); inv = { Diamond: 12, "Iron Bar": 130, "Gold Coin": 50 }; D().coins = 0; ctx.openPhone("p1", "cash"); tick(500);
for (const w of ["ダイヤモンド", "200コイン", "所持 12", "所持 130", "換金"]) check(words().includes(w), w + " is on the screen " + words());
press("sell:0"); check(inv.Diamond === 11 && D().coins === 200, "one diamond"); press("n"); press("sell:0"); check(inv.Diamond === 1 && D().coins === 2200, "ten"); press("sell:0"); check(inv.Diamond === 0 && D().coins === 2400, "only what is there"); chat.length = 0; press("sell:0"); check(D().coins === 2400 && inv.Diamond === 0 && say(/ダイヤモンド を持っていません/), "nothing left");
press("n"); press("n"); press("sell:3"); check(inv["Iron Bar"] === 0 && D().coins === 2400 + 130 * 25, "all " + D().coins); check(inv["Gold Coin"] === 50, "Gold Coins stay"); check(db["p1" + ctx.PHONE_CONFIG.DB_COINS] === D().coins, "saved at once");
inv.Diamond = 7; tick(700); check(words().includes("所持 7"), "the screen follows the inventory " + words());
noRemove = true; let c = D().coins; press("sell:0"); check(D().coins === c && inv.Diamond === 7 && say(/換金していません/), "not taken: not paid"); noRemove = false; { const r = api.removeItemName; api.removeItemName = (p, n, a) => r(p, n, 2); press("sell:0"); api.removeItemName = r; } check(D().coins === c + 400 && inv.Diamond === 5, "paid is what was really taken " + (D().coins - c));
endless = true; c = D().coins; press("sell:0"); check(D().coins === c, "creative: endless items are worth nothing"); endless = false; refuse = { inventory: true }; press("sell:0"); check(D().coins === c, "the game does not count: nothing"); refuse = {};
press("page"); inv.Coal = 3; tick(700); press("sell:5"); check(inv.Coal === 0 && D().coins === c + 15, "second page");
D().lang = "en"; ctx.phoneRenderApp(ph()); tick(300); check(!/[\u3040-\u30ff\u4e00-\u9fff]/.test(tags().filter((t) => t.id && !/^__/.test(t.m.btnId || "")).map((t) => t.c.str).join("")) || /SELL/.test(words()), "English " + words()); check(!ph().overBudget && meshes.size < 100, "meshes " + meshes.size); ctx.closePhone("p1", true); check(!meshes.size, "closed: no mesh left");
{ const C = ctx.PHONE_CONFIG.CASH_ITEMS, B = [].concat(...ctx.BLOZON_CATS.map((q) => q.items)); for (const q of C) { const b = B.find((x) => x[0] === q[0]); check(!b || q[1] * b[1] * 2 < b[2], "cheaper than BLOZON: " + q[0]); } }

errors = errors.filter((e) => !/locked|no inventory/.test(e));
if (errors.length) { console.log("FAILED:\n" + [...new Set(errors)].slice(0, 30).join("\n")); process.exit(1); }
console.log("[cash_test] OK");
