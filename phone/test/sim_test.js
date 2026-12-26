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
const mobs = {}, view = { zoom: {}, cam: {}, calls: [] }; let gameZoom = 0, refuseCamera = false, reads = 0;
const hud = {}, hudStyled = {}, sounds = [], lobbyDb = {};
let refuseBlocks = false, refuseTurn = false, most1 = 0;
let refuseStyled = false;
const api = {
  attemptCreateMeshEntity(kind, o, x) {
    if (kind === "BloxdBlock") {                       // letters: blockName + size [w, h, d]
      if (refuseBlocks) throw new Error("no block meshes");
      if (typeof o.blockName !== "string" || !Array.isArray(o.size) || o.size.length !== 3 || !o.size.every((n) => n > 0 && n < 2)) throw new Error("bad block " + JSON.stringify(o));
    } else if (kind !== "Box" || typeof o.width !== "number") throw new Error("bad create args");
    if (x !== "") throw new Error("bad create args");
    const id = nextId++; meshes.set(id, { kind, o, pos: null, everyone: true, seenBy: new Set(), set: {} }); most1 = Math.max(most1, meshes.size); return id;
  },
  setPosition(id, x, y, z) {
    if (pos[id]) { pos[id] = [x, y, z]; return; }
    if (!meshes.has(id)) throw new Error("setPosition missing " + id);
    if (![x, y, z].every(Number.isFinite)) throw new Error("NaN");
    meshes.get(id).pos = [x, y, z];
  },
  setEntityRotation(id, x, y, z) { if (refuseTurn) throw new Error("no rotation"); if (![x, y, z].every(Number.isFinite) || x || z) throw new Error("bad rotation"); meshes.get(id).rot = y; }, getEntityRotation: (id) => [0, meshes.get(id).rot || 0, 0],
  deleteMeshEntity(id) { if (!meshes.delete(id)) throw new Error("delete missing " + id); },
  setTargetedPlayerSettingForEveryone(id, k, v) { if (k === "canSee") meshes.get(id).everyone = v; },
  setOtherEntitySettings(p, id, o) { for (const k in o) this.setOtherEntitySetting(p, id, k, o[k]); }, setOtherEntitySetting(p, id, k, v) { if (k === "lobbyLeaderboardValues") return; const m = meshes.get(id); if (k === "canSee" && v) m.seenBy.add(p); else { m.set[k] = v; if (ctx.PMESH[id].pid !== p) throw new Error("setting for a stranger"); } },
  getPlayerDbValue(p, k) { return db[p + k] === undefined ? null : db[p + k]; },
  setPlayerDbValue(p, k, v) { db[p + k] = v; },
  getLobbyDbValue(k) { return lobbyDb[k] === undefined ? null : lobbyDb[k]; }, setLobbyDbValue(k, v) { lobbyDb[k] = v; },
  sendMessage(p, t) { chat.push(p + ": " + t); },
  broadcastMessage(t) { if (typeof t !== "string") throw new Error("bad broadcast"); chat.push("all: " + t); },
  getEntityName(p) { return "Name_" + p; },
  getPlayerIds() { return Object.keys(pos).filter((k) => k[0] === "p"); },
  getPosition(p) { return (pos[p] || mobs[p][1]).slice(); },
  getPlayerFacingInfo(p) { if (!pos[p]) throw new Error("not a player " + p); const q = pos[p]; return { camPos: [q[0], q[1] + 1.6, q[2]], dir: facing[p] }; },
  getHeldItem(p) { return held[p]; },
  getMobIds() { return Object.keys(mobs); }, getEntityType(id) { return mobs[id] ? mobs[id][0] : "Player"; },
  getClientOption(p, k) { return k === "playerZoom" ? gameZoom : null; },
  setCameraZoom(p, z) { if (typeof z !== "number") throw new Error("bad zoom"); view.zoom[p] = z; view.calls.push(z); }, setCameraDirection(p, d) { facing[p] = d.slice(); },
  setBlock(x, y, z, n) { WORLD.set(x + "," + y + "," + z, n); },
  getBlock(x, y, z) { reads++; const w = WORLD.get(x + "," + y + "," + z); if (w) return w; if (y >= 5) return "Air"; if (x > 10 && x < 20) return "Water"; return z < -10 ? "Sand" : "Grass"; },
  configureShopCategory(c, o) { shop.cat = [c, o]; }, createShopItem(c, k, it) { shop.items.push(k); },
  getItemSlot(p, i) { const mine = given.filter((g) => g[0] === p && !dropped[p]); const g = mine[i]; return g ? { name: g[1], amount: 1, attributes: { customDisplayName: g[2] } } : null; },
  giveItem(p, type, n, attr) { if (type === "Stick") throw new Error("unknown item"); given.push([p, type, attr && attr.customDisplayName]); },
  setClientOption(p, k, v) {
    if (k === "gameCamera") {
      if (refuseCamera) throw new Error("bad camera");
      if (v.mode !== "default" && v.mode !== "fixed" && !(v.mode === "follow" && v.target === p && v.anchor === "eye" && v.fov > 1 && v.fov < 170 && v.lookDirection.length === 3)) throw new Error("bad gameCamera " + JSON.stringify(v));
      view.cam[p] = v; if (v.lookDirection) facing[p] = v.lookDirection.slice();
    }
    if (k !== "RightInfoText") return;
    if (typeof v !== "string") {                       // CustomTextStyling: [{ str, style: { color, fontSize, fontWeight } }]
      if (refuseStyled) throw new Error("bad styled text");
      if (!Array.isArray(v) || !v.every((s) => typeof s.str === "string" && /^#[0-9a-f]{6}$/.test(s.style.color) && /^\d+px$/.test(s.style.fontSize))) throw new Error("bad HUD " + JSON.stringify(v));
      hudStyled[p] = v; v = v.map((s) => s.str).join("");
    }
    hud[p] = v; },
  playSound(p, name) { sounds.push(p + ":" + name); }
};
const FakeDate = { now() { return clock; } };          // like the game: Date.now() works, "new Date" does not
const ctx = { PHONE_DEBUG_TEXT: (t, c, l) => { if (ctx.__dbg) console.log("[skip]", t, c, l); }, api, Math, Date: FakeDate, console, JSON, PHONE_DEBUG: (e) => errors.push(e.stack || String(e)) };
vm.createContext(ctx); vm.runInContext(code, ctx); ctx.ECO.MACRO = ctx.ECO.FUN = false; ctx.PHONE_CONFIG.LABELS = false; ctx.PHONE_CONFIG.LOCK = false; ctx.PHONE_CONFIG.HUD_TEXT = true; ctx.PHONE_CONFIG.PRIVATE = true; ctx.PHONE_CONFIG.CAM_STYLE = "phone";    // test the private mode too
const tick = (ms) => { for (let t = 0; t < ms; t += 50) { clock += 50; ctx.tick(50); } };
const check = (c, l) => { if (!c) errors.push("CHECK FAILED: " + l); };
function press(pid, prompt) {
  tick(300);
  const ph = ctx.PHONES[pid];
  if (!ph) throw new Error("phone closed for " + pid + " pressing " + prompt);
  for (const id of ph.content.concat(ph.chrome)) {
    const m = meshes.get(id);
    if (m && ctx.PMESH[id].prompt && ctx.PMESH[id].prompt.indexOf(prompt) >= 0 && ctx.PMESH[id].btnId) {
      const q = ctx.PMESH[id], e = pos[pid], was = facing[pid]; facing[pid] = [q.wx - e[0], q.wy - e[1] - 1.6, q.wz - e[2]];      // looks at it
      ctx.phoneHandleClick(pid, id, true); facing[pid] = was; screenCheck(pid, prompt); return;
    }
  }
  throw new Error("button not found: " + prompt + " in app " + ph.app);
}
let maxMeshes = 0;
function screenCheck(pid, label) {
  const ph = ctx.PHONES[pid];
  if (!ph) return;
  tick(1600);                         // animations / downloads run, then count
  if (!ctx.PHONES[pid]) return;
  maxMeshes = Math.max(maxMeshes, phoneMeshes(pid) - blocks(pid).length);
  if (ph.overBudget) errors.push("CHECK FAILED: over mesh budget after '" + label + "' in " + ph.app + " (" + ph.overBudget + ")");
  if (!privacyOk()) errors.push("CHECK FAILED: privacy after '" + label + "'");
}
const hasPrompt = (pid, text) => { const ph = ctx.PHONES[pid]; return ph.content.concat(ph.chrome).some((id) => (ctx.PMESH[id].prompt || "").indexOf(text) >= 0); };
function phoneMeshes(pid) { const ph = ctx.PHONES[pid]; return ph ? ph.chrome.length + ph.content.length : 0; }
function privacyOk() {
  const outer = [].concat(...Object.values(ctx.OUTS).map((o) => o.chrome));                       // what the others see of a phone in use (03_outside.js)
  for (const [id, m] of meshes) {
    if (outer.includes(id)) { if (m.everyone !== true || m.seenBy.size || m.set.canSee !== false) return false; continue; }
    const owner = ctx.PMESH[id] && ctx.PMESH[id].pid;
    if (m.everyone !== false || m.seenBy.size !== 1 || !m.seenBy.has(owner)) return false;
  }
  return true;
}



ctx.onPlayerJoin("p1"); ctx.onPlayerJoin("p2"); tick(100);
check(given.length === 2 && given[0][1] === "Paper" && given[0][2] === "Smartphone", "first join gives Smartphone (fallback type) " + JSON.stringify(given));
ctx.playerCommand("p1", "/phone_item"); check(given.length === 2, "/phone_item: already has one");
dropped.p2 = true; tick(31000); check(given.filter((g) => g[0] === "p2").length === 2, "lost phone is given again");
dropped.p2 = false;
check(ctx.PPD.p1.coins === 1000 && ctx.PPD.p1.apps.join() === "bank,casino,camera,gallery,sns,store,settings,cash,mail,eco", "defaults " + ctx.PPD.p1.apps.join());
ctx.PPD.p1.apps = ["map", "bank", "casino", "camera", "gallery", "sns", "store", "settings"];      // the map: bought (cash_test.js)
check(ctx.PPD.p1.lang === "jp", "Japanese is the default");

// ---- first open: which letters can be read? One click, saved for the player and for the world
const blocks = (pid) => ctx.PHONES[pid].content.filter((id) => meshes.get(id).kind === "BloxdBlock");
// ---- the very first start: the language, before everything else and whatever app was asked for
{
  if (ctx.PHONES.p1) ctx.closePhone("p1", true); ctx.LANG_WAIT = {};      // by itself after joining: econ_test.js, part lang
  const S = () => ctx.PHONES.p2.appState.settings, lang = () => ctx.PHONES.p2.app === "settings" && S().view === "lang";
  ctx.openPhone("p2", "bank"); tick(300); check(lang() && hasPrompt("p2", "English") && hasPrompt("p2", "日本語") && !blocks("p2").length, "first start: language screen, boxes only");
  const ph = ctx.PHONES.p2; check(ph.content.filter((id) => ctx.PMESH[id].sign || !ctx.PMESH[id].btnId).length > 30 && phoneMeshes("p2") <= 90 && !ph.overBudget, "both languages are written there " + phoneMeshes("p2"));
  tick(300); ctx.phonePressBtn("p2", "__home"); tick(300); check(lang(), "HOME does not skip it"); ctx.playerCommand("p2", "/phone"); tick(300); check(!ctx.PHONES.p2 && !meshes.size, "closed without an answer");
  ctx.openPhone("p2", "home"); tick(1200); check(lang(), "asked again");
  { const ph = ctx.PHONES.p2, M = ph.content.concat(ph.chrome).map((id) => ctx.PMESH[id]), B = [...new Set(M.map((m) => m.btnId).filter(Boolean))]; check(B.sort().join() === "__close,lang:en,lang:jp" && B.every((b) => b === "__close" ? M.some((m) => { const n = meshes.get(m.id); return n && n.set.nameTagInfo && /CLOSE|閉じる/.test(n.set.nameTagInfo.content[0].str); }) : M.some((m) => m.btnId === b && m.sign)), "first screen: only ENGLISH, NIHONGO and CLOSE, all with a word: " + B); }
  press("p2", "English"); check(ctx.PPD.p2.lang === "en" && db.p2phone_lang_ok === true && ctx.PHONES.p2.app === "settings" && S().view === "letters" && hasPrompt("p2", "[HOME]"), "English chosen: saved, the letters come next");
  ctx.closePhone("p2", true); ctx.playerCommand("p2", "/lang jp"); ctx.openPhone("p2", "bank"); tick(300); check(ctx.PHONES.p2.app === "settings" && S().view !== "lang" || ctx.PHONES.p2.app === "bank", "asked only once"); ctx.closePhone("p2", true); tick(300);
}
db.p1phone_lang_ok = true; db.p1sns_rule = true; ctx.PPD.p1.langOk = undefined;
ctx.playerCommand("p2", "/phone"); tick(300);
check(ctx.PHONES.p2.app === "settings" && ctx.PHONES.p2.appState.settings.view === "letters" && hasPrompt("p2", "[これ]") && hasPrompt("p2", "[どれも読めない]") && blocks("p2").length > 40, "first open: letters check " + blocks("p2").length);
{ // the two places differ by half a piece, both materials are there
  const names = new Set(blocks("p2").map((id) => meshes.get(id).o.blockName)); check(names.has("White Concrete") && names.has("White Neon"), "samples of both materials " + [...names]);
  const mids = blocks("p2").map((id) => { const m = ctx.PMESH[id]; return m.mid ? meshes.get(id).pos[1] - m.wy : m.wy - m.wh / 2 - meshes.get(id).pos[1]; }); check(mids.every((v) => Math.abs(v) < 1e-6) && blocks("p2").some((id) => ctx.PMESH[id].mid) && blocks("p2").some((id) => !ctx.PMESH[id].mid), "stands on its position / middle on its position");
}
ctx.playerCommand("p2", "/phone"); tick(300); check(meshes.size === 0, "closed: no letters left"); ctx.playerCommand("p2", "/phone"); tick(300); check(ctx.PHONES.p2.appState.settings && ctx.PHONES.p2.appState.settings.view === "letters", "not answered: asked again");
ctx.phonePressBtn("p2", "lt:off"); tick(300); check(db.p2phone_letters === "off" && lobbyDb.phone_letters === undefined && !blocks("p2").length, "NONE: boxes only, only for this player"); ctx.playerCommand("p2", "/phone"); tick(300);
ctx.playerCommand("p2", "/phone"); check(ctx.PHONES.p2.app === "home", "answered: home"); tick(300); ctx.playerCommand("p2", "/phone");
db.p1phone_letters = "off"; ctx.PPD.p1.letters = undefined; ctx.phoneTextCfg("p1").seen = true; ctx.savePhoneText("p1");      // first everything without letters, they have their own part below

// the clock is drawn without "new Date" (the game has Date.now() only) and the rest of the home screen follows it
{
  const c0 = clock; clock = Date.UTC(2026, 0, 1, 15, 7, 30); check(ctx.phoneClock() === "00:07", "clock JST " + ctx.phoneClock()); clock = c0;
  ctx.openPhone("p1", "home"); tick(400); const ph = ctx.PHONES.p1;
  check(ph.clockText === ctx.phoneClock() && ph.clockIds && ph.clockIds.length >= 6, "home clock drawn");
  check((hud.p1 || "").indexOf(ctx.phoneClock()) >= 0 && hud.p1.indexOf("ホーム") >= 0 && hud.p1.indexOf("マップ") >= 0, "home HUD text " + hud.p1);
  db.p9phone_text = JSON.stringify({ on: false, k: 0.005, up: 0.3, mode: 1, seen: true }); ctx.PPD.p9 = { pid: "p9" };
  check(ctx.phoneTextCfg("p9").seen === false, "fit screen comes once more after the broken version"); delete ctx.PPD.p9;
  ctx.closePhone("p1", true);
}
// the code is replaced while p1 plays (no onPlayerJoin): the placed block slot works again, removing it leaves nothing
{
  const items = shop.items.slice(), keep = { pos: pos.p1, W: new Map(WORLD) }; pos.p1 = [0, 5, 0]; facing.p1 = [0, 0, 1]; WORLD.set("0,5,3", "Oak Log");
  ctx.playerCommand("p1", "/bslot_place"); tick(100); const n0 = WORLD.size; ctx.openPhone("p1", "bank"); tick(3500); const nm = meshes.size;
  const c2 = { api, Math, Date: FakeDate, console, JSON, PHONE_DEBUG: (e) => errors.push("reload: " + (e.stack || e)) }; vm.createContext(c2); vm.runInContext(code, c2); c2.PHONE_CONFIG.LABELS = false; c2.PHONE_CONFIG.HUD_TEXT = true;
  const old = ctx.PMESH; ctx.PMESH = c2.PMESH; ctx.OUTS = {};
  for (let i = 0; i < 10; i++) { clock += 50; c2.tick(50); }
  check(nm > 20 && meshes.size === 0, "old phone meshes are gone " + nm + " -> " + meshes.size);
  check(c2.BSLOTS.length === 1, "block slot is back"); const sl = c2.BSLOTS[0], spin = Object.keys(sl.cells).find((k) => sl.cells[k] === "spin").split(",").map(Number);
  clock += 1000; c2.onPlayerAttemptAltAction("p1", spin[0], spin[1], spin[2], "Red Wool"); check(sl.busy, "block slot spins after the reload");
  for (let i = 0; i < 80; i++) { clock += 50; c2.tick(50); }
  c2.playerCommand("p1", "/bslot_remove"); check(WORLD.get("0,5,3") === "Oak Log" && [...WORLD.values()].filter((v) => / Wool$/.test(v)).length === 0, "removed without a trace");
  shop.items = items; ctx.PMESH = old; delete ctx.PHONES.p1; for (const k in ctx.PMESH) delete ctx.PMESH[k]; ctx.PMESH_COUNT = 0; ctx.BSLOTS.length = 0;
  WORLD.clear(); for (const [k, v] of keep.W) WORLD.set(k, v); pos.p1 = keep.pos;
}
// ---- open: body, privacy, Japanese prompts, HUD
ctx.playerCommand("p1", "/phone"); screenCheck("p1", "open");
check(!!ctx.PHONES.p1 && ctx.PHONES.p1.chrome.length === 18, "phone body 13 meshes (rounded) + 5 details (" + ctx.PHONES.p1.chrome.length + ")");
check(privacyOk(), "only the owner can see the phone");
check(hasPrompt("p1", "[開く] 銀行") && hasPrompt("p1", "[ホーム] ホーム画面") && hasPrompt("p1", "[閉じる] スマホ"), "Japanese prompts on home");
{ const ph = ctx.PHONES.p1, signs = ph.content.filter((id) => ctx.PMESH[id].sign);
  check(ph.clockIds.length >= 8 && signs.length === ph.clockIds.length && ph.nLabels === 4, "home: big clock (" + ph.clockIds.length + "), only time, date, HOME and CLOSE are text by default " + ph.nLabels);
  const t0 = ph.clockText, n0 = ph.content.length; tick(61000); check(ph.clockText !== t0 && ph.app === "home" && Math.abs(ph.content.length - n0) < 9, "clock goes on, only the clock is drawn again"); }
tick(300); check(/ホーム/.test(hud.p1) && /コイン: 1,000/.test(hud.p1) && /\[ \d\d:\d\d \]/.test(hud.p1), "HUD: clock, app, coins\n" + hud.p1);
const bezel = meshes.get(ctx.PHONES.p1.chrome[0]).pos;
check(bezel[2] > 0.4 && Math.abs(bezel[0]) < 0.01, "phone in front of player " + bezel);

// every core app opens within the budget
for (const app of ["マップ", "銀行", "カジノ", "ストア", "設定"]) {
  press("p1", "[開く] " + app);
  check(ctx.APP_REGISTRY[ctx.PHONES.p1.app].jp === app, "open " + app);
  press("p1", "[ホーム] ホーム画面");
}

// ---- map: more in map_test.js
press("p1", "[開く] マップ");
{ const st = ctx.PHONES.p1.appState.map;
  tick(600);
  check(/X 0  Y 5  Z 0/.test(hud.p1) && /向き: /.test(hud.p1) && /ロビー  0m/.test(hud.p1), "map HUD: XYZ, facing, places\n" + hud.p1);
  check(hasPrompt("p1", "自分") && hasPrompt("p1", "[目印を置く]") && hasPrompt("p1", "[縮小]"), "you + buttons");
  pos.p2 = [6, 5, -3]; ctx.phoneRenderApp(ctx.PHONES.p1); screenCheck("p1", "map with player");
  check(st.others.length === 1, "other player on the map");
  const n0 = st.picAt; pos.p1 = [2, 5, 1]; const was = meshes.get(st.meIds[0]).pos.slice(); tick(600);
  check(meshes.get(st.meIds[0]).pos[0] !== was[0] && st.picAt === n0, "small move: you move, the picture stays"); pos.p1 = [0, 5, 0]; tick(600);
  press("p1", "[目印を置く]"); check(ctx.PPD.p1.pins.length === 1 && hasPrompt("p1", "[OK]"), "mark saved, asks for its name"); press("p1", "[OK]");
  ctx.phonePressBtn("p1", "m:s1"); tick(300); press("p1", "[ワープ] カジノ");
  check(!ctx.PHONES.p1, "phone closed for warp"); tick(600);
  check(pos.p1[0] === 40 && ctx.PHONES.p1 && ctx.PHONES.p1.app === "map", "warped and reopened on the map");
  // crowded: marks + 4 players near -> still within the budget
  press("p1", "[目印を置く]"); press("p1", "[OK]"); pos.p2 = [41, 5, 2]; pos.p3 = [43, 5, -1]; pos.p4 = [38, 5, 3]; pos.p5 = [44, 5, 4];
  ctx.phoneRenderApp(ctx.PHONES.p1); tick(600); screenCheck("p1", "crowded map");
  check(ctx.PHONES.p1.overBudget === 0 && phoneMeshes("p1") <= 98 && hasPrompt("p1", "[一覧]") && hasPrompt("p1", "[目印を置く]"), "crowded map fits, buttons kept (" + phoneMeshes("p1") + ")");
  delete pos.p3; delete pos.p4; delete pos.p5;
  pos.p2 = [3, 5, 0];
}
press("p1", "[ホーム] ホーム画面");

// ---- bank
press("p1", "[開く] 銀行");
press("p1", "[預ける] +500");
check(ctx.PPD.p1.coins === 500 && ctx.PPD.p1.bank === 500, "deposit");
press("p1", "[引き出す] +100");
check(ctx.PPD.p1.bank === 400, "withdraw");
press("p1", "[送金] 100");
check(ctx.PPD.p1.bank === 300 && ctx.PPD.p2.bank === 100, "send to p2");
check(chat.some((c) => c.startsWith("p1: [銀行]")), "bank chat in Japanese");
press("p1", "[ホーム] ホーム画面");

// ---- casino + online games
press("p1", "[開く] カジノ");
press("p1", "[コイン -> チップ] +100"); check(ctx.PHONE_HOOKS.getChips("p1") === 100, "coins -> chips");
press("p1", "[開く] オンラインカジノ");
ctx.PPD.p1.coins = 100000;
press("p1", "[遊ぶ] ミニスロット");
press("p1", "[ベット]"); press("p1", "[スピン] 50"); tick(3000);
check(!ctx.PHONES.p1.appState.casino.gs.slot.busy && /当たり|はずれ/.test(ctx.PHONES.p1.appState.casino.gs.slot.msg), "mini slot result");
press("p1", "[戻る] オンラインカジノ"); press("p1", "[遊ぶ] コインフリップ");
press("p1", "[選ぶ] 裏"); press("p1", "[投げる]"); tick(2000);
check(/表|裏/.test(ctx.PHONES.p1.appState.casino.gs.flip.msg), "coin flip result");
press("p1", "[戻る] オンラインカジノ"); press("p1", "[遊ぶ] ハイ＆ロー");
{ const g = ctx.PHONES.p1.appState.casino.gs.hilo; g.n = 1; ctx.phoneRenderApp(ctx.PHONES.p1); press("p1", "[ハイ] x");
  check(g.live || /負け/.test(g.msg), "high low guess"); if (g.live) { press("p1", "[精算]"); check(!g.live, "cash out"); } }
const stats0 = ctx.PPD.p1.stats;
check(stats0.plays === 3, "stats: 3 casino plays (" + stats0.plays + ")");
press("p1", "[戻る] オンラインカジノ"); press("p1", "[戻る] カジノ"); press("p1", "[ホーム] ホーム画面");

// ---- store: install the new apps (home gets a second page)
ctx.PPD.p1.coins = 100000;
for (const name of ["マーケット", "ステータス", "DM", "電卓", "BLOZON", "ゲーム"]) {
  if (!hasPrompt("p1", "[開く] ストア")) press("p1", "[次へ] ページ");       // a new app is shown on its page
  press("p1", "[開く] ストア");
  let guard = 0;
  while (!hasPrompt("p1", "[入手] " + name) && guard++ < 4) press("p1", "[次へ] ページ");
  press("p1", "[入手] " + name);
  check(ctx.PHONES.p1.app === "home" && ctx.PPD.p1.apps.indexOf(ctx.PHONES.p1.appState.home.highlight) >= 0, "installed " + name);
}
check(ctx.PPD.p1.apps.length === 14, "14 apps (" + ctx.PPD.p1.apps.length + ")");
ctx.PHONES.p1.appState.home.page = 0; ctx.PHONES.p1.appState.home.highlight = null; ctx.phoneRenderApp(ctx.PHONES.p1); screenCheck("p1", "home p1");
check(hasPrompt("p1", "[次へ] ページ 1/2"), "home page button");
press("p1", "[次へ] ページ 1/2"); check(hasPrompt("p1", "[開く] " + ctx.appName("p1", ctx.homeGrid("p1")[6])) && !hasPrompt("p1", "[開く] 銀行"), "home page 2 " + ctx.homeGrid("p1").map((a) => a.id));
press("p1", "[ホーム] ホーム画面");

// ---- market
ctx.PPD.p1.coins = 10000;
const openApp = (name) => { if (!hasPrompt("p1", "[開く] " + name)) press("p1", "[次へ] ページ"); press("p1", "[開く] " + name); };
openApp("マーケット");
{ const v0 = ctx.STOCK_STATE.version; while (ctx.STOCK_STATE.version === v0) tick(50);      // right after a price update
  const p0 = ctx.stockPrice("BLX");
  press("p1", "[数量]"); press("p1", "[買う] BLOXD株 x10");
  check(ctx.PPD.p1.stocks.BLX.q === 10 && ctx.PPD.p1.coins === 10000 - p0 * 10 - Math.ceil(p0 * 10 * 0.01), "buy 10 BLOXD, fee 1%");
  tick(31000);
  check(ctx.STOCK_STATE.version >= 1 && ctx.STOCK_STATE.hist.BLX.length >= 2, "prices moved");
  check(/損益/.test(hud.p1) && /次の値動きまで/.test(hud.p1), "market HUD P/L");
  const c1 = ctx.PPD.p1.coins;
  press("p1", "[売る] BLOXD株 x10");
  const p1 = ctx.stockPrice("BLX");        // read after press(): press ticks 300 ms first, a due price update can land there
  check(ctx.PPD.p1.stocks.BLX.q === 0 && ctx.PPD.p1.coins === c1 + p1 * 10 - Math.ceil(p1 * 10 * 0.01), "sell 10 at the new price");
  check(ctx.PPD.p1.stats.stockProfit === (p1 - p0) * 10 - Math.ceil(p1 * 10 * 0.01), "stock profit counted " + ctx.PPD.p1.stats.stockProfit);
  press("p1", "[売る] BLOXD株"); check(chat.some((c) => /保有は 0 だけ/.test(c)), "can not sell what you do not hold");
  press("p1", "[チャート] ダイヤコイン"); check(ctx.PHONES.p1.appState.stock.sel === 1, "select chart");
}
press("p1", "[ホーム] ホーム画面");

// ---- stats
openApp("ステータス");
check(/累計獲得コイン/.test(hud.p1) && /勝率/.test(hud.p1) && /最大勝利額/.test(hud.p1) && /総購入額/.test(hud.p1), "stats HUD\n" + hud.p1);
press("p1", "[ホーム] ホーム画面");

// ---- mail
openApp("DM");
press("p1", "[送信] やあ!");
check(ctx.PPD.p2.mail.length === 1 && ctx.PPD.p2.mail[0].text === "やあ!" && !ctx.PPD.p2.mail[0].read, "mail delivered");
check(chat.some((c) => c.startsWith("p2: [DM] Name_p1 さんから")) && sounds.some((s) => s.startsWith("p2")), "mail note + sound");
tick(3500); press("p1", "[書く]"); ctx.onPlayerChat("p1", "see you at 8");
check(ctx.PPD.p2.mail[0].text === "see you at 8", "typed mail");
check(ctx.mailUnread("p2") === 2, "2 unread");
ctx.playerCommand("p2", "/phone"); { const L = ctx.PHONES.p2; ctx.PPD.p2.apps.push("mail"); ctx.phoneOpenApp("p2", "mail"); }
check(ctx.mailUnread("p2") === 0, "opening the inbox reads them");
ctx.playerCommand("p2", "/phone");
press("p1", "[ホーム] ホーム画面");

// ---- calculator
openApp("電卓");
["1", "2", "+", "3", "0", "x", "2", "="].forEach((k) => press("p1", "[" + k + "]"));
check(ctx.PHONES.p1.appState.calc.dispIds.length >= 5, "calculator shows its number on the screen");
["7", "6", "5", "4", "3", "2", "1", "0"].forEach((k) => press("p1", "[" + k + "]")); check(ctx.PHONES.p1.appState.calc.dispIds.length > 3, "long number is shown too");
press("p1", "[C]"); ["1", "2", "+", "3", "0", "x", "2", "="].forEach((k) => press("p1", "[" + k + "]"));
check(ctx.PHONES.p1.appState.calc.disp === "84", "12+30=42, x2 = 84 (" + ctx.PHONES.p1.appState.calc.disp + ")");
press("p1", "[ホーム] ホーム画面");

// ---- BLOZON
openApp("BLOZON"); ctx.PPD.p1.coins = 10000;
press("p1", "[見る] ダイヤの剣 x1 (8000コイン)"); check(hasPrompt("p1", "[購入] ダイヤの剣") && ctx.PPD.p1.coins === 10000, "blozon item page");
press("p1", "[購入] ダイヤの剣 x1 (8000コイン)"); check(given.some((g) => g[1] === "Diamond Sword") && ctx.PPD.p1.coins === 2000, "blozon buy");
check(chat.some((c) => /お届け完了: ダイヤの剣/.test(c)), "blozon Japanese log");
press("p1", "[戻る] 一覧"); press("p1", "[見る] ムーンストーンの剣"); press("p1", "[購入] ムーンストーンの剣"); check(ctx.PPD.p1.coins === 2000, "blozon not enough coins");
press("p1", "[戻る] 一覧"); press("p1", "[次へ] 防具"); check(ctx.PHONES.p1.appState.blozon.cat === 1, "blozon category");
check(ctx.PPD.p1.stats.spent === 8000, "spent counted");
press("p1", "[ホーム] ホーム画面");

// ---- games
openApp("ゲーム"); { const go = (b) => { tick(300); ctx.phonePressBtn("p1", b); tick(100); }, st = ctx.PHONES.p1.appState.games; go("page"); go("play:guess"); go("start"); st.val = st.secret; ctx.gData("p1").done = [0, 1, 2]; const before = ctx.PPD.p1.coins; go("ok"); check(ctx.PPD.p1.coins === before + 70, "guess reward"); tick(3000); check(st.view === "over", "result"); go("back"); }      // everything else: games_test.js
press("p1", "[ホーム] ホーム画面");

// ---- settings: frame, wallpaper, sound, language (saved)
openApp("設定");
press("p1", "[フレーム]"); press("p1", "[フレーム] ゴールド");
check(ctx.PPD.p1.frame === "gold" && meshes.get(ctx.PHONES.p1.chrome[0]).o.diffuseColor.join() === "201,160,70", "gold frame");
press("p1", "[戻る] 設定"); press("p1", "[壁紙]"); press("p1", "[壁紙] サンセット"); press("p1", "[戻る] 設定"); check(ctx.PPD.p1.theme === "#c8502a", "wallpaper");
press("p1", "[通知音]"); check(ctx.PPD.p1.sound === false, "sound off");
const nSounds = sounds.length; ctx.pSound("p1"); check(sounds.length === nSounds, "no sound when off");
press("p1", "[LANGUAGE] English"); check(ctx.PPD.p1.lang === "en" && hasPrompt("p1", "[FRAME] Color of the body: Gold"), "English UI");
press("p1", "[言語] 日本語"); check(ctx.PPD.p1.lang === "jp", "back to Japanese");
press("p1", "[ホーム] ホーム画面");

// ---- manage: remove calculator
openApp("ストア"); press("p1", "[表示] 管理"); press("p1", "[削除] 電卓");
check(ctx.PPD.p1.apps.indexOf("calc") < 0, "calc removed");
press("p1", "[ホーム] ホーム画面");

// ---- close button: no leak
press("p1", "[閉じる] スマホ"); check(!ctx.PHONES.p1, "close button");
check(meshes.size === 0, "no mesh leak after close (" + meshes.size + ")");
tick(300); check(/\/phone でスマホを開く/.test(hud.p1), "closed HUD in Japanese");
// item toggle
held.p1 = { name: "Book", attributes: { customDisplayName: "Smartphone" } };
tick(300); ctx.onPlayerAttemptAltAction("p1", 0, 0, 0, "", undefined); ctx.onPlayerClick("p1", true);
check(!!ctx.PHONES.p1, "item opens phone once (cooldown dedup)");
// ray pick: aim at the first icon -> Bank
{ const m = ctx.PMESH[ctx.PHONES.p1.content.find((id) => ctx.PMESH[id].btnId)], e = [pos.p1[0], pos.p1[1] + 1.6, pos.p1[2]];
  facing.p1 = [m.wx - e[0], m.wy - e[1], m.wz - e[2]]; tick(300);
  ctx.onPlayerAttemptAltAction("p1", 0, 0, 0, "", undefined);
  tick(200); check(ctx.PHONES.p1.app === "bank", "ray pick opened Bank (" + ctx.PHONES.p1.app + ")");
  facing.p1 = [0, 0, 1]; }
// distance auto close (only without follow; with follow the phone walks with the player)
ctx.PHONE_CONFIG.FOLLOW = false;
pos.p1 = [pos.p1[0] + 6, 5, 0]; tick(600);
check(!ctx.PHONES.p1 && meshes.size === 0, "auto close by distance");
// two phones, leave cleans
ctx.playerCommand("p1", "/phone"); ctx.playerCommand("p2", "/phone");
check(privacyOk(), "two private phones");
const p2bez = meshes.get(ctx.PHONES.p2.chrome[0]).pos;
check(p2bez[0] > 3.4, "p2 phone in front along +x " + p2bez);
ctx.onPlayerLeave("p2"); check(!ctx.PHONES.p2 && meshes.size === phoneMeshes("p1"), "leave closes and deletes");
ctx.onClose(); check(meshes.size === 0, "onClose cleans all");
// reload saved data
ctx.onPlayerLeave("p1"); ctx.onPlayerJoin("p1");
const d1 = ctx.PPD.p1;
check(d1.frame === "gold" && d1.theme === "#c8502a" && d1.sound === false && d1.lang === "jp", "settings saved");
check(d1.apps.indexOf("stock") >= 0 && d1.stats.plays === 3 && d1.stats.spent === 8000, "apps + stats saved");
check(shop.items.join() === "lang_en,lang_jp", "language shop items created");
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
// ---- follow the eyes ----
{
  ctx.playerCommand("p1", "/phone_follow on");
  if (ctx.PHONES.p1) ctx.closePhone("p1", true);
  pos.p1 = [0, 5, 0]; facing.p1 = [0, 0, 1];
  tick(300); ctx.openPhone("p1", "home");
  let ph = ctx.PHONES.p1; const ids = () => ph.chrome.concat(ph.content);
  const c0 = ctx.PMESH[ph.chrome[0]].wz;
  check(ph.fit > 1.3 && Math.abs(c0 / ph.fit - 0.98) < 0.12, "phone starts in front, z=" + c0);
  // 1) small gaze change inside the dead zone: phone stays
  facing.p1 = [Math.sin(0.2), 0, Math.cos(0.2)]; tick(500);
  check(Math.abs(ctx.PMESH[ph.chrome[0]].wz - c0) < 1e-6, "phone stays inside the dead zone");
  // 2) walking: phone moves with the body, not closed
  pos.p1 = [0, 5, 6]; tick(1000);
  check(ctx.PHONES.p1 === ph, "phone not auto-closed while following");
  check(Math.abs(ctx.PMESH[ph.chrome[0]].wz - (c0 + 6)) < 0.05, "phone walks with the player");
  // 3) look far to the side (+x, 90 deg): phone is dragged, ends within the dead zone of the view
  facing.p1 = [1, 0, 0]; tick(1500);
  const m = ctx.PMESH[ph.chrome[0]], eye = [pos.p1[0], pos.p1[1] + 1.6, pos.p1[2]];
  const vx = m.wx - eye[0], vy = m.wy - eye[1], vz = m.wz - eye[2], vl = Math.hypot(vx, vy, vz);
  const ang = Math.acos((vx * 1) / vl) * 180 / Math.PI;
  check(ang <= ctx.phoneDeadAngle(ph) * 180 / Math.PI + 1.5, "phone followed the view, angle " + ang.toFixed(1));
  // every angle: the front looks at the eyes, all meshes are turned the same way, nothing is built again
  const body = ph.chrome.join(), faces = (what) => {
    const f = ph.frame, e = [pos.p1[0] - f.ox, pos.p1[2] - f.oz], l = Math.hypot(...e), off = Math.acos(Math.min(1, (e[0] * f.Fx + e[1] * f.Fz) / l)) * 180 / Math.PI;
    check(off < 3 && Math.abs(f.Fx - Math.sin(ph.yaw)) + Math.abs(f.Fz - Math.cos(ph.yaw)) < 1e-9, what + ": faces the eyes, off by " + off.toFixed(1));
    check(ids().every((id) => meshes.get(id).rot === ph.yaw), what + ": every mesh is turned"); check(ph.chrome.join() === body, what + ": nothing was built again");
  };
  check(ph.free === 1 && meshes.get(ph.chrome[0]).o.width > 0.5, "360 degrees is the normal mode");
  faces("to the side");
  for (let a = 90; a <= 450; a += 40) {
    const r = a * Math.PI / 180; facing.p1 = [Math.sin(r), 0, Math.cos(r)]; tick(1200); faces(a + " degrees");
    if (a % 80 === 10) for (const id of ids()) {               // the line of sight hits the button it goes to
      const b = ctx.PMESH[id]; if (!b.btnId) continue;
      const keep2 = facing.p1, d = [b.wx - pos.p1[0], b.wy - pos.p1[1] - 1.6, b.wz - pos.p1[2]]; facing.p1 = d; const hit = ctx.phonePick("p1"); facing.p1 = keep2;
      check(hit !== null && ctx.PMESH[hit].btnId === b.btnId, a + " degrees: click on " + b.btnId + " hits " + (hit === null ? null : ctx.PMESH[hit].btnId));
      check(ctx.phoneClicked("p1", id) === id || Math.abs(b.lx - ctx.phoneLocalHit(ph, ctx.phoneGaze("p1").o, ctx.phoneGaze("p1").dir, 0.052)[0]) < b.lw / 2 + 0.05, "click on a mesh the game names: " + b.btnId);
    }
  }
  {                                                            // looked away: it comes back to the middle of the view
    const v = [ph.frame.ox - pos.p1[0], ph.frame.oy - pos.p1[1] - 1.6, ph.frame.oz - pos.p1[2]], l = Math.hypot(...v), off = Math.acos((v[0] * facing.p1[0] + v[1] * facing.p1[1] + v[2] * facing.p1[2]) / l) * 180 / Math.PI;
    check(off < 5, "the phone is in the middle of the view again: " + off.toFixed(1));
  }
  // 4 directions, as before: by command, and when the game does not turn meshes
  facing.p1 = [1, 0, 0]; ctx.playerCommand("p1", "/phone_turn 90"); tick(1500);
  { const q = ctx.PHONES.p1; check(q && !q.free && q.axis[0] === 1 && q.frame.Fx === -1 && meshes.get(q.chrome[0]).o.depth > 0.5 && q.chrome.every((id) => meshes.get(id).rot === undefined), "/phone_turn 90: sizes are swapped, nothing is turned"); }
  ctx.playerCommand("p1", "/phone_turn 360b"); { const q = ctx.PHONES.p1; check(q.free === -1 && q.chrome.every((id) => meshes.get(id).rot === -q.yaw), "/phone_turn 360b: the other way round"); }
  ctx.playerCommand("p1", "/phone_turn 360"); check(db.p1phone_turn === "360" && ctx.PHONES.p1.free === 1, "/phone_turn 360");
  { refuseTurn = true; const n = ctx.PHONE_ERRORS.length; facing.p1 = [0.3, 0, -0.95]; tick(1500); const q = ctx.PHONES.p1;
    check(!q.free && q.axis[1] === -1 && /phone turn: no rotation/.test(ctx.PHONE_ERRORS[ctx.PHONE_ERRORS.length - 1]) && n >= 0 && q.frame.Fz === 1 && q.chrome.length > 9 && ctx.phoneTurn("p1") === "90", "the game refuses to turn meshes: 4 directions"); ctx.closePhone("p1", true); ctx.openPhone("p1", "home"); check(!ctx.PHONES.p1.free, "and the next phone too");
    refuseTurn = false; ctx.playerCommand("p1", "/phone_turn 360"); check(ctx.PHONES.p1.free === 1, "tried again after the command"); }
  ctx.closePhone("p1", true); facing.p1 = [1, 0, 0]; ctx.openPhone("p1", "home"); tick(300); ph = ctx.PHONES.p1;
  check(ids().length <= 98 && ids().every((id) => meshes.has(id)), "all meshes still alive after turn");
  // 4) the real position of every mesh equals what the sim stored (ray pick uses it)
  check(ids().filter((id) => !ctx.PMESH[id].isLabel).every((id) => { const mm = ctx.PMESH[id], g = meshes.get(id).pos; return Math.abs(g[0] - mm.wx) < 1e-6 && Math.abs(g[2] - mm.wz) < 1e-6; }), "mesh positions match stored world position");
  // 5) look up: phone rises
  const y0 = ctx.PMESH[ph.chrome[0]].wy;
  facing.p1 = [0.7, 0.7, 0]; tick(1500);
  check(ctx.PMESH[ph.chrome[0]].wy > y0 + 0.1, "phone rises when looking up");
  // 6) off: phone stays where it is
  ctx.playerCommand("p1", "/phone_follow off"); const keep = ctx.PMESH[ph.chrome[0]].wx;
  facing.p1 = [0, 0, -1]; tick(800);
  check(Math.abs(ctx.PMESH[ph.chrome[0]].wx - keep) < 1e-6, "follow off keeps the phone still");
  ctx.playerCommand("p1", "/phone_follow on"); ctx.closePhone("p1", true);
}
// ---- text: labels (name tags), fit screen, small budget, near mode, plain HUD ----
{
  ctx.playerCommand("p1", "/lang jp"); pos.p1 = [0, 5, 0]; facing.p1 = [0, 0, 1]; tick(300);
  const SYS = (id) => { const n = meshes.get(id).set.nameTagInfo; return ctx.PHONES.p1.statId === id || !!n && !ctx.labelsOn("p1") && /^(HOME|CLOSE|ホーム|閉じる)$/.test(n.content[0].str); };      // time, HOME and CLOSE: always real text
  const txt = () => ctx.PHONES.p1.content.filter((id) => meshes.get(id).set.nameTagInfo && !ctx.PMESH[id].isIcon && !SYS(id)).map((id) => meshes.get(id).set.nameTagInfo.content.filter((c) => c.str)[0]);
  ctx.playerCommand("p1", "/phone_text"); tick(300);
  check(ctx.PHONES.p1.app === "settings" && txt().length === 1 && txt()[0].str === "文字 ABC 123", "fit screen shows one sample " + JSON.stringify(txt()));
  const px = () => parseFloat(txt()[0].style.fontSize), px0 = px();
  press("p1", "[大きく]"); check(px() > px0 * 1.2, "bigger"); press("p1", "[小さく]"); check(Math.abs(px() - px0) < 1, "smaller");
  const host = () => ctx.PHONES.p1.content.find((id) => meshes.get(id).set.nameTagInfo && !SYS(id)), hy = meshes.get(host()).pos[1];
  press("p1", "[下へ]"); check(meshes.get(host()).pos[1] < hy - 0.015, "text goes down"); press("p1", "[上へ]");
  press("p1", "[方式]"); check(!txt().length && ctx.PHONES.p1.content.some((id) => (meshes.get(id).set.multilineTextBox || {}).content), "method 2: multilineTextBox"); press("p1", "[方式]");
  press("p1", "[決定]"); check(ctx.phoneTextCfg("p1").on && meshes.get(host()).set.opacity === 0, "labels on"); press("p1", "[戻る] 設定");
  {
    const ph = ctx.PHONES.p1, W = ph.content.concat(ph.chrome).map((id) => meshes.get(id)), T = W.filter((m) => m.set.nameTagInfo); check(T.length > 3 && T.every((m) => m.set.nameTagInfo.minLighting === 1), "words shine in the dark");
    check(W.filter((m) => m.set.interactionPrompt === "OK").length > 3 && !W.some((m) => /クリック|\[/.test(m.set.interactionPrompt || "") && m.set.nameTagInfo), "the hint of the game is short, it covers no words");
    // sharp words: farther and bigger, so it looks the same; somebody near or /phone_sharp off = normal
    const far = () => { const q = ctx.PHONES.p1, f = q.frame; return [q.fit, Math.hypot(f.ox - pos.p1[0], f.oy - (pos.p1[1] + ctx.PHONE_CONFIG.EYE_HEIGHT), f.oz - pos.p1[2]) / ctx.PHONES.p1.fit]; }, font = () => Math.max(...txt().map((s) => parseFloat(s.style.fontSize)));
    for (const p of ["p2", "p3"]) if (pos[p]) pos[p] = [90, 5, 90];
    ctx.playerCommand("p1", "/phone_sharp on"); tick(4000); const a = far(), fa = font(); ctx.playerCommand("p1", "/phone_sharp off"); tick(4000); const b = far(), fb = font();
    check(a[0] === 1.9 && b[0] === 1 && Math.abs(a[1] - b[1]) < 0.03 && fa > fb * 1.8, "sharp: " + a + " / " + b + " letters " + fa + " / " + fb); check(db.p1phone_sharp === "off", "saved"); ctx.playerCommand("p1", "/phone_sharp on");
  }
  let most = 0;
  for (const a of ctx.PPD.p1.apps.concat("home")) {
    ctx.phoneOpenApp("p1", a); tick(300);
    const ph = ctx.PHONES.p1, L = txt();
    most = Math.max(most, ph.chrome.length + ph.content.length);
    check(L.length > 0 && L.length === ph.nLabels - 1 && ph.nLabels <= 27 && !ph.overBudget, "labels in " + a + " (" + L.length + ")");
    check(L.every((s) => s.str && !/undefined|NaN|\[/.test(s.str)), "label texts in " + a + ": " + L.map((s) => s.str).join(" | "));
    if (process.env.SHOW) console.log(a, ph.chrome.length + ph.content.length, L.map((s) => s.str).join(" | "));
  }
  check(txt().some((s) => s.str === "銀行"), "icon names on home"); check(most < 100, "below the 100 meshes a player can see (" + most + ")");
  check(JSON.parse(db.p1phone_text).on === true, "label setting saved");
  ctx.playerCommand("p1", "/phone_text off"); check(ctx.PHONES.p1.app === "home" && txt().length <= 2, "labels off " + txt().map((s) => s.str));
  // small budget: every button is still there, signs are left out
  ctx.playerCommand("p1", "/phone_max 35");
  for (const a of ctx.PPD.p1.apps) { ctx.phoneOpenApp("p1", a); check(phoneMeshes("p1") <= 35 && !ctx.PHONES.p1.overBudget, "35 meshes: " + a + " " + phoneMeshes("p1") + " over " + ctx.PHONES.p1.overBudget); }
  ctx.playerCommand("p1", "/phone_max 90"); ctx.phoneOpenApp("p1", "home");
  // wall 1 block ahead: closer and smaller; wall gone: back again
  const w = () => meshes.get(ctx.PHONES.p1.chrome[0]).o.width; ctx.playerCommand("p1", "/phone_sharp off"); tick(500);
  check(Math.abs(w() - 0.72) < 1e-6, "full size in the open"); pos.p1 = [0, 5, 0.3];
  for (let x = -2; x <= 2; x++) for (let y = 5; y <= 8; y++) WORLD.set(x + "," + y + ",1", "Stone");
  tick(1000); check(Math.abs(w() - 0.36) < 1e-6 && ctx.PMESH[ctx.PHONES.p1.chrome[0]].wz < 1, "wall: near and small");
  for (const k of [...WORLD.keys()]) if (/,1$/.test(k) && WORLD.get(k) === "Stone") WORLD.set(k, "Air");
  tick(2000); check(Math.abs(w() - 0.72) < 1e-6, "wall gone: full size"); pos.p1 = [0, 5, 0];
  check(hudStyled.p1[0].style.fontSize === "21px" && hudStyled.p1.some((s) => s.style.color === "#8fd0ff"), "colored HUD");
  refuseStyled = true; const n = ctx.PHONE_ERRORS.length; ctx.phoneOpenApp("p1", "bank"); tick(400);
  check(/銀行/.test(hud.p1) && ctx.PHONE_ERRORS.length === n + 1, "plain HUD when styled text is refused"); refuseStyled = false;
  ctx.closePhone("p1", true); check(!Object.keys(ctx.PMESH).length, "no mesh left");
}
// ---- distance: per player, saved, the wall and the click still work ----
{
  const bz = (p) => ctx.PMESH[ctx.PHONES[p].chrome[0]].wz; pos.p1 = [0, 5, 0]; facing.p1 = [0, 0, 1]; ctx.playerCommand("p1", "/phone_sharp off"); ctx.openPhone("p1", "settings"); tick(500);
  check(Math.abs(bz("p1") - 0.98) < 0.12, "0.98 blocks away " + bz("p1")); press("p1", "[近さ]"); tick(500);
  check(ctx.PHONES.p1 && Math.abs(bz("p1") - 0.84) < 0.12 && ctx.phoneDist("p1") === 0.84 && /とても近い/.test(hud.p1), "settings button: very near " + bz("p1")); ctx.playerCommand("p1", "/phone_dist 1.7"); tick(500); check(Math.abs(bz("p1") - 1.7) < 0.12, "/phone_dist 1.7 " + bz("p1"));
  check(ctx.phoneDist("p2") === 0.98, "only this player"); ctx.closePhone("p1", true); ctx.onPlayerLeave("p1"); ctx.onPlayerJoin("p1"); tick(100); check(ctx.phoneDist("p1") === 1.7, "distance saved"); ctx.playerCommand("p1", "/phone_dist 9"); check(ctx.phoneDist("p1") === 1.7, "9 is too far"); ctx.playerCommand("p1", "/phone_dist 0.98");
  // a distance chosen in the older version: the same choice, a bit closer, only once
  for (const [old, now] of [[1.7, 1.4], [1.4, 1.15], [1.15, 0.99], [undefined, 0.98]]) { delete db.p1phone_dist2; if (old) db.p1phone_dist = old; else delete db.p1phone_dist; ctx.PPD.p1.dist = undefined; check(ctx.phoneDist("p1") === now, "old distance " + old + " -> " + ctx.phoneDist("p1")); }
  ctx.playerCommand("p1", "/phone_dist 0.98");
}
// ---- the button under the eyes gets a bright edge ----
{
  ctx.openPhone("p1", "bank"); tick(400); const ph = ctx.PHONES.p1, look = (b) => { const m = ctx.PMESH[ph.content.concat(ph.chrome).find((id) => ctx.PMESH[id].btnId === b)]; facing.p1 = [m.wx - pos.p1[0], m.wy - pos.p1[1] - 1.6, m.wz - pos.p1[2]]; tick(250); return m; };
  for (const b of ["dep:100", "send", "__close"]) { const m = look(b), L = ctx.PMESH[ph.lit]; check(L && ph.litBtn === b && Math.abs(L.lx - m.lx) < 0.002 && Math.abs(L.ly - m.ly) < 0.002 && L.lw > m.lw && L.lz + L.ld / 2 < m.lz + m.ld / 2, "bright edge behind " + b + " " + ph.litBtn); }
  const n = meshes.size, was = ph.lit; look("dep:100"); check(meshes.size === n && !meshes.has(was), "only one edge at a time"); facing.p1 = [0, 0.5, 1]; tick(200); ctx.closePhone("p1", true); check(!meshes.size, "the edge goes with the phone " + meshes.size); facing.p1 = [0, 0, 1];
}
// ---- block letters: every word is a mesh of its own kind (Box meshes stay below 98) ----
{
  const drawn = [], real = ctx.drawLetters; ctx.drawLetters = (ph, x, y, h, str, fg, opt) => { const ids = real(ph, x, y, h, str, fg, opt); drawn.push([ph.pid, str, ids.length, h]); return ids; };
  const words = (p) => drawn.filter((q) => q[0] === p && q[2]).map((q) => q[1]), boxes = (p) => { const ph = ctx.PHONES[p]; return ph.chrome.length + ph.content.length - blocks(p).length; };
  const names = (p) => { const n = {}; for (const id of blocks(p)) { const b = meshes.get(id).o.blockName; n[b] = (n[b] || 0) + 1; } return n; };
  const fine = (p, what) => {
    const n = names(p), ph = ctx.PHONES[p]; check(boxes(p) <= 98 && !ph.overBudget, what + ": boxes " + boxes(p)); check(blocks(p).length <= 330 && ph.nBlocks === blocks(p).length, what + ": letters " + blocks(p).length + " / " + ph.nBlocks);
    check(Object.values(n).every((v) => v <= 100), what + ": more than 100 of one kind " + JSON.stringify(n)); check(meshes.size <= 398 && ctx.PMESH_COUNT === meshes.size && !ph.words.length, what + ": all meshes " + meshes.size + " " + ctx.PMESH_COUNT + " waiting " + ph.words.length);
    check(blocks(p).every((id) => { const m = ctx.PMESH[id], g = meshes.get(id).pos; return m.pid === p && Math.abs(g[0] - m.wx) + Math.abs(g[2] - m.wz) < 1e-6 && Math.abs(g[1] - m.wy + (m.mid ? 0 : m.wh / 2)) < 1e-6; }), what + ": letters are where they should be"); check(privacyOk(), what + ": private");
  };
  ctx.playerCommand("p1", "/phone_letters"); tick(300); check(ctx.PHONES.p1.appState.settings.view === "letters", "/phone_letters: check screen"); press("p1", "[これ]"); check(db.p1phone_letters === "b1" && lobbyDb.phone_letters === "b1" && ctx.lettersOn("p1") && !ctx.lettersOn("p2"), "one click: saved for the player and the world, p2 keeps his answer");
  const want = { home: ["BANK", "CASH", "SETTINGS"], cash: ["DIAMOND", "SELL", "AMOUNT"], bank: ["DEPOSIT", "WITHDRAW", "SEND"], casino: ["BUY CHIPS", "PLAY"], store: ["CALC", "FREE", "REMOVE"], settings: ["ENGLISH", "ニホンゴ", "NEAR", "TURN 360", "TIME ZONE"], map: ["HOME"], stock: ["BUY", "SELL"], mail: ["NO MAIL"], camera: ["ZOOM", "PHOTO", "ALBUM"], gallery: ["CAMERA", "NO PHOTOS YET"] };
  const wantJp = { home: ["ギンコウ", "カンキン", "セッテイ"], cash: ["ダイヤモンド", "カンキン", "カズ"], bank: ["アズケル", "ヒキダス", "ソウキン"], casino: ["チップヲ カウ", "アソブ"], store: ["デンタク", "ムリョウ", "ケス"], settings: ["ENGLISH", "ニホンゴ", "チカイ", "ムキ 360", "ジカンタイ ニホン"], map: ["ホーム"], stock: ["カウ", "ウル"], mail: ["メッセージ ナシ"], camera: ["ズーム", "サツエイ", "アルバム"], gallery: ["カメラ", "シャシン ナシ"] };
  // every button says something, in both languages (the photo itself and the finder are pictures)
  const silent = (p) => { const ph = ctx.PHONES[p], B = new Set(), T = new Set(); for (const id of ph.content.concat(ph.chrome)) { const m = ctx.PMESH[id]; if (m.btnId) (m.sign && !m.tile ? T : B).add(m.btnId); } return [...B].filter((b) => !T.has(b) && b !== "photo" && ph.app !== "map" && ph.app !== "games"); };      // the map has real text everywhere (map_test.js)
  const spoken = (what) => { tick(700); const q = silent("p1"); check(!q.length, what + ": buttons without a word: " + q.join(" ") + " letters " + ctx.PHONES.p1.nBlocks + " meshes " + ctx.PMESH_COUNT + " boxes " + ctx.phoneBoxes(ctx.PHONES.p1)); };
  ctx.PPD.p1.mail = []; ctx.PHONES.p1.appState.store = {};
  for (const lang of ["jp", "en"]) for (const a of ["home"].concat(ctx.PPD.p1.apps)) {
    ctx.playerCommand("p1", "/lang " + lang); drawn.length = 0; ctx.phoneOpenApp("p1", a); const before = blocks("p1").length; tick(400); const W = words("p1"); fine("p1", a + " " + lang);
    check(W.length >= (a === "map" || a === "games" ? 0 : 3) && before <= 115, a + " " + lang + ": words " + W.length + ", at once " + before); check(W.every((s) => /^[\x20-\x7e\u30a1-\u30fc]+$/.test(s) && !/undefined|NaN|\[|\]/.test(s)), a + ": texts " + W.join(" | "));
    for (const w of (lang === "jp" ? wantJp : want)[a] || []) check(W.some((s) => s.indexOf(w) >= 0), a + " " + lang + ": " + w + " is there: " + W.join(" | ")); check(drawn.every((q) => !q[2] || q[3] >= 0.024), a + " " + lang + ": readable size " + drawn.filter((q) => q[2] && q[3] < 0.024).map((q) => q[1] + " " + q[3].toFixed(3)));
    spoken(a + " " + lang);
    if (process.env.SHOW) console.log(a, lang, boxes("p1"), blocks("p1").length, W.join(" | "));
  }
  const views = [["home", "__page"], ["settings", "view:frame"], ["settings", "view:wall"], ["settings", "view:zone"], ["settings", "letters"], ["casino", "online"], ["casino", "online", "game:0"], ["casino", "online", "game:1"], ["casino", "online", "game:2"], ["store", "view"], ["blozon", "cat:1"], ["blozon", "cat:4"]];
  for (const lang of ["jp", "en"]) for (const v of views) {
    ctx.playerCommand("p1", "/lang " + lang); ctx.phoneOpenApp("p1", "home"); for (const k in ctx.PHONES.p1.appState) if (k !== "home") delete ctx.PHONES.p1.appState[k]; if (v[0] !== "home") ctx.phoneOpenApp("p1", v[0]);
    for (const b of v.slice(1)) { ctx.PPD.p1.lastClick = 0; ctx.phonePressBtn("p1", b); } spoken(v.join(" ") + " " + lang); fine("p1", v.join(" ") + " " + lang);
  }
  // a letter is part of its button: click and prompt
  ctx.playerCommand("p1", "/lang jp"); ctx.phoneOpenApp("p1", "home"); tick(400); const L = blocks("p1").find((id) => ctx.PMESH[id].btnId === "__app:bank" || /bank/.test(ctx.PMESH[id].btnId || "")); check(L && /銀行/.test(meshes.get(L).set.interactionPrompt), "prompt of the button " + (L && meshes.get(L).set.interactionPrompt));
  if (L) { ctx.PPD.p1.lastClick = 0; ctx.phoneHandleClick("p1", L, true); check(ctx.PHONES.p1.app === "bank" && !meshes.has(L), "click on a letter = click on the button, old letters are gone"); }
  // letters follow the eyes and the body; turning to another side
  tick(400); pos.p1 = [0, 5, 4]; tick(1000); fine("p1", "after walking"); facing.p1 = [1, 0, 0]; tick(2000); fine("p1", "after turning"); check(blocks("p1").length > 60, "letters are back after the turn"); facing.p1 = [0, 0, 1]; pos.p1 = [0, 5, 0]; tick(2000);
  // mode c: the middle of the mesh; neon
  ctx.playerCommand("p1", "/phone_letters c2"); tick(400); check(names("p1")["White Neon"] > 10 && !names("p1")["White Concrete"] || names("p1")["White Neon"] >= 60, "neon letters " + JSON.stringify(names("p1"))); fine("p1", "c2"); check(blocks("p1").every((id) => ctx.PMESH[id].mid), "middle"); ctx.playerCommand("p1", "/phone_letters b1"); tick(400);
  // somebody new: the answer of this world is used; many phones share the 400 meshes, nobody's buttons are missing
  ctx.playerCommand("p2", "/phone_letters b1"); if (ctx.PHONES.p2) ctx.closePhone("p2", true); for (const p of ["p3", "p4", "p5"]) { pos[p] = [20 + 5 * p[1], 5, 0]; facing[p] = [0, 0, 1]; db[p + "phone_lang_ok"] = true; db[p + "sns_rule"] = true; ctx.onPlayerJoin(p); tick(100); ctx.phoneTextCfg(p).seen = true; }
  for (const p of ["p1", "p2", "p3", "p4"]) { ctx.openPhone(p, "home"); tick(500); check(ctx.PHONES[p].app === "home" && blocks(p).length >= [200, 100, 40, 20][p[1] - 1], p + ": home with letters " + blocks(p).length); check(!ctx.PHONES[p].overBudget && boxes(p) >= 40, p + ": all buttons " + boxes(p)); check(meshes.size <= 398, "all phones together " + meshes.size); }
  for (const p of ["p1", "p2", "p3", "p4"]) { const n = ctx.PHONES[p].content.filter((id) => ctx.PMESH[id].btnId && !ctx.PMESH[id].name).length; check(n >= 6, p + ": buttons " + n); }
  ctx.onPlayerLeave("p2"); ctx.onPlayerLeave("p3"); ctx.closePhone("p4", true); ctx.onPlayerLeave("p4"); ctx.onPlayerLeave("p5"); for (const p of ["p3", "p4", "p5"]) delete pos[p]; check([...meshes.keys()].every((id) => ctx.PMESH[id].pid === "p1"), "the others left nothing"); ctx.onPlayerJoin("p2");
  // the game does not make block meshes: boxes only, no words missing from the prompts, one error
  refuseBlocks = true; const n = ctx.PHONE_ERRORS.length; ctx.phoneOpenApp("p1", "bank"); tick(400); check(!blocks("p1").length && !ctx.lettersOn("p1") && ctx.PHONE_ERRORS.length === n + 1 && hasPrompt("p1", "[預ける]") && !ctx.PHONES.p1.overBudget, "refused: boxes only"); refuseBlocks = false; ctx.phoneOpenApp("p1", "home"); tick(300); check(!blocks("p1").length, "not tried again"); ctx.PHONE_ERRORS.length = n;
  ctx.playerCommand("p1", "/phone_letters b1"); tick(400); check(blocks("p1").length > 40, "/phone_letters b1: on again"); ctx.playerCommand("p1", "/phone_letters off"); tick(400); check(!blocks("p1").length && db.p1phone_letters === "off", "off"); ctx.playerCommand("p1", "/phone_letters b1"); tick(300);
  ctx.closePhone("p1", true); check(!meshes.size && !Object.keys(ctx.PMESH).length && ctx.PMESH_COUNT === 0, "closed: no letters left " + meshes.size); ctx.drawLetters = real;
}
check(most1 <= 398, "never more than 400 meshes in the lobby: " + most1);
check(maxMeshes <= 98, "max meshes per phone " + maxMeshes);
console.log("max meshes per phone:", maxMeshes);
const emoji = chat.concat(Object.values(hud)).filter((l) => /\p{Extended_Pictographic}/u.test(l));
check(!emoji.length, "no emoji " + emoji.join("|"));
console.log("--- sample chat ---\n" + chat.filter((l) => l.startsWith("p1")).slice(-6).join("\n"));
if (errors.length) { console.error("FAILED:\n" + errors.slice(0, 15).join("\n")); process.exit(1); }
console.log("[sim_test] OK - all checks passed, 0 runtime errors");
