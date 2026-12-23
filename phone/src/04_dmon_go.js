// ============================================================================
// 04_dmon_go.js  -  BLOKEMON: the way through the game: finding, fighting, winning, evolving, badges, league
// ----------------------------------------------------------------------------
//   V.B battle, V.q how many of its events were shown, V.D what the screen says about both sides, V.todo screens that come one after another
// ============================================================================
function bmStart(ui, G, V, k, T, o) {                         // o: who, say (before), end { ... } for bmWon
  var B = bmBattle(k, G.P, T, { G: G, a: V.lea ? 9 : G.a, o: o || {} });
  B.S[1].n = o && o.who; B.S[1].smart = o && o.smart || 0.15;
  T.forEach(function (u) { bmMark(G, u.s, 1); });
  if (o && o.say) bmSay(B, "{0}: {1}", "{0}「{1}」", o.who, o.say);
  B.wait = 1; bmSwap(B, 1, B.S[1].i, true); bmSwap(B, 0, B.S[0].i, true); B.wait = 0; bmBegin(B);
  bmShow(V, B, 0);
}
function bmShow(V, B, me) { V.B = B; V.me = me; V.q = 0; V.D = [null, null]; V.an = [null, null]; V.fx = [null, null]; V.bl = [false, false]; V.msg = null; V.next = 0; V.view = "fight"; V.sub = "cmd"; V.page = 0; }
function bmMs(e) { return e.k === "m" ? Math.max(850, Math.min(1700, 420 + (e.x[1].length + 8) * 38)) : { h: 420, s: 380, f: 460, a: 330, x: 380, u: 250, p: 900 }[e.k] || (e.k === "b" ? 700 + e.n * 550 : 0); }
var BM_HITS = ["hit2", "grass1", "fireBurn", "splash1", "stunZap", "stone1", "drumSwish1", "waterBubble1", "magicAccent1", "bassattack"];
// The voice of each line and how high the first stage sounds; later stages are deeper
var BM_CRIES = "stagGrunt1 1.5,reaverGrunt1 1.6,warperGrunt1 1.4,fennecYip1 1.5,fennecYip2 1.7,fennecYip3 1.4,golemGrunt1 1.3,lavaPop1 1.3,magicAccent2 1.3,bearRoar1 1.6,gorillaIdle1 1.5,sheepBaa1 1.5,fennecYip1 1.2,lavaPop2 1,waterBubble2 1.2,waterSwim1 1.1,pigOink1 1.4,wraithGrunt1 1.4,catHiss1 1.1,rpgMetalClick 1,stalkerIdle1 1.2,dogBark1 1.4,bearRoar2 0.9,skeletonRattle1 1.2,harp_pling 1,deerGrunt1 1.4,fennecYip2 0.9,cowMoo1 0.7,bearRoar3 0.8,horseIdle1 0.7,golemGrunt2 0.7,cowMoo1 1.2,stunZap 1.4,golemGrunt1 1.5,dogBark1 1.7,lavaPop1 0.8,fennecYip3 1.1,stagGrunt1 1.2,rpgMetalClick 1.4,pigOink1 0.9,golemGrunt2 1.4,catHiss1 1.5,bearRoar1 1.7,bearRoar2 1.4,harp_pling 0.7,wraithGrunt1 1.7,deerGrunt1 1.7,gorillaIdle1 1.1,stalkerIdle1 1.5,warperGrunt1 1.7,skeletonRattle1 0.8,bearRoar3 0.5,harp_pling 1.3".split(",");
function bmCry(ui, s, k) {
  var b = s, n = 0, i, q;
  while (b && BM_DEX[b - 1].ev) b--;
  for (i = 0; i < b; i++) if (!BM_DEX[i].ev) n++;
  q = BM_CRIES[n].split(" "); gSound(ui, q[0], 0.35, q[1] * (1 - (s - b) * 0.17) * (k || 1));
}
function bmEvent(ui, V, B, e, now) {                          // shows one event
  var s = e.s, D = V.D, ms = bmMs(e), me = V.me, snd = V.mute ? function () {} : gSound;
  if (e.k === "m") V.msg = e;
  else if (e.k === "s") { D[s] = { s: e.u.s, h: e.u.h, H: e.u.H, t: e.u.t, l: e.u.l, x: e.u.x }; V.an[s] = { k: "in", at: now, ms: ms }; if (!V.mute) bmCry(ui, e.u.s); }
  else if (!D[s] && e.k !== "x" && e.k !== "b") return 0;
  else if (e.k === "h") { D[s].h = e.v; D[s].H = e.H; if (e.hit) { V.an[s] = { k: "hit", at: now, ms: 400 }; snd(ui, e.hit > 1 ? "hit3" : "hit1", e.hit > 1 ? 0.5 : 0.3); } }
  else if (e.k === "t") D[s].t = e.v;
  else if (e.k === "p") V.pop = { s: s, x: e.x, at: now, ms: 1500 };
  else if (e.k === "f") { D[s].off = true; D[s].t = 0; if (!V.mute) bmCry(ui, D[s].s, 0.7); }
  else if (e.k === "a") { V.an[s] = { k: "go", at: now, ms: ms }; if (!e.miss) V.fx[e.x ? s : 1 - s] = { at: now + 120, ms: 330, c: BM_TYPES[e.ty][3] }; snd(ui, BM_HITS[e.ty], 0.3); }
  else if (e.k === "u") { V.fx[s] = { at: now, ms: 330, c: e.n > 0 ? "#ff9a50" : "#6aa8ff", up: e.n > 0 ? 1 : -1 }; snd(ui, "magicAccent1", 0.25, e.n > 0 ? 1.1 : 0.8); }
  else if (e.k === "x") { D[0].x = e.x; D[0].l = e.l; D[0].H = e.H; D[0].h = e.v; snd(ui, e.up ? "levelup" : "exp_collect", 0.35); }
  else if (e.k === "b") { V.an[1 - me] = { k: "ball", at: now, ms: ms, n: e.n, it: e.it }; if (e.n > 2) D[1 - me].ball = e.it; snd(ui, "bow", 0.35); }
  return ms;
}
function bmBusy(V) { return !!V.B && V.q < V.B.E.length || Date.now() < V.next; }
function bmCatchUp(ui, V) {                                   // the phone was put away during a battle: nothing is shown twice, nothing piles up
  var B = V.B, now = Date.now();
  if (!B || B.k !== "vs" || B.E.length - V.q < 12) return;
  V.mute = true; while (V.q < B.E.length - 1) bmEvent(ui, V, B, B.E[V.q++], now); V.mute = false;
  V.an = [null, null]; V.fx = [null, null]; V.next = now;
}
function bmPlay(ui, G, V, now) {                              // shows what happened; afterwards somebody may choose
  var B = V.B, n = 0;
  while (V.q < B.E.length && now >= V.next && n++ < 9) V.next = now + bmEvent(ui, V, B, B.E[V.q++], now);
  if (V.q < B.E.length || now < V.next) return;
  V.an[0] = V.an[1] = null;
  if (B.k === "vs") { if (B.over !== null) { V.last = B; V.at = now; V.B = null; V.view = "vend"; V.off = {}; gSound(ui, B.over === V.me ? "levelup" : "bassattack", 0.4); } else if (B.need[V.me] && !B.act[V.me]) V.sub = "sw"; return; }
  if (B.over !== null) { bmDone(ui, G, V); return; }
  if (B.need[0] && V.sub !== "sw") { V.sub = "sw"; V.page = 0; }
}
function bmAct0(ui, G, V, act) {                              // the player has chosen
  var B = V.B;
  if (B.k === "vs") { bmVsPick(ui.pid, act); V.sub = "cmd"; return; }
  if (B.need[0]) { if (act[0] === "sw") { bmSwap(B, 0, act[1], true); V.sub = "cmd"; } return; }
  V.sub = "cmd"; bmTurn(B, [act, bmAi(B, 1)]);
}
function bmMoney(G, n) { G.m = Math.min(9999999, G.m + n); return n; }
function bmDone(ui, G, V) {                                   // a battle is over
  var B = V.B, o = B.o, T = V.todo = V.todo || [], w = B.over, n, a = G.a, prize;
  V.B = null; V.view = "field"; V.off = {};
  B.evo.forEach(function (u) { var was = u.s, l = u.l; if (!BM_DEX[was].ev || l < BM_DEX[was].ev) return; bmKeep(u, function () { u.s++; }); bmMark(G, u.s, 2); T.push(["evo", was, u.s]); });
  V.come = V.say = V.turn = V.path = null; V.go = -1; V.quiet = 4;
  if (o.kind === "rival") { bmHeal(G); T.push(["tale", "go"]); }      // the first battle: the story goes on also after a loss
  else if (w === 1) { bmLost(ui, G, V); return; }
  if (w === 0 || w === 3) bmWonAt(ui, G, V, B, T);
  if (w === 3) {
    n = bmMe(B.S[1]); prize = G.dx.charAt(n.s) !== "2"; bmMark(G, n.s, 2);
    T.unshift(["caught", n.s, bmGet(G, n), prize]); gSound(ui, "jobComplete", 0.45);
  } else if (w === 0 && B.k === "trainer") {
    n = B.S[1].T; prize = bmMoney(G, (o.prize || n[n.length - 1].l * 40) * (G.P.some(function (u) { return u.o && BM_HELD[u.o].c === "M"; }) ? 2 : 1)); T.unshift(["won", o.who, o.bye || ["What a battle!", "いい勝負だった!"], prize]); gSound(ui, "levelup", 0.4);
    if (o.kind === "gym" && a === G.b) { G.b++; T.push(["badge", a]); G.hi[BM_PRIZE[a]] = (G.hi[BM_PRIZE[a]] || 0) + 1; if (G.b === BM_GYMS) T.push(["tale", "league"]); }
    if (o.kind === "league") bmLeagueWon(ui, G, V, T);
  }
  bmSave(ui.pid); bmNext(ui, G, V);
  if (w === 0 && o.at && B.k === "wild") bmTalk(V, null, [["It vanished... But it will be here again! Weaken it, then throw a ball.", "すがたを 消した...。でも また ここに もどってくる! 弱らせて ボールを 投げよう。"]]);
}
function bmLost(ui, G, V) {
  var n = Math.floor(G.m / 5);
  G.m -= n; G.le = 0; V.lea = false; bmHeal(G); bmPut(G, G.a); V.name = G.a;
  V.todo = [["lost", n]].concat((V.todo || []).filter(function (q) { return q[0] === "evo"; })); gSound(ui, "bassattack", 0.35); bmSave(ui.pid); bmNext(ui, G, V);
}
function bmLeagueWon(ui, G, V, T) {
  if (G.le < 5) { G.le++; return; }
  G.le = 0; V.lea = false; G.lg++; G.hf.unshift({ t: Date.now(), n: G.lg, T: G.P.map(function (u) { return [u.s, u.l]; }) }); G.hf.length = Math.min(5, G.hf.length);
  if (G.lg === 1) T.push(["tale", "end"]);
  T.push(["hall", 0]); G.P.forEach(bmFull);
}
function bmNext(ui, G, V) {                                   // the next screen that waits
  var q = (V.todo || []).shift();
  V.note = ""; V.sure = null;
  if (!q) { V.view = V.lea ? "league" : "field"; return; }
  if (q[0] === "void") { bmVoid(ui, G, V); return; }
  V.item = q; V.at = Date.now(); V.view = q[0]; V.page = 0;
  if (q[0] === "tale") { V.tale = q[1]; V.then = null; }
  if (q[0] === "evo") bmCry(ui, q[1]);
  if (q[0] === "hall") gSound(ui, "trumpetFlare", 0.4);
  if (q[0] === "badge") gSound(ui, "jobComplete", 0.5);
}
var BM_PRIZE = [11, 5, 6, 9, 3, 1, 4, 2];                      // a thing to hold for every badge
function bmFit(G) { return bmAlive(G.P); }
function bmNo(ui, V) { V.note = ui.t("Your team is exhausted. Go to the Center!", "手持ちが全員たおれています。センターへ!"); }

// ---- What the field starts ---------------------------------------------------------------------------------------
function bmGrass(ui, G, V) {                                  // a wild one jumps out of the grass
  var A = BM_AREAS[G.a], L = bmWild(G.a), sum = 0, r, i, s = 0;
  if (!bmFit(G)) return bmNo(ui, V);
  L.forEach(function (q) { sum += q[1]; }); r = Math.random() * sum;
  for (i = 0; i < L.length; i++) if ((r -= L[i][1]) < 0) { s = L[i][0]; break; }
  bmStart(ui, G, V, "wild", [bmMix(bmMake(s, A.l[0] + bmRand(A.l[1] - A.l[0] + 1)))]);
}
function bmTrainer(ui, G, V) {                                // somebody who likes to battle: always another team
  var a = G.a, A = BM_AREAS[a], q, n, W, T = [], l = Math.max(A.l[1], G.lg ? Math.min(75, A.l[1] + 6 + G.lg * 2) : 0);
  if (!bmFit(G)) return bmNo(ui, V);
  W = bmWild(a); n = a ? 2 + bmRand(a > 3 ? 3 : 2) : 1 + bmRand(2);
  while (T.length < n) { q = W[bmRand(W.length)][0]; T.push(bmMix(bmMake(bmForm(q, l), l - bmRand(3)))); }
  if (a > 2) T.forEach(function (u) { if (Math.random() < 0.4) u.o = 1 + bmRand(BM_HELD.length - 1); });
  q = BM_NAMES[bmRand(BM_NAMES.length)]; W = BM_CALLS[bmRand(BM_CALLS.length)];
  bmStart(ui, G, V, "trainer", T, { who: [W[0] + " " + q[0], W[1]  + "の " + q[1]], kind: "any", smart: 0.55 });
}
function bmGymOpen(G) { return G.tr[G.a] >= 3; }
function bmGym(ui, G, V) {
  var a = G.a, q;
  if (!bmFit(G)) return bmNo(ui, V);
  q = BM_AREAS[a].t[3].split("|");
  bmStart(ui, G, V, "trainer", bmTeam(G, q[2]), { who: [q[0], q[1]], kind: "gym", smart: 0.85, bye: [q[5], q[6]], prize: a < G.b ? 500 : 1500 + a * 800 });
}
function bmLeague(ui, G, V) {
  var q;
  if (!bmFit(G)) return bmNo(ui, V);
  if (!G.le) G.le = 1;
  V.lea = true; q = BM_LEAGUE[G.le - 1].split("|");
  bmStart(ui, G, V, "trainer", bmTeam(G, q[2]), { who: [q[0], q[1]], kind: "league", smart: 0.92, say: [q[3], q[4]], bye: [q[5], q[6]], prize: 4000 + G.le * 1000 });
}
function bmOpenTo(G) { return Math.max(G.fa || 0, G.lg ? 8 : 0); }      // the farthest area it knows
function bmWarp(ui, G, V, a) {                                // from the world map to a town
  if (!(a >= 0 && a <= 8) || a > (G.fa || 0)) { V.note = ui.t("You have not been there yet", "まだ 行ったことが ありません"); return; }
  bmPut(G, a); V.view = "field"; V.come = V.say = V.turn = V.path = null; V.go = -1; V.toast = { x: BM_AREAS[a].n, at: Date.now() }; V.name = a; gSound(ui, "warperGrunt1", 0.25, 1.4); bmSave(ui.pid);
}
