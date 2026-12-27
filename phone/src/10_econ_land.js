// ============================================================================
// 10_econ_land.js  -  Land of a company
//   TW_OWN[n][0] is "@<id of the company>" instead of the id of a player, [1] the name of the company. It does not count as land of the president.
//   Everybody in the company builds there and puts up machines. Tax, price and rent go through the account of the company. Half of the price counts for its value (coNet), so also for its stock.
//   The president turns own land into land of the company and back (not back when the company is listed: then it belongs to all shareholders), or lets the company buy.
//   Company closed: the president gets it (listed: it is sold for the shareholders). Bankrupt: auction. Joined: the other company gets it
// ============================================================================
function coLand(p) { var o = p && TW_OWN && TW_OWN[p.n]; return o && /^@/.test(o[0]) ? coOfWho(o[0]) : null; }      // the company that owns it
function coLands(c) { return Object.keys(TW_OWN || {}).filter(function (k) { return TW_OWN[k][0] === "@" + c.id; }).map(twLand).filter(Boolean); }
function coLandWho(who) { var c = /^@/.test(who) && coOfWho(who); return c ? c.o || (coUp(c) || c).o : who; }      // who is told
function coLandFull(pid, c) { return coLands(c).length >= ECO.CO_LAND && !coSay(pid, "A company owns " + ECO.CO_LAND + " pieces of land at most.", "会社の土地は " + ECO.CO_LAND + " つまでです。", "#ff8080"); }
function coLandTo(c, who, name) {                            // all of it gets another owner
  coLands(c).forEach(function (p) { if (!/^@/.test(who)) c.w.forEach(function (q) { ecoShopBack(p, q[0]); }); TW_OWN[p.n][0] = who; TW_OWN[p.n][1] = name; ecoOwnSave(); });
}
function coLandSet(pid, p) {                                 // own land -> land of the company, and back
  var q = coLand(p), c = q || coOf(pid), w = snsWho(pid), o = p && TW_OWN[p.n], no = function (en, jp) { coSay(pid, en, jp, "#ff8080"); return false; };
  if (!twMine(pid, p)) return false;
  if (!c || c.o !== w) return no("Only the president of a company can do this.", "会社の社長だけができます。会社は /company で作れます。");
  if ((rentOf(p) || {}).w) return no("Somebody rents it right now.", "今は借り手がいるためできません。");
  if (q) {
    if (c.l) return no("The land of a listed company belongs to all shareholders.", "上場した会社の土地は株主みんなのものなので、個人には戻せません。");
    if (twCount(pid, p.wild) >= twMost(p.wild, pid)) return no("You have the most land already.", "個人で持てる土地の数が上限です。");
    c.w.forEach(function (m) { ecoShopBack(p, m[0]); }); o[0] = w; o[1] = pname(pid); ownSold(pid, p.n);
  } else { if (coLandFull(pid, c)) return false; ownSold(pid, p.n, true); o[0] = "@" + c.id; o[1] = c.n; o[3] = 0; }
  ownKeep(pid); ecoOwnSave(); ECO_VER++; pSound(pid, "big");
  if (q) coSay(pid, twName(pid, p) + " is yours again.", twName(pid, p) + "を個人の土地に戻しました。", "#80ff90");
  else { coSay(pid, twName(pid, p) + " belongs to " + c.n + " now. Everybody in the company can build here, and the company pays the tax.", twName(pid, p) + "は「" + c.n + "」の土地になりました。社員みんなが建築でき、税金は会社が払います。", "#80ff90"); coTell(c, "New land of the company: " + p.n, "会社の土地が増えました: " + twName(pid, p), pid); }
  return true;
}
