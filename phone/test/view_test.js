// phone/test/view_test.js - text on its button from every angle, Gold Coin wallet, BLOZON pictures, full view camera.
//   node build.js && node test/view_test.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const code = fs.readFileSync(path.join(__dirname, "..", "dist_world_code.js"), "utf8");
let clock = 1766000000000, nextId = 1, errors = [], chat = [], db = {}, opt = {}, optLog = [], sounds = [], meshes = new Map(), WORLD = new Map();
let pos = { p1: [0.5, 5, 0.5] }, facing = { p1: [0, 0, 1] }, crouch = false, hp = 100, refuse = {}, MAX = 999, inv = {}, noRemove = false, endless = false;
const TAG_UP = 0.455;                                      // how far a name tag floats above its mesh in the game
const api = {
  attemptCreateMeshEntity(kind, o) { const id = nextId++; meshes.set(id, { kind, o, pos: null, set: {} }); return id; },
  setPosition(id, x, y, z) { if (![x, y, z].every(Number.isFinite)) throw new Error("NaN"); meshes.get(id).pos = [x, y, z]; },
  setEntityRotation() {}, getEntityRotation: () => [0, 0, 0], deleteMeshEntity(id) { if (!meshes.delete(id)) throw new Error("delete missing " + id); },
  setTargetedPlayerSettingForEveryone() {}, setOtherEntitySetting(p, id, k, v) { if (meshes.has(id)) meshes.get(id).set[k] = v; }, getOtherEntitySetting: () => null,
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
db.p1phone_lang_ok = true; db.p1phone_lang = "jp"; db.p1phone_letters = "off"; db.p1phone_apps = JSON.stringify(["map", "bank", "casino", "camera", "gallery", "store", "settings", "blozon", "calc"]); db.p1phone_apps_ver = 1;

// ---- 1) old money of the phone is put away, the wallet is the item
db.p1casino_coins = 5000; db.p1phone_bank = 700; inv["Gold Coin"] = 120;
db.p1phone_text = JSON.stringify({ on: true, k: 0.005, up: 0.3, mode: 1, seen: 2 });          // saved by the version before
boot(); const bankKey = "p1" + ctx.PHONE_CONFIG.DB_BANK, coinKey = "p1" + ctx.PHONE_CONFIG.DB_COINS, langKey = "p1" + ctx.PHONE_CONFIG.DB_LANG;
db = Object.assign({}, db); delete db.p1phone_coins_old; db[coinKey] = 5000; db[bankKey] = 700; db[langKey] = "jp"; db["p1" + ctx.PHONE_CONFIG.DB_CHIPS] = 40;
ctx.onPlayerJoin("p1"); tick(200);
check(D().coins === 120 && D().bank === 0 && ctx.PHONE_HOOKS.getChips("p1") === 0, "wallet = item " + D().coins + " " + D().bank);
{ const o = JSON.parse(db.p1phone_coins_old); check(o.coins === 5000 && o.bank === 700 && o.chips === 40, "backup of the old money " + db.p1phone_coins_old); }
check(chat.some((c) => /Gold Coin/.test(c) && /保管/.test(c)), "the player is told");
D().coins -= 20; check(inv["Gold Coin"] === 100 && D().coins === 100, "paying takes the item");
D().coins += 50; check(inv["Gold Coin"] === 150, "a win gives the item");
D().coins += 1000; check(inv["Gold Coin"] === MAX && D().bank === 151 && chat.some((c) => /銀行に入れました/.test(c)), "no room: the rest goes to the bank " + D().bank);
noRemove = true; D().coins -= 100; check(D().coins === MAX - 100 && inv["Gold Coin"] === MAX, "the game does not take them: still spent"); noRemove = false; errors = errors.filter((e) => !/locked/.test(e));
D().coins -= 99; check(inv["Gold Coin"] === MAX - 199 && D().coins === MAX - 199 && !D().coinOwed, "and taken with the next payment");
ctx.savePhoneData("p1"); check(db[coinKey] === 5000 && db[langKey] === "jp", "old value stays, language saved");
endless = true; D().coins -= 500; check(D().coins === 1000000, "creative: endless"); endless = false;
// the marketplace pays while BANK is open
ctx.openPhone("p1", "bank"); tick(400); inv["Gold Coin"] = 333; tick(700);
check(D().coins === 333 && /333/.test(String(opt.RightInfoText && opt.RightInfoText.map ? opt.RightInfoText.map((s) => s.str).join("") : opt.RightInfoText)), "HUD follows the marketplace");
press("dep:all"); check(inv["Gold Coin"] === 0 && D().bank === 151 + 333, "deposit all " + D().bank); press("wd:100"); check(inv["Gold Coin"] === 100, "withdraw");

// ---- 2) labels stand on their button from every angle, white letters
check(Math.abs(ctx.phoneTextCfg("p1").up - TAG_UP) < 1e-9, "saved value of the old version corrected " + ctx.phoneTextCfg("p1").up);
ctx.savePhoneText("p1"); check(JSON.parse(db.p1phone_text).up === TAG_UP && JSON.parse(db.p1phone_text).v === 2, "corrected once");
const project = (e, p) => { const q = [p[0] - e[0], p[1] - e[1], p[2] - e[2]], l = Math.hypot(...q); return q.map((v) => v / l); };
for (const f of [[0, 0, 1], [0.6, 0.35, 0.7], [-0.7, -0.45, 0.3], [0.2, 0.75, -0.6]]) for (const app of ["calc", "gallery", "casino", "blozon", "home"]) {
  const l = Math.hypot(...f); facing.p1 = f.map((v) => v / l);
  ctx.openPhone("p1", app); tick(2500);
  const e = [pos.p1[0], pos.p1[1] + 1.6, pos.p1[2]], T = tags();
  check(T.length > 2, "labels in " + app);
  for (const t of T) {
    const a = project(e, [t.at[0], t.at[1] + TAG_UP + 0.42 * parseFloat(t.c.style.fontSize) * 0.005, t.at[2]]), b = project(e, [t.m.wx, t.m.wy, t.m.wz]);
    const off = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    check(off < 0.006, app + " text off its button by " + off.toFixed(3) + " at " + f);
    if (t.c.str) check(ctx.pLum(t.c.style.color) > 110, "readable color " + t.c.str + " " + t.c.style.color);
  }
}
facing.p1 = [0, 0, 1];

// ---- 3) BLOZON: real pictures, page of an item, refund
inv = { "Gold Coin": 900 }; MAX = 100000;
for (let c = 0; c < ctx.BLOZON_CATS.length; c++) {
  ctx.openPhone("p1", "blozon"); ph().appState.blozon.cat = c; ctx.phoneRenderApp(ph()); tick(300);
  const want = ctx.BLOZON_CATS[c].items.map((i) => i[0]), T = tags();
  check(want.every((n) => T.some((t) => t.c.icon === n)), "pictures of " + ctx.BLOZON_CATS[c].id + " " + T.map((t) => t.c.icon || t.c.str).join("|"));
  check(T.every((t) => t.c.icon || !/\.\.$/.test(t.c.str)), "names complete: " + T.map((t) => t.c.str).join("|"));
  check(ph().chrome.length + ph().content.length < 99 && !ph().overBudget, "budget " + (ph().chrome.length + ph().content.length));
}
ctx.openPhone("p1", "blozon"); press("see:0"); tick(200);
{ const i = tags().find((t) => t.c.icon === "Iron Sword"); check(i && parseFloat(i.c.style.fontSize) > 40, "big picture"); }
press("buy"); check(!inv["Iron Sword"] && inv["Gold Coin"] === 900, "too expensive");
inv["Gold Coin"] = 50000; tick(600); press("buy"); check(inv["Iron Sword"] === 1 && inv["Gold Coin"] === 48500, "bought " + JSON.stringify(inv));
refuse["Iron Sword"] = true; press("buy"); check(inv["Gold Coin"] === 48500, "refused: refund"); refuse = {};
press("list"); ph().appState.blozon.cat = 2; press("see:0"); MAX = 4; { const real = api.giveItem; api.giveItem = (p, n, a) => { if (n === "Gold Coin") { inv[n] += a; return a; } return real(p, n, a); }; press("buy"); api.giveItem = real; }
check(inv["Iron Bar"] === 4 && inv["Gold Coin"] === 48500 - 600, "4 of 10 fit: 60 % back " + inv["Gold Coin"]); MAX = 100000;
ctx.phoneTextCfg("p1").on = false; ctx.phoneRenderApp(ph()); check(tags().length === 4 && tags().some((t) => t.c.icon === "Iron Bar"), "picture without screen text too");
ctx.closePhone("p1", true);

// ---- 4) camera in full view
opt = {}; optLog = [];
const V = () => ctx.CAM_VIEW.p1, text = () => (opt.middleTextLower || []).map ? (opt.middleTextLower || []).map((s) => s.str).join("") : opt.middleTextLower;
const click = (alt) => { tick(350); if (alt) ctx.onPlayerAltAction("p1", 0, 0, 0, null, null); else ctx.onPlayerClick("p1", false, 0, 0, 0, null, null); };
const clean = () => !V() && opt.middleTextLower === "" && !opt.touchscreenActionButton && !opt.cameraTint && (!opt.gameCamera || opt.gameCamera.mode === "default") && !db.p1phone_cam_view && !db.p1phone_cam_hint;
ctx.openPhone("p1", "home"); press("__app:camera"); tick(200);
check(V() && !ph() && !meshes.size && /左クリック: 撮影/.test(text()) && opt.touchscreenActionButton === "撮影", "CAMERA: the phone goes away, the controls are shown " + text());
check(ctx.onPlayerAttemptBreakBlock("p1") === "preventChange" && ctx.onPlayerAttemptAltAction("p1", 0, 0, 0, null, null) === "preventAction", "nothing breaks or opens"); 
tick(500); click(false); check(sounds.includes(ctx.PHONE_CONFIG.CAM_SOUND_SHUTTER) && V() && opt.cameraTint, "photo at once, the view stays"); tick(200); check(!opt.cameraTint, "flash is short");
check(!optLog.some((o) => o[0] === "gameCamera"), "no camera takeover for a photo"); tick(6000);
{ const p = ctx.getPlayerPhotos("p1")[0]; check(p && p.mode === "PHOTO" && p.zoom === 1 && Math.abs(p.real.d[2] - 1) < 1e-6 && Math.abs(p.real.f - ctx.PHONE_CONFIG.CAM_FOV) < 0.2 && p.real.o[1] === 6.6, "photo = the view " + JSON.stringify(p && p.real)); }
click(true); check(V().zoom === 1.5 && opt.gameCamera.mode === "follow" && opt.gameCamera.fov < 60 && /1.5x/.test(text()), "right click: zoom " + text());
ctx.onPlayerAltAction("p1", 0, 0, 0, null, null); clock += 60; ctx.onPlayerAltAction("p1", 0, 0, 0, null, null); clock += 60; ctx.onPlayerAltAction("p1", 0, 0, 0, null, null); check(V().zoom === 1.5, "holding it is one step");
for (let i = 0; i < 4; i++) click(true); check(V().zoom === 1 && opt.gameCamera.mode === "default", "after the last step: normal");
// menu
crouch = true; tick(100); check(!V() && ph() && ph().app === "cammenu", "crouch: menu"); check(clean(), "view given back " + JSON.stringify(opt)); crouch = false;
for (const on of [true, false]) for (const lang of ["jp", "en"]) { ctx.phoneTextCfg("p1").on = on; D().lang = lang; ctx.phoneRenderApp(ph()); tick(200); check(!ph().overBudget && ph().chrome.length + ph().content.length < 99, "menu budget"); if (on) check(tags().every((t) => !/\.\.$/.test(t.c.str)), "menu words " + tags().map((t) => t.c.str).join("|")); }
D().lang = "jp"; ctx.phoneRenderApp(ph());
press("filter"); press("timer"); press("zoom"); check(ctx.camSet("p1").filter === "MONO" && ctx.camSet("p1").timer === 3, "settings"); press("go");
check(V() && V().zoom === 1.5 && !ph(), "back to the view with this zoom"); tick(500);
click(false); check(V().count && /撮影まで 3/.test(text()), "timer runs " + text()); tick(1100); check(/撮影まで 2/.test(text()), "counts"); click(false); check(!V().count, "click stops it");
click(false); tick(3200); check(!V().count, "timer done"); tick(6000); check(ctx.getPlayerPhotos("p1").length === 2 && ctx.getPlayerPhotos("p1")[0].filter === "MONO" && ctx.getPlayerPhotos("p1")[0].zoom === 1.5, "timer photo");
// selfie
ctx.camSet("p1").timer = 0; crouch = true; tick(100); crouch = false; press("selfie"); check(V().mode === "SELFIE" && opt.gameCamera.mode === "fixed" && opt.gameCamera.position[2] > 1.5 && opt.gameCamera.lookDirection[2] < -0.9, "selfie: camera in front of the face");
tick(500); click(false); tick(6000); { const p = ctx.getPlayerPhotos("p1")[0]; check(p.mode === "SELFIE" && p.subjects[0] === "Taro" && p.real.who.length === 1, "you are in the picture " + JSON.stringify(p.subjects)); }
pos.p1 = [0.5, 5, 2.5]; tick(100); check(opt.gameCamera.position[2] > 3.4, "comes along when walking"); click(true); check(V().mode === "PHOTO" && opt.gameCamera.mode === "default", "right click ends the selfie");
// every way out gives the view back
hp = 80; tick(100); check(clean() && !ph(), "hurt: closed"); 
for (const way of ["phone", "leave", "close", "reload"]) {
  hp = 100; ctx.playerCommand("p1", "/phone camera"); tick(500); click(true); check(V() && V().zoom === 1.5, "open for " + way);
  if (way === "phone") { ctx.playerCommand("p1", "/phone"); check(ph() && ph().app === "home", "/phone: home"); ctx.closePhone("p1", true); }
  if (way === "leave") { ctx.onPlayerLeave("p1"); check(clean(), "leave"); ctx.onPlayerJoin("p1"); }
  if (way === "close") ctx.onClose();
  if (way === "reload") { boot(); ctx.onPlayerJoin("p1"); }
  check(clean(), "view given back: " + way + " " + JSON.stringify(opt)); tick(300);
}
// the game refuses the zoom camera or the styled text
refuse = { gameCamera: true }; ctx.openPhone("p1", "camera"); tick(500); click(true); check(V() && V().zoom === 1.5, "zoom refused: the photo is still magnified"); click(false); tick(6000); check(ctx.getPlayerPhotos("p1")[0].zoom === 1.5, "photo without lens"); refuse = {}; ctx.camViewClose("p1");
errors = errors.filter((e) => !/refused gameCamera|unknown item/.test(e));
while (ctx.camLeft("p1")) { ctx.openPhone("p1", "camera"); tick(500); click(false); tick(5000); }
click(false); check(/いっぱい/.test(text()), "album full is said " + text()); ctx.camViewClose("p1");
ctx.playerCommand("p1", "/cam_style phone"); ctx.openPhone("p1", "camera"); tick(300); check(ph() && ph().hollow, "/cam_style phone: finder in the phone"); ctx.closePhone("p1", true);

// ---- 5) without the item functions: own money, as before
refuse = { inventory: true }; db = { p1phone_lang_ok: true, p1phone_letters: "off" }; boot(); ctx.onPlayerJoin("p1"); check(D().coins === 1000, "own money " + D().coins); D().coins -= 100; check(D().coins === 900, "own money is spent");
errors = errors.filter((e) => !/refused inventory|no inventory/.test(e)); refuse = {};
// COIN_KEEP_OLD: the old money comes back once
db = { p1phone_lang_ok: true, p1phone_letters: "off", [coinKey]: 300, [bankKey]: 50 }; inv = {}; boot(); ctx.onPlayerJoin("p1"); check(D().bank === 0, "put away"); ctx.savePhoneData("p1");
for (let i = 0; i < 2; i++) { boot(); ctx.PHONE_CONFIG.COIN_KEEP_OLD = true; ctx.onPlayerJoin("p1"); check(D().bank === 350, "paid into the bank once " + D().bank); ctx.savePhoneData("p1"); }

if (errors.length) { console.log("FAILED:\n" + [...new Set(errors)].slice(0, 30).join("\n")); process.exit(1); }
console.log("view_test: all passed");
