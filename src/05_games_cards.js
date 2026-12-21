// ============================================================================
// 05_games_cards.js  -  Blackjack / High & Low / Video Poker
// ============================================================================

// Common: abort a single-player round (owner left / machine removed)
function abortCardRound(m) {
  m.queue = [];
  m.roundActive = false;
  m.release();
  if (m.clearAll) m.clearAll();
  touchMachineHud(m);
}

// Clear table meshes some seconds after a round when nobody starts a new one
function scheduleTableClear(m, ms) {
  var token = (m.clearToken || 0) + 1;
  m.clearToken = token;
  m.after(ms, function () {
    if (m.clearToken === token && !m.roundActive && m.clearAll) m.clearAll();
  });
}

// Owner check for in-round buttons
function ownerOnly(m, pid) {
  if (!m.roundActive) return false;
  if (m.owner !== pid) { msgT(pid, C_LOSE, "busy", playerName(m.owner)); return false; }
  if (m.busy()) return false;
  m.lastAct = Date.now();
  return true;
}

// Row layout: x positions for n upright cards
function rowX(i, n, maxW) {
  var sp = Math.min(CARD_W + 0.06, (maxW - CARD_W) / Math.max(1, n - 1));
  return (i - (n - 1) / 2) * sp;
}

// ============================================================================
// BLACKJACK
// ----------------------------------------------------------------------------
// 6-deck shoe (reshuffled below 60 cards), dealer stands on all 17,
// Blackjack pays 3:2, double on any first two cards, no split,
// dealer peeks for Blackjack when showing A or 10.
// RTP with basic strategy ~ 99.0% (house edge ~0.4% + ~0.6% for no split).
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
  addBetButtons(m, 0.62, y, z, 0.27, simpleBetSelect(m));

  m.shoe = newDeck(6);
  m.pHand = []; m.dHand = []; m.pObjs = []; m.dObjs = [];
  m.holeHidden = false;
  m.phaseBJ = "idle";
  m.clearAll = function () {
    eraseCards(m, m.pObjs); eraseCards(m, m.dObjs);
    m.pHand = []; m.dHand = [];
  };
  m.tick = function (now) {
    if (m.roundActive && m.phaseBJ === "player" && !m.busy() && now - m.lastAct > CONFIG.IDLE_TIMEOUT_MS) {
      bjStand(m, m.owner);
    }
  };
  m.onPlayerLeave = function (pid) { if (m.owner === pid && m.roundActive) abortCardRound(m); };
  m.onDestroy = function () { m.queue = []; };
  m.hudLines = function (pid) {
    var L = [T(pid, "game") + ": " + T(pid, "bjName") + " (" + m.id + ")",
             T(pid, "bet") + ": " + (m.roundActive ? m.curBet : m.bet())];
    if (m.dHand.length) {
      var dv = m.holeHidden ? bjValue([m.dHand[0]]).total + " + ?" : String(bjValue(m.dHand).total);
      var dh = m.holeHidden ? cardLabel(m.dHand[0]) + " ??" : handStr(m.dHand);
      L.push(T(pid, "bjDealer") + ": " + dh + " = " + dv);
    }
    if (m.pHand.length) L.push(T(pid, "bjYou") + ": " + handStr(m.pHand) + " = " + bjValue(m.pHand).total);
    if (!m.roundActive) L.push(T(pid, "bjPressDeal"));
    return L;
  };
}

function bjDraw(m) {
  if (m.shoe.length < 60) m.shoe = newDeck(6);
  return m.shoe.pop();
}

function bjLayout(m, who) {
  var objs = who === "p" ? m.pObjs : m.dObjs;
  var y = who === "p" ? BJ_PLAYER_Y : BJ_DEALER_Y;
  var z = who === "p" ? BJ_PLAYER_Z : BJ_DEALER_Z;
  for (var i = 0; i < objs.length; i++) moveCard(m, objs[i], rowX(i, objs.length, BJ_ROW_W), y, z);
}

function bjAddCard(m, who, faceUp) {
  var card = bjDraw(m);
  var hand = who === "p" ? m.pHand : m.dHand;
  var objs = who === "p" ? m.pObjs : m.dObjs;
  hand.push(card);
  var n = objs.length + 1;
  var y = who === "p" ? BJ_PLAYER_Y : BJ_DEALER_Y;
  var z = who === "p" ? BJ_PLAYER_Z : BJ_DEALER_Z;
  objs.push(drawCard(m, card, rowX(n - 1, n, BJ_ROW_W), y, z, faceUp));
  bjLayout(m, who);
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

function bjDeal(m, pid) {
  if (m.roundActive) {
    if (m.owner !== pid) msgT(pid, C_LOSE, "busy", playerName(m.owner));
    return;
  }
  if (m.owner !== null && m.owner !== pid) { msgT(pid, C_LOSE, "busy", playerName(m.owner)); return; }
  var bet = m.bet();
  if (!takeChips(pid, bet)) { msgT(pid, C_LOSE, "noChips"); return; }
  m.queue = [];
  m.clearAll();
  m.owner = pid; m.lastAct = Date.now();
  m.roundActive = true;
  m.curBet = bet;
  m.phaseBJ = "deal";
  m.holeHidden = true;
  m.after(0, function () { bjAddCard(m, "p", true); });
  m.after(350, function () { bjAddCard(m, "d", true); });
  m.after(700, function () { bjAddCard(m, "p", true); });
  m.after(1050, function () { bjAddCard(m, "d", false); });
  m.after(1400, function () { bjCheckInitial(m); });
}

function bjCheckInitial(m) {
  var up = m.dHand[0];
  var pBJ = isBlackjack(m.pHand), dBJ = isBlackjack(m.dHand);
  var peek = (up.r === 1 || up.r >= 10);
  if (peek && dBJ) {
    bjRevealHole(m);
    msgT(m.owner, C_INFO, "bjDealerBj");
    bjEnd(m, pBJ ? m.curBet : 0);
    return;
  }
  if (pBJ) {
    bjRevealHole(m);
    msgT(m.owner, C_WIN, "bjBlackjack");
    fxBurst(m, 0, 1.5, 0.2, "#ffd040", 50);
    bjEnd(m, Math.floor(m.curBet * 2.5));          // 3:2
    return;
  }
  m.phaseBJ = "player";
  m.lastAct = Date.now();
  touchMachineHud(m);
}

function bjHit(m, pid) {
  if (!ownerOnly(m, pid) || m.phaseBJ !== "player") return;
  bjAddCard(m, "p", true);
  var v = bjValue(m.pHand).total;
  if (v > 21) {
    m.phaseBJ = "done";
    msgT(pid, C_LOSE, "bjBust");
    m.after(500, function () { bjRevealHole(m); bjEnd(m, 0); });
  } else if (v === 21) {
    m.phaseBJ = "dealer";
    m.after(400, function () { bjDealerPlay(m); });
  }
}

function bjStand(m, pid) {
  if (!ownerOnly(m, pid) || m.phaseBJ !== "player") return;
  m.phaseBJ = "dealer";
  bjDealerPlay(m);
}

function bjDouble(m, pid) {
  if (!ownerOnly(m, pid) || m.phaseBJ !== "player") return;
  if (m.pHand.length !== 2) { msgT(pid, C_LOSE, "bjNoDouble"); return; }
  if (!takeChips(pid, m.curBet)) { msgT(pid, C_LOSE, "noChips"); return; }
  m.curBet *= 2;
  m.phaseBJ = "dealer";
  bjAddCard(m, "p", true);
  if (bjValue(m.pHand).total > 21) {
    msgT(pid, C_LOSE, "bjBust");
    m.after(500, function () { bjRevealHole(m); bjEnd(m, 0); });
  } else {
    m.after(500, function () { bjDealerPlay(m); });
  }
}

function bjDealerPlay(m) {
  bjRevealHole(m);
  var step = function () {
    if (!m.roundActive) return;
    if (bjValue(m.dHand).total < 17) {
      bjAddCard(m, "d", true);
      m.after(650, step);
    } else {
      var p = bjValue(m.pHand).total, d = bjValue(m.dHand).total;
      var pay = 0;
      if (d > 21 || p > d) pay = m.curBet * 2;
      else if (p === d) pay = m.curBet;
      if (d > 21) msgT(m.owner, C_WIN, "bjBust");
      bjEnd(m, pay);
    }
  };
  m.after(650, step);
}

function bjEnd(m, payout) {
  var pid = m.owner;
  m.phaseBJ = "idle";
  m.roundActive = false;
  if (payout > 0) giveChips(pid, payout);
  if (PDATA[pid]) {
    msg(pid, T(pid, "bjYou") + " " + bjValue(m.pHand).total + "  vs  " + T(pid, "bjDealer") + " " + bjValue(m.dHand).total, C_INFO);
    reportResult(pid, m.curBet, payout, "Blackjack " + m.id);
    if (payout > m.curBet) { fxBurst(m, 0, 1.5, 0.3, "#60ff80", 25); sfxFanfare(m.origin, false); }
  }
  m.release();
  touchMachineHud(m);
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
// ============================================================================
var HL_MAX_STREAK = 10;
var HL_BASE_X = -0.35, HL_NEXT_X = 0.35, HL_Y = 1.28, HL_Z = 0.05;

function hlVal(c) { return c.r === 1 ? 14 : c.r; }
function hlMult(m, dir) {
  var v = hlVal(m.base);
  var wins = dir === "HIGH" ? 14 - v : v - 2;
  if (wins <= 0) return 0;
  var E = (m.streak === 0) ? 0.96 : 0.995;
  return E * 12 / wins;
}

function buildHighLow(m) {
  m.box(0, 0.45, 0, 3.0, 0.9, 1.6, COL.WOOD);
  m.box(0, 0.93, 0.05, 2.8, 0.06, 1.4, COL.FELT);
  m.box(0, 1.5, -0.6, 2.6, 1.1, 0.1, COL.WOOD_DARK);                  // backboard
  m.box(0, 2.08, -0.6, 2.6, 0.06, 0.14, COL.GOLD);
  tableRail(m, 2.8, 1.4, 1.0, 0.05);
  drawGlyphs(m, "HLo", 0, 1.45, -0.54, 1.1, COL.GOLD);   // "HLo" (Hi-Lo)
  m.furn(-1, 0, 2, CONFIG.FURN.STOOL); m.furn(1, 0, 2, CONFIG.FURN.STOOL);
  m.furn(0, 0, 2, CONFIG.FURN.CARPET);
  m.box(0, 0.98, HL_Z - 0.1, 1.4, 0.04, 0.24, COL.WOOD_DARK);           // card rail
  // streak lamps (dim bases)
  m.lamps = [];
  for (var i = 0; i < HL_MAX_STREAK; i++) m.box(-0.9 + i * 0.2, 1.85, -0.54, 0.12, 0.12, 0.03, "#3a3020");

  var y = 1.0, z = 0.62;
  m.button(-1.05, y, z, 0.32, 0.08, 0.24, COL.BTN_BLUE, "START", function (pid) { hlStart(m, pid); });
  m.button(-0.65, y, z, 0.32, 0.08, 0.24, COL.BTN_GREEN, "HIGH", function (pid) { hlGuess(m, pid, "HIGH"); });
  m.button(-0.25, y, z, 0.32, 0.08, 0.24, COL.BTN_RED, "LOW", function (pid) { hlGuess(m, pid, "LOW"); });
  m.button(0.17, y, z, 0.36, 0.08, 0.24, COL.BTN_GOLD, "CASH OUT", function (pid) { hlCashOut(m, pid); });
  addBetButtons(m, 0.6, y, z, 0.26, simpleBetSelect(m));

  m.baseObj = null; m.nextObj = null; m.base = null;
  m.streak = 0; m.pot = 0;
  m.clearAll = function () {
    eraseCard(m, m.baseObj); eraseCard(m, m.nextObj);
    m.baseObj = null; m.nextObj = null;
    m.delList(m.lamps);
  };
  m.tick = function (now) {
    if (m.roundActive && !m.busy() && now - m.lastAct > CONFIG.IDLE_TIMEOUT_MS) {
      if (m.streak > 0) hlCashOut(m, m.owner);
      else { giveChips(m.owner, m.curBet); abortCardRound(m); }
    }
  };
  m.onPlayerLeave = function (pid) { if (m.owner === pid && m.roundActive) abortCardRound(m); };
  m.hudLines = function (pid) {
    var L = [T(pid, "game") + ": " + T(pid, "hlName") + " (" + m.id + ")",
             T(pid, "bet") + ": " + (m.roundActive ? m.curBet : m.bet())];
    if (m.roundActive && m.base) {
      L.push(T(pid, "hlPot") + ": " + fmtNum(Math.floor(m.pot)) + "   " + T(pid, "hlStreak") + ": " + m.streak + "/" + HL_MAX_STREAK);
      L.push("Card: " + cardLabel(m.base));
      var hm = hlMult(m, "HIGH"), lm = hlMult(m, "LOW");
      L.push("HIGH " + (hm ? "x" + hm.toFixed(2) : "-") + "  /  LOW " + (lm ? "x" + lm.toFixed(2) : "-"));
    } else L.push(T(pid, "hlPressStart"));
    return L;
  };
}

function hlStart(m, pid) {
  if (m.roundActive) {
    if (m.owner !== pid) msgT(pid, C_LOSE, "busy", playerName(m.owner));
    return;
  }
  var bet = m.bet();
  if (!takeChips(pid, bet)) { msgT(pid, C_LOSE, "noChips"); return; }
  m.queue = [];
  m.clearAll();
  m.owner = pid; m.lastAct = Date.now();
  m.roundActive = true;
  m.curBet = bet; m.pot = bet; m.streak = 0;
  m.base = randomCard();
  m.baseObj = drawCard(m, m.base, HL_BASE_X, HL_Y, HL_Z, true);
  m.nextObj = drawCard(m, null, HL_NEXT_X, HL_Y, HL_Z, false);
  touchMachineHud(m);
}

function hlGuess(m, pid, dir) {
  if (!ownerOnly(m, pid)) return;
  var mult = hlMult(m, dir);
  if (mult <= 0) { msgT(pid, C_LOSE, dir === "HIGH" ? "hlCantHigh" : "hlCantLow"); return; }
  var next = randomCard();
  eraseCard(m, m.nextObj);
  m.nextObj = drawCard(m, next, HL_NEXT_X, HL_Y, HL_Z, true);
  sfxTo(pid, "card", 0.6, 1.25);
  m.after(700, function () {
    var a = hlVal(m.base), b = hlVal(next);
    if (a === b) {
      msgT(pid, C_INFO, "hlTie");
    } else if ((dir === "HIGH" && b > a) || (dir === "LOW" && b < a)) {
      m.pot = m.pot * mult;
      m.streak++;
      var lamp = m.box(-0.9 + (m.streak - 1) * 0.2, 1.85, -0.52, 0.13, 0.13, 0.03, COL.LAMP_ON, { emissive: COL.LAMP_ON });
      if (lamp !== null) m.lamps.push(lamp);
      msgT(pid, C_WIN, "hlCorrect", fmtNum(Math.floor(m.pot)), mult.toFixed(2));
      fxBurst(m, HL_NEXT_X, 1.5, HL_Z + 0.2, "#60ff80", 12);
    } else {
      msgT(pid, C_LOSE, "hlWrong");
      hlEnd(m, 0);
      return;
    }
    if (m.streak >= HL_MAX_STREAK) {
      msgT(pid, C_INFO, "hlMax");
      hlEnd(m, Math.floor(m.pot));
      return;
    }
    // slide revealed card to the base slot, deal a new face-down card
    m.after(450, function () {
      eraseCard(m, m.baseObj);
      moveCard(m, m.nextObj, HL_BASE_X, HL_Y, HL_Z);
      m.baseObj = m.nextObj;
      m.base = next;
      m.nextObj = drawCard(m, null, HL_NEXT_X, HL_Y, HL_Z, false);
      m.lastAct = Date.now();
      touchMachineHud(m);
    });
    touchMachineHud(m);
  });
}

function hlCashOut(m, pid) {
  if (!ownerOnly(m, pid)) return;
  if (m.streak < 1) { msgT(pid, C_LOSE, "hlNeedGuess"); return; }
  hlEnd(m, Math.floor(m.pot));
}

function hlEnd(m, payout) {
  var pid = m.owner;
  m.queue = [];
  m.roundActive = false;
  if (payout > 0) giveChips(pid, payout);
  if (PDATA[pid]) reportResult(pid, m.curBet, payout, "High&Low " + m.id);
  if (payout >= m.curBet * 5) { fxBurst(m, 0, 1.6, 0.2, "#ffd040", 60); sfxFanfare(m.origin, true); }
  m.release();
  touchMachineHud(m);
  scheduleTableClear(m, 12000);
}

// ============================================================================
// VIDEO POKER  (Jacks or Better, 1 deck, fresh shuffle each hand)
// ----------------------------------------------------------------------------
// Pays (total return x bet):
//   Royal Flush 250 / Straight Flush 50 / Four of a Kind 25 / Full House 9
//   Flush 6 / Straight 4 / Three of a Kind 3 / Two Pair 2 / Jacks or Better 1
// This is the "9/6" table with a 250x royal. RTP with optimal strategy
// ~ 98.2% (9/6 full-pay with 800x royal is 99.54%; the lower royal costs ~1.3%).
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

  var y = 1.0, z = 0.6;
  m.button(-1.1, y, z, 0.34, 0.08, 0.24, COL.BTN_BLUE, "DEAL", function (pid) { pkDeal(m, pid); });
  m.button(-0.68, y, z, 0.34, 0.08, 0.24, COL.BTN_GREEN, "DRAW", function (pid) { pkDraw(m, pid); });
  addBetButtons(m, 0.55, y, z, 0.28, simpleBetSelect(m));

  m.hand = []; m.objs = [null, null, null, null, null]; m.holds = [false, false, false, false, false];
  m.frames = [null, null, null, null, null];
  m.phasePK = "idle";
  m.lastHand = null;
  m.clearAll = function () {
    for (var i = 0; i < 5; i++) {
      eraseCard(m, m.objs[i]); m.objs[i] = null;
      if (m.frames[i] !== null) { m.del(m.frames[i]); m.frames[i] = null; }
      m.holds[i] = false;
    }
    m.hand = [];
  };
  m.tick = function (now) {
    if (m.roundActive && m.phasePK === "hold" && !m.busy() && now - m.lastAct > CONFIG.IDLE_TIMEOUT_MS) pkDraw(m, m.owner);
  };
  m.onPlayerLeave = function (pid) { if (m.owner === pid && m.roundActive) abortCardRound(m); };
  m.hudLines = function (pid) {
    var L = [T(pid, "game") + ": " + T(pid, "pkName") + " (" + m.id + ")",
             T(pid, "bet") + ": " + (m.roundActive ? m.curBet : m.bet())];
    if (m.hand.length === 5) {
      var s = [];
      for (var i = 0; i < 5; i++) s.push(cardLabel(m.hand[i]) + (m.holds[i] ? "*" : ""));
      L.push(s.join(" "));
    }
    if (m.phasePK === "hold") L.push(T(pid, "pkHoldHint"));
    if (m.lastHand !== null && !m.roundActive) L.push(T(pid, "pkHand") + ": " + (m.lastHand ? T(pid, "hand_" + m.lastHand) : T(pid, "pkNoHand")));
    L.push("RF 250 SF 50 4K 25 FH 9 FL 6");
    L.push("ST 4 3K 3 2P 2 JJ+ 1");
    return L;
  };
}

function pkCardY(m, i) { return PK_Y + (m.holds[i] ? PK_HOLD_UP : 0); }

function pkDrawCardObj(m, i) {
  m.objs[i] = drawCard(m, m.hand[i], PK_X[i], pkCardY(m, i), PK_Z, true,
    cardLongLabel(m.hand[i]) + "  [ HOLD ]", function (pid) { pkToggle(m, pid, i); });
}

function pkDeal(m, pid) {
  if (m.roundActive) {
    if (m.owner !== pid) msgT(pid, C_LOSE, "busy", playerName(m.owner));
    else msgT(pid, C_INFO, "pkHoldHint");
    return;
  }
  var bet = m.bet();
  if (!takeChips(pid, bet)) { msgT(pid, C_LOSE, "noChips"); return; }
  m.queue = [];
  m.clearAll();
  m.owner = pid; m.lastAct = Date.now();
  m.roundActive = true;
  m.curBet = bet;
  m.lastHand = null;
  m.deck = newDeck(1);
  m.phasePK = "deal";
  for (var i = 0; i < 5; i++) m.hand.push(m.deck.pop());
  for (var j = 0; j < 5; j++) {
    (function (k) { m.after(140 * k, function () { pkDrawCardObj(m, k); sfxTo(pid, "card", 0.6, 1.25); }); })(j);
  }
  m.after(750, function () {
    m.phasePK = "hold";
    m.lastAct = Date.now();
    var pre = pkEvaluate(m.hand);
    if (PDATA[pid]) msg(pid, T(pid, "pkHoldHint") + (pre ? "  (" + T(pid, "hand_" + pre) + ")" : ""), C_SYS);
    touchMachineHud(m);
  });
  touchMachineHud(m);
}

function pkToggle(m, pid, i) {
  if (!m.roundActive || m.phasePK !== "hold") return;
  if (!ownerOnly(m, pid)) return;
  m.holds[i] = !m.holds[i];
  moveCard(m, m.objs[i], PK_X[i], pkCardY(m, i), PK_Z);
  if (m.holds[i]) {
    m.frames[i] = m.box(PK_X[i], pkCardY(m, i), PK_Z - CARD_D - 0.015, CARD_W + 0.09, CARD_H + 0.09, 0.02, COL.HOLD, { emissive: COL.HOLD });
  } else if (m.frames[i] !== null) {
    m.del(m.frames[i]); m.frames[i] = null;
  }
  sfxTo(pid, "card", 0.6, 1.25);
  touchMachineHud(m);
}

function pkDraw(m, pid) {
  if (!ownerOnly(m, pid) || m.phasePK !== "hold") return;
  m.phasePK = "draw";
  var delay = 0;
  for (var i = 0; i < 5; i++) {
    if (m.holds[i]) continue;
    eraseCard(m, m.objs[i]); m.objs[i] = null;
    m.hand[i] = m.deck.pop();
    (function (k, d) { m.after(250 + d, function () { pkDrawCardObj(m, k); sfxTo(pid, "card", 0.6, 1.25); }); })(i, delay);
    delay += 140;
  }
  m.after(450 + delay, function () { pkFinish(m); });
  touchMachineHud(m);
}

function pkFinish(m) {
  var pid = m.owner;
  var res = pkEvaluate(m.hand);
  var pay = res ? m.curBet * PK_PAY[res] : 0;
  m.lastHand = res;
  m.phasePK = "idle";
  m.roundActive = false;
  // lower held cards, remove frames
  for (var i = 0; i < 5; i++) {
    if (m.frames[i] !== null) { m.del(m.frames[i]); m.frames[i] = null; }
    if (m.holds[i]) { m.holds[i] = false; moveCard(m, m.objs[i], PK_X[i], PK_Y, PK_Z); }
  }
  if (pay > 0) giveChips(pid, pay);
  if (PDATA[pid]) {
    msg(pid, "[ " + handStr(m.hand) + " ]  " + (res ? T(pid, "hand_" + res) : T(pid, "pkNoHand")), C_INFO);
    reportResult(pid, m.curBet, pay, "Video Poker " + m.id);
  }
  if (res && PK_PAY[res] >= 25) {
    fxBurst(m, 0, 1.8, 0.3, "#ffd040", 100);
    sfxFanfare(m.origin, true);
    broadcast("[ POKER ] " + playerName(pid) + " made " + STR.en["hand_" + res] + " at " + m.id + "!", "#ffd040");
  } else if (res && PK_PAY[res] >= 2) fxBurst(m, 0, 1.6, 0.3, "#60ff80", 20);
  m.release();
  touchMachineHud(m);
  scheduleTableClear(m, 20000);
}
