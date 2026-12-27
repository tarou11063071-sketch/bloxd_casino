// ============================================================================
// 11_econ_build.js  -  When the buildings of the town are built (11_econ_arch.js), what is right clicked there, signs, arrows
// ----------------------------------------------------------------------------
//   Order: the ground (07_town.js) -> "base": streets, square, Trade House, Town Hall, 4 houses -> east (Stock Exchange), west (Business Center), park
//   -> town project (10_econ_life.js): farm shop, smithy and bank take the place of three houses, then the south district with a street and 7 plots
// Built in small steps, also in worlds whose town stands already: there only what is different is built (11_econ_update.js), plots are never touched.
// Saved in TW: e: how many of EC_STAGE are done, r: revision of the buildings (EC_REV), m { east, west, park }: 1 = done, 2 = no room,
//              j: what is being built, i: step in it, d: 1 = south district is being built, 2 = done, 3 = no room for it
// ============================================================================
var EC_STAGE = ["base", "farm", "smith", "bank", "south"], EC_OPS = null, EC_LOOK = null, EC_T = 0, EC_WAIT = false;
var EC_SOUTH = [41, 58];                                     // z of the south district
function ecPlan(stage, T) {
  var L = [], x, z, q, k, i, put = function (a, b, c, d, e, f, n) { L.push([a, b, c, d, e, f, n]); };
  if (stage === "south") for (z = EC_SOUTH[0]; z <= EC_SOUTH[1]; z += TW_TILE) for (x = -TW_X; x <= TW_X; x += TW_TILE) {      // the ground first
    q = T[(x + TW_X) / TW_TILE + "," + (z - EC_SOUTH[0]) / TW_TILE] || [0, 0]; k = Math.min(TW_X, x + TW_TILE - 1); i = Math.min(EC_SOUTH[1], z + TW_TILE - 1);
    q = twHeights(q[0], q[1]); put(x, 1, z, k, q[1], i, "Air"); put(x, q[0], z, k, -1, i, "Dirt"); put(x, 0, z, k, 0, i, "Grass Block");
  }
  return L.concat(arPlan(stage));
}
// ---- Level ground first: nothing is built before every column of the place has been looked at and is really flat and empty --------------------
// Tile by tile (9 x 9): look, take away or fill, look again, until nothing is left. Not on plots that somebody owns, not where people have built around the town
var EC_FLAT = null, EC_HIGH = 45, EC_DEEP = 20, EC_TRIES = 6;
function ecFlatArea(name) { return name === "base" ? [-TG.X, TG.Z0, TG.X, 58] : name === "south" ? [-TW_X, EC_SOUTH[0], TW_X, EC_SOUTH[1]] : AR_PARTS[name] || null; }
function ecFlatOk(x, z) {
  if (!tgCore(x, z) && tgFree(x, z, x, z) !== "1") return false;
  return !TW_PLOTS.some(function (p) { return TW_OWN[p.n] && twAt(p, x, z); });
}
function ecFlatStart(name) {
  var a = ecFlatArea(name), x, z, Q = [];
  if (a) for (z = a[1]; z <= a[3]; z += 9) for (x = a[0]; x <= a[2]; x += 9) Q.push([x, z, Math.min(a[2], x + 8), Math.min(a[3], z + 8), 0]);
  EC_FLAT = { name: name, Q: Q, C: null, k: 0, L: [], bad: 0, wait: 0 };
}
function ecFlatRow(L, a, b, y, y2, z, n) { for (; y <= y2; y += 15) L.push([a, y, z, b, Math.min(y2, y + 14), z, n]); }
function ecFlatStep(now) {                                   // true: still at work
  var J = EC_FLAT, n = 0, q, w, x, y, z, b, top, low, k, i, o, c;
  if (now < J.wait) return true;
  while ((J.Q.length || J.L.length) && n < TOWN.LOOK_ALL && !camNearLimit()) {
    if (J.L.length) {                                        // take away and fill
      o = J.L.shift(); k = (o[3] - o[0] + 1) * (o[4] - o[1] + 1); n += Math.ceil(k / 2);
      if (J.Q[0][4] < 3) twSet(TW.x + o[0], TW.y + o[1], TW.z + o[2], TW.x + o[3], TW.y + o[4], TW.z + o[5], o[6]);
      else { n += k; for (x = o[0]; x <= o[3]; x++) for (y = o[1]; y <= o[4]; y++) apiTry("setBlock", TW.x + x, TW.y + y, TW.z + o[2], o[6]); }      // boxes did not help: block by block
      continue;
    }
    q = J.Q[0]; w = q[2] - q[0] + 1;
    if (!J.C) { J.C = []; J.k = 0; }
    if (J.k < w * (q[3] - q[1] + 1)) {                       // look at one column
      x = q[0] + J.k % w; z = q[1] + Math.floor(J.k / w); c = null;
      if (ecFlatOk(x, z)) {
        top = 0; low = 0;
        for (y = EC_HIGH; y > -EC_DEEP; y--) {
          b = blockAt(TW.x + x, TW.y + y, TW.z + z).split("|")[0]; n++;
          if (/^unloaded$/i.test(b)) { J.C = null; J.Q.push(J.Q.shift()); J.wait = now + 1000; return true; }      // nobody is near: this tile later
          if (y > 0) { if (!top && !/^(Air|)$/.test(b)) top = y; }
          else if (TW_SOFT.test(b) && !/^Grass Block$/.test(b) || /water|lava/i.test(b)) low = y - 1;
          else break;
        }
        if (top || low) c = [top, low];
      }
      J.C.push(c); J.k++; continue;
    }
    for (i = 0; i < J.C.length; i = k) {                     // columns that are alike become one box
      c = J.C[i]; for (k = i + 1; k % w && String(J.C[k]) === String(c); k++);
      if (!c) continue;
      x = q[0] + i % w; b = q[0] + (k - 1) % w; z = q[1] + Math.floor(i / w);
      if (c[0]) ecFlatRow(J.L, x, b, 1, c[0], z, "Air");
      if (c[1]) { if (c[1] < -1) ecFlatRow(J.L, x, b, c[1] + 1, -1, z, "Dirt"); J.L.push([x, 0, z, b, 0, z, "Grass Block"]); }
    }
    J.C = null; q[4]++;
    if (!J.L.length) J.Q.shift();                            // looked at again and found flat
    else if (q[4] > EC_TRIES) { J.L = []; J.bad++; J.Q.shift(); }
  }
  if (J.Q.length) return true;
  if (J.bad) { PHONE_ERRORS.push("ground: " + J.bad + " tiles are not flat"); J.bad = 0; }
  return false;
}
function ecoSouth() {                                        // the south district belongs to the town: protected, and its plots
  if (!TW || !(TW.d === 1 || TW.d === 2)) return;
  TW_Z1 = EC_SOUTH[1];
  if (TW.d === 2 && !twLand(21)) for (var k = 0; k < 7; k++) TW_PLOTS.push({ n: 21 + k, x: -34 + k * 10, z: 48, side: -1 });
}
function ecoHomes() {                                        // the plots of the homes, numbers from 28 on (21 - 27: south district)
  [72, 98].forEach(function (z, h) {
    if (!TW || !TW.m || TW.m["home" + (h + 1)] !== 1 || twLand(28 + h * 18)) return;
    for (var k = 0; k < 18; k++) TW_PLOTS.push({ n: 28 + h * 18 + k, x: AR_HOME_X[k % 9], z: k < 9 ? z - 12 : z + 4, side: k < 9 ? 1 : -1 });
  });
}
function ecDone(name) { return twDone() && (AR_PARTS[name] ? !!TW.m && TW.m[name] === 1 : (TW.e || 0) > EC_STAGE.indexOf(name)); }
function ecNext() {                                          // what is built now
  var k, a, s;
  if (TW.j) return TW.j;
  if (!TW.e || (TW.r || 0) < EC_REV) return "base";
  if (TOWN.FLAT) for (k in AR_PARTS) {
    a = AR_PARTS[k]; TW.m = TW.m || {}; if (TW.m[k] || /^way/.test(k) && TW.m["home" + k.charAt(3)] !== 1) continue;      // the roads after the streets that they lead to
   
    s = tgFree(a[0], a[1], a[2], a[3]); if (s === "1") return k; if (s === "2") { TW.m[k] = 2; twSave(); }
  }
  return TW.e <= ecoLevel() ? EC_STAGE[TW.e] : null;
}
function ecBuildTick(now) {
  if (!TOWN.ON || !twDone() || typeof api.setBlockRect !== "function") return;
  if (!TW.b) twOld();
  if (!ecStands(now)) return;
  if (!TW.j && !EC_LOOK && tgTick(now)) return;              // the ground first
  var name = ecNext(), n = 0, o, v, k, T = null, s, again;
  if (!name) return;
  if (name === "south" && TW.d !== 1) {                      // is there room? Only natural ground, about as high as the town
    if (now < EC_T) return;
    if (!EC_LOOK) {
      EC_T = now + 5000;
      if (!onlineIds().some(function (p) { var q = camPos(p); return q && Math.abs(q[0] - TW.x) < 60 && Math.abs(q[2] - TW.z - 40) < 60; })) return;
      EC_LOOK = twLook(TW.x, TW.z, TW.y); EC_LOOK.z0 = EC_SOUTH[0]; EC_LOOK.z1 = EC_SOUTH[1]; EC_LOOK.fix = TW.y; EC_LOOK.own = !!TW.m && TW.m.way1w === 1 && TW.m.way1e === 1; EC_T = 0;
    }
    if (!EC_LOOK.L && twLookStep(EC_LOOK) || !EC_LOOK.bad && twSureStep(EC_LOOK)) return;
    o = EC_LOOK; EC_LOOK = null; EC_T = now + 5000;
    if (o.bad === 4) return;                                 // not loaded: again later
    if (o.bad) { TW.d = 3; TW.e++; twSave(); onlineIds().forEach(function (p) { ecoSay(p, "There is no room for the south district (buildings, water or steep ground), but everybody may own 3 plots now.", "南側に建物・水・高低差があるため南地区は作れませんでした。土地は1人3つまで買えるようになりました。"); }); return; }
    T = {}; for (k in o.T) T[k] = [o.T[k][0] - TW.y, o.T[k][1] - TW.y];
    TW.d = 1; TW.t = T; TW.j = name; TW.i = 0; ecoSouth(); twSave();
  }
  if (TW.j !== name) { TW.j = name; TW.i = 0; EC_OPS = EC_FLAT = null; twSave(); }
  again = name === "base" && TW.e > 0;
  if (!EC_OPS && (again || TW.i > 0)) {                      // it stands already (or a part of it does): only what is different
    if (!EC_UP || EC_UP.name !== name) ecUpStart(name, again);
    if (ecUpStep(now)) return;
    n = EC_UP.n; EC_UP = null; EC_OPS = []; TW.i = 0;
  }
  if (!EC_OPS) {                                             // the ground first. After a restart everything of this part from the start
    if (ecFlatArea(name)) { if (!EC_FLAT || EC_FLAT.name !== name) { ecFlatStart(name); TW.i = 0; } if (ecFlatStep(now)) return; EC_FLAT = null; if (name === "base") TW_PLOTS.forEach(function (p) { if (!TW_OWN[p.n]) twMark(p); }); }
    EC_OPS = ecPlan(name, TW.t || {});
  }
  TW.i = TW.i || 0; k = n;
  while (TW.i < EC_OPS.length && !camNearLimit()) {
    o = EC_OPS[TW.i]; v = (o[3] - o[0] + 1) * (o[4] - o[1] + 1) * (o[5] - o[2] + 1);
    if (n && n + v > TOWN.PER_TICK) break;
    if (apiTry("isBlockInLoadedChunk", TW.x + o[0], TW.y, TW.z + o[2]) === false || apiTry("isBlockInLoadedChunk", TW.x + o[3], TW.y, TW.z + o[5]) === false) return;
    if (!twSet(TW.x + o[0], TW.y + o[1], TW.z + o[2], TW.x + o[3], TW.y + o[4], TW.z + o[5], o[6]) && twAgain("town: " + o[6])) break;
    n += v; TW.i++; TW_FAIL = 0;
  }
  if (TW.i < EC_OPS.length) { if (TW.i % 40 === 0) twSave(); return; }
  s = EC_STAGE.indexOf(name); EC_OPS = null; TW.i = 0; TW.j = null; TW.t = null;
  if (AR_PARTS[name]) TW.m[name] = 1; else { TW.e = Math.max(TW.e || 0, s + 1); if (!s) TW.r = EC_REV; }
  n = k; if (again) TW.k = 0;
  if (name === "south") { if (TW.m) TW.m.way1w = TW.m.way1e = 0; TW.d = 2; ecoSouth(); for (k = 21; k < 28; k++) twMark(twLand(k)); }
  if (/^home/.test(name)) { ecoHomes(); TW_PLOTS.forEach(function (p) { if (p.n > 27 && Math.floor((p.n - 28) / 18) === Number(name.charAt(4)) - 1) twMark(p); }); }
  EC_SPOTS.forEach(ecHide); twSave();
  onlineIds().forEach(function (p) {
    if (again) { if (n) ecoSay(p, "The town is up to date: only " + pfmt(n) + " blocks were changed.", "町の建物が新しくなりました。変わった " + pfmt(n) + " ブロックだけを建て直しました。", "#80ff90"); }
    else if (name === "base") ecoSay(p, "The town is ready. Yellow posts: land for sale. /guide shows you around.", "町が完成しました。黄色い柱の土地が売り出し中です。/guide で案内します。", "#80ff90");
    else if (AR_PARTS[name]) { if (EC_OPEN[name]) ecoSay(p, EC_OPEN[name][0], EC_OPEN[name][1], "#80ff90"); }
    else ecoSay(p, ECO_STAGES[s - 1][0] + " is open!", "「" + ECO_STAGES[s - 1][1] + "」が完成しました！", "#80ff90");
  });
}
var EC_OPEN = { home1: ["18 new plots in the south are for sale.", "南に新しい土地が18区画できました。"], home2: ["18 more plots in the far south are for sale.", "南の奥に土地がさらに18区画できました。"], east: ["The Stock Exchange in the east is open: stocks, listing, news.", "東に証券取引所ができました。株の売買・上場・経済ニュースはこちらです。"], west: ["The Business Center in the west is open: companies, jobs, staff.", "西にビジネスセンターができました。会社の設立・求人・従業員はこちらです。"], park: ["The park in the north is ready.", "北に公園ができました。"] };

// ---- What can be right clicked ------------------------------------------------------------------------------------
// box: blocks that count, at: its marker, app / st: what opens, far: from how far the marker is seen (big: the sign of a building)
var EC_SPOTS = [
  { id: "guide", box: [-2, 1, 9, 2, 4, 9], at: [0.5, 5.3, 7.7], en: "GUIDE", jp: "案内板", color: "#3a7aff", app: "eco", st: { view: "main" }, far: 30, stand: [0.5, 1, 7.5] },
  { id: "req", box: [-3, 1, 17, 3, 4, 17], at: [0.5, 5.3, 19.3], en: "REQUESTS", jp: "依頼ボード", color: "#e04040", app: "eco", st: { view: "req" }, far: 30, stand: [0.5, 1, 19.5] },
  { id: "rtp", box: [4, 1, 9, 4, 3, 9], at: [4.5, 4.5, 9.5], en: "RTP", jp: "RTP (ランダム移動)", color: "#40d8ff", far: 40, stand: [3.5, 1, 8.5] },
  { id: "cash", box: [-4, 1, -12, -2, 2, -10], at: [-2.5, 2.3, -9.5], en: "CASH", jp: "換金", color: "#f0c020", app: "cash", far: 13, stand: [-2.5, 1, -8.5] },
  { id: "blozon", box: [2, 1, -12, 4, 2, -10], at: [3.5, 2.3, -9.5], en: "SHOP", jp: "通販", color: "#4080ff", app: "blozon", far: 13, stand: [3.5, 1, -8.5] },
  { id: "job", box: [-4, 1, 33, -3, 2, 34], at: [-2.5, 2.3, 34], en: "JOBS", jp: "職業・許可証", color: "#40c060", app: "eco", st: { view: "job" }, far: 13, stand: [-1.5, 1, 34] },
  { id: "tax", box: [-4, 1, 37, -3, 2, 38], at: [-2.5, 2.3, 38], en: "LAND", jp: "土地・税", color: "#f08030", app: "eco", st: { view: "tax" }, far: 13, stand: [-1.5, 1, 38] },
  { id: "box", box: [3, 1, 33, 4, 2, 34], at: [3.5, 2.3, 34], en: "BOX", jp: "受取", color: "#f0d840", app: "eco", st: { view: "box" }, far: 13, stand: [2.5, 1, 34] },
  { id: "co", box: [3, 1, 37, 4, 2, 38], at: [3.5, 2.3, 38], en: "COMPANY", jp: "会社", color: "#e04848", app: "eco", st: { view: "co" }, far: 13, stand: [2.5, 1, 38] },
  { id: "fund", box: [-1, 1, 39, 1, 3, 39], at: [0.5, 4.2, 39], en: "PROJECT", jp: "町の事業", color: "#f0f0f0", app: "eco", st: { view: "fund" }, far: 13, stand: [0.5, 1, 37.5] },
  { id: "farm", need: "farm", box: [-32, 1, -10, -28, 2, -9], at: [-29.5, 2.3, -8.5], en: "FARM SHOP", jp: "農園の店", color: "#70c040", app: "blozon", cat: 0, far: 20, stand: [-29.5, 1, -7] },
  { id: "smith", need: "smith", box: [28, 1, -10, 32, 2, -9], at: [30.5, 2.3, -8.5], en: "SMITHY", jp: "鍛冶屋", color: "#ff8030", app: "blozon", cat: 1, far: 20, stand: [30.5, 1, -7] },
  { id: "bank", need: "bank", box: [-32, 1, 35, -28, 3, 36], at: [-29.5, 2.3, 35.5], en: "BANK", jp: "銀行・借金", color: "#f0c020", app: "eco", st: { view: "loan" }, far: 20, stand: [-29.5, 1, 33.5] },
  { id: "xch", need: "east", box: [54, 1, 11, 54, 2, 15], at: [53.4, 2.3, 13.5], en: "STOCKS", jp: "株の売買", color: "#30e070", app: "stock", far: 22, stand: [52.5, 1, 13.5] },
  { id: "ipo", need: "east", box: [52, 1, 7, 53, 2, 9], at: [51.4, 2.3, 8.5], en: "LISTING", jp: "上場の窓口", color: "#4080ff", app: "eco", st: { view: "ipo" }, far: 14, stand: [50.5, 1, 8.5] },
  { id: "news", need: "east", box: [52, 1, 17, 53, 2, 19], at: [51.4, 2.3, 18.5], en: "NEWS", jp: "経済ニュース", color: "#f08030", app: "eco", st: { view: "news" }, far: 14, stand: [50.5, 1, 18.5] },
  { id: "office", need: "west", box: [-54, 1, 11, -54, 2, 15], at: [-52.4, 2.3, 13.5], en: "COMPANY", jp: "会社", color: "#e04848", app: "eco", st: { view: "co" }, far: 22, stand: [-51.5, 1, 13.5] },
  { id: "hire", need: "west", box: [-54, 1, 6, -52, 3, 9], at: [-50.4, 2.3, 8.5], en: "HIRING", jp: "求人ボード", color: "#80d040", app: "eco", st: { view: "board" }, far: 14, stand: [-49.5, 1, 8.5] },
  { id: "staff", need: "west", box: [-54, 1, 17, -52, 2, 20], at: [-50.4, 2.3, 18.5], en: "STAFF", jp: "従業員の紹介所", color: "#b060e0", app: "eco", st: { view: "staff" }, far: 14, stand: [-49.5, 1, 18.5] },
  { id: "exch", need: "east", big: 1, at: [43.5, 9.3, 13.5], en: "STOCK EXCHANGE", jp: "証券取引所", color: "#30e070", far: 60 },
  { id: "tower", need: "west", big: 1, at: [-42.5, 8.3, 13.5], en: "BUSINESS CENTER", jp: "ビジネスセンター", color: "#40d0e0", far: 60 },
  { id: "b1", need: "east", big: 1, board: 1, at: [56.6, 7.4, 9.5], en: "", jp: "", color: "#203040", far: 18 }, { id: "b2", need: "east", big: 1, board: 2, at: [56.6, 5.4, 9.5], en: "", jp: "", color: "#203040", far: 18 },
  { id: "b3", need: "east", big: 1, board: 3, at: [56.6, 7.4, 17.5], en: "", jp: "", color: "#203040", far: 18 }, { id: "b4", need: "east", big: 1, board: 4, at: [56.6, 5.4, 17.5], en: "", jp: "", color: "#203040", far: 18 },
  { id: "house", big: 1, at: [0.5, 8.6, -2.4], en: "TRADE HOUSE", jp: "交易所", color: "#f0c020", far: 60 },
  { id: "hall", big: 1, at: [0.5, 8.6, 28.6], en: "TOWN HALL", jp: "役場", color: "#4080ff", far: 60 }
];
var EC_IDS = {}, EC_AT = 0, EC_KEPT = "", EC_LOADED = false;      // EC_IDS: { mesh: spot, null = a bag of Coins }
function ecSpot(id) { return EC_SPOTS.filter(function (s) { return s.id === id; })[0]; }
function ecOpenNow(s) { return ecDone(s.need || "base"); }
function ecTag(id, text, color, px) { vmAll(id, "nameTagInfo", { backgroundColor: "rgba(10,14,20,0.75)", content: [{ str: text, style: { color: color, fontSize: px + "px", fontWeight: "700" } }] }); }
function ecBoard(s) {                                        // the price board of the Stock Exchange: 4 stocks, others after every change
  var L = stockAll(), q = L[(s.board - 1 + STOCK_STATE.version * 4) % L.length], c = stockChange(q.id); s.ver = STOCK_STATE.version;
  ecTag(s.mesh, q.jp + "  " + pfmt(stockPrice(q.id)) + "  " + (c < 0 ? "" : "+") + c + "%", c < 0 ? "#ff8a8a" : "#7dffa8", 24);
}
function ecHide(s) { if (s.mesh === undefined || s.mesh === null) return; delete EC_IDS[s.mesh]; vmDrop(s.mesh); s.mesh = null; }
function ecStream() {                                        // markers only where somebody is near
  var P = twDone() ? onlineIds().map(camPos).filter(function (p) { return !!p; }) : [], n = 0;
  EC_SPOTS.forEach(function (s) {
    var at = twDone() && [TW.x + s.at[0], TW.y + s.at[1], TW.z + s.at[2]], near = ecOpenNow(s) && P.some(function (p) { return camFar(p, at) < s.far; }) && (!PHONE_CROWD || ++n <= 4), w = s.big ? 0.12 : 0.24;
    if (!near) { ecHide(s); return; }
    if (s.board && s.mesh !== undefined && s.mesh !== null && s.ver !== STOCK_STATE.version) ecBoard(s);
    if (s.mesh !== undefined && s.mesh !== null) return;
    s.mesh = vmMesh("Box", { width: w, height: w, depth: w, diffuseColor: pColor(s.color), emissiveColor: pColor(s.color), hideDist: s.far + 6 }, at, at[1]);
    if (s.mesh === null) return;
    if (s.board) { EC_IDS[s.mesh] = s; ecBoard(s); vmAll(s.mesh, "canAttack", false); return; }
    EC_IDS[s.mesh] = s; ecTag(s.mesh, s.jp + " / " + s.en, "#ffffff", s.big ? 30 : 18); vmAll(s.mesh, "canAttack", false);
    if (!s.big) vmTap(s.mesh, "[開く / OPEN] " + s.jp);
  });
  var k = JSON.stringify(Object.keys(EC_IDS).concat(tuIds())); if (k !== EC_KEPT) { EC_KEPT = k; dbSetP(null, "eco_mesh", k); }
}
function ecoOpen(pid, app, st) {
  var ph = PHONES[pid];
  if (ph && ph.pc) { closePhone(pid, true); ph = null; }
  if (PD(pid).apps.indexOf(app) < 0) { PD(pid).apps.push(app); markDirty(pid); }
  if (!ph) openPhone(pid, app); else if (ph.app !== app) phoneOpenApp(pid, app);
  ph = PHONES[pid];
  if (!ph || ph.app !== app) return;                         // the language is asked first
  if (st) { ph.appState[app] = st; phoneRenderApp(ph); }
}
function ecoUse(pid, s) {
  if (s.id === "rtp") { rtpUse(pid); return; }
  var w = s.app === "cash" || s.id === "blozon" ? tuState(pid, s.app) : null;
  if (w) { ecoOpen(pid, s.app, w); if (ECO_GO[pid] === s.id) ecoGo(pid, null); return; }
  ecoOpen(pid, s.app, s.cat !== undefined ? { cat: BLOZON_CATS.length + s.cat, item: null } : s.st ? JSON.parse(JSON.stringify(s.st)) : null);
  if (ECO_GO[pid] === s.id) ecoGo(pid, null);
}
function ecClick(pid, x, y, z, eid) {
  var ph = PHONES[pid], now = Date.now(), s = null;
  if (ph && phoneGazeOn(ph)) return false;
  if (eid !== undefined && eid !== null) s = EC_IDS[eid];
  else if (twDone() && typeof x === "number") {
    x = Math.floor(x) - TW.x; y = Math.floor(y) - TW.y; z = Math.floor(z) - TW.z;
    s = EC_SPOTS.filter(function (q) { var b = q.box; return b && x >= b[0] && y >= b[1] && z >= b[2] && x <= b[3] && y <= b[4] && z <= b[5] && ecOpenNow(q); })[0];
  }
  if (!s || s.big) return false;
  if (now - (VM_CLICK[pid] || 0) < 400) return altEaten(pid, true);
  VM_CLICK[pid] = now; ecoUse(pid, s); altEaten(pid, true);
  return true;
}

// ---- Arrow to a place ------------------------------------------------------------------------------------------------
var ECO_GO = {}, ECO_ARROW = {};                             // chosen by the player: { player: place }, what is shown now
var EC_ELSE = { office: "co", hire: "co", staff: "co", ipo: "co", news: "guide", xch: "guide" };      // the building is not there (yet): this place instead
function ecoPlace(pid, id) {                                 // -> [x, y, z] or null
  var s, p, q; if (/^(ship|n):/.test(id)) { q = id.split(":"); if (q[0] === "ship") { p = shFind(+q[1]); return p && shPos(shLand(p)); } return shPos(/,/.test(q[1]) ? q[1] : +q[1]); } s = ecSpot(id);
  if (!twDone()) return TW ? [TW.x, TW.y + 1, TW.z] : null;
  if (s && !ecOpenNow(s) && EC_ELSE[id]) return ecoPlace(pid, EC_ELSE[id]);
  if (s && s.stand && ecOpenNow(s)) return [TW.x + s.stand[0], TW.y + s.stand[1] + 1, TW.z + s.stand[2]];
  if (id === "land") { p = twOwned(pid)[0] || null; if (!p) {      // the nearest one that can be paid, else the nearest of the cheap ones
    var me = camPos(pid) || [TW.x, 0, TW.z], far = 1e9, L = twSale(pid), most = Math.max(PD(pid).coins, Math.min.apply(null, L.map(twPrice)));
    L.forEach(function (w) { var c = twPost(w), f = Math.abs(c[0] - me[0]) + Math.abs(c[2] - me[2]); if (twPrice(w) <= most && f < far) { far = f; p = w; } });
  } if (!p) return null; q = twPost(p); return [q[0] + 0.5, q[1] + 1, q[2] + 0.5]; }
  if (id === "shop") return ecoPlace(pid, "land");
  return [TW.x, TW.y + 1, TW.z];
}
function ecoPlaceName(pid, id) { var s = /^ship/.test(id) && shFind(+id.slice(5)); if (s) return s.s > 2 ? tl(pid, "DESTINATION", "届け先") : tl(pid, "GOODS", "荷物"); if (/^n:/.test(id)) return tl(pid, "FACTORY", "工場"); s = ecSpot(id); return s ? tl(pid, s.en, s.jp) : id === "land" ? tl(pid, "LAND", "土地") : tl(pid, "SHOP", "お店"); }
function ecoGo(pid, id) { if (id) ECO_GO[pid] = id; else delete ECO_GO[pid]; ecoArrow(pid); }
function ecoArrow(pid) {
  var id = ECO_GO[pid], S = tuNow(pid), p = null, me = camPos(pid), name = "", k, b = ECO_BAGS.filter(function (x) { return x.o === snsWho(pid); })[0];
  if (id && !ecoPlace(pid, id)) { delete ECO_GO[pid]; id = null; }
  if (id && !/^ship/.test(id) && me && (p = ecoPlace(pid, id)) && camFar(me, p) < 3) { delete ECO_GO[pid]; if (!/^n:/.test(id)) ecoSay(pid, "You are there. Right click the block.", "到着しました。目の前のブロックを右クリックしてください。", "#80ff90"); id = p = null; }
  if (b) { p = [b.x, b.y + 0.5, b.z]; name = tl(pid, "Your Coins", "落としたコイン"); }
  else if (id) { p = p || ecoPlace(pid, id); name = ecoPlaceName(pid, id); }
  else if (S && S.at) { p = S.at; name = S.name; }
  tuShow(pid, S, p, id ? name : "");
  k = p ? p.map(Math.round).join() + name : "";
  if (typeof api.setDirectionArrow !== "function" || ECO_ARROW[pid] === k) return;
  ECO_ARROW[pid] = k;
  if (p) apiTry("setDirectionArrow", pid, "eco", p, name, true, { color: b ? "#ff8080" : "#ffe030", fontSize: "26px", fontWeight: "700" }); else apiTry("clearDirectionArrow", pid, "eco");
}

// ---- Into the callbacks of the phone ----------------------------------------------------------------------------------------
(function () {
  var C = PHONE_CB, cmd0 = C.playerCommand, chat0 = C.onPlayerChat, try0 = C.onPlayerAttemptAltAction, alt0 = C.onPlayerAltAction, click0 = C.onPlayerClick, tick0 = C.tick, leave0 = C.onPlayerLeave, close0 = C.onClose, join0 = C.onPlayerJoin;
  var VIEWS = { guide: "main", goal: "main", help: "how", req: "req", request: "req", job: "job", tax: "tax", box: "box", company: "co", loan: "loan", project: "fund", news: "news", staff: "staff", hiring: "board", board: "board", work: "work", listing: "ipo", ipo: "ipo", economy: "biz", level: "fun", auction: "auc", rent: "rent", contract: "ct", factory: "fact", use: "use", ship: "ship", transport: "ship", wholesale: "whole", credit: "loan", stock: "app:stock", stocks: "app:stock" };
  var cmd = function (pid, s) {
    var q = String(s).trim().replace(/^[\/!]/, "").toLowerCase().split(/\s+/)[0];
    if (q === "tutorial" || q === "tuto") { twLoad(); tuCommand(pid, String(s).trim().toLowerCase().split(/\s+/)[1]); return true; }
    if (!VIEWS.hasOwnProperty(q)) return false;
    twLoad(); vmLoad(); if (/^app:/.test(VIEWS[q])) ecoOpen(pid, VIEWS[q].slice(4)); else ecoOpen(pid, "eco", ecoFirst(pid, {}, VIEWS[q])); return true;
  };
  var hello = function (pid) { psafe(function () { var g = ecoG(pid); twLoad(); vmLoad(); ecoEventSay(pid); ecoGoalSay(pid); if (g.r !== 2 && TOWN.ON && !TOWN.LAND_ONLY) { g.r = 2; ecoGSave(pid); ecoSay(pid, "RULE: outside the town you can build and dig everywhere. Vending machines need your own land (/land), and only there your blocks are safe. In the town: buy a plot (yellow posts).", "ルール: 町の外では自由に建てたり掘ったりできます。自販機などを置くには自分の土地が必要です (/land)。買った土地のブロックは他の人に壊されません。町の中は黄色い柱の区画を買うと建築できます。", "#ffd860"); } if (ecoBoxCount(snsWho(pid))) ecoSay(pid, "Something waits in your box: /box", "受取ボックスに品物が届いています (/box)", "#80ff90"); }, null); };
  C.playerCommand = function (pid, c) { return cmd(pid, c) || cmd0(pid, c); };
  C.onPlayerChat = function (pid, msg, ch) {
    var w = PENDING_CHAT[pid];
    if (w && w.eco) { delete PENDING_CHAT[pid]; psafe(function () { ecoTyped(pid, w, msg); }, null); return false; }
    if (/^!/.test(String(msg).trim()) && cmd(pid, msg)) return false;
    return chat0(pid, msg, ch);
  };
  C.onPlayerAttemptAltAction = function (pid, x, y, z, b, eid) { if (psafe(function () { return ecClick(pid, x, y, z, eid); }, false)) return "preventAction"; return try0(pid, x, y, z, b, eid); };
  C.onPlayerClick = function (pid, alt, x, y, z, b, eid) {      // a code block also runs with the left button
    if (!alt && twDone() && typeof x === "number" && Math.floor(x) === TW.x + RTP_AT[0] && Math.floor(z) === TW.z + RTP_AT[2] && psafe(function () { return ecClick(pid, x, y, z, eid); }, false)) return;
    return click0(pid, alt, x, y, z, b, eid);
  };
  C.onPlayerAltAction = function (pid, x, y, z, b, eid) { if (psafe(function () { return ecClick(pid, x, y, z, eid); }, false)) return; return alt0(pid, x, y, z, b, eid); };
  C.onPlayerJoin = function (pid) { var r = join0(pid); psafe(function () { xmJoin(pid); }, null); if (langAsk(pid)) langFirst(pid, hello); else hello(pid); return r; };
  C.onAttemptKillPlayer = function (pid) { psafe(function () { ecoDying(pid); }, null); };
  C.onMobKilledPlayer = function (mob, pid) { psafe(function () { ecoDeath(pid, (ECO_DYING[pid] || {}).p); }, null); };
  C.onPlayerKilledOtherPlayer = function (by, pid) { psafe(function () { ecoDeath(pid, (ECO_DYING[pid] || {}).p); }, null); };
  C.tick = function (ms) {
    var r = tick0(ms), now = Date.now();
    psafe(function () {
      if (!EC_LOADED) { EC_LOADED = true; (dbGetJSON(null, "eco_mesh", null) || []).forEach(function (id) { if (!PMESH[id] && !VM_IDS[id] && !EC_IDS[id]) try { api.deleteMeshEntity(id); } catch (e) {} }); }      // left from an earlier run of the code
      ecBuildTick(now);
    }, null);
    psafe(function () { tuSeekTick(now); }, null); psafe(function () { rtpTick(now); }, null); psafe(function () { langFirstTick(now); }, null);
    if (now - EC_AT >= 250) { EC_AT = now; psafe(function () { tuMove(now); }, null); psafe(function () { var ids = onlineIds(); ecoBagTick(now, ids); ecStream(); }, null); }
    psafe(function () { ecoTick(now); }, null);
    return r;
  };
  C.onPlayerLeave = function (pid) { delete ECO_GO[pid]; delete ECO_ARROW[pid]; delete ECO_DYING[pid]; delete CO_INV[pid]; lbLeave(pid); tuEnd(pid); delete LANG_WAIT[pid]; psafe(function () { rtpLeave(pid); }, null); psafe(function () { xmBag(pid); }, null); return leave0(pid); };
  C.onClose = function () { psafe(xmSave, null); psafe(function () { ecoBagsBack(); EC_SPOTS.forEach(ecHide); Object.keys(TU).forEach(tuHide); dbSetP(null, "eco_mesh", "[]"); if (TW && twDone() && (TW.i || TG_JOB || TW.d === 1)) twSave(); }, null); return close0(); };
})();
