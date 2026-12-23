// phone/test/feed_test.js - SNS opens with the real pictures inside a big phone (03_real_phone.js); notifications at the top (03_banner.js)
//   node build.js && node test/feed_test.js        (FILE=... tests another file)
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

const shellLabels = () => real().ph.content.map((id) => set["p1>" + id + ".nameTagInfo"]).filter(Boolean).map((t) => t.content.map((c) => c.str || "").join("")).join("|");
const mine = () => { const V = real(); return V.ph.chrome.concat(V.ph.content); };
const wait = (c, n) => { for (let i = 0; i < (n || 60) && !c(); i++) tick(50); };
const good = (what) => { for (const id of mine()) { check(meshes.has(id), what + ": mesh exists"); check(meshes.has(id) && !meshes.get(id).everyone && set["p1>" + id + ".canSee"] !== false, what + ": only the owner sees it"); } check(mine().length <= 90, what + ": meshes " + mine().length); check(!real().ph.overBudget, what + ": nothing left out"); check(!/undefined|NaN/.test(shellLabels()), what + ": " + shellLabels()); };
const M = (p) => ctx.PPD[p];
// ---- photos, a text, a far one and a video ---------------------------------------------------------------------------------------------
ctx.PPD.p1.camVideo = false; ctx.camStyleSet && ctx.camStyleSet("p1", "view");
ctx.openPhone("p1", "camera"); tick(1000); click(); tick(6000); ctx.closePhone("p1"); if (ctx.CAM_VIEW.p1) ctx.camViewClose("p1"); tick(300); if (ph()) ctx.closePhone("p1"); tick(200);
const p = ctx.photosOf("p1")[0]; check(p && p.real, "a real photo");
ctx.PPD.p1.camVideo = true; ctx.openPhone("p1", "camera"); tick(1000); click(); for (let i = 0; i < 60; i++) { pos.p2 = [4 - i * 0.02, 5, 9]; tick(50); } click(); tick(9000); if (real()) ctx.camRealEnd("p1"); if (ctx.CAM_VIEW.p1) ctx.camViewClose("p1"); tick(300); if (ph()) ctx.closePhone("p1"); tick(200);
const v = ctx.vidsOf("p1")[0]; check(v && v.real, "a real video");
ctx.openPhone("p1", "sns"); tick(1500); check(ph() && ph().app === "sns" && !real() && sns().view === "feed" && /まだ投稿がありません/.test(labels().join("|")), "no posts: the normal page"); ctx.closePhone("p1"); tick(200);
const post = (w, t, x) => { const r = ctx.snsPost(w, t, x); tick(16000); return r; };
const V1 = post("p1", "a video", v), q = JSON.parse(JSON.stringify(p)); q.id = "p_far"; q.real.o = [500, 6, 0];
const F = post("p2", "far away", q), T = post("p2", "only words, nothing else"), A = post("p2", "a real photo #house", p);
// ---- 1) SNS opens with the real picture ----------------------------------------------------------------------------------------------------
{
  ctx.openPhone("p1", "sns"); check(ph() && ph().app === "sns" && sns().auto, "first the start picture of the app"); wait(() => real() && real().ph); tick(700);
  check(real() && real().ph && !ph(), "then the big phone, without the one in the hand"); check(cam().mode === "fixed" && dist(cam().position, p.real.o) < 0.01 && !cam().letterbox && !cam().hideHud, "the camera stands at the photo");
  check(cam().fov > p.real.f && cam().fov <= 120, "wider than the photo: there is a phone around it " + cam().fov); check(real().kind === "photo" && real().opt.sns.id === A.id, "newest first");
  good("photo"); check(/Hanako/.test(shellLabels()) && /a real photo/.test(shellLabels()) && /1 \/ 4/.test(shellLabels()) && /いいね 0/.test(shellLabels()), shellLabels()); check(!top(), "no text at the top of the screen"); check(ids() === "next,prev,like,reply,big,new,exit", ids());
  // the hole is exactly the photo and nothing stands in it
  const f = real().ph, hw = 0.66 / 2, hh = 0.44 / 2, S = f.S, half = Math.tan(p.real.f * Math.PI / 360); check(Math.abs(hh * S / f.D - half) < 0.03, "size of the hole = the photo " + hh * S / f.D + " / " + half);
  for (const id of mine()) { const m = ctx.PMESH[id]; if (m.isLabel) continue; const ox = Math.min(hw, (m.lx + m.lw / 2) / S) - Math.max(-hw, (m.lx - m.lw / 2) / S), oy = Math.min(hh, (m.ly + m.h / 2) / S) - Math.max(-hh, (m.ly - m.h / 2) / S); check(ox < 0.004 || oy < 0.004, "in the hole: " + [m.lx / S, m.ly / S, m.lw / S, m.h / S]); }
  const seen = A.impressions; tick(1500); check(A.impressions === 1 && seen <= 1, "counted once: " + A.impressions); tick(3000); check(A.impressions === 1, "only once");
}
// ---- 2) like, notes, next, back -----------------------------------------------------------------------------------------------------------------
{
  hit("like"); tick(100); check(A.likes.length === 1 && /いいね 1/.test(shellLabels()), "LIKE " + shellLabels()); const big = mine().length; tick(1200); check(mine().length < big, "the big heart goes"); good("liked"); hit("like"); check(!A.likes.length, "and back");
  hit("prev"); tick(100); check(/これが最初です/.test(shellLabels()), "a note at the end of the list"); tick(3000); check(!/これが最初です/.test(shellLabels()), "for a moment");
  const n = cams.length; hit("next"); tick(200); check(real().opt.sns.id === T.id && real().kind === "text" && cams.length === n, "words only: the same camera, a card"); good("text"); check(/only/.test(shellLabels()), shellLabels()); check(!/big/.test(ids()), "nothing to make bigger " + ids()); tick(1500); check(T.impressions === 1, "counted too");
  hit("next"); tick(300); check(real().opt.sns.id === F.id && real().kind === "far" && /本物は \d+m/.test(shellLabels()), "far away: drawn, says how far " + shellLabels()); good("far");
  const old = mine(); hit("next"); tick(1500); check(real().opt.sns.id === V1.id && real().kind === "video" && /O で再生/.test(shellLabels()), "video: its first real picture " + shellLabels()); check(old.every((i) => !meshes.has(i)), "the phone before is gone"); good("video"); check(people().length >= 1, "with the people of it");
  hit("big"); tick(1500); check(real() && real().movie && !real().ph, "O: the video, full screen"); click(); wait(() => real() && real().ph); tick(700); check(real() && real().ph && real().opt.sns.id === V1.id, "click: back to the big phone");
  hit("prev"); tick(300); hit("prev"); tick(300); hit("prev"); tick(1200); check(real().opt.sns.id === A.id && real().kind === "photo", "back to the photo"); hit("big"); tick(1200); check(real() && !real().ph && !real().movie, "O: the photo, full screen"); click(); wait(() => real() && real().ph); tick(500); check(real() && real().ph, "and back");
}
// ---- 3) to the phone in the hand and back ------------------------------------------------------------------------------------------------------
{
  hit("reply"); tick(700); check(!real() && sns() && sns().view === "thread" && sns().post === A.id, "REPLY: the thread"); clean("reply"); press("tl"); wait(() => real() && real().ph); tick(500); check(real() && real().ph && real().opt.sns.id === A.id, "BACK: the real picture again");
  hit("new"); tick(700); check(sns() && sns().view === "compose", "+ POST"); const y = (b) => Object.values(ctx.PMESH).find((m) => m.btnId === b).ly; check(y("pick") > y("pickv") && y("pickv") > y("text"), "photo first, then video, then text"); press("tl"); wait(() => real() && real().ph); tick(500);
  click(); tick(1500); check(!real() && ph() && ph().app === "sns" && sns().view === "feed" && sns().cur === A.id, "click = the list on the phone, it stays there"); clean("click"); press("photo"); wait(() => real() && real().ph); tick(500); check(real() && real().ph, "the picture in the list opens it");
  hit("exit"); tick(700); check(!real() && !ph(), "CLOSE: no phone"); clean("close"); check(!meshes.size, "no mesh left " + meshes.size);
  ctx.openPhone("p1", "sns"); wait(() => real() && real().ph); tick(600); const P = (ctx.PPD.p1.snsKeep || {}).cur; check(P === A.id, "remembers where");
  hit("new"); tick(700); press("pick"); tick(400); press("only"); wait(() => real() && real().ph); tick(600); check(real() && real().ph && ctx.snsStore().posts.length === 5 && real().opt.sns.id === ctx.snsStore().posts[0].id && real().kind === "photo", "posted: shown for real at once");
}
// ---- 4) it always ends cleanly --------------------------------------------------------------------------------------------------------------------
{
  hp.p1 = 50; tick(300); check(!real(), "hurt"); hp.p1 = undefined; tick(300); clean("hurt"); if (ph()) ctx.closePhone("p1"); tick(200); check(!meshes.size, "hurt: no mesh left");
  const open = () => { ctx.openPhone("p1", "sns"); wait(() => real() && real().ph); tick(1200); check(real() && real().ph, "opens"); };
  open(); const L = ctx.snsStore().posts, D = L.shift(); tick(900); check(!real(), "deleted post"); L.unshift(D); clean("deleted"); ctx.closePhone("p1"); tick(200);
  open(); pos.p1[0] += 5; tick(600); check(!real(), "walked away"); if (ph()) ctx.closePhone("p1"); pos.p1[0] -= 5; tick(300); check(!meshes.size, "walked: no mesh left");
  open(); const w = pos.p1; ctx.onPlayerLeave("p1"); delete pos.p1; tick(200); check(!meshes.size, "left: no mesh"); opt.p1customButtons = null; opt.p1middleTextTop = ""; join("p1", w); tick(300); clean("came back");
  open(); ctx.snsFlush && ctx.snsFlush(0); tick(1500); const left = [...meshes.keys()]; boot(); ctx.tick(50); tick(400); check(left.length && left.every((i) => !meshes.has(i)), "new code: the old phone is gone"); clean("new code");
  ctx.playerCommand("p1", "/sns_real off"); ctx.openPhone("p1", "sns"); tick(1500); check(!real() && ph() && ph().app === "sns", "/sns_real off: the list"); check(/本物の写真を見る/.test(labels().join("|")), "with the button for the real picture"); ctx.playerCommand("p1", "/sns_real on"); ctx.closePhone("p1"); tick(200);
  ctx.PPD.p1.lang = "en"; open(); check(!/[\u3040-\u30ff\u4e00-\u9fff]/.test(shellLabels() + JSON.stringify(ui())), "English: " + shellLabels()); hit("exit"); tick(500); ctx.PPD.p1.lang = "jp";
  refuseCam = true; ctx.openPhone("p1", "sns"); tick(2500); check(!real() && ph() && ph().app === "sns", "the game refuses the camera: the list"); refuseCam = false; ctx.closePhone("p1"); tick(200); for (let i = errors.length - 1; i >= 0; i--) if (/no camera/.test(errors[i])) errors.splice(i, 1);
}
const note = () => (Object.values(ctx.PMESH).find((m) => /^__note:/.test(m.btnId || "")) || {}).btnId;
// ---- 5) notifications ---------------------------------------------------------------------------------------------------------------------------------
{
  ctx.openPhone("p1", "bank"); tick(500); const before = labels().sort().join("|"), n = meshes.size; ctx.mailSend("p2", "p1", "hello there"); tick(200);
  check(/hello there/.test(labels().join("|")) && /Hanako/.test(labels().join("|")), "a DM: a banner " + labels().join("|")); check(meshes.size > n && meshes.size < 100, "meshes " + meshes.size); const hid = Object.values(ctx.PMESH).filter((m) => m.hid); check(hid.length && hid.every((m) => set["p1>" + m.id + ".canSee"] === false), "words under it are hidden"); tick(1500); check(hid.every((m) => set["p1>" + m.id + ".canSee"] === false), "and stay hidden");
  tick(3000); check(meshes.size === n && labels().sort().join("|") === before, "gone after a moment"); check(hid.every((m) => set["p1>" + m.id + ".canSee"] === true), "the words are back");
  tick(5000); ctx.mailSend("p2", "p1", "click me"); tick(200); check(note() === "__note:mail", "DM is there from the start " + note()); ctx.phoneOpenApp("p1", "bank"); tick(5000); ctx.mailSend("p2", "p1", "again"); tick(200); check(note() === "__note:mail", "button " + note()); press(note()); tick(400); check(ph().app === "mail", "a click opens the app"); tick(5000); ctx.mailSend("p2", "p1", "one"); tick(100); ctx.closePhone("p1"); tick(5000); check(!meshes.size, "closed: no mesh left " + meshes.size);
  for (const a of ["home", "map", "store", "settings", "stats"]) { ctx.openPhone("p1", a); tick(400); const m0 = meshes.size; tick(5000); ctx.mailSend("p2", "p1", "over " + a); tick(200); check(inner().length <= 98, a + ": " + inner().length); tick(4500); check(Math.abs(meshes.size - m0) <= 1, a + ": same as before " + m0 + " " + meshes.size); } ctx.closePhone("p1"); tick(200);
}
if (errors.length) { console.log("FAILED (" + errors.length + "):\n" + [...new Set(errors)].slice(0, 40).join("\n")); process.exit(1); }
console.log("[feed_test] OK");
