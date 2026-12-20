// ============================================================================
// 05_bowling.js  -  Bowling  (/bowling)   meshes: 11 (10 pins + 1 ball)
// ----------------------------------------------------------------------------
// Lane of real blocks: maple lane r = -1..1, gray gutters r = -2 / 2, f = 0..17,
// black back wall at f = 18. Surface height 1 (top of the floor-level blocks).
// Hold the ball item:
//   right click            = roll toward where you look (stand where you want on the lane start)
//   left click             = power WEAK -> MID -> POWER
//   left click looking down = curve STRAIGHT -> LEFT -> RIGHT
// 5 frames (the 5th frame has bonus rolls like a 10th frame). STRIKE / SPARE.
// ============================================================================
var BW_CONFIG = {
  LANE: ["Maple Wood Planks", "Maple Planks", "Oak Wood Planks", "Planks"],
  GUTTER: ["Gray Concrete", "Gray Wool"],
  BACK: ["Black Concrete", "Black Wool"],
  FRAMES: 5,
  POWERS: [["WEAK", 6], ["MID", 9], ["POWER", 12.5]],      // name, blocks per second
  CURVES: [["STRAIGHT", 0], ["LEFT", -1], ["RIGHT", 1]],
  CURVE_ACCEL: 0.9,               // sideways acceleration of a curve ball (blocks/s per s)
  BALL_SIZE: 0.5, BALL_COLOR: "#141418",
  PIN_W: 0.16, PIN_H: 0.42, PIN_COLOR: "#f4f4f4",
  PIN_KICK: 0.65,                 // part of the ball speed given to a hit pin
  CHAIN: 0.7,                     // speed kept when a moving pin knocks another pin
  END_WAIT_MS: 1800,              // after the ball reaches the end, wait for pins
  ITEM_TYPES: ["Coal", "Stick"],
  ITEM_NAME: "Bowling Ball"
};
var BW_LEN = 18, BW_HALF = 1.5, BW_TOP = 1;
var BW_PINS = [[0, 14.5], [-0.3, 15], [0.3, 15], [-0.6, 15.5], [0, 15.5], [0.6, 15.5],
               [-0.9, 16], [-0.3, 16], [0.3, 16], [0.9, 16]];

SP_STR.en.bwGot = "[ BOWLING ] Ball ({0}) given. Right click = roll, left click = power, left click looking down = curve.";
SP_STR.jp.bwGot = "[ ボウリング ] ボール ({0}) を渡しました。右クリック = 投球、左クリック = パワー、下を向いて左クリック = カーブ。";
SP_STR.en.bwNoItem = "[ BOWLING ] Could not give the ball item (see /sport_errors).";
SP_STR.jp.bwNoItem = "[ ボウリング ] ボールを渡せませんでした (/sport_errors)。";
SP_STR.en.bwPlaced = "[ BOWLING ] Lane placed. {0} frames.";
SP_STR.jp.bwPlaced = "[ ボウリング ] レーンを置きました。{0} フレーム。";
SP_STR.en.bwTitle = "[ BOWLING ]";
SP_STR.jp.bwTitle = "[ ボウリング ]";
SP_STR.en.bwFrame = "Frame {0}/{1}  Roll {2}";
SP_STR.jp.bwFrame = "フレーム {0}/{1}  {2}投目";
SP_STR.en.bwSet = "Power: {0}   Curve: {1}";
SP_STR.jp.bwSet = "パワー: {0}   カーブ: {1}";
SP_STR.en.bwScore = "Score: {0}";
SP_STR.jp.bwScore = "スコア: {0}";
SP_STR.en.bwHintRoll = "> Right click: roll";
SP_STR.jp.bwHintRoll = "> 右クリック: 投球";
SP_STR.en.bwHintWait = "> Rolling...";
SP_STR.jp.bwHintWait = "> 転がっています...";
SP_STR.en.bwHintOver = "> Game over. Right click: new game";
SP_STR.jp.bwHintOver = "> ゲーム終了。右クリックで新しいゲーム";
SP_STR.en.bwHint2 = "Left click: power / look down + left click: curve";
SP_STR.jp.bwHint2 = "左クリック: パワー / 下を向いて左クリック: カーブ";
SP_STR.en.bwStrike = "[ BOWLING ] STRIKE!";
SP_STR.jp.bwStrike = "[ ボウリング ] ストライク!";
SP_STR.en.bwSpare = "[ BOWLING ] SPARE!";
SP_STR.jp.bwSpare = "[ ボウリング ] スペア!";
SP_STR.en.bwGutter = "[ BOWLING ] Gutter...";
SP_STR.jp.bwGutter = "[ ボウリング ] ガター...";
SP_STR.en.bwPins = "[ BOWLING ] {0} pin(s).";
SP_STR.jp.bwPins = "[ ボウリング ] {0} 本。";
SP_STR.en.bwOver = "[ BOWLING ] Game over. Score {0} (best {1})";
SP_STR.jp.bwOver = "[ ボウリング ] ゲーム終了。スコア {0} (ベスト {1})";
SP_STR.en.bwPowerSet = "Power: {0}";
SP_STR.jp.bwPowerSet = "パワー: {0}";
SP_STR.en.bwCurveSet = "Curve: {0}";
SP_STR.jp.bwCurveSet = "カーブ: {0}";

function bwBuild(t) {
  for (var f = 0; f < BW_LEN; f++)
    for (var r = -2; r <= 2; r++) spSetBlock(t, r, f, 0, (r === -2 || r === 2) ? BW_CONFIG.GUTTER : BW_CONFIG.LANE);
  for (var rb = -2; rb <= 2; rb++) { spSetBlock(t, rb, BW_LEN, 0, BW_CONFIG.BACK); spSetBlock(t, rb, BW_LEN, 1, BW_CONFIG.BACK); }
  t.bw = { rolls: [], frame: 1, roll: 1, state: "aim", ball: null, pins: [], over: false, power: 1, curve: 0, ps: {}, allOver: false };
  bwSetPins(t, true);
  bwNewBall(t, 0);
  if (!t.bw.ball) throw new Error("ball mesh");
}

// all = new rack of 10; otherwise only the fallen pins are taken away
function bwSetPins(t, all) {
  var bw = t.bw, i;
  for (i = 0; i < bw.pins.length; i++) {
    var p = bw.pins[i];
    if (all || p.down) { spDeleteMesh(t, p.id); p.id = null; }
  }
  if (all) {
    bw.pins = [];
    for (i = 0; i < BW_PINS.length; i++) {
      var q = { r: BW_PINS[i][0], f: BW_PINS[i][1], vr: 0, vf: 0, down: false, gone: false, lying: false, at: 0 };
      q.id = spBox(t, q.r, q.f, BW_TOP, BW_CONFIG.PIN_W, BW_CONFIG.PIN_H, BW_CONFIG.PIN_W, BW_CONFIG.PIN_COLOR);
      bw.pins.push(q);
    }
  } else {
    for (i = 0; i < bw.pins.length; i++) if (bw.pins[i].down) bw.pins[i].gone = true;
  }
}
function bwNewBall(t, r) {
  var bw = t.bw;
  if (!bw.ball) bw.ball = spCreateBall(t, BW_CONFIG.BALL_SIZE, BW_CONFIG.BALL_COLOR);
  bw.b = { r: r, f: 0.5, vr: 0, vf: 0, gutter: false, endAt: 0 };
  bwShowBall(t);
}
function bwShowBall(t) {
  var b = t.bw.b, h = BW_TOP + BW_CONFIG.BALL_SIZE / 2 - (b.gutter ? 0.25 : 0);
  spMoveBall(t, t.bw.ball, b.r, b.f, h);
}

// Player at the start of the lane? (reads the position now: it sets where the ball starts)
function bwNear(t, pid) {
  var p = spPos(pid), L = p && Math.abs(p[1] - t.fr.oy) < 3 ? spToLocal(t.fr, p[0], p[2]) : null;
  return L && L[1] > -5 && L[1] < 3 && Math.abs(L[0]) < 3.5 ? L : null;
}

function bwRoll(t, pid, L) {
  var bw = t.bw;
  if (bw.over) { if (!spLobbyMulti(t) || bw.allOver) bwReset(t); return; }
  if (bw.state !== "aim") return;
  var d = spLookDir(pid);
  if (!d) return;
  var D = spDirToLocal(t.fr, d[0], d[2]);
  if (D[1] < 0.2) return;                                    // must look down the lane
  var sp = BW_CONFIG.POWERS[bw.power][1], side = Math.max(-0.12, Math.min(0.12, D[0] / D[1]));
  bw.b.r = Math.max(-1.2, Math.min(1.2, L[0]));
  bw.b.vf = sp; bw.b.vr = sp * side;
  bw.state = "roll";
  bw.lastTick = Date.now();
  bw.shooter = pid;
}

function bwTick(t, now) {
  var bw = t.bw;
  if (bw.state !== "roll") return;
  var dt = Math.min(0.1, (now - (bw.lastTick || now)) / 1000);
  bw.lastTick = now;
  var C = BW_CONFIG, b = bw.b, n = 3, h = dt / n, i, j, p, q;
  var hitR = C.BALL_SIZE / 2 + C.PIN_W / 2, pinR = C.PIN_W * 1.3;
  for (var s = 0; s < n; s++) {
    // ball
    if (b.f < BW_LEN + 0.5) {
      if (!b.gutter) b.vr += C.CURVES[bw.curve][1] * C.CURVE_ACCEL * h * (b.f > 4 ? 1 : 0.3);
      b.r += b.vr * h; b.f += b.vf * h;
      if (!b.gutter && Math.abs(b.r) > BW_HALF) { b.gutter = true; b.r = b.r > 0 ? 2 : -2; b.vr = 0; }
      if (!b.gutter) {
        for (i = 0; i < bw.pins.length; i++) {
          p = bw.pins[i];
          if (p.down) continue;
          var dr = p.r - b.r, df = p.f - b.f, d2 = dr * dr + df * df;
          if (d2 < hitR * hitR) {
            var dd = Math.sqrt(d2) || 1, k = C.PIN_KICK * b.vf;
            bwKnock(p, dr / dd * k + b.vr * 0.5, df / dd * k * 0.6 + b.vf * 0.5, now);
            b.vf *= 0.93; b.vr -= dr / dd * 0.4;
          }
        }
      }
    } else if (!b.endAt) b.endAt = now;
    // moving pins knock others (chain)
    for (i = 0; i < bw.pins.length; i++) {
      p = bw.pins[i];
      if (!p.down || p.gone || (Math.abs(p.vr) + Math.abs(p.vf) < 0.05)) continue;
      p.r += p.vr * h; p.f += p.vf * h;
      p.vr *= (1 - 2.2 * h); p.vf *= (1 - 2.2 * h);
      for (j = 0; j < bw.pins.length; j++) {
        q = bw.pins[j];
        if (q.down) continue;
        var er = q.r - p.r, ef = q.f - p.f;
        if (er * er + ef * ef < pinR * pinR * 4) {
          var ed = Math.sqrt(er * er + ef * ef) || 1, sp = Math.sqrt(p.vr * p.vr + p.vf * p.vf) * C.CHAIN;
          bwKnock(q, er / ed * sp + p.vr * 0.3, ef / ed * sp + p.vf * 0.3, now);
        }
      }
    }
  }
  bwShowBall(t);
  for (i = 0; i < bw.pins.length; i++) bwShowPin(t, bw.pins[i], now);
  if (b.endAt && now - b.endAt > C.END_WAIT_MS) bwRollDone(t, now);
}
function bwKnock(p, vr, vf, now) { p.down = true; p.vr = vr; p.vf = Math.max(0.3, vf); p.at = now; }
// A knocked pin slides for a moment, then lies down (its mesh is swapped for a lying one)
function bwShowPin(t, p, now) {
  if (p.id === null || !p.down || p.gone) return;
  var C = BW_CONFIG;
  if (!p.lying && now - p.at > 220) {
    spDeleteMesh(t, p.id);
    p.id = spBox(t, p.r, p.f, BW_TOP, C.PIN_W, C.PIN_W, C.PIN_H, C.PIN_COLOR);   // lying along the lane
    p.lying = true;
    return;
  }
  var tilt = p.lying ? 0 : Math.min(1, (now - p.at) / 220) * 0.12;
  spMoveMesh(t, p.id, p.r, p.f, BW_TOP - tilt);
}

function bwStanding(t) { var n = 0; for (var i = 0; i < t.bw.pins.length; i++) if (!t.bw.pins[i].down) n++; return n; }

function bwRollDone(t, now) {
  var bw = t.bw, before = bw.pinsBefore === undefined ? 10 : bw.pinsBefore, left = bwStanding(t), k = before - left;
  bw.rolls.push(k);
  var tell = function (key, a) { bwTell(t, function (pid) { spMsgT(pid, key === "bwPins" ? SPC_INFO : SPC_WIN, key, a); }); };
  var last = bw.frame === BW_CONFIG.FRAMES, rack = false, next = false;
  if (bw.b.gutter && k === 0) tell("bwGutter");
  if (k === 10 && before === 10) tell("bwStrike");
  else if (left === 0) tell("bwSpare");
  else if (!bw.b.gutter || k) tell("bwPins", k);
  if (!last) {
    if (bw.roll === 1 && left > 0) { bw.roll = 2; }
    else { next = true; rack = true; }
  } else {
    // last frame: a strike or spare earns bonus rolls (3 at most)
    var fr = bw.rolls.slice(bwFrameStart(bw.rolls, BW_CONFIG.FRAMES));
    if (bw.roll === 1) { bw.roll = 2; rack = left === 0; }
    else if (bw.roll === 2) {
      if (fr[0] === 10) { bw.roll = 3; rack = left === 0; }
      else if (fr[0] + fr[1] === 10) { bw.roll = 3; rack = true; }
      else bw.over = true;
    } else bw.over = true;
  }
  if (next) { bw.frame++; bw.roll = 1; }
  if (bw.over) {
    var sc = bwScore(bw.rolls), who = bw.shooter || t.owner;
    var best = spSafe(function () { return api.getPlayerDbValue(who, "sports_bowling_best"); }, null);
    if (!(typeof best === "number" && best >= sc)) { best = sc; spSafe(function () { api.setPlayerDbValue(who, "sports_bowling_best", sc); }, null); }
    bwTell(t, function (pid) { spMsgT(pid, SPC_WIN, "bwOver", sc, best); });
  }
  if (spLobbyMulti(t) && (next || bw.over)) { bwPass(t); rack = true; }
  bwSetPins(t, rack || bw.over);
  bw.pinsBefore = rack || bw.over ? 10 : left;
  bw.state = "aim";
  bwNewBall(t, 0);
}
// index in rolls where frame `fn` (1-based) starts
function bwFrameStart(rolls, fn) {
  var i = 0;
  for (var f = 1; f < fn && i < rolls.length; f++) i += rolls[i] === 10 ? 1 : 2;
  return i;
}
// Standard scoring over BW_CONFIG.FRAMES frames (strike: +next 2 rolls, spare: +next roll)
function bwScore(rolls) {
  var s = 0, i = 0;
  for (var f = 0; f < BW_CONFIG.FRAMES && i < rolls.length; f++) {
    if (rolls[i] === 10) { s += 10 + (rolls[i + 1] || 0) + (rolls[i + 2] || 0); i += 1; }
    else if ((rolls[i] || 0) + (rolls[i + 1] || 0) === 10) { s += 10 + (rolls[i + 2] || 0); i += 2; }
    else { s += (rolls[i] || 0) + (rolls[i + 1] || 0); i += 2; }
  }
  return s;
}
function bwReset(t) {
  var bw = t.bw;
  bw.rolls = []; bw.frame = 1; bw.roll = 1; bw.over = false; bw.state = "aim"; bw.pinsBefore = 10;
  bw.ps = {}; bw.allOver = false;
  if (t.lobby) t.lobby.turn = 0;
  bwSetPins(t, true);
  bwNewBall(t, 0);
}
function bwTell(t, fn) {
  var ids = spPlayerIds(), told = false;
  for (var i = 0; i < ids.length; i++) if (bwNear(t, ids[i]) || bwOnLane(t, ids[i])) { fn(ids[i]); if (ids[i] === t.owner) told = true; }
  if (!told) fn(t.owner);
}
function bwOnLane(t, pid) {
  var L = spLocalOf(t, pid);
  return !!L && L[1] > -6 && L[1] < BW_LEN + 2 && Math.abs(L[0]) < 5;
}

function bwClick(t, pid, alt, now) {
  if (!spHolds(pid, BW_CONFIG.ITEM_TYPES, BW_CONFIG.ITEM_NAME)) return false;
  var L = bwNear(t, pid);
  if (!L) return false;
  if (spLobbyMulti(t) && !spLobbyIn(t, pid)) return false;
  var bw = t.bw;
  if (alt && !bw.allOver && !spLobbyCanAct(t, pid, true)) return true;
  if (alt) { bwRoll(t, pid, L); return true; }
  var d = spLookDir(pid);
  if (d && d[1] < -0.7) { bw.curve = (bw.curve + 1) % BW_CONFIG.CURVES.length; spMsgT(pid, SPC_SYS, "bwCurveSet", BW_CONFIG.CURVES[bw.curve][0]); }
  else { bw.power = (bw.power + 1) % BW_CONFIG.POWERS.length; spMsgT(pid, SPC_SYS, "bwPowerSet", BW_CONFIG.POWERS[bw.power][0]); }
  return true;
}

function bwHud(t, pid) {
  if (!bwOnLane(t, pid)) return null;
  var bw = t.bw, marks = [], rolls = bw.rolls, i = 0;
  for (var f = 1; f <= BW_CONFIG.FRAMES && i < rolls.length; f++) {
    if (rolls[i] === 10 && f < BW_CONFIG.FRAMES) { marks.push("X"); i++; continue; }
    var a = rolls[i], b = rolls[i + 1];
    var m = (a === 10 ? "X" : String(a)) + (b === undefined ? "" : (a !== 10 && a + b === 10 ? "/" : (b === 10 ? "X" : String(b))));
    if (f === BW_CONFIG.FRAMES && rolls[i + 2] !== undefined) m += rolls[i + 2] === 10 ? "X" : String(rolls[i + 2]);
    marks.push(m); i += 2;
  }
  return [spT(pid, "bwTitle"),
          spT(pid, "bwFrame", Math.min(bw.frame, BW_CONFIG.FRAMES), BW_CONFIG.FRAMES, bw.roll),
          "[" + marks.join("|") + "]",
          spT(pid, "bwScore", bwScore(rolls)),
          bwScoreLine(t),
          spT(pid, "bwSet", BW_CONFIG.POWERS[bw.power][0], BW_CONFIG.CURVES[bw.curve][0]),
          spT(pid, bw.over ? "bwHintOver" : (bw.state === "roll" ? "bwHintWait" : "bwHintRoll")),
          spT(pid, "bwHint2")];
}

// ---- Group play: each player has own frames; the turn passes after every frame ----
function bwSave(bw) { return { rolls: bw.rolls, frame: bw.frame, roll: bw.roll, over: bw.over }; }
function bwPass(t) {
  var bw = t.bw, cur = spLobbyTurnPid(t);
  bw.ps[cur] = bwSave(bw);
  var nx = spLobbyNext(t, function (p) { return !!(bw.ps[p] && bw.ps[p].over); });
  if (nx === null) { bw.allOver = true; bw.over = true; spLobbyResult(t, bwScoreList(t), true); return; }
  var s = bw.ps[nx] || { rolls: [], frame: 1, roll: 1, over: false };
  bw.rolls = s.rolls; bw.frame = s.frame; bw.roll = s.roll; bw.over = s.over; bw.pinsBefore = 10;
}
function bwScoreList(t) {
  var P = spLobby(t).players, cur = spLobbyTurnPid(t), out = [];
  for (var i = 0; i < P.length; i++) {
    var s = P[i] === cur ? t.bw : t.bw.ps[P[i]];
    out.push([P[i], s ? bwScore(s.rolls) : 0]);
  }
  return out;
}
function bwScoreLine(t) {
  if (!spLobbyMulti(t)) return "";
  var L = bwScoreList(t), parts = [];
  for (var i = 0; i < L.length; i++) parts.push(spName(L[i][0]) + " " + L[i][1]);
  return parts.join("  ");
}

SP_TYPES.bowling = {
  meshes: 11, build: bwBuild, tick: bwTick, onClick: bwClick, hud: bwHud,
  owns: function (t, pid) { return !!bwNear(t, pid); }
};
