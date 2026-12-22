// ============================================================================
// 05_table_seats.js  -  Seats, recruiting and the "RECRUITING" sign for the card tables
//                       (Blackjack / High & Low / Video Poker)
// ----------------------------------------------------------------------------
// Up to 4 players sit at a table (7 x 3 blocks). Every player has an own place: a chair,
// a mat, a glowing seat plate on the table edge and (while seated) own action and bet
// buttons. Click a chair or its plate (free = green, taken = gold) to sit: the player is
// moved onto the chair in the "sitting" pose. Walking away from the chair = standing up.
// Click the RECRUIT button and a big sign
// "募集中" (recruiting) with 4 seat lamps appears above the table and everyone
// is told in chat. Recruiting closes when the table is full, the round starts,
// or after RECRUIT_MS. Seats are kept between rounds until the player walks
// away (FAR_DIST) or is idle (STAY_MS). A table with seats never sleeps.
// A game sets m.seatCfg and calls tblInit(m); it provides
//   m.seatBusy(s)      true while seat s is inside a running round
//   m.seatCleanup(s)   erase the meshes of seat s when it is released
//   m.seatSummary(s)   short HUD text for seat s
//   m.seatCfg.actions  [{k: prompt, c: color, host: only for the first seat, f: function (m, pid)}]
// ============================================================================
var SEAT_CONFIG = {
  STAY_MS: 90000,          // a seat without action is released after this (no round running)
  FAR_DIST: 10,            // blocks from the table: the seat is released
  RECRUIT_MS: 120000,      // recruiting closes by itself
  TURN_MS: 30000,          // turn / decision time with more than one player (solo: IDLE_TIMEOUT_MS)
  SIGN_PIXEL: 0.075,       // size of one pixel of the sign text (blocks)
  SIT: true,               // move the player onto the chair in the sitting pose (/casino_sit on | off)
  SIT_LEAVE: 0.75,         // blocks away from the chair = the player stood up
  CHAIR_H: 0.5             // height of the chair seat
};

STR.en.tblSat = "[ TABLE ] You took seat {0}. Walk away (or click your chair) to stand up.";
STR.jp.tblSat = "[ テーブル ] 席{0}に座りました。歩いて離れるか、自分のいすをクリックすると立ちます。";
STR.en.tblStood = "[ TABLE ] Your seat is kept until the round ends. Click your chair to sit down again.";
STR.jp.tblStood = "[ テーブル ] ラウンドが終わるまで席は残ります。自分のいすをクリックすると座りなおせます。";
STR.en.tblTaken = "[ TABLE ] {0} is sitting there.";
STR.jp.tblTaken = "[ テーブル ] そこには {0} さんが座っています。";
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
STR.en.tblNotSeated = "[ TABLE ] Sit down first: click a free chair.";
STR.jp.tblNotSeated = "[ テーブル ] 先に着席してください (空いているいすをクリック)。";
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

// want = the seat that was clicked (undefined: the next free one)
function tblSit(m, pid, quiet, want) {
  var cfg = m.seatCfg, mine = tblSeatOf(m, pid);
  if (mine) return mine;
  if (m.roundActive && !cfg.joinInRound) { msgT(pid, C_LOSE, "tblInRound"); return null; }
  if (m.seats.length >= cfg.max) { msgT(pid, C_LOSE, "tblFull"); return null; }
  var slot = (want !== undefined && !tblSeatAt(m, want)) ? want : -1, i;
  for (i = 0; i < cfg.order.length && slot < 0; i++) if (!tblSeatAt(m, cfg.order[i])) slot = cfg.order[i];
  if (slot < 0) { msgT(pid, C_LOSE, "tblFull"); return null; }
  if (!tblRoom(m, cfg.need)) { msgT(pid, C_LOSE, "tblNoRoom"); return null; }
  var s = { pid: pid, slot: slot, at: Date.now(), note: "", ctl: [], ctlKey: "", betSel: null, sit: false, stood: false };
  m.seats.push(s);
  for (i = 0; i < m.seats.length; i++) {
    var o = m.seats[i];
    if (o.pid !== pid && PDATA[o.pid]) msgT(o.pid, C_SYS, "tblJoin", playerName(pid), m.seats.length, cfg.max);
  }
  if (!quiet) msgT(pid, C_WIN, "tblSat", slot + 1);
  sfxAt(m.origin, "chip", 0.5, 1.1);
  tblRefresh(m);
  tblSitDown(m, s);
  if (m.recruit && m.seats.length >= cfg.max) tblRecruitStop(m);
  touchMachineHud(m);
  if (PDATA[pid]) { PDATA[pid].activeMachine = m.id; PDATA[pid].hudDirty = true; }
  return s;
}

// ---- Really sitting: position on the chair + "sitting" pose -----------------------
var SITTING = {};                 // pid -> machine id of the chair the player sits on
function tblPose(pid, pose) {      // no error log: the player may be leaving the game
  try { if (typeof api.setPlayerPose === "function") api.setPlayerPose(pid, pose); } catch (e) {}
}
function tblChairPos(m, slot) { return frameToWorld(m.frame, TBL_SEAT_X[slot], 0, TBL_CHAIR_Z); }
function tblSitDown(m, s) {
  if (!SEAT_CONFIG.SIT) return false;
  var p = tblChairPos(m, s.slot), bx = Math.floor(p[0]), by = Math.floor(p[1] + 0.01), bz = Math.floor(p[2]);
  for (var h = 0; h < 2; h++) {                      // a wall or other block stands on the chair spot: only take the seat
    var b = safeCall(function () { return api.getBlock(bx, by + h, bz); }, "Air");
    if (b && b !== "Air" && b !== CONFIG.FURN.CARPET) return false;
  }
  try { api.setPosition(s.pid, p[0], p[1] + 0.08, p[2]); } catch (e) { return false; }
  tblPose(s.pid, "sitting");
  SITTING[s.pid] = m.id;
  s.sit = true; s.stood = false; s.sitAt = Date.now();
  return true;
}
function tblStandUp(m, s) {
  s.sit = false;
  if (SITTING[s.pid] !== m.id) return;               // already on a chair of another table
  delete SITTING[s.pid];
  tblPose(s.pid, "standing");
}
function tblAllStand(m) { for (var i = 0; i < m.seats.length; i++) tblStandUp(m, m.seats[i]); }
// Did a seated player walk off the chair?
function tblSitCheck(m, now) {
  if (now - (m.sitCheckAt || 0) < 250) return;
  m.sitCheckAt = now;
  var list = m.seats.slice();
  for (var i = 0; i < list.length; i++) {
    var s = list[i], busy = m.seatBusy && m.seatBusy(s);
    if (s.gone || !PDATA[s.pid]) continue;                 // left the game: the round releases the seat
    if (s.sit && now - s.sitAt > 700) {
      var pid = s.pid, p = safeCall(function () { return api.getPosition(pid); }, null), c = tblChairPos(m, s.slot);
      if (p && Math.abs(p[0] - c[0]) < SEAT_CONFIG.SIT_LEAVE && Math.abs(p[2] - c[2]) < SEAT_CONFIG.SIT_LEAVE && Math.abs(p[1] - c[1]) < 1.6) continue;
      tblStandUp(m, s);
      s.stood = true;
      if (busy && PDATA[pid]) msgT(pid, C_INFO, "tblStood");
    }
    if (s.stood && !busy) tblRelease(m, s);
  }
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
  m.delList(s.ctl); s.ctlKey = "";
  tblStandUp(m, s);
  m.seats.splice(i, 1);
  if (!silent && PDATA[s.pid]) msgT(s.pid, C_INFO, "tblLeft");
  for (i = 0; i < m.seats.length; i++) if (PDATA[m.seats[i].pid]) msgT(m.seats[i].pid, C_SYS, "tblLeave", playerName(s.pid), m.seats.length, m.seatCfg.max);
  if (m.recruit && (m.recruit.host === s.pid || !m.seats.length)) tblRecruitStop(m, true);
  if (m.seatReleased) safeCall(function () { m.seatReleased(s); }, null);
  tblRefresh(m);
  touchMachineHud(m);
  if (!m.seats.length && !m.roundActive) scheduleTableClear(m, 8000);
}

// ---- Table body, chairs and places (static part, the same for every card table) -------
// 16 meshes: felt, 3 rails, 4 mats, 4 chairs (2 each); plus 4 seat plates and the RECRUIT button.
function tblBase(m, matColor) {
  m.box(0, 0.5, 0, TBL_W, 1, TBL_D, COL.WOOD);                               // becomes real blocks
  m.box(0, TBL_FELT - 0.015, 0, TBL_W - 0.2, 0.03, TBL_D - 0.2, COL.FELT);
  m.box(0, 1.05, -TBL_D / 2 + 0.08, TBL_W, 0.12, 0.16, "#2a140a");             // rails (the front edge has the seat plates)
  m.box(-TBL_W / 2 + 0.08, 1.05, 0, 0.16, 0.12, TBL_D, "#2a140a");
  m.box(TBL_W / 2 - 0.08, 1.05, 0, 0.16, 0.12, TBL_D, "#2a140a");
  m.furnRow(-3, 3, 0, 2, CONFIG.FURN.CARPET);
  m.mats = [];
  for (var i = 0; i < TBL_SEAT_X.length; i++) {
    m.mats.push(m.box(TBL_SEAT_X[i], TBL_FELT + 0.005, 0.78, TBL_PLACE_W, 0.012, 1.1, matColor || COL.FELT_DARK));
    tblChair(m, i);
  }
}
function tblChair(m, slot) {
  var x = TBL_SEAT_X[slot], h = SEAT_CONFIG.CHAIR_H, key = "CHAIR " + (slot + 1) + ": sit down / stand up";
  var press = function (pid) { tblPadPress(m, pid, slot); };
  m.button(x, h / 2, TBL_CHAIR_Z, 0.66, h, 0.6, "#a01c28", key, press);
  m.button(x, h + 0.35, TBL_CHAIR_Z + 0.36, 0.66, 0.9, 0.12, "#6a1018", key, press);
}

// ---- Seat plates (glowing front edge of every place) and the buttons of seated players ---
function tblRefresh(m) {
  tblPads(m);
  tblControls(m);
  if (m.recruit) tblSignLamps(m);
}
function tblPads(m) {
  var cfg = m.seatCfg;
  m.delList(m.padIds);
  for (var slot = 0; slot < cfg.max; slot++) {
    (function (slot) {
      var s = tblSeatAt(m, slot);
      var color = !s ? "#28c060" : (s.result === "win" ? "#40e070" : s.result === "lose" ? "#d04040" : "#e0b030");
      var prompt = !s ? "SEAT " + (slot + 1) + ": FREE - click to SIT / 席" + (slot + 1) + ": 空席 - クリックで着席"
                      : "SEAT " + (slot + 1) + ": " + playerName(s.pid) + (s.note ? "  " + s.note : "") + "  (yours: click to leave / 本人はクリックで離席)";
      var id = m.button(TBL_SEAT_X[slot], 1.05, TBL_D / 2 - 0.07, TBL_PLACE_W, 0.1, 0.14, color, prompt, function (pid) { tblPadPress(m, pid, slot); });
      if (id !== null) m.padIds.push(id);
    })(slot);
  }
  if (!m.recruitBtn) {
    m.recruitBtn = m.button(0, TBL_FELT + 0.04, 1.06, 0.26, 0.08, 0.4, "#ff7a1a", "RECRUIT players / 参加者を募集 (募集中の看板を出す)", function (pid) { tblRecruit(m, pid); });
  }
}
// Own buttons in front of every seated player: actions near the edge, bets behind them.
function tblControls(m) {
  for (var i = 0; i < m.seats.length; i++) {
    var s = m.seats[i], host = i === 0, key = s.slot + "/" + host;
    if (s.ctlKey === key) continue;
    s.ctlKey = key;
    m.delList(s.ctl);
    tblSeatControls(m, s, host);
  }
}
function tblBetX(s, idx) { return TBL_SEAT_X[s.slot] + (idx - (CONFIG.BET_STEPS.length - 1) / 2) * 0.3; }
function tblSeatControls(m, s, host) {
  var acts = m.seatCfg.actions.filter(function (a) { return host || !a.host; }), y = TBL_FELT + 0.05, i;
  var keep = function (id) { if (id !== null) s.ctl.push(id); return id; };
  for (i = 0; i < acts.length; i++) (function (a, x) {
    keep(m.button(x, y, 1.2, 0.3, 0.08, 0.24, a.c, a.k, function (pid) { a.f(m, pid); }));
  })(acts[i], TBL_SEAT_X[s.slot] + (i - (acts.length - 1) / 2) * 0.345);
  for (i = 0; i < CONFIG.BET_STEPS.length; i++) (function (idx) {
    keep(m.button(tblBetX(s, idx), y - 0.01, 0.92, 0.22, 0.06, 0.2, BET_COLORS[idx], "BET " + CONFIG.BET_STEPS[idx], function (pid) { tblBetSelect(m, pid, idx); }));
  })(i);
  s.betSel = keep(m.box(tblBetX(s, tblBetIdx(m, s.pid)), y + 0.04, 0.92, 0.1, 0.05, 0.1, COL.LAMP_ON, { emissive: COL.LAMP_ON }));
}
function tblPadPress(m, pid, slot) {
  var s = tblSeatAt(m, slot), mine = tblSeatOf(m, pid);
  if (s && s.pid === pid) {
    if (SEAT_CONFIG.SIT && !s.sit && s.stood) { tblSitDown(m, s); return; }      // walked off during the round: sit again
    tblStand(m, pid);
    return;
  }
  if (s) { msgT(pid, C_INFO, "tblTaken", playerName(s.pid)); return; }
  if (mine) {                                    // move to this free seat (between rounds)
    if (m.seatBusy && m.seatBusy(mine)) { msgT(pid, C_LOSE, "tblMidRound"); return; }
    if (m.seatCleanup) m.seatCleanup(mine);
    mine.slot = slot; mine.at = Date.now(); tblRefresh(m); tblSitDown(m, mine); return;
  }
  tblSit(m, pid, false, slot);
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
  if (m.seats.length) tblSitCheck(m, now);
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
function tblBetIdx(m, pid) { var i = m.pbet[pid]; return i === undefined ? CONFIG.DEFAULT_BET_INDEX : i; }
function tblBet(m, pid) { return CONFIG.BET_STEPS[tblBetIdx(m, pid)]; }
function tblBetSelect(m, pid, idx) {
  var s = tblSeatOf(m, pid);
  if (!s) { msgT(pid, C_INFO, "tblNotSeated"); return; }
  if (m.seatBusy && m.seatBusy(s)) { msgT(pid, C_LOSE, "wait"); return; }
  m.pbet[pid] = idx;
  s.at = Date.now();
  if (s.betSel !== null) m.move(s.betSel, tblBetX(s, idx), TBL_FELT + 0.09, 0.92);
  msgT(pid, C_INFO, "betSet", CONFIG.BET_STEPS[idx]);
  touchMachineHud(m);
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
