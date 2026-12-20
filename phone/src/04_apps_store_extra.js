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
      ui.block(-0.19, y, 0.1, 0.1, a.iconColor, info, 0.022);                                              // icon
      if (a.icon) ui.part(-0.19 + a.icon[0] * 0.1, y + a.icon[1] * 0.1, a.icon[2] * 0.1, a.icon[3] * 0.1, a.icon[4], 0.012, 0.008, pShade(a.icon[4], 0.7));
      if (st.view === "manage") ui.button(0.09, y, 0.34, 0.09, PCOL.RED, t("[REMOVE] ", "[削除] ") + appName(pid, a), "remove:" + a.id);
      else ui.button(0.09, y, 0.34, 0.09, PCOL.BLUE, t("[GET] ", "[入手] ") + appName(pid, a) + " (" + priceText(pid, a) + ")", "get:" + a.id);
    }
    if (!list.length) ui.block(0, 0.3, 0.5, 0.08, "#2a3040", st.view === "manage" ? t("No removable apps", "削除できるアプリはありません") : t("All apps installed", "すべてインストール済み"), 0.01);
    ui.button(-0.15, -0.4, 0.26, 0.07, PCOL.GREY, st.view === "manage" ? t("[SHOW] Store", "[表示] ストア") : t("[SHOW] Manage (remove apps)", "[表示] 管理 (アプリ削除)"), "view");
    if (pages > 1) ui.button(0.15, -0.4, 0.26, 0.07, PCOL.GREY, t("[NEXT] Page ", "[次へ] ページ ") + (st.page + 1) + "/" + pages, "page");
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
    ui.block(0, 0.34, 0.54, 0.14, "#0c1810", t("Display: ", "表示: ") + st.disp, 0.014);
    ui.part(0, 0.3, 0.5, 0.02, "#40e070", 0.006, 0.004, "#40e070");
    for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) {
      var k = CALC_KEYS[r][c];
      var isOp = c === 3 || k === "=" || k === "C";
      var col = k === "C" ? PCOL.RED : k === "=" ? PCOL.GREEN : isOp ? PCOL.ORANGE : "#3a3f48";
      ui.button(-0.2 + c * 0.133, 0.14 - r * 0.135, 0.11, 0.11, col, "[" + k + "]", "k:" + k);
    }
    ui.hud(["= " + st.disp, st.acc !== null ? (st.acc + " " + (st.op || "")) : ""]);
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
    ui.hud(["= " + st.disp, st.acc !== null ? (st.acc + " " + (st.op || "")) : ""]);
    return false;
  }
});

// ============================================================================
// SETTINGS (core) - frame color, wallpaper, language, notification sound
// ============================================================================
registerApp({
  id: "settings", name: "Settings", jp: "設定", iconColor: "#5a606c", icon: [0, 0, 0.46, 0.46, "#d0d4dc"],
  defaultInstalled: true, price: 0, core: true,
  description: "Frame color, wallpaper, language, sound.", descJp: "フレーム色・壁紙・言語・通知音。",
  render: function (pid, ui) {
    var d = PD(pid), t = ui.t, jp = isJP(pid), fr = frameDef(d.frame), th = themeDef(d.theme);
    var cell = function (i) { return [((i % 3) - 1) * 0.18, Math.floor(i / 3) * 0.1]; };
    ui.block(0, 0.45, 0.54, 0.04, "#262a34", t("Frame color", "フレームの色"), 0.008);
    for (var i = 0; i < FRAMES.length; i++) {
      var c = cell(i), y = 0.37 - c[1];
      if (FRAMES[i].id === fr.id) ui.block(c[0], y, 0.17, 0.09, "#ffffff", null, 0.01);
      ui.button(c[0], y, 0.14, 0.065, FRAMES[i].metal, t("[FRAME] ", "[フレーム] ") + (jp ? FRAMES[i].jp : FRAMES[i].name), "frame:" + i);
    }
    ui.block(0, 0.2, 0.54, 0.04, "#262a34", t("Wallpaper", "壁紙"), 0.008);
    for (var k = 0; k < THEMES.length; k++) {
      var c2 = cell(k), y2 = 0.12 - c2[1];
      if (THEMES[k].color === d.theme) ui.block(c2[0], y2, 0.17, 0.09, "#ffffff", null, 0.01);
      ui.button(c2[0], y2, 0.14, 0.065, THEMES[k].color, t("[WALLPAPER] ", "[壁紙] ") + (jp ? THEMES[k].jp : THEMES[k].name), "theme:" + k);
    }
    ui.block(0, -0.05, 0.54, 0.04, "#262a34", t("Language / Sound", "言語 / 通知音"), 0.008);
    ui.block(jp ? 0.0 : -0.18, -0.13, 0.17, 0.09, "#ffffff", null, 0.01);
    ui.button(-0.18, -0.13, 0.14, 0.065, PCOL.BLUE, "[LANGUAGE] English", "lang:en");
    ui.button(0.0, -0.13, 0.14, 0.065, PCOL.RED, "[言語] 日本語", "lang:jp");
    ui.button(0.18, -0.13, 0.14, 0.065, d.sound ? PCOL.GREEN : PCOL.GREY,
      t("[SOUND] Notification sound: ", "[通知音] ") + (d.sound ? "ON" : "OFF") + t(" (click = switch)", " (クリックで切替)"), "sound");
    ui.hud([t("Frame: ", "フレーム: ") + (jp ? fr.jp : fr.name), t("Wallpaper: ", "壁紙: ") + (jp ? th.jp : th.name),
            t("Language: English", "言語: 日本語"), t("Notification sound: ", "通知音: ") + (d.sound ? "ON" : "OFF"),
            t("Saved automatically.", "設定は自動で保存されます。")]);
  },
  onClick: function (pid, btn, ui) {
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
