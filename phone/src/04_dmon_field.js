// ============================================================================
// 04_dmon_field.js  -  BLOKEMON: walking through the world, talking, trainers who see you, things to find, story
// ----------------------------------------------------------------------------
//   Saved: G.at [map, x, y, looks to 0 up 1 down 2 left 3 right], G.rt [map, x, y] in front of the door it went in, G.fl one number for every map (bit n = person n is beaten,
//          bit 12 13 = thing a b was taken), G.q step of the story (1 = start), G.fa the farthest area it was in, G.hi {number: how many} things to hold
//   On the screen: V.go direction it walks on, V.path fields still to walk (after a click on the map), V.say { who, L pages, i, then }, V.run { person that comes, ... }
// ============================================================================
var BM_TILE = 0.055, BM_TOPY = 0.458, BM_STEP = 170, BM_DIR = { u: 0, d: 1, l: 2, r: 3 }, BM_DX = [0, 0, -1, 1], BM_DY = [-1, 1, 0, 0], BM_BOXES = {}, BM_LINK = null;
function bmGrid(m) { return BM_MAPS[m].split("/"); }
function bmCh(m, x, y) { var r = BM_MAPS[m].split("/")[y]; return r && r.charAt(x) || ""; }
function bmTx(x) { return (x - 5) * BM_TILE; }
function bmTy(y) { return BM_TOPY - y * BM_TILE; }
function bmFl(G, m, i) { return !!(G.fl[m] >> i & 1); }
function bmSet(G, m, i) { G.fl[m] |= 1 << i; }
function bmAreaOf(m) { return m > 24 ? 8 : Math.floor(m / 3); }
function bmTurnTo(d) { return [1, 0, 3, 2][d]; }
function bmWay(m, d) {                                        // the map on the other side of an edge, -1 = none
  var i, q;
  if (!BM_LINK) { BM_LINK = {}; BM_WAYS.split(",").forEach(function (w) { var q = w.match(/(\d+)(\w)(\d+)/), k = BM_DIR[q[2]]; BM_LINK[q[1] + "_" + k] = Number(q[3]); BM_LINK[q[3] + "_" + bmTurnTo(k)] = Number(q[1]); }); }
  q = BM_LINK[m + "_" + d]; return q === undefined ? -1 : q;
}
function bmFields(G) {                                        // an older saved game gets its place in the world
  var a, i;
  if (Array.isArray(G.at) && BM_MAPS[G.at[0]] && Array.isArray(G.fl)) { while (G.fl.length < BM_MAPS.length) G.fl.push(0); return; }
  G.fl = BM_MAPS.map(function () { return 0; }); G.q = Math.min(8, G.b + 1); G.fa = G.a; G.hi = G.hi || {};
  for (a = 0; a < 8; a++) {
    if (a < G.b) bmSet(G, a * 3 + 2, 1);
    for (i = 0; i < Math.min(3, G.tr[a]); i++) bmWho(a, i, G);
  }
  bmPut(G, Math.min(8, G.a));
}
function bmWho(a, n, G) {                                     // trainer n of an area: is marked as beaten, or (without G) how many there are
  var m, i, q;
  for (m = a * 3; m < a * 3 + 3; m++) for (i = 0; i < (BM_PEOPLE[m] || []).length; i++) { q = (BM_PEOPLE[m][i] || "").split("|"); if (q[2] === "t" && Number(q[3]) === n) bmSet(G, m, i); }
}
function bmDoor(m, c) {                                       // the field in front of the door of a building, [x, y] or null
  var R = bmGrid(m), y, x;
  for (y = 0; y < 11; y++) for (x = 1; x < 10; x++) if (R[y].substr(x - 1, 3) === c + c + c && (R[y + 1] || "").charAt(x) !== c) return [x, y + 1];
  return null;
}
function bmPut(G, a) { var q = a > 7 ? [5, 9] : bmDoor(a * 3, "C"); G.at = [a * 3, q[0], q[1], 1]; G.rt = null; G.a = a; G.fa = Math.max(G.fa || 0, a); }      // in front of the Center
function bmGone(G, m, i) {                                    // people who are not there (any more)
  var p = BM_PEOPLE[m] && BM_PEOPLE[m][i], q;
  if (!p) return true;
  q = p.split("|");
  if (q[2] === "e") return bmFl(G, m, i) && !(m === 34 && G.q < 9) || G.q >= 9 && m > 31;
  if (q[2] === "g") return q[3] === "L" ? G.lg > 0 : G.b > bmAreaOf(m);
  if (q[2] === "m") return bmFl(G, m, i) || G.dx.charAt(q[0]) === "2" || Number(q[0]) > 97 && Number(q[0]) < 99 && G.q < 9;
  if (q[2] === "l") return G.a === 7 && G.q < 9;
  return false;
}
function bmHere(G, x, y) {                                    // number of the person on this field, -1 = nobody
  var m = G.at[0], k = bmCh(m, x, y);
  return k >= "0" && k <= "9" && !bmGone(G, m, Number(k)) ? Number(k) : -1;
}
function bmLies(G, x, y) { var k = "ab".indexOf(bmCh(G.at[0], x, y) || "-"); return k >= 0 && !bmFl(G, G.at[0], 12 + k) && BM_FINDS[G.at[0]] ? k : -1; }
function bmFree(G, x, y) {
  var c = bmCh(G.at[0], x, y);
  return !!c && !/[TRW#=BPNsCSGHMLVX]/.test(c) && bmHere(G, x, y) < 0 && bmLies(G, x, y) < 0;
}
function bmDoorAt(G, x, y) {                                  // the letter of the building whose door is here
  var m = G.at[0], c = bmCh(m, x, y);
  return BM_DOORS[c] && bmCh(m, x - 1, y) === c && bmCh(m, x + 1, y) === c && bmCh(m, x, y + 1) !== c ? c : "";
}
// ---- Walking ----------------------------------------------------------------------------------------------------------------
function bmStep(ui, G, V, d) {                                // one field. false = something is in the way
  var P = G.at, x = P[1] + BM_DX[d], y = P[2] + BM_DY[d], c, m, i, k, best;
  P[3] = d; V.half = null;
  if (x < 0 || y < 0 || x > 10 || y > 10) {                   // to the next map: on the nearest free field of its edge
    m = bmWay(P[0], d); if (m < 0) return false;
    k = d < 2 ? P[1] : P[2]; best = -1;
    for (i = 0; i < 11; i++) if (!/[TRW#]/.test(bmCh(m, d < 2 ? i : d === 2 ? 10 : 0, d < 2 ? d ? 0 : 10 : i)) && (best < 0 || Math.abs(i - k) < Math.abs(best - k))) best = i;
    if (best < 0) return false;
    P[0] = m; P[1] = d < 2 ? best : d === 2 ? 10 : 0; P[2] = d < 2 ? d ? 0 : 10 : best;
    bmArrive(ui, G, V); return true;
  }
  c = d === 0 && bmDoorAt(G, x, y);
  if (c) { V.go = -1; V.path = null; bmInto(ui, G, V, c); return true; }
  if (!bmFree(G, x, y)) return false;
  P[1] = x; P[2] = y; V.steps = (V.steps || 0) + 1; V.half = [-BM_DX[d] / 2, -BM_DY[d] / 2];
  if (bmCh(P[0], x, y) === "x") { V.go = -1; V.path = null; bmOut(ui, G, V); }
  return true;
}
function bmArrive(ui, G, V) {                                 // on another map
  var m = G.at[0], a;
  V.quiet = 3; if (m > 25) return;
  a = bmAreaOf(m);
  if (a !== G.a || V.name === undefined) { G.a = a; V.go = -1; G.fa = Math.max(G.fa || 0, a); V.toast = { x: BM_AREAS[a].n, at: Date.now() }; }
  V.name = a; bmSave(ui.pid);
}
function bmInto(ui, G, V, c) {
  var m = BM_DOORS[c][0];
  if (c === "V") { if (G.b < BM_GYMS) bmTalk(V, null, [["The door is closed. A sign says: only with 8 badges!", "とびらは しまっている。「バッジ 8つを 集めた者だけが 入れます」"]]); else { bmHeal(G); V.view = "league"; } return; }
  if (c === "X" && G.q < 8) { bmTalk(V, null, [["It is much too hot in there.", "中は 熱すぎて 入れない..."]]); return; }
  G.rt = [G.at[0], G.at[1], G.at[2]]; G.at = [m, 5, 7, 0]; gSound(ui, "chestOpen", 0.25); V.quiet = 2; bmSave(ui.pid);
}
function bmOut(ui, G, V) { var r = G.rt || [G.a * 3, 5, 5]; G.at = [r[0], r[1], r[2], 1]; G.rt = null; gSound(ui, "chestClose", 0.25); V.quiet = 2; bmSave(ui.pid); }
function bmRoute(G, x, y) {                                   // the shortest way to a field, or beside it: [directions]
  var S = {}, Q = [[G.at[1], G.at[2]]], i, d, p, a, b, k, end = null, near = null, L = [];
  S[G.at[1] + "," + G.at[2]] = -1;
  for (i = 0; i < Q.length && !end; i++) {
    p = Q[i];
    if (p[0] === x && p[1] === y) { end = p; break; }
    k = Math.abs(p[0] - x) + Math.abs(p[1] - y); if (!near && (k === 1 || k === 2 && (p[0] === x || p[1] === y) && bmCh(G.at[0], (p[0] + x) / 2, (p[1] + y) / 2) === "=")) near = p;      // also over a counter
    for (d = 0; d < 4; d++) { a = p[0] + BM_DX[d]; b = p[1] + BM_DY[d]; k = a + "," + b; if (S[k] === undefined && (bmFree(G, a, b) || a === x && b === y && !d && bmDoorAt(G, a, b))) { S[k] = d; Q.push([a, b]); } }
  }
  if (!end && near) { end = near; L.push(x > near[0] ? 3 : x < near[0] ? 2 : y > near[1] ? 1 : 0); }
  if (!end) return null;
  p = end; while ((d = S[p[0] + "," + p[1]]) >= 0) { L.unshift(d); p = [p[0] - BM_DX[d], p[1] - BM_DY[d]]; }
  return L;
}
function bmHeal(G) { G.P.forEach(bmFull); }
function bmGo(ui, G, V, now) {                                // every tick while the field is on the screen: the next step
  var d, ok, P = G.at, r;
  if (V.keys) bmKeys(ui, G, V);
  if (V.say || V.come) { V.go = -1; V.path = null; if (V.come && now >= V.come.next) { bmComes(ui, G, V, now); return true; } return false; }
  if (V.half && now >= V.stepAt - BM_STEP * 0.55) { V.half = null; return true; }
  if (now < (V.stepAt || 0)) return false;
  d = V.path && V.path.length ? V.path.shift() : V.go;
  if (!(d >= 0)) { V.path = null; if (V.walk) { V.walk = false; return true; } return false; }
  r = P[0]; ok = bmStep(ui, G, V, d); V.stepAt = now + BM_STEP; V.walk = true;
  if (!ok) {
    if (V.path && !V.path.length && V.hit) { V.hit = false; V.path = null; V.go = -1; bmLook(ui, G, V); return true; }      // it went to somebody to talk
    V.go = -1; V.path = null; return true;
  }
  if (V.view !== "field" || V.say) return true;
  if (r !== G.at[0]) { if (V.path) V.path = null; bmSeen(ui, G, V, now); return true; }
  if (V.steps % 2) gSound(ui, bmCh(P[0], P[1], P[2]) === "w" ? "grass1" : "rpgFootstep02", 0.12);
  if (bmSeen(ui, G, V, now)) return true;
  if (V.quiet > 0) V.quiet--;
  else if (bmCh(P[0], P[1], P[2]) === "w" && Math.random() < 0.13) { V.go = -1; V.path = null; V.quiet = 4; bmGrass(ui, G, V); }
  return true;
}
function bmKeys(ui, G, V) {                                   // the player walks with the keys: the body moves a little, that is the direction
  var p = psafe(function () { return api.getPosition(ui.pid); }, null), f = psafe(function () { return api.getPlayerFacingInfo(ui.pid); }, null), o = V.keyAt, dx, dz, D, a, b;
  if (!p || !f || !f.dir) return;
  V.keyAt = p; if (!o) return;
  dx = p[0] - o[0]; dz = p[2] - o[2];
  if (dx * dx + dz * dz < 0.00002) { if (V.byKey) { V.byKey = false; V.go = -1; } return; }
  D = Math.sqrt(f.dir[0] * f.dir[0] + f.dir[2] * f.dir[2]) || 1; a = (dx * f.dir[0] + dz * f.dir[2]) / D; b = (dx * f.dir[2] - dz * f.dir[0]) / D;
  V.go = Math.abs(a) > Math.abs(b) ? a > 0 ? 0 : 1 : b > 0 ? 3 : 2; V.path = null; V.byKey = true;
}
function bmKeysOn(pid, on) {                                  // slow feet while the keys move the hero on the screen
  var V = bmV(pid);
  if (!!V.keys === !!on) return;
  psafe(function () { if (on) { V.speed = api.getClientOption(pid, "speedMultiplier"); if (!(V.speed > 0.1)) V.speed = 1; api.setClientOption(pid, "speedMultiplier", 0.1); } else api.setClientOption(pid, "speedMultiplier", V.speed || 1); }, null);
  V.keys = !!on; V.keyAt = null;
}
function bmJump(ph) { var V = bmV(ph.pid); if (V.keys && V.view === "field" && !V.come) { bmClick(ph.pid, V.say ? "said" : "look", makeUI(ph)); ph.appState.rpg.dirty = true; } }      // a jump = TALK
// ---- Somebody sees you ----------------------------------------------------------------------------------------------------------
function bmSeen(ui, G, V, now) {                              // trainers and Team Void look 4 fields far
  var P = G.at, m = P[0], L = BM_PEOPLE[m] || [], i, q, d, x, y, k, R = bmGrid(m), at;
  if (!bmAlive(G.P)) return false;
  for (i = 0; i < L.length; i++) {
    q = (L[i] || "").split("|");
    if (q[2] !== "t" && q[2] !== "e" || bmFl(G, m, i) || bmGone(G, m, i)) continue;
    at = bmSpot(R, i); d = BM_DIR[q[1]]; x = at[0]; y = at[1];
    for (k = 0; k < 4; k++) {
      x += BM_DX[d]; y += BM_DY[d];
      if (x === P[1] && y === P[2]) { V.go = -1; V.path = null; V.come = { i: i, x: at[0], y: at[1], d: d, n: k, next: now + 650, mark: true }; gSound(ui, "trumpetFlare", 0.18, 1.6); return true; }
      if (!bmFree(G, x, y)) break;
    }
  }
  return false;
}
function bmSpot(R, i) { for (var y = 0, x; y < 11; y++) if ((x = R[y].indexOf(String(i))) >= 0) return [x, y]; return [0, 0]; }
function bmComes(ui, G, V, now) {                             // it walks up to you, then it talks
  var c = V.come;
  c.mark = false;
  if (c.n > 0) { c.n--; c.x += BM_DX[c.d]; c.y += BM_DY[c.d]; c.next = now + BM_STEP; return; }
  G.at[3] = bmTurnTo(c.d); c.next = 1e15; bmFace(ui, G, V, c.i);
}
function bmTalk(V, who, L, then) { V.say = { who: who, L: L, i: 0, then: then || null }; }
function bmSplit(en, jp) { jp = jp.split("/"); return en.split("/").map(function (q, i) { return [q, jp[i] || ""]; }); }
function bmLook(ui, G, V) {                                   // the TALK button: what is in front?
  var P = G.at, x = P[1] + BM_DX[P[3]], y = P[2] + BM_DY[P[3]], c = bmCh(P[0], x, y), i, k, q;
  if (c === "=") { x += BM_DX[P[3]]; y += BM_DY[P[3]]; }      // over the counter
  i = bmHere(G, x, y);
  if (i >= 0) { bmFace(ui, G, V, i); return; }
  k = bmLies(G, x, y);
  if (k >= 0) {
    q = BM_FINDS[P[0]].split(",")[k]; bmSet(G, P[0], 12 + k); i = Number(q.slice(1));
    if (q.charAt(0) === "b") G.it[i] = Math.min(99, G.it[i] + 3); else G.hi[i] = (G.hi[i] || 0) + 1;
    gSound(ui, "jobComplete", 0.35); bmSave(ui.pid);
    bmTalk(V, null, [q.charAt(0) === "b" ? ["You found: " + BM_ITEMS[i][1] + " x3!", BM_ITEMS[i][2] + " x3 を 見つけた!"] : ["You found: " + BM_HELD[i].n[0] + "! A Blokemon can hold it.", BM_HELD[i].n[1] + " を 見つけた! ブロモンに 持たせられるよ。"]]);
    return;
  }
  if (c === "s") { q = BM_AREAS[G.a]; bmTalk(V, ["Sign", "かんばん"], [[q.n[0] + " - Gym: " + BM_TYPES[q.ty][0] + " type. The road leads to " + BM_AREAS[Math.min(8, G.a + 1)].n[0] + ".", q.n[1] + "  ジムは " + BM_TYPES[q.ty][1] + "タイプ。この道の 先は " + BM_AREAS[Math.min(8, G.a + 1)].n[1] + "。"]]); return; }
  if (c === "P" && P[0] !== 26) { V.view = "box"; V.page = 0; V.box = V.pc = true; return; }
  if (c === "P") { V.view = "dex"; if (V.dex === undefined) V.dex = G.P[0].s; return; }
  if (c === "B") bmTalk(V, null, [P[0] === 26 || P[0] === 31 ? ["It looks cosy here.", "いごこちの よさそうな 部屋だ。"] : ["Many books about Blokemon!", "ブロモンの 本が ぎっしり ならんでいる!"]]);
  else if (c === "N") bmTalk(V, null, [P[0] > 31 ? ["The statue seems to swallow the light...", "光を のみこむような 像だ..."] : ["A proud Blokemon statue.", "りっぱな ブロモンの 像だ。"]]);
  else if (c === "W") bmTalk(V, null, [G.a === 7 ? ["The lava glows hot!", "マグマが ぐつぐつ 光っている!"] : ["The water is deep and clear.", "水が きらきら 光っている。"]]);
  else V.note = ui.t("Nothing is there", "とくに 何も ない");
}
function bmNear(G) {                                          // is there something to talk to or look at?
  var P = G.at, x = P[1] + BM_DX[P[3]], y = P[2] + BM_DY[P[3]], c = bmCh(P[0], x, y);
  if (c === "=" ) { x += BM_DX[P[3]]; y += BM_DY[P[3]]; }
  return bmHere(G, x, y) >= 0 ? 2 : bmLies(G, x, y) >= 0 || /[sPN]/.test(c) ? 1 : 0;
}
function bmFace(ui, G, V, i) {                                // somebody talks to you
  var m = G.at[0], q = BM_PEOPLE[m][i].split("|"), k = q[2], n = Number(q[3]), a = G.a, A = BM_AREAS[a], t, T;
  V.turn = { m: m, i: i, d: bmTurnTo(G.at[3]) };
  if (k === "n") {
    if (m === 26) { bmHeal(G); gSound(ui, "magicAccent1", 0.4); bmSave(ui.pid); }
    bmTalk(V, null, bmSplit(q[4], q[5]));
  } else if (k === "o") { t = BM_HOMES[a] || BM_HOMES[1]; bmTalk(V, null, [t[0] ? t : BM_HOMES[1]]); }
  else if (k === "k") { t = BM_TYPES.filter(function (_, j) { return BM_CHART[j].charAt(A.ty) === "2"; }); bmTalk(V, null, [["This gym uses the " + BM_TYPES[A.ty][0] + " type. Good against it: " + t.map(function (z) { return z[0]; }).join(", ") + "!", "この ジムは " + BM_TYPES[A.ty][1] + "タイプ。" + t.map(function (z) { return z[1]; }).join("、") + "の 技が よく きくよ!"]]); }
  else if (k === "p") bmTalk(V, BM_SPEAK.P[0], bmProfSays(G));
  else if (k === "h") bmTalk(V, ["Nurse Lin", "ナースの リン"], [["Welcome to the Blokemon Center! What can I do for you?", "ブロモンセンターへ ようこそ! ご用は なんですか?"]], "center");
  else if (k === "s") bmTalk(V, ["Shopkeeper", "店員"], [["Welcome! Take your time and look around.", "いらっしゃいませ! ゆっくり 見ていってね。"]], "shop");
  else if (k === "v") bmTalk(V, ["Battle desk", "対戦受付"], [["Here you battle with players of the whole server. Climb the ranks!", "ここでは サーバーの みんなと 対戦できます。ランクを めざしましょう!"]], "vs");
  else if (k === "g") bmTalk(V, ["Guard", "見はりの人"], [n !== n || q[3] === "L" ? ["Only a Champion may enter the sanctuary.", "この先は 聖地。チャンピオンだけが 通れます。"] : ["The road is dangerous. Show me the " + BM_BADGES[a][0] + " Badge of this area first!", "この先は 危険だ。通りたければ、この町の ジムで「" + BM_BADGES[a][1] + "バッジ」を 取って おいで!"]]);
  else if (k === "r") bmTalk(V, ["Battle fan", "バトル好き"], [["I love to battle! How about it?", "バトルが 大すきなんだ! 1回 どう?"]], "any");
  else if (k === "t") {
    T = A.t[n].split("|");
    if (bmFl(G, m, i)) bmTalk(V, [T[0], T[1]], [T[5] ? [T[5], T[6]] : ["You are strong! I learned a lot.", "きみは 強いね! 勉強になったよ。"]]);
    else bmTalk(V, [T[0], T[1]], [T[3] ? [T[3], T[4]] : BM_HELLO[(a * 3 + n) % BM_HELLO.length]], "t" + n + "." + i);
  } else if (k === "e") {
    T = BM_PLOT[n];
    if (n === 7 && bmFl(G, m, i)) { bmHeal(G); bmTale(V, "w7", "void"); }
    else if (T[2]) bmTale(V, T[2], "e" + n + "." + i); else bmTalk(V, T[0], [BM_CRY2[n - 8] || BM_CRY2[0]], "e" + n + "." + i);
  } else if (k === "l") {
    T = A.t[3].split("|");
    if (!bmGymOpen(G)) bmTalk(V, [T[0], T[1]], [["Show me first what you can do: win against the 3 trainers on the road outside! " + (3 - G.tr[a]) + " left.", "まずは 町の外の 道にいる トレーナー 3人に 勝って おいで! あと " + (3 - G.tr[a]) + "人だ。"]]);
    else bmTalk(V, [T[0], T[1]], [a < G.b ? ["Do you want another battle? Gladly!", "もう一度 戦いたい? よろこんで!"] : [T[3], T[4]]], "gym");
  } else if (k === "m") bmTalk(V, null, [["...! " + BM_DEX[q[0]].n[0] + " looks at you.", "...! " + BM_DEX[q[0]].n[1] + "が こちらを 見ている。"]], "m" + q[0] + "." + i);
}
var BM_HELLO = [["Our eyes met! That means: battle!", "目が 合ったら バトルの 合図だ!"], ["Look how well I trained them!", "ぼくの じまんの ブロモンを 見てくれ!"], ["You will not get past me so easily!", "そう かんたんには 通さないぞ!"], ["I need a partner to train with. You!", "練習相手を さがしてたの。あなたに 決めた!"]];
function bmProfSays(G) {
  var n = bmCount(G, 2);
  return [["You have caught " + n + " of " + BM_ALL + " Blokemon. " + (n < 10 ? "Have a look into the tall grass everywhere!" : n < 40 ? "Good! Some evolve when they grow." : n < BM_ALL ? "Wonderful! Not many are missing." : "All of them! I am so proud of you!"), "つかまえたのは " + n + "種類、ぜんぶで " + BM_ALL + "種類じゃ。" + (n < 10 ? "いろいろな 草むらを しらべておくれ!" : n < 40 ? "いい ちょうしじゃ! 育てると 進化する ものも いるぞ。" : n < BM_ALL ? "すばらしい! のこりは わずかじゃ。" : "ついに ぜんぶ そろった! きみは わしの ほこりじゃ!")], bmGoal(G)];
}
function bmGoal(G) {                                          // what to do next, [en, jp]
  var a = G.b, q = G.q - 2;                                   // q = the last area where Team Void was beaten
  if (G.b < BM_GYMS && a <= q || a === 0 && G.tr[0] >= 3 && q < 0 && G.b < 1) return a === 7 ? ["Homura is back: win the last badge", "ジムに もどった ホムラに 勝とう"] : G.tr[a] < 3 ? ["Beat " + (3 - G.tr[a]) + " trainers: " + BM_AREAS[a].n[0], BM_AREAS[a].n[1] + "で あと" + (3 - G.tr[a]) + "人に 勝とう"] : ["Win the gym badge: " + BM_AREAS[a].n[0], BM_AREAS[a].n[1] + "の ジムに 挑戦しよう"];
  if (G.q < 2) return ["Go east and train in the tall grass", "町の 東へ 出て、草むらで 仲間を 集めよう"];
  if (G.q === 8 && G.a >= 7) return ["Go into the crater and stop Null", "火口へ 入って ヌルを 止めよう"];
  if (G.q < 9) return G.a <= q ? BM_GOALS[G.q - 1] : ["Look for Team Void on the road", "道の 先で ヴォイド団を さがそう"];
  return G.b < 8 ? ["Win the last badge from Homura", "ジムの ホムラに 勝とう"] : !G.lg ? ["Win the League beside the crater", "火口の となりの リーグで 優勝しよう"] : ["Find the legends in the sanctuary", "聖地で 伝説の ブロモンに 会おう"];
}
function bmWide(ui) { return ui.t(14, 13); }                  // how many letters fit into a line of the words
function bmTale(V, id, then) { V.view = "tale"; V.tale = id; V.page = 0; V.then = then || null; V.say = null; }
function bmSaid(ui, G, V) {                                   // the next page, or what comes after the words
  var s = V.say, then;
  s.k = (s.k || 0) + 4; if (bmWrap(bmW(ui.t, s.L[s.i]), bmWide(ui)).length > s.k) return;
  s.k = 0; if (++s.i < s.L.length) return;
  then = s.then; V.say = null; V.quiet = 2;
  if (then) bmThen(ui, G, V, then); else V.come = null;
}
function bmThen(ui, G, V, k) {
  var q = k.slice(1).split("."), n = Number(q[0]), i = Number(q[1]), m = G.at[0], T, A = BM_AREAS[G.a];
  if (k === "center" || k === "shop" || k === "vs") { V.come = null; if (k === "vs") bmVsOpen(ui, G, V); else { V.view = k; V.page = 0; } return; }
  if (!bmAlive(G.P)) { V.come = null; bmNo(ui, V); return; }
  if (k === "any") bmTrainer(ui, G, V, true);
  else if (k === "gym") bmGym(ui, G, V);
  else if (k === "void") bmVoid(ui, G, V);
  else if (k.charAt(0) === "t") { T = A.t[n].split("|"); bmStart(ui, G, V, "trainer", bmTeam(G, T[2]), { who: [T[0], T[1]], kind: "story", smart: 0.55, bye: T[5] && [T[5], T[6]], at: [m, i] }); }
  else if (k.charAt(0) === "e") { T = BM_PLOT[n]; bmStart(ui, G, V, "trainer", bmTeam(G, T[1]), { who: T[0], kind: "plot", smart: n > 5 ? 0.9 : 0.7, bye: T[3], at: [m, i], plot: n, prize: 600 + n * 500 }); }
  else if (k.charAt(0) === "m") { bmStart(ui, G, V, "wild", [bmMix(bmMake(n, n === 97 || n > 97 ? 65 : 60))]); V.B.S[1].smart = 0.7; V.B.o.at = [m, i]; }
  V.come = null;
}
function bmVoid(ui, G, V) { bmStart(ui, G, V, "wild", [bmMix(bmMake(98, 55))]); V.B.S[1].smart = 0.8; V.B.o.kind = "void"; }
function bmWonAt(ui, G, V, B, T) {                            // after a win: the story goes on. T = screens that wait
  var o = B.o, q;
  if (o.at && B.k !== "wild") bmSet(G, o.at[0], o.at[1]);      // a legend that fainted comes back, only a caught one is gone
  if (o.kind === "story" && G.tr[G.a] < 3) G.tr[G.a]++;
  if (o.kind === "plot") {
    q = BM_PLOT[o.plot];
    if (q[5]) G.q = Math.max(G.q, q[5]);
    if (q[4]) T.push(["tale", q[4]]);
    if (o.plot === 7) { bmHeal(G); T.push(["void"]); }
  }
  if (o.kind === "void") { G.q = 9; bmHeal(G); T.push(["tale", "w8"]); }
}
// ---- What it looks like ---------------------------------------------------------------------------------------------------------------
function bmMerge(R, re, under) {                              // fields of one kind -> few big rectangles [x, y, w, h]. They may lie over each other, and reach under what is drawn on top (under)
  var L = [], U = [], n = 0, x, y, w, h, i, best, q, a, b, S;
  function sum(f) { var T = [], x, y; for (y = 0; y < 12; y++) for (x = 0; x < 12; x++) T[y * 12 + x] = x && y ? T[y * 12 + x - 1] + T[y * 12 + x - 12] - T[y * 12 + x - 13] + (f(x - 1, y - 1) ? 1 : 0) : 0; return T; }
  function area(T, x, y, w, h) { a = (y + h) * 12 + x; b = y * 12 + x; return T[a + w] - T[a] - T[b + w] + T[b]; }
  for (y = 0; y < 11; y++) for (x = 0; x < 11; x++) if (U[y * 11 + x] = re.test(R[y].charAt(x))) n++;
  S = sum(function (x, y) { var c = R[y].charAt(x); return re.test(c) || under && under.test(c); });
  while (n > 0 && L.length < 24) {
    q = sum(function (x, y) { return U[y * 11 + x]; }); best = 0;
    for (y = 0; y < 11; y++) for (x = 0; x < 11; x++) for (h = 1; y + h < 12; h++) { if (area(S, x, y, 1, h) < h) break; for (w = 1; x + w < 12; w++) { if (area(S, x, y, w, h) < w * h) break; i = area(q, x, y, w, h) - w * h * 0.001; if (i > best) { best = i; L.at0 = [x, y, w, h]; } } }
    q = L.at0; if (!q || !best) break;
    for (y = q[1]; y < q[1] + q[3]; y++) for (x = q[0]; x < q[0] + q[2]; x++) if (U[y * 11 + x]) { U[y * 11 + x] = false; n--; }
    L.push(q);
  }
  return L;
}
function bmRect(L, key, q, c, dz, in0, up) { var w = q[2] * BM_TILE - (in0 || 0) * 2, h = q[3] * BM_TILE - (in0 || 0) * 2; L.push([key, bmTx(q[0]) + (q[2] - 1) * BM_TILE / 2, bmTy(q[1]) - (q[3] - 1) * BM_TILE / 2 + (up || 0), w, h, c, dz]); }
function bmMapBoxes(m, a) {                                   // everything that does not move: [[key, x, y, w, h, color, layer] ...], and the words on the buildings. Made once for every map
  var id = m + "_" + a, S = BM_BOXES[id], R, L, C, k, room = m > 25, W = [], y, x, c, D, X, Y, all;
  if (S) return S;
  R = bmGrid(m); L = []; all = [0, 0, 11, 11];
  if (room) {
    C = m > 31 ? ["#3a3450", "#241c3a", "#0e0b18", "#6a4aa8", "#8a2ad8"] : BM_ROOMS[m]; if (m === 30) C = [C[0], BM_TYPES[BM_AREAS[a].ty][2], C[2], C[3], BM_TYPES[BM_AREAS[a].ty][3]];
    bmRect(L, "gr", all, C[2], -0.004);
    y = m > 31 ? [2, 0, 7, m === 33 ? 11 : m === 34 ? 11 : 9] : m === 30 ? [2, 1, 7, 7] : [2, 2, 7, 6]; bmRect(L, "fl", y, C[0], 0);
    bmRect(L, "wl", [y[0], y[1], 7, 1], C[1], 0.001, 0, m > 31 ? 0 : BM_TILE * 0.7);
    if (m > 31) { bmMerge(R, /#/).forEach(function (q, i) { if (q[0] > 1 && q[0] < 9 || q[2] > 7) bmRect(L, "w" + i, q, C[1], 0.002); }); W = []; }
    bmMerge(R, /,/).forEach(function (q, i) { bmRect(L, "cp" + i, q, C[4], 0.002); });
    bmMerge(R, /=/).forEach(function (q, i) { bmRect(L, "co" + i, q, C[3], 0.006); bmRect(L, "ct" + i, q, "#ffffff", 0.009, 0.012, 0.012); });
    bmMerge(R, /B/).forEach(function (q, i) { bmRect(L, "b" + i, q, C[3], 0.006, 0.003); bmRect(L, "bt" + i, [q[0], q[1], q[2], 1], m === 26 || m === 31 ? "#fff4e0" : ["#e8b04a", "#6ac0f0", "#f07a8a"][i % 3], 0.009, 0.014); });
    bmMerge(R, /P/).forEach(function (q, i) { bmRect(L, "pc" + i, q, "#5a6472", 0.006, 0.004); bmRect(L, "ps" + i, q, "#7ae0ff", 0.009, 0.013, 0.006); });
    bmMerge(R, /N/).forEach(function (q, i) { bmRect(L, "n" + i, q, C[3], 0.006, 0.008); bmRect(L, "nn" + i, q, m > 31 ? "#c080ff" : m === 27 ? "#7ae08a" : pShade(C[3], 1.3), 0.009, 0.016, 0.014); });
    bmMerge(R, /x/).forEach(function (q, i) { bmRect(L, "x" + i, q, "#ff9a40", 0.002, 0.008); });
    if (m === 28) { L.push(["h1", 0, bmTy(1.7), 0.05, 0.016, "#ffffff", 0.006], ["h2", 0, bmTy(1.7), 0.016, 0.05, "#ffffff", 0.007]); }
    return BM_BOXES[id] = { L: L, W: W };
  }
  C = BM_SKIN[a];
  bmRect(L, "gr", all, C[0], -0.004);
  bmMerge(R, /w/, /[TRW,CSGHMLVX]/).forEach(function (q, i) { bmRect(L, "gg" + i, q, C[2], -0.002); if (q[2] * q[3] > 1) bmRect(L, "gh" + i, q, C[3], -0.0005, 0.009); });
  bmMerge(R, /,/, /[TRWCSGHMLVX]/).forEach(function (q, i) { bmRect(L, "pa" + i, q, C[1], 0.001); });
  bmMerge(R, /W/, /[TRCSGHMLVX]/).forEach(function (q, i) { bmRect(L, "wa" + i, q, C[6], 0.0025); if (q[2] * q[3] > 2) bmRect(L, "wb" + i, q, C[7], 0.004, 0.012, 0.004); });
  bmMerge(R, /f/).slice(0, 2).forEach(function (q, i) { bmRect(L, "f" + i, q, i ? "#ffe25a" : "#ff8ab0", 0.001, 0.017); });
  bmMerge(R, /[TR]/, /[CSGHMLVX]/).forEach(function (q, i) { bmRect(L, "t" + i, q, C[4], 0.008); if (q[2] * q[3] > 2) bmRect(L, "u" + i, q, C[5], 0.012, 0.01, 0.006); });
  bmMerge(R, /s/).forEach(function (q, i) { bmRect(L, "s" + i, q, "#b9853f", 0.006, 0.011, 0.004); });
  for (y = 0; y < 11; y++) for (x = 1; x < 10; x++) {
    c = R[y].charAt(x); D = BM_DOORS[c];
    if (!D || R[y].substr(x - 1, 3) !== c + c + c || (R[y + 1] || "").charAt(x) === c) continue;
    X = bmTx(x); Y = bmTy(y - 1); k = D[1] || BM_TYPES[BM_AREAS[a].ty][2]; W.push([c, X, Y + 0.036, D[2], D[3]]);
    if (c === "X") { L.push([c + "a", X, Y, 0.165, 0.16, "#3a2a2a", 0.008], [c + "b", X, Y, 0.125, 0.12, "#ff7a24", 0.012], [c + "c", X, Y - 0.05, 0.05, 0.06, "#120a1c", 0.016]); continue; }
    L.push([c + "a", X, Y - 0.036, 0.15, 0.09, "#f6efe0", 0.008], [c + "b", X, Y + 0.036, 0.164, 0.088, k, 0.012], [c + "d", X, Y - 0.06, 0.036, 0.044, "#4a3020", 0.012]);
  }
  return BM_BOXES[id] = { L: L, W: W };
}
function bmMan(ui, key, look, x, y, d, step, o) {             // a person of 3 boxes, the hero 6, seen from above and in front
  var C = look < 0 ? BM_HERO : BM_FOLKS[look] || look, z = o || 0, l = step ? 0.006 : 0;
  if (look < 0) gq(ui, key + "l", x + (step ? 0.004 : 0), y - 0.017 + l * 0.3, 0.024, 0.014, C[2], 0.02 + z);
  gq(ui, key + "b", x, y - (look < 0 ? 0.003 : 0.008), 0.034, look < 0 ? 0.024 : 0.034, C[1], 0.024 + z);
  gq(ui, key + "h", x, y + 0.02, 0.034, 0.03, C[0], 0.028 + z);
  if (d !== 0) gq(ui, key + "f", x + (d === 2 ? -0.005 : d === 3 ? 0.005 : 0), y + 0.015, d === 1 ? 0.026 : 0.022, 0.016, "#ffd9b8", 0.032 + z);
  if (look < 0) { if (d !== 0) gq(ui, key + "e", x + (d === 2 ? -0.009 : d === 3 ? 0.009 : 0), y + 0.015, d === 1 ? 0.014 : 0.005, 0.005, "#1c1c24", 0.036 + z); gq(ui, key + "c", x, y + 0.028, 0.037, 0.009, "#ffffff", 0.034 + z); }
}
var BM_HERO = ["#e03a3a", "#2f6fd0", "#2a3040"];
function bmMini(ui, key, s, x, y) { drawBlokemonSprite(ui, s, x, y - 0.026, 0.06, false, { key: key, most: 6 }); }      // a creature on the map
function bmFieldView(ui, G, V, now) {
  var t = ui.t, P = G.at, m = P[0], a = G.a, S = bmMapBoxes(m, a), i, q, L = BM_PEOPLE[m] || [], R = bmGrid(m), at, d, c = V.come, x, y, k, s = V.say, near, st = ui.state, T;
  for (i = 0; i < S.L.length; i++) { q = S.L[i]; st.L.push(["q", "q" + q[0], q[1], q[2], q[3], q[4], q[5], q[6], null, null, 0.008]); }
  T = !s && V.toast && now - V.toast.at < 2600 ? V.toast : null;
  S.W.forEach(function (w) { if (!T || Math.abs(w[2] - 0.41) > 0.055) bmText(ui, "w" + w[0], w[1], w[2], 0.032, 0.155, t(w[3], w[4]), "#ffffff"); });
  for (i = 0; i < L.length; i++) {
    if (bmGone(G, m, i)) continue;
    q = L[i].split("|"); at = c && c.i === i ? [c.x, c.y] : bmSpot(R, i); d = V.turn && V.turn.m === m && V.turn.i === i && (s || c) ? V.turn.d : BM_DIR[q[1]];
    if (q[2] === "m") bmMini(ui, "p" + i, Number(q[0]), bmTx(at[0]), bmTy(at[1]));
    else bmMan(ui, "p" + i, q[2] === "l" ? ["#3a2a2a", BM_TYPES[BM_AREAS[a].ty][3], BM_TYPES[BM_AREAS[a].ty][2]] : Number(q[0]), bmTx(at[0]), bmTy(at[1]), d, 0, at[1] * 0.0004);
    if (c && c.i === i && c.mark) { gq(ui, "mk", bmTx(at[0]), bmTy(at[1]) + 0.052, 0.034, 0.036, "#ffffff", 0.05); gt(ui, "mk", bmTx(at[0]), bmTy(at[1]) + 0.052, 0.036, "!", "#ff4a4a"); }
  }
  for (y = 0; y < 11; y++) for (x = 0; x < 11; x++) if ((i = bmLies(G, x, y)) >= 0) { gq(ui, "i" + i, bmTx(x), bmTy(y), 0.03, 0.03, "#e03a3a", 0.02); gq(ui, "j" + i, bmTx(x), bmTy(y) - 0.007, 0.03, 0.014, "#ffffff", 0.023); }
  d = V.half || [0, 0]; bmMan(ui, "me", -1, bmTx(P[1] + d[0]), bmTy(P[2] + d[1]), P[3], V.walk && V.steps % 2, 0.004 + P[2] * 0.0004);
  if (bmCh(m, P[1], P[2]) === "w") gq(ui, "tip", bmTx(P[1] + d[0]), bmTy(P[2] + d[1]) - 0.017, 0.044, 0.014, BM_SKIN[a][3], 0.045);      // the grass reaches up to the knees
  bmTop(ui, bmW(t, m > 25 ? BM_ROOMNAMES[m - 26] || BM_ROOMNAMES[6] : BM_AREAS[a].n), bmG0(G.m), "#ffe25a");
  if (s) {
    y = s.who ? -0.29 : -0.265; q = bmWrap(bmW(t, s.L[s.i]), bmWide(ui)); k = q.slice(s.k || 0, (s.k || 0) + 4);
    if (s.who) bmText(ui, "tw", -0.28, -0.155, 0.044, 0.56, bmW(t, s.who), "#ffd860", "left");
    bmBox(ui, "tb", 0, y, 0.59, s.who ? 0.215 : 0.24); k.forEach(function (l, i) { bmText(ui, "tl" + i, -0.28, y + 0.078 - i * 0.052, t(0.04, 0.043), 0.565, l, "#ffffff", "left"); });
    gb(ui, "ok", 0, -0.475, 0.59, 0.11, BM_GO, s.i < s.L.length - 1 || q.length > (s.k || 0) + 4 ? t("NEXT", "つぎへ") : "OK", "said", 0.06);
    return;
  }
  gz(ui, 0, bmTy(5), 0.61, 0.605, "z:map");
  if (T) { gq(ui, "to", 0, 0.41, 0.42, 0.07, "#141820", 0.055); bmText(ui, "to", 0, 0.41, 0.048, 0.4, bmW(t, T.x), "#ffffff"); }
  near = bmNear(G);
  bmText(ui, "nt", 0, -0.15, 0.036, 0.59, V.note || t("Goal: ", "目的: ") + bmW(t, bmGoal(G)), V.note ? "#ffd860" : "#9ad8ff");
  gb(ui, "au", -0.175, -0.223, 0.122, 0.095, V.go === 0 ? BM_GO : BM_BLUE, t("UP", "上"), "go:0", 0.05); gb(ui, "ad", -0.175, -0.433, 0.122, 0.095, V.go === 1 ? BM_GO : BM_BLUE, t("DOWN", "下"), "go:1", 0.05);
  gb(ui, "al", -0.24, -0.328, 0.122, 0.095, V.go === 2 ? BM_GO : BM_BLUE, t("LEFT", "左"), "go:2", 0.05); gb(ui, "ar", -0.11, -0.328, 0.122, 0.095, V.go === 3 ? BM_GO : BM_BLUE, t("RIGHT", "右"), "go:3", 0.05);
  gb(ui, "ac", 0.13, -0.245, 0.32, 0.135, near ? "#b0541a" : BM_GRAY, near === 2 ? t("TALK", "話す") : t("LOOK", "しらべる"), "look", 0.062);
  gb(ui, "am", 0.13, -0.405, 0.32, 0.135, BM_TEAL, t("MENU", "メニュー"), "menu", 0.062);
  if (!(V.steps > 25)) bmText(ui, "hp", 0, -0.52, 0.034, 0.59, t("Click the map to walk there", "地図を クリックすると そこへ 歩きます"), "#c3c8d2");
}
var BM_ROOMNAMES = [["Home", "わが家"], ["Prof. Cube's lab", "キューブ研究所"], ["Blokemon Center", "ブロモンセンター"], ["Shop", "ショップ"], ["Gym", "ジム"], ["House", "民家"], ["Base of Team Void", "ヴォイド団の アジト"]];
function bmFieldClick(ui, G, V, k, p, h) {                    // true = it was a button of the field
  var x, y, L;
  if (k === "said") { if (V.say) bmSaid(ui, G, V); return true; }
  if (V.say || V.come) return true;
  if (k === "go") { x = Number(p[1]); V.path = null; V.hit = false; V.byKey = false; if (V.go === x) V.go = -1; else { V.go = x; } return true; }
  if (k === "look") { V.go = -1; V.path = null; bmLook(ui, G, V); return true; }
  if (k === "menu") { V.go = -1; V.path = null; V.view = "menu"; return true; }
  if (k === "z" && p[1] === "map") {
    h = h || gLook(ui.pid); if (!h) return true;
    x = Math.round(h[0] / BM_TILE + 5); y = Math.round((BM_TOPY - h[1]) / BM_TILE);
    if (x < 0 || y < 0 || x > 10 || y > 10) return true;
    V.go = -1; L = x === G.at[1] && y === G.at[2] ? null : bmRoute(G, x, y); V.path = L; V.hit = !!L;
    if (L && (x === 0 || x === 10 || y === 0 || y === 10) && bmFree(G, x, y)) { p = x === 10 ? 3 : x === 0 ? 2 : y === 0 ? 0 : 1; if (bmWay(G.at[0], p) >= 0) { L.push(p); V.hit = false; } }      // on to the next map
    if (!L) V.note = ui.t("There is no way to that place", "そこへは 行けません");
    return true;
  }
  return false;
}
// ---- Menu of the field, world map -----------------------------------------------------------------------------------------------------------
function bmMenuView(ui, G, V) {
  var t = ui.t, L = [["team", BM_GO, "MY TEAM", "手持ち"], ["bag", "#8a5a00", "BAG", "バッグ"], ["dex", BM_PLUM, "BOOK", "図鑑"], ["held", BM_BLUE, "HELD ITEMS", "持ち物"], ["map", BM_TEAL, "WORLD MAP", "地図 / 移動"], ["vs", BM_RED, "ONLINE BATTLE", "通信対戦"], ["other", BM_GRAY, "OTHER", "その他"], ["keys", BM_GRAY, "KEYS: " + (V.keys ? "ON" : "OFF"), "WASDで歩く: " + (V.keys ? "ON" : "OFF")]];
  bmTop(ui, t("Menu", "メニュー"), bmG0(G.m), "#ffe25a");
  bmText(ui, "g1", -0.285, 0.46, 0.038, 0.5, t("What to do next", "つぎの 目的"), "#ffd860", "left"); bmBox(ui, "go", 0, 0.385, 0.58, 0.095); bmLines(ui, "g2", bmW(t, bmGoal(G)), 0.385, 0.042, 0.036, 15.2, "#ffffff");
  L.forEach(function (q, i) { gb(ui, "m" + i, i % 2 ? 0.148 : -0.148, 0.25 - (i >> 1) * 0.15, 0.284, 0.138, q[1], t(q[2], q[3]), q[0], 0.05); });
  bmText(ui, "b", 0, -0.33, 0.042, 0.58, t("Badges ", "バッジ ") + G.b + "/8   " + t("Book ", "図鑑 ") + bmCount(G, 2) + "/" + BM_ALL, "#ffd860"); bmText(ui, "n", 0, -0.4, 0.036, 0.58, V.note || t("KEYS: walk with W A S D, jump = TALK", "WASDで歩く: ジャンプで 話す"), V.note ? "#7be495" : "#c3c8d2");
  bmBack(ui, t("BACK TO THE FIELD", "フィールドへ戻る"));
}
function bmMapView(ui, G, V) {                                // the areas one after another; a town that was visited can be chosen
  var t = ui.t, i, y, x, on, here = G.a;
  bmTop(ui, t("World map", "ワールドマップ"), t("Badges ", "バッジ ") + G.b + "/8");
  for (i = 0; i < 9; i++) {
    on = i <= (G.fa || 0); y = 0.43 - i * 0.095;
    gb(ui, "a" + i, 0.03, y, 0.53, 0.085, i === here ? BM_GO : on ? BM_TEAL : "#26282e", on || i <= (G.fa || 0) + 1 && i < 8 ? (i === here ? t("Here: ", "いまここ: ") : "") + bmW(t, BM_AREAS[i].n) : "???", "warp:" + i, 0.046);
    gq(ui, "d" + i, -0.27, y, 0.034, 0.034, i < G.b ? BM_TYPES[BM_AREAS[i].ty][3] : on ? "#59606c" : "#26282e", 0.012);
    if (i) gq(ui, "l" + i, -0.27, y + 0.047, 0.01, 0.06, on ? "#ffd860" : "#33343a", 0.004);
  }
  bmText(ui, "n", 0, -0.43, 0.038, 0.58, V.note || t("Click a town: you fly to its Center", "町を 選ぶと センター前へ 飛びます"), V.note ? "#ffd860" : "#dbe5ec"); bmBack(ui);
}
