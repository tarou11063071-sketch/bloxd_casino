// ============================================================================
// 12_econ_app2.js  -  More pages of the app Town Life: biz (the phase, menu), auc, aucnew, rent, rset, ct, ct1, ctnew, fact, make, whole
//   The rules: 10_econ_macro.js, 10_econ_auction.js, 10_econ_b2b.js. ECO_BIZ: what the buttons do (asked first by onClick of 12_econ_app.js)
// ============================================================================
var ECO_BIZ = null, ECO_BIZ_VIEW = /^(biz|fun|news|loan|tax|auc|aucnew|rent|rset|ct|ct1|ctnew|fact|make|whole|use|ship)$/;
// The page EXPLAIN: what it is, 3 steps, an example with numbers, good to know. It comes by itself the first time that a page is opened (ecoG(pid).h: seen)
var ECO_TIP = {
  biz: ["ECONOMY", "景気とは？", ["Good and bad times take turns", "1. Good times: sell your things", "2. Bad times: buy cheap stocks", "3. Demand over 100%: sell it now", "Diamond 200, in a bubble 270", "It changes every 12 minutes"], ["良い時と悪い時が順番に来ます", "1. 好景気とバブル: 品物を売る", "2. 不況と恐慌: 安い株を買う", "3. 需給が100%より上の品は売り時", "ダイヤ200 → バブルなら270コイン", "12分ごとに変わり、金利も動きます"]],
  auc: ["AUCTION", "オークションとは？", ["Who offers the most gets it", "1. Press BID: the Coins are held", "2. Somebody bids more: Coins back", "3. Time is over: the highest wins", "Highest bid 500, the next is 550", "Things you win come to your BOX"], ["一番高い値段を付けた人が買えます", "1.「入札」を押す (コインを預ける)", "2. 上回られたらコインは戻る", "3. 時間切れで最高額の人が落札", "最高額が500なら、次の入札は550", "落札した品は「受取」に届きます"]],
  rent: ["RENTING", "賃貸とは？", ["Lend land, or use the land of others", "1. Owner: press LET, choose the rent", "2. Tenant: press RENT two times", "3. The tenant builds and opens a shop", "Rent 200: the owner gets 200 a day", "3 days not paid: the rent ends"], ["土地を貸す、または人の土地を借りる", "1. 持ち主:「貸す」で家賃を選ぶ", "2. 借りる人:「借りる」を2回押す", "3. 借りた土地に建築やお店ができる", "家賃200なら、持ち主に毎日200コイン", "3日分払えないと契約は終わります"]],
  fact: ["FACTORY", "工場とは？", ["Here you make any item you like", "1. Set your land to FACTORY (/use)", "2. Stand there, choose an item", "3. Pay for the materials: done", "Bread: made for 50, BLOZON 100", "Or put it into the WHOLESALE"], ["好きなアイテムを何でも作れる場所です", "1. 自分の土地の用途を「工場」にする", "2. その土地に立って、作る物を選ぶ", "3. 材料費を払うと、すぐ完成", "パン: 工場は50、通販は100コイン", "「卸売」に出して人に売ることもできます"]],
  whole: ["WHOLESALE", "卸売とは？", ["Buy from factories, sell for more", "1. Press BUY", "2. Fetch it, or ask a carrier", "3. Put it into your own machine", "Buy for 400, sell for 500: +100", "No machine yet? See MY SHOP"], ["工場から仕入れて、高く売ります", "1.「仕入れる」を押す", "2. 工場へ取りに行くか運送屋に頼む", "3. 自分の自販機に入れて値段を決める", "400で仕入れて500で売ると +100", "自販機がないときは「お店アプリ」へ"]],
  ct: ["CONTRACT", "契約とは？", ["Sell to one player again and again", "1. Choose player, thing and price", "2. The other one presses ACCEPT", "3. The seller presses DELIVER NOW", "64 Coal for 400 Coins each time", "Every 10 minutes, also by itself"], ["同じ相手に何度も売る約束です", "1. 相手・品物・値段を決めて申し込む", "2. 相手が「契約を結ぶ」を押す", "3. 売る人が「納品する」を押す", "石炭64個を、1回400コインで納品", "10分に1回。自動納品もできます"]],
  loan: ["LOAN", "借金と信用とは？", ["Borrow now, pay back later", "1. BORROW: Coins in your wallet", "2. 30% of your income pays it back", "3. Paid back: your credit goes up", "Borrow 500 at 8%: pay back 540", "You can not pay? File bankruptcy"], ["今コインを借りて、あとで返します", "1.「借りる」で財布にコインが入る", "2. 稼いだ額の30%が自動で返済", "3. 返し終わると信用スコアが上がる", "500を金利8%で借りると、540を返す", "返せないときは自己破産もできます"]]
}, ECO_TIP_OF = { aucnew: "auc", rset: "rent", ct1: "ct", ctnew: "ct" }, ECO_TIP_HOW = { req: 2, job: 2, tax: 3, board: 5, work: 5, men: 5, staff: 6, books: 6, news: 7, ipo: 8, fund: 10 };
function ecoFirst(pid, st, v) {                              // open the page v, the first time its explanation
  var g = ecoG(pid); st.view = v; st.p = st.how = 0;
  if (ECO_TIP.hasOwnProperty(v) && !(g.h || {})[v]) { g.h = g.h || {}; g.h[v] = 1; ecoGSave(pid); st.tip = v; st.view = "tip"; }
  return st;
}
function bizKey(pid, st) { return [ECO_VER, ecoL(pid).rk, ECO.MACRO ? macSlot() + "." + macLeft() : 0, aucAll().map(function (l) { return Math.ceil(l.e / 10000); }).join(), (vmHand(pid) || {}).name, ecoPen(pid), /^(fact|make)$/.test(st.view) ? (faHere(pid) || {}).n + st.fs : ""].join(";"); }
function ecoShortIt(pid, it) { return snsCut(ecoName(pid, it[0]), 6); }
function rentList(pid) { var w = snsWho(pid), f = function (p) { var o = TW_OWN[p.n], r = rentOf(p); return !o ? 0 : r && r.w === w ? 3 : o[0] === w ? 2 : r && !r.w ? 1 : 0; }; return twLands().map(function (p) { return [f(p), p]; }).filter(function (q) { return q[0]; }).sort(function (a, b) { return b[0] - a[0]; }); }
function faGet(a) { var i = a.indexOf(":"); return faAll().filter(function (s) { return String(s[0]) === a.slice(0, i) && s[1] === a.slice(i + 1); })[0]; }
(function () {
  var A = APP_REGISTRY.eco, GO = "#25a04a", NO = "#4a4c54", BLUE = "#3a4a6a", W = "#ffffff", GOLD = "#ffe070", SOFT = "#cfd6e4";
  function row(self, ui, y, item, a, b, c, ink) {            // a dark row: picture and up to 3 lines
    ui.block(0, y, 0.58, 0.122, "#26262c", a, 0.012, null); ui.item(-0.248, y, 0.07, item);
    self.text(ui, -0.204, y + 0.036, 0.038, a, W, "left", 0.31); self.text(ui, -0.204, y - 0.003, 0.031, b, "#ffd860", "left", 0.31); self.text(ui, -0.204, y - 0.04, 0.031, c, ink || SOFT, "left", 0.31);
  }
  function more(ui, st, n, per, y, t) { var N = Math.max(1, Math.ceil(n / per)); st.p = (st.p || 0) % N; if (N > 1) ui.button(0.148, y, 0.284, 0.085, BLUE, "", "page", t("NEXT ", "次へ ") + (st.p + 1) + "/" + N); return N > 1; }
  function twice(st, sure, w) { if (sure === w) return true; st.sure = w; return false; }
  function sure(st, w, t, s) { return st.sure === w ? t("SURE?", "本当に?") : s; }

  A.v_tip = function (pid, ui, st, t) {
    var v = ECO_TIP.hasOwnProperty(st.tip) ? st.tip : "biz", q = ECO_TIP[v], L = t(q[2], q[3]), i;
    ui.block(0, 0.42, 0.58, 0.1, "#3a7aff", t(q[0], q[1]), 0.012);
    this.text(ui, 0, 0.315, 0.042, L[0], GOLD);
    for (i = 1; i < 4; i++) ui.block(0, 0.32 - i * 0.105, 0.58, 0.093, "#26262c", L[i], 0.012, null), this.text(ui, -0.272, 0.32 - i * 0.105, 0.042, L[i], W, "left", 0.545);
    ui.block(0, -0.135, 0.58, 0.125, "#1f5a3a", L[4], 0.012, null); this.text(ui, 0, -0.105, 0.032, t("EXAMPLE", "たとえば"), "#a9ffc0"); this.text(ui, 0, -0.155, 0.042, L[4], W);
    this.text(ui, 0, -0.24, 0.036, L[5], SOFT);
    ui.button(0, -0.345, 0.58, 0.115, GO, "", "go:" + v, t("OK, LET'S GO", "わかった、はじめる")); this.back(ui);
  };
  A.v_biz = function (pid, ui, st, t) {
    var m = mac(), n = macNext(), L = PHONE_CONFIG.CASH_ITEMS.slice().sort(function (a, b) { return ecoPct(b) - ecoPct(a); }), a = L[0], b = L[L.length - 1], B, i, off = !ECO.MACRO, y;
    this.head(ui, "ECONOMY", "経済メニュー", "#7a4a10", "The phase changes every " + ECO.MACRO_MS / 60000 + " minutes", "景気は " + ECO.MACRO_MS / 60000 + "分ごとに変わります");
    ui.block(0, 0.25, 0.58, 0.14, m.color, t(m.en, m.jp), 0.012, null);
    this.text(ui, 0, 0.29, 0.046, t("NOW: ", "今の景気: ") + t(m.en, m.jp) + (off ? "" : t(", ", "  あと") + macLeft() + t(" min", "分")), W); this.text(ui, 0, 0.243, 0.034, t("CASH x", "換金 x") + m.cash + t("   loans ", "   金利 ") + macPct(ecoLoanRate(pid)), GOLD); this.text(ui, 0, 0.202, 0.032, t(m.een, m.ejp), W);
    if (!off) this.text(ui, 0, 0.152, 0.034, t("Next, they say: ", "次のうわさ (7割当たる): ") + t(n.en, n.jp), "#a9d4ff");
    this.text(ui, 0, 0.103, 0.034, t("Demand ", "需給 ") + ecoShortIt(pid, a) + " " + ecoPct(a) + "%" + " / " + ecoShortIt(pid, b) + " " + ecoPct(b) + "%", "#80ff90");
    B = [["auc", "AUCTION " + aucAll().length, "オークション " + aucAll().length, "#a0562a"], ["rent", "RENT LAND", "土地の賃貸", "#3a6a2a"], ["ct", "CONTRACTS", "BtoB契約", "#2a5ac0"], ["fact", "FACTORY", "工場", "#6a3a90"], ["whole", "WHOLESALE", "卸売 (仕入れ)", "#8a3040"], ["loan", "LOAN, CREDIT", "ローン・信用", "#3a6a7a"], ["use", "LAND USE", "土地の用途", "#4a7a2a"], ["ship", "TRANSPORT " + shAll().length, "運送 " + shAll().length, "#c07a10"]];
    for (i = 0; i < 8; i++) { y = 0.03 - Math.floor(i / 2) * 0.091; ui.button(i % 2 ? 0.148 : -0.148, y, 0.284, 0.083, B[i][3], "", "go:" + B[i][0], t(B[i][1], B[i][2])); }
    ui.button(-0.148, -0.335, 0.284, 0.095, "#a07a10", "", "app:cash", t("SELL NOW", "換金する")); ui.button(0.148, -0.335, 0.284, 0.095, "#1f8a48", "", "app:stock", t("STOCKS", "株を見る")); this.back(ui);
  };
  A.v_auc = function (pid, ui, st, t) {
    var L = aucAll(), w = snsWho(pid), i, l, y;
    this.head(ui, "BLOXAUCTION", "オークション", "#a0562a", "The highest bid wins. Others get it back", "最高額の人が落札。負けた人には返金されます");
    more(ui, st, L.length, 4, -0.36, t);
    if (!L.length) this.text(ui, 0, 0.17, 0.042, t("Nothing here right now", "今は出品がありません"), W);
    for (i = 0; i < 4 && (l = L[st.p * 4 + i]); i++) {
      y = 0.262 - i * 0.133; row(this, ui, y, aucIcon(l), aucName(pid, l), l.b ? t("Bid ", "最高額 ") + pfmt(l.b) + " " + snsCut(l.v, 5) + t(", now ", "、次 ") + pfmt(aucNext(l)) : t("From ", "開始 ") + pfmt(l.m), t("left ", "残り ") + aucTime(pid, l) + (l.o ? "" : t("  seized", "  差し押さえ")), l.e < 60000 ? "#ff9a8a" : SOFT);
      ui.button(0.2, y, 0.15, 0.1, l.w === w ? "#a07a10" : l.o === w ? NO : GO, "", "bid:" + l.i, l.w === w ? t("LEADING", "最高額") : l.o === w ? t("YOURS", "自分") : t("BID", "入札"));
    }
    ui.button(L.length > 4 ? -0.148 : 0, -0.36, L.length > 4 ? 0.284 : 0.58, 0.085, "#b07010", "", "go:aucnew", t("SELL SOMETHING", "自分も出品する")); this.back(ui, "biz");
  };
  A.v_aucnew = function (pid, ui, st, t) {
    var h = vmHand(pid), i, P = [100, 500, 1000, 5000]; st.price = st.price || 100;
    this.head(ui, "SELL AT AUCTION", "出品する", "#b07010", "Hold it in your hand. All of it is sold", "手に持っている物を、まとめて出品します");
    if (h) { ui.item(0, 0.24, 0.12, h.name); this.text(ui, 0, 0.14, 0.044, faName(pid, h.name) + " x" + h.n, W); } else this.text(ui, 0, 0.2, 0.042, t("Your hand is empty", "手に何も持っていません"), W);
    this.text(ui, 0, 0.07, 0.044, t("First price ", "開始価格 ") + pfmt(st.price) + coinWord(pid), GOLD);
    for (i = 0; i < 4; i++) ui.button((i - 1.5) * 0.147, -0.02, 0.138, 0.09, st.price === P[i] ? PCOL.GOLD : BLUE, "", "bprice:" + P[i], pfmt(P[i]));
    ui.button(0, -0.12, 0.58, 0.085, "#50545e", "", "type", t("TYPE THE PRICE (chat)", "価格を入力 (チャット)")); this.text(ui, 0, -0.19, 0.034, ECO.AUC_MS / 60000 + t(" minutes, fee 5%", "分間・手数料 5%"), SOFT);
    ui.button(0, -0.29, 0.58, 0.115, h ? GO : NO, "", "list", sure(st, "list", t, t("PUT IT UP", "この内容で出品する"))); this.back(ui, "auc");
  };
  A.v_rent = function (pid, ui, st, t) {
    var L = rentList(pid), i, q, r, p, y;
    this.head(ui, "RENT LAND", "土地の賃貸", "#3a6a2a", "Own land: earn rent. No land: rent some", "持ち主は家賃収入。土地がない人は借りて開店");
    more(ui, st, L.length, 4, -0.36, t);
    if (!L.length) { this.text(ui, 0, 0.17, 0.042, t("No land for rent yet", "まだ賃貸の土地がありません"), W); this.text(ui, 0, 0.1, 0.035, t("Buy land, then RENT OUT", "土地を買うと、ここで賃貸に出せます"), "#ffd860"); }
    for (i = 0; i < 4 && (q = L[st.p * 4 + i]); i++) {
      p = q[1]; r = rentOf(p); y = 0.262 - i * 0.133;
      row(this, ui, y, "Maple Log", twName(pid, p), r ? t("Rent a day ", "家賃 1日 ") + pfmt(r.p) : t("Not for rent", "賃貸に出していません"), q[0] === 3 ? t("You rent it", "あなたが借りています") : q[0] < 2 ? t("Owner ", "大家 ") + TW_OWN[p.n][1] : r && r.w ? t("Rented by ", "借り手 ") + r.n : t("Your land", "自分の土地"), q[0] > 1 ? "#80ff90" : SOFT);
      ui.button(0.2, y, 0.15, 0.1, q[0] === 3 ? "#5a2028" : q[0] < 2 ? GO : r && r.w ? NO : "#a0562a", "", (q[0] === 3 ? "unrent:" : q[0] < 2 ? "dorent:" : "rset:") + p.n, sure(st, "r" + p.n, t, q[0] === 3 ? t("END", "解約") : q[0] < 2 ? t("RENT", "借りる") : r && r.w ? t("RENTED", "貸出中") : t("LET", "貸す")));
    }
    ui.button(L.length > 4 ? -0.148 : 0, -0.36, L.length > 4 ? 0.284 : 0.58, 0.085, "#c8502a", "", "shop", t("MY SHOP", "お店アプリ")); this.back(ui, "biz");
  };
  A.v_rset = function (pid, ui, st, t) {
    var p = st.land && twLand(st.land), r = rentOf(p), P = [50, 100, 200, 500, 1000, 2000], i;
    this.head(ui, "RENT OUT", "賃貸に出す", "#a0562a", "Choose the rent for a day", "1日の家賃を選ぶと、すぐに募集が始まります");
    if (!twMine(pid, p)) { this.text(ui, 0, 0.15, 0.042, t("This is not your land", "自分の土地ではありません"), W); this.back(ui, "rent"); return; }
    this.text(ui, 0, 0.27, 0.05, twName(pid, p), W); this.text(ui, 0, 0.2, 0.042, r ? t("Rent: ", "家賃: ") + pfmt(r.p) + coinWord(pid) + t(" a day", " / 日") : t("Not for rent", "募集していません"), GOLD);
    for (i = 0; i < 6; i++) ui.button((i % 3 - 1) * 0.195, 0.1 - Math.floor(i / 3) * 0.105, 0.186, 0.095, r && r.p === P[i] ? PCOL.GOLD : BLUE, "", "rate2:" + P[i], pfmt(P[i]));
    ui.button(0, -0.11, 0.58, 0.085, "#50545e", "", "type", t("TYPE THE RENT (chat)", "家賃を入力 (チャット)"));
    this.text(ui, 0, -0.185, 0.034, t("Who rents may build there, you not", "貸している間、建築できるのは借り手だけ"), SOFT); this.text(ui, 0, -0.23, 0.034, t("The rent comes to your bank", "家賃は毎日、あなたの銀行に届きます"), SOFT);
    ui.button(0, -0.33, 0.58, 0.095, r ? "#5a2028" : NO, "", "rate2:0", t("STOP RENTING OUT", "募集をやめる")); this.back(ui, "rent");
  };
  A.v_ct = function (pid, ui, st, t) {
    var L = ctMine(pid), w = snsWho(pid), i, q;
    this.head(ui, "B2B CONTRACTS", "BtoB契約", "#2a5ac0", "Deliver again and again for a fixed price", "決めた値段で、くり返し納品する約束です");
    if (!L.length) this.text(ui, 0, 0.17, 0.042, t("No contracts yet", "まだ契約がありません"), W);
    for (i = 0; i < L.length && i < 5; i++) { q = L[i]; ui.button(0, 0.27 - i * 0.105, 0.58, 0.095, !q.ok ? q.by === w ? NO : "#c07a10" : q.s === w ? "#25704a" : "#2a5ac0", "", "ct:" + q.i, (q.s === w ? t("SELL ", "納品 ") : t("BUY ", "仕入 ")) + faName(pid, q.t) + " x" + q.q + "  " + pfmt(q.p)); }
    this.text(ui, 0, -0.245, 0.034, t("Orange: an offer for you", "オレンジ = あなたへの申し込み"), SOFT);
    ui.button(0, -0.335, 0.58, 0.115, L.length < ECO.CTS ? GO : NO, "", "go:ctnew", t("NEW CONTRACT", "新しい契約を申し込む")); this.back(ui, "biz");
  };
  A.v_ct1 = function (pid, ui, st, t) {
    var q = ctFind(pid, st.ct), w = snsWho(pid), sell = q && q.s === w, c = q && ctPayer(q), own = coOf(pid);
    this.head(ui, "CONTRACT", "契約の内容", "#2a5ac0", sell === true ? "You deliver, the buyer pays at once" : "It is brought to you, you pay at once", sell === true ? "あなたが納品すると、すぐ代金が入ります" : "品物が届くと、すぐ代金が支払われます");
    if (!q) { this.text(ui, 0, 0.15, 0.042, t("This contract has ended", "この契約は終わりました"), W); this.back(ui, "ct"); return; }
    ui.item(-0.2, 0.25, 0.11, q.t); this.text(ui, -0.12, 0.275, 0.044, faName(pid, q.t) + " x" + q.q, W, "left", 0.4); this.text(ui, -0.12, 0.215, 0.044, pfmt(q.p) + coinWord(pid) + t(" each time", " / 1回"), GOLD, "left", 0.4);
    this.text(ui, 0, 0.145, 0.036, q.sn + t(" sells to ", " → ") + q.bn, "#a9d4ff"); this.text(ui, 0, 0.095, 0.034, q.ok ? t("Delivered ", "納品 ") + q.n + t(" times", "回") + (ctWait(q) ? t(", next in ", "、次まで ") + ctWait(q) + t(" min", "分") : t(", ready", "、納品できます")) : t("Waits for the answer", "返事を待っています"), W);
    if (!q.ok) { if (q.by !== w) ui.button(0, 0, 0.58, 0.115, GO, "", "ctyes", t("ACCEPT", "この契約を結ぶ")); }
    else if (sell) { ui.button(0, 0, 0.58, 0.115, ctWait(q) ? NO : GO, "", "deliver", t("DELIVER NOW", "納品する")); ui.button(0, -0.125, 0.58, 0.095, q.a ? "#25704a" : NO, "", "auto", q.a ? t("BY ITSELF: ON", "在庫があれば自動納品: オン") : t("BY ITSELF: OFF", "自動納品: オフ")); }
    if (!sell && own && own.o === w) ui.button(0, -0.125, 0.58, 0.095, "#8a3040", "", "payer", c ? t("PAID BY: COMPANY", "支払い: 会社のお金") : t("PAID BY: ME", "支払い: 自分の口座"));
    ui.button(0, -0.33, 0.58, 0.095, "#5a2028", "", "ctstop", sure(st, "ctstop", t, t("END IT", "この契約をやめる"))); this.back(ui, "ct");
  };
  A.v_ctnew = function (pid, ui, st, t) {
    var O = onlineIds().filter(function (p) { return p !== pid && PPD[p]; }), to, i, P = [10, 100, 1000];
    if (!st.item) st.item = "Wheat"; st.q = st.q || 64; st.price = st.price || 300; st.w = O.length ? ((st.w || 0) + O.length) % O.length : 0; to = O[st.w]; st.to = to;
    this.head(ui, "NEW CONTRACT", "契約を申し込む", "#2a5ac0", "Choose the partner, the thing, the price", "相手・品物・値段を決めます");
    ui.button(0, 0.285, 0.58, 0.08, "#3a3a44", "", "with:1", to ? t("WITH ", "相手: ") + pname(to) + "  >" : t("Nobody else is here", "ほかの人がいません"));
    ui.button(0, 0.19, 0.58, 0.08, st.sell ? "#25704a" : "#2a5ac0", "", "role2", st.sell ? t("I DELIVER TO THEM", "自分が納品する側") : t("THEY DELIVER TO ME", "相手に納品してもらう"));
    ui.button(-0.235, 0.09, 0.11, 0.09, "#3a3a44", "", "ask:-1", "<"); ui.button(0.235, 0.09, 0.11, 0.09, "#3a3a44", "", "ask:1", ">"); ui.item(-0.12, 0.09, 0.075, st.item); this.text(ui, 0.045, 0.09, 0.042, faName(pid, st.item), W, null, 0.22);
    ui.button(0, 0.005, 0.58, 0.065, BLUE, "", "hand", t("WHAT I HOLD IN MY HAND", "手に持っている物にする"));
    i = ECO_QTY[(ECO_QTY.indexOf(st.q) + 1) % 4]; ui.button(0, -0.08, 0.58, 0.08, BLUE, "", "qty:" + i, t("AMOUNT ", "個数 ") + st.q + "  >  " + i);
    ui.button(-0.2205, -0.17, 0.138, 0.08, "#50545e", "", "prc:0", t("TO 1", "1に戻す")); for (i = 0; i < 3; i++) ui.button((i - 0.5) * 0.147, -0.17, 0.138, 0.08, "#2a6a4a", "", "prc:" + P[i], "+" + P[i]);
    this.text(ui, 0, -0.24, 0.038, faName(pid, st.item) + " x" + st.q + " = " + pfmt(st.price) + coinWord(pid) + t(" each time", " / 1回"), "#ffd860");
    ui.button(0, -0.335, 0.58, 0.11, to ? GO : NO, "", "offer", t("SEND THE OFFER", "この内容で申し込む")); this.back(ui, "ct");
  };
  A.v_fact = function (pid, ui, st, t) {                     // choose what to make: 8 pictures on a page
    var q = FA_LIST[st.fc = (st.fc || 0) % FA_LIST.length], L = st.fs ? faFind(pid, st.fs) : faThings(q[3]), N = Math.max(1, Math.ceil(L.length / 8)), i, x, y; st.p = (st.p || 0) % N;
    ui.button(-0.235, 0.42, 0.11, 0.1, "#3a3a44", "", "fc:" + (FA_LIST.length - 1), "<"); ui.block(0, 0.42, 0.34, 0.1, st.fs ? BLUE : q[2], st.fs ? t("SEARCH", "検索結果") : t(q[0], q[1]), 0.012); ui.button(0.235, 0.42, 0.11, 0.1, "#3a3a44", "", "fc:1", ">");
    this.text(ui, 0, 0.345, 0.036, st.fs && !L.length ? t("Nothing found: ", "見つかりません: ") + st.fs : faHere(pid) ? t("What do you want to make?", "何を作りますか？") : t("You can make things on your factory land", "工場の土地の中で作れます"), GOLD);
    for (i = 0; i < 8 && (q = L[st.p * 8 + i]); i++) { x = (i % 4 - 1.5) * 0.148; y = 0.225 - Math.floor(i / 4) * 0.205; ui.button(x, y, 0.138, 0.19, "#26262c", faName(pid, q), "fi:" + q, null); ui.item(x, y, 0.115, q); }
    ui.button(-0.148, -0.145, 0.284, 0.085, "#2a6a4a", "", "fsearch", t("SEARCH", "名前で探す")); if (N > 1) ui.button(0.148, -0.145, 0.284, 0.085, BLUE, "", "page", t("NEXT ", "次へ ") + (st.p + 1) + "/" + N);
    ui.button(-0.148, -0.24, 0.284, 0.085, "#50545e", "", "fhand", t("LIKE MY HAND", "手の物と同じ物")); ui.button(0.148, -0.24, 0.284, 0.085, "#8a3040", "", "go:whole", t("WHOLESALE", "卸売"));
    if (!faHere(pid)) ui.button(0, -0.335, 0.58, 0.085, "#c07a10", "", "tofa", faLand(pid) ? t("SHOW THE WAY", "工場へ案内") : t("MAKE MY LAND A FACTORY", "土地の用途を工場にする")); this.back(ui, "biz");
  };
  A.v_make = function (pid, ui, st, t) {
    var n = st.fi || "Bread", c = faCost(n), q = st.fq || 1, m = st.fm || 1.5, p = faHere(pid), Q = [1, 10, 32, 64];
    this.head(ui, "MAKE", "生産", "#6a3a90", c < 2 ? "" : "Materials for one: " + pfmt(c) + " Coins", "材料費は1個 " + pfmt(c) + "コイン");
    ui.item(0, 0.225, 0.13, n); this.text(ui, 0, 0.115, 0.05, faName(pid, n) + " x" + q, W);
    Q.forEach(function (k, i) { ui.button((i - 1.5) * 0.148, 0.035, 0.138, 0.085, k === q ? GO : "#3a3a44", "", "fq:" + k, String(k)); });
    this.text(ui, 0, -0.035, 0.04, t("Cost: ", "代金: ") + pfmt(c * q) + coinWord(pid), PD(pid).coins >= c * q ? GOLD : "#ff9090");
    if (!p) { ui.button(0, -0.13, 0.58, 0.11, "#c07a10", "", "tofa", faLand(pid) ? t("SHOW THE WAY", "工場へ案内") : t("MAKE MY LAND A FACTORY", "土地の用途を工場にする")); this.text(ui, 0, -0.225, 0.036, t("You make things on your factory land", "工場の土地の中で作れます"), SOFT); }
    else {
      ui.button(0, -0.12, 0.58, 0.11, GO, "", "make", t("MAKE IT", "作って受け取る"));
      if (faBoss(pid, p)) { ui.button(0, -0.23, 0.58, 0.085, "#8a3040", "", "stock", t("MAKE IT FOR THE WHOLESALE", "作って卸売に出す")); ui.button(0, -0.325, 0.58, 0.075, BLUE, "", "fm", t("Wholesale price of one: ", "卸売の値段 (1個): ") + pfmt(Math.ceil(c * m)) + "  x" + m + " >"); }
    }
    this.back(ui, "fact");
  };
  A.v_whole = function (pid, ui, st, t) {
    var L = faAll(), i, q, y, n, p, c, o;
    this.head(ui, "WHOLESALE", "卸売 (仕入れ)", "#8a3040", "Buy from factories, sell in your shop", "工場から仕入れて、自分のお店で売ろう");
    if (!L.length) { this.text(ui, 0, 0.17, 0.042, t("No goods right now", "今は製品がありません"), W); this.text(ui, 0, 0.1, 0.035, t("Factories put their goods here", "工場で「作って卸売に出す」と並びます"), "#ffd860"); }
    more(ui, st, L.length, 4, -0.36, t);
    for (i = 0; i < 4 && (q = L[st.p * 4 + i]); i++) {
      p = twLand(q[0]); c = coLand(p); y = 0.262 - i * 0.133; n = faBatch(q); o = p && faBoss(pid, p);
      row(this, ui, y, q[1], faName(pid, q[1]) + " x" + (o ? q[2] : n), pfmt((o ? 1 : n) * q[3]) + coinWord(pid) + (o ? t(" each", " / 1個") : ""), (c ? c.n : (TW_OWN[q[0]] || [])[1] || "") + t("  stock ", "  在庫 ") + q[2]);
      ui.button(0.2, y, 0.15, 0.1, o ? "#50545e" : PD(pid).coins >= n * q[3] ? GO : NO, "", (o ? "fatake:" : "fabuy:") + q[0] + ":" + q[1], o ? t("TAKE", "取出") : t("BUY", "仕入れ"));
    }
    ui.button(L.length > 4 ? -0.148 : 0, -0.36, L.length > 4 ? 0.284 : 0.58, 0.085, "#c8502a", "", "shop", t("MY SHOP", "お店アプリ")); this.back(ui, "biz");
  };

  A.v_use = function (pid, ui, st, t) {
    var L = twOwned(pid), p = L.filter(function (q) { return q.n === (st.land || (luHere(pid) || {}).n) || String(q.n) === st.land; })[0] || L[0], i, u, k = luOf(p);
    this.head(ui, "LAND USE", "土地の用途", "#4a7a2a", "Each change costs " + ECO.USE, "変更は1回 " + ECO.USE + "コイン"); this.back(ui, "biz");
    if (!p) { this.text(ui, 0, 0.17, 0.042, t("You have no land yet", "まだ土地を持っていません"), W); return; }
    st.land = String(p.n); ui.button(0, 0.285, 0.58, 0.075, "#3a3a44", "", "uland", twName(pid, p) + (coLand(p) ? t(" (company)", " (会社)") : "") + (L.length > 1 ? "  >" : ""));
    for (i = 0; i < 6; i++) { u = LAND_USE[i]; ui.button(0, 0.18 - i * 0.1, 0.58, 0.09, i === k ? GO : u[2], "", "uset:" + i, null); this.text(ui, 0, 0.202 - i * 0.1, 0.042, t(u[0], u[1]) + (i === k ? t(" (now)", " (今)") : ""), W); this.text(ui, 0, 0.158 - i * 0.1, 0.03, t(u[3], u[4]), "#e8e8f0"); }
  };
  A.v_ship = function (pid, ui, st, t) {
    var w = snsWho(pid), L = shAll().slice().sort(function (a, b) { return (b.o === w || b.w === w) - (a.o === w || a.w === w); }), i, q, y, m, b;
    this.head(ui, "TRANSPORT", "運送", "#c07a10", "GO: fetch it. ASK: a carrier", "案内: 自分で取りに行く / 依頼: 運送屋に頼む");
    if (!L.length) { this.text(ui, 0, 0.17, 0.042, t("No goods on the way", "荷物はありません"), W); this.text(ui, 0, 0.1, 0.035, t("Jobs for carriers come here too", "運び屋の仕事もここに並びます"), GOLD); }
    more(ui, st, L.length, 4, -0.36, t);
    for (i = 0; i < 4 && (q = L[st.p * 4 + i]); i++) {
      y = 0.262 - i * 0.133; m = q.o === w; b = Math.max(1, Math.ceil((q.e - Date.now()) / 60000)) + t(" min", "分");
      row(this, ui, y, Object.keys(q.g)[0], shWhat(pid, q), q.n + " > " + t("box", "受取") + "  " + pfmt(q.p) + coinWord(pid), !q.s ? t("Waits in the factory ", "工場で保管中 ") + b : q.s === 1 ? t("Comes within ", "あと ") + b + t("", "以内に到着") : t("A player brings it", "プレイヤーが運送中"));
      if (m && !q.s) ui.button(0.2, y + 0.028, 0.15, 0.05, "#c07a10", "", "ship:" + q.i, t("ASK", "依頼"));
      if (m && !q.s || q.w === w) ui.button(0.2, m ? y - 0.028 : y, 0.15, m ? 0.05 : 0.1, BLUE, "", "shgo:" + q.i, t("GO", "案内"));
      if (!m && q.s === 1) ui.button(0.2, y, 0.15, 0.1, GO, "", "shtake:" + q.i, t("TAKE", "受ける"));
    }
    ui.button(L.length > 4 ? -0.148 : 0, -0.36, L.length > 4 ? 0.284 : 0.58, 0.085, "#8a3040", "", "go:whole", t("WHOLESALE", "卸売を見る"));
    this.back(ui, "biz");
  };

  var ct = function (f) { return function (pid, st) { var q = ctFind(pid, st.ct); if (q) f(q, pid, st); }; };
  ECO_BIZ = {
    bid: function (pid, st, a) { aucBid(pid, aucFind(Number(a))); },
    bprice: function (pid, st, a) { st.price = Number(a); },
    list: function (pid, st, a, was) { if (twice(st, was, "list") && aucSell(pid, st.price)) st.view = "auc"; },
    rset: function (pid, st, a) { if (!(rentOf(twLand(a)) || {}).w) { st.view = "rset"; st.land = a; } },
    rate2: function (pid, st, a) { rentSet(pid, twLand(st.land), Number(a)); },
    dorent: function (pid, st, a, was) { if (twice(st, was, "r" + a)) rentTake(pid, twLand(a)); },
    unrent: function (pid, st, a, was) { var p = twLand(a); if ((rentOf(p) || {}).w === snsWho(pid) && twice(st, was, "r" + a)) rentEnd(p); },
    ct: function (pid, st, a) { st.view = "ct1"; st.ct = Number(a); },
    ctyes: ct(function (q, pid) { ctYes(pid, q); }),
    deliver: ct(function (q, pid) { if (q.s === snsWho(pid)) ctDeliver(q); }),
    auto: ct(function (q, pid) { if (q.s === snsWho(pid)) { q.a = q.a ? 0 : 1; ctSave(); } }),
    payer: ct(function (q, pid) { var c = coOf(pid); if (q.b === snsWho(pid) && c && c.o === q.b) { q.c = ctPayer(q) ? 0 : c.id; ctSave(); } }),
    ctstop: function (pid, st, a, was) { var q = ctFind(pid, st.ct); if (q && twice(st, was, "ctstop")) { ctStop(q); st.view = "ct"; } },
    "with": function (pid, st, a) { st.w = (st.w || 0) + Number(a); },
    role2: function (pid, st) { st.sell = !st.sell; },
    offer: function (pid, st) { if (st.to && ctNew(pid, st.to, st.sell, st.item, st.q, st.price)) st.view = "ct"; },
    fc: function (pid, st, a) { st.fc = st.fs ? st.fc : (st.fc + Number(a)) % FA_LIST.length; st.fs = null; st.p = 0; },
    fi: function (pid, st, a) { if (faOk(a)) { st.fi = a; st.view = "make"; } },
    fq: function (pid, st, a) { st.fq = Number(a); },
    fm: function (pid, st) { var M = [1.2, 1.5, 2, 3]; st.fm = M[(M.indexOf(st.fm || 1.5) + 1) % 4]; },
    fsearch: function (pid) { ecoAsk(pid, "make", "Type the name of any item into the chat, for example: diamond sword", "作りたい物の名前をチャットに入力してください。例: ダイヤの剣 (英語の diamond sword でも探せます)"); },
    fhand: function (pid, st) { var h = vmHand(pid); if (!h || !faOk(h.name)) ecoNo(pid, "Hold the thing that you want to have again.", "同じ物を作りたいアイテムを手に持ってください。"); else { st.fi = h.name; st.view = "make"; } },
    make: function (pid, st) { faMake(pid, st.fi || "Bread", st.fq || 1, 0); },
    stock: function (pid, st) { if (faMake(pid, st.fi || "Bread", st.fq || 1, st.fm || 1.5)) { st.view = "whole"; st.p = 0; } },
    fabuy: function (pid, st, a) { if (faBuy(pid, faGet(a))) st.view = "ship"; },
    fatake: function (pid, st, a) { if (faTake(pid, faGet(a)) && !faHere(pid)) st.view = "ship"; },
    ship: function (pid, st, a) { shAsk(pid, shFind(+a)); },
    shtake: function (pid, st, a) { shTake(pid, shFind(+a)); },
    shgo: function (pid, st, a) { ecoGo(pid, "ship:" + a); },
    tofa: function (pid, st) { var p = faLand(pid); if (p) ecoGo(pid, "n:" + p.n); else if (twOwned(pid).length) st.view = "use"; else ecoNo(pid, "Buy land first.", "先に土地を買ってください。"); },
    uset: function (pid, st, a) { luSet(pid, twLand(st.land), +a); },
    uland: function (pid, st) { var L = twOwned(pid), i = L.map(function (p) { return String(p.n); }).indexOf(st.land); if (L.length) st.land = String(L[(i + 1) % L.length].n); },
    broke: function (pid, st, a, was) { if (!ecoCanBroke(pid) || twice(st, was, "broke")) ecoBroke(pid); }
  };
})();
