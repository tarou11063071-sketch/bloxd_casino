// ============================================================================
// 04_dgames_b.js  -  Games to think: 2048, REVERSI, FOUR IN A ROW, MINES, MATH RUSH, MEMORY, GUESS
//   REVERSI and FOUR: g.init() board, g.moves(board, who), g.play(board, move, who) -> new board, g.over(board, who just played) -> null | 0 | 1 | -1 (draw),
//   g.rate(board, move, who, level) how good a move is, g.luck: how often the easy CPU plays anything
// ============================================================================

// ---- 2048 ---------------------------------------------------------------------------------------------------
var MG_COLORS = { 2: "#5a5048", 4: "#7a684e", 8: "#d0783a", 16: "#dd6230", 32: "#e34f38", 64: "#e8321e", 128: "#c49a1e", 256: "#cfa312", 512: "#d8ac08", 1024: "#4a9c3c", 2048: "#2a8ae0" };
function mgAdd(st, now) { var F = [], i; for (i = 0; i < 16; i++) if (!st.b[i]) F.push(i); if (!F.length) return; i = F[gRnd(F.length)]; st.b[i] = Math.random() < 0.9 ? 2 : 4; st.fresh = i; st.freshAt = now; }
function mgSlide(b, dir) {                                    // -> [new board, points, moved]
  var out = b.slice(), pts = 0, moved = false, l, k, C, L, r, i;
  for (l = 0; l < 4; l++) {
    C = []; for (k = 0; k < 4; k++) C.push(dir === "left" ? l * 4 + k : dir === "right" ? l * 4 + 3 - k : dir === "up" ? k * 4 + l : (3 - k) * 4 + l);
    L = C.map(function (c) { return b[c]; }).filter(function (v) { return v; }); r = [];
    for (i = 0; i < L.length; i++) if (L[i] === L[i + 1]) { r.push(L[i] * 2); pts += L[i] * 2; i++; } else r.push(L[i]);
    for (k = 0; k < 4; k++) { if (out[C[k]] !== (r[k] || 0)) moved = true; out[C[k]] = r[k] || 0; }
  }
  return [out, pts, moved];
}
pgame({ id: "merge", en: "2048", jp: "2048", color: "#b0701c", medals: [500, 2500, 8000], coins: function (s) { return s / 40; },
  art: [[-0.24, 0.24, 0.42, 0.42, "#e34f38"], [0.24, 0.24, 0.42, 0.42, "#f0d9a8"], [-0.24, -0.24, 0.42, 0.42, "#f0d9a8"], [0.24, -0.24, 0.42, 0.42, "#2a8ae0"]],
  how: [["Push all tiles to one side", "全部の数字を1方向に寄せます"], ["Same numbers join. Make 2048!", "同じ数字は合体。2048を作ろう"]],
  start: function (ui, st) { st.b = []; for (var i = 0; i < 16; i++) st.b.push(0); mgAdd(st, st.at); mgAdd(st, st.at); },
  frame: function (ui, st, now) {
    var i, v, x, y, A = [["left", "左", "LEFT"], ["up", "上", "UP"], ["down", "下", "DOWN"], ["right", "右", "RIGHT"]];
    gHead(ui, "2048", ui.t("Score ", "スコア ") + pfmt(st.score));
    gq(ui, "bg", 0, 0.17, 0.59, 0.59, "#1e1a17", -0.004);
    for (i = 0; i < 16; i++) {
      v = st.b[i]; x = -0.216 + (i % 4) * 0.144; y = 0.386 - Math.floor(i / 4) * 0.144;
      if (!v) continue;
      var s = i === st.fresh && now - st.freshAt < 120 ? 0.08 : 0.134;
      gq(ui, "c" + i, x, y, s, s, MG_COLORS[v] || "#8a3ad0", 0.002);
      gt(ui, "c" + i, x, y, [0, 0.085, 0.078, 0.062, 0.049, 0.042][String(v).length] || 0.036, v, "#ffffff");
    }
    for (i = 0; i < 4; i++) gb(ui, A[i][0], -0.219 + i * 0.146, -0.24, 0.138, 0.12, "#2c2c31", ui.t(A[i][2], A[i][1]), "d:" + A[i][0], 0.06);
    if (st.b.indexOf(0) >= 0 && st.score < 60) gt(ui, "tip", 0, -0.36, 0.038, ui.t("or click a side of the board", "盤の端をクリックしても動きます"), "#c3c8d2");
    gz(ui, 0, 0.17, 0.6, 0.6, "z:side");
  },
  click: function (ui, st, btn, now) {
    var d = btn.indexOf("d:") === 0 ? btn.slice(2) : null, h, r, k, D = ["left", "right", "up", "down"];
    if (btn === "z:side" && (h = gLook(ui.pid))) { h = [h[0], h[1] - 0.17]; d = Math.abs(h[0]) > Math.abs(h[1]) ? h[0] > 0 ? "right" : "left" : h[1] > 0 ? "up" : "down"; }
    if (!d) return;
    r = mgSlide(st.b, d);
    if (!r[2]) return;
    st.b = r[0]; st.score += r[1]; mgAdd(st, now); gSound(ui, r[1] ? "pop" : "cloth2", 0.35, r[1] ? Math.min(1.8, 0.8 + String(r[1]).length * 0.15) : 1);
    if (!st.done && st.b.indexOf(2048) >= 0) { st.done = true; gSound(ui, "levelup", 0.5); ui.toast(ui.t("2048! Go on as far as you can.", "2048 達成! このまま続けられます。"), "#ffd860"); }
    for (k = 0; k < 4; k++) if (mgSlide(st.b, D[k])[2]) return;
    gEnd(ui, st.score, ui.t("No more moves", "もう動かせません"), 1800);
  }
});

// ---- REVERSI 6 x 6 ----------------------------------------------------------------------------------------------
var RV = 6, RV_W = [30, -8, 6, 6, -8, 30, -8, -12, 1, 1, -12, -8, 6, 1, 2, 2, 1, 6, 6, 1, 2, 2, 1, 6, -8, -12, 1, 1, -12, -8, 30, -8, 6, 6, -8, 30];
function rvFlips(b, m, who) {
  var out = [], x = m % RV, y = Math.floor(m / RV), dx, dy, cx, cy, L, v;
  if (b[m] >= 0) return out;
  for (dy = -1; dy <= 1; dy++) for (dx = -1; dx <= 1; dx++) {
    if (!dx && !dy) continue;
    L = [];
    for (cx = x + dx, cy = y + dy; cx >= 0 && cy >= 0 && cx < RV && cy < RV; cx += dx, cy += dy) { v = b[cy * RV + cx]; if (v < 0) { L = []; break; } if (v === who) break; L.push(cy * RV + cx); }
    if (L.length && cx >= 0 && cy >= 0 && cx < RV && cy < RV) out = out.concat(L);
  }
  return out;
}
function rvCount(b, who) { var n = 0; for (var i = 0; i < b.length; i++) if (b[i] === who) n++; return n; }
function rvSearch(g, b, who, me, deep, lo, hi) {               // alpha beta: how good is this board for me
  var L = g.moves(b, who), i, v;
  if (!L.length) { if (!g.moves(b, 1 - who).length) return (rvCount(b, me) - rvCount(b, 1 - me)) * 100; return deep ? rvSearch(g, b, 1 - who, me, deep - 1, lo, hi) : g.value(b, me); }
  if (!deep) return g.value(b, me);
  for (i = 0; i < L.length; i++) {
    v = rvSearch(g, g.play(b, L[i], who), 1 - who, me, deep - 1, lo, hi);
    if (who === me) { if (v > lo) lo = v; } else if (v < hi) hi = v;
    if (lo >= hi) break;
  }
  return who === me ? lo : hi;
}
pgame({ id: "reversi", en: "Reversi", jp: "リバーシ", color: "#17694a", medals: [1, 2, 3], vs: true, coins: function (s) { return [0, 10, 30, 60][s]; },
  art: [[-0.22, 0.22, 0.36, 0.36, "#10131c"], [0.22, 0.22, 0.36, 0.36, "#ffffff"], [-0.22, -0.22, 0.36, 0.36, "#ffffff"], [0.22, -0.22, 0.36, 0.36, "#10131c"]],
  how: [["Trap the other color to turn it", "相手の色をはさんで自分の色に"], ["More pieces at the end wins", "最後に多いほうが勝ち"]],
  init: function () { var b = []; for (var i = 0; i < 36; i++) b.push(-1); b[14] = 1; b[15] = 0; b[20] = 0; b[21] = 1; return b; },
  moves: function (b, who) { var L = []; for (var i = 0; i < 36; i++) if (b[i] < 0 && rvFlips(b, i, who).length) L.push(i); return L; },
  play: function (b, m, who) { var F = rvFlips(b, m, who), c = b.slice(); c[m] = who; for (var i = 0; i < F.length; i++) c[F[i]] = who; return c; },
  over: function (b) { if (this.moves(b, 0).length || this.moves(b, 1).length) return null; var d = rvCount(b, 0) - rvCount(b, 1); return d > 0 ? 0 : d < 0 ? 1 : -1; },
  value: function (b, me) { var v = 0; for (var i = 0; i < 36; i++) if (b[i] >= 0) v += b[i] === me ? RV_W[i] : -RV_W[i]; return v + (this.moves(b, me).length - this.moves(b, 1 - me).length) * 3; },
  luck: 0.6,
  rate: function (b, m, who, level) { return rvSearch(this, this.play(b, m, who), 1 - who, who, level < 3 ? 0 : rvCount(b, -1) < 7 ? 5 : 2, -1e9, 1e9); },
  frame: function (ui, st, now) {
    var M = st.m, me = gSide(M, ui.pid), b = M.board, i, x, y, L, S = 0.094, mine = !M.over && M.turn === me;
    gMatchHead(ui, st, now);
    gq(ui, "bg", 0, 0.16, 0.58, 0.58, "#1c7a50", -0.006);
    for (i = 1; i < 6; i++) { gq(ui, "v" + i, -0.282 + i * S, 0.16, 0.005, 0.565, "#0d4a30", -0.002); gq(ui, "h" + i, 0, 0.442 - i * S, 0.565, 0.005, "#0d4a30", -0.002); }
    for (i = 0; i < 36; i++) if (b[i] >= 0) { x = -0.235 + (i % 6) * S; y = 0.395 - Math.floor(i / 6) * S; gq(ui, "d" + i, x, y, 0.072, 0.072, b[i] ? "#f4f4f0" : "#14161c", 0.004); }
    if (M.last !== null) gq(ui, "last", -0.235 + (M.last % 6) * S, 0.395 - Math.floor(M.last / 6) * S, 0.018, 0.018, "#ff5a50", 0.012);
    if (mine) for (L = this.moves(b, me), i = 0; i < L.length; i++) gq(ui, "o" + L[i], -0.235 + (L[i] % 6) * S, 0.395 - Math.floor(L[i] / 6) * S, 0.026, 0.026, "#ffe040", 0.002);
    gq(ui, "c0", -0.25, -0.36, 0.06, 0.06, "#2a2d36"); gq(ui, "c1", 0.06, -0.36, 0.06, 0.06, "#f4f4f0");
    gt(ui, "c0", -0.205, -0.36, 0.05, rvCount(b, 0) + (me ? "" : ui.t(" you", " あなた")), "#ffffff", "left"); gt(ui, "c1", 0.105, -0.36, 0.05, rvCount(b, 1) + (me ? ui.t(" you", " あなた") : ""), "#ffffff", "left");
    gz(ui, 0, 0.16, 0.6, 0.6, "z:board");
  },
  click: function (ui, st, btn, now) { var h = btn === "z:board" && gLook(ui.pid); if (h) gMatchClick(ui, st, Math.max(0, Math.min(5, Math.floor((h[0] + 0.282) / 0.094))) + 6 * Math.max(0, Math.min(5, Math.floor((0.442 - h[1]) / 0.094))), now); }
});

// ---- FOUR IN A ROW 7 x 6: the piece falls down ---------------------------------------------------------------------
function fcWin(b, m) {                                       // is there a line of four through the place m
  var x = m % 7, y = Math.floor(m / 7), who = b[m], D = [[1, 0], [0, 1], [1, 1], [1, -1]], d, s, n, cx, cy;
  for (d = 0; d < 4; d++) { for (n = 1, s = -1; s <= 1; s += 2) for (cx = x + D[d][0] * s, cy = y + D[d][1] * s; cx >= 0 && cx < 7 && cy >= 0 && cy < 6 && b[cy * 7 + cx] === who; cx += D[d][0] * s, cy += D[d][1] * s) n++; if (n >= 4) return true; }
  return false;
}
function fcTop(b, c) { for (var y = 5; y >= 0; y--) if (b[y * 7 + c] < 0) return y * 7 + c; return -1; }
var FC_LINES = null;
function fcValue(b, me) {
  var i, k, a, o, v = 0, x, y;
  if (!FC_LINES) { FC_LINES = []; for (y = 0; y < 6; y++) for (x = 0; x < 7; x++) [[1, 0], [0, 1], [1, 1], [-1, 1]].forEach(function (d) { if (x + d[0] * 3 >= 0 && x + d[0] * 3 < 7 && y + d[1] * 3 < 6) FC_LINES.push([0, 1, 2, 3].map(function (n) { return (y + d[1] * n) * 7 + x + d[0] * n; })); }); }
  for (i = 0; i < FC_LINES.length; i++) { a = 0; o = 0; for (k = 0; k < 4; k++) { x = b[FC_LINES[i][k]]; if (x === me) a++; else if (x >= 0) o++; } if (!o) v += [0, 1, 5, 25, 0][a]; if (!a) v -= [0, 1, 5, 28, 0][o]; }
  return v;
}
function fcSearch(b, who, me, deep, lo, hi) {
  var i, m, c, v, any = false, O = [3, 2, 4, 1, 5, 0, 6];
  if (!deep) return fcValue(b, me);
  for (i = 0; i < 7; i++) {
    if ((m = fcTop(b, O[i])) < 0) continue;
    any = true; b[m] = who; v = fcWin(b, m) ? (who === me ? 1 : -1) * (5000 + deep) : fcSearch(b, 1 - who, me, deep - 1, lo, hi); b[m] = -1;
    if (who === me) { if (v > lo) lo = v; } else if (v < hi) hi = v;
    if (lo >= hi) break;
  }
  return any ? who === me ? lo : hi : 0;
}
pgame({ id: "four", en: "Four in a Row", jp: "四目ならべ", color: "#1f4fae", medals: [1, 2, 3], vs: true, coins: function (s) { return [0, 10, 30, 60][s]; },
  art: [[-0.27, -0.27, 0.22, 0.22, "#ff5a50"], [-0.08, -0.08, 0.22, 0.22, "#ff5a50"], [0.11, 0.11, 0.22, 0.22, "#ff5a50"], [0.3, 0.3, 0.22, 0.22, "#ff5a50"]],
  how: [["Click a column, the piece falls", "列をクリックするとコマが落ちます"], ["Four in a line wins", "たて・横・ななめに4つで勝ち"]],
  init: function () { var b = []; for (var i = 0; i < 42; i++) b.push(-1); return b; },
  moves: function (b) { var L = []; for (var c = 0; c < 7; c++) if (b[c] < 0) L.push(fcTop(b, c)); return L; },
  play: function (b, m, who) { var c = b.slice(); c[m] = who; return c; },
  over: function (b, who) { for (var i = 0; i < 42; i++) if (b[i] === who && fcWin(b, i)) return who; return b.indexOf(-1) < 0 ? -1 : null; },
  luck: 0.35,
  rate: function (b, m, who, level) { b = this.play(b, m, who); return (fcWin(b, m) ? 9000 : fcSearch(b, 1 - who, who, [0, 1, 2, 4][level], -1e9, 1e9)) - Math.abs(m % 7 - 3) * 0.3; },
  frame: function (ui, st, now) {
    var M = st.m, me = gSide(M, ui.pid), b = M.board, i, S = 0.083, h = gLook(ui.pid), c, C = ["#ff5a50", "#ffd23a"];
    gMatchHead(ui, st, now);
    gq(ui, "bg", 0, 0.15, 0.588, 0.51, "#1a3f94", -0.006);
    for (i = 1; i < 7; i++) gq(ui, "v" + i, -0.2905 + i * S, 0.15, 0.005, 0.5, "#122c68", -0.002);
    for (i = 0; i < 42; i++) if (b[i] >= 0) gq(ui, "d" + i, -0.249 + (i % 7) * S, 0.3575 - Math.floor(i / 7) * S, 0.068, 0.068, C[b[i]], 0.004);
    if (M.last !== null) gq(ui, "last", -0.249 + (M.last % 7) * S, 0.3575 - Math.floor(M.last / 7) * S, 0.02, 0.02, "#ffffff", 0.012);
    if (!M.over && M.turn === me && gIn(h, 0, 0.17, 0.588, 0.6)) { c = Math.max(0, Math.min(6, Math.floor((h[0] + 0.2905) / S))); gq(ui, "aim", -0.249 + c * S, 0.432, 0.06, 0.04, C[me], 0.004); if (fcTop(b, c) >= 0) gq(ui, "to", -0.249 + c * S, 0.3575 - Math.floor(fcTop(b, c) / 7) * S, 0.03, 0.03, C[me], 0.001); }
    gq(ui, "c0", -0.16, -0.36, 0.06, 0.06, C[me]); gt(ui, "c0", -0.115, -0.36, 0.05, ui.t("your color", "あなたの色"), "#ffffff", "left");
    gz(ui, 0, 0.17, 0.62, 0.6, "z:board");
  },
  click: function (ui, st, btn, now) { var h = btn === "z:board" && gLook(ui.pid); if (h) gMatchClick(ui, st, fcTop(st.m.board, Math.max(0, Math.min(6, Math.floor((h[0] + 0.2905) / 0.083)))), now); }
});

// ---- MINES 5 x 6, every cleared field gives a harder one -----------------------------------------------------------------
var MN_W = 5, MN_H = 6, MN_COLORS = ["", "#7ab8ff", "#7be495", "#ff8a80", "#d5a0ff", "#ffd060", "#7ff0f0", "#ffffff", "#ffffff"];
function mnNear(i) { var L = [], x = i % MN_W, y = Math.floor(i / MN_W); for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) if ((a || b) && x + b >= 0 && x + b < MN_W && y + a >= 0 && y + a < MN_H) L.push((y + a) * MN_W + x + b); return L; }
function mnNew(st) { st.mine = null; st.open = []; st.flag = []; st.num = []; for (var i = 0; i < MN_W * MN_H; i++) { st.open.push(false); st.flag.push(false); st.num.push(0); } st.count = Math.min(9, 3 + st.level); }
function mnPlant(st, first) {
  var safe = mnNear(first).concat(first), L = [], i, k, t;
  for (i = 0; i < 30; i++) if (safe.indexOf(i) < 0) L.push(i);
  for (i = L.length - 1; i > 0; i--) { k = gRnd(i + 1); t = L[i]; L[i] = L[k]; L[k] = t; }
  st.mine = L.slice(0, st.count);
  for (i = 0; i < 30; i++) st.num[i] = mnNear(i).filter(function (n) { return st.mine.indexOf(n) >= 0; }).length;
}
pgame({ id: "mines", en: "Mines", jp: "マインスイーパー", color: "#4a5262", medals: [25, 60, 120], coins: function (s) { return s; },
  art: [[0, 0, 0.44, 0.44, "#14161c"], [0, 0, 0.7, 0.12, "#14161c"], [0, 0, 0.12, 0.7, "#14161c"], [-0.08, 0.08, 0.12, 0.12, "#ff5a50"]],
  how: [["The number says how many mines touch it", "数字 = まわりにある爆弾の数"], ["Open every square without a mine", "爆弾のないマスを全部開けよう"]],
  start: function (ui, st) { st.level = 1; st.mark = false; mnNew(st); },
  frame: function (ui, st, now) {
    var i, x, y, o, n, dead = st.view === "end" && st.dead, flags = 0;
    if (st.nextAt && now >= st.nextAt) { st.nextAt = 0; st.level++; mnNew(st); }
    for (i = 0; i < 30; i++) if (st.flag[i]) flags++;
    gHead(ui, ui.t("Level ", "レベル ") + st.level, ui.t("Score ", "スコア ") + st.score);
    for (i = 0; i < 30; i++) {
      x = -0.236 + (i % MN_W) * 0.118; y = 0.4 - Math.floor(i / MN_W) * 0.118; o = st.open[i]; n = st.num[i];
      var bomb = dead && st.mine.indexOf(i) >= 0;
      gq(ui, "c" + i, x, y, 0.11, 0.11, bomb ? "#a02a34" : o ? "#1b1d24" : (i % 2 ? "#4a6fb0" : "#5279ba"), 0, o ? null : "o:" + i, "[" + (i + 1) + "]");
      if (bomb) gq(ui, "k" + i, x, y, 0.045, 0.045, "#14161c", 0.018);
      else if (!o && st.flag[i]) gq(ui, "k" + i, x, y, 0.05, 0.05, "#ff5a50", 0.018, "o:" + i, "[" + (i + 1) + "]");
      else if (o && n === 1) gq(ui, "k" + i, x, y, 0.012, 0.056, MN_COLORS[1], 0.004);      // a 1 is only a line: saves the name tags for the others
      else if (o && n) gt(ui, "k" + i, x, y, 0.07, n, MN_COLORS[n]);
    }
    gt(ui, "left", 0, -0.29, 0.044, st.nextAt ? ui.t("Cleared! +10", "クリア! +10") : ui.t("Mines ", "爆弾 ") + st.count + ui.t("   marked ", "   印 ") + flags, st.nextAt ? "#ffd860" : "#c3c8d2");
    gb(ui, "mode", 0, -0.39, 0.575, 0.1, st.mark ? "#a02a34" : "#2c2c31", st.mark ? ui.t("CLICK = MARK A MINE", "クリックで印をつける") : ui.t("CLICK = OPEN", "クリックで開ける"), "mode");
  },
  click: function (ui, st, btn, now) {
    if (btn === "mode") { st.mark = !st.mark; return; }
    if (btn.indexOf("o:") !== 0 || st.nextAt) return;
    var i = Number(btn.slice(2)), Q = [i], c, k, left = 0;
    if (st.open[i]) return;
    if (st.mark) { st.flag[i] = !st.flag[i]; gSound(ui, "wood2", 0.3); return; }
    if (st.flag[i]) return;
    if (!st.mine) mnPlant(st, i);
    if (st.mine.indexOf(i) >= 0) { st.dead = true; gSound(ui, "bass", 0.5); gEnd(ui, st.score, ui.t("Boom!", "ドカン!"), 2000); return; }
    while (Q.length) { c = Q.pop(); if (st.open[c]) continue; st.open[c] = true; st.flag[c] = false; st.score++; if (!st.num[c]) Q = Q.concat(mnNear(c)); }
    for (k = 0; k < 30; k++) if (!st.open[k]) left++;
    if (left === st.count) { st.score += 10; st.nextAt = now + 1600; gSound(ui, "levelup", 0.45); } else gSound(ui, "pop", 0.3);
  }
});

// ---- MATH RUSH: 30 seconds, 4 answers --------------------------------------------------------------------------------------
function mtNew(st) {
  var s = st.right, r = gRnd(s < 5 ? 2 : 3), a, b, v, L, k;
  if (r === 2) { a = 2 + gRnd(s < 12 ? 8 : 11); b = 2 + gRnd(8); v = a * b; st.q = a + " x " + b; }
  else { a = 3 + gRnd(10 + s * 3); b = 2 + gRnd(8 + s * 2); if (r) { v = a; st.q = (a + b) + " - " + b; } else { v = a + b; st.q = a + " + " + b; } }
  L = [v];
  while (L.length < 4) { k = v + (gRnd(2) ? 1 : -1) * [1, 2, 3, 10][gRnd(4)]; if (k >= 0 && L.indexOf(k) < 0) L.push(k); }
  st.v = v; st.A = L.sort(function () { return Math.random() - 0.5; });
}
pgame({ id: "math", en: "Math Rush", jp: "計算ラッシュ", color: "#7a3a9c", medals: [10, 20, 35], coins: function (s) { return s * 2; },
  art: [[-0.22, 0.2, 0.36, 0.1, "#ffffff"], [-0.22, 0.2, 0.1, 0.36, "#ffffff"], [0.24, 0.2, 0.34, 0.1, "#ffcf3a"], [0, -0.26, 0.6, 0.1, "#7be495"]],
  how: [["30 seconds. Click the right answer", "30秒間。正しい答えをクリック"], ["Wrong: 3 seconds less", "まちがえると残り時間が3秒へる"]],
  start: function (ui, st) { st.end = st.at + 30000; st.right = 0; st.combo = 0; mtNew(st); },
  frame: function (ui, st, now) {
    var left = Math.max(0, Math.ceil((st.end - now) / 1000)), i;
    if (st.view === "play" && now >= st.end) gEnd(ui, st.score, ui.t("Time up!", "終了!"));
    gHead(ui, ui.t("Time ", "残り ") + left + ui.t(" s", "秒"), ui.t("Score ", "スコア ") + st.score);
    gq(ui, "bar", 0, 0.45, Math.max(0.01, Math.round(left / 30 * 58) / 100), 0.016, left < 6 ? "#ff5a50" : "#7be495");
    gq(ui, "q", 0, 0.29, 0.58, 0.24, now < (st.bad || 0) ? "#5a1a22" : now < (st.good || 0) ? "#17502c" : "#1f1f24"); gt(ui, "q", 0, 0.29, gFit(st.q, 0.52, 0.13), st.q, "#ffffff");
    for (i = 0; i < 4; i++) gb(ui, "a" + i, i % 2 ? 0.148 : -0.148, i < 2 ? 0.05 : -0.13, 0.284, 0.165, "#23468c", st.A[i], "a:" + i, 0.1);
    gt(ui, "cb", 0, -0.29, 0.05, st.combo > 2 ? ui.t("Combo ", "コンボ ") + st.combo : "", "#ffd860");
  },
  click: function (ui, st, btn, now) {
    if (btn.indexOf("a:") !== 0) return;
    if (st.A[Number(btn.slice(2))] === st.v) { st.right++; st.combo++; st.score += st.combo > 9 ? 2 : 1; st.good = now + 250; st.bad = 0; gSound(ui, "harp_pling", 0.35, Math.min(1.8, 1 + st.combo * 0.05)); }
    else { st.combo = 0; st.end -= 3000; st.bad = now + 350; st.good = 0; gSound(ui, "bass", 0.45); }
    mtNew(st);
  }
});

// ---- MEMORY: the pads light up, repeat it ---------------------------------------------------------------------------------------
var MM_PADS = [["#7a1c1c", "#ff6a5a"], ["#14602a", "#6af08a"], ["#1a3c86", "#7ab4ff"], ["#806410", "#ffe45a"]];
function mmShow(st, now) { st.seq.push(gRnd(4)); st.pos = 0; st.turn = false; st.k = 0; st.t = now + 700; }
pgame({ id: "memory", en: "Memory", jp: "メモリー", color: "#2454b0", medals: [5, 9, 14], coins: function (s) { return s * 10; },
  art: [[-0.22, 0.22, 0.38, 0.38, "#ff6a5a"], [0.22, 0.22, 0.38, 0.38, "#6af08a"], [-0.22, -0.22, 0.38, 0.38, "#7ab4ff"], [0.22, -0.22, 0.38, 0.38, "#ffe45a"]],
  how: [["Watch the colors light up", "色が光る順番を覚えます"], ["Then click them in the same order", "同じ順番でクリックしよう"]],
  start: function (ui, st) { st.seq = []; st.lit = -1; mmShow(st, st.at + 300); },
  frame: function (ui, st, now) {
    var on = Math.max(170, 420 - st.seq.length * 20), i, x, y, l;
    if (st.view === "play" && !st.turn && now >= st.t) {
      if (st.lit >= 0) { st.lit = -1; st.t = now + 130; }
      else if (st.k >= st.seq.length) st.turn = true;
      else { st.lit = st.seq[st.k++]; st.t = now + on; gSound(ui, "harp_pling", 0.4, [0.8, 1, 1.2, 1.5][st.lit]); }
    }
    gHead(ui, gName(ui.pid, PGAME.memory), ui.t("Level ", "レベル ") + st.seq.length);
    for (i = 0; i < 4; i++) {
      x = i % 2 ? 0.148 : -0.148; y = i < 2 ? 0.3 : 0.01; l = i === st.lit || now < (st.tap || 0) && i === st.tapped;
      gq(ui, "p" + i, x, y, 0.284, 0.278, MM_PADS[i][l ? 1 : 0], 0, "p:" + i, "[" + (i + 1) + "]"); gt(ui, "p" + i, x, y, l ? 0.12 : 0.08, i + 1, "#ffffff");
    }
    gt(ui, "say", 0, -0.22, 0.06, st.view === "end" ? "" : st.turn ? ui.t("Your turn  ", "あなたの番  ") + st.pos + "/" + st.seq.length : ui.t("Watch...", "よく見て..."), st.turn ? "#7be495" : "#ffd860");
  },
  click: function (ui, st, btn, now) {
    if (btn.indexOf("p:") !== 0 || !st.turn) return;
    var i = Number(btn.slice(2)); st.tapped = i; st.tap = now + 200;
    if (i !== st.seq[st.pos]) { gEnd(ui, st.seq.length - 1, ui.t("Wrong! It was ", "ちがいます! 正解は ") + (st.seq[st.pos] + 1), 1600); return; }
    gSound(ui, "harp_pling", 0.4, [0.8, 1, 1.2, 1.5][i]); st.score = st.seq.length - 1;
    if (++st.pos >= st.seq.length) { st.score = st.seq.length; mmShow(st, now); }
  }
});

// ---- GUESS: 1 ... 100 in 7 tries ----------------------------------------------------------------------------------------------------
pgame({ id: "guess", en: "Guess", jp: "数当て", color: "#187a7a", medals: [20, 40, 60], coins: function (s) { return s; },
  art: [[0, 0.26, 0.12, 0.12, "#ffffff"], [0.12, 0.14, 0.14, 0.2, "#ffffff"], [0, 0.0, 0.14, 0.14, "#ffffff"], [0, -0.26, 0.14, 0.14, "#ffcf3a"]],
  how: [["Find the number from 1 to 100", "1から100の数を当てよう"], ["7 tries, fewer tries = more points", "7回まで。早く当てるほど高得点"]],
  start: function (ui, st) { st.secret = 1 + gRnd(100); st.val = 50; st.tries = 0; st.lo = 1; st.hi = 100; st.say = ""; },
  frame: function (ui, st) {
    var i, S = [-10, -1, 1, 10], t = ui.t, f = function (n) { return Math.round((n - 1) / 99 * 560) / 1000 - 0.28; };
    gHead(ui, gName(ui.pid, PGAME.guess), t("Tries left ", "残り ") + (7 - st.tries) + t("", "回"));
    gq(ui, "v", 0, 0.32, 0.4, 0.21, "#10261c"); gt(ui, "v", 0, 0.32, 0.17, st.val, "#7be495");
    gq(ui, "l", 0, 0.165, 0.58, 0.022, "#2c2c31"); gq(ui, "r", (f(st.lo) + f(st.hi)) / 2, 0.165, Math.max(0.012, f(st.hi) - f(st.lo)), 0.022, "#2a9a9a", 0.004); gq(ui, "at", f(st.val), 0.165, 0.014, 0.05, "#ffffff", 0.008);
    gt(ui, "lo", -0.28, 0.115, 0.042, st.lo, "#c3c8d2", "left"); gt(ui, "hi", 0.28, 0.115, 0.042, st.hi, "#c3c8d2", "right");
    gt(ui, "say", 0, 0.06, gFit(st.say || " ", 0.56, 0.05), st.say || t("Which number is it?", "どの数でしょう?"), "#ffd860");
    for (i = 0; i < 4; i++) gb(ui, "s" + i, -0.219 + i * 0.146, -0.06, 0.138, 0.12, "#2c2c31", (S[i] > 0 ? "+" : "") + S[i], "s:" + S[i], 0.065);
    gb(ui, "mid", 0, -0.19, 0.575, 0.09, "#23468c", t("MIDDLE OF THE RANGE", "範囲のまん中"), "mid");
    gb(ui, "ok", 0, -0.33, 0.575, 0.14, "#1f8a46", t("THIS NUMBER!", "この数で決定"), "ok", 0.07);
  },
  click: function (ui, st, btn) {
    if (btn.indexOf("s:") === 0) st.val = Math.max(1, Math.min(100, st.val + Number(btn.slice(2))));
    if (btn === "mid") st.val = Math.floor((st.lo + st.hi) / 2);
    if (btn !== "ok") return;
    st.tries++;
    if (st.val === st.secret) { st.lo = st.hi = st.val; gEnd(ui, 80 - st.tries * 10, ui.t("Correct! ", "正解! ") + st.secret + " (" + st.tries + ui.t(" tries)", "回目)"), 1600); return; }
    if (st.val < st.secret) { st.lo = Math.max(st.lo, st.val + 1); st.say = ui.t("Bigger than ", "もっと大きい: ") + st.val + ui.t("", " より上"); }
    else { st.hi = Math.min(st.hi, st.val - 1); st.say = ui.t("Smaller than ", "もっと小さい: ") + st.val + ui.t("", " より下"); }
    if (st.tries >= 7) gEnd(ui, 0, ui.t("It was ", "残念! 答えは ") + st.secret, 1800); else gSound(ui, "wood2", 0.35);
  }
});
