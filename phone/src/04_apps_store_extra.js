// ============================================================================
// 04_apps_store_extra.js  -  App Store + downloadable sample apps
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

// ============================================================================
// STORE
// ============================================================================
var STORE_ROWS = 5;

registerApp({
  id: "store", name: "Store", iconColor: "#2a7ae8", icon: [[0, -0.08, 0.6, 0.5, "#ffffff"], [0, 0.26, 0.3, 0.12, "#ffffff"]], defaultInstalled: true, price: 0, core: true,
  description: "Download new apps.",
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
    var st = ui.state;
    if (!st.view) st.view = "get";
    if (!st.page) st.page = 0;
    var list = this.listFor(pid, st.view);
    var start = st.page * STORE_ROWS;
    for (var i = 0; i < STORE_ROWS; i++) {
      var a = list[start + i];
      if (!a) break;
      var y = 0.4 - i * 0.12;
      ui.block(-0.1, y, 0.3, 0.09, a.iconColor, a.name + (a.price ? " (" + a.price + " Coins)" : " (FREE)") + " - " + (a.description || ""), 0.02, false);
      if (st.view === "manage") ui.button(0.18, y, 0.16, 0.08, PCOL.RED, "REMOVE " + a.name, "remove:" + a.id);
      else ui.button(0.18, y, 0.16, 0.08, PCOL.BLUE, "GET " + a.name + (a.price ? " (" + a.price + " Coins)" : " (FREE)"), "get:" + a.id);
    }
    if (!list.length) ui.block(0, 0.3, 0.5, 0.08, "#2a3040", st.view === "manage" ? "No removable apps" : "All apps installed", 0.01);
    ui.button(-0.15, -0.38, 0.22, 0.07, PCOL.GREY, st.view === "manage" ? "SHOW: STORE" : "SHOW: MANAGE (remove apps)", "view");
    if (list.length > STORE_ROWS) ui.button(0.15, -0.38, 0.22, 0.07, PCOL.GREY, "NEXT PAGE", "page");
    var L = [st.view === "manage" ? "Installed apps (removable)" : "Available apps"];
    for (var k = 0; k < list.length; k++) L.push("> " + list[k].name + (list[k].price ? " (" + list[k].price + " Coins)" : " (FREE)"));
    if (!list.length) L.push("-");
    ui.hud(L);
  },
  onClick: function (pid, btn, ui) {
    var st = ui.state;
    if (st.downloading) { ui.toast("Download in progress..."); return false; }
    if (btn === "view") { st.view = st.view === "manage" ? "get" : "manage"; st.page = 0; return true; }
    if (btn === "page") {
      var n = this.listFor(pid, st.view).length;
      st.page = (st.page + 1) % Math.max(1, Math.ceil(n / STORE_ROWS));
      return true;
    }
    if (btn.indexOf("remove:") === 0) {
      var rid = btn.slice(7);
      if (uninstallApp(pid, rid)) ui.toast(APP_REGISTRY[rid].name + " removed.");
      return true;
    }
    if (btn.indexOf("get:") === 0) {
      var id = btn.slice(4), a = APP_REGISTRY[id], d = PD(pid);
      if (!a || d.apps.indexOf(id) >= 0) return true;
      if (a.price > 0) {
        if (d.coins < a.price) { ui.toast("Not enough Coins (" + a.price + " needed).", "#ff8080"); return false; }
        d.coins -= a.price;
        markDirty(pid);
      }
      // download animation: progress bar fills in 5 steps, then install
      st.downloading = id;
      ui.block(0, -0.27, 0.52, 0.06, "#20242c", "Downloading " + a.name, 0.01);
      for (var s = 0; s < 5; s++) {
        (function (step) {
          ui.after(220 * (step + 1), function () { ui.block(-0.2 + step * 0.1, -0.27, 0.09, 0.04, PCOL.GREEN, null, 0.02); });
        })(s);
      }
      ui.after(1400, function () {
        st.downloading = null;
        installApp(pid, id);
        pmsg(pid, "[STORE] " + a.name + " installed. It is now on your home screen.", "#80ff90");
        var ph = PHONES[pid];
        if (ph) {
          ph.appState.home = ph.appState.home || {};
          ph.appState.home.highlight = id;
          phoneOpenApp(pid, "home");
        }
      });
      ui.hud(["Downloading " + a.name + "..."]);
      return false;
    }
    return false;
  }
});

// ============================================================================
// CALCULATOR (sample downloadable app) - calculator + statistics view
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
  id: "calc", name: "Calculator", short: "CALC", iconColor: "#5a5f6a", icon: [[0, 0.24, 0.72, 0.2, "#1c3a24"], [0, -0.14, 0.72, 0.42, "#f08a24"]], defaultInstalled: false, price: 0,
  description: "Calculator with player statistics.",
  render: function (pid, ui) {
    var st = ui.state;
    if (st.disp === undefined) { st.disp = "0"; st.acc = null; st.op = null; st.fresh = true; st.stat = false; }
    st.dispId = ui.block(0, 0.34, 0.54, 0.14, "#0c1810", (st.stat ? "STAT" : st.disp), 0.014);
    for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) {
      var k = CALC_KEYS[r][c];
      var isOp = c === 3 || k === "=" || k === "C";
      var col = k === "C" ? PCOL.RED : k === "=" ? PCOL.GREEN : k === "STAT" ? PCOL.PURPLE : isOp ? PCOL.ORANGE : "#3a3f48";
      ui.button(-0.2 + c * 0.133, 0.14 - r * 0.135, 0.11, 0.11, col, k, "k:" + k);
    }
    ui.button(0, -0.42, 0.5, 0.06, PCOL.PURPLE, "STATISTICS||STAT", "k:STAT");
    this.hudLines(pid, ui);
  },
  hudLines: function (pid, ui) {
    var st = ui.state;
    if (st.stat) {
      var d = PD(pid);
      ui.hud(["Statistics", "Wallet: " + pfmt(d.coins), "Bank: " + pfmt(d.bank), "Chips: " + pfmt(PHONE_HOOKS.getChips(pid)),
              "Total: " + pfmt(d.coins + d.bank + PHONE_HOOKS.getChips(pid)), "VIP: " + vipRank(pid),
              "Apps: " + d.apps.length + "  Posts: " + SERVER_DATA.board.length]);
      return;
    }
    ui.hud(["= " + st.disp, st.acc !== null ? (st.acc + " " + (st.op || "")) : ""]);
  },
  onClick: function (pid, btn, ui) {
    var st = ui.state, k = btn.slice(2);
    if (k === "STAT") { st.stat = !st.stat; this.hudLines(pid, ui); return false; }
    st.stat = false;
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
    this.hudLines(pid, ui);
    return true;                   // redraw so the display text shows the new number
  }
});

// ============================================================================
// THEME (sample downloadable app) - wallpaper color
// ============================================================================
registerApp({
  id: "theme", name: "Theme", iconColor: "#b03ab8", icon: [[-0.17, 0, 0.3, 0.62, "#ffd84a"], [0.17, 0, 0.3, 0.62, "#3ad0e0"]], defaultInstalled: false, price: 100,
  description: "Change the wallpaper color.",
  render: function (pid, ui) {
    var cur = PD(pid).theme;
    for (var i = 0; i < THEMES.length; i++) {
      var x = ((i % 3) - 1) * 0.18, y = 0.3 - Math.floor(i / 3) * 0.22;
      if (THEMES[i].color === cur) ui.block(x, y, 0.19, 0.19, "#ffffff", null, 0.01);
      ui.button(x, y, 0.15, 0.15, THEMES[i].color, "WALLPAPER: " + THEMES[i].name, "t:" + i);
    }
    ui.hud(["Choose a wallpaper", "Current: " + (function () { for (var j = 0; j < THEMES.length; j++) if (THEMES[j].color === cur) return THEMES[j].name; return "-"; })()]);
  },
  onClick: function (pid, btn) {
    var t = THEMES[Number(btn.slice(2))];
    if (!t) return false;
    PD(pid).theme = t.color;
    markDirty(pid);
    pmsg(pid, "[THEME] Wallpaper: " + t.name, "#80ff90");
    rebuildPhone(pid);            // wallpaper mesh must be recreated with the new color
    return false;
  }
});

// ============================================================================
// SETTINGS (core) - language and text labels
// ============================================================================
registerApp({
  id: "settings", name: "Settings", short: "SET", iconColor: "#6a707c", icon: [[0, 0, 0.56, 0.56, "#d0d4dc"], [0, 0, 0.22, 0.22, "#6a707c"]],
  defaultInstalled: true, price: 0, core: true,
  description: "Language and display settings.",
  render: function (pid, ui) {
    var jp = PHONE_HOOKS.getLang(pid) === "jp";
    ui.block(0, 0.4, 0.54, 0.07, "#3a4050", "Language", 0.012);
    if (!jp) ui.block(-0.135, 0.27, 0.27, 0.12, "#ffffff", null, 0.01);
    ui.button(-0.135, 0.27, 0.23, 0.09, PCOL.BLUE, "English", "lang:en");
    if (jp) ui.block(0.135, 0.27, 0.27, 0.12, "#ffffff", null, 0.01);
    ui.button(0.135, 0.27, 0.23, 0.09, PCOL.RED, "日本語||JP", "lang:jp");
    var on = PHONE_CONFIG.BOX_TEXT, px = PHONE_CONFIG.TEXT_PIXEL;
    ui.block(0, 0.08, 0.54, 0.07, "#3a4050", "Text||TEXT", 0.012);
    ui.button(0, -0.05, 0.4, 0.09, on ? PCOL.GREEN : PCOL.GREY, "Text: " + (on ? "ON" : "OFF") + "||" + (on ? "ON" : "OFF"), "labels");
    ui.block(0, -0.19, 0.54, 0.07, "#3a4050", "Text size||SIZE", 0.012);
    ui.button(-0.135, -0.31, 0.23, 0.09, PCOL.GREY, "Text smaller||-", "lab:down");
    ui.button(0.135, -0.31, 0.23, 0.09, PCOL.GREY, "Text bigger||+", "lab:up");
    ui.hud(["Language: " + (jp ? "日本語" : "English"), "Text: " + (on ? "ON" : "OFF"), "Text size: " + px.toFixed(3)]);
  },
  onClick: function (pid, btn) {
    if (btn === "lang:en" || btn === "lang:jp") { setPlayerLang(pid, btn.slice(5)); return false; }
    if (btn === "lab:up" || btn === "lab:down") {
      PHONE_CONFIG.TEXT_PIXEL = Math.max(0.008, Math.min(0.024, PHONE_CONFIG.TEXT_PIXEL + (btn === "lab:up" ? 0.002 : -0.002)));
      rebuildPhone(pid);
      return false;
    }
    if (btn === "labels") { PHONE_CONFIG.BOX_TEXT = !PHONE_CONFIG.BOX_TEXT; rebuildPhone(pid); return false; }
    return false;
  }
});
