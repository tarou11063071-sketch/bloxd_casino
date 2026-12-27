// ============================================================================
// 04_epc_e_net.js  -  Computer: BloxNet Browser, the web pages of this world, and the best lists behind bloxnet://ranking
// ----------------------------------------------------------------------------
// Pages: NET_PAGES (address, name, words that lead there when they are typed). News of the server owner: PHONE_CONFIG.NET_NEWS.
// Best lists (DB_NET, for the whole world): { coins, likes, bm, sw0, sw1, sw2: [[who, name, value] ... 5] }
// ============================================================================
var NET = null, NET_NEW = false, NET_AT = 0;
function netTops(k) { if (!NET) NET = snsRead(PHONE_CONFIG.DB_NET) || {}; return Array.isArray(NET[k]) ? NET[k] : (NET[k] = []); }
function netPut(pid, k, v, low) {                            // low: the smallest number is the best
  var L = netTops(k), who = snsWho(pid), was = JSON.stringify(L);
  L = L.filter(function (q) { return q[0] !== who; });
  if (v > 0) L.push([who, pname(pid), v]);
  L.sort(function (a, b) { return low ? a[2] - b[2] : b[2] - a[2]; }); NET[k] = L.slice(0, 5);
  if (JSON.stringify(NET[k]) !== was) NET_NEW = true;
}
function netLikes(who) { return snsStore().posts.reduce(function (n, p) { return n + (p.by === who ? snsLikes(p) : 0); }, 0); }
function monOn() { return typeof bmG === "function"; }              // the paste file is built without Blokemon (too many characters for the game)
function netRanks(pid) { var d = PD(pid), G = monOn() ? bmG(pid) : null; netPut(pid, "coins", d.coins + d.bank); netPut(pid, "likes", netLikes(snsWho(pid))); if (G) netPut(pid, "bm", G.w || 0); }      // every 30 seconds, and when the page is opened
function netFlush(now) { if (NET_NEW && now - NET_AT > 60000) { NET_NEW = false; NET_AT = now; snsSave(PHONE_CONFIG.DB_NET, NET); } }

var NET_PAGES = [["home", "Home", "ホーム", "house", /^(home|top|ホーム|トップ)$/i], ["news", "News", "ニュース", "file-lines", /news|event|update|ニュース|速報|イベント/i], ["ranking", "Ranking", "ランキング", "ranking-star", /rank|top ?5|ランキング|順位|最速/i],
  ["wiki", "Wiki", "攻略Wiki", "bookmark", /wiki|guide|help|攻略|ガイド|操作|使い方/i], ["market", "Market", "市況", "gauge-high", /market|stock|price|株|相場|市況|値段|景気|金利/i], ["auction", "BloxAuction", "BloxAuction", "coins", /auction|bid|オークション|競売|入札/i], ["secret", "Secret", "裏情報", "user-secret", /secret|hidden|gold|ひみつ|秘密|裏|隠し/i]];
// [name, words, lines] in both languages; | = next line
var NET_WIKI = [
  ["Phone", "スマホ", "Right click with the Smartphone, or type /phone.|Look at a button and click. HOME, CLOSE: at the bottom.|New apps: STORE. Money: BANK, CASH and the games.|Photos: CAMERA. They are in the ALBUM and on the SNS.|Language and time zone: SETTINGS.", "スマホを持って右クリック、または /phone で開きます。|ボタンを見てクリック。下のバーがホームと閉じるです。|アプリは「ストア」で追加。お金は銀行・換金・ゲームで。|写真は「カメラ」で撮影、アルバムとSNSで見られます。|言語とタイムゾーンは「設定」で変えられます。"],
  ["Computer", "パソコン", "Desktop: look at a desk, type /pc place, right click it.|Laptop: look at a desk, right click: it stays there. Battery: 30 minutes.|[_] minimize   [口] bigger screen   [X] close the window|CPU = work pay, GPU = Sweeper pay, SSD = pictures.|Some pages have no bookmark. Players keep s _ c _ _ t s.", "デスクトップ: 机を見て /pc place で設置し、右クリックで起動。|ノートPC: 机を見て右クリックで置く。バッテリーは30分です。|[_] 最小化   [口] 画面を大きく   [X] 閉じる|強化: CPU=仕事の報酬、GPU=マインの報酬、SSD=絵の保存枠。|ブックマークに出ないページもあります。合言葉は「ひ?つ」。"],
  ["Blokemon", "ブロモン", "Meet them in high grass. Weaken them, throw a ball.|Water beats fire, fire beats grass, grass beats water.|Nature: one value +10%, another -10%. Free to change.|PC BOX: swap the team, choose 4 moves, compare two.|3 or more in the team: battles against other players.", "草むらを歩くと野生のブロモンが出ます。弱らせてボールを投げよう。|水は炎に、炎は草に、草は水に強いです。|性格で1つの能力が+10%、別の1つが-10%。無料で変更できます。|PCのブロモンボックスで入れ替え・技の編成・比較ができます。|手持ち3体以上で、ほかの人と対戦やランク戦ができます。"],
  ["BloxSweeper", "マイン", "Open all cells without a mine. The first click is safe.|A number = how many mines are in the 8 cells around it.|[FLAG] marks a mine. Then [OPEN] on a number that has|all of its flags opens the other cells around it.|Pay: 20 / 50 / 120 Coins (all games: 300 a day at most).", "地雷のないマスを全部開けばクリア。最初の1マスは必ず安全。|数字は、まわり8マスにある地雷の数です。|[旗] で地雷に目印。旗がそろった数字を [開く] で押すと、|まわりのマスをまとめて開けます。|報酬: 初級20・中級50・上級120コイン (ゲーム全体で1日300まで)。"],
  ["BloxPaint", "ペイント", "Choose a color, look at a dot, click. FILL paints an area.|LINE: click once, draw with your eyes, click again.|UNDO takes back up to 20 steps.|SAVE: 3 pictures, every level of the SSD gives one more (up to 8).|Then: wallpaper of PC and phone, or a post on BLOXGRAM.", "色を選び、マスを見てクリック。「塗る」は範囲をまとめて塗ります。|「なぞり描き」: クリックで開始、視線で描いて、もう一度で終了。|「戻す」で20手まで戻せます。|保存は3枚、SSDを強化するごとに+1枚 (最大8枚)。|作品はPCとスマホの壁紙や、BLOXGRAMの投稿に使えます。"],
  ["Stocks", "株と上場", "A stock is a small part of a company. Buy low, sell high.|The news move the price at once: read what is up tomorrow.|A company of players can get on the market: 100 shares.|If you own some, you get dividends: a part of the profit.|Never put in Coins that you need. Prices also fall.", "株は会社の持ち分です。安く買い、高く売ると利益になります。|イベントは株価にすぐ反映。「明日のうわさ」を見て先に動こう。|プレイヤーの会社も上場できます。1社100株です。|株を持っていると、利益の一部が配当として届きます。|値下がりもします。生活に必要なお金は入れないこと。"],
  ["Company", "会社", "Found one for 3,000 Coins in the Business Center, or apply.|People bring goods (WORK), hired staff works by itself.|Each day: income - wages - 10% tax = profit.|3 statements, 20,000 Coins and a profit: ready for the market.|Vending machines need land that you have bought (/land).", "ビジネスセンターで3千コインで設立、または求人に応募します。|社員は品物を納品、雇った従業員は毎日自動で働きます。|1日ごとの決算: 収入 - 費用 - 税10% = 利益。|決算3回・資産2万・黒字がそろうと、上場できます。|自販機を置けるのは、買った土地だけです (/land)。"]];
var NET_TIPS = ["Prices tend to come back to: BLOXD 100, Diamond 500, Casino 200, Mining 120, Foods 80, Estate 300.|The rumour about tomorrow is right 7 times out of 10.|A desktop PC pays 10% more for work than a laptop, before any upgrade.|CASH: 9 Raw Gold are worth more than 5 Gold Bars.|BloxSweeper: 1-2-1 in a line: mines beside both 1, none beside the 2.|Blokemon: a resting move and a good defense beat most trainers.", "戻りやすい株価: BLOXD 100・ダイヤ 500・カジノ 200・鉱業 120・食品 80・不動産 300。|「明日のうわさ」が当たるのは10回に7回。先に買うなら少しだけ。|デスクトップPCは強化前でも、ノートPCより仕事の報酬が10%多い。|換金: 金の原石9個は、金インゴット5個より高く売れます。|マイン: 一列に並んだ 1-2-1 は、1の前が地雷、2の前は安全。|ブロモン: 回復技と高い防御で、たいていのトレーナーに勝てます。"];
if (!monOn()) { NET_WIKI = NET_WIKI.filter(function (q) { return q[0] !== "Blokemon"; }); NET_WIKI.push(["Economy", "景気と商売", "ECONOMY: good times: sell. Bad times: buy cheap stocks.|AUCTION: press BID. If you lose, your Coins come back.|RENT: lend your land, or open a shop on rented land.|FACTORY: materials in, better goods out. Then WHOLESALE.|CONTRACT: deliver the same thing again and again.|Where: phone > Town Life > ECONOMY. HELP on every page.", "景気: 良い時は売る、悪い時は安い株を買う。|オークション: 「入札」を押すだけ。負けたらコインは戻ります。|賃貸: 土地を貸して家賃をもらう、または借りてお店を開く。|工場: 用途を「工場」にした土地に製造機を置き、材料を入れて作ります。|BtoB契約: 決めた値段で、同じ品を何度も納品します。|場所: スマホの「くらし」>「経済メニュー」。各画面に「説明」あり。"]); NET_TIPS = NET_TIPS.map(function (q) { return q.slice(0, q.lastIndexOf("|")); }); }      // the tip about Blokemon is the last one

function netFind(s) {                                        // what was typed -> page, or "wiki:n", or null
  var i, q = String(s).toLowerCase().replace(/^\s+|\s+$/g, "").replace(/^\w+:\/\//, "").replace(/\/+$/, "");
  for (i = 0; i < NET_PAGES.length; i++) if (q === NET_PAGES[i][0]) return q;
  for (i = 0; i < NET_WIKI.length; i++) if (q && (NET_WIKI[i][0].toLowerCase() === q || NET_WIKI[i][1] === q)) return "wiki:" + i;
  for (i = NET_PAGES.length - 1; i >= 0; i--) if (NET_PAGES[i][4].test(q)) return NET_PAGES[i][0];
  for (i = 0; q.length > 1 && i < NET_WIKI.length; i++) if (NET_WIKI[i].join("|").toLowerCase().indexOf(q) >= 0) return "wiki:" + i;
  return null;
}
function netGo(pid, st, to, typed) {
  st.h = (st.h || ["home"]).slice(0, (st.i || 0) + 1); st.bad = to ? "" : snsCut(snsClean(typed || "", 40), 20);
  to = to || "404"; if (st.h[st.h.length - 1] !== to) st.h.push(to);
  if (st.h.length > 20) st.h.shift(); st.i = st.h.length - 1;
  if (to === "secret" && !PCD(pid).sec) { PCD(pid).sec = 1; pcSave(pid); pcSay(pid, "You found a hidden page! It is in the bookmarks now.", "隠しページを発見! ブックマークに追加しました。", "#ffd860"); pSound(pid, "big"); }
}
function pcTyped(pid, w, text) {                             // PENDING_CHAT { pc: "url" }: an address or a word for the browser
  var ph = PHONES[pid], word = String(text).toLowerCase().trim();
  if (!ph || ph.app !== "pc:net" || word === "cancel" || word === "キャンセル") return;
  netGo(pid, ph.appState["pc:net"], netFind(text), text); phoneRenderApp(ph);
}
function netMood(s) { var k = stockPrice(s.id) / (s.co ? coValue(s.co) : s.base); return k < 0.75 ? ["cheap: buy", "割安・買い時", "#6df0a0"] : k > 1.3 ? ["high: sell", "割高・売り時", "#ff9a9a"] : ["normal", "ふつう", "#ffffff"]; }
pcApp("net", "BloxNet Browser", "BloxNetブラウザ", "globe", "#1a7a8a", {
  word: "BROWSER", wordJp: "ブラウザ",
  tab: function (st, t) { var k = st.h ? st.h[st.i].split(":")[0] : "home", q = NET_PAGES.filter(function (p) { return p[0] === k; })[0]; return (k === "home" || !q ? t("New tab", "新しいタブ") : t(q[1], q[2])) + " - BloxNet"; },
  render: function (pid, ui) {
    var st = ui.state, t = ui.t, at, k, L = NET_PAGES.filter(function (q) { return q[0] !== "home" && (q[0] !== "secret" || PCD(pid).sec); }), i, w = 1.79 / L.length, url;
    if (!st.h) { st.h = ["home"]; st.i = 0; }
    at = st.h[st.i]; k = at.split(":")[0]; url = "bloxnet://" + (at === "404" ? st.bad : k === "wiki" && at !== "wiki" ? "wiki/" + NET_WIKI[at.slice(5)][0].toLowerCase() : k);
    pcBtn(ui, -0.845, 0.382, 0.1, 0.075, st.i ? "#3a4560" : "#1c2029", "<", "back", st.i ? "#ffffff" : "#7a8290", t("[<] Back", "[<] 戻る")); pcBtn(ui, -0.735, 0.382, 0.1, 0.075, st.i < st.h.length - 1 ? "#3a4560" : "#1c2029", ">", "next", st.i < st.h.length - 1 ? "#ffffff" : "#7a8290", t("[>] Forward", "[>] 進む"));
    pcBtn(ui, -0.565, 0.382, 0.22, 0.075, "#3a4560", glyphInk(pid, "house") + t("HOME", "ホーム"), "to:home");
    st.wait = !!(PENDING_CHAT[pid] && PENDING_CHAT[pid].pc);
    ui.button(0.225, 0.382, 1.34, 0.075, "#10141e", t("[Address] Type an address or a word", "[アドレス] アドレスや言葉を入力"), "url", null);
    pcT(ui, -0.42, 0.382, 0.044, glyphInk(pid, st.wait ? "pen" : "lock") + (st.wait ? t("Type in the chat now...  (cancel = stop)", "チャットに入力してください...  (cancel で中止)") : url), st.wait ? "#ffe25a" : "#ffffff", "left", 0.9); pcT(ui, 0.875, 0.382, 0.036, t("click to type", "クリックで入力"), "#8fa0bc", "right");
    for (i = 0; i < L.length; i++) pcBtn(ui, -0.895 + w * (i + 0.5), 0.3, w - 0.014, 0.066, k === L[i][0] ? "#1f5fd0" : "#28303f", glyphInk(pid, L[i][3]) + t(L[i][1], L[i][2]), "to:" + L[i][0]);
    pcPart(ui, 0, -0.078, 1.79, 0.665, "#171d29"); st.ver = this.ver(k);
    (this["p_" + k] || this.p_404)(pid, ui, t, st, at);
  },
  ver: function (k) { return k === "market" || k === "news" ? STOCK_STATE.version : k === "ranking" ? JSON.stringify(NET) : k === "auction" ? ECO_VER + "." + aucAll().map(function (l) { return Math.ceil(l.e / 10000); }) : 0; },
  p_home: function (pid, ui, t) {
    var i, q, x, y, D = [["News of the server", "サーバーの最新情報"], ["Coins, likes, wins", "所持金・いいね・最速・勝数"], ["How everything works", "スマホ・PC・ゲームの使い方"], ["Stocks and prices today", "株と資源の相場"]];
    pcT(ui, 0, 0.175, 0.12, tagInk("#5ab0ff") + "Blox" + tagInk("#ffffff") + "Net", "#ffffff", "center");
    ui.button(0, 0.06, 1.1, 0.085, "#e8ecf4", t("[Search]", "[検索]"), "url", null); pcT(ui, -0.51, 0.06, 0.046, tagInk("#8fd0ff") + glyphInk(pid, "magnifying-glass") + tagInk("#ffffff") + t("Click and type a word or an address", "クリックして、言葉やアドレスを入力"), "#ffffff", "left", 1);
    pcT(ui, 0, -0.018, 0.04, t("Players online: ", "いまオンライン: ") + onlineIds().length + t("", "人"), "#c3ccd8", "center");
    for (i = 0; i < 4; i++) {                                // shortcuts: sign, name, what is there
      q = NET_PAGES[i + 1]; x = -0.66 + i * 0.44; ui.button(x, -0.175, 0.42, 0.23, "#28344e", "[" + t(q[1], q[2]) + "]", "to:" + q[0], null);
      ui.glyph(x, -0.115, 0.07, q[3], ["#8fd0ff", "#ffd860", "#7be495", "#ff9ab8"][i]); pcT(ui, x, -0.19, 0.05, t(q[1], q[2]), "#ffffff", "center", 0.4); pcT(ui, x, -0.252, 0.036, t(D[i][0], D[i][1]), "#c3ccd8", "center", 0.4);
    }
    pcT(ui, 0, -0.35, 0.04, t("Not everything is in the bookmarks. Try a word in the address bar...", "ブックマークにないページもあるらしい... アドレスバーに言葉を入れてみよう"), "#ffd860", "center", 1.7);
  },
  p_news: function (pid, ui, t) {
    var i, N = PHONE_CONFIG.NET_NEWS, L = [], S = stockAll().sort(function (a, b) { return Math.abs(stockChange(b.id)) - Math.abs(stockChange(a.id)); })[0], c = stockChange(S.id), E = ecoNewsAll()[0], F = ecoForecast(), p = snsStore().posts[0], T = netTops("coins")[0], W = netTops("sw2")[0] || netTops("sw1")[0] || netTops("sw0")[0];
    if (ECO.MACRO) { i = mac(); L.push(["#ffb040", t("Economy: ", "景気: ") + t(i.en, i.jp) + t(", loans ", "・金利 ") + macPct(i.loan) + t(", CASH x", "・換金 x") + i.cash]); i = macNext(); L.push(["#ffb040", t("Next phase, they say: ", "次の景気のうわさ: ") + t(i.en, i.jp)]); }
    L.push(["#5ab0ff", t("Players online now: ", "いまオンライン: ") + onlineIds().length + t("", "人")]);
    L.push([c < 0 ? "#ff9a9a" : "#6df0a0", stockName(pid, S) + (c < 0 ? t(" falls ", " が下落 ") : c ? t(" rises ", " が上昇 ") : t(" steady ", " は横ばい ")) + c + "%  (" + pfmt(stockPrice(S.id)) + ")"]);
    L.push(["#6df0a0", t("Tomorrow, they say: ", "明日のうわさ: ") + (F.en ? t(F.en.split(":")[0], F.jp.split(":")[0]) : "-")]);
    if (E) L.push(["#ffd860", t("Economy: ", "経済: ") + snsCut(t(E[1], E[2]), 24)]);
    L.push(["#ffd860", t("Games of the day: ", "今日のお題: ") + gMissions(pid).slice(0, 2).map(function (q) { return gName(pid, q.g); }).join(", ")]);
    if (p) L.push(["#ff9ab8", t("New post by ", "新しい投稿 ") + snsCut(p.name, 9) + ": " + snsCut(snsTextOf(p, t), 12)]);
    if (T) L.push(["#ffe25a", t("Richest player: ", "いちばんのお金持ち: ") + snsCut(T[1], 10) + "  " + pfmt(T[2]) + coinWord(pid)]);
    if (W) L.push(["#8fe0ff", t("BloxSweeper champion: ", "マイン最速: ") + snsCut(W[1], 10) + "  " + W[2] + t(" s", "秒")]);
    pcT(ui, -0.86, 0.205, 0.054, glyphInk(pid, "bolt") + t("LIVE", "速報"), "#ffffff");
    for (i = 0; i < L.length && i < 7; i++) pcT(ui, -0.86, 0.125 - i * 0.075, 0.044, tagInk(L[i][0]) + "● " + tagInk("#ffffff") + L[i][1], "#ffffff", "left", 0.9);
    pcPart(ui, 0.485, -0.078, 0.8, 0.635, "#222b3d", 0); pcT(ui, 0.115, 0.205, 0.054, glyphInk(pid, "file-lines") + t("UPDATES", "お知らせ"), "#ffffff");
    for (i = 0; i < N.length && i < 7; i++) pcT(ui, 0.115, 0.125 - i * 0.076, 0.042, t(N[i][0], N[i][1]), "#dbe5ec", "left", 0.75);
  },
  p_ranking: function (pid, ui, t, st) {
    var who = snsWho(pid), d = st.k || 0, S = SW_SIZES[d], C = [["coins", "coins", t("Coins (wallet + bank)", "所持金 (財布+銀行)")], ["likes", "heart", t("Likes on the SNS", "SNSのいいね数")], ["sw" + d, "stopwatch", t("Sweeper ", "マイン最速 ") + t(S[0], S[1])], ["bm", "paw", t("Blokemon wins", "ブロモン対戦勝数")]], i, k, L, x, q, n = monOn() ? 4 : 3, w = 1.78 / n;
    netRanks(pid); st.ver = JSON.stringify(NET);
    for (k = 0; k < n; k++) {
      x = -0.89 + (k + 0.5) * w; L = netTops(C[k][0]); pcPart(ui, x, -0.035, w - 0.015, 0.56, "#222b3d", 0); pcT(ui, x, 0.205, 0.044, glyphInk(pid, C[k][1]) + C[k][2], "#ffe25a", "center", 0.41);
      if (!L.length) pcT(ui, x, 0.02, 0.044, t("Nobody yet", "まだ記録なし"), "#c3ccd8", "center");
      for (i = 0; i < L.length; i++) { q = L[i]; pcT(ui, x - 0.2, 0.125 - i * 0.084, 0.042, tagInk(["#ffcf3a", "#c9d2dc", "#e09060"][i] || "#8fa0bc") + (i + 1) + " " + tagInk(q[0] === who ? "#7be495" : "#ffffff") + snsCut(q[1], 5) + tagInk("#8fe0ff") + " " + (q[2] < 1e6 ? pfmt(q[2]) : shortNum(q[2])) + (k === 2 ? t(" s", "秒") : ""), "#ffffff", "left", 0.41); }
    }
    pcBtn(ui, 0.2225, -0.365, 0.43, 0.075, "#3a4560", t("NEXT LEVEL", "難易度を切替"), "lv"); pcT(ui, -0.88, -0.365, 0.04, t("Green = you. New every 30 seconds.", "緑 = あなた。30秒ごとに更新。"), "#c3ccd8", "left", 0.85);
  },
  p_wiki: function (pid, ui, t, st, at) {
    var n = Number(at.slice(5)) || 0, i, L = t(NET_WIKI[n][2], NET_WIKI[n][3]).split("|");
    for (i = 0; i < NET_WIKI.length; i++) pcBtn(ui, -0.68, 0.19 - i * 0.088, 0.4, 0.078, i === n ? "#1f5fd0" : "#28303f", t(NET_WIKI[i][0], NET_WIKI[i][1]), "to:wiki:" + i);
    pcT(ui, -0.44, 0.195, 0.064, t(NET_WIKI[n][0], NET_WIKI[n][1]), "#ffe25a", "left", 1.2);
    for (i = 0; i < L.length; i++) pcT(ui, -0.44, 0.1 - i * 0.092, 0.048, L[i], "#ffffff", "left", 1.3);
  },
  p_market: function (pid, ui, t, st) {
    var i, s, c, h, m, C = PHONE_CONFIG.CASH_ITEMS, y, S = stockAll(), N = Math.ceil(S.length / STOCK_PAGE), P = (st.mp || 0) % N;
    pcT(ui, -0.86, 0.205, 0.05, glyphInk(pid, "gauge-high") + t("STOCKS  index ", "株式市場  町の指数 ") + pfmt(ecoIndex()), "#ffe25a"); pcPart(ui, 0.555, -0.078, 0.65, 0.635, "#222b3d", 0); pcT(ui, 0.26, 0.205, 0.05, glyphInk(pid, "gem") + t(mac().en, mac().jp) + t(": CASH x", "・換金 x") + mac().cash, "#ffe25a", "left", 0.6);
    for (i = 0; i < STOCK_PAGE && (s = S[P * STOCK_PAGE + i]); i++) {
      c = stockChange(s.id); h = stockLong(s); m = netMood(s); y = 0.12 - i * 0.12;
      pcT(ui, -0.86, y, 0.048, stockName(pid, s) + "  " + tagInk("#ffd860") + pfmt(stockPrice(s.id)) + "  " + tagInk(c < 0 ? "#ff8a8a" : "#6df0a0") + (c < 0 ? "" : "+") + c + "%", "#ffffff", "left", 1.03);
      pcT(ui, -0.86, y - 0.05, 0.038, t("low ", "安値 ") + pfmt(Math.min.apply(null, h)) + t("  high ", "  高値 ") + pfmt(Math.max.apply(null, h)) + "   " + tagInk(m[2]) + t(m[0], m[1]) + tagInk("#a9d4ff") + "   " + stockWhy(pid, s), "#c3ccd8", "left", 1.03);
    }
    pcBtn(ui, -0.7, -0.36, 0.32, 0.08, "#2b303c", t("NEXT ", "次へ ") + (P + 1) + "/" + N, "mp"); pcBtn(ui, -0.16, -0.36, 0.72, 0.08, "#123a6a", t("OPEN TRADE PRO", "トレードProを開く"), "go:pc:trade");
    for (i = 0; i < C.length && i < 8; i++) pcT(ui, 0.26, 0.12 - i * 0.065, 0.042, t(C[i][0], C[i][2]) + "  " + tagInk("#ffd860") + pfmt(ecoPrice(C[i])) + coinWord(pid) + tagInk(ecoPct(C[i]) < 100 ? "#ff8a8a" : "#6df0a0") + "  " + ecoPct(C[i]) + "%", "#ffffff", "left", 0.6);
  },
  p_auction: function (pid, ui, t) {                         // the lots of 10_econ_auction.js, one click = one bid
    var L = aucAll(), w = snsWho(pid), i, l, y;
    pcT(ui, -0.86, 0.205, 0.05, t("Click BID: the highest one wins. Others get their Coins back.", "[入札] を押すだけ。最高額の人が落札、ほかの人には返金されます。"), "#ffe25a", "left", 1.7);
    if (!L.length) pcT(ui, 0, 0, 0.06, t("Nothing here right now. Sell something: phone > Town Life > ECONOMY", "今は出品がありません。出品はスマホの「くらし」>「経済メニュー」から"), "#c3ccd8", "center", 1.7);
    for (i = 0; i < 6 && (l = L[i]); i++) {
      y = 0.115 - i * 0.092; pcT(ui, -0.86, y, 0.048, aucName(pid, l) + "  " + tagInk("#ffd860") + (l.b ? t("bid ", "最高額 ") : t("from ", "開始 ")) + pfmt(l.b || l.m) + (l.w ? " " + snsCut(l.v, 8) : "") + "  " + tagInk("#8fe0ff") + t("left ", "残り ") + aucTime(pid, l), "#ffffff", "left", 1.25);
      pcBtn(ui, 0.66, y, 0.42, 0.08, l.w === w ? "#a07a10" : l.o === w ? "#3a4150" : "#1f8f4a", l.w === w ? t("YOU LEAD", "あなたが最高額") : l.o === w ? t("YOURS", "自分の出品") : t("BID ", "入札 ") + pfmt(aucNext(l)), "bid:" + l.i);
    }
  },
  p_secret: function (pid, ui, t) {
    var L = t(NET_TIPS[0], NET_TIPS[1]).split("|"), i;
    pcT(ui, -0.86, 0.195, 0.06, glyphInk(pid, "user-secret") + t("TOP SECRET: do not tell anybody", "極秘: だれにも教えないこと"), "#ff9a9a", "left", 1.7);
    for (i = 0; i < L.length; i++) pcT(ui, -0.86, 0.105 - i * 0.08, 0.046, tagInk("#6df0a0") + "> " + tagInk("#ffffff") + L[i], "#ffffff", "left", 1.7);
  },
  p_404: function (pid, ui, t, st) {
    pcT(ui, 0, 0.1, 0.13, "404", "#ff9a9a", "center"); pcT(ui, 0, -0.03, 0.054, t("Nothing found for: ", "見つかりません: ") + st.bad, "#ffffff", "center", 1.7); pcT(ui, 0, -0.12, 0.044, t("Try news, ranking, wiki, market, or a word like sweeper", "ニュース・ランキング・wiki・株 や「マイン」などの言葉で試してください"), "#c3ccd8", "center", 1.7);
  },
  onTick: function (pid, ui) { var st = ui.state; if (st.h && (st.ver !== this.ver(st.h[st.i].split(":")[0]) || st.wait !== !!(PENDING_CHAT[pid] && PENDING_CHAT[pid].pc))) ui.refresh(); },
  onClick: function (pid, b, ui) {
    var st = ui.state;
    if (b === "back") { if (!st.i) return false; st.i--; }
    else if (b === "next") { if (st.i >= st.h.length - 1) return false; st.i++; }
    else if (b === "mp") st.mp = (st.mp || 0) + 1;
    else if (b === "lv") st.k = ((st.k || 0) + 1) % 3;
    else if (b === "url") { PENDING_CHAT[pid] = { pc: "url" }; pcSay(pid, "Type an address (bloxnet://news) or a word in the chat. \"cancel\" = stop", "アドレス (bloxnet://news) や調べたい言葉をチャットに入力してください。cancel で中止", "#ffd860"); }
    else if (b.indexOf("bid:") === 0) aucBid(pid, aucFind(Number(b.slice(4))));
    else if (b.indexOf("to:") === 0) netGo(pid, st, b.slice(3));
    else return false;
    return true;
  }
});
