// phone/test/shop_test.js - the town (07_town.js), land, vending machines (08_vending.js, 09_shop_app.js), and 15 phones at once (02_phone_zlite.js)
//   node build.js && PART=town|vend|gold|crowd node test/shop_test.js        (no PART: all, one after the other)
const fs = require("fs"), path = require("path"), vm = require("vm");
const code = fs.readFileSync(process.env.FILE || path.join(__dirname, "..", "dist_world_code.js"), "utf8");
const errors = []; let ctx, clock = 1766000000000, nextId = 1, W, inv, pos, dir, db = {}, lobby = {}, meshes, set, chat, sounds, hand, most, full = {}, ground, refuse;
const EMOJI = /[\u{1F000}-\u{1FAFF}\u2600-\u27BF]/u;
const check = (c, l) => { if (!c) errors.push("CHECK FAILED: " + l); };
const key = (x, y, z) => x + "," + y + "," + z, blk = (x, y, z) => { const k = key(x, y, z); return W.has(k) ? W.get(k) : ground(x, y, z); };
const count = (p, n) => (inv[p] || []).reduce((s, q) => s + (q && q.name === n ? q.amount : 0), 0);
const note = (t) => { if (EMOJI.test(t)) errors.push("EMOJI: " + t); };
const api = {
  attemptCreateMeshEntity(t, o) { if (meshes.size >= 400) return null; if (t === "BloxdBlock" && refuse.test(o.blockName)) throw new Error("no block " + o.blockName); const id = nextId++; meshes.set(id, { t, o, pos: null }); most = Math.max(most, meshes.size); return id; },
  deleteMeshEntity(id) { if (!meshes.delete(Number(id))) throw new Error("delete missing " + id); },
  setPosition(id, x, y, z) { if (![x, y, z].every(Number.isFinite)) throw new Error("NaN"); if (meshes.has(id)) meshes.get(id).pos = [x, y, z]; else pos[id] = [x, y, z]; },
  setEntityRotation() {}, setTargetedPlayerSettingForEveryone(id, k, v) { if (!meshes.has(id)) throw new Error("no mesh " + id); (meshes.get(id).all = meshes.get(id).all || {})[k] = v; note(JSON.stringify(v) || ""); },
  setOtherEntitySetting(p, id, k, v) { set[p + ">" + id + "." + k] = v; note(JSON.stringify(v) || ""); }, setOtherEntitySettings(p, id, o) { for (const k in o) this.setOtherEntitySetting(p, id, k, o[k]); },
  getPlayerDbValue: (p, k) => (db[p + k] === undefined ? null : db[p + k]), setPlayerDbValue(p, k, v) { db[p + k] = v; }, getPlayerDbId: (p) => "DB_" + p,
  getLobbyDbValue: (k) => (lobby[k] === undefined ? null : lobby[k]), setLobbyDbValue(k, v) { if (String(v).length > 1000) throw new Error("too long " + k); lobby[k] = v; },
  sendMessage(p, t) { t = typeof t === "string" ? t : JSON.stringify(t); note(t); chat.push(p + ": " + t); }, broadcastMessage() {}, getEntityName: (p) => "N" + p, getPlayerIds: () => Object.keys(pos), getMobIds: () => [], getPosition: (id) => (meshes.has(id) ? meshes.get(id).pos : pos[id]),
  getPlayerFacingInfo: (p) => ({ camPos: [pos[p][0], pos[p][1] + 1.6, pos[p][2]], dir: dir[p] || [0, 0, 1] }), configureShopCategory() {}, createShopItem() {}, setClientOption() {}, getClientOption: () => null, isMobile: () => false, isPlayerCrouching: () => false,
  playSound(p, n, v, r) { if (!(r >= 0.5 && r <= 4) && r !== undefined) throw new Error("rate " + r); sounds.push(p + ":" + n); }, getEntityType: () => "Player", getHealth: () => 100,
  getBlock: (x, y, z) => blk(x, y, z), setBlock(x, y, z, b) { W.set(key(x, y, z), b); }, isBlockInLoadedChunk: (x, y, z) => Object.values(pos).some((p) => Math.abs(p[0] - x) < 110 && Math.abs(p[2] - z) < 110),
  setBlockRect(a, b, n) { for (let i = 0; i < 3; i++) if (a[i] > b[i] || !Number.isInteger(a[i]) || !Number.isInteger(b[i])) throw new Error("bad rect " + a + " " + b); for (let x = a[0]; x <= b[0]; x++) for (let y = a[1]; y <= b[1]; y++) for (let z = a[2]; z <= b[2]; z++) W.set(key(x, y, z), n); },
  getSelectedInventorySlotI: (p) => hand[p] || 0, getItemSlot: (p, i) => (inv[p] || [])[i] || null, getHeldItem: (p) => { const q = (inv[p] || [])[hand[p] || 0]; return q ? { name: q.name, amount: q.amount } : null; },
  getInventoryItemAmount: (p, n) => count(p, n), inventoryIsFull: (p) => !!full[p],
  giveItem(p, n, a) { if (full[p]) return 0; inv[p] = inv[p] || []; const q = inv[p].find((e) => e && e.name === n && !e.attributes); if (q) q.amount += a; else inv[p].push({ name: n, amount: a }); return a; },
  removeItemName(p, n, a) { for (const q of inv[p] || []) if (q && q.name === n && a > 0) { const t = Math.min(a, q.amount); q.amount -= t; a -= t; } inv[p] = (inv[p] || []).map((q) => (q && q.amount <= 0 ? null : q)); }
};
const boot = () => { ctx = { api, Math, Date: { now: () => clock }, console, JSON, PHONE_DEBUG: (e) => errors.push(e.stack || String(e)) }; vm.createContext(ctx); vm.runInContext(code, ctx); };
const fresh = () => { W = new Map(); inv = {}; pos = {}; dir = {}; db = {}; lobby = {}; meshes = new Map(); set = {}; chat = []; sounds = []; hand = {}; most = 0; full = {}; refuse = /^$/; ground = (x, y, z) => (y < 60 ? "Stone" : y < 64 ? "Dirt" : y === 64 ? "Grass Block" : "Air"); boot(); };
const tick = (ms) => { for (let t = 0; t < ms; t += 50) { clock += 50; ctx.tick(50); } };
const join = (p, at) => { pos[p] = at; db[p + "phone_lang_ok"] = true; db[p + "phone_letters"] = "off"; db[p + "phone_far"] = "on,0,2"; ctx.onPlayerJoin(p); tick(50); ctx.phoneTextCfg(p).on = true; ctx.PPD[p].coins = 50000; };
const said = (p, r) => chat.some((q) => q.startsWith(p + ": ") && r.test(q)), press = (p, b) => { tick(450); ctx.phonePressBtn(p, b); };
const town = (ms) => { for (let t = 0; t < (ms || 60000) && !(ctx.TW && ctx.TW.n < 0 && ctx.TW.e); t += 500) tick(500); };
const look = (p, t) => { const e = [pos[p][0], pos[p][1] + 1.6, pos[p][2]], d = [t[0] - e[0], t[1] - e[1], t[2] - e[2]], l = Math.hypot(...d); dir[p] = d.map((v) => v / l); };
const right = (p, x, y, z, id) => { tick(450); return ctx.onPlayerAttemptAltAction(p, x, y, z, "Glass", id === undefined ? null : id); };
const vmMeshes = () => Object.keys(ctx.VM_IDS).length;

const PARTS = {
  town() {
    fresh(); const base = ground; ground = (x, y, z) => { const h = 64 + Math.round(3 * Math.sin(x / 9) + 2 * Math.cos(z / 7)); return y < h ? "Dirt" : y === h ? "Grass Block" : x % 17 === 0 && z % 13 === 0 && y <= h + 5 ? (y < h + 4 ? "Maple Log" : "Maple Leaves") : "Air"; };
    join("p1", [0.5, 70, 0.5]); town(); const T = ctx.TW; check(T && T.n < 0, "the town is built by itself"); if (!T || T.n >= 0) return;
    check(T.x === 0 && T.z === -13 && Math.abs(T.y - 64) <= 3, "around the lobby, at the height of the ground " + JSON.stringify(T));
    for (let x = -36; x <= 36; x += 4) check(blk(x, T.y, T.z) !== "Air" && blk(x, T.y + 1, T.z) === "Air" && blk(x, T.y + 2, T.z) === "Air", "the street is free at " + x);
    let holes = 0, tall = 0; for (let x = -36; x <= 36; x++) for (let z = -14; z <= 40; z++) { if (/^Air$/.test(blk(x, T.y, T.z + z)) || blk(x, T.y - 1, T.z + z) === "Air") holes++; if (/Log|Leaves|Grass/.test(blk(x, T.y + 9, T.z + z))) tall++; } check(!holes && !tall, "flat ground: " + holes + " holes, " + tall + " trees left");
    check(ctx.TW_PLOTS.length === 20, "20 plots " + ctx.TW_PLOTS.length); for (const p of ctx.TW_PLOTS) { const q = ctx.twPost(p); check(blk(...q) === "Yellow Concrete" && blk(q[0], T.y, q[2]) === "White Concrete", "post of plot " + p.n); }
    for (const [k, r] of [[0, 0], [6, 0], [0, 3], [6, 3]]) {      // [3, 0] and [3, 3] are the Trade House and the Town Hall now (econ_test.js)
      const R = ctx.TW_ROWS[r], x = -34 + k * 10 + 4, z = T.z + R[0] + (R[1] > 0 ? 7 : 1); check(blk(x, T.y + 1, z) === "Air" && blk(x, T.y + 2, z) === "Air" && blk(x + 1, T.y + 1, z) !== "Air" && blk(x, T.y + 1, z + R[1]) === "Air", "way into house " + k + "/" + r); }
    check(ctx.MAP_SPOTS.some((s) => s.id === "town"), "on the map"); const n = W.size; tick(5000); check(W.size === n, "built once");
    // nobody changes the town, the owner builds on the own plot
    const p = ctx.TW_PLOTS[0], x = T.x + p.x + 4, z = T.z + p.z + 4, no = (q, a, b, c) => ctx.onPlayerAttemptChangeBlock(q, a, b, c, "Air", "Stone") === "preventChange" && ctx.onPlayerAttemptBreakBlock(q, a, b, c) === "preventChange";
    join("p2", [x + 0.5, T.y + 1, z + 0.5]); check(no("p1", 0, T.y, T.z) && no("p2", x, T.y + 1, z), "protected"); check(!no("p1", 0, T.y, T.z + 60), "free outside");
    // land: post -> page of the shop app -> buy
    const q = ctx.twPost(p); look("p2", [q[0] + 0.5, q[1] + 0.5, q[2] + 0.5]); right("p2", ...q); const ph = () => ctx.PHONES.p2; check(ph() && ph().app === "shop" && ph().appState.shop.view === "land" && ph().appState.shop.plot === 1, "the post opens the page of the land");
    press("p2", "buy:1"); check(ctx.TW_OWN[1] && ctx.PPD.p2.coins === 47000, "bought for Coins " + ctx.PPD.p2.coins); check(blk(...q) === "Air" && blk(T.x + p.x, T.y, T.z + p.z) === "Lime Concrete", "green edge, no post"); check(!no("p2", x, T.y + 1, z) && no("p1", x, T.y + 1, z), "only the owner builds there");
    ctx.PPD.p1.coins = 10; check(!ctx.twBuy("p1", ctx.TW_PLOTS[1]) && ctx.PPD.p1.coins === 10 && said("p1", /コインが足りません|Not enough/), "no Coins, no land"); check(!ctx.twBuy("p1", p), "sold is sold");
    check(ctx.twBuy("p2", ctx.TW_PLOTS[1]) && !ctx.twBuy("p2", ctx.TW_PLOTS[2]), "2 plots at most");
    press("p2", "sell:1"); check(ctx.TW_OWN[1], "asks first"); press("p2", "sell:1"); check(!ctx.TW_OWN[1] && blk(...q) === "Yellow Concrete", "sold back");
    // the code starts again: everything is still there
    tick(1000); ctx.onClose(); boot(); ctx.onPlayerJoin("p2"); tick(500); check(ctx.TW.n === -1 && ctx.twMine("p2", ctx.TW_PLOTS[1]) && W.size === n, "after a restart");
    // built areas, water and steep ground are left alone; it goes on after a restart in the middle
    fresh(); const g = ground; ground = (x, y, z) => (x === 0 && z === -1 && y === 65 ? "Oak Planks" : g(x, y, z)); join("p1", [0.5, 65, 0.5]); town(); check(ctx.TW && ctx.TW.n < 0 && !(ctx.TW.x === 0 && ctx.TW.z === -13), "not over a building " + JSON.stringify(ctx.TW)); check(blk(0, 65, -1) === "Oak Planks", "the building stands");
    fresh(); ground = (x, y, z) => (y < 60 ? "Stone" : y < 65 ? "Water" : "Air"); join("p1", [0.5, 65, 0.5]); town(30000); check(!ctx.TW && !W.size, "not on the sea");
    fresh(); ground = (x, y, z) => (y <= 64 + Math.floor(x / 2) ? "Stone" : "Air"); join("p1", [0.5, 65, 0.5]); town(30000); check(!ctx.TW && !W.size, "not on a steep slope");
    fresh(); join("p1", [0.5, 65, 0.5]); for (let i = 0; i < 400 && !(ctx.TW && ctx.TW.n > 40); i++) tick(50); check(ctx.TW && ctx.TW.n > 0, "in the middle"); ctx.onClose(); boot(); ctx.onPlayerJoin("p1"); town(); check(ctx.TW.n === -1, "goes on after a restart");
  },
  vend(gold) {
    fresh(); refuse = /Sword|Diamond$/; ctx.ECO_GOALS.length = 0; if (gold) ctx.VM.currencyMode = "gold"; join("own", [0.5, 65, 0.5]); town(); const T = ctx.TW, P = ctx.TW_PLOTS[4], at = (p, dx, dz) => { pos[p] = [T.x + P.x + dx, T.y + 1, T.z + P.z + dz]; };
    const say = (p, t) => { tick(450); return ctx.onPlayerChat(p, t); }; at("own", 4.5, 2.5); dir.own = [0, 0, 1];
    check(say("own", "!vending") === false && !ctx.VMS.length && said("own", /BLOZON/), "first a machine has to be bought");
    ctx.PPD.own.apps.push("blozon"); ctx.openPhone("own", "blozon"); const cat = ctx.BLOZON_CATS.findIndex((c) => c.items.some((i) => i[5] === "v")), pc = ctx.BLOZON_CATS.find((c) => c.id === "PC SHOP"); check(cat > 0 && pc.items.length === 2, "computers and machines are in BLOZON");
    press("own", "cat:" + cat); press("own", "see:0"); const c0 = ctx.PPD.own.coins; press("own", "buy"); check(ctx.vmHas("own") === 1 && ctx.PPD.own.coins === c0 - 4000, "bought in BLOZON " + ctx.PPD.own.coins); check(ctx.PPD.own.apps.includes("shop"), "the app comes with it"); ctx.closePhone("own");
    say("own", "!vending"); check(!ctx.VMS.length && said("own", /自分の土地|own land/), "not without land"); ctx.twBuy("own", P);
    W.set(key(T.x + P.x + 4, T.y + 2, T.z + P.z + 4), "Stone"); say("own", "!vending"); check(!ctx.VMS.length && blk(T.x + P.x + 4, T.y + 2, T.z + P.z + 4) === "Stone", "does not break blocks"); W.set(key(T.x + P.x + 4, T.y + 2, T.z + P.z + 4), "Air");
    say("own", "!vending"); const m = ctx.VMS[0]; check(m, "it stands"); if (!m) return; const cells = ctx.vmCells(m), names = cells.map((c) => blk(c[0], c[1], c[2])); check(names.filter((n) => n === "Glass").length === 4 && names.filter((n) => n === "Red Concrete").length === 6 && names.filter((n) => n === "Black Concrete").length === 2, "body 2 x 3 x 2: " + names);
    check(ctx.vmAxes(m).F.join() === "0,-1" && m.z === T.z + P.z + 4, "it looks at the owner"); check(cells.every((c) => ctx.onPlayerAttemptChangeBlock("own", c[0], c[1], c[2], "Glass", "Air") === "preventChange"), "the body can not be broken"); say("own", "!vending"); check(ctx.VMS.length === 1, "as many as were bought");
    tick(600); check(vmMeshes() === 7, "empty: 6 buttons and MANAGE " + vmMeshes());
    // MANAGE, fill, price
    const mg = Object.keys(ctx.VM_IDS).find((i) => ctx.VM_IDS[i][1] === -1), ph = () => ctx.PHONES.own; check(/管理 \/ MANAGE/.test(meshes.get(Number(mg)).all.interactionPrompt), "prompt of MANAGE"); check(right("own", undefined, undefined, undefined, Number(mg)) === "preventAction" && ph() && ph().app === "shop" && ph().appState.shop.view === "m", "MANAGE opens the page");
    inv.own = [{ name: "Diamond Sword", amount: 1 }, { name: "Dirt", amount: 30 }, { name: "Diamond Sword", amount: 1, attributes: { customDisplayName: "King" } }];
    press("own", "slot:0"); press("own", "add:1"); check(!m.s[0] && said("own", /営業許可証|license/) && count("own", "Diamond Sword") === 2, "a diamond sword needs a business license"); ctx.ecoL("own").v = 1; press("own", "add:1"); check(m.s[0] && m.s[0][0] === "Diamond Sword" && m.s[0][1] === 1, "filled from the hand " + JSON.stringify(m.s)); check(count("own", "Diamond Sword") === 1, "it left the inventory");
    hand.own = 2; press("own", "add:1"); check(m.s[0][1] === 1 && said("own", /特別な|enchantment/), "nothing special"); hand.own = 1; press("own", "add:0"); check(m.s[0][0] === "Diamond Sword", "no mixing"); press("own", "price:50"); check(m.s[0][2] === 50, "price");
    press("own", "go:m"); press("own", "slot:4"); press("own", "add:5"); press("own", "add:0"); check(m.s[4][1] === 30 && !count("own", "Dirt"), "5 and all: " + m.s[4]); press("own", "type"); check(ctx.onPlayerChat("own", "777 coins") === false && m.s[4][2] === 777, "price from the chat"); press("own", "type"); ctx.onPlayerChat("own", "-"); check(m.s[4][2] === 777, "not a number");
    for (const id of ph().content) { const g = ctx.PMESH[id]; check(!g.btnId || g.lw > 0, "x"); } tick(600); check(vmMeshes() === 9, "goods too " + vmMeshes()); const btn = (i) => Object.keys(ctx.VM_IDS).map(Number).find((k) => ctx.VM_IDS[k][1] === i && /購入|SOLD|未設定/.test((meshes.get(k).all || {}).interactionPrompt || "")), text = (i) => meshes.get(btn(i)).all.interactionPrompt;
    check(text(0) === "[購入] Diamond Sword - 50 Coins (残: 1)", text(0)); check(/未設定/.test(text(1)), text(1)); check([...meshes.values()].some((e) => e.t === "BloxdBlock" && e.o.blockName === "Dirt"), "a block is shown as a block"); ctx.closePhone("own");
    // goods stand behind the glass, buttons in front of it, all inside the machine
    for (const k in ctx.VM_IDS) { const e = meshes.get(Number(k)), z = e.pos[2] - m.z, x = e.pos[0] - m.x; check(x > 0 && x < 2 && e.pos[1] > m.y && e.pos[1] < m.y + 3, "inside " + x + " " + (e.pos[1] - m.y)); check(e.all.interactable ? z < 0 && z > -0.1 : z > 0.2 && z < 0.8, "depth " + z); }
    // a customer
    at("own", -30, 2); join("cus", [0, 65, 0]); at("cus", 5, 1.5); inv.cus = gold ? [{ name: "Gold Coin", amount: 100 }] : []; const money = () => (gold ? count("cus", "Gold Coin") : ctx.PPD.cus.coins); if (!gold) ctx.PPD.cus.coins = 100; tick(600); chat.length = sounds.length = 0;
    const n0 = meshes.size; check(right("cus", undefined, undefined, undefined, btn(0)) === "preventAction", "click"); check(money() === 50 && m.s[0][1] === 0 && m.e === 50 && !count("cus", "Diamond Sword"), "paid, still falling"); check(said("own", /Ncus が Diamond Sword を 50 Coins で購入しました|bought/), "the owner hears of it"); check(sounds.includes("cus:uiClick"), "sound of the coin");
    const f = ctx.VM_FALL[0]; check(f && f.id !== null, "something falls"); const y0 = meshes.get(f.id).pos[1]; tick(250); const y1 = meshes.get(f.id).pos[1]; tick(200); check(y1 < y0 && meshes.get(f.id).pos[1] < y1, "down"); tick(250); check(!ctx.VM_FALL.length && !meshes.has(f.id) && count("cus", "Diamond Sword") === 1 && sounds.includes("cus:wood1"), "it is there after 0.6 s"); check(/SOLD OUT/.test(text(0)), "sold out " + text(0));
    right("cus", undefined, undefined, undefined, btn(0)); check(money() === 50 && said("cus", /SOLD OUT/), "sold out"); right("cus", undefined, undefined, undefined, btn(4)); check(money() === 50 && m.s[4][1] === 30 && said("cus", /コインが足りません|Not enough/), "too expensive"); right("cus", undefined, undefined, undefined, btn(1)); check(said("cus", /商品がありません|Nothing/), "nothing there"); right("cus", undefined, undefined, undefined, Object.keys(ctx.VM_IDS).map(Number).find((k) => ctx.VM_IDS[k][1] === -1)); check(!ctx.PHONES.cus && said("cus", /さんの自販機|belongs/), "only the owner");
    // without the mesh: by the place that is looked at
    ctx.vmPrice("own", m, 4, 5); const b = ctx.vmPoint(m, ctx.VM_U[1], ctx.VM_V[1] - 0.36, 0); look("cus", b); right("cus", m.x + 1, m.y + 1, m.z); tick(700); check(money() === 45 && count("cus", "Dirt") === 1, "a click on the glass counts too " + money());
    // no room, leaving in the middle: nothing is lost
    full.cus = true; right("cus", undefined, undefined, undefined, btn(4)); tick(700); check(gold ? money() === 40 && m.s[4][1] === 29 && m.e === 55 : money() === 45 && m.s[4][1] === 29, "full: Coins stay " + money()); if (gold) { full.cus = false; tick(6000); check(money() === 45, "Gold Coins come when there is room " + money()); } if (!gold) { inv.cus.push({ name: "Dirt", amount: 1 }); right("cus", undefined, undefined, undefined, btn(4)); tick(700); check(money() === 45 && m.s[4][1] === 29 && m.e === 55, "did not arrive: Coins back " + money() + " " + m.e); } full.cus = false;
    if (!gold) { right("cus", undefined, undefined, undefined, btn(4)); check(m.s[4][1] === 28, "bought"); ctx.onPlayerLeave("cus"); delete pos.cus; check(m.s[4][1] === 29 && m.e === 55 && db["cus" + ctx.PHONE_CONFIG.DB_COINS] === 45, "left while it fell: undone " + db["cus" + ctx.PHONE_CONFIG.DB_COINS]); join("cus", [T.x + P.x + 5, T.y + 1, T.z + P.z + 1.5]); }
    // owner away, restart, sales, color, removal
    tick(600); const e0 = m.e; ctx.onPlayerLeave("own"); delete pos.own; if (!gold) ctx.PPD.cus.coins = 45; tick(200); right("cus", undefined, undefined, undefined, btn(4)); tick(1200); check(m.e === e0 + 5, "sells while the owner is away"); const old = meshes.size; ctx.onClose(); boot(); ctx.ECO_GOALS.length = 0; if (gold) ctx.VM.currencyMode = "gold"; ctx.onPlayerJoin("cus"); tick(800); const M = ctx.VMS[0]; check(M && M.e === e0 + 5 && M.s[4][1] === 28 && M.n === "Nown", "saved " + JSON.stringify(M && M.s)); check(vmMeshes() === 9 && meshes.size <= old + 2, "old meshes are gone " + meshes.size + " / " + old);
    pos.own = [T.x + P.x + 4.5, T.y + 1, T.z + P.z + 2.5]; ctx.onPlayerJoin("own"); tick(200); ctx.PPD.own.coins = 0; inv.own = []; ctx.shopOpen("own", { view: "m", m: M.id }); press("own", "cash"); check((gold ? count("own", "Gold Coin") : ctx.PPD.own.coins + Math.floor((e0 + 5) * 0.05)) === e0 + 5 && M.e === 0, "sales, 5% fee " + ctx.PPD.own.coins); press("own", "color"); check(blk(M.x, M.y, M.z + 1) === "Blue Concrete", "painted"); check(!ctx.twSell("own", ctx.TW_PLOTS[4]) && ctx.TW_OWN[5], "land with a machine is not sold");
    press("own", "remove"); check(ctx.VMS.length === 1, "asks first"); press("own", "remove"); check(!ctx.VMS.length && count("own", "Dirt") === 28 && ctx.vmCells(M).every((c) => blk(c[0], c[1], c[2]) === "Air") && !vmMeshes(), "removed, goods are back"); check(ctx.vmHas("own") === 1, "can be set up again");
    if (gold) return;
    // 60 machines: only near ones have meshes
    for (let i = 0; i < 60; i++) { const q = { id: 100 + i, x: (i % 10) * 12, y: 65, z: 200 + Math.floor(i / 10) * 12, f: i % 4, c: i % 5, o: "x", n: "X", s: [["Dirt", 5, 5], ["Stone", 5, 5], ["Diamond", 5, 5], ["Dirt", 0, 5], ["Apple", 5, 5], ["Dirt", 5, 5]], e: 0, t: 0 }; ctx.VMS.push(q); ctx.vmMark(q, true); }
    ctx.closePhone("own", true); tick(600); check(!vmMeshes(), "nobody near: 0 meshes " + vmMeshes()); pos.own = [0, 65, 200]; tick(1100); const near = ctx.VMS.filter((q) => q.ids).length; check(near >= 2 && near <= 5 && vmMeshes() === near * 13, "near: " + near + " machines, " + vmMeshes() + " meshes"); pos.own = [500, 65, 200]; tick(600); check(!vmMeshes(), "gone again"); console.log("[vend] near a field of 60 machines: " + near + " shown");
  },
  gold() { PARTS.vend(true); },
  crowd() {
    fresh(); ctx.TOWN.ON = false; for (let i = 0; i < 6; i++) { const q = { id: 1 + i, x: 4 + i * 3, y: 65, z: 12, f: 2, c: 0, o: "x", n: "X", s: [1, 1, 1, 1, 1, 1].map(() => ["Dirt", 5, 5]), e: 0, t: 0 }; ctx.VMS.push(q); ctx.vmMark(q, true); } ctx.VM_LOADED = true;
    const PL = []; for (let i = 0; i < 15; i++) { const p = "q" + i; PL.push(p); join(p, [i * 2, 65, (i % 3) * 3]); ctx.PPD[p].apps = ctx.APP_ORDER.filter((a) => !/^pc:/.test(a)); ctx.lockOff = 1; ctx.snsRealFirstSet(p, false); ctx.camStyleSet(p, "phone"); }
    const btns = (p) => new Set(ctx.PHONES[p].content.map((i) => (ctx.PMESH[i] || {}).btnId).concat(ctx.PHONES[p].zones.map((z) => z[4])).filter(Boolean)), words = (p) => ctx.PHONES[p].content.filter((i) => ctx.PMESH[i] && ctx.PMESH[i].txt).length, use = (p) => ctx.phoneCount(ctx.PHONES[p]);
    const close = () => { for (const p of PL) ctx.closePhone(p, true); tick(300); };
    const APPS = ["home", "bank", "casino", "gallery", "sns", "store", "calc", "settings", "cash", "blozon", "games", "stock", "stats", "mail", "shop", "eco"], line = [];
    ctx.openPhone("q0", "calc"); tick(500); check(!ctx.PHONES.q0.lite, "alone: the normal look"); close();
    for (const a of APPS) {
      ctx.openPhone("q0", a); tick(700); const one = btns("q0"); close(); most = meshes.size; for (const p of PL) { ctx.openPhone(p, a); tick(50); } tick(700); const top = Math.max(...PL.map(use)); line.push(a + " " + top); check(most <= 398, a + ": 15 phones " + meshes.size);
      for (const p of PL) { const h = ctx.PHONES[p]; check(h && h.lite && !h.wait, a + " " + p + " is there"); if (!h) continue; const B = btns(p); if (!/home|games/.test(a)) for (const b of one) check(B.has(b), a + ": button " + b + " is missing"); for (const q of h.plates) check(q.id && ctx.PMESH[q.id] && ctx.PMESH[q.id].txt[0].replace(/[\ue000-\uefff]/g, "").trim().length > 0 && ctx.PMESH[q.id].txt[0] !== "OK", a + ": words on " + q.b); }
      for (const p of PL) for (const z of ctx.PHONES[p].plates) if (z.b) check(Math.abs(z.x) + z.w / 2 < 0.36 && Math.abs(z.y) < 0.66, a + ": on the screen " + z.b); check(vmMeshes() >= 26, a + ": machines still have their goods " + vmMeshes()); close();
    }
    console.log("[crowd] most meshes of one phone: " + line.join(", "));
    // a mixed crowd, clicks by looking
    PL.forEach((p, i) => { ctx.openPhone(p, APPS[i]); tick(100); }); tick(500); const h = ctx.PHONES.q6, z = h.plates.find((q) => q.b && /^k|num|:/.test(q.b)) || h.plates[3], w = ctx.phoneToWorld(h.frame, z.x * h.S, z.y * h.S, 0.05 * h.S); look("q6", w); check(ctx.phoneZoneAt("q6") === z.b, "the button under the eyes: " + ctx.phoneZoneAt("q6") + " / " + z.b); const n0 = h.content.length; tick(300); check(h.content.length === n0 && ctx.PHONES.q6.litePlate, "it lights up without a mesh"); check(meshes.size <= 392, "mixed: " + meshes.size); dir = {};
    // games that run: some play, the others wait, and go on when somebody stops
    close(); for (const p of PL) { ctx.openPhone(p, "games"); tick(50); } for (const p of PL) { ctx.phonePressBtn(p, "play:merge"); tick(400); ctx.phonePressBtn(p, "start"); tick(400); } tick(600); const play = PL.filter((p) => ctx.PHONES[p].appState.games.view === "play"), run = play.filter((p) => !ctx.PHONES[p].wait), wait = play.filter((p) => ctx.PHONES[p].wait); console.log("[crowd] games: " + run.length + " run, " + wait.length + " wait"); check(run.length >= 4, "games run " + run.length + " of " + play.length); check(meshes.size <= 396, "games: " + meshes.size); for (const p of wait) check(btns(p).has("__close") && btns(p).has("__home") && words(p) >= 3, "the waiting screen says so");
    if (wait.length) { const first = wait[0]; ctx.closePhone(run[0], true); ctx.closePhone(run[1], true); tick(900); check(!ctx.PHONES[first].wait, "the first in line goes on"); }
    // back to normal
    close(); PL.slice(0, 5).forEach((p) => ctx.openPhone(p, "bank")); tick(500); check(PL.slice(0, 5).every((p) => ctx.PHONES[p].lite), "5: simple"); ctx.closePhone("q4", true); ctx.closePhone("q3", true); tick(500); check(PL.slice(0, 3).every((p) => !ctx.PHONES[p].lite && use(p) > 30), "3: the normal look is back " + PL.slice(0, 3).map(use)); close(); check(ctx.PMESH_COUNT === meshes.size, "count " + ctx.PMESH_COUNT + " / " + meshes.size);
  }
};
for (const p of process.env.PART ? [process.env.PART] : Object.keys(PARTS)) { try { PARTS[p](); } catch (e) { errors.push("STOPPED " + p + ": " + e.stack.split("\n").slice(0, 4).join("\n")); } if (ctx.PHONE_ERRORS.length) errors.push(p + " PHONE_ERRORS " + ctx.PHONE_ERRORS.slice(0, 5).join(" | ")); }
const E = [...new Set(errors)];
if (E.length) { console.log("FAILED (" + E.length + "):\n" + E.slice(0, 25).join("\n")); process.exit(1); }
console.log("[shop_test] OK " + (process.env.PART || "all"));
