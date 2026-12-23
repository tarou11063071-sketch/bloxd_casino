// phone/test/video_test.js - VIDEO: recording in both cameras, preview, moving picture, slideshow, posting, IMP, rewards, saving, meshes.
//   node build.js && node test/video_test.js        (FILE=... tests another file, for example the min file)
const fs = require("fs"), path = require("path"), vm = require("vm");
const code = fs.readFileSync(process.env.FILE || path.join(__dirname, "..", "dist_world_code.js"), "utf8");
let clock = 1766000000000, nextId = 1, errors = [], chat = [], db = {}, lobby = {}, lobbyMax = 1e9, lobbyRefuse = false, meshes = new Map(), hud = {}, sounds = [], most = 0, created = 0, noDbId = false, opts = {}, dbMax = 1e9, deleted = [];
const pos = { p1: [0.5, 5, 0.5] }, facing = {}, names = { p1: "Taro", p2: "Hanako_22", p3: "Ken", p4: "Mio" }, WORLD = new Map(), view = {};
for (let x = -3; x < 6; x++) for (let y = 5; y < 10; y++) WORLD.set(x + "," + y + ",12", x % 2 ? "Red Concrete" : "Maple Log");
const face = (p) => facing[p] || [0, 0, 1];
const api = {
  attemptCreateMeshEntity(kind, o) { if (meshes.size >= 400) return null; const id = nextId++; created++; meshes.set(id, { kind, o, pos: null, set: {}, everyone: true, seenBy: new Set() }); most = Math.max(most, meshes.size); return id; },
  setPosition(id, x, y, z) { if (![x, y, z].every(Number.isFinite)) throw new Error("NaN"); meshes.get(id).pos = [x, y, z]; },
  setEntityRotation() {}, getEntityRotation: () => [0, 0, 0], deleteMeshEntity(id) { if (!meshes.delete(id)) throw new Error("delete missing " + id); deleted.push(id); },
  setTargetedPlayerSettingForEveryone(id, k, v) { if (k === "canSee") meshes.get(id).everyone = v; },
  setOtherEntitySetting(p, id, k, v) { const m = meshes.get(id); if (!m) return; if (k === "canSee") { if (v) m.seenBy.add(p); } else m.set[k] = v; }, getOtherEntitySetting: () => null,
  getPlayerDbValue: (p, k) => (db[acc(p) + k] === undefined ? null : db[acc(p) + k]), setPlayerDbValue(p, k, v) { if (String(v).length > dbMax) throw new Error("too long"); db[acc(p) + k] = v; },
  getLobbyDbValue: (k) => (lobby[k] === undefined ? null : lobby[k]),
  setLobbyDbValue(k, v) { if (lobbyRefuse || String(v).length > lobbyMax) throw new Error("lobby value refused"); if (typeof v !== "string" && typeof v !== "number") throw new Error("bad lobby value"); lobby[k] = v; },
  getPlayerDbId(p) { if (noDbId) throw new Error("no id"); return "DB_" + acc(p); },
  sendMessage(p, t) { chat.push(p + ": " + (typeof t === "string" ? t : JSON.stringify(t))); }, broadcastMessage(t) { chat.push("all: " + t); }, getEntityName: (p) => names[acc(p)], getPlayerIds: () => Object.keys(pos), getPosition: (p) => pos[p].slice(),
  getPlayerFacingInfo: (p) => ({ camPos: [pos[p][0], pos[p][1] + 1.6, pos[p][2]], dir: face(p) }), getHeldItem: () => null, setBlock() {}, configureShopCategory() {}, createShopItem() {},
  getItemSlot: () => ({ name: "Smartphone" }), getBlock: (x, y, z) => WORLD.get(x + "," + y + "," + z) || (y >= 5 ? "Air" : "Grass Block"), getMobIds: () => [], getHealth: () => 100, isPlayerCrouching: () => false,
  getClientOption: (p, k) => (k === "playerZoom" ? 0 : null), setCameraZoom() {}, getInventoryItemAmount: () => 0, removeItemName() {}, setCameraDirection(p, d) { facing[p] = d.slice(); },
  setClientOption(p, k, v) { if (k === "gameCamera") view[p] = v; if (k === "RightInfoText") hud[p] = v; opts[p + k] = v; }, playSound(p, n) { sounds.push(p + ":" + n); }, getEntityType: () => "Player", getPlayerCosmetic: () => null
};
const acc = (p) => p.split("_")[0];                        // p2_b: the same account after joining again
let ctx;
process.on("uncaughtException", (e) => { console.log("STOPPED: " + e.stack.split("\n").slice(0, 4).join("\n") + "\n" + [...new Set(errors)].slice(0, 40).join("\n")); process.exit(1); });
const boot = () => { ctx = { api, Math, Date: { now: () => clock }, console, JSON, PHONE_DEBUG: (e) => errors.push(e.stack || String(e)) }; vm.createContext(ctx); vm.runInContext(code, ctx); ctx.PHONE_CONFIG.SNS_REAL_FEED = false; ctx.PHONE_CONFIG.SNS_REAL_AFTER_POST = false; };
const check = (c, l) => { if (!c) errors.push("CHECK FAILED: " + l); };
const tick = (ms) => { for (let t = 0; t < ms; t += 50) { clock += 50; ctx.tick(50); } };
const ph = (p) => ctx.PHONES[p || "p1"], S = (p) => ph(p).appState.sns, D = (p) => ctx.PPD[p || "p1"];
const all = (p) => ph(p).content.concat(ph(p).chrome).map((id) => ctx.PMESH[id]), has = (b, p) => all(p).some((m) => m.btnId === b), prompt = (b, p) => (all(p).find((m) => m.btnId === b && m.prompt) || {}).prompt || "";
const press = (b, p) => { tick(350); check(ph(p || "p1") && has(b, p), "button " + b + " in " + (ph(p) && ph(p).app + " " + JSON.stringify((ph(p).appState.sns || {}).view))); if (ph(p)) { ctx.phonePressBtn(p || "p1", b); healthy(p || "p1", b); } };
const tags = (p) => ph(p).content.filter((id) => ctx.PMESH[id].isLabel && meshes.get(id).set.nameTagInfo).map((id) => { const c = meshes.get(id).set.nameTagInfo.content[0], m = ctx.PMESH[id]; return { s: c.str || "", color: c.style.color, size: parseFloat(c.style.fontSize) * 0.005 / ph(p).S / m.F, x: m.lx / ph(p).S, y: m.ly / ph(p).S }; });
const text = (p) => tags(p).map((t) => t.s), sees = (s, p) => text(p).some((t) => t.indexOf(s) >= 0), says = (r, from) => chat.slice(from || 0).some((c) => r.test(c));
const hudText = (p) => (typeof hud[p || "p1"] === "string" ? hud[p || "p1"] : (hud[p || "p1"] || []).map((s) => s.str).join(""));
// after every click: nothing over the budget, only the owner sees it, every mesh belongs to an open phone, texts stay on the screen
function healthy(p, what) {
  const h = ph(p); if (!h) return;
  const boxes = ctx.phoneBoxes(h); check(boxes <= 99 && !h.overBudget && h.nLabels <= 26, what + ": boxes " + boxes + " over " + h.overBudget + " labels " + h.nLabels);
  check(h.nLabels === h.content.filter((id) => ctx.PMESH[id].isLabel && !ctx.PMESH[id].isIcon).length && h.nBlocks === h.content.filter((id) => ctx.PMESH[id].name).length, what + ": counters");
  let n = 0; for (const k in ctx.PHONES) { const q = ctx.PHONES[k]; n += q.content.length + q.chrome.length + (q.lit ? 1 : 0); }
  check(meshes.size === n && ctx.PMESH_COUNT === n && Object.keys(ctx.PMESH).length === n, what + ": meshes " + meshes.size + " of " + n + " count " + ctx.PMESH_COUNT);
  for (const [id, m] of meshes) if (m.everyone !== false || m.seenBy.size !== 1 || !m.seenBy.has(ctx.PMESH[id].pid)) { check(false, what + ": somebody else can see a mesh"); break; }
  if (h.app !== "sns" && h.app !== "video") return;
  for (const t of tags(p)) { const w = ctx.snsEm(t.s) * t.size / 2; check(Math.abs(t.x) + w < 0.325, what + ": text leaves the screen: " + t.s + " " + (Math.abs(t.x) + w).toFixed(3)); check(t.size > 0.0255, what + ": small text " + t.s + " " + t.size); check(ctx.pLum(t.color) > 110, what + ": dark text " + t.s); check(!/undefined|NaN|null/.test(t.s), what + ": " + t.s); }
  const T = tags(p); for (let i = 0; i < T.length; i++) for (let j = 0; j < i; j++) { const a = T[i], b = T[j]; if (Math.abs(a.y - b.y) < (a.size + b.size) * 0.45 && Math.abs(a.x - b.x) < (ctx.snsEm(a.s) * a.size + ctx.snsEm(b.s) * b.size) * 0.47) check(false, what + ": texts overlap: " + a.s + " / " + b.s); }
  const B = new Set(all(p).map((m) => m.btnId).filter((b) => b && !/^__|^photo$|^vpic$/.test(b)));
  if (!ctx.lettersOn(p)) for (const b of B) { const m = all(p).filter((q) => q.btnId === b).sort((x, y) => y.lw * y.h - x.lw * x.h)[0]; check(T.some((t) => Math.abs(t.x - m.lx / h.S) < m.lw / h.S / 2 && Math.abs(t.y - m.ly / h.S) < m.h / h.S / 2), what + ": no word on " + b); }
}
const join = (p, o) => { pos[p] = [0.5 + 4 * Number(p[1]), 5, 0.5]; const a = acc(p); if (db[a + "phone_lang_ok"] === undefined) { db[a + "phone_lang_ok"] = true; db[a + "phone_far"] = "on,0,2"; db[a + "casino_lang"] = (o || {}).lang || "jp"; db[a + "phone_letters"] = (o || {}).letters || "off"; db[a + "phone_text"] = JSON.stringify({ on: !(o || {}).letters, k: 0.005, up: 0.455, v: 2, mode: 1, seen: 2 }); } ctx.onPlayerJoin(p); tick(100); };
const leave = (p) => { ctx.onPlayerLeave(p); delete pos[p]; };
const type = (p, m) => { const n = chat.length, r = ctx.onPlayerChat(p, m); check(r === false, "not sent to the chat: " + m); check(!chat.slice(n).some((c) => c.startsWith("all:") || c.indexOf(m) >= 0 && m.length > 7), "nobody reads it in the chat: " + m); if (ph(p)) healthy(p, "typed"); return r; };
const list = (o) => JSON.parse(JSON.stringify(o)), vp = (p) => ph(p).vp, prog = (p) => text(p).find((t) => /^\[[#-]+\] \d\/\ds?$/.test(t)), topText = (p) => { const v = opts[(p || "p1") + "middleTextTop"]; return typeof v === "string" ? v : (v || []).map((x) => x.str || "").join(""); };
const EMOJI = /[\uD83C-\uDBFF\u2190-\u21FF\u2300-\u23FF\u25A0-\u27BF\u2B00-\u2BFF\uFE0F]/;
const film = (p) => { if (ctx.CAM_REAL[p || "p1"]) { tick(800); ctx.onPlayerClick(p || "p1", false, 0, 0, 0, null, null); tick(700); } };      // the full screen after recording: a click = back
const style = (p, s) => ctx.camStyleSet(p, s), click = (p) => ctx.onPlayerClick(p || "p1", false, 0, 0, 0, null, null);
const camera = (p, kind) => { ctx.openPhone(p, "home"); D(p).camVideo = kind !== "photo"; ctx.phoneOpenApp(p, "camera"); tick(600); };
// a small video made by hand: a block of color walks from left to right
const fake = (n, seed, o) => { const F = []; for (let k = 0; k < n; k++) { const a = []; for (let y = 0; y < 24; y++) for (let x = 0; x < 36; x++) a.push(y > 10 && y < 18 && x >= k * 5 + 2 && x < k * 5 + 6 ? [250, 40, 40] : y < 12 ? [120, 180, 250 - (seed || 0)] : [80, 180, 60]); F.push(a); } return ctx.vidMake(F, 36, 24, Object.assign({ fps: 2, time: clock + (seed || 0), spots: F.map((_, k) => [k * 5 + 2, 11, k * 5 + 6, 18]) }, o)); };

// ---- 1) the finder in the phone: MODE, REC, 6 frames with somebody who walks ------------------------------------------------
boot(); join("p1"); join("p2"); style("p1", "phone"); pos.p1 = [0.5, 5, 0.5];
{
  camera("p1", "photo"); check(has("kind:photo") && has("kind:video") && /\[MODE: PHOTO \/ VIDEO\]/.test(prompt("kind:video")), "MODE button in the camera");
  check(!ctx.camVideoOn("p1") && sees("8/8"), "starts with photos: " + text().join("|")); press("kind:video"); check(ctx.camVideoOn("p1") && sees("4/4"), "VIDEO: 4 left: " + text().join("|"));
  const C = ctx.PHONE_CONFIG; check(C.CAM_VIDEO_SECONDS === 8 && C.CAM_VIDEO_INTERVAL_MS === 250, "8 seconds, 4 frames a second");
  const shots = [], was = ctx.camNewJob; ctx.camNewJob = (o) => { if (o.w === C.CAM_VIDEO_COLS) shots.push([clock, o.ents.map((e) => e.name).join()]); return was(o); };
  // look at the middle of the finder, p2 walks behind it
  const eye = [0.5, 6.6, 0.5], f = ph().frame, m = ctx.phoneToWorld(f, 0, ctx.CAM_Y * ph().S, 0); facing.p1 = ctx.camDir(eye, m); tick(200);
  press("shutter"); check(ctx.CAM_REC.p1, "recording"); const seen = new Set(), bars = new Set(); const slow = [];
  for (let i = 0; i < 190 && ph() && ph().app === "camera"; i++) { pos.p2 = [2.6 - i * 0.025, 5, 6.5]; const t0 = Date.now(); tick(50); slow.push(Date.now() - t0); if (!ph() || ph().app !== "camera") break; healthy("p1", "recording"); const r = text().find((t) => /^REC \[/.test(t)), b = text().find((t) => /^\[[#-]+\]$/.test(t)); if (r) seen.add(r); if (b) bars.add(b); if (r) { const g = tags().find((t) => t.s === r); check(g.color === "#ff4040" && g.y > 0.4, "REC is red, at the top: " + JSON.stringify(g)); } }
  ctx.camNewJob = was;
  check([...seen].join() === [1, 2, 3, 4, 5, 6, 7, 8].map((q) => "REC [" + q + "/8]").join(), "REC 1 to 8: " + [...seen]); check(bars.has("[#-------]") && bars.has("[###-----]") && bars.has("[########]"), "progress bar " + [...bars]);
  check(shots.length === 32 && shots.slice(1).every((s, i) => Math.abs(s[0] - shots[i][0] - 250) <= 50), "one frame every 250 ms: " + shots.map((s) => s[0] - shots[0][0])); slow.sort((a, b) => a - b); check(slow[Math.floor(slow.length * 0.8)] < 40, "no tick is slow: " + slow + " ms"); if (process.env.TIMES) console.log("ms per tick while recording: " + slow);
  check(ctx.CAM_REAL.p1 && ctx.CAM_REAL.p1.movie && !ph(), "the real video starts at once"); tick(7000);
  const v = ctx.vidsOf("p1")[0]; check(v && v.type === "video" && v.frames.length === 32 && v.w === 36 && v.h === 24 && v.fps === 4 && v.frames.every((s) => s.length === 864), "one video object with 32 frames");
  check(new Set(v.frames).size >= 24, "the frames are different " + new Set(v.frames).size); check(v.subjects.join() === "Hanako_22" && v.spots.filter((s) => s.length).length >= 20, "the player who walks is on it: " + v.subjects + " " + JSON.stringify(v.spots));
  const xs = v.spots.filter((s) => s.length).map((s) => s[0]); check(Math.abs(xs[xs.length - 1] - xs[0]) >= 4, "and moves: " + xs); check(!ctx.CAM_REC.p1, "recording is over");
  film(); check(ph().app === "video" && has("sns") && /POST TO SNS/.test(prompt("sns")) && vp() && vp().v.id === v.id && says(/VIDEO SAVED \(1\/4\)/), "preview right after recording");
}
// ---- 2) the moving picture: order, bar, only what changes, pause, speed -----------------------------------------------------
{
  tick(50); const loop = []; let last = "", t0 = clock, times = []; ctx.playerCommand("p1", "/noop");
  let k9 = -1; for (let i = 0; i < 400; i++) { tick(50); const s = prog(); if (s !== last) { loop.push(s); last = s; } if (vp().k !== k9) { if (k9 >= 0) check(vp().k === (k9 + 1) % 32, "frame after frame"); k9 = vp().k; times.push(clock); } healthy("p1", "playing"); check(ph().content.length < 130, "never more and more meshes"); }
  check(loop.length >= 14 && loop.slice(0, 14).every((s, i) => { const k = Number(s.match(/ (\d)\//)[1]); return s === ctx.recBar(Math.ceil(k * 6 / 8), 6) + " " + k + "/8s" && (!i || k === Number(loop[i - 1].match(/ (\d)\//)[1]) % 8 + 1); }), "1 2 ... 8 1 ...: " + loop.join(" "));
  check(times.slice(2).every((t, i) => t - times[i + 1] === 250), "250 ms per frame: " + times.slice(1).map((t, i) => t - times[i]));
  check(sees("[VIDEO]") && tags().some((t) => t.s === "[VIDEO]" && t.x < -0.15 && t.y > 0.35), "[VIDEO] at the top left"); check(all().some((m) => m.color === "#e01e1e"), "red badge");
  const P = vp().plan; check(P.done && P.at.length === 8 && P.at.every((L) => L.length <= vp().max && L.length > 8), "boxes per frame " + P.at.map((L) => L.length) + " of " + vp().max);
  for (let k = 0; k < 8; k++) { const area = P.at[k].map((i) => P.L[i]).filter((l) => !l.top).reduce((n, l) => n + (l.x1 - l.x0) * (l.y1 - l.y0), 0); check(area === 864, "no hole in frame " + k + " " + area); }
  check(P.L.some((l) => l.t1 - l.t0 > 1), "what does not move stays"); check(P.L.some((l) => l.top && l.t1 - l.t0 === 1), "people have their own pieces");
  let k0 = vp().k; while (vp().k === k0) tick(50); const on = Object.values(vp().on), all0 = new Set(on); check(on.length === vp().plan.at[vp().k % 8].length && on.every((id) => meshes.has(id)), "the boxes of this frame are there"); deleted = []; k0 = vp().k; while (vp().k === k0) tick(50);
  const now = Object.values(vp().on), gone = on.filter((id) => !now.includes(id)); check(gone.length && gone.every((id) => deleted.includes(id) && !meshes.has(id)), "old boxes are deleted at once"); check(now.some((id) => all0.has(id)), "the rest stays");
  press("vplay"); check(vp().paused && sees("再生") && !sees("停止"), "PAUSE -> PLAY"); let s = prog(); tick(3000); check(prog() === s, "stands still"); press("vplay"); tick(1300); check(prog() !== s && sees("停止"), "goes on");
  press("vspeed"); check(sees("速さ 2x"), "2x: " + text()); last = vp().k; times = []; for (let i = 0; i < 60; i++) { tick(50); if (vp().k !== last) { times.push(clock); last = vp().k; } } check(times.length > 20 && times.slice(1).every((t, i) => t - times[i] <= 150), "125 ms: " + times.slice(1).map((t, i) => t - times[i])); press("vspeed"); check(sees("速さ 1x"), "1x");
  check(/FULL SCREEN/.test(prompt("vpic")) && has("vfull"), "the picture and a button: full screen"); press("vpic"); check(ctx.CAM_REAL.p1 && ctx.CAM_REAL.p1.movie && !ph(), "a click on the picture = full screen"); film(); check(ph().app === "video" && vp(), "and back");
  const at = pos.p1; ctx.closePhone("p1"); pos.p1 = [400, 5, 0.5]; ctx.openPhone("p1", "video"); tick(300); check(/PAUSE/.test(prompt("vpic")) && /90m/.test(prompt("vfull")), "far away: " + prompt("vfull")); press("vpic"); check(vp().paused && !ctx.CAM_REAL.p1, "far away: a click on the picture = PAUSE"); press("vpic"); check(!vp().paused, "and PLAY"); const c1 = chat.length; press("vfull"); check(!ctx.CAM_REAL.p1 && says(/撮影場所の 90m/, c1), "told why"); ctx.closePhone("p1"); pos.p1 = at; ctx.openPhone("p1", "video"); tick(300);
}
// ---- 3) POST TO SNS with one tap, caption in the chat ------------------------------------------------------------------------
{
  press("sns"); check(ph().app === "sns" && S().view === "video" && sees("[VIDEO]") && has("cap") && has("only"), "POST TO SNS opens the post: " + S().view); press("cap"); check(sees("[VIDEO]") || vp(), "it plays while one writes"); type("p1", "歩く動画です \u{1F600} #動画");
  const P = ctx.snsStore().posts[0]; check(P && P.type === "video" && P.video.frames.length === 32 && P.video.real && P.text === "歩く動画です #動画" && P.impressions === 0 && Object.keys(P.viewedBy).length === 0, "video post: " + (P && P.text)); check(S().view === "feed" && vp() && vp().v.id === P.video.id, "it plays in the timeline");
  check(sees("IMP: 0 | LIKE: 0 | REPLY: 0"), "status line: " + text().join("|")); tick(1600); check(P.impressions === 1 && sees("IMP: 1 | LIKE: 0 | REPLY: 0") && vp(), "IMP after a second"); tick(5000); check(P.impressions === 1, "one per player"); const st = tags().find((t) => /^IMP: /.test(t.s)); check(st.color === "#ffffff" && st.size > 0.03, "white and big enough " + st.size);
  for (const a of ["home", "sns", "home", "sns"]) { ctx.phoneOpenApp("p1", a); tick(1800); } check(P.impressions === 1, "opening it again does not count"); tick(6e4); check(JSON.parse(lobby[ctx.PHONE_CONFIG.DB_SNS_POST + "0"]).impressions === 1, "saved");
}
// ---- 4) scrolling and closing stop the player, nothing is left -----------------------------------------------------------------
{
  tick(2e4); const T = ctx.snsPost("p2", "text post"), Q = (tick(16000), ctx.snsPost("p2", "second video", fake(6, 1))); tick(600); ctx.phoneOpenApp("p1", "home"); ctx.phoneOpenApp("p1", "sns"); tick(1200); S().tab = "new"; press("tab:new"); check(S().cur === Q.id && vp() && vp().v.id === Q.video.id, "newest first, plays");
  const old = vp(), ids = Object.values(old.on); let calls = 0; const f = ctx.vpFrame; ctx.vpFrame = (a, b) => { calls++; return f(a, b); }; press("down"); check(S().cur === T.id && !vp() && ids.every((id) => !meshes.has(id)), "text post: the player is gone at once"); calls = 0; tick(3000); check(calls === 0, "no frame is drawn any more"); press("down"); check(vp() && vp().v.id !== old.v.id, "the other video plays"); tick(700); check(calls > 0, "with frames");
  press("up"); press("up"); check(vp() && vp().k === 0, "from the start again"); const n = ph().content.length; for (let i = 0; i < 12; i++) press(i % 4 < 2 ? "down" : "up"); check(Math.abs(ph().content.length - n) < 45 && meshes.size < 135, "no leftovers " + ph().content.length + " / " + n);
  press("reply"); check(S().view === "thread" && !vp(), "thread: stopped"); press("tl"); check(vp() || snsType() !== "video", "back"); calls = 0; ctx.phoneOpenApp("p1", "home"); check(!vp(), "other app: stopped"); tick(1500); check(calls === 0, "no frames on the home screen"); healthy("p1", "home");
  ctx.phoneOpenApp("p1", "sns"); tick(900); ctx.closePhone("p1"); check(!ctx.PHONES.p1 && meshes.size === 0 && ctx.PMESH_COUNT === 0, "phone closed: no mesh left " + meshes.size); calls = 0; tick(2000); check(calls === 0 && meshes.size === 0, "and nothing comes back"); ctx.vpFrame = f;
  ctx.openPhone("p1", "sns"); tick(900); leave("p1"); check(meshes.size === 0, "left the world: no mesh left"); tick(500); join("p1");
  function snsType() { return ctx.snsGet(S().cur).type; }
}
// ---- 5) IMP: every player once, tabs, rewards --------------------------------------------------------------------------------
{
  const Q = ctx.snsStore().posts.find((p) => p.text === "second video"), bank = D("p2").bank, n0 = chat.length; ctx.closePhone("p1"); const seen = (from, to) => { for (let i = from; i <= to; i++) { ctx.PPD["x" + i] = { apps: [], snsId: "FAN" + i, lang: "jp" }; ctx.snsSeen("x" + i, Q); check(!ctx.snsSeen("x" + i, Q), "a second look does not count"); } };
  const have = Q.impressions; seen(1, 9 - have); check(Q.impressions === 9 && D("p2").bank === bank, "9 IMP: nothing yet " + Q.impressions); D("p2").lang = "en"; seen(10, 10); check(D("p2").bank === bank + 30 && says(/p2: .*\[SNS\] Your video hit 10 IMP! \+30 Coins/, n0), "10 IMP: +30: " + chat.slice(-1)); D("p2").lang = "jp";
  seen(11, 30); check(Q.impressions === 30 && D("p2").bank === bank + 130 && says(/動画が 30 IMP に到達! \+100/, n0), "30 IMP: +100 " + chat.slice(-1)); seen(31, 99); check(D("p2").bank === bank + 130, "99"); leave("p2"); seen(100, 100); const P = ctx.snsStore().pay; check(P.owed.DB_p2 === 300, "100 IMP while away: waits " + JSON.stringify(P.owed)); tick(1500); join("p2"); check(D("p2").bank === bank + 430 && says(/留守の間の広告収入: \+300/, n0), "paid when back: " + (D("p2").bank - bank));
  seen(101, 340); check(Q.impressions === 340 && Object.keys(Q.viewedBy).length <= ctx.PHONE_CONFIG.SNS_VIEW_KEEP && D("p2").bank === bank + 430, "no more rewards, the list stays short"); tick(1500); check(lobby[ctx.PHONE_CONFIG.DB_SNS_POST + Q.slot].length < 5000, "small when saved: " + lobby[ctx.PHONE_CONFIG.DB_SNS_POST + Q.slot].length);
  ctx.openPhone("p1", "sns"); tick(300); press("tab:views"); const L = [S().cur]; while (has("down") && /次の/.test(prompt("down"))) { const c = S().cur; press("down"); if (S().cur === c) break; L.push(S().cur); } const I = L.map((id) => ctx.snsGet(id).impressions); check(L.length === 3 && L[0] === Q.id && I.every((x, i) => !i || x <= I[i - 1] + 1), "VIEWS: most IMP first " + I);
  ctx.snsLike("p2", ctx.snsStore().posts.find((p) => p.text === "text post")); press("tab:hot"); check(ctx.snsGet(S().cur).text === "text post", "HOT: most likes"); press("tab:new"); check(ctx.snsGet(S().cur) === ctx.snsStore().posts[0], "NEW");
  // limit per day, its own one
  tick(2e4); const R = ctx.snsPost("p2", "again"), b1 = D("p2").bank; for (let i = 1; i <= 100; i++) ctx.snsSeen("x" + i, R); check(D("p2").bank === b1 + 70 && says(/今日の広告収入は上限です/, n0), "at most 500 a day for IMP: " + (D("p2").bank - b1)); for (let i = 1; i <= 10; i++) ctx.snsLike("x" + i, R); check(D("p2").bank > b1 + 70, "likes have their own limit"); clock += 864e5; tick(100); tick(2e4); const R2 = ctx.snsPost("p2", "next day"), b2 = D("p2").bank; for (let i = 1; i <= 10; i++) ctx.snsSeen("x" + i, R2); check(D("p2").bank === b2 + 30, "a new day");
  // too short a look does not count
  tick(2e4); const Z = ctx.snsPost("p2", "quick"); press("tab:new"); check(S().cur === Z.id, "quick is on top"); tick(500); ctx.snsStore(); press("down"); tick(3000); check(Z.impressions === 0, "scrolled past it in half a second: " + Z.impressions); press("up"); tick(1700); check(Z.impressions === 1 && sees("IMP: 1 |"), "looked at it");
}
// ---- 6) full view camera: a click records, REC at the top of the screen, moving camera, early stop ----------------------------------
{
  ctx.closePhone("p1"); style("p1", "view"); pos.p1 = [0.5, 5, 0.5]; facing.p1 = [0, 0, 1]; camera("p1", "photo"); check(ctx.CAM_VIEW.p1 && !/REC/.test(topText()), "full view, photos"); ctx.camViewClose && ctx.closePhone("p1");
  const n = ctx.vidsOf("p1").length; camera("p1"); check(/MODE: VIDEO/.test(topText()), "MODE: VIDEO on the screen: " + topText()); click(); const seen = new Set(); let colors = "";
  for (let i = 0; i < 190 && ctx.CAM_VIEW.p1; i++) { const a = 0.02 * i; facing.p1 = [Math.sin(a), 0, Math.cos(a)]; pos.p1 = [0.5 + i * 0.02, 5, 0.5]; tick(50); const t = topText().match(/REC \[\d\/8\]/); if (t) { seen.add(t[0]); colors += JSON.stringify(opts.p1middleTextTop); } check(!ctx.PHONES.p1 || !ctx.CAM_VIEW.p1, "no phone in the picture"); }
  check(seen.has("REC [1/8]") && seen.has("REC [3/8]") && seen.has("REC [8/8]") && /REC \[3\/8\]","style":{"color":"#ff2828"/.test(colors), "REC [n/6] in red: " + [...seen]); check(ctx.CAM_REAL.p1, "full screen after it"); tick(8500); film(); const L = ctx.vidsOf("p1"); check(L.length === n + 1 && L[0].frames.length === 32 && new Set(L[0].frames).size > 25, "saved, the scenery moves"); check(ctx.PHONES.p1 && ph().app === "video" && vp() && !/REC/.test(topText()), "the phone opens with the preview, REC is gone: " + topText()); healthy("p1", "after full view");
  camera("p1"); tick(300); click(); tick(2100); check(ctx.CAM_REC.p1 && ctx.CAM_REC.p1.n === 9, "9 frames " + ctx.CAM_REC.p1.n); click(); tick(50); check(ctx.CAM_REAL.p1, "stopped: watch it"); tick(800); film(); tick(1000); check(ctx.vidsOf("p1").length === n + 2 && ctx.vidsOf("p1")[0].frames.length === 9, "second click = stop, 9 frames are kept " + ctx.vidsOf("p1")[0].frames.length); tick(1600); check(/ \d\/2s$/.test(prog() || ""), "2 seconds play: " + text().join("|"));
  ctx.CAM_VIEW.p1 || camera("p1"); tick(300); const was = ctx.PHONE_CONFIG.CLICK_COOLDOWN_MS; ctx.PHONE_CONFIG.CLICK_COOLDOWN_MS = 100; click(); tick(150); click(); tick(1200); ctx.PHONE_CONFIG.CLICK_COOLDOWN_MS = was; check(ctx.vidsOf("p1").length === n + 2 && says(/短すぎた/), "one frame is no video"); ctx.closePhone("p1"); tick(200);
  // closing the phone or leaving in the middle keeps what is there
  camera("p1"); click(); tick(1700); const had = ctx.vidsOf("p1").length; leave("p1"); check(!ctx.CAM_REC.p1 && meshes.size === 0, "left while recording"); join("p1"); check(ctx.vidsOf("p1").length === had + 1 && ctx.vidsOf("p1")[0].frames.length >= 3, "what was there is saved: " + ctx.vidsOf("p1").length);
  // album full
  while (ctx.vidsOf("p1").length < 4) { clock += 10; ctx.vidAdd("p1", fake(4, ctx.vidsOf("p1").length)); } check(!ctx.vidAdd("p1", fake(4, 9)), "at most 4"); const c0 = chat.length; camera("p1"); click(); tick(500); check(!ctx.CAM_REC.p1 && says(/VIDEO ALBUM FULL \(4\/4\)/, c0), "full: told, not recorded"); ctx.closePhone("p1");
}
// ---- 7) videos of the album: choose, delete, slideshow from photos -------------------------------------------------------------------
{
  ctx.openPhone("p1", "gallery"); tick(1500); check(has("video") && /4\/4/.test(prompt("video")), "GALLERY > VIDEO"); press("video"); check(ph().app === "video" && sees("動画 1 / 4"), "album of videos"); const a = vp().v.id; press("older"); check(sees("動画 2 / 4") && vp().v.id !== a, "next one"); press("newer"); check(vp().v.id === a, "back"); press("delete"); check(ctx.vidsOf("p1").length === 4, "asks first: " + prompt("delete")); press("delete"); check(ctx.vidsOf("p1").length === 3 && says(/VIDEO DELETED \(3\/4\)/), "deleted");
  D("p1").camVideo = false; style("p1", "view"); const c0 = chat.length; if (ctx.photosOf("p1").length < 2) { press("make"); check(says(/2枚以上必要/, c0), "slideshow needs 2 photos"); }
  for (let i = 0; i < 3; i++) { ctx.closePhone("p1"); facing.p1 = [0.3 * i, 0, 1]; camera("p1", "photo"); click(); tick(7000); } const F = ctx.photosOf("p1"); check(F.length >= 3, "3 photos " + F.length); ctx.closePhone("p1"); ctx.openPhone("p1", "video"); tick(400); press("make"); check(sees("0 / 6") && has("pick") && has("create"), "MAKE VIDEO"); press("create"); check(S0().view === "make", "not with 0 photos"); press("pick"); check(sees("1 / 6") && sees("1"), "first one"); press("older"); press("pick"); press("older"); press("pick"); press("pick"); check(sees("2 / 6"), "taken out again"); press("create"); check(S0().wait && /動画を保存しています/.test(text().join("|")), "SAVING: made in small parts"); tick(1500);
  const v = ctx.vidsOf("p1")[0]; check(v.slide === 1 && v.frames.length === 2 && v.fps === 1 && ctx.vidsOf("p1").length === 4 && vp() && vp().v.id === v.id, "slideshow of 2 photos plays"); const s = prog(); check(/\/2$/.test(text().find((t) => /\/2$/.test(t)) || ""), "2 frames"); press("sns"); press("only"); const P = ctx.snsStore().posts[0]; check(P.type === "video" && P.video.frames.length === 2 && P.text === "", "posted without a text: " + P.type); tick(3000); check(vp(), "plays in the timeline");
  function S0() { return ph().appState.video; }
  // the same from the SNS: + POST > POST VIDEO
  tick(2e4); press("post"); check(has("text") && has("pick") && has("pickv") && /POST VIDEO/.test(prompt("pickv")), "[POST VIDEO] in + POST"); press("pickv"); check(S().view === "video" && sees("VIDEO 1 / 4"), "choose a video"); press("older"); const w = vp().v.id; press("cap"); type("p1", "from the album"); check(ctx.snsStore().posts[0].video.id === w && ctx.snsStore().posts[0].text === "from the album", "the chosen one is posted"); press("post"); press("pickv"); press("tl"); check(S().view === "compose", "back"); press("tl"); check(S().view === "feed", "timeline"); ctx.closePhone("p1");
}
// ---- 8) saving: codes, limits, old posts, restart ---------------------------------------------------------------------------------------
{
  const v = fake(6, 3), c = ctx.vidCode(v), u = list(c); check(JSON.stringify(c).length < JSON.stringify(v).length / 4, "small when saved " + JSON.stringify(c).length + " / " + JSON.stringify(v).length); check(ctx.vidOk(u) && JSON.stringify(u.frames) === JSON.stringify(list(v.frames)), "the same after loading");
  for (const x of ctx.vidsOf("p1")) { const q = list(ctx.vidCode(x)); check(ctx.vidOk(q) && JSON.stringify(q.frames) === JSON.stringify(list(x.frames)), "recorded video: same after loading"); check(JSON.stringify(ctx.vidCode(x)).length < 24000, "size " + JSON.stringify(ctx.vidCode(x)).length); }
  for (const bad of [null, {}, { type: "video" }, Object.assign(list(v), { frames: [] }), Object.assign(list(v), { frames: ["abc"] }), Object.assign(list(v), { pal: "" }), Object.assign(list(c), { frames: c.frames.map((s) => s + "a") })]) check(ctx.vidOk(bad) === false, "bad data is refused");
  // the game does not take long values: smaller parts
  clock += 1000; ctx.vidDelete("p1", ctx.vidsOf("p1")[0].id); const V = ctx.vidsOf("p1").slice(1)[0] || ctx.vidsOf("p1")[0], big = Object.assign(list(V), { id: "v_big", time: clock }); dbMax = 500; check(ctx.vidAdd("p1", big), "added"); tick(1500); check(!ctx.DB_QUEUE.length && JSON.parse(ctx.dbGet("p1", ctx.PHONE_CONFIG.DB_VIDEO + ctx.PPD.p1.vidSlot.v_big)).frames.join() === ctx.vidCode(big).frames.join(), "in parts, nothing lost"); ctx.vidDelete("p1", "v_big"); dbMax = 1e9;
  // at most 15 videos in the SNS, the oldest go
  for (let i = 0; i < 18; i++) { tick(16000); ctx.snsPost(i % 2 ? "p1" : "p2", "video " + i, fake(6, i)); } const N = ctx.snsStore().posts.filter((p) => p.type === "video"); check(N.length === 15 && N[0].text === "video 17" && N[14].text === "video 3" && ctx.snsStore().posts.some((p) => p.text === "text post"), "15 videos, texts stay: " + N.length + " " + N[14].text); tick(1500);
  const keys = Object.keys(lobby).filter((k) => k.indexOf(ctx.PHONE_CONFIG.DB_SNS_PHOTO) === 0 && k.indexOf("~") < 0 && lobby[k]); check(keys.length === 15, "old videos are gone from the saved data: " + keys.length); check(keys.reduce((n, k) => n + lobby[k].length, 0) < 15 * 20000, "all videos together " + keys.reduce((n, k) => n + lobby[k].length, 0));
  // code restart
  const was = ctx.snsStore().posts.map((p) => [p.id, p.type, p.impressions, p.text, p.video && list(ctx.snsVideo(p).frames).join()]); ctx.onClose && ctx.onClose(); meshes.clear(); const mine = ctx.vidsOf("p1").map((x) => x.id).join(); boot(); join("p1"); join("p2"); const now = ctx.snsStore().posts.map((p) => [p.id, p.type, p.impressions, p.text, p.video && list(ctx.snsVideo(p).frames).join()]);
  check(JSON.stringify(was) === JSON.stringify(now), "posts are the same after a restart"); check(ctx.vidsOf("p1").map((x) => x.id).join() === mine, "own videos too"); const Q = ctx.snsStore().posts.find((p) => p.text === "next day"); check(Q.impressions >= 10 && (ctx.PPD.x1 = { snsId: "FAN1", lang: "jp" }, !ctx.snsSeen("x1", Q)), "who saw it is remembered");
  // posts from before this version
  const slot = 39; lobby[ctx.PHONE_CONFIG.DB_SNS_POST + slot] = JSON.stringify({ id: 9001, by: "DB_p2", name: "Hanako_22", text: "old post", time: 1766000000000, pic: 0, likes: ["DB_p1"], more: 0, paid: 0, replies: [], rid: 0 }); lobby[ctx.PHONE_CONFIG.DB_SNS_POST + 38] = JSON.stringify({ id: 9002, by: "DB_p2", name: "Hanako_22", text: "lost video", time: 1766000000001, pic: 2, likes: [], more: 0, paid: 0, replies: [] });
  boot(); meshes.clear(); join("p1"); join("p2"); const O = ctx.snsGet(9001); check(O && O.type === "text" && O.impressions === 0 && ctx.snsLikes(O) === 1, "old post loads"); ctx.openPhone("p1", "sns"); tick(300); check(S().cur === 9002 && sees("動画は保存できませんでした") && !vp(), "a video that was not saved: " + text().join("|")); tick(1500); press("down"); check(S().cur === 9001 && sees("IMP: 0 | LIKE: 1 | REPLY: 0"), "old post on the screen"); press("like"); check(sees("LIKE: 0"), "like still works");
  lobby = {}; lobbyRefuse = true; tick(2e4); const X = ctx.snsPost("p1", "not saved", fake(3, 1)); check(X && X.video, "no room in the world: works until the restart"); lobbyRefuse = false; ctx.closePhone("p1");
}
// ---- 9) every text mode and language, few meshes, many phones ------------------------------------------------------------------------------
{
  const go = (p, letters, lang, max) => {
    for (const q of Object.keys(pos)) leave(q); for (const k of Object.keys(db)) delete db[k]; lobby = {}; meshes.clear(); boot(); style; pos.p2 = [3.5, 5, 4.5]; join("p2"); join(p, { letters, lang }); pos.p1 = [0.5, 5, 0.5]; facing.p1 = [0, 0, 1]; D(p).lang = lang; style(p, "phone"); if (max) ctx.playerCommand(p, "/phone_max " + max);
    const what = [letters || "labels", lang, max].join(" "), n = errors.length; for (let i = 0; i < 2; i++) { clock += 100; ctx.vidAdd(p, fake(6, i)); } tick(100); ctx.snsPost("p2", lang === "en" ? "Look at this video, it is great! ".repeat(4) : "この動画を見てください。".repeat(6), fake(6, 7)); tick(16000); ctx.snsPost(p, "#own video", fake(5, 8));
    camera(p, "photo"); healthy(p, what + " camera"); press("kind:" + "video"); check(ctx.camVideoOn(p), what + ": VIDEO"); check(max || has("kind:photo") && has("kind:video"), what + ": both buttons"); press("shutter"); for (let i = 0; i < 190 && ph(p) && ph(p).app === "camera"; i++) { tick(50); healthy(p, what + " REC"); if (i === 30) check(sees("REC [2/8]", p), what + ": REC on the screen " + text(p)); if (i === 60) press("shutter"); } tick(1500); film(p); check(ph(p).app === "video", what + ": preview"); for (let i = 0; i < 60; i++) { tick(50); healthy(p, what + " preview"); } check(vp(p) && vp(p).ready && /s$/.test(prog(p) || "") && Object.keys(vp(p).on).length > 0, what + ": plays"); press("back"); healthy(p, what + " gallery"); check(has("video"), what + ": VIDEO in the gallery");
    ctx.phoneOpenApp(p, "sns"); tick(1200); for (let i = 0; i < 70; i++) { tick(50); healthy(p, what + " feed"); } check(vp(p) && sees("IMP: ", p) && has("tab:views") && has("vplay") && has("vspeed") && has("del"), what + ": own video in the feed"); check(text(p).some((t) => /(SPEED|速さ) 1x/.test(t)), what + ": SPEED: 1x"); press("vspeed"); press("vplay"); press("vplay"); press("vspeed"); press("down"); tick(1500); check(vp(p) && sees("IMP: 1 ", p), what + ": the other one " + text(p)); press("like"); press("post"); press("pickv"); tick(700); check(vp(p), what + ": choose"); press("tl"); press("tl"); ctx.openPhone(p, "cammenu"); tick(100); healthy(p, what + " menu"); check(has("kind:photo") && has("kind:video"), what + ": MODE in the menu"); press("kind:photo"); check(!ctx.camVideoOn(p), what + ": PHOTO");
    if (max) check(ph(p).max === max, "max"); ctx.closePhone(p); check(errors.length === n, what + ": see above"); if (meshes.size) check(false, what + ": left " + meshes.size);
  };
  for (const l of [undefined, "off", "b1"]) for (const g of ["jp", "en"]) go("p1", l, g); for (const l of [undefined, "off"]) go("p1", l, "jp", 35);
  // six phones with playing videos: never more than the lobby allows, the players do not disturb each other
  for (const q of Object.keys(pos)) leave(q); boot(); meshes.clear(); lobby = {}; for (let i = 1; i <= 4; i++) join("p" + i); ctx.snsPost("p1", "for all", fake(6, 2)); most = 0; for (let i = 1; i <= 4; i++) { ctx.openPhone("p" + i, "sns"); tick(150); } tick(4000); for (let i = 1; i <= 4; i++) { healthy("p" + i, "4 phones"); } check(most <= 398, "at most 398 meshes: " + most); check([1, 2, 3, 4].every((i) => !ph("p" + i) || !ph("p" + i).vp || ph("p" + i).vp.ready), "all play"); check(ctx.snsStore().posts[0].impressions === 4, "4 players, 4 IMP: " + ctx.snsStore().posts[0].impressions);
  leave("p2"); tick(500); ctx.onClose && ctx.onClose(); for (let i = 1; i <= 4; i++) if (ctx.PHONES["p" + i]) ctx.closePhone("p" + i); check(meshes.size === 0, "all closed: " + meshes.size);
}
check(!chat.some((c) => EMOJI.test(c)), "no emoji in the chat: " + chat.find((c) => EMOJI.test(c)));
check(!EMOJI.test(code.replace(/\\u[0-9A-Fa-f]{4}/g, "")), "no emoji in the code");
check(!(ctx.PHONE_ERRORS || []).filter((e) => !/refused|too long/.test(e)).length, "PHONE_ERRORS " + (ctx.PHONE_ERRORS || []).slice(0, 3));
if (errors.length) { const U = [...new Set(errors)]; console.log(U.length + " different errors\n" + U.slice(0, 40).join("\n")); process.exit(1); }
console.log("[video_test] OK");
