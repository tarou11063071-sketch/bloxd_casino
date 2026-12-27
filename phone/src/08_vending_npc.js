// ============================================================================
// 08_vending_npc.js  -  Customers: NPCs walk through the shops of the players who are online, look around and buy
//   They pay what the owner asks for, if it is not too much (npcWorth): cheaper = more buy. Nice shops (each different thing of VM_KINDS
//   from 4 up) = more customers. How many come goes up and down all the time (npcMood). All together spend npcMost Coins a day in the shops of one player.
//   With a register near: goods from shelves and showcases are carried there, they stand in line. Whoever right clicks the register scans the goods
//   one by one and gets a tip (npcScan); nobody there: they pay by themselves after a while. The Coins wait in the register.
//   Nobody near the shop: the customers are not seen, they buy the same. A mob "NPC" walks by itself; where the game gives none: a Person mesh.
//   Saved for a player: "npc_day" [day, Coins]
// ============================================================================
var NPC = {
  ON: true, MS: 20000,          // about so long from one customer to the next, with nothing nice around, on a normal street
  WAVES: true, WAVE_MS: 240000, // so long the street stays as it is
  PULL: 0.12, DAY: 3000, DECOR: 150,      // each kind of nice thing: 12% more often, and 150 Coins more a day than 3000
  LOW: 0.8, HIGH: 1.4, ELSE: 8, // a customer pays 0.8 to 1.4 times the worth. ELSE: worth of things without any price
  MOST: 40, SHOP_MOST: 15, MESH: 24,       // seen at once: in the world; in the shops of one player; of them as Person meshes (where the game gives no more mobs)
  NEAR: 40, FAR: 14,            // a player so near; blocks they come from
  GROUP: 0.35, PASS: 0.25,       // part that brings friends, part that only looks
  TIP: 0.1, SELF: 6000, LINE: 25000,      // tip for who works at the register; they pay by themselves after so long, with a player near later
  WALK: 3,                      // how fast they walk, blocks a second (up to 30% more). A player: about 4.5
  SHOP: 20                      // blocks: what belongs to the same shop
};
var NPC_MOODS = [[0.35, "quiet", "少ない"], [1, "normal", "ふつう"], [2.2, "busy", "多い"], [4, "RUSH", "大混雑"]];
var NPC_LOOKS = ["emma", "leo", "isabel", "sanjay", "imara", "enoch", "sara", "carmen", "chef"], NPC_SKINS = ["farmer", "farmer_gill", "general", "monster_hunter_lorenzo", "painter_spencer", "trader", "trader_blue", "wizard", "chef"];
var NPC_SAYS = ["どれにしようかな / HMM...", "いい店だね / NICE SHOP", "きれいだな / SO PRETTY", "また来よう / I LIKE IT"];
// What things without a price are worth: tools of a material, blocks of 9, food ...
var NPC_STUFF = [["Moonstone", 1800], ["Diamond", 900], ["Gold", 200], ["Iron", 120], ["Stone", 25], ["Wood", 15]], NPC_TOOL = /Sword|Axe|axe|Spade|Hoe|Bow|Spear|Mace|Helmet|Chestplate|Gauntlets|Leggings|Boots/;
var NPC_WORTH = [[/Potion/, 80], [/Cake|Pie|Soup|Stew|Bowl of/, 45], [/Cooked|Bread|Baked|Steak|Cheese|Cookie/, 30], [/^Raw (Beef|Pork|Mutton|Venison|Chicken|Fish)|Apple|Plum|Pear|Cherry|Mango|Banana|Melon|Pumpkin|Coconut|berr|Potato|Beet/, 14], [/Book|Painting|Banner|Lamp|Lantern|Trophy|Statue/, 35], [/Tulip|Daisy|Allium|Bluet|Rose|Orchid|Lily|Dandelion|Sunflower|Forget/, 16], [/Glass|Wool|Concrete|Carpet|Quartz/, 12]];
var NPCS = [], NPC_AT = {}, NPC_SAID = {}, NPC_TICK = 0, NPC_WAYS = 0, NPC_MORE = {}, NPC_NOMOB = 0, NPC_WAVE = {};
// NPCS: { o: owner, S: stops [what: v goods, l look, r rest, p pay; thing; slot], j: which stop, L: way, n: point of it, s: 0 walks 1 stands, f: step of the stop, to: place, B: basket [[item, n, Coins]], R: register, id, mob, p, h, v: speed, at, end }

function npcDay(pid) { var d = PD(pid); if (!d.npc) d.npc = dbGetJSON(pid, "npc_day", null) || [0, 0]; if (d.npc[0] !== ecoDay()) d.npc = [ecoDay(), 0]; return d.npc; }
function npcNice(pid) { var K = {}; vmOf(pid).forEach(function (m) { if (m.k > 3) K[m.k] = 1; }); return Object.keys(K).length; }
function npcMost(pid) { return (NPC.DAY + NPC.DECOR * npcNice(pid)) * (ecoJob(pid) === "merchant" ? 2 : 1); }
function npcMood(now) { var k = ecoDice(Math.floor(now / NPC.WAVE_MS), 5) % 10; return NPC_MOODS[!NPC.WAVES ? 1 : k < 3 ? 0 : k < 7 ? 1 : k < 9 ? 2 : 3]; }
function npcWorth(name) {                                    // of one: the price in BLOZON, else more than CASH gives, else by its kind
  var w = 0, it = ecoItem(name), q;
  BLOZON_CATS.concat(BLOZON_TOWN).forEach(function (c) { c.items.forEach(function (q) { if (q[0] === name) w = q[2] / q[1]; }); });
  if (w || it) return w || ecoPrice(it) * 1.4;
  it = /^Block of (.+)/.exec(name); if (it && (it = ecoItem(it[1]) || ecoItem(it[1] + " Bar"))) return ecoPrice(it) * 12;
  if (NPC_TOOL.test(name) && (q = NPC_STUFF.filter(function (q) { return name.indexOf(q[0]) === 0; })[0])) return q[1];
  q = NPC_WORTH.filter(function (q) { return q[0].test(name); })[0]; return q ? q[1] : NPC.ELSE;
}
function npcGuide(name) { return Math.max(1, Math.round(npcWorth(name))); }

// ---- The deal ---------------------------------------------------------------------------------------------
function npcBuy(pid, m, i, q) {                              // -> how many, 0 = too dear, -1 = nothing there, -2 = the most of the day is spent. q: puts it into the basket and pays at the register
  var s = m.s[i], d = npcDay(pid), w = 0, n, left = npcMost(pid) - d[1];
  if (vmFind(m.id) !== m || !s || s[1] <= 0) return -1;
  if (m.k === 3) { m.s.forEach(function (q) { if (q) w += npcWorth(q[0]) * q[1]; }); w /= vmGachaLeft(m); } else w = npcWorth(s[0]);
  if (s[2] > left) return -2;                                // enough for today: only looks
  if (s[2] > w * (NPC.LOW + Math.random() * (NPC.HIGH - NPC.LOW))) {
    if (s[2] > w * NPC.LOW && Date.now() - (NPC_SAID[pid] || 0) > 180000) { NPC_SAID[pid] = Date.now(); vmSay(pid, "A customer did not buy " + s[0] + ": " + pfmt(s[2]) + " Coins is a lot. About " + pfmt(Math.max(1, w)) + " sells well.", "お客さんが " + s[0] + " を買わずに帰りました。" + pfmt(s[2]) + "コインは少し高いようです (目安: 約" + pfmt(Math.max(1, w)) + "コイン)。", "#ffd860"); }
    return 0;
  }
  n = Math.min(s[1], m.k === 3 ? 1 : 1 + Math.floor(Math.random() * 3), Math.floor(left / s[2]));
  s[1] -= n; w = n * s[2]; m.t += n; d[1] += w; dbSetP(pid, "npc_day", JSON.stringify(d));
  if (q) q.B.push([s[0], n, w]); else { m.e += w; npcSold(pid, s[0] + " x" + n, w); }
  vmDirty(m); vmSlot(m, i); vmSound(m, "uiClick", 0.7, 1.2);
  return n;
}
function npcSold(pid, what, w) { vmSay(pid, "A customer bought " + what + ": +" + pfmt(w) + " Coins", "NPCのお客さんが " + what + " を買いました: 売上 +" + pfmt(w) + "コイン", "#80ff90"); }
function npcPay(q, who) {                                    // the basket is paid. who: the player at the register
  var w = q.B.reduce(function (n, b) { return n + b[2]; }, 0), T = [q.R].concat(q.S.map(function (s) { return s[1]; })).filter(function (m) { return m && vmFind(m.id) === m; })[0], d, tip;
  if (!w) return;
  if (T) { T.e += w; vmDirty(T); } else if (PPD[q.o]) PD(q.o).coins += w;
  if (PPD[q.o]) { npcSold(q.o, q.B.map(function (b) { return b[0] + " x" + b[1]; }).join(", "), w); if (who) { d = npcDay(q.o); d[1] = Math.max(0, d[1] - Math.floor(w / 2)); dbSetP(q.o, "npc_day", JSON.stringify(d)); } }      // with service they spend more: only half of it counts for the day
  if (who) { tip = Math.ceil(w * NPC.TIP); PD(who).coins += tip; statAdd(who, "earned", tip); vmSay(who, "Thank you! Tip: +" + tip + " Coins", "会計しました。チップ +" + tip + "コイン", "#ffd860"); pSound(who, "big"); }
  q.B = []; q.w = 0; if (q.R) vmSlot(q.R, 0);
}
function npcHead(m) { return NPCS.filter(function (q) { return q.R === m && q.w; })[0]; }      // who stands first in line
function npcLine(m) { return NPCS.filter(function (q) { return q.R === m && q.s && q.B.length && q.S[q.j][0] === "p"; }).length; }
function npcScan(pid, m) {                                   // one click = one of the goods
  var q = npcHead(m), n; if (!q) return false;
  n = Math.min(6, q.B.reduce(function (n, b) { return n + b[1]; }, 0)); q.c = (q.c || 0) + 1; q.w = Date.now(); vmSound(m, "uiClick", 0.9, 1.8);
  if (q.c < n) npcTag(q, "ピッ / BEEP " + q.c + "/" + n, "#ffe070"); else { npcPay(q, pid); npcTag(q, "ありがとう! / THANKS!", "#80ff90"); }
  return true;
}

// ---- Ways over free ground --------------------------------------------------------------------------------------
var NPC_GRID = {}, NPC_GRID_AT = 0;                          // what was found there, for 15 seconds: many take the same ways, asking the game for blocks is slow
function npcAt(x, y, z) {                                    // 0 free, 1 ground, 2 not to stand on
  var k = x + "," + y + "," + z, b = NPC_GRID[k];
  if (b === undefined) { b = blockAt(x, y, z).split("|")[0]; b = NPC_GRID[k] = /^(Air|)$|tall grass|flower|carpet/i.test(b) ? 0 : /Water|Lava|Unloaded/.test(b) ? 2 : 1; }
  return b;
}
function npcFree(x, y, z) { return !npcAt(x, y, z); }
function npcStand(x, y, z) {                                 // height to stand on at x, z: one up, the same or one down
  for (var h = y + 1; h >= y - 1; h--) if (!npcFree(x, h - 1, z) && npcFree(x, h, z) && npcFree(x, h + 1, z)) return npcAt(x, h - 1, z) > 1 ? null : h;
  return null;
}
function npcWay(a, gx, gz) {                                 // [[x, y, z] ...] from a to that place, or as near as it gets. hit: it is there
  var far = function (x, z) { return Math.sqrt((gx - x) * (gx - x) + (gz - z) * (gz - z)); }, best = [a[0], a[1], a[2], null, far(a[0], a[2])], Q = [best], ok = {}, seen = {}, P = [], L, k, j, q, x, z, y;
  NPC_WAYS++; ok[a[0] + "," + a[2]] = a[1]; seen[a[0] + "," + a[2]] = 1;
  for (k = 0; k < 60 && Q.length && best[4] > 0.5; k++) {
    q = Q[0]; for (j = 1; j < Q.length; j++) if (Q[j][4] < q[4]) q = Q[j];
    Q.splice(Q.indexOf(q), 1); if (q[4] < best[4]) best = q;
    for (j = 0; j < 4; j++) {
      x = q[0] + VM_FRONT[j][0]; z = q[2] + VM_FRONT[j][1];
      if (seen[x + "," + z]) continue;
      seen[x + "," + z] = 1; y = npcStand(x, q[1], z);
      if (y !== null) { ok[x + "," + z] = y; Q.push([x, y, z, q, far(x, z)]); }
    }
  }
  for (q = best; q; q = q[3]) P.unshift([q[0], q[1], q[2]]);
  L = [P[0]];                                                // people do not walk along the blocks: straight on, as far as the ground there is known to be free
  for (k = 0; k < P.length - 1; k = j) { for (j = Math.min(P.length - 1, k + 12); j > k + 1 && !npcClear(ok, P[k], P[j]); j--); L.push(P[j]); }
  L.hit = best[4] < 0.5; return L;
}
function npcClear(ok, a, b) {
  var x = b[0] - a[0], z = b[2] - a[2], n = Math.ceil(Math.sqrt(x * x + z * z) * 3), l = n / 3, k, s;
  for (k = 0; k <= n; k++) for (s = -0.35; s < 0.4; s += 0.7) if (ok[Math.floor(a[0] + 0.5 + x * k / n - z / l * s) + "," + Math.floor(a[2] + 0.5 + z * k / n + x / l * s)] !== a[1]) return false;
  return true;
}
function npcSpot(q, m, i) {                                  // where to stand for it. Register: a line, one behind the other. Else: before it, beside, behind
  var K = VM_KINDS[m.k], u = K.sell ? K.sell[i][0] : m.k ? K.size[0] / 2 : i % 3 < 2 ? 0.5 : 1.5, k, n, j, p, y, S = m.k === 5 ? [[0]] : [[0], [-1, -2], [1, 2]];
  for (k = 0; k < (m.k === 5 ? 8 : 3); k++) for (n = 0; n < S.length; n++) for (j = 0; j < S[n].length; j++) {
    p = vmPoint(m, u + S[n][j], 0, 0.9 + k); p = [Math.floor(p[0]), m.y, Math.floor(p[2]), k]; y = npcStand(p[0], m.y, p[2]);
    if (y === null) { if (n) break; return null; }           // a wall: nobody stands behind it
    p[1] = y; if (!NPCS.some(function (w) { return w !== q && w.to && w.to[0] === p[0] && w.to[2] === p[2]; })) return p;
  }
  return null;
}

// ---- One customer ------------------------------------------------------------------------------------------
function npcPlan(pid, m, i, look) {                                // what they do in the shop
  var L = vmOf(pid).filter(function (q) { return camFar([q.x, q.y, q.z], [m.x, m.y, m.z]) < NPC.SHOP && Math.abs(q.y - m.y) < 3; }), v = look || Math.random() < NPC.PASS ? "l" : "v", S = [[v, m, i]], G = npcGoods(L), n = Math.floor(Math.random() * 3), one = function (A) { return A[Math.floor(Math.random() * A.length)]; };
  while (n-- && G.length) { m = one(G); if (!S.some(function (s) { return s[1] === m[0] && s[2] === m[1]; })) S.push([v, m[0], m[1]]); }
  m = one(L.filter(function (q) { return q.k > 5 && !vmSells(q.k) && q.k !== 10; })); if (m && Math.random() < 0.4) S.splice(Math.floor(Math.random() * 2), 0, ["l", m, 0]);
  n = L.filter(function (q) { return q.k === 5; }).sort(function (a, b) { return npcCount("R", a) - npcCount("R", b); })[0]; if (n)      // the shortest line
    S.push(["p", n, 0]);
  m = one(L.filter(function (q) { return q.k === 10; })); if (m && Math.random() < 0.4) S.push(["r", m, 0]);
  return [S, n];
}
function npcGoods(L) { var S = []; L.forEach(function (q) { if (vmSells(q.k)) q.s.forEach(function (s, i) { if (s && s[1] > 0) S.push([q, i]); }); }); return S; }
function npcCount(k, v) { return NPCS.filter(function (q) { return q[k] === v; }).length; }
function npcSend(pid, m, i, now, look) {                           // true = is on the way
  var S = npcPlan(pid, m, i, look), q = { o: pid, S: S[0], R: S[1], B: [], j: 0, s: 0, f: 0, id: null, v: NPC.WALK + Math.random() * NPC.WALK * 0.3, x: Math.random() * 0.3 - 0.15, h: 0, at: 0, end: now + 180000, last: now }, a = Math.random() * 6.3, F, L, p, k = Math.floor(Math.random() * NPC_LOOKS.length);
  m = S[0][0]; q.to = npcSpot(q, m[1], m[2]); if (!q.to) return false;
  F = VM_FRONT[m[1].f]; L = npcWay(q.to, q.to[0] + F[0] * 4 + Math.round(Math.sin(a) * NPC.FAR), q.to[2] + F[1] * 4 + Math.round(Math.cos(a) * NPC.FAR)).reverse();
  if (camFar(L[0], q.to) < 2.5) return false;
  q.L = L; q.n = 0; q.p = p = [L[0][0] + 0.5 + q.x, L[0][1], L[0][2] + 0.5 + q.x];
  if (now > NPC_NOMOB && typeof api.attemptSpawnMob === "function") {
    CAM_MOB = 1;                                             // may stand in the town (pvpMob)
    try { q.id = api.attemptSpawnMob("NPC", p[0], p[1], p[2], { playSoundOnSpawn: false, variation: NPC_LOOKS[k], physicsOpts: { collidesEntities: false } }); } catch (e) {}
    CAM_MOB = 0;
  }
  q.mob = q.id !== null && q.id !== undefined;
  if (q.mob) {
    vmAll(q.id, "canAttack", false);
    psafe(function () { api.setMobSetting(q.id, "metaInfo", "phone"); api.setMobSetting(q.id, "onDeathItemDrops", []); api.setMobSetting(q.id, "baseWalkingSpeed", q.v); }, null);      // "phone": a new run of the code takes it away (camCopySweep)
  } else {
    NPC_NOMOB = now + 120000;
    if (VM_MESH >= vmRoom() || npcCount("mob", false) >= NPC.MESH) return false;
    q.id = vmMesh("Person", { size: 1, pose: "standing", textures: { head: NPC_SKINS[k] }, hideDist: NPC.NEAR + 8 }, p, p[1]); if (q.id === null) return false;
    VM_IDS[q.id] = [m[1].id, m[2]];
  }
  vmAll(q.id, "lockHeadToBody", true); npcTag(q, "お客さん / CUSTOMER", "#ffffff");
  NPCS.push(q); npcGo(q, now); q.h = q.g;
  return true;
}
function npcTag(q, text, ink, icon) { vmTag(q.id, text, "rgba(10,14,20,0.75)", ink, icon, 22); }
function npcEnd(q) { npcPay(q); if (q.mob) apiTry("despawnMob", q.id); else vmDrop(q.id); }
function npcTurn(q, h) { q.g = h; if (q.mob) apiTry("setEntityRotation", q.id, 0, h, 0); }
function npcLegs(q, on) {                                    // a Person mesh has no steps of its own
  if (q.mob || q.a === on) return;
  q.a = on; var A = {}; ["LegLeftMesh", "LegRightMesh", "ArmRightMesh", "ArmLeftMesh"].forEach(function (k, i) { var r = (i % 2 ? -1 : 1) * (i > 1 ? 0.4 : 0.6); A[k] = { timeline: [r, -r, r].map(function (w, j) { return { timeFraction: j / 2, rotation: [w, 0, 0] }; }) }; });
  try { api.animateEntity(q.id, on ? { animationDurationMs: Math.round(1700 / q.v), loop: true, nodeAnimations: A } : null); } catch (e) {}
}
function npcHold(q, name) { if (q.mob) apiTry("setMobSetting", q.id, "heldItemName", name); else camRealHand(q.id, name); }
function npcGo(q, now) {                                     // to the next point of the way
  var a = q.L[q.n], b = q.L[++q.n];
  if (!b) return;
  q.at = now + 2000 + camFar(a, b) / q.v * 1500; npcLegs(q, true);
  if (q.mob) apiTry("setMobAiState", q.id, "walkingToPosition", { pos: [b[0] + 0.5 + q.x, b[1], b[2] + 0.5 + q.x] }, { hold: true }); else npcTurn(q, Math.atan2(b[0] - a[0], b[2] - a[2]));
}
function npcWalk(q, now, x, z) {                             // from where they are; false = there is no way
  var p = q.mob ? camPos(q.id) : q.p, a = [Math.floor(p[0]), Math.floor(p[1] + 0.3), Math.floor(p[2])], y = npcStand(a[0], a[1], a[2]);
  if (y !== null) a[1] = y;
  a = npcWay(a, x, z); if (q.to && !a.hit) return false;
  q.L = a; q.n = 0; q.s = 0; npcGo(q, now); return true;
}
function npcNext(q, now) {                                   // the next stop, or away. true = gone
  var s, R = q.R, F, a = Math.random() * 6.3;
  q.f = 0;
  while ((s = q.S[++q.j])) {
    if (vmFind(s[1].id) !== s[1] || s[0] === "p" && !q.B.length) continue;
    q.to = npcSpot(q, s[1], s[2]);
    if (q.to && npcWalk(q, now, q.to[0], q.to[2])) return false;
    if (s[0] === "p") npcPay(q);
  }
  npcPay(q); q.to = null; q.out = 1; F = q.mob ? camPos(q.id) : q.p;
  npcWalk(q, now, Math.floor(F[0]) + Math.round(Math.sin(a) * NPC.FAR), Math.floor(F[2]) + Math.round(Math.cos(a) * NPC.FAR)); if (R) vmSlot(R, 0);
  return false;
}
function npcMove(q, now) {                                   // true = gone
  if (now < q.u) return false;
  q.u = q.mob ? now + 100 : 0;                               // a mob walks by itself: a look 10 times a second is enough
  var p = q.mob ? camPos(q.id) : q.p, t = q.L[q.n], ms = Math.min(200, now - q.last), d, k;
  q.last = now;
  if (!p || now > q.end || !PPD[q.o]) return true;
  if (!q.mob && q.g !== undefined && Math.abs(k = Math.atan2(Math.sin(q.g - q.h), Math.cos(q.g - q.h))) > 0.02) { q.h += k * Math.min(1, ms / 180); apiTry("setEntityRotation", q.id, 0, q.h, 0); }      // turns, does not jump round
  if (q.s) return npcAct(q, now, p);
  d = t ? Math.sqrt(Math.pow(t[0] + 0.5 + q.x - p[0], 2) + Math.pow(t[2] + 0.5 + q.x - p[2], 2)) : 0;
  if (d < (q.mob ? q.L[q.n + 1] ? 1 : 0.65 : 0.05)) {
    if (q.L[q.n + 1]) { npcGo(q, now); return false; }
    if (q.out) return true;
    k = q.S[q.j]; d = VM_FRONT[k[1].f]; q.s = 1; q.at = now + 700 + Math.random() * 1500; q.t = now + 900; npcLegs(q, false);
    if (q.mob) apiTry("setMobAiState", q.id, "disabled", null, { hold: true });
    npcTurn(q, Math.atan2(-d[0], -d[1]) + (k[0] === "r" ? Math.PI : 0)); if (k[0] === "p") vmSlot(k[1], 0);
  } else if (!q.mob) {
    k = Math.min(1, q.v * ms / 1000 / d); p[0] += (t[0] + 0.5 + q.x - p[0]) * k; p[1] += (t[1] - p[1]) * k; p[2] += (t[2] + 0.5 + q.x - p[2]) * k;
    apiTry("setPosition", q.id, p[0], p[1], p[2]);
  } else if (now > q.at) { q.at = now + 2000; apiTry("setPosition", q.id, t[0] + 0.5, t[1], t[2] + 0.5); }      // stuck
  return false;
}
function npcSee(p, far) { return onlineIds().filter(function (w) { w = camPos(w); return w && camFar(w, p) < far; })[0]; }
function npcAct(q, now, p) {                                 // stands somewhere. true = gone
  var s = q.S[q.j], m = s[1], F = VM_FRONT[m.f], w, k;
  if (vmFind(m.id) !== m) return npcNext(q, now);
  if (now > q.t && !(s[0] === "p" && q.w)) {                 // looks left and right, or at a player who comes near
    q.t = now + 700 + Math.random() * 1100; w = q.hi ? null : npcSee(p, 4);
    if (w) { q.hi = 1; q.t += 1500; npcTag(q, "こんにちは / HELLO", "#ffffff"); w = camPos(w); npcTurn(q, Math.atan2(w[0] - p[0], w[2] - p[2])); } else npcTurn(q, Math.atan2(-F[0], -F[1]) + (s[0] === "r" ? Math.PI : 0) + (Math.random() - 0.5) * (s[0] === "v" ? 0.7 : 1.6));
  }
  if (now < q.at || NPC_WAYS) return false;                  // one way in one tick
  if (s[0] === "p" && q.B.length) {
    if (q.to[3]) { q.at = now + 700; w = npcSpot(q, m, 0); if (w && w[3] < q.to[3]) { q.to = w; npcWalk(q, now, w[0], w[2]); } return false; }      // the line moves on
    if (!q.w) { q.w = now; npcTag(q, "お会計お願いします / CHECK OUT", "#ffe070", q.B[0][0]); vmSlot(m, 0); return false; }
    if (now - q.w < (npcSee([m.x, m.y, m.z], 7) ? NPC.LINE : NPC.SELF)) return false;
    npcPay(q); npcTag(q, "ピッ... / SELF CHECKOUT", "#c0c8d8"); q.at = now + 1000; return false;
  }
  if (q.f) return npcNext(q, now);
  q.f = 1; q.at = now + 900 + Math.random() * 1600;
  if (s[0] === "v") {
    w = q.R && m.k && m.k !== 3 ? q : null; F = m.s[s[2]]; k = npcBuy(q.o, m, s[2], w);
    if (k > 0) { npcTag(q, "x" + k + (w ? " これにしよう / I TAKE IT" : " 買った! / THANKS!"), "#80ff90", F[0]); npcHold(q, F[0]); } else if (k === -2) npcTag(q, NPC_SAYS[0], "#ffffff"); else if (k) npcTag(q, "売り切れか... / SOLD OUT", "#c0c8d8"); else npcTag(q, "ちょっと高いな... / TOO DEAR", "#ff9090");
  } else if (s[0] === "r") { q.at += 5000; npcTag(q, "ひと休み / A LITTLE BREAK", "#ffffff"); } else if (s[0] === "l") { q.at += 1200; npcTag(q, NPC_SAYS[Math.floor(Math.random() * 4)], "#ffffff"); }
  return false;
}
function npcCome(now) {                                      // whose shop is it time for?
  var P = onlineIds().sort(function () { return Math.random() - 0.5; }), M = npcMood(now), W = Math.floor(now / NPC.WAVE_MS);
  P.forEach(function (pid) {
    var L = PPD[pid] ? vmOf(pid).filter(function (q) { return luAt(q.x, q.z) !== 5; }) : [], left, m, S, G, n, look;
    if (!L.length) return;
    if (NPC_AT[pid] === undefined) NPC_AT[pid] = now + NPC.MS / 4;
    if (L.some(function (q) { return q.w && VM_KINDS[q.k].use === "open"; })) return;
    left = npcMost(pid) - npcDay(pid)[1]; G = npcGoods(L); S = G.filter(function (q) { return q[0].s[q[1]][2] <= left; });
    if (!G.length) return;
    if (NPC_WAVE[pid] !== W) { NPC_WAVE[pid] = W; if (M[0] > 2 && S.length) { NPC_AT[pid] = Math.min(NPC_AT[pid], now + 4000); vmSay(pid, "The street is full of people! Fill the shelves, go to the register.", "客足が増えてきました (" + M[2] + ")。棚の補充とレジの準備をしましょう。", "#ffd860"); } }
    if (now >= NPC_AT[pid]) {
      NPC_AT[pid] = now + NPC.MS * (0.3 + Math.random() * 1.4) / (1 + NPC.PULL * npcNice(pid)) / M[0] / (L.some(function (q) { return luAt(q.x, q.z) === 3; }) ? 1.3 : 1);
      for (n = 1; n < 5 && Math.random() < NPC.GROUP; n++);
      NPC_MORE[pid] = Math.min(9, (NPC_MORE[pid] || 0) + n);
    }
    if (!NPC_MORE[pid] || NPC_WAYS > 1) return;              // friends come one after the other
    NPC_MORE[pid]--; look = !S.length; m = (look ? G : S)[Math.floor(Math.random() * (look ? G : S).length)];
    if ((NPCS.length >= NPC.MOST || npcCount("o", pid) >= NPC.SHOP_MOST || !npcSee([m[0].x, m[0].y, m[0].z], NPC.NEAR) || !npcSend(pid, m[0], m[1], now, look)) && !look) npcBuy(pid, m[0], m[1]);
  });
}
function npcTick(now) {
  NPC_WAYS = 0; if (now > NPC_GRID_AT) { NPC_GRID_AT = now + 15000; NPC_GRID = {}; }
  for (var i = NPCS.length, q; i--;) if (npcMove(q = NPCS[i], now)) { NPCS.splice(i, 1); npcEnd(q); if (q.R) vmSlot(q.R, 0); }
  if (NPC_WAYS || now - NPC_TICK < 700) return;
  NPC_TICK = now; vmLive(); if (NPC.ON) npcCome(now);
}
