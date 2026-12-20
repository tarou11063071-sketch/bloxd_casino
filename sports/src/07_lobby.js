// ============================================================================
// 07_lobby.js  -  Recruiting players for a table (/recruit)
// ----------------------------------------------------------------------------
//   /recruit        the owner opens the nearest own table to other players (told to everyone)
//   /recruit_stop   close recruiting
//   /leave_sport    leave a table you joined
// While a table recruits, another player right clicks it (standing near) to join.
// Ping pong: up to 2 (1v1). Billiards / bowling / darts: up to 4, played in turns.
// With 1 player every game works as before (solo).
// ============================================================================
var LB_CONFIG = { MAX: { pingpong: 2, billiards: 4, bowling: 4, darts: 4 } };

SP_STR.en.lbSport_pingpong = "PING PONG"; SP_STR.jp.lbSport_pingpong = "卓球";
SP_STR.en.lbSport_billiards = "BILLIARDS"; SP_STR.jp.lbSport_billiards = "ビリヤード";
SP_STR.en.lbSport_bowling = "BOWLING"; SP_STR.jp.lbSport_bowling = "ボウリング";
SP_STR.en.lbSport_darts = "DARTS"; SP_STR.jp.lbSport_darts = "ダーツ";
SP_STR.en.lbRecruit = "[ SPORTS ] {0} is looking for players: {1} ({2}/{3}). Go to the table and right click it to join.";
SP_STR.jp.lbRecruit = "[ スポーツ ] {0} さんが {1} の参加者を募集中 ({2}/{3})。台に行って右クリックで参加!";
SP_STR.en.lbNoTable = "You have no table nearby. Place one first (/pingpong /billiards /bowling /darts).";
SP_STR.jp.lbNoTable = "近くに自分の台がありません。先に台を置いてください (/pingpong /billiards /bowling /darts)。";
SP_STR.en.lbFull = "[ SPORTS ] {0}: the table is full.";
SP_STR.jp.lbFull = "[ スポーツ ] {0}: 満員です。";
SP_STR.en.lbClosed = "[ SPORTS ] {0}: recruiting closed ({1} players).";
SP_STR.jp.lbClosed = "[ スポーツ ] {0}: 募集を締め切りました ({1} 人)。";
SP_STR.en.lbJoin = "[ SPORTS ] {0} joined {1} ({2}/{3}).";
SP_STR.jp.lbJoin = "[ スポーツ ] {0} さんが {1} に参加しました ({2}/{3})。";
SP_STR.en.lbLeft = "[ SPORTS ] {0} left {1}.";
SP_STR.jp.lbLeft = "[ スポーツ ] {0} さんが {1} から抜けました。";
SP_STR.en.lbNotIn = "You have not joined a table. (The owner removes a table with /remove_sport)";
SP_STR.jp.lbNotIn = "参加している台がありません。(台の持ち主は /remove_sport で撤去)";
SP_STR.en.lbTurn = "[ SPORTS ] {0}'s turn.";
SP_STR.jp.lbTurn = "[ スポーツ ] {0} さんの番です。";
SP_STR.en.lbYourTurn = "[ SPORTS ] Your turn!";
SP_STR.jp.lbYourTurn = "[ スポーツ ] あなたの番です!";
SP_STR.en.lbWait = "It is {0}'s turn.";
SP_STR.jp.lbWait = "今は {0} さんの番です。";
SP_STR.en.lbResult = "[ SPORTS ] Result: {0}";
SP_STR.jp.lbResult = "[ スポーツ ] 結果: {0}";
SP_STR.en.lbHudPlayers = "Players {0}/{1}{2}";
SP_STR.jp.lbHudPlayers = "参加 {0}/{1}{2}";
SP_STR.en.lbHudOpen = "  (recruiting)";
SP_STR.jp.lbHudOpen = "  (募集中)";
SP_STR.en.lbHudTurn = "Turn: {0}";
SP_STR.jp.lbHudTurn = "番: {0}";
SP_STR.en.help3 = "Group play: /recruit (owner, near your table)  /recruit_stop  /leave_sport. Others right click the table to join.";
SP_STR.jp.help3 = "みんなで遊ぶ: /recruit (持ち主が台の近くで)  /recruit_stop  /leave_sport。ほかの人は台を右クリックで参加。";

function spLobby(t) { return t.lobby || (t.lobby = { open: false, players: [t.owner], turn: 0 }); }
function spLobbyMulti(t) { return !!t.lobby && t.lobby.players.length > 1; }
function spLobbyMax(t) { return LB_CONFIG.MAX[t.type] || 4; }
function spLobbyIn(t, pid) { return spLobby(t).players.indexOf(pid) >= 0; }
function spLobbyTurnPid(t) { var L = spLobby(t); return L.players[L.turn % L.players.length]; }
function spSportName(pid, t) { return spT(pid, "lbSport_" + t.type); }
// Message to every player of the table (and the owner)
function spLobbyTell(t, color, key) {
  var L = spLobby(t), rest = Array.prototype.slice.call(arguments, 3);
  for (var i = 0; i < L.players.length; i++) spMsgT.apply(null, [L.players[i], color, key].concat(rest));
}
// May pid play now? Solo: anyone (as before). Group: only a member, and in turn games only on their turn.
// Tells the waiting member whose turn it is. Returns true / false.
function spLobbyCanAct(t, pid, turnBased) {
  if (!spLobbyMulti(t)) return true;
  if (!spLobbyIn(t, pid)) return false;
  if (!turnBased) return true;
  var cur = spLobbyTurnPid(t);
  if (cur === pid) return true;
  spMsgT(pid, SPC_LOSE, "lbWait", spName(cur));
  return false;
}
// Next player whose `done(pid)` is false. Returns the pid, or null when everyone is done.
function spLobbyNext(t, done) {
  var L = spLobby(t), n = L.players.length;
  for (var k = 1; k <= n; k++) {
    var idx = (L.turn + k) % n;
    if (!done || !done(L.players[idx])) { L.turn = idx; spLobbyAnnounceTurn(t); return L.players[idx]; }
  }
  return null;
}
function spLobbyAnnounceTurn(t) {
  if (!spLobbyMulti(t)) return;
  var cur = spLobbyTurnPid(t), L = spLobby(t);
  for (var i = 0; i < L.players.length; i++) {
    if (L.players[i] === cur) spMsgT(cur, SPC_WIN, "lbYourTurn");
    else spMsgT(L.players[i], SPC_INFO, "lbTurn", spName(cur));
  }
  for (var j = 0; j < L.players.length; j++) spP(L.players[j]).hud = null;
}
// list = [[pid, score], ...]; high = true when a higher score wins
function spLobbyResult(t, list, high) {
  list.sort(function (a, b) { return high ? b[1] - a[1] : a[1] - b[1]; });
  var parts = [];
  for (var i = 0; i < list.length; i++) parts.push((i + 1) + ". " + spName(list[i][0]) + " " + list[i][1]);
  spLobbyTell(t, SPC_WIN, "lbResult", parts.join("   "));
}

function spLobbyOwnedNearest(pid) {
  var own = SP_OWNED[pid], p = spPos(pid), best = null, bd = 1e9;
  if (!own || !p) return null;
  for (var type in own) {
    var t = SP_TABLES[own[type]];
    if (!t) continue;
    var dx = t.fr.ox - p[0], dz = t.fr.oz - p[2], d = dx * dx + dz * dz;
    if (d < bd) { bd = d; best = t; }
  }
  return bd <= 40 * 40 ? best : null;
}
function spLobbyRecruit(pid) {
  var t = spLobbyOwnedNearest(pid);
  if (!t) { spMsgT(pid, SPC_LOSE, "lbNoTable"); return; }
  var L = spLobby(t), max = spLobbyMax(t);
  if (L.players.length >= max) { spMsgT(pid, SPC_LOSE, "lbFull", spSportName(pid, t)); return; }
  L.open = true;
  var ids = spPlayerIds();
  for (var i = 0; i < ids.length; i++) spMsgT(ids[i], SPC_WIN, "lbRecruit", spName(pid), spSportName(ids[i], t), L.players.length, max);
}
function spLobbyStop(pid) {
  var t = spLobbyOwnedNearest(pid);
  if (!t) { spMsgT(pid, SPC_LOSE, "lbNoTable"); return; }
  var L = spLobby(t);
  L.open = false;
  for (var i = 0; i < L.players.length; i++) spMsgT(L.players[i], SPC_SYS, "lbClosed", spSportName(L.players[i], t), L.players.length);
}
// Right click near a recruiting table by a non member: join. Returns true when it joined.
function spLobbyTryJoin(pid) {
  spP(pid).pos = spPos(pid);                                 // fresh position (the scan cache may be old)
  for (var id in SP_TABLES) {
    var t = SP_TABLES[id], def = SP_TYPES[t.type];
    if (!t.lobby || !t.lobby.open || spLobbyIn(t, pid) || !def.near || !def.near(t, pid)) continue;
    var L = t.lobby, max = spLobbyMax(t);
    if (L.players.length >= max) { spMsgT(pid, SPC_LOSE, "lbFull", spSportName(pid, t)); return true; }
    L.players.push(pid);
    if (def.item) {
      var it = spGiveItem(pid, def.item.ITEM_TYPES, def.item.ITEM_NAME);
      if (it && def.gotKey) spMsgT(pid, SPC_SYS, def.gotKey, it);
    }
    for (var i = 0; i < L.players.length; i++) spMsgT(L.players[i], SPC_WIN, "lbJoin", spName(pid), spSportName(L.players[i], t), L.players.length, max);
    if (L.players.length >= max) {
      L.open = false;
      for (var j = 0; j < L.players.length; j++) spMsgT(L.players[j], SPC_SYS, "lbClosed", spSportName(L.players[j], t), L.players.length);
    }
    L.turn = 0;
    if (def.onLobby) spSafe(function () { def.onLobby(t); }, null);    // new game with the new players
    spLobbyAnnounceTurn(t);
    return true;
  }
  return false;
}
// pid leaves every table it joined (not its own). Returns how many.
function spLobbyLeave(pid, quiet) {
  var n = 0;
  for (var id in SP_TABLES) {
    var t = SP_TABLES[id], L = t.lobby;
    if (!L || t.owner === pid) continue;
    var i = L.players.indexOf(pid);
    if (i < 0) continue;
    var wasTurn = spLobbyTurnPid(t) === pid;
    L.players.splice(i, 1);
    if (i < L.turn) L.turn--;
    L.turn = L.turn % L.players.length;
    n++;
    for (var k = 0; k < L.players.length; k++) spMsgT(L.players[k], SPC_SYS, "lbLeft", spName(pid), spSportName(L.players[k], t));
    if (!quiet) spMsgT(pid, SPC_SYS, "lbLeft", spName(pid), spSportName(pid, t));
    var def = SP_TYPES[t.type];
    if (def.onLobby) spSafe(function () { def.onLobby(t); }, null);
    else if (wasTurn) spLobbyAnnounceTurn(t);
  }
  return n;
}
// Extra HUD lines of a group table
function spLobbyHud(t, pid) {
  var L = t.lobby;
  if (!L || (!L.open && L.players.length < 2)) return [];
  var out = [spT(pid, "lbHudPlayers", L.players.length, spLobbyMax(t), L.open ? spT(pid, "lbHudOpen") : "")];
  if (L.players.length > 1 && t.type !== "pingpong") out.push(spT(pid, "lbHudTurn", spLobbyTurnPid(t) === pid ? spT(pid, "ppYou") : spName(spLobbyTurnPid(t))));
  return out;
}

// ---- Per game hooks ------------------------------------------------------------
SP_TYPES.pingpong.near = function (t, pid) {
  var L = spLocalOf(t, pid);
  return !!L && Math.abs(L[0]) < 6 && L[1] > -5 && L[1] < PP_LEN + 5;
};
SP_TYPES.pingpong.item = PP_CONFIG; SP_TYPES.pingpong.gotKey = "ppGot";
SP_TYPES.pingpong.onLobby = function (t) {
  var pp = t.pp, L = t.lobby;
  pp.p2 = L.players.length > 1 ? L.players[1] : null;
  pp.score = [0, 0]; pp.server = 0; pp.rally = 0; pp.shot = null; pp.state = "serve"; pp.stateAt = Date.now();
};

SP_TYPES.billiards.near = function (t, pid) { return blNear(t, pid, BL_CONFIG.REACH); };
SP_TYPES.billiards.item = BL_CONFIG; SP_TYPES.billiards.gotKey = "blGot";
SP_TYPES.billiards.onLobby = function (t) { blRack(t); };

SP_TYPES.bowling.near = function (t, pid) { return bwOnLane(t, pid); };
SP_TYPES.bowling.item = BW_CONFIG; SP_TYPES.bowling.gotKey = "bwGot";
SP_TYPES.bowling.onLobby = function (t) { bwReset(t); };

SP_TYPES.darts.near = function (t, pid) { return dtNear(t, pid); };
SP_TYPES.darts.item = DT_CONFIG; SP_TYPES.darts.gotKey = "dtGot";
SP_TYPES.darts.onLobby = function (t) { dtNewGame(t); };
