// ============================================================================
// 05_games_cards.js  -  Blackjack / High & Low / Video Poker (1 to 4 players each)
// ----------------------------------------------------------------------------
// Seats, recruiting and the sign: 05_table_seats.js.
//   Blackjack   : everybody plays against the dealer; players act one after the other.
//   High & Low  : every seat has its own lane and plays at its own speed.
//   Video Poker : every seat has its own hand; all play at the same time.
// Alone at a table it plays like a single-player machine (press DEAL / START).
// ============================================================================

// Clear table meshes some seconds after a round when nobody starts a new one
function scheduleTableClear(m, ms) {
  var token = (m.clearToken || 0) + 1;
  m.clearToken = token;
  m.after(ms, function () {
    if (m.clearToken === token && !m.roundActive && m.clearAll) m.clearAll();
  });
}

// Row layout: x offsets for n upright cards
function rowX(i, n, maxW) {
  var sp = Math.min(CARD_W + 0.06, (maxW - CARD_W) / Math.max(1, n - 1));
  return (i - (n - 1) / 2) * sp;
}
function turnMs(m) { return m.seats.length > 1 ? SEAT_CONFIG.TURN_MS : CONFIG.IDLE_TIMEOUT_MS; }
function seatNote(m, s, result, net) {
  s.result = result;
  s.note = (net > 0 ? "+" : net < 0 ? "-" : "=") + fmtNum(Math.abs(net));
}
// Start of a round for a table with seats: auto sit, host check, collect the bets.
// Returns the seats that play, or null.
function tblStartRound(m, pid) {
  if (m.roundActive) { msgT(pid, C_LOSE, "tblInRound"); return null; }
  var me = tblSit(m, pid, true);
  if (!me) return null;
  if (m.seats.length > 1 && m.seats[0].pid !== pid) { msgT(pid, C_LOSE, "tblHostOnly", playerName(m.seats[0].pid)); return null; }
  var round = [], all = m.seats.slice(), i;
  for (i = 0; i < all.length; i++) {
    var s = all[i], bet = tblBet(m, s.pid);
    if (takeChips(s.pid, bet)) { s.curBet = bet; s.result = null; s.note = ""; s.at = Date.now(); round.push(s); }
    else { msgT(s.pid, C_LOSE, "noChips"); tblRelease(m, s, true); }
  }
  if (!round.length) return null;
  tblRecruitStop(m);
  m.queue = [];
  m.clearAll();
  m.roundActive = true;
  m.round = round;
  m.owner = round[0].pid;
  m.lastAct = Date.now();
  return round;
}
function tblEndRound(m) {
  m.roundActive = false;
  m.round = [];
  m.release();
  for (var i = 0; i < m.seats.length; i++) m.seats[i].at = Date.now();
  tblRefresh(m);
  touchMachineHud(m);
}

// ============================================================================
// BLACKJACK
// ----------------------------------------------------------------------------
// 6-deck shoe (reshuffled below 60 cards), dealer stands on all 17,
// Blackjack pays 3:2, double on any first two cards, no split,
// dealer peeks for Blackjack when showing A or 10.
// RTP with basic strategy ~ 99.0% (house edge ~0.4% + ~0.6% for no split).
// Several players: each has own hand and bet; they play in seat order, then the dealer.
// ============================================================================
var BJ_DEALER_Y = 1.86, BJ_DEALER_Z = -0.56, BJ_PLAYER_Y = 1.27, BJ_PLAYER_Z = 0.22, BJ_ROW_W = 2.7;

function bjValue(cards) {
  var total = 0, aces = 0;
  for (var i = 0; i < cards.length; i++) {
    var r = cards[i].r;
    if (r === 1) { aces++; total += 11; }
    else total += (r >= 10 ? 10 : r);
  }
  while (total > 21 && aces > 0) { total -= 10; aces--; }
  return { total: total, soft: aces > 0 };
}
function isBlackjack(cards) { return cards.length === 2 && bjValue(cards).total === 21; }
function handStr(cards) {
  var s = [];
  for (var i = 0; i < cards.length; i++) s.push(cardLabel(cards[i]));
  return s.join(" ");
}

function buildBlackjack(m) {
  m.box(0, 0.45, 0, 3.2, 0.9, 1.9, COL.WOOD);
  m.box(0, 0.93, 0.05, 3.0, 0.06, 1.7, COL.FELT);
  m.box(0, 1.25, -0.62, 3.0, 0.6, 0.36, COL.WOOD_DARK);             // dealer riser
  m.box(0, 1.555, -0.62, 3.0, 0.02, 0.36, COL.FELT_DARK);
  m.box(1.35, 1.1, -0.2, 0.3, 0.26, 0.42, "#1c1c1c");                // shoe
  m.box(1.35, 1.25, -0.08, 0.22, 0.04, 0.12, COL.CARD_BACK);
  m.box(0, 0.965, 0.22, 2.9, 0.01, 0.02, COL.GOLD);                   // player line
  tableRailCurved(m, 3.0, 1.7, 1.0, 0.05);
  drawGlyphs(m, "21", 0, 1.25, -0.43, 1.3, COL.GOLD);                  // "21" on the dealer riser
  m.box(-0.9, 1.0, -0.3, 0.8, 0.05, 0.16, "#1a1a1a");                  // chip tray
  m.furn(-2, 0, 2, CONFIG.FURN.STOOL); m.furn(-1, 0, 2, CONFIG.FURN.STOOL);   // 4 stools, middle free
  m.furn(1, 0, 2, CONFIG.FURN.STOOL); m.furn(2, 0, 2, CONFIG.FURN.STOOL);
  m.furn(0, 0, 2, CONFIG.FURN.CARPET);

  var y = 1.0, z = 0.72;
  m.button(-1.0, y, z, 0.32, 0.08, 0.24, COL.BTN_BLUE, "DEAL", function (pid) { bjDeal(m, pid); });
  m.button(-0.6, y, z, 0.32, 0.08, 0.24, COL.BTN_GREEN, "HIT", function (pid) { bjHit(m, pid); });
  m.button(-0.2, y, z, 0.32, 0.08, 0.24, COL.BTN_RED, "STAND", function (pid) { bjStand(m, pid); });
  m.button(0.2, y, z, 0.32, 0.08, 0.24, COL.BTN_GOLD, "DOUBLE", function (pid) { bjDouble(m, pid); });
  addBetButtons(m, 0.62, y, z, 0.27, tblBetSelect(m));

  m.seatCfg = { max: 4, order: [1, 2, 0, 3], need: 36, joinInRound: false, padY: 0.975, signY: 3.3, signZ: -0.2,
                pads: [[-1.05, 0.46], [-0.35, 0.46], [0.35, 0.46], [1.05, 0.46]], recruitBtn: [0, 0.46, 0.18] };
  tblInit(m);
  tblPads(m);
  m.shoe = newDeck(6);
  m.dHand = []; m.dObjs = []; m.round = []; m.turnIdx = -1; m.turnMark = null;
  m.holeHidden = false;
  m.phaseBJ = "idle";
  m.seatBusy = function (s) { return m.roundActive && m.round.indexOf(s) >= 0; };
  m.seatCleanup = function (s) { eraseCards(m, s.objs || []); };
  m.seatSummary = function (s) {
    if (!s.hand || !s.hand.length) return "";
    return handStr(s.hand) + " = " + bjValue(s.hand).total + (s.curBet ? "  (" + fmtNum(s.curBet) + ")" : "") + (s.bust ? " BUST" : "") + (s.note ? "  " + s.note : "");
  };
  m.clearAll = function () {
    for (var i = 0; i < m.seats.length; i++) { var s = m.seats[i]; eraseCards(m, s.objs || []); s.objs = []; s.hand = []; s.bust = false; s.nat = false; s.done = false; }
    eraseCards(m, m.dObjs);
    m.dHand = [];
    bjMarkTurn(m);
  };
  m.tick = function (now) {
    tblTick(m, now);
    if (m.roundActive && m.phaseBJ === "player" && !m.busy() && now - m.lastAct > turnMs(m)) {
      var cur = m.round[m.turnIdx];
      if (cur) bjStand(m, cur.pid);
    }
  };
  m.onPlayerLeave = function (pid) {
    var s = tblSeatOf(m, pid);
    if (!s) return;
    if (m.roundActive && m.round.indexOf(s) >= 0) {          // leaving forfeits the bet
      s.gone = true;
      if (!s.done) { s.done = true; s.bust = true; if (m.round[m.turnIdx] === s && m.phaseBJ === "player") { m.phaseBJ = "wait"; m.after(300, function () { bjNextTurn(m); }); } }
    } else tblRelease(m, s, true);
  };
  m.onDestroy = function () { m.queue = []; };
  m.hudLines = function (pid) {
    var L = [T(pid, "game") + ": " + T(pid, "bjName") + " (" + m.id + ")", T(pid, "bet") + ": " + tblBet(m, pid)];
    if (m.dHand.length) {
      var dv = m.holeHidden ? bjValue([m.dHand[0]]).total + " + ?" : String(bjValue(m.dHand).total);
      var dh = m.holeHidden ? cardLabel(m.dHand[0]) + " ??" : handStr(m.dHand);
      L.push(T(pid, "bjDealer") + ": " + dh + " = " + dv);
    }
    var seatLines = tblHudLines(m, pid);
    for (var i = 0; i < seatLines.length; i++) L.push(seatLines[i]);
    var cur = m.roundActive && m.phaseBJ === "player" ? m.round[m.turnIdx] : null;
    if (cur) L.push("> " + playerName(cur.pid) + (cur.pid === pid ? "  <<< " + T(pid, "tblYourTurn") : ""));
    if (!m.roundActive) L.push(T(pid, "bjPressDeal"));
    return L;
  };
}

function bjDraw(m) {
  if (m.shoe.length < 60) m.shoe = newDeck(6);
  return m.shoe.pop();
}

// hand positions: one player in the middle, several players side by side
function bjSeatPos(m, s) {
  var n = m.round.length, i = Math.max(0, m.round.indexOf(s));
  if (n <= 1) return { x: 0, w: BJ_ROW_W };
  var sp = n === 2 ? 1.3 : n === 3 ? 0.95 : 0.78, w = n === 2 ? 1.2 : n === 3 ? 0.9 : 0.7;
  return { x: (i - (n - 1) / 2) * sp, w: w };
}
function bjLayoutSeat(m, s) {
  var pos = bjSeatPos(m, s);
  for (var i = 0; i < s.objs.length; i++) moveCard(m, s.objs[i], pos.x + rowX(i, s.objs.length, pos.w), BJ_PLAYER_Y, BJ_PLAYER_Z);
}
function bjLayoutDealer(m) {
  for (var i = 0; i < m.dObjs.length; i++) moveCard(m, m.dObjs[i], rowX(i, m.dObjs.length, BJ_ROW_W), BJ_DEALER_Y, BJ_DEALER_Z);
}

function bjAddCard(m, s, faceUp) {          // s = seat, or null for the dealer
  var card = bjDraw(m), n;
  if (s) {
    s.hand.push(card);
    n = s.hand.length;
    var pos = bjSeatPos(m, s);
    s.objs.push(drawCard(m, card, pos.x + rowX(n - 1, n, pos.w), BJ_PLAYER_Y, BJ_PLAYER_Z, faceUp));
    bjLayoutSeat(m, s);
  } else {
    m.dHand.push(card);
    n = m.dHand.length;
    m.dObjs.push(drawCard(m, card, rowX(n - 1, n, BJ_ROW_W), BJ_DEALER_Y, BJ_DEALER_Z, faceUp));
    bjLayoutDealer(m);
  }
  sfxAt(m.origin, "card", 0.6, 1.25);
  touchMachineHud(m);
  return card;
}

function bjRevealHole(m) {
  if (!m.holeHidden) return;
  m.holeHidden = false;
  var o = m.dObjs[1];
  var cx = o.cx, cy = o.cy, cz = o.cz;
  eraseCard(m, o);
  m.dObjs[1] = drawCard(m, m.dHand[1], cx, cy, cz, true);
  touchMachineHud(m);
}

// gold bar above the hand of the player whose turn it is
function bjMarkTurn(m) {
  if (m.turnMark !== null && m.turnMark !== undefined) { m.del(m.turnMark); m.turnMark = null; }
  if (!m.roundActive || m.phaseBJ !== "player") return;
  var s = m.round[m.turnIdx];
  if (!s) return;
  var pos = bjSeatPos(m, s);
  m.turnMark = m.box(pos.x, BJ_PLAYER_Y + 0.43, BJ_PLAYER_Z, Math.min(0.6, pos.w), 0.05, 0.05, COL.LAMP_ON, { emissive: COL.LAMP_ON });
}

function bjDeal(m, pid) {
  var round = tblStartRound(m, pid);
  if (!round) return;
  var i, t = 0, step = round.length > 1 ? 300 : 350;
  for (i = 0; i < round.length; i++) { round[i].hand = []; round[i].objs = []; round[i].done = false; round[i].bust = false; round[i].nat = false; round[i].gone = false; }
  m.dHand = []; m.dObjs = [];
  m.turnIdx = -1;
  m.phaseBJ = "deal";
  m.holeHidden = true;
  tblRefresh(m);
  var order = [];
  for (var pass = 0; pass < 2; pass++) {
    for (i = 0; i < round.length; i++) order.push([round[i], true]);
    order.push([null, pass === 0]);
  }
  for (i = 0; i < order.length; i++) (function (o, at) { m.after(at, function () { bjAddCard(m, o[0], o[1]); }); })(order[i], t += (i === 0 ? 0 : step));
  m.after(t + 400, function () { bjCheckInitial(m); });
  touchMachineHud(m);
}

function bjCheckInitial(m) {
  var up = m.dHand[0], i, s;
  var peek = (up.r === 1 || up.r >= 10), dBJ = isBlackjack(m.dHand);
  for (i = 0; i < m.round.length; i++) { s = m.round[i]; if (isBlackjack(s.hand)) { s.nat = true; s.done = true; } }
  if (peek && dBJ) {
    bjRevealHole(m);
    for (i = 0; i < m.seats.length; i++) if (PDATA[m.seats[i].pid]) msgT(m.seats[i].pid, C_INFO, "bjDealerBj");
    bjSettle(m);
    return;
  }
  for (i = 0; i < m.round.length; i++) if (m.round[i].nat && PDATA[m.round[i].pid]) { msgT(m.round[i].pid, C_WIN, "bjBlackjack"); fxBurst(m, 0, 1.5, 0.2, "#ffd040", 50); }
  bjNextTurn(m);
}

function bjNextTurn(m) {
  if (!m.roundActive) return;
  for (var i = m.turnIdx + 1; i < m.round.length; i++) {
    var s = m.round[i];
    if (s.done) continue;
    m.turnIdx = i;
    m.phaseBJ = "player";
    m.lastAct = Date.now();
    bjMarkTurn(m);
    if (m.round.length > 1 && PDATA[s.pid]) { msgT(s.pid, C_WIN, "tblYourTurn"); sfxTo(s.pid, "beep", 0.7, 1.6); }
    touchMachineHud(m);
    return;
  }
  m.phaseBJ = "dealer";
  bjMarkTurn(m);
  m.after(300, function () { bjDealerPlay(m); });
  touchMachineHud(m);
}

// the seat of pid when it is pid's turn (messages otherwise)
function bjTurnSeat(m, pid) {
  var s = tblSeatOf(m, pid);
  if (!s) { msgT(pid, C_INFO, "tblNotSeated"); return null; }
  if (!m.roundActive || m.round.indexOf(s) < 0) { msgT(pid, C_INFO, "bjPressDeal"); return null; }
  var cur = m.round[m.turnIdx];
  if (m.phaseBJ !== "player" || !cur) return null;
  if (cur !== s) { msgT(pid, C_INFO, "tblNotTurn", playerName(cur.pid)); return null; }
  if (m.busy()) return null;
  m.lastAct = Date.now(); s.at = Date.now();
  return s;
}

function bjHit(m, pid) {
  var s = bjTurnSeat(m, pid);
  if (!s) return;
  m.phaseBJ = "wait";
  bjAddCard(m, s, true);
  var v = bjValue(s.hand).total;
  if (v > 21) {
    s.bust = true; s.done = true;
    msgT(pid, C_LOSE, "bjBust");
    m.after(500, function () { bjNextTurn(m); });
  } else if (v === 21) {
    s.done = true;
    m.after(400, function () { bjNextTurn(m); });
  } else {
    m.after(200, function () { if (m.phaseBJ === "wait") { m.phaseBJ = "player"; m.lastAct = Date.now(); touchMachineHud(m); } });
  }
}

function bjStand(m, pid) {
  var s = bjTurnSeat(m, pid);
  if (!s) return;
  s.done = true;
  m.phaseBJ = "wait";
  m.after(150, function () { bjNextTurn(m); });
}

function bjDouble(m, pid) {
  var s = bjTurnSeat(m, pid);
  if (!s) return;
  if (s.hand.length !== 2) { msgT(pid, C_LOSE, "bjNoDouble"); return; }
  if (!takeChips(pid, s.curBet)) { msgT(pid, C_LOSE, "noChips"); return; }
  s.curBet *= 2;
  m.phaseBJ = "wait";
  bjAddCard(m, s, true);
  s.done = true;
  if (bjValue(s.hand).total > 21) { s.bust = true; msgT(pid, C_LOSE, "bjBust"); }
  m.after(500, function () { bjNextTurn(m); });
}

function bjDealerPlay(m) {
  bjRevealHole(m);
  var live = false;
  for (var i = 0; i < m.round.length; i++) if (!m.round[i].bust && !m.round[i].nat) live = true;
  var step = function () {
    if (!m.roundActive) return;
    if (live && bjValue(m.dHand).total < 17) {
      bjAddCard(m, null, true);
      m.after(650, step);
    } else bjSettle(m);
  };
  m.after(650, step);
}

function bjSettle(m) {
  bjRevealHole(m);
  var d = bjValue(m.dHand).total, dBJ = isBlackjack(m.dHand), i, big = false;
  for (i = 0; i < m.round.length; i++) {
    var s = m.round[i], p = bjValue(s.hand).total, pay = 0;
    if (s.nat) pay = dBJ ? s.curBet : Math.floor(s.curBet * 2.5);        // 3:2
    else if (dBJ || s.bust) pay = 0;
    else if (d > 21 || p > d) pay = s.curBet * 2;
    else if (p === d) pay = s.curBet;
    if (s.gone) continue;                                                // left the table: bet lost
    if (pay > 0) giveChips(s.pid, pay);
    seatNote(m, s, pay > s.curBet ? "win" : pay === s.curBet ? "push" : "lose", pay - s.curBet);
    if (PDATA[s.pid]) {
      if (d > 21 && !s.bust) msgT(s.pid, C_WIN, "bjBust");
      msg(s.pid, T(s.pid, "bjYou") + " " + p + "  vs  " + T(s.pid, "bjDealer") + " " + d, C_INFO);
      reportResult(s.pid, s.curBet, pay, "Blackjack " + m.id);
    }
    if (pay > s.curBet) big = true;
  }
  if (big) { fxBurst(m, 0, 1.5, 0.3, "#60ff80", 25); sfxFanfare(m.origin, false); }
  m.phaseBJ = "idle";
  for (i = m.seats.length - 1; i >= 0; i--) if (m.seats[i].gone) tblRelease(m, m.seats[i], true);
  tblEndRound(m);
  bjMarkTurn(m);
  scheduleTableClear(m, 15000);
}

// ============================================================================
// HIGH & LOW
// ----------------------------------------------------------------------------
// Ranks 2..10, J, Q, K, A (A is high). Every next card is drawn from an
// infinite deck (13 ranks equally likely), so probabilities are exact.
// Same rank = PUSH (pot unchanged, keep playing).
// Step multiplier = E * 12 / wins
//   wins = number of ranks that beat the guess (HIGH: 14 - v, LOW: v - 2)
//   E = 0.96 for the first guess, 0.995 for every later guess
// Since ties push, each guess has expected value exactly E, so
// RTP of cashing out after k correct guesses = 0.96 * 0.995^(k-1)
//   k=1: 96.0%  k=3: 95.0%  k=10 (max, auto cash out): 91.8%
// Every seat has its own lane (own bet, pot, streak); lanes run independently.
// ============================================================================
var HL_MAX_STREAK = 10;
var HL_Y = 1.28, HL_Z = 0.05;
var HL_LANE_X = [-1.23, -0.41, 0.41, 1.23];
var HL_LAMP_COL = ["#40e060", "#40e060", "#40e060", "#a8e040", "#e8e040", "#f0b030", "#f08020", "#f06020", "#f04020", "#ffd040"];
var HL_BULBS = 12;

function hlVal(c) { return c.r === 1 ? 14 : c.r; }
function hlMult(s, dir) {
  var v = hlVal(s.base);
  var wins = dir === "HIGH" ? 14 - v : v - 2;
  if (wins <= 0) return 0;
  var E = (s.streak === 0) ? 0.96 : 0.995;
  return E * 12 / wins;
}
function hlBaseX(s) { return HL_LANE_X[s.slot] - 0.2; }
function hlNextX(s) { return HL_LANE_X[s.slot] + 0.2; }
function hlBulbX(i) { return -1.5 + i * (3.0 / (HL_BULBS - 1)); }

// arrow made of stacked bars: up = apex on top
function hlArrow(m, x, y, z, up, color) {
  var rows = [0.08, 0.2, 0.32, 0.44];
  for (var i = 0; i < rows.length; i++) m.box(x, y + (up ? 1 : -1) * (0.15 - i * 0.1) + (up ? 0.12 : -0.12), z, rows[i], 0.09, 0.03, color, { emissive: color });
  m.box(x, y + (up ? -0.2 : 0.2), z, 0.14, 0.16, 0.03, color, { emissive: color });
}

function buildHighLow(m) {
  m.box(0, 0.45, 0, 3.5, 0.9, 1.6, COL.WOOD);
  m.box(0, 0.93, 0.05, 3.3, 0.06, 1.4, COL.FELT);
  m.box(0, 0.965, 0.76, 3.2, 0.012, 0.03, COL.GOLD);                          // gold inlay along the front
  m.box(0, 1.5, -0.62, 3.5, 1.2, 0.1, "#0e1a3c");                             // navy backboard
  m.box(0, 2.12, -0.58, 3.5, 0.1, 0.14, COL.GOLD);                            // gold top / bottom bars
  m.box(0, 0.94 + 0.02, -0.58, 3.5, 0.06, 0.14, COL.GOLD);
  tableRail(m, 3.3, 1.4, 1.0, 0.05);
  drawGlyphs(m, "HLo", 0, 1.62, -0.55, 1.15, COL.GOLD);                      // title
  hlArrow(m, -1.35, 1.55, -0.55, true, "#40e070");                            // neon arrows
  hlArrow(m, 1.35, 1.55, -0.55, false, "#ff5050");
  m.furn(-1, 0, 2, CONFIG.FURN.STOOL); m.furn(1, 0, 2, CONFIG.FURN.STOOL);
  m.furn(0, 0, 2, CONFIG.FURN.CARPET);
  // marquee bulbs on the top bar + one bright chaser lamp
  m.bulbs = [];
  for (var b = 0; b < HL_BULBS; b++) m.bulbs.push(m.box(hlBulbX(b), 2.2, -0.55, 0.09, 0.09, 0.05, "#5a4a18"));
  m.chaser = m.box(hlBulbX(0), 2.2, -0.52, 0.12, 0.12, 0.05, "#fff0a0", { emissive: "#fff0a0" });
  m.chaseIdx = 0; m.chaseAt = 0;
  // lane mats and streak tracks
  m.mats = [];
  for (var l = 0; l < 4; l++) {
    m.mats.push(m.box(HL_LANE_X[l], 0.968, HL_Z + 0.03, 0.78, 0.014, 0.5, "#0b4f28"));
    m.box(HL_LANE_X[l], 1.72, HL_Z - 0.02, 0.78, 0.07, 0.02, "#2a2418");
  }

  var y = 1.0, z = 0.66;
  m.button(-1.3, y, z, 0.32, 0.08, 0.24, COL.BTN_BLUE, "START", function (pid) { hlStart(m, pid); });
  m.button(-0.88, y, z, 0.32, 0.08, 0.24, COL.BTN_GREEN, "HIGH", function (pid) { hlGuess(m, pid, "HIGH"); });
  m.button(-0.46, y, z, 0.32, 0.08, 0.24, COL.BTN_RED, "LOW", function (pid) { hlGuess(m, pid, "LOW"); });
  m.button(-0.02, y, z, 0.36, 0.08, 0.24, COL.BTN_GOLD, "CASH OUT", function (pid) { hlCashOut(m, pid); });
  addBetButtons(m, 0.62, y, z, 0.26, tblBetSelect(m));

  m.seatCfg = { max: 4, order: [1, 2, 0, 3], need: 40, joinInRound: true, padY: 0.985, signY: 3.4, signZ: -0.3,
                pads: [[HL_LANE_X[0], 0.42], [HL_LANE_X[1], 0.42], [HL_LANE_X[2], 0.42], [HL_LANE_X[3], 0.42]], recruitBtn: [0, 0.42, 0.28] };
  tblInit(m);
  tblPads(m);
  m.flash = {};
  m.seatBusy = function (s) { return !!s.active; };
  m.seatCleanup = function (s) { hlClearLane(m, s); s.active = false; };
  m.seatReleased = function () { hlUpdateRound(m); };
  m.seatSummary = function (s) {
    if (s.active) return fmtNum(Math.floor(s.pot)) + "  " + s.streak + "/" + HL_MAX_STREAK + "  " + (s.base ? cardLabel(s.base) : "");
    return s.note || "";
  };
  m.clearAll = function () { for (var i = 0; i < m.seats.length; i++) if (!m.seats[i].active) hlClearLane(m, m.seats[i]); };
  m.tick = function (now) {
    tblTick(m, now);
    if (m.roundActive && now >= m.chaseAt) {                           // chaser lamp runs along the bulbs
      m.chaseAt = now + 120;
      m.chaseIdx = (m.chaseIdx + 1) % HL_BULBS;
      if (m.chaser !== null) m.move(m.chaser, hlBulbX(m.chaseIdx), 2.2, -0.52);
    }
    for (var i = 0; i < m.seats.length; i++) {
      var s = m.seats[i];
      if (s.active && !s.lock && now - s.lastAct > turnMs(m)) {
        if (s.streak > 0) hlCashOut(m, s.pid);
        else { giveChips(s.pid, s.curBet); hlEnd(m, s, -1); }
      }
    }
  };
  m.onPlayerLeave = function (pid) {
    var s = tblSeatOf(m, pid);
    if (!s) return;
    s.active = false;                                                  // leaving forfeits the lane
    tblRelease(m, s, true);
  };
  m.hudLines = function (pid) {
    var L = [T(pid, "game") + ": " + T(pid, "hlName") + " (" + m.id + ")", T(pid, "bet") + ": " + tblBet(m, pid)];
    var me = tblSeatOf(m, pid);
    if (me && me.active && me.base) {
      L.push(T(pid, "hlPot") + ": " + fmtNum(Math.floor(me.pot)) + "   " + T(pid, "hlStreak") + ": " + me.streak + "/" + HL_MAX_STREAK);
      L.push("Card: " + cardLabel(me.base));
      var hm = hlMult(me, "HIGH"), lm = hlMult(me, "LOW");
      L.push("HIGH " + (hm ? "x" + hm.toFixed(2) : "-") + "  /  LOW " + (lm ? "x" + lm.toFixed(2) : "-"));
    } else L.push(T(pid, "hlPressStart"));
    var sl = tblHudLines(m, pid);
    for (var i = 0; i < sl.length; i++) L.push(sl[i]);
    return L;
  };
}

function hlClearLane(m, s) {
  eraseCard(m, s.baseObj); eraseCard(m, s.nextObj);
  s.baseObj = null; s.nextObj = null; s.base = null;
  m.delList(s.lamps || []); s.lamps = [];
}
function hlUpdateRound(m) {
  var any = false;
  for (var i = 0; i < m.seats.length; i++) if (m.seats[i].active) any = true;
  if (any) { m.roundActive = true; return; }
  if (m.roundActive) { m.roundActive = false; m.release(); scheduleTableClear(m, 12000); }
}
// card slides from the shoe side to its place
function hlSlide(m, obj, x0, y0, x1, y1, z) {
  var steps = 4;
  for (var k = 1; k <= steps; k++) (function (k) {
    m.after(k * 55, function () { moveCard(m, obj, x0 + (x1 - x0) * k / steps, y0 + (y1 - y0) * k / steps, z); });
  })(k);
}
// colored glow on the lane mat for a moment
function hlFlash(m, slot, color) {
  if (m.flash[slot] !== undefined && m.flash[slot] !== null) m.del(m.flash[slot]);
  m.flash[slot] = m.box(HL_LANE_X[slot], 0.978, HL_Z + 0.03, 0.8, 0.012, 0.52, color, { emissive: color });
  m.after(1800, function () { if (m.flash[slot] !== undefined && m.flash[slot] !== null) { m.del(m.flash[slot]); m.flash[slot] = null; } });
}

function hlStart(m, pid) {
  var s = tblSit(m, pid, true);
  if (!s) return;
  if (s.active) { msgT(pid, C_INFO, "hlPressStart"); return; }
  var bet = tblBet(m, pid);
  if (!takeChips(pid, bet)) { msgT(pid, C_LOSE, "noChips"); return; }
  hlClearLane(m, s);
  s.active = true; s.lock = false; s.lastAct = Date.now(); s.at = Date.now();
  s.curBet = bet; s.pot = bet; s.streak = 0; s.result = null; s.note = "";
  s.base = randomCard();
  s.baseObj = drawCard(m, s.base, hlBaseX(s) + 0.3, HL_Y, HL_Z, true);
  hlSlide(m, s.baseObj, hlBaseX(s) + 0.3, HL_Y + 0.15, hlBaseX(s), HL_Y, HL_Z);
  s.nextObj = drawCard(m, null, hlNextX(s), HL_Y, HL_Z + 0.03, false);
  sfxAt(m.origin, "card", 0.6, 1.1);
  m.roundActive = true;
  if (m.owner === null) m.owner = pid;
  tblRefresh(m);
  touchMachineHud(m);
}

function hlGuess(m, pid, dir) {
  var s = tblSeatOf(m, pid);
  if (!s) { msgT(pid, C_INFO, "tblNotSeated"); return; }
  if (!s.active) { msgT(pid, C_INFO, "hlPressStart"); return; }
  if (s.lock) return;
  var mult = hlMult(s, dir);
  if (mult <= 0) { msgT(pid, C_LOSE, dir === "HIGH" ? "hlCantHigh" : "hlCantLow"); return; }
  s.lock = true; s.lastAct = Date.now(); s.at = Date.now();
  var next = randomCard();
  eraseCard(m, s.nextObj);
  s.nextObj = drawCard(m, next, hlNextX(s), HL_Y + 0.1, HL_Z + 0.03, true);       // turned card pops up
  sfxAt(m.origin, "card", 0.6, 1.25);
  m.after(250, function () { if (s.active) moveCard(m, s.nextObj, hlNextX(s), HL_Y, HL_Z + 0.03); });
  m.after(850, function () {
    if (!s.active) return;
    var a = hlVal(s.base), b = hlVal(next);
    if (a === b) {
      msgT(pid, C_INFO, "hlTie");
    } else if ((dir === "HIGH" && b > a) || (dir === "LOW" && b < a)) {
      s.pot = s.pot * mult;
      s.streak++;
      var lamp = m.box(HL_LANE_X[s.slot] - 0.36 + (s.streak - 1) * 0.08, 1.72, HL_Z, 0.06, 0.06, 0.03, HL_LAMP_COL[s.streak - 1], { emissive: HL_LAMP_COL[s.streak - 1] });
      if (lamp !== null) s.lamps.push(lamp);
      msgT(pid, C_WIN, "hlCorrect", fmtNum(Math.floor(s.pot)), mult.toFixed(2));
      fxBurst(m, HL_LANE_X[s.slot] + 0.2, 1.5, HL_Z + 0.2, "#60ff80", 12);
      hlFlash(m, s.slot, "#30c060");
      sfxAt(m.origin, "win", 0.6, 1 + 0.07 * s.streak);
    } else {
      msgT(pid, C_LOSE, "hlWrong");
      hlEnd(m, s, 0);
      return;
    }
    if (s.streak >= HL_MAX_STREAK) {
      msgT(pid, C_INFO, "hlMax");
      hlEnd(m, s, Math.floor(s.pot));
      return;
    }
    // slide the revealed card to the base slot, deal a new face-down card from the shoe side
    m.after(450, function () {
      if (!s.active) return;
      eraseCard(m, s.baseObj);
      s.baseObj = s.nextObj;
      hlSlide(m, s.baseObj, hlNextX(s), HL_Y, hlBaseX(s), HL_Y, HL_Z);
      s.base = next;
      s.nextObj = drawCard(m, null, hlNextX(s) + 0.3, HL_Y + 0.15, HL_Z + 0.03, false);
      hlSlide(m, s.nextObj, hlNextX(s) + 0.3, HL_Y + 0.15, hlNextX(s), HL_Y, HL_Z + 0.03);
      s.lastAct = Date.now();
      s.lock = false;
      touchMachineHud(m);
    });
    touchMachineHud(m);
  });
}

function hlCashOut(m, pid) {
  var s = tblSeatOf(m, pid);
  if (!s || !s.active || s.lock) return;
  if (s.streak < 1) { msgT(pid, C_LOSE, "hlNeedGuess"); return; }
  hlEnd(m, s, Math.floor(s.pot));
}

// payout -1 = bet already refunded (idle, no guess)
function hlEnd(m, s, payout) {
  var pid = s.pid;
  s.active = false; s.lock = false;
  if (payout > 0) giveChips(pid, payout);
  if (payout >= 0) {
    seatNote(m, s, payout > s.curBet ? "win" : payout === s.curBet ? "push" : "lose", payout - s.curBet);
    if (PDATA[pid]) reportResult(pid, s.curBet, payout, "High&Low " + m.id);
    hlFlash(m, s.slot, payout > 0 ? "#40ff80" : "#ff3030");
  }
  if (payout >= s.curBet * 5) { fxBurst(m, HL_LANE_X[s.slot], 1.6, 0.2, "#ffd040", 60); sfxFanfare(m.origin, true); }
  s.at = Date.now();
  hlUpdateRound(m);
  tblRefresh(m);
  touchMachineHud(m);
}

// ============================================================================
// VIDEO POKER  (Jacks or Better, 1 deck, fresh shuffle each hand)
// ----------------------------------------------------------------------------
// Pays (total return x bet):
//   Royal Flush 250 / Straight Flush 50 / Four of a Kind 25 / Full House 9
//   Flush 6 / Straight 4 / Three of a Kind 3 / Two Pair 2 / Jacks or Better 1
// This is the "9/6" table with a 250x royal. RTP with optimal strategy
// ~ 98.2% (9/6 full-pay with 800x royal is 99.54%; the lower royal costs ~1.3%).
// Several players: one shuffled deck for the round, every player holds and draws
// on their own hand at the same time.
// ============================================================================
var PK_PAY = { royal: 250, sf: 50, "4k": 25, fh: 9, fl: 6, st: 4, "3k": 3, "2p": 2, jb: 1 };
var PK_X = [-1.0, -0.5, 0, 0.5, 1.0], PK_Y = 1.3, PK_Z = 0.05, PK_HOLD_UP = 0.18;

function pkEvaluate(hand) {
  var counts = {}, suits = {}, vals = [], i;
  for (i = 0; i < 5; i++) {
    var v = hand[i].r === 1 ? 14 : hand[i].r;
    vals.push(v);
    counts[v] = (counts[v] || 0) + 1;
    suits[hand[i].s] = true;
  }
  vals.sort(function (a, b) { return a - b; });
  var nSuits = 0; for (var s in suits) nSuits++;
  var flush = nSuits === 1;
  var uniq = 0; for (var c in counts) uniq++;
  var straight = false, high = vals[4];
  if (uniq === 5) {
    if (vals[4] - vals[0] === 4) straight = true;
    else if (vals[0] === 2 && vals[1] === 3 && vals[2] === 4 && vals[3] === 5 && vals[4] === 14) { straight = true; high = 5; }
  }
  if (straight && flush) return (high === 14 && vals[0] === 10) ? "royal" : "sf";
  var groups = [];
  for (var k in counts) groups.push(counts[k]);
  groups.sort(function (a, b) { return b - a; });
  if (groups[0] === 4) return "4k";
  if (groups[0] === 3 && groups[1] === 2) return "fh";
  if (flush) return "fl";
  if (straight) return "st";
  if (groups[0] === 3) return "3k";
  if (groups[0] === 2 && groups[1] === 2) return "2p";
  if (groups[0] === 2) {
    for (var kk in counts) if (counts[kk] === 2 && Number(kk) >= 11) return "jb";
  }
  return null;
}

function buildPoker(m) {
  m.box(0, 0.45, 0, 3.0, 0.9, 1.5, COL.WOOD);
  m.box(0, 0.93, 0.05, 2.8, 0.06, 1.3, COL.FELT);
  m.box(0, 1.75, -0.6, 2.8, 1.0, 0.08, "#101a3a");                     // pay board
  m.box(0, 2.27, -0.6, 2.8, 0.05, 0.12, COL.GOLD);
  m.box(0, 1.23, -0.6, 2.8, 0.05, 0.12, COL.GOLD);
  tableRail(m, 2.8, 1.3, 1.0, 0.05);
  m.furn(-1, 0, 2, CONFIG.FURN.STOOL); m.furn(1, 0, 2, CONFIG.FURN.STOOL);
  m.furn(0, 0, 2, CONFIG.FURN.CARPET);
  // pay-board bars (longer bar = bigger hand), lit like a video poker screen
  var bars = [["#ffd040", 2.2], ["#ff6060", 1.8], ["#60c0ff", 1.4], ["#60ff80", 1.0], ["#ffffff", 0.6]];
  for (var bi = 0; bi < bars.length; bi++) m.box(0, 2.12 - bi * 0.17, -0.55, bars[bi][1], 0.08, 0.02, bars[bi][0], { emissive: bars[bi][0] });
  m.box(0, 0.98, PK_Z - 0.1, 2.8, 0.04, 0.24, COL.WOOD_DARK);           // card rail

  var y = 1.0, z = 0.66;
  m.button(-1.1, y, z, 0.34, 0.08, 0.24, COL.BTN_BLUE, "DEAL", function (pid) { pkDeal(m, pid); });
  m.button(-0.68, y, z, 0.34, 0.08, 0.24, COL.BTN_GREEN, "DRAW", function (pid) { pkDraw(m, pid); });
  addBetButtons(m, 0.55, y, z, 0.28, tblBetSelect(m));

  m.seatCfg = { max: 4, order: [0, 1, 2, 3], need: 55, joinInRound: false, padY: 0.975, signY: 3.5, signZ: -0.3,
                pads: [[-0.78, 0.36], [0.78, 0.36], [-0.78, 0.13], [0.78, 0.13]], recruitBtn: [0, 0.25, 0.4] };
  tblInit(m);
  tblPads(m);
  m.round = []; m.pkSolo = true; m.deck = [];
  m.phasePK = "idle";
  m.seatBusy = function (s) { return m.roundActive && m.round.indexOf(s) >= 0 && s.phase !== "done"; };
  m.seatCleanup = function (s) { pkClearSeat(m, s); };
  m.seatReleased = function (s) { var i = m.round.indexOf(s); if (i >= 0) m.round.splice(i, 1); pkCheckEnd(m); };
  m.seatSummary = function (s) {
    if (!s.hand || s.hand.length !== 5) return "";
    return (s.phase === "done" ? (s.res ? T(s.pid, "hand_" + s.res) : T(s.pid, "pkNoHand")) : s.phase === "hold" ? "HOLD..." : "") + (s.note ? "  " + s.note : "");
  };
  m.clearAll = function () { for (var i = 0; i < m.seats.length; i++) pkClearSeat(m, m.seats[i]); };
  m.tick = function (now) {
    tblTick(m, now);
    for (var i = 0; i < m.round.length; i++) {
      var s = m.round[i];
      if (m.roundActive && s.phase === "hold" && !s.lock && now - s.lastAct > turnMs(m)) pkDraw(m, s.pid);
    }
  };
  m.onPlayerLeave = function (pid) {
    var s = tblSeatOf(m, pid);
    if (!s) return;
    s.phase = "done";                                                   // leaving forfeits the hand
    tblRelease(m, s, true);
  };
  m.hudLines = function (pid) {
    var L = [T(pid, "game") + ": " + T(pid, "pkName") + " (" + m.id + ")", T(pid, "bet") + ": " + tblBet(m, pid)];
    var me = tblSeatOf(m, pid);
    if (me && me.hand && me.hand.length === 5) {
      var s = [];
      for (var i = 0; i < 5; i++) s.push(cardLabel(me.hand[i]) + (me.holds[i] ? "*" : ""));
      L.push(s.join(" "));
      if (me.phase === "hold") L.push(T(pid, "pkHoldHint"));
      if (me.phase === "done") L.push(T(pid, "pkHand") + ": " + (me.res ? T(pid, "hand_" + me.res) : T(pid, "pkNoHand")));
    }
    var sl = tblHudLines(m, pid);
    for (var k = 0; k < sl.length; k++) L.push(sl[k]);
    L.push("RF 250 SF 50 4K 25 FH 9 FL 6");
    L.push("ST 4 3K 3 2P 2 JJ+ 1");
    return L;
  };
}

// hand position: alone = big centered row, several players = 2 x 2 small rows
function pkPos(m, s, i) {
  if (m.pkSolo) return [PK_X[i], PK_Y];
  return [(s.slot % 2 ? 0.78 : -0.78) + (i - 2) * 0.25, s.slot < 2 ? 1.3 : 2.0];
}
function pkHoldUp(m) { return m.pkSolo ? PK_HOLD_UP : 0.1; }
function pkCardY(m, s, i) { return pkPos(m, s, i)[1] + (s.holds[i] ? pkHoldUp(m) : 0); }

function pkClearSeat(m, s) {
  if (!s.objs) return;
  for (var i = 0; i < 5; i++) {
    eraseCard(m, s.objs[i]); s.objs[i] = null;
    if (s.frames[i] !== null) { m.del(s.frames[i]); s.frames[i] = null; }
    s.holds[i] = false;
  }
  s.hand = [];
}
function pkInitSeat(m, s) {
  pkClearSeat(m, s);
  s.hand = []; s.objs = [null, null, null, null, null]; s.holds = [false, false, false, false, false]; s.frames = [null, null, null, null, null];
  s.phase = "idle"; s.res = null; s.lock = false;
}

function pkDrawCardObj(m, s, i) {
  var p = pkPos(m, s, i);
  s.objs[i] = drawCard(m, s.hand[i], p[0], pkCardY(m, s, i), PK_Z, true,
    cardLongLabel(s.hand[i]) + "  [ HOLD ]", function (pid) { pkToggle(m, pid, s, i); });
}

function pkDeal(m, pid) {
  var mine = tblSeatOf(m, pid);
  if (m.roundActive && mine && m.round.indexOf(mine) >= 0) { msgT(pid, C_INFO, "pkHoldHint"); return; }
  var round = tblStartRound(m, pid);
  if (!round) return;
  m.pkSolo = round.length === 1;
  m.deck = newDeck(1);
  m.phasePK = "deal";
  var k, j, n = 0;
  for (k = 0; k < round.length; k++) {
    var s = round[k];
    pkInitSeat(m, s);
    s.phase = "deal";
    for (j = 0; j < 5; j++) s.hand.push(m.deck.pop());
    for (j = 0; j < 5; j++) (function (s, j, at) {
      m.after(at, function () { if (s.hand.length === 5) { pkDrawCardObj(m, s, j); sfxAt(m.origin, "card", 0.6, 1.25); } });
    })(s, j, (n++) * (round.length > 1 ? 110 : 140));
  }
  tblRefresh(m);
  m.after(n * (round.length > 1 ? 110 : 140) + 300, function () {
    for (var q = 0; q < round.length; q++) {
      var t = round[q];
      if (t.phase !== "deal") continue;
      t.phase = "hold"; t.lastAct = Date.now();
      var pre = pkEvaluate(t.hand);
      if (PDATA[t.pid]) msg(t.pid, T(t.pid, "pkHoldHint") + (pre ? "  (" + T(t.pid, "hand_" + pre) + ")" : ""), C_SYS);
    }
    m.lastAct = Date.now();
    touchMachineHud(m);
  });
  touchMachineHud(m);
}

function pkToggle(m, pid, s, i) {
  if (s.pid !== pid) { msgT(pid, C_INFO, "tblNotTurn", playerName(s.pid)); return; }
  if (!m.roundActive || s.phase !== "hold" || s.lock) return;
  s.lastAct = Date.now(); s.at = Date.now();
  s.holds[i] = !s.holds[i];
  var p = pkPos(m, s, i);
  moveCard(m, s.objs[i], p[0], pkCardY(m, s, i), PK_Z);
  if (s.holds[i]) {
    s.frames[i] = m.box(p[0], pkCardY(m, s, i), PK_Z - CARD_D - 0.015, CARD_W + 0.09, CARD_H + 0.09, 0.02, COL.HOLD, { emissive: COL.HOLD });
  } else if (s.frames[i] !== null) {
    m.del(s.frames[i]); s.frames[i] = null;
  }
  sfxTo(pid, "card", 0.6, 1.25);
  touchMachineHud(m);
}

function pkDraw(m, pid) {
  var s = tblSeatOf(m, pid);
  if (!s) { msgT(pid, C_INFO, "tblNotSeated"); return; }
  if (!m.roundActive || m.round.indexOf(s) < 0 || s.phase !== "hold" || s.lock) return;
  s.phase = "draw"; s.lock = true; s.lastAct = Date.now(); s.at = Date.now();
  var delay = 0;
  for (var i = 0; i < 5; i++) {
    if (s.holds[i]) continue;
    eraseCard(m, s.objs[i]); s.objs[i] = null;
    s.hand[i] = m.deck.pop();
    (function (k, d) { m.after(250 + d, function () { if (s.hand.length === 5) { pkDrawCardObj(m, s, k); sfxAt(m.origin, "card", 0.6, 1.25); } }); })(i, delay);
    delay += 140;
  }
  m.after(450 + delay, function () { if (s.phase === "draw") pkSeatFinish(m, s); });
  touchMachineHud(m);
}

function pkSeatFinish(m, s) {
  var pid = s.pid;
  var res = pkEvaluate(s.hand);
  var pay = res ? s.curBet * PK_PAY[res] : 0;
  s.res = res; s.phase = "done"; s.lock = false;
  // lower held cards, remove frames
  for (var i = 0; i < 5; i++) {
    if (s.frames[i] !== null) { m.del(s.frames[i]); s.frames[i] = null; }
    if (s.holds[i]) { s.holds[i] = false; var p = pkPos(m, s, i); moveCard(m, s.objs[i], p[0], p[1], PK_Z); }
  }
  if (pay > 0) giveChips(pid, pay);
  seatNote(m, s, pay > s.curBet ? "win" : pay === s.curBet ? "push" : "lose", pay - s.curBet);
  if (PDATA[pid]) {
    msg(pid, "[ " + handStr(s.hand) + " ]  " + (res ? T(pid, "hand_" + res) : T(pid, "pkNoHand")), C_INFO);
    reportResult(pid, s.curBet, pay, "Video Poker " + m.id);
  }
  if (res && PK_PAY[res] >= 25) {
    fxBurst(m, 0, 1.8, 0.3, "#ffd040", 100);
    sfxFanfare(m.origin, true);
    broadcast("[ POKER ] " + playerName(pid) + " made " + STR.en["hand_" + res] + " at " + m.id + "!", "#ffd040");
  } else if (res && PK_PAY[res] >= 2) fxBurst(m, 0, 1.6, 0.3, "#60ff80", 20);
  pkCheckEnd(m);
}

function pkCheckEnd(m) {
  if (!m.roundActive) return;
  for (var i = 0; i < m.round.length; i++) if (m.round[i].phase !== "done") { touchMachineHud(m); return; }
  m.phasePK = "idle";
  tblEndRound(m);
  scheduleTableClear(m, 20000);
}
