// ============================================================================
// 13_econ_seek.js  -  Where is it? Looks for a real tree, a field or an ore near the player, the tutorial points its arrow at it
//   tuGather(pid, item): { at, name, en, jp, tip, tipJp, up } for the tutorial. Looks around in small steps (tuSeekTick), nearest first
//   Never in the town or on land that somebody owns. Ores only if they can be seen (air beside them): nobody gets to know what is hidden in the stone
// ============================================================================
var TU_SEEK = {}, TU_READS = 500, TU_FAR = 112, TU_RING = null, TU_CUBE = null;      // TU_SEEK: { player: { item, last, J: job, hit: { p, up }, none: [x, z, time] } }
var TU_SRC = {                                               // item: [kind, blocks, height where it is found]
  "Maple Log": ["tree", /^(Fruity |Autumn )?Maple Leaves$/, "Maple Log"],
  "Wheat": ["crop", /^Wheat$/], "Corn": ["crop", /^Corn Plant$/], "Carrot": ["crop", /^Carrot Plant$/],
  "Coal": ["ore", /^(Pure )?Coal Ore$/, 0], "Copper Bar": ["ore", /^(Pure )?Copper Ore$/, 0, 1], "Raw Iron": ["ore", /^(Pure )?Iron Ore$/, -20], "Iron Bar": ["ore", /^(Pure )?Iron Ore$/, -20, 1],
  "Raw Gold": ["ore", /^(Pure )?Gold Ore$/, -85], "Gold Bar": ["ore", /^(Pure )?Gold Ore$/, -85, 1], "Diamond": ["ore", /^(Pure )?Diamond Ore$/, -88], "Moonstone": ["ore", /^(Pure )?Moonstone Ore$/, -85]
};
function tuName(x, y, z) { return blockAt(x, y, z).split("|")[0]; }
// The whole town with its slope and 2 blocks more, at every height: also under it, and where something was left alone
function tuTown(x, z) { return !!TW && Math.abs(x - TW.x) <= TG.X + TG.S + 2 && z - TW.z >= TG.Z0 - TG.S - 2 && z - TW.z <= TG.Z1 + TG.S + 2; }
function tuOff(x, z) { var p; return tuTown(x, z) || !!(p = twPlotAt(x, z)) && !!TW_OWN[p.n]; }      // not there
function tuInTown(p) { return tuTown(p[0], p[2]); }
function tuExit(me) {                                        // the nearest way out of the town
  var x = me[0] - TW.x, z = me[2] - TW.z, a = TG.X + TG.S + 4, b = TG.Z1 + TG.S + 4, c = TG.Z0 - TG.S - 4, L = [[a - x, a, z], [x + a, -a, z], [b - z, x, b], [z - c, x, c]].sort(function (p, q) { return p[0] - q[0]; })[0];
  return [TW.x + Math.round(L[1]) + 0.5, TW.y + 1, TW.z + Math.round(L[2]) + 0.5];
}
function tuSeekNew(me, src) {
  var a, b, c;
  if (!TU_RING) {
    TU_RING = []; for (a = -TU_FAR; a <= TU_FAR; a += 4) for (b = -TU_FAR; b <= TU_FAR; b += 4) if (a * a + b * b <= TU_FAR * TU_FAR) TU_RING.push([a, b, a * a + b * b]); TU_RING.sort(function (p, q) { return p[2] - q[2]; });
    TU_CUBE = []; for (a = -14; a <= 14; a++) for (b = -14; b <= 14; b++) for (c = -8; c <= 8; c++) TU_CUBE.push([a, b, a * a + b * b + c * c, c]); TU_CUBE.sort(function (p, q) { return p[2] - q[2]; });
  }
  return { x: Math.floor(me[0]), y: Math.floor(me[1]), z: Math.floor(me[2]), g: Math.max(Math.floor(me[1]), TW.y), i: 0, src: src };
}
function tuTrunk(x, y, z, log) {                             // under these leaves: the trunk -> { p: its lowest block, up: height of the tree }
  var a, b, d, h, q;
  for (d = 0; d <= 8; d++) for (a = -3; a <= 3; a++) for (b = -3; b <= 3; b++) {
    if (tuName(x + a, y - d, z + b) !== log) continue;
    for (h = y - d; h > y - 40 && tuName(x + a, h - 1, z + b) === log; h--);
    q = tuName(x + a, h - 1, z + b); if (/^(Air|)$/.test(q) || /Leaves/.test(q) || tuOff(x + a, z + b)) continue;      // a branch in the air
    return { p: [x + a, h, z + b], up: Math.max(2, y - h + 2) };
  }
  return null;
}
function tuSeekStep(J, most) {                               // -> { p, up } | null: not there | undefined: still looking
  var n = 0, L = J.src[0] === "ore" ? TU_CUBE : TU_RING, q, x, y, z, b, k, h;
  while (J.i < L.length && n < most && !camNearLimit()) {
    q = L[J.i++]; x = J.x + q[0]; z = J.z + q[1];
    if (J.src[0] === "ore") {
      y = J.y + q[3]; b = tuName(x, y, z); n++;
      if (J.src[1].test(b) && !tuOff(x, z) && [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].some(function (d) { return tuName(x + d[0], y + d[1], z + d[2]) === "Air"; })) return { p: [x, y, z], up: 0 };
      continue;
    }
    if (tuOff(x, z)) { n++; continue; }
    y = J.g + 16;
    for (k = 0; k < 4 && !/^(Air|)$/.test(b = tuName(x, y, z)) && !/^unloaded$/i.test(b); k++) { y += 16; n++; }
    for (k = 0; k < 90; k++, y--) { b = tuName(x, y, z); n++; if (!/^(Air|)$/.test(b)) break; }
    if (k === 90 || /^unloaded$/i.test(b)) continue;
    if (J.src[0] === "tree" && (J.src[1].test(b) || b === J.src[2])) { n += 200; h = tuTrunk(x, y, z, J.src[2]); if (h) return h; }
    else if (J.src[0] === "crop" && J.src[1].test(b)) return { p: [x, y, z], up: 0 };
    if (!TW_SOFT.test(b)) J.g = y;
  }
  return J.i < L.length ? undefined : null;
}
function tuStill(src, h) {                                   // is it still there? Of a tree the next log above will do
  var i, p = h.p, b;
  for (i = 0; i < (src[0] === "tree" ? Math.max(8, h.up) : 1); i++) {
    b = tuName(p[0], p[1] + i, p[2]);
    if (/^unloaded$/i.test(b)) return true;                  // too far to see: walk on
    if (src[0] === "tree" ? b === src[2] : src[1].test(b)) { h.p = [p[0], p[1] + i, p[2]]; h.up = Math.max(1, h.up - i); return true; }
  }
  return false;
}
function tuSeekTick(now) {                                   // every tick
  var L = [], k, s, me, h;
  for (k in TU_SEEK) { s = TU_SEEK[k]; if (now - s.last > 4000 || !TU[k]) delete TU_SEEK[k]; else if (s.J) L.push(k); }
  L.forEach(function (pid) {
    s = TU_SEEK[pid]; h = tuSeekStep(s.J, Math.ceil(TU_READS / L.length)); if (h === undefined) return;
    me = camPos(pid) || [0, 0, 0]; s.J = null; if (h) s.hit = h; else s.none = [me[0], me[2], now];
  });
}
function tuGather(pid, item) {
  var src = TU_SRC[item], me = camPos(pid), s = TU_SEEK[pid], now = Date.now(), name = ecoName(pid, item), tree = src && src[0] === "tree", ore = src && src[0] === "ore", S, d, y;
  if (!me) return { at: null, press: [], name: name };
  if (!s || s.item !== item) s = TU_SEEK[pid] = { item: item, J: null, hit: null, none: null };
  s.last = now;
  if (src && s.hit && (camFar(me, s.hit.p) > TU_FAR * 1.6 || tuOff(s.hit.p[0], s.hit.p[2]) || !tuStill(src, s.hit))) s.hit = null;
  if (src && !s.hit && !s.J && !(ore && tuInTown(me)) && (!s.none || Math.abs(me[0] - s.none[0]) + Math.abs(me[2] - s.none[1]) > (ore ? 8 : 24) || now - s.none[2] > 20000)) s.J = tuSeekNew(me, src);
  if (s.hit) {
    d = s.hit.p; S = { at: [d[0] + 0.5, d[1], d[2] + 0.5], up: s.hit.up, name: tree ? tl(pid, "MAPLE TREE", "メープルの木") : name };
    S.tip = tree ? "Cut the trunk of the tree" : ore ? "Dig the ore with a pickaxe" : "Harvest it"; S.tipJp = tree ? "この木の幹を切ろう" : ore ? "つるはしで鉱石を掘ろう" : "ここで収穫しよう";
  } else if (tuInTown(me)) S = { at: tuExit(me), name: tl(pid, "OUT OF THE TOWN", "町の外"), tip: "", tipJp: "" };
  else {
    y = src && src[2]; S = { at: null, name: name };
    S.tip = tree ? s.none && !s.J ? "No maple tree near. Walk on" : "Looking for a tree near you" : ore ? me[1] > y + 10 ? "Dig down or find a cave, to a height of about y " + y : "Look around here for the ore" : s.none && !s.J ? "No field near. Plant seeds on your land, or walk on" : "Looking for a field near you";
    S.tipJp = tree ? s.none && !s.J ? "近くにメープルの木がありません。もう少し歩こう" : "近くのメープルの木を探しています" : ore ? me[1] > y + 10 ? "洞窟を探すか、高さ y " + y + " くらいまで掘ろう" : "このあたりで鉱石を探そう" : s.none && !s.J ? "近くに畑がありません。種を植えるか、もう少し歩こう" : "近くの畑を探しています";
  }
  if (src && src[3]) { S.tip += " (then smelt it in a furnace)"; S.tipJp += "（かまどで焼く）"; }
  S.press = [];
  return S;
}
