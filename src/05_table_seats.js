// ============================================================================
// 05_table_seats.js  -  Seats, recruiting and the "RECRUITING" sign for the card tables
//                       (Blackjack / High & Low / Video Poker)
// ----------------------------------------------------------------------------
// Up to 4 players sit at a table: click a seat pad on the felt (free = green,
// taken = gold, yours = blue). Click the RECRUIT button and a big sign
// "募集中" (recruiting) with 4 seat lamps appears above the table and everyone
// is told in chat. Recruiting closes when the table is full, the round starts,
// or after RECRUIT_MS. Seats are kept between rounds until the player walks
// away (FAR_DIST) or is idle (STAY_MS). A table with seats never sleeps.
// A game sets m.seatCfg and calls tblInit(m); it provides
//   m.seatBusy(s)      true while seat s is inside a running round
//   m.seatCleanup(s)   erase the meshes of seat s when it is released
//   m.seatSummary(s)   short HUD text for seat s
// ============================================================================
var SEAT_CONFIG = {
  STAY_MS: 90000,          // a seat without action is released after this (no round running)
  FAR_DIST: 10,            // blocks from the table: the seat is released
  RECRUIT_MS: 120000,      // recruiting closes by itself
  TURN_MS: 30000,          // turn / decision time with more than one player (solo: IDLE_TIMEOUT_MS)
  SIGN_PIXEL: 0.075        // size of one pixel of the sign text (blocks)
};

STR.en.tblSat = "[ TABLE ] You took seat {0}.";
STR.jp.tblSat = "[ テーブル ] 席{0}に座りました。";
STR.en.tblLeft = "[ TABLE ] You left your seat.";
STR.jp.tblLeft = "[ テーブル ] 席を立ちました。";
STR.en.tblFull = "[ TABLE ] The table is full.";
STR.jp.tblFull = "[ テーブル ] 満席です。";
STR.en.tblInRound = "[ TABLE ] A round is running. Please wait until it ends.";
STR.jp.tblInRound = "[ テーブル ] ラウンド中です。終わるまでお待ちください。";
STR.en.tblNoRoom = "[ TABLE ] No mesh room for another seat right now.";
STR.jp.tblNoRoom = "[ テーブル ] メッシュの空きがなく、今は座れません。";
STR.en.tblHostOnly = "[ TABLE ] Only the host ({0}, the first seat) can start the round.";
STR.jp.tblHostOnly = "[ テーブル ] 開始できるのはホスト ({0} さん・最初に座った人) だけです。";
STR.en.tblNotTurn = "[ TABLE ] It is not your turn ({0} is playing).";
STR.jp.tblNotTurn = "[ テーブル ] あなたの番ではありません ({0} さんの番)。";
STR.en.tblYourTurn = "[ TABLE ] Your turn!";
STR.jp.tblYourTurn = "[ テーブル ] あなたの番です!";
STR.en.tblNotSeated = "[ TABLE ] Sit down first: click a free seat pad.";
STR.jp.tblNotSeated = "[ テーブル ] 先に着席してください (光る席のパッドをクリック)。";
STR.en.tblMidRound = "[ TABLE ] You cannot leave your seat during your round.";
STR.jp.tblMidRound = "[ テーブル ] ラウンド中は席を立てません。";
STR.en.tblRecruitMsg = "[ CASINO ] {0} is recruiting players for {1} ({2}/{3}). Go to the table and click a free seat!";
STR.jp.tblRecruitMsg = "[ カジノ ] {0} さんが {1} の参加者を募集中 ({2}/{3})。台に行って空席をクリック!";
STR.en.tblRecruitEnd = "[ CASINO ] {0}: recruiting closed ({1} players).";
STR.jp.tblRecruitEnd = "[ カジノ ] {0}: 募集を締め切りました ({1} 人)。";
STR.en.tblJoin = "[ TABLE ] {0} joined ({1}/{2}).";
STR.jp.tblJoin = "[ テーブル ] {0} さんが参加しました ({1}/{2})。";
STR.en.tblLeave = "[ TABLE ] {0} left ({1}/{2}).";
STR.jp.tblLeave = "[ テーブル ] {0} さんが退席しました ({1}/{2})。";
STR.en.tblSeats = "Seats";
STR.jp.tblSeats = "席";
STR.en.tblRecruiting = "RECRUITING";
STR.jp.tblRecruiting = "募集中";

// 16 x 16 pixel bitmaps of the sign text (募集中)
var SIGN_KANJI = [
  ["0000000000000000", "0000010000100000", "0111111111111110", "0000010000100000", "0001111111111000", "0001111111111000", "0001000000001000", "0001111111111000", "0000011000000000", "0111111111111110", "0000100100011000", "0011111111111110", "0000001100010000", "0000011000010000", "0001110011110000", "0000000000000000"],
  ["0000100010000000", "0001100010000000", "0001111111111100", "0011000110000000", "0011111111111000", "0101000110000000", "0001111111111000", "0001000110000000", "0001111111111100", "0000000110000000", "0111111111111110", "0000001111000000", "0000110110110000", "0011100110001110", "0110000110000000", "0000000000000000"],
  ["0000000000000000", "0000000110000000", "0000000110000000", "0000000110000000", "0011111111111100", "0010000110000100", "0010000110000100", "0010000110000100", "0010000110000100", "0011111111111100", "0010000110000100", "0000000110000000", "0000000110000000", "0000000110000000", "0000000110000000", "0000000000000000"]
];

// Bitmap rows ("0"/"1") -> few rectangles: horizontal runs, merged downward when identical
function bitmapRects(rows) {
  var out = [], open = {}, H = rows.length, y, x, k;
  for (y = 0; y <= H; y++) {
    var runs = {}, r = y < H ? rows[y] : "";
    x = 0;
    while (x < r.length) {
      if (r.charAt(x) === "1") { var x0 = x; while (x < r.length && r.charAt(x) === "1") x++; runs[x0 + "-" + (x - 1)] = [x0, x - 1]; }
      else x++;
    }
    for (k in open) if (!runs[k]) { out.push(open[k]); delete open[k]; }
    for (k in runs) { if (open[k]) open[k].y1 = y; else open[k] = { x0: runs[k][0], x1: runs[k][1], y0: y, y1: y }; }
  }
  return out;
}

// ---- Seats --------------------------------------------------------------------
function tblSeatOf(m, pid) {
  for (var i = 0; i < m.seats.length; i++) if (m.seats[i].pid === pid) return m.seats[i];
  return null;
}
function tblSeatAt(m, slot) {
  for (var i = 0; i < m.seats.length; i++) if (m.seats[i].slot === slot) return m.seats[i];
  return null;
}
function tblInit(m) {
  m.seats = [];
  m.recruit = null;
  m.padIds = [];
  m.recruitBtn = null;
  m.signIds = [];
  m.lampIds = [];
  m.pbet = m.pbet || {};
  m.seatCheckAt = 0;
}
// Free mesh room: put far idle tables to sleep when the room is short
function tblRoom(m, need) {
  if (MESH_COUNT + need <= CONFIG.MESH_HARD_LIMIT) return true;
  shedDecor();
  if (MESH_COUNT + need <= CONFIG.MESH_HARD_LIMIT) return true;
  if (!CONFIG.CULL) return false;
  var list = [];
  for (var id in ACTIVE_MACHINES) {
    var o = ACTIVE_MACHINES[id];
    if (o === m || o.sleeping || !machineIdle(o)) continue;
    var dx = o.origin[0] - m.origin[0], dy = o.origin[1] - m.origin[1], dz = o.origin[2] - m.origin[2];
    list.push({ m: o, d: dx * dx + dy * dy + dz * dz });
  }
  list.sort(function (a, b) { return b.d - a.d; });
  for (var i = 0; i < list.length && MESH_COUNT + need > CONFIG.MESH_HARD_LIMIT; i++) sleepMachine(list[i].m);
  return MESH_COUNT + need <= CONFIG.MESH_HARD_LIMIT;
}

function tblSit(m, pid, quiet) {
  var cfg = m.seatCfg, mine = tblSeatOf(m, pid);
  if (mine) return mine;
  if (m.roundActive && !cfg.joinInRound) { msgT(pid, C_LOSE, "tblInRound"); return null; }
  if (m.seats.length >= cfg.max) { msgT(pid, C_LOSE, "tblFull"); return null; }
  var slot = -1, i;
  for (i = 0; i < cfg.order.length && slot < 0; i++) if (!tblSeatAt(m, cfg.order[i])) slot = cfg.order[i];
  if (slot < 0) { msgT(pid, C_LOSE, "tblFull"); return null; }
  if (!tblRoom(m, cfg.need)) { msgT(pid, C_LOSE, "tblNoRoom"); return null; }
  var s = { pid: pid, slot: slot, at: Date.now(), note: "" };
  m.seats.push(s);
  for (i = 0; i < m.seats.length; i++) {
    var o = m.seats[i];
    if (o.pid !== pid && PDATA[o.pid]) msgT(o.pid, C_SYS, "tblJoin", playerName(pid), m.seats.length, cfg.max);
  }
  if (!quiet) msgT(pid, C_WIN, "tblSat", slot + 1);
  sfxAt(m.origin, "chip", 0.5, 1.1);
  tblRefresh(m);
  if (m.recruit && m.seats.length >= cfg.max) tblRecruitStop(m);
  touchMachineHud(m);
  if (PDATA[pid]) { PDATA[pid].activeMachine = m.id; PDATA[pid].hudDirty = true; }
  return s;
}

function tblStand(m, pid, silent) {
  var s = tblSeatOf(m, pid);
  if (!s) return false;
  if (m.seatBusy && m.seatBusy(s)) { if (!silent) msgT(pid, C_LOSE, "tblMidRound"); return false; }
  tblRelease(m, s, silent);
  return true;
}
// Remove a seat (also when the round is over for it / the player is gone)
function tblRelease(m, s, silent) {
  var i = m.seats.indexOf(s);
  if (i < 0) return;
  if (m.seatCleanup) m.seatCleanup(s);
  m.seats.splice(i, 1);
  if (!silent && PDATA[s.pid]) msgT(s.pid, C_INFO, "tblLeft");
  for (i = 0; i < m.seats.length; i++) if (PDATA[m.seats[i].pid]) msgT(m.seats[i].pid, C_SYS, "tblLeave", playerName(s.pid), m.seats.length, m.seatCfg.max);
  if (m.recruit && (m.recruit.host === s.pid || !m.seats.length)) tblRecruitStop(m, true);
  if (m.seatReleased) safeCall(function () { m.seatReleased(s); }, null);
  tblRefresh(m);
  touchMachineHud(m);
  if (!m.seats.length && !m.roundActive) scheduleTableClear(m, 8000);
}

// ---- Seat pads (4 clickable plates on the felt) --------------------------------
function tblRefresh(m) {
  tblPads(m);
  if (m.recruit) tblSignLamps(m);
}
function tblPads(m) {
  var cfg = m.seatCfg;
  m.delList(m.padIds);
  for (var slot = 0; slot < cfg.max; slot++) {
    (function (slot) {
      var s = tblSeatAt(m, slot), p = cfg.pads[slot];
      var color = !s ? "#28c060" : (s.result === "win" ? "#40e070" : s.result === "lose" ? "#d04040" : "#e0b030");
      var prompt = !s ? "SEAT " + (slot + 1) + ": FREE - click to SIT / 席" + (slot + 1) + ": 空席 - クリックで着席"
                      : "SEAT " + (slot + 1) + ": " + playerName(s.pid) + (s.note ? "  " + s.note : "") + "  (yours: click to leave / 本人はクリックで離席)";
      var id = m.button(p[0], cfg.padY, p[1], 0.5, 0.05, 0.2, color, prompt, function (pid) { tblPadPress(m, pid, slot); });
      if (id !== null) m.padIds.push(id);
    })(slot);
  }
  if (!m.recruitBtn) {
    var rb = cfg.recruitBtn;
    m.recruitBtn = m.button(rb[0], cfg.padY, rb[1], rb[2], 0.06, 0.18, "#ff7a1a", "RECRUIT players / 参加者を募集 (募集中の看板を出す)", function (pid) { tblRecruit(m, pid); });
  }
}
function tblPadPress(m, pid, slot) {
  var s = tblSeatAt(m, slot), mine = tblSeatOf(m, pid);
  if (s && s.pid === pid) { tblStand(m, pid); return; }
  if (s) { msgT(pid, C_INFO, "tblNotTurn", playerName(s.pid)); return; }
  if (mine) {                                    // move to this free seat (between rounds)
    if (m.seatBusy && m.seatBusy(mine)) { msgT(pid, C_LOSE, "tblMidRound"); return; }
    mine.slot = slot; mine.at = Date.now(); tblRefresh(m); return;
  }
  tblSit(m, pid);
  var ns = tblSeatOf(m, pid);
  if (ns && ns.slot !== slot && !tblSeatAt(m, slot)) { ns.slot = slot; tblRefresh(m); }    // sit where you clicked
}

// ---- Recruiting sign -----------------------------------------------------------------
function tblRecruit(m, pid) {
  var cfg = m.seatCfg;
  if (m.recruit) {
    if (tblSeatOf(m, pid) || m.recruit.host === pid) { tblRecruitStop(m); return; }
    msgT(pid, C_INFO, "tblNotSeated");
    return;
  }
  if (m.roundActive && !cfg.joinInRound) { msgT(pid, C_LOSE, "tblInRound"); return; }
  var s = tblSit(m, pid, true);
  if (!s) return;
  if (m.seats.length >= cfg.max) { msgT(pid, C_LOSE, "tblFull"); return; }
  if (!tblRoom(m, 70)) { msgT(pid, C_LOSE, "tblNoRoom"); return; }
  m.recruit = { host: pid, until: Date.now() + SEAT_CONFIG.RECRUIT_MS };
  tblSignBuild(m);
  tblRefresh(m);
  var game = MACHINE_TYPES[m.type].name;
  for (var k in PDATA) msgT(k, C_WIN, "tblRecruitMsg", playerName(pid), game, m.seats.length, cfg.max);
  sfxAt(m.origin, "win", 0.8, 1.2);
  sfxAt(m.origin, "win", 0.8, 1.5, 160);
}
function tblRecruitStop(m, quiet) {
  if (!m.recruit) return;
  m.recruit = null;
  m.delList(m.signIds); m.delList(m.lampIds);
  if (!quiet) for (var i = 0; i < m.seats.length; i++) if (PDATA[m.seats[i].pid]) msgT(m.seats[i].pid, C_SYS, "tblRecruitEnd", m.id, m.seats.length);
}
// Sign: dark red board, gold frame, 募集中 in big glowing pixels, 4 seat lamps
function tblSignBuild(m) {
  var cfg = m.seatCfg, P = SEAT_CONFIG.SIGN_PIXEL, cx = 0, cy = cfg.signY, z = cfg.signZ;
  var textW = 3 * 16 * P + 2 * 0.12, W = textW + 0.5, H = 16 * P + 0.95;
  var add = function (x, y, zz, w, h, d, color, em) { var id = m.box(x, y, zz, w, h, d, color, em ? { emissive: em } : undefined); if (id !== null) m.signIds.push(id); return id; };
  add(cx, cy, z - 0.07, W, H, 0.08, "#4a0c10", "#3a080c");                                   // board
  add(cx, cy + H / 2, z - 0.02, W + 0.12, 0.08, 0.1, "#ffd040", "#d0a020");                  // gold frame
  add(cx, cy - H / 2, z - 0.02, W + 0.12, 0.08, 0.1, "#ffd040", "#d0a020");
  add(cx - W / 2, cy, z - 0.02, 0.08, H + 0.08, 0.1, "#ffd040", "#d0a020");
  add(cx + W / 2, cy, z - 0.02, 0.08, H + 0.08, 0.1, "#ffd040", "#d0a020");
  var ty = cy + 0.3;                                                                           // text row
  for (var ci = 0; ci < 3; ci++) {
    var x0 = cx - textW / 2 + ci * (16 * P + 0.12), rects = bitmapRects(SIGN_KANJI[ci]);
    for (var r = 0; r < rects.length; r++) {
      var q = rects[r];
      add(x0 + (q.x0 + q.x1 + 1) / 2 * P, ty + 8 * P - (q.y0 + q.y1 + 1) / 2 * P, z, (q.x1 - q.x0 + 1) * P, (q.y1 - q.y0 + 1) * P, 0.06, "#ffe060", "#ffe060");
    }
  }
  tblSignLamps(m);
}
function tblSignLamps(m) {
  var cfg = m.seatCfg, cy = cfg.signY - 0.62;
  m.delList(m.lampIds);
  for (var i = 0; i < cfg.max; i++) {
    var taken = !!m.seats[i] || false, x = (i - (cfg.max - 1) / 2) * 0.42;
    var id = m.box(x, cy, cfg.signZ, 0.26, 0.2, 0.06, taken ? "#ffd040" : "#20a050", { emissive: taken ? "#ffd040" : "#20a050" });
    if (id !== null) m.lampIds.push(id);
  }
}

// ---- Per-tick: recruit timeout, seat expiry --------------------------------------------
function tblTick(m, now) {
  if (m.recruit && now >= m.recruit.until) tblRecruitStop(m);
  if (now - m.seatCheckAt < 1000 || !m.seats.length) return;
  m.seatCheckAt = now;
  var list = m.seats.slice();
  for (var i = 0; i < list.length; i++) {
    var s = list[i];
    if (m.seatBusy && m.seatBusy(s)) continue;
    var p = safeCall(function () { return api.getPosition(s.pid); }, null), far = true;
    if (p) { var dx = p[0] - m.origin[0], dy = p[1] - m.origin[1], dz = p[2] - m.origin[2]; far = Math.sqrt(dx * dx + dy * dy + dz * dz) > SEAT_CONFIG.FAR_DIST; }
    if (far || now - s.at > SEAT_CONFIG.STAY_MS) tblRelease(m, s, !PDATA[s.pid]);
  }
}

// ---- Bets and HUD helpers -----------------------------------------------------------------------
function tblBet(m, pid) {
  var i = m.pbet[pid];
  return CONFIG.BET_STEPS[i === undefined ? CONFIG.DEFAULT_BET_INDEX : i];
}
function tblBetSelect(m) {
  return function (pid, idx) {
    var s = tblSeatOf(m, pid);
    if (s && m.seatBusy && m.seatBusy(s)) { msgT(pid, C_LOSE, "wait"); return; }
    m.pbet[pid] = idx;
    m.betIdx = idx;
    if (s) s.at = Date.now();
    msgT(pid, C_INFO, "betSet", CONFIG.BET_STEPS[idx]);
    touchMachineHud(m);
  };
}
function tblHudLines(m, pid) {
  var L = [], cfg = m.seatCfg;
  L.push(T(pid, "tblSeats") + " " + m.seats.length + "/" + cfg.max + (m.recruit ? "   [ " + T(pid, "tblRecruiting") + " ]" : ""));
  for (var i = 0; i < m.seats.length; i++) {
    var s = m.seats[i];
    L.push((s.pid === pid ? "> " : "  ") + (s.slot + 1) + ": " + playerName(s.pid) + (m.seatSummary ? "  " + m.seatSummary(s) : ""));
  }
  return L;
}
