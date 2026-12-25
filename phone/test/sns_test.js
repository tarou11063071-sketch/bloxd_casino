// phone/test/sns_test.js - SNS: posts, photos, likes, replies, scrolling, saving, meshes.
//   node build.js && node test/sns_test.js        (FILE=... tests another file, for example the min file)
const fs = require("fs"), path = require("path"), vm = require("vm");
const code = fs.readFileSync(process.env.FILE || path.join(__dirname, "..", "dist_world_code.js"), "utf8");
let clock = 1766000000000, nextId = 1, errors = [], chat = [], db = {}, lobby = {}, lobbyMax = 1e9, lobbyRefuse = false, meshes = new Map(), hud = {}, sounds = [], most = 0, created = 0, noDbId = false;
const pos = { p1: [0.5, 5, 0.5] }, facing = {}, names = { p1: "Taro", p2: "Hanako_22", p3: "Ken", p4: "Mio" }, WORLD = new Map(), view = {};
for (let x = -3; x < 6; x++) for (let y = 5; y < 10; y++) WORLD.set(x + "," + y + ",12", x % 2 ? "Red Concrete" : "Maple Log");
const face = (p) => facing[p] || [0, 0, 1];
const api = {
  attemptCreateMeshEntity(kind, o) { if (meshes.size >= 400) return null; const id = nextId++; created++; meshes.set(id, { kind, o, pos: null, set: {}, everyone: true, seenBy: new Set() }); most = Math.max(most, meshes.size); return id; },
  setPosition(id, x, y, z) { if (![x, y, z].every(Number.isFinite)) throw new Error("NaN"); meshes.get(id).pos = [x, y, z]; },
  setEntityRotation() {}, getEntityRotation: () => [0, 0, 0], deleteMeshEntity(id) { if (!meshes.delete(id)) throw new Error("delete missing " + id); },
  setTargetedPlayerSettingForEveryone(id, k, v) { if (k === "canSee") meshes.get(id).everyone = v; },
  setOtherEntitySettings(p, id, o) { for (const k in o) this.setOtherEntitySetting(p, id, k, o[k]); }, setOtherEntitySetting(p, id, k, v) { const m = meshes.get(id); if (!m) return; if (k === "canSee") { if (v) m.seenBy.add(p); } else m.set[k] = v; }, getOtherEntitySetting: () => null,
  getPlayerDbValue: (p, k) => (db[acc(p) + k] === undefined ? null : db[acc(p) + k]), setPlayerDbValue(p, k, v) { db[acc(p) + k] = v; },
  getLobbyDbValue: (k) => (lobby[k] === undefined ? null : lobby[k]),
  setLobbyDbValue(k, v) { if (lobbyRefuse || String(v).length > lobbyMax) throw new Error("lobby value refused"); if (typeof v !== "string" && typeof v !== "number") throw new Error("bad lobby value"); lobby[k] = v; },
  getPlayerDbId(p) { if (noDbId) throw new Error("no id"); return "DB_" + acc(p); },
  sendMessage(p, t) { chat.push(p + ": " + (typeof t === "string" ? t : JSON.stringify(t))); }, broadcastMessage(t) { chat.push("all: " + t); }, getEntityName: (p) => names[acc(p)], getPlayerIds: () => Object.keys(pos), getPosition: (p) => pos[p].slice(),
  getPlayerFacingInfo: (p) => ({ camPos: [pos[p][0], pos[p][1] + 1.6, pos[p][2]], dir: face(p) }), getHeldItem: () => null, setBlock() {}, configureShopCategory() {}, createShopItem() {},
  getItemSlot: () => ({ name: "Smartphone" }), getBlock: (x, y, z) => WORLD.get(x + "," + y + "," + z) || (y >= 5 ? "Air" : "Grass Block"), getMobIds: () => [], getHealth: () => 100, isPlayerCrouching: () => false,
  getClientOption: (p, k) => (k === "playerZoom" ? 0 : null), setCameraZoom() {}, setCameraDirection(p, d) { facing[p] = d.slice(); },
  setClientOption(p, k, v) { if (k === "gameCamera") view[p] = v; if (k === "RightInfoText") hud[p] = v; }, playSound(p, n) { sounds.push(p + ":" + n); }, getEntityType: () => "Player", getPlayerCosmetic: () => null
};
const acc = (p) => p.split("_")[0];                        // p2_b: the same account after joining again
let ctx;
process.on("uncaughtException", (e) => { console.log("STOPPED: " + e.stack.split("\n").slice(0, 4).join("\n") + "\n" + [...new Set(errors)].slice(0, 40).join("\n")); process.exit(1); });
const boot = () => { ctx = { api, Math, Date: { now: () => clock }, console, JSON, PHONE_DEBUG: (e) => errors.push(e.stack || String(e)) }; vm.createContext(ctx); vm.runInContext(code, ctx); ctx.PHONE_CONFIG.SNS_REAL_FEED = false; ctx.PHONE_CONFIG.HUD_TEXT = true; ctx.PHONE_CONFIG.SNS_REAL_AFTER_POST = false; };
const check = (c, l) => { if (!c) errors.push("CHECK FAILED: " + l); };
const tick = (ms) => { for (let t = 0; t < ms; t += 50) { clock += 50; ctx.tick(50); } };
const ph = (p) => ctx.PHONES[p || "p1"], S = (p) => ph(p).appState.sns, D = (p) => ctx.PPD[p || "p1"];
const all = (p) => ph(p).content.concat(ph(p).chrome).map((id) => ctx.PMESH[id]), has = (b, p) => all(p).some((m) => m.btnId === b), prompt = (b, p) => (all(p).find((m) => m.btnId === b && m.prompt) || {}).prompt || "";
const press = (b, p) => { tick(350); check(ph(p || "p1") && has(b, p), "button " + b + " in " + (ph(p) && ph(p).app + " " + JSON.stringify((ph(p).appState.sns || {}).view))); if (ph(p)) { ctx.phonePressBtn(p || "p1", b); healthy(p || "p1", b); } };
const tags = (p) => ph(p).content.filter((id) => ctx.PMESH[id].isLabel && meshes.get(id).set.nameTagInfo).map((id) => { const c = meshes.get(id).set.nameTagInfo.content[0], m = ctx.PMESH[id]; return { s: c.str || "", color: c.style.color, size: parseFloat(c.style.fontSize) * 0.005 / ph(p).S / m.F, x: m.lx / ph(p).S, y: m.ly / ph(p).S }; });
const text = (p) => tags(p).map((t) => t.s), sees = (s, p) => text(p).some((t) => t.indexOf(s) >= 0), says = (r, from) => chat.slice(from || 0).some((c) => r.test(c));
const hudText = (p) => (typeof hud[p || "p1"] === "string" ? hud[p || "p1"] : (hud[p || "p1"] || []).map((s) => s.str).join(""));
const outer = () => [].concat(...Object.values(ctx.OUTS).map((o) => o.chrome));                       // what the others see of a phone in use (03_outside.js)
const inner = () => [...meshes].filter(([id]) => !outer().includes(id)).map((q) => q[1]);              // everything else: only for its owner
// after every click: nothing over the budget, only the owner sees it, every mesh belongs to an open phone, texts stay on the screen
function healthy(p, what) {
  const h = ph(p); if (!h) return;
  const boxes = ctx.phoneBoxes(h); check(boxes <= 99 && !h.overBudget && h.nLabels <= 27, what + ": boxes " + boxes + " over " + h.overBudget + " labels " + h.nLabels);
  check(h.nLabels === h.content.filter((id) => ctx.PMESH[id].isLabel && !ctx.PMESH[id].isIcon).length && h.nBlocks === h.content.filter((id) => ctx.PMESH[id].name).length, what + ": counters");
  let n = 0; for (const k in ctx.PHONES) { const q = ctx.PHONES[k]; n += q.content.length + q.chrome.length + (q.lit ? 1 : 0); }
  const pub = outer(); n += pub.length; for (const id of pub) check(meshes.get(id).everyone === true && meshes.get(id).set.canSee !== true && !meshes.get(id).seenBy.size && !ctx.PMESH[id].prompt, what + ": the outside is for the others, without words");
  check(meshes.size === n && ctx.PMESH_COUNT === n && Object.keys(ctx.PMESH).length === n, what + ": meshes " + meshes.size + " of " + n + " count " + ctx.PMESH_COUNT);
  for (const [id, m] of meshes) if (!pub.includes(id) && (m.everyone !== false || m.seenBy.size !== 1 || !m.seenBy.has(ctx.PMESH[id].pid))) { check(false, what + ": somebody else can see a mesh"); break; }
  if (h.app !== "sns") return;
  for (const t of tags(p)) { const w = ctx.snsEm(t.s) * t.size / 2; check(Math.abs(t.x) + w < 0.325, what + ": text leaves the screen: " + t.s + " " + (Math.abs(t.x) + w).toFixed(3)); check(t.size > 0.0255, what + ": small text " + t.s + " " + t.size); check(ctx.pLum(t.color) > 110, what + ": dark text " + t.s); check(!/undefined|NaN|null/.test(t.s), what + ": " + t.s); }
  const T = tags(p); for (let i = 0; i < T.length; i++) for (let j = 0; j < i; j++) { const a = T[i], b = T[j]; if (Math.abs(a.y - b.y) < (a.size + b.size) * 0.45 && Math.abs(a.x - b.x) < (ctx.snsEm(a.s) * a.size + ctx.snsEm(b.s) * b.size) * 0.47) check(false, what + ": texts overlap: " + a.s + " / " + b.s); }
  const B = new Set(all(p).map((m) => m.btnId).filter((b) => b && !/^__|^photo$/.test(b)));
  if (!ctx.lettersOn(p)) for (const b of B) { const m = all(p).filter((q) => q.btnId === b).sort((x, y) => y.lw * y.h - x.lw * x.h)[0]; check(T.some((t) => Math.abs(t.x - m.lx / h.S) < m.lw / h.S / 2 && Math.abs(t.y - m.ly / h.S) < m.h / h.S / 2), what + ": no word on " + b); }
}
const join = (p, o) => { pos[p] = [0.5 + 4 * Number(p[1]), 5, 0.5]; const a = acc(p); if (db[a + "phone_lang_ok"] === undefined) { db[a + "phone_lang_ok"] = true; db[a + "sns_rule"] = true; db[a + "phone_far"] = "on,0,2"; db[a + "casino_lang"] = (o || {}).lang || "jp"; db[a + "phone_letters"] = (o || {}).letters || "off"; db[a + "phone_text"] = JSON.stringify({ on: !(o || {}).letters, k: 0.005, up: 0.455, v: 2, mode: 1, seen: 2 }); } ctx.onPlayerJoin(p); tick(100); };
const leave = (p) => { ctx.onPlayerLeave(p); delete pos[p]; };
const type = (p, m) => { const n = chat.length, r = ctx.onPlayerChat(p, m); check(r === false, "not sent to the chat: " + m); check(!chat.slice(n).some((c) => c.startsWith("all:") || c.indexOf(m) >= 0 && m.length > 7), "nobody reads it in the chat: " + m); if (ph(p)) healthy(p, "typed"); return r; };

// ---- 1) line break -------------------------------------------------------------------------------
boot();
{
  const W = ctx.snsWrap, long = "今日はみんなで新しいお城を作りました。屋根は赤いコンクリートで、中には「秘密の部屋」もあります。手伝ってくれた人、本当にありがとう!";
  for (const s of [long, "Today we built a new castle together, and it has a secret room. Thanks to everyone who helped!", "あ".repeat(140), "a".repeat(140), "WWWWWWWWWWWWWWWWWWWWWWWWWWWWWW", "日本語とEnglishが まざった文章です。Bloxd.io はたのしい!!", "「「「「「「「「「「「「「「「「「「", "、、、、、、、、、、、、、、、、、、、、", "x", ""]) {
    const L = W(s); check(L.join("").replace(/\s/g, "") === s.replace(/\s/g, ""), "nothing is lost: " + s.slice(0, 20) + " -> " + L.join("|"));
    check(L.every((l) => l && ctx.snsEm(l) <= 16.01 && ctx.snsHalf(l) <= 32), "at most 16 full width letters: " + L.map((l) => ctx.snsEm(l).toFixed(1)).join());
  }
  const L = W(long); check(L.slice(0, -1).every((l) => l.length >= 13 && l.length <= 16), "14 - 16 letters per line: " + L.map((l) => l.length)); check(L.every((l) => !/^[、。」!]/.test(l) && !/[「#]$/.test(l)), "no line starts with 。 or ends with 「: " + L.join("|"));
  const E = W("Today we built a new castle together, and it has a secret room. Thanks to everyone who helped!"); check(E.every((l) => l.length <= 30) && E[0].length >= 22 && E.join(" ") === "Today we built a new castle together, and it has a secret room. Thanks to everyone who helped!", "English between words " + E.join("|"));
  check(ctx.snsClean("a\u{1F600}b\u2764\uFE0Fc\u200Bd\u202Ee\n f\u2B50", 99) === "abcde f" && ctx.snsClean(undefined, 5) === "" && ctx.snsClean("漢字■★♪", 9) === "漢字■♪".replace("♪", ""), "emoji, invisible and control characters go: " + ctx.snsClean("漢字■★♪", 9));
  const F = ctx.snsFit("あ".repeat(100), 2); check(F.length === 2 && /\.\.$/.test(F[1]) && ctx.snsEm(F[1]) <= 15.6, "too long: .. " + F[1]); check(ctx.snsFit("The end. ".repeat(20), 2)[1].endsWith("..") && !/\.\.\./.test(ctx.snsFit("The end. ".repeat(20), 2)[1]), "only two dots");
}

// ---- 2) on every phone from the start -----------------------------------------------------------------
db.p2phone_apps = JSON.stringify(["map", "bank", "casino", "store", "settings"]); db.p2phone_apps_ver = 1;      // a phone of the version before
for (const p of ["p1", "p2", "p3", "p4"]) join(p, { lang: p === "p3" ? "en" : "jp" });
check(["p1", "p2"].every((p) => D(p).apps.includes("sns")) && ctx.APP_REGISTRY.sns.core && ctx.APP_REGISTRY.sns.defaultInstalled, "new and old phones have it");
ctx.openPhone("p1", "home"); tick(300); check(has("__app:sns") && sees("SNS") && ["DM", "換金", "銀行", "カジノ", "カメラ", "アルバム", "ストア", "設定"].every((n) => sees(n)), "icon and all names on the first page " + text().join("|")); healthy("p1", "home");
press("__app:sns"); tick(200); check(ph().app === "sns" && S().view === "feed" && sees("まだ投稿がありません") && sees("0 / 0"), "empty timeline " + text().join("|"));

// ---- 3) a post through the chat --------------------------------------------------------------------------
check(ctx.onPlayerChat("p1", "hello all") === undefined, "normal chat goes on");
let n = chat.length; press("post"); check(S().view === "compose" && has("text") && has("pick") && has("camera"), "two ways to post"); press("text");
check(says(/p1: \[SNS\] チャットに投稿内容を入力してください（キャンセルは cancel）/, n) && sees("入力してください") && sees("キャンセルは cancel") && has("cancel"), "the player is told what to do " + text().join("|"));
type("p1", "CANCEL"); check(ctx.snsStore().posts.length === 0 && S().view === "compose" && ctx.onPlayerChat("p1", "normal") === undefined, "cancel: nothing is posted, the chat works again");
press("text"); type("p1", "   "); check(!ctx.snsStore().posts.length && ctx.PENDING_CHAT.p1, "empty: asked again");
type("p1", "はじめての投稿です!\u{1F600} よろしくお願いします。 #はじめて"); const A = ctx.snsStore().posts[0];
check(A && A.text === "はじめての投稿です! よろしくお願いします。 #はじめて" && A.name === "Taro" && A.by === "DB_p1" && !ctx.PENDING_CHAT.p1 && ctx.onPlayerChat("p1", "x") === undefined, "posted " + JSON.stringify(A));
check(S().view === "feed" && sees("Taro") && sees("はじめての投稿です!") && sees("1 / 1") && sees("いいね 0") && sees("返信 0") && sees("削除") && sees("#はじめて"), "it is on the screen " + text().join("|"));
{ const T = tags(), col = (s) => (T.find((t) => t.s.indexOf(s) >= 0) || {}).color, box = (c) => ph().content.some((id) => ctx.PMESH[id].color === c && ctx.PMESH[id].lw > 0.4 * ph().S);
  check(col("Taro") === ctx.labelInk("#4fc3f7") && col("はじめての") === "#ffffff" && col("1 / 1") === "#dbe5ec" && col("いいね 0") === ctx.labelInk("#ff5252"), "colors of the texts"); check(box("#141820") && box("#1e2530"), "background and card");
  check(tags().filter((t) => /はじめて|よろしく/.test(t.s) && t.color === "#ffffff").every((t) => t.size >= 0.0338), "big letters"); tick(300); check(/はじめての投稿です!/.test(hudText()), "right HUD"); }
// 15 seconds
press("post"); n = chat.length; press("text"); check(!ctx.PENDING_CHAT.p1 && says(/あと 1\d 秒/, n), "15 seconds between posts"); tick(15000); press("text"); check(ctx.PENDING_CHAT.p1, "then it works"); n = chat.length;
ctx.phoneOpenApp("p1", "bank"); check(!ctx.PENDING_CHAT.p1 && says(/入力をやめました/, n) && ctx.onPlayerChat("p1", "x") === undefined, "another app: not waiting any more"); healthy("p1", "bank");
ctx.phoneOpenApp("p1", "sns"); press("post"); press("text"); ctx.playerCommand("p1", "/phone"); check(!ph() && !ctx.PENDING_CHAT.p1 && !meshes.size, "phone put away: not waiting, no mesh left " + meshes.size);

// ---- 4) scrolling, NEW and HOT --------------------------------------------------------------------------------
const more = ["短い文", "海の近くに大きな船を作っています。手伝ってくれる人は、あしたの夜7時に港へ来てください。材料は木材と羊毛がたくさん必要です。よろしくお願いします!", "Good morning", "お昼ごはん"], P = [A];
more.forEach((t, i) => { P.push(ctx.snsPost(["p2", "p3", "p4", "p2"][i], t, null)); tick(16000); }); check(P.every(Boolean) && ctx.snsStore().posts.length === 5, "five posts");
ctx.openPhone("p1", "sns"); healthy("p1", "feed"); check(sees("お昼ごはん") && sees("1 / 5") && !has("del"), "newest first, no DELETE on posts of others");
press("up"); check(sees("1 / 5"), "UP at the top does nothing"); const made = created, bar = () => all().filter((m) => m.color === "#4fc3f7" && Math.abs(m.lx / ph().S - 0.294) < 0.002)[0].ly, b0 = bar(); press("down"); check(sees("2 / 5") && sees("Good morning") && !sees("お昼ごはん") && S().idx === 1 && bar() < b0, "DOWN: next post, the bar goes down"); check(created - made < 45, "only the changed parts are made again " + (created - made));
press("down"); check(sees("3 / 5") && sees("海の近くに"), "third"); press("down"); press("down"); check(sees("5 / 5") && sees("はじめての投稿です!"), "last"); press("down"); check(sees("5 / 5"), "DOWN at the end does nothing"); press("up"); check(sees("4 / 5") && sees("短い文"), "UP");
// ---- likes
join("p1"); ctx.openPhone("p1", "sns"); n = chat.length; const bank0 = D("p2").bank; press("down"); press("down"); press("down"); press("like");
check(P[1].likes.join() === "DB_p1" && sees("いいね 1") && tags().find((t) => /^いいね/.test(t.s)).color === "#ffd740" && says(/p2: \[SNS\] Taro さんがあなたの投稿にいいねしました!/, n) && sounds.some((s) => /^p2:/.test(s)), "LIKE: counted, the author is told");
press("like"); check(!P[1].likes.length && sees("いいね 0"), "again: undone"); n = chat.length; press("like"); check(P[1].likes.length === 1 && !says(/いいねしました/, n), "told only once");
n = chat.length; ctx.snsLike("p3", P[2]); check(!says(/liked/, n), "own like: no message"); ctx.snsLike("p2", P[2]); check(says(/p3: \[SNS\] Hanako_22 liked your post!/, n), "English text of the message");
ctx.snsLike("p3", P[1]); check(D("p2").bank === bank0, "2 likes: nothing yet"); n = chat.length; ctx.snsLike("p4", P[1]); check(D("p2").bank === bank0 + 50 && says(/p2: \[SNS\] いいね 3 件の広告収入: \+50 コイン/, n), "3 likes: 50 Coins into the bank " + D("p2").bank);
ctx.snsLike("p4", P[1]); ctx.snsLike("p4", P[1]); check(D("p2").bank === bank0 + 50, "undo and like again: not paid twice"); tick(700); check(sees("いいね 3"), "the others see it without a click " + text().join("|"));
press("tab:hot"); check(sees("1 / 5") && sees("短い文") && ctx.snsList("hot")[1].id === P[2].id, "HOT: most likes first"); press("down"); check(sees("海の近くに"), "HOT second"); press("tab:new"); check(sees("1 / 5") && sees("お昼ごはん"), "NEW: from the top");
press("down"); tick(16000); ctx.snsPost("p4", "あたらしい", null); tick(700); check(sees("Good morning") && sees("3 / 6"), "a new post does not move the one that is read " + text().join("|")); P.push(ctx.snsStore().posts[0]);
// author not here: paid on the next visit; at most 1000 per day
leave("p2"); for (const w of ["x1", "x2"]) P[1].likes.push(w); ctx.snsLike("p1", P[1]); ctx.snsLike("p1", P[1]); check(ctx.snsStore().pay.owed.DB_p2 === 100, "5 likes while away: owed " + JSON.stringify(ctx.snsStore().pay)); n = chat.length; tick(1500);
join("p2_b"); check(D("p2_b").bank === bank0 + 150 && says(/p2_b: \[SNS\] 留守の間の広告収入: \+100/, n) && !ctx.snsStore().pay.owed.DB_p2 && ctx.snsWho("p2_b") === P[1].by, "paid after coming back, also with another player id " + D("p2_b").bank);
ctx.PHONE_CONFIG.SNS_BONUS_DAY_MAX = 200; for (const w of ["x3", "x4", "x5", "x6", "x7"]) P[1].likes.push(w); ctx.snsLike("p1", P[1]); ctx.snsLike("p1", P[1]); check(P[1].paid === 3 && D("p2_b").bank === bank0 + 200, "limit per day " + D("p2_b").bank); ctx.PHONE_CONFIG.SNS_BONUS_DAY_MAX = 1000;

// ---- 5) replies ------------------------------------------------------------------------------------------------------
ctx.openPhone("p1", "sns"); for (let i = 0; i < 4; i++) press("down"); check(sees("短い文") && sees("5 / 6"), "at the fifth"); press("reply"); check(S().view === "thread" && sees("返信 0 / 0") && sees("まだ返信がありません") && sees("Hanako_22") && sees("短い文"), "thread: the post in short " + text().join("|"));
n = chat.length; press("write"); check(says(/チャットに返信内容を入力してください（キャンセルは cancel）/, n) && sees("Hanako_22") && sees("短い文"), "asks for the reply"); type("p1", "cancel"); check(!P[1].replies.length && S().view === "thread", "cancelled"); press("write"); n = chat.length; type("p1", "わかりました! 手伝います。");
check(P[1].replies.length === 1 && S().view === "thread" && sees("返信 1 / 1") && sees("わかりました! 手伝います。") && has("rdel:1") && tags().find((t) => t.s === "Taro").color === ctx.labelInk("#81c784") && says(/p2_b: \[SNS\] Taro さんがあなたの投稿に返信しました!/, n), "reply is there, the author is told");
check(ph().content.some((id) => ctx.PMESH[id].color === "#263040"), "reply frame"); n = chat.length; press("write"); check(!ctx.PENDING_CHAT.p1 && says(/あと \d 秒/, n), "5 seconds between replies");
n = chat.length; ctx.snsReply("p3", P[1], "Me too! When do we start? I can bring a lot of wood and stone from my mine."); check(says(/p2_b: .*Ken さんがあなたの投稿に返信/, n) && says(/p1: \[SNS\] Ken さんが、あなたの返信の後に返信しました!/, n), "author and the one before are told"); tick(700); check(sees("返信 1 / 2") && sees("Me too!") && !has("rdel:2"), "seen at once, no DELETE there");
for (let i = 0; i < 4; i++) { tick(6000); ctx.snsReply(["p4", "p2_b", "p4", "p2_b"][i], P[1], "返信その" + (i + 3) + "。" + "なが".repeat(i * 9)); } tick(700); check(sees("返信 1 / 6"), "six replies");
press("up"); press("down"); check(sees("返信 2 / 6") && sees("Me too!") && sees("返信その3") && !sees("わかりました"), "DOWN: one reply further " + text().join("|")); for (let i = 0; i < 4; i++) press("down"); check(sees("返信 6 / 6") && sees("返信その6"), "last reply"); press("down"); check(sees("返信 6 / 6"), "end");
press("tl"); check(S().view === "feed" && sees("5 / 6") && sees("短い文") && sees("返信 6"), "BACK: the same place in the timeline");
press("reply"); press("rdel:1"); check(P[1].replies.length === 6 && sees("本当に?"), "asks once"); press("down"); press("up"); check(!sees("本当に?"), "another button takes it back"); press("rdel:1"); press("rdel:1"); check(P[1].replies.length === 5 && !sees("わかりました") && sees("返信 1 / 5"), "own reply deleted"); ctx.APP_REGISTRY.sns.onClick("p1", "rdel:2", ctx.makeUI(ph())); ctx.APP_REGISTRY.sns.onClick("p1", "rdel:2", ctx.makeUI(ph())); check(P[1].replies.length === 5, "not the reply of somebody else");
ctx.openPhone("p2_b", "sns"); S("p2_b").cur = P[1].id; ctx.phoneRenderApp(ph("p2_b")); healthy("p2_b", "author"); press("reply", "p2_b"); check(has("rdel:2", "p2_b"), "the author of the post may delete replies"); press("rdel:2", "p2_b"); press("rdel:2", "p2_b"); check(P[1].replies.every((r) => r.id !== 2), "done");
for (let i = 0; i < 30; i++) { tick(6000); ctx.snsReply(i % 2 ? "p3" : "p4", P[1], "R" + i); } check(P[1].replies.length === 20 && P[1].replies[19].text === "R29", "at most 20 replies, the oldest go"); healthy("p1", "20 replies");

// ---- 6) delete ----------------------------------------------------------------------------------------------------------
press("tl", "p2_b"); check(has("del", "p2_b") && S("p2_b").cur === P[1].id, "DELETE on the own post"); press("tl"); check(!has("del") && S().cur === P[1].id, "not for the others"); ctx.APP_REGISTRY.sns.onClick("p1", "del", ctx.makeUI(ph())); ctx.APP_REGISTRY.sns.onClick("p1", "del", ctx.makeUI(ph())); check(ctx.snsGet(P[1].id), "and it does not work for them");
press("reply"); press("write"); press("del", "p2_b"); check(sees("本当に?", "p2_b"), "asks once"); press("del", "p2_b"); check(!ctx.snsGet(P[1].id) && !sees("短い文", "p2_b") && sees("5 / 5", "p2_b"), "gone, the next one is shown " + text("p2_b").join("|"));
n = chat.length; type("p1", "まだある?"); check(says(/その投稿は削除されました/, n) && S().view === "feed", "reply to a deleted post"); ctx.closePhone("p2_b", true); healthy("p1", "after delete");

// ---- 7) photos ------------------------------------------------------------------------------------------------------------
ctx.phoneOpenApp("p1", "sns"); ctx.openPhone("p1", "sns"); press("post"); n = chat.length; press("pick"); check(S().view === "compose" && says(/写真がまだありません/, n), "no photos yet");
press("camera"); check(!ph() && ctx.CAM_VIEW.p1, "CAMERA opens"); for (const f of [[0.05, 0.05, 1], [0.4, 0.1, 1]]) { facing.p1 = f; tick(500); ctx.onPlayerClick("p1", false, 0, 0, 0, null, null); tick(6000); } ctx.camViewClose("p1"); facing.p1 = [0, 0, 1];
const G = ctx.getPlayerPhotos("p1"); check(G.length === 2, "two photos");
ctx.openPhone("p1", "gallery"); press("menu"); press("sns"); check(ph().app === "sns" && S().view === "photo" && S().photo.id === G[0].id && sees("PHOTO 1 / 2"), "POST TO SNS: straight to the new post with this photo"); check(ph().content.filter((id) => ctx.PMESH[id].ld < 0.0075 * ph().S).length > 20, "it is drawn");
press("older"); check(S().photo.id === G[1].id && sees("PHOTO 2 / 2"), "NEXT photo"); press("newer"); press("cap"); check(ctx.PENDING_CHAT.p1.photo.id === G[0].id, "asks for the text"); type("p1", "きれいに撮れました! ここは海の近くです。");
{ const p = ctx.snsStore().posts[0]; check(p.photo && p.photo.px === G[0].px && p.photo !== G[0] && p.text.startsWith("きれいに") && p.photo.w === 72, "photo post with its own copy, full detail"); check(S().view === "feed" && sees("きれいに撮れました!") && sees("#PHOTO") && has("photo"), "on the screen " + text().join("|")); healthy("p1", "photo post");
  tick(600); check(/\u2588/.test(hudText()) && hud.p1.filter((s) => /\u2588/.test(s.str)).length > 100 && /きれいに撮れました/.test(hudText()), "buildPhotoRichText in the right HUD, with the text"); check(new Set(hud.p1.filter((s) => /\u2588/.test(s.str)).map((s) => s.style.color)).size > 10, "in color");
  const boxes = ctx.phoneBoxes(ph()); check(boxes > 85, "the photo gets the free boxes " + boxes); press("like"); check(p.likes.length === 1 && all().filter((m) => m.btnId === "photo").length > 20 && all().filter((m) => m.btnId === "like").length >= 1, "LIKE: the photo stays, the button too " + all().filter((m) => m.btnId === "like").length);
  ctx.playerCommand("p1", "/photo_text 9"); tick(600); check(!/\u2588/.test(hudText()), "/photo_text 9: not in the HUD"); delete db["p1" + ctx.PHONE_CONFIG.DB_PHOTO_FIT]; D().photoFit = undefined; ctx.phoneRenderApp(ph()); tick(600); check(/\u2588/.test(hudText()), "back");
  ctx.photoDelete("p1", G[0].id); ctx.phoneRenderApp(ph()); check(all().filter((m) => m.btnId === "photo").length > 20, "deleted in the album: the post keeps it");
  press("photo"); tick(1500); check(ctx.CAM_REAL.p1 && view.p1.mode === "fixed", "a click: the real picture in full screen"); ctx.onPlayerClick("p1", false, 0, 0, 0, null, null); tick(1500); check(ph() && ph().app === "sns" && S().cur === p.id, "and back to the same post");
  press("down"); check(!all().some((m) => m.btnId === "photo") && ctx.phoneBoxes(ph()) < 75, "scrolled on: the photo is gone " + ctx.phoneBoxes(ph())); tick(600); check(!/\u2588/.test(hudText()), "in the HUD too"); press("up"); }
tick(16000); press("post"); press("pick"); check(S().view === "photo" && sees("PHOTO 1 / 1"), "chosen from the album"); press("tl"); check(S().view === "compose", "BACK"); press("pick"); press("only"); check(ctx.snsStore().posts[0].text === "" && ctx.snsStore().posts[0].photo && S().view === "feed", "photo without a text"); press("reply"); check(sees("(写真)"), "thread of a photo"); press("tl");
// phone closed: the hook opens it
ctx.closePhone("p1", true); check(ctx.openSnsComposerWithPhoto("p1", G[1]) && ph().app === "sns" && S().photo.id === G[1].id, "hook with a closed phone"); check(!ctx.openSnsComposerWithPhoto("p1", null), "no photo: nothing"); ctx.openPhone("p1", "sns"); check(S().view === "feed", "only once");

// ---- 8) saved for the world -------------------------------------------------------------------------------------------------
tick(1500); { const was = JSON.stringify(ctx.snsStore().posts.map((p) => [p.id, p.text, p.likes, p.replies.length, p.photo && p.photo.px])), pay = JSON.stringify(ctx.snsStore().pay); check(Object.keys(lobby).length > 5 && Object.values(lobby).every((v) => String(v).length < 9000), "one key per post " + Object.values(lobby).map((v) => String(v).length)); ctx.onClose(); check(!meshes.size, "end of the code: no meshes"); boot(); for (const p of Object.keys(pos)) ctx.onPlayerJoin(p); tick(200);
  check(JSON.stringify(ctx.snsStore().posts.map((p) => [p.id, p.text, p.likes, p.replies.length, p.photo && p.photo.px])) === was && JSON.stringify(ctx.snsStore().pay) === pay, "new code: all posts, likes, replies and photos are still there"); ctx.openPhone("p1", "sns"); healthy("p1", "after a restart"); check(has("del") && has("photo"), "own post is known"); }
// photos too long for the game: saved in parts
tick(16000); lobbyMax = 500; { const p = ctx.snsPost("p1", "", G[1]); tick(1500); const s = JSON.parse(ctx.dbGet(null, "phone_sns_photo_" + p.slot)); check(!ctx.DB_QUEUE.length && s.w === 72 && ctx.snsPhotoGood(s) && s.post === p.id, "in parts, full detail " + s.w); } lobbyMax = 1e9;
errors = errors.filter((e) => !/lobby value refused/.test(e)); tick(16000); lobbyRefuse = true; { const e0 = errors.length, p = ctx.snsPost("p1", "保存できない", G[1]); tick(3000); check(p && ctx.snsStore().posts[0] === p && errors.length === e0, "the game does not save: it works until the restart"); } lobbyRefuse = false; ctx.snsStore().dirty[ctx.snsStore().posts[0].slot] = true; tick(1500);
// limit
for (let i = 0; i < 45; i++) { tick(16000); ctx.snsPost("p4", "投稿 " + i, i % 9 ? null : G[1]); } tick(1500);
check(ctx.snsStore().posts.length === 40 && ctx.snsStore().posts[0].text === "投稿 44" && new Set(ctx.snsStore().posts.map((p) => p.slot)).size === 40, "at most 40, the oldest go"); check(Object.keys(lobby).filter((k) => /sns_post_\d+$/.test(k)).length === 40 && ctx.snsStore().posts.every((p) => JSON.parse(ctx.dbGet(null, "phone_sns_post_" + p.slot)).id === p.id && !p.pic === !lobby["phone_sns_photo_" + p.slot]), "their places are used again");
ctx.openPhone("p1", "sns"); check(sees("1 / 40"), "40 posts"); healthy("p1", "40 posts"); for (let i = 0; i < 39; i++) press("down"); check(sees("40 / 40"), "all of them"); check(most <= 398, "never more than 398 meshes " + most);

// ---- 9) every screen in every text mode, both languages, small budget ------------------------------------------------------------------
{
  const st = ctx.snsStore(); st.posts[0].text = "あ".repeat(140); st.posts[1].text = "MMMMWWWW ".repeat(15).trim(); st.posts[2].text = "かきくけこ、".repeat(22); st.posts[2].photo = ctx.snsPhotoCopy(G[1]); st.posts[2].pic = 1; st.posts[3].name = "A_very_long_player_name_123456"; st.posts[3].text = "ok"; for (const p of st.posts.slice(0, 4)) p.by = "DB_p1";
  st.posts[0].replies = [1, 2, 3].map((id) => ({ id, by: "DB_p1", name: "A_very_long_player_name_123456", text: "うえおかき".repeat(15), time: clock }));
  const tour = (tag) => {
    ctx.openPhone("p1", "sns"); healthy("p1", tag + " feed"); for (let i = 0; i < 3; i++) { tick(900); press("down"); tick(900); healthy("p1", tag + " feed " + (i + 2)); } press("del"); press("tab:hot"); press("tab:new"); press("reply"); press("down"); tick(900); healthy("p1", tag + " thread"); press("rdel:2"); press("tl"); tick(900);
    for (const b of ["post", "pick"]) { press(b); tick(900); healthy("p1", tag + " " + b); } tick(16000); press("cap"); tick(900); healthy("p1", tag + " waiting"); press("cancel"); press("tl"); press("text"); press("cancel"); press("tl"); press("reply"); press("write"); healthy("p1", tag + " writing a reply"); type("p1", "cancel"); press("tl");
  };
  for (const lang of ["jp", "en"]) for (const mode of ["label", "off", "b1", "c2"]) { D().lang = lang; ctx.phoneTextCfg("p1").on = mode === "label"; D().letters = mode === "label" ? "b1" : mode; tour(lang + " " + mode); }
  { D().lang = "jp"; ctx.phoneTextCfg("p1").on = false; D().letters = "b1"; ctx.openPhone("p1", "sns"); press("down"); press("down"); tick(1500); const h = ph(), n = h.nTiles; check(n > 40, "photo with fine pieces " + n); press("like"); tick(300); check(h.nTiles === n, "they stay with a like"); press("down"); check(h.nTiles === 0 && !h.tiles.some((q) => q.btnId === "photo"), "and go when scrolling " + h.nTiles); press("up"); press("down"); tick(1500); check(h.nTiles === 0, "also those that were still to come"); }
  D().letters = "off"; ctx.phoneTextCfg("p1").on = true; ctx.playerCommand("p1", "/phone_max 35"); tour("35"); check(ph().chrome.length + ph().content.length - ph().nLabels <= 35, "35 boxes"); ctx.playerCommand("p1", "/phone_max 90");
  // many phones at once
  for (const p of ["p1", "p3", "p4", "p2_b"]) { ctx.openPhone(p, "sns"); tick(300); } for (const p of ["p1", "p3", "p4", "p2_b"]) { healthy(p, "four phones " + p); press("down", p); press("down", p); } check(most <= 398, "four phones: " + most); for (const p of ["p3", "p4", "p2_b"]) ctx.closePhone(p, true);
}

// ---- 10) without the camera app, without player ids ---------------------------------------------------------------------------------------
{
  const e0 = errors.length, keep = {}; for (const k of ["getPlayerPhotos", "buildPhotoRichText", "drawPhoto", "openRealPhoto", "realPhotoWhyNot", "photoOk", "photoSmall"]) { keep[k] = ctx[k]; ctx[k] = undefined; }
  ctx.openPhone("p1", "sns"); press("down"); press("down"); check(sees("(写真)"), "no camera app: an empty frame"); ctx.APP_REGISTRY.sns.onClick("p1", "photo", ctx.makeUI(ph())); press("post"); n = chat.length; press("pick"); check(S().view === "compose" && says(/写真がまだありません/, n), "no camera app: said"); tick(16000); press("text"); type("p1", "カメラなし"); check(ctx.snsStore().posts[0].text === "カメラなし" && errors.length === e0, "no camera app: no error " + errors.slice(e0).join()); Object.assign(ctx, keep);
  D().snsId = undefined; noDbId = true; check(ctx.snsWho("p1") === "p1", "no permanent id: the player id"); noDbId = false; D().snsId = undefined; errors = errors.filter((e) => !/no id/.test(e));
}
press("post"); tick(16000); press("text"); leave("p1"); check(!ctx.PENDING_CHAT.p1 && !meshes.size && ctx.PMESH_COUNT === 0, "left the game: no meshes, not waiting " + meshes.size);
const emoji = chat.concat(Object.values(hud).map((h) => (typeof h === "string" ? h : h.map((s) => s.str).join("")))).filter((l) => /\p{Extended_Pictographic}/u.test(l)); check(!emoji.length, "no emoji " + emoji.join("|"));
if (errors.length) { console.log("FAILED (" + errors.length + "):\n" + [...new Set(errors)].slice(0, 40).join("\n")); process.exit(1); }
console.log("[sns_test] OK - most meshes " + most);
