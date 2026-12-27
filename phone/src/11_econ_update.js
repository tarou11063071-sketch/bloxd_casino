// ============================================================================
// 11_econ_update.js  -  A town that stands already: only what is different is built
// ----------------------------------------------------------------------------
// ecUp: tile by tile (9 x 9) every block of the plan is compared with the block in the world. Same: nothing happens. Different: this block is set.
//   What stands there but is not in the plan any more goes away, only on ground of the town (ecFlatOk), never on a sold plot, no house on a plot that is for sale, and never where players have built around the town
//   Used when EC_REV goes up, for a town that was found (ecAdopt), and to go on with a part that was being built when the server stopped
//   TW.k: the plots themselves have moved (twOld): then all plots that are for sale are emptied
// ecAdopt: a new lobby of a custom game has the map with the town in it, but no saved data. The town is recognised by its blocks and taken over, so no second one is built
// ============================================================================
var EC_UP = null, EC_TRY = false;
function ecSame(a, w) { return a.split("|")[0] === w.split("|")[0] && (a.indexOf("|") < 0 || w.indexOf("|") < 0 || /top/.test(a) === /top/.test(w)); }
function ecUpStart(name, all) {
  var P = arPlan(name), A = [ecFlatArea(name)], Q = [], x, z, B = [1e9, 1e9, -1e9, -1e9], k, add = function (s) { var a = ecFlatArea(s); if (a) { A.push(a); P.push([a[0], 1, a[1], a[2], EC_HIGH, a[3], "Air"]); } P = P.concat(arPlan(s)); };      // in the order in which they were built
  if (all) {
    EC_STAGE.slice(1, TW.e).forEach(function (s) { if (s !== "south" || TW.d === 2) add(s); });
    for (k in AR_PARTS) if ((TW.m || {})[k] === 1) add(k);
  }
  A = A.filter(function (a) { return !!a; });
  A.concat(P.map(function (o) { return [o[0], o[2], o[3], o[5]]; })).forEach(function (a) { B = [Math.min(B[0], a[0]), Math.min(B[1], a[1]), Math.max(B[2], a[2]), Math.max(B[3], a[3])]; });
  TW_PLOTS.forEach(function (p) {                            // edges and posts of what is for sale (twMark)
    if (TW_OWN[p.n]) return;
    var q = twPost(p), a = p.x + twW(p) - 1, b = p.z + twD(p) - 1;
    [[p.x, p.z, a, p.z], [p.x, b, a, b], [p.x, p.z, p.x, b], [a, p.z, a, b]].forEach(function (e) { P.push([e[0], 0, e[1], e[2], 0, e[3], "White Concrete"]); });
    P.push([q[0] - TW.x, 1, q[2] - TW.z, q[0] - TW.x, 2, q[2] - TW.z, "Yellow Concrete"]);
  });
  P.push([RTP_AT[0], 1, RTP_AT[2], RTP_AT[0], 3, RTP_AT[2], null]);      // null: left as it is (13_econ_rtp.js)
  for (z = B[1]; z <= B[3]; z += 9) for (x = B[0]; x <= B[2]; x += 9) Q.push([x, z, Math.min(B[2], x + 8), Math.min(B[3], z + 8), 0]);
  EC_UP = { name: name, P: P, A: A, Q: Q, W: null, k: 0, D: [], L: [], n: 0, wait: 0 };
}
function ecUpStep(now) {                                     // true: still at work
  var J = EC_UP, n = 0, q, w, x, y, z, b, c, o, v, free, solid, plot, E;
  if (now < J.wait) return true;
  while ((J.Q.length || J.L.length) && n < TOWN.LOOK_ALL && !camNearLimit()) {
    if (J.L.length) {
      o = J.L[0]; v = (o[3] - o[0] + 1) * (o[5] - o[2] + 1); n += 4 + v;
      if (!twSet(TW.x + o[0], TW.y + o[1], TW.z + o[2], TW.x + o[3], TW.y + o[4], TW.z + o[5], o[6]) && twAgain("update: " + o[6])) return true;
      TW_FAIL = 0; J.L.shift(); continue;
    }
    q = J.Q[0]; w = q[2] - q[0] + 1;
    if (!J.W) {                                              // what has to be in this tile: W[column][height]
      J.W = []; J.k = 0; J.D = [];
      J.P.forEach(function (o) {
        for (var z = Math.max(q[1], o[2]); z <= Math.min(q[3], o[5]); z++) for (var x = Math.max(q[0], o[0]); x <= Math.min(q[2], o[3]); x++) { var k = (z - q[1]) * w + x - q[0], c = J.W[k] = J.W[k] || {}; for (var y = o[1]; y <= o[4]; y++) c[y] = o[6]; }
      });
    }
    if (J.k < w * (q[3] - q[1] + 1)) {                       // compare one column
      x = q[0] + J.k % w; z = q[1] + Math.floor(J.k / w); c = J.W[J.k] || {}; solid = false;
      plot = TW_PLOTS.filter(function (p) { return twAt(p, x, z); })[0]; if (plot && TW_OWN[plot.n]) { J.k++; continue; }
      free = J.A.some(function (a) { return x >= a[0] && x <= a[2] && z >= a[1] && z <= a[3]; }) && ecFlatOk(x, z);
      for (y = 60; y > -EC_DEEP; y--) {
        v = c[y]; if (v === null || v === undefined && (!free || y > EC_HIGH || solid)) continue;
        b = blockAt(TW.x + x, TW.y + y, TW.z + z); n++; o = b.split("|")[0];
        if (/^unloaded$/i.test(o)) { J.W = null; J.Q.push(J.Q.shift()); J.wait = now + 1000; return true; }      // nobody is near: this tile later
        if (v === undefined) {
          if (plot && !TW.k && !TW_SOFT.test(o)) { solid = y < 0; continue; }      // a plot that is for sale: trees go, a house that somebody has left there stays
          if (y > 0) v = "Air";
          else if (/water|lava/i.test(o) || TW_SOFT.test(o) && o !== "Grass Block" || !y && TW_MADE.test(o)) v = y ? "Dirt" : "Grass Block";
          else { solid = y < 0; continue; }
        }
        if (!ecSame(b || "Air", v)) J.D.push([x, y, z, x, y, z, v]);
      }
      J.k++; continue;
    }
    E = {}; J.D.sort(function (a, b) { return a[1] - b[1] || a[2] - b[2] || a[0] - b[0]; });      // from below; the same side by side becomes one box
    J.D.forEach(function (o) { var p = J.L[J.L.length - 1]; if (p && p[6] === o[6] && p[1] === o[1] && p[2] === o[2] && p[3] === o[0] - 1) p[3] = o[0]; else J.L.push(o); });
    J.L = J.L.filter(function (o) { var k = [o[0], o[1], o[3], o[6]].join(), p = E[k]; if (p && p[5] === o[2] - 1) { p[5] = o[2]; return false; } E[k] = o; return true; });
    J.W = null; if (!q[4]) J.n += J.D.length;
    if (!J.D.length || ++q[4] > 2) J.Q.shift();                // looked at again: did the game take it?
  }
  return J.Q.length + J.L.length > 0;
}
function ecMatch(P, most) {                                  // how much of a plan stands in the world: 0 - 1
  var L = P.solid = P.solid || P.filter(function (o) { return !/^(Air|Grass Block|Water)$/.test(o[6]); }), s = Math.max(1, Math.floor(L.length / most)), i, n = 0, all = 0, o;
  for (i = 0; i < L.length; i += s) { o = L[i]; all++; if (ecSame(blockAt(TW.x + o[3], TW.y + o[4], TW.z + o[5]), o[6])) n++; }
  return n / all;
}
// The saved data can be older than the town (they could not be written): what stands there counts, else it would be taken for houses of players, without protection and not for sale
var EC_SEEN = 0, EC_SCAN = null;                             // 0: not looked yet, else the time of the next look. EC_SCAN: this look, one part of the town per tick
function ecStands(now) {                                     // false: wait, nobody is near or it is still looking
  var k, a, i, x, z, J = EC_SCAN, first = !EC_SEEN;
  if (now < EC_SEEN || !first && TW.j) { EC_SCAN = null; return true; }
  if (apiTry("isBlockInLoadedChunk", TW.x, TW.y, TW.z) === false || apiTry("isBlockInLoadedChunk", TW.x - 20, TW.y, TW.z + 20) === false) return !first;
  if (!J) J = EC_SCAN = { L: (TW.e || !first ? [] : ["base", "farm", "smith", "bank", "south"]).concat(Object.keys(AR_PARTS)), n: 0 };
  TW.m = TW.m || {};
  if (J.L.length) {
    k = J.L.shift(); i = EC_STAGE.indexOf(k); a = (TW.m[k] !== 1 && (TW.m[k] !== 0 || first)) && (i < 0 ? !!TW.e : (TW.e || 0) === i);
    if (a && ecMatch(arPlan(k), i ? 50 : 100) > 0.6) { J.n++; if (i < 0) TW.m[k] = 1; else { TW.e = i + 1; if (k === "south") TW.d = 2; } }
    return !first;
  }
  if (first && TW.g) { TW.g = TW.g.replace(/2/g, "0"); for (k in TW.m) if (TW.m[k] === 2) delete TW.m[k]; TG_AT = 0; }      // what was left alone is looked at again
  for (k in TW.m) if (TW.m[k] === 1 && TW.g && (a = AR_PARTS[k])) for (i = 0; i < TW.g.length; i++) {
    x = -TG.X - TG.S + i % TG_NX * TG.T; z = TG.Z0 - TG.S + Math.floor(i / TG_NX) * TG.T;
    if (TW.g.charAt(i) !== "1" && x <= a[2] && x + 8 >= a[0] && z <= a[3] && z + 8 >= a[1]) { TW.g = TW.g.slice(0, i) + "1" + TW.g.slice(i + 1); J.n++; }
  }
  if (J.n) { TW.r = 0; TW.j = null; TW.i = 0; EC_OPS = EC_FLAT = EC_UP = TG_JOB = null; ecoSouth(); ecoHomes(); twSave(); }      // compared once with the plan
  EC_SCAN = null; EC_SEEN = now + 15000; return true;
}
function ecOurs(i) {                                         // a tile of the ground with something that is built: is it a part of the town?
  var x = -TG.X - TG.S + i % TG_NX * TG.T, z = TG.Z0 - TG.S + Math.floor(i / TG_NX) * TG.T;
  return ["base", "south"].concat(Object.keys(AR_PARTS)).some(function (k) {
    var P; if (k === "base" ? !TW.e : k === "south" ? TW.d !== 2 : !TW.e) return false;
    P = arPlan(k).filter(function (o) { return o[4] >= 0 && o[0] <= x + 8 && o[3] >= x && o[2] <= z + 8 && o[5] >= z && !/^(Air|Grass Block|Water)$/.test(o[6]); });
    return P.length > 0 && ecMatch(P, 60) > 0.6;
  });
}
function ecAdopt(x, z, y0) {
  var P, y, k, i, a, b, ok = false; EC_TRY = true;           // still true in the next tick: this one was broken off (twTick)
  TW = { x: x, y: y0, z: z, n: -1, e: 1, r: 0, b: 1, m: {}, g: "", i: 0 }; P = arPlan("base");
  for (y = y0 + 40; y > y0 - 60 && !ok; y--) { TW.y = y; ok = ecMatch(P, 9) > 0.3 && ecMatch(P, 150) > 0.6; }
  if (!ok) { TW = null; return EC_TRY = false; }
  while (TW.e < 4 && ecMatch(arPlan(EC_STAGE[TW.e]), 40) > 0.6) TW.e++;
  if (TW.e === 4 && ecMatch(arPlan("south"), 40) > 0.6) { TW.e = 5; TW.d = 2; }
  for (k in AR_PARTS) if (ecMatch(arPlan(k), 60) > 0.6) TW.m[k] = 1;
  for (i = 0; i < TG_NX * TG_NZ; i++) {                      // ground with parts of the town is known. The rest is looked at (tgTick): what others have built there stays
    a = -TG.X - TG.S + i % TG_NX * TG.T; b = TG.Z0 - TG.S + Math.floor(i / TG_NX) * TG.T; y = "0";
    for (k in TW.m) { P = AR_PARTS[k]; if (a <= P[2] && a + 8 >= P[0] && b <= P[3] && b + 8 >= P[1]) y = "1"; }
    TW.g += y;
  }
  if (TW.e > 1 && ecoLevel() < TW.e - 1) { ecoFund().t = ECO.FUND[TW.e - 2]; ecoFundAdd(1); }
  EC_TRY = false; twSave(); twSpot(); ecoSouth(); ecoHomes(); return true;
}
