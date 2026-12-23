// phone/test/pc_test.js - the computer: buying, placing, opening, every app in both languages, meshes, saving, earning.
//   node build.js && node test/pc_test.js        (FILE=... tests another file, for example the min file)
const fs = require("fs"), path = require("path"), vm = require("vm");
const code = fs.readFileSync(process.env.FILE || path.join(__dirname, "..", "dist_world_code.js"), "utf8");
let n0 = 0, clock = 1766000000000, nextId = 1, errors = [], chat = [], db = {}, lobby = {}, meshes = new Map(), hud = {}, most = 0;
const pos = {}, facing = {}, held = {}, bag = {}, view = {}, WORLD = new Map(), names = { p1: "Taro", p2: "Hanako_22", p3: "Ken" };
const face = (p) => facing[p] || [0, -0.5, 0.866];
const long = (v) => { if (typeof v === "string" && Buffer.byteLength(v) > 1000) throw new Error("Argument too large: " + v.length); };
const api = {
  attemptCreateMeshEntity(kind, o) { if (meshes.size >= 400) return null; const id = nextId++; meshes.set(id, { kind, o, pos: null, set: {}, seen: {}, everyone: true }); most = Math.max(most, meshes.size); return id; },
  setPosition(id, x, y, z) { if (![x, y, z].every(Number.isFinite)) throw new Error("NaN"); meshes.get(id).pos = [x, y, z]; },
  setEntityRotation() {}, getEntityRotation: () => [0, 0, 0], deleteMeshEntity(id) { if (!meshes.delete(id)) throw new Error("delete missing " + id); },
  setTargetedPlayerSettingForEveryone(id, k, v) { if (k === "canSee") meshes.get(id).everyone = v; },
  setOtherEntitySetting(p, id, k, v) { const m = meshes.get(id); if (!m) return; if (k === "canSee") m.seen[p] = v; else m.set[k] = v; }, getOtherEntitySetting: () => null,
  getPlayerDbValue: (p, k) => (db[p + k] === undefined ? null : db[p + k]), setPlayerDbValue(p, k, v) { long(v); db[p + k] = v; },
  getLobbyDbValue: (k) => (lobby[k] === undefined ? null : lobby[k]), setLobbyDbValue(k, v) { long(v); lobby[k] = v; }, getPlayerDbId: (p) => "DB_" + p,
  sendMessage(p, t) { chat.push(p + ": " + (typeof t === "string" ? t : JSON.stringify(t))); }, broadcastMessage(t) { chat.push("all: " + t); }, getEntityName: (p) => names[p], getPlayerIds: () => Object.keys(pos), getPosition: (p) => pos[p].slice(),
  getPlayerFacingInfo: (p) => ({ camPos: [pos[p][0], pos[p][1] + 1.6, pos[p][2]], dir: face(p) }), getHeldItem: (p) => held[p] || null, setBlock() {}, configureShopCategory() {}, createShopItem() {},
  giveItem(p, t, n, a) { (bag[p] = bag[p] || []).push({ name: t, amount: n, attributes: a }); }, getItemSlot: (p, i) => (bag[p] || [])[i] || null,
  getBlock: (x, y, z) => WORLD.get(x + "," + y + "," + z) || (y >= 5 ? "Air" : "Grass Block"), getMobIds: () => [], getHealth: () => 100, isPlayerCrouching: () => false,
  getClientOption: (p, k) => (k === "playerZoom" ? 0 : null), setCameraZoom() {}, setCameraDirection(p, d) { facing[p] = d.slice(); },
  setClientOption(p, k, v) { if (k === "gameCamera") view[p] = v; if (k === "RightInfoText") hud[p] = v; }, playSound() {}, getEntityType: () => "Player", getPlayerCosmetic: () => null
};
let ctx;
process.on("uncaughtException", (e) => { console.log("STOPPED: " + e.stack.split("\n").slice(0, 5).join("\n") + "\n" + [...new Set(errors)].slice(0, 40).join("\n")); process.exit(1); });
const boot = () => { ctx = { api, Math, Date: { now: () => clock }, console, JSON, PHONE_DEBUG: (e) => errors.push(e.stack || String(e)) }; vm.createContext(ctx); vm.runInContext(code, ctx); };
const check = (c, l) => { if (!c) errors.push("CHECK FAILED: " + l); };
const tick = (ms) => { for (let t = 0; t < ms; t += 50) { clock += 50; ctx.tick(50); } }, skip = (ms) => { clock += ms; tick(100); };
const ph = (p) => ctx.PHONES[p || "p1"], D = (p) => ctx.PPD[p || "p1"], C = (p) => ctx.PCD(p || "p1"), S = (a, p) => ph(p).appState["pc:" + a];
const all = (p) => ph(p).content.concat(ph(p).chrome).map((id) => ctx.PMESH[id]), has = (b, p) => all(p).some((m) => m.btnId === b);
const tags = (p) => ph(p).content.filter((id) => ctx.PMESH[id].isLabel && meshes.get(id).set.nameTagInfo).map((id) => { const m = ctx.PMESH[id], c = meshes.get(id).set.nameTagInfo.content; return { s: c.map((q) => q.str || "").join(""), em: c.reduce((n, q) => n + (q.icon ? 1.1 : ctx.snsEm(q.str || "")), 0), x: m.lx / ph(p).S, y: m.ly / ph(p).S, size: m.size }; });
const sees = (s, p) => tags(p).some((t) => t.s.indexOf(s) >= 0), says = (r, from) => chat.slice(from || 0).some((c) => r.test(c));
const press = (b, p) => { p = p || "p1"; tick(350); check(ph(p) && has(b, p), "button " + b + " in " + (ph(p) && ph(p).app)); if (ph(p)) ctx.phonePressBtn(p, b); if (ph(p)) healthy(p, b); };
const go = (a, p) => { ctx.phoneOpenApp(p || "p1", "pc:" + a); healthy(p || "p1", a); };
const EMOJI = /[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u{2B00}-\u{2BFF}]/u;
// after every click: budget, private, texts inside the screen and not on each other, every button has a text
function healthy(p, what) {
  const h = ph(p); if (!h || !h.pc) return; what = h.app + " " + what;
  const boxes = ctx.phoneBoxes(h); check(boxes <= 99 && !h.overBudget && h.nLabels <= ctx.PC_LABELS, what + ": boxes " + boxes + " over " + h.overBudget + " labels " + h.nLabels);
  let n = 0; for (const k in ctx.PHONES) { const q = ctx.PHONES[k]; n += q.content.length + q.chrome.length + (q.lit ? 1 : 0); } for (const k in ctx.PC_MODELS) n += ctx.PC_MODELS[k].ids.length;
  check(meshes.size === n && ctx.PMESH_COUNT === n, what + ": meshes " + meshes.size + " of " + n + " count " + ctx.PMESH_COUNT);
  for (const id of h.content.concat(h.chrome)) { const m = meshes.get(Number(id)); if (m.everyone !== false || m.seen[p] !== true || Object.keys(m.seen).length !== 1) { check(false, what + ": somebody else sees the screen"); break; } }
  const T = tags(p);
  for (const t of T) {
    check(!/undefined|NaN|\[object|null/.test(t.s), what + ": text " + t.s); check(!EMOJI.test(t.s), what + ": emoji " + t.s);
    check(Math.abs(t.x) + t.em * t.size / 2 < 0.93 && t.y < 0.52 && t.y > -0.52, what + ": text leaves the screen: " + t.s + " " + (Math.abs(t.x) + t.em * t.size / 2).toFixed(3)); check(t.size > 0.026, what + ": small text " + t.s + " " + t.size.toFixed(3));
  }
  for (let i = 0; i < T.length; i++) for (let j = 0; j < i; j++) { const a = T[i], b = T[j]; if (Math.abs(a.y - b.y) < (a.size + b.size) * 0.42 && Math.abs(a.x - b.x) < (a.em * a.size + b.em * b.size) * 0.47) check(false, what + ": texts on each other: " + a.s + " / " + b.s); }
  for (const b of new Set(all(p).map((m) => m.btnId).filter((b) => b && b !== "photo"))) {
    const m = all(p).filter((q) => q.btnId === b).sort((x, y) => y.lw * y.h - x.lw * x.h)[0], s = h.S;
    check(T.some((t) => Math.abs(t.x - m.lx / s) < m.lw / s / 2 + 0.01 && Math.abs(t.y - m.ly / s) < m.h / s / 2 + 0.06 && /[^\s\ue000-\uefff]/.test(t.s)), what + ": button without text " + b);
    for (const c of new Set(all(p).map((q) => q.btnId).filter((c) => c && c < b && c !== "photo" && b !== "photo"))) { const o = all(p).filter((q) => q.btnId === c).sort((x, y) => y.lw * y.h - x.lw * x.h)[0]; if (Math.abs(o.lx - m.lx) < (o.lw + m.lw) / 2 - 0.004 && Math.abs(o.ly - m.ly) < (o.h + m.h) / 2 - 0.004) check(false, what + ": buttons on each other " + b + " / " + c); }
  }
}
const join = (p, lang) => { pos[p] = pos[p] || [0.5 + 20 * (Number(p[1]) - 1), 5, 0.5]; if (db[p + "phone_lang_ok"] === undefined) { db[p + "phone_lang_ok"] = true; db[p + "phone_far"] = "on,0,2"; db[p + "casino_lang"] = lang || "jp"; db[p + "phone_letters"] = "off"; } ctx.onPlayerJoin(p); D(p).lang = lang || D(p).lang; if (D(p).apps.indexOf("blozon") < 0) D(p).apps.push("blozon"); ctx.phoneTextCfg(p).on = true; };
const leave = (p) => { ctx.onPlayerLeave(p); delete pos[p]; };
const cmd = (p, c) => ctx.playerCommand(p, c), click = (p, id) => { tick(400); return ctx.onPlayerAttemptAltAction(p, 0, 0, 0, "Air", id === undefined ? null : id); };
const laps = (p) => (bag[p] || []).filter((i) => i.attributes && i.attributes.customDisplayName === "Laptop");
const model = (p) => ctx.PC_MODELS[p] && ctx.PC_MODELS[p].ids;
const photo = (p, i) => { const px = [], w = 48, h = 32; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px.push(y < 14 + 3 * Math.sin(x / 5 + i) ? [110 + i * 20, 180, 235] : y < 20 ? [90, 150 - i * 20, 70] : [140, 110, 70 + i * 20]); const q = ctx.camPack(px); ctx.photoAdd(p, { id: "ph" + i, w, h, filter: "NORMAL", mode: "PHOTO", zoom: 1, subjects: [], dist: [], pos: [0, 5, 0], time: clock - i * 60000, pal: q.pal, px: q.px, real: { o: [0, 6, 0], d: [0, 0, 1], f: 70 } }); };


// ---- 1) buying in BLOZON with Coins, both computers --------------------------------------------------
boot(); join("p1", "jp"); join("p2", "en");
{
  D().coins = 5000; let n = chat.length;
  cmd("p1", "pc"); check(!ph() && says(/BLOZON/, n), "no PC yet: the way to the shop");
  cmd("p1", "pc place"); check(!model("p1"), "nothing to place");
  const cat = ctx.BLOZON_CATS.findIndex((c) => c.id === "PC SHOP"), L = ctx.BLOZON_CATS[cat].items, prices = { d: 1500, l: 2500 };
  ctx.openPhone("p1", "blozon"); let coins = 5000;
  for (const i of [0, 1]) {
    tick(400); ctx.phonePressBtn("p1", "cat:" + cat); tick(400); check(tags().some((t) => /PCショップ/.test(t.s)), "PC SHOP is in BLOZON"); ctx.phonePressBtn("p1", "see:" + i); tick(400);
    check(tags().some((t) => /デスクトップPC|ノートPC/.test(t.s)), "the item"); n = chat.length; ctx.phonePressBtn("p1", "buy"); tick(400); coins -= prices[L[i][5]];
    check(D().coins === coins && ctx.pcHas("p1", L[i][5]), L[i][5] + " bought: " + D().coins); check(!model("p1"), "not placed by itself");
  }
  check(says(/pc place/) && laps("p1").length === 1, "the way to place it, the Laptop in the inventory");
  ctx.phonePressBtn("p1", "buy"); tick(400); check(D().coins === coins && laps("p1").length === 1, "it is not paid or given twice");
  ctx.closePhone("p1"); D().coins = 10; ctx.PPD.p2.coins = 100; ctx.openPhone("p2", "blozon"); tick(400); ctx.phonePressBtn("p2", "cat:" + cat); tick(400); ctx.phonePressBtn("p2", "see:0"); tick(400); ctx.phonePressBtn("p2", "buy"); tick(300);
  check(!ctx.pcHas("p2", "d") && D("p2").coins === 100, "too poor"); ctx.closePhone("p2");
}
// ---- 2) the desktop in the world: seen by all, private screen, placing again, putting away ------------------
{
  D().coins = 20000; cmd("p1", "pc place"); check(model("p1") && model("p1").length === 8 && C().at, "it stands there"); const a = C().at.slice();
  for (const id of model("p1")) { const m = meshes.get(id); check(m.everyone === true && !m.seen.p2, "everybody sees the model"); check(m.o.interactable, "it can be clicked"); }
  check(Math.min(...model("p1").map((id) => meshes.get(id).pos[1])) === a[1], "on the ground " + a);
  click("p1", model("p1")[0]); tick(300); check(ph() && ph().pc === "d" && ph().app === "pc:home", "right click on the model opens the screen"); healthy("p1", "opened");
  check(model("p1").every((id) => meshes.get(id).seen.p1 === false), "the model is not in front of the own screen"); check(!ph("p2"), "only for the one who clicked");
  // one of the two at a time
  ctx.openPhone("p1", "home"); check(ph() && !ph().pc, "the phone closes the PC"); check(model("p1").every((id) => meshes.get(id).seen.p1 === true), "the model is back");
  cmd("p1", "pc"); check(ph() && ph().pc === "d", "/pc opens it"); cmd("p1", "phone"); check(ph() && !ph().pc, "/phone: phone instead of the PC"); ctx.closePhone("p1"); check(meshes.size === 8, "only the model is left " + meshes.size);
  // by looking at it, without the id of the mesh
  facing.p1 = (() => { const d = [a[0] - pos.p1[0], a[1] + 0.35 - pos.p1[1] - 1.6, a[2] - pos.p1[2]], l = Math.hypot(...d); return d.map((v) => v / l); })();
  click("p1"); check(ph() && ph().pc === "d", "by looking at it"); tick(400); click("p1"); delete facing.p1; ctx.closePhone("p1");
  // a guest without a PC: own account
  pos.p2 = pos.p1.slice(); D("p2").coins = 77; click("p2", model("p1")[1]); check(ph("p2") && ph("p2").pc === "d", "a guest can use it"); check(sees("77", "p2"), "with the own Coins"); for (const x of ctx.PC_APPS) go(x.id.slice(3), "p2"); check(!ctx.pcHas("p2", "d"), "still not the owner");
  pos.p2 = [60, 5, 60]; tick(700); check(!ph("p2"), "too far away: it closes"); pos.p2 = [20.5, 5, 0.5];
  cmd("p1", "pc remove"); check(!model("p1") && meshes.size === 0 && ctx.PMESH_COUNT === 0 && !C().at, "put away"); facing.p1 = [0.7, -0.5, 0.5]; cmd("p1", "pc place"); check(model("p1") && String(C().at) !== String(a), "somewhere else"); delete facing.p1;
  facing.p1 = [0, 0.9, 0.4]; const was = String(C().at); cmd("p1", "pc place"); check(String(C().at) === was && says(/置けません/), "not in the sky"); delete facing.p1;
}
// ---- 3) the laptop: the item, the battery ----------------------------------------------------------------
{
  cmd("p1", "pc remove"); held.p1 = laps("p1")[0]; click("p1"); check(ph() && ph().pc === "l", "right click with the Laptop"); check(sees("BAT 100%"), "battery"); check(/^[\ue000-\uefff]? ?NET +BAT/.test(ph().statText.replace(/^\s+/, "")), "status: " + ph().statText);
  skip(180000); tick(600); check(sees("BAT 90%") || sees("BAT 89%"), "3 minutes: 90 % " + ph().statText); healthy("p1", "battery"); ctx.closePhone("p1"); check(meshes.size === 0, "no meshes left"); skip(15000); check(ctx.pcBat("p1") >= 94 && ctx.pcBat("p1") < 97, "it charges " + ctx.pcBat("p1"));
  click("p1"); skip(1800000); tick(600); check(!ph() && says(/バッテリー/), "empty: it closes"); let n = chat.length; click("p1"); check(!ph() && says(/バッテリー/, n), "not without power"); skip(400000); click("p1"); check(ph() && sees("BAT 100%"), "full again");
  facing.p1 = [0, 0, 1]; ctx.closePhone("p1"); click("p1"); tick(500); check(ctx.phoneGazeOn(ph()), "looking at the screen"); click("p1"); check(ph(), "a click on the screen beside the buttons does not close it"); ctx.closePhone("p1"); delete facing.p1; held.p2 = laps("p1")[0]; n = chat.length; click("p2"); check(!ph("p2") && says(/PC SHOP/, n), "somebody else's laptop"); delete held.p2;
}
// ---- 4) every screen in both languages ----------------------------------------------------------------------
for (const lang of ["jp", "en"]) for (const kind of ["d", "l"]) {
  D().lang = lang; if (kind === "d") { cmd("p1", "pc place"); C().ud = [5, 5, 5, 5]; } else { C().ul = [3, 3, 3, 3]; } D().coins = 987654; C().bat = 100; C().bt = clock;
  ctx.pcOpen("p1", kind); healthy("p1", "home"); press("start"); check(has("cfg") && has("__close") && ctx.PC_APPS.every((a) => has("go:" + a.id)), "start menu"); check(tags().some((t) => (lang === "jp" ? /電源を切る/ : /POWER OFF/).test(t.s)), "power off"); press("start");
  if (!ctx.photosOf("p1").length) for (let i = 0; i < 3; i++) photo("p1", i);
  for (const a of ctx.PC_APPS) {
    const id = a.id.slice(3); if (!has("go:" + a.id)) press("min"); press("go:" + a.id); check(ph().app === a.id && has("min") && has("shut"), id + " is a window"); tick(1500); healthy("p1", id + " after a while");
    const seen = {}; for (const b of [...new Set(all().map((m) => m.btnId))].filter((b) => b && /^(tab:(?!text)|sel:|line|qty|wall:|bar:|kind:|k:|f:|cat$|job:)/.test(b))) { if (seen[b]) continue; seen[b] = 1; if (has(b)) press(b); tick(300); if (id === "work" && S("work").job !== null && S("work").job !== undefined) { press("quit"); D().workAt = 0; tick(1000); go("work"); } }
    if (id !== "mine") for (const b of ["tab:up", "tab:stats", "tab:pic"]) if (has(b)) press(b);
  }
  press("min"); check(ph().app === "pc:home", "_ goes to the desktop"); check(S("home") && ph().appState.tabs.length === 7, "7 windows are open"); press("go:pc:tube"); press("shut"); check(ph().appState.tabs.indexOf("pc:tube") < 0 && ph().app === "pc:home", "X closes a window");
  press("start"); press("cfg"); check(ph().app === "pc:files" && has("wall:2"), "PC SETTINGS"); press("start"); press("__close"); check(!ph() && says(/\[PC\] /, chat.length - 1), "POWER OFF " + chat[chat.length - 1]);
}
D().lang = "jp"; C().ud = [0, 0, 0, 0]; C().ul = [0, 0, 0, 0];
// ---- 5) Trade Pro: the stocks of the phone -----------------------------------------------------------------------
{
  D().coins = 10000; ctx.pcOpen("p1", "d"); go("trade"); S("trade").qty = 0; S("trade").line = false; go("trade"); press("sel:0"); const p = ctx.stockPrice(ctx.STOCKS[0].id); press("buy:0"); check(D().coins === 10000 - p && ctx.stockHold("p1", ctx.STOCKS[0].id).q === 1, "bought one"); press("buy:0");
  press("all"); check(D().coins === 10000 && ctx.stockHold("p1", ctx.STOCKS[0].id).q === 0, "sold all " + D().coins); press("line"); const v = ctx.STOCK_STATE.version; tick(ctx.STOCK_TICK_MS + 1500); check(ctx.STOCK_STATE.version > v && S("trade").ver === ctx.STOCK_STATE.version, "the chart follows the prices"); healthy("p1", "new prices");
}
// ---- 6) Work Terminal: all three jobs, pay with the bonus, the pause -------------------------------------------------
{
  C().ud = [5, 0, 0, 5]; const pay = ctx.pcPay("p1"); check(Math.abs(pay - 1.75) < 1e-9, "bonus " + pay); D().workAt = 0;
  for (const j of [0, 1, 2]) {
    go("work"); D().workAt = 0; go("work"); const bank = D().bank; press("job:" + j);
    for (let r = 0; r < 60 && S("work").job === j; r++) { const s = S("work"); if (j === 0) press("k:" + s.code.charAt(s.got.length)); else if (j === 1) press("b:" + s.bad); else press("k:" + s.pin); }
    check(D().bank === bank + Math.round(ctx.PC_JOBS[j][3] * pay), "job " + j + " paid " + (D().bank - bank)); check(!ctx.APP_REGISTRY["pc:work"].onClick("p1", "job:0", ctx.makeUI(ph())), "a pause after it");
  }
  D().workAt = 0; go("work"); let bank = D().bank; press("job:0"); tick(26000); check(!S("work").job && S("work").job !== 0 && D().bank === bank, "too slow: no pay"); D().workAt = 0; go("work"); press("job:1"); press("b:" + (S("work").bad + 1) % 4); check(S("work").job === null && D().bank === bank, "the wrong line");
}
// ---- 7) Crypto Miner: faster with better parts, half when closed, not more than its store ---------------------------------
{
  C().ud = [0, 0, 0, 0]; const h0 = ctx.pcHash("p1"); C().ud = [5, 5, 0, 0]; check(ctx.pcHash("p1") === 57 && h0 === 12, "hash rate"); C().pool = 0; go("mine"); press("on"); check(C().on, "on"); tick(60000); const a = C().pool; check(a > 5 && a < 6.3, "a minute open " + a);
  ctx.closePhone("p1"); tick(60000); const b = C().pool - a; check(b > 2.4 && b < 3.2, "a minute closed " + b); check(JSON.parse(db["p1phone_pc_v1"]).pool > a, "saved"); C().pool = 99.9; tick(30000); check(C().pool === 100, "the store is full"); ctx.pcOpen("p1", "d"); go("mine"); healthy("p1", "full");
  const bank = D().bank; press("take"); check(D().bank === bank + 100 && C().pool < 1, "collected"); press("on"); check(!C().on, "off"); check(C().inc[Math.floor(clock / 86400000)] >= 100, "income of today");
}
// ---- 8) PC Upgrade: desktop up to 5, laptop up to 3, the light of the case in the world ----------------------------------------
{
  C().ud = [0, 0, 0, 0]; C().ul = [0, 0, 0, 0]; ctx.pcModel("p1"); go("parts"); press("kind:d"); D().coins = 100; press("up:0"); check(C().ud[0] === 0 && D().coins === 100, "too poor"); D().coins = 100000; let spent = 0;
  for (let i = 0; i < 4; i++) for (let k = 0; k < 7; k++) { if (C().ud[i] < 5) spent += ctx.PC_PARTS[i][2] * ctx.PC_COST[C().ud[i]]; press("up:" + i); }
  check(String(C().ud) === "5,5,5,5" && D().coins === 100000 - spent, "all parts Lv5 for " + spent); check(model("p1").length === 10, "more light on the case " + model("p1").length);
  press("kind:l"); for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) press("up:" + i); check(String(C().ul) === "3,3,3,3", "laptop Lv3"); check(ctx.pcAds("p1") > 1.9 && ctx.pcAds("p1") < 2, "ads x" + ctx.pcAds("p1"));
}
// ---- 9) BloxTube: photo and video, title by chat, views, pay, watching, deleting --------------------------------------------------
{
  const L = ctx.photosOf("p1"); check(ctx.vidFromPhotos("p1", L), "a video"); tick(4000); check(ctx.vidsOf("p1").length === 1, "in the album"); go("tube"); press("tab:up"); check(ctx.snsIsVideo(ctx.pcMedia("p1")[S("tube").k]), "the newest first"); healthy("p1", "video");
  press("title"); check(ctx.onPlayerChat("p1", "お城ツアー") === false && S("tube").title === "お城ツアー" && sees("お城ツアー"), "the title from the chat"); n0 = S("tube").cat || 0; press("cat"); press("publish"); check(ctx.TUBE.length === 1 && ctx.TUBE[0].title === "お城ツアー" && ctx.TUBE[0].cat === (n0 + 1) % 6 && S("tube").tab === "mine", "published " + JSON.stringify([ctx.TUBE.length, ctx.TUBE[0] && ctx.TUBE[0].title, ctx.TUBE[0] && ctx.TUBE[0].cat, S("tube").tab]));
  press("tab:up"); press("publish"); check(ctx.TUBE.length === 1 && says(/次の投稿まで/), "not two at once"); skip(130000); press("k:1"); press("publish"); check(ctx.TUBE.length === 2 && !ctx.snsIsVideo(ctx.TUBE[0].m), "a photo too"); healthy("p1", "two videos");
  const v = ctx.TUBE[1], before = ctx.tubeViews(v); let bank = D().bank; skip(3600000); check(ctx.tubeViews(v) > before + 30, "views grow " + ctx.tubeViews(v)); if (!ph()) ctx.pcOpen("p1", "d"); tick(65000); check(D().bank > bank && v.paid > 0 && says(/広告収入/), "ads are paid " + (D().bank - bank)); bank = D().bank; tick(6000); check(D().bank - bank < 40, "not again and again");
  { const g = ctx.PCD("p2"), b2 = D("p2").bank; pos.p2 = pos.p1.slice(); click("p2", model("p1")[0]); ctx.photoAdd("p2", Object.assign({}, ctx.photosOf("p1")[0], { time: clock })); go("tube", "p2"); press("tab:up", "p2"); press("publish", "p2"); const w = ctx.TUBE[0]; check(w.by === ctx.snsWho("p2") && !g.d && !g.l, "a guest without a PC publishes"); w.more = 50; ctx.closePhone("p2"); tick(65000); check(D("p2").bank > b2, "and gets the ads " + (D("p2").bank - b2)); ctx.tubeDrop(w); if (!ph()) ctx.pcOpen("p1", "d"); }
  { ctx.pcModelEnd("p1"); tick(6000); check(model("p1"), "the model is made again when it was missing"); if (!ph()) ctx.pcOpen("p1", "d"); go("tube"); cmd("p1", "lang en"); tick(600); check(ph() && ph().pc && sees("MY VIDEOS"), "another language with the PC open"); healthy("p1", "lang"); cmd("p1", "lang jp"); tick(600); check(sees("自分の動画"), "and back"); }
  bank = v.more; pos.p2 = pos.p1.slice(); click("p2", model("p1")[0]); go("tube", "p2"); press("tab:watch", "p2"); press("i:1", "p2"); tick(4500); check(v.more === bank + 1 && says(/Hanako_22 さん/), "somebody watched it"); tick(5000); go("home", "p2"); go("tube", "p2"); tick(5000); check(v.more === bank + 1, "once per player"); check(!has("del", "p2"), "not somebody else's"); ctx.closePhone("p2");
  C().ads = 0; C().day = Math.floor(clock / 86400000); v.more += 5000; bank = D().bank; tick(65000); check(D().bank - bank === 2000 && C().ads === 2000, "the limit of a day " + (D().bank - bank)); bank = D().bank; tick(65000); check(D().bank === bank, "no more today"); skip(86400000); if (!ph()) ctx.pcOpen("p1", "d"); tick(65000); check(D().bank > bank, "but tomorrow");
  boot(); const p2 = pos.p2; join("p1"); join("p2"); check(ctx.tubeAll().length === 2 && ctx.TUBE[1].title === "お城ツアー" && ctx.TUBE[1].more > 5000 && ctx.snsIsVideo(ctx.TUBE[1].m), "still there after a restart " + JSON.stringify(ctx.TUBE.map((q) => [q.title, q.more, q.by, ctx.snsIsVideo(q.m)]))); ctx.phoneTextCfg("p1").on = true; void p2;
  check(model("p1") && String(C().ud) === "5,5,5,5" && C().l, "the PC too"); ctx.pcOpen("p1", "d"); go("tube"); press("tab:mine"); press("del"); check(ctx.TUBE.length === 2 && sees("本当に?"), "asks first"); press("del"); check(ctx.TUBE.length === 1, "deleted");
  for (let i = 0; i < 5; i++) { skip(130000); if (!ph()) ctx.pcOpen("p1", "d"); go("tube"); press("tab:up"); press("publish"); } check(ctx.tubeMine("p1").length === 3 && ctx.TUBE.length === 3, "three per player"); ctx.closePhone("p1");
}
// ---- 10) BLOXGRAM Web: post, like, reply, photo, video, real photo, analytics ------------------------------------------------------------
{
  D().sound = true; ctx.pcOpen("p1", "d"); go("web"); press("tab:text"); let n = ctx.snsStore().posts.length; check(ctx.onPlayerChat("p1", "PCから投稿しました") === false && ctx.snsStore().posts.length === n + 1, "a post by chat"); check(ph() && ph().pc, "the PC stays open"); tick(1500); check(sees("PCから投稿しました"), "it is in the list"); healthy("p1", "posted");
  const p = ctx.snsStore().posts[0]; press("like"); check(p.likes.length === 1 && sees("いいね 1"), "liked"); press("reply"); ctx.onPlayerChat("p1", "自分に返信"); tick(1200); check(p.replies.length === 1 && sees("自分に返信"), "a reply " + JSON.stringify(p.replies));
  skip(120000); press("tab:pic"); press("k:1"); press("only"); check(ctx.snsStore().posts.length === n + 2 && ctx.snsStore().posts[0].photo, "a photo"); healthy("p1", "photo"); tick(2500);
  ctx.closePhone("p1"); pos.p2 = pos.p1.slice(); D("p2").lang = "en"; ctx.phoneTextCfg("p2").on = true; click("p2", model("p1")[0]); go("web", "p2"); tick(2500); check(ctx.snsStore().posts[0].impressions >= 1, "an impression"); check(!has("del", "p2"), "not somebody else's post"); for (const t of ["hot", "views", "stats", "pic"]) press("tab:" + t, "p2"); ctx.closePhone("p2");
  skip(120000); ctx.pcOpen("p1", "d"); go("web"); press("tab:pic"); const vi = ctx.pcMedia("p1").findIndex((m) => ctx.snsIsVideo(m)); for (let i = 0; i < 20 && S("web").k !== vi; i++) press("k:1"); press("cap"); ctx.onPlayerChat("p1", "動画つきの長い投稿です。どうぞ最後まで見ていってください。よろしくお願いします。"); tick(1500); go("web"); press("tab:new"); check(ctx.snsVideo(ctx.snsStore().posts[0]), "a video"); tick(3000); healthy("p1", "video");
  press("tab:stats"); check(sees("総インプレッション") && sees("総いいね"), "analytics"); press("tab:new"); n = ctx.snsStore().posts.length; press("del"); press("del"); check(ctx.snsStore().posts.length === n - 1, "deleted"); 
  for (let i = 0; i < 6; i++) { const q = ctx.snsStore(); skip(60000); ctx.snsPost(i % 2 ? "p2" : "p1", "投稿その" + i, null); void q; } if (!ph()) ctx.pcOpen("p1", "d"); go("web"); press("p:4"); press("p:-4"); healthy("p1", "pages");
}
// ---- 11) Files: the photo as a real picture and back; settings -----------------------------------------------------------------------
{
  go("files"); S("files").tab = "files"; go("files"); const k = ctx.pcMedia("p1").findIndex((m) => !ctx.snsIsVideo(m)); for (let i = 0; i < 20 && S("files").k !== k; i++) press("f:" + (S("files").k + 1));
  if (has("photo")) { tick(400); ctx.phonePressBtn("p1", "photo"); tick(1500); check(view.p1 && view.p1.mode === "fixed" && !ph(), "the real photo on the full screen"); for (let i = 0; i < 6 && !ph(); i++) { click("p1"); tick(1200); } check(ph() && ph().app === "pc:files" && ph().pc, "and back to the PC " + (ph() && ph().app)); } else check(false, "no photo button");
  if (!ph()) ctx.pcOpen("p1", "d"); press("start"); press("cfg"); press("wall:3"); press("bar:2"); check(JSON.parse(db["p1phone_pc_v1"]).wall === 3 && C().bar === 2, "saved"); press("gone"); check(!C().at && !model("p1"), "put away in the settings"); check(!ph(), "and the screen closes"); check(meshes.size === 0 && ctx.PMESH_COUNT === 0, "nothing is left " + meshes.size);
}
// ---- 12) leaving and stopping: no meshes, saved, and the phone still works ---------------------------------------------------------------
{
  cmd("p1", "pc place"); ctx.pcOpen("p1", "d"); go("trade"); leave("p1"); check(meshes.size === 0 && ctx.PMESH_COUNT === 0 && !ctx.PC_MODELS.p1, "all gone with the player " + meshes.size); join("p1"); check(model("p1"), "back with the player"); bag.p1 = []; leave("p1"); join("p1"); check(laps("p1").length === 1, "a lost Laptop comes back");
  ctx.pcOpen("p1", "l"); C().pool = 42; ctx.onClose(); check(meshes.size === 0, "nothing is left when the world stops " + meshes.size); check(JSON.parse(db["p1phone_pc_v1"]).pool === 42, "saved when the world stops");
  boot(); join("p1", "jp"); ctx.openPhone("p1", "home"); tick(500); check(ph() && !ph().pc && ctx.APP_ORDER.every((a) => a.indexOf("pc:") < 0), "the phone as before"); check(ctx.openPhone("p1", "bank") && ph().app === "bank", "bank"); ctx.closePhone("p1");
}
check(chat.every((c) => !EMOJI.test(c)), "no emoji in the chat: " + chat.filter((c) => EMOJI.test(c)).slice(0, 3)); check(chat.every((c) => !/undefined|NaN/.test(c)), "chat: " + chat.filter((c) => /undefined|NaN/.test(c)).slice(0, 3)); check(EMOJI.test("\u{1F600}") && !EMOJI.test("[X] 閉じる"), "the emoji check works");
errors.push(...(ctx.PHONE_ERRORS || []));
console.log(errors.length ? [...new Set(errors)].slice(0, 60).join("\n") + "\nFAILED " + errors.length : "pc_test OK, most meshes at once: " + most);
process.exit(errors.length ? 1 : 0);
