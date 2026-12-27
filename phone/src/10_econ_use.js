// ============================================================================
// 10_econ_use.js  -  What land is used for, and transport
//   TW_OWN[n][7]: number in LAND_USE. The owner chooses it on the page "use" (12_econ_app2.js), each change costs ECO.USE Coins
//     factory: the place where things are really made: production machines (10_econ_b2b.js) stand and work only there
//     farm: one more for each ripe crop. shop: more customers. store: room for more materials in the machines of the same owner. home: half the tax, no customers
//   Shipment: { i, o: who ordered it, n: name, g: { item: n }, f: from: number of the land or [x, y, z], c: number of the production machine that gets it (0: the box of o), p: Coins for the carrier,
//     s: 0 waits to be fetched, 1 waits for a carrier, 2 a player goes there, 3 a player has it, w: that player, e: time when the carrier of the town brings it }
//   Saved for the world: "eco_ship"
// ============================================================================
var LAND_USE = [["No use", "用途なし", "#4a4c54", "Nothing special", "特別な効果はありません"], ["Factory", "工場", "#6a3a90", "Production machines work only here", "製造機を置いて、実際に生産する土地です"], ["Farm", "農地", "#4a7a2a", "+1 for each ripe crop", "育った作物の収穫が1個ずつ増えます"],
  ["Shop", "店舗", "#c07a10", "30% more customers", "お客さんが30%増えます"], ["Warehouse", "倉庫", "#3a6a7a", "Room for 1,000 more of a material", "製造機に入る材料が各1000個増えます"], ["Home", "住宅", "#2a5ac0", "Half the tax, no customers", "土地税が半額。お客さんは来ません"]];
function luOf(p) { return p && TW_OWN && (TW_OWN[p.n] || [])[7] || 0; }
function luAt(x, z) { return luOf(twPlotAt(Math.floor(x), Math.floor(z))); }
function luSet(pid, p, k) {
  if (!LAND_USE[k] || !twMine(pid, p) || luOf(p) === k || !ecoPay(pid, ECO.USE)) return false;
  var o = TW_OWN[p.n]; while (o.length < 7) o.push(0);
  o[7] = k; ecoFundAdd(ECO.USE); ownKeep(pid); ecoOwnSave(); ECO_VER++; pSound(pid, "big"); return true;
}
function luHere(pid) { var q = camPos(pid); return q && twPlotAt(Math.floor(q[0]), Math.floor(q[2])); }
var LU_CROP = /^(Wheat|(Carrot|Corn|Potato|Beetroot|Tomato) Plant)$/;
function luCrop(pid, x, z, name) {                           // a ripe one is taken: one more, so many a day
  name = String(name).split("|")[0]; var L = ecoL(pid), h = L.h;
  if (!LU_CROP.test(name) || luAt(x, z) !== 2) return;
  if (!h || h[0] !== ecoDay()) h = L.h = [ecoDay(), 0];
  if (h[1] < ECO.CROPS) { h[1]++; ecoLSave(pid); apiTry("giveItem", pid, name.replace(" Plant", ""), 1); }
}

// ---- Transport ------------------------------------------------------------------------------------------------------
var SHIPS = null, SHIP_AT = 0;
function shAll() { return SHIPS || (SHIPS = dbGetJSON(null, "eco_ship", null) || []); }
function shSave() { ECO_VER++; dbSetP(null, "eco_ship", JSON.stringify(SHIPS)); }
function shFind(i) { return shAll().filter(function (q) { return q.i === i; })[0] || null; }
function shWhat(pid, q) { return Object.keys(q.g).map(function (k) { return faName(pid, k) + " x" + q.g[k]; }).join(", "); }
function shFull(pid) { var w = snsWho(pid); return shAll().length >= ECO.SHIPS || SHIPS.filter(function (q) { return q.o === w; }).length > 2 ? !ecoNo(pid, "Too many goods are on the way.", "運送中の荷物がいっぱいです。先に届くのを待ってください。") : false; }
function shFee(g) { var v = 0, k; for (k in g) v += g[k] * (faOf(k) ? faOf(k)[2] : ecoItem(k)[1]); return Math.max(30, Math.round(v * ECO.SHIP)); }
function shSend(pid) {                                       // what is in the hand goes to a machine that needs it
  var h = vmHand(pid), g = {}, m = h && !h.odd && ecoItem(h.name) && mkAll().filter(function (m) { return mkMay(pid, m) && FA[mkW(m)[0]][4][h.name]; })[0];
  if (!m) return ecoNo(pid, "Hold a material that one of your machines needs.", "自分や会社の製造機が使う材料を、手に持ってください。");
  g[h.name] = Math.min(h.n, VM.STOCK); if (shFull(pid) || PD(pid).coins < shFee(g) && !ecoPay(pid, shFee(g))) return false;
  if (!(g[h.name] = vmGrab(pid, h.name, g[h.name]))) return false;
  return shAsk(pid, shNew(pid, g, camPos(pid).map(Math.floor), m.id));
}
function shNew(pid, g, from, c) {
  var q = { i: 1, o: snsWho(pid), n: pname(pid), g: g, f: from, c: c, p: shFee(g), s: 0, w: 0, e: Date.now() + 1800000 }; shAll().forEach(function (x) { q.i = Math.max(q.i, x.i + 1); }); SHIPS.push(q); shSave(); return q;
}
function shAsk(pid, q) {                                     // a carrier brings it: a player, or after 3 minutes the one of the town
  if (!q || q.s || q.o !== snsWho(pid) || !ecoPay(pid, q.p)) return false;
  q.s = 1; q.e = Date.now() + ECO.SHIP_MS; shSave(); pSound(pid);
  onlineIds().forEach(function (p) { if (p !== pid && PPD[p]) ecoSay(p, "TRANSPORT: " + pfmt(q.p) + " Coins for whoever brings " + shWhat(p, q) + " (/ship)", "運送の仕事: " + shWhat(p, q) + "、報酬 " + pfmt(q.p) + "コイン (/ship)", "#ffb040"); });
  return true;
}
function shTake(pid, q) {
  var w = snsWho(pid); if (!q || q.s !== 1 || q.o === w || shAll().some(function (x) { return x.w === w; })) return false;
  q.s = 2; q.w = w; q.e = Date.now() + 600000; shSave(); ecoGo(pid, "ship:" + q.i); return true;
}
function shLand(q) { var L; if (q.s < 3) return q.f; L = q.c ? [vmFind(q.c)].filter(Boolean).map(mkLand).filter(Boolean) : twLands().filter(function (p) { return (TW_OWN[p.n] || [])[0] === q.o; }); return L[0] ? L[0].n : [TW ? TW.x : 0, TW ? TW.y + 1 : 65, TW ? TW.z : 0]; }      // where it is, or where it goes: factory, land of the buyer, else the middle of the town
function shPos(n) { var p = n && !n.length || typeof n === "string" ? twLand(n) : 0, q = p && twPost(p); return p ? [q[0] + 0.5, q[1] + 1, q[2] + 0.5] : p === 0 ? n : null; }
function shThere(pid, n) { var a = camPos(pid), p; if (!a) return false; if (typeof n === "object") return Math.abs(a[0] - n[0]) + Math.abs(a[2] - n[2]) < 8; p = luHere(pid); return !!p && p.n === n; }
function shEnd(q, by) {
  var c = q.c && vmFind(q.c), k, n, p = by && snsOnline(by);
  SHIPS.splice(SHIPS.indexOf(q), 1); shSave();
  for (k in q.g) { n = c && c.k === MK_K ? mkPut(c, k, q.g[k]) : 0; if (n) vmSlot(c, 0); if (n < q.g[k]) ecoBoxAdd(q.o, 0, k, q.g[k] - n); }
  if (p) { acGive(by, null, q.p + ecoCourier(p, q.p), "Transport", "運送の報酬"); pSound(p, "big"); if (/^ship/.test(ECO_GO[p])) ecoGo(p, null); } else if (q.s) ecoFundAdd(q.p);
  p = snsOnline(q.o); if (p) ecoSay(p, shWhat(p, q) + (c ? " came to the factory." : " is in your box (/box)."), shWhat(p, q) + (c ? " が工場に届きました。" : " を受取ボックスに入れました (/box)。"), "#80ff90");
}
function shTick(now) {                                       // every second
  shAll().slice().forEach(function (q) {
    var w = q.s ? q.w : q.o, p = w && snsOnline(w);
    if (q.s > 1 && (!p || now > q.e)) { q.s = 1; q.w = 0; q.e = now + 60000; shSave(); }      // the player has left or takes too long
    else if (now > q.e) shEnd(q);
    else if (p && q.s !== 1 && shThere(p, shLand(q))) {
      if (q.s !== 2) { if (!q.s && /^ship/.test(ECO_GO[p])) ecoGo(p, null); shEnd(q, q.s && w); return; }
      q.s = 3; shSave(); ecoGo(p, "ship:" + q.i); pSound(p); ecoSay(p, "Loaded. Follow the arrow to the destination.", "荷物を積みました。矢印の届け先へ運んでください。", "#80ff90");
    }
  });
  mkTick(now);
  coAll().forEach(function (c) {                             // factories that were only in the phone (older versions): what they cost and what was in them is paid back
    var x = c.x, n, k; if (!x) return;
    n = [0, 5000, 15000, 35000][x.l] || 0; for (k in x.m) n += ecoItem(k)[1] * x.m[k]; for (k in x.g) n += faOf(k)[2] * x.g[k];
    c.x = null; c.m += n; coSave(c); if (n) coTell(c, "The factory of the phone is gone: +" + pfmt(n) + " Coins for the company", "スマホ内の工場はなくなりました。代金 +" + pfmt(n) + "コインを会社に返しました");
  });
}
