// ============================================================================
// 04_apps_store_extra.js  -  App Store, Calculator, Settings
//   To add a new downloadable app: registerApp({ ..., defaultInstalled: false })
//   It appears in the Store automatically.
// ============================================================================

function installApp(pid, appId) {
  var d = PD(pid);
  if (!APP_REGISTRY[appId] || d.apps.indexOf(appId) >= 0) return false;
  d.apps = d.apps.filter(function (id) { return id !== "!" + appId; });
  d.apps.push(appId);
  markDirty(pid);
  return true;
}
// Called when the Store is left / the phone closes during a download:
// the purchase is already paid, so the install is completed right away.
function finishPendingDownload(ph) {
  var st = ph.appState.store;
  if (st && st.downloading) {
    installApp(ph.pid, st.downloading);
    st.downloading = null;
  }
}
function uninstallApp(pid, appId) {
  var d = PD(pid), a = APP_REGISTRY[appId];
  if (!a || a.core) return false;
  var i = d.apps.indexOf(appId);
  if (i < 0) return false;
  if (a.price) d.apps[i] = "!" + appId; else d.apps.splice(i, 1);      // "!map": paid already, it comes back for nothing
  markDirty(pid);
  return true;
}
function appPrice(pid, a) { return PD(pid).apps.indexOf("!" + a.id) >= 0 ? 0 : a.price; }
// An app that is not on this phone: says where to get it
function appNeed(pid, id) {
  var a = APP_REGISTRY[id];
  if (PD(pid).apps.indexOf(id) >= 0 || !a.price) return true;
  pmsg(pid, tl(pid, "[STORE] " + a.name + " is not on your phone. Get it in the App Store: ", "[ストア] 「" + a.jp + "」はまだ入っていません。ストアで入手できます: ") + priceText(pid, a), "#ffd060");
  return false;
}
function priceText(pid, a) { return appPrice(pid, a) ? a.price + coinWord(pid) : tl(pid, "FREE", "無料"); }

// ============================================================================
// STORE
// ============================================================================
var STORE_ROWS = 4;

registerApp({
  id: "store", name: "App Store", jp: "ストア", word: "STORE", iconColor: "#1f6ad8", icon: [0, -0.06, 0.5, 0.42, "#ffffff"], defaultInstalled: true, price: 0, core: true,
  description: "Download new apps.", descJp: "新しいアプリをダウンロード。",
  listFor: function (pid, view) {
    var d = PD(pid), out = [];
    for (var i = 0; i < APP_ORDER.length; i++) {
      var a = APP_REGISTRY[APP_ORDER[i]];
      var inst = d.apps.indexOf(a.id) >= 0;
      if (view === "manage" ? (inst && !a.core) : !inst) out.push(a);
    }
    return out;
  },
  // Dark look: icon, name, what it does, and a small button at the right
  rows: function (pid, ui, list) {
    var st = ui.state, t = ui.t, i, a, y, s, m = st.view === "manage", k;
    for (i = 0; i < STORE_ROWS; i++) {
      if (!(a = list[st.page * STORE_ROWS + i])) break;
      y = 0.385 - i * 0.168;
      ui.part(0, y - 0.084, 0.58, 0.003, "#33343a", -0.002, 0.004, "#33343a");
      ui.icon(-0.23, y, 0.12, 0.012, a.iconColor, appName(pid, a), null); k = appGlyph(ui, a, -0.23, y, 0.12); if (!k) drawIconArt(ui, a, -0.23, y, 0.12, null, null, 0);
      if (a.icon && !k) ui.part(-0.23 + a.icon[0] * 0.12, y + a.icon[1] * 0.12, a.icon[2] * 0.12, a.icon[3] * 0.12, a.icon[4], 0.016, 0.008, pShade(a.icon[4], 0.7));
      s = appName(pid, a); ui.line(-0.155, y + 0.045, Math.min(0.05, 0.27 / snsEm(s)), s, "#ffffff", "left", snsEm(s));
      for (k = 0, s = snsWrap(appDesc(pid, a), 8); k < 2 && s[k]; k++) ui.line(-0.155, y - 0.007 - k * 0.04, 0.034, k && s[2] ? snsCut(s[1] + t(" ", "") + s[2], 8) : s[k], "#dfe4ec", "left", snsEm(k && s[2] ? snsCut(s[1] + t(" ", "") + s[2], 8) : s[k]));
      s = m ? t("REMOVE", "削除") : appPrice(pid, a) ? pfmt(a.price) : t("GET", "入手");
      ui.button(0.212, y, 0.15, 0.075, m ? PCOL.RED : PCOL.BLUE, (m ? t("[REMOVE] ", "[削除] ") : t("[GET] ", "[入手] ")) + appName(pid, a) + (m ? "" : " (" + priceText(pid, a) + ")"), (m ? "remove:" : "get:") + a.id, s);
    }
  },
  render: function (pid, ui) {
    var st = ui.state, t = ui.t;
    if (!st.view) st.view = "get";
    if (!st.page) st.page = 0;
    var list = this.listFor(pid, st.view);
    var pages = Math.max(1, Math.ceil(list.length / STORE_ROWS));
    st.page = Math.min(st.page, pages - 1);
    var calm = PHONE_CONFIG.CALM && labelsOn(pid);
    if (calm) this.rows(pid, ui, list); else for (var i = 0; i < STORE_ROWS; i++) {
      var a = list[st.page * STORE_ROWS + i];
      if (!a) break;
      var y = 0.38 - i * 0.14, info = appName(pid, a) + " (" + priceText(pid, a) + ") - " + appDesc(pid, a);
      ui.block(-0.19, y, 0.1, 0.1, a.iconColor, info, 0.022, null);                                              // icon
      if (a.icon) ui.part(-0.19 + a.icon[0] * 0.1, y + a.icon[1] * 0.1, a.icon[2] * 0.1, a.icon[3] * 0.1, a.icon[4], 0.012, 0.008, pShade(a.icon[4], 0.7));
      if (st.view === "manage") ui.button(0.09, y, 0.34, 0.085, PCOL.RED, t("[REMOVE] ", "[削除] ") + appName(pid, a), "remove:" + a.id, ui.w(appWord(pid, a)));
      else ui.button(0.09, y, 0.34, 0.085, PCOL.BLUE, t("[GET] ", "[入手] ") + appName(pid, a) + " (" + priceText(pid, a) + ")", "get:" + a.id, ui.w(appWord(pid, a)));
    }
    for (var pr = 0; pr < STORE_ROWS; pr++) { var pa = list[st.page * STORE_ROWS + pr]; if (pa && st.view !== "manage") ui.words(-0.075, 0.38 - pr * 0.14 - 0.066, 0.032, appPrice(pid, pa) ? pa.price + " COINS" : "FREE", "#ffd83a", { align: "left", maxW: 0.33 }, appPrice(pid, pa) ? pa.price + " コイン" : "ムリョウ"); }
    if (!list.length) ui.words(0, 0.3, 0.05, st.view === "manage" ? "NOTHING TO REMOVE" : "ALL APPS INSTALLED", "#ffffff", { maxW: 0.5 }, st.view === "manage" ? "ケセルモノハ ナイ" : "ゼンブ イレテアル");
    if (!list.length) ui.block(0, 0.3, 0.54, 0.11, "#1f1f24", st.view === "manage" ? t("No removable apps", "削除できるアプリはありません") : t("All apps installed", "すべてインストール済み"), 0.01, lettersOn(pid) ? null : undefined);
    ui.button(pages > 1 ? -0.14 : 0, -0.425, pages > 1 ? 0.27 : 0.55, 0.095, PCOL.GREY, st.view === "manage" ? t("[SHOW] Store", "[表示] ストア") : t("[SHOW] Manage (remove apps)", "[表示] 管理 (アプリ削除)"), "view", st.view === "manage" ? ui.w("GET APPS", "アプリヲ イレル") || t("STORE", "ストアへ") : ui.w("REMOVE", "アプリヲ ケス") || t("REMOVE", "アプリ削除"));
    if (pages > 1) ui.button(0.14, -0.425, 0.27, 0.095, PCOL.GREY, t("[NEXT] Page ", "[次へ] ページ ") + (st.page + 1) + "/" + pages, "page", ui.w("NEXT " + (st.page + 1) + "/" + pages, "ツギヘ " + (st.page + 1) + "/" + pages) || t("NEXT ", "次へ ") + (st.page + 1) + "/" + pages);
    // price (or FREE) on the buttons, then the icon details
    for (var sg = 0; sg < STORE_ROWS; sg++) {
      var sa = list[st.page * STORE_ROWS + sg];
      if (sa) ui.sign(0.09, 0.38 - sg * 0.14, 0.045, st.view === "manage" ? "x" : (appPrice(pid, sa) ? String(sa.price) : "GET"), "#ffffff");
    }
    if (pages > 1) ui.sign(0.14, -0.425, 0.04, (st.page + 1) + "/" + pages + " >", "#ffffff");
    for (var ia = 0; ia < STORE_ROWS; ia++) { var aa = list[st.page * STORE_ROWS + ia]; if (aa && !calm) drawIconArt(ui, aa, -0.19, 0.38 - ia * 0.14, 0.1); }
    var L = [st.view === "manage" ? t("Installed apps (removable)", "インストール済み (削除できる)") : t("Apps you can get", "入手できるアプリ")];
    for (var k = 0; k < list.length; k++) L.push(appName(pid, list[k]) + " (" + priceText(pid, list[k]) + ") " + appDesc(pid, list[k]));
    if (!list.length) L.push("-");
    ui.hud(L);
  },
  onClick: function (pid, btn, ui) {
    var st = ui.state, t = ui.t;
    if (st.downloading) { ui.toast(t("Download in progress...", "ダウンロード中です...")); return false; }
    if (btn === "view") { st.view = st.view === "manage" ? "get" : "manage"; st.page = 0; return true; }
    if (btn === "page") { st.page = (st.page + 1) % Math.max(1, Math.ceil(this.listFor(pid, st.view).length / STORE_ROWS)); return true; }
    if (btn.indexOf("remove:") === 0) {
      var rid = btn.slice(7);
      if (uninstallApp(pid, rid)) ui.toast(appName(pid, APP_REGISTRY[rid]) + t(" removed.", " を削除しました。"));
      return true;
    }
    if (btn.indexOf("get:") === 0) {
      var id = btn.slice(4), a = APP_REGISTRY[id], d = PD(pid);
      if (!a || d.apps.indexOf(id) >= 0) return true;
      if (appPrice(pid, a) > 0) {
        if (d.coins < a.price) { ui.toast(t("Not enough Coins (" + a.price + " needed).", "コインが足りません (" + a.price + "コイン必要)。"), "#ff8080"); return false; }
        d.coins -= a.price;
        statAdd(pid, "spent", a.price);
        markDirty(pid);
      }
      // download animation: progress bar fills in 5 steps, then install
      st.downloading = id;
      ui.block(0, -0.29, 0.52, 0.06, "#20242c", t("Downloading ", "ダウンロード中: ") + appName(pid, a), 0.01);
      for (var s = 0; s < 5; s++) {
        (function (step) {
          ui.after(220 * (step + 1), function () { ui.part(-0.2 + step * 0.1, -0.29, 0.09, 0.035, PCOL.GREEN, 0.012, 0.01, PCOL.GREEN); });
        })(s);
      }
      ui.after(1400, function () {
        st.downloading = null;
        installApp(pid, id);
        pmsg(pid, tl(pid, "[STORE] " + a.name + " installed. It is on your home screen.", "[ストア] " + appName(pid, a) + " をインストールしました。ホーム画面に追加されました。"), "#80ff90");
        pSound(pid);
        var ph = PHONES[pid];
        if (ph) {
          ph.appState.home = ph.appState.home || {};
          ph.appState.home.highlight = id;
          var idx = homeGrid(pid).indexOf(a);
          ph.appState.home.page = idx >= 0 ? Math.floor(idx / HOME_PER_PAGE) : 0;
          phoneOpenApp(pid, "home");
        }
      });
      ui.hud([t("Downloading ", "ダウンロード中: ") + appName(pid, a) + "..."]);
      return false;
    }
    return false;
  }
});

// ============================================================================
// CALCULATOR (downloadable)
// ============================================================================
var CALC_KEYS = [["7", "8", "9", "/"], ["4", "5", "6", "x"], ["1", "2", "3", "-"], ["C", "0", "=", "+"]];

function calcApply(a, b, op) {
  if (op === "+") return a + b;
  if (op === "-") return a - b;
  if (op === "x") return a * b;
  if (op === "/") return b === 0 ? NaN : Math.round(a / b * 1e6) / 1e6;
  return b;
}

registerApp({
  id: "calc", name: "Calculator", jp: "電卓", word: "CALC", iconColor: "#3a3f48", icon: [0, -0.1, 0.56, 0.36, "#f08a24"], defaultInstalled: false, price: 0,
  description: "Calculator.", descJp: "電卓。",
  render: function (pid, ui) {
    var st = ui.state, t = ui.t;
    if (st.disp === undefined) { st.disp = "0"; st.acc = null; st.op = null; st.fresh = true; }
    ui.block(0, 0.34, 0.54, 0.14, "#0c1810", t("Display: ", "表示: ") + st.disp, 0.014, null);
    ui.part(0, 0.283, 0.5, 0.01, "#40e070", 0.006, 0.004, "#40e070");
    for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) {
      var k = CALC_KEYS[r][c];
      var isOp = c === 3 || k === "=" || k === "C";
      var col = k === "C" ? PCOL.RED : k === "=" ? PCOL.GREEN : isOp ? PCOL.ORANGE : "#3a3f48";
      ui.button(-0.2 + c * 0.133, 0.14 - r * 0.142, 0.122, 0.128, col, "[" + k + "]", "k:" + k);
    }
    this.drawDisp(ui, st);
    for (var kr = 0; kr < 4; kr++) for (var kc = 0; kc < 4; kc++) ui.sign(-0.2 + kc * 0.133, 0.14 - kr * 0.142, 0.055, CALC_KEYS[kr][kc], "#ffffff");
    ui.hud(["= " + st.disp, st.acc !== null ? (st.acc + " " + (st.op || "")) : ""]);
  },
  // the number on the green display; only this is drawn again when a key is pressed
  drawDisp: function (ui, st) {
    for (var i = 0; st.dispIds && i < st.dispIds.length; i++) ui.remove(st.dispIds[i]);
    var s = st.disp.length > 9 && isFinite(Number(st.disp)) ? (Math.abs(Number(st.disp)) >= 1e6 ? (Number(st.disp) < 0 ? "-" : "") + shortNum(Number(st.disp)) : st.disp.slice(0, 9)) : st.disp;
    var o = { align: "right", maxW: 0.5, display: true, must: true }, draw = function (x) { return ui.sign(0.25, 0.35, 0.09, x, "#60ff90", o); };
    st.dispIds = draw(s);
    if (!st.dispIds.length && isFinite(Number(s))) st.dispIds = draw((Number(s) < 0 ? "-" : "") + shortNum(Number(s)));
  },
  onClick: function (pid, btn, ui) {
    var st = ui.state, k = btn.slice(2);
    if (/^[0-9]$/.test(k)) {
      st.disp = (st.fresh || st.disp === "0") ? k : (st.disp.length < 12 ? st.disp + k : st.disp);
      st.fresh = false;
    } else if (k === "C") { st.disp = "0"; st.acc = null; st.op = null; st.fresh = true; }
    else if (k === "=") {
      if (st.op !== null && st.acc !== null) { var v = calcApply(st.acc, Number(st.disp), st.op); st.disp = isFinite(v) ? String(v) : "ERR"; }
      st.acc = null; st.op = null; st.fresh = true;
    } else {
      st.acc = (st.op !== null && st.acc !== null && !st.fresh) ? calcApply(st.acc, Number(st.disp), st.op) : Number(st.disp);
      st.disp = String(st.acc);
      st.op = k; st.fresh = true;
    }
    this.drawDisp(ui, st);
    ui.hud(["= " + st.disp, st.acc !== null ? (st.acc + " " + (st.op || "")) : ""]);
    return false;
  }
});

// The screen where the size and height of the screen text is fitted (first open, /phone_text, Settings)
function openTextFit(pid) {
  var ph = PHONES[pid];
  if (!ph) return;
  (ph.appState.settings = ph.appState.settings || {}).view = "text";
  phoneOpenApp(pid, "settings");
  pmsg(pid, tl(pid, "[PHONE] Fit the screen text once: use + - and the arrows until the sample text is inside the white frame, then press OK.",
    "[スマホ] 最初に1回だけ文字を合わせます: + と - で大きさ、矢印で高さを変えて、見本の文字を白い枠の中に入れたら OK を押してください。"), "#ffd060");
}

function zoneName(pid, z) { return isJP(pid) ? z.jp + " (" + z.cityJp + ")" : z.name + " (" + z.city + ")"; }

// The very first screen: English or Japanese. It is made of boxes only: which block letters can be read is asked after it.
var LANG_SIGN = [                 // "nihongo" in kanji: [x, y (from the top), w, h, ink (1 = letter, 0 = hole)], 9 rows high
  [0, 0, 6, 9, 1], [0.9, 0.9, 4.2, 2.7, 0], [0.9, 4.6, 4.2, 3.4, 0],
  [11.5, 0, 1, 9, 1], [8, 1.8, 8, 1, 1], [10.4, 2.8, 1, 1.6, 1], [9.3, 4, 1.1, 1.4, 1], [8, 5.2, 1.3, 1.3, 1], [12.6, 2.8, 1, 1.6, 1], [13.6, 4, 1.1, 1.4, 1], [14.7, 5.2, 1.3, 1.3, 1], [10.2, 6.5, 3.6, 0.9, 1],
  [19.6, 0, 1.4, 0.9, 1], [18, 1.5, 4.4, 0.9, 1], [18.6, 3, 3.2, 0.9, 1], [18.6, 4.4, 3.2, 0.9, 1], [18.6, 5.8, 3.2, 3.2, 1], [19.5, 6.7, 1.4, 1.4, 0],
  [23.2, 0.2, 5.6, 0.9, 1], [25.2, 1.1, 0.9, 3.4, 1], [23.6, 2.1, 4.8, 0.9, 1], [27.5, 3, 0.9, 1.5, 1], [22.9, 4.4, 6.3, 0.9, 1], [23.8, 5.8, 4.4, 3.2, 1], [24.7, 6.7, 2.6, 1.4, 0]
];
function openLangScreen(pid, then) {
  var ph = PHONES[pid];
  if (!ph) return;
  ph.langThen = then || "home";
  (ph.appState.settings = ph.appState.settings || {}).view = "lang";
  clearContent(ph); pDeleteList(ph.chrome); buildChrome(ph);                // without HOME: a language has to be chosen first
  phoneOpenApp(pid, "settings");
  pmsg(pid, "[PHONE] Choose your language: look at a button and click it.   /   [スマホ] 言語を選んでください: ボタンを見てクリックします。", "#ffd060");
}
function langDone(pid) {                                     // chosen: go on where the player wanted to go
  var ph = PHONES[pid], then = ph.langThen || "home";
  ph.appState.settings.view = null; ph.langThen = null;
  pmsg(pid, tl(pid, "[PHONE] Language: English  (change it: Settings, or /lang jp)", "[スマホ] 言語: 日本語  (変更: 設定、または /lang en)"), "#80ff90");
  if (!isJP(pid) && phoneZone(pid).id === "jp" && !PD(pid).zone) pmsg(pid, "[PHONE] The clock shows the time in Japan. Change it: Settings > TIME ZONE", "#ffd060");
  PD(pid).hudDirty = true;
  clearContent(ph); pDeleteList(ph.chrome); buildChrome(ph);
  if (letterAsk(pid) && then === "home") openLetterCheck(pid); else phoneOpenApp(pid, then);
}
// The screen with four samples of block letters: one click on the one that can be read (first open, Settings, /phone_letters)
function openLetterCheck(pid) {
  var ph = PHONES[pid];
  if (!ph) return;
  (ph.appState.settings = ph.appState.settings || {}).view = "letters";
  phoneOpenApp(pid, "settings");
  pmsg(pid, tl(pid, "[PHONE] Once only: look at the sample you can read best (ABC 123) and click it. Then every screen gets more words.",
    "[スマホ] 最初に1回だけ: 「ABC 123」がいちばんきれいに読めるところを見てクリックしてください。全部の画面に文字が増えます。"), "#ffd060");
}

// Words behind the screen (labelFar): can this player see them? One click, once (Settings > Text, /phone_sharp check)
function openSharpCheck(pid) {
  var ph = PHONES[pid];
  if (!ph) return;
  (ph.appState.settings = ph.appState.settings || {}).view = "sharp";
  phoneOpenApp(pid, "settings");
  pmsg(pid, tl(pid, "[PHONE] Once only: stand still, look at the white frame and click what you see in it.",
    "[スマホ] 最初に1回だけ: 止まって白い枠の中を見て、見えたものを押してください。"), "#ffd060");
}

// ============================================================================
// SETTINGS (core) - frame color, wallpaper, language, notification sound
// ============================================================================
registerApp({
  id: "settings", name: "Settings", jp: "設定", iconColor: "#5a606c", icon: [0, 0, 0.46, 0.46, "#d0d4dc"],
  defaultInstalled: true, price: 0, core: true,
  description: "Language, time zone, sound, letters, distance, colors.", descJp: "言語・時間帯・通知音・文字・近さ・色。",
  render: function (pid, ui) {
    var V = { text: this.textRender, letters: this.letterRender, sharp: this.sharpRender, lang: this.langRender, frame: this.colorRender, wall: this.colorRender, zone: this.zoneRender }[ui.state.view];
    if (V) { V.call(this, pid, ui); return; }
    if (PHONE_CONFIG.CALM && labelsOn(pid)) { this.listRender(pid, ui); return; }
    var d = PD(pid), t = ui.t, jp = isJP(pid), fr = frameDef(d.frame), th = themeDef(d.theme), L = -0.14, R = 0.14, W = 0.27, H = 0.108, y = [0.415, 0.28, 0.145, 0.01, -0.125, -0.26], z = phoneZone(pid);
    ui.block(jp ? R : L, y[0], W + 0.02, H + 0.02, "#ffffff", null, 0.01);                       // the language that is on
    ui.button(L, y[0], W, H, PCOL.BLUE, "[LANGUAGE] English", "lang:en", ui.w("ENGLISH"));
    ui.button(R, y[0], W, H, PCOL.RED, "[言語] 日本語", "lang:jp", ui.w("ニホンゴ"));
    ui.button(L, y[1], W, H, d.sound ? PCOL.GREEN : PCOL.GREY,
      t("[SOUND] Notification sound: ", "[通知音] ") + (d.sound ? "ON" : "OFF") + t(" (click = switch)", " (クリックで切替)"), "sound", t("SOUND ", "音 ") + (d.sound ? "ON" : "OFF"));
    ui.button(R, y[1], W, H, PCOL.CYAN, t("[TEXT] Letters on the screen", "[文字] 画面の文字を選ぶ"), "letters", t("LETTERS", "文字"));
    var dn = this.distName(pid);
    ui.button(0, y[2], 0.55, H, PCOL.PURPLE, t("[DISTANCE] ", "[近さ] ") + dn + t(" (click = next)", " (クリックで切替)"), "dist", (ui.w("DISTANCE ", "キョリ ") || t("DISTANCE ", "距離 ")) + dn);
    var tn = phoneTurn(pid), tw = tn === "90" ? t("4 directions (90)", "4方向 (90度)") : t("every angle (360)", "全方向 (360度)") + (tn === "360b" ? " B" : "");
    ui.button(0, y[3], 0.55, H, PCOL.PURPLE, t("[TURN] ", "[向き] ") + tw + t(" (click = next)", " (クリックで切替)"), "turn", t("TURN ", "向き ") + tn);
    ui.button(L, y[4], W, H, "#4a5262", t("[FRAME] Color of the body: ", "[フレーム] 本体の色: ") + (jp ? fr.jp : fr.name), "view:frame", t("FRAME", "フレーム"));
    ui.button(R, y[4], W, H, th.color, t("[WALLPAPER] ", "[壁紙] ") + (jp ? th.jp : th.name), "view:wall", t("WALLPAPER", "壁紙"));
    ui.button(0, y[5], 0.55, H, "#1f7a8c", t("[TIME ZONE] ", "[時間帯] ") + zoneName(pid, z), "view:zone", t("TIME ZONE ", "時間帯 ") + (ui.w(z.word, z.wordJp) || (jp ? z.jp : z.name)));
    ui.sign(L, y[0], 0.05, "EN", "#ffffff"); ui.sign(R, y[0], 0.05, "JP", "#ffffff"); ui.sign(L, y[1], 0.045, d.sound ? "ON" : "OFF", "#ffffff"); ui.sign(R, y[1], 0.045, "TEXT", "#0a3038");
    ui.sign(0, y[2], 0.05, "NEAR", "#ffffff"); ui.sign(0, y[3], 0.05, tn.slice(0, 3), "#ffffff"); ui.sign(L, y[4], 0.045, "BODY", "#ffffff"); ui.sign(R, y[4], 0.045, "WALL", "#ffffff"); ui.sign(0, y[5], 0.05, "TIME", "#ffffff", { must: true });
    this.mainHud(pid, ui);
  },
  mainHud: function (pid, ui) {
    var d = PD(pid), t = ui.t, jp = isJP(pid), fr = frameDef(d.frame), th = themeDef(d.theme), dn = this.distName(pid), tn = phoneTurn(pid), z = phoneZone(pid), tw = tn === "90" ? t("4 directions (90)", "4方向 (90度)") : t("every angle (360)", "全方向 (360度)") + (tn === "360b" ? " B" : "");
    ui.hud([t("Language: English", "言語: 日本語"), t("Notification sound: ", "通知音: ") + (d.sound ? "ON" : "OFF"),
            t("Time zone: ", "時間帯: ") + zoneName(pid, z), t("Distance: ", "スマホの近さ: ") + dn + " (" + phoneDist(pid) + ")", t("Turns with your view: ", "視線に合わせた向き: ") + tw, t("Letters: ", "画面の文字: ") + (labelsOn(pid) ? t("name tags", "名札の文字") : lettersOn(pid) ? t("blocks", "ブロックの文字") : t("few", "少なめ")),
            t("Frame: ", "フレーム: ") + (jp ? fr.jp : fr.name), t("Wallpaper: ", "壁紙: ") + (jp ? th.jp : th.name), t("Saved automatically.", "設定は自動で保存されます。")]);
  },
  // Dark look: a list like the settings of a real phone. Icon, name, what it is set to
  listRender: function (pid, ui) {
    var d = PD(pid), t = ui.t, jp = isJP(pid), fr = frameDef(d.frame), th = themeDef(d.theme), tn = phoneTurn(pid), z = phoneZone(pid), y = 0.417, i, q, h = 0.086, on = t("ON", "オン"), off = t("OFF", "オフ"), lock = phoneLockOn(pid);
    var R = [["#0a6cf0", t("Language", "言語"), t("English", "日本語"), jp ? "lang:en" : "lang:jp"], ["#1f8a9c", t("Time zone", "時間帯"), jp ? z.jp : z.name, "view:zone"], ["#e0383a", t("Sound", "通知音"), d.sound, "sound"], ["#5a5d66", t("Lock screen", "ロック画面"), lock, "lock"], null,
             ["#2aa04a", t("Text", "画面の文字"), t("Name tags", "名札"), "letters"], ["#8944c8", t("Distance", "近さ"), this.distName(pid), "dist"], ["#e07a10", t("Turning", "向き"), tn === "90" ? t("4 ways", "4方向") : tn, "turn"], null,
             [th.color, t("Wallpaper", "壁紙"), jp ? th.jp : th.name, "view:wall"], [fr.metal, t("Frame", "フレーム"), jp ? fr.jp : fr.name, "view:frame"]];
    var G = ["globe", "alarm-clock", "bell", "lock", "", "pen", "magnifying-glass", "arrows-rotate", "", "image", "palette"];
    for (i = 0; i < R.length; i++) {
      q = R[i];
      if (!q) { y -= 0.022; continue; }
      var tip = "[" + q[1] + "] " + (typeof q[2] === "boolean" ? q[2] ? on : off : q[2]), id = ui.part(0, y, 0.6, h, "#1f1f24", 0, 0.025, "#1f1f24", tip, q[3]), v = typeof q[2] === "boolean" ? q[2] ? on : off : q[2] + "  >", sw = typeof q[2] === "boolean";
      if (id !== null) promptShort(PHONES[pid], PMESH[id]);
      if (ui.glyph(-0.254, y, 0.046, G[i], pVivid(q[0], 125)) === null) ui.part(-0.257, y, 0.054, 0.054, q[0], 0.018, 0.006, q[0], tip, q[3]);
      ui.line(-0.212, y, 0.046, q[1], "#ffffff", "left", snsEm(q[1]));
      ui.line(sw ? 0.165 : 0.284, y, Math.min(0.041, 0.25 / snsEm(v)), v, sw && q[2] ? "#7be495" : "#c3c8d2", "right", snsEm(v));
      if (sw) { ui.part(0.232, y, 0.1, 0.052, q[2] ? "#30c258" : "#4a4a52", 0.018, 0.006, q[2] ? "#30c258" : "#4a4a52", tip, q[3]); ui.part(0.232 + (q[2] ? 0.024 : -0.024), y, 0.044, 0.042, "#ffffff", 0.025, 0.006, "#ffffff", tip, q[3]); }      // switch
      y -= h + 0.003;
    }
    this.mainHud(pid, ui);
  },
  // Six big buttons in the color they stand for: body or wallpaper
  colorRender: function (pid, ui) {
    var t = ui.t, d = PD(pid), jp = isJP(pid), wall = ui.state.view === "wall", L = wall ? THEMES : FRAMES;
    ui.block(0, 0.45, 0.55, 0.075, "#262a34", wall ? t("Wallpaper", "壁紙") : t("Frame color", "フレームの色"), 0.01);
    for (var i = 0; i < L.length; i++) {
      var x = i % 2 ? 0.14 : -0.14, y = 0.325 - Math.floor(i / 2) * 0.15, on = wall ? L[i].color === d.theme : L[i].id === frameDef(d.frame).id, nm = jp ? L[i].jp : L[i].name;
      if (on) ui.block(x, y, 0.29, 0.145, "#ffffff", null, 0.01);
      ui.button(x, y, 0.27, 0.122, wall ? L[i].color : L[i].metal, (wall ? t("[WALLPAPER] ", "[壁紙] ") : t("[FRAME] ", "[フレーム] ")) + nm, (wall ? "theme:" : "frame:") + i, jp ? L[i].jp : L[i].name);
    }
    ui.button(0, -0.18, 0.55, 0.1, PCOL.GREY, t("[BACK] Settings", "[戻る] 設定"), "view:", t("BACK", "戻る"));
    ui.sign(0, -0.18, 0.05, "<", "#ffffff");
    for (var k = 0; k < L.length; k++) ui.sign(k % 2 ? 0.14 : -0.14, 0.325 - Math.floor(k / 2) * 0.15, 0.045, L[k].name.toUpperCase().slice(0, 5), "#ffffff", { maxW: 0.24 });
    ui.hud([wall ? t("Wallpaper", "壁紙") : t("Frame color", "フレームの色"), t("Click a color.", "好きな色をクリックしてください。")]);
  },
  // Japan and English-speaking countries: the clock, posts and photos show the time there
  zoneRender: function (pid, ui) {
    var t = ui.t, jp = isJP(pid), now = phoneZone(pid), i, x, y, z;
    ui.block(0, 0.45, 0.55, 0.075, "#262a34", t("Time zone", "時間帯"), 0.01);
    for (i = 0; i < TIME_ZONES.length; i++) {
      z = TIME_ZONES[i]; x = i % 2 ? 0.14 : -0.14; y = 0.335 - Math.floor(i / 2) * 0.13;
      if (z === now) ui.block(x, y, 0.292, 0.126, "#ffffff", null, 0.01);
      ui.button(x, y, 0.276, 0.108, z === now ? PCOL.GREEN : "#1f5a78", t("[TIME ZONE] ", "[時間帯] ") + zoneName(pid, z), "zone:" + z.id, ui.w(z.word, z.wordJp) || (jp ? z.jp : z.name));
    }
    ui.button(0, -0.33, 0.55, 0.1, PCOL.GREY, t("[BACK] Settings", "[戻る] 設定"), "view:", t("BACK", "戻る"));
    ui.sign(0, -0.33, 0.05, "<", "#ffffff");
    for (i = 0; i < TIME_ZONES.length; i++) ui.sign(i % 2 ? 0.14 : -0.14, 0.335 - Math.floor(i / 2) * 0.13, 0.05, TIME_ZONES[i].sign, "#ffffff", { must: true });
    this.zoneHud(pid, ui);
  },
  zoneHud: function (pid, ui) {                              // the time in every zone, new once a minute
    var t = ui.t, L = [t("Time zone: the clock, posts and photos", "時間帯: 時計・投稿・写真の時刻に使います")], ink = {}, now = Date.now();
    for (var i = 0; i < TIME_ZONES.length; i++) {
      var z = TIME_ZONES[i], s = zoneClock(z, now) + "  " + zoneName(pid, z);
      L.push(s); if (z === phoneZone(pid)) ink[s] = ["#80ff90", 17];
    }
    L.push(t("Summer time is switched automatically.", "夏時間は自動で切り替わります。"));
    ui.state.zoneAt = Math.floor(now / 60000);
    ui.hud(L, null, ink);
  },
  onTick: function (pid, ui) { if (ui.state.view === "zone" && ui.state.zoneAt !== Math.floor(Date.now() / 60000)) this.zoneHud(pid, ui); },
  // First start: two big buttons, each in its own language
  langRender: function (pid, ui) {
    var D = { display: true, boxes: true, must: true }, px = 0.011, x0 = -14.6 * px, top = -0.02 + 4.5 * px, i, q;
    ui.button(0, 0.24, 0.54, 0.2, "#1d4fb0", "[ENGLISH] Click here for English", "lang:en", null);
    ui.button(0, -0.02, 0.54, 0.2, "#a82424", "[日本語] 日本語で使うときはここをクリック", "lang:jp", null);
    for (i = 0; i < LANG_SIGN.length; i++) {
      q = LANG_SIGN[i];
      var id = ui.part(x0 + (q[0] + q[2] / 2) * px, top - (q[1] + q[3] / 2) * px, q[2] * px, q[3] * px, q[4] ? "#ffffff" : "#a82424", q[4] ? 0.017 : 0.024, 0.008, q[4] ? "#ffffff" : null, "[日本語] 日本語で使うときはここをクリック", "lang:jp");
      if (id !== null) PMESH[id].sign = true;
    }
    ui.sign(0, 0.24, 0.085, "ENGLISH", "#ffffff", D);
    ui.words(0, 0.43, 0.05, "LANGUAGE", "#ffd83a"); ui.words(0, -0.2, 0.05, "ゲンゴ ヲ エランデネ", "#ffd83a", { maxW: 0.54 });
    ui.hud(["Language / 言語", "Look at a button and click it.", "ボタンを見てクリックしてください。", "You can change it later: Settings", "あとから 設定 で変えられます。"]);
  },
  distName: function (pid) {
    var L = PHONE_CONFIG.DISTANCES, v = phoneDist(pid);
    for (var i = 0; i < L.length; i++) if (Math.abs(L[i][0] - v) < 0.01) return tl(pid, L[i][1], L[i][2]);
    return String(v);
  },
  // Four samples of the block letters: left concrete, right neon; the two places the game may put them
  letterRender: function (pid, ui) {
    var t = ui.t, now = letterMode(pid), D = { display: true, boxes: true }, first = PD(pid).letters === null;
    var word = function (y, en, jp, sign) { if (now) ui.words(0, y, 0.062, ui.w(en, jp), "#ffffff", { btn: letterPlate(PHONES[pid], 0, y), maxW: 0.5 }); else ui.sign(0, y, 0.05, sign, "#ffffff", D); };
    if (first) ui.sign(0, 0.445, 0.05, "CLICK ONE", "#ffd83a", D);          // boxes only: no block letters yet
    for (var i = 0; i < 4; i++) {
      var x = i < 2 ? -0.144 : 0.144, y = i % 2 ? 0.12 : 0.31, m = LETTER_MODES[i];
      if (now === m) ui.block(x, y, 0.286, 0.18, "#ffffff", null, 0.008);
      ui.button(x, y, 0.27, 0.165, "#1a222e", t("[THIS ONE] I can read ABC 123 here", "[これ] ここの ABC 123 が読める"), "lt:" + m, null);
      ui.sign(x, y + 0.035, 0.06, "ABC", "#ffffff", { display: true, letters: m });
      ui.sign(x, y - 0.04, 0.05, "123", "#ffffff", { display: true, letters: m });
    }
    ui.button(0, -0.06, 0.55, 0.1, PCOL.RED, t("[NONE] I can read none of them", "[どれも読めない] 今までの文字のまま使う"), "lt:off", null);
    word(-0.06, "NO LETTERS", "モジ ナシ", "NONE");
    if (first) return this.letterHud(pid, ui, now);                            // the first time: HOME = later
    ui.button(0, -0.18, 0.55, 0.1, PCOL.BLUE, t("[NAME TAG TEXT] Try real text (Japanese too), its size has to be fitted", "[日本語の文字] 名札の文字をためす (大きさの調整が必要)"), "text", null);
    ui.button(0, -0.3, 0.55, 0.1, PCOL.GREY, t("[BACK] Settings", "[戻る] 設定"), "lt:back", null);
    if (labelsOn(pid)) ui.button(0, -0.42, 0.55, 0.1, PCOL.CYAN, t("[SHARP WORDS]", "[くっきり文字]"), "lt:sharp");
    word(-0.18, "NAME TAG TEXT", "ナフダノ モジ", "TAG"); word(-0.3, "BACK", "モドル", "BACK");
    this.letterHud(pid, ui, now);
  },
  // The sample stands far behind the phone: a green board that is drawn over everything (zIndex), and words on it
  sharpRender: function (pid, ui) {
    var t = ui.t, ph = PHONES[pid], v = ph.vec, S = ph.S, f = ph.frame, F, e = [-(v[0] * f.Rx + v[2] * f.Rz) / S, -v[1] / S, -(v[0] * f.Fx + v[2] * f.Fz) / S], id;
    F = PHONE_CONFIG.TEXT_FAR / (Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1);
    ui.line(0, 0.43, 0.052, t("What is in the frame?", "枠の中に何が見える?"), "#ffd83a");
    ui.block(0, 0.27, 0.6, 0.17, "#ffffff", null, 0.008); ui.block(0, 0.27, 0.58, 0.15, "#101420", null, 0.014);
    id = privateBox(ph, e[0] * (1 - F), e[1] + (0.27 - e[1]) * F, e[2] + (Z_UI - e[2]) * F, 0.54 * F, 0.12 * F, 0.02, "#1e8a40", null, null, "#1e8a40");
    if (id !== null) { ph.content.push(id); meshTop(pid, id); }
    ph.farTest = true; id = drawLabel(ph, 0, 0.27, 0.5, 0.07, t("Sharp ABC 123", "くっきり文字 123"), null, "#ffffff", true); ph.farTest = false;
    if (id !== null) meshTop(pid, id);
    ui.button(0, 0.1, 0.55, 0.12, PCOL.GREEN, t("[WORDS ON GREEN]", "[緑の板と字]"), "sh:top");
    ui.button(0, -0.04, 0.55, 0.12, PCOL.BLUE, t("[ONLY WORDS]", "[字だけ]"), "sh:on");
    ui.button(0, -0.18, 0.55, 0.12, PCOL.RED, t("[NO WORDS]", "[字が見えない]"), "sh:off");
    ui.button(-0.14, -0.35, 0.27, 0.1, "#4a5262", t("[UP]", "[上へ]"), "sh:up");
    ui.button(0.14, -0.35, 0.27, 0.1, "#4a5262", t("[DOWN]", "[下へ]"), "sh:down");
    ui.hud([t("Sharp words", "くっきり文字")]);
  },
  sharpClick: function (pid, b, ui) {
    var d = PD(pid), first = d.farOld;
    if (b === "up" || b === "down") { d.farUp = Math.max(-0.5, Math.min(0.5, Math.round((d.farUp + (b === "up" ? -0.01 : 0.01)) * 100) / 100)); return true; }      // eyes higher: words behind the screen look lower
    textFarSet(pid, b); closePhone(pid, true); openPhone(pid, first ? "home" : "settings");
    pmsg(pid, "[PHONE] " + ui.t("sharp words = ", "くっきり文字 = ") + b + "   (/phone_sharp check)", "#80ff90");
    return false;
  },
  letterHud: function (pid, ui, now) {
    var t = ui.t;
    ui.hud([t("Letters on the screen", "画面の文字を選ぶ"), t("Look at the ABC 123 you can read best and click it.", "いちばんきれいに読める ABC 123 を見てクリック"),
            t("No letters anywhere: NONE (red)", "どこにも文字が見えないとき: 赤いボタン"), t("Now: ", "今の設定: ") + (now || "-")]);
  },
  // Fit the name tag labels: the sample text should fill the white frame.
  textRender: function (pid, ui) {
    var t = ui.t, c = phoneTextCfg(pid);
    ui.block(0, 0.3, 0.54, 0.16, "#ffffff", null, 0.008);
    ui.block(0, 0.3, 0.52, 0.14, "#101420", t("Sample: the text should be inside this frame", "見本: 文字がこの枠に収まれば完成"), 0.014, null);
    ui.label(0, 0.3, 0.52, 0.14, t("TEXT 123", "文字 ABC 123"), "#101420", null, true);
    ui.button(-0.135, 0.12, 0.25, 0.1, PCOL.BLUE, t("[BIGGER] text", "[大きく] 文字"), "tx:big");
    ui.button(0.135, 0.12, 0.25, 0.1, PCOL.BLUE, t("[SMALLER] text", "[小さく] 文字"), "tx:small");
    ui.button(-0.135, 0.0, 0.25, 0.1, PCOL.PURPLE, t("[UP] text", "[上へ] 文字"), "tx:up");
    ui.button(0.135, 0.0, 0.25, 0.1, PCOL.PURPLE, t("[DOWN] text", "[下へ] 文字"), "tx:down");
    ui.button(0, -0.13, 0.52, 0.1, PCOL.GREEN, t("[OK] Show text on every screen", "[決定] この大きさで全画面に文字を出す"), "tx:on");
    ui.button(0, -0.25, 0.52, 0.09, PCOL.RED, t("[OFF] No text (digits stay)", "[使わない] 文字を消す (数字は残る)"), "tx:off");
    ui.button(-0.135, -0.4, 0.25, 0.07, PCOL.GREY, t("[BACK] Settings", "[戻る] 設定"), "tx:back");
    ui.button(0.135, -0.4, 0.25, 0.07, PCOL.ORANGE, t("[METHOD] No text at all? Try the other one: ", "[方式] 文字が全く出ないときに切替: ") + c.mode + "/2", "tx:mode", t("METHOD ", "方式 ") + c.mode);
    ui.sign(0.135, -0.4, 0.042, c.mode + "/2", "#ffffff", { display: true });
    ui.sign(-0.135, 0.12, 0.06, "+", "#ffffff", { display: true }); ui.sign(0.135, 0.12, 0.06, "-", "#ffffff", { display: true });
    ui.sign(-0.135, 0.0, 0.05, "^", "#ffffff", { display: true }); ui.sign(0.135, 0.0, 0.05, "v", "#ffffff", { display: true });
    ui.sign(0, -0.13, 0.055, "OK", "#ffffff", { display: true }); ui.sign(0, -0.25, 0.05, "OFF", "#ffffff", { display: true });
    ui.hud([t("Screen text", "画面の文字") + ": " + (c.on ? "ON" : "OFF"),
            t("1. Make the sample text fit the frame", "1. 見本の文字を枠の大きさに合わせる"), t("2. Move it up / down into the frame", "2. 上へ / 下へ で枠の中に入れる"), t("3. OK", "3. 決定"),
            t("No text at all: METHOD (orange)", "文字が全く出ないとき: 方式 (オレンジ)"),
            t("Values: ", "調整値: ") + "/phone_text " + c.k + " " + c.up + " " + c.mode]);
  },
  textClick: function (pid, b, ui) {
    var c = phoneTextCfg(pid), t = ui.t;
    if (b === "back") { ui.state.view = null; return true; }
    if (b === "big") c.k = Math.max(0.0002, Math.round(c.k / 1.25 * 1e5) / 1e5);        // fewer blocks per px = more px
    if (b === "small") c.k = Math.min(0.1, Math.round(c.k * 1.25 * 1e5) / 1e5);
    if (b === "up") c.up = Math.max(-3, Math.round((c.up - 0.02) * 100) / 100);
    if (b === "down") c.up = Math.min(3, Math.round((c.up + 0.02) * 100) / 100);
    if (b === "mode") c.mode = c.mode === 1 ? 2 : 1;
    if (b === "on" || b === "off") {
      c.on = b === "on";
      ui.toast(c.on ? t("Screen text ON. Values: /phone_text ", "画面の文字: ON  調整値: /phone_text ") + c.k + " " + c.up + " " + c.mode : t("Screen text OFF", "画面の文字: OFF"), "#80ff90");
    }
    savePhoneText(pid);
    return true;
  },
  onClick: function (pid, btn, ui) {
    if (btn === "text" || btn === "letters") { ui.state.view = btn; return true; }
    if (btn.indexOf("view:") === 0) { ui.state.view = btn.slice(5) || null; return true; }
    if (btn.indexOf("lt:") === 0) {
      var lv = btn.slice(3), first = PD(pid).letters === null, fine = ui.state.fine;
      ui.state.view = null; ui.state.fine = false;
      if (fine) { if (lv !== "back") letterSet(pid, lv); ui.open("map"); return false; }      // asked by the map: the words stay as they are
      if (lv === "sharp") { openSharpCheck(pid); return false; }
      if (lv === "back") { if (first) { PD(pid).letters = "off"; ui.open("home"); return false; } return true; }      // asked again after the next join
      letterSet(pid, lv);
      if (lv !== "off" && labelsOn(pid)) { phoneTextCfg(pid).on = false; savePhoneText(pid); }
      ui.toast(lv === "off" ? ui.t("Letters: as before", "画面の文字: 今までのまま") : ui.t("Letters are ON. Change: Settings > TEXT", "画面の文字を増やしました。変更: 設定 > 文字"), "#80ff90");
      ui.open("home");
      return false;
    }
    if (btn === "dist") {
      var L = PHONE_CONFIG.DISTANCES, at = 0;
      for (var q = 0; q < L.length; q++) if (Math.abs(L[q][0] - phoneDist(pid)) < 0.01) at = q + 1;
      phoneDistSet(pid, L[at % L.length][0]);
      return false;
    }
    if (btn === "turn") { phoneTurnSet(pid, PHONE_TURNS[(PHONE_TURNS.indexOf(phoneTurn(pid)) + 1) % PHONE_TURNS.length]); return false; }
    if (btn.indexOf("sh:") === 0) return this.sharpClick(pid, btn.slice(3), ui);
    if (btn.indexOf("tx:") === 0) return this.textClick(pid, btn.slice(3), ui);
    var d = PD(pid), t = ui.t;
    if (btn === "lang:en" || btn === "lang:jp") { setPlayerLang(pid, btn.slice(5)); return false; }
    if (btn.indexOf("zone:") === 0) {
      var z = zoneDef(btn.slice(5));
      if (!z) return false;
      phoneZoneSet(pid, z.id);
      ui.toast(t("Time zone: ", "時間帯: ") + zoneName(pid, z) + "   " + phoneClock(pid), "#80ff90");
      return true;
    }
    if (btn === "lock") { phoneLockSet(pid, !phoneLockOn(pid)); return true; }
    if (btn === "sound") { d.sound = !d.sound; markDirty(pid); pSound(pid); return true; }
    if (btn.indexOf("frame:") === 0) {
      var f = FRAMES[Number(btn.slice(6))];
      if (!f) return false;
      d.frame = f.id; markDirty(pid);
      ui.toast(t("Frame: ", "フレーム: ") + (isJP(pid) ? f.jp : f.name), "#80ff90");
      rebuildPhone(pid);                 // body meshes are made again with the new color
      return false;
    }
    if (btn.indexOf("theme:") === 0) {
      var th = THEMES[Number(btn.slice(6))];
      if (!th) return false;
      d.theme = th.color; artOff(pid, "ph"); markDirty(pid);
      ui.toast(t("Wallpaper: ", "壁紙: ") + (isJP(pid) ? th.jp : th.name), "#80ff90");
      rebuildPhone(pid);
      return false;
    }
    return false;
  }
});
