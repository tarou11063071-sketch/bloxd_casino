// ============================================================================
// 04_dmon_battle.js  -  BLOKEMON: one turn of a battle. Nothing here knows about the screen.
// ----------------------------------------------------------------------------
//   B     { k "wild" "trainer" "vs", S [side, side], E [events], need [side 0 has to choose a new one, side 1], over: null | 0 | 1 = who won | 2 = got away | 3 = caught }
//   side  { T creatures, i who fights, rk [ranks -6 ... 6, places like bmStats], seed 1 = loses HP to the other side every turn, gd how often it guarded in a row, rest 1 = cannot move next time, load place of the move it gathers power for, away 1 = nothing can hit it, sub HP of its double, lock the only move it may use (choice items), ate {place: 1} whose item is used up in this battle, wr wl wn turns of the walls against physical, special, status moves, smart 0 - 1, n name (the other trainer, both players) }
//   action  ["mv", place] ["sw", place] ["it", item, place] ["run"]
//   bmTurn(B, [action, action]) does everything at once and writes down events; every phone shows them at its own speed, in its own language:
//     m text (x = [en, jp, what {0} {1} mean])   p the name of an ability pops up   h HP   t status   s another one comes   f falls   a attacks   l level   x XP   b ball   u rank
// ============================================================================
function bmBattle(k, T0, T1, more) {
  function side(T) { for (var i = 0; i < T.length && T[i].h <= 0;) i++; return { T: T, i: Math.min(i, T.length - 1), rk: [0, 0, 0, 0, 0, 0], smart: 0.5, seed: 0, gd: 0, rest: 0, load: -1, lock: -1, ate: {}, away: 0, sub: 0, wr: 0, wl: 0, wn: 0 }; }
  var B = { k: k, S: [side(T0), side(T1)], E: [], need: [0, 0], over: null, tries: 0, turn: 0, evo: [] }, q;
  for (q in more) B[q] = more[q];
  return B;
}
function bmMe(S) { return S.T[S.i]; }
function bmEv(B, e) { B.E.push(e); }
function bmSay(B, en, jp, ...a) { bmEv(B, { k: "m", x: [en, jp], a: a }); }      // never "arguments": the game refuses such code
function bmRef(B, s) { return { side: s, s: bmMe(B.S[s]).s }; }
function bmSnap(u) { return { s: u.s, h: u.h, H: bmMax(u), t: u.t, l: u.l, x: u.x }; }
function bmHp(B, s, hit) { var u = bmMe(B.S[s]); if (u.h <= 0 && B.first === null) B.first = s; bmEv(B, { k: "h", s: s, v: u.h, H: bmMax(u), hit: hit }); }
function bmRankK(r) { return r < 0 ? 2 / (2 - r) : (2 + r) / 2; }
function bmCode(S) { return bmAbi(bmMe(S)).c; }                // code of the ability of who fights
function bmHold(S) { var o = bmMe(S).o; return o && !S.ate[S.i] ? BM_HELD[o].c : ""; }      // code of what it holds
function bmEat(B, s) { B.S[s].ate[B.S[s].i] = 1; }            // used up, until the battle is over
function bmTell(B, s) { bmEv(B, { k: "p", s: s, x: bmAbi(bmMe(B.S[s])).n }); }      // the name of its ability pops up
function bmVal(S, k, r) {                                     // a value in the battle. r = the rank, if it is not the usual one
  var u = bmMe(S), a = bmCode(S), o = bmHold(S), q = bmRankK(r === undefined ? S.rk[k] : r);
  if (k === 1) q *= (a === "H" ? 1.5 : a === "G" && u.t ? 1.5 : 1) * (o === "b1" ? 1.5 : 1);
  if (k === 3 && o === "b3" || k === 5 && o === "b5" || k === 4 && o === "v" || (k === 2 || k === 4) && o === "y" && BM_DEX[u.s].ev) q *= 1.5;
  return Math.max(1, bmStats(u)[k] * q * (k === 5 && u.t === 2 ? 0.5 : 1));
}
function bmCan(S, i) {                                        // may it use the move at this place?
  var u = bmMe(S), m = BM_MOVES[u.m[i]];
  return !!m && u.p[i] > 0 && !(S.lock >= 0 && S.lock !== i && u.p[S.lock] > 0) && !(m.k === "x" && bmHold(S) === "v");
}
function bmSoak(B, s, m) { var c = bmCode(B.S[1 - s]); return c.charAt(0) === "a" && Number(c.charAt(1)) === m.ty && m.id !== BM_STRUGGLE; }      // the ability of the other one swallows this type
function bmLose(B, s, n) { var u = bmMe(B.S[s]); u.h = Math.max(0, u.h - Math.max(1, Math.floor(n))); bmHp(B, s, 1); bmSnack(B, s); }
function bmGain(B, s, n) { var u = bmMe(B.S[s]), H = bmMax(u); if (u.h <= 0 || u.h >= H) return false; u.h = Math.min(H, u.h + Math.max(1, Math.floor(n))); bmHp(B, s); return true; }
function bmSnack(B, s) {                                      // the berry that is eaten at half HP
  var u = bmMe(B.S[s]), H = bmMax(u);
  if (u.h > 0 && u.h <= H / 2 && bmHold(B.S[s]) === "s") { bmGain(B, s, H / 4); bmSay(B, "{0} ate its berry!", "{0}は オボンのみを 食べた!", bmRef(B, s)); bmEat(B, s); }
}
function bmDesperate(u) { var q = u.h / bmMax(u); return q < 0.05 ? 200 : q < 0.1 ? 150 : q < 0.2 ? 100 : q < 0.35 ? 80 : q < 0.7 ? 40 : 20; }      // power of Flail
function bmHurt(B, s, m, crit, roll) {                        // damage of a move of side s
  var a = B.S[s], d = B.S[1 - s], p = m.k === "p", u = bmMe(a), e = bmMe(d), ca = bmCode(a), cd = bmCode(d), o = bmHold(a), own = BM_DEX[u.s].ty.indexOf(m.ty) >= 0 && m.id !== BM_STRUGGLE,
    ra = cd === "U" ? 0 : a.rk[p ? 1 : 3], rd = ca === "U" ? 0 : d.rk[p ? 2 : 4], A = bmVal(a, p ? 1 : 3, crit ? Math.max(0, ra) : ra), D = bmVal(d, p ? 2 : 4, crit ? Math.min(0, rd) : rd), eff = m.id === BM_STRUGGLE ? 1 : bmEff(m.ty, e.s), k = 1;
  if (!eff || bmSoak(B, s, m)) return 0;
  A *= m.fx === "H" ? u.h / bmMax(u) : m.fx === "i" ? bmDesperate(u) : 1;
  if (m.fx.charAt(0) === "j") return Number(m.fx.slice(1)); if (m.fx === "v") return Math.max(1, e.h >> 1);
  if (ca.charAt(0) === "t" && Number(ca.charAt(1)) === m.ty && u.h <= bmMax(u) / 3) k *= 1.5;
  k *= (ca === "w" && m.pow <= 60 ? 1.5 : 1) * (ca === "L" && eff < 1 ? 2 : 1) * (ca === "X" && crit ? 1.5 : 1) * (ca === "O" ? 1.2 : 1) * (own ? ca === "T" ? 2 : 1.5 : 1);
  k *= (o === "o" ? 1.3 : 1) * (o === "e" && eff > 1 ? 1.2 : 1) * (o.charAt(0) === "t" && Number(o.charAt(1)) === m.ty ? 1.2 : 1) * (o === (p ? "1" : "3") ? 1.1 : 1);
  k *= (cd === "d" && (m.ty === 2 || m.ty === 3) ? 0.5 : 1) * (cd === "F" && eff > 1 ? 0.75 : 1) * (cd === "m" && e.h >= bmMax(e) ? 0.5 : 1);
  return Math.max(1, Math.floor(((2 * u.l / 5 + 2) * m.pow * (m.fx === "y" && e.t ? 2 : 1) * A / D / 50 + 2) * k * eff * (crit ? 1.5 : 1) * roll * ((p ? d.wr : d.wl) && !crit ? 0.5 : 1) * (p && u.t === 3 && ca !== "G" ? 0.5 : 1)));
}
function bmMoveOf(S, i) { return BM_MOVES[bmMe(S).m.some(function (m, j) { return bmCan(S, j); }) ? bmMe(S).m[i] : BM_STRUGGLE]; }
function bmTurn(B, A) {
  var n, Q = [0, 1].filter(function (s) { return A[s]; }).map(function (s) {
    var a = A[s], S = B.S[s], m = a[0] === "mv" && bmMoveOf(S, a[1]);
    return [s, a, m ? (m.fx === "g" ? 2 : m.fx === "q" ? 1 : 0) + (m.k === "x" && bmCode(S) === "P" ? 1 : 0) + (bmHold(S) === "q" && Math.random() < 0.2 ? 0.5 : 0) : 9, bmVal(S, 5) + Math.random() * 0.5];
  }).sort(function (x, y) { return y[2] - x[2] || (B.room ? x[3] - y[3] : y[3] - x[3]); });
  B.turn++; B.flinch = [0, 0]; B.guard = [0, 0]; B.first = null;      // first: whose HP were gone first in this turn
  Q.forEach(function (q) { if (B.over === null && bmMe(B.S[q[0]]).h > 0) bmAct(B, q[0], q[1]); });
  n = bmRand(2);
  [n, 1 - n].forEach(function (s) {                           // poison and burn
    var u = bmMe(B.S[s]), n;
    if (B.over !== null || u.h <= 0 || u.t !== 1 && u.t !== 3 || bmCode(B.S[s]) === "x") return;
    if (u.t === 1 && bmCode(B.S[s]) === "q") { if (bmGain(B, s, bmMax(u) / 8)) bmTell(B, s); return; }
    n = Math.max(1, Math.floor(bmMax(u) / (u.t === 1 ? 8 : 12))); u.h = Math.max(0, u.h - n);
    bmSay(B, u.t === 1 ? "{0} is hurt by poison!" : "{0} is hurt by its burn!", u.t === 1 ? "{0}は どくの ダメージを受けた!" : "{0}は やけどの ダメージを受けた!", bmRef(B, s)); bmHp(B, s, 1); bmSnack(B, s);
  });
  [n, 1 - n].forEach(function (s) {                           // the sprout takes HP for the other side
    var u = bmMe(B.S[s]), e = bmMe(B.S[1 - s]), n;
    if (B.over !== null || !B.S[s].seed || u.h <= 0 || e.h <= 0 || bmCode(B.S[s]) === "x") return;
    n = Math.min(u.h, Math.max(1, Math.floor(bmMax(u) / 10))); u.h -= n;
    bmSay(B, "The sprout takes HP from {0}!", "すいとりのめが {0}の HPを うばう!", bmRef(B, s)); bmHp(B, s, 1);
    if (e.h < bmMax(e)) { e.h = Math.min(bmMax(e), e.h + n); bmHp(B, 1 - s); }
  });
  [n, 1 - n].forEach(function (s) { if (B.over === null && bmMe(B.S[s]).h > 0) bmRound(B, s); });
  [0, 1].forEach(function (s) { ["wr", "wl", "wn"].forEach(function (k) { if (B.S[s][k] && !--B.S[s][k]) bmSay(B, "The wall of {0} is gone!", "{0}を 守る力が 消えた!", bmRef(B, s)); }); });
  if (B.room && !--B.room) bmSay(B, "The room is normal again!", "ふしぎな空間が 元に戻った!");
  if (B.over === null) bmFallen(B);
}
function bmRound(B, s) {                                      // what abilities and items do at the end of a turn
  var S = B.S[s], u = bmMe(S), c = bmCode(S), o = bmHold(S), H = bmMax(u);
  if (o === "l" && bmGain(B, s, H / 16)) bmSay(B, "{0} eats its leftovers.", "{0}は たべのこしで 少し 回復した。", bmRef(B, s));
  if (c === "e" && u.t && Math.random() < 0.34) { bmTell(B, s); u.t = 0; bmEv(B, { k: "t", s: s, v: 0 }); bmSay(B, "{0} is healthy again!", "{0}の 状態異常が 治った!", bmRef(B, s)); }
  if (c === "v" && S.rk[5] < 6) { bmTell(B, s); bmRank(B, s, 5, 1); }
  if (c === "V" && bmMe(B.S[1 - s]).h > 0 && bmCode(B.S[1 - s]) !== "x") { bmTell(B, s); bmLose(B, 1 - s, bmMax(bmMe(B.S[1 - s])) / 16); bmSay(B, "The void takes HP from {0}!", "ヴォイドが {0}の HPを のみこむ!", bmRef(B, 1 - s)); }
  if ((o === "B" || o === "P") && !u.t && u.h > 0) bmIll(B, s, o === "B" ? 3 : 1);
}
function bmEnter(B, s) {                                      // an ability that works when its owner comes in
  var S = B.S[s], O = B.S[1 - s];
  if (B.over !== null || bmMe(S).h <= 0 || bmMe(O).h <= 0 || bmCode(S) !== "I") return;
  bmTell(B, s); bmRank(B, 1 - s, 1, -1, true, true);
}
function bmBegin(B) { var s = bmVal(B.S[0], 5) >= bmVal(B.S[1], 5) ? 0 : 1; bmEnter(B, s); bmEnter(B, 1 - s); }      // both are there: the faster one first
function bmAct(B, s, a) {
  var S = B.S[s], O = B.S[1 - s], u = bmMe(S), go = S.load, m;
  S.load = -1; S.away = 0;
  if (a[0] === "sw") { bmSwap(B, s, a[1]); return; }
  if (a[0] === "it") { bmUse(B, s, a[1], a[2]); return; }
  if (a[0] === "run") {
    if (Math.random() < 0.55 + 0.4 * (bmVal(S, 5) / bmVal(O, 5) - 1) + 0.2 * B.tries++) { bmSay(B, "Got away safely!", "うまく にげきれた!"); B.over = 2; } else bmSay(B, "You cannot get away!", "にげられなかった!");
    return;
  }
  if (S.rest) { S.rest = 0; bmSay(B, "{0} has to rest!", "{0}は 反動で 動けない!", bmRef(B, s)); return; }
  if (B.flinch[s] && bmCode(S) !== "i") { bmSay(B, "{0} flinched!", "{0}は ひるんで 動けない!", bmRef(B, s)); return; }
  if (u.t === 4) {
    if (--u.z > 0) { bmSay(B, "{0} is fast asleep.", "{0}は ぐうぐう ねむっている。", bmRef(B, s)); return; }
    u.t = 0; bmEv(B, { k: "t", s: s, v: 0 }); bmSay(B, "{0} woke up!", "{0}は 目をさました!", bmRef(B, s));
  }
  if (u.t === 2 && Math.random() < 0.25) { bmSay(B, "{0} is paralyzed! It cannot move!", "{0}は 体がしびれて 動けない!", bmRef(B, s)); return; }
  m = bmHit(B, s, go < 0 ? bmMoveOf(S, a[1]) : BM_MOVES[u.m[go]], go < 0 ? a[1] : go, go >= 0);
  if (m === "e" && u.h > 0) { u.h = 0; bmHp(B, s, 1); }
}
function bmHit(B, s, m, place, go) {                          // -> "e" when it blows itself up. go = the power was gathered in the turn before
  var S = B.S[s];
  if (m.id !== BM_STRUGGLE && !go && !bmCan(S, place)) { place = bmMe(S).m.findIndex(function (q, i) { return bmCan(S, i); }); m = BM_MOVES[bmMe(S).m[place]]; }
  if (m.id !== BM_STRUGGLE && bmHold(S).charAt(0) === "b") S.lock = place;
  bmStrike(B, s, m, place, go); return m.fx;
}
function bmStrike(B, s, m, place, go) {
  var S = B.S[s], O = B.S[1 - s], u = bmMe(S), e = bmMe(O), c = m.fx.charAt(0), v = Number(m.fx.slice(1)) || 0, eff, crit, n, i, sum = 0, times, had = O.sub > 0, ca = bmCode(S), cd = bmCode(O), luck = ca === "g" ? 2 : 1, full;
  if (m.id !== BM_STRUGGLE && !go) u.p[place] = Math.max(0, u.p[place] - (cd === "p" ? 2 : 1));
  bmSay(B, "{0} used {1}!", "{0}の {1}!", bmRef(B, s), m.n);
  if (c !== "g") S.gd = 0;
  if ((c === "a" || c === "A") && !go) {
    S.load = place; S.away = c === "A" ? 1 : 0;
    bmSay(B, S.away ? "{0} went where nothing can hit it!" : "{0} is gathering power!", S.away ? "{0}は 攻撃の とどかない所へ!" : "{0}は 力を ためている!", bmRef(B, s)); return;
  }
  if (O.away && (m.pow || c === "d" || c === "l" || "PZBS".indexOf(c) >= 0)) { bmEv(B, { k: "a", s: s, ty: m.ty, miss: 1 }); bmSay(B, "It missed!", "しかし はずれた!"); return; }
  if (B.guard[1 - s] && (m.pow || c === "d" || c === "l" || "PZBS".indexOf(c) >= 0)) { bmEv(B, { k: "a", s: s, ty: m.ty, miss: 1 }); bmSay(B, "{0} blocked it!", "{0}は 攻撃を 防いだ!", bmRef(B, 1 - s)); return; }
  if (had && !m.pow && (c === "d" || c === "l" || c && "PZBS".indexOf(c) >= 0)) { bmSay(B, "But it failed!", "しかし うまく決まらない!"); return; }
  if (m.acc && Math.random() * 100 >= m.acc * (ca === "y" ? 1.3 : 1) * (bmHold(S) === "w" ? 1.1 : 1) * (bmHold(O) === "d" ? 0.9 : 1)) { bmEv(B, { k: "a", s: s, ty: m.ty, miss: 1 }); bmSay(B, "It missed!", "しかし はずれた!"); return; }
  bmEv(B, { k: "a", s: s, ty: m.ty, x: m.k === "x" });
  if (m.pow) {
    eff = m.id === BM_STRUGGLE ? 1 : bmEff(m.ty, e.s);
    if (bmSoak(B, s, m)) {                                    // it likes this type
      bmTell(B, 1 - s); if (m.ty < 3) bmRank(B, 1 - s, m.ty === 1 ? 1 : 3, 1, true); else if (!bmGain(B, 1 - s, bmMax(e) / 4)) bmSay(B, "It has no effect on {0}...", "{0}には 効果が ない...", bmRef(B, 1 - s)); else bmSay(B, "{0} feels better!", "{0}は HPを 回復した!", bmRef(B, 1 - s));
      return;
    }
    if (!eff) { bmSay(B, "It has no effect on {0}...", "{0}には 効果が ない...", bmRef(B, 1 - s)); return; }
    times = c === "m" ? [2, 2, 3, 3, 4, 5][bmRand(6)] : c === "t" ? v : 1;
    for (i = 0; i < times && e.h > 0; i++) {
      crit = c !== "j" && c !== "v" && cd !== "A" && Math.random() < (c === "c" ? 0.22 : 0.06) * (ca === "K" ? 3 : 1) * (bmHold(S) === "c" ? 2.5 : 1);
      n = Math.min(e.h, bmHurt(B, s, m, crit, 0.85 + Math.random() * 0.15)); full = e.h >= bmMax(e);
      if (O.sub > 0) { n = Math.min(n, O.sub); O.sub -= n; sum += n; bmSay(B, O.sub ? "The double took the hit!" : "The double is gone!", O.sub ? "みがわりが 攻撃を 受けた!" : "みがわりは 消えてしまった!"); continue; }
      if (n >= e.h && full && e.h > 1 && (cd === "S" || bmHold(O) === "f")) { n = e.h - 1; full = 2; }
      e.h -= n; sum += n;
      bmHp(B, 1 - s, eff > 1 ? 2 : 1);
      if (full === 2) { if (cd === "S") bmTell(B, 1 - s); else bmEat(B, 1 - s); bmSay(B, "{0} held on!", "{0}は こらえた!", bmRef(B, 1 - s)); }
      if (crit) bmSay(B, "A critical hit!", "急所に 命中!");
    }
    if (times > 1) bmSay(B, "Hit " + i + " times!", i + "回 当たった!");
    if (c === "j" || c === "v") eff = 1;
    if (eff > 1) bmSay(B, "It is super effective!", "効果は バツグンだ!"); else if (eff < 1) bmSay(B, "It is not very effective...", "効果は いまひとつ...");
    if (c === "k" && u.h > 0) { u.h = Math.min(bmMax(u), u.h + Math.max(1, Math.floor(sum * v / 100))); bmHp(B, s); bmSay(B, "{0} drained HP!", "{0}は HPを すいとった!", bmRef(B, s)); }
    if (c === "r" && ca !== "r" && ca !== "x") { u.h = Math.max(0, u.h - Math.max(1, Math.floor(sum * v / 100))); bmHp(B, s, 1); bmSay(B, "{0} was hurt too!", "{0}も 反動の ダメージ!", bmRef(B, s)); }
    bmAfter(B, s, m, sum, eff, had);
    if (e.h <= 0) { if (c === "b") S.rest = 1; return; }
    if (c === "b") S.rest = 1;
    if (had && (c === "f" || c === "d" || c && "PZBS".indexOf(c) >= 0)) return;
    if (c === "f" && Math.random() * 100 < v * luck || bmHold(S) === "g" && Math.random() < 0.1) B.flinch[1 - s] = 1;
  }
  if (c === "h") {
    if (u.h >= bmMax(u)) bmSay(B, "The HP are full already.", "HPは もう まんたんだ。");
    else { u.h = Math.min(bmMax(u), u.h + Math.ceil(bmMax(u) * v / 100)); bmHp(B, s); bmSay(B, "{0} feels better!", "{0}は HPを 回復した!", bmRef(B, s)); }
  } else if ("PZBS".indexOf(c) >= 0 && c) {
    if (Math.random() * 100 < v * luck) bmIll(B, 1 - s, "PZBS".indexOf(c) + 1, !m.pow);
    else if (!m.pow) bmSay(B, "But it failed!", "しかし うまく決まらない!");
  } else if (c === "g") {                                     // twice in a row works less often
    if (Math.random() < Math.pow(0.35, S.gd)) { B.guard[s] = 1; S.gd++; bmSay(B, "{0} is on guard!", "{0}は 守りの かまえを とった!", bmRef(B, s)); }
    else { S.gd = 0; bmSay(B, "But it failed!", "しかし うまく決まらない!"); }
  } else if (c === "l") {
    if (O.seed || BM_DEX[e.s].ty.indexOf(1) >= 0) bmSay(B, "It has no effect on {0}...", "{0}には 効果が ない...", bmRef(B, 1 - s));
    else { O.seed = 1; bmSay(B, "A sprout grows on {0}!", "{0}に すいとりのめが 生えた!", bmRef(B, 1 - s)); }
  } else if (c === "R" || c === "L" || c === "N") {
    n = { R: "wr", L: "wl", N: "wn" }[c];
    if (S[n]) bmSay(B, "But it failed!", "しかし うまく決まらない!");
    else { S[n] = 5; bmSay(B, c === "R" ? "{0} halves physical damage!" : c === "L" ? "{0} halves special damage!" : "{0} is safe from status!", c === "R" ? "{0}は 物理攻撃に 強くなった!" : c === "L" ? "{0}は 特殊攻撃に 強くなった!" : "{0}は 状態異常に ならなくなった!", bmRef(B, s)); }
  } else if (c === "T") {
    B.room = B.room ? 0 : 6; bmSay(B, B.room ? "Now the slower one acts first!" : "The room is normal again!", B.room ? "おそい方が 先に動く 空間になった!" : "ふしぎな空間が 元に戻った!");
  } else if (c === "X") {                                     // the ranks named by the digits change sides
    m.fx.slice(1).split("").forEach(function (k) { n = S.rk[k]; S.rk[k] = O.rk[k]; O.rk[k] = n; }); bmSay(B, "The stat changes were swapped!", "能力の変化を 入れかえた!");
  } else if (c === "C") {
    S.rk = O.rk.slice(); bmSay(B, "{0} copied the stat changes!", "{0}は 能力の変化を コピーした!", bmRef(B, s));
  } else if (c === "s") {
    n = Math.floor(bmMax(u) / 4);
    if (S.sub || u.h <= n) bmSay(B, "But it failed!", "しかし うまく決まらない!");
    else { u.h -= n; S.sub = n; bmHp(B, s, 1); bmSay(B, "{0} made a double!", "{0}の みがわりが あらわれた!", bmRef(B, s)); }
  } else if (c === "D") {
    n = bmMax(u) >> 1;
    if (S.rk[1] > 5 || u.h <= n) bmSay(B, "But it failed!", "しかし うまく決まらない!");
    else { u.h -= n; bmHp(B, s, 1); bmRank(B, s, 1, 12, true); }
  } else if (c === "M") {                                     // any move; it hits at once
    do n = bmRand(BM_STRUGGLE); while (/[Me]/.test(BM_MOVES[n].fx));
    bmStrike(B, s, BM_MOVES[n], place, true);
  } else if (c === "n") {
    S.rk = [0, 0, 0, 0, 0, 0]; O.rk = [0, 0, 0, 0, 0, 0]; bmSay(B, "All stat changes are gone!", "おたがいの 能力の変化が 元に戻った!");
  } else if (c === "z") {
    if (u.h >= bmMax(u)) bmSay(B, "The HP are full already.", "HPは もう まんたんだ。");
    else { u.h = bmMax(u); u.t = 4; u.z = 3; bmEv(B, { k: "t", s: s, v: 4 }); bmHp(B, s); bmSay(B, "{0} sleeps and is well again!", "{0}は ねむって 元気になった!", bmRef(B, s)); }
  } else if (c === "w") {
    if (!u.t && (!v || u.h >= bmMax(u))) bmSay(B, "But it failed!", "しかし うまく決まらない!");
    else { if (u.t) { u.t = 0; bmEv(B, { k: "t", s: s, v: 0 }); } u.h = Math.min(bmMax(u), u.h + Math.ceil(bmMax(u) * v / 100)); bmHp(B, s); bmSay(B, "{0} feels better!", "{0}は 元気を 取りもどした!", bmRef(B, s)); }
  } else if (c === "u" || c === "d" || c === "o") {            // o = its own values go down after a very strong move
    v = m.fx.split("/")[0].split(":");
    if (!v[1] || Math.random() * 100 < v[1] * luck) for (i = 1; i < v[0].length; i += 2) bmRank(B, c === "d" ? 1 - s : s, " adces".indexOf(v[0].charAt(i)), (c === "u" ? 1 : -1) * v[0].charAt(i + 1), !m.pow, c === "d");
    v = m.fx.split("/")[1] || ""; for (i = 0; i < v.length; i += 2) bmRank(B, s, " adces".indexOf(v.charAt(i)), -v.charAt(i + 1), true);
  }
}
function bmAfter(B, s, m, sum, eff, had) {                    // after a hit: what both hold, abilities that answer to a touch
  var S = B.S[s], O = B.S[1 - s], u = bmMe(S), e = bmMe(O), ca = bmCode(S), cd = bmCode(O), H = bmMax(u);
  if (sum && !had) {
    bmSnack(B, 1 - s);
    if (e.h > 0 && cd === "s") { bmTell(B, 1 - s); bmRank(B, 1 - s, 2, 1); }
    if (e.h > 0 && eff > 1 && bmHold(O) === "p") { bmEat(B, 1 - s); bmSay(B, "{0} uses its Weakness Policy!", "{0}の じゃくてんほけんが 発動!", bmRef(B, 1 - s)); bmRank(B, 1 - s, 1, 2); bmRank(B, 1 - s, 3, 2); }
    if (m.k === "p" && u.h > 0) {                             // it was touched
      if (cd === "cr" && ca !== "x") { bmTell(B, 1 - s); bmLose(B, s, H / 8); bmSay(B, "{0} was hurt too!", "{0}も ダメージを 受けた!", bmRef(B, s)); }
      else if (cd.charAt(0) === "c" && cd !== "cr" && !u.t && Math.random() < 0.3) { bmTell(B, 1 - s); bmIll(B, s, "PZB".indexOf(cd.charAt(1)) + 1); }
      if (bmHold(O) === "r" && ca !== "x" && u.h > 0) { bmSay(B, "The helmet hurts {0}!", "ゴツゴツメットが {0}を きずつけた!", bmRef(B, s)); bmLose(B, s, H / 6); }
    }
  }
  if (u.h <= 0) return;
  if (sum && bmHold(S) === "k") bmGain(B, s, sum / 8);
  if (sum && bmHold(S) === "o" && ca !== "x") { bmLose(B, s, H / 10); bmSay(B, "{0} pays with some HP.", "{0}は 命を 少し けずった。", bmRef(B, s)); }
  if (e.h <= 0 && ca === "M" && u.h > 0) { bmTell(B, s); bmRank(B, s, 1, 1); }
}
var BM_ILL = [null, ["{0} was poisoned!", "{0}は どくを あびた!"], ["{0} is paralyzed!", "{0}は まひして 動きにくい!"], ["{0} was burned!", "{0}は やけどを した!"], ["{0} fell asleep!", "{0}は ねむってしまった!"]];
function bmIll(B, s, t, loud) {
  var u = bmMe(B.S[s]), no = BM_DEX[u.s].ty.indexOf([0, 7, 4, 2, -1][t]) >= 0;
  if (bmCode(B.S[s]) === "n" + (t === 1 ? 1 : t === 2 ? 2 : t === 4 ? 4 : 3)) { if (loud) { bmTell(B, s); bmSay(B, "It has no effect on {0}...", "{0}には 効果が ない...", bmRef(B, s)); } return; }
  if (B.S[s].wn) { if (loud) bmSay(B, "{0} is protected!", "{0}は 守られている!", bmRef(B, s)); return; }
  if (u.t || no) { if (loud) bmSay(B, no ? "It has no effect on {0}..." : "But it failed!", no ? "{0}には 効果が ない..." : "しかし うまく決まらない!", bmRef(B, s)); return; }
  u.t = t; u.z = t === 4 ? 2 + bmRand(3) : 0;
  bmEv(B, { k: "t", s: s, v: t }); bmSay(B, BM_ILL[t][0], BM_ILL[t][1], bmRef(B, s));
  if (bmHold(B.S[s]) === "m") { bmEat(B, s); u.t = 0; bmEv(B, { k: "t", s: s, v: 0 }); bmSay(B, "{0} ate its Lum Berry!", "{0}は ラムのみで 治った!", bmRef(B, s)); }
}
function bmRank(B, s, k, n, loud, foe) {                      // foe = the other side does it
  var R = B.S[s].rk, was = R[k];
  if (foe && n < 0 && bmCode(B.S[s]) === "C") { if (loud) { bmTell(B, s); bmSay(B, "{0} does not get weaker!", "{0}の 能力は 下がらない!", bmRef(B, s)); } return; }
  R[k] = Math.max(-6, Math.min(6, was + n));
  if (R[k] === was) { if (loud) bmSay(B, n > 0 ? "It cannot go higher!" : "It cannot go lower!", n > 0 ? "これ以上 上がらない!" : "これ以上 下がらない!"); return; }
  bmEv(B, { k: "u", s: s, n: n });
  bmSay(B, "{1} of {0} " + (n > 1 ? "rose a lot!" : n > 0 ? "rose!" : n < -1 ? "fell a lot!" : "fell!"), "{0}の {1}が " + (n > 1 ? "ぐーんと 上がった!" : n > 0 ? "上がった!" : n < -1 ? "がくっと 下がった!" : "下がった!"), bmRef(B, s), BM_STATS[k]);
  if (n < 0 && bmHold(B.S[s]) === "h") { bmEat(B, s); B.S[s].rk = R.map(function (q) { return Math.max(0, q); }); bmSay(B, "{0} uses its White Herb!", "{0}は しろいハーブで 元に戻った!", bmRef(B, s)); }
  if (foe && n < 0 && bmCode(B.S[s]) === "D") { bmTell(B, s); bmRank(B, s, 1, 2); }
}
function bmSwap(B, s, i, first) {
  var S = B.S[s], was = bmMe(S);
  if (!S.T[i] || S.T[i].h <= 0) return;
  if (was.h > 0 && !first) bmSay(B, "{0}, come back!", "{0}は もどった!", bmRef(B, s));
  if (was.h > 0 && !first) { if (bmCode(S) === "R") was.h = Math.min(bmMax(was), was.h + Math.floor(bmMax(was) / 3)); if (bmCode(S) === "N") was.t = 0; }
  S.i = i; S.lock = -1; S.rk = [0, 0, 0, 0, 0, 0]; S.seed = S.gd = S.rest = S.away = S.sub = 0; S.load = -1; B.need[s] = 0;
  bmEv(B, { k: "s", s: s, u: bmSnap(S.T[i]), i: i });
  if (B.k === "wild" && s) bmSay(B, "{0} appeared!", "{0}が あらわれた!", bmRef(B, s));
  else if (S.n) bmSay(B, "{1} sent out {0}!", "{1}は {0}を くり出した!", BM_DEX[S.T[i].s].n, S.n);
  else bmSay(B, "Go, {0}!", "ゆけっ! {0}!", bmRef(B, s));
  if (!B.wait) bmEnter(B, s);
}
function bmUse(B, s, n, i) {                                  // an item in a battle (only side 0 has a bag)
  var it = BM_ITEMS[n], c = it[3].charAt(0), v = Number(it[3].slice(1)), S = B.S[s], u = S.T[i], e = bmMe(B.S[1]), H, r, k;
  B.G.it[n]--;
  if (c === "o") {
    H = bmMax(e); r = (3 * H - 2 * e.h) / (3 * H) * BM_DEX[e.s].c * v * (e.t === 4 ? 2 : e.t ? 1.5 : 1); r = Math.min(1, r / 255);
    bmSay(B, "You threw a {0}!", "{0}を 投げた!", it); r = Math.pow(r, 0.3); for (k = 0; k < 3 && Math.random() < r; k++) { }
    bmEv(B, { k: "b", n: k, it: n });
    if (k > 2) { bmSay(B, "Gotcha! {0} was caught!", "やった! {0}を つかまえた!", bmRef(B, 1)); B.over = 3; } else bmSay(B, ["Oh no! It broke free!", "It almost worked!", "So close!"][k], ["だめだ! 出てきてしまった!", "あと少しだったのに!", "おしい! もうちょっと!"][k]);
    return;
  }
  bmSay(B, "You used {0}!", "{0}を 使った!", it); bmItem(u, n);
  if (i === S.i) { bmEv(B, { k: "t", s: s, v: u.t }); bmHp(B, s); }
}
function bmItem(u, n) {                                       // false = it would do nothing
  var c = BM_ITEMS[n][3].charAt(0), H = bmMax(u);
  if (c === "h") { if (u.h <= 0 || u.h >= H) return false; u.h = Math.min(H, u.h + Number(BM_ITEMS[n][3].slice(1))); if (n === 5) u.t = 0; }
  else if (c === "c") { if (!u.t || u.h <= 0) return false; u.t = 0; }
  else if (c === "r") { if (u.h > 0) return false; u.h = Math.ceil(H / 2); u.t = 0; }
  else return false;
  return true;
}
function bmFallen(B) {                                        // who has no HP left?
  if (B.over === null && !bmAlive(B.S[0].T) && !bmAlive(B.S[1].T)) {      // both at once
    if (B.k === "vs") B.over = B.first ? 0 : 1;
    else { bmMe(B.S[0]).h = 1; bmHp(B, 0); bmSay(B, "{0} is still standing with 1 HP!", "{0}は HP1で ふみとどまった!", bmRef(B, 0)); }
  }
  [1, 0].forEach(function (s) {
    var S = B.S[s], u = bmMe(S), n = 0, i;
    if (u.h > 0 || B.need[s]) return;
    u.t = 0; bmEv(B, { k: "f", s: s }); bmSay(B, "{0} fainted!", "{0}は たおれた!", bmRef(B, s));
    if (s && B.k !== "vs") bmXp(B, u);
    if (!bmAlive(S.T)) { if (B.over === null) B.over = 1 - s; return; }
    if (s && B.k !== "vs") { for (i = 0; S.T[i].h <= 0;) i++; n = 1; B.later = i; } else B.need[s] = 1;
    if (n) bmSwap(B, 1, B.later);
  });
}
function bmXp(B, e) {                                         // who fought gets all of it, the others half
  var S = B.S[0], all = Math.floor(bmXpGive(e, B.k !== "wild") * (S.T.some(function (u) { return u.o && BM_HELD[u.o].c === "E"; }) ? 1.5 : 1)), first = S.i;
  if (!bmAlive(S.T)) return;
  S.T.forEach(function (u, i) {
    var l = u.l, was;
    if (u.h <= 0 || u.l >= BM_TOP) return;
    u.x += Math.max(1, Math.floor(i === first ? all : all / 2));
    if (i === first) bmSay(B, "{0} got {1} XP!", "{0}は 経験値を {1} もらった!", { side: 0, s: u.s }, all);
    while (u.l < BM_TOP && u.x >= bmNeed(u.l + 1)) { bmKeep(u, function () { u.l++; }); }
    if (i === first) bmEv(B, { k: "x", x: u.x, l: u.l, H: bmMax(u), v: u.h, up: u.l > l });
    if (u.l === l) return;
    bmSay(B, "{0} is now level {1}!", "{0}は レベル{1}に 上がった!", { side: 0, s: u.s }, u.l);
    bmLearn(u.s).forEach(function (q) {
      if (q[0] <= l || q[0] > u.l || u.m.indexOf(q[1]) >= 0) return;
      if (u.m.length < 4) { u.m.push(q[1]); u.p.push(BM_MOVES[q[1]].pp); bmSay(B, "{0} learned {1}!", "{0}は {1}を おぼえた!", { side: 0, s: u.s }, BM_MOVES[q[1]].n); }
      else bmSay(B, "New move {1}: see CHANGE MOVES", "新しい技 {1}! 「技を変更」で使えます", { side: 0, s: u.s }, BM_MOVES[q[1]].n);
    });
    was = BM_DEX[u.s]; if (was.ev && u.l >= was.ev && B.evo.indexOf(u) < 0) B.evo.push(u);
  });
}
function bmAi(B, s) {                                         // the computer chooses a move
  var S = B.S[s], O = B.S[1 - s], u = bmMe(S), e = bmMe(O), top = -1, best = 0;
  u.m.forEach(function (id, i) {
    var m = BM_MOVES[id], v = 0, c = m.fx.charAt(0), k;
    if (!bmCan(S, i)) return;
    if (m.pow) { v = Math.min(1.1, bmHurt(B, s, m, false, 0.92) * (c === "m" ? 3 : 1) / e.h) * (m.acc || 100) / 100; if (c === "r" && u.h < bmMax(u) / 4) v *= 0.5; if (c === "t") v = Math.min(1.1, v * m.fx.charAt(1)); if (c === "b") v *= v < 0.9 ? 0.6 : 1; if (c === "a" || c === "A") v *= 0.55; if (c === "e") v *= u.h < bmMax(u) * 0.3 ? 0.9 : 0.15; }
    else if (c === "g") v = S.gd ? 0 : O.seed || e.t === 1 || e.t === 3 ? 0.35 : 0.1;
    else if (c === "l") v = O.seed || BM_DEX[e.s].ty.indexOf(1) >= 0 || e.h < bmMax(e) * 0.5 ? 0 : 0.42;
    else if (c === "R" || c === "L" || c === "N") v = S[{ R: "wr", L: "wl", N: "wn" }[c]] ? 0 : 0.3;
    else if (c === "s") v = S.sub || u.h < bmMax(u) * 0.6 ? 0 : 0.3;
    else if (c === "T") v = !B.room && bmVal(S, 5) < bmVal(O, 5) ? 0.35 : 0;
    else if (c === "D") v = u.h > bmMax(u) * 0.9 && S.rk[1] < 2 ? 0.35 : 0;
    else if (c === "M") v = 0.3;
    else if (c === "X" || c === "C") v = O.rk.reduce(function (a, q, j) { return a + q - S.rk[j]; }, 0) > 1 ? 0.45 : 0;
    else if (c === "n") v = O.rk.reduce(function (a, q, j) { return a + q - S.rk[j]; }, 0) > 1 ? 0.45 : 0;
    else if (c === "z") v = u.h < bmMax(u) * 0.3 ? 0.55 : 0;
    else if (c === "w") v = u.t || u.h < bmMax(u) * 0.4 ? 0.5 : 0;
    else if (c === "h") v = u.h < bmMax(u) * 0.45 ? 0.6 : 0;
    else if ("PZBS".indexOf(c) >= 0) v = e.t || BM_DEX[e.s].ty.indexOf([7, 4, 2, -1]["PZBS".indexOf(c)]) >= 0 ? 0 : 0.42 * m.acc / 100;
    else { k = " adces".indexOf(m.fx.charAt(1)); v = c === "u" ? S.rk[k] < 2 && u.h > bmMax(u) * 0.6 ? 0.3 : 0 : O.rk[k] > -2 ? 0.2 : 0; }
    v += Math.random() * (1.05 - S.smart);
    if (v > top) { top = v; best = i; }
  });
  return ["mv", best];
}
