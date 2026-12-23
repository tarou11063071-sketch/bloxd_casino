// ============================================================================
// 04_dgames_a.js  -  Games that move: SNAKE, BLOCK DROP, BREAKOUT, SPACE SHOOTER, BIRD, TAP RUSH
//   Steering is looking: the paddle, the ship and the falling block follow the point of the screen the player looks at.
// ============================================================================

// ---- SNAKE: 12 x 16, it turns to where you look ------------------------------------------------------------
var SN_W = 12, SN_H = 16, SN_C = 0.048, SN_X = -0.264, SN_Y = 0.44;
var SN_DIR = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
function snFree(st) { for (var k = 0; k < 300; k++) { var c = [gRnd(SN_W), gRnd(SN_H)]; if (!snHit(st.body, c, 0) && !(st.food && st.food[0] === c[0] && st.food[1] === c[1])) return c; } return [0, 0]; }
function snHit(B, c, skip) { for (var i = 0; i < B.length - skip; i++) if (B[i][0] === c[0] && B[i][1] === c[1]) return true; return false; }
function snTurn(st, d) { if (d[0] !== -st.dir[0] || d[1] !== -st.dir[1]) st.want = d; }
function snRect(ui, key, a, b, color, dz, pad) {             // cells a to b in one box
  var x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]);
  gq(ui, key, SN_X + (x0 + x1) / 2 * SN_C, SN_Y - (y0 + y1) / 2 * SN_C, (x1 - x0 + 1) * SN_C - pad, (y1 - y0 + 1) * SN_C - pad, color, dz);
}
pgame({ id: "snake", en: "Snake", jp: "スネーク", color: "#1d6b3a", medals: [10, 25, 50], coins: function (s) { return s * 2; },
  art: [[-0.1, 0.25, 0.7, 0.2, "#7be495"], [0.15, 0, 0.2, 0.5, "#7be495"], [-0.15, -0.25, 0.6, 0.2, "#7be495"], [-0.32, 0, 0.18, 0.18, "#ff5a50"]],
  how: [["It turns to where you look", "見た方向へヘビが曲がります"], ["Eat apples, do not hit a wall or yourself", "りんごを食べる。壁と体に当たると終わり"]],
  start: function (ui, st) { st.body = [[5, 8], [4, 8], [3, 8]]; st.dir = [1, 0]; st.want = null; st.food = null; st.food = snFree(st); st.gold = null; st.eaten = 0; st.next = st.at + 1200; st.late = false; },
  frame: function (ui, st, now) {
    var h = gLook(ui.pid), B = st.body, hd = B[0], i, dx, dy, d, n, c, k;
    if (st.view === "play") {
      if (gIn(h, 0, SN_Y - 7.5 * SN_C, 0.6, 0.78)) {
        dx = (h[0] - SN_X) / SN_C - hd[0]; dy = (SN_Y - h[1]) / SN_C - hd[1];
        d = st.dir;
        if (d[0]) { if (Math.abs(dy) > 0.9 && (Math.abs(dy) > Math.abs(dx) || dx * d[0] < 0)) st.want = [0, dy > 0 ? 1 : -1]; else if (dx * d[0] > 0) st.want = null; }
        else if (Math.abs(dx) > 0.9 && (Math.abs(dx) > Math.abs(dy) || dy * d[1] < 0)) st.want = [dx > 0 ? 1 : -1, 0]; else if (dy * d[1] > 0) st.want = null;
      }
      if (st.gold && now > st.goldEnd) st.gold = null;
      if (now >= st.next) {
        if (st.want) { st.dir = st.want; st.want = null; }
        n = [hd[0] + st.dir[0], hd[1] + st.dir[1]];
        if (n[0] < 0 || n[1] < 0 || n[0] >= SN_W || n[1] >= SN_H || snHit(B, n, 1)) {
          if (st.late) { gEnd(ui, st.score, ui.t("Ouch!", "ぶつかった!")); }
          else { st.late = true; st.next = now + 200; }      // a last moment to turn
        } else {
          st.late = false; B.unshift(n);
          k = n[0] === st.food[0] && n[1] === st.food[1] ? 1 : st.gold && n[0] === st.gold[0] && n[1] === st.gold[1] ? 5 : 0;
          if (k) {
            st.score += k; gSound(ui, k > 1 ? "coinsDrop" : "pop", 0.4, k > 1 ? 1 : 1.2);
            if (k === 1) { st.eaten++; st.food = snFree(st); if (st.eaten % 5 === 0) { st.gold = snFree(st); st.goldEnd = now + 7000; } } else st.gold = null;
          } else B.pop();
          st.next = now + Math.max(110, 270 - st.score * 4);
        }
      }
    }
    gHead(ui, gName(ui.pid, PGAME.snake), ui.t("Score ", "スコア ") + st.score);
    gq(ui, "bg", 0, SN_Y - 7.5 * SN_C, 0.588, 0.78, "#0f2417", -0.004);
    for (i = 1, c = 0; i <= B.length; i++) if (i === B.length || B[i][0] !== B[c][0] && B[i][1] !== B[c][1]) { snRect(ui, "s" + c, B[c], B[i - 1], "#4fce78", 0.002, 0.008); c = i - 1; }
    snRect(ui, "head", B[0], B[0], st.view === "play" ? "#d6ffe0" : "#ff8a80", 0.006, 0.004);
    snRect(ui, "food", st.food, st.food, "#ff5a50", 0.003, 0.012);
    if (st.gold) snRect(ui, "gold", st.gold, st.gold, "#ffcf3a", 0.003, 0.002);
    var A = [["left", "左", "LEFT"], ["up", "上", "UP"], ["down", "下", "DOWN"], ["right", "右", "RIGHT"]];
    for (i = 0; i < 4; i++) gb(ui, A[i][0], -0.219 + i * 0.146, -0.42, 0.138, 0.09, "#2c2c31", ui.t(A[i][2], A[i][1]), "d:" + A[i][0]);
  },
  click: function (ui, st, btn) { if (btn.indexOf("d:") === 0) snTurn(st, SN_DIR[btn.slice(2)]); }
});

// ---- BLOCK DROP: 8 x 15. Look = column, click = turn, DROP under the field ------------------------------------
var BD_W = 8, BD_H = 15, BD_C = 0.053, BD_X = -0.27, BD_Y = 0.434;
var BD_SHAPES = [[[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[1, 0], [0, 1], [1, 1], [2, 1]], [[1, 0], [2, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [1, 1], [2, 1]], [[0, 0], [0, 1], [1, 1], [2, 1]], [[2, 0], [0, 1], [1, 1], [2, 1]]];
var BD_COLORS = ["#3cc8e8", "#f0c93a", "#a35ae0", "#4fce5e", "#ee4a4a", "#4a78f0", "#f08a2e"];
function bdTurn(S) { var m = 0, out = [], i; for (i = 0; i < 4; i++) m = Math.max(m, S[i][1]); for (i = 0; i < 4; i++) out.push([m - S[i][1], S[i][0]]); return out; }
function bdWide(S) { var m = 0; for (var i = 0; i < 4; i++) m = Math.max(m, S[i][0]); return m + 1; }
function bdFits(st, S, x, y) { for (var i = 0; i < 4; i++) { var a = x + S[i][0], b = y + S[i][1]; if (a < 0 || a >= BD_W || b >= BD_H || b >= 0 && st.map[b][a] >= 0) return false; } return true; }
function bdNew(st, now) { st.k = st.nk === undefined ? gRnd(7) : st.nk; st.nk = gRnd(7); st.S = BD_SHAPES[st.k]; st.x = Math.floor((BD_W - bdWide(st.S)) / 2); st.y = 0; st.next = now + bdSpeed(st) + 200; return bdFits(st, st.S, st.x, 0); }
function bdSpeed(st) { return Math.max(120, 750 - Math.floor(st.lines / 6) * 80); }
function bdRow() { var r = []; for (var i = 0; i < BD_W; i++) r.push(-1); return r; }
function bdCells(ui, key, S, x, y, color, dz, pad, c, x0, y0) {      // a piece in as few boxes as possible
  var R = {}, i, k, a, b;
  for (i = 0; i < 4; i++) (R[S[i][1]] = R[S[i][1]] || []).push(S[i][0]);
  for (k in R) { a = Math.min.apply(null, R[k]); b = Math.max.apply(null, R[k]); gq(ui, key + k, x0 + (x + (a + b) / 2) * c, y0 - (y + Number(k)) * c, (b - a + 1) * c - pad, c - pad, color, dz); }
}
function bdLand(ui, st, now) {
  var i, y, n = 0, top = false;
  for (i = 0; i < 4; i++) { y = st.y + st.S[i][1]; if (y < 0) top = true; else st.map[y][st.x + st.S[i][0]] = st.k; }
  for (y = BD_H - 1; y >= 0; y--) if (st.map[y].indexOf(-1) < 0) { st.map.splice(y, 1); n++; }
  while (st.map.length < BD_H) st.map.unshift(bdRow());
  if (n) { st.lines += n; st.score += [0, 1, 3, 5, 8][n]; st.fx = { text: n === 4 ? ui.t("4 LINES!", "4ライン!") : "+" + [0, 1, 3, 5, 8][n], until: now + 900 }; }
  gSound(ui, n ? n === 4 ? "levelup" : "harp_pling" : "stone1", n ? 0.45 : 0.25);
  if (top || !bdNew(st, now)) gEnd(ui, st.score, ui.t("No more room", "いっぱいになった!"));
}
pgame({ id: "drop", en: "Block Drop", jp: "ブロック落とし", color: "#5a2c96", medals: [5, 15, 35], coins: function (s) { return s * 3; },
  art: [[-0.2, -0.28, 0.5, 0.24, "#3cc8e8"], [0.28, -0.16, 0.24, 0.48, "#f0c93a"], [-0.08, -0.02, 0.24, 0.24, "#ee4a4a"], [0, 0.3, 0.6, 0.2, "#4fce5e"]],
  how: [["Look: move.  Click: turn", "見る = 横に動く、クリック = 回す"], ["Click DROP under the field: down", "下の「落とす」で一気に落ちます"]],
  start: function (ui, st) { st.map = []; for (var i = 0; i < BD_H; i++) st.map.push(bdRow()); st.lines = 0; st.nk = undefined; st.slide = 0; bdNew(st, st.at + 500); },
  frame: function (ui, st, now) {
    var h = gLook(ui.pid), cx = BD_X + 3.5 * BD_C, cy = BD_Y - 7 * BD_C, i, r, a, want, y, n = 0, mono, col;
    if (st.view === "play") {
      if (gIn(h, cx, cy, 0.6, BD_H * BD_C) && now >= st.slide) {
        want = Math.max(0, Math.min(BD_W - bdWide(st.S), Math.round((h[0] - BD_X) / BD_C - (bdWide(st.S) - 1) / 2)));
        if (want !== st.x) { a = want > st.x ? 1 : -1; if (bdFits(st, st.S, st.x + a, st.y)) { st.x += a; st.slide = now + 60; } }
      }
      if (now >= st.next) { if (bdFits(st, st.S, st.x, st.y + 1)) { st.y++; st.next = now + bdSpeed(st); } else bdLand(ui, st, now); }
    }
    gHead(ui, gName(ui.pid, PGAME.drop), ui.t("Score ", "スコア ") + st.score);
    gq(ui, "bg", cx, cy, BD_W * BD_C + 0.012, BD_H * BD_C + 0.012, "#16121f", -0.004);
    for (r = 0; r < BD_H; r++) for (i = 0; i < BD_W; i++) if (st.map[r][i] >= 0 && (!i || st.map[r][i - 1] !== st.map[r][i])) n++;
    mono = n > 40;                                           // too many small pieces for one screen: rows in one color
    for (r = 0; r < BD_H; r++) for (i = 0; i < BD_W; i = a) {
      col = st.map[r][i]; a = i + 1;
      if (col < 0) continue;
      while (a < BD_W && st.map[r][a] >= 0 && (mono || st.map[r][a] === col)) a++;
      gq(ui, "m" + r + "_" + i, BD_X + (i + a - 1) / 2 * BD_C, BD_Y - r * BD_C, (a - i) * BD_C - 0.005, BD_C - 0.005, mono ? "#8a8fd0" : BD_COLORS[col], 0.002);
    }
    if (st.view === "play") {
      y = st.y; while (bdFits(st, st.S, st.x, y + 1)) y++;
      if (n < 34 && y > st.y + 1) bdCells(ui, "g", st.S, st.x, y, "#3b3550", 0, 0.012, BD_C, BD_X, BD_Y);
      bdCells(ui, "p", st.S, st.x, st.y, BD_COLORS[st.k], 0.006, 0.004, BD_C, BD_X, BD_Y);
    }
    gt(ui, "nx", 0.218, 0.42, 0.04, ui.t("Next", "次"), "#c3c8d2");
    bdCells(ui, "x", BD_SHAPES[st.nk], -(bdWide(BD_SHAPES[st.nk]) - 1) / 2, 0, BD_COLORS[st.nk], 0, 0.003, 0.034, 0.218, 0.36);
    gt(ui, "ln", 0.218, 0.22, 0.036, ui.t("Lines", "ライン"), "#c3c8d2"); gt(ui, "lv", 0.218, 0.17, 0.05, st.lines, "#ffffff");
    if (st.fx && now < st.fx.until) gt(ui, "fx", 0.218, 0.06, gFit(st.fx.text, 0.15, 0.06), st.fx.text, "#ffd860");
    gb(ui, "drop", 0, -0.42, 0.59, 0.09, "#2456b8", ui.t("DROP", "落とす"), "drop", 0.06); gz(ui, cx, cy, 0.62, 0.82, "z:turn");
  },
  click: function (ui, st, btn, now) {
    if (btn === "drop") { while (bdFits(st, st.S, st.x, st.y + 1)) st.y++; bdLand(ui, st, now); return; }
    if (btn !== "z:turn") return;
    var S = bdTurn(st.S), K = [0, -1, 1, -2, 2];
    for (var i = 0; i < K.length; i++) if (bdFits(st, S, st.x + K[i], st.y)) { st.S = S; st.x += K[i]; gSound(ui, "uiClick", 0.25, 1.3); return; }
  }
});

// ---- BREAKOUT ------------------------------------------------------------------------------------------------------
var BO_Y = 0.02, BO_H = 0.88, BO_W = 0.59, BO_P = -0.375, BO_ROW = ["#ee4a4a", "#f08a2e", "#f0c93a", "#4fce5e", "#3c9cf0"];
function boWall(st) {
  var P = [0x3f, 0x2d, 0x33, 0x1e, 0x2a, 0x3f], r, c, k = (st.level - 1) % 4;
  st.B = [];
  for (r = 0; r < 5; r++) for (c = 0; c < 6; c++) if (k === 0 || P[(r * k + k) % 6] >> c & 1) st.B.push({ x: -0.235 + c * 0.094, y: 0.36 - r * 0.052, c: BO_ROW[r], hp: st.level > 2 && r === 0 ? 2 : 1, n: r * 6 + c });
}
function boBall(st, x) { return { x: x, y: BO_P + 0.03, vx: 0, vy: 0, on: true }; }
function boServe(st, now) { var b = st.balls[0], v = Math.min(0.95, 0.52 + st.level * 0.05); if (!b || !b.on) return; b.on = false; b.vx = v * (Math.random() < 0.5 ? -0.4 : 0.4); b.vy = v * 0.92; }
pgame({ id: "breakout", en: "Breakout", jp: "ブロックくずし", color: "#a0341e", medals: [30, 80, 160], coins: function (s) { return s / 2; },
  art: [[-0.2, 0.3, 0.38, 0.14, "#f0c93a"], [0.23, 0.3, 0.38, 0.14, "#4fce5e"], [0.05, -0.02, 0.15, 0.15, "#ffffff"], [0, -0.33, 0.5, 0.11, "#8fc4ff"]],
  how: [["The paddle follows your eyes", "見た所にバーが動きます"], ["Yellow falls: catch it for a bonus", "落ちてくる黄色を取るとパワーアップ"]],
  start: function (ui, st) { st.level = 1; st.lives = 3; st.px = 0; st.wide = 0; st.balls = [boBall(st, 0)]; st.serve = st.at + 2000; st.drops = []; boWall(st); },
  frame: function (ui, st, now, dt) {
    var h = gLook(ui.pid), w = now < st.wide ? 0.22 : 0.14, i, j, k, b, q, n, hx, v, a;
    if (st.view === "play") {
      if (h) { hx = Math.max(-BO_W / 2 + w / 2, Math.min(BO_W / 2 - w / 2, h[0])); st.px += Math.max(-2.4 * dt, Math.min(2.4 * dt, hx - st.px)); }
      if (now >= st.serve) boServe(st);
      for (i = st.balls.length - 1; i >= 0; i--) {
        b = st.balls[i];
        if (b.on) { b.x = st.px; continue; }
        n = Math.max(1, Math.ceil(Math.max(Math.abs(b.vx), Math.abs(b.vy)) * dt / 0.012));
        for (j = 0; j < n; j++) {
          b.x += b.vx * dt / n; b.y += b.vy * dt / n;
          if (b.x < -BO_W / 2 + 0.015 && b.vx < 0 || b.x > BO_W / 2 - 0.015 && b.vx > 0) b.vx = -b.vx;
          if (b.y > BO_Y + BO_H / 2 - 0.015 && b.vy > 0) b.vy = -b.vy;
          if (b.vy < 0 && Math.abs(b.y - BO_P) < 0.022 && Math.abs(b.x - st.px) < w / 2 + 0.014) {
            v = Math.sqrt(b.vx * b.vx + b.vy * b.vy); a = Math.max(-1, Math.min(1, (b.x - st.px) / (w / 2))) * 1.05; b.vx = v * Math.sin(a); b.vy = v * Math.cos(a); gSound(ui, "wood1", 0.3, 1.2);
          }
          for (k = 0; k < st.B.length; k++) {
            q = st.B[k];
            if (Math.abs(b.x - q.x) > 0.057 || Math.abs(b.y - q.y) > 0.036) continue;
            if ((Math.abs(b.x - q.x) - 0.045) > (Math.abs(b.y - q.y) - 0.024)) b.vx = (b.x > q.x ? 1 : -1) * Math.abs(b.vx) || 0.1; else b.vy = (b.y > q.y ? 1 : -1) * Math.abs(b.vy);
            if (--q.hp <= 0) { st.B.splice(k, 1); st.score++; if (Math.random() < 0.13 && st.drops.length < 3) st.drops.push({ x: q.x, y: q.y, id: now + k }); gSound(ui, "pop", 0.35, 0.9 + (q.n % 6) * 0.08); }
            break;
          }
        }
        if (b.y < BO_Y - BO_H / 2) st.balls.splice(i, 1);
      }
      for (i = st.drops.length - 1; i >= 0; i--) {
        q = st.drops[i]; q.y -= 0.28 * dt;
        if (Math.abs(q.y - BO_P) < 0.03 && Math.abs(q.x - st.px) < w / 2 + 0.02) {
          st.drops.splice(i, 1); gSound(ui, "coinsDrop", 0.4);
          if (Math.random() < 0.5 || st.balls.length > 2) { st.wide = now + 12000; st.fx = { text: ui.t("WIDE!", "バーが長くなった!"), until: now + 1200 }; }
          else { b = st.balls[0]; if (b) for (j = -1; j <= 1; j += 2) st.balls.push({ x: b.x, y: b.y, vx: j * 0.4, vy: 0.5, on: false }); st.fx = { text: ui.t("3 BALLS!", "ボールが増えた!"), until: now + 1200 }; }
        } else if (q.y < BO_Y - BO_H / 2 + 0.02) st.drops.splice(i, 1);
      }
      if (!st.B.length) { st.level++; st.score += 5; st.balls = [boBall(st, st.px)]; st.drops = []; st.serve = now + 2000; boWall(st); st.fx = { text: ui.t("LEVEL ", "レベル ") + st.level, until: now + 1500 }; gSound(ui, "levelup", 0.45); }
      else if (!st.balls.length) { st.lives--; gSound(ui, "bass", 0.4); if (st.lives <= 0) gEnd(ui, st.score, ui.t("No balls left", "ボールがなくなった!")); else { st.balls = [boBall(st, st.px)]; st.serve = now + 1500; } }
    }
    gHead(ui, ui.t("Level ", "レベル ") + st.level, ui.t("Score ", "スコア ") + st.score);
    gq(ui, "bg", 0, BO_Y, BO_W, BO_H, "#11131c", -0.004);
    for (i = 0; i < st.B.length; i++) { q = st.B[i]; gq(ui, "b" + q.n, q.x, q.y, 0.088, 0.045, q.hp > 1 ? "#d5dae2" : q.c, 0.002); }
    for (i = 0; i < st.balls.length; i++) gq(ui, "o" + i, st.balls[i].x, st.balls[i].y, 0.03, 0.03, "#ffffff", 0.005);
    for (i = 0; i < st.drops.length; i++) gq(ui, "d" + st.drops[i].id, st.drops[i].x, st.drops[i].y, 0.05, 0.028, "#ffcf3a", 0.005);
    gq(ui, "pad", st.px, BO_P - 0.012, w, 0.024, now < st.wide ? "#ffcf3a" : "#8fc4ff", 0.004);
    for (i = 0; i < st.lives; i++) gq(ui, "l" + i, -0.27 + i * 0.045, -0.46, 0.03, 0.03, "#ff5a70");
    if (st.fx && now < st.fx.until) gt(ui, "fx", 0, -0.12, 0.055, st.fx.text, "#ffd860"); else if (st.balls[0] && st.balls[0].on) gt(ui, "fx", 0, -0.12, 0.045, ui.t("Click: go", "クリックで発射"), "#ffffff");
    gz(ui, 0, BO_Y, 0.66, 0.95, "z:go");
  },
  click: function (ui, st, btn, now) { if (btn === "z:go") boServe(st, now); }
});

// ---- SPACE SHOOTER ----------------------------------------------------------------------------------------------------
var SH_KIND = [{ w: 0.055, hp: 1, v: 0.15, c: "#ee4a7a", p: 1 }, { w: 0.045, hp: 1, v: 0.27, c: "#f0c93a", p: 2 }, { w: 0.085, hp: 4, v: 0.1, c: "#a35ae0", p: 4 }];
pgame({ id: "space", en: "Space Shooter", jp: "スペースシューター", color: "#1a2a6c", medals: [40, 120, 250], coins: function (s) { return s / 3; },
  art: [[0, -0.25, 0.4, 0.16, "#8fc4ff"], [0, -0.12, 0.14, 0.3, "#ffffff"], [-0.22, 0.28, 0.2, 0.2, "#ee4a7a"], [0.24, 0.22, 0.2, 0.2, "#f0c93a"]],
  how: [["The ship flies to where you look", "見た所に船が動き、弾は自動です"], ["A boss comes every 40 points", "40点ごとにボスが来ます"]],
  start: function (ui, st) { st.px = 0; st.lives = 3; st.shots = []; st.foes = []; st.bombs = []; st.n = 0; st.fire = 0; st.spawn = st.at + 1200; st.boss = 40; st.power = 0; st.safe = 0; st.item = null; },
  frame: function (ui, st, now, dt) {
    var h = gLook(ui.pid), i, j, q, s, hard = Math.min(1, st.score / 200), hurt = false, boss = null, K;
    if (st.view === "play") {
      if (h) st.px += Math.max(-1.9 * dt, Math.min(1.9 * dt, Math.max(-0.26, Math.min(0.26, h[0])) - st.px));
      if (now >= st.fire) { st.fire = now + 330; if (st.shots.length < 9) { if (now < st.power) st.shots.push({ x: st.px - 0.028, y: -0.31, n: st.n++ }, { x: st.px + 0.028, y: -0.31, n: st.n++ }); else st.shots.push({ x: st.px, y: -0.31, n: st.n++ }); } }
      for (i = 0; i < st.foes.length; i++) if (st.foes[i].boss) boss = st.foes[i];
      if (!boss && st.score >= st.boss) { st.foes.push({ boss: true, x: 0, y: 0.36, w: 0.17, hp: 14 + st.boss / 8, max: 14 + st.boss / 8, v: 0, c: "#ff5a30", p: 15, n: st.n++, t: now }); st.boss += 40 + st.boss / 4; st.fx = { text: ui.t("BOSS!", "ボス登場!"), until: now + 1500 }; gSound(ui, "trumpetFlare", 0.4); }
      else if (now >= st.spawn && !boss && st.foes.length < 9) { K = SH_KIND[Math.random() < 0.12 + hard * 0.1 ? 2 : Math.random() < 0.25 ? 1 : 0]; st.foes.push({ x: -0.23 + Math.random() * 0.46, y: 0.43, w: K.w, hp: K.hp, v: K.v * (1 + hard), c: K.c, p: K.p, n: st.n++ }); st.spawn = now + 950 - hard * 550; }
      for (i = st.shots.length - 1; i >= 0; i--) {
        s = st.shots[i]; s.y += 0.95 * dt;
        for (j = 0; j < st.foes.length; j++) {
          q = st.foes[j];
          if (Math.abs(s.x - q.x) > q.w / 2 + 0.012 || Math.abs(s.y - q.y) > q.w / 2 + 0.03) continue;
          s.y = 9; q.hp--; q.hit = now + 80;
          if (q.hp <= 0) { st.score += q.p; st.foes.splice(j, 1); gSound(ui, q.boss ? "levelup" : "pop", 0.35, 0.8); if (!st.item && (q.boss || Math.random() < 0.07)) st.item = { x: q.x, y: q.y, heart: q.boss && st.lives < 3 }; }
          break;
        }
        if (s.y > 0.44) st.shots.splice(i, 1);
      }
      for (i = st.foes.length - 1; i >= 0; i--) {
        q = st.foes[i];
        if (q.boss) { q.x = 0.19 * Math.sin((now - q.t) / 900); if (now - (q.shot || q.t) > 1100 - hard * 400 && st.bombs.length < 4) { q.shot = now; st.bombs.push({ x: q.x, y: q.y - 0.1, vx: (st.px - q.x) * 0.45, n: st.n++ }); } continue; }
        q.y -= q.v * dt;
        if (Math.abs(q.y + 0.36) < q.w / 2 + 0.03 && Math.abs(q.x - st.px) < q.w / 2 + 0.04) { hurt = true; st.foes.splice(i, 1); }
        else if (q.y < -0.42) st.foes.splice(i, 1);
      }
      for (i = st.bombs.length - 1; i >= 0; i--) { s = st.bombs[i]; s.y -= 0.42 * dt; s.x += s.vx * dt; if (Math.abs(s.y + 0.36) < 0.035 && Math.abs(s.x - st.px) < 0.05) { hurt = true; st.bombs.splice(i, 1); } else if (s.y < -0.42 || Math.abs(s.x) > 0.29) st.bombs.splice(i, 1); }
      if (st.item) { s = st.item; s.y -= 0.22 * dt; if (Math.abs(s.y + 0.36) < 0.05 && Math.abs(s.x - st.px) < 0.07) { if (s.heart) st.lives++; else st.power = now + 12000; st.item = null; st.fx = { text: s.heart ? ui.t("+1 LIFE", "ライフ +1") : ui.t("DOUBLE SHOT!", "弾が2つに!"), until: now + 1200 }; gSound(ui, "coinsDrop", 0.4); } else if (s.y < -0.42) st.item = null; }
      if (hurt && now > st.safe) { st.lives--; st.safe = now + 1500; gSound(ui, "bass", 0.5); if (st.lives <= 0) gEnd(ui, st.score, ui.t("Ship lost", "やられた!")); }
    }
    gHead(ui, gName(ui.pid, PGAME.space), ui.t("Score ", "スコア ") + st.score);
    gq(ui, "bg", 0, 0.02, 0.59, 0.88, "#070a18", -0.004);
    if (now > st.safe || Math.floor(now / 150) % 2) { gq(ui, "s1", st.px, -0.37, 0.1, 0.028, "#8fc4ff", 0.004); gq(ui, "s2", st.px, -0.35, 0.034, 0.07, now < st.power ? "#ffcf3a" : "#ffffff", 0.006); }
    for (i = 0; i < st.shots.length; i++) gq(ui, "f" + st.shots[i].n, st.shots[i].x, st.shots[i].y, 0.012, 0.04, "#9dffb0", 0.002);
    for (i = 0; i < st.foes.length; i++) { q = st.foes[i]; gq(ui, "e" + q.n, q.x, q.y, q.w, q.boss ? 0.1 : q.w, now < (q.hit || 0) ? "#ffffff" : q.c, 0.003); if (q.w > 0.05) { gq(ui, "y" + q.n, q.x - q.w * 0.22, q.y, q.w * 0.16, q.w * 0.16, "#10131c", 0.008); gq(ui, "z" + q.n, q.x + q.w * 0.22, q.y, q.w * 0.16, q.w * 0.16, "#10131c", 0.008); } if (q.boss) gq(ui, "hp", 0, 0.445, Math.max(0.01, Math.round(q.hp / q.max * 28) / 50), 0.012, "#ff5a30", 0.004); }
    for (i = 0; i < st.bombs.length; i++) gq(ui, "k" + st.bombs[i].n, st.bombs[i].x, st.bombs[i].y, 0.026, 0.026, "#ffb35a", 0.004);
    if (st.item) gq(ui, "it", st.item.x, st.item.y, 0.05, 0.04, st.item.heart ? "#ff5a70" : "#ffcf3a", 0.005);
    for (i = 0; i < st.lives; i++) gq(ui, "l" + i, -0.27 + i * 0.045, -0.46, 0.03, 0.03, "#ff5a70");
    if (st.fx && now < st.fx.until) gt(ui, "fx", 0, 0.05, 0.06, st.fx.text, "#ffd860");
  }
});

// ---- BIRD: click = up ---------------------------------------------------------------------------------------------------
var BR_X = -0.15, BR_T = 0.45, BR_B = -0.43;
pgame({ id: "bird", en: "Flying Bird", jp: "とべとべバード", color: "#2a86b8", medals: [5, 15, 35], coins: function (s) { return s * 3; },
  art: [[-0.12, 0.02, 0.34, 0.28, "#ffcf3a"], [0.1, 0, 0.14, 0.1, "#f08a2e"], [0.32, 0.32, 0.18, 0.3, "#4fce5e"], [0.32, -0.28, 0.18, 0.38, "#4fce5e"]],
  how: [["Click anywhere to fly up", "どこでもクリックで上に飛びます"], ["Fly through the gaps", "柱のすき間を通ろう"]],
  start: function (ui, st) { st.y = 0.05; st.v = 0; st.go = false; st.P = []; st.n = 0; },
  frame: function (ui, st, now, dt) {
    var i, q, sp = Math.min(0.4, 0.23 + st.score * 0.004), gap, a, b, x0, x1, hit = false;
    if (st.view === "play" && st.go) {
      st.v = Math.max(-0.85, st.v - 1.35 * dt); st.y += st.v * dt;
      if (st.y > BR_T - 0.03) { st.y = BR_T - 0.03; st.v = 0; }
      if (!st.P.length || st.P[st.P.length - 1].x < -0.01) {
        gap = Math.max(0.21, 0.29 - st.score * 0.003); a = BR_B + 0.09 + gap / 2; b = BR_T - 0.09 - gap / 2; q = st.P.length ? st.P[st.P.length - 1].c : 0.05;
        a = Math.max(a, q - 0.2); b = Math.min(b, q + 0.2);      // never further away than a bird can fly
        st.P.push({ x: 0.33, g: gap, c: a + Math.random() * (b - a), n: st.n++ });
      }
      for (i = st.P.length - 1; i >= 0; i--) {
        q = st.P[i]; q.x -= sp * dt;
        if (!q.done && q.x < BR_X - 0.06) { q.done = true; st.score++; gSound(ui, "harp_pling", 0.3, 1 + (st.score % 5) * 0.1); }
        if (Math.abs(q.x - BR_X) < 0.062 && Math.abs(st.y - q.c) > q.g / 2 - 0.022) hit = true;
        if (q.x < -0.34) st.P.splice(i, 1);
      }
      if (hit || st.y < BR_B + 0.025) { gSound(ui, "bass", 0.4); gEnd(ui, st.score, ui.t("Bump!", "ぶつかった!")); }
    }
    gHead(ui, gName(ui.pid, PGAME.bird), ui.t("Score ", "スコア ") + st.score);
    gq(ui, "bg", 0, (BR_T + BR_B) / 2, 0.59, BR_T - BR_B, "#3f9fd0", -0.004); gq(ui, "gr", 0, BR_B + 0.012, 0.59, 0.024, "#7a5a2c", 0.004);
    for (i = 0; i < st.P.length; i++) {
      q = st.P[i]; x0 = Math.max(-0.293, q.x - 0.045); x1 = Math.min(0.293, q.x + 0.045); a = q.c + q.g / 2; b = q.c - q.g / 2;
      if (x1 - x0 < 0.012) continue;
      gq(ui, "u" + q.n, (x0 + x1) / 2, (BR_T + a) / 2, x1 - x0 > 0.0899 ? 0.09 : x1 - x0, BR_T - a, "#38a84c", 0.001); gq(ui, "d" + q.n, (x0 + x1) / 2, (b + BR_B) / 2, x1 - x0 > 0.0899 ? 0.09 : x1 - x0, b - BR_B, "#38a84c", 0.001);
    }
    gq(ui, "bird", BR_X, st.y, 0.058, 0.05, "#ffcf3a", 0.006); gq(ui, "beak", BR_X + 0.034, st.y - 0.004, 0.022, 0.016, "#f08a2e", 0.007); gq(ui, "eye", BR_X + 0.012, st.y + 0.01, 0.012, 0.012, "#10131c", 0.013); gq(ui, "wing", BR_X - 0.014, st.y + (st.v > 0 ? -0.012 : 0.008), 0.028, 0.016, "#ffffff", 0.012);
    if (!st.go) gt(ui, "fx", 0, 0.2, 0.05, ui.t("Click to start", "クリックでスタート"), "#ffffff");
    gz(ui, 0, 0.02, 0.676, 1, "z:up");
  },
  click: function (ui, st, btn) { if (btn !== "z:up") return; st.go = true; st.v = 0.5; gSound(ui, "cloth1", 0.3, 1.4); }
});

// ---- TAP RUSH: 3 x 3, 30 seconds, combos, gold and red squares ----------------------------------------------------------------
pgame({ id: "tap", en: "Tap Rush", jp: "タップラッシュ", color: "#a82848", medals: [20, 45, 80], coins: function (s) { return s; },
  art: [[-0.25, 0.25, 0.34, 0.34, "#5a1626"], [0.25, 0.25, 0.34, 0.34, "#ffe040"], [-0.25, -0.25, 0.34, 0.34, "#5a1626"], [0.25, -0.25, 0.34, 0.34, "#5a1626"]],
  how: [["Hit yellow (+1) and gold (+3), not red", "黄色は+1、金は+3、赤はさわらない"], ["5 in a row: one point more each", "5回続けるごとに1点ずつ増えます"]],
  start: function (ui, st) { st.end = st.at + 31000; st.lit = -1; st.kind = 0; st.combo = 0; st.move = st.at + 1000; },
  put: function (st, now) { var n = gRnd(8), r = Math.random(); st.lit = n >= st.lit && st.lit >= 0 ? n + 1 : n; st.kind = r < 0.14 ? 2 : r < 0.3 ? 1 : 0; st.move = now + (st.kind === 2 ? 700 : Math.max(620, 1150 - (now - st.at) / 60)); },
  frame: function (ui, st, now) {
    var i, on, left = Math.max(0, Math.min(30, Math.ceil((st.end - now) / 1000))), W = [ui.t("HIT", "押す"), "+3", ui.t("NO", "ダメ")];
    if (st.view === "play") { if (now >= st.end) gEnd(ui, st.score, ui.t("Time up!", "終了!")); else if (now >= st.move) { if (st.lit >= 0 && st.kind < 2) st.combo = 0; this.put(st, now); } }
    gHead(ui, ui.t("Time ", "残り ") + left + ui.t(" s", "秒"), ui.t("Score ", "スコア ") + st.score);
    gq(ui, "bar", 0, 0.455, Math.max(0.01, Math.round(left / 30 * 58) / 100), 0.014, left < 6 ? "#ff5a50" : "#7be495");
    for (i = 0; i < 9; i++) {
      on = i === st.lit && st.view === "play";
      gq(ui, "c" + i, -0.197 + (i % 3) * 0.197, 0.34 - Math.floor(i / 3) * 0.2, 0.187, 0.19, on ? ["#f0c020", "#ff9a10", "#d02a30"][st.kind] : "#262a34", 0, "c:" + i, "[" + (i + 1) + "]");
      gt(ui, "c" + i, -0.197 + (i % 3) * 0.197, 0.34 - Math.floor(i / 3) * 0.2, on ? 0.07 : 0.045, on ? W[st.kind] : i + 1, on ? "#ffffff" : "#8a93a5");
    }
    gt(ui, "cb", 0, -0.24, 0.055, st.combo > 1 ? ui.t("Combo ", "コンボ ") + st.combo + "   +" + (1 + Math.floor(st.combo / 5)) : ui.t("Hit the lit square", "光ったマスを押そう"), st.combo > 4 ? "#ffd860" : "#c3c8d2");
  },
  click: function (ui, st, btn, now) {
    if (btn.indexOf("c:") !== 0 || st.lit < 0) return;
    if (Number(btn.slice(2)) !== st.lit) { st.combo = 0; return; }
    if (st.kind === 2) { st.score = Math.max(0, st.score - 5); st.combo = 0; gSound(ui, "bass", 0.45); }
    else { st.combo++; st.score += (st.kind ? 3 : 1) + Math.floor(st.combo / 5); gSound(ui, st.kind ? "coinsDrop" : "pop", 0.4, Math.min(1.8, 1 + st.combo * 0.04)); }
    this.put(st, now);
  }
});
