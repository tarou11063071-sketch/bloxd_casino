// phone/test/save_test.js - the game stops a tick that takes too long: photos are saved in small parts all the same.
// Then: posting with the chat, with /post, with pictures, and all of it again after the code was started anew.
//   node build.js && node test/save_test.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const code = fs.readFileSync(path.join(__dirname, "..", "dist_world_code.js"), "utf8");
const errors = [], chat = [], db = {}, lobby = {}, opt = {}, meshes = new Map(), pos = { p1: [0.5, 5, 0.5], p2: [3.5, 5, 9.5] }, facing = { p1: [0, 0, 1], p2: [0, 0, -1] };
let base = 1766000000000, start = Date.now(), nextId = 1, near = 0, asked = 0, ctx;
const check = (c, l) => { if (!c) errors.push("CHECK FAILED: " + l); }, now = () => base + Date.now() - start;
const api = {
  attemptCreateMeshEntity(k, o) { meshes.set(nextId, { o }); return nextId++; }, setPosition(id) { if (!meshes.has(id)) throw new Error("no mesh"); }, setEntityRotation() {}, getEntityRotation: () => [0, 0, 0], deleteMeshEntity(id) { meshes.delete(id); }, updateMeshEntity() {},
  setTargetedPlayerSettingForEveryone() {}, setOtherEntitySetting() {}, setOtherEntitySettings() {}, getOtherEntitySetting: () => null, getPlayerDbValue: (p, k) => (db[p + k] === undefined ? null : db[p + k]), setPlayerDbValue(p, k, v) { db[p + k] = v; }, getLobbyDbValue: (k) => (lobby[k] === undefined ? null : lobby[k]), setLobbyDbValue(k, v) { lobby[k] = v; },
  sendMessage(p, t) { chat.push(p + ": " + (typeof t === "string" ? t : JSON.stringify(t))); }, getEntityName: (p) => ({ p1: "Taro", p2: "Ken" }[p]), getPlayerDbId: (p) => "db" + p, getPlayerIds: () => Object.keys(pos), getPosition: (p) => pos[p].slice(), getPlayerFacingInfo: (p) => ({ camPos: [pos[p][0], pos[p][1] + 1.6, pos[p][2]], dir: facing[p] }),
  getHeldItem: () => null, getItemSlot: () => ({ name: "Smartphone" }), giveItem() {}, setBlock() {}, configureShopCategory() {}, createShopItem() {}, getMobIds: () => [], getEntityType: () => "Player", getClientOption: (p, k) => (opt[k] === undefined ? null : opt[k]), setClientOption(p, k, v) { opt[k] = v; }, setCameraZoom() {}, setCameraDirection() {},
  playSound() {}, isPlayerCrouching: () => false, getHealth: () => 100, isNearInterrupt() { asked++; return near === 1; },
  getBlock(x, y, z) { const h = 4 + ((x * 7 + z * 13) % 5 === 0 && z > 12 ? 3 : 0); return y > h ? "Air" : (x * 31 + z * 17 + y * 5) % 11 === 0 ? "Maple Wood Planks" : y === h ? "Grass Block" : x & 1 ? "Stone" : "Dirt"; }
};
const boot = () => { ctx = { api, Math, Date: { now }, console, JSON, PHONE_DEBUG: (e) => { const s = e.stack || String(e); if (!/is not a function/.test(s)) errors.push(s); } }; vm.createContext(ctx); vm.runInContext(code, ctx); ctx.onPlayerJoin("p1"); ctx.onPlayerJoin("p2"); };
const tick = (ms) => { for (let t = 0; t < ms; t += 50) { base += 50; ctx.tick(50); } }, wait = (f, ms) => { for (let t = 0; t < ms && !f(); t += 500) tick(500); return f(); };
const quiet = () => { for (const k in ctx.CAM_VIEW) ctx.camViewClose(k); for (const k in ctx.CAM_REAL) ctx.camRealEnd(k); for (const p of ["p1", "p2"]) ctx.closePhone(p, true); tick(300); };
const shot = () => { quiet(); ctx.openPhone("p1", "camera"); tick(1000); if (ctx.CAM_VIEW.p1) ctx.onPlayerClick("p1", false); else ctx.phonePressBtn("p1", "shutter"); };
for (const p of ["p1", "p2"]) { db[p + "phone_lang_ok"] = true; db[p + "sns_rule"] = true; db[p + "phone_far"] = "top,0,2"; }
boot(); tick(200); for (const p of ["p1", "p2"]) ctx.phoneTextCfg(p).seen = true;

// ---- 1) the game says "nearly out of time" at every question: slower, but everything arrives
near = 1; shot(); check(wait(() => ctx.photosOf("p1").length === 1, 90000), "a photo is saved"); check(asked > 100, "asks the game for the time that is left " + asked);
tick(500); check(chat.some((c) => /写真を保存しました/.test(c)) && db.p1phone_photo_0 && ctx.photoOk(JSON.parse(ctx.dbGet("p1", "phone_photo_0"))), "told and written");
near = 0; shot(); check(wait(() => ctx.photosOf("p1").length === 2, 90000), "second photo");
{ // slices: the same result as all at once
  const c = []; for (let i = 0; i < 3000; i++) c.push([(i * 37) % 256, (i * 11) % 256, (i * 5) % 200]); const A = ctx.camPack(c), B = ctx.camPackNew(c); let n = 0; while (!ctx.camPackStep(B, () => true) && n < 9999) n++; check(n > 100 && A.px === B.px && A.pal === B.pal, "in small parts: the same picture " + n);
}
// ---- 2) posting
const posts = () => ctx.snsStore().posts, sns = () => ctx.PHONES.p1 && ctx.PHONES.p1.appState.sns;
quiet(); ctx.openPhone("p1", "sns"); tick(600); ctx.phonePressBtn("p1", "post"); tick(300); ctx.phonePressBtn("p1", "text"); tick(300); check(ctx.onPlayerChat("p1", "チャットから", "all") === false && posts()[0].text === "チャットから", "with the chat"); tick(16000); quiet();
ctx.openPhone("p1", "sns"); ctx.snsKeep = null; tick(300); quiet(); ctx.playerCommand("p1", "/post コマンド から Hello"); check(posts()[0].text === "コマンド から Hello" && !ctx.PENDING_CHAT.p1, "with /post: " + posts()[0].text);
ctx.playerCommand("p1", "/post too early"); check(posts().length === 2 && !ctx.PENDING_CHAT.p1 && ctx.onPlayerChat("p1", "normal") !== false, "too early: the chat stays normal"); ctx.playerCommand("p1", "/post"); check(posts().length === 2 && /post 文章/.test(chat[chat.length - 1]), "how to use it"); tick(16000);
ctx.openSnsComposerWithPhoto("p1", ctx.photosOf("p1")[0]); tick(300); ctx.phonePressBtn("p1", "cap"); tick(300); check(/\/post 文章/.test(chat[chat.length - 1]), "says that there is a command"); ctx.playerCommand("p1", "/post 写真つき"); check(posts()[0].text === "写真つき" && posts()[0].photo && !ctx.PENDING_CHAT.p1, "/post answers the question of the phone"); tick(16000); quiet();
{ const was = ctx.snsPost; ctx.PENDING_CHAT.p1 = { sns: "post", photo: null }; ctx.snsClean = ((f) => () => { ctx.snsClean = f; throw new Error("broken"); })(ctx.snsClean); ctx.onPlayerChat("p1", "x"); check(errors.length && /broken/.test(errors.pop()) && ctx.PENDING_CHAT.p1 && /うまくいきません/.test(chat[chat.length - 1]), "an error is told, the next line counts"); ctx.onPlayerChat("p1", "again"); check(posts()[0].text === "again", "again"); tick(3000); quiet(); }
{ const n = posts().length; boot(); tick(300); check(posts().length === n && posts()[1].photo && ctx.photosOf("p1").length === 2, "all there after a new start: " + posts().length); }
{ // videos of an older version: their text stays, without a text they are left out. The app list may still know the old app
  const n = posts().length, old = (i, text) => { ctx.dbPut(null, ctx.PHONE_CONFIG.DB_SNS_POST + i, JSON.stringify({ id: 900 + i, by: "x", name: "Old", text, time: base, pic: 2, likes: [], replies: [] })); ctx.dbPut(null, ctx.PHONE_CONFIG.DB_SNS_PHOTO + i, JSON.stringify({ id: "v1", post: 900 + i, type: "video", w: 36, h: 24, pal: "", frames: ["a"] })); };
  old(20, "古い動画の文"); old(21, ""); ctx.PPD.p1.apps.push("video"); ctx.savePhoneData("p1"); tick(3000); boot(); tick(300);
  check(posts().length === n + 1 && posts()[0].text === "古い動画の文" && posts()[0].type === "text" && !posts()[0].photo, "an old video post is a text now: " + JSON.stringify(posts()[0]));
  for (const real of [true, false]) { ctx.snsRealFirstSet("p1", real); quiet(); ctx.openPhone("p1", "sns"); tick(1500); check(real ? ctx.CAM_REAL.p1 && ctx.CAM_REAL.p1.kind === "text" : sns() && sns().cur === 920, "it opens " + real); } ctx.snsRealFirstSet("p1", true);
  quiet(); ctx.openPhone("p1", "sns"); ctx.phoneOpenApp("p1", "home"); tick(500); check(ctx.PHONES.p1 && /^(home|lock)$/.test(ctx.PHONES.p1.app), "home screen with the old app list " + (ctx.PHONES.p1 || {}).app); ctx.openPhone("p1", "video"); tick(500); check(!ctx.PHONES.p1 || ctx.PHONES.p1.app !== "video", "no video app"); quiet(); ctx.snsDrop(posts()[0]); tick(1500);
}

// ---- 3) the album opens with the real pictures, like SNS
const V = () => ctx.CAM_REAL.p1, hit = (b) => { tick(300); ctx.onPlayerPressedButton("p1", "phone_real_" + b); tick(900); }, open = () => { ctx.openPhone("p1", "gallery"); tick(1800); };
quiet(); open(); const [P1, P0] = ctx.photosOf("p1"); check(V() && V().ph && V().opt.sns.gal && !ctx.PHONES.p1 && V().opt.sns.id === P1.id && V().kind === "photo", "the newest photo, for real"); check(opt.gameCamera.mode === "fixed" && opt.gameCamera.position.join() === P1.real.o.join(), "the camera stands there");
check(opt.customButtons.map((b) => b.id.replace("phone_real_", "")).join() === "next,prev,like,reply,big,new,exit" && opt.customButtons.some((b) => /お気に入り/.test(b.description)), "buttons " + JSON.stringify(opt.customButtons.map((b) => b.description)));
hit("like"); check(P1.fav && JSON.parse(ctx.dbGet("p1", "phone_photo_" + ctx.PPD.p1.photoSlot[P1.id])).fav, "favorite"); hit("next"); check(V().opt.sns.id === P0.id && V().kind === "photo", "then the older photo"); hit("next"); check(V().opt.sns.id === P0.id && V().note, "the last one");
hit("big"); check(V() && !V().ph && V().photo.id === P0.id, "bigger"); tick(500); ctx.onPlayerClick("p1", false); tick(1800); check(V() && V().ph && V().opt.sns.id === P0.id, "and back in the album"); tick(600); ctx.onPlayerClick("p1", false); tick(900); check(!V() && ctx.PHONES.p1 && ctx.PHONES.p1.app === "gallery" && ctx.PHONES.p1.appState.gallery.id === P0.id && ctx.PHONES.p1.content.some((id) => ctx.PMESH[id].btnId === "menu"), "a click: the page with the menu"); tick(1500); check(!V(), "it stays there");
quiet(); open(); hit("new"); check(sns() && sns().view === "photo" && sns().photo.id === P1.id, "post it"); quiet(); open(); hit("reply"); check(ctx.CAM_VIEW.p1 || ctx.PHONES.p1 && ctx.PHONES.p1.app === "camera", "camera"); quiet(); open(); hit("exit"); check(!V() && !ctx.PHONES.p1, "closed");
pos.p1 = [400.5, 5, 0.5]; open(); check(V() && V().kind === "far", "far away: the small photo on the same phone " + (V() && V().kind)); quiet(); pos.p1 = [0.5, 5, 0.5];
ctx.snsRealFirstSet("p1", false); open(); check(!V() && ctx.PHONES.p1.app === "gallery", "/sns_real off: the page on the phone"); quiet(); ctx.snsRealFirstSet("p1", true); for (const p of ctx.photosOf("p1").slice()) ctx.photoDelete("p1", p.id); open(); check(!V() && ctx.PHONES.p1.app === "gallery", "empty album"); quiet(); check(!meshes.size, "nothing left " + meshes.size);

// ---- 4) "Argument too large": the game breaks off the whole tick, try / catch does not see it. An endless loop stopped by vm does the same
{
  let max = 500, cut = 0; const set = api.setPlayerDbValue, setL = api.setLobbyDbValue, opt0 = api.setClientOption, big = (v) => { if (Buffer.byteLength(typeof v === "string" ? v : JSON.stringify(v)) > max) { cut++; for (;;); } };
  api.setPlayerDbValue = (p, k, v) => { big(v); set(p, k, v); }; api.setLobbyDbValue = (k, v) => { big(v); setL(k, v); };
  const run = () => { base += 50; try { vm.runInContext("tick(50)", ctx, { timeout: 400 }); } catch (e) { if (!/timed out/.test(e.message)) throw e; } };
  const P = JSON.parse(JSON.stringify(P1)); P.id = "p_big"; ctx.PPD.p1.photos.length = 0; ctx.photoAdd("p1", P); check(ctx.dbGet("p1", "phone_photo_" + ctx.PPD.p1.photoSlot.p_big) === JSON.stringify(P), "can be read before it is written");
  const post = ctx.snsPost("p2", "あいう".repeat(20), P); check(post, "a post with this photo"); for (let i = 0; i < 80; i++) run();
  check(cut > 0 && cut < 5 && !ctx.DB_QUEUE.length && ctx.DB_LIM <= 500 && lobby.phone_db_part === ctx.DB_LIM, "broken off " + cut + " times, then smaller parts " + ctx.DB_LIM);
  const n = cut; boot(); check(ctx.photosOf("p1").some((q) => q.id === "p_big" && q.px === P.px) && ctx.snsStore().posts[0].photo && ctx.snsStore().posts[0].photo.px === P.px, "everything is there after a new start"); ctx.photosOf("p1").find((q) => q.id === "p_big").fav = true; ctx.photosSave("p1", ctx.photosOf("p1")[0]); for (let i = 0; i < 20; i++) run(); check(cut === n, "the size is remembered");
  ctx.photoDelete("p1", "p_big"); check(!Object.keys(db).some((k) => /^p1phone_photo_/.test(k) && db[k]), "deleted: all parts " + Object.keys(db).filter((k) => /^p1phone_photo_/.test(k) && db[k]));
  ctx.dbPut("p1", "x", "a".repeat(5000)); ctx.dbPut("p2", "y", "b".repeat(5000)); ctx.dbEnd("p1"); check(ctx.DB_QUEUE.length === 1 && db["p1x~1"] && ctx.dbGet("p1", "x").length === 5000, "leaving: written at once"); db["p1x~1"] = "old|zzz"; check(ctx.dbGet("p1", "x") === null, "half written: nothing instead of rubbish"); ctx.onClose && ctx.onClose(); ctx.dbEnd(); check(!ctx.DB_QUEUE.length, "all written at the end");
  api.setClientOption = (p, k, v) => { if (k === "RightInfoText") big(v); opt0(p, k, v); }; max = 300; try { ctx.go = () => ctx.bigOpt("p1", "RightInfoText", ["x".repeat(400)]); vm.runInContext("go()", ctx, { timeout: 300 }); } catch (e) {} run(); let t = ""; try { ctx.go(); } catch (e) { t = e.message; } check(/too large/.test(t) && ctx.BIG_BAD.RightInfoText, "a long text is sent only once " + t); ctx.bigOpt("p1", "RightInfoText", ["short"]);
  api.setPlayerDbValue = set; api.setLobbyDbValue = setL; api.setClientOption = opt0;
}
const E = [...new Set(errors)]; if (E.length) { console.log("FAILED (" + errors.length + "):\n" + E.slice(0, 12).join("\n")); process.exit(1); }
console.log("[save_test] OK");
