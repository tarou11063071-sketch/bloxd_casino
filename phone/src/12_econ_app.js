// ============================================================================
// 12_econ_app.js  -  App "Town Life": the next goal and everything of the economy (10_econ.js, 10_econ_life.js) as pages
//   views: main, how, spots, req, new, job, tax, box, fund, loan, news
//          company: co, kind (founding), board (hiring notices), work, books, men, man, apply, inv, staff, money, ipo, rank
//   Every page says in one line what it is for. The counters in the town open the same pages (11_econ_build.js)
// ============================================================================
var ECO_HOW = [      // title, lines, picture, button: [page or app, words]
  ["EARN COINS", "お金を稼ぐ", ["Dig ores, cut trees, grow crops", "Sell them at the gold counter", "The more is sold, the lower the price", "It goes up again with time"], ["鉱石・原木・作物を集める", "交易所の金色のカウンターで換金", "たくさん売れた物は値下がりする", "時間がたつと値段は戻る"], "Diamond", "cash", "SELL NOW", "換金する"],
  ["REQUESTS, JOBS", "依頼と職業", ["The town asks for 3 things a day", "It pays 1.5 times the price", "Players can ask for things too", "A job gives you a bonus"], ["町の依頼は毎日3つ、換金の1.5倍", "プレイヤーも依頼を出せる", "品物は受取ボックスに届く", "職業を選ぶと報酬が増える"], "Iron Bar", "req", "SEE REQUESTS", "依頼を見る"],
  ["LAND TO BUILD", "土地と建築", ["Shops need YOUR own land", "In the town: yellow posts", "Outside: /land, 16 x 16 anywhere", "Blocks outside: free for all"], ["自販機などは自分の土地だけに置ける", "町の中: 黄色い柱の区画", "町の外: /land で好きな場所を購入", "町の外はブロックを自由に置ける"], "Maple Log", "tax", "MY LAND", "土地を見る"],
  ["YOUR SHOP", "お店を開く", ["Buy a machine or showcase (SHOP)", "PUT IT UP, right click your land", "NPC customers and players buy there", "Land tax: 100 a day (outside 50)"], ["通販で自販機やショーケースを買う", "自分の土地の地面を右クリックで設置", "NPCのお客さんや他の人が買いに来る", "土地税: 町100・町の外50コイン/日"], "Gold Coin", "shop", "MY MACHINES", "自販機の管理"],
  ["COMPANY", "会社で働く", ["Apply at the hiring board, or found one", "WORK: bring goods for the company", "You are paid, the company earns too", "A wage comes to your bank each day"], ["求人に応募するか、自分で設立", "「納品」で品物を会社に渡す", "自分にも会社にもお金が入る", "給料は毎日、銀行に届く"], "Iron Pickaxe", "co", "TO THE COMPANY", "会社を見る"],
  ["STAFF, BOOKS", "従業員と決算", ["Staff works by itself every day", "One costs 1,000, wage 100 a day", "Income - costs - 10% tax = profit", "No Coins for wages: they leave"], ["従業員は毎日自動で働く", "雇う費用1000、給料は1日100", "収入 - 費用 - 税10% = 利益", "給料が払えないとやめてしまう"], "Bricks", "staff", "HIRE STAFF", "従業員を雇う"],
  ["STOCKS", "株の買い方", ["A stock is a small part of a company", "Buy low, sell high: that is profit", "Events move prices: read the NEWS", "It can fall too. Start with 1"], ["株 = 会社の小さな持ち分", "安く買って高く売ると利益になる", "イベントで動く。ニュースを読もう", "下がることもある。まずは1株から"], "Diamond", "stock", "TO THE MARKET", "株を見る"],
  ["GO PUBLIC", "上場のしかた", ["LISTING: all players can buy your shares", "Needs 3 statements, 20,000 and a profit", "Buyers bring Coins into the company", "Owners of shares get dividends"], ["上場 = 株をみんなに売り出すこと", "条件: 決算3回・資産2万・黒字", "株が売れると会社にお金が入る", "株主には利益の一部を配当"], "Gold Bar", "ipo", "THE CONDITIONS", "上場の条件を見る"],
  ["TAKE CARE", "気をつけること", ["If you die, 10% of the wallet falls", "Coins in the bank are safe", "No tax for 7 days: land is lost", "Loans: 30% of income pays back"], ["倒れると財布の10%を落とす", "銀行に預けたお金は安全", "土地税を7日払わないと土地を失う", "借金は収入の30%で自動返済"], "Coal", "bank", "TO THE BANK", "銀行に預ける"],
  ["ALL TOGETHER", "町を育てる", ["Taxes, fees and gifts build the town", "Farm shop, smithy, bank, a district", "Every day has its event", "Together you reach more"], ["税金・手数料・寄付で町が発展", "農園の店・鍛冶屋・銀行・南地区", "毎日ちがうイベントがある", "みんなで協力すると早く進む"], "Wheat", "fund", "TOWN PROJECT", "町の事業を見る"],
  ["ECONOMY", "景気と需給", ["Boom, bubble, recession, crisis", "Prices, stocks and interest follow", "What nobody sells gets rare: up to x2", "Buy stocks in bad times"], ["好景気・バブル・不況・恐慌が巡る", "換金額・株価・金利が連動する", "誰も売らない品は最大2倍に高騰", "不況で仕込み、好景気で売る"], "Gold Bar", "biz", "THE ECONOMY", "景気を見る"],
  ["AUCTION", "賃貸と競売", ["RENT OUT your land: rent every day", "No land? Rent some, open a shop", "Unpaid tax: the land is auctioned", "The highest bid wins"], ["土地を賃貸に出すと毎日家賃が入る", "土地がなくても借りて開店できる", "税の滞納や倒産の資産は競売へ", "最高額の人が落札できる"], "Maple Log", "auc", "TO THE AUCTION", "オークションへ"],
  ["FACTORY", "工場と契約", ["Set your land to FACTORY (/use)", "Make things there your own way", "Shops buy the goods: WHOLESALE", "CONTRACTS: deliver again and again"], ["土地の用途を「工場」にする", "そこで好きな物を自由に作る", "製品は卸売でお店が仕入れる", "契約: 決めた値段でくり返し納品"], "Iron Pickaxe", "ct", "CONTRACTS", "契約を見る"],
  ["BROKE?", "破産と再起", ["3 losses in a row, no Coins: the end", "Its assets go to the auction", "Too much debt? File for bankruptcy", "Work brings your credit score back"], ["会社は3回連続赤字・資金不足で倒産", "資産はオークションに出品される", "返せない借金は自己破産できる", "働けば信用スコアは戻る"], "Coal", "loan", "CREDIT SCORE", "信用を見る"]
];
var ECO_ASK = [["Coal", 5], ["Iron Bar", 30], ["Gold Bar", 60], ["Diamond", 250], ["Maple Log", 5], ["Wheat", 5], ["Stone", 2], ["Dirt", 1]];      // things to ask for, and a price to start with
var ECO_ASK_JP = { Stone: "石", Dirt: "土" }, ECO_QTY = [10, 32, 64, 128], ECO_PRC = [1, 5, 25, 100];
function ecoAskName(pid, n) { return ECO_ASK_JP[n] ? tl(pid, n, ECO_ASK_JP[n]) : ecoName(pid, n); }
function ecoTyped(pid, w, msg) {
  var ph = PHONES[pid], n = parseInt(String(msg).replace(/[^0-9]/g, ""), 10);
  if (w.eco === "co") { if (coNew(pid, msg, w.kind % 10, w.kind > 9 && coOf(pid)) && ph && ph.appState.eco) ph.appState.eco.view = w.kind > 9 ? "group" : "co"; }
  else if (w.eco === "about") { if (coLead(pid, n = coFind(w.kind))) { n.i = /^(-|なし)$/.test(String(msg).trim()) ? "" : snsClean(msg, ECO.CO_TEXT); coSave(n); coSay(pid, "Saved. Everybody sees it on the hiring board and in the ranking.", "会社の説明を保存しました。求人ボードとランキングから、だれでも見られます。", "#80ff90"); } }
  else if (w.eco === "wage") { if (ph && (w = ph.appState.eco) && (msg = coV(pid, w)) && n >= 0) coWageSet(pid, msg, msg.w[w.wm], coWay(msg, msg.w[w.wm]), n); }
  else if (w.eco === "fput") faPut(pid, n);
  else if (w.eco === "rent") { if (ph && ph.appState.eco) rentSet(pid, twLand(ph.appState.eco.land), n || 0); }
  else if (n >= 1 && ph && ph.appState.eco) ph.appState.eco[w.eco] = Math.min(n, w.eco === "q" ? ECO.REQ_MOST : VM.PRICE_MOST);
  if (ph && ph.app === "eco") phoneRenderApp(ph);
}
function coV(pid, st) { var c = coOf(pid), q = st.sub && coFind(st.sub); return c && q && q.p === c.id && c.o === snsWho(pid) ? q : c; }      // the company of the page: the own one, or its subsidiary
function ecoAsk(pid, what, en, jp, kind) { PENDING_CHAT[pid] = { eco: what, kind: kind || 0 }; ecoSay(pid, en, jp); }
function ecoFit(s, size, w) { return Math.min(size, w / snsEm(String(s))); }

registerApp({
  id: "eco", name: "Town Life", jp: "くらし", iconColor: "#2a7a4a", icon: [0, 0.05, 0.5, 0.4, "#ffe070"],
  defaultInstalled: true, since: 3, core: true, price: 0,
  description: "Your next goal, requests, jobs, land, companies, news.", descJp: "次の目標、依頼、職業、土地、会社、経済ニュース。",
  key: function (pid, st) {                                  // drawn again when this changes
    var v = st.view, k = [v, PD(pid).coins, ecoDay()];
    if (v === "req") k.push(ecoTownDone(pid).join(), ecoReqs().map(function (r) { return r.id + "." + r.d; }).join(), ecoTown(pid).map(function (q) { return cashHave(pid, q[0]); }).join());
    if (v === "main") k.push(ecoG(pid).s, ecoBoxCount(snsWho(pid)));
    if (/^(co|rank|men|man|wage|apply|staff|money|ipo|books|group|deal)$/.test(v)) k.push(JSON.stringify(coV(pid, st)), CO_INV[pid], v === "group" || v === "deal" ? JSON.stringify(coAll().map(function (q) { return [q.n, q.p, q.m, q.f]; })) : "");
    if (v === "work") k.push(this.goods(pid).map(function (it) { return cashHave(pid, it[0]); }).join());
    if (/^(board|info|rank)$/.test(v)) k.push(coAll().map(function (c) { return [c.id, c.h, c.a.length, c.i, c.w.length, c.s]; }).join());
    if (v === "news" || v === "ipo") k.push(STOCK_STATE.version);
    if (v === "inv") k.push(onlineIds().join());
    if (v === "fund") k.push(ecoFund().t);
    if (v === "loan") k.push(ecoL(pid).l);
    if (ECO_BIZ_VIEW.test(v)) k.push(bizKey(pid, st));
    return k.join("|");
  },
  onTick: function (pid, ui) { if (ui.state.key !== this.key(pid, ui.state)) ui.refresh(); },
  render: function (pid, ui) {
    var st = ui.state, t = ui.t, self = this;
    if (!st.view || !self["v_" + st.view]) st.view = "main";
    if (!coOf(pid)) st.sub = 0;
    twLoad(); vmLoad(); st.key = self.key(pid, st);
    self["v_" + st.view](pid, ui, st, t);
  },
  head: function (ui, en, jp, color, lineEn, lineJp) {         // title and one line that explains the page
    var s = ui.t(lineEn, lineJp);
    ui.block(0, 0.425, 0.58, 0.085, color, ui.t(en, jp), 0.012); ui.line(0, 0.355, ecoFit(s, 0.036, 0.58), s, "#cfd6e4");
  },
  back: function (ui, to) {                                  // and the button to the explanation, if the page has one
    var v = ui.state.view, h = ECO_TIP_OF[v] || v; h = ECO_TIP.hasOwnProperty(h) ? "tip:" + h : ECO_TIP_HOW[v] ? "how:" + ECO_TIP_HOW[v] : "";
    ui.button(h ? -0.1 : 0, -0.46, h ? 0.38 : 0.5, 0.085, PCOL.GREY, "", "go:" + (to || "main"), ui.t("BACK", "戻る")); if (h) ui.button(0.2, -0.46, 0.18, 0.085, "#3a7aff", "", h, ui.t("HELP", "説明"));
  },
  text: function (ui, x, y, size, s, color, align, w) { s = String(s); if (s) ui.line(x, y, ecoFit(s, size, w || 0.56), s, color || "#ffffff", align); },

  v_main: function (pid, ui, st, t) {
    st.sub = 0;
    var q = ecoGoal(pid), g = ecoG(pid), e = ecoEvent(), n = ecoBoxCount(snsWho(pid)), i, B, s;
    ui.block(0, 0.365, 0.58, 0.2, "#1f5a3a", t("NEXT GOAL", "次の目標"), 0.012, null);
    if (q) {
      this.text(ui, 0, 0.44, 0.036, t("NEXT GOAL ", "次の目標 ") + (g.s + 1) + "/" + ECO_GOALS.length + (q[3] ? t("   prize ", "   報酬 ") + q[3] : ""), "#ffe070");
      this.text(ui, 0, 0.39, 0.052, t(q[1], q[2]), "#ffffff");
      ui.button(-0.1, 0.311, 0.34, 0.072, g.a ? "#25a04a" : "#4a4c54", "", "arrow", g.a ? t("GUIDE: ON", "矢印で案内: オン") : t("GUIDE: OFF", "矢印で案内: オフ")); ui.button(0.18, 0.311, 0.2, 0.072, "#50545e", "", "skip", st.sure === "skip" ? t("SURE?", "本当に?") : t("SKIP", "とばす"));
    } else {
      i = funNext(pid); this.text(ui, 0, 0.435, 0.044, ECO.FUN ? t("Rank: ", "ランク: ") + t(funRank(pid)[1], funRank(pid)[2]) + (i ? t("   next ", "   昇格まで ") + pfmt(Math.max(0, i[0] - (ecoL(pid).k || 0))) : "") : t("All goals are done!", "目標をすべて達成！"), "#ffe070");
      if (ECO.FUN) ui.button(0, 0.311, 0.5, 0.072, "#a07a10", "", "go:fun", t("RANK & BONUS", "ランクとボーナス"));
      this.text(ui, 0, 0.383, 0.036, t("Wallet ", "財布 ") + pfmt(PD(pid).coins) + t("  Bank ", "  銀行 ") + pfmt(PD(pid).bank), "#ffffff");
    }
    if (e.en && PHONES[pid].max >= 60) { s = t("TODAY: ", "今日: ") + t(e.en, e.jp); this.text(ui, 0, 0.222, 0.036, s, "#a9d4ff"); }
    B = [["req", "REQUESTS", "依頼", "#b04028"], ["app:cash", "SELL", "換金", "#a07a10"], ["box", "BOX", "受取", n ? "#c07a10" : "#5a5a3a"],
      ["job", "JOB", "職業", "#2a7a3a"], ["tax", "LAND", "土地・税", "#a0562a"], ["app:blozon", "SHOP", "通販", "#2a5ac0"],
      ["co", "COMPANY", "会社", "#8a3040"], ["app:stock", "STOCKS", "株", "#12507a"], ["news", "NEWS", "ニュース", "#7a4a10"],
      ["fund", "PROJECT", "町の事業", "#4a4a8a"], ["loan", "LOAN", "借金", "#3a6a7a"], ["spots", "PLACES", "場所案内", "#50545e"]];
    s = PHONES[pid].max < 60 && !PHONES[pid].lite || lettersOn(pid);
    if (s) { B.push(["biz", "ECONOMY", "経済", mac().color]); B = st.more ? B.slice(8) : B.slice(0, 8); B.push(["more", "MORE", st.more ? "もどる" : "その他", "#50545e"]); }      // few meshes: on two pages
    for (i = 0; i < B.length; i++) ui.button((i % 3 - 1) * 0.195, 0.135 - Math.floor(i / 3) * 0.118, 0.186, 0.106, B[i][3], "", (/^app:|^more$/.test(B[i][0]) ? "" : "go:") + B[i][0], t(B[i][1], B[i][2]) + (i === 2 && n ? " " + n : ""));
    ui.button(s ? 0 : -0.148, -0.36, s ? 0.58 : 0.284, 0.13, "#3a7aff", "", "go:how", t("HOW TO PLAY", "遊び方を見る")); if (!s) ui.button(0.148, -0.36, 0.284, 0.13, mac().color, "", "go:biz", t("ECONOMY", "経済メニュー"));
    ui.hud([t("Town Life", "くらし")]);
  },
  v_spots: function (pid, ui, st, t) {
    var L = EC_SPOTS.filter(function (s) { return !s.big && ecOpenNow(s); }), i;
    this.head(ui, "PLACES", "町の場所", "#50545e", "Press a name: an arrow shows the way", "名前を押すと矢印で案内します");
    if (!L.length) this.text(ui, 0, 0.1, 0.04, t("The town is not ready yet", "町はまだ準備中です"), "#ffffff");
    for (i = 0; i < L.length; i++) ui.button((i % 3 - 1) * 0.195, 0.28 - Math.floor(i / 3) * 0.106, 0.186, 0.095, pShade(L[i].color, 0.55), "", "to:" + L[i].id, t(L[i].en, L[i].jp));
    if (twDone()) ui.button(0, -0.35, 0.58, 0.1, "#6a3a90", "", "warptown", t("WARP TO THE TOWN", "町へワープ"));
    this.back(ui);
  },
  v_how: function (pid, ui, st, t) {                         // list of topics, then one topic: 4 short lines and a button to the place where it is done
    var h = ECO_HOW[st.how - 1], L, i;
    if (!h) {
      this.head(ui, "HOW TO PLAY", "遊び方", "#3a7aff", "Choose what you want to know", "知りたいことを選んでください");
      for (i = 0; i < ECO_HOW.length; i++) ui.button(i % 2 ? 0.148 : -0.148, 0.28 - Math.floor(i / 2) * 0.093, 0.284, 0.083, ["#25704a", "#8a3040", "#12507a", "#a0562a", "#4a4a8a", "#7a4a10", "#6a3a90"][Math.floor(i / 2)], "", "how:" + (i + 1), (i + 1) + ". " + t(ECO_HOW[i][0], ECO_HOW[i][1]));
      this.text(ui, 0, -0.37, 0.036, t("Read 1 to 3 first", "まず 1 から 3 を読めば遊べます"), "#ffe070"); this.back(ui); return;
    }
    L = t(h[2], h[3]);
    ui.block(0, 0.42, 0.58, 0.1, "#3a7aff", t(h[0], h[1]), 0.012, st.how + ". " + t(h[0], h[1])); ui.item(0, 0.29, 0.13, h[4]);
    for (i = 0; i < 4; i++) this.text(ui, 0, 0.165 - i * 0.072, 0.04, L[i], i ? "#ffffff" : "#ffe070");
    ui.button(0, -0.18, 0.58, 0.11, "#25a04a", "", (/^(cash|bank|stock)$/.test(h[5]) ? "app:" : h[5] === "shop" ? "" : "go:") + h[5], t(h[6], h[7]));
    ui.button(0, -0.32, 0.58, 0.11, "#3a4a6a", "", "how:" + (st.how % ECO_HOW.length + 1), t("NEXT ", "次のページ ") + st.how + "/" + ECO_HOW.length);
    ui.button(0, -0.46, 0.5, 0.085, PCOL.GREY, "", "how:0", t("ALL TOPICS", "一覧に戻る"));
  },
  // Requests: 0 = of the town, 1 = of players
  v_req: function (pid, ui, st, t) {
    var i, y, q, have, ok, done = ecoTownDone(pid), who = snsWho(pid), L, self = this, row = function (y, item, nm, l2, l3, ink) {
      ui.block(0, y, 0.58, 0.15, "#26262c", nm, 0.012, null); ui.item(-0.232, y, 0.085, item);
      self.text(ui, -0.172, y + 0.045, 0.04, nm, "#ffffff", "left", 0.29); self.text(ui, -0.172, y, 0.034, l2, "#ffd860", "left", 0.29); self.text(ui, -0.172, y - 0.045, 0.034, l3, ink, "left", 0.29);
    };
    st.tab = st.tab || 0;
    ui.button(-0.148, 0.425, 0.284, 0.09, st.tab ? "#3a3a44" : "#b04028", "", "tab:0", t("THE TOWN", "町の依頼")); ui.button(0.148, 0.425, 0.284, 0.09, st.tab ? "#b04028" : "#3a3a44", "", "tab:1", t("PLAYERS ", "みんなの依頼 ") + ecoReqs().length);
    this.text(ui, 0, 0.352, 0.034, st.tab ? t("Bring some of it: paid at once", "一部だけでもすぐに払われます") : t("New every day. Bring all of it", "毎日新しい3つ。全部そろえて納品"), "#cfd6e4");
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
    var L = twOwned(pid), i, y, d, N = Math.ceil(L.length / 3); st.p = N ? (st.p || 0) % N : 0; L = L.slice(st.p * 3);
    this.head(ui, "LAND AND TAX", "土地と税", "#a0562a", "PvP on your land: /pvp, or the land page", "自分の土地のPvPは /pvp で切り替え");
    if (!L.length) { this.text(ui, 0, 0.2, 0.042, t("You have no land yet", "まだ土地を持っていません"), "#ffffff"); this.text(ui, 0, 0.13, 0.036, t("Yellow posts in the town: for sale", "町の黄色い柱が売り出し中の土地です"), "#ffd860"); this.text(ui, 0, 0.06, 0.036, t("Outside: buy where you stand", "町の外は、立っている場所を買えます"), "#ffd860"); }
    for (i = 0; i < L.length && i < 3; i++) {
      y = 0.255 - i * 0.135; d = typeof TW_OWN[L[i].n][2] === "number" ? ecoPaid(L[i]) : ECO.TAX_FREE;
      ui.block(0, y, 0.58, 0.122, "#26262c", twName(pid, L[i]), 0.012, null);
      this.text(ui, -0.27, y + 0.026, 0.044, twName(pid, L[i]) + (coLand(L[i]) ? t(" (company)", " (会社)") : L[i].wild ? t(" (outside)", " (町の外)") : ""), "#ffffff", "left", 0.29); this.text(ui, -0.27, y - 0.027, 0.034, d > 0 ? t("Paid for " + d + " day(s)", "あと " + d + "日分 支払い済み") : d < 0 ? t("Not paid: " + -d + " day(s)", -d + "日分 未払い") : t("Tax today", "今日の分から支払い"), d < 0 ? "#ff8080" : "#80ff90", "left", 0.3);
      ui.button(0.165, y, 0.24, 0.095, "#25704a", "", "ahead:" + L[i].n, t("PAY 7 DAYS", "7日分前払い"));
    }
    this.text(ui, 0, -0.115, 0.034, t("Tax a day: town ", "土地税 1日 ") + ECO.TAX + t(", outside ", " (町の外 ") + ECO.TAX_WILD + t(". By itself", ")"), "#ffffff"); this.text(ui, 0, -0.165, 0.034, t("Not paid for 7 days: to the auction", "7日分たまると差し押さえ・競売です"), "#ffb0a0");
    ui.button(-0.195, -0.245, 0.186, 0.095, "#3a6a2a", "", "land", t("TOWN PLOTS", "町の区画")); ui.button(0, -0.245, 0.186, 0.095, "#8a6a20", "", "wild", t("OUTSIDE", "町の外")); ui.button(0.195, -0.245, 0.186, 0.095, "#a0562a", "", "go:rent", t("RENT OUT", "賃貸に出す"));
    ui.button(N > 1 ? -0.148 : 0, -0.35, N > 1 ? 0.284 : 0.58, 0.095, "#c8502a", "", "shop", t("MY MACHINES", "自販機の管理")); if (N > 1) ui.button(0.148, -0.35, 0.284, 0.095, "#3a4a6a", "", "page", t("NEXT ", "次の土地 ") + (st.p + 1) + "/" + N);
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
  // ---- Company ----
  num: function (n) { return (n < 0 ? "-" : "") + pfmt(Math.abs(Math.round(n))); },
  goods: function (pid) { var c = coOf(pid); return c ? coGoods(c).filter(function (it) { return cashHave(pid, it[0]) > 0; }) : []; },
  need: function (pid, ui, t) {                              // pages of a company, but the player has none
    this.text(ui, 0, 0.16, 0.044, t("You have no company yet", "まだ会社に入っていません"), "#ffffff"); this.text(ui, 0, 0.09, 0.036, t("Apply for a job, or found your own", "求人に応募するか、自分で設立しよう"), "#ffd860");
    ui.button(0, -0.03, 0.58, 0.11, "#4a8a2a", "", "go:board", t("HIRING BOARD", "求人を見る")); ui.button(0, -0.16, 0.58, 0.11, "#8a3040", "", "go:kind", t("FOUND ONE", "会社を作る"));
  },
  v_co: function (pid, ui, st, t) {
    var c = coV(pid, st), v = coFind(CO_INV[pid]), role, K, i, B, y;
    if (!c) {
      this.head(ui, "COMPANY", "会社", "#8a3040", "Work together, earn together", "仲間と働いて、会社を大きくしよう");
      if (v) { this.text(ui, 0, 0.29, 0.042, t("Invited by ", "招待: ") + v.n, "#ffe070"); ui.button(0, 0.2, 0.58, 0.1, "#25a04a", "", "join", t("JOIN ", "参加する: ") + v.n); }
      else { this.text(ui, 0, 0.28, 0.038, t("Easy start: apply for a job", "はじめは求人への応募がおすすめ"), "#ffe070"); this.text(ui, 0, 0.22, 0.036, t("Open jobs: ", "募集中の会社: ") + coAll().filter(function (x) { return x.h; }).length, "#ffffff"); }
      ui.button(0, 0.075, 0.58, 0.115, "#4a8a2a", "", "go:board", t("HIRING BOARD", "求人を見て応募する")); ui.button(0, -0.065, 0.58, 0.115, PD(pid).coins >= ECO.CO_COST ? "#8a3040" : "#5a3a40", "", "go:kind", t("FOUND ONE ", "会社を作る ") + pfmt(ECO.CO_COST));
      ui.button(-0.148, -0.2, 0.284, 0.1, "#3a4a6a", "", "go:rank", t("RANKING", "ランキング")); ui.button(0.148, -0.2, 0.284, 0.1, "#3a7aff", "", "how:5", t("HOW IT WORKS", "会社のしくみ")); ui.button(0, -0.33, 0.58, 0.115, "#a07a10", "", "go:perk", t("WHAT YOU GET", "会社の特典を見る")); this.back(ui); return;
    }
    role = coBoss(pid, c) ? 2 : coRole(snsWho(pid), c); K = coKind(c);
    this.head(ui, "COMPANY", "会社", "#8a3040", K.en + ": " + K.den, K.jp + ": " + K.djp);
    ui.item(-0.235, 0.27, 0.085, K.item); this.text(ui, -0.17, 0.29, 0.05, c.n + (c.l ? t(" (listed)", " (上場)") : ""), "#ffffff", "left", 0.45); this.text(ui, -0.17, 0.235, 0.036, t("You: ", "あなた: ") + coRoleName(pid, role) + t("  wage ", "  給料 ") + (role > 1 ? "-" : coWageText(pid, c, coMan(snsWho(pid), c))), "#a9d4ff", "left", 0.45);
    this.text(ui, 0, 0.175, 0.042, t("Account ", "会社のお金 ") + pfmt(c.m) + coinWord(pid), "#ffe070"); this.text(ui, 0, 0.125, 0.034, t("Today: +", "今日の収入 ") + pfmt(c.b[0]) + t("  -", "  費用 ") + pfmt(c.b[1]) + t("  staff ", "  従業員 ") + c.e, "#cfd6e4");
    if (c !== coOf(pid)) ui.button(0, 0.045, 0.58, 0.105, "#2a5ac0", "", "go:group", t("BACK TO THE PARENT", "親会社に戻る")); else ui.button(0, 0.045, 0.58, 0.105, "#25a04a", "", "go:work", t("WORK: BRING GOODS", "仕事をする (納品)"));
    B = [["go:men", "TEAM", "社員", "#2a5ac0"], ["go:staff", "STAFF", "従業員", "#6a3a90"], ["go:books", "BOOKS", "決算", "#3a4a6a"], ["go:money", "MONEY", "お金", "#a07a10"], ["go:ipo", "IPO", "上場", "#12507a"], ["go:rank", "RANK", "順位", "#3a4a6a"], ["go:group", "GROUP", "グループ", coOffered(c) ? "#c07a10" : "#8a3040"], ["go:perk", "PERKS", "特典", "#a07a10"]];
    for (i = 0; i < 8; i++) { y = -0.075 - Math.floor(i / 4) * 0.115; ui.button((i % 4 - 1.5) * 0.147, y, 0.139, 0.102, B[i][3], "", B[i][0], t(B[i][1], B[i][2]) + (!i && role > 0 && c.a.length ? " +" + c.a.length : "")); }
    ui.button(-0.195, -0.315, 0.186, 0.085, "#3a7aff", "", "how:5", t("HOW TO", "しくみ")); ui.button(0, -0.315, 0.186, 0.085, "#6a3a90", "", "go:use", t("LAND USE", "用途")); ui.button(0.195, -0.315, 0.186, 0.085, "#5a2028", "", "leave", st.sure === "leave" ? t("SURE?", "もう一度") : role > 1 ? t("CLOSE IT", "解散する") : t("LEAVE", "退社する"));
    this.back(ui);
  },
  v_kind: function (pid, ui, st, t) {
    var i, k, y;
    this.head(ui, "FOUND A COMPANY", "会社を作る", "#8a3040", "Choose the business (" + pfmt(coOf(pid) ? ECO.SUB_COST : ECO.CO_COST) + " Coins)", "業種を選んでください (" + pfmt(coOf(pid) ? ECO.SUB_COST : ECO.CO_COST) + "コイン)");
    for (i = 0; i < CO_KINDS.length; i++) {
      k = CO_KINDS[i]; y = 0.27 - i * 0.125; ui.button(0, y, 0.58, 0.113, k.color, t(k.en, k.jp), "kind:" + i, null); ui.item(-0.235, y, 0.075, k.item);
      ui.label(0.045, y + 0.024, 0.46, 0.055, t(k.en, k.jp) + (k.x > 0.1 ? t("  extra ", "  上乗せ ") + Math.round(k.x * 100) + "%" : ""), k.color, "#ffffff", false, [0, y]); this.text(ui, 0.045, y - 0.028, 0.033, t(k.den, k.djp), "#ffe8a0", null, 0.46);
    }
    this.text(ui, 0, -0.345, 0.034, t("The town pays the extra to the company", "上乗せ分は町から会社に支払われます"), "#cfd6e4"); this.back(ui, "co");
  },
  v_perk: function (pid, ui, st, t) {
    var self = this;
    this.head(ui, "PERKS", "会社の特典", "#a07a10", "For everybody who is in a company", "会社に入っている人みんなの特典です");
    [["BLOZON 15% cheaper", "通販がいつでも15%引き"], ["Work bonus: " + ECO.PERK_DAY + " a day", "納品した日は +" + ECO.PERK_DAY + "コイン"], ["Half the land tax", "土地税が半額"], ["2 more plots, 2 more machines", "町の土地と自販機が +2"], ["Loans at half the interest", "借金の利子が半額"], ["No fee on machine sales", "自販機の販売手数料なし"], ["No Coins lost at death", "倒れてもコインを落とさない"], ["A wage each day, bonuses", "毎日の給料とボーナス"]].forEach(function (q, i) { self.text(ui, -0.27, 0.285 - i * 0.047, 0.036, "+ " + t(q[0], q[1]), "#ffffff", "left"); });
    this.text(ui, 0, -0.1, 0.04, t("PRESIDENTS GET MORE", "社長だけの特典"), "#ffe070");
    [["Free business license", "営業許可証が無料"], [ECO.CO_START + " Coins for a new company", "設立祝い金 " + ECO.CO_START + "コイン"], ["3 more machines", "自販機がさらに +3台"], ["Staff earns by itself", "従業員が毎日自動で稼ぐ"], ["Listing, subsidiaries", "上場・子会社・買収ができる"]].forEach(function (q, i) { self.text(ui, -0.27, -0.155 - i * 0.047, 0.036, "+ " + t(q[0], q[1]), "#ffe8a0", "left"); });
    this.back(ui, "co");
  },
  v_group: function (pid, ui, st, t) {
    st.sub = 0; var c = coOf(pid), f = c && c.o === snsWho(pid) && coOffered(c), u, L, y = 0.2;
    this.head(ui, "GROUP", "会社グループ", "#8a3040", "Subsidiaries give half their profit", "子会社の利益の半分が親会社に入ります");
    if (!c) { this.need(pid, ui, t); this.back(ui, "co"); return; }
    if (f) {
      this.text(ui, 0, 0.295, 0.038, f[1].n + (f[0] === "buy" ? t(" would buy you: ", " から買収: ") + pfmt(coCost(c)) : t(" would join with you", " から合併の申し込み")), "#ffe070");
      ui.button(-0.148, 0.215, 0.284, 0.09, "#25a04a", "", "deal:1", st.sure === "deal1" ? t("SURE?", "本当に?") : t("YES", "受け入れる")); ui.button(0.148, 0.215, 0.284, 0.09, "#5a2028", "", "deal:0", t("NO", "断る")); y = 0.105;
    } else this.text(ui, 0, 0.285, 0.04, (u = coUp(c)) ? t("Parent: ", "親会社: ") + u.n : t("Your company: ", "自分の会社: ") + c.n, "#ffe070");
    L = coSubs(c); if (!L.length) this.text(ui, 0, y, 0.038, t("No subsidiaries", "子会社はまだありません"), "#ffffff");
    L.forEach(function (q, i) { ui.button(0, y - i * 0.095, 0.58, 0.085, coKind(q).color, "", c.o === snsWho(pid) ? "sub:" + q.id : "none", q.n + "  " + pfmt(coNet(q)) + coinWord(pid)); });
    if (c.o === snsWho(pid) && !c.p) { ui.button(0, -0.2, 0.58, 0.105, L.length < ECO.SUBS && c.m >= ECO.SUB_COST ? "#25a04a" : "#4a4c54", "", "go:kind", t("FOUND A SUBSIDIARY ", "子会社を作る ") + pfmt(ECO.SUB_COST)); ui.button(0, -0.32, 0.58, 0.105, "#a0562a", "", "go:deal", t("BUY OR JOIN A COMPANY", "買収・合併をする")); }
    else this.text(ui, 0, -0.25, 0.036, t("The president of the parent decides", "決めるのは親会社の社長です"), "#cfd6e4");
    this.back(ui, "co");
  },
  v_deal: function (pid, ui, st, t) {
    var c = coOf(pid), L = c ? coRank().filter(function (q) { return q !== c && (!q.p || q.p === c.id); }) : [], N = Math.max(1, Math.ceil(L.length / 4)), i, q, y;
    this.head(ui, "BUY / JOIN", "買収・合併", "#a0562a", "The other president has to say yes", "相手の社長が受け入れると成立します"); st.p = (st.p || 0) % N;
    if (!L.length) this.text(ui, 0, 0.15, 0.04, t("No other company", "ほかの会社がありません"), "#ffffff");
    for (i = 0; i < 4 && (q = L[st.p * 4 + i]); i++) {
      y = 0.255 - i * 0.13; ui.block(0, y, 0.58, 0.118, "#26262c", q.n, 0.012, null); this.text(ui, -0.27, y + 0.027, 0.038, q.n + (q.l ? " *" : ""), "#ffffff", "left", 0.25); this.text(ui, -0.27, y - 0.025, 0.032, q.p ? t("subsidiary", "子会社") : t("price ", "買収額 ") + pfmt(coCost(q)), "#ffd860", "left", 0.25);
      if (!q.p) ui.button(0.065, y, 0.145, 0.095, c.m >= coCost(q) ? "#25a04a" : "#4a4c54", "", "buyco:" + q.id, st.sure === "buyco" + q.id ? t("SURE?", "本当に?") : t("BUY", "買収")); ui.button(0.213, y, 0.135, 0.095, "#2a5ac0", "", "joinco:" + q.id, st.sure === "joinco" + q.id ? t("SURE?", "本当に?") : t("JOIN", "合併"));
    }
    this.text(ui, 0, -0.265, 0.034, t("Bought: it stays, as your subsidiary", "買収: 相手は子会社として残ります"), "#cfd6e4"); this.text(ui, 0, -0.31, 0.034, t("Joined: people and Coins come to you", "合併: 社員もお金も1つの会社になります"), "#cfd6e4");
    if (N > 1) ui.button(0, -0.375, 0.58, 0.075, "#3a4a6a", "", "page", t("NEXT ", "次へ ") + (st.p + 1) + "/" + N);
    this.back(ui, "group");
  },
  v_board: function (pid, ui, st, t) {                       // hiring notices
    var L = coRank().filter(function (c) { return c.h; }), N = Math.max(1, Math.ceil(L.length / 4)), mine = coOf(pid), w = snsWho(pid), i, c, y, k;
    st.p = (st.p || 0) % N; this.head(ui, "HIRING BOARD", "求人ボード", "#4a8a2a", "Apply. The company says yes or no", "応募すると、会社から返事が届きます");
    if (!L.length) { this.text(ui, 0, 0.17, 0.042, t("No company is hiring right now", "今は募集がありません"), "#ffffff"); this.text(ui, 0, 0.1, 0.036, t("Found your own, or come back later", "自分で設立するか、また見に来よう"), "#ffd860"); if (!mine) ui.button(0, -0.02, 0.58, 0.11, "#8a3040", "", "go:kind", t("FOUND ONE", "会社を作る")); }
    for (i = 0; i < 4 && (c = L[st.p * 4 + i]); i++) {
      y = 0.255 - i * 0.14; k = coKind(c); ui.button(0, y, 0.58, 0.127, "#26262c", "", "info:" + c.id, null); ui.item(-0.25, y, 0.065, k.item);
      this.text(ui, -0.21, y + 0.036, 0.038, c.n, "#ffffff", "left", 0.33); this.text(ui, -0.21, y - 0.003, 0.03, t(k.en, k.jp) + t(", ", "  ") + t("", CO_WAGE[c.v][1] + " ") + coWageText(pid, c), "#ffd860", "left", 0.33); this.text(ui, -0.21, y - 0.04, 0.03, c.i ? snsCut(c.i, 11) : t("Press to see more", "押すとくわしく見られます"), c.i ? "#ffffff" : "#a9d4ff", "left", 0.33);
      if (!mine) ui.button(0.2, y, 0.15, 0.095, c.a.some(function (q) { return q[0] === w; }) ? "#4a4c54" : "#25a04a", "", "applyco:" + c.id, c.a.some(function (q) { return q[0] === w; }) ? t("SENT", "応募済") : t("APPLY", "応募"));
    }
    if (N > 1) ui.button(0, -0.35, 0.58, 0.085, "#3a4a6a", "", "page", t("NEXT ", "次へ ") + (st.p + 1) + "/" + N);
    this.back(ui, "co");
  },
  v_info: function (pid, ui, st, t) {                        // one company, for everybody: what it writes about itself
    var c = coFind(st.info), k = c && coKind(c), w = snsWho(pid), L, sent;
    this.head(ui, "ABOUT THE COMPANY", "会社の紹介", "#4a8a2a", "Read it before you apply", "応募する前に読んでみよう");
    if (!c) { this.text(ui, 0, 0.15, 0.042, t("This company is gone", "この会社はもうありません"), "#ffffff"); this.back(ui, st.from || "board"); return; }
    ui.item(-0.24, 0.28, 0.075, k.item); this.text(ui, -0.18, 0.28, 0.052, c.n + (c.l ? " *" : ""), "#ffe070", "left", 0.44);
    L = c.i ? snsWrap(c.i, 15, 99).slice(0, 5) : [t("No text about the company yet", "会社の説明はまだありません")];
    for (var i = 0; i < L.length; i++) this.text(ui, -0.28, 0.205 - i * 0.045, 0.037, L[i], c.i ? "#ffffff" : "#a0a8b8", "left");
    [t("President: ", "社長: ") + (c.on || "-"), t("Business: ", "業種: ") + t(k.en, k.jp) + "   " + (c.w.length + 1) + "/" + ECO.CO_MEN + t(" people", "人"), t("Wage: ", "給料: ") + t(CO_WAGE[c.v][0], CO_WAGE[c.v][1]) + "  " + coWageText(pid, c), t("Your part of what you bring: ", "納品したときの取り分: ") + c.r + "%"].forEach(function (s, i) { ui.line(-0.28, -0.045 - i * 0.045, ecoFit(s, 0.036, 0.56), s, "#a9d4ff", "left"); });
    sent = c.a.some(function (q) { return q[0] === w; });
    if (coLead(pid, c)) ui.button(0, -0.3, 0.58, 0.105, "#2a5ac0", "", "about:" + c.id, t("WRITE THE TEXT (chat)", "説明を書く (チャットで入力)"));
    else if (!coOf(pid) && c.h) ui.button(0, -0.3, 0.58, 0.105, sent ? "#4a4c54" : "#25a04a", "", "applyco:" + c.id, sent ? t("SENT", "応募済") : t("APPLY", "この会社に応募する"));
    else if (!c.h) this.text(ui, 0, -0.3, 0.038, t("Not hiring right now", "今は募集していません"), "#ffd860");
    this.back(ui, st.from || "board");
  },
  v_work: function (pid, ui, st, t) {
    var c = coV(pid, st), L = this.goods(pid), N = Math.max(1, Math.ceil(L.length / 4)), i, y, it, n, q;
    this.head(ui, "WORK", "仕事 (納品)", "#25a04a", "Goods in, Coins for you and the company", "品物を渡すと、自分と会社にお金が入ります");
    if (!c) { this.need(pid, ui, t); this.back(ui, "co"); return; }
    st.p = (st.p || 0) % N; this.text(ui, 0, 0.3, 0.034, t("Your part: ", "自分の取り分: ") + c.r + "%" + t("   work today: ", "   今日の実績: ") + pfmt(coDone(pid, c)), "#a9d4ff");
    if (!L.length) { this.text(ui, 0, 0.18, 0.042, t("You carry nothing that they need", "納品できる物を持っていません"), "#ffffff"); this.text(ui, 0, 0.115, 0.034, t("They take: ", "受付中: ") + coGoods(c).slice(0, 4).map(function (g) { return ecoName(pid, g[0]); }).join(t(", ", "・")), "#ffd860"); }
    for (i = 0; i < 4 && (it = L[st.p * 4 + i]); i++) {
      y = 0.205 - i * 0.135; n = cashHave(pid, it[0]); q = coWorth(pid, c, it, n); ui.block(0, y, 0.58, 0.122, "#26262c", ecoName(pid, it[0]), 0.012, null); ui.item(-0.25, y, 0.07, it[0]);
      this.text(ui, -0.208, y + 0.027, 0.04, ecoName(pid, it[0]) + " x" + n, "#ffffff", "left", 0.32); this.text(ui, -0.208, y - 0.027, 0.032, t("you ", "自分 ") + pfmt(q[0]) + t(" / firm ", " / 会社 ") + pfmt(q[1]), "#80ff90", "left", 0.328); ui.button(0.2, y, 0.15, 0.095, "#25a04a", "", "work:" + it[0], t("GIVE", "納品"));
    }
    if (N > 1) ui.button(0, -0.35, 0.58, 0.085, "#3a4a6a", "", "page", t("NEXT ", "次へ ") + (st.p + 1) + "/" + N); else ui.button(0, -0.35, 0.58, 0.085, "#8a3040", "", "go:req", t("REQUESTS OF THE TOWN", "町の依頼を見る"));
    this.back(ui, "co");
  },
  v_books: function (pid, ui, st, t) {                       // 7 days as bars, the last one in numbers
    var c = coV(pid, st), i, mx = 1, q, h, G, self = this;
    this.head(ui, "BOOKS", "決算", "#3a4a6a", "Income - costs - tax = profit of a day", "収入 - 費用 - 税 = その日の利益です");
    if (!c) { this.need(pid, ui, t); this.back(ui, "co"); return; }
    G = c.g; G.forEach(function (g) { mx = Math.max(mx, Math.abs(g[4])); });
    if (!G.length) { this.text(ui, 0, 0.2, 0.042, t("No statement yet", "まだ決算がありません"), "#ffffff"); this.text(ui, 0, 0.14, 0.036, t("The first one comes tomorrow", "最初の決算は、日付が変わったあとです"), "#ffd860"); }
    for (i = 0; i < G.length; i++) { h = Math.max(0.012, Math.abs(G[i][4]) / mx * 0.17); ui.part(-0.24 + i * 0.08, 0.13 + h / 2, 0.06, h, G[i][4] < 0 ? "#ff5050" : "#40c060", 0.004, 0.012, G[i][4] < 0 ? "#ff5050" : "#40c060", t("Profit ", "利益 ") + self.num(G[i][4])); }
    if ((q = G[G.length - 1])) {
      this.text(ui, 0, 0.09, 0.034, t("Profit of the last ", "直近") + G.length + t(" days", "日分の利益"), "#a9d4ff");
      [[t("Income", "収入"), q[1], "#80ff90"], [t("Costs (wages, hiring)", "費用 (給料・採用)"), -q[2], "#ffb0a0"], [t("Tax 10%", "税 10%"), -q[3], "#ffb0a0"], [t("PROFIT", "利益"), q[4], q[4] < 0 ? "#ff8080" : "#ffe070"]].forEach(function (r, k) { var y = 0.02 - k * 0.062 - (k > 2 ? 0.01 : 0); self.text(ui, -0.26, y, 0.04, r[0], "#ffffff", "left", 0.34); self.text(ui, 0.26, y, 0.044, self.num(r[1]), r[2], "right", 0.2); });
    }
    this.text(ui, 0, -0.255, 0.038, t("The company owns ", "会社の資産 ") + pfmt(coNet(c)) + coinWord(pid), "#ffe070"); this.text(ui, 0, -0.305, 0.034, t("Statements so far: ", "これまでの決算: ") + c.t + t("", "回"), "#cfd6e4");
    ui.button(0, -0.375, 0.58, 0.075, "#3a7aff", "", "how:6", t("WHAT IS THIS?", "決算とは?")); this.back(ui, "co");
  },
  v_men: function (pid, ui, st, t) {
    var c = coV(pid, st), lead = coLead(pid, c), i, y, q;
    this.head(ui, "PEOPLE", "社員", "#2a5ac0", lead ? "Press a name to change. Gold: manager" : "Wages. Gold: manager", lead ? "名前を押すと変更できます (金色は部長)" : "働く人と給料です (金色は部長)");
    if (!c) { this.need(pid, ui, t); this.back(ui, "co"); return; }
    this.text(ui, 0, 0.3, 0.038, t("President: ", "社長: ") + c.on, "#ffe070");
    for (i = 0; i < c.w.length && i < 7; i++) {
      q = c.w[i]; y = 0.24 - i * 0.07; ui.button(0, y, 0.58, 0.064, i % 2 ? "#26304a" : "#2a3654", q[1], coBoss(pid, c) ? "man:" + i : "none", null);
      this.text(ui, -0.27, y, 0.036, q[1], q[2] ? "#ffe070" : "#ffffff", "left", 0.29); this.text(ui, 0.27, y, 0.03, coWageText(pid, c, q), "#cfd6e4", "right", 0.24);
    }
    if (!c.w.length) this.text(ui, 0, 0.14, 0.04, t("Nobody yet: invite, or hire", "まだ社員がいません。募集しよう"), "#ffffff");
    if (lead) {
      ui.button(-0.148, -0.265, 0.284, 0.085, "#2a5ac0", "", "go:inv", t("INVITE", "招待する")); ui.button(0.148, -0.265, 0.284, 0.085, c.h ? "#25a04a" : "#4a4c54", "", "notice", c.h ? t("HIRING: ON", "求人: 募集中") : t("HIRING: OFF", "求人: 停止中"));
      ui.button(-0.148, -0.36, 0.284, 0.085, "#4a8a2a", "", "info:" + c.id, t("ABOUT US", "会社の説明")); ui.button(0.148, -0.36, 0.284, 0.085, c.a.length ? "#c07a10" : "#4a4c54", "", "go:apply", t("APPLIED: ", "届いた応募 ") + c.a.length);
    }
    this.back(ui, "co");
  },
  v_man: function (pid, ui, st, t) {
    var c = coV(pid, st), q = c && c.w[st.man];
    this.head(ui, "ONE PERSON", "社員の管理", "#2a5ac0", "Only the president decides", "社長だけが変更できます");
    if (q && coBoss(pid, c)) {
      this.text(ui, 0, 0.28, 0.054, q[1], "#ffffff"); this.text(ui, 0, 0.215, 0.036, t("Work today ", "今日の実績 ") + pfmt(q[4]) + t("   in all ", "   合計 ") + pfmt(q[5]), "#a9d4ff");
      ui.button(0, 0.12, 0.58, 0.1, q[2] ? "#a07a10" : "#3a4a6a", "", "role", t("ROLE: ", "役職: ") + coRoleName(pid, q[2])); this.text(ui, 0, 0.05, 0.032, t("Managers may invite and take in people", "部長は社員の招待・採用ができます"), "#cfd6e4");
      ui.button(0, -0.02, 0.58, 0.1, "#3a4a6a", "", "wages:" + st.man, t("WAGE: ", "給料: ") + coWageText(pid, c, q));
      this.text(ui, 0, -0.09, 0.034, t("Bonus from the account ", "会社のお金でボーナス 残り ") + pfmt(c.m), "#ffe070"); [100, 500, 1000].forEach(function (n, i) { ui.button((i - 1) * 0.195, -0.17, 0.186, 0.09, "#25704a", "", "bonus:" + n, "+" + pfmt(n)); });
      ui.button(0, -0.33, 0.58, 0.085, "#5a2028", "", "kick:" + st.man, st.sure === "kick:" + st.man ? t("SURE? PRESS AGAIN", "もう一度押すと退社になります") : t("SEND AWAY", "退社させる"));
    } else this.text(ui, 0, 0.12, 0.04, t("Nobody here", "社員が見つかりません"), "#ffffff");
    this.back(ui, "men");
  },
  v_apply: function (pid, ui, st, t) {
    var c = coV(pid, st), i, y;
    this.head(ui, "APPLICATIONS", "届いた応募", "#c07a10", "Who may join the company?", "採用する人を選んでください");
    if (!c || !coLead(pid, c) || !c.a.length) { this.text(ui, 0, 0.17, 0.042, t("No applications", "応募はまだありません"), "#ffffff"); this.text(ui, 0, 0.1, 0.034, t("Put HIRING on to get some", "「求人」を募集中にすると届きます"), "#ffd860"); }
    else for (i = 0; i < c.a.length && i < 5; i++) { y = 0.27 - i * 0.12; this.text(ui, -0.27, y, 0.042, c.a[i][1], "#ffffff", "left", 0.27); ui.button(0.075, y, 0.13, 0.09, "#25a04a", "", "yes:" + i, t("YES", "採用")); ui.button(0.215, y, 0.13, 0.09, "#5a2028", "", "no:" + i, t("NO", "見送り")); }
    this.back(ui, "men");
  },
  v_inv: function (pid, ui, st, t) {
    var L = onlineIds().filter(function (p) { return p !== pid && !coOf(p); }), i;
    this.head(ui, "INVITE", "社員を招待", "#2a5ac0", "Players here without a company", "会社に入っていない人の一覧です");
    if (!L.length) this.text(ui, 0, 0.15, 0.04, t("Nobody to invite right now", "今は招待できる人がいません"), "#ffffff");
    for (i = 0; i < L.length && i < 7; i++) ui.button(0, 0.28 - i * 0.095, 0.58, 0.085, "#2a5ac0", "", "inv:" + L[i], pname(L[i]));
    this.back(ui, "men");
  },
  v_staff: function (pid, ui, st, t) {
    var c = coV(pid, st), boss = coBoss(pid, c), one, s;
    this.head(ui, "STAFF", "従業員", "#6a3a90", "They work by themselves, every day", "雇うと毎日自動で働いてくれます");
    if (!c) { this.need(pid, ui, t); this.back(ui, "co"); return; }
    one = Math.round(coMake(c, ecoEvent(), ecoDay())); s = stockFact(coKind(c));
    this.text(ui, 0, 0.28, 0.056, c.e + " / " + coStaffMost(c) + t(" people", " 人"), "#ffffff");
    this.text(ui, 0, 0.205, 0.038, t("Today each brings about ", "今日の稼ぎ 1人 約 ") + pfmt(one), "#80ff90"); this.text(ui, 0, 0.15, 0.038, t("Wage for each ", "給料 1人 ") + pfmt(ECO.WAGE), "#ffb0a0"); this.text(ui, 0, 0.092, 0.042, t("All together: ", "全員で差し引き ") + (one < ECO.WAGE ? "" : "+") + this.num(c.e * (one - ECO.WAGE)), "#ffe070");
    this.text(ui, 0, 0.035, 0.034, t("Why: ", "理由: ") + t(s[1], s[2]) + t(", people here ", "、今日来た社員 ") + c.u.length + t("", "人"), "#a9d4ff");
    if (boss) { ui.button(0, -0.06, 0.58, 0.11, c.e < coStaffMost(c) && c.m >= ECO.HIRE ? "#25a04a" : "#4a4c54", "", "staff:1", t("HIRE ONE  ", "1人雇う  ") + pfmt(ECO.HIRE)); ui.button(0, -0.175, 0.58, 0.085, "#5a2028", "", "staff:-1", st.sure === "fire" ? t("SURE? PRESS AGAIN", "もう一度押すと1人減ります") : t("LET ONE GO", "1人減らす")); }
    else this.text(ui, 0, -0.08, 0.036, t("The president hires staff", "雇うのは社長の仕事です"), "#ffffff");
    this.text(ui, 0, -0.255, 0.034, t("More people or a listing: more staff", "社員が増えるか上場で、もっと雇える"), "#cfd6e4"); this.text(ui, 0, -0.3, 0.034, t("They only work on days you play", "社員がだれか遊んだ日だけ働きます"), "#cfd6e4");
    ui.button(0, -0.375, 0.58, 0.075, "#3a7aff", "", "how:6", t("HOW IT WORKS", "くわしい説明")); this.back(ui, "co");
  },
  v_money: function (pid, ui, st, t) {
    var c = coV(pid, st), boss = coBoss(pid, c), i, N = [100, 1000, 10000];
    this.head(ui, "MONEY", "お金・給料", "#a07a10", "The account of the company", "会社の共同口座です");
    if (!c) { this.need(pid, ui, t); this.back(ui, "co"); return; }
    this.text(ui, 0, 0.29, 0.05, pfmt(c.m) + coinWord(pid), "#ffe070");
    for (i = 0; i < 3; i++) ui.button((i - 1) * 0.195, 0.205, 0.186, 0.09, "#25704a", "", "in:" + N[i], t("+", "入金 ") + pfmt(N[i]));
    if (c.l) this.text(ui, 0, 0.105, 0.034, t("Listed: Coins come out as dividends", "上場中は引き出せません (配当で受け取る)"), "#ffd860"); else if (boss) for (i = 0; i < 3; i++) ui.button((i - 1) * 0.195, 0.105, 0.186, 0.09, "#a0562a", "", "out:" + N[i], t("-", "出金 ") + pfmt(N[i]));
    if (boss) {
      ui.button(0, -0.005, 0.58, 0.095, "#3a4a6a", "", "wages:-1", t("WAGES: ", "給料の決め方: ") + coWageText(pid, c)); this.text(ui, 0, -0.07, 0.032, t("Managers get 1.5 times", "部長は1.5倍。人ごとの変更は「社員」で"), "#cfd6e4");
      ui.button(0, -0.14, 0.58, 0.095, "#3a4a6a", "", "rate", t("PART OF THE WORKER: ", "納品した人の取り分: ") + c.r + "%"); this.text(ui, 0, -0.205, 0.032, t("The rest goes to the company", "残りは会社の収入になります"), "#cfd6e4");
      if (c.l) { ui.button(0, -0.275, 0.58, 0.095, "#12507a", "", "div", t("DIVIDEND: ", "配当: 利益の ") + c.l.d + "%"); this.text(ui, 0, -0.34, 0.032, t("Part of the profit for all shareholders", "利益の一部を株主みんなに配ります"), "#cfd6e4"); }
    } else this.text(ui, 0, 0.0, 0.036, t("The president decides about wages", "給料を決めるのは社長です"), "#ffffff");
    this.back(ui, "co");
  },
  v_wage: function (pid, ui, st, t) {                        // how the company pays, or one person (st.wm)
    var c = coV(pid, st), q = c && c.w[st.wm], self = this, v;
    this.head(ui, "WAGES", "給料の決め方", "#a07a10", "Choose a way, then type the amount", "方式を選んで、金額や割合を入力します");
    if (!c || !coBoss(pid, c)) { this.text(ui, 0, 0.15, 0.036, t("The president decides about wages", "給料を決めるのは社長です"), "#ffffff"); this.back(ui, "co"); return; }
    this.text(ui, 0, 0.295, 0.038, q ? t("For ", "対象: ") + q[1] : t("For everybody. Managers: 1.5 times", "対象: 全員 (部長は1.5倍)"), "#ffe070"); v = coWay(c, q);
    CO_WAGE.forEach(function (w, i) { var y = 0.215 - i * 0.107; ui.button(0, y, 0.58, 0.098, i === v ? "#a07a10" : "#26304a", "", "way:" + i, null); self.text(ui, 0, y + 0.021, 0.042, t(w[0], w[1]), "#ffffff"); self.text(ui, 0, y - 0.024, 0.032, t(w[6], w[7]), "#cfe0ff"); });
    ui.button(0, -0.225, 0.58, 0.1, "#25704a", "", "amount", t("CHANGE: ", "変更する: ") + coWageText(pid, c, q));
    if (q) ui.button(0, -0.34, 0.58, 0.085, q[3] === null ? "#4a4c54" : "#3a4a6a", "", "way:base", t("SAME AS THE COMPANY", "会社の設定と同じにする")); else this.text(ui, 0, -0.33, 0.032, t("For one person: PEOPLE, press a name", "1人ずつ変えるには「社員」で名前を押す"), "#cfd6e4");
    this.back(ui, q ? "man" : "money");
  },
  v_ipo: function (pid, ui, st, t) {
    var c = coV(pid, st), boss = coBoss(pid, c), l = c && c.l, L, i, ok, self = this;
    this.head(ui, "LISTING", "上場", "#12507a", "Everybody can buy shares of the company", "会社の株をみんなが買えるようにします");
    if (l) {
      this.text(ui, 0, 0.28, 0.046, c.n + t(" is listed", " は上場中です"), "#ffe070");
      [[t("Price of a share", "株価"), pfmt(stockPrice("C" + c.id))], [t("First price", "上場したときの株価"), pfmt(l.p)], [t("Company value", "会社の値段"), pfmt(stockPrice("C" + c.id) * ECO.SHARES)], [t("Shares sold", "売れた株"), l.s + " / " + ECO.FLOAT], [t("Shareholders", "株主"), Object.keys(l.h).length + t("", "人")], [t("Dividend", "配当"), l.d + "%"]].forEach(function (r, k) { self.text(ui, -0.26, 0.205 - k * 0.062, 0.038, r[0], "#ffffff", "left", 0.34); self.text(ui, 0.26, 0.205 - k * 0.062, 0.042, r[1], "#ffe070", "right", 0.2); });
      ui.button(0, -0.21, 0.58, 0.1, "#1f8a48", "", "app:stock", t("SEE THE MARKET", "株の画面を開く"));
    } else {
      L = c ? coIpoList(c) : [[0, "3 statements (days)", "決算: 3日分"], [0, "The company owns " + pfmt(ECO.IPO_NET), "会社の資産: " + pfmt(ECO.IPO_NET)], [0, "Profit in the last 3 days", "最近3日の利益が黒字"], [0, "Fee: " + pfmt(ECO.IPO_FEE) + " Coins", "上場の手数料: " + pfmt(ECO.IPO_FEE) + "コイン"]];
      this.text(ui, 0, 0.29, 0.04, t("What is needed", "上場の条件"), "#ffe070");
      for (i = 0; i < 4; i++) { ok = L[i][0]; ui.block(-0.255, 0.215 - i * 0.075, 0.045, 0.045, ok ? "#25a04a" : "#5a3a40", ok ? "OK" : "-", 0.012, ok ? "OK" : "-"); this.text(ui, -0.215, 0.215 - i * 0.075, 0.038, t(L[i][1], L[i][2]), ok ? "#80ff90" : "#ffffff", "left", 0.48); }
      ok = c && L.every(function (q) { return q[0]; });
      this.text(ui, 0, -0.085, 0.034, t("You keep 50 of 100, players get 30", "100株のうち50株は社長、30株を売り出し"), "#cfd6e4"); this.text(ui, 0, -0.13, 0.034, t("Investors of the town buy 20 at once", "20株は町の投資家がすぐに買います"), "#cfd6e4");
      if (boss) ui.button(0, -0.215, 0.58, 0.11, ok ? "#25a04a" : "#4a4c54", "", "ipo", st.sure === "ipo" ? t("SURE? PRESS AGAIN", "もう一度押すと上場します") : ok ? t("GO PUBLIC", "上場する") : t("NOT READY YET", "条件がまだそろっていません")); else ui.button(0, -0.215, 0.58, 0.1, "#1f8a48", "", "app:stock", t("SEE THE MARKET", "株の画面を開く"));
    }
    ui.button(0, -0.335, 0.58, 0.085, "#3a7aff", "", "how:8", t("WHAT IS THIS?", "上場とは? (説明)")); this.back(ui, "co");
  },
  v_rank: function (pid, ui, st, t) {
    var L = coRank(), mine = coOf(pid), i, y;
    this.head(ui, "RANKING", "会社ランキング", "#3a4a6a", "Press a company to read about it  * = listed", "会社を押すと説明が見られます  * = 上場中");
    if (!L.length) this.text(ui, 0, 0.15, 0.04, t("No company yet", "まだ会社がありません"), "#ffffff");
    for (i = 0; i < L.length && i < 7; i++) { y = 0.27 - i * 0.085; ui.button(0, y, 0.58, 0.078, i % 2 ? "#26304a" : "#2a3654", "", "info:" + L[i].id, null); this.text(ui, -0.27, y, 0.042, (i + 1) + t(". ", "位 ") + L[i].n + (L[i].l ? " *" : ""), L[i] === mine ? "#80ff90" : i ? "#ffffff" : "#ffe070", "left", 0.4); this.text(ui, 0.27, y, 0.042, pfmt(coNet(L[i])), "#ffe070", "right", 0.14); }
    this.back(ui, "co");
  },
  v_news: function (pid, ui, st, t) {
    var e = ecoEvent(), f = ecoForecast(), m = ecoMood(), N = ecoNewsAll(), i, d = ecoDay();
    this.head(ui, "ECONOMY NEWS", "経済ニュース", "#7a4a10", "Read this before you buy stocks", "株を買う前にチェックしよう");
    ui.block(0, 0.265, 0.58, 0.115, "#1f3a5a", t("TODAY", "今日"), 0.012, null); this.text(ui, 0, 0.292, 0.033, t("TODAY", "今日のイベント"), "#a9d4ff"); this.text(ui, 0, 0.245, 0.042, e.en ? t(e.en, e.jp) : "-", "#ffffff");
    ui.block(0, 0.14, 0.58, 0.115, "#4a3a1a", t("TOMORROW", "明日"), 0.012, null); this.text(ui, 0, 0.167, 0.033, t("TOMORROW, THEY SAY (right 7 of 10)", "明日のうわさ (当たるのは10回に7回)"), "#ffd860"); this.text(ui, 0, 0.12, 0.042, f.en ? t(f.en, f.jp) : "-", "#ffffff");
    this.text(ui, 0, 0.045, 0.038, t("Economy: ", "景気: ") + t(mac().en, mac().jp) + t("  loans ", "  金利 ") + macPct(ecoLoanRate(pid)) + t("  index ", "  株価指数 ") + pfmt(ecoIndex()), m < 0.94 ? "#ff9a9a" : "#80ff90");
    this.text(ui, 0, -0.015, 0.034, ECO.MACRO ? t("Next phase, they say: ", "次の景気のうわさ: ") + t(macNext().en, macNext().jp) : t("COMPANIES", "会社のニュース"), "#a9d4ff");
    for (i = 0; i < 4 && N[i]; i++) this.text(ui, -0.28, -0.07 - i * 0.055, 0.036, (d - N[i][0] < 1 ? t("NEW ", "新 ") : t("", "")) + t(N[i][1], N[i][2]), "#ffffff", "left");
    if (!N.length) this.text(ui, 0, -0.08, 0.036, t("Nothing yet", "まだありません"), "#ffffff");
    ui.button(-0.148, -0.35, 0.284, 0.095, "#1f8a48", "", "app:stock", t("STOCKS", "株の画面へ")); ui.button(0.148, -0.35, 0.284, 0.095, "#3a7aff", "", "how:7", t("HOW TO", "株の買い方")); this.back(ui);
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
    var L = ecoL(pid), n = ecoLoanMax(pid), back = Math.ceil(n * (1 + ecoLoanRate(pid)));
    this.head(ui, "LOAN", "借金", "#3a6a7a", "30% of what you earn pays it back", "収入の30%が自動で返済に回ります");
    if (L.l > 0) {
      this.text(ui, 0, 0.26, 0.05, t("To pay back: ", "残り ") + pfmt(L.l) + coinWord(pid), "#ff9a8a"); this.text(ui, 0, 0.19, 0.036, t("No sending and no requests till then", "返済中は送金と依頼ができません"), "#ffffff");
      ui.button(-0.148, 0.07, 0.284, 0.12, "#25704a", "", "less:500", t("PAY 500", "500 返す")); ui.button(0.148, 0.07, 0.284, 0.12, "#25a04a", "", "less:all", t("PAY ALL", "全部返す"));
      ui.button(0, -0.22, 0.58, 0.085, ecoCanBroke(pid) ? "#8a2028" : "#4a4c54", "", "broke", st.sure === "broke" ? t("ALL COINS GO. SURE?", "所持金も失います。本当に?") : t("FILE FOR BANKRUPTCY", "自己破産を申請する"));
    } else if (ecoPen(pid)) { this.text(ui, 0, 0.24, 0.042, t("Bankrupt: no loans for ", "自己破産中: あと ") + ecoPen(pid) + t(" min", "分"), "#ff9a8a"); this.text(ui, 0, 0.17, 0.034, t("Work and trade to get your credit back", "働いて信用スコアを取り戻そう"), "#ffffff"); }
    else if (n) {
      this.text(ui, 0, 0.26, 0.05, t("You can borrow ", "借りられる額 ") + pfmt(n), "#ffe070"); this.text(ui, 0, 0.19, 0.036, t("To pay back: ", "返済額 ") + pfmt(back) + t(" (interest ", " (金利 ") + macPct(ecoLoanRate(pid)) + ")", "#ffffff");
      ui.button(0, 0.07, 0.58, 0.12, "#a0562a", "", "borrow", st.sure === "borrow" ? t("SURE? PRESS AGAIN", "もう一度押すと借ります") : t("BORROW ", "借りる ") + pfmt(n));
    } else { this.text(ui, 0, 0.24, 0.04, t("Not yet: earn " + ECO.LOAN_FIRST + " Coins first", "あと " + pfmt(ECO.LOAN_FIRST - (L.k || 0)) + "コイン稼ぐと借りられます"), "#ffffff"); this.text(ui, 0, 0.17, 0.034, t("CASH, requests and work count", "換金・町の依頼・PCの仕事が対象です"), "#cfd6e4"); }
    this.text(ui, 0, -0.06, 0.036, t("Paid back so far: ", "これまでの完済: ") + (L.r || 0) + t(" times", "回"), "#a9d4ff"); this.text(ui, 0, -0.12, 0.034, t("Credit score ", "信用スコア ") + ecoVu(pid) + " / 1000" + (ecoVu(pid) < 300 ? t(": half the loan", "  借入は半額まで") : ecoVu(pid) >= 700 ? t(": -2% interest", "  金利 -2%") : ""), "#ffe070");
    ui.button(0, -0.345, 0.58, 0.11, "#1f8a48", "", "app:bank", t("TO THE BANK (deposit)", "銀行に預ける・引き出す"));
    this.back(ui);
  },

  onClick: function (pid, btn, ui) {
    var st = ui.state, i = btn.indexOf(":"), k = i < 0 ? btn : btn.slice(0, i), a = i < 0 ? "" : btn.slice(i + 1), n = Number(a), sure = st.sure, c = coV(pid, st), h, g;
    var twice = function (w) { if (sure === w) return true; st.sure = w; return false; };      // the second press does it
    st.sure = null;
    if (ECO_BIZ.hasOwnProperty(k)) { ECO_BIZ[k](pid, st, a, sure); return true; }
    if (k === "go") { ecoFirst(pid, st, a); return true; }
    if (k === "tip") { st.view = k; st.tip = a; return true; }
    if (k === "more") { st.more = !st.more; return true; }
    if (k === "how") { st.view = "how"; st.how = n; return true; }
    if (k === "app") { ecoOpen(pid, a); return false; }
    if (k === "arrow") { g = ecoG(pid); if (ecoGoal(pid)) { g.a = g.a ? 0 : 1; ecoGSave(pid); ecoArrow(pid); if (g.a) ecoGoalSay(pid); } return true; }
    if (k === "skip") { if (twice("skip")) tuCommand(pid, "skip"); return true; }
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
    if (k === "type") { ecoAsk(pid, st.view === "rset" ? "rent" : "price", "Type the price into the chat.", "値段を数字でチャットに入力してください。"); return true; }
    if (k === "put") { if (ecoReqNew(pid, st.item, st.q, st.price)) { st.view = "req"; st.tab = 1; st.p = 0; } return true; }
    if (k === "job") { if (ecoJob(pid) !== a && (!ecoJob(pid) || twice(a))) ecoJobSet(pid, a); return true; }
    if (k === "lic") { if (!ecoLic(pid) && twice("lic")) ecoLicBuy(pid); return true; }
    if (k === "ahead") { h = twLand(a); if (twMine(pid, h) && typeof TW_OWN[h.n][2] === "number") ecoTaxAhead(pid, h); return true; }
    if (k === "warptown") { if (twDone()) warpPlayer(pid, [TW.x + 0.5, TW.y + 1, TW.z + 0.5], "home"); return false; }
    if (k === "land" || k === "shop" || k === "wild") { ecoOpen(pid, "shop", { view: k === "shop" ? "main" : k }); return false; }
    if (k === "take") { ecoBoxTake(pid); return true; }
    if (k === "gift") { ecoGift(pid, n); return true; }
    if (k === "borrow") { if (twice("borrow")) ecoLoanTake(pid); return true; }
    if (k === "less") { ecoLoanLess(pid, a === "all" ? Infinity : n); savePhoneData(pid); return true; }
    if (k === "kind" && c) { if (c.o === snsWho(pid)) ecoAsk(pid, "co", "Type the name of the subsidiary into the chat (12 letters).", "子会社の名前をチャットに入力してください (12文字まで)。", n + 10); return true; }
    if (k === "kind") { if (PD(pid).coins < ECO.CO_COST) coSay(pid, "You need " + pfmt(ECO.CO_COST) + " Coins in the wallet.", "財布に " + pfmt(ECO.CO_COST) + "コイン必要です。", "#ff8080"); else if (!c) ecoAsk(pid, "co", "Type the name of the company into the chat (12 letters).", "会社の名前をチャットに入力してください (12文字まで)。", n); return true; }
    if (k === "join") { coJoin(pid); return true; }
    if (k === "info") { st.from = st.view; st.info = n; st.view = "info"; return true; }
    if (k === "about") { if (coLead(pid, coFind(n))) ecoAsk(pid, "about", "Type the text about your company into the chat (" + ECO.CO_TEXT + " letters). - takes it away. Be nice: insults can get you banned.", "会社の説明をチャットに入力してください (" + ECO.CO_TEXT + "文字まで)。「なし」で消せます。誹謗中傷などを書くとBANされる可能性があります。", n); return true; }
    if (k === "applyco") { coApply(pid, coFind(n)); return true; }
    if (!c) return true;
    h = c.w[st.man];
    if (k === "sub") { st.sub = n; st.view = "co"; return true; }
    if (k === "deal") { if (!n || twice("deal1")) coReply(pid, c, !!n); return true; }
    if (k === "buyco" || k === "joinco") { if (twice(k + n)) coOffer(pid, c, coFind(n), k === "buyco" ? "buy" : "join"); return true; }
    if (k === "in") coMove(pid, c, n);
    else if (k === "out") coMove(pid, c, -n);
    else if (k === "inv") coInvite(pid, c, a);
    else if (k === "work") coWork(pid, c, ecoItem(a), 9999);
    else if (k === "leave" && twice("leave")) { if (coBoss(pid, c)) { coEnd(pid, c); st.sub = 0; } else coOut(snsWho(pid), c); }
    else if (k === "notice" && coLead(pid, c)) { c.h = c.h ? 0 : 1; coSave(c); }
    else if (k === "yes" || k === "no") coAnswer(pid, c, n, k === "yes");
    if (!coBoss(pid, c)) return true;                        // the rest is for the president
    if (k === "man") { st.man = n; st.view = "man"; }
    else if (k === "role") coRoleSet(pid, c, h);
    else if (k === "wages") { st.wm = n; st.view = "wage"; }
    else if (k === "way") { h = c.w[st.wm]; if (a === "base") { if (h) coWageSet(pid, c, h, null, null); } else if (CO_WAGE[n] && n !== coWay(c, h)) coWageSet(pid, c, h, n, CO_WAGE[n][4]); }
    else if (k === "amount") { h = CO_WAGE[coWay(c, c.w[st.wm])]; ecoAsk(pid, "wage", "Type the number into the chat (0 - " + pfmt(h[5]) + ").", "数字をチャットに入力してください (0〜" + pfmt(h[5]) + ")。"); }
    else if (k === "bonus") coBonus(pid, c, h, n);
    else if (k === "kick" && c.w[n] && twice("kick:" + n)) { coOut(c.w[n][0], c); st.view = "men"; }
    else if (k === "staff") { if (n > 0 || twice("fire")) coHire(pid, c, n); }
    else if (k === "rate") { c.r = ECO.CO_RATE[(ECO.CO_RATE.indexOf(c.r) + 1) % ECO.CO_RATE.length]; coSave(c); }
    else if (k === "div" && c.l) { c.l.d = ECO.CO_DIV[(ECO.CO_DIV.indexOf(c.l.d) + 1) % ECO.CO_DIV.length]; coSave(c); }
    else if (k === "ipo" && !c.l && coIpoList(c).every(function (q) { return q[0]; }) && twice("ipo")) coIpo(pid, c);
    return true;
  }
});
