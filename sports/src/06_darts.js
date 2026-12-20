// ============================================================================
// 06_darts.js  -  Darts  (/darts)   meshes: 24 (stand 4 + board 17 + 3 darts), no blocks
// ----------------------------------------------------------------------------
// A free-standing dart machine made only of meshes: base, post, back panel, top
// sign, and a round board (each ring = 3 boxes forming an octagon) facing the player.
// Board face is the plane f = 0 (local), center height 1.73 (like a real board).
// Hold the dart item and right click: the dart flies to where your view ray meets
// the board (with a little hand shake) and sticks there.
// Rings (from the center): inner bull 50, outer bull 25, single, triple x3,
// single, double x2, outside 0. Sector numbers like a real board (20 on top).
// 3 darts per round. /darts_mode countup | 301
// ============================================================================
var DT_CONFIG = {
  CENTER_H: 1.73,
  // ring radii (gameplay sized, not real mm)
  R_INBULL: 0.03, R_OUTBULL: 0.065, R_TRIPLE_IN: 0.19, R_TRIPLE_OUT: 0.215, R_DOUBLE_IN: 0.315, R_DOUBLE_OUT: 0.34,
  R_BOARD: 0.44,                  // black surround (numbers ring)
  SHAKE: 0.02,                    // hand shake (per block of distance)
  FLY_MS: 320,
  NEXT_ROUND_MS: 1600,            // darts are pulled out this long after the 3rd dart
  ROUNDS_COUNTUP: 8,
  START_01: 301,
  REACH: 12,                      // throw from at most this far in front of the board
  COL_STAND: "#1a1a20", COL_PANEL: "#2a1030", COL_SIGN: "#e8b923",
  COL_BLACK: "#141414", COL_RED: "#c8202a", COL_GREEN: "#1c8a3c", COL_CREAM: "#efe3c0", COL_DART: "#f0c020",
  ITEM_TYPES: ["Arrow", "Stick"],
  ITEM_NAME: "Dart"
};
var DT_SECTORS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];   // clockwise from the top

SP_STR.en.dtGot = "[ DARTS ] Darts ({0}) given. Aim at the board and right click to throw.";
SP_STR.jp.dtGot = "[ ダーツ ] ダーツ ({0}) を渡しました。的を狙って右クリックで投げる。";
SP_STR.en.dtNoItem = "[ DARTS ] Could not give the darts (see /sport_errors).";
SP_STR.jp.dtNoItem = "[ ダーツ ] ダーツを渡せませんでした (/sport_errors)。";
SP_STR.en.dtPlaced = "[ DARTS ] Dart machine placed. Mode {0}. /darts_mode countup | 301";
SP_STR.jp.dtPlaced = "[ ダーツ ] ダーツマシンを置きました。モード {0}。/darts_mode countup | 301";
SP_STR.en.dtTitle = "[ DARTS ]";
SP_STR.jp.dtTitle = "[ ダーツ ]";
SP_STR.en.dtMode = "Mode: {0}";
SP_STR.jp.dtMode = "モード: {0}";
SP_STR.en.dtRound = "Round {0}/{1}   Darts left: {2}";
SP_STR.jp.dtRound = "ラウンド {0}/{1}   残り矢: {2}";
SP_STR.en.dtRound01 = "Round {0}   Darts left: {1}";
SP_STR.jp.dtRound01 = "ラウンド {0}   残り矢: {1}";
SP_STR.en.dtScore = "Score: {0}";
SP_STR.jp.dtScore = "スコア: {0}";
SP_STR.en.dtLeft01 = "Left: {0}";
SP_STR.jp.dtLeft01 = "残り: {0}";
SP_STR.en.dtThis = "This round: {0}";
SP_STR.jp.dtThis = "このラウンド: {0}";
SP_STR.en.dtHint = "> Aim and right click";
SP_STR.jp.dtHint = "> 狙って右クリック";
SP_STR.en.dtHintOver = "> Game over. Right click: new game";
SP_STR.jp.dtHintOver = "> ゲーム終了。右クリックで新しいゲーム";
SP_STR.en.dtHit = "[ DARTS ] {0}  (+{1})";
SP_STR.jp.dtHit = "[ ダーツ ] {0}  (+{1})";
SP_STR.en.dtBust = "[ DARTS ] BUST! The round does not count.";
SP_STR.jp.dtBust = "[ ダーツ ] バースト! このラウンドは無効。";
SP_STR.en.dtWin01 = "[ DARTS ] 301 finished in {0} rounds!";
SP_STR.jp.dtWin01 = "[ ダーツ ] 301 を {0} ラウンドで上がり!";
SP_STR.en.dtOverCU = "[ DARTS ] COUNT-UP finished: {0} points (best {1})";
SP_STR.jp.dtOverCU = "[ ダーツ ] カウントアップ終了: {0} 点 (ベスト {1})";
SP_STR.en.dtModeSet = "[ DARTS ] Mode: {0} (new game)";
SP_STR.jp.dtModeSet = "[ ダーツ ] モード: {0} (新しいゲーム)";
SP_STR.en.dtNoBoard = "No dart machine nearby.";
SP_STR.jp.dtNoBoard = "近くにダーツマシンがありません。";

// one round disc of radius rad at depth (f) fz: octagon made of 3 boxes
function dtDisc(t, rad, fz, depth, hex) {
  var H = DT_CONFIG.CENTER_H, w = rad * 2, k = 0.83;          // 0.83: octagon fits a circle
  spBox(t, 0, fz, H - rad * 0.41, w, rad * 0.82, depth, hex);     // wide
  spBox(t, 0, fz, H - rad, rad * 0.82, w, depth, hex);            // tall
  spBox(t, 0, fz, H - rad * k, w * k, w * k, depth, hex);         // square (fills the corners)
}

function dtBuild(t) {
  var C = DT_CONFIG, H = C.CENTER_H;
  // stand (behind the board, f > 0)
  spBox(t, 0, 0.35, 0, 1.0, 0.08, 0.7, C.COL_STAND);                        // base plate
  spBox(t, 0, 0.3, 0.08, 0.16, H - 0.6, 0.16, C.COL_STAND);                 // post
  spBox(t, 0, 0.12, H - 0.62, 1.1, 1.24, 0.06, C.COL_PANEL);                // back panel
  spBox(t, 0, 0.1, H + 0.62, 1.1, 0.22, 0.1, C.COL_SIGN);                   // top sign (on the panel)
  // board: from the back (larger) to the front (smaller), each a little nearer the player
  var d = 0.012, f0 = 0.08;
  dtDisc(t, C.R_BOARD, f0, 0.05, C.COL_BLACK);
  dtDisc(t, C.R_DOUBLE_OUT, f0 - 0.05, d, C.COL_RED);
  dtDisc(t, C.R_DOUBLE_IN, f0 - 0.05 - d, d, C.COL_BLACK);
  dtDisc(t, C.R_TRIPLE_OUT, f0 - 0.05 - 2 * d, d, C.COL_GREEN);
  dtDisc(t, C.R_TRIPLE_IN, f0 - 0.05 - 3 * d, d, C.COL_CREAM);
  spBox(t, 0, f0 - 0.05 - 4 * d, H - C.R_OUTBULL * 0.9, C.R_OUTBULL * 1.8, C.R_OUTBULL * 1.8, d, C.COL_GREEN);   // outer bull
  spBox(t, 0, f0 - 0.05 - 5 * d, H - C.R_INBULL * 0.9, C.R_INBULL * 1.8, C.R_INBULL * 1.8, d, C.COL_RED);       // inner bull
  t.dtFace = f0 - 0.05 - 5 * d - d / 2;                                     // front face of the board
  t.dt = { mode: "COUNT-UP", darts: [], flying: null, round: 1, inRound: [], total: 0, left: C.START_01, over: false, nextAt: 0, ps: {}, allOver: false };
}

function dtNewGame(t) {
  var dt = t.dt;
  dtPullDarts(t);
  dt.round = 1; dt.inRound = []; dt.total = 0; dt.left = DT_CONFIG.START_01; dt.over = false; dt.nextAt = 0;
  dt.ps = {}; dt.allOver = false;
  if (t.lobby) t.lobby.turn = 0;
}
function dtPullDarts(t) {
  var dt = t.dt;
  for (var i = 0; i < dt.darts.length; i++) spDeleteMesh(t, dt.darts[i].id);
  dt.darts = [];
  if (dt.flying) { spDeleteMesh(t, dt.flying.id); dt.flying = null; }
}

// Score of a hit at (x = r, y = height above the center) on the board
function dtScoreAt(x, y) {
  var C = DT_CONFIG, d = Math.sqrt(x * x + y * y);
  if (d <= C.R_INBULL) return { label: "INNER BULL", pts: 50 };
  if (d <= C.R_OUTBULL) return { label: "OUTER BULL", pts: 25 };
  if (d > C.R_DOUBLE_OUT) return { label: "OUT", pts: 0 };
  var ang = Math.atan2(x, y) * 180 / Math.PI;                  // 0 = up, clockwise
  var idx = Math.floor(((ang + 9) % 360 + 360) % 360 / 18), n = DT_SECTORS[idx];
  if (d >= C.R_DOUBLE_IN) return { label: "DOUBLE " + n, pts: n * 2 };
  if (d >= C.R_TRIPLE_IN && d <= C.R_TRIPLE_OUT) return { label: "TRIPLE " + n, pts: n * 3 };
  return { label: "SINGLE " + n, pts: n };
}

function dtThrow(t, pid, now) {
  var dt = t.dt, C = DT_CONFIG;
  if (dt.over) { if (!spLobbyMulti(t) || dt.allOver) dtNewGame(t); return; }
  if (dt.flying || dt.inRound.length >= 3) return;
  var info = spSafe(function () { return api.getPlayerFacingInfo(pid); }, null);
  var d = info && (info.dir || info.moveDir), pos = spPos(pid);
  if (!d || !pos) return;
  var cam = (info.camPos && info.camPos.length >= 3) ? info.camPos : [pos[0], pos[1] + 1.6, pos[2]];
  var o = spToLocal(t.fr, cam[0], cam[2]), oh = cam[1] - t.fr.oy, D = spDirToLocal(t.fr, d[0], d[2]);
  if (D[1] <= 0.05) return;                                  // not looking at the board
  var k = (t.dtFace - o[1]) / D[1];                          // ray -> plane f = face
  if (k <= 0) return;
  var dist = Math.sqrt(k * k * (D[0] * D[0] + D[1] * D[1] + d[1] * d[1]));
  var sh = C.SHAKE * dist;
  var hx = o[0] + D[0] * k + (Math.random() + Math.random() - 1) * sh;
  var hy = oh + d[1] * k + (Math.random() + Math.random() - 1) * sh;
  var id = spBox(t, o[0], o[1], oh, 0.03, 0.03, 0.2, C.COL_DART);
  if (id === null) return;
  dt.flying = { id: id, from: [o[0], o[1] + 0.3, oh - 0.15], to: [hx, t.dtFace - 0.1, hy], start: now, pid: pid };
}

function dtTick(t, now) {
  var dt = t.dt, C = DT_CONFIG;
  var fl = dt.flying;
  if (fl) {
    var a = Math.min(1, (now - fl.start) / C.FLY_MS);
    var r = fl.from[0] + (fl.to[0] - fl.from[0]) * a, f = fl.from[1] + (fl.to[1] - fl.from[1]) * a;
    var h = fl.from[2] + (fl.to[2] - fl.from[2]) * a + 0.25 * 4 * a * (1 - a);
    spMoveMesh(t, fl.id, r, f, h - 0.015);
    if (a >= 1) dtLand(t, fl, now);
  }
  if (dt.nextAt && now >= dt.nextAt) {
    dt.nextAt = 0; dtPullDarts(t); dt.inRound = []; if (!dt.over) dt.round++;
    if (spLobbyMulti(t) && !dt.allOver) dtPass(t);
  }
}

function dtLand(t, fl, now) {
  var dt = t.dt, C = DT_CONFIG;
  dt.flying = null;
  var x = fl.to[0], y = fl.to[2] - C.CENTER_H, sc = dtScoreAt(x, y);
  if (sc.pts === 0 && Math.sqrt(x * x + y * y) > C.R_BOARD) spDeleteMesh(t, fl.id);   // missed the machine: gone
  else dt.darts.push({ id: fl.id });
  dt.inRound.push(sc.pts);
  dtTell(t, function (pid) { spMsgT(pid, sc.pts >= 50 || sc.label.indexOf("TRIPLE") === 0 ? SPC_WIN : SPC_INFO, "dtHit", sc.label, sc.pts); });
  if (dt.mode === "301") {
    var sum = 0;
    for (var i = 0; i < dt.inRound.length; i++) sum += dt.inRound[i];
    if (dt.left - sum < 0) {                                   // bust: round back
      dtTell(t, function (pid) { spMsgT(pid, SPC_LOSE, "dtBust"); });
      dt.inRound = [0, 0, 0];
    } else if (dt.left - sum === 0) {
      dt.left = 0; dt.over = true;
      dtTell(t, function (pid) { spMsgT(pid, SPC_WIN, "dtWin01", dt.round); });
      if (spLobbyMulti(t)) { dt.allOver = true; spLobbyResult(t, dtScoreList(t), false); }
    }
  }
  if (dt.inRound.length >= 3 || dt.over) {
    if (!dt.over) {
      var s = 0;
      for (var j = 0; j < dt.inRound.length; j++) s += dt.inRound[j];
      if (dt.mode === "301") dt.left -= s; else dt.total += s;
      if (dt.mode === "COUNT-UP" && dt.round >= C.ROUNDS_COUNTUP) {
        dt.over = true;
        var who = fl.pid, best = spSafe(function () { return api.getPlayerDbValue(who, "sports_darts_best"); }, null);
        if (!(typeof best === "number" && best >= dt.total)) { best = dt.total; spSafe(function () { api.setPlayerDbValue(who, "sports_darts_best", dt.total); }, null); }
        var tot = dt.total;
        dtTell(t, function (pid) { spMsgT(pid, SPC_WIN, "dtOverCU", tot, best); });
      }
    }
    dt.nextAt = now + C.NEXT_ROUND_MS;
  }
}

// In front of the board (local f < 0), within REACH
function dtNear(t, pid, reach) {
  var p = spPos(pid);
  if (!p || Math.abs(p[1] - t.fr.oy) > 4) return false;
  var L = spToLocal(t.fr, p[0], p[2]);
  return L[1] < 0.5 && L[1] > -(reach || DT_CONFIG.REACH) && Math.abs(L[0]) < 6;
}
function dtTell(t, fn) {
  var ids = spPlayerIds(), told = false;
  for (var i = 0; i < ids.length; i++) if (dtNear(t, ids[i])) { fn(ids[i]); if (ids[i] === t.owner) told = true; }
  if (!told) fn(t.owner);
}

function dtClick(t, pid, alt, now) {
  if (!alt) return false;
  if (!spHolds(pid, DT_CONFIG.ITEM_TYPES, DT_CONFIG.ITEM_NAME) || !dtNear(t, pid)) return false;
  if (spLobbyMulti(t) && !spLobbyIn(t, pid)) return false;
  if (!t.dt.allOver && !spLobbyCanAct(t, pid, true)) return true;
  dtThrow(t, pid, now);
  return true;
}

function dtHud(t, pid) {
  var L = spLocalOf(t, pid);
  if (!L || L[1] > 0.5 || L[1] < -DT_CONFIG.REACH || Math.abs(L[0]) > 6) return null;
  var dt = t.dt, C = DT_CONFIG, s = 0;
  for (var i = 0; i < dt.inRound.length; i++) s += dt.inRound[i];
  var left = 3 - dt.inRound.length;
  var lines = [spT(pid, "dtTitle"), spT(pid, "dtMode", dt.mode)];
  if (dt.mode === "301") { lines.push(spT(pid, "dtRound01", dt.round, left)); lines.push(spT(pid, "dtLeft01", dt.left)); }
  else { lines.push(spT(pid, "dtRound", Math.min(dt.round, C.ROUNDS_COUNTUP), C.ROUNDS_COUNTUP, left)); lines.push(spT(pid, "dtScore", dt.total)); }
  lines.push(spT(pid, "dtThis", dt.inRound.join(" + ") || "-") + (dt.inRound.length ? " = " + s : ""));
  if (spLobbyMulti(t)) lines.push(dtScoreLine(t));
  lines.push(spT(pid, dt.over ? "dtHintOver" : "dtHint"));
  return lines;
}

function dtNearestBoard(pid) {
  var p = spPos(pid), best = null, bd = 400;
  if (!p) return null;
  for (var id in SP_TABLES) {
    var t = SP_TABLES[id];
    if (t.type !== "darts") continue;
    var w = spToWorld(t.fr, 0, 0, 0), dd = (w[0] - p[0]) * (w[0] - p[0]) + (w[2] - p[2]) * (w[2] - p[2]);
    if (dd < bd) { bd = dd; best = t; }
  }
  return best;
}

// ---- Group play: each player has own rounds; the turn passes after every round ----
function dtPass(t) {
  var dt = t.dt, cur = spLobbyTurnPid(t);
  dt.ps[cur] = { round: dt.round, total: dt.total, left: dt.left, over: dt.over };
  var nx = spLobbyNext(t, function (p) { return !!(dt.ps[p] && dt.ps[p].over); });
  if (nx === null) { dt.allOver = true; dt.over = true; spLobbyResult(t, dtScoreList(t), true); return; }
  var s = dt.ps[nx] || { round: 1, total: 0, left: DT_CONFIG.START_01, over: false };
  dt.round = s.round; dt.total = s.total; dt.left = s.left; dt.over = s.over;
}
// COUNT-UP: total (high wins); 301: points left (low wins)
function dtScoreList(t) {
  var P = spLobby(t).players, cur = spLobbyTurnPid(t), out = [];
  for (var i = 0; i < P.length; i++) {
    var s = P[i] === cur ? t.dt : t.dt.ps[P[i]];
    out.push([P[i], t.dt.mode === "301" ? (s ? s.left : DT_CONFIG.START_01) : (s ? s.total : 0)]);
  }
  return out;
}
function dtScoreLine(t) {
  var L = dtScoreList(t), parts = [];
  for (var i = 0; i < L.length; i++) parts.push(spName(L[i][0]) + " " + L[i][1]);
  return parts.join("  ");
}

SP_TYPES.darts = {
  meshes: 24, build: dtBuild, tick: dtTick, onClick: dtClick, hud: dtHud,
  owns: function (t, pid) { return dtNear(t, pid); }
};
