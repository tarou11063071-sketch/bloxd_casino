// phone/test/real_sns_test.js - SNS WITH REAL PICTURES: posts open as the game draws them, videos as real photos one after another; no text at the side; no board app.
//   node build.js && node test/real_sns_test.js        (FILE=... tests another file)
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
      if (v.mode !== "default" && !((v.hideHud || v.mode === "fixed" || ctx.CAM_REAL[p] && ctx.CAM_REAL[p].opt.hud || snsHud) && v.letterbox) && !/zoom|fov/.test(db[p + "phone_cam_view"] || "")) throw new Error("bars and HUD");
      cams.push(Object.assign({ at: clock, p }, v));
    }
    opt[p + k] = v;
  }
};
process.on("uncaughtException", (e) => { console.log("STOPPED: " + e.stack.split("\n").slice(0, 3).join("\n") + "\n" + [...new Set(errors)].slice(0, 30).join("\n")); process.exit(1); });
let ctx; const boot = () => { ctx = { api, Math, Date: { now: () => clock }, console, JSON, PHONE_DEBUG: (e) => errors.push(e.stack || String(e)) }; vm.createContext(ctx); vm.runInContext(code, ctx); ctx.PHONE_CONFIG.SNS_REAL_FEED = false; ctx.PHONE_CONFIG.CAM_MOVIE_FLOW = "frames"; };
const check = (c, l) => { if (!c) errors.push("CHECK FAILED: " + l); }, tick = (ms) => { for (let t = 0; t < ms; t += 50) { clock += 50; ctx.tick(50); } }, click = (alt, p) => ctx.onPlayerClick(p || "p1", !!alt, 0, 0, 0, null, null);
const cam = () => cams[cams.length - 1] || { mode: "none" }, real = () => ctx.CAM_REAL.p1, ph = () => ctx.PHONES.p1, press = (b) => { tick(350); ctx.phonePressBtn("p1", b); }, people = () => [...meshes.values()].filter((m) => m.type === "Person"), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), says = (r, n) => chat.slice(n || 0).some((c) => r.test(c));
const join = (p, at) => { pos[p] = at; db[p + "phone_lang_ok"] = true; db[p + "phone_letters"] = "off"; db[p + "phone_far"] = "on,0,2"; ctx.onPlayerJoin(p); tick(100); };
const normal = (what) => { check((cam() || { mode: "default" }).mode === "default" && !real() && !db.p1phone_cam_view && !opt.p1cameraTint && !opt.p1lightingOverride, what + ": normal view " + (cam() || {}).mode); for (const id of [...Object.keys(pos), ...Object.keys(mobs)]) check(id === "p1" ? api.getOtherEntitySetting("p1", id, "opacity") === 1 : api.getOtherEntitySetting("p1", id, "canSee") !== false, what + ": " + id + " is visible"); check(!people().length, what + ": the people of the video are gone"); if (!ph()) check(meshes.size === 0 && ctx.PMESH_COUNT === 0, what + ": no mesh left " + meshes.size); };
const ui = () => opt.p1customButtons || [], ids = () => ui().map((b) => b.id.replace("phone_real_", "")).join(), top = () => (Array.isArray(opt.p1middleTextTop) ? opt.p1middleTextTop.map((q) => q.str).join("") : opt.p1middleTextTop || ""), hit = (b) => { tick(200); ctx.onPlayerPressedButton("p1", "phone_real_" + b); tick(50); };
const boxText = () => { const t = opt.p1RightInfoText; return Array.isArray(t) ? t.map((q) => q.str || "").join("") : t || ""; }, sns = () => ph() && ph().appState.sns, labels = () => Object.keys(set).filter((k) => /^p1>\d+\.nameTagInfo$/.test(k) && meshes.has(+k.slice(3).split(".")[0])).map((k) => set[k].content[0].str || "");
const clean = (what) => { normal(what); check(!ui().length && !top(), what + ": buttons and text at the top are gone " + ids() + top()); check(!opt.p1minChunkAddDist || opt.p1minChunkAddDist[0] === 2, what + ": world size is normal"); };
opt.p1minChunkAddDist = [2, 2]; db.p1phone_apps = JSON.stringify(["map", "bank", "casino", "board", "camera", "gallery", "sns", "store", "settings"]); db.p1phone_apps_ver = 9;
boot(); opt.p1RightInfoText = "[04:21] old text"; join("p1", [0.5, 5, 0.5]); join("p2", [4, 5, 9]); join("p3", [0, 5, 60]); hand.p2 = "Oak Planks";

// ---- 1) no text at the side of the screen, no board app ------------------------------------------------------------------------------------
{
  tick(300); check(boxText() === "", "the old text at the side goes: " + boxText()); check(!ctx.APP_REGISTRY.board && !ctx.PPD.p1.apps.includes("board") && ctx.PPD.p1.apps.includes("sns"), "no board app, also in an old list"); check(!/掲示板/.test(code), "no word of it");
  for (const a of ["home", "map", "bank", "casino", "store", "settings", "sns", "gallery", "camera"]) { ctx.openPhone("p1", a); tick(700); check(a === "camera" ? !!ctx.CAM_VIEW.p1 : ph() && ph().app === a, "opens " + a); check(boxText() === "", a + ": nothing at the side " + boxText()); }
  ctx.openPhone("p1", "bank"); tick(300); ctx.PPD.p1.coins = 4321; tick(600); check(labels().some((s) => /4,321/.test(s)), "coins are on the phone: " + labels().join("|")); ctx.PPD.p1.coins = 4322; tick(600); check(labels().filter((s) => /4,32\d/.test(s)).join() === "財布 4,322", "and change: " + labels().join("|")); const n = meshes.size; for (let i = 0; i < 20; i++) { ctx.PPD.p1.coins = 5000 + i; tick(100); } check(meshes.size === n, "no more meshes with every change " + n + " " + meshes.size);
  ctx.playerCommand("p1", "/phone_hud on"); tick(300); check(/銀行/.test(boxText()) && !labels().some((s) => /^財布/.test(s)), "/phone_hud on: the text is back"); check(db.p1phone_hud_text === "on", "saved"); ctx.playerCommand("p1", "/phone_hud off"); tick(300); check(boxText() === "" && labels().some((s) => /^財布/.test(s)), "/phone_hud off"); ctx.closePhone("p1"); tick(100); check(boxText() === "" && !meshes.size, "closed: nothing");
}
// ---- 2) a video is made of real photos ---------------------------------------------------------------------------------------------------------
const truth = [];
const record = (ms) => {
  ctx.PPD.p1.camVideo = true; ctx.openPhone("p1", "camera"); tick(600); click(); const t0 = clock; truth.length = 0;
  for (let i = 0; clock - t0 < ms; i++) { const a = 0.5 * Math.sin(i * 0.04); facing.p1 = [Math.sin(a), 0, Math.cos(a)]; pos.p1 = [0.5 + i * 0.03, 5, 0.5 + i * 0.05]; pos.p2 = [4 - i * 0.03, 5, 9]; truth.push({ t: clock - t0, cam: [pos.p1[0], 6.6, pos.p1[2]], dir: facing.p1.slice(), p2: pos.p2.slice() }); tick(50); }
  for (let i = 0; i < 60 && !(real() && real().movie); i++) tick(50);
};
{
  record(7900); const V = real(); check(V && V.frames, "the video starts, as frames"); check(cam().mode === "fixed" && cam().transition, "first a fade"); check(!ui().length && cam().hideHud, "own video: only the picture");
  while (clock < V.t0) tick(50); const from = cams.length, m0 = meshes.size; let worst = 0, off = 0; const body = people()[0];
  for (let i = 0; i < 60; i++) { tick(50); const c = cam(), t = V.sec, q = truth.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a)); worst = Math.max(worst, dist(c.position, q.cam)); const l = truth.reduce((a, b) => (Math.abs(b.t - t - 100) < Math.abs(a.t - t - 100) ? b : a)); if (i > 2) off = Math.max(off, dist(body.pos, l.p2)); }
  const got = cams.slice(from); check(got.length >= 29 && got.length <= 31, "3 s = 30 real photos: " + got.length); check(got.every((c) => c.mode === "fixed" && c.blendInMs === 0 && c.hideHud && c.letterbox), "each one stands still, no gliding"); check(got.every((c, i) => !i || c.at - got[i - 1].at === 100), "one every 100 ms"); check(new Set(got.map((c) => c.position.join())).size > 25, "each from its own place"); check(worst < 0.15, "camera of the moment: " + worst.toFixed(3)); check(off < 0.3, "people of the moment: " + off.toFixed(3)); check(meshes.size === m0, "no mesh is left behind by a frame");
  tick(V.movie.dur + 200); check(real() === V && V.sec < 6000 && people().length === 1, "from the start again");
  click(true); tick(100); const k = V.k, n = cams.length; check(V.pause !== null && /PAUSE|一時停止/.test(top()) && ids() === "back1,next1,pause,flow,post", "right click = pause, buttons: " + ids() + " / " + top()); check(!cam().hideHud, "buttons can be seen"); tick(1000); check(cams.length === n, "stands still"); check(new Set(ui().map((b) => b.keycode)).size === ui().length && ui().every((b) => b.icon && b.description), "each with its key, icon and words");
  hit("next1"); check(Math.round(V.pause / 100) === k + 1 && cams.length === n + 1, "one frame on"); hit("back1"); hit("back1"); check(Math.round(V.pause / 100) === k - 1, "and back"); check(new RegExp("コマ " + k + " / ").test(top()), "number of the frame: " + top());
  hit("flow"); check(!V.frames && db.p1phone_movie_flow === "smooth" && V.pause !== null, "O: smooth, remembered"); hit("pause"); check(V.pause === null && cam().mode === "path" && !ui().length && !top(), "goes on as one flight, buttons away"); click(true); tick(100); hit("flow"); check(V.frames, "frames again"); hit("pause"); tick(300); check(cam().mode === "fixed" && V.pause === null, "photos again");
  click(); tick(600); check(ph() && ph().app === "camera" || ph(), "the phone is back"); clean("after the video");
  ctx.playerCommand("p1", "/video_play smooth"); check(db.p1phone_movie_flow === "smooth", "/video_play smooth"); ctx.playerCommand("p1", "/video_play frames"); check(db.p1phone_movie_flow === "frames", "/video_play frames");
}
// ---- 3) own video, POST TO SNS: written, posted, and shown for real ------------------------------------------------------------------------------
let vid;
{
  ctx.openPhone("p1", "video"); press("vfull"); tick(1000); click(true); tick(200); hit("post"); tick(600); check(sns() && sns().view !== "feed", "POST TO SNS: the page for a new post " + (sns() || {}).view); clean("composer"); tick(16000);
  press("only"); tick(100); vid = ctx.snsStore().posts[0]; check(vid && vid.video && real() && real().opt.sns.id === vid.id && !ph(), "posted: opens for real at once"); tick(1200); check(ids() === "prev,next,pause,flow,like,reply", "buttons of a post: " + ids()); check(/POST 1 \/ 1/.test(top()) && /Taro/.test(top()) && /IMP \d+/.test(top()) && !/undefined|NaN/.test(top()), "the post is at the top: " + top()); check(boxText() === "", "nothing at the side"); check(top().split("\n").length <= 5, "small");
  hit("next"); check(real().opt.sns.id === vid.id && /この先に/.test(top()), "no other post: a note " + top()); click(); tick(600); check(ph().app === "sns" && sns().cur === vid.id, "click = back at the post"); clean("own post");
}
// ---- 4) photos: posted, seen by others, from post to post -----------------------------------------------------------------------------------------
const shoot = () => { ctx.PPD.p1.camVideo = false; ctx.openPhone("p1", "camera"); tick(1000); click(); tick(6000); if (ctx.CAM_VIEW.p1) ctx.camViewEnd && ctx.camViewEnd("p1"); if (ph()) ctx.closePhone("p1"); tick(200); return ctx.photosOf("p1")[0]; };
{
  const p = shoot(); check(p && p.real, "a photo with its place"); ctx.closePhone("p1"); tick(16000); const A = ctx.snsPost("p1", "first real photo", p); tick(16000); const T = ctx.snsPost("p1", "only words"); tick(16000);
  const q = JSON.parse(JSON.stringify(p)); q.id = "p_far"; q.real.o = [500, 6, 0]; const F = ctx.snsPost("p2", "far away", q); tick(16000); const B = ctx.snsPost("p2", "second real photo with a long text that goes on and on and on, so that it needs more than one line up there", p); tick(200); check(A && T && F && B, "posts are there");
  pos.p1 = [2, 5, 2]; ctx.openPhone("p1", "sns"); tick(500); check(sns().cur === B.id, "newest first"); const seen = B.impressions; const V0 = labels().join("|"); check(/本物の写真を見る/.test(V0), "the picture says that it opens for real: " + V0);
  press("photo"); tick(1000); check(real() && !real().movie && cam().mode === "fixed" && dist(cam().position, p.real.o) < 0.01 && !ph(), "click: the real picture, from the place of the photo"); check(ids() === "prev,next,like,reply", ids()); check(/POST 1 \/ 5/.test(top()) && /Hanako/.test(top()) && /second real/.test(top()), top()); check(top().split("\n").length <= 5, "at most a few lines"); tick(800); check(B.impressions === seen + 1 || seen >= 1, "counts as seen " + seen + " " + B.impressions); const imp = B.impressions; tick(3000); check(B.impressions === imp, "once");
  hit("like"); tick(100); check(B.likes.length === 1 && /LIKE 1 \(済\)/.test(top()), "LIKE " + top()); hit("like"); check(B.likes.length === 0, "and away again");
  const oldIds = real().ids.slice(); hit("next"); check(real().opt.sns.id === A.id, "next: far away and words only are skipped"); check(cam().transition, "with a fade"); tick(1000); check(oldIds.every((i) => !meshes.has(i)), "meshes of the picture before are gone"); check(/POST 4 \/ 5/.test(top()) && /first real/.test(top()), top()); check(!ph(), "without the phone");
  hit("next"); tick(1000); check(real().opt.sns.id === vid.id && real().movie && real().frames && people().length === 1, "then the video, as frames"); tick(1500); check(/\[VIDEO\]/.test(top()), top()); hit("pause"); check(real().pause !== null && /back1/.test(ids())); hit("pause"); hit("prev"); tick(1000); check(real().opt.sns.id === A.id && !real().movie && real().opt.sns.order.length === 5, "and back to the photo"); check(api.getOtherEntitySetting("p1", "p2", "canSee") === false, "nobody of now");
  hit("reply"); tick(600); check(ph() && ph().app === "sns" && sns().view === "thread" && sns().post === A.id, "REPLY opens the replies on the phone"); clean("reply"); ctx.closePhone("p1"); tick(100);
  ctx.PPD.p1.lang = "en"; ctx.openPhone("p1", "sns"); tick(500); press("photo"); tick(1000); hit("next"); tick(900); check(/PREV$/.test(ui()[0].description) && !/[\u3040-\u30ff]/.test(top() + JSON.stringify(ui())), "English " + top()); ctx.PPD.p1.lang = "jp";
  // hurt, moved away, deleted, left, new code: everything back
  hp.p1 = 50; tick(200); clean("hurt"); hp.p1 = undefined; tick(300); if (ph()) ctx.closePhone("p1"); tick(100);
  ctx.openPhone("p1", "sns"); tick(500); press("photo"); tick(1000); const L = ctx.snsStore().posts; const at = L.findIndex((x) => x.id === real().opt.sns.id), D = L[at]; L.splice(at, 1); tick(800); check(!real(), "deleted post closes"); clean("deleted"); L.splice(at, 0, D); ctx.closePhone("p1"); tick(200);
  ctx.openPhone("p1", "sns"); tick(500); press("photo"); tick(1000); ctx.snsFlush && ctx.snsFlush(0); tick(1500); const left = [...meshes.keys()]; boot(); ctx.tick(50); tick(300); check(left.every((i) => !meshes.has(i)), "new code: old meshes are gone"); clean("new code");
  ctx.openPhone("p1", "sns"); tick(500); press("photo"); tick(1000); check(real(), "opens again"); const w = pos.p1; ctx.onPlayerLeave("p1"); delete pos.p1; tick(100); check(!meshes.size, "left: no mesh"); opt.p1customButtons = null; opt.p1middleTextTop = ""; join("p1", w); tick(300); clean("came back");
  // far away: only on the phone
  pos.p1 = [900, 5, 0]; ctx.openPhone("p1", "sns"); tick(500); check(/遠い \d+m/.test(labels().join("|")), "says how far: " + labels().join("|")); press("photo"); tick(300); check(!real() && ph(), "stays on the phone"); ctx.closePhone("p1"); pos.p1 = w; tick(100);
  const none = ctx.onPlayerPressedButton("p1", "phone_real_like"); check(none === undefined, "button without a picture: nothing"); ctx.onPlayerPressedButton("p1", "other");
}
// ---- 5) the game knows no buttons / no text at the top: the picture still opens ---------------------------------------------------------------------
{
  const was = api.setClientOption; api.setClientOption = function (p, k, v) { if (k === "customButtons" || k === "middleTextTop" && typeof v !== "string") throw new Error("unknown option " + k); return was.call(api, p, k, v); };
  ctx.openPhone("p1", "sns"); tick(500); press("photo"); tick(1000); check(real() && typeof opt.p1middleTextTop === "string" && /Hanako/.test(opt.p1middleTextTop), "plain text instead"); click(); tick(600); check(ph() && ph().app === "sns", "click = back works"); api.setClientOption = was; ctx.closePhone("p1"); tick(200); clean("no buttons");
}
for (let i = errors.length - 1; i >= 0; i--) if (/unknown option/.test(errors[i])) errors.splice(i, 1);
if (errors.length) { console.log("FAILED (" + errors.length + "):\n" + [...new Set(errors)].slice(0, 40).join("\n")); process.exit(1); }
console.log("[real_sns_test] OK");
