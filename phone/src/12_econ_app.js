// ============================================================================
// 12_econ_app.js  -  App "Town Life": the next goal and everything of the economy (10_econ.js, 10_econ_life.js) as pages
//   views: main, how, req, new, mine, job, tax, box, co, men, inv, rank, fund, loan
//   Every page says in one line what it is for. The counters in the town open the same pages (11_econ_build.js)
// ============================================================================
var ECO_HOW = [      // title, lines, button: [page or app, words]
  ["1. EARN", "1. 稼ぐ", ["Dig ores, cut trees, grow crops", "Sell them at the gold counter", "The more is sold, the lower the price", "It goes up again with time"], ["鉱石・原木・作物を集める", "交易所の金色のカウンターで換金", "たくさん売れた物は値下がりする", "時間がたつと値段は戻る"], "Diamond", "cash", "SELL NOW", "換金する"],
  ["2. REQUESTS", "2. 依頼と職業", ["The town asks for 3 things a day", "It pays 1.5 times the price", "Players can ask for things too", "A job gives you a bonus"], ["町の依頼は毎日3つ、換金の1.5倍", "プレイヤーも依頼を出せる", "品物は受取ボックスに届く", "職業を選ぶと報酬が増える"], "Iron Bar", "req", "SEE REQUESTS", "依頼を見る"],
  ["3. LAND, SHOP", "3. 土地とお店", ["A yellow post: land for sale", "Build there, only you can", "Vending machines sell for you", "Land tax: 100 Coins a day"], ["黄色い柱の土地を買って建築", "自分の土地は自分だけが触れる", "自販機は留守でも売ってくれる", "土地税は1区画1日100コイン"], "Maple Log", "tax", "SEE LAND", "土地を見る"],
  ["4. TAKE CARE", "4. 気をつけること", ["If you die, 10% of the wallet falls", "Coins in the bank are safe", "No tax for 7 days: land is lost", "Loans: 30% of income pays back"], ["倒れると財布の10%を落とす", "銀行に預けたお金は安全", "土地税を7日払わないと土地を失う", "借金は収入の30%で自動返済"], "Coal", "bank", "TO THE BANK", "銀行に預ける"],
  ["5. TOGETHER", "5. みんなで", ["Found a company with friends", "Gifts and taxes build the town", "New shops and a new district", "Every day has its event"], ["友だちと会社を作る", "寄付と税金で町が大きくなる", "新しい店や南地区が開く", "毎日ちがうイベントがある"], "Gold Bar", "fund", "TOWN PROJECT", "町の事業を見る"]
];
var ECO_ASK = [["Coal", 5], ["Iron Bar", 30], ["Gold Bar", 60], ["Diamond", 250], ["Maple Log", 5], ["Wheat", 5], ["Stone", 2], ["Dirt", 1]];      // things to ask for, and a price to start with
var ECO_ASK_JP = { Stone: "石", Dirt: "土" }, ECO_QTY = [10, 32, 64, 128], ECO_PRC = [1, 5, 25, 100];
function ecoAskName(pid, n) { return ECO_ASK_JP[n] ? tl(pid, n, ECO_ASK_JP[n]) : ecoName(pid, n); }
function ecoTyped(pid, w, msg) {
  var ph = PHONES[pid], n = parseInt(String(msg).replace(/[^0-9]/g, ""), 10);
  if (w.eco === "co") coNew(pid, msg);
  else if (n >= 1 && ph && ph.appState.eco) ph.appState.eco[w.eco] = Math.min(n, w.eco === "q" ? ECO.REQ_MOST : VM.PRICE_MOST);
  if (ph && ph.app === "eco") phoneRenderApp(ph);
}
function ecoAsk(pid, what, en, jp) { PENDING_CHAT[pid] = { eco: what }; ecoSay(pid, en, jp); }
function ecoFit(s, size, w) { return Math.min(size, w / snsEm(String(s))); }

registerApp({
  id: "eco", name: "Town Life", jp: "くらし", iconColor: "#2a7a4a", icon: [0, 0.05, 0.5, 0.4, "#ffe070"],
  defaultInstalled: true, since: 3, core: true, price: 0,
  description: "Your next goal, requests, jobs, land, companies.", descJp: "次の目標、依頼、職業、土地、会社。",
  key: function (pid, st) {                                  // drawn again when this changes
    var v = st.view, k = [v, PD(pid).coins, ecoDay()];
    if (v === "req") k.push(ecoTownDone(pid).join(), ecoReqs().map(function (r) { return r.id + "." + r.d; }).join(), ecoTown(pid).map(function (q) { return cashHave(pid, q[0]); }).join());
    if (v === "main") k.push(ecoG(pid).s, ecoBoxCount(snsWho(pid)));
    if (v === "co" || v === "rank" || v === "men") k.push(JSON.stringify(coOf(pid)), CO_INV[pid]);
    if (v === "inv") k.push(onlineIds().join());
    if (v === "fund") k.push(ecoFund().t);
    if (v === "loan") k.push(ecoL(pid).l);
    return k.join("|");
  },
  onTick: function (pid, ui) { if (ui.state.key !== this.key(pid, ui.state)) ui.refresh(); },
  render: function (pid, ui) {
    var st = ui.state, t = ui.t, self = this;
    if (!st.view || !self["v_" + st.view]) st.view = "main";
    twLoad(); vmLoad(); st.key = self.key(pid, st);
    self["v_" + st.view](pid, ui, st, t);
  },
  head: function (ui, en, jp, color, lineEn, lineJp) {         // title and one line that explains the page
    var s = ui.t(lineEn, lineJp);
    ui.block(0, 0.425, 0.58, 0.085, color, ui.t(en, jp), 0.012); ui.line(0, 0.355, ecoFit(s, 0.036, 0.58), s, "#cfd6e4");
  },
  back: function (ui, to) { ui.button(0, -0.46, 0.5, 0.085, PCOL.GREY, "", "go:" + (to || "main"), ui.t("BACK", "戻る")); },
  text: function (ui, x, y, size, s, color, align, w) { s = String(s); if (s) ui.line(x, y, ecoFit(s, size, w || 0.56), s, color || "#ffffff", align); },

  v_main: function (pid, ui, st, t) {
    var q = ecoGoal(pid), g = ecoG(pid), e = ecoEvent(), n = ecoBoxCount(snsWho(pid)), i, B, s;
    ui.block(0, 0.365, 0.58, 0.2, "#1f5a3a", t("NEXT GOAL", "次の目標"), 0.012, null);
    if (q) {
      this.text(ui, 0, 0.44, 0.036, t("NEXT GOAL ", "次の目標 ") + (g.s + 1) + "/" + ECO_GOALS.length + t("   prize ", "   報酬 ") + q[3], "#ffe070");
      this.text(ui, 0, 0.39, 0.052, t(q[1], q[2]), "#ffffff");
      ui.button(0, 0.311, 0.46, 0.072, g.a ? "#25a04a" : "#4a4c54", "", "arrow", g.a ? t("ARROW: ON", "矢印の案内: オン") : t("ARROW: OFF", "矢印の案内: オフ"));
    } else {
      this.text(ui, 0, 0.41, 0.044, t("All goals are done!", "目標をすべて達成！"), "#ffe070");
      this.text(ui, 0, 0.335, 0.036, t("Wallet ", "財布 ") + pfmt(PD(pid).coins) + t("  Bank ", "  銀行 ") + pfmt(PD(pid).bank), "#ffffff");
    }
    if (e.en && PHONES[pid].max >= 60) { s = t("TODAY: ", "今日: ") + t(e.en, e.jp); this.text(ui, 0, 0.222, 0.036, s, "#a9d4ff"); }
    B = [["req", "REQUESTS", "依頼", "#b04028"], ["app:cash", "SELL", "換金", "#a07a10"], ["box", "BOX", "受取", n ? "#c07a10" : "#5a5a3a"],
      ["job", "JOB", "職業", "#2a7a3a"], ["tax", "LAND", "土地・税", "#a0562a"], ["app:blozon", "SHOP", "通販", "#2a5ac0"],
      ["co", "COMPANY", "会社", "#8a3040"], ["fund", "PROJECT", "町の事業", "#4a4a8a"], ["loan", "LOAN", "借金", "#3a6a7a"]];
    for (i = 0; i < 9; i++) ui.button((i % 3 - 1) * 0.195, 0.125 - Math.floor(i / 3) * 0.135, 0.186, 0.12, B[i][3], "", (B[i][0].indexOf("app:") ? "go:" : "") + B[i][0], t(B[i][1], B[i][2]) + (i === 2 && n ? " " + n : ""));
    ui.button(0, -0.29, 0.58, 0.1, "#3a7aff", "", "go:how", t("HOW TO PLAY", "遊び方を見る"));
    ui.button(0, -0.41, 0.58, 0.1, "#50545e", "", "go:spots", t("PLACES", "町の場所を案内"));
    ui.hud([t("Town Life", "くらし")]);
  },
  v_spots: function (pid, ui, st, t) {
    var L = EC_SPOTS.filter(function (s) { return !s.big && ecOpenNow(s); }), i;
    this.head(ui, "PLACES", "町の場所", "#50545e", "Press a name: an arrow shows the way", "名前を押すと矢印で案内します");
    if (!L.length) this.text(ui, 0, 0.1, 0.04, t("The town is not ready yet", "町はまだ準備中です"), "#ffffff");
    for (i = 0; i < L.length; i++) ui.button(i % 2 ? 0.148 : -0.148, 0.275 - Math.floor(i / 2) * 0.112, 0.284, 0.1, pShade(L[i].color, 0.55), "", "to:" + L[i].id, t(L[i].en, L[i].jp));
    this.back(ui);
  },
  v_how: function (pid, ui, st, t) {
    st.p = (st.p || 0) % ECO_HOW.length;
    var h = ECO_HOW[st.p], L = t(h[2], h[3]), i;
    ui.block(0, 0.42, 0.58, 0.1, "#3a7aff", t(h[0], h[1]), 0.012); ui.item(0, 0.29, 0.13, h[4]);
    for (i = 0; i < 4; i++) this.text(ui, 0, 0.165 - i * 0.072, 0.04, L[i], i ? "#ffffff" : "#ffe070");
    ui.button(0, -0.18, 0.58, 0.11, "#25a04a", "", (h[5] === "cash" || h[5] === "bank" ? "app:" : "go:") + h[5], t(h[6], h[7]));
    ui.button(0, -0.32, 0.58, 0.11, "#3a4a6a", "", "page", t("NEXT ", "次のページ ") + (st.p + 1) + "/" + ECO_HOW.length);
    this.back(ui);
  },
  // Requests: 0 = of the town, 1 = of players
  v_req: function (pid, ui, st, t) {
    var i, y, q, have, ok, done = ecoTownDone(pid), who = snsWho(pid), L, self = this, row = function (y, item, nm, l2, l3, ink) {
      ui.block(0, y, 0.58, 0.15, "#26262c", nm, 0.012, null); ui.item(-0.232, y, 0.085, item);
      self.text(ui, -0.172, y + 0.045, 0.04, nm, "#ffffff", "left", 0.29); self.text(ui, -0.172, y, 0.034, l2, "#ffd860", "left", 0.29); self.text(ui, -0.172, y - 0.045, 0.034, l3, ink, "left", 0.29);
    };
    st.tab = st.tab || 0;
    ui.button(-0.148, 0.425, 0.284, 0.09, st.tab ? "#3a3a44" : "#b04028", "", "tab:0", t("THE TOWN", "町の依頼")); ui.button(0.148, 0.425, 0.284, 0.09, st.tab ? "#b04028" : "#3a3a44", "", "tab:1", t("PLAYERS ", "みんなの依頼 ") + ecoReqs().length);
    this.text(ui, 0, 0.352, 0.034, st.tab ? t("Bring some of it: paid at once", "一部だけの納品もOK。すぐに払われます") : t("New every day. Bring all of it", "毎日0時に新しくなります。全部そろえて納品"), "#cfd6e4");
    if (!st.tab) {
      L = ecoTown(pid);
      for (i = 0; i < 3; i++) {
        q = L[i]; y = 0.245 - i * 0.165; have = cashHave(pid, q[0]) || 0; ok = have >= q[1];
        row(y, q[0], ecoName(pid, q[0]) + " x" + q[1], t("Pay ", "報酬 ") + pfmt(q[2]) + coinWord(pid), done.indexOf(i) >= 0 ? t("Done today", "今日は達成済み") : t("You have ", "所持 ") + have + " / " + q[1], ok ? "#80ff90" : "#a0a8b8");
        if (done.indexOf(i) < 0) ui.button(0.21, y, 0.14, 0.1, ok ? "#25a04a" : "#4a4c54", "", "town:" + i, t("GIVE", "納品"));
      }
    } else {
      L = ecoReqs(); st.p = Math.min(st.p || 0, Math.max(0, Math.ceil(L.length / 3) - 1));
      if (!L.length) this.text(ui, 0, 0.12, 0.04, t("No requests. Be the first!", "まだ依頼がありません。最初の1件を出そう"), "#ffffff");
      for (i = 0; i < 3 && (q = L[st.p * 3 + i]); i++) {
        y = 0.245 - i * 0.165; have = cashHave(pid, q.t) || 0;
        row(y, q.t, ecoAskName(pid, q.t) + t(", still ", " あと") + (q.q - q.d) + t("", "個"), pfmt(q.p) + t(" Coins each", "コイン / 1個"), q.o === who ? t("Your request", "自分の依頼") : q.n + t(", you have ", "  所持 ") + have, "#a9d4ff");
        if (q.o === who) ui.button(0.21, y, 0.14, 0.1, "#b04028", "", "stop:" + q.id, st.sure === q.id ? t("SURE?", "本当に?") : t("STOP", "取消")); else ui.button(0.21, y, 0.14, 0.1, have ? "#25a04a" : "#4a4c54", "", "give:" + q.id, t("GIVE", "納品"));
      }
      if (L.length > 3) ui.button(-0.148, -0.34, 0.284, 0.095, "#3a4a6a", "", "page", t("NEXT ", "次へ ") + (st.p + 1) + "/" + Math.ceil(L.length / 3));
    }
    if (st.tab) ui.button(st.tab && ecoReqs().length > 3 ? 0.148 : 0, -0.34, ecoReqs().length > 3 ? 0.284 : 0.58, 0.095, "#b07010", "", "go:new", t("ASK FOR SOMETHING", "依頼を出す"));
    else ui.button(0, -0.34, 0.58, 0.095, "#a07a10", "", "app:cash", t("SELL THINGS", "換金アプリを開く"));
    this.back(ui);
  },
  v_new: function (pid, ui, st, t) {
    var i;
    if (!st.item) { st.item = ECO_ASK[0][0]; st.price = ECO_ASK[0][1]; } st.q = st.q || 32; st.price = st.price || 10; st.ai = st.ai || 0;
    this.head(ui, "NEW REQUEST", "依頼を出す", "#b07010", "What do you want? Players bring it", "ほしい物を書くと、みんなが届けます");
    ui.button(-0.235, 0.255, 0.11, 0.12, "#3a3a44", "", "ask:-1", "<"); ui.button(0.235, 0.255, 0.11, 0.12, "#3a3a44", "", "ask:1", ">");
    ui.item(-0.11, 0.255, 0.1, st.item); this.text(ui, 0.05, 0.255, 0.046, ecoAskName(pid, st.item), "#ffffff", null, 0.2);
    ui.button(0, 0.15, 0.58, 0.075, "#3a4a6a", "", "hand", t("WHAT I HOLD IN MY HAND", "手に持っている物にする"));
    for (i = 0; i < 4; i++) ui.button((i - 1.5) * 0.147, 0.045, 0.138, 0.09, st.q === ECO_QTY[i] ? PCOL.GOLD : "#3a4a6a", "", "qty:" + ECO_QTY[i], ECO_QTY[i] + t("", "個"));
    for (i = 0; i < 4; i++) ui.button((i - 1.5) * 0.147, -0.06, 0.138, 0.09, "#2a6a4a", "", "prc:" + ECO_PRC[i], "+" + ECO_PRC[i]);
    ui.button(-0.148, -0.155, 0.284, 0.08, "#50545e", "", "prc:0", t("PRICE TO 1", "値段を1に戻す")); ui.button(0.148, -0.155, 0.284, 0.08, "#50545e", "", "type", t("TYPE IT (chat)", "値段を入力 (チャット)"));
    this.text(ui, 0, -0.225, 0.036, st.q + t(" x ", "個 x ") + pfmt(st.price) + t(" + fee 5% = ", " + 手数料5% = ") + pfmt(ecoReqCost(st.q, st.price)) + coinWord(pid), "#ffd860");
    ui.button(0, -0.325, 0.58, 0.115, PD(pid).coins >= ecoReqCost(st.q, st.price) ? "#25a04a" : "#6a3030", "", "put", t("PUT IT ON THE BOARD", "この内容で依頼を出す"));
    this.back(ui, "req");
  },
  v_job: function (pid, ui, st, t) {
    var now = ecoJob(pid), i, j, y, c;
    this.head(ui, "JOBS", "職業", "#2a7a3a", now ? "Change: " + pfmt(ECO.JOB_COST) + " Coins" : "Choose one. The first is free", now ? "変更は " + pfmt(ECO.JOB_COST) + "コインです" : "1つ選べます。最初の1回は無料です");
    for (i = 0; i < 4; i++) {
      j = ECO_JOBS[i]; y = 0.255 - i * 0.135;
      c = now === j.id ? "#b08a10" : j.color; ui.button(0, y, 0.58, 0.122, c, t(j.en, j.jp), "job:" + j.id, null); ui.item(-0.235, y, 0.08, j.item);
      ui.label(0.045, y + 0.026, 0.46, 0.06, t(j.en, j.jp) + (now === j.id ? t("  (now)", "  (今の職業)") : st.sure === j.id ? t("  SURE?", "  もう一度押すと変更") : ""), c, "#ffffff", false, [0, y]); this.text(ui, 0.045, y - 0.03, 0.034, t(j.den, j.djp), "#ffe8a0", null, 0.46);
    }
    c = ecoLic(pid) ? "#3a5a3a" : "#5a3a8a"; ui.button(0, -0.3, 0.58, 0.115, c, t("BUSINESS LICENSE", "営業許可証"), "lic", null);
    ui.label(0, -0.277, 0.56, 0.055, ecoLic(pid) ? t("Business license: you have it", "営業許可証: 取得済み") : t("BUSINESS LICENSE ", "営業許可証を買う ") + pfmt(ECO.LIC) + (st.sure === "lic" ? t(" SURE?", " 本当に?") : ""), c, "#ffffff", false, [0, -0.3]);
    this.text(ui, 0, -0.33, 0.032, t("To sell diamond things in machines", "ダイヤ装備などを自販機で売れる"), "#d0c0ff");
    this.back(ui);
  },
  v_tax: function (pid, ui, st, t) {
    var L = twDone() ? twOwned(pid) : [], i, y, d;
    this.head(ui, "LAND AND TAX", "土地と税", "#a0562a", "Tax: " + ECO.TAX + " Coins a day for each plot, by itself", "土地税は1区画1日 " + ECO.TAX + "コイン。自動で払われます");
    if (!L.length) { this.text(ui, 0, 0.2, 0.042, t("You have no land yet", "まだ土地を持っていません"), "#ffffff"); this.text(ui, 0, 0.13, 0.036, t("Yellow posts in the town: for sale", "町の黄色い柱が売り出し中の土地です"), "#ffd860"); }
    for (i = 0; i < L.length && i < 3; i++) {
      y = 0.255 - i * 0.135; d = typeof TW_OWN[L[i].n][2] === "number" ? ecoPaid(L[i]) : ECO.TAX_FREE;
      ui.block(0, y, 0.58, 0.122, "#26262c", t("Plot ", "土地") + L[i].n, 0.012, null);
      this.text(ui, -0.27, y + 0.026, 0.044, t("Plot No. ", "土地 ") + L[i].n + t("", "番"), "#ffffff", "left", 0.28); this.text(ui, -0.27, y - 0.027, 0.034, d > 0 ? t("Paid for " + d + " day(s)", "あと " + d + "日分 支払い済み") : d < 0 ? t("Not paid: " + -d + " day(s)", -d + "日分 未払い") : t("Tax today", "今日の分から支払い"), d < 0 ? "#ff8080" : "#80ff90", "left", 0.3);
      ui.button(0.165, y, 0.24, 0.095, "#25704a", "", "ahead:" + L[i].n, t("PAY 7 DAYS", "7日分前払い"));
    }
    this.text(ui, 0, -0.165, 0.034, t("Not paid for 7 days: for sale again", "7日分たまると売り出しに戻ります"), "#ffb0a0");
    ui.button(0, -0.245, 0.58, 0.095, "#3a6a2a", "", "land", t("BUY OR SELL LAND", "土地を買う・売る")); ui.button(0, -0.35, 0.58, 0.095, "#c8502a", "", "shop", t("MY VENDING MACHINES", "自販機の管理"));
    this.back(ui);
  },
  v_box: function (pid, ui, st, t) {
    var b = ecoBox(snsWho(pid)), K = Object.keys(b.i), i, y = 0.27;
    this.head(ui, "BOX", "受取ボックス", "#a08a10", "What was brought for you waits here", "依頼の品や返金がここに届きます");
    if (!b.c && !K.length) this.text(ui, 0, 0.15, 0.042, t("Nothing here", "今は何もありません"), "#ffffff");
    if (b.c) { this.text(ui, 0, y, 0.046, "+" + pfmt(b.c) + coinWord(pid), "#ffe070"); y -= 0.085; }
    for (i = 0; i < K.length && i < 5; i++, y -= 0.085) { ui.item(-0.2, y, 0.07, K[i]); this.text(ui, -0.14, y, 0.042, ecoAskName(pid, K[i]) + " x" + b.i[K[i]], "#ffffff", "left", 0.4); }
    if (K.length > 5) this.text(ui, 0, y, 0.036, t("and " + (K.length - 5) + " more", "ほか " + (K.length - 5) + " 種類"), "#c0c8d8");
    ui.button(0, -0.33, 0.58, 0.125, b.c || K.length ? "#25a04a" : "#4a4c54", "", "take", t("TAKE ALL", "全部受け取る"));
    this.back(ui);
  },
  v_co: function (pid, ui, st, t) {
    var c = coOf(pid), boss = coBoss(pid, c), v = coFind(CO_INV[pid]), i;
    this.head(ui, "COMPANY", "会社", "#8a3040", "Friends share one account", "仲間と共同口座を持てます");
    if (!c) {
      if (v) { this.text(ui, 0, 0.27, 0.042, t("Invited by ", "招待が届いています: ") + v.n, "#ffe070"); ui.button(0, 0.165, 0.58, 0.115, "#25a04a", "", "join", t("JOIN ", "参加する: ") + v.n); }
      else this.text(ui, 0, 0.22, 0.038, t("Join when invited, or found one", "招待されて入るか、自分で作れます"), "#ffffff");
      ui.button(0, 0.01, 0.58, 0.115, PD(pid).coins >= ECO.CO_COST ? "#8a3040" : "#5a3a40", "", "found", t("FOUND ONE ", "会社を作る ") + pfmt(ECO.CO_COST));
      ui.button(0, -0.14, 0.58, 0.1, "#3a4a6a", "", "go:rank", t("RANKING", "会社ランキング")); this.back(ui); return;
    }
    this.text(ui, 0, 0.29, 0.05, c.n, "#ffffff"); this.text(ui, 0, 0.225, 0.042, t("Account ", "共同口座 ") + pfmt(c.m) + coinWord(pid), "#ffe070");
    this.text(ui, 0, 0.17, 0.034, t("Salary a day: ", "社員の給料 (1日): ") + pfmt(c.s) + "   " + t("people ", "人数 ") + (c.w.length + 1) + "/" + ECO.CO_MEN, "#cfd6e4");
    for (i = 0; i < 3; i++) ui.button((i - 1) * 0.195, 0.09, 0.186, 0.09, "#25704a", "", "in:" + [100, 1000, 10000][i], t("+", "入金 ") + pfmt([100, 1000, 10000][i]));
    if (boss) {
      for (i = 0; i < 3; i++) ui.button((i - 1) * 0.195, -0.01, 0.186, 0.09, "#a0562a", "", "out:" + [100, 1000, 10000][i], t("-", "出金 ") + pfmt([100, 1000, 10000][i]));
      ui.button(-0.148, -0.115, 0.284, 0.095, "#3a4a6a", "", "pay", t("SALARY: ", "給料を変える: ") + c.s); ui.button(0.148, -0.115, 0.284, 0.095, "#2a5ac0", "", "go:inv", t("INVITE", "社員を招待"));
    }
    ui.button(-0.148, -0.22, 0.284, 0.095, "#3a4a6a", "", "go:men", t("PEOPLE", "社員一覧")); ui.button(0.148, -0.22, 0.284, 0.095, "#3a4a6a", "", "go:rank", t("RANKING", "ランキング"));
    ui.button(0, -0.335, 0.58, 0.085, "#5a2028", "", "leave", st.sure === "leave" ? t("SURE? PRESS AGAIN", "もう一度押すと実行") : boss ? t("CLOSE THE COMPANY", "会社を解散する") : t("LEAVE", "退社する"));
    this.back(ui);
  },
  v_men: function (pid, ui, st, t) {
    var c = coOf(pid), i, y;
    this.head(ui, "PEOPLE", "社員一覧", "#8a3040", "The boss decides about people", "社長だけが社員を外せます");
    if (c) {
      this.text(ui, 0, 0.285, 0.042, t("Boss: ", "社長: ") + c.on, "#ffe070");
      for (i = 0; i < c.w.length && i < 7; i++) { y = 0.215 - i * 0.087; this.text(ui, -0.27, y, 0.042, c.w[i][1], "#ffffff", "left", 0.34); if (coBoss(pid, c)) ui.button(0.2, y, 0.16, 0.075, "#5a2028", "", "kick:" + i, st.sure === "kick:" + i ? t("SURE?", "本当に?") : t("REMOVE", "外す")); }
      if (!c.w.length) this.text(ui, 0, 0.12, 0.04, t("Nobody yet", "まだ社員がいません"), "#ffffff");
    }
    this.back(ui, "co");
  },
  v_inv: function (pid, ui, st, t) {
    var L = onlineIds().filter(function (p) { return p !== pid && !coOf(p); }), i;
    this.head(ui, "INVITE", "社員を招待", "#2a5ac0", "Players here without a company", "会社に入っていない人の一覧です");
    if (!L.length) this.text(ui, 0, 0.15, 0.04, t("Nobody to invite right now", "今は招待できる人がいません"), "#ffffff");
    for (i = 0; i < L.length && i < 7; i++) ui.button(0, 0.28 - i * 0.095, 0.58, 0.085, "#2a5ac0", "", "inv:" + L[i], pname(L[i]));
    this.back(ui, "co");
  },
  v_rank: function (pid, ui, st, t) {
    var L = coRank(), mine = coOf(pid), i;
    this.head(ui, "RANKING", "会社ランキング", "#8a3040", "By the Coins in the account", "共同口座の金額で決まります");
    if (!L.length) this.text(ui, 0, 0.15, 0.04, t("No company yet", "まだ会社がありません"), "#ffffff");
    for (i = 0; i < L.length && i < 7; i++) this.text(ui, 0, 0.27 - i * 0.085, 0.044, (i + 1) + t(". ", "位 ") + L[i].n + "   " + pfmt(L[i].m), L[i] === mine ? "#80ff90" : i ? "#ffffff" : "#ffe070");
    this.back(ui, "co");
  },
  v_fund: function (pid, ui, st, t) {
    var F = ecoFund(), l = ecoLevel(), last = l >= ECO.FUND.length, a = l ? ECO.FUND[l - 1] : 0, b = last ? F.t : ECO.FUND[l], part = last ? 1 : Math.max(0.02, (F.t - a) / (b - a)), s = ECO_STAGES[l], i, L = ecoGivers();
    this.head(ui, "TOWN PROJECT", "町の事業", "#4a4a8a", "Taxes, fees and gifts build the town", "税金・手数料・寄付で町が大きくなります");
    if (last) this.text(ui, 0, 0.27, 0.044, t("Everything is built!", "すべて完成しました！"), "#ffe070");
    else { this.text(ui, 0, 0.29, 0.046, t("Next: ", "次: ") + t(s[0], s[1]) + "  (" + (l + 1) + "/" + ECO.FUND.length + ")", "#ffe070"); this.text(ui, 0, 0.235, 0.034, t(s[2], s[3]), "#ffffff"); }
    ui.part(0, 0.17, 0.56, 0.05, "#2a2a34", 0.004, 0.006); ui.part(-0.27 + 0.27 * part, 0.17, 0.54 * part, 0.036, "#40c060", 0.01, 0.006, "#30a050");
    this.text(ui, 0, 0.115, 0.036, pfmt(F.t) + " / " + pfmt(b) + coinWord(pid), "#ffffff");
    for (i = 0; i < 3; i++) ui.button((i - 1) * 0.195, 0.02, 0.186, 0.11, "#25704a", "", "gift:" + [100, 1000, 10000][i], t("GIVE ", "寄付 ") + pfmt([100, 1000, 10000][i]));
    this.text(ui, 0, -0.085, 0.038, t("THANK YOU", "寄付ランキング"), "#a9d4ff");
    for (i = 0; i < 4 && L[i]; i++) this.text(ui, 0, -0.145 - i * 0.058, 0.038, (i + 1) + t(". ", "位 ") + L[i][0] + "   " + pfmt(L[i][1]), i ? "#ffffff" : "#ffe070");
    if (!L.length) this.text(ui, 0, -0.16, 0.036, t("Nobody yet", "まだいません"), "#ffffff");
    this.back(ui);
  },
  v_loan: function (pid, ui, st, t) {
    var L = ecoL(pid), n = ecoLoanMax(pid), back = Math.ceil(n * (1 + ECO.LOAN_COST));
    this.head(ui, "LOAN", "借金", "#3a6a7a", "30% of what you earn pays it back", "収入の30%が自動で返済に回ります");
    if (L.l > 0) {
      this.text(ui, 0, 0.26, 0.05, t("To pay back: ", "残り ") + pfmt(L.l) + coinWord(pid), "#ff9a8a"); this.text(ui, 0, 0.19, 0.036, t("No sending and no requests till then", "返済中は送金と依頼ができません"), "#ffffff");
      ui.button(-0.148, 0.07, 0.284, 0.12, "#25704a", "", "less:500", t("PAY 500", "500 返す")); ui.button(0.148, 0.07, 0.284, 0.12, "#25a04a", "", "less:all", t("PAY ALL", "全部返す"));
    } else if (n) {
      this.text(ui, 0, 0.26, 0.05, t("You can borrow ", "借りられる額 ") + pfmt(n), "#ffe070"); this.text(ui, 0, 0.19, 0.036, t("To pay back: ", "返済額 ") + pfmt(back) + t(" (10% interest)", " (利子10%)"), "#ffffff");
      ui.button(0, 0.07, 0.58, 0.12, "#a0562a", "", "borrow", st.sure === "borrow" ? t("SURE? PRESS AGAIN", "もう一度押すと借ります") : t("BORROW ", "借りる ") + pfmt(n));
    } else { this.text(ui, 0, 0.24, 0.04, t("Not yet: earn " + ECO.LOAN_FIRST + " Coins first", "あと " + pfmt(ECO.LOAN_FIRST - (L.k || 0)) + "コイン稼ぐと借りられます"), "#ffffff"); this.text(ui, 0, 0.17, 0.034, t("CASH, requests and work count", "換金・町の依頼・PCの仕事が対象です"), "#cfd6e4"); }
    this.text(ui, 0, -0.06, 0.036, t("Paid back so far: ", "これまでの完済: ") + (L.r || 0) + t(" times", "回"), "#a9d4ff"); this.text(ui, 0, -0.12, 0.034, t("Each time you may borrow more", "完済するたびに上限が上がります"), "#cfd6e4");
    ui.button(0, -0.27, 0.58, 0.11, "#1f8a48", "", "app:bank", t("TO THE BANK (deposit)", "銀行に預ける・引き出す"));
    this.back(ui);
  },

  onClick: function (pid, btn, ui) {
    var st = ui.state, i = btn.indexOf(":"), k = i < 0 ? btn : btn.slice(0, i), a = i < 0 ? "" : btn.slice(i + 1), n = Number(a), sure = st.sure, c = coOf(pid), h, g;
    var twice = function (w) { if (sure === w) return true; st.sure = w; return false; };      // the second press does it
    st.sure = null;
    if (k === "go") { st.view = a; st.p = 0; return true; }
    if (k === "app") { ecoOpen(pid, a); return false; }
    if (k === "arrow") { g = ecoG(pid); if (ecoGoal(pid)) { g.a = g.a ? 0 : 1; ecoGSave(pid); ecoArrow(pid); if (g.a) ecoGoalSay(pid); } return true; }
    if (k === "to") { ecoGo(pid, a); ecoSay(pid, "Follow the arrow: " + ecoPlaceName(pid, a), "矢印の方向へ進んでください: " + ecoPlaceName(pid, a)); closePhone(pid); return false; }
    if (k === "page") { st.p = st.view === "req" && (st.p + 1) * 3 >= ecoReqs().length ? 0 : (st.p || 0) + 1; return true; }
    if (k === "tab") { st.tab = n; st.p = 0; return true; }
    if (k === "town") { ecoTownGive(pid, n); return true; }
    if (k === "give") { ecoReqGive(pid, ecoReqFind(n)); return true; }
    if (k === "stop") { h = ecoReqFind(n); if (h && h.o === snsWho(pid) && twice(n)) { ecoReqEnd(h); ecoSay(pid, "Taken off the board. The rest of the Coins is in your box.", "依頼を取り消しました。残りのコインは受取ボックスにあります。"); } return true; }
    if (k === "ask") { st.ai = ((st.ai || 0) + n + ECO_ASK.length) % ECO_ASK.length; st.item = ECO_ASK[st.ai][0]; st.price = ECO_ASK[st.ai][1]; return true; }
    if (k === "hand") { h = vmHand(pid); if (!h) ecoSay(pid, "Hold the thing in your hand first.", "先にほしい物と同じアイテムを手に持ってください。"); else if (h.odd) ecoSay(pid, "Not possible with a special item.", "名前や効果の付いたアイテムは選べません。", "#ff8080"); else st.item = h.name; return true; }
    if (k === "qty") { st.q = n; return true; }
    if (k === "prc") { st.price = n ? Math.min(VM.PRICE_MOST, (st.price === 1 && n > 1 ? 0 : st.price) + n) : 1; return true; }
    if (k === "type") { ecoAsk(pid, "price", "Type the price for one into the chat.", "1個の値段を数字でチャットに入力してください。"); return true; }
    if (k === "put") { if (ecoReqNew(pid, st.item, st.q, st.price)) { st.view = "req"; st.tab = 1; st.p = 0; } return true; }
    if (k === "job") { if (ecoJob(pid) !== a && (!ecoJob(pid) || twice(a))) ecoJobSet(pid, a); return true; }
    if (k === "lic") { if (!ecoLic(pid) && twice("lic")) ecoLicBuy(pid); return true; }
    if (k === "ahead") { h = TW_PLOTS[n - 1]; if (twMine(pid, h) && typeof TW_OWN[n][2] === "number") ecoTaxAhead(pid, h); return true; }
    if (k === "land" || k === "shop") { ecoOpen(pid, "shop", { view: k === "land" ? "land" : "main" }); return false; }
    if (k === "take") { ecoBoxTake(pid); return true; }
    if (k === "gift") { ecoGift(pid, n); return true; }
    if (k === "borrow") { if (twice("borrow")) ecoLoanTake(pid); return true; }
    if (k === "less") { ecoLoanLess(pid, a === "all" ? Infinity : n); savePhoneData(pid); return true; }
    if (k === "found") { if (PD(pid).coins < ECO.CO_COST) coSay(pid, "You need " + pfmt(ECO.CO_COST) + " Coins in the wallet.", "財布に " + pfmt(ECO.CO_COST) + "コイン必要です。", "#ff8080"); else ecoAsk(pid, "co", "Type the name of the company into the chat (12 letters).", "会社の名前をチャットに入力してください (12文字まで)。"); return true; }
    if (k === "join") { coJoin(pid); return true; }
    if (!c) return true;
    if (k === "in") coMove(pid, c, n);
    else if (k === "out") coMove(pid, c, -n);
    else if (k === "inv") coInvite(pid, c, a);
    else if (k === "leave" && twice("leave")) { if (coBoss(pid, c)) coEnd(pid, c); else coOut(snsWho(pid), c); }
    else if (k === "pay" && coBoss(pid, c)) { c.s = ECO.CO_PAY[(ECO.CO_PAY.indexOf(c.s) + 1) % ECO.CO_PAY.length]; coSave(c); }
    else if (k === "kick" && coBoss(pid, c) && c.w[n] && twice("kick:" + n)) coOut(c.w[n][0], c);
    return true;
  }
});
