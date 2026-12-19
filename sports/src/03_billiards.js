// ============================================================================
// 03_billiards.js  -  Billiards  (/billiards)   meshes: 7 (cue ball + 6 balls)
// ----------------------------------------------------------------------------
// Table: maple frame f = 0 / 10, r = -3 / 3; green felt f = 1..9, r = -2..2;
// 6 black pockets at the felt corners and the middle of both long sides.
// Hold the cue: right click = shoot the cue ball toward where you look.
// Left click or crouch = power WEAK -> MID -> POWER.
// Physics in tick: friction, cushion bounce, elastic ball-ball hits, pockets.
// Object ball in a pocket = +1 point (its mesh is deleted). Cue ball in a pocket =
// SCRATCH (back to its start spot). All 6 in = CLEAR (shots are recorded).
// ============================================================================
var BL_CONFIG = {
  FRAME: ["Maple Wood Planks", "Maple Planks", "Oak Wood Planks", "Planks"],
  FELT: ["Green Concrete", "Green Wool"],
  POCKET: ["Black Concrete", "Black Wool"],
  BALL_SIZE: 0.28,
  POWERS: [["WEAK", 3.5], ["MID", 7], ["POWER", 11]],    // name, blocks per second
  DECEL: 1.1,                     // rolling friction (blocks/s per s)
  DRAG: 0.35,                     // extra slow down (part of speed per s)
  CUSHION: 0.8,                   // speed kept after a cushion
  BALL_E: 0.95,                   // ball-ball restitution
  STOP_SPEED: 0.04,
  SUBSTEPS: 4,
  POCKET_R: 0.42,                 // a ball whose center is this close to a pocket falls in
  REACH: 3,                       // max distance from the table edge to shoot
  HUD_DIST: 6,                    // HUD shows to players this close to the table
  CROUCH_POWER: true,             // crouch also changes power (if the game tells us)
  DB_BEST: "sports_billiards_best",
  ITEM_TYPES: ["Stick", "Wood Sword"],
  ITEM_NAME: "Billiard Cue"
};
var BL_MIN_R = -2.5, BL_MAX_R = 2.5, BL_MIN_F = 0.5, BL_MAX_F = 9.5;   // felt edges
var BL_POCKETS = [[-2, 1], [2, 1], [-2, 5], [2, 5], [-2, 9], [2, 9]];
var BL_CUE_SPOT = [0, 3];
// [label, color]  (index 0 = cue ball)
var BL_BALLS = [["CUE", "#f4f4f4"], ["1", "#f0d020"], ["2", "#2050e0"], ["3", "#e02020"],
                ["4", "#8030c0"], ["5", "#f07010"], ["8", "#101010"]];

SP_STR.en.blGot = "[ BILLIARDS ] Cue ({0}) given. Right click = shoot where you look. Left click / crouch = power.";
SP_STR.jp.blGot = "[ ビリヤード ] キュー ({0}) を渡しました。右クリック = 向いた方向に打つ。左クリック / しゃがみ = パワー。";
SP_STR.en.blNoItem = "[ BILLIARDS ] Could not give the cue (see /sport_errors).";
SP_STR.jp.blNoItem = "[ ビリヤード ] キューを渡せませんでした (/sport_errors)。";
SP_STR.en.blPlaced = "[ BILLIARDS ] Table placed. Pot all 6 balls with as few shots as you can.";
SP_STR.jp.blPlaced = "[ ビリヤード ] 台を置きました。6個すべてをなるべく少ないショットで落とそう。";
SP_STR.en.blPot = "[ BILLIARDS ] Ball {0} in!  Score {1}";
SP_STR.jp.blPot = "[ ビリヤード ] {0} 番が入った!  得点 {1}";
SP_STR.en.blScratch = "[ BILLIARDS ] SCRATCH - the cue ball goes back.";
SP_STR.jp.blScratch = "[ ビリヤード ] スクラッチ - 手球は初期位置へ。";
SP_STR.en.blClear = "[ BILLIARDS ] CLEAR in {0} shots!  (best {1})  /billiards_reset to play again";
SP_STR.jp.blClear = "[ ビリヤード ] クリア! {0} ショット  (ベスト {1})  /billiards_reset でもう一度";
SP_STR.en.blReset = "[ BILLIARDS ] Balls racked.";
SP_STR.jp.blReset = "[ ビリヤード ] 球を並べ直しました。";
SP_STR.en.blNoTable = "No billiards table nearby.";
SP_STR.jp.blNoTable = "近くにビリヤード台がありません。";
SP_STR.en.blTitle = "[ BILLIARDS ]";
SP_STR.jp.blTitle = "[ ビリヤード ]";
SP_STR.en.blPower = "Power: {0}  (left click / crouch)";
SP_STR.jp.blPower = "パワー: {0}  (左クリック / しゃがみ)";
SP_STR.en.blShots = "Shots: {0}   Score: {1}";
SP_STR.jp.blShots = "ショット: {0}   得点: {1}";
SP_STR.en.blLeft = "Balls left: {0}";
SP_STR.jp.blLeft = "残り: {0}";
SP_STR.en.blHintAim = "> Right click: shoot where you look";
SP_STR.jp.blHintAim = "> 右クリック: 向いた方向に打つ";
SP_STR.en.blHintRoll = "> Balls rolling...";
SP_STR.jp.blHintRoll = "> 転がっています...";
SP_STR.en.blHintClear = "> CLEAR!  /billiards_reset";
SP_STR.jp.blHintClear = "> クリア!  /billiards_reset";
SP_STR.en.blPowerSet = "Power: {0}";
SP_STR.jp.blPowerSet = "パワー: {0}";

function blBuild(t) {
  var pocket = {};
  for (var i = 0; i < BL_POCKETS.length; i++) pocket[BL_POCKETS[i][0] + "," + BL_POCKETS[i][1]] = true;
  for (var f = 0; f <= 10; f++)
    for (var r = -3; r <= 3; r++) {
      var edge = (f === 0 || f === 10 || r === -3 || r === 3);
      spSetBlock(t, r, f, 0, edge ? BL_CONFIG.FRAME : (pocket[r + "," + f] ? BL_CONFIG.POCKET : BL_CONFIG.FELT));
    }
  t.bl = { balls: [], shots: 0, score: 0, moving: false, scratch: false, clear: false, lastShooter: t.owner };
  blRack(t);
  if (!t.bl.balls[0].mesh) throw new Error("ball meshes");
}

// (Re)create the 7 balls: cue ball + triangle of 6 at the far side
function blRack(t) {
  var bl = t.bl, i;
  for (i = 0; i < bl.balls.length; i++) if (bl.balls[i].mesh) spDeleteBall(t, bl.balls[i].mesh);
  bl.balls = [];
  var R = BL_CONFIG.BALL_SIZE / 2, dx = R * 2.05, df = R * 2 * 0.88;
  var rack = [[0, 0], [-0.5, 1], [0.5, 1], [-1, 2], [0, 2], [1, 2]];    // apex first, 8 ball in the middle of row 3
  var order = [1, 2, 3, 4, 6, 5];                                      // ball index per rack spot
  var spots = [[BL_CUE_SPOT[0], BL_CUE_SPOT[1]]];
  for (i = 0; i < 6; i++) spots[order[i]] = [rack[i][0] * dx, 6.6 + rack[i][1] * df];
  for (i = 0; i < BL_BALLS.length; i++) {
    var b = { n: i, label: BL_BALLS[i][0], r: spots[i][0], f: spots[i][1], vr: 0, vf: 0, inPlay: true,
              mesh: spCreateBall(t, BL_CONFIG.BALL_SIZE, BL_BALLS[i][1]) };
    bl.balls.push(b);
    blShowBall(t, b);
  }
  bl.shots = 0; bl.score = 0; bl.moving = false; bl.scratch = false; bl.clear = false;
}
function blShowBall(t, b) {
  if (b.mesh) spMoveBall(t, b.mesh, b.r, b.f, 1 + BL_CONFIG.BALL_SIZE / 2);
}

function blShoot(t, pid, now) {
  var bl = t.bl;
  if (bl.moving || bl.clear) return false;
  var d = spLookDir(pid);
  if (!d) return false;
  var L = spDirToLocal(t.fr, d[0], d[2]), len = Math.sqrt(L[0] * L[0] + L[1] * L[1]);
  if (len < 0.05) return false;                              // looking straight down / up
  var sp = BL_CONFIG.POWERS[spP(pid).power % BL_CONFIG.POWERS.length][1];
  var cue = bl.balls[0];
  cue.vr = L[0] / len * sp; cue.vf = L[1] / len * sp;
  bl.moving = true;
  bl.shots++;
  bl.lastShooter = pid;
  bl.lastTick = now;
  return true;
}

function blTick(t, now) {
  var bl = t.bl;
  if (!bl.moving) return;
  var dt = Math.min(0.1, (now - (bl.lastTick || now)) / 1000);
  bl.lastTick = now;
  if (dt <= 0) return;
  var C = BL_CONFIG, n = C.SUBSTEPS, h = dt / n, R = C.BALL_SIZE / 2, balls = bl.balls, i, j, b;
  for (var s = 0; s < n; s++) {
    for (i = 0; i < balls.length; i++) {
      b = balls[i];
      if (!b.inPlay) continue;
      b.r += b.vr * h; b.f += b.vf * h;
      // cushions
      if (b.r < BL_MIN_R + R) { b.r = BL_MIN_R + R; b.vr = Math.abs(b.vr) * C.CUSHION; }
      if (b.r > BL_MAX_R - R) { b.r = BL_MAX_R - R; b.vr = -Math.abs(b.vr) * C.CUSHION; }
      if (b.f < BL_MIN_F + R) { b.f = BL_MIN_F + R; b.vf = Math.abs(b.vf) * C.CUSHION; }
      if (b.f > BL_MAX_F - R) { b.f = BL_MAX_F - R; b.vf = -Math.abs(b.vf) * C.CUSHION; }
      // friction
      var v = Math.sqrt(b.vr * b.vr + b.vf * b.vf);
      if (v > 0) {
        var nv = Math.max(0, v - C.DECEL * h) * (1 - C.DRAG * h);
        b.vr *= nv / v; b.vf *= nv / v;
      }
    }
    // ball - ball (equal mass, elastic)
    for (i = 0; i < balls.length; i++) {
      var a = balls[i];
      if (!a.inPlay) continue;
      for (j = i + 1; j < balls.length; j++) {
        b = balls[j];
        if (!b.inPlay) continue;
        var dr = b.r - a.r, df = b.f - a.f, d2 = dr * dr + df * df, min = 2 * R;
        if (d2 >= min * min || d2 === 0) continue;
        var d = Math.sqrt(d2), nr = dr / d, nf = df / d;
        var rel = (a.vr - b.vr) * nr + (a.vf - b.vf) * nf;
        if (rel > 0) {
          var k = rel * (1 + C.BALL_E) / 2;
          a.vr -= k * nr; a.vf -= k * nf; b.vr += k * nr; b.vf += k * nf;
        }
        var push = (min - d) / 2;
        a.r -= nr * push; a.f -= nf * push; b.r += nr * push; b.f += nf * push;
      }
    }
    // pockets
    for (i = 0; i < balls.length; i++) {
      b = balls[i];
      if (!b.inPlay) continue;
      for (j = 0; j < BL_POCKETS.length; j++) {
        var pr = b.r - BL_POCKETS[j][0], pf = b.f - BL_POCKETS[j][1];
        if (pr * pr + pf * pf < C.POCKET_R * C.POCKET_R) { blPot(t, b, j); break; }
      }
    }
  }
  var moving = false;
  for (i = 0; i < balls.length; i++) {
    b = balls[i];
    if (!b.inPlay) continue;
    if (Math.abs(b.vr) + Math.abs(b.vf) > C.STOP_SPEED) moving = true; else { b.vr = 0; b.vf = 0; }
    blShowBall(t, b);
  }
  if (!moving) blStopped(t);
}

function blPot(t, b, pocketIdx) {
  var bl = t.bl;
  b.inPlay = false; b.vr = 0; b.vf = 0;
  if (b.n === 0) {                                           // cue ball: hide it in the pocket for now
    bl.scratch = true;
    spMoveBall(t, b.mesh, BL_POCKETS[pocketIdx][0], BL_POCKETS[pocketIdx][1], 0.6);
    return;
  }
  spDeleteBall(t, b.mesh);
  b.mesh = null;
  bl.score++;
  blTellNear(t, function (pid) { spMsgT(pid, SPC_WIN, "blPot", b.label, bl.score); });
}

function blStopped(t) {
  var bl = t.bl;
  bl.moving = false;
  if (bl.scratch) {
    bl.scratch = false;
    var cue = bl.balls[0];
    cue.inPlay = true; cue.vr = 0; cue.vf = 0;
    cue.r = BL_CUE_SPOT[0]; cue.f = BL_CUE_SPOT[1];
    for (var tries = 0; tries < 12 && blBlocked(t, cue); tries++) { cue.r = ((tries % 5) - 2) * 0.4; cue.f = 2 + Math.floor(tries / 5) * 0.5; }
    blShowBall(t, cue);
    blTellNear(t, function (pid) { spMsgT(pid, SPC_LOSE, "blScratch"); });
  }
  var left = 0;
  for (var i = 1; i < bl.balls.length; i++) if (bl.balls[i].inPlay) left++;
  if (left === 0 && !bl.clear) {
    bl.clear = true;
    var who = bl.lastShooter, best = spSafe(function () { return api.getPlayerDbValue(who, BL_CONFIG.DB_BEST); }, null);
    if (!(typeof best === "number" && best > 0 && best <= bl.shots)) {
      best = bl.shots;
      spSafe(function () { api.setPlayerDbValue(who, BL_CONFIG.DB_BEST, best); }, null);
    }
    blTellNear(t, function (pid) { spMsgT(pid, SPC_WIN, "blClear", bl.shots, best); });
  }
}
function blBlocked(t, cue) {
  var R2 = BL_CONFIG.BALL_SIZE * BL_CONFIG.BALL_SIZE * 1.1;
  for (var i = 1; i < t.bl.balls.length; i++) {
    var b = t.bl.balls[i];
    if (b.inPlay && (b.r - cue.r) * (b.r - cue.r) + (b.f - cue.f) * (b.f - cue.f) < R2) return true;
  }
  return false;
}

// Distance from a player (local r, f) to the table rectangle
function blEdgeDist(L) {
  var dr = Math.max(0, Math.abs(L[0]) - 3.5), df = Math.max(0, -0.5 - L[1], L[1] - 10.5);
  return Math.sqrt(dr * dr + df * df);
}
function blNear(t, pid, dist) {
  var L = spLocalOf(t, pid);
  return !!L && blEdgeDist(L) <= dist;
}
function blTellNear(t, fn) {
  var ids = spPlayerIds(), told = false;
  for (var i = 0; i < ids.length; i++) if (blNear(t, ids[i], BL_CONFIG.HUD_DIST)) { fn(ids[i]); if (ids[i] === t.owner) told = true; }
  if (!told) fn(t.owner);
}

function blCyclePower(pid) {
  var d = spP(pid);
  d.power = (d.power + 1) % BL_CONFIG.POWERS.length;
  spMsgT(pid, SPC_SYS, "blPowerSet", BL_CONFIG.POWERS[d.power][0]);
  d.hud = null;                                              // refresh HUD
}

// alt = right click (shoot), left = power
function blClick(t, pid, alt, now) {
  if (!spHolds(pid, BL_CONFIG.ITEM_TYPES, BL_CONFIG.ITEM_NAME)) return false;
  var p = spPos(pid);
  if (!p || Math.abs(p[1] - t.fr.oy) > 3 || blEdgeDist(spToLocal(t.fr, p[0], p[2])) > BL_CONFIG.REACH) return false;
  spP(pid).pos = p;
  if (alt) blShoot(t, pid, now); else blCyclePower(pid);
  return true;
}

// Crouch = next power (polled; skipped if the game has no such api)
var BL_CROUCH_API = true;
function blCrouchPoll(t) {
  if (!BL_CONFIG.CROUCH_POWER || !BL_CROUCH_API) return;
  var ids = spPlayerIds();
  for (var i = 0; i < ids.length; i++) {
    var pid = ids[i];
    if (!blNear(t, pid, BL_CONFIG.REACH)) continue;
    var c;
    try { c = !!api.isPlayerCrouching(pid); } catch (e) { BL_CROUCH_API = false; return; }
    var d = spP(pid);
    if (c && !d.crouch && spHolds(pid, BL_CONFIG.ITEM_TYPES, BL_CONFIG.ITEM_NAME)) blCyclePower(pid);
    d.crouch = c;
  }
}

function blHud(t, pid) {
  if (!blNear(t, pid, BL_CONFIG.HUD_DIST)) return null;
  var bl = t.bl, left = [];
  for (var i = 1; i < bl.balls.length; i++) left.push(bl.balls[i].inPlay ? bl.balls[i].label : ".");
  return [spT(pid, "blTitle"),
          spT(pid, "blPower", BL_CONFIG.POWERS[spP(pid).power % BL_CONFIG.POWERS.length][0]),
          spT(pid, "blShots", bl.shots, bl.score),
          spT(pid, "blLeft", left.join(" ")),
          spT(pid, bl.clear ? "blHintClear" : (bl.moving ? "blHintRoll" : "blHintAim"))];
}

function blNearestTable(pid) {
  var p = spPos(pid), best = null, bd = 1e9;
  if (!p) return null;
  for (var id in SP_TABLES) {
    var t = SP_TABLES[id];
    if (t.type !== "billiards") continue;
    var d = blEdgeDist(spToLocal(t.fr, p[0], p[2])) + Math.abs(p[1] - t.fr.oy);
    if (d < bd) { bd = d; best = t; }
  }
  return bd <= 16 ? best : null;
}

SP_TYPES.billiards = {
  meshes: 7, build: blBuild, tick: blTick, onClick: blClick, hud: blHud,
  slowTick: blCrouchPoll,
  owns: function (t, pid) { return blNear(t, pid, BL_CONFIG.REACH); }
};
