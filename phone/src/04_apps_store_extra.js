// ============================================================================
// 04_apps_store_extra.js  -  App Store, Calculator, Settings
//   To add a new downloadable app: registerApp({ ..., defaultInstalled: false })
//   It appears in the Store automatically.
// ============================================================================

function installApp(pid, appId) {
  var d = PD(pid);
  if (!APP_REGISTRY[appId] || d.apps.indexOf(appId) >= 0) return false;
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
  d.apps.splice(i, 1);
  markDirty(pid);
  return true;
}
function priceText(pid, a) { return a.price ? a.price + coinWord(pid) : tl(pid, "FREE", "無料"); }

// ============================================================================
// STORE
// ============================================================================
var STORE_ROWS = 4;

registerApp({
  id: "store", name: "App Store", jp: "ストア", iconColor: "#1f6ad8", icon: [0, -0.06, 0.5, 0.42, "#ffffff"], defaultInstalled: true, price: 0, core: true,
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
  render: function (pid, ui) {
    var st = ui.state, t = ui.t;
    if (!st.view) st.view = "get";
    if (!st.page) st.page = 0;
    var list = this.listFor(pid, st.view);
    var pages = Math.max(1, Math.ceil(list.length / STORE_ROWS));
    st.page = Math.min(st.page, pages - 1);
    for (var i = 0; i < STORE_ROWS; i++) {
      var a = list[st.page * STORE_ROWS + i];
      if (!a) break;
      var y = 0.38 - i * 0.14, info = appName(pid, a) + " (" + priceText(pid, a) + ") - " + appDesc(pid, a);
      ui.block(-0.19, y, 0.1, 0.1, a.iconColor, info, 0.022, null);                                              // icon
      if (a.icon) ui.part(-0.19 + a.icon[0] * 0.1, y + a.icon[1] * 0.1, a.icon[2] * 0.1, a.icon[3] * 0.1, a.icon[4], 0.012, 0.008, pShade(a.icon[4], 0.7));
      if (st.view === "manage") ui.button(0.09, y, 0.34, 0.085, PCOL.RED, t("[REMOVE] ", "[削除] ") + appName(pid, a), "remove:" + a.id, ui.w(a.name));
      else ui.button(0.09, y, 0.34, 0.085, PCOL.BLUE, t("[GET] ", "[入手] ") + appName(pid, a) + " (" + priceText(pid, a) + ")", "get:" + a.id, ui.w(a.name));
    }
    for (var pr = 0; pr < STORE_ROWS; pr++) { var pa = list[st.page * STORE_ROWS + pr]; if (pa && st.view !== "manage") ui.words(-0.075, 0.38 - pr * 0.14 - 0.068, 0.03, pa.price ? pa.price + " COINS" : "FREE", "#ffd83a", { align: "left" }); }
    if (!list.length) ui.words(0, 0.3, 0.04, st.view === "manage" ? "NOTHING TO REMOVE" : "ALL APPS INSTALLED", "#ffffff", { maxW: 0.47 });
    if (!list.length) ui.block(0, 0.3, 0.5, 0.08, "#2a3040", st.view === "manage" ? t("No removable apps", "削除できるアプリはありません") : t("All apps installed", "すべてインストール済み"), 0.01);
    ui.button(-0.15, -0.4, 0.26, 0.07, PCOL.GREY, st.view === "manage" ? t("[SHOW] Store", "[表示] ストア") : t("[SHOW] Manage (remove apps)", "[表示] 管理 (アプリ削除)"), "view", ui.w(st.view === "manage" ? "GET APPS" : "REMOVE"));
    if (pages > 1) ui.button(0.15, -0.4, 0.26, 0.07, PCOL.GREY, t("[NEXT] Page ", "[次へ] ページ ") + (st.page + 1) + "/" + pages, "page", ui.w("NEXT " + (st.page + 1) + "/" + pages));
    // price (or FREE) on the buttons, then the icon details
    for (var sg = 0; sg < STORE_ROWS; sg++) {
      var sa = list[st.page * STORE_ROWS + sg];
      if (sa) ui.sign(0.09, 0.38 - sg * 0.14, 0.045, st.view === "manage" ? "x" : (sa.price ? String(sa.price) : "GET"), "#ffffff");
    }
    if (pages > 1) ui.sign(0.15, -0.4, 0.04, (st.page + 1) + "/" + pages + " >", "#ffffff");
    for (var ia = 0; ia < STORE_ROWS; ia++) { var aa = list[st.page * STORE_ROWS + ia]; if (aa) drawIconArt(ui, aa, -0.19, 0.38 - ia * 0.14, 0.1); }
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
      if (a.price > 0) {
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
          var idx = homeApps(pid).indexOf(a);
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
  id: "calc", name: "Calculator", jp: "電卓", iconColor: "#3a3f48", icon: [0, -0.1, 0.56, 0.36, "#f08a24"], defaultInstalled: false, price: 0,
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
      ui.button(-0.2 + c * 0.133, 0.14 - r * 0.135, 0.11, 0.11, col, "[" + k + "]", "k:" + k);
    }
    this.drawDisp(ui, st);
    for (var kr = 0; kr < 4; kr++) for (var kc = 0; kc < 4; kc++) ui.sign(-0.2 + kc * 0.133, 0.14 - kr * 0.135, 0.055, CALC_KEYS[kr][kc], "#ffffff");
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

// The screen with four samples of block letters: one click on the one that can be read (first open, Settings, /phone_letters)
function openLetterCheck(pid) {
  var ph = PHONES[pid];
  if (!ph) return;
  (ph.appState.settings = ph.appState.settings || {}).view = "letters";
  phoneOpenApp(pid, "settings");
  pmsg(pid, tl(pid, "[PHONE] Once only: look at the sample you can read best (ABC 123) and click it. Then every screen gets more words.",
    "[スマホ] 最初に1回だけ: 「ABC 123」がいちばんきれいに読めるところを見てクリックしてください。全部の画面に文字が増えます。"), "#ffd060");
}

// ============================================================================
// SETTINGS (core) - frame color, wallpaper, language, notification sound
// ============================================================================
registerApp({
  id: "settings", name: "Settings", jp: "設定", iconColor: "#5a606c", icon: [0, 0, 0.46, 0.46, "#d0d4dc"],
  defaultInstalled: true, price: 0, core: true,
  description: "Frame color, wallpaper, language, sound.", descJp: "フレーム色・壁紙・言語・通知音。",
  render: function (pid, ui) {
    if (ui.state.view === "text") { this.textRender(pid, ui); return; }
    if (ui.state.view === "letters") { this.letterRender(pid, ui); return; }
    var d = PD(pid), t = ui.t, jp = isJP(pid), fr = frameDef(d.frame), th = themeDef(d.theme), plain = lettersOn(pid) ? null : undefined;      // colors need no words
    var cell = function (i) { return [((i % 3) - 1) * 0.18, Math.floor(i / 3) * 0.1]; };
    ui.block(0, 0.45, 0.54, 0.04, "#262a34", t("Frame color", "フレームの色"), 0.008);
    for (var i = 0; i < FRAMES.length; i++) {
      var c = cell(i), y = 0.37 - c[1];
      if (FRAMES[i].id === fr.id) ui.block(c[0], y, 0.17, 0.09, "#ffffff", null, 0.01);
      ui.button(c[0], y, 0.14, 0.065, FRAMES[i].metal, t("[FRAME] ", "[フレーム] ") + (jp ? FRAMES[i].jp : FRAMES[i].name), "frame:" + i, plain);
    }
    ui.block(0, 0.2, 0.54, 0.04, "#262a34", t("Wallpaper", "壁紙"), 0.008);
    for (var k = 0; k < THEMES.length; k++) {
      var c2 = cell(k), y2 = 0.12 - c2[1];
      if (THEMES[k].color === d.theme) ui.block(c2[0], y2, 0.17, 0.09, "#ffffff", null, 0.01);
      ui.button(c2[0], y2, 0.14, 0.065, THEMES[k].color, t("[WALLPAPER] ", "[壁紙] ") + (jp ? THEMES[k].jp : THEMES[k].name), "theme:" + k, plain);
    }
    ui.block(0, -0.05, 0.54, 0.04, "#262a34", t("Language / Sound", "言語 / 通知音"), 0.008, ui.w("LANGUAGE"));
    ui.block(jp ? 0.0 : -0.18, -0.13, 0.17, 0.09, "#ffffff", null, 0.01);
    ui.button(-0.18, -0.13, 0.14, 0.065, PCOL.BLUE, "[LANGUAGE] English", "lang:en");
    ui.button(0.0, -0.13, 0.14, 0.065, PCOL.RED, "[言語] 日本語", "lang:jp", lettersOn(pid) ? "JP" : undefined);
    ui.button(0.18, -0.13, 0.14, 0.065, d.sound ? PCOL.GREEN : PCOL.GREY,
      t("[SOUND] Notification sound: ", "[通知音] ") + (d.sound ? "ON" : "OFF") + t(" (click = switch)", " (クリックで切替)"), "sound", t("SOUND ", "通知音 ") + (d.sound ? "ON" : "OFF"));
    ui.button(0, -0.26, 0.5, 0.075, PCOL.CYAN, t("[TEXT] Letters on the screen", "[文字] 画面の文字を選ぶ"), "letters", t("SCREEN TEXT", "画面の文字"));
    var dn = this.distName(pid);
    ui.button(-0.128, -0.36, 0.244, 0.075, PCOL.PURPLE, t("[DISTANCE] ", "[近さ] ") + dn + t(" (click = next)", " (クリックで切替)"), "dist", dn);
    var tn = phoneTurn(pid), tw = tn === "90" ? t("4 directions (90)", "4方向 (90度)") : t("every angle (360)", "全方向 (360度)") + (tn === "360b" ? " B" : "");
    ui.button(0.128, -0.36, 0.244, 0.075, PCOL.PURPLE, t("[TURN] ", "[向き] ") + tw + t(" (click = next)", " (クリックで切替)"), "turn", "TURN " + tn);
    ui.sign(-0.18, -0.13, 0.04, "EN", "#ffffff"); ui.sign(0, -0.13, 0.04, "JP", "#ffffff"); ui.sign(0.18, -0.13, 0.04, d.sound ? "ON" : "OFF", "#ffffff");
    ui.sign(0, -0.26, 0.045, "TEXT", "#0a3038"); ui.sign(-0.128, -0.36, 0.045, "NEAR", "#ffffff"); ui.sign(0.128, -0.36, 0.045, tn.slice(0, 3), "#ffffff");
    ui.hud([t("Frame: ", "フレーム: ") + (jp ? fr.jp : fr.name), t("Wallpaper: ", "壁紙: ") + (jp ? th.jp : th.name),
            t("Language: English", "言語: 日本語"), t("Notification sound: ", "通知音: ") + (d.sound ? "ON" : "OFF"),
            t("Distance: ", "スマホの近さ: ") + dn + " (" + phoneDist(pid) + ")", t("Turns with your view: ", "視線に合わせた向き: ") + tw, t("Letters: ", "画面の文字: ") + (labelsOn(pid) ? t("name tags", "名札の文字") : lettersOn(pid) ? t("blocks", "ブロックの文字") : t("few", "少なめ")),
            t("Saved automatically.", "設定は自動で保存されます。")]);
  },
  distName: function (pid) {
    var L = PHONE_CONFIG.DISTANCES, v = phoneDist(pid);
    for (var i = 0; i < L.length; i++) if (Math.abs(L[i][0] - v) < 0.01) return tl(pid, L[i][1], L[i][2]);
    return String(v);
  },
  // Four samples of the block letters: left concrete, right neon; the two places the game may put them
  letterRender: function (pid, ui) {
    var t = ui.t, now = letterMode(pid), D = { display: true, boxes: true };
    ui.sign(0, 0.445, 0.05, "CLICK ONE", "#ffd83a", D);
    for (var i = 0; i < 4; i++) {
      var x = i < 2 ? -0.144 : 0.144, y = i % 2 ? 0.12 : 0.31, m = LETTER_MODES[i];
      if (now === m) ui.block(x, y, 0.286, 0.18, "#ffffff", null, 0.008);
      ui.button(x, y, 0.27, 0.165, "#1a222e", t("[THIS ONE] I can read ABC 123 here", "[これ] ここの ABC 123 が読める"), "lt:" + m, null);
      ui.sign(x, y + 0.035, 0.06, "ABC", "#ffffff", { display: true, letters: m });
      ui.sign(x, y - 0.04, 0.05, "123", "#ffffff", { display: true, letters: m });
    }
    ui.button(0, -0.06, 0.55, 0.1, PCOL.RED, t("[NONE] I can read none of them", "[どれも読めない] 今までの文字のまま使う"), "lt:off", null);
    ui.button(0, -0.18, 0.55, 0.1, PCOL.BLUE, t("[NAME TAG TEXT] Try real text (Japanese too), its size has to be fitted", "[日本語の文字] 名札の文字をためす (大きさの調整が必要)"), "text", null);
    ui.button(0, -0.3, 0.55, 0.1, PCOL.GREY, t("[BACK] Settings", "[戻る] 設定"), "lt:back", null);
    ui.sign(0, -0.06, 0.055, "NONE", "#ffffff", D); ui.sign(0, -0.18, 0.05, "JP TEXT", "#ffffff", D); ui.sign(0, -0.3, 0.05, "<", "#ffffff", D);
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
    if (b === "up") c.up = Math.max(-3, Math.round((c.up - 0.05) * 100) / 100);
    if (b === "down") c.up = Math.min(3, Math.round((c.up + 0.05) * 100) / 100);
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
    if (btn.indexOf("lt:") === 0) {
      var lv = btn.slice(3), first = PD(pid).letters === null;
      ui.state.view = null;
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
    if (btn.indexOf("tx:") === 0) return this.textClick(pid, btn.slice(3), ui);
    var d = PD(pid), t = ui.t;
    if (btn === "lang:en" || btn === "lang:jp") { setPlayerLang(pid, btn.slice(5)); return false; }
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
      d.theme = th.color; markDirty(pid);
      ui.toast(t("Wallpaper: ", "壁紙: ") + (isJP(pid) ? th.jp : th.name), "#80ff90");
      rebuildPhone(pid);
      return false;
    }
    return false;
  }
});
