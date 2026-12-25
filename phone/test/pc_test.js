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
  setOtherEntitySettings(p, id, o) { for (const k in o) this.setOtherEntitySetting(p, id, k, o[k]); }, setOtherEntitySetting(p, id, k, v) { const m = meshes.get(id); if (!m) return; if (k === "canSee") m.seen[p] = v; else m.set[k] = v; }, getOtherEntitySetting: () => null,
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
// every mesh really stands where the screen thinks it is, also the ones that were moved instead of made again (phoneKept), with its own words, and none is in the screen twice
function placed(p, what) {
  const h = ph(p), L = h.content.concat(h.chrome), bottom = ctx.PHONE_CONFIG.MESH_ANCHOR === "bottom"; if (ctx.phoneAttached(h)) return;
  check(new Set(L).size === L.length, what + ": a mesh is used twice");
  for (const id of L) { const m = ctx.PMESH[id], M = meshes.get(Number(id)); if (!m || !M || !M.pos) { check(false, what + ": lost mesh"); return; }
    const w = ctx.phoneToWorld(h.frame, m.lx, m.ly, m.lz), q = m.isLabel ? ctx.labelSpot(m, h) : w, y = bottom && !m.mid ? q[1] - m.h / 2 : q[1];
    if (Math.hypot(M.pos[0] - q[0], M.pos[1] - y, M.pos[2] - q[2]) > 0.08 || Math.hypot(m.wx - w[0], m.wy - w[1], m.wz - w[2]) > 0.001) { check(false, what + ": not at its place " + (m.btnId || m.color || (m.txt && m.txt[0])) + " " + M.pos + " / " + q); return; }
    if (m.isLabel && !m.isIcon && m.txt && M.set.nameTagInfo) { const s = M.set.nameTagInfo.content.map((c) => c.str || "").join(""), t = m.txt[0].replace(/[\ue000-\uefff]/g, ""); if (s !== t) check(false, what + ": other words " + s + " / " + t); }
  }
}
// after every click: budget, private, texts inside the screen and not on each other, every button has a text
function healthy(p, what) {
  const h = ph(p); if (!h || !h.pc) return; what = h.app + " " + what; placed(p, what);
  const boxes = ctx.phoneBoxes(h) + h.nKeys; check(boxes <= 99 && !h.overBudget && h.nLabels <= ctx.PC_LABELS, what + ": boxes " + boxes + " over " + h.overBudget + " labels " + h.nLabels);
  let n = 0; for (const k in ctx.PHONES) { const q = ctx.PHONES[k]; n += q.content.length + q.chrome.length + (q.lit ? 1 : 0); } for (const k in ctx.PC_MODELS) n += ctx.PC_MODELS[k].ids.length; for (const k in ctx.OUTS) n += ctx.OUTS[k].chrome.length;
  check(meshes.size === n && ctx.PMESH_COUNT === n, what + ": meshes " + meshes.size + " of " + n + " count " + ctx.PMESH_COUNT);
  for (const id of h.content.concat(h.chrome)) { const m = meshes.get(Number(id)); if (m.everyone !== false || m.seen[p] !== true || Object.keys(m.seen).length !== 1) { check(false, what + ": somebody else sees the screen"); break; } }
  const T = tags(p);
  for (const t of T) {
    check(!/undefined|NaN|\[object|null/.test(t.s), what + ": text " + t.s); check(!EMOJI.test(t.s), what + ": emoji " + t.s);
    check(Math.abs(t.x) + t.em * t.size / 2 < 0.93 && t.y < 0.52 && t.y > -0.52, what + ": text leaves the screen: " + t.s + " " + (Math.abs(t.x) + t.em * t.size / 2).toFixed(3)); check(t.size > 0.026, what + ": small text " + t.s + " " + t.size.toFixed(3));
  }
  for (let i = 0; i < T.length; i++) for (let j = 0; j < i; j++) { const a = T[i], b = T[j]; if (Math.abs(a.y - b.y) < (a.size + b.size) * 0.42 && Math.abs(a.x - b.x) < (a.em * a.size + b.em * b.size) * 0.47) check(false, what + ": texts on each other: " + a.s + " / " + b.s); }
  for (const b of new Set(all(p).map((m) => m.btnId).filter((b) => b && b !== "photo" && b.indexOf("ink:") !== 0))) {      // the 16 colors: the name of the chosen one stands below them
    const m = all(p).filter((q) => q.btnId === b).sort((x, y) => y.lw * y.h - x.lw * x.h)[0], s = h.S;
    check(T.some((t) => Math.abs(t.x - m.lx / s) < m.lw / s / 2 + 0.01 && Math.abs(t.y - m.ly / s) < m.h / s / 2 + 0.06 && /[^\s\ue000-\uefff]/.test(t.s)), what + ": button without text " + b);
    for (const c of new Set(all(p).map((q) => q.btnId).filter((c) => c && c < b && c !== "photo" && b !== "photo"))) { const o = all(p).filter((q) => q.btnId === c).sort((x, y) => y.lw * y.h - x.lw * x.h)[0]; if (Math.abs(o.lx - m.lx) < (o.lw + m.lw) / 2 - 0.004 && Math.abs(o.ly - m.ly) < (o.h + m.h) / 2 - 0.004) check(false, what + ": buttons on each other " + b + " / " + c); }
  }
}
const join = (p, lang) => { pos[p] = pos[p] || [0.5 + 20 * (Number(p[1]) - 1), 5, 0.5]; if (db[p + "phone_lang_ok"] === undefined) { db[p + "phone_lang_ok"] = true; db[p + "sns_rule"] = true; db[p + "phone_far"] = "on,0,2"; db[p + "casino_lang"] = lang || "jp"; db[p + "phone_letters"] = "off"; } ctx.onPlayerJoin(p); D(p).lang = lang || D(p).lang; if (D(p).apps.indexOf("blozon") < 0) D(p).apps.push("blozon"); ctx.phoneTextCfg(p).on = true; };
const leave = (p) => { ctx.onPlayerLeave(p); delete pos[p]; };
const cmd = (p, c) => ctx.playerCommand(p, c), click = (p, id) => { tick(400); return ctx.onPlayerAttemptAltAction(p, 0, 0, 0, "Air", id === undefined ? null : id); };
const real = (p) => { p = p || "p1"; ctx.closePhone(p); if (ctx.CAM_REAL[p]) ctx.camRealEnd(p); tick(600); ctx.closePhone(p); };      // puts the big phone of the SNS away
const laps = (p) => (bag[p] || []).filter((i) => i.attributes && i.attributes.customDisplayName === "Laptop");
const model = (p) => ctx.PC_MODELS[p] && ctx.PC_MODELS[p].ids, body = (p) => model(p).length - (ctx.PC_MODELS[p].lamp ? 1 : 0), PC0 = 8;
// looks at a place of the screen and clicks it, like a player
const aim = (x, y, p) => { const h = ph(p), M = ctx.phoneToWorld(h.frame, x * h.S, y * h.S, ctx.Z_UI * h.S), g = ctx.phoneGaze(p || "p1"), d = [0, 1, 2].map((i) => M[i] - g.o[i]), l = Math.hypot(...d); facing[p || "p1"] = d.map((v) => v / l); };
const tap = (x, y, p) => { p = p || "p1"; aim(x, y, p); tick(350); aim(x, y, p); ctx.onPlayerClick(p, false, 0, 0, 0, null, null); if (ph(p)) healthy(p, "click at " + x.toFixed(2) + " " + y.toFixed(2)); };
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
  D().coins = 20000; cmd("p1", "pc place"); check(model("p1") && body("p1") === PC0 && C().at, "it stands there"); const a = C().at.slice();
  for (const id of model("p1")) { const m = meshes.get(id); check(m.everyone === true && !m.seen.p2, "everybody sees the model"); check(m.o.interactable, "it can be clicked"); }
  check(Math.min(...model("p1").map((id) => meshes.get(id).pos[1])) === a[1], "on the ground " + a);
  click("p1", model("p1")[0]); tick(300); check(ph() && ph().pc === "d" && ph().app === "pc:home", "right click on the model opens the screen"); healthy("p1", "opened");
  check(model("p1").every((id) => meshes.get(id).seen.p1 === false), "the model is not in front of the own screen"); check(!ph("p2"), "only for the one who clicked");
  // one of the two at a time
  ctx.openPhone("p1", "home"); check(ph() && !ph().pc, "the phone closes the PC"); check(model("p1").every((id) => meshes.get(id).seen.p1 === true), "the model is back");
  cmd("p1", "pc"); check(ph() && ph().pc === "d", "/pc opens it"); cmd("p1", "phone"); check(ph() && !ph().pc, "/phone: phone instead of the PC"); ctx.closePhone("p1"); check(meshes.size === PC0, "only the model is left " + meshes.size);
  // by looking at it, without the id of the mesh
  facing.p1 = (() => { const d = [a[0] - pos.p1[0], a[1] + 0.35 - pos.p1[1] - 1.6, a[2] - pos.p1[2]], l = Math.hypot(...d); return d.map((v) => v / l); })();
  click("p1"); check(ph() && ph().pc === "d", "by looking at it"); tick(400); click("p1"); delete facing.p1; ctx.closePhone("p1");
  // a guest without a PC: own account
  pos.p2 = pos.p1.slice(); D("p2").coins = 77; click("p2", model("p1")[1]); check(ph("p2") && ph("p2").pc === "d", "a guest can use it"); check(sees("77", "p2"), "with the own Coins"); for (const x of ctx.PC_APPS) go(x.id.slice(3), "p2"); check(!ctx.pcHas("p2", "d"), "still not the owner");
  pos.p2 = [60, 5, 60]; tick(700); check(!ph("p2"), "too far away: it closes"); pos.p2 = [20.5, 5, 0.5];
  cmd("p1", "pc remove"); check(!model("p1") && meshes.size === 0 && ctx.PMESH_COUNT === 0 && !C().at, "put away"); facing.p1 = [0.7, -0.5, 0.5]; cmd("p1", "pc place"); check(model("p1") && String(C().at) !== String(a), "somewhere else"); delete facing.p1;
  facing.p1 = [0, 0.9, 0.4]; const was = String(C().at); cmd("p1", "pc place"); check(String(C().at) === was && says(/置けません/), "not in the sky"); delete facing.p1;
}
// ---- a code block gives a computer; a screen that is drawn again uses the same meshes -------------------------
{
  const was = [C("p2").l, C("p2").d, ctx.PD("p2").coins]; C("p2").l = C("p2").d = 0; ctx.PD("p2").coins = 100;
  check(ctx.givePC("p2", "laptop", 2500) === false && !C("p2").l && ctx.PD("p2").coins === 100, "too expensive: nothing happens");
  ctx.PD("p2").coins = 3000; check(ctx.givePC("p2", "laptop", 2500) === true && C("p2").l && ctx.PD("p2").coins === 500 && laps("p2").length === 1, "bought in a code block");
  check(ctx.givePC("p2", "laptop", 2500) === true && ctx.PD("p2").coins === 500 && laps("p2").length === 1, "a second click: no second one, no price");
  check(ctx.givePC("p2", "desktop") === true && C("p2").d && !C("p2").at && ctx.givePC("p2", "desktop") === true && !C("p2").at, "desktop: the player chooses the place");
  C("p2").l = was[0]; C("p2").d = was[1]; ctx.PD("p2").coins = was[2]; bag.p2 = (bag.p2 || []).filter((q) => !laps("p2").includes(q));
  const l = C().l; C().l = 1; ctx.pcOpen("p1", "l"); tick(300); const ids = [...ph().content].sort().join(); ctx.phoneRenderApp(ph()); check([...ph().content].sort().join() === ids && !ph().keep, "drawn again: the same meshes"); healthy("p1", "drawn again"); ctx.closePhone("p1"); C().l = l; C().bat = 100; C().bt = clock;
}
// ---- the edge around the button under the eyes; signs that the game does not know --------------------------------
{
  const l = C().l; C().l = 1; ctx.pcOpen("p1", "l", "pc:net"); tick(300); if (ph().app !== "pc:net") ctx.phoneOpenApp("p1", "pc:net"); tick(300);
  const L = ph().content.map((id) => ctx.PMESH[id]).filter((m) => m.btnId === "to:wiki" && !m.isLabel); check(L.length === 2, "two buttons for one page " + L.length);
  for (const m of L) {
    const e = [pos.p1[0], pos.p1[1] + 1.6, pos.p1[2]]; facing.p1 = [m.wx - e[0], m.wy - e[1], m.wz - e[2]].map((v, i, a) => v / Math.hypot(...a)); tick(500);
    const q = ctx.PMESH[ph().lit]; check(q && Math.abs(q.lx - m.lx) < 0.01 && Math.abs(q.ly - m.ly) < 0.01 && q.lw < m.lw * 1.2 && q.h < m.h * 1.6, "the edge is around the button that is looked at only");
  }
  delete facing.p1;
  const send = api.setOtherEntitySetting, bad = "globe"; api.setOtherEntitySetting = function (p, id, k, v) { if (k === "nameTagInfo" && v.content.some((c) => c.icon === bad)) throw new Error("unknown icon"); return send.call(this, p, id, k, v); };
  ctx.phoneOpenApp("p1", "pc:home"); tick(400); const icons = () => ph().content.map((id) => (meshes.get(id).set.nameTagInfo || { content: [] }).content).flat().map((c) => c.icon).filter(Boolean);
  check(icons().includes("heart") && !icons().includes(bad) && ctx.glyphsOn("p1"), "one unknown sign: the others stay"); api.setOtherEntitySetting = send; ctx.glyphSet("p1", true); tick(300); check(icons().includes(bad), "all signs again");
  for (let i = errors.length; i--;) if (/icon refused|unknown icon/.test(errors[i])) errors.splice(i, 1);
  const known = new Set(fs.readFileSync(path.join(__dirname, "icons.txt"), "utf8").split("\n")), text = fs.readdirSync(path.join(__dirname, "..", "src")).map((f) => fs.readFileSync(path.join(__dirname, "..", "src", f), "utf8")).join("\n");
  const used = [...text.matchAll(/fa-solid fa-([a-z0-9-]+)|(?:glyphInk|drawGlyph|\.glyph)\([^"\n()]*"([a-z0-9-]+)"/g)].map((m) => m[1] || m[2]).concat(Object.values(ctx.APP_GLYPH), ctx.PC_APPS.map((a) => a.sign), ctx.NET_PAGES.map((q) => q[3]), ctx.PC_LOGO);
  check(used.length > 40 && used.every((n) => known.has(n)), "signs that are not in the list of the game: " + used.filter((n) => !known.has(n))); ctx.closePhone("p1"); C().l = l; C().bat = 100; C().bt = clock;
}
{ ctx.openPhone("p1", "home"); tick(400); const signs = ph().content.map((id) => (meshes.get(id).set.nameTagInfo || { content: [] }).content).flat().map((c) => c.icon).filter(Boolean);
  check(signs.length > 8 && signs.every((n) => !/^fa-/.test(n)), "home: name tags take only the short names, all others are a question mark " + signs); ctx.closePhone("p1"); }
// ---- 3) the laptop: the item, the battery ----------------------------------------------------------------
{
  cmd("p1", "pc remove"); held.p1 = laps("p1")[0]; click("p1"); check(ph() && ph().pc === "l", "right click with the Laptop"); check(sees("BAT 100%"), "battery"); check(/^[\ue000-\uefff]? ?[\d,]+ +[\ue000-\uefff]? ?Wi-Fi +BAT 100%$/.test(ph().statText.trim()) && /^\d\d:\d\d$/.test(ph().statTime) && sees(ph().statTime), "status: " + ph().statText);
  skip(180000); tick(600); check(sees("BAT 90%") || sees("BAT 89%"), "3 minutes: 90 % " + ph().statText); healthy("p1", "battery"); ctx.closePhone("p1"); check(meshes.size === 0, "no meshes left"); skip(15000); check(ctx.pcBat("p1") >= 94 && ctx.pcBat("p1") < 97, "it charges " + ctx.pcBat("p1"));
  click("p1"); skip(1800000); tick(600); check(!ph() && says(/バッテリー/), "empty: it closes"); let n = chat.length; click("p1"); check(!ph() && says(/バッテリー/, n), "not without power"); skip(400000); click("p1"); check(ph() && sees("BAT 100%"), "full again");
  facing.p1 = [0, 0, 1]; ctx.closePhone("p1"); click("p1"); tick(500); check(ctx.phoneGazeOn(ph()), "looking at the screen"); click("p1"); check(ph(), "a click on the screen beside the buttons does not close it"); ctx.closePhone("p1"); delete facing.p1; held.p2 = laps("p1")[0]; n = chat.length; click("p2"); check(!ph("p2") && says(/PC SHOP/, n), "somebody else's laptop"); delete held.p2;
}
// ---- the view stands still in front of the computer, so the words (name tags, turned toward the view) do not move ----
{
  const flag = () => db.p1phone_cam_view, cam = () => view.p1 || { mode: "default" }; C().l = 1; C().bat = 100; C().bt = clock; pos.p1 = [0.5, 5, 0.5]; facing.p1 = [0, -0.4, 0.9]; ctx.closePhone("p1"); check(cam().mode === "default" && !flag(), "normal view without a computer");
  ctx.pcOpen("p1", "l"); tick(300); const v = cam(), h = ph(), e = ctx.phoneGaze("p1").o, d = [h.frame.ox - e[0], h.frame.oy - e[1], h.frame.oz - e[2]], l = Math.hypot(...d);
  check(v.mode === "follow" && v.target === "p1" && v.anchor === "eye" && v.playerFacing === "cursor" && !v.playerLook && v.lookDirection.every((x, i) => Math.abs(x - d[i] / l) < 1e-6) && flag() === "fov", "from the eyes to the middle of the screen, mouse pointer " + JSON.stringify(v));
  const words = () => h.content.filter((id) => ctx.PMESH[id].isLabel && id !== h.statId).map((id) => meshes.get(Number(id)).pos.join()).sort().join("|"), w = words(); for (const q of [[0.4, -0.4, 0.8], [-0.5, -0.1, 0.8], [0, -0.7, 0.7]]) { facing.p1 = q; tick(300); check(words() === w && cam() === v, "the words stay where they are, wherever the pointer is"); }
  const b = all().find((m) => m.btnId === "start"); tap(b.lx / h.S, b.ly / h.S); check(has("cfg"), "the pointer clicks a button");
  pos.p1 = [0.5, 5, -0.2]; tick(300); check(cam().mode === "follow", "a small step"); pos.p1 = [0.5, 5, -1.2]; tick(300); check(cam().mode === "default" && !flag() && ph(), "walks away: free view, the computer is still on"); press("start"); check(cam().mode === "follow", "the next click: still again");
  cmd("p1", "pc look"); check(cam().mode === "default" && C().look === 1 && ph(), "/pc look: off"); press("start"); check(cam().mode === "default", "stays off"); cmd("p1", "pc look"); check(cam().mode === "follow" && !C().look, "on again");
  ctx.closePhone("p1"); check(cam().mode === "default" && !flag(), "closed: normal view");
  ctx.pcOpen("p1", "l"); tick(300); check(cam().mode === "follow"); const keep = meshes; boot(); ctx.onPlayerJoin("p1"); tick(400); check(cam().mode === "default" && !flag(), "a new code run gives the view back"); for (const q of [...keep.keys()]) if (!ctx.PMESH[q]) keep.delete(q); ctx.phoneTextCfg("p1").on = true; pos.p1 = [0.5, 5, 0.5]; delete facing.p1; if (pos.p2) ctx.onPlayerJoin("p2");
}
// ---- 4) every screen in both languages ----------------------------------------------------------------------
for (const lang of ["jp", "en"]) for (const kind of ["d", "l"]) {
  D().lang = lang; if (kind === "d") { cmd("p1", "pc place"); C().ud = [5, 5, 5, 5]; } else { C().ul = [3, 3, 3, 3]; } D().coins = 987654; C().bat = 100; C().bt = clock;
  ctx.pcOpen("p1", kind); healthy("p1", "home"); press("start"); check(has("cfg") && has("__close") && ctx.PC_APPS.every((a) => has("go:" + a.id)), "start menu"); check(tags().some((t) => (lang === "jp" ? /電源を切る/ : /POWER OFF/i).test(t.s)), "power off"); press("start");
  if (!ctx.photosOf("p1").length) for (let i = 0; i < 3; i++) photo("p1", i);
  for (const a of ctx.PC_APPS) {
    const id = a.id.slice(3); if (!has("go:" + a.id)) press("min"); press("go:" + a.id); check(ph().app === a.id && has("min") && has("shut"), id + " is a window"); tick(1500); healthy("p1", id + " after a while");
    const seen = {}; for (const b of [...new Set(all().map((m) => m.btnId))].filter((b) => b && /^(tab:(?!text)|sel:|line|qty|wall:|bar:|kind:|k:|f:|job:|ink:|tool:|to:|lv$)/.test(b))) { if (seen[b]) continue; seen[b] = 1; if (has(b)) press(b); tick(300); if (id === "work" && S("work").job !== null && S("work").job !== undefined) { press("quit"); D().workAt = 0; tick(1000); go("work"); } }
    for (const b of ["tab:stats", "tab:pic"]) if (has(b)) press(b);
  }
  press("min"); check(ph().app === "pc:home", "_ goes to the desktop"); check(S("home") && ph().appState.tabs.length === ctx.PC_APPS.length && ctx.PC_APPS.length === (ctx.bmG ? 9 : 8), "all windows are open"); press("go:pc:net"); press("shut"); check(ph().appState.tabs.indexOf("pc:net") < 0 && ph().app === "pc:home", "X closes a window");
  press("start"); press("cfg"); check(ph().app === "pc:files" && has("wall:2"), "PC SETTINGS"); press("start"); press("__close"); check(!ph() && says(/\[PC\] /, chat.length - 1), "POWER OFF " + chat[chat.length - 1]);
}
D().lang = "jp"; C().ud = [0, 0, 0, 0]; C().ul = [0, 0, 0, 0];
// ---- 5) Trade Pro: the stocks of the phone -----------------------------------------------------------------------
{
  D().coins = 10000; ctx.pcOpen("p1", "d"); go("trade"); S("trade").qty = 0; S("trade").line = false; go("trade"); press("sel:0"); const p = ctx.stockPrice(ctx.STOCKS[0].id), fee = Math.max(1, Math.ceil(p * 0.01)); press("buy:0"); check(D().coins === 10000 - p - fee && ctx.stockHold("p1", ctx.STOCKS[0].id).q === 1, "bought one"); press("buy:0");
  press("all"); check(D().coins === 10000 - 2 * fee - Math.max(1, Math.ceil(2 * p * 0.01)) && ctx.stockHold("p1", ctx.STOCKS[0].id).q === 0, "sold all " + D().coins); press("line"); const v = ctx.STOCK_STATE.version; tick(ctx.STOCK_TICK_MS + 1500); check(ctx.STOCK_STATE.version > v && S("trade").ver === ctx.STOCK_STATE.version, "the chart follows the prices"); healthy("p1", "new prices");
  press("page"); check(S("trade").sel >= 4 && has("buy:4") && !has("buy:0"), "the next page has other stocks"); healthy("p1", "page 2");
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
// ---- 7) BloxSweeper: first click, numbers, flags, losing, winning, the pay, the record, the ranking -----------------------------
{
  C().ud = [0, 5, 0, 0]; go("mine"); const app = ctx.APP_REGISTRY["pc:mine"], G = () => S("mine").G, N = (n) => Array.from({ length: n }, (_, i) => i);
  const cell = (i) => { const B = app.B(G()); tap(B[0] + (i % G().w + 0.5) * 0.1, B[1] - (Math.floor(i / G().w) + 0.5) * 0.1); }, mine = (i) => G().mine.indexOf(i) >= 0;
  const size = [[8, 8, 10], [10, 8, 16], [12, 8, 24]];
  for (const k of [0, 1, 2]) {
    press("k:" + k); check(G().w === size[k][0] && G().h === size[k][1] && !G().mine, "size " + k); const n = G().w * G().h; cell(k * 9 + 9); check(G().mine && G().mine.length === size[k][2] && new Set(G().mine).size === size[k][2] && !G().end, "the first click plants the mines " + k);
    check(!G().num[k * 9 + 9] && ctx.swNear(G(), k * 9 + 9).every((i) => G().open[i]), "a 0 opens the cells around it"); check(N(n).every((i) => mine(i) || G().num[i] === ctx.swNear(G(), i).filter(mine).length), "the numbers are right");
    check(N(n).every((i) => !G().open[i] || G().num[i] || ctx.swNear(G(), i).every((q) => G().open[q])), "every 0 is open all around");
    const m = G().mine[0]; press("flag"); cell(m); check(G().flag[m] && !G().end, "a flag"); press("open"); cell(m); check(!G().end && !G().open[m], "a flag protects its cell"); press("flag"); cell(m); check(!G().flag[m], "taken away"); press("open");
    const coins = D().coins; if (k === 1) { cell(m); check(G().end && !G().won && G().boom === m && D().coins === coins && sees("ドカン"), "a mine: over, no pay"); press("new"); check(!G().end && !G().mine, "a new game"); cell(0); }
    D().gameEarned = 0; tick(2000); const t0 = clock; for (let i = 0; i < n && !G().end; i++) if (!G().open[i] && !mine(i)) cell(i);
    check(G().won && D().coins > coins, "won " + k); const pay = Math.round(ctx.SW_SIZES[k][5] * 1.5); check(D().coins - coins === pay && G().pay === pay, "pay " + (D().coins - coins) + " of " + pay); check(C().sw[k] >= 2 && C().sw[k] <= (clock - G().t0) / 1000 && t0, "time " + C().sw[k]); check(G().rec && sees("クリア"), "a record");
    check(ctx.netTops("sw" + k)[0][1] === "Taro" && ctx.netTops("sw" + k)[0][2] === C().sw[k], "in the ranking"); check(JSON.parse(db["p1phone_pc_v1"]).sw[k] === C().sw[k], "saved");
  }
  // a number with all of its flags opens the others around it; the limit of a day
  press("k:0"); cell(27); const q = N(64).find((i) => G().open[i] && G().num[i] && ctx.swNear(G(), i).some((c) => !G().open[c] && !mine(c))); if (q !== undefined) { press("flag"); ctx.swNear(G(), q).filter(mine).forEach(cell); press("open"); cell(q); check(!G().boom || G().boom < 0, "no mine opened"); check(ctx.swNear(G(), q).every((c) => G().open[c] || mine(c)), "the others are open"); }
  D().gameEarned = 300; const coins = D().coins; for (let i = 0; i < 64 && !G().end; i++) if (!G().open[i] && !mine(i)) cell(i); check(G().won && D().coins === coins && sees("上限"), "300 Coins a day with all games"); D().gameEarned = 0; delete facing.p1;
}
// ---- 8) PC Upgrade: desktop up to 5, laptop up to 3, the light of the case in the world ----------------------------------------
{
  C().ud = [0, 0, 0, 0]; C().ul = [0, 0, 0, 0]; ctx.pcModel("p1"); go("parts"); press("kind:d"); D().coins = 100; press("up:0"); check(C().ud[0] === 0 && D().coins === 100, "too poor"); D().coins = 100000; let spent = 0;
  for (let i = 0; i < 4; i++) for (let k = 0; k < 7; k++) { if (C().ud[i] < 5) spent += ctx.PC_PARTS[i][2] * ctx.PC_COST[C().ud[i]]; press("up:" + i); }
  check(String(C().ud) === "5,5,5,5" && D().coins === 100000 - spent, "all parts Lv5 for " + spent); check(body("p1") === PC0 + 2, "more light on the case " + body("p1"));
  press("kind:l"); for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) press("up:" + i); check(String(C().ul) === "3,3,3,3", "laptop Lv3"); check(ctx.artMost("p1") === 8, "SSD: 8 pictures " + ctx.artMost("p1"));
}
// ---- 9) BloxPaint Pro: tools, saving, wallpapers of the PC and the phone, the post ------------------------------------------------
{
  go("paint"); const st = () => S("paint"), B = ctx.ART_B, dot = (x, y) => tap(B[0] + (x + 0.5) * B[2], B[1] - (y + 0.5) * B[2]), at = (x, y) => st().px.charAt(y * 16 + x);
  st().px = ctx.ART_NEW; st().back = []; press("ink:4"); press("tool:pen"); dot(0, 0); dot(15, 15); check(at(0, 0) === "E" && at(15, 15) === "E" && st().px.replace(/A/g, "").length === 2, "two red dots"); press("undo"); check(at(15, 15) === "A" && at(0, 0) === "E", "UNDO");
  for (let i = 0; i < 16; i++) { st().px = st().px.slice(0, i * 16 + 7) + "D" + st().px.slice(i * 16 + 8); } press("tool:fill"); press("ink:9"); dot(3, 8); check(at(6, 15) === "J" && at(8, 8) === "A" && at(7, 3) === "D" && at(0, 0) === "E" && st().px.split("J").length - 1 === 16 * 7 - 1, "FILL stops at the line"); press("tool:eraser"); dot(7, 3); check(at(7, 3) === "A", "ERASER");
  press("line"); press("ink:5"); dot(9, 2); aim(B[0] + 14.5 * B[2], B[1] - 7.5 * B[2]); tick(200); check(at(9, 2) === "F" && at(14, 7) === "F" && at(12, 5) === "F", "a line with the eyes"); dot(14, 7); aim(B[0] + 9.5 * B[2], B[1] - 12.5 * B[2]); tick(200); check(at(9, 12) === "A", "the pen is up"); press("line"); press("clear"); check(st().px === ctx.ART_NEW, "CLEAR"); press("undo"); delete facing.p1;
  // any picture is drawn exactly, few boxes for a simple one
  for (let r = 0; r < 60; r++) { let px = ""; for (let i = 0; i < 256; i++) px += String.fromCharCode(65 + (r < 20 ? Math.floor(Math.random() * (r + 1)) % 16 : (Math.floor(i / 16 / (1 + r % 4)) + Math.floor(i % 16 / (1 + r % 5))) % 3)); const G = []; for (const q of ctx.artRects(px)) for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) G[y * 16 + x] = q.c; check(G.length === 256 && G.every((c, i) => c === ctx.ART_PAL[px.charCodeAt(i) - 65]), "picture " + r + " is exact"); }
  const pic = st().px; press("share"); press("save"); check(JSON.parse(db.p1phone_art_v1).L[0] === pic, "saved"); for (let i = 1; i < 9; i++) { press("new"); press("ink:" + i); press("tool:fill"); dot(4, 4); press("share"); press("save"); } check(ctx.artData("p1").L.length === 8 && sees("空きがありません"), "8 pictures at most"); delete facing.p1;
  press("n:0"); check(st().px === pic, "opened again"); press("wall:pc"); press("wall:ph"); press("min"); check(ph().app === "pc:home", "the desktop"); tick(500); healthy("p1", "own wallpaper");
  ctx.closePhone("p1"); ctx.openPhone("p1", "home"); tick(500); check(ctx.phoneBoxes(ph()) < 99 && !ph().overBudget && all().some((m) => meshes.get(Number(m.id)).o.diffuseColor && Math.abs(m.lw / ph().S) > 0.2), "the picture on the phone " + ctx.phoneBoxes(ph())); ctx.closePhone("p1"); ctx.pcOpen("p1", "d");
  skip(130000); go("paint"); const n = ctx.snsStore().posts.length; press("post"); const p = ctx.snsStore().posts[0]; check(ctx.snsStore().posts.length === n + 1 && p.photo && p.photo.px === pic && /BloxPaint/.test(p.text), "posted on BLOXGRAM"); go("web"); press("tab:new"); tick(1500); healthy("p1", "art post"); check(sees("ドット絵を描きました"), "in BLOXGRAM Web");
  ctx.closePhone("p1"); ctx.openPhone("p1", "sns"); tick(1500); check(ctx.CAM_REAL.p1 ? ctx.CAM_REAL.p1.opt.sns.id === p.id && !ctx.CAM_REAL.p1.ph.overBudget : ph() && !ph().overBudget, "and on the phone"); real(); ctx.pcOpen("p1", "d"); go("paint"); press("n:7"); press("del"); check(ctx.artData("p1").L.length === 8 && sees("本当に?"), "asks first"); press("del"); check(ctx.artData("p1").L.length === 7, "deleted"); press("wall:"); check(!ctx.artWall("p1", "pc") && !ctx.artWall("p1", "ph"), "the normal wallpapers");
}
// ---- 9b) Blokemon PC Box: the same saved game as on the phone -------------------------------------------------------------------------
if (typeof ctx.bmG === "function") {
  go("box"); check(sees("ブロモンのデータがまだありません"), "no game yet"); const G = ctx.bmNew("p1", 0), saved = () => { const g = JSON.parse(JSON.stringify(ctx.bmG("p1"))); return g; }; while (G.P.length < 6) G.P.push(ctx.bmMake((G.P.length * 17 + 5) % 100, 20 + G.P.length * 7)); for (let i = 0; i < 20; i++) G.X.push(ctx.bmMake((i * 13 + 2) % 100, 5 + i * 4)); ctx.bmSave("p1");
  const st = () => S("box"), pr = (b) => { tick(350); ctx.phonePressBtn("p1", b); healthy("p1", b); };
  for (const lang of ["en", "jp"]) { D().lang = lang; go("box"); for (let i = 0; i < 6; i++) pr("a:" + i); for (let q = 0; q < 3; q++) { for (let i = q * 8; i < Math.min(20, q * 8 + 8); i++) pr("b:" + i); pr("page"); } for (const v of ["info", "nature", "moves", "list"]) pr("v:" + v); }
  pr("a:1"); pr("b:2"); const a = G.P[1], b = G.X[2]; pr("swap"); check(G.P[1] === b && G.X[2] === a, "swapped"); pr("a:3"); const c = G.P[3]; pr("first"); check(G.P[0] === c, "goes first"); pr("a:0"); if (st().a < 0) pr("a:0"); pr("put"); check(G.P.length === 5 && G.X[G.X.length - 1] === c, "to the box"); pr("take"); check(G.P[5] === c && G.X.length === 20, "back to the team");
  pr("a:0"); if (st().last) pr("a:0"); pr("v:nature"); const u = G.P[0], nt = [...new Set(all().map((m) => m.btnId))].filter((q) => q && q.indexOf("nat:") === 0); check(nt.length > 9, "natures " + nt.length); const other = nt.find((q) => Number(q.slice(4)) !== u.n); pr(other); check(u.n === Number(other.slice(4)), "another nature");
  pr("v:list"); pr("v:moves"); const pool = ctx.bmPool(u).map((q) => q[0]), learn = [...new Set(all().map((m) => m.btnId))].filter((q) => q && q.indexOf("learn:") === 0).find((q) => u.m.indexOf(Number(q.slice(6))) < 0); pr("slot:1"); if (learn) { pr(learn); check(u.m[1] === Number(learn.slice(6)) && u.m.every((m) => !m && m !== 0 || pool.indexOf(m) >= 0), "another move"); } pr("kind"); pr("kty"); pr("mp:1:1"); pr("v:list");
  const was = JSON.stringify(saved()); ctx.closePhone("p1"); ctx.onClose(); boot(); join("p1"); join("p2"); ctx.phoneTextCfg("p1").on = true; check(JSON.stringify(ctx.bmG("p1").P.map((q) => [q.s, q.l, q.n, q.m])) === JSON.stringify(JSON.parse(was).P.map((q) => [q.s, q.l, q.n, q.m])), "still there after a restart"); D().apps.push("rpg"); check(ctx.openPhone("p1", "rpg"), "the phone game"); tick(1500); check(ph() && ph().app === "rpg" && !ph().overBudget, "opens with it"); ctx.closePhone("p1");
  check(model("p1") && String(C().ud) === "5,5,5,5" && C().l && C().sw[2] > 0 && ctx.artData("p1").L.length === 7, "the PC too"); ctx.bmV("p1").B = null; ctx.bmG("p1").le = 1; ctx.pcOpen("p1", "d"); go("box"); const f = ctx.bmG("p1").P[0]; tick(400); ctx.phonePressBtn("p1", "a:2"); tick(400); ctx.phonePressBtn("p1", "first"); check(ctx.bmG("p1").P[0] === f && sees("リーグの間"), "not during the league"); ctx.bmG("p1").le = 0;
}
// ---- 9c) BloxNet Browser: pages, back and forward, typed words, the hidden page, the best lists --------------------------------------------
{
  for (const lang of ["en", "jp"]) { D().lang = lang; go("net"); for (const a of ["home", "news", "ranking", "wiki", "market"]) { press("to:" + a); tick(300); check(S("net").h[S("net").i] === a, a); healthy("p1", a); } for (let i = 0; i < 3; i++) { press("to:ranking"); press("lv"); } press("to:wiki"); for (let i = 0; i < ctx.NET_WIKI.length; i++) press("to:wiki:" + i); }
  S("net").h = ["home"]; S("net").i = 0; go("net"); press("to:news"); press("to:market"); press("back"); check(sees("bloxnet://news"), "[<]"); press("next"); check(sees("bloxnet://market"), "[>]"); press("to:home"); check(sees("bloxnet://home"), "[HOME]"); check(!has("to:secret"), "the hidden page is hidden");
  const type = (w) => { press("url"); check(sees("チャットに入力"), "waits for the chat"); check(ctx.onPlayerChat("p1", w) === false, "not in the chat of all"); tick(300); healthy("p1", "typed " + w); return S("net").h[S("net").i]; };
  check(type("bloxnet://ranking") === "ranking" && type("NEWS") === "news" && type("株") === "market" && type("マイン") === "wiki:" + ctx.NET_WIKI.findIndex((q) => q[1] === "マイン") && type("bloxnet://wiki/computer/") !== "secret", "addresses and words"); check(type("zzzz") === "404" && sees("見つかりません"), "404"); const h = S("net").h.length; press("url"); ctx.onPlayerChat("p1", "cancel"); tick(300); check(S("net").h.length === h, "cancel");
  check(type("bloxnet://secret") === "secret" && says(/隠しページ/) && has("to:secret") && C().sec, "the hidden page and its bookmark"); check(ctx.onPlayerChat("p1", "こんにちは") !== false, "the chat is normal again");
  D().coins = 5000; D().bank = 5000; D("p2").coins = 20000; D("p2").bank = 1; tick(31000); press("to:ranking"); const T = ctx.netTops("coins"); check(T[0][1] === "Hanako_22" && T[0][2] === 20001 && T[1][2] === 10000, "the richest " + JSON.stringify(T)); check(ctx.netTops("sw2")[0][2] === C().sw[2], "BloxSweeper"); tick(61000); const L = Object.keys(lobby).filter((k) => k.indexOf("pc_rank_v1") >= 0); check(L.length > 0, "saved for the whole world");
  // the news of the owner, a price that moves
  press("to:market"); const v = S("net").ver; tick(ctx.STOCK_TICK_MS + 1500); check(S("net").ver !== v, "new prices"); healthy("p1", "market"); press("go:pc:trade"); check(ph().app === "pc:trade", "to Trade Pro");
  ctx.pcModelEnd("p1"); tick(6000); check(model("p1"), "the model is made again when it was missing"); if (!ph()) ctx.pcOpen("p1", "d"); go("web"); cmd("p1", "lang en"); tick(600); check(ph() && ph().pc && sees("ANALYTICS"), "another language with the PC open"); healthy("p1", "lang"); cmd("p1", "lang jp"); tick(600); check(sees("分析"), "and back");
  ctx.closePhone("p1");
}
// ---- 10) BLOXGRAM Web: post, like, reply, photo, real photo, analytics ------------------------------------------------------------
{
  D().sound = true; ctx.pcOpen("p1", "d"); go("web"); press("tab:text"); let n = ctx.snsStore().posts.length; check(ctx.onPlayerChat("p1", "PCから投稿しました") === false && ctx.snsStore().posts.length === n + 1, "a post by chat"); check(ph() && ph().pc, "the PC stays open"); tick(1500); check(sees("PCから投稿しました"), "it is in the list"); healthy("p1", "posted");
  const p = ctx.snsStore().posts[0]; press("like"); check(p.likes.length === 1 && sees("いいね 1"), "liked"); press("reply"); ctx.onPlayerChat("p1", "自分に返信"); tick(1200); 
  { ctx.closePhone("p1"); check(ctx.openPhone("p1", "sns"), "the SNS of the phone"); tick(1500); check((ctx.CAM_REAL.p1 ? ctx.CAM_REAL.p1.opt.sns.id === p.id : ph() && !ph().pc && ph().app === "sns") && ctx.snsStore().posts[0] === p, "the same posts on the phone"); real(); skip(60000); const m = ctx.snsStore().posts.length; ctx.snsPost("p2", "スマホからの投稿", null); check(ctx.snsStore().posts.length === m + 1, "a post from a phone"); ctx.pcOpen("p1", "d"); go("web"); press("tab:new"); tick(500); check(sees("スマホからの投稿"), "it is on the PC"); const w = ctx.snsStore().posts[0]; press("i:" + w.id); press("like"); check(w.likes.indexOf(ctx.snsWho("p1")) >= 0, "a like from the PC counts there"); ctx.snsLike("p2", p); ctx.snsStore().posts.splice(0, 1); go("web"); press("i:" + p.id); check(sees("いいね 2"), "a like from the phone is on the PC"); }
  check(p.replies.length === 1 && sees("自分に返信"), "a reply " + JSON.stringify(p.replies));
  skip(120000); press("tab:pic"); press("k:1"); press("only"); check(ctx.snsStore().posts.length === n + 2 && ctx.snsStore().posts[0].photo, "a photo"); healthy("p1", "photo"); tick(2500);
  ctx.closePhone("p1"); pos.p2 = pos.p1.slice(); D("p2").lang = "en"; ctx.phoneTextCfg("p2").on = true; click("p2", model("p1")[0]); go("web", "p2"); tick(2500); check(ctx.snsStore().posts[0].impressions >= 1, "an impression"); check(!has("del", "p2"), "not somebody else's post"); for (const t of ["hot", "views", "stats", "pic"]) press("tab:" + t, "p2"); ctx.closePhone("p2");
  skip(120000); ctx.pcOpen("p1", "d"); go("web"); press("tab:pic"); press("k:1"); press("cap"); ctx.onPlayerChat("p1", "写真つきの長い投稿です。どうぞ最後まで見ていってください。よろしくお願いします。"); tick(1500); go("web"); press("tab:new"); check(ctx.snsStore().posts[0].photo && /長い/.test(ctx.snsStore().posts[0].text), "a photo with a caption"); tick(3000); healthy("p1", "caption");
  press("tab:stats"); check(sees("総インプレッション") && sees("総いいね"), "analytics"); press("tab:new"); n = ctx.snsStore().posts.length; press("del"); press("del"); check(ctx.snsStore().posts.length === n - 1, "deleted"); 
  for (let i = 0; i < 6; i++) { const q = ctx.snsStore(); skip(60000); ctx.snsPost(i % 2 ? "p2" : "p1", "投稿その" + i, null); void q; } if (!ph()) ctx.pcOpen("p1", "d"); go("web"); press("p:4"); press("p:-4"); healthy("p1", "pages");
}
// ---- 11) Files: the photo as a real picture and back; settings -----------------------------------------------------------------------
{
  go("files"); S("files").tab = "files"; go("files"); const k = ctx.pcMedia("p1").findIndex((m) => m.real); for (let i = 0; i < 20 && S("files").k !== k; i++) press("f:" + (S("files").k + 1));
  if (has("photo")) { tick(400); ctx.phonePressBtn("p1", "photo"); tick(1500); check(view.p1 && view.p1.mode === "fixed" && !ph(), "the real photo on the full screen"); for (let i = 0; i < 6 && !ph(); i++) { click("p1"); tick(1200); } check(ph() && ph().app === "pc:files" && ph().pc, "and back to the PC " + (ph() && ph().app)); } else check(false, "no photo button");
  if (!ph()) ctx.pcOpen("p1", "d"); press("start"); press("cfg"); press("wall:3"); press("bar:2"); check(JSON.parse(db["p1phone_pc_v1"]).wall === 3 && C().bar === 2, "saved"); press("gone"); check(!C().at && !model("p1"), "put away in the settings"); check(!ph(), "and the screen closes"); check(meshes.size === 0 && ctx.PMESH_COUNT === 0, "nothing is left " + meshes.size);
}
// ---- 12) leaving and stopping: no meshes, saved, and the phone still works ---------------------------------------------------------------
{
  cmd("p1", "pc place"); ctx.pcOpen("p1", "d"); go("trade"); leave("p1"); check(meshes.size === 0 && ctx.PMESH_COUNT === 0 && !ctx.PC_MODELS.p1, "all gone with the player " + meshes.size); join("p1"); check(model("p1"), "back with the player"); bag.p1 = []; leave("p1"); join("p1"); check(laps("p1").length === 1, "a lost Laptop comes back");
  ctx.pcOpen("p1", "l"); C().sw[1] = 42; ctx.onClose(); check(meshes.size === 0, "nothing is left when the world stops " + meshes.size); check(JSON.parse(db["p1phone_pc_v1"]).sw[1] === 42, "saved when the world stops");
  { const q = JSON.parse(db["p1phone_pc_v1"]); q.pool = 30.4; db["p1phone_pc_v1"] = JSON.stringify(q); boot(); join("p1", "jp"); const bank = D().bank; C(); check(D().bank === bank || D().bank === bank + 30, "coins of the old miner"); const now = D().bank; ctx.pcSave("p1"); leave("p1"); join("p1"); C(); check(D().bank === now && !JSON.parse(db["p1phone_pc_v1"]).pool, "paid once"); ctx.onClose(); }
  boot(); join("p1", "jp"); ctx.openPhone("p1", "home"); tick(500); check(ph() && !ph().pc && ctx.APP_ORDER.every((a) => a.indexOf("pc:") < 0), "the phone as before"); check(ctx.openPhone("p1", "bank") && ph().app === "bank", "bank"); ctx.closePhone("p1");
}
// ---- 13) what the others see: a phone, a laptop, a shining monitor, never what is on the screen --------------------------------------------
{
  const out = (p) => (ctx.OUTS[p || "p1"] ? ctx.OUTS[p || "p1"].chrome : []), shown = (who) => [...meshes.entries()].filter(([, m]) => (m.seen[who] === undefined ? m.everyone : m.seen[who])).map(([id]) => id);
  if (model("p1")) cmd("p1", "pc remove"); ctx.closePhone("p1"); for (const p of ["p2", "p3"]) if (pos[p]) leave(p); tick(300); check(meshes.size === 0, "nothing there " + meshes.size); const privat = () => { const h = ph() || ctx.CAM_REAL.p1 && ctx.CAM_REAL.p1.ph || ctx.CAM_VIEW.p1 && ctx.CAM_VIEW.p1.ph || { content: [], chrome: [] }; return h.content.concat(h.chrome).map(Number); };
  ctx.openPhone("p1", "bank"); tick(1500); check(!out().length, "alone: no boxes for nobody"); pos.p2 = [3.5, 5, 3.5]; join("p2", "en"); tick(1500); check(out().length === 5, "phone: 5 boxes " + out().length);
  const look = (what, from, to) => { const ids = out().map(Number); check(ids.length >= from && ids.length <= to, what + ": " + ids.length + " boxes"); check(ids.every((id) => meshes.get(id).everyone === true && meshes.get(id).seen.p1 === false), what + ": for all but the owner"); check(String(shown("p2").sort()) === String(ids.concat(ctx.PC_MODELS.p1 ? model("p1") : []).sort()), what + ": the other one sees only this"); check(ids.every((id) => !meshes.get(id).set.nameTagInfo && !/[A-Za-z0-9]/.test(meshes.get(id).o.interactionPrompt || "")), what + ": no text on it"); check(privat().every((id) => shown("p1").indexOf(id) >= 0 && shown("p2").indexOf(id) < 0), what + ": the screen is private"); };
  look("phone", 3, 5); for (const a of ["home", "sns", "camera", "bank"]) { ctx.phoneOpenApp("p1", a); tick(1000); look("phone " + a, 3, 5); if (a === "sns" || a === "camera") { real(); if (ctx.CAM_VIEW.p1) { ctx.camViewClose("p1"); tick(600); ctx.closePhone("p1"); } ctx.openPhone("p1", "bank"); tick(300); } }
  { const y = out().map((id) => meshes.get(Number(id)).pos.slice()); pos.p1[0] += 2; tick(300); const z = out().map((id) => meshes.get(Number(id)).pos); check(z.every((q, i) => Math.abs(q[0] - y[i][0] - 2) < 0.6 || ctx.phoneAttached(ctx.OUTS.p1)), "it goes with the player"); pos.p1[0] -= 2; tick(300); facing.p1 = [1, 0, 0]; tick(400); look("turned", 3, 5); delete facing.p1; tick(300); }
  { const f = D().frame, c = JSON.stringify(meshes.get(Number(out()[0])).o.diffuseColor), o = Object.keys(ctx.PHONE_FRAMES || {}).length; D().frame = "gold"; tick(300); check(o === 0 || true, ""); check(out().length === 5 && JSON.stringify(meshes.get(Number(out()[0])).o.diffuseColor) !== c, "the color of the frame"); D().frame = f; tick(300); }
  pos.p3 = [6.5, 5, 0.5]; join("p3", "jp"); tick(500); check(out().every((id) => shown("p3").indexOf(Number(id)) >= 0), "somebody who joins later sees it"); leave("p3"); pos.p2 = [90, 5, 90]; tick(1500); check(!out().length, "nobody near: gone"); pos.p2 = [3.5, 5, 3.5]; tick(1500); check(out().length === 5, "and back"); ctx.closePhone("p1"); check(!out().length && meshes.size === 0, "closed: gone at once " + meshes.size);
  C().l = 1; C().d = 1; C().ud = [0, 0, 0, 0]; ctx.pcOpen("p1", "l"); tick(500); look("laptop", 4, 6); go("trade"); tick(300); look("laptop window", 4, 6); press("start"); press("__close"); check(meshes.size === 0, "power off: gone " + meshes.size);
  cmd("p1", "pc place"); check(body("p1") === PC0 && !ctx.PC_MODELS.p1.lamp && shown("p2").length === PC0, "the desktop is there for all, dark"); ctx.pcOpen("p1", "d"); tick(500); const lamp = ctx.PC_MODELS.p1.lamp; check(lamp && shown("p2").indexOf(lamp) >= 0 && shown("p1").indexOf(lamp) < 0 && !out().length, "somebody works there: it shines"); check(shown("p2").length === PC0 + 1, "and nothing of the screen " + shown("p2").length);
  pos.p2 = pos.p1.slice(); click("p2", model("p1")[0]); check(ph("p2") && ph("p2").pc === "d", "two at one desktop"); ctx.closePhone("p1"); check(ctx.PC_MODELS.p1.lamp, "it still shines"); ctx.closePhone("p2"); check(!ctx.PC_MODELS.p1.lamp && meshes.size === PC0, "dark again " + meshes.size); pos.p2 = [3.5, 5, 3.5];
  ctx.openPhone("p1", "bank"); tick(500); check(out().length === 5, "the phone again"); leave("p1"); check(!out().length && meshes.size === 0, "the player left: all gone " + meshes.size); join("p1"); ctx.openPhone("p1", "bank"); ctx.openPhone("p2", "bank"); tick(1500); check(out().length && out("p2").length, "both"); const ids = (typeof db.x, meshes.size); ctx.onClose(); check(meshes.size === 0 && ids > 0, "the world stops: all gone " + meshes.size);
}
// ---- put down: laptop, phone and desktop stay where they are, whatever the player looks at -------------------------
{
  for (const p in ctx.PHONES) ctx.closePhone(p); for (const p of ["p2", "p3"]) if (pos[p]) leave(p);
  if (pos.p1) leave("p1"); meshes.clear(); WORLD.clear(); boot(); pos.p1 = [0.5, 5, 0.5]; join("p1"); cmd("p1", "pc remove"); check(meshes.size === 0, "empty world"); C().l = 1; C().d = 0; C().bat = 100; C().bt = clock;
  const down = [0, -0.6, 0.8], ahead = [0, 0, 1], where = () => { const h = ph(), f = h.frame; return JSON.stringify([f.ox, f.oy, f.oz, f.Fx, f.Fz, h.S].concat(h.chrome.map((id) => meshes.get(Number(id)).pos), h.content.filter((id) => !ctx.PMESH[id].isLabel).map((id) => meshes.get(Number(id)).pos))); };
  const turnAround = (what) => {
    const w = where(), n = meshes.size;
    for (const d of [[1, 0, 0], [0, 0, -1], [-0.7, 0.3, 0.6], [0, -0.99, 0.1], [0, 0.99, 0.1], [0.5, -0.2, 0.85]]) { facing.p1 = d; tick(600); check(ph() && where() === w, what + ": it moved with the view " + d); }
    const q = pos.p1.slice(); for (const d of [[1.5, 0, 0], [-1.5, 0, -1], [0, 1, -2]]) { pos.p1 = q.map((v, i) => v + d[i]); tick(3000); check(ph() && where() === w, what + ": it moved with the player " + d); }
    pos.p1 = q; tick(600); check(where() === w && meshes.size === n, what + ": back");
  };
  // laptop on a desk
  const desk = (x, y, z) => WORLD.set(x + "," + y + "," + z, "Oak Planks"); desk(0, 5, 2); desk(1, 5, 2);
  held.p1 = { name: "Paper", attributes: { customDisplayName: "Laptop" } }; facing.p1 = down; click("p1"); check(ph() && ph().pc === "l" && ph().fix, "the laptop is put down"); tick(600);
  check(ph().fix.join() === "0.5,6,2.5", "on the desk " + ph().fix); check(ph().nKeys === 14 && all("p1").filter((m) => m.key).length === 14 && all("p1").filter((m) => m.key).every((m) => !m.btnId && !m.prompt), "the keyboard, only to look at: " + ph().nKeys); { const w = meshes.size; aim(0.2, -0.7); tick(400); check(ctx.phonePick("p1") === null, "no key is a button"); click("p1"); check(ph() && meshes.size === w, "a click on the keyboard does nothing"); facing.p1 = down; tick(600); } { const low = Math.min(...ph().chrome.map((id) => meshes.get(Number(id)).pos[1])); check(low >= 5.98 && low < 6.15, "it stands on it: " + low); }
  turnAround("laptop"); healthy("p1", "put down");
  // the buttons work by looking at them, also after walking to the side
  for (const q of [[0.5, 5, 0.5], [1.7, 5, 0.6], [-0.6, 5, 0.2]]) { pos.p1 = q; tick(600); S("home").start = false; ctx.phoneOpenApp("p1", "pc:home"); tick(400); const m = all("p1").find((x) => x.btnId === "start"); aim(m.lx / ph().S, m.ly / ph().S); tick(400); aim(m.lx / ph().S, m.ly / ph().S); check(ctx.phonePick("p1") !== null && ctx.PMESH[ctx.phonePick("p1")].btnId === "start", "start is hit from " + q); const w = where().split(",").slice(0, 6).join(); ctx.onPlayerClick("p1", false, 0, 0, 0, null, null); tick(300); check(S("home", "p1").start || has("__close"), "the start menu opens from " + q); check(where().split(",").slice(0, 6).join() === w, "it stays after a click"); healthy("p1", "from the side"); }
  // words stay on the line from the eyes to their button
  { const h = ph(), e = ctx.phoneGaze("p1").o; let bad = 0, n = 0; for (const id of h.content) { const m = ctx.PMESH[id]; if (!m.isLabel || !meshes.get(Number(id)).pos) continue; n++; const v = [h.frame.ox - e[0], h.frame.oy - e[1], h.frame.oz - e[2]]; if (v.some((x, i) => Math.abs(x - h.vec[i]) > 0.05)) bad++; } check(n > 5 && !bad, "words are placed for the eyes of now " + bad + "/" + n); }
  // behind it no button is hit
  { pos.p1 = [0.5, 6, 4.5]; tick(600); const m = all("p1").find((x) => x.btnId === "start"); aim(m.lx / ph().S, m.ly / ph().S); check(ctx.phonePick("p1") === null, "not from behind"); pos.p1 = [0.5, 5, 0.5]; tick(300); }
  // every app stays there; bigger screen too
  for (const x of ctx.PC_APPS) { const w = where().split(",").slice(0, 5).join(); go(x.id.slice(3)); tick(600); check(ph() && where().split(",").slice(0, 5).join() === w, x.id + ": stays"); }
  // picked up again: right click beside the screen with the laptop in the hand; far away it closes
  facing.p1 = [0, 0, -1]; tick(500); click("p1"); check(!ph() && meshes.size === 0, "right click beside it: picked up " + meshes.size);
  facing.p1 = down; click("p1"); check(ph() && ph().fix, "and put down again"); pos.p1 = [0.5, 5, -15]; tick(1500); check(!ph() && meshes.size === 0, "walked away: closed"); pos.p1 = [0.5, 5, 0.5];
  // no desk: on the floor in front of the player, in every direction
  WORLD.clear(); for (const d of [ahead, [1, 0, 0], [0, 0.8, -0.6], [0, -1, 0.01]]) { facing.p1 = d; tick(500); click("p1"); tick(300); check(ph() && ph().fix && ph().fix[1] === 5, "floor " + d + ": " + (ph() && ph().fix)); if (ph()) { check(Math.hypot(ph().frame.ox - 0.5, ph().frame.oz - 0.5) > 0.8, "not inside the player"); turnAround("floor " + d); } ctx.closePhone("p1"); }
  // phone: on top of a block it is put down, in the air it is in the hand and goes along
  held.p1 = { name: "Stick", attributes: { customDisplayName: "Smartphone" } }; desk(0, 5, 2); facing.p1 = down; tick(500); click("p1"); tick(600); check(ph() && !ph().pc && ph().fix && ph().fix.join() === "0.5,6,2.5", "the phone is put on the block " + (ph() && ph().fix));
  if (ctx.phoneLocked(ph())) ctx.phoneUnlock(ph()); tick(300); turnAround("phone"); { const w = where().split(",").slice(0, 5).join(); for (const a of ["bank", "settings", "stock", "store", "stats", "bank", "home"]) { ctx.phoneOpenApp("p1", a); placed("p1", "phone " + a); tick(600); placed("p1", "phone " + a); check(where().split(",").slice(0, 5).join() === w, "phone " + a + ": stays"); } ctx.phoneReopen("p1"); tick(300); check(ph() && ph().fix && where().split(",").slice(0, 5).join() === w, "built again: same place"); }
  facing.p1 = [0, 0, -1]; tick(500); click("p1"); check(!ph(), "phone picked up"); facing.p1 = ahead; tick(500); click("p1"); tick(600); check(ph() && !ph().fix, "into the air: in the hand"); { const a = ph().frame.ox; facing.p1 = [1, 0, 0]; tick(3000); check(ph().frame.ox - a > 0.4, "in the hand it follows the view"); } ctx.closePhone("p1");
  // desktop: the screen stands at the desk
  delete held.p1; C().d = 1; WORLD.clear(); desk(0, 5, 2); facing.p1 = down; cmd("p1", "pc place"); check(C().at && C().at.slice(0, 3).join() === "0.5,6,2.5", "desktop on the desk " + C().at); tick(500); click("p1", model("p1")[0]); tick(500); check(ph() && ph().pc === "d" && Math.hypot(ph().frame.ox - 0.5, ph().frame.oz - 2.5) < 0.01, "the screen is where the desktop is"); turnAround("desktop"); ctx.closePhone("p1");
  // the others see it at the same place
  pos.p2 = [4.5, 5, 0.5]; join("p2"); held.p1 = { name: "Paper", attributes: { customDisplayName: "Laptop" } }; cmd("p1", "pc remove"); facing.p1 = down; tick(500); click("p1"); tick(1500); const O = ctx.OUTS.p1; check(O && Math.hypot(O.frame.ox - 0.5, O.frame.oz - 2.5) < 0.01, "outside at the same place"); if (O) { const w = JSON.stringify(O.chrome.map((id) => meshes.get(Number(id)).pos)); facing.p1 = [1, 0, 0]; tick(1500); pos.p1 = [1.5, 5, 0]; tick(1500); check(w === JSON.stringify(ctx.OUTS.p1.chrome.map((id) => meshes.get(Number(id)).pos)), "it stays for the others too"); } ctx.closePhone("p1"); check(meshes.size === 0, "all gone " + meshes.size);
}
check(chat.every((c) => !EMOJI.test(c)), "no emoji in the chat: " + chat.filter((c) => EMOJI.test(c)).slice(0, 3)); check(chat.every((c) => !/undefined|NaN/.test(c)), "chat: " + chat.filter((c) => /undefined|NaN/.test(c)).slice(0, 3)); check(EMOJI.test("\u{1F600}") && !EMOJI.test("[X] 閉じる"), "the emoji check works");
errors.push(...(ctx.PHONE_ERRORS || []));
console.log(errors.length ? [...new Set(errors)].slice(0, 60).join("\n") + "\nFAILED " + errors.length : "pc_test OK, most meshes at once: " + most);
process.exit(errors.length ? 1 : 0);
