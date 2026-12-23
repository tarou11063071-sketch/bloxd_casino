// phone/test/look_test.js - lock screen, badges, apps that grow out of their icon, dark look (03_lock.js)
//   node build.js && node test/look_test.js        (FILE=... tests another file)
const fs = require("fs"), path = require("path"), vm = require("vm");
const code = fs.readFileSync(process.env.FILE || path.join(__dirname, "..", "dist_world_code.js"), "utf8");
const bag = {}; let snsHud = true, clock = 1766000000000, nextId = 1, refusePath = 0, refuseCam = false, refuseAnim = false, mobile = false;
const errors = [], chat = [], db = {}, lobby = {}, meshes = new Map(), opt = {}, cams = [], set = {}, crouch = {}, hp = {}, hand = {};
const pos = {}, facing = {}, mobs = {}, names = { p1: "Taro", p2: "Hanako", p3: "Ken", p4: "Mio" };
const three = (a) => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite), unit = (a) => three(a) && Math.abs(Math.hypot(...a) - 1) < 0.002, key = (p, id, k) => p + ">" + id + "." + k;
const NODES = ["TorsoNode", "HeadMesh", "ArmRightMesh", "ArmLeftMesh", "LegLeftMesh", "LegRightMesh"];
const api = {
  attemptCreateMeshEntity(type, o) { if (meshes.size >= 400) return null; if (type === "Box" && !(o.width > 0 && o.height > 0 && o.depth > 0)) throw new Error("bad box"); const id = nextId++; meshes.set(id, { type, o, pos: null, rot: 0, everyone: true, anim: null, node: null }); return id; },
  setPosition(id, x, y, z) { if (![x, y, z].every(Number.isFinite)) throw new Error("NaN"); meshes.get(id).pos = [x, y, z]; }, setEntityRotation(id, a, b, c) { if (![a, b, c].every(Number.isFinite)) throw new Error("NaN rotation"); meshes.get(id).rot = b; },
  deleteMeshEntity(id) { if (!meshes.delete(id)) throw new Error("delete missing " + id); },
  setTargetedPlayerSettingForEveryone(id, k, v) { if (k === "canSee") meshes.get(id).everyone = v; }, setOtherEntitySettings(p, id, o) { for (const k in o) this.setOtherEntitySetting(p, id, k, o[k]); }, setOtherEntitySetting(p, id, k, v) { if (!pos[id] && !mobs[id] && !meshes.has(id)) throw new Error("nobody " + id); set[key(p, id, k)] = v; }, getOtherEntitySetting: (p, id, k) => (set[key(p, id, k)] === undefined ? (k === "opacity" ? 1 : k === "canSee" ? true : null) : set[key(p, id, k)]),
  animateEntity(id, a, from, speed) {
    if (refuseAnim) throw new Error("no animation"); if (meshes.get(id).type !== "Person") throw new Error("animated " + meshes.get(id).type);
    if (a) { if (!(a.animationDurationMs > 0) || !(speed > 0)) throw new Error("bad animation"); for (const n in a.nodeAnimations) { if (!NODES.includes(n)) throw new Error("node " + n); const T = a.nodeAnimations[n].timeline; if (T[0].timeFraction !== 0 || T[T.length - 1].timeFraction !== 1 || !T.every((q) => three(q.rotation))) throw new Error("bad timeline"); } }
    meshes.get(id).anim = a ? (a.loop ? "walk" + a.animationDurationMs : "swing") : null;
  },
  updateEntityNodeMeshAttachment(id, node, type, o) { if (type !== null && !(type === "BloxdBlock" && o.blockName)) throw new Error("bad item"); meshes.get(id).node = type ? o.blockName : null; },
  getPlayerDbValue: (p, k) => (db[p + k] === undefined ? null : db[p + k]), setPlayerDbValue(p, k, v) { db[p + k] = v; }, getLobbyDbValue: (k) => (lobby[k] === undefined ? null : lobby[k]), setLobbyDbValue(k, v) { lobby[k] = v; }, getPlayerDbId: (p) => "DB_" + p,
  sendMessage(p, t) { chat.push(p + ": " + (typeof t === "string" ? t : JSON.stringify(t))); }, broadcastMessage() {}, getEntityName: (p) => names[p] || "", getPlayerIds: () => Object.keys(pos), getMobIds: () => Object.keys(mobs), getPosition(p) { const q = pos[p] || (mobs[p] && mobs[p].pos); if (!q) throw new Error("gone " + p); return q.slice(); },
  getPlayerFacingInfo: (p) => ({ camPos: [pos[p][0], pos[p][1] + 1.6, pos[p][2]], dir: facing[p] || [0, 0, 1] }), getHeldItem: (p) => (hand[p] ? { name: hand[p] } : null), setBlock() {}, configureShopCategory() {}, createShopItem() {}, getItemSlot: () => ({ name: "Smartphone" }),
  getBlock: (x, y, z) => (y < 5 ? "Grass Block" : z === 30 && y < 12 ? "Red Concrete" : "Air"), getHealth: (p) => (hp[p] === undefined ? 100 : hp[p]), isPlayerCrouching: (p) => !!crouch[p], isMobile: () => mobile, setCameraZoom() {}, getInventoryItemAmount: (p) => bag[p] || 0, removeItemName(p, n, k) { bag[p] = (bag[p] || 0) - k; }, giveItem(p, n, k) { bag[p] = (bag[p] || 0) + k; return k; }, setCameraDirection() {}, playSound() {},
  getEntityType: (id) => (mobs[id] ? mobs[id].type : "Player"), getPlayerCosmetic: (p, part) => (part === "body" ? "body_1_" + p[1] : null), getClientOption: (p, k) => (opt[p + k] === undefined ? (k === "playerZoom" ? 0 : null) : opt[p + k]),
  setClientOption(p, k, v) {
    if (!pos[p]) throw new Error("no player");
    if (k === "gameCamera") {
      if (refuseCam && v.mode !== "default") throw new Error("no camera"); if (v.mode === "path" && refusePath > 0) { refusePath--; throw new Error("no path"); }
      if (!["default", "fixed", "path"].includes(v.mode)) throw new Error("mode " + v.mode);
      if (v.mode === "fixed" && !(three(v.position) && unit(v.lookDirection) && v.fov >= 1 && v.fov <= 120)) throw new Error("bad fixed " + JSON.stringify(v));
      if (v.mode === "path") { const K = v.keyframes; if (!(K.length >= 2 && K[0].timeMs === 0 && K.every((q, i) => three(q.position) && unit(q.lookDirection) && q.fov >= 1 && q.fov <= 120 && (!i || q.timeMs > K[i - 1].timeMs)))) throw new Error("bad path " + JSON.stringify(K.slice(0, 3))); }
      const t = v.transition; if (t && !(t.outMs >= 200 && t.inMs >= 200 && t.holdMs <= 5000)) throw new Error("bad transition");
      if (v.mode !== "default" && !((v.hideHud || v.mode === "fixed" || ctx.CAM_REAL[p] && ctx.CAM_REAL[p].opt.hud || snsHud) && (v.letterbox || !v.hideHud)) && !/zoom|fov/.test(db[p + "phone_cam_view"] || "")) throw new Error("bars and HUD");
      cams.push(Object.assign({ at: clock, p }, v));
    }
    opt[p + k] = v;
  }
};
process.on("uncaughtException", (e) => { console.log("STOPPED: " + e.stack.split("\n").slice(0, 3).join("\n") + "\n" + [...new Set(errors)].slice(0, 30).join("\n")); process.exit(1); });
const outer = () => [].concat(...Object.values(ctx.OUTS).map((o) => o.chrome));                       // what the others see of a phone in use (03_outside.js)
const inner = () => [...meshes].filter(([id]) => !outer().includes(id)).map((q) => q[1]);              // everything else: only for its owner
let ctx; const boot = () => { ctx = { api, Math, Date: { now: () => clock }, console, JSON, PHONE_DEBUG: (e) => errors.push(e.stack || String(e)) }; vm.createContext(ctx); vm.runInContext(code, ctx); ctx.PHONE_CONFIG.CAM_MOVIE_FLOW = "frames"; };
const check = (c, l) => { if (!c) errors.push("CHECK FAILED: " + l); }, tick = (ms) => { for (let t = 0; t < ms; t += 50) { clock += 50; ctx.tick(50); } }, click = (alt, p) => ctx.onPlayerClick(p || "p1", !!alt, 0, 0, 0, null, null);
const cam = () => cams[cams.length - 1] || { mode: "none" }, real = () => ctx.CAM_REAL.p1, ph = () => ctx.PHONES.p1, press = (b) => { tick(350); ctx.phonePressBtn("p1", b); }, people = () => [...meshes.values()].filter((m) => m.type === "Person"), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), says = (r, n) => chat.slice(n || 0).some((c) => r.test(c));
const join = (p, at) => { pos[p] = at; db[p + "phone_lang_ok"] = true; db[p + "phone_letters"] = "off"; db[p + "phone_far"] = "on,0,2"; ctx.onPlayerJoin(p); tick(100); };
const normal = (what) => { check((cam() || { mode: "default" }).mode === "default" && !real() && !db.p1phone_cam_view && !opt.p1cameraTint && !opt.p1lightingOverride, what + ": normal view " + (cam() || {}).mode); for (const id of [...Object.keys(pos), ...Object.keys(mobs)]) check(id === "p1" ? api.getOtherEntitySetting("p1", id, "opacity") === 1 : api.getOtherEntitySetting("p1", id, "canSee") !== false, what + ": " + id + " is visible"); check(!people().length, what + ": the people of the video are gone"); if (!ph()) check(meshes.size === 0 && ctx.PMESH_COUNT === 0, what + ": no mesh left " + meshes.size); };
const ui = () => opt.p1customButtons || [], ids = () => ui().map((b) => b.id.replace("phone_real_", "")).join(), top = () => (Array.isArray(opt.p1middleTextTop) ? opt.p1middleTextTop.map((q) => q.str).join("") : opt.p1middleTextTop || ""), hit = (b) => { tick(200); ctx.onPlayerPressedButton("p1", "phone_real_" + b); tick(50); };
const boxText = () => { const t = opt.p1RightInfoText; return Array.isArray(t) ? t.map((q) => q.str || "").join("") : t || ""; }, sns = () => ph() && ph().appState.sns, labels = () => Object.keys(set).filter((k) => /^p1>\d+\.nameTagInfo$/.test(k) && meshes.has(+k.slice(3).split(".")[0])).map((k) => set[k].content[0].str || "");
const clean = (what) => { normal(what); check(!ui().length && !top(), what + ": buttons and text at the top are gone " + ids() + top()); check(!opt.p1minChunkAddDist || opt.p1minChunkAddDist[0] === 2, what + ": world size is normal"); };
opt.p1minChunkAddDist = [2, 2]; db.p1phone_apps = JSON.stringify(["map", "bank", "casino", "board", "camera", "gallery", "sns", "store", "settings"]); db.p1phone_apps_ver = 9;
boot(); opt.p1RightInfoText = "[04:21] old text"; join("p1", [0.5, 5, 0.5]); join("p2", [4, 5, 9]); join("p3", [0, 5, 60]); hand.p2 = "Oak Planks";


const seen = (re) => re.test(labels().join("|")), btn = (b) => Object.values(ctx.PMESH).filter((m) => m.btnId === b), item = () => { tick(400); ctx.togglePhone("p1"); }, st = () => ph().appState.home, words = () => labels().join("|");
const calm = (what) => { for (const b of [...new Set(Object.values(ctx.PMESH).map((m) => m.btnId).filter(Boolean))]) check(b.length > 0, what + b); check(!ph().overBudget, what + ": nothing left out " + ph().overBudget); check(inner().length <= 98, what + ": meshes " + meshes.size); check(!/undefined|NaN/.test(words()), what + ": " + words()); };
for (const mode of ["label", "off"]) {
  ctx.phoneTextCfg("p1").on = mode === "label"; if (ph()) ctx.closePhone("p1"); ctx.PPD.p1.news = []; ctx.PPD.p1.badge = {}; ctx.PPD.p1.mail = [];
  // ---- 1) lock screen -------------------------------------------------------------------------------------------------------------------------
  item(); check(ph() && st().lock && seen(/クリックで開く/) && seen(/曜日/), mode + ": the phone comes out locked " + words()); calm("lock"); check(!btn("__app:bank").length, "no icons yet");
  tick(1000); check(st().lock, "still locked"); tick(1200); check(!st().lock && btn("__app:bank").length, "opens by itself"); check(!seen(/クリックで開く/), "lock screen is gone");
  item(); check(!ph() && !meshes.size, "the item again: closed"); item(); facing.p1 = [0, 0, 1]; tick(300); click(true); tick(100); check(ph() && !st().lock, "a click anywhere opens it"); ctx.closePhone("p1");
  item(); press("__close"); check(!ph() && !meshes.size, "CLOSE works while it is locked"); item(); press("__home"); check(ph() && !st().lock, "HOME opens it"); ctx.closePhone("p1");
  ctx.playerCommand("p1", "/phone_lock off"); item(); check(ph() && !st().lock && btn("__app:bank").length, "/phone_lock off"); check(db.p1phone_lock === "off", "saved"); ctx.closePhone("p1"); ctx.playerCommand("p1", "/phone_lock on");
  // ---- 2) news and badges -----------------------------------------------------------------------------------------------------------------------
  tick(5000); ctx.mailSend("p2", "p1", "come to the castle"); const P = ctx.snsPost("p1", "hello " + mode); tick(16000); ctx.snsLike("p2", P); tick(100); check(!meshes.size, "closed: nothing on the screen");
  item(); check(seen(/castle/) && seen(/投稿にいいねしました/) && seen(/今/), mode + ": what came meanwhile " + words()); calm("news"); tick(3000); check(st().lock, "more time to read"); tick(5000); check(!st().lock, "then it opens");
  check(ctx.phoneBadge("p1", "mail") === 1 && ctx.phoneBadge("p1", "sns") === 1, "numbers"); check(labels().filter((s) => s === "1").length >= 1, "red number on the icon " + words()); calm("home");
  ctx.PHONE_CONFIG.SNS_REAL_FEED = false; ctx.phoneOpenApp("p1", "sns"); tick(300); check(ctx.phoneBadge("p1", "sns") === 0, "seen"); ctx.PD("p1").mail.forEach((m) => (m.read = true)); ctx.phoneOpenApp("p1", "home"); tick(300); check(!labels().some((s) => s === "1"), "number gone " + words()); ctx.closePhone("p1");
  item(); check(!seen(/castle/), "old news are gone"); tick(6000); ctx.PPD.p1.lastClick = 0; ctx.closePhone("p1"); tick(200); ctx.mailSend("p2", "p1", "second"); item(); check(seen(/second/), "new one"); press("__app:mail"); tick(300); check(ph().app === "mail" && ctx.phoneBadge("p1", "mail") === 0 && !st().lock, "a click on it opens the app"); ctx.closePhone("p1"); check(!meshes.size, "no mesh left");
  item(); tick(5000); ctx.closePhone("p1"); item(); ctx.mailSend("p2", "p1", "while locked"); tick(100); check(st().lock && seen(/while locked/), "comes in on the lock screen"); ctx.closePhone("p1");
  // ---- 3) an app grows out of its icon --------------------------------------------------------------------------------------------------------------
  ctx.openPhone("p1", "home"); tick(400); press("__app:bank"); check(ph().app === "home" && meshes.size < 30, "first the plate"); const m0 = [...meshes.keys()]; ctx.phonePressBtn("p1", "__app:map"); tick(200); check(ph().app === "bank", "then the app, a click between does nothing"); tick(400); press("__home"); check(ph().app === "home", "clicks work again");
  press("__app:store"); ctx.closePhone("p1"); tick(300); check(!ph() && !meshes.size, "closed while it grows: nothing left"); ctx.openPhone("p1", "home"); tick(400); press("__app:bank"); ctx.rebuildPhone("p1"); tick(600); press("__app:store"); tick(300); check(ph().app === "store", "built again while it grows: not stuck " + ph().app); ctx.closePhone("p1");
}
// ---- 4) dark look -------------------------------------------------------------------------------------------------------------------------------------
{
  ctx.phoneTextCfg("p1").on = true; const all = ctx.PPD.p1.apps.slice(); for (const a of ["blozon", "games", "stock", "stats", "mail", "calc"]) if (!ctx.PPD.p1.apps.includes(a)) ctx.PPD.p1.apps.push(a);
  for (const lang of ["jp", "en"]) { ctx.PPD.p1.lang = lang; for (const a of ["bank", "casino", "store", "settings", "blozon", "games", "stock", "stats", "mail", "calc", "map"]) { ctx.openPhone("p1", a); tick(500); calm(lang + " " + a); check(labels().includes(ctx.appName("p1", ctx.APP_REGISTRY[a])), a + ": its name at the top " + words()); if (lang === "en") check(!/[\u3040-\u30ff\u4e00-\u9fff]/.test(words()), a + " English: " + words()); } }
  ctx.PPD.p1.lang = "jp"; ctx.PPD.p1.coins = 100; ctx.PPD.p1.bank = 54321; ctx.openPhone("p1", "bank"); tick(500); check(labels().includes("54,321") && labels().includes("口座残高"), "balance as real text"); press("dep:100"); tick(200); check(labels().includes("54,421"), "and it changes");
  ctx.openPhone("p1", "settings"); tick(300); const lit = () => ph().lit; check(["言語", "時間帯", "通知音", "ロック画面", "画面の文字", "近さ", "向き", "壁紙", "フレーム"].every((w) => labels().includes(w)), "list " + words());
  const S0 = ctx.PPD.p1.sound; press("sound"); check(ctx.PPD.p1.sound === !S0, "switch: sound"); press("sound"); press("lock"); check(db.p1phone_lock === "off" && seen(/オフ/), "switch: lock screen"); press("lock"); check(db.p1phone_lock === "on");
  for (const m of btn("sound")) if (m.lw > 0.3 * ph().S) { const z = ctx.Z_UI * ph().S; check(m.lz + m.ld / 2 > z + 0.008 * ph().S, "the edge of the chosen line is behind it"); }
  press("view:wall"); tick(200); check(btn("theme:3").length, "wallpapers"); press("theme:3"); tick(500); check(ctx.PPD.p1.theme === ctx.THEMES[3].color, "chosen"); ctx.openPhone("p1", "settings"); tick(300); press("lang:en"); tick(400); check(ctx.PPD.p1.lang === "en", "language"); ctx.openPhone("p1", "settings"); tick(300); check(labels().includes("Language"), "English list"); press("lang:jp"); tick(400); check(ctx.PPD.p1.lang === "jp", "and back");
  ctx.PPD.p1.apps = all; ctx.openPhone("p1", "store"); tick(300); check(btn("get:calc").length && labels().includes("入手"), "store: small button"); press("get:calc"); tick(6000); check(ctx.PPD.p1.apps.includes("calc"), "installed"); ctx.closePhone("p1"); tick(200); check(!meshes.size, "no mesh left at the end " + meshes.size);
}
if (errors.length) { console.log("FAILED (" + errors.length + "):\n" + [...new Set(errors)].slice(0, 40).join("\n")); process.exit(1); }
console.log("[look_test] OK");
