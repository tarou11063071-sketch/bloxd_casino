// ============================================================================
// 10_econ_group.js  -  Groups of companies: subsidiaries, buying a company, joining two into one; the list of players (key G)
//   c.p: id of the parent company (0 = none; a subsidiary has none itself). Founded by the parent: c.o "" = its president leads it. Bought: the old president stays.
//   ECO.SUB_PART of the profit goes to the parent (coSettle). Coins move between the two accounts, never into the wallet of the president
//   c.f: offer to this company ["buy" | "join", id of the other, day]. Good for that day, its president says yes or no
// ============================================================================
function coUp(c) { return c && c.p ? coFind(c.p) : null; }
function coSubs(c) { return coAll().filter(function (q) { return q.p === c.id; }); }
function coGive(c, n) { var u = coUp(c); u.m += n; u.b[0] += n; coSave(u); coTell(u, c.n + " (subsidiary): +" + pfmt(n), "子会社「" + c.n + "」から +" + pfmt(n) + "コイン"); }
function coShare(q) { return Math.ceil(stockPrice("C" + q.id) * ECO.BUY); }      // what the buyer pays for each share
function coCost(q) { return q.l ? coShare(q) * (ECO.SHARES - ECO.FLOAT + q.l.s) : Math.max(ECO.CO_COST, Math.round(coValue(q) * ECO.SHARES * ECO.BUY)); }
function coOffered(c) { var b = c && c.f && c.f[2] === ecoDay() && coFind(c.f[1]); return b ? [c.f[0], b] : null; }
function coCan(c, q, how) {                                  // may c buy q, or take it in? null, or why not
  if (c === q || c.p || q.p && (q.p !== c.id || how === "buy")) return ["Not possible with this company.", "この会社とはできません。"];
  if (coSubs(c).filter(function (x) { return x !== q; }).length + coSubs(q).length + (how === "buy" ? 1 : 0) > ECO.SUBS) return ["At most " + ECO.SUBS + " subsidiaries.", "子会社は " + ECO.SUBS + " 社までです。"];
  if (how === "buy") return c.m < coCost(q) ? ["The account needs " + pfmt(coCost(q)) + " Coins.", "会社のお金が " + pfmt(coCost(q)) + "コイン必要です。"] : null;
  return c.w.length + 1 + q.w.length + (q.o ? 1 : 0) > ECO.CO_MEN ? ["Together you are more than " + ECO.CO_MEN + " people.", "合わせて " + ECO.CO_MEN + " 人をこえるため合併できません。"] : null;
}
function coOffer(pid, c, q, how) {
  var no, p;
  if (!c || !q || c.o !== snsWho(pid)) return false;
  no = coCan(c, q, how) || (coOffered(q) ? ["They have an offer already.", "この会社は、ほかの申し込みに返事をする前です。"] : null);
  if (no) { coSay(pid, no[0], no[1], "#ff8080"); return false; }
  if (q.p === c.id) { coJoinUp(c, q); return true; }         // the own subsidiary: at once
  q.f = [how, c.id, ecoDay()]; coSave(q); coSay(pid, "Offer sent to " + q.n + ". Good for today.", "「" + q.n + "」に申し込みました。今日中に社長が返事をします。", "#80ff90");
  if ((p = snsOnline(q.o))) { coSay(p, c.n + (how === "buy" ? " wants to buy your company for " + pfmt(coCost(q)) + " Coins" : " wants to join with your company") + ": /company > GROUP", "「" + c.n + "」から" + (how === "buy" ? "買収 (" + pfmt(coCost(q)) + "コイン)" : "合併") + "の申し込みです。会社 > グループ で返事をしましょう。", "#80ff90"); pSound(p, "big"); }
  return true;
}
function coReply(pid, q, yes) {
  var f = coOffered(q), c = f && f[1], no, k, one, l;
  if (!f || q.o !== snsWho(pid)) return false;
  if (yes && (no = coCan(c, q, f[0]))) { coSay(pid, no[0], no[1], "#ff8080"); return false; }
  q.f = null; coSave(q);
  if (!yes) { coTell(c, q.n + " said no", "「" + q.n + "」に断られました"); return true; }
  if (f[0] === "join") { coJoinUp(c, q); return true; }
  k = coCost(q); c.m -= k;
  if ((l = q.l)) {                                           // all shares are bought, for more than the price of the market
    one = coShare(q); for (k in l.h) { ecoBoxAdd(k, one * l.h[k][1]); if ((no = snsOnline(k))) coSay(no, q.n + " was bought: +" + pfmt(one * l.h[k][1]) + " Coins (/box)", "「" + q.n + "」が買収され、株は 1株 " + pfmt(one) + "コインで買い取られました (/box)"); }
    ecoBoxAdd(q.o, one * ECO.FOUNDER); ecoFundAdd(one * (ECO.SHARES - ECO.FOUNDER - ECO.FLOAT)); q.m += l.r; xmReport(q, one); q.l = null; delete STOCK_STATE.prices["C" + q.id]; STOCK_STATE.version++;
  } else ecoBoxAdd(q.o, k);
  coSubs(q).forEach(function (x) { x.p = c.id; coSave(x); }); q.p = c.id; coSave(q); coSave(c);
  coTell(q, "The price is in the box of the president (/box)", "買収の代金は、社長の受取ボックスに入りました (/box)"); coNewsAll(c.n + " bought " + q.n, "「" + ecoShort(c) + "」が「" + ecoShort(q) + "」を買収");
  return true;
}
function coJoinUp(c, q) {                                    // q goes into c: people, staff, Coins, subsidiaries
  if (q.l) coUnlist(q);
  c.m += q.m; c.e += q.e; if (q.x && !c.x) c.x = q.x; else if (q.x) ["m", "g"].forEach(function (k) { for (var i in q.x[k]) c.x[k][i] = (c.x[k][i] || 0) + q.x[k][i]; }); q.w.forEach(function (m) { c.w.push(m); }); if (q.o) c.w.push([q.o, q.on, 1, null, 0, q.z[1]]);
  coSubs(q).forEach(function (x) { x.p = c.id; coSave(x); });
  CO.splice(CO.indexOf(q), 1); q.m = 0; coSave(q); coList(); coSave(c); coNewsAll(c.n + " and " + q.n + " are one now", "「" + ecoShort(c) + "」と「" + ecoShort(q) + "」が合併");
}
function coNewsAll(en, jp) { ecoNews(en, jp); onlineIds().forEach(function (p) { coSay(p, en, jp + "しました", "#80ff90"); }); }

// ---- The list of players (key G): work and company of everybody -------------------------------------------------------------
var LB = {};                                                 // { who looks: { l: language, t: { player: what is shown } } }
function lbWork(t) {                                         // [English, Japanese, company]
  var c = coOf(t), j = ecoJobOf(ecoJob(t)), r = !c ? ["Self-employed", "個人事業主"] : c.o === snsWho(t) ? ["President", "社長"] : ["Employee", "会社員"], f = ECO.FUN && PPD[t] ? funRank(t) : null;
  if (f) r = [f[1] + " / " + r[0], f[2] + "・" + r[1]];
  return [r[0] + (j ? " / " + j.en : ""), r[1] + (j ? "・" + j.jp : ""), c ? c.n : "-"];
}
function lbTick(ids) {
  var n = 0, L = ids.filter(function (p) { return !!PPD[p]; }), W = L.map(lbWork);
  L.forEach(function (v) {
    var l = PD(v).lang, B = LB[v];
    if (!B || B.l !== l) { B = LB[v] = { l: l, t: {} }; pOpt(v, "lobbyLeaderboardInfo", { name: { displayName: tl(v, "Name", "名前"), sortPriority: 0 }, work: { displayName: tl(v, "Job", "職業"), sortPriority: 1 }, firm: { displayName: tl(v, "Company", "所属会社"), sortPriority: 2 } }); }
    L.forEach(function (t, i) {
      var w = tl(v, W[i][0], W[i][1]), k = w + "|" + W[i][2];
      if (B.t[t] === k || n > 60) return;
      n++; B.t[t] = k; pEnt(v, t, "lobbyLeaderboardValues", { work: w, firm: W[i][2] });
    });
  });
}
function lbLeave(pid) { delete LB[pid]; for (var v in LB) delete LB[v].t[pid]; }
