// phone/test/zone_test.js - time zones: every hour of 2025 - 2032 against the time zones of the computer, and the screen in Settings.
//   node build.js && node test/zone_test.js        (FILE=... tests another file)
const fs = require("fs"), path = require("path"), vm = require("vm");
const code = fs.readFileSync(process.env.FILE || path.join(__dirname, "..", "dist_world_code.js"), "utf8");
let clock = Date.UTC(2026, 6, 1, 3, 30), nextId = 1, errors = [], chat = [], db = {}, lobby = {}, meshes = new Map(), hud = {};
const pos = { p1: [0.5, 5, 0.5], p2: [9.5, 5, 0.5] };
const api = {
  attemptCreateMeshEntity(kind, o) { const id = nextId++; meshes.set(id, { o, set: {} }); return id; }, setPosition() {}, setEntityRotation() {}, getEntityRotation: () => [0, 0, 0], deleteMeshEntity(id) { if (!meshes.delete(id)) throw new Error("delete missing " + id); },
  setTargetedPlayerSettingForEveryone() {}, setOtherEntitySettings(p, id, o) { for (const k in o) this.setOtherEntitySetting(p, id, k, o[k]); }, setOtherEntitySetting(p, id, k, v) { const m = meshes.get(id); if (m) m.set[k] = v; }, getOtherEntitySetting: () => null, getPlayerDbValue: (p, k) => (db[p + k] === undefined ? null : db[p + k]), setPlayerDbValue(p, k, v) { db[p + k] = v; },
  getLobbyDbValue: (k) => (lobby[k] === undefined ? null : lobby[k]), setLobbyDbValue(k, v) { lobby[k] = v; }, getPlayerDbId: (p) => "DB_" + p, sendMessage(p, t) { chat.push(p + ": " + (typeof t === "string" ? t : JSON.stringify(t))); }, broadcastMessage() {}, getEntityName: (p) => p, getPlayerIds: () => Object.keys(pos),
  getPosition: (p) => pos[p].slice(), getPlayerFacingInfo: (p) => ({ camPos: [pos[p][0], 6.6, 0.5], dir: [0, 0, 1] }), getHeldItem: () => null, setBlock() {}, configureShopCategory() {}, createShopItem() {}, getItemSlot: () => ({ name: "Smartphone" }), getBlock: (x, y) => (y >= 5 ? "Air" : "Grass Block"), getMobIds: () => [],
  getHealth: () => 100, isPlayerCrouching: () => false, getClientOption: () => null, setCameraZoom() {}, setCameraDirection() {}, setClientOption(p, k, v) { if (k === "RightInfoText") hud[p] = v; }, playSound() {}, getEntityType: () => "Player", getPlayerCosmetic: () => null
};
let ctx; const boot = () => { ctx = { api, Math, Date: { now: () => clock }, console, JSON, PHONE_DEBUG: (e) => errors.push(e.stack || String(e)) }; vm.createContext(ctx); vm.runInContext(code, ctx); ctx.PHONE_CONFIG.HUD_TEXT = true; ctx.PHONE_CONFIG.SNS_REAL_FEED = false; };
const check = (c, l) => { if (!c) errors.push("CHECK FAILED: " + l); };
const tick = (ms) => { for (let t = 0; t < ms; t += 50) { clock += 50; ctx.tick(50); } };
const all = (p) => ctx.PHONES[p].content.concat(ctx.PHONES[p].chrome).map((id) => ctx.PMESH[id]);
const press = (p, b) => { tick(350); check(all(p).some((m) => m.btnId === b), "button " + b); ctx.phonePressBtn(p, b); };
const text = (p) => ctx.PHONES[p].content.filter((id) => ctx.PMESH[id].isLabel && meshes.get(id).set.nameTagInfo).map((id) => meshes.get(id).set.nameTagInfo.content[0].str || "");
const hudText = (p) => (typeof hud[p] === "string" ? hud[p] : (hud[p] || []).map((s) => s.str).join(""));

// ---- 1) the calculation against the real time zones: every hour, and the minutes around each switch ----------------
boot();
const REAL = { jp: "Asia/Tokyo", uk: "Europe/London", us_e: "America/New_York", us_c: "America/Chicago", us_m: "America/Denver", us_p: "America/Los_Angeles", ca: "America/Toronto", ie: "Europe/Dublin", au: "Australia/Sydney", nz: "Pacific/Auckland" };
check(ctx.TIME_ZONES.map((z) => z.id).sort().join() === Object.keys(REAL).sort().join(), "all zones are checked");
for (const z of ctx.TIME_ZONES) {
  const F = new Intl.DateTimeFormat("en-US", { timeZone: REAL[z.id], hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
  const real = (ms) => { const o = {}; for (const p of F.formatToParts(ms)) o[p.type] = p.value; return o.year + "/" + o.month + "/" + o.day + " " + o.hour + ":" + o.minute; };
  ctx.PD("p1").zone = z.id; let bad = 0, switches = 0, was = null;
  for (let ms = Date.UTC(2025, 0, 1); ms < Date.UTC(2033, 0, 1); ms += 3600000) {
    const off = ctx.zoneMinutes(z, ms) - ms / 60000; if (was !== null && off !== was) switches++;
    if (ms % 14400000 === 0 || off !== was) for (const m of off !== was ? [ms - 60000, ms, ms + 60000] : [ms]) if (ctx.phoneDate(m, "p1") !== real(m) && bad++ < 2) check(false, z.id + " " + new Date(m).toISOString() + ": " + ctx.phoneDate(m, "p1") + " real " + real(m));
    was = off;
  }
  check(switches === (z.summer ? 16 : 0), z.id + ": switches in 8 years " + switches); check(z.name && z.jp && z.city && z.cityJp && z.sign.length === 2, z.id + ": names");
}
ctx.PD("p1").zone = "jp"; check(ctx.phoneDate(Date.UTC(2028, 1, 28, 15, 5), "p1") === "2028/02/29 00:05" && ctx.phoneDate(Date.UTC(2026, 11, 31, 15), "p1") === "2027/01/01 00:00", "leap day and New Year");

// ---- 2) Settings ---------------------------------------------------------------------------------------------------
boot(); for (const p of ["p1", "p2"]) { db[p + "phone_lang_ok"] = true; db[p + "sns_rule"] = true; db[p + "casino_lang"] = "jp"; db[p + "phone_letters"] = "off"; db[p + "phone_far"] = "on,0,2"; db[p + "phone_text"] = JSON.stringify({ on: true, k: 0.005, up: 0.455, v: 2, mode: 1, seen: 2 }); ctx.onPlayerJoin(p); } tick(100);
check(ctx.phoneClock("p1") === "12:30" && ctx.phoneClock() === "12:30", "Japan when nothing is chosen " + ctx.phoneClock("p1")); const post = ctx.snsPost("p2", "時刻のテスト", null);
ctx.openPhone("p1", "settings"); tick(300); check(text("p1").includes("時間帯") && text("p1").some((s) => /^日本 +>$/.test(s)) && /時間帯: 日本 \(東京\)/.test(hudText("p1")), "row in Settings " + text("p1").join("|")); press("p1", "view:zone"); tick(300);
for (const z of ctx.TIME_ZONES) check(text("p1").includes(z.jp) && all("p1").some((m) => m.btnId === "zone:" + z.id && m.prompt.indexOf(z.cityJp) > 0), "button with its name: " + z.jp + " in " + text("p1").join("|"));
check(/12:30  日本 \(東京\)/.test(hudText("p1")) && /23:30  アメリカ東部 \(ニューヨーク\)/.test(hudText("p1")) && /04:30  イギリス/.test(hudText("p1")) && /13:30  オーストラリア/.test(hudText("p1")), "right HUD: the time everywhere\n" + hudText("p1"));
clock += 60000; tick(1200); check(/12:31  日本/.test(hudText("p1")), "goes on"); chat.length = 0; press("p1", "zone:us_p");
check(db.p1phone_zone === "us_p" && ctx.phoneClock("p1") === "20:31" && ctx.phoneClock("p2") === "12:31" && chat.some((c) => /時間帯: アメリカ西部 \(ロサンゼルス\)   20:31/.test(c)), "Los Angeles for p1 only " + chat.join("|")); tick(300); check(/\[ 20:31 \]/.test(hudText("p1")), "clock of the right HUD");
check(ctx.PHONES.p1.appState.settings.view === "zone" && ctx.PHONES.p1.content.filter((id) => ctx.PMESH[id].color === ctx.pFace("#ffffff") || ctx.PMESH[id].color === "#ffffff").length === 1, "the chosen one has a frame"); press("p1", "view:"); check(text("p1").some((s) => /^アメリカ西部 +>$/.test(s)), "shown in Settings");
ctx.phoneOpenApp("p1", "home"); check(ctx.PHONES.p1.clockText === "20:31", "home clock"); clock += 60000; tick(1200); check(ctx.PHONES.p1.clockText === "20:32", "it goes on"); ctx.phoneOpenApp("p1", "sns"); check(text("p1").some((s) => /^06\/30 20:30/.test(s)), "post in the time of the reader " + text("p1").join("|"));
ctx.openPhone("p2", "sns"); check(text("p2").some((s) => /^07\/01 12:30/.test(s)), "and of the other one " + text("p2").join("|")); const P = { time: post.time, mode: "1x", zoom: 1, filter: "NORMAL", subjects: [], pos: [0, 0, 0] }; check(/^2026\/06\/30 20:30/.test(ctx.photoExif("p1", P)[0]) && /^2026\/07\/01 12:30/.test(ctx.photoExif("p2", P)[0]), "photos too");
ctx.onClose(); boot(); ctx.onPlayerJoin("p1"); check(ctx.phoneZone("p1").id === "us_p", "saved"); db.p1phone_zone = "mars"; boot(); ctx.onPlayerJoin("p1"); check(ctx.phoneZone("p1").id === "jp", "unknown value: Japan");
// first start in English: told where to change it. English screen
delete db.p2phone_lang_ok; boot(); ctx.onPlayerJoin("p2"); chat.length = 0; ctx.openPhone("p2", "home"); press("p2", "lang:en"); check(chat.some((c) => /Settings > TIME ZONE/.test(c)), "English: hint " + chat.join("|")); ctx.phoneOpenApp("p2", "home"); ctx.PHONES.p2.appState.settings = {}; ctx.phoneOpenApp("p2", "settings"); press("p2", "view:zone"); check(["US East", "New Zealand", "UK"].every((s) => text("p2").includes(s)), "English names " + text("p2").join("|"));
for (const p of ["p1", "p2"]) ctx.closePhone(p, true); check(!meshes.size || [...meshes.keys()].every((id) => id < 0) || Object.keys(ctx.PMESH).length === 0, "no meshes left");
if (errors.length) { console.log("FAILED (" + errors.length + "):\n" + [...new Set(errors)].slice(0, 30).join("\n")); process.exit(1); }
console.log("[zone_test] OK");
