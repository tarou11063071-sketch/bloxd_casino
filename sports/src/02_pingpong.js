// ============================================================================
// 02_pingpong.js  -  Table tennis  (/pingpong)   meshes: 17 (mesh style) / 1 (block style)
// ----------------------------------------------------------------------------
// Table: f = -0.5..8.5 (length 9), r = -2.5..2.5 (width 5), net at f = 4.
//   mesh style : blue top 0.78 high, white lines, net with posts, legs (16 meshes) + ball
//   block style: blue blocks + white net blocks, ball is the only mesh
// Side 0 = near end (the placer, f < 0). Side 1 = far end (f > 8): CPU, or a
// player who stands there (1v1).
// Hold the paddle and click (left or right): serve, or hit the ball back when
// it has bounced on your half and comes to you. Faster every rally hit.
// Aim: look left / right when you hit.
// ============================================================================
var PP_CONFIG = {
  TABLE: ["Blue Concrete", "Blue Wool"],
  NET: ["White Concrete", "White Wool"],
  NET_BLOCKS: true,               // true = white net row one block above the table; false = white line in the table
  // mesh style
  TOP_H: 0.78,                    // table top height (floor = 0)
  NET_H: 0.25,                    // net height above the top
  COL_TOP: "#1b3f8c", COL_LINE: "#f4f4f4", COL_NET: "#d8dce0", COL_POST: "#202226", COL_LEG: "#3a3d44",
  BALL_SIZE: 0.2, BALL_COLOR: "#ffffff",
  WIN_POINTS: 5,
  BASE_MS: 1600,                  // one shot end to end at rally 0
  SPEEDUP: 0.07,                  // each rally hit is this much faster
  MIN_MS: 600,
  HUD_DIST: 6,                    // HUD hides when the player is this far from the table
  HUD_OVER_MS: 5000,              // HUD hides this long after the match ends
  HIT_FROM: 0.3,                  // hittable from this part of the flight after the bounce
  HIT_GRACE_MS: 300,              // still hittable a little after it passed the end
  CPU_MISS_BASE: 0.05, CPU_MISS_PER_RALLY: 0.025, CPU_MISS_MAX: 0.6,
  CPU_SERVE_MS: 1500,
  POINT_PAUSE_MS: 1500,
  REACH: 4.5,                     // max distance from a player to their end of the table to hit
  ITEM_TYPES: ["Wood Shovel", "Stone Shovel", "Stick"],
  ITEM_NAME: "Ping Pong Paddle"
};
var PP_LEN = 9, PP_NET_F = 4, PP_HALF_W = 2;
var PP_END_F = [-0.3, PP_LEN - 1 + 0.3];   // where each side hits the ball
// heights of a table (mesh / block style)
function ppTop(t) { return t.ppTop; }
function ppHitH(t) { return t.ppTop + 0.6; }                // where the ball is hit / served
function ppNetTop(t) { return t.ppTop + t.ppNetH; }

SP_STR.en.ppGot = "[ PING PONG ] Paddle ({0}) given. Hold it and click to serve / hit.";
SP_STR.jp.ppGot = "[ 卓球 ] ラケット ({0}) を渡しました。持ってクリックでサーブ / 打ち返し。";
SP_STR.en.ppNoItem = "[ PING PONG ] Could not give the paddle (see /sport_errors). Clicks work anyway if REQUIRE_ITEM is false.";
SP_STR.jp.ppNoItem = "[ 卓球 ] ラケットを渡せませんでした (/sport_errors)。REQUIRE_ITEM を false にすると手ぶらで遊べます。";
SP_STR.en.ppPlaced = "[ PING PONG ] Table placed. CPU match, first to {0}. Stand at the far end for 1v1.";
SP_STR.jp.ppPlaced = "[ 卓球 ] 台を置きました。CPU戦 {0}点先取。反対側に人が立つと1v1。";
SP_STR.en.ppPoint = "[ PING PONG ] Point: {0}   {1} - {2}";
SP_STR.jp.ppPoint = "[ 卓球 ] {0} の得点   {1} - {2}";
SP_STR.en.ppWin = "[ PING PONG ] {0} wins {1} - {2}! Click to play again.";
SP_STR.jp.ppWin = "[ 卓球 ] {0} の勝ち {1} - {2}! クリックでもう一度。";
SP_STR.en.ppJoin = "[ PING PONG ] {0} joined the far side (1v1).";
SP_STR.jp.ppJoin = "[ 卓球 ] {0} が反対側に入りました (1v1)。";
SP_STR.en.ppCpu = "[ PING PONG ] The far side is CPU again.";
SP_STR.jp.ppCpu = "[ 卓球 ] 反対側は CPU に戻りました。";
SP_STR.en.ppTitle = "[ PING PONG ]";
SP_STR.jp.ppTitle = "[ 卓球 ]";
SP_STR.en.ppRally = "Rally: {0}   Speed x{1}";
SP_STR.jp.ppRally = "ラリー: {0}   速さ x{1}";
SP_STR.en.ppFirst = "First to {0}";
SP_STR.jp.ppFirst = "{0}点先取";
SP_STR.en.ppHintServe = "> Click to serve";
SP_STR.jp.ppHintServe = "> クリックでサーブ";
SP_STR.en.ppHintWait = "> Opponent serves...";
SP_STR.jp.ppHintWait = "> 相手のサーブ...";
SP_STR.en.ppHintHit = "> HIT NOW! (click)";
SP_STR.jp.ppHintHit = "> 今だ! クリック";
SP_STR.en.ppHintCome = "> Ball coming...";
SP_STR.jp.ppHintCome = "> 玉が来る...";
SP_STR.en.ppHintAway = "> ...";
SP_STR.jp.ppHintAway = "> ...";
SP_STR.en.ppHintOver = "> Game over. Click to play again";
SP_STR.jp.ppHintOver = "> 試合終了。クリックでもう一度";
SP_STR.en.ppYou = "YOU";
SP_STR.jp.ppYou = "あなた";

function ppBuild(t) {
  if (spMeshStyle()) ppBuildMesh(t); else ppBuildBlocks(t);
  t.ball = spCreateBall(t, PP_CONFIG.BALL_SIZE, PP_CONFIG.BALL_COLOR);
  if (!t.ball) throw new Error("ball mesh");
  t.pp = { score: [0, 0], p2: null, state: "serve", server: 0, rally: 0, stateAt: Date.now(), shot: null };
  ppMoveServe(t, Date.now());
}
function ppBuildBlocks(t) {
  t.ppTop = 1; t.ppNetH = PP_CONFIG.NET_BLOCKS ? 1 : 0;
  for (var f = 0; f < PP_LEN; f++)
    for (var r = -PP_HALF_W; r <= PP_HALF_W; r++) {
      if (f === PP_NET_F && !PP_CONFIG.NET_BLOCKS) spSetBlock(t, r, f, 0, PP_CONFIG.NET);
      else spSetBlock(t, r, f, 0, PP_CONFIG.TABLE);
    }
  if (PP_CONFIG.NET_BLOCKS) for (var rn = -PP_HALF_W; rn <= PP_HALF_W; rn++) spSetBlock(t, rn, PP_NET_F, 1, PP_CONFIG.NET);
}
// 16 meshes: top, 5 lines, net + tape + 2 posts, 4 legs + 2 floor rails
function ppBuildMesh(t) {
  var C = PP_CONFIG, T = C.TOP_H, W = PP_HALF_W * 2 + 1, L = PP_LEN, fc = (L - 1) / 2, NH = C.NET_H;
  t.ppTop = T; t.ppNetH = NH;
  spBox(t, 0, fc, T - 0.06, W, 0.06, L, C.COL_TOP);                         // top
  spBox(t, -W / 2 + 0.04, fc, T, 0.06, 0.006, L, C.COL_LINE);              // side lines
  spBox(t, W / 2 - 0.04, fc, T, 0.06, 0.006, L, C.COL_LINE);
  spBox(t, 0, -0.46, T, W - 0.16, 0.006, 0.06, C.COL_LINE);                 // end lines
  spBox(t, 0, L - 0.54, T, W - 0.16, 0.006, 0.06, C.COL_LINE);
  spBox(t, 0, fc, T, 0.03, 0.005, L - 0.2, C.COL_LINE);                     // center line
  spBox(t, 0, PP_NET_F, T, W + 0.3, NH - 0.03, 0.02, C.COL_NET);            // net
  spBox(t, 0, PP_NET_F, T + NH - 0.035, W + 0.3, 0.035, 0.035, C.COL_LINE); // white tape
  spBox(t, -(W / 2 + 0.17), PP_NET_F, T - 0.08, 0.05, NH + 0.08, 0.07, C.COL_POST);   // posts
  spBox(t, W / 2 + 0.17, PP_NET_F, T - 0.08, 0.05, NH + 0.08, 0.07, C.COL_POST);
  var lr = W / 2 - 0.4, lh = T - 0.06;
  spBox(t, -lr, 0.2, 0, 0.1, lh, 0.1, C.COL_LEG);                          // legs
  spBox(t, lr, 0.2, 0, 0.1, lh, 0.1, C.COL_LEG);
  spBox(t, -lr, L - 1.2, 0, 0.1, lh, 0.1, C.COL_LEG);
  spBox(t, lr, L - 1.2, 0, 0.1, lh, 0.1, C.COL_LEG);
  spBox(t, -lr, fc, 0.15, 0.06, 0.06, L - 1.4, C.COL_LEG);                  // floor rails
  spBox(t, lr, fc, 0.15, 0.06, 0.06, L - 1.4, C.COL_LEG);
  spCollision(t, -PP_HALF_W, PP_HALF_W, 0, PP_LEN - 1);
}

function ppController(t, side) { return side === 0 ? t.owner : t.pp.p2; }   // null = CPU
function ppSideOf(t, pid) { return pid === t.owner ? 0 : (pid === t.pp.p2 ? 1 : -1); }
function ppShotMs(t) { return Math.max(PP_CONFIG.MIN_MS, PP_CONFIG.BASE_MS / (1 + PP_CONFIG.SPEEDUP * t.pp.rally)); }

function ppMoveServe(t, now) {
  var s = t.pp.server, bob = Math.sin(now / 200) * 0.08;
  spMoveBall(t, t.ball, 0, PP_END_F[s], ppHitH(t) + bob);
}

// Start a shot from side `from`. aimR = wanted lateral bounce spot (-1..1 of the half width).
function ppShoot(t, from, aimR, now) {
  var pp = t.pp, to = 1 - from;
  var f0 = PP_END_F[from], r0 = pp.shot ? pp.shot.r2 : 0;
  var fb = to === 1 ? 5.4 + Math.random() * 2 : 0.6 + Math.random() * 2;        // bounce on the other half
  var rb = Math.max(-1.7, Math.min(1.7, aimR * 1.7 + (Math.random() - 0.5) * 0.4));
  var f2 = PP_END_F[to], r2 = Math.max(-2.2, Math.min(2.2, rb + (rb - r0) * 0.35));
  var T = ppShotMs(t), d1 = Math.abs(fb - f0), d2 = Math.abs(f2 - fb);
  // peak so that the ball clears the net
  var top = ppTop(t) + PP_CONFIG.BALL_SIZE / 2, hitH = ppHitH(t);   // table top + ball radius
  var tn = (PP_NET_F - f0) / (fb - f0), clear = ppNetTop(t) + PP_CONFIG.BALL_SIZE / 2 + 0.15;
  var base = hitH * (1 - tn) + top * tn;
  var peak = Math.max(0.3, (clear - base) / (4 * tn * (1 - tn)));
  pp.shot = { from: from, start: now, T1: T * d1 / (d1 + d2), T2: T * d2 / (d1 + d2),
              r0: r0, f0: f0, rb: rb, fb: fb, r2: r2, f2: f2, peak: peak, top: top, hitH: hitH };
  pp.state = "flight";
  pp.stateAt = now;
  // CPU receiver decides now
  pp.cpuAt = 0;
  if (ppController(t, to) === null) {
    var miss = Math.min(PP_CONFIG.CPU_MISS_MAX, PP_CONFIG.CPU_MISS_BASE + PP_CONFIG.CPU_MISS_PER_RALLY * pp.rally);
    pp.cpuAt = Math.random() < miss ? -1 : now + pp.shot.T1 + pp.shot.T2 * (0.55 + Math.random() * 0.4);
  }
}

// Ball position of the current shot at `now`. Also returns phase info.
function ppBallAt(t, now) {
  var s = t.pp.shot, e = now - s.start;
  if (e < s.T1) {
    var a = e / s.T1, h0 = s.hitH;
    return { r: s.r0 + (s.rb - s.r0) * a, f: s.f0 + (s.fb - s.f0) * a,
             h: h0 * (1 - a) + s.top * a + s.peak * 4 * a * (1 - a), seg: 1, k: a };
  }
  var b = (e - s.T1) / s.T2;                                // may go past 1 (ball flies on)
  var h = s.top * (1 - b) + s.hitH * b + 0.55 * 4 * b * (1 - b);
  return { r: s.rb + (s.r2 - s.rb) * b, f: s.fb + (s.f2 - s.fb) * b, h: Math.max(0.1, h), seg: 2, k: b };
}
function ppHittable(t, now) {
  var pp = t.pp;
  if (pp.state !== "flight") return false;
  var b = ppBallAt(t, now);
  return b.seg === 2 && b.k >= PP_CONFIG.HIT_FROM && (now - pp.shot.start) <= pp.shot.T1 + pp.shot.T2 + PP_CONFIG.HIT_GRACE_MS;
}

function ppPoint(t, winner, now) {
  var pp = t.pp;
  pp.score[winner]++;
  pp.rally = 0;
  pp.shot = null;
  ppTell(t, function (pid) { spMsgT(pid, SPC_INFO, "ppPoint", ppSideName(t, winner, pid), pp.score[0], pp.score[1]); });
  if (pp.score[winner] >= PP_CONFIG.WIN_POINTS) {
    pp.state = "over"; pp.overAt = now;
    ppTell(t, function (pid) { spMsgT(pid, SPC_WIN, "ppWin", ppSideName(t, winner, pid), pp.score[0], pp.score[1]); });
  } else {
    pp.state = "pause";
    pp.server = Math.floor((pp.score[0] + pp.score[1]) / 2) % 2;      // serve changes every 2 points
  }
  pp.stateAt = now;
}
function ppSideName(t, side, viewer) {
  var pid = ppController(t, side);
  if (pid === null) return "CPU";
  if (viewer !== null && pid === viewer) return spT(viewer, "ppYou");
  return spName(pid);
}
function ppTell(t, fn) {
  fn(t.owner);
  if (t.pp.p2 !== null) fn(t.pp.p2);
}

// Who stands at the far end? (1v1)  Checked only between rallies.
function ppCheckOpponent(t) {
  if (spLobbyMulti(t)) return;                               // group play: the opponent joined with /recruit
  var pp = t.pp, ids = spPlayerIds(), found = null;
  for (var i = 0; i < ids.length; i++) {
    var pid = ids[i];
    if (pid === t.owner) continue;
    var L = spLocalOf(t, pid);
    if (L && L[1] > PP_LEN - 0.5 && L[1] < PP_LEN + 4 && Math.abs(L[0]) <= 4) { found = pid; if (pid === pp.p2) break; }
  }
  if (found !== pp.p2) {
    pp.p2 = found;
    pp.score = [0, 0]; pp.server = 0; pp.rally = 0; pp.state = "serve";
    if (found !== null) { spMsgT(t.owner, SPC_SYS, "ppJoin", spName(found)); spMsgT(found, SPC_SYS, "ppJoin", spName(found)); }
    else spMsgT(t.owner, SPC_SYS, "ppCpu");
  }
}

function ppTick(t, now) {
  var pp = t.pp;
  if (pp.state === "serve" || pp.state === "over") {
    if (now - (pp.oppAt || 0) > 500) { pp.oppAt = now; ppCheckOpponent(t); }
    ppMoveServe(t, now);
    if (pp.state === "serve" && ppController(t, pp.server) === null && now - pp.stateAt > PP_CONFIG.CPU_SERVE_MS) {
      ppShoot(t, pp.server, Math.random() * 2 - 1, now);
    }
    return;
  }
  if (pp.state === "pause") {
    if (now - pp.stateAt > PP_CONFIG.POINT_PAUSE_MS) { pp.state = "serve"; pp.stateAt = now; }
    else spMoveBall(t, t.ball, 0.3, PP_NET_F - 0.5, ppTop(t) + PP_CONFIG.BALL_SIZE / 2);   // ball rests by the net
    return;
  }
  // flight
  var s = pp.shot, b = ppBallAt(t, now);
  spMoveBall(t, t.ball, b.r, b.f, b.h);
  var to = 1 - s.from;
  if (pp.cpuAt > 0 && now >= pp.cpuAt) {                     // CPU hits back
    pp.rally++;
    ppShoot(t, to, Math.random() * 2 - 1, now);
    return;
  }
  if (now - s.start > s.T1 + s.T2 + PP_CONFIG.HIT_GRACE_MS) ppPoint(t, s.from, now);   // missed
}

// Click from a player (left or right)
function ppClick(t, pid, alt, now) {
  var pp = t.pp, side = ppSideOf(t, pid);
  if (side < 0) return false;
  if (!spHolds(pid, PP_CONFIG.ITEM_TYPES, PP_CONFIG.ITEM_NAME)) return false;
  var L = spLocalOf(t, pid) || (function () { var p = spPos(pid); return p ? spToLocal(t.fr, p[0], p[2]) : null; })();
  if (!L || Math.abs(L[1] - PP_END_F[side]) > PP_CONFIG.REACH || Math.abs(L[0]) > PP_CONFIG.REACH) return false;
  if (pp.state === "over") {
    pp.score = [0, 0]; pp.server = 0; pp.rally = 0; pp.state = "serve"; pp.stateAt = now;
    return true;
  }
  var aim = ppAim(t, pid, side);
  if (pp.state === "serve" && pp.server === side) { pp.shot = null; ppShoot(t, side, aim, now); return true; }
  if (pp.state === "flight" && pp.shot.from !== side && ppHittable(t, now)) {
    pp.rally++;
    ppShoot(t, side, aim, now);
    return true;
  }
  return true;                                               // click used (no block placing)
}
// Look left / right = aim (-1..1). r is the same axis for both sides, so the
// ball goes toward where the hitter looks.
function ppAim(t, pid, side) {
  var d = spLookDir(pid);
  if (!d) return 0;
  var L = spDirToLocal(t.fr, d[0], d[2]);
  return Math.max(-1, Math.min(1, L[0] / (Math.abs(L[1]) + 0.3) * 1.5));
}

function ppHud(t, pid) {
  var side = ppSideOf(t, pid);
  if (side < 0) return null;
  var pp = t.pp, now = Date.now();
  if (pp.state === "over" && now - (pp.overAt || 0) > PP_CONFIG.HUD_OVER_MS) return null;
  var lp = spLocalOf(t, pid), dd = PP_CONFIG.HUD_DIST;
  if (!lp || Math.abs(lp[0]) > 2.5 + dd || lp[1] < -dd || lp[1] > PP_LEN + dd) return null;
  var L = [spT(pid, "ppTitle"),
           ppSideName(t, 0, pid) + "  " + pp.score[0] + " - " + pp.score[1] + "  " + ppSideName(t, 1, pid),
           spT(pid, "ppRally", pp.rally, (PP_CONFIG.BASE_MS / ppShotMs(t)).toFixed(2)),
           spT(pid, "ppFirst", PP_CONFIG.WIN_POINTS)];
  var hint;
  if (pp.state === "over") hint = "ppHintOver";
  else if (pp.state === "serve") hint = pp.server === side ? "ppHintServe" : "ppHintWait";
  else if (pp.state === "flight") hint = pp.shot.from === side ? "ppHintAway" : (ppHittable(t, now) ? "ppHintHit" : "ppHintCome");
  else hint = "ppHintAway";
  L.push(spT(pid, hint));
  return L;
}

SP_TYPES.pingpong = {
  meshes: function () { return spMeshStyle() ? 17 : 1; }, build: ppBuild, tick: ppTick, onClick: ppClick, hud: ppHud,
  // is pid a player of this table? (clicks go here)
  owns: function (t, pid) { return ppSideOf(t, pid) >= 0; }
};
