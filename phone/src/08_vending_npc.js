// ============================================================================
// 08_vending_npc.js  -  Customers: NPCs walk to the shops of the players who are online, look at the goods and buy
//   A good (or gacha) out of a random machine. They pay what the owner asks for, if it is not too much (npcWorth): cheaper = more buy.
//   Nice shops (each different thing of VM_KINDS from 4 up) = more customers. All together spend npcMost Coins a day in the shops of one player.
//   Nobody near the shop: the customer is not seen, the deal is the same. A mob "NPC" walks by itself; where the game gives none: a Person mesh.
//   Saved for a player: "npc_day" [day, Coins]
// ============================================================================
var NPC = {
  ON: true, MS: 60000,          // about so long from one customer to the next, with nothing nice around
  PULL: 0.12, DAY: 3000, DECOR: 150,      // each kind of nice thing: 12% more often, and 150 Coins more a day than 3000
  LOW: 0.8, HIGH: 1.4, ELSE: 8, // a customer pays 0.8 to 1.4 times the worth. ELSE: worth of things without any price
  MOST: 4, NEAR: 40, FAR: 14,   // seen at once in the world; a player so near; blocks they come from
  WAIT: 1500, BYE: 2500, SPEED: 2.8
};
var NPC_LOOKS = ["emma", "leo", "isabel", "sanjay", "imara", "enoch", "sara", "carmen", "chef"], NPC_SKINS = ["farmer", "farmer_gill", "general", "monster_hunter_lorenzo", "painter_spencer", "trader", "trader_blue", "wizard", "chef"];
var NPCS = [], NPC_AT = {}, NPC_SAID = {}, NPC_TICK = 0, NPC_NOMOB = 0;      // NPCS: { o: owner, m: machine, i: slot, L: way, n: point of it, s: 0 comes 1 stands 2 leaves, id, mob, p, at, end }

function npcDay(pid) { var d = PD(pid); if (!d.npc) d.npc = dbGetJSON(pid, "npc_day", null) || [0, 0]; if (d.npc[0] !== ecoDay()) d.npc = [ecoDay(), 0]; return d.npc; }
function npcNice(pid) { var K = {}; vmOf(pid).forEach(function (m) { if (m.k > 3) K[m.k] = 1; }); return Object.keys(K).length; }
function npcMost(pid) { return (NPC.DAY + NPC.DECOR * npcNice(pid)) * (ecoJob(pid) === "merchant" ? 2 : 1); }
function npcWorth(name) {                                    // of one: the price in BLOZON, else more than CASH gives
  var w = 0, it = ecoItem(name);
  BLOZON_CATS.concat(BLOZON_TOWN).forEach(function (c) { c.items.forEach(function (q) { if (q[0] === name) w = q[2] / q[1]; }); });
  return w || (it ? ecoPrice(it) * 1.4 : NPC.ELSE);
}

// ---- The deal ---------------------------------------------------------------------------------------------
function npcBuy(pid, m, i) {                                 // -> how many, 0 = too dear, -1 = nothing there
  var s = m.s[i], d = npcDay(pid), w = 0, n, left = npcMost(pid) - d[1];
  if (vmFind(m.id) !== m || !s || s[1] <= 0) return -1;
  if (m.k === 3) { m.s.forEach(function (q) { if (q) w += npcWorth(q[0]) * q[1]; }); w /= vmGachaLeft(m); } else w = npcWorth(s[0]);
  if (s[2] > w * (NPC.LOW + Math.random() * (NPC.HIGH - NPC.LOW)) || s[2] > left) {
    if (s[2] > w * NPC.LOW && Date.now() - (NPC_SAID[pid] || 0) > 180000) { NPC_SAID[pid] = Date.now(); vmSay(pid, "A customer did not buy " + s[0] + ": " + pfmt(s[2]) + " Coins is a lot. About " + pfmt(Math.max(1, w)) + " sells well.", "お客さんが " + s[0] + " を買わずに帰りました。" + pfmt(s[2]) + "コインは少し高いようです (目安: 約" + pfmt(Math.max(1, w)) + "コイン)。", "#ffd860"); }
    return 0;
  }
  n = Math.min(s[1], m.k === 3 ? 1 : 1 + Math.floor(Math.random() * 3), Math.floor(left / s[2]));
  s[1] -= n; w = n * s[2]; m.e += w; m.t += n; d[1] += w; dbSetP(pid, "npc_day", JSON.stringify(d)); vmDirty(m); vmSlot(m, i); vmSound(m, "uiClick", 0.7, 1.2);
  vmSay(pid, "A customer bought " + s[0] + " x" + n + ": +" + pfmt(w) + " Coins in the machine", "NPCのお客さんが " + s[0] + " を " + n + " 個買いました: 売上 +" + pfmt(w) + "コイン", "#80ff90");
  return n;
}

// ---- The way: from the machine over free ground to a place some blocks away --------------------------------------
function npcFree(x, y, z) { return /^(Air|)$|tall grass|flower|carpet/i.test(blockAt(x, y, z).split("|")[0]); }
function npcStand(x, y, z) {                                 // height to stand on at x, z: one up, the same or one down
  for (var h = y + 1; h >= y - 1; h--) if (!npcFree(x, h - 1, z) && npcFree(x, h, z) && npcFree(x, h + 1, z)) return /Water|Lava|Unloaded/.test(blockAt(x, h - 1, z)) ? null : h;
  return null;
}
function npcWay(m, i) {                                      // [[x, y, z] ...], the last one is in front of the machine. null = no room
  var p = vmPoint(m, m.k || i % 3 < 2 ? 0.5 : 1.5, 0, 0.9), a = Math.random() * 6.3, F = VM_FRONT[m.f], x = Math.floor(p[0]), z = Math.floor(p[2]), y = npcStand(x, m.y, z), Q, seen = {}, k, j, q, L = [], best;
  var gx = x + F[0] * 4 + Math.round(Math.sin(a) * NPC.FAR), gz = z + F[1] * 4 + Math.round(Math.cos(a) * NPC.FAR), far = function (x, z) { var u = Math.abs(gx - x), v = Math.abs(gz - z); return u + v + Math.min(u, v) * 0.01; };      // one long side first: few corners
  if (y === null) return null;
  best = [x, y, z, null, far(x, z)]; Q = [best]; seen[x + "," + z] = 1;
  for (k = 0; k < 45 && Q.length && best[4] > 0.5; k++) {
    q = Q[0]; for (j = 1; j < Q.length; j++) if (Q[j][4] < q[4]) q = Q[j];
    Q.splice(Q.indexOf(q), 1); if (q[4] < best[4]) best = q;
    for (j = 0; j < 4; j++) {
      x = q[0] + VM_FRONT[j][0]; z = q[2] + VM_FRONT[j][1];
      if (seen[x + "," + z]) continue;
      seen[x + "," + z] = 1; y = npcStand(x, q[1], z);
      if (y !== null) Q.push([x, y, z, q, far(x, z)]);
    }
  }
  for (q = best; q; q = q[3]) L.push([q[0], q[1], q[2]]);
  return L.length > 2 ? L : null;
}

// ---- One customer ------------------------------------------------------------------------------------------
function npcSend(pid, m, i, now) {                           // true = is on the way
  var L = npcWay(m, i), k = Math.floor(Math.random() * NPC_LOOKS.length), id = null, p, q;
  if (!L) return false;
  p = [L[0][0] + 0.5, L[0][1], L[0][2] + 0.5];
  if (now > NPC_NOMOB && typeof api.attemptSpawnMob === "function") {
    CAM_MOB = 1;                                             // may stand in the town (pvpMob)
    try { id = api.attemptSpawnMob("NPC", p[0], p[1], p[2], { playSoundOnSpawn: false, variation: NPC_LOOKS[k], physicsOpts: { collidesEntities: false } }); } catch (e) {}
    CAM_MOB = 0;
  }
  q = { o: pid, m: m, i: i, L: L, n: 0, s: 0, id: id, mob: id !== null && id !== undefined, p: p, at: 0, end: now + 60000, last: now };
  if (q.mob) {
    vmAll(id, "canAttack", false);
    psafe(function () { api.setMobSetting(id, "metaInfo", "phone"); api.setMobSetting(id, "onDeathItemDrops", []); }, null);      // "phone": a new run of the code takes it away (camCopySweep)
  } else {
    NPC_NOMOB = now + 300000;
    if (VM_MESH >= vmRoom()) return false;
    q.id = vmMesh("Person", { size: 1, pose: "standing", textures: { head: NPC_SKINS[k] }, hideDist: NPC.NEAR + 8 }, p, p[1]); if (q.id === null) return false;
    VM_IDS[q.id] = [m.id, i];
  }
  vmAll(q.id, "lockHeadToBody", true); npcTag(q, "お客さん / CUSTOMER", "#ffffff");
  NPCS.push(q); npcGo(q, now);
  return true;
}
function npcTag(q, text, ink, icon) { vmTag(q.id, text, "rgba(10,14,20,0.75)", ink, icon, 22); }
function npcEnd(q) { if (q.mob) apiTry("despawnMob", q.id); else vmDrop(q.id); }
function npcTurn(q, x, z) { apiTry("setEntityRotation", q.id, 0, Math.atan2(x, z), 0); }
function npcGo(q, now) {                                     // to the next point; a mob goes straight on to the next corner
  var d = q.s ? -1 : 1, L = q.L, a = L[q.n], b, c, k = 1;
  b = L[q.n += d];
  while (q.mob && (c = L[q.n + d]) && c[1] === b[1] && b[1] === a[1] && c[0] - b[0] === b[0] - a[0] && c[2] - b[2] === b[2] - a[2]) { a = b; b = c; q.n += d; k++; }
  q.at = now + 2000 + k * 700;
  if (q.mob) apiTry("setMobAiState", q.id, "walkingToPosition", { pos: [b[0] + 0.5, b[1], b[2] + 0.5] }, { hold: true });
  else npcTurn(q, b[0] - a[0], b[2] - a[2]);
}
function npcMove(q, now) {                                   // true = gone
  var p = q.mob ? camPos(q.id) : q.p, t = q.L[q.n], ms = Math.min(200, now - q.last), F, d, k;
  q.last = now;
  if (!p || now > q.end) { if (!q.s && PPD[q.o]) npcBuy(q.o, q.m, q.i); return true; }
  if (q.s === 1) {
    if (now < q.at) return false;
    if (!q.done) {
      q.done = 1; q.at = now + NPC.BYE; d = q.m.s[q.i]; k = PPD[q.o] ? npcBuy(q.o, q.m, q.i) : -1;
      if (k > 0) npcTag(q, "x" + k + " 買った! / THANKS!", "#80ff90", d[0]); else if (k) npcTag(q, "売り切れか... / SOLD OUT", "#c0c8d8"); else npcTag(q, "ちょっと高いな... / TOO DEAR", "#ff9090");
      return false;
    }
    q.s = 2; npcGo(q, now); return false;
  }
  d = Math.sqrt(Math.pow(t[0] + 0.5 - p[0], 2) + Math.pow(t[2] + 0.5 - p[2], 2));
  if (d < (q.mob ? 0.7 : 0.05)) {
    if (q.s) { if (!q.n) return true; }
    else if (q.n === q.L.length - 1) {
      F = VM_FRONT[q.m.f]; q.s = 1; q.at = now + NPC.WAIT; if (q.mob) apiTry("setMobAiState", q.id, "disabled", null, { hold: true });
      npcTurn(q, -F[0], -F[1]); return false;
    }
    npcGo(q, now);
  } else if (!q.mob) {
    k = Math.min(1, NPC.SPEED * ms / 1000 / d); p[0] += (t[0] + 0.5 - p[0]) * k; p[1] += (t[1] - p[1]) * k; p[2] += (t[2] + 0.5 - p[2]) * k;
    apiTry("setPosition", q.id, p[0], p[1], p[2]);
  } else if (now > q.at) { q.at = now + 2000; apiTry("setPosition", q.id, t[0] + 0.5, t[1], t[2] + 0.5); }      // stuck
  return false;
}
function npcCome(now) {                                      // whose shop is it time for?
  var P = onlineIds();
  P.forEach(function (pid) {
    var L = PPD[pid] ? vmOf(pid) : [], left, m, S;
    if (!L.length) return;
    if (NPC_AT[pid] === undefined) NPC_AT[pid] = now + NPC.MS / 4;
    if (now < NPC_AT[pid]) return;
    NPC_AT[pid] = now + NPC.MS * (0.7 + Math.random() * 0.6) / (1 + NPC.PULL * npcNice(pid));
    if (L.some(function (q) { return q.w && VM_KINDS[q.k].use === "open"; })) return;
    left = npcMost(pid) - npcDay(pid)[1]; S = [];
    L.forEach(function (q) { if (q.k < 4 && q.k !== 2) q.s.forEach(function (s, i) { if (s && s[1] > 0 && s[2] <= left) S.push([q, i]); }); });
    if (!S.length) return;
    S = S[Math.floor(Math.random() * S.length)]; m = S[0];
    if (NPCS.length < NPC.MOST && !NPCS.some(function (q) { return q.m === m; }) && P.some(function (q) { q = camPos(q); return q && camFar(q, [m.x, m.y, m.z]) < NPC.NEAR; }) && npcSend(pid, m, S[1], now)) return;
    npcBuy(pid, m, S[1]);
  });
}
function npcTick(now) {
  for (var i = NPCS.length; i--;) if (npcMove(NPCS[i], now)) npcEnd(NPCS.splice(i, 1)[0]);
  if (now - NPC_TICK < 1000) return;
  NPC_TICK = now; vmLive(); if (NPC.ON) npcCome(now);
}
